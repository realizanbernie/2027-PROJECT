const express=require('express'),helmet=require('helmet'),rate=require('express-rate-limit'),bcrypt=require('bcryptjs'),crypto=require('crypto'),path=require('path');
const {PrismaClient}=require('@prisma/client');
const db=new PrismaClient(),app=express(),prod=process.env.NODE_ENV==='production';
const sha=v=>crypto.createHash('sha256').update(String(v)).digest();
const fail=(status,message)=>{throw Object.assign(Error(message),{status})};
const str=(v,n,min=1)=>{v=typeof v==='string'?v.trim():'';if(v.length<min||v.length>200)fail(400,`Invalid ${n}`);return v};
const tx=fn=>db.$transaction(fn,{isolationLevel:'Serializable'});
if(prod)app.set('trust proxy',1);
app.use(helmet({contentSecurityPolicy:{directives:{imgSrc:["'self'",'data:','https:'],connectSrc:["'self'",'https://openlibrary.org','https://www.googleapis.com'],upgradeInsecureRequests:null}}}));
app.use(express.static(path.join(__dirname,'../public')),express.json({limit:'20kb'}));
app.get('/health',async(q,r)=>{await db.$queryRaw`SELECT 1`;r.json({ok:true})});
app.use('/api',rate({windowMs:9e5,limit:300}),async(req,res,next)=>{
  if(req.method!=='GET'&&req.get('X-Requested-With')!=='nexus')fail(403,'Forbidden');
  const token=/(?:^|; )sid=([a-f0-9]{64})/.exec(req.headers.cookie||'')?.[1];
  if(token){req.sid=sha(token).toString('hex');const s=await db.session.findUnique({where:{id:req.sid},include:{user:true}});if(s&&s.expiresAt>new Date()&&!s.user.suspended)req.user=s.user}
  next();
});
const need=(...roles)=>(req,res,next)=>{if(!req.user)fail(401,'Please log in');if(roles.length&&!roles.includes(req.user.role))fail(403,'Not allowed');next()};
const staff=need('OWNER','ADMIN','LIBRARIAN'),manager=need('OWNER','ADMIN'),owner=need('OWNER');
const safe=u=>u&&{id:u.id,name:u.name,email:u.email,role:u.role,suspended:u.suspended};
const slow=rate({windowMs:9e5,limit:10});
async function login(res,user){
  const token=crypto.randomBytes(32).toString('hex');
  await db.session.create({data:{id:sha(token).toString('hex'),userId:user.id,expiresAt:new Date(Date.now()+6048e5)}});
  res.cookie('sid',token,{httpOnly:true,sameSite:'strict',secure:prod,maxAge:6048e5}).json({user:safe(user)});
}
const account=async(body,email)=>{const password=str(body.password,'password (10+ characters)',10);if(Buffer.byteLength(password)>72)fail(400,'Password too long');return{name:str(body.name,'name'),email,hash:await bcrypt.hash(password,12)}};
const mail=v=>{const e=str(v,'email').toLowerCase();if(!/^\S+@\S+\.\S+$/.test(e))fail(400,'Invalid email');return e};
const ownerMail=()=>(process.env.OWNER_EMAIL||'').trim().toLowerCase();
app.post('/api/setup',slow,async(req,res)=>{
  const secret=process.env.OWNER_SETUP_SECRET||'';
  if(secret.length<24||!ownerMail()||!crypto.timingSafeEqual(sha(req.body.secret),sha(secret)))fail(403,'Setup refused');
  const data=await account(req.body,ownerMail());
  const user=await tx(async t=>{if(await t.user.count({where:{role:'OWNER'}}))fail(409,'Owner already exists');return t.user.create({data:{...data,role:'OWNER'}})});
  await login(res,user);
});
app.post('/api/register',slow,async(req,res)=>{const email=mail(req.body.email);if(email===ownerMail())fail(400,'Use another email');await login(res,await db.user.create({data:await account(req.body,email)}))});
app.post('/api/login',slow,async(req,res)=>{const u=await db.user.findUnique({where:{email:mail(req.body.email)}});if(!u||u.suspended||!await bcrypt.compare(String(req.body.password),u.hash))fail(401,'Wrong email or password');await login(res,u)});
app.post('/api/logout',need(),async(req,res)=>{await db.session.deleteMany({where:{id:req.sid}});res.clearCookie('sid').json({})});
app.get('/api/me',(req,res)=>res.json({user:safe(req.user)||null}));
app.get('/api/books',async(req,res)=>{const books=await db.book.findMany({include:{copies:true},orderBy:{title:'asc'}});res.json(books.map(({copies,...b})=>({...b,total:copies.length,available:copies.filter(c=>c.status==='AVAILABLE').length})))});
app.get('/api/loans/mine',need(),async(req,res)=>res.json(await db.loan.findMany({where:{userId:req.user.id},include:{book:true}})));
app.post('/api/loans',need(),async(req,res)=>{const bookId=Number(req.body.bookId)||0,userId=req.user.id;
  await tx(async t=>{const open={userId,status:{in:['REQUESTED','ACTIVE']}};
    if(await t.loan.count({where:open})>=Number(process.env.MAX_LOANS||3))fail(409,'Borrowing limit reached');
    if(await t.loan.count({where:{...open,bookId}}))fail(409,'You already have this book or a request for it');
    if(!await t.copy.count({where:{bookId,status:'AVAILABLE'}}))fail(409,'No copy available');
    await t.loan.create({data:{userId,bookId}})});
  res.status(201).json({})});
