'use strict';
const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,c=>`&#${c.charCodeAt(0)};`);
const load=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))??d}catch{return d}};
const save=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch{}};
const CATS=['Physics ⚛','Mathematics ∑','Computer Science ⌨','Artificial Intelligence ◈','Machine Learning ∿','Information Technology ⌬','Cybersecurity ⛨','Electronics ⏚','Electrical Engineering ⚡','Mechanical Engineering ⚙','Civil Engineering ⌂','Telecommunications ☏','Fiber Optics ⌁','Astronomy ☄','Chemistry ⚗','Biology ❧','Robotics ⛭','Data Science ▦','Environmental Science ♧','Quantum Computing ψ'].map(x=>{const i=x.lastIndexOf(' ');return{name:x.slice(0,i),icon:x.slice(i+1)}});
const FIELDS='key,title,author_name,first_publish_year,isbn,cover_i,subject,publisher,language,ebook_access,ia';
const books=new Map(),cache=new Map();
let lib=load('nx-lib',{}),tab='saved',page=1,shown=[],run=0,timer;

async function search(params){
  const url='https://openlibrary.org/search.json?'+new URLSearchParams({fields:FIELDS,limit:12,...params});
  if(cache.has(url))return cache.get(url);
  const r=await fetch(url);
  if(!r.ok)throw Error(r.status===429?'Open Library is rate limiting. Wait a minute and retry.':'Open Library error '+r.status);
  const d=await r.json();cache.set(url,d);d.docs.forEach(b=>books.set(b.key,b));return d;
}
const cover=b=>`<div class="cover"><span>${esc(b.title)}</span>${b.cover_i?`<img loading="lazy" alt="Cover of ${esc(b.title)}" src="https://covers.openlibrary.org/b/id/${+b.cover_i}-M.jpg">`:''}</div>`;
const access=b=>({public:'Free to read',borrowable:'Borrow (account needed)',printdisabled:'Restricted access'})[b.ebook_access]||'Catalog record only';
const readUrl=b=>['public','borrowable'].includes(b.ebook_access)&&b.ia?.[0]?'https://archive.org/details/'+encodeURIComponent(b.ia[0]):'';
const link=(u,t)=>`<a class="btn" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${t}</a>`;
const ext=t=>{const q=encodeURIComponent(t);return `<p>Find it on ${[['Google Books','https://books.google.com/books?q='],['Internet Archive','https://archive.org/search?query='],['Crossref','https://search.crossref.org/?q=']].map(([n,u])=>`<a href="${u+q}" target="_blank" rel="noopener noreferrer">${n}</a>`).join(', ')}</p>`};
const card=b=>`<article class="card">${cover(b)}<h3>${esc(b.title)}</h3><p>${esc(b.author_name?.[0]||'Author not listed')} ${esc(b.first_publish_year)}</p><p>${esc(b.subject?.[0])}</p><p>Book · ${access(b)}</p><button data-book="${esc(b.key)}">View details</button>${readUrl(b)?link(readUrl(b),'Read online'):''}<button data-flag="saved" data-key="${esc(b.key)}" aria-pressed="${!!lib[b.key]?.saved}">${lib[b.key]?.saved?'★ Saved':'☆ Bookmark'}</button>${ext(b.title+' '+(b.author_name?.[0]||''))}</article>`;

async function explore(add){
  const f=Object.fromEntries(new FormData($('#filters'))),id=++run;page=add?page+1:1;
  let q=f.q.trim();
  if(f.cat)q+=` subject:"${f.cat}"`;
  if(f.from||f.to)q+=` first_publish_year:[${f.from||'*'} TO ${f.to||'*'}]`;
  if(f.type)q+=` ebook_access:${f.type}`;
  const p={q:q.trim()||'subject:"science"',page};
  if(f.author)p.author=f.author;
  if(f.sort&&f.sort!=='author')p.sort=f.sort;
  try{history.replaceState(null,'','?'+new URLSearchParams(Object.entries(f).filter(x=>x[1]))+location.hash)}catch{}
  $('#status').textContent='Loading books…';if(!add)$('#results').innerHTML='';
  try{
    const d=await search(p);if(id!==run)return;
    shown=add?shown.concat(d.docs):d.docs;
    if(f.sort==='author')shown=[...shown].sort((a,b)=>(a.author_name?.[0]||'~').localeCompare(b.author_name?.[0]||'~'));
    $('#results').innerHTML=shown.map(card).join('');
    $('#status').textContent=d.numFound?`${d.numFound.toLocaleString()} results`:'No books match. Clear a filter or try another term.';
    $('#more').hidden=shown.length>=d.numFound;
  }catch(e){if(id!==run)return;if(add)page--;$('#status').textContent=e.message+' Check your connection and search again.';$('#more').hidden=!add}
}
function setSearch(key,val){$('#filters').reset();$('#filters').elements[key].value=val;explore();$('#explore').scrollIntoView()}

