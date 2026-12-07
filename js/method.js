const module = document.querySelector('#method');
const buttons = [...module.querySelectorAll('[data-step]')];
const panels = [...module.querySelectorAll('.method-panel')];
const pager = module.querySelector('.method-prevnext');
let step = 0;
let elapsed = 0;
function select(index) {
  step = index;
  elapsed = 0;
  buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(i === step)));
  panels.forEach((panel, i) => { panel.hidden = i !== step; });
  pager.querySelector('[data-move="-1"]').disabled = step === 0;
  pager.querySelector('[data-move="1"]').disabled = step === panels.length - 1;
}
buttons.forEach((button, i) => button.addEventListener('click', () => select(i)));
pager.addEventListener('click', event => {
  const direction = event.target.closest('[data-move]')?.dataset.move;
  if (direction) select(step + Number(direction));
});
const prefix = module.querySelector('#prefix-count');
function updatePrefix() {
  module.querySelectorAll('[data-application]').forEach(group => {
    group.classList.toggle('skipped', Number(group.dataset.application) > Number(prefix.value));
  });
}
prefix.addEventListener('change', updatePrefix);
updatePrefix();
const groupSelector = module.querySelector('#prune-group');
const retained = [0, 2, 5];
groupSelector.addEventListener('change', () => {
  const value = groupSelector.value;
  module.querySelectorAll('[data-prune-group]').forEach(group => {
    group.classList.toggle('muted-path', value !== 'all' && group.dataset.pruneGroup !== value);
  });
  const group = Number(value);
  module.querySelector('#prune-trace').textContent = value === 'all' ? '' :
    'Group ' + (group + 1) + ' contains B' + group * 2 + ' and B' + (group * 2 + 1) +
    '. This example retains B' + retained[group] + '.';
});
const signalSelector = module.querySelector('#recovery-signal');
signalSelector.addEventListener('change', () => {
  const value = signalSelector.value;
  module.querySelectorAll('[data-supervision]').forEach(path => {
    path.classList.toggle('muted-path', value !== 'both' && path.dataset.supervision !== value);
  });
  module.querySelector('#recovery-trace').textContent = {
    both: '',
    feature: 'Compare the final student application in a group with the teacher output at the end of that group.',
    output: 'Compare the student’s final prediction with the frozen teacher’s prediction on the same noisy input.'
  }[value];
});
module.querySelectorAll('.js-control').forEach(label => label.hidden = false);
module.querySelector('.method-tabs').hidden = pager.hidden = false;
select(0);


// Animate the illustrative diagrams only while the section is in view.
const play = module.querySelector('#method-play');
const replay = module.querySelector('#method-replay');
const progress = module.querySelector('.method-progress span');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = false, inView = false, started = false, lastFrame = 0;
const duration = 6400;
const originals = [...panels[0].querySelectorAll('.original')];
const kept = [...panels[0].querySelectorAll('.kept')];
const applications = [...panels[1].querySelectorAll('[data-application]')];
const signals = [...panels[2].querySelectorAll('[data-supervision]')];
const svgNS = 'http://www.w3.org/2000/svg';
function particle(svg) {
  const dot = document.createElementNS(svgNS, 'circle');
  dot.setAttribute('r', '5');
  dot.setAttribute('class', 'flow-dot');
  dot.setAttribute('aria-hidden', 'true');
  svg.append(dot);
  return dot;
}
const loopDot = particle(panels[1].querySelector('svg'));
const featureDot = particle(panels[2].querySelector('svg'));
const outputDot = particle(panels[2].querySelector('svg'));
function setPlaying(value) {
  playing = value;
  play.textContent = value ? 'Pause' : 'Play explanation';
  play.setAttribute('aria-pressed', String(value));
  lastFrame = 0;
}
function draw(fraction) {
  progress.style.width = `${((step + fraction) / 3) * 100}%`;
  const pruning = fraction > .24;
  const flow = Math.min(fraction / .85, 1);
  loopDot.setAttribute('cx', String(20 + flow * (71 + 122 * (Number(prefix.value) - 1))));
  loopDot.setAttribute('cy', '102');
  loopDot.style.opacity = step === 1 && fraction < .95 ? '1' : '0';
  [featureDot, outputDot].forEach((dot, i) => {
    const signal = i === 0 ? 'feature' : 'output';
    dot.setAttribute('cx', i === 0 ? '189' : '418');
    dot.setAttribute('cy', String(85 + ((fraction * 3) % 1) * 58));
    dot.style.opacity = step === 2 && (signalSelector.value === 'both' || signalSelector.value === signal) ? '1' : '0';
  });
  originals.forEach((node, i) => {
    node.classList.toggle('anim-discard', step === 0 && pruning && ![0, 2, 5].includes(i));
    node.classList.toggle('anim-active', step === 0 && pruning && [0, 2, 5].includes(i));
  });
  kept.forEach(node => node.classList.toggle('anim-wait', step === 0 && !pruning));
  const count = Number(prefix.value);
  const pass = Math.min(count, Math.floor(fraction * (count + 1)) + 1);
  applications.forEach((node, i) => {
    node.classList.toggle('anim-active', step === 1 && i + 1 === pass && i < count);
    node.classList.toggle('anim-wait', step === 1 && i + 1 > pass && i < count);
  });
  signals.forEach((node, i) => node.classList.toggle('anim-signal', step === 2 && fraction > .2 && Math.floor(fraction * 8) % 2 === i));
}
function frame(now) {
  if (playing && inView && !document.hidden) {
    if (lastFrame) elapsed += Math.min(now - lastFrame, 100);
    if (elapsed >= duration) {
      if (step < 2) select(step + 1);
      else { elapsed = duration; setPlaying(false); }
    }
    draw(Math.min(elapsed / duration, 1));
    lastFrame = now;
  } else lastFrame = 0;
  requestAnimationFrame(frame);
}
play.addEventListener('click', () => {
  if (!playing && elapsed >= duration) select(0);
  setPlaying(!playing);
});
replay.addEventListener('click', () => { select(0); draw(0); setPlaying(true); });
buttons.forEach(button => button.addEventListener('click', () => draw(0)));
pager.addEventListener('click', () => draw(0));
prefix.addEventListener('change', () => { elapsed = 0; draw(0); });
new IntersectionObserver(entries => {
  inView = entries[0].isIntersecting;
  if (inView && !started) {
    started = true;
    if (!reducedMotion.matches) { draw(0); setPlaying(true); }
  }
}, {threshold:.25}).observe(module);
reducedMotion.addEventListener('change', () => { if (reducedMotion.matches) setPlaying(false); });
module.querySelector('.method-playback').hidden = false;
requestAnimationFrame(frame);
