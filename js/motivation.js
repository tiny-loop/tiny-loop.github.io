const card = document.querySelector('.motivation-card');
const gallery = document.querySelector('.hero-gallery');
const blocks = [...card.querySelectorAll('.mot-block')];
const stages = [...card.querySelectorAll('[data-mot-step]')];
const play = card.querySelector('#mot-play');
const note = card.querySelector('#mot-scene-note');
const dot = card.querySelector('.mot-particle');
const motion = matchMedia('(prefers-reduced-motion: reduce)');
const kept = [0, 2, 5];
const notes = ['Full depth · many weights', 'Keep fewer weights · quality drops', 'Same weights · selective reuse improves quality'];
let phase = 0, elapsed = 0, last = 0, visible = false, playing = !motion.matches;

const loopPaths = {2: card.querySelector('#mot-loop-b3'), 5: card.querySelector('#mot-loop-b6')};
const counters = [...card.querySelectorAll('[data-counter]')];
// Every execution traverses the very same block; loop arcs return to its input.
const reuseTimeline = [
  {kind:'line', from:24, to:50, duration:450},
  {kind:'run', block:0, pass:1, total:1, from:50, to:105, duration:950},
  {kind:'line', from:105, to:190, duration:600},
  {kind:'run', block:2, pass:1, total:3, from:190, to:245, duration:950},
  {kind:'loop', block:2, pass:2, total:3, duration:1150},
  {kind:'run', block:2, pass:2, total:3, from:190, to:245, duration:950},
  {kind:'loop', block:2, pass:3, total:3, duration:1150},
  {kind:'run', block:2, pass:3, total:3, from:190, to:245, duration:950},
  {kind:'line', from:245, to:330, duration:650},
  {kind:'run', block:5, pass:1, total:2, from:330, to:385, duration:950},
  {kind:'loop', block:5, pass:2, total:2, duration:1150},
  {kind:'run', block:5, pass:2, total:2, from:330, to:385, duration:950},
  {kind:'line', from:385, to:413, duration:450},
  {kind:'hold', duration:1300}
];
const reuseDuration = reuseTimeline.reduce((sum, part) => sum + part.duration, 0);
function drawReuse(time) {
  let remaining = time, index = 0;
  while (index < reuseTimeline.length - 1 && remaining >= reuseTimeline[index].duration) remaining -= reuseTimeline[index++].duration;
  const segment = reuseTimeline[index];
  const t = Math.min(remaining / segment.duration, 1);
  blocks.forEach((block, i) => block.classList.toggle('is-running', segment.kind === 'run' && i === segment.block));
  Object.entries(loopPaths).forEach(([id, path]) => path.classList.toggle('is-flowing', segment.kind === 'loop' && Number(id) === segment.block));
  if (segment.kind === 'loop') {
    const path = loopPaths[segment.block];
    const point = path.getPointAtLength(path.getTotalLength() * t);
    dot.setAttribute('cx', String(point.x)); dot.setAttribute('cy', String(point.y));
  } else if (segment.from !== undefined) {
    dot.setAttribute('cx', String(segment.from + (segment.to - segment.from) * t)); dot.setAttribute('cy', '65');
  }
  dot.style.opacity = segment.kind === 'hold' ? '0' : '1';
  const counts = {0:0, 2:0, 5:0};
  reuseTimeline.slice(0,index+1).forEach(part => { if (part.kind === 'run') counts[part.block] = part.pass; });
  counters.forEach(counter => {
    const id = Number(counter.dataset.counter), total = id === 0 ? 1 : id === 2 ? 3 : 2;
    counter.textContent = `${counts[id]} / ${total}`;
    counter.classList.toggle('is-counting', id === segment.block);
  });
  if (segment.kind === 'run') note.textContent = `B${segment.block+1} · execution ${segment.pass} / ${segment.total} · same weights`;
  else if (segment.kind === 'loop') note.textContent = `Loop back → B${segment.block+1} again`;
  else if (segment.kind === 'hold') note.textContent = '3 stored blocks → 6 executions · shared weights';
  else note.textContent = 'Pass the output to the next retained block';
}

function setPhase(index) {
  phase = index; elapsed = 0;
  card.dataset.phase = String(index);
  stages.forEach((button, i) => button.setAttribute('aria-pressed', String(i === phase)));
  blocks.forEach((block, i) => {
    const retain = kept.includes(i);
    const x = phase === 0 || !retain ? 12 + i * 70 : 50 + kept.indexOf(i) * 140;
    block.setAttribute('transform', `translate(${x} 46)`);
    block.style.opacity = phase === 0 || retain ? '1' : '0';
    block.classList.remove('is-running');
  });
  note.textContent = notes[index];
  dot.setAttribute('cy', '65'); dot.style.opacity = '1';
  Object.values(loopPaths).forEach(path => path.classList.remove('is-flowing'));
  if (index === 2) drawReuse(0);
}
function updatePlay() {
  play.textContent = playing ? 'Ⅱ' : '▶';
  play.setAttribute('aria-label', playing ? 'Pause motivation animation' : 'Play motivation animation');
  play.setAttribute('aria-pressed', String(playing));
}
play.addEventListener('click', () => { playing = !playing; last = 0; updatePlay(); });
stages.forEach((button, i) => button.addEventListener('click', () => { setPhase(i); playing = !motion.matches; last = 0; updatePlay(); }));
new ResizeObserver(() => {
  const height = gallery.getBoundingClientRect().height;
  if (height > 0) { card.style.setProperty('--gallery-height', `${height}px`); card.classList.toggle('is-compact', height < 340); }
}).observe(gallery);
new IntersectionObserver(entries => { visible = entries[0].isIntersecting; last = 0; }, {threshold:.15}).observe(card);
motion.addEventListener('change', () => { if (motion.matches) { playing = false; updatePlay(); } });
function frame(now) {
  if (playing && visible && !document.hidden) {
    if (last) elapsed += Math.min(now - last, 100);
    const duration = phase === 2 ? reuseDuration : 3600;
    if (elapsed >= duration) setPhase((phase + 1) % 3);
    if (phase === 2) drawReuse(elapsed);
    else {
      const progress = elapsed / 3600;
      const sequence = phase === 0 ? [0,1,2,3,4,5] : kept;
      const current = sequence[Math.min(sequence.length - 1, Math.floor(progress * sequence.length))];
      blocks.forEach((block, i) => block.classList.toggle('is-running', i === current));
      dot.setAttribute('cx', String(phase === 0 ? 12 + progress * 405 : 50 + progress * 335));
    }
    last = now;
  } else last = 0;
  requestAnimationFrame(frame);
}
setPhase(0); updatePlay(); requestAnimationFrame(frame);
