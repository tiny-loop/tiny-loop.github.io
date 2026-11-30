import {loadData} from './shared.js';
export const db = await loadData('experiments');
export const byId = id => document.getElementById(id);
export const records = db.records;
export function options(select, values) {
  select.replaceChildren(...values.map(([value,label]) => new Option(label ?? value, value)));
}
export function totals(entries) {
  return '<dl class="measurements">'+entries.map(([k,v])=>'<div><dt>'+k+'</dt><dd>'+v+'</dd></div>').join('')+'</dl>';
}
