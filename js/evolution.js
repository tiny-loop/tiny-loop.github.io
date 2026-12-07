import {db, byId} from './experiments.js';
import {loadData} from './shared.js';

const {frames, blockIds} = await loadData('evolution');
const model = byId('evo-model');
const steps = [...document.querySelectorAll('[data-evo-stage]')];
let stage = 0;

function renderStage() {
  const config = db.records.find(row => row.model === model.value && row.method === 'TinyLoop' && row.ratio === '1:2');
  const blocks = db.architectures[config.configurationId].full_execution_map;
  const groups = new Map();
  let retained = 0, executions = 0;
  for (const block of blocks) {
    const count = stage === 0 ? 1 : stage === 1 ? Number(block.retained) : block.executions;
    if (count) retained++;
    executions += count;
    if (!groups.has(block.pruning_group)) groups.set(block.pruning_group, []);
    const label = 'Block '+block.original_id+', '+count+' applications';
    groups.get(block.pruning_group).push('<span class="evo-block" data-id="'+block.original_id+'" aria-label="'+label+'">'+
      '<small>'+block.original_id+'</small><b class="'+(count?'k'+count:'pruned')+'">'+(count?'×'+count:'–')+'</b></span>');
  }
  byId('evo-blocks').innerHTML = [...groups.values()].map(pair=>'<div class="evo-pair">'+pair.join('')+'</div>').join('');
  steps.forEach((button,i)=>button.setAttribute('aria-pressed',String(stage===i)));
  byId('evo-stage-caption').textContent = [
    'Each pretrained block runs once.',
    'One block per pair is retained. Hatched cells show the blocks bypassed.',
    'The exported student reuses the same weights on each additional pass.'
  ][stage];
  byId('evo-totals').textContent = retained+' unique blocks · '+executions+' total executions';
}
model.addEventListener('change',renderStage);
steps.forEach((button,i)=>button.addEventListener('click',()=>{stage=i;renderStage();}));
renderStage();

const chart = byId('evo-chart');
const range = byId('evo-iteration');
const play = byId('evo-play');
const colors = {2:'#91c5dd',3:'#28699a',4:'#17375b'};
const left = 35, top = 26, rowPitch = 17, plotTop = 207, plotBottom = 280;
const y = total => plotBottom-(total-29)/(56-29)*(plotBottom-plotTop);
let width, right, active = 0, timer;
const evolutionMotion = matchMedia('(prefers-reduced-motion: reduce)');
let wantPlayback = !evolutionMotion.matches, evolutionVisible = false, stageTicks = 0;
const x = i => left + i/(frames.length-1)*(right-left);
const dotY = row => top+row*rowPitch;
const fmt = n => n.toLocaleString('en-US');

function renderChart() {
  width = Math.max(250,chart.clientWidth);
  right = width-33;
  const marks = blockIds.map((id,row)=>{
    const dots = frames.map((f,i)=>'<circle cx="'+x(i)+'" cy="'+dotY(row)+'" r="'+Math.min(3.9,(right-left)/122)+'" fill="'+colors[f.counts[row]]+'"/>').join('');
    return '<text x="'+(left-10)+'" y="'+(dotY(row)+4)+'" text-anchor="end">'+id+'</text>'+dots+
      '<text class="evo-count" x="'+(right+9)+'" y="'+(dotY(row)+4)+'"></text>';
  }).join('');
  const guides = [29,40,55].map(total=>'<path class="evo-grid" d="M'+left+' '+y(total)+'H'+right+'"/>'+
    '<text x="'+(left-7)+'" y="'+(y(total)+4)+'" text-anchor="end">'+total+'</text>').join('');
  const ticks = [0,10,20,30,40,50].map(i=>'<text x="'+x(i)+'" y="301" text-anchor="middle">'+(i?i/10+'k':'0')+'</text>').join('');
  const line = frames.map((f,i)=>x(i)+','+y(f.total)).join(' ');
  chart.innerHTML = '<svg viewBox="0 0 '+width+' 308" role="img" aria-label="DiT block applications and total executions over 5,000 search iterations">'+
    '<text class="evo-axis-title" x="0" y="11">Original block</text>'+marks+
    '<text class="evo-axis-title" x="0" y="188">Total executions</text><text class="evo-total" x="'+right+'" y="188" text-anchor="end"></text>'+
    guides+'<polyline points="'+line+'" fill="none" stroke="#347397" stroke-width="2.5"/>'+ticks+
    '<path class="evo-cursor" stroke="#a43b3e" stroke-width="1.5" stroke-dasharray="3 3"/>'+
    '<circle class="evo-total-dot" r="4.5" fill="#a43b3e"/></svg>';
  updateFrame(active);
}

function updateFrame(index) {
  active = index;
  const frame = frames[index];
  range.value = frame.iteration;
  range.setAttribute('aria-valuetext',fmt(frame.iteration)+' iterations, '+frame.total+' total executions');
  byId('evo-position').textContent=fmt(frame.iteration);
  chart.querySelector('.evo-total').textContent=frame.total;
  chart.querySelectorAll('.evo-count').forEach((text,row)=>text.textContent='×'+frame.counts[row]);
  chart.querySelector('svg').setAttribute('aria-label','Iteration '+frame.iteration+', '+frame.total+' total executions. '+
    blockIds.map((id,row)=>'Block '+id+', '+frame.counts[row]+' applications').join('. '));
  const xx = x(index);
  chart.querySelector('.evo-cursor').setAttribute('d','M'+xx+' 17V'+(dotY(7)+7)+' M'+xx+' '+plotTop+'V'+plotBottom);
  const marker=chart.querySelector('.evo-total-dot');
  marker.setAttribute('cx',xx);
  marker.setAttribute('cy',y(frame.total));
  if (timer === undefined) play.textContent = index===frames.length-1 ? 'Replay search' : 'Play search';
}
function pause(user = true) {
  clearInterval(timer);
  timer=undefined;
  if (user) wantPlayback = false;
  play.textContent='Play search';
  play.setAttribute('aria-pressed','false');
}
function syncPlayback() {
  pause(false);
  if (!wantPlayback || !evolutionVisible || document.hidden) return;
  play.textContent='Pause';
  play.setAttribute('aria-pressed','true');
  timer=setInterval(()=>{
    updateFrame((active+1) % frames.length);
    if (++stageTicks >= 16) {
      stageTicks = 0;
      stage = (stage + 1) % steps.length;
      renderStage();
    }
  },190);
}
play.addEventListener('click',()=>{
  wantPlayback = !wantPlayback;
  syncPlayback();
});
range.addEventListener('input',()=>{pause();updateFrame(Number(range.value)/100);});
chart.addEventListener('click',event=>{
  const svg=chart.querySelector('svg');
  const coordinate=(event.clientX-svg.getBoundingClientRect().left)*width/svg.clientWidth;
  pause();
  updateFrame(Math.max(0,Math.min(frames.length-1,Math.round((coordinate-left)/(right-left)*(frames.length-1)))));
});
document.addEventListener('visibilitychange',syncPlayback);
window.addEventListener('pagehide',()=>pause(false));
window.addEventListener('pageshow',syncPlayback);
byId('evo-interactive').hidden=false;
renderChart();
new ResizeObserver(()=>{if(chart.clientWidth!==width)renderChart();}).observe(chart);

new IntersectionObserver(entries => {
  evolutionVisible = entries[0].isIntersecting;
  syncPlayback();
}, {threshold:.15}).observe(byId('evolution'));
evolutionMotion.addEventListener('change', () => {
  if (evolutionMotion.matches) { wantPlayback = false; syncPlayback(); }
});