async function details(key){
  const b=books.get(key)||lib[key]?.book;if(!b)return;
  mark(b,'recent',true);
  const d=$('#detail'),isbn=b.isbn?.[0];
  const row=(k,v)=>v?`<p><b>${k}:</b> ${esc(v)}</p>`:'';
  const btn=(flag,t)=>`<button data-flag="${flag}" data-key="${esc(key)}">${t}</button>`;
  d.dataset.key=key;
  d.innerHTML=`<button data-close>Close</button>${cover(b)}<h2>${esc(b.title)}</h2>${row('Author',b.author_name?.join(', '))}${row('First published',b.first_publish_year)}${row('Publishers (across editions)',b.publisher?.slice(0,3).join(', '))}${row('ISBN (one edition)',isbn)}${row('Languages',b.language?.join(', '))}${row('Subjects',b.subject?.slice(0,6).join(', '))}${row('Access',access(b))}${row('Source','Open Library')}<div id="extra">Loading Google Books details…</div>
  <p>${readUrl(b)?link(readUrl(b),'Read online'):''} ${b.ebook_access==='public'&&b.ia?.[0]?link('https://archive.org/download/'+encodeURIComponent(b.ia[0]),'Download files'):''} ${link('https://openlibrary.org'+b.key,'View original source')}</p>
  <p>${btn('saved','Add to My Books')} ${btn('fav','Favorite')} ${btn('list','Reading list')}</p><label>Reading progress <input type="range" data-progress value="${+lib[key]?.progress||0}"></label>`;
  if(!d.open)d.showModal();
  try{
    const r=await fetch('https://www.googleapis.com/books/v1/volumes?maxResults=1&q='+encodeURIComponent(isbn?'isbn:'+isbn:'intitle:'+b.title));
    if(!r.ok)throw 0;
    const v=(await r.json()).items?.[0]?.volumeInfo;if(d.dataset.key!==key)return;
    $('#extra').innerHTML=v?`<p><b>Matching Google Books edition:</b></p>${row('Description',v.description?.replace(/<[^>]*>/g,''))}${row('Publisher',v.publisher)}${row('Publication date',v.publishedDate)}${v.infoLink?.startsWith('http')?link(v.infoLink.replace(/^http:/,'https:'),'Visit Google Books'):''}`:'No Google Books match.';
  }catch{if(d.dataset.key===key)$('#extra').textContent='Google Books details are unavailable right now.'}
}
function mark(b,flag,val){
  const e=lib[b.key]||={book:b};e[flag]=flag==='recent'?Date.now():val;save('nx-lib',lib);renderMine();
}
function renderMine(){
  const tabs={saved:'Saved',fav:'Favorites',list:'Reading list',recent:'Recently opened'};
  $('#tabs').innerHTML=Object.entries(tabs).map(([k,v])=>`<button class="chip ${k===tab?'on':''}" data-tab="${k}">${v}</button>`).join('')+'<button data-clear>Clear history</button>';
  const items=Object.values(lib).filter(e=>e[tab]).sort((a,b)=>(b.recent||0)-(a.recent||0));
  $('#shelfList').innerHTML=items.map(e=>`<article class="card">${cover(e.book)}<h3>${esc(e.book.title)}</h3><p>${+e.progress||0}% read</p><button data-book="${esc(e.book.key)}">View details</button><button data-remove="${esc(e.book.key)}">Remove</button></article>`).join('')||'<p>Nothing here yet. Open a book and add it.</p>';
}

document.addEventListener('click',e=>{
  const t=e.target.closest('button,a');if(!t)return;const d=t.dataset;
  if(t.closest('#nav')&&t.id!=='theme'){$('#nav').classList.remove('open');$('#menu').setAttribute('aria-expanded',false)}
  if(d.book)details(d.book);
  if(d.flag){const b=books.get(d.key)||lib[d.key].book,on=!lib[d.key]?.[d.flag];mark(b,d.flag,on);t.setAttribute('aria-pressed',on);t.textContent=(on?'★ Added: ':'☆ Removed: ')+{saved:'My Books',fav:'Favorite',list:'Reading list'}[d.flag]}
  if(d.tab){tab=d.tab;renderMine()}
  if(d.remove){delete lib[d.remove][tab];save('nx-lib',lib);renderMine()}
  if('clear'in d){Object.values(lib).forEach(x=>delete x.recent);save('nx-lib',lib);renderMine()}
  if('close'in d)$('#detail').close();
  if(d.cat)setSearch('cat',d.cat);
  if(d.rec)setSearch('q',d.rec);
});
$('#detail').addEventListener('input',e=>{if('progress'in e.target.dataset){const k=$('#detail').dataset.key;mark(books.get(k)||lib[k].book,'progress',+e.target.value)}});
$('#menu').onclick=()=>$('#menu').setAttribute('aria-expanded',$('#nav').classList.toggle('open'));
$('#theme').onclick=()=>save('nx-light',document.documentElement.classList.toggle('light'));
document.documentElement.classList.toggle('light',load('nx-light',false));
$('#find').onclick=()=>{$('#explore').scrollIntoView();$('#filters').elements.q.focus()};
$('#top').onclick=()=>scrollTo(0,0);
$('#hero-form').onsubmit=e=>{e.preventDefault();setSearch('q',$('#hero-q').value)};
$('#filters').onsubmit=e=>{e.preventDefault();explore()};
$('#filters').oninput=()=>{clearTimeout(timer);timer=setTimeout(explore,600)};
$('#filters').onreset=()=>{clearTimeout(timer);setTimeout(explore)};
$('#more').onclick=()=>explore(true);

