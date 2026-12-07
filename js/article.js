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
for (const b of document.querySelectorAll('[data-hero-step]')) b.onclick=()=>{showPrompt(Number(b.dataset.heroStep)); scheduleSlide();};
document.querySelector('.hero-paging').hidden=false;
document.getElementById('open-gallery').onclick=()=>document.dispatchEvent(new CustomEvent('tinyloop:prompt',{detail:samples[position]}));


const heroGallery = document.querySelector('.hero-gallery');
const autoplay = document.getElementById('hero-autoplay');
const slideMotion = matchMedia('(prefers-reduced-motion: reduce)');
let autoEnabled = !slideMotion.matches;
let hovered = false, focused = false, heroInView = false, slideTimer;
function updateAutoplay() {
  autoplay.textContent = autoEnabled ? 'Ⅱ' : '▶';
  autoplay.setAttribute('aria-label', autoEnabled ? 'Pause slideshow' : 'Play slideshow');
  autoplay.setAttribute('aria-pressed', String(autoEnabled));
}
function scheduleSlide() {
  clearTimeout(slideTimer);
  if (!autoEnabled || hovered || focused || !heroInView || document.hidden) return;
  slideTimer = setTimeout(() => { showPrompt(1); scheduleSlide(); }, 5000);
}
autoplay.addEventListener('click', () => { autoEnabled = !autoEnabled; updateAutoplay(); scheduleSlide(); });
heroGallery.addEventListener('mouseenter', () => { hovered = true; scheduleSlide(); });
heroGallery.addEventListener('mouseleave', () => { hovered = false; scheduleSlide(); });
heroGallery.addEventListener('focusin', () => { focused = true; scheduleSlide(); });
heroGallery.addEventListener('focusout', event => {
  focused = heroGallery.contains(event.relatedTarget);
  scheduleSlide();
});
document.addEventListener('visibilitychange', scheduleSlide);
new IntersectionObserver(entries => { heroInView = entries[0].isIntersecting; scheduleSlide(); }, {threshold:.2}).observe(heroGallery);
slideMotion.addEventListener('change', () => { if (slideMotion.matches) { autoEnabled = false; updateAutoplay(); scheduleSlide(); } });
// Preload the small previews to keep the three comparisons in sync.
for (const slug of samples) {
  const record = qwen.find(row => row.slug === slug);
  for (const method of ['qwenimage', 'tinyfusion', 'tinyloop']) {
    const preview = new Image();
    preview.src = record.images[method].preview;
  }
}
updateAutoplay();
