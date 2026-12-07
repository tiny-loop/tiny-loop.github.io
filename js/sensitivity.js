import {loadData} from './shared.js';
const data = await loadData('sensitivity');
const figure = document.querySelector('.sensitivity-native');
const toggle = document.querySelector('#sensitivity-play');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !motion.matches, visible = false, frame = 0, timer;
const xBlock = i => 43 + i * 24;
const yBlock = value => 145 - Math.max(-17, Math.min(15, value)) * 6;
const xLoop = i => 50 + i * 82;
const yLoop = value => 247 - value * 13;
const formatted = (value, exact = true) => (exact ? '' : '≈ ') + (value > 0 ? '+' : '') + value.toFixed(exact ? 2 : 1).replace('-', '−');
const blockMarks = data.blocks.map((row, i) => {
  const x = xBlock(i), y = yBlock(row.improvement);
  const color = row.improvement < 0 ? '#a87761' : row.id === 20 ? '#ed7b3c' : '#ed7b3c';
  return `<g class="sens-point" data-block-index="${i}" role="button" tabindex="0" aria-label="Block ${row.id}: ${formatted(row.improvement,row.exact)} FID improvement${row.improvement < -17 ? ', off scale' : ''}"><title>Block ${row.id}: ${formatted(row.improvement,row.exact)}</title><path class="sens-stem" d="M${x} 145V${y}" stroke="${color}"/><circle cx="${x}" cy="${y}" r="5" fill="${color}"/>${row.improvement < -17 ? `<path d="M${x-6} ${y-3}l6 10 6-10" fill="${color}"/>` : ''}<text x="${x}" y="274" text-anchor="middle">${row.id}</text></g>`;
}).join('');
const blockGrid = [-15,-10,-5,0,5,10,15].map(n => `<path class="${n===0?'sens-zero':'sens-grid'}" d="M34 ${yBlock(n)}H318"/><text x="26" y="${yBlock(n)+4}" text-anchor="end">${n}</text>`).join('');
document.querySelector('#sensitivity-block-chart').innerHTML = `<svg viewBox="0 0 330 305" role="group" aria-label="Block-wise looping sensitivity, Figure 2">${blockGrid}${blockMarks}<text x="174" y="299" text-anchor="middle">Original block ID · K = 2</text><text x="42" y="256" style="fill:#bc506a;font-size:11px">B0: −74.92 · off scale</text></svg>`;
const loopGrid = [0,5,10,15].map(n => `<path class="${n===0?'sens-zero':'sens-grid'}" d="M38 ${yLoop(n)}H310"/><text x="29" y="${yLoop(n)+4}" text-anchor="end">${n}</text>`).join('');
const loopMarks = data.loopCounts.map((row,i) => `<g class="sens-point" data-loop-index="${i}" role="button" tabindex="0" aria-label="Block 20, ${row.count} executions: ${formatted(row.improvement)}"><circle cx="${xLoop(i)}" cy="${yLoop(row.improvement)}" r="5" fill="#ffdbc2"/><text x="${xLoop(i)}" y="274" text-anchor="middle">${row.count}</text><text x="${xLoop(i)}" y="${yLoop(row.improvement)-15}" text-anchor="middle" style="font-size:11px">${formatted(row.improvement)}</text></g>`).join('');
document.querySelector('#sensitivity-loop-chart').innerHTML = `<svg viewBox="0 0 330 305" role="group" aria-label="Loop-count sensitivity for block 20, Figure 2">${loopGrid}<polyline class="sens-curve"/><g>${loopMarks}</g><circle class="sens-loop-marker" r="7"/><text x="174" y="299" text-anchor="middle">Executions K · block 20</text></svg>`;
const blockPoints = [...figure.querySelectorAll('[data-block-index]')];
const loopPoints = [...figure.querySelectorAll('[data-loop-index]')];
function showBlock(index) {
  const row = data.blocks[index];
  blockPoints.forEach((node,i) => node.classList.toggle('is-active',i===index));
  document.querySelector('#sensitivity-block-readout').textContent = `Block ${row.id} · ${formatted(row.improvement,row.exact)} FID improvement`;
}
function showLoop(index) {
  const row = data.loopCounts[index];
  loopPoints.forEach((node,i) => node.classList.toggle('is-active',i===index));
  figure.querySelector('.sens-curve').setAttribute('points', data.loopCounts.slice(0,index+1).map((v,i)=>`${xLoop(i)},${yLoop(v.improvement)}`).join(' '));
  const marker = figure.querySelector('.sens-loop-marker');
  marker.setAttribute('cx',xLoop(index)); marker.setAttribute('cy',yLoop(row.improvement));
  document.querySelector('#sensitivity-loop-readout').textContent = `Block 20 · K = ${row.count} · ${formatted(row.improvement)}`;
}
function showFrame() {
  if (frame < data.blocks.length) { showBlock(frame); showLoop(0); }
  else { showBlock(10); showLoop(frame-data.blocks.length); }
}
function schedule() {
  clearTimeout(timer);
  toggle.textContent = playing ? 'Pause' : 'Play';
  toggle.setAttribute('aria-pressed',String(playing));
  if (!playing || !visible || document.hidden) return;
  timer = setTimeout(() => {
    frame = (frame + 1) % (data.blocks.length + data.loopCounts.length);
    showFrame(); schedule();
  },frame < data.blocks.length ? 850 : 1500);
}
toggle.addEventListener('click', () => {playing = !playing; schedule();});
function inspect(event) {
  const target = event.target.closest('[data-block-index],[data-loop-index]');
  if (!target) return;
  playing = false;
  if (target.dataset.blockIndex !== undefined) { frame = Number(target.dataset.blockIndex); showBlock(frame); }
  else { frame = data.blocks.length + Number(target.dataset.loopIndex); showBlock(10); showLoop(Number(target.dataset.loopIndex)); }
  schedule();
}
figure.addEventListener('click',inspect);
figure.addEventListener('keydown', event => {
  if ((event.key==='Enter'||event.key===' ') && event.target.matches('.sens-point')) {event.preventDefault();inspect(event);}
});
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;schedule();},{threshold:.15}).observe(figure);
document.addEventListener('visibilitychange',schedule);
motion.addEventListener('change',()=>{if(motion.matches){playing=false;schedule();}});
if (playing) showFrame();
else {showBlock(10); showLoop(3);}
schedule();
