import {db, byId, records, options, totals} from './experiments.js';

const backbone = byId('arch-model');
const configuration = byId('arch-config');
const explorer = byId('architecture-view');
const labels = ['Original ID', 'Retained', 'Executions'];
let blocks = [];
let selectedId = 26;
let observer;
const readout = document.createElement('div');
readout.className = 'block-readout';
readout.setAttribute('role', 'status');

function status(value) {
  return value === null ? '?' : value ? 'Yes' : 'No';
}

function blockButton(block) {
  const {original_id: id, retained, executions} = block;
  const retention = status(retained);
  const description = retained === null ? 'per-block data unreported' :
    (retained ? 'retained' : 'pruned') + ', ' + executions + ' executions';
  const tone = executions === null ? 'unknown' : executions === 0 ? 'pruned' : 'k' + executions;
  return '<button type="button" class="map-column" data-block="'+id+'" aria-label="Original block '+id+', '+description+'">'+
    '<span class="map-id">'+id+'</span><span class="map-retained">'+retention+'</span>'+
    '<span class="map-count '+tone+'">'+(executions ?? '?')+'</span></button>';
}

function selectBlock(id) {
  const block = blocks.find(item => item.original_id === id);
  if (!block) return;
  selectedId = id;
  for (const button of explorer.querySelectorAll('.map-column')) {
    const current = Number(button.dataset.block) === id;
    button.setAttribute('aria-pressed', String(current));
    button.tabIndex = current ? 0 : -1;
  }
  const n = block.executions;
  const group = block.pruning_group === null ? '' : ' · pruning group ' + block.pruning_group;
  const detail = n === null ? 'Retention and execution count unreported' : n === 0 ?
    'Pruned · identity bypass' : n+' total '+(n===1?'application':'applications')+' · '+(n-1)+' extra';
  const passes = Array.from({length:n ?? 0}, (_,i) =>
    '<span>B<sub>'+id+'</sub><small>pass '+(i+1)+'</small></span>');
  const band = explorer.querySelector('.map-column[aria-pressed="true"]').parentElement;
  if (band.nextElementSibling !== readout) band.after(readout);
  readout.innerHTML = '<div><strong>Block '+id+'</strong>'+group+
    '<br><small>'+detail+'</small></div><div class="trace">'+passes.join('<b aria-hidden="true">→</b>')+'</div>';
}

function drawArchitecture() {
  observer?.disconnect();
  const record = records.find(row => row.configurationId === configuration.value);
  const model = db.architectures[configuration.value];
  blocks = model.full_execution_map;
  const selected = blocks.find(block => block.original_id === selectedId);
  if (!selected || selected.retained === false) {
    selectedId = (blocks.find(block => block.retained) ?? blocks[0]).original_id;
  }
  const source = model.source + (model.exactParameters ? ' · '+model.exactParameters.toLocaleString('en-US')+' Transformer parameters' : '');
  const note = model.coverage === 'aggregate' ?
    'Per-block retention and execution counts are unreported for this configuration. The totals above are measured.' :
    'Select an original block to trace its applications. The execution count includes the first pass.';
  explorer.innerHTML='<div class="instrument"><div class="instrument-title"><h3>'+record.model+
    ' <span>/ '+record.method+(record.ratio==='Dense'?'':' · '+record.ratio)+'</span></h3></div>'+
    totals([['Original depth',model.originalDepth],['Unique blocks',record.unique],['Total executions',record.executions],['Parameters',record.params]])+
    '<p class="map-intro">'+note+'</p>'+
    '<div id="block-map" class="block-map" role="group" aria-label="Original Transformer blocks"></div>'+
    '<p class="source-note">'+source+' · Applications per denoiser forward pass. Parameters exclude the VAE and text encoder.</p></div>';

  const map = explorer.querySelector('.block-map');
  let previousSize = 0;
  function layout() {
    // Balance the bands so every column is visible without horizontal scrolling.
    const labelWidth = map.querySelector('.map-labels')?.offsetWidth ?? 80;
    const target = matchMedia('(pointer: coarse)').matches ? 46 : 36;
    const capacity = Math.max(1, Math.floor((map.clientWidth-labelWidth-4)/target));
    const size = Math.ceil(blocks.length / Math.ceil(blocks.length / capacity));
    if (size === previousSize) return;
    previousSize = size;
    const restoreFocus = map.contains(document.activeElement);
    const bands = [];
    for (let start=0; start<blocks.length; start+=size) {
      const chunk = blocks.slice(start, start+size);
      bands.push('<div class="map-band" style="--columns:'+size+'" role="group" aria-label="Original blocks '+
        chunk[0].original_id+' through '+chunk.at(-1).original_id+'"><div class="map-labels">'+
        labels.map(label=>'<span>'+label+'</span>').join('')+'</div>'+chunk.map(blockButton).join('')+'</div>');
    }
    map.innerHTML = bands.join('');
    selectBlock(selectedId);
    if (restoreFocus) map.querySelector('[aria-pressed="true"]').focus({preventScroll:true});
  }
  layout();
  observer = new ResizeObserver(layout);
  observer.observe(map);
}

explorer.addEventListener('click', event => {
  const button = event.target.closest('.map-column');
  if (button) selectBlock(Number(button.dataset.block));
});
explorer.addEventListener('keydown', event => {
  const button = event.target.closest('.map-column');
  if (!button) return;
  const index = blocks.findIndex(block => block.original_id === Number(button.dataset.block));
  const stride = Number(button.parentElement.style.getPropertyValue('--columns'));
  const next = {ArrowLeft:index-1, ArrowRight:index+1, ArrowUp:index-stride, ArrowDown:index+stride,
    Home:0, End:blocks.length-1}[event.key];
  if (next === undefined) return;
  event.preventDefault();
  if (blocks[next]) {
    selectBlock(blocks[next].original_id);
    explorer.querySelector('[aria-pressed="true"]').focus();
  }
});

function chooseBackbone() {
  const choices = records.filter(row=>row.model===backbone.value);
  options(configuration, choices.map(row=>[row.configurationId, row.method+' · '+
    (row.ratio === 'Dense' ? 'teacher' : row.ratio+' retention')+
    (db.architectures[row.configurationId].coverage==='aggregate'?' (totals only)':'')]));
  configuration.value = choices.find(row=>row.method==='TinyLoop' && row.ratio==='1:2').configurationId;
  selectedId = backbone.value==='DiT-XL/2'?26:0;
  drawArchitecture();
}
backbone.onchange = chooseBackbone;
configuration.onchange = drawArchitecture;
byId('open-architecture').addEventListener('click',()=>{
  backbone.value='DiT-XL/2';
  chooseBackbone();
});
byId('arch-controls').hidden=false;
chooseBackbone();
