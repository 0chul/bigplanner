import { readFileSync } from 'node:fs';
import { fireSafetyLanguages, facilitiesEmail, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml as esc } from './sharing.js';
import { guideActions, guideActionStyles } from './guide-actions.js';

export const parkingLanguages = fireSafetyLanguages
  .filter(({code}) => ['ko', 'en', 'ja', 'zh-Hant', 'de', 'fr'].includes(code))
  .map(language => ({
    ...language, parkingPath: language.path + 'visitor-parking/',
    copy: JSON.parse(readFileSync(new URL('./visitor-parking/' + language.code.toLowerCase() + '.json', import.meta.url), 'utf8')),
  }));
const css = readFileSync(new URL('./visitor-parking/style.css', import.meta.url), 'utf8');

export function parkingResource(code) {
  const d = parkingLanguages.find(item => item.code === code);
  if (d) return { url: d.parkingPath, title: d.copy.title, detail: d.copy.description };
}

const parkingSign = `<svg aria-hidden="true" width="92" height="62" viewBox="0 0 92 62" fill="none" stroke="currentColor" stroke-linejoin="round" stroke-width="3">
  <rect x="2" y="2" width="42" height="42" rx="5"/>
  <path d="M16 36V11h9a8 8 0 0 1 0 16h-9" stroke-width="5"/>
  <path d="M23 44v16M3 60h86"/>
  <path d="M51 60V43l5-12h25l6 12v17M51 43h36M61 51h15"/>
  <path d="M55 52h4m21 0h4M46 39h6m34 0h5" stroke-width="4"/>
</svg>`;
const options = items => items.map((item,i) => `<option value="${i}">${esc(item)}</option>`).join('');

function page(d) {
  const {copy:c, code, path, resourcesPath, quotePath, parkingPath} = d;
  const canonical = siteOrigin + parkingPath;
  const draft = 'mailto:' + facilitiesEmail + '?subject=' + encodeURIComponent(c.subject) + '&body=' + encodeURIComponent(c.ask + '\n\n' + canonical);
  const translations = parkingLanguages.map(({code,parkingPath}) => [code,parkingPath]);
  translations.push(['x-default',parkingLanguages.find(d=>d.code==='en').parkingPath]);
  // Embed only the fixed public sentences needed for bilingual notices, never tenant details.
  const words = Object.fromEntries(parkingLanguages.map(({code,copy:{notice,guidance,reply}}) => [code,{notice,guidance,reply}]));
  return `<!doctype html>
<html lang="${code}"><head>
  <meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(c.title)} | BigPlanner Partners</title>
  <meta name="description" content="${esc(c.description)}">
  <link rel="canonical" href="${canonical}">
  ${translations.map(([key,url])=>`<link rel="alternate" hreflang="${key}" href="${siteOrigin+url}">`).join('\n  ')}
  <meta property="og:type" content="website">
  <meta property="og:title" content="${esc(c.title)}">
  <meta property="og:locale" content="${d.locale}">
  <meta property="og:description" content="${esc(c.description)}">
  <meta property="og:url" content="${canonical}">
  <style>${guideActionStyles}\n${css}</style>
  <script id="notice-text" type="application/json">${JSON.stringify({words,notes:c.notes}).replaceAll('<','\\u003c')}</script>
  <script defer src="/fire-safety-ai/visitor-parking.js"></script>
</head><body>
<header class="wrap"><a href="${path}" class="brand" lang="en">BigPlanner <span>Partners</span></a>
<nav aria-label="${esc(c.lang)}">${parkingLanguages.map(({label,code:lang,parkingPath:url})=>`<a href="${url}" lang="${lang}" hreflang="${lang}"${lang === code ? ' aria-current="page"' : ''}>${esc(label)}</a>`).join('')}</nav></header>
<main class="wrap">
  <div class="lead">
    <a class="back" href="${resourcesPath}"><span aria-hidden="true">←</span> ${esc(c.library)}</a>
    <h1>${esc(c.heading)}</h1>
    <p>${esc(c.intro)}</p>
    ${guideActions(d,'visitor_parking',c.demo)}
  </div>
  <div class="board">
    <section class="controls">
      <h2>${esc(c.choose)}</h2>
      <fieldset disabled>
        <label for="scenario">${esc(c.questions[0])}</label>
        <select id="scenario">${options(c.cases)}</select>
        <div id="rule-block"><label for="rule">${esc(c.questions[1])}</label>
          <select id="rule">${options(c.rules)}</select></div>
        <label for="pair">${esc(c.questions[2])}</label>
        <select id="pair"><option value="">${esc(c.none)}</option>${parkingLanguages.filter(a=>a.code!==code).map(a=>`<option lang="${a.code}" value="${a.code}">${esc(a.label)}</option>`).join('')}</select>
      </fieldset>
      <p>${esc(c.limit)}</p>
    </section>
    <div class="output">
      <section class="sign" aria-live="polite" aria-atomic="true">
        <div class="caption">${parkingSign}<h2>${esc(c.notice)}</h2></div>
        <p id="reply">${esc(c.guidance[0])} ${esc(c.reply[0])}</p>
        <div id="second" hidden><h3></h3><p></p></div>
      </section>
      <div class="actions">
        <button type="button" id="copy" disabled>${esc(c.copy)}</button>
        <button type="button" id="print" disabled>${esc(c.print)}</button>
        <span id="result" role="status" data-ok="${esc(c.done)}" data-error="${esc(c.failed)}"></span>
      </div>
      <section class="staff">
        <h2>${esc(c.staff)}</h2>
        <p id="memo" aria-live="polite">${esc(c.notes[0])}</p>
        <button type="button" id="copy-staff" disabled>${esc(c.memoCopy)}</button>
        <span id="memo-result" role="status"></span>
      </section>
      <p class="hint">${esc(c.hint)}</p>
    </div>
  </div>
  <section class="sales">
    <h2>${esc(c.pitch)}</h2><p>${esc(c.body)}</p>
    <div class="actions">
      <a class="request" href="${quotePath}">${esc(c.quote)}</a>
      <a href="${esc(draft)}">${esc(c.mail)}</a>
    </div>
  </section>
</main></body></html>`;
}
export function renderParkingPages() {
  return parkingLanguages.map(item => [item.parkingPath + 'index.html', page(item)]);
}
