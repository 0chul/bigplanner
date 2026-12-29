import { readFileSync } from 'node:fs';
import { fireSafetyLanguages, facilitiesEmail, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml as esc } from './sharing.js';
const priceFirst = JSON.parse(readFileSync(new URL('../../src/data/fireSafetyPriceFirst.json', import.meta.url), 'utf8'));

const contactLabels = Object.assign({}, ...['fireSafetyInquiry', 'fireSafetyInquiryEurope'].map(file =>
  JSON.parse(readFileSync(new URL('../../src/data/' + file + '.json', import.meta.url), 'utf8'))));

export function readBrief(code) {
  return JSON.parse(readFileSync(new URL('./quote-request/' + code.toLowerCase() + '.json', import.meta.url), 'utf8'));
}

function render(language) {
  const { quotePath, code, direction = 'ltr', resourcesPath, path, adoptionPath, feedPath } = language;
  const c = readBrief(code);
  const canonical = siteOrigin + quotePath;
  const en = fireSafetyLanguages.find(x => x.code === 'en');
  const alternates = [...fireSafetyLanguages, {...en,code:'x-default'}].map(l =>
    `<link rel="alternate" hreflang="${l.code}" href="${siteOrigin}${l.quotePath}">`).join('\n  ');
  const fields = ['sites', 'monthly'].map((key,index) => `<label>${esc(c[key])}
    <input inputmode="numeric" autocomplete="off" spellcheck="false" type="text" id="q-${key}" dir="ltr"
      aria-describedby="q-invalid" placeholder="${esc(c.unknown)}" data-max="${index ? 9999999 : 99999}" data-min="${index ? 0 : 1}">
  </label>`).join('');
  const tasks = c.choices.map((label,i) =>
    `<label><input type="checkbox" value="${esc(label)}"${i===1?' checked':''}><span>${esc(label)}</span></label>`).join('\n        ');
  const options = [c.unknown, ...c.systems].map(x=>`<option>${esc(x)}</option>`).join('');
  const langs = fireSafetyLanguages.map(l=>
    `<a href="${l.quotePath}" lang="${l.code}" hreflang="${l.code}" dir="auto"${l.code === code ? ' aria-current="page"':''}>${esc(l.label)}</a>`).join('');
  const rows = ['sites','monthly','tasks','records'].map(key=>
    `<div><dt>${esc(c[key])}</dt><dd id="result-${key}">${esc(key==='tasks'?c.choices[1]:c.unknown)}</dd></div>`).join('');
  const campaign = new URLSearchParams({utm_source:'quote_request',utm_medium:'referral',
    utm_campaign:code==='ko'?'fire_safety_launch':'fire_safety_global',utm_content:code.toLowerCase()});
  const product = esc(path + '?' + campaign);
  const {copy, copied} = contactLabels[code];
  const demoUrl = code === 'ko' ? path + '?' + campaign + '&topic=cost#demo-request'
    : language.requestPath + '?' + campaign + '&topic=cost';
  const next = `<a href="${esc(demoUrl)}" id="q-demo">${esc(priceFirst[code].action)}</a>` +
    (code === 'ko' ? `<a href="${product}#callback-request" id="q-call">전화로 비용 상담 신청</a>` : '');
  return `<!doctype html>
<html lang="${code}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(c.title)} | BigPlanner Partners</title>
  <meta name="description" content="${esc(c.description)}">
  <link rel="canonical" href="${canonical}">
  ${alternates}
  <link rel="alternate" type="application/rss+xml" title="${esc(c.back)}" href="${siteOrigin}${feedPath}">
  <meta property="og:title" content="${esc(c.title)}">
  <meta property="og:description" content="${esc(c.description)}">
  <meta property="og:type" content="website">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${siteOrigin}/fire-safety-ai/previews/product-${code.toLowerCase()}.jpg">
  <link rel="stylesheet" href="/fire-safety-ai/quote-request.css">
  <script type="module" src="/fire-safety-ai/share.js"></script>
  <script defer src="/fire-safety-ai/quote-request.js?v=2"></script>
</head>
<body>
<header><div class="wrap bar">
  <a class="brand" href="${product}"><img src="/images/bigplanner-logo.png" width="280" height="33" alt="BigPlanner Partners"></a>
  <a href="${resourcesPath}">${esc(c.back)}</a>
  <details><summary>${esc(language.label)}</summary><nav>${langs}</nav></details>
</div></header>
<main class="wrap" data-unknown="${esc(c.unknown)}">
  <div class="intro">
    <h1>${esc(c.title)}</h1>
    <p>${esc(c.intro)}</p>
  </div>
  <div class="workspace">
    <section class="editor" hidden>
      <div class="counts">${fields}</div>
      <p id="q-invalid" role="alert" hidden>${esc(c.invalid)}</p>
      <fieldset><legend>${esc(c.tasks)}</legend>
        ${tasks}
      </fieldset>
      <label class="system">${esc(c.records)}<select id="q-log">${options}</select></label>
      <div class="actions">
        <a href="#q-tools" class="jump">${esc(c.preview)}</a>
        <button id="q-reset" type="button">${esc(c.reset)}</button>
      </div>
      <p class="notice">${esc(c.notice)}</p>
    </section>
    <section class="result">
      <div class="actions" id="q-tools" tabindex="-1" hidden>
        <button type="button" id="q-copy" class="primary" data-copied="${esc(c.copied)}" data-manual="${esc(c.manual)}">${esc(c.copy)}</button>
        <button type="button" id="q-save">${esc(c.save)}</button>
        <button type="button" id="q-print">${esc(c.print)}</button>
      </div>
      <p id="q-status" role="status"></p>
      <article id="brief" tabindex="-1" aria-labelledby="subject">
        <h2 id="subject">${esc(c.subject)}</h2>
        <p>${esc(c.opening)}</p>
        <dl>${rows}</dl>
        <h3>${esc(c.requirements)}</h3>
        <ol>${c.items.map(s=>'<li>'+esc(s)+'</li>').join('')}</ol>
        <p>${esc(c.closing)}</p>
      </article>
      <div class="contact">
        <div class="web-request">
          <label hidden><input id="q-carry" type="checkbox" autocomplete="off"><span>${esc(c.carry)}</span></label>
          ${next}
        </div>
        <button type="button" id="q-email" class="mail" hidden>${esc(c.email)}</button>
        <div class="contact-address">
          <bdi dir="ltr">${facilitiesEmail}</bdi>
          <button type="button" id="q-address" hidden data-done="${esc(copied)}">${esc(copy)}</button>
          <span role="status" id="q-address-status"></span>
        </div>
      </div>
    </section>
  </div>
</main>
<footer class="wrap">
  <a href="${adoptionPath}#compare-costs">${esc(c.compare)}</a>
  <a href="${product}#cost-inquiry">${esc(c.help)}</a>
</footer>
</body></html>`;
}

export function renderQuoteRequests() {
  return fireSafetyLanguages.map(l => [l.quotePath+'index.html',render(l)]);
}
