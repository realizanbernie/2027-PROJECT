const SHELVES={
'Physics and astronomy':'Introduction to Quantum Mechanics|Griffiths;Introduction to Electrodynamics|Griffiths;Pale Blue Dot|Sagan;Black Holes and Time Warps|Thorne;Astrophysics for People in a Hurry|Tyson;The First Three Minutes|Weinberg;Six Easy Pieces|Feynman;An Introduction to Modern Astrophysics|Carroll',
'Mathematics':'How to Solve It|Polya;Calculus|Spivak;Linear Algebra Done Right|Axler;Concrete Mathematics|Graham;Gödel, Escher, Bach|Hofstadter;The Joy of x|Strogatz;Nonlinear Dynamics and Chaos|Strogatz;Introduction to Probability|Bertsekas',
'Biology and chemistry':'On the Origin of Species|Darwin;Molecular Biology of the Cell|Alberts;The Double Helix|Watson;The Emperor of All Maladies|Mukherjee;Chemistry: The Central Science|Brown;Organic Chemistry|Clayden;The Disappearing Spoon|Kean;The Code Breaker|Isaacson',
'Engineering':"The Art of Electronics|Horowitz;Microelectronic Circuits|Sedra;Engineering Mechanics: Statics|Meriam;Shigley's Mechanical Engineering Design|Budynas;Signals and Systems|Oppenheim;Feedback Control of Dynamic Systems|Franklin;Structures|Gordon;To Engineer Is Human|Petroski",
'Security and networks':"The Code Book|Singh;Applied Cryptography|Schneier;Cryptography and Network Security|Stallings;The Cuckoo's Egg|Stoll;Computer Networks|Tanenbaum;TCP/IP Illustrated|Stevens;Network Warrior|Donahue;Countdown to Zero Day|Zetter",
'Science':'A Brief History of Time|Hawking;Cosmos|Sagan;The Selfish Gene|Dawkins;The Feynman Lectures on Physics|Feynman;The Gene|Mukherjee;The Elegant Universe|Greene;The Structure of Scientific Revolutions|Kuhn;Silent Spring|Carson',
'Information systems':'Database System Concepts|Silberschatz;Designing Data-Intensive Applications|Kleppmann;Management Information Systems|Laudon;Systems Analysis and Design|Dennis;Fundamentals of Database Systems|Elmasri;Information Rules|Shapiro;The Phoenix Project|Kim;Thinking in Systems|Meadows',
'Computer science':'Introduction to Algorithms|Cormen;Structure and Interpretation of Computer Programs|Abelson;Clean Code|Martin;The Pragmatic Programmer|Thomas;Operating System Concepts|Silberschatz;Computer Networking: A Top-Down Approach|Kurose;Code|Petzold;Computer Organization and Design|Patterson',
'AI and data':'Artificial Intelligence: A Modern Approach|Russell;Deep Learning|Goodfellow;Pattern Recognition and Machine Learning|Bishop;The Elements of Statistical Learning|Hastie;Reinforcement Learning|Sutton;The Master Algorithm|Domingos;Human Compatible|Russell;Python for Data Analysis|McKinney',
'Modern technology':'Quantum Computation and Quantum Information|Nielsen;Security Engineering|Anderson;Mastering Bitcoin|Antonopoulos;Site Reliability Engineering|Beyer;Kubernetes in Action|Luksa;Optical Fiber Communications|Keiser;Probabilistic Robotics|Thrun;The Innovators|Isaacson'};
let pick=0;
async function showShelf(name){
  const id=++pick,box=document.querySelector('#curated');
  document.querySelectorAll('[data-shelf]').forEach(b=>b.classList.toggle('on',b.dataset.shelf===name));
  box.textContent='Loading books…';
  const cards=await Promise.all(SHELVES[name].split(';').map(async x=>{
    const [title,author]=x.split('|');
    try{const b=(await search({title,author,limit:1})).docs[0];if(b)return card(b)}catch{}
    return `<article class="card"><h3>${esc(title)}</h3><p>${esc(author)}</p><button data-rec="${esc(title)}">Search this book</button>${ext(title+' '+author)}</article>`;
  }));
  if(id===pick)box.innerHTML=cards.join('');
}
document.querySelector('#shelves').innerHTML=Object.keys(SHELVES).map(n=>`<button class="chip" data-shelf="${n}">${n}</button>`).join('');
document.addEventListener('click',e=>{const t=e.target.closest('[data-shelf]');if(t)showShelf(t.dataset.shelf)});
showShelf('Science');
