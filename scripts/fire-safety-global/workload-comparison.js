import { readFileSync } from 'node:fs';
import { escapeHtml as esc } from './sharing.js';

const read = name => JSON.parse(readFileSync(new URL(name, import.meta.url), 'utf8'));
export const comparisonCopy = {
  ...read('./workload-peak.json'),
  ...read('./workload-peak-eu.json'),
};
const proposal = read('../../src/data/fireSafetyProposal.json');
const done = {
  en: 'Copied', ko: '복사했습니다', fr: 'Copié', de: 'Kopiert', it: 'Copiato',
  ja: 'コピーしました', 'zh-Hant': '已複製', ar: 'تم النسخ', he: 'הועתק',
  sv: 'Kopierat', nb: 'Kopiert', da: 'Kopieret', nl: 'Gekopieerd', fi: 'Kopioitu',
  is: 'Afritað', es: 'Copiado', pt: 'Copiado',
};

export function comparisonPanel({ code, copy, numberFormat, product, campaign }) {
  const t = comparisonCopy[code];
  if (!t || !done[code] || Object.keys(comparisonCopy.en).some(key => !t[key]?.trim())) {
    throw new Error('Missing peak day comparison in ' + code);
  }
  const query = new URLSearchParams({
    utm_source: 'workload_calculator', utm_medium: 'referral',
    utm_campaign: campaign, utm_content: code.toLowerCase(), topic: 'cost',
  });
  const productUrl = esc(product + '?' + query);
  const fields = [['busyDays', 5, 0, 22], ['busyCount', 40, 20, 100000]].map(([key, value, min, max]) =>
    `<label>
      <span>${esc(t[key])}</span>
      <input type="text" inputmode="numeric" name="${key}" form="workload" value="${numberFormat.format(value)}" required disabled
        autocomplete="off" dir="auto" data-workload-min="${min}" data-workload-max="${max}" aria-describedby="${key}-range scenario-invalid">
      <small id="${key}-range"><bdi>${numberFormat.format(min)}–${numberFormat.format(max)}</bdi></small>
    </label>`).join('');
  const rows = [
    ['total',440,540], ['hours',14.7,18], ['review',264,324], ['fte',0.092,0.113],
  ].map(([key,usual,peak]) => `<tr>
      <th scope="row">${esc(t[key])}</th>
      <td><bdi data-scenario="typical-${key}">${numberFormat.format(usual)}</bdi></td>
      <td><bdi data-scenario="peak-${key}">${numberFormat.format(peak)}</bdi></td>
    </tr>`).join('');
  return `<section id="busy-days" class="calculator-panel" aria-labelledby="comparison-heading">
    <h2 id="comparison-heading">${esc(t.heading)}</h2>
    <p>${esc(t.intro)} <a class="scenario-edit" href="#workload">${esc(copy.inputsHeading)} <span aria-hidden="true">↑</span></a></p>
    <div class="calculator-fields">${fields}</div>
    <p role="status" id="scenario-invalid" class="calculator-invalid" hidden>${esc(copy.invalid)}</p>
    <table aria-labelledby="comparison-heading" aria-live="polite" aria-atomic="true">
      <colgroup><col style="width:42%"><col><col></colgroup>
      <thead><tr><td></td><th scope="col">${esc(t.typical)}</th><th scope="col">${esc(t.peak)}</th></tr></thead>
      <tbody>${rows}</tbody>
    </table>
    <p class="scenario-note">${esc(t.note)}</p>
    <div class="scenario-copy">
      <button type="button" class="calculator-reset" data-meeting-copy data-done="${esc(done[code])}" hidden>${esc(t.copy)}</button>
      <span role="status"></span>
      <textarea readonly hidden rows="8" aria-label="${esc(t.copy)}"></textarea>
    </div>
    <div class="scenario-next">
      <p>${esc(t.action)}</p>
      <div class="links">
        <a class="button" href="${productUrl}#demo-request">${esc(copy.request)}</a>
        <a href="${productUrl}#proposal-request">${esc(proposal[code].submit)} <bdi dir="ltr">(PDF)</bdi></a>
      </div>
      <small class="scenario-print" dir="ltr">bigplanner.co.kr${esc(product)}</small>
    </div>
  </section>`;
}

export const comparisonStyles = `
  .calculator-capacity { margin-block-start: 1.2rem; }
  .scenario-jump { display: block; margin-block-start: .95rem; color: var(--green); font-weight: 650; }
  .calculator-example summary { cursor: pointer; }
  .scenario-edit { font-size: .93rem; color: var(--green); text-decoration: underline; }
  .scenario-print { display: none; }
  #busy-days { margin-block: 1.1rem 1.8rem; overflow-wrap: anywhere; }
  #busy-days p { margin: .6rem 0 0; max-width: 82ch; }
  #busy-days table { width: 100%; table-layout: fixed; text-align: end; border-spacing: 0; font-variant-numeric: tabular-nums; }
  #busy-days td, #busy-days th { padding: .72rem .85rem; border-block-end: 1px solid var(--rule); }
  #busy-days th { font-size: .96rem; line-height: 1.35; font-weight: 600; text-align: inherit; }
  #busy-days thead th { vertical-align: bottom; }
  #busy-days tbody th { text-align: start; }
  #busy-days tr > :last-child { background: #e7f4ef; color: #105448; font-weight: 720; }
  #busy-days tbody td { font-size: 1.15rem; }
  #busy-days .scenario-note { font-size: .93rem; color: var(--muted); }
  .scenario-copy { margin-block: .8rem; }
  .scenario-copy textarea { width: 100%; font: inherit; padding: .5rem; }
  .scenario-copy span { color: var(--green); margin-inline-start: .5rem; }
  .scenario-next { border-block-start: 1px solid var(--rule); padding-block-start: .5rem; }
  .scenario-next .links { margin-block-start: .85rem; }
  @media (max-width: 38rem) {
    #busy-days td, #busy-days th { padding: .6rem .32rem; }
    #busy-days th { font-size: .86rem; }
    #busy-days tbody td { font-size: 1rem; }
  }
  @media print {
    @page { margin: 14mm; }
    .calculator-language, footer, .calculator-method, .calculator-example, .calculator-results, .calculator-reset,
    .scenario-copy, .scenario-next .links, .calculator-panel small, .calculator-head .intro, .calculator-capacity p:not(.calculator-invalid) { display: none !important; }
    .calculator-grid, .calculator-panel, .calculator-fields { break-inside: avoid; }
    .calculator-grid { display: block; }
    .calculator-wrap { width: 100%; }
    .calculator-head, .calculator-body, #busy-days, .calculator-capacity, .calculator-panel { padding: .5rem 0; margin: 0; border: none; }
    .calculator-head h1 { font-size: 1.35rem; max-width: none; }
    .calculator-panel h2, .calculator-panel legend { font-size: 1rem; }
    .calculator-panel .calculator-fields { display:grid; grid-template-columns: repeat(2,minmax(0,1fr)); margin: .3rem 0; gap: .2rem .7rem; }
    .calculator-fields input { padding: 0; min-height: 0; border: none; }
    .calculator-panel, #busy-days td, #busy-days th, .capacity-result strong, #busy-days p { font-size: 10pt; }
    #busy-days th, #busy-days td, .capacity-result { padding: .25rem; }
    .scenario-print { display: block; margin-top: .25rem; }
    .scenario-edit { display: none; }
  }`;
