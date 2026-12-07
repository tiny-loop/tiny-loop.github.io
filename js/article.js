import {loadData} from './shared.js';
const masthead = document.querySelector('.masthead');
const trigger = document.querySelector('.compact-nav');
trigger.addEventListener('click', event => { if (event.target.closest('a')) trigger.open = false; });
document.addEventListener('keydown', event => {
  if (event.key === 'Escape' && trigger.open) { trigger.open = false; trigger.querySelector('summary').focus(); }
});
const navLinks = [...document.querySelectorAll('.masthead nav a')];
const sections = [...document.querySelectorAll('main > section[id]')];
function setLocation() {
  const visible = window.scrollY > 64;
  masthead.classList.toggle('is-visible', visible);
  masthead.inert = !visible;
  masthead.setAttribute('aria-hidden', String(!visible));
  if (!visible) trigger.open = false;
  const section = sections.filter(s => s.getBoundingClientRect().top <= 130).at(-1) ?? sections[0];
  navLinks.forEach(a => {
    if (a.hash === '#' + section.id) a.setAttribute('aria-current','location');
    else a.removeAttribute('aria-current');
  });
}
let ticking = false;
addEventListener('scroll', () => { if (!ticking) {ticking=true;requestAnimationFrame(()=>{setLocation();ticking=false;});} }, {passive:true});
setLocation();
const copy = document.getElementById('copy-reference');
copy.hidden = false;
copy.onclick = async () => {
  const reference = document.getElementById('reference-text');
  try { await navigator.clipboard.writeText(reference.textContent); copy.textContent='Reference copied'; }
  catch { const range=document.createRange();range.selectNodeContents(reference);const selection=getSelection();selection.removeAllRanges();selection.addRange(range);copy.textContent='Reference selected'; }
  document.getElementById('copy-status').textContent=copy.textContent;
};
const {qwen} = await loadData('gallery');
const excerpts={morning:'a dark green sign reading exactly “MORNING BREW”',deer:'a white deer beside a stream in a deep green forest',temple:'a Japanese mountain temple framed by red maple leaves',bird:'exactly two small blue birds perched on opposite sides of a woven nest'};
const samples=Object.keys(excerpts);
let position=0;
function showPrompt(delta) {
  position=(position+delta+samples.length)%samples.length;
  const slug=samples[position],r=qwen.find(r=>r.slug===slug);
  for (const fig of document.querySelectorAll('.hero-images figure')) {
    const method=fig.dataset.method,img=fig.querySelector('img');
    img.src=r.images[method].preview;
    img.alt=fig.querySelector('.hero-method-name').textContent+' · '+r.images[method].alt;
  }
  document.getElementById('hero-excerpt').textContent=excerpts[slug];
  document.getElementById('hero-position').textContent=(position+1)+' / '+samples.length;
}
for (const b of document.querySelectorAll('[data-hero-step]')) b.onclick=()=>showPrompt(Number(b.dataset.heroStep));
document.querySelector('.hero-paging').hidden=false;
document.getElementById('open-gallery').onclick=()=>document.dispatchEvent(new CustomEvent('tinyloop:prompt',{detail:samples[position]}));
