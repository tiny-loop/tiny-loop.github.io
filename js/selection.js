const figure = document.querySelector('.selection-native');
const toggle = figure.querySelector('#selection-play');
const ns = 'http://www.w3.org/2000/svg';
const block = (id,x,y) => `<g class="selection-block" data-selection-block="${id}"><rect x="${x}" y="${y}" width="40" height="32" rx="6"/><text x="${x+20}" y="${y+21}" text-anchor="middle">B${id}</text></g>`;
const dense = Array.from({length:6},(_,i)=>block(i+1,8+i*48,22)).join('');
const student = [1,4,5].map((id,i)=>block(id,32+i*88,157)).join('');
const masks = [1,0,0,1,1,0].map((v,i)=>`<text class="selection-mask" x="${28+i*48}" y="119" text-anchor="middle">${v}</text>`).join('');
figure.querySelector('#selection-pruning').innerHTML = `<svg viewBox="0 0 300 235" role="img" aria-label="Group six blocks into pairs, learn masks, retain B1, B4 and B5"><path class="selection-line" d="M8 38H288"/>${dense}<g class="selection-groups">${[0,1,2].map(i=>`<rect x="${3+i*96}" y="16" width="91" height="45" rx="9" fill="none" stroke="#8ca7b8" stroke-dasharray="4 3"/>`).join('')}</g><text x="150" y="86" text-anchor="middle">Gumbel–Softmax masks</text>${masks}<path class="selection-line" d="M150 127v22"/>${student}<text x="150" y="220" text-anchor="middle">Retained pretrained weights</text></svg>`;
figure.querySelector('#selection-gates').innerHTML = `<svg viewBox="0 0 330 235" role="img" aria-label="Ordered gates select a prefix of shared block executions"><text x="165" y="18" text-anchor="middle">Shared Bᵢ weights</text><path d="M44 42V29H270V42" fill="none" stroke="#8e78ba" stroke-dasharray="4 3"/><path class="selection-line" d="M12 78H317"/>${[0,1,2].map(i=>`<g data-gate-pass="${i}">${block('ᵢ',25+i*111,62)}<text x="${45+i*111}" y="117" text-anchor="middle">Pass ${i+1}</text></g>`).join('')}<g>${[0,1].map(i=>`<rect class="selection-gate" data-gate="${i}" x="${83+i*111}" y="62" width="25" height="32" rx="5"/>`).join('')}</g><text id="selection-logits" x="165" y="151" text-anchor="middle">a = [0, 0] → g = [1, 0, 0]</text><text id="selection-executions" class="selection-count" x="165" y="190" text-anchor="middle">K = 1</text><text x="165" y="220" text-anchor="middle">First application always runs</text><circle class="selection-flow" r="5" cx="18" cy="78"/></svg>`;
figure.querySelector('#selection-budget').innerHTML = `<svg viewBox="0 0 270 235" role="img" aria-label="One-sided budget loss is zero below the target, positive above it"><text x="12" y="30">Mean soft executions per block</text><path class="selection-line" d="M16 100H250"/><rect class="selection-budget-bar" x="16" y="65" width="140" height="34" rx="5" fill="#93c7ac"/><path d="M172 48V124" stroke="#7860ad" stroke-width="2" stroke-dasharray="5 3"/><text x="172" y="145" text-anchor="middle">Target: 2.0</text><text id="selection-mean" class="selection-count" x="16" y="57">1.8</text><text id="selection-penalty" x="135" y="187" text-anchor="middle">No penalty</text><text x="135" y="220" text-anchor="middle">[max(0, mean − target)]²</text></svg>`;
const captions = [
  'Start from pretrained blocks; group adjacent pairs.',
  'Learn a mask: keep one block per group, preserve order.',
  'Export B1, B4 and B5. Search adapters are discarded for recovery.',
  'a = [0, 0]: only the first pass runs.',
  'a = [0, 1]: a later open gate cannot bypass an earlier closed gate.',
  'a = [1, 0]: run the same weights twice.',
  'a = [1, 1]: run the same weights three times.',
  'Mean 1.8 ≤ target 2.0: no budget penalty.',
  'Mean 2.5 > target 2.0: penalize only the excess.'
];
const configs = [[0,0],[0,1],[1,0],[1,1]];
const motion = matchMedia('(prefers-reduced-motion: reduce)');
let playing = !motion.matches, visible = false, state = 0, elapsed = 0, last = 0;
function render() {
  const pruning = state >= 1;
  figure.querySelector('.selection-groups').style.opacity = '1';
  figure.querySelectorAll('.selection-mask').forEach(node=>node.style.opacity=pruning?'1':'.15');
  const source = figure.querySelector('#selection-pruning svg');
  [...source.querySelectorAll('.selection-block')].forEach((node,i)=>{
    node.classList.toggle('is-cut', i<6 && pruning && ![0,3,4].includes(i));
    node.classList.toggle('is-chosen', pruning && (i>=6 || [0,3,4].includes(i)));
    if(i>=6)node.style.opacity=state>=2?'1':'.1';
  });
  const a = configs[Math.max(0,Math.min(3,state-3))];
  const k = 1 + a[0] + a[0]*a[1];
  figure.querySelector('#selection-logits').textContent = `a = [${a.join(', ')}] → g = [1, ${a[0]}, ${a[0]*a[1]}]`;
  figure.querySelector('#selection-executions').textContent=`K = ${k}`;
  figure.querySelectorAll('[data-gate]').forEach((node,i)=>node.classList.toggle('is-closed',!a[i]));
  figure.querySelectorAll('[data-gate-pass]').forEach((node,i)=>node.style.opacity=i<k?'1':'.18');
  const excess = state===8;
  figure.querySelector('.selection-budget-bar').setAttribute('width',excess?'195':'140.4');
  figure.querySelector('.selection-budget-bar').setAttribute('fill',excess?'#e793a2':'#93c7ac');
  figure.querySelector('#selection-mean').textContent=excess?'2.5':'1.8';
  figure.querySelector('#selection-penalty').textContent=excess?'Penalty: (2.5 − 2.0)² = 0.25':'No penalty';
  figure.querySelectorAll('.selection-panel').forEach((node,i)=>node.classList.toggle('is-muted',i!==(state<3?0:state<7?1:2)));
  figure.querySelector('#selection-caption').textContent=captions[state];
}
function updatePlay(){toggle.textContent=playing?'Pause':'Play';toggle.setAttribute('aria-pressed',String(playing));}
toggle.addEventListener('click',()=>{playing=!playing;last=0;updatePlay();});
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;},{threshold:.15}).observe(figure);
motion.addEventListener('change',()=>{if(motion.matches){playing=false;updatePlay();}});
function tick(now){
 if(playing&&visible&&!document.hidden){
  if(last)elapsed+=Math.min(100,now-last);
  if(elapsed>=2200){elapsed=0;state=(state+1)%captions.length;render();}
  const a=configs[Math.max(0,Math.min(3,state-3))],k=1+a[0]+a[0]*a[1];
  const particle=figure.querySelector('.selection-flow');particle.setAttribute('cx',String(18+(elapsed/2200)*(50+(k-1)*111)));particle.style.opacity=state>=3&&state<=6?'1':'0';
  last=now;
 }else last=0;
 requestAnimationFrame(tick);
}
render();updatePlay();requestAnimationFrame(tick);