app.post('/api/admin/books',manager,async(req,res)=>{const b=req.body,n=Number(b.copies);if(!Number.isInteger(n)||n<1||n>100)fail(400,'Copies must be 1 to 100');
  const isbn=String(b.isbn||'').replace(/[- ]/g,'')||null;if(isbn&&!/^(\d{9}[\dX]|\d{13})$/.test(isbn))fail(400,'ISBN must have 10 or 13 characters');
  const code=crypto.randomBytes(4).toString('hex').toUpperCase();
  res.status(201).json(await db.book.create({data:{title:str(b.title,'title'),author:str(b.author,'author'),category:str(b.category,'category'),isbn,copies:{create:Array.from({length:n},(_,i)=>({code:`NX-${code}-${i+1}`}))}}}))});
app.delete('/api/admin/books/:id',manager,async(req,res)=>{const id=Number(req.params.id);if(await db.loan.count({where:{bookId:id}}))fail(409,'This book has loan history and cannot be deleted');await db.book.delete({where:{id}});res.json({})});
app.get('/api/admin/loans',staff,async(req,res)=>res.json(await db.loan.findMany({include:{book:true,copy:true,user:{select:{email:true}}},orderBy:{createdAt:'desc'},take:100})));
app.post('/api/admin/loans/:id/:action',staff,async(req,res)=>{const id=Number(req.params.id),{action}=req.params;
  await tx(async t=>{const loan=await t.loan.findUnique({where:{id}}),from={approve:'REQUESTED',reject:'REQUESTED',return:'ACTIVE'}[action];
    if(!loan||!from||loan.status!==from)fail(409,'Loan cannot be changed');
    let data={status:'REJECTED'};
    if(action==='approve'){const c=await t.copy.findFirst({where:{bookId:loan.bookId,status:'AVAILABLE'}});if(!c)fail(409,'No copy available');await t.copy.update({where:{id:c.id},data:{status:'BORROWED'}});data={status:'ACTIVE',copyId:c.id,dueAt:new Date(Date.now()+Number(process.env.LOAN_DAYS||14)*864e5)}}
    if(action==='return'){await t.copy.update({where:{id:loan.copyId},data:{status:'AVAILABLE'}});data={status:'RETURNED',returnedAt:new Date()}}
    await t.loan.update({where:{id},data})});
  res.json({})});
app.get('/api/admin/stats',staff,async(q,res)=>{const [users,books,copies,borrowed,overdue]=await Promise.all([db.user.count(),db.book.count(),db.copy.count(),db.copy.count({where:{status:'BORROWED'}}),db.loan.count({where:{status:'ACTIVE',dueAt:{lt:new Date()}}})]);res.json({users,books,copies,borrowed,overdue})});
app.get('/api/admin/users',owner,async(q,res)=>res.json((await db.user.findMany()).map(safe)));
app.patch('/api/admin/users/:id',owner,async(req,res)=>{const id=Number(req.params.id),{role,suspended}=req.body,u=await db.user.findUnique({where:{id}});
  if(!u||u.role==='OWNER')fail(403,'Not allowed');if(role&&!['ADMIN','LIBRARIAN','MEMBER'].includes(role))fail(400,'Invalid role');
  await db.user.update({where:{id},data:{role,suspended:typeof suspended==='boolean'?suspended:undefined}});res.json({})});
app.use((err,req,res,next)=>{const status=err.status||(err.code==='P2002'||err.code==='P2034'?409:500);if(status===500)console.error(err);res.status(status).json({error:err.status?err.message:status===409?'Conflict: already exists or changed, try again':'Server error'})});
app.listen(process.env.PORT||3000,()=>console.log('BerV2proto Library System running'));
