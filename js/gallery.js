import {loadData} from './shared.js';
const data = await loadData('gallery');
const names = {qwenimage:'Qwen-Image', tinyfusion:'TinyFusion', tinyloop:'TinyLoop'};
const el = id => document.getElementById(id);
const picker = el('gallery-prompt');
const layout = el('gallery-layout');
const first = el('gallery-a');
const second = el('gallery-b');
const images = el('gallery-images');
const dialog = el('image-dialog');
const strip = document.querySelector('.prompt-strip');
second.value = 'tinyloop';
function record() { return data.qwen.find(r => r.slug === picker.value); }
function show() {
  const r = record();
  if (first.value === second.value) second.value = Object.keys(names).find(k => k !== first.value);
  const visible = layout.value === 'all' ? Object.keys(names) : layout.value === 'pair' ? [first.value, second.value] : [first.value];
  el('method-a-label').hidden = layout.value === 'all';
  el('method-b-label').hidden = layout.value !== 'pair';
  for (const option of second.options) option.disabled = option.value === first.value;
  images.style.setProperty('--columns',visible.length);
  for (const figure of images.querySelectorAll('figure')) {
    const key = figure.dataset.method;
    figure.hidden = !visible.includes(key);
    figure.style.order = visible.indexOf(key);
    const a = figure.querySelector('a');
    const img = a.querySelector('img');
    a.href = r.images[key].src;
    img.src = r.images[key].preview;
    img.alt = names[key] + ' · ' + r.images[key].alt;
    a.setAttribute('aria-label', 'Inspect ' + img.alt);
  }
  el('full-prompt').textContent = r.prompt;
  strip.querySelectorAll('button').forEach(button => {
    button.setAttribute('aria-pressed', String(button.dataset.promptSlug === picker.value));
  });
  el('qwen-source').textContent = r.source + ' · Prompt-matched generations · Supplied images 1024 × 1024';
}
function advance(direction) {
  picker.selectedIndex = (picker.selectedIndex + direction + picker.length) % picker.length;
  show();
}
for (const select of [picker,layout,first,second]) select.addEventListener('change', show);
strip.addEventListener('click', event => {
  const button = event.target.closest('button');
  if (button) { picker.value = button.dataset.promptSlug; show(); }
});
strip.hidden = false;
el('prompt-prev').onclick = () => advance(-1);
el('prompt-next').onclick = () => advance(1);
document.addEventListener('tinyloop:prompt', event => {
  if (data.qwen.some(r => r.slug === event.detail)) { picker.value=event.detail; show(); }
});
function inspect(src, title, prompt, width, description) {
  const img = el('inspected-image');
  img.src = src;
  img.alt = description;
  el('image-title').textContent = title;
  el('image-size').textContent = width + ' × ' + width + ' · Original PNG';
  el('image-prompt').textContent = prompt;
  el('image-zoom').setAttribute('aria-pressed','false');
  dialog.classList.remove('native');
  dialog.showModal();
  el('image-close').focus();
}
el('gallery').addEventListener('click', event => {
  if (event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
  const link = event.target.closest('a[data-inspect]');
  if (!link) return;
  event.preventDefault();
  const r = record();
  const description = link.querySelector('img').alt;
  inspect(link.href, names[link.dataset.inspect]+' · '+r.label,r.prompt,1024,description);
});
el('image-zoom').onclick = () => el('image-zoom').setAttribute('aria-pressed', String(dialog.classList.toggle('native')));
el('image-close').onclick = () => dialog.close();
dialog.addEventListener('click', e => { if(e.target===dialog) dialog.close(); });
dialog.addEventListener('close', () => el('inspected-image').removeAttribute('src'));
document.querySelector('.gallery-controls').hidden = false;
show();
