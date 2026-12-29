import { readFileSync } from 'node:fs';
import { repeatExerciseCopy } from './repeat-exercise-copy.js';
import { escapeHtml as esc } from './sharing.js';
import { intakeDemoUrl } from './common-area.js';
import { readWorkloadCopy } from './workload-calculator.js';
import { siteOrigin } from '../../src/utils/fireSafetyLocales.js';

const followUp = JSON.parse(readFileSync(new URL('../../src/data/fireSafetyClarify.json', import.meta.url), 'utf8'));

// Each location is unique within the fictional building, floor and landmark.
// The six near matches change only one detail so the handover can name it.
export const lightReports = [
  ['B30','B20'], ['C12','C12'], ['A21','A21'], ['C43','B43'],
  ['A12','A10'], ['B51','B51'], ['C30','C31'], ['A70','A70'],
  ['B22','B22'], ['B43','B53'], ['A13','C13'], ['C41','C41'],
];

export function lightingCopy(language) {
  const t = repeatExerciseCopy[language.code];
  if (!t) throw new Error('Missing lighting exercise for ' + language.code);
  const { vague, ask } = followUp[language.code];
  const demo = new URL(intakeDemoUrl(language, true), siteOrigin);
  demo.searchParams.set('utm_content', language.code.toLowerCase() + '_repeat_check');
  const url = demo.pathname + demo.search + demo.hash;
  return { ...t, vague, ask, url };
}

export function renderRepeatCheck(language) {
  const t = lightingCopy(language);
  const { vague, ask, url } = t;
  const { request, share } = readWorkloadCopy(language.code);
  const permalink = siteOrigin + language.path + 'maintenance-request-form/#repeat-check';
  const parts = (pattern, value, compare) => pattern.split(/(\{[bfz]\})/).map(segment => {
    const i = ['{b}', '{f}', '{z}'].indexOf(segment);
    if (i < 0) return esc(segment);
    const label = i === 2 ? t.zones[Number(value[i])] : value[i];
    const word = language.direction === 'rtl' && i !== 2 ? '<bdi dir="ltr">' + esc(label) + '</bdi>' : esc(label);
    return value[i] === compare[i] ? word : '<span data-change>' + word + '</span>';
  }).join('');
  const reports = lightReports.map(([a, b], i) => `
      <template data-match="${a === b}">
        <div><dt>${esc(t.prior)}</dt><dd data-place="${a}">${parts(t.place, a, b)}</dd></div>
        <div><dt>${esc(t.now)}</dt><dd data-place="${b}"${[0, 5, 9].includes(i) ? ' data-missing' : ''}>${parts(t.report, b, a)}</dd></div>
      </template>`).join('');
  return `<details id="repeat-check" class="light-check">
    <summary>${esc(t.title)}</summary>
    <div class="light-sheet">
      <noscript><p>${esc(t.whySame)}</p><p>${esc(t.whyOther)}</p></noscript>
      <div data-play hidden>
        <p class="light-help">${esc(t.help)}</p>
        ${reports}
        <div data-round>
          <div class="light-meter"><strong data-number dir="ltr"></strong><progress max="${lightReports.length}" value="0" aria-label="${esc(t.title)}"></progress></div>
          <dl tabindex="-1"></dl>
          <button type="button" data-clarify data-vague="${esc(vague)}" hidden>${esc(ask)}</button>
          <div class="light-choices">
            <button type="button" data-choice="true">${esc(t.same)}</button>
            <button type="button" data-choice="false">${esc(t.other)}</button>
          </div>
          <div data-result hidden>
            <p tabindex="-1"><strong data-eval data-right="${esc(t.yes)}" data-wrong="${esc(t.no)}"></strong>
              <span data-why data-same="${esc(t.whySame)}" data-other="${esc(t.whyOther)}"></span>
            </p>
            <button type="button" data-step data-next="${esc(t.next)}" data-finish="${esc(t.finish)}"></button>
          </div>
        </div>
        <div data-total hidden>
          <p tabindex="-1">${esc(t.score)} <strong data-points dir="ltr"></strong></p>
          <p>${esc(t.recap)}</p>
          <button type="button" data-again>${esc(t.reset)}</button>
        </div>
      </div>
      <div class="links">
        <a class="button" href="${esc(url)}" data-guide-demo="repeat">${esc(request)}</a>
        <button type="button" data-copy-exercise hidden>${esc(share.copy)}</button>
      </div>
      <p data-exercise-status role="status" data-ok="${esc(share.copied)}"></p>
      <a data-exercise-url dir="ltr" hidden href="${esc(permalink)}">${esc(permalink)}</a>
    </div>
  </details>`;
}

export const lightCheckStyles = `
.light-check { margin-top: 1rem; border-block: 1px solid var(--rule); scroll-margin-top: 1rem; }
.light-check summary { cursor:pointer; padding: .8rem 1rem; font-weight: 700; color: var(--green); }
.light-check { overflow-wrap:anywhere; }
.light-check .intake-translation { font-size:.94em; }
.light-check :is(summary,button) .intake-translation { color:inherit; }
.light-check .links a { max-width:100%; white-space:normal; }
.light-check .light-choices button { min-width:0; }
.light-check[open] summary { color:white; background:var(--green); }
.light-sheet { background:var(--paper); padding:clamp(.75rem,3vw,1.4rem); }
.light-check p { max-width:68ch; margin:0 0 .75rem; }
.light-meter { display:flex; gap:1rem; align-items:center; font-variant-numeric:tabular-nums; }
.light-meter progress { flex:1; width:0; height:.7rem; accent-color: var(--green); }
.light-check dl { margin:.8rem 0; background:white; border-inline-start:3px solid var(--green); }
.light-check dl > div { padding:.8rem 1rem; display:grid; gap:.28rem 1.2rem; grid-template-columns:minmax(8rem,26%) 1fr; }
.light-check dl > div + div { border-block-start:1px dashed #9eb7ac; }
.light-check dt { font-size:.92rem; color:var(--muted); }
.light-check dd { margin:0; font-weight:650; line-height:1.45; }
.light-check .answered [data-change] { background:#ffe6ac; text-decoration:underline; text-underline-offset:.2em; }
.light-choices:not([hidden]) { display:flex; flex-wrap:wrap; gap:.6rem; }
.light-check button { font:inherit; color:var(--green); font-weight:650; cursor:pointer; background:white; padding:.55rem .95rem; border:1px solid var(--green); border-radius:.35rem; min-height:2.85rem; }
.light-check button:hover { color:white; background:var(--green); }
.light-check [data-clarify] { text-align:start; max-width:100%; overflow-wrap:anywhere; background:var(--green); color:white; }
.light-check [data-clarify]:hover { text-decoration:underline; text-underline-offset:.2em; }
.light-check [data-points] { font-size:1.45rem; white-space:nowrap; color:var(--green); }
.light-check :focus-visible { outline:3px solid #367e71; outline-offset:3px; }
.light-check .links { border-block-start:1px solid var(--rule); padding-block-start:1rem; margin-block-start:1rem; }
.light-check [data-exercise-status]:empty { margin:0; }
.light-check [data-exercise-status]:not(:empty) { margin:.6rem 0 0; }
.light-check [data-exercise-url]:not([hidden]) { display:block; overflow-wrap:anywhere; margin-top:.65rem; user-select:all; }
@media (max-width:38rem) {
  .light-check dl > div { grid-template-columns:minmax(0,1fr); padding:.7rem; }
  .light-choices button { flex:1 1 8.2rem; }
}
`;