const OPEN=[['Project Gutenberg','gutenberg.org/','Free to read'],['Internet Archive','archive.org/','Free and borrowable items'],['Open Library','openlibrary.org/','Catalog and borrowing'],['DOAB','doabooks.org/','Open access books'],['DOAJ','doaj.org/','Open access journals'],['arXiv','arxiv.org/','Free preprints'],['PubMed Central','pmc.ncbi.nlm.nih.gov/','Free to read'],['NASA NTRS','ntrs.nasa.gov/','Free reports, some restricted'],['MIT OpenCourseWare','ocw.mit.edu/','Open course material'],['OpenStax','openstax.org/','Open textbooks'],['National Academies Press','nap.nationalacademies.org/','Publisher-hosted'],['CORE','core.ac.uk/','Open access research'],['Europe PMC','europepmc.org/','Open and restricted records'],['Zenodo','zenodo.org/','Open and restricted records'],['HAL','hal.science/','Open archive']];
const RES=[['arXiv','https://arxiv.org/search/?searchtype=all&query=','Preprints'],['Crossref','https://search.crossref.org/?q=','DOI metadata'],['Semantic Scholar','https://www.semanticscholar.org/search?q=','Paper index'],['PubMed','https://pubmed.ncbi.nlm.nih.gov/?term=','Biomedical abstracts'],['NASA NTRS','https://ntrs.nasa.gov/search?q=','Technical reports'],['IEEE Xplore','https://ieeexplore.ieee.org/search/searchresult.jsp?queryText=','Often subscription'],['ACM Digital Library','https://dl.acm.org/action/doSearch?AllField=','Some content restricted']];
const tile=(n,u,s)=>`<a href="${u}" target="_blank" rel="noopener noreferrer"><b>${n}</b><small>${s}</small></a>`;
$('#openList').innerHTML=OPEN.map(([n,u,s])=>tile(n,'https://'+u,s)).join('');
$('#resList').innerHTML=RES.map(([n,u,s])=>tile(n,new URL(u).origin,s)).join('');
$('#paper').elements.s.innerHTML=RES.map(([n],i)=>`<option value="${i}">${n}</option>`).join('');
$('#paper').onsubmit=e=>{e.preventDefault();const f=e.target.elements;open(RES[f.s.value][1]+encodeURIComponent(f.t.value),'_blank','noopener')};
$('#filters').elements.cat.innerHTML+=CATS.map(c=>`<option>${c.name}</option>`).join('');
$('#cats').innerHTML=CATS.map(c=>`<button data-cat="${c.name}">${c.icon} ${c.name} <span></span></button>`).join('');
$('#recs').innerHTML=[['Essential physics','physics'],['Foundations of computer science','computer science'],['Understanding AI','artificial intelligence'],['Advanced networking','computer networks'],['Mathematics for engineers','engineering mathematics'],['Modern cybersecurity','computer security'],['Space exploration','space exploration'],['Robotics and automation','robotics']].map(([n,q])=>`<button data-rec="${q}">${n}</button>`).join('');

async function counts(){
  const saved=load('nx-counts',{});
  for(const [i,c] of CATS.entries()){
    let n=saved[c.name];
    if(n===undefined)try{n=(await search({q:`subject:"${c.name}"`,limit:0})).numFound;saved[c.name]=n;save('nx-counts',saved);await new Promise(r=>setTimeout(r,1100))}catch{break}
    $('#cats').children[i].querySelector('span').textContent=`(${n.toLocaleString()})`;
  }
}
const spy=new IntersectionObserver(es=>es.forEach(e=>{if(e.isIntersecting)document.querySelectorAll('nav a').forEach(a=>a.classList.toggle('on',a.hash==='#'+e.target.id))}),{rootMargin:'-40% 0px -55%'});
document.querySelectorAll('section[id]').forEach(s=>spy.observe(s));

for(const [k,v] of new URLSearchParams(location.search)){const el=$('#filters').elements[k];if(el)el.value=v}
renderMine();
(async()=>{
  try{const d=await search({q:'subject:"science" ebook_access:public',limit:8});$('#featured').innerHTML=d.docs.map(card).join('');const run=c=>d.docs.map(b=>`<button class="slide" data-book="${esc(b.key)}" aria-label="${esc(b.title)}" ${c?'tabindex="-1" aria-hidden="true"':''}>${cover(b)}</button>`).join('');$('#shelf').innerHTML=run(false)+run(true)}
  catch(e){$('#featured').textContent=e.message+' Featured books need an internet connection.'}
  await explore();counts();
})();
document.addEventListener('error',e=>{if(e.target.matches('.cover img'))e.target.remove()},true);
