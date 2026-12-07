const figure = document.querySelector('.recovery-native');
const container = figure.querySelector('#recovery-diagram');
const block = (name,x,y,width=64) => `<g class="rec-block"><rect x="${x}" y="${y}" width="${width}" height="42" rx="8"/><text x="${x+width/2}" y="${y+27}">${name}</text></g>`;
const teacherBlocks = [150,230,390,470,630,710].map((x,i)=>block('B'+(i+1),x,85)).join('');
const studentBlocks = [200,440,680].map((x,i)=>block(['B1','B4','B5'][i],x,325)).join('');
const featurePaths = [330,570,810].map((x,i)=>`<path class="rec-signal" data-rec-signal="features" id="rec-feature-t${i}" d="M${x} 106V202"/><path class="rec-signal" data-rec-signal="features" id="rec-feature-s${i}" d="M${x} 346V246"/>`).join('');
container.innerHTML = `<svg viewBox="0 0 1040 485" role="img" aria-labelledby="rec-title rec-desc"><title id="rec-title">Teacher-guided student recovery training</title><desc id="rec-desc">A frozen six-block teacher and a trainable three-block looped student process the same input. Student group-end features and final predictions are aligned with the teacher. Generation loss and distillation losses update the student only.</desc><defs><marker id="rec-arrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto"><path d="M0 0L10 5L0 10Z" fill="#fe4a04"/></marker></defs>
<g class="rec-teacher"><rect class="rec-lane" x="125" y="34" width="785" height="121" rx="16"/><text class="rec-title" x="145" y="61">Dense teacher</text><text x="798" y="61">Frozen · no updates</text><path id="rec-forward-t" class="rec-wire" d="M130 106H968"/>${teacherBlocks}${block('Head',830,85,70)}${block('v̂T',950,85,64)}${[0,1,2].map(i=>`<rect x="${141+i*240}" y="77" width="166" height="58" rx="11" fill="none" stroke="#cfc2ba" stroke-dasharray="5 4"/>`).join('')}</g>
<g class="rec-student"><rect class="rec-lane" x="125" y="284" width="785" height="109" rx="16"/><text class="rec-title" x="145" y="309">Looped student</text><text x="785" y="309">Trainable weights</text><path id="rec-forward-s" class="rec-wire" d="M130 346H968"/>${studentBlocks}${block('Head',830,325,70)}${block('v̂S',950,325,64)}</g>
<g>${block('xₜ',14,205,64)}<path id="rec-input-t" class="rec-wire" d="M78 226H98V106H150"/><path id="rec-input-s" class="rec-wire" d="M78 226H98V346H200"/><text x="14" y="265">Same input</text></g>
${featurePaths}
<g class="rec-loss" data-rec-loss="features"><rect x="270" y="202" width="575" height="44" rx="9"/><text x="557" y="230" text-anchor="middle">Group-end feature alignment · Lfeat</text></g>
<path id="rec-output-t" class="rec-signal" data-rec-signal="outputs" d="M982 127V202"/><path id="rec-output-s" class="rec-signal" data-rec-signal="outputs" d="M982 325V246"/>
<g class="rec-loss" data-rec-loss="outputs"><rect x="918" y="202" width="112" height="44" rx="9"/><text x="974" y="221" text-anchor="middle">Output align</text><text x="974" y="239" text-anchor="middle">Lout</text></g>
<path id="rec-loop1" class="rec-loop" d="M264 346H280V267H184V346H200" marker-end="url(#rec-arrow)"/><path id="rec-loop2" class="rec-loop" d="M504 346H520V267H424V346H440" marker-end="url(#rec-arrow)"/><path id="rec-loop3" class="rec-loop" d="M744 346H760V267H664V346H680" marker-end="url(#rec-arrow)"/>
<text x="228" y="279">K₁</text><text x="468" y="279">K₄</text><text x="708" y="279">K₅</text>
<path id="rec-gt-path" class="rec-signal" data-rec-signal="generation" d="M982 367V410H892" marker-end="url(#rec-arrow)"/>
<g class="rec-loss" data-rec-loss="generation"><rect x="822" y="410" width="100" height="36" rx="8"/><text x="872" y="433" text-anchor="middle">LGT</text></g>
<path class="rec-signal" data-rec-signal="update" d="M270 224H112V428H330" marker-end="url(#rec-arrow)"/>
<path class="rec-signal" data-rec-signal="update" d="M1030 224H1034V460H800V428H780" marker-end="url(#rec-arrow)"/>
<path class="rec-signal" data-rec-signal="update" d="M822 428H780" marker-end="url(#rec-arrow)"/>
<g class="rec-loss" data-rec-loss="update"><rect x="330" y="410" width="450" height="36" rx="8"/><text x="555" y="433" text-anchor="middle">LGT + λout Lout + λfeat Lfeat</text></g>
<path id="rec-update-path" class="rec-signal" data-rec-signal="update" d="M555 446V468H232V369" marker-end="url(#rec-arrow)"/>
<text x="310" y="483">Update student parameters only</text><text x="131" y="184" style="font-size:12px">Same timestep &amp; conditioning</text>
<g id="rec-particles"></g></svg>`;
const svg = container.querySelector('svg');
const particleGroup = svg.querySelector('#rec-particles');
const ns = 'http://www.w3.org/2000/svg';
const dots = Array.from({length:6},()=>{const dot=document.createElementNS(ns,'circle');dot.setAttribute('class','rec-particle');dot.setAttribute('r','5');particleGroup.append(dot);return dot;});
const captions = [
  'Teacher and student receive the same noisy input, timestep and conditioning.',
  'The student reuses retained blocks; its architecture and reuse counts stay fixed.',
  'Compare each group’s final student application with the frozen teacher’s group endpoint.',
  'Align the student’s final prediction with the teacher’s prediction.',
  'The native generation loss supervises the student prediction.',
  'Combine generation and distillation losses. Update only student parameters.'
];
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let playing=!motion.matches, visible=false, state=0, elapsed=0, last=0;
const toggle=figure.querySelector('#recovery-play');
const buttons=[...figure.querySelectorAll('[data-rec-step]')];
const channels=['input','reuse','features','outputs','generation','update'];
function render(){
 buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===state)));
 figure.querySelector('#recovery-caption').textContent=captions[state];
 svg.querySelectorAll('[data-rec-loss]').forEach(node=>node.classList.toggle('is-active',node.dataset.recLoss===channels[state]));
 svg.querySelectorAll('[data-rec-signal]').forEach(node=>node.classList.toggle('is-active',node.dataset.recSignal===channels[state]));
 svg.querySelectorAll('.rec-loop').forEach(node=>node.classList.toggle('is-active',state===1));
 svg.querySelector('.rec-student').classList.toggle('is-updating',state===5);
}
function updatePlay(){toggle.textContent=playing?'Pause':'Play';toggle.setAttribute('aria-pressed',String(playing));}
function along(dot,id,progress){const path=svg.querySelector('#'+id);const p=path.getPointAtLength(path.getTotalLength()*progress);dot.setAttribute('cx',p.x);dot.setAttribute('cy',p.y);dot.style.opacity='1';}
function draw(progress){
 dots.forEach(dot=>dot.style.opacity='0');
 if(state===0){const input=progress<.27;const t=input?progress/.27:(progress-.27)/.73;along(dots[0],input?'rec-input-t':'rec-forward-t',t);along(dots[1],input?'rec-input-s':'rec-forward-s',t);}
 if(state===1){[1,2,3].forEach((id,i)=>along(dots[i],'rec-loop'+id,(progress*2)%1));}
 if(state===2){[0,1,2].forEach((id,i)=>{along(dots[i],'rec-feature-t'+id,progress);along(dots[i+3],'rec-feature-s'+id,progress);});}
 if(state===3){along(dots[0],'rec-output-t',progress);along(dots[1],'rec-output-s',progress);}
 if(state===4)along(dots[0],'rec-gt-path',progress);
 if(state===5)along(dots[0],'rec-update-path',progress);
}
toggle.addEventListener('click',()=>{playing=!playing;last=0;updatePlay();});
buttons.forEach((button,i)=>button.addEventListener('click',()=>{state=i;elapsed=0;last=0;render();draw(0);playing=!motion.matches;updatePlay();}));
new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;last=0;},{threshold:.15}).observe(figure);
motion.addEventListener('change',()=>{if(motion.matches){playing=false;updatePlay();}});
function tick(now){if(playing&&visible&&!document.hidden){if(last)elapsed+=Math.min(100,now-last);if(elapsed>=3000){elapsed=0;state=(state+1)%6;render();}draw(elapsed/3000);last=now;}else last=0;requestAnimationFrame(tick);}
render();draw(0);updatePlay();requestAnimationFrame(tick);
