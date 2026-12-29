import { readFileSync } from 'node:fs';
import { facilitiesEmail, fireSafetyLanguages, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml as esc } from './sharing.js';
import { guideActions, guideActionStyles, guideLinks } from './guide-actions.js';

export const hotelDesks = fireSafetyLanguages
  .map(language => ({
    ...language,
    hotelPath: language.path + 'hotel-maintenance-handover/',
    copy: JSON.parse(readFileSync(new URL('./hotel-desk/' + language.code.toLowerCase() + '.json', import.meta.url), 'utf8')),
  }));

export function hotelResource(code) {
  const item = hotelDesks.find(desk => desk.code === code);
  return item && { url: item.hotelPath, title: item.copy.title, detail: item.copy.description };
}

const css = readFileSync(new URL('./hotel-desk/style.css', import.meta.url), 'utf8');
const defaultPage = hotelDesks.find(desk => desk.code === 'en').hotelPath;
const bell = `<svg viewBox="0 0 72 48" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" aria-hidden="true">
  <path d="M5 40h62M10 33a26 26 0 0 1 52 0ZM36 7V3m-5 0h10M20 22q3-6 10-8"/><path d="M11 46h51" stroke-width="2"/>
</svg>`;

function render(desk) {
  const { code, locale, direction = 'ltr', label, path, hotelPath, resourcesPath, quotePath, copy: c } = desk;
  const { demo, call } = guideLinks(desk, 'hotel_desk');
  const canonical = siteOrigin + hotelPath;
  const mail = 'mailto:' + facilitiesEmail + '?subject=' + encodeURIComponent(c.subject)
    + '&body=' + encodeURIComponent(c.ask + '\n\n' + canonical);
  const options = c.step.map((label, i) => `
        <label for="desk-${i}">${esc(label)}</label>
        <select id="desk-${i}">${c.options[i].map((item, j) =>
          `<option value="${j}"${/^\d/.test(item) ? ' dir="ltr"' : ''}>${esc(item)}</option>`).join('')}</select>
        ${i === 0 ? `<label class="repeat"><input type="checkbox" id="repeat">${esc(c.repeat)}</label>` : ''}`).join('');
  const localized = [...hotelDesks, { code: 'x-default', hotelPath: defaultPage }];
  return `<!doctype html>
<html lang="${code}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${esc(c.title)} | BigPlanner Partners</title>
  <meta name="description" content="${esc(c.description)}">
  <link rel="canonical" href="${canonical}">
  ${localized.map(d => `<link rel="alternate" hreflang="${d.code}" href="${siteOrigin + d.hotelPath}">`).join('\n  ')}
  <meta property="og:type" content="website">
  <meta property="og:locale" content="${locale}">
  <meta property="og:title" content="${esc(c.title)}">
  <meta property="og:description" content="${esc(c.description)}">
  <meta property="og:url" content="${canonical}">
  <style>${guideActionStyles}\n${css}</style>
  <script src="/fire-safety-ai/hotel-desk.js" defer></script>
</head>
<body>
  <header>
    <div class="wrap bar">
      <a class="brand" href="${path}" lang="en" dir="ltr">BigPlanner <span>Partners</span></a>
      <details>
        <summary aria-label="${esc(c.language)} · ${esc(label)}">${esc(label)}</summary>
        <nav aria-label="${esc(c.language)}">${hotelDesks.map(d =>
          `<a href="${d.hotelPath}" lang="${d.code}" dir="${d.direction || 'ltr'}" hreflang="${d.code}"${d.code === code ? ' aria-current="page"' : ''}>${esc(d.label)}</a>`).join('')}</nav>
      </details>
    </div>
  </header>
  <main class="wrap">
    <div class="lead">
      <div><a href="${resourcesPath}">${esc(c.library)}</a> <span aria-hidden="true"> / </span> ${esc(c.badge)}</div>
      <h1>${esc(c.heading)}</h1>
      <p>${esc(c.intro)}</p>
      <p class="warning">${esc(c.alert)}</p>
      ${guideActions(desk, 'hotel_desk', c.demo)}
    </div>
    <div class="desk">
      <section class="choices" aria-labelledby="desk-title">
        <h2 id="desk-title">${esc(c.form)}</h2>
        <p class="hint">${esc(c.clock)}</p>
        <fieldset disabled>${options}</fieldset>
        <div class="example"><h3>${esc(c.example)}</h3>
          <p>${esc(c.sample)}</p>
          <button id="sample" type="button" disabled>${esc(c.load)}</button>
        </div>
      </section>
      <section class="docket" aria-labelledby="note-title">
        <div class="paper">
          <div id="note">
            <div class="ticket-title">${bell}<h2 id="note-title">${esc(c.record)}</h2></div>
            <p id="sample-caption" class="hint" hidden>${esc(c.example)}</p>
            <dl>${c.labels.slice(0, 5).map((label, i) =>
              `<div><dt>${esc(label)}</dt><dd>${esc(c.options[i][0])}</dd></div>`).join('')}</dl>
            <div class="follow" aria-live="polite" aria-atomic="true">
              <h3>${esc(c.labels[5])}</h3>
              <ul>${[...c.flags, c.recheck].map((text, i) => `<li${i > 2 ? ' hidden' : ''}>${esc(text)}</li>`).join('')}</ul>
            </div>
            <p class="hint">${esc(c.missing)}</p>
            <div class="blanks">${c.blank.map(x => `<p>${esc(x)}<span></span></p>`).join('')}</div>
          </div>
          <div class="actions">
            <button type="button" id="copy" disabled>${esc(c.copy)}</button>
            <button type="button" id="print" disabled>${esc(c.print)}</button>
            <button type="button" id="reset" disabled>${esc(c.reset)}</button>
          </div>
          <p class="notice" role="status" data-ok="${esc(c.copied)}" data-fail="${esc(c.copyFailed)}"></p>
        </div>
        <p class="privacy">${esc(c.privacy)}</p>
      </section>
    </div>
    <section class="business" aria-labelledby="vendor-title">
      <h2 id="vendor-title">${esc(c.pitch)}</h2>
      <p>${esc(c.detail)}</p>
      <div class="actions">
        <a class="primary" href="${esc(demo)}">${esc(c.demo)}</a>
        <a href="${quotePath}">${esc(c.quote)}</a>
        <a href="${esc(mail)}">${esc(c.email)}</a>
        ${call ? `<a href="${esc(call)}">${esc(c.callback)}</a>` : ''}
      </div>
      <p class="hint"><a href="/fire-safety-ai/en/hotel-handover.pdf" type="application/pdf" hreflang="en">${esc(c.exercisePdf)}</a></p>
    </section>
  </main>
</body>
</html>`;
}

export function renderHotelDesks() {
  return hotelDesks.map(desk => [desk.hotelPath + 'index.html', render(desk)]);
}
