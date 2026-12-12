// Rebuild with node scripts/fire-safety-global/render-previews.mjs on a workstation
// with fonts for Latin, Arabic, Hebrew, Korean, Japanese and Traditional Chinese.
// The JPEGs ship as static files. No fonts or browser are required on the host.
import { existsSync, mkdirSync, readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../../src/utils/fireSafetyLocales.js';
import { readWalkthrough } from './walkthrough.js';
import { readLocalizedProduct } from './video.js';
import { previewCopy, previewPath } from './preview.js';
import { escapeHtml as esc } from './sharing.js';

const publicDir = new URL('../../public/', import.meta.url);
const read = path => JSON.parse(readFileSync(new URL(path, import.meta.url), 'utf8'));
const libraries = read('./resource-library-copy.json');
const asset = name => 'data:image/' + name.split('.').pop() + ';base64,' +
  readFileSync(new URL('images/' + name, publicDir)).toString('base64');
const logo = asset('bigplanner-logo.png');
const building = asset('fire-safety-building.webp');
const css = `
* { box-sizing:border-box }
html,body { margin:0;width:1200px;height:630px }
body { --ink:#10293a;--accent:#a5e7ff;--paper:#edf5ff;position:relative;
  font:25px/1.34 "Segoe UI",Arial,sans-serif; color:white;background:var(--ink);
  display:grid; grid-template-columns:670px 530px; isolation:isolate }
body.product { --ink:#101c31;--paper:#edf2ff;--accent:#c1d1ff }
body.library { --ink:#113f37;--paper:#daeee4;--accent:#bcf9cf }
body:lang(ko) { font-family:"Noto Sans KR","Malgun Gothic",sans-serif;word-break:keep-all }
body:lang(ja) { font-family:"Noto Sans JP","Yu Gothic",sans-serif }
body:lang(zh) { font-family:"Microsoft JhengHei",sans-serif }
body:lang(ar),body:lang(he) { font-family:Tahoma,Arial,sans-serif }
main { padding:58px 0 53px;padding-inline-start:62px;display:grid;grid-template-rows:52px 1fr 51px;z-index:1 }
main img { width:287px }
section { display:flex;flex-direction:column;justify-content:center;align-items:start;gap:29px }
h1,h2,h3,p { margin:0; font-weight:700; text-wrap:balance }
h1 { font-size:70px;line-height:1.13;max-width:602px;letter-spacing:-.039em;padding-bottom:6px }
h1:lang(ar),h1:lang(he),h1:lang(ja),h1:lang(ko),h1:lang(zh) { line-height:1.31;letter-spacing:normal }
.library h1 { max-width:551px }
.note { display:flex;gap:19px;align-items:center;color:var(--accent);font-size:30px;font-weight:600 }
.note b { display:flex;gap:12px;align-items:center;line-height:1; padding:12px 20px;
  background:var(--accent);color:var(--ink);border-radius:8px;letter-spacing:.01em; font-size:26px }
.note svg { width:20px;height:20px;fill:currentColor }
footer { align-self:end;opacity:.85;font-weight:600;letter-spacing:.015em }
aside { position:relative;display:flex;align-items:center;justify-content:center }
.building { position:absolute;object-fit:cover;object-position:99% center;width:100%;height:100%;z-index:-2 }
aside::before { content:"";position:absolute;inset:0;background:linear-gradient(to right,var(--ink),transparent 33%),linear-gradient(0deg,#07172a80,transparent 80%);z-index:-1 }
aside:dir(rtl)::before { transform:scaleX(-1) }
.ticket { background:white; color:var(--ink);width:444px;padding:27px 30px 30px;
  border-radius:18px;box-shadow:0 14px 41px #00152d30;align-self:end;margin-bottom:52px;margin-inline-end:23px }
header { font-weight:700;display:flex;align-items:center;gap:13px;font-size:22px;letter-spacing:.045em }
header svg {width:34px;height:34px}
h2 { line-height:1.26;font-size:34px;margin-block:16px 10px }
.place { display:flex;align-items:center;gap:9px;font-size:24px;color:#39536a }
.place svg { width:22px;height:27px;flex:none }
.status { border-top:1.5px solid #d7e2e6; margin-top:21px;padding-top:18px;font-weight:650;
  color:#127254;display:flex;align-items:center;gap:12px;font-size:23px }
.status i { background:#16926d;width:14px;height:14px;border-radius:50%;flex:none }
.library aside {background:var(--paper)}
.library aside::before { display:none }
article { position:relative;background:#fff;color:var(--ink);padding:29px 31px;width:386px;height:470px;
  border-radius:9px;box-shadow:0 8px 22px #082e2520;border-top:12px solid #238e72 }
.sheet { position:absolute; background:#5da68c;transform:rotate(8deg);width:382px;height:452px;border-radius:10px }
h3 { font-size:31px;line-height:1.22;margin-bottom:22px }
.field { height:75px;border-bottom:2px solid #b9cfc5;color:#365652;font-weight:600;
  font-size:21px; display:flex;align-items:center }
.doc { display:block;width:36px;height:36px;margin-bottom:13px;color:#258368 }
`;
const icons = {
  doc: '<path d="M6 2h8l5 5v15H5V2Zm7 0v6h6M8 12h8m-8 4h6"/>',
  pin: '<path d="M20 10c0 5-8 12-8 12S4 15 4 10a8 8 0 1 1 16 0Z"/><circle cx="12" cy="10" r="2.7"/>',
  cooling: '<path d="M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-1-1-4M18 18l-1-4 4-1M3 13l4 1-1 4M18 6l-1 4 4 1"/>',
  play: '<path d="M5 3v18l15-9Z"/>',
};
const icon = name => `<svg class="${name}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" stroke-linecap="round">${icons[name]}</svg>`;

function template({ code, direction = 'ltr' }, kind) {
  const form = ({
    da: {fieldsTitle:'Vedligeholdelsesplan', fields:[['Måldato'],['Sted'],['Opgave']]},
    sv: {fieldsTitle:'Underhållsplan', fields:[['Måldatum'],['Plats'],['Åtgärd']]},
  })[code] ?? read('./maintenance-intake/' + code.toLowerCase() + '.json');
  const product = kind === 'product';
  const library = kind === 'library';
  const title = product ? readLocalizedProduct(code).heading :
    ({ ko:'시설관리 운영 자료', en:'Facilities operations resources' })[code] ?? libraries[code].title;
  const copy = previewCopy(kind, code, title);
  const headline = ({
    'ja-video': ['冷房の相談を', '次のシフトへ', '引き継ぐ'],
    'ja-product': ['ビル管理の', 'テナント対応を', '支援するAI'],
    'zh-Hant-product': ['物業管理 AI 助手', '查詢、維修與交更'],
    'zh-Hant-video': ['冷氣不足，', '如何交更跟進？'],
  })[code + '-' + kind] ?? [copy.headline];
  if (headline.join('').replaceAll('　','') !== copy.headline.replaceAll('　','')) throw Error('Preview headline mismatch');
  const tour = readWalkthrough(code);
  const { cooling } = tour;
  const ticket = `<img class="building" src="${building}" alt="">
    <div class="ticket">
      <header>${icon('cooling')}<bdi dir="ltr">DEMO-012</bdi></header>
      <h2>${esc(cooling.summary)}</h2>
      <div class="place">${icon('pin')}<span>${esc(cooling.place)}</span></div>
      <div class="status"><i></i>${esc(product ? cooling.status : tour.assigned)}</div>
    </div>`;
  const paper = `<div class="sheet"></div><article>${icon('doc')}
    <h3>${esc(form.fieldsTitle)}</h3>
    ${form.fields.slice(0,3).map(([name]) => `<div class="field">${esc(name)}</div>`).join('')}
  </article>`;
  const badge = product ? '' : `<b dir="ltr">${library ? 'PDF / XLSX' : icon('play') + ' 0:27'}</b>`;
  return `<!DOCTYPE html><html lang="${code}" dir="${direction}"><meta charset="utf-8"><style>${css}</style>
    <body class="${kind}">
      <main>
        <img src="${logo}" alt="BigPlanner Partners">
        <section>
          <h1>${headline.length === 1 ? esc(copy.headline) : headline.map(line => '<span style="white-space:nowrap">' + esc(line) + '</span>').join('<br>')}</h1>
          <div class="note">${badge}<span>${esc(product ? tour.title : copy.note)}</span></div>
        </section>
        <footer><bdi dir="ltr">bigplanner.co.kr</bdi></footer>
      </main>
      <aside>${library ? paper : ticket}</aside>
    </body></html>`;
}

const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  headless:true, args:['--disable-background-networking'],
});
try {
  const page = await browser.newPage();
  await page.setViewport({ width:1200, height:630, deviceScaleFactor:1 });
  await page.setRequestInterception(true);
  page.on('request', request => request.url().startsWith('data:') ? request.continue() : request.abort());
  mkdirSync(new URL('fire-safety-ai/previews/', publicDir), { recursive:true });
  for (const lang of fireSafetyLanguages) {
    for (const kind of ['video', 'library', 'product']) {
      if (kind === 'product' && lang.code === 'ko') continue; // The Korean product already has a dedicated preview.
      await page.setContent(template(lang, kind), { waitUntil:'load' });
      const report = await page.evaluate(async () => {
        await Promise.all([...document.images].map(image => image.decode()));
        await document.fonts.ready;
        const fit = (selector, height, min) => {
          const el = document.querySelector(selector);
          if (!el) return;
          let size = parseFloat(getComputedStyle(el).fontSize);
          const overflow = () => el.scrollHeight > height || el.scrollWidth > el.clientWidth + 1;
          while (overflow() && size > min) el.style.fontSize = --size + 'px';
          if (overflow()) throw Error('Text overflow ' + el.innerText);
          return size;
        };
        const headline = fit('h1',264,43);
        fit('.note',65,23);
        fit('h3',95,22);
        fit('h2',92,26);
        fit('.place',72,20);
        fit('.status',92,19);
        for(const el of document.querySelectorAll('.field')){
          let size=21;
          while(el.scrollHeight > el.clientHeight && size>17)el.style.fontSize=--size+'px';
        }
        for(const el of document.querySelectorAll('body,main,section,aside,article,.field,.ticket,footer')){
          const rect=el.getBoundingClientRect();
          if(rect.left < -1 || rect.right>1201 || rect.bottom>631 || rect.top < -1 ||
              el.scrollWidth>el.clientWidth+1 || el.scrollHeight>el.clientHeight+1)
            throw Error('Preview bounds ' + el.tagName + ' ' + el.className);
        }
        return headline;
      });
      const path = fileURLToPath(new URL(previewPath(kind, lang.code).slice(1), publicDir));
      await page.screenshot({ type:'jpeg', quality:91, path });
      console.log(lang.code,kind,report);
    }
  }
} finally {
  await browser.close();
}
