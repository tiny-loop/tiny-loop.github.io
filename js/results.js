import {db, byId, records, options} from './experiments.js';

// Main comparisons use a single backbone/protocol and one native-scale metric.
const resultModel=byId('result-model'), axis=byId('result-axis'), metric=byId('result-metric'), result=byId('result-view');
const methods=['Dense','TinyFusion','TinyLoop'];
let visible=new Set(methods);
function resultRows() { return records.filter(r=>r.model===resultModel.value && ['Table 1','Table 2'].includes(r.source)); }
function setResultFamily() {
  const metrics = resultModel.value === 'Qwen-Image' ? ['DPG ↑', 'GenEval ↑'] : Object.keys(resultRows()[0].metrics);
  options(metric,metrics.map(k=>[k,k]));
  visible=new Set(methods); renderResult();
}
function shape(i,x,y) {
  if (i===0) return '<rect x="'+(x-5)+'" y="'+(y-5)+'" width="10" height="10"/>';
  if (i===1) return '<path d="M'+x+' '+(y-6)+'l6 11h-12z"/>';
  return '<circle cx="'+x+'" cy="'+y+'" r="6"/>';
}
function plot(rows) {
  const container=result.querySelector('.scatter');
  const width=Math.max(280,Math.round(container.clientWidth)), height=265;
  const right=width-34,left=52,top=36,bottom=height-52;
  const values=rows.map(r=>Number(r.metrics[metric.value]));
  const useParams=axis.value==='Parameters';
  const unit=rows.every(row=>row.params.endsWith('B'))?'B':'M';
  function parameterCoordinate(value) {
    const millions=parseFloat(value)*(value.endsWith('B')?1000:1);
    return unit==='B'?millions/1000:millions;
  }
  const xs=rows.map(r=>useParams?parameterCoordinate(r.params):r.executions);
  const ymin=Math.min(...values),ymax=Math.max(...values);
  const delta=(ymax-ymin || 0.1)*.18;
  const yLow=Math.max(0,ymin-delta),yHigh=ymax+delta;
  const xmin=Math.min(...xs),xmax=Math.max(...xs);
  const xPos=v=>left+14+(v-xmin)/(xmax-xmin||1)*(right-left-28);
  const yPos=v=>bottom-(v-yLow)/(yHigh-yLow)*(bottom-top);
  const ticks=Array.from({length:4},(_,i)=>yLow+(yHigh-yLow)*i/3);
  const guides=ticks.map(v=>'<line x1="'+left+'" y1="'+yPos(v)+'" x2="'+right+'" y2="'+yPos(v)+'" stroke="#ffeddf"/><text x="'+(left-8)+'" y="'+(yPos(v)+4)+'" text-anchor="end">'+Number(v.toPrecision(3))+'</text>').join('');
  const xTicks=[...new Set(xs)].sort((a,b)=>a-b);
  const xt=xTicks.map((v,i)=>'<text x="'+xPos(v)+'" y="'+(bottom+19+(i>0 && xPos(v)-xPos(xTicks[i-1])<34?15:0))+'" text-anchor="middle">'+v+'</text>').join('');
  const marks=rows.map((r,i)=>{
    if(!visible.has(r.method))return '';
    const x=xPos(xs[i]),y=yPos(values[i]);
    const side=x>(left+right)/2?-1:1;
    return '<g tabindex="0" role="button" aria-label="'+r.method+' '+metric.value+' '+r.metrics[metric.value]+'" data-point="'+i+'" class="point m'+i+'"><circle cx="'+x+'" cy="'+y+'" r="14" fill="transparent"/>'+shape(i,x,y)+'<text x="'+(x+side*10)+'" y="'+(y-9)+'" text-anchor="'+(side<0?'end':'start')+'">'+r.method+'</text></g>';
  }).join('');
  container.innerHTML='<svg role="group" aria-label="Measured quality comparison" viewBox="0 0 '+width+' '+height+'"><text x="'+left+'" y="15">'+metric.value+'</text>'+guides+xt+marks+'<text x="'+((left+right)/2)+'" y="'+(height-2)+'" text-anchor="middle">'+axis.value+(useParams?' ('+unit+')':' per forward pass')+'</text></svg>';
  const detail=i=>{const r=rows[i];result.querySelector('.plot-readout').textContent=r.method+' · '+r.params+' parameters · '+r.executions+' executions · '+metric.value+' '+r.metrics[metric.value];};
  container.querySelectorAll('.point').forEach(p=>{for(const ev of ['focus','mouseenter','click'])p.addEventListener(ev,()=>detail(Number(p.dataset.point)));p.onkeydown=e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();detail(Number(p.dataset.point));}};});
}
function renderResult() {
  const rows=resultRows();
  result.innerHTML='<div class="instrument"><div class="instrument-title"><h3>'+resultModel.value+'</h3><span>'+rows[0].source+'</span></div><p class="source-note">'+db.protocols[resultModel.value]+'</p><div class="plot-layout"><div class="scatter"></div><div class="plot-side"><div class="legend"></div><p class="plot-readout" aria-live="polite">Select a point for its measured values.</p></div></div></div>';
  const legend=result.querySelector('.legend');
  for(const [i,method] of methods.entries()){
    const b=document.createElement('button');b.textContent=['■  ','▲  ','●  '][i]+method;b.className='m'+i;b.setAttribute('aria-pressed',String(visible.has(method)));
    b.onclick=()=>{if(visible.has(method))visible.delete(method);else visible.add(method);b.setAttribute('aria-pressed',String(visible.has(method)));plot(rows);result.querySelector('.plot-readout').textContent=visible.size?'Select a visible point for its measured values.':'Select a method to show its results.';};legend.append(b);
  }
  plot(rows);
}
resultModel.onchange=setResultFamily;axis.onchange=metric.onchange=renderResult;
byId('result-controls').hidden=false;
setResultFamily();
let previousWidth=0;
new ResizeObserver(entries=>{const width=entries[0].contentRect.width;if(width!==previousWidth){previousWidth=width;plot(resultRows());}}).observe(result);
