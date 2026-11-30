const module = document.querySelector('#method');
const buttons = [...module.querySelectorAll('[data-step]')];
const panels = [...module.querySelectorAll('.method-panel')];
const pager = module.querySelector('.method-prevnext');
let step = 0;
function select(index) {
  step = index;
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
