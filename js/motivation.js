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
}
function updatePlay() {
  play.textContent = playing ? 'Ⅱ' : '▶';
  play.setAttribute('aria-label', playing ? 'Pause motivation animation' : 'Play motivation animation');
  play.setAttribute('aria-pressed', String(playing));
}
play.addEventListener('click', () => { playing = !playing; last = 0; updatePlay(); });
stages.forEach((button, i) => button.addEventListener('click', () => { setPhase(i); playing = false; updatePlay(); }));
new ResizeObserver(() => {
  const height = gallery.getBoundingClientRect().height;
  if (height > 0) { card.style.setProperty('--gallery-height', `${height}px`); card.classList.toggle('is-compact', height < 340); }
}).observe(gallery);
new IntersectionObserver(entries => { visible = entries[0].isIntersecting; last = 0; }, {threshold:.15}).observe(card);
motion.addEventListener('change', () => { if (motion.matches) { playing = false; updatePlay(); } });
function frame(now) {
  if (playing && visible && !document.hidden) {
    if (last) elapsed += Math.min(now - last, 100);
    if (elapsed >= 3600) setPhase((phase + 1) % 3);
    const progress = elapsed / 3600;
    const sequence = phase === 0 ? [0,1,2,3,4,5] : phase === 1 ? kept : [0,2,2,2,5,5];
    const current = sequence[Math.min(sequence.length - 1, Math.floor(progress * sequence.length))];
    blocks.forEach((block, i) => block.classList.toggle('is-running', i === current));
    const x = phase === 0 ? 12 + progress * 405 : 50 + progress * 335;
    dot.setAttribute('cx', String(x));
    last = now;
  } else last = 0;
  requestAnimationFrame(frame);
}
setPhase(0); updatePlay(); requestAnimationFrame(frame);
