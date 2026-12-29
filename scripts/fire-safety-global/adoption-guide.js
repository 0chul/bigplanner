import { readFileSync } from 'node:fs';
import qrcode from 'qrcode-generator';
import {
  fireSafetyAdoptionAlternates,
  fireSafetyLanguages,
  fireSafetyTranslations,
  siteOrigin,
} from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml, renderPageShare, shareAssets } from './sharing.js';
import { faqManualFor } from './faq-authoring.js';
import { readBrief } from './quote-request.js';

const styles = readFileSync(new URL('./adoption-guide/pilot.css', import.meta.url), 'utf8');
const proposalCopy = JSON.parse(readFileSync(new URL('../../src/data/fireSafetyProposal.json', import.meta.url), 'utf8'));
const inquiryCopy = {
  ...JSON.parse(readFileSync(new URL('../../src/data/fireSafetyInquiry.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('../../src/data/fireSafetyInquiryEurope.json', import.meta.url), 'utf8')),
};
const policyReference = 'https://www.gov.uk/government/publications/facilities-management-standards-for-govs-004-property/facilities-management-standard-001-management-and-services#access-to-fm-services';
const hongKongPolicyReference = 'https://www.pmsa.org.hk/tc/licensing-regime/property-management-services';
const pilotSheetLinks = {
  en: 'Download the blank pilot results worksheet',
  de: 'Leeres Auswertungsblatt für den Pilotbetrieb herunterladen',
  fr: 'Télécharger la fiche vierge de bilan du pilote',
  ja: '試験運用の結果比較表（記入用）をダウンロード',
  'zh-Hant': '下載空白試行成效比較表',
  ar: 'تنزيل نموذج فارغ لنتائج التشغيل التجريبي',
  nb: 'Last ned et tomt skjema for pilotresultatene',
  da: 'Hent et tomt skema til resultaterne af afprøvningen',
  nl: 'Download het lege werkblad voor de pilotresultaten',
  sv: 'Ladda ner ett tomt formulär för pilotresultaten',
  fi: 'Lataa pilotin tulosten tyhjä vertailulomake',
  it: 'Scarica la scheda vuota per i risultati della prova',
  he: 'הורדת טופס ריק להשוואת תוצאות הניסוי',
  es: 'Descargar la ficha en blanco para evaluar la prueba piloto',
  is: 'Sækja autt eyðublað fyrir niðurstöður prófunar',
  pt: 'Descarregar a ficha em branco para avaliar os resultados do teste',
};
const alternates = fireSafetyAdoptionAlternates.map(({ code, path }) =>
  `  <link rel="alternate" hreflang="${code}" href="${siteOrigin + path}">`).join('\n');

export function readAdoptionCopy(code) {
  return JSON.parse(readFileSync(new URL(`./adoption-guide/${code.toLowerCase()}.json`, import.meta.url), 'utf8'));
}

export function readQuoteCopy(code) {
  const labels = JSON.parse(readFileSync(new URL(`./quote-comparison/${code.toLowerCase()}.json`, import.meta.url), 'utf8'));
  for (const key of ['title', 'lead', 'calc', 'link', 'oneTime', 'monthly', 'total', 'option', 'missing', 'invalid', 'gap', 'notice', 'reset', 'format']) {
    if (!labels[key]?.trim()) throw new Error(`Missing quote comparison label ${code}.${key}`);
  }
  return labels;
}

function renderAdoptionGuide(language, copy) {
  const { code, label, locale, path, direction = 'ltr', adoptionPath, videoPath, requestPath, feedPath, handoverPath, workloadPath, resourcesPath } = language;
  const canonical = siteOrigin + adoptionPath;
  const title = escapeHtml(copy.title);
  const description = escapeHtml(copy.description);
  const shareDescription = escapeHtml(copy.shareDescription ?? copy.description);
  const localReference = code === 'zh-Hant';
  const { title: compareTitle, lead, calc, link, ...labels } = readQuoteCopy(code);
  if (!pilotSheetLinks[code]) throw new Error(`Missing pilot sheet link for ${code}`);
  if (!proposalCopy[code]?.submit?.trim()) throw new Error(`Missing proposal action for ${code}`);
  if (!inquiryCopy[code]?.title?.trim()) throw new Error(`Missing cost inquiry action for ${code}`);
  const inputCopy = Object.entries(labels).map(([key, value]) =>
    `data-${key === 'oneTime' ? 'one-time' : key}="${escapeHtml(value)}"`).join(' ');
  const tracking = `utm_source=adoption_guide&utm_medium=referral&utm_campaign=fire_safety_global&utm_content=${code}`;
  const request = escapeHtml(`${requestPath}?${tracking}`);
  const inquiry = escapeHtml(`${path}?${tracking}#cost-inquiry`);
  const resources = [handoverPath, faqManualFor(code).faqPath, workloadPath, resourcesPath];
  if (copy.scope.length !== 6 || copy.example.length !== 3 || copy.metrics.length !== 2 || copy.materials.length !== resources.length) {
    throw new Error(`Invalid facilities pilot checklist structure for ${code}`);
  }
  const languages = fireSafetyLanguages.filter((item) => item.code !== code)
    .map((item) => `<a href="${item.adoptionPath}" lang="${item.code}" hreflang="${item.code}" dir="auto">${escapeHtml(item.label)}</a>`).join('\n      ');
  const checks = copy.scope.map(({ heading, text }) => `<article class="check">
            <h3><label><input type="checkbox">${escapeHtml(heading)}</label></h3>
            <p>${escapeHtml(text)}</p>
          </article>`).join('\n          ');
  const example = copy.example.map(({ label, value }) =>
    `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`).join('\n          ');
  const metrics = copy.metrics.map(({ title, text }) =>
    `<li><strong>${escapeHtml(title)}</strong> ${escapeHtml(text)}</li>`).join('\n          ');
  const materialLinks = resources.map((url, index) =>
    `<li><a href="${url}">${escapeHtml(copy.materials[index])}</a></li>`).join('\n          ');

  return `<!doctype html>
<html lang="${code}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | BigPlanner Partners</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
${alternates}
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(copy.rss)}" href="${siteOrigin + feedPath}">
  <meta property="og:type" content="article">
  <meta property="og:site_name" content="BigPlanner Partners">
  <meta property="og:locale" content="${locale}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${shareDescription}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${siteOrigin}/images/fire-safety-organic-og.jpg">
  <meta name="twitter:card" content="summary_large_image">
  ${shareAssets}
  <style>${styles}</style>
  <link rel="stylesheet" href="/fire-safety-ai/quote-comparison.css">
  <script defer src="/fire-safety-ai/quote-comparison.js"></script>
  <link rel="stylesheet" href="/fire-safety-ai/pilot-results.css">
  <script defer src="/fire-safety-ai/pilot-copy.js"></script>
  <script defer src="/fire-safety-ai/pilot-results.js"></script>
</head>
<body>
  <header><div class="wrap">
    <a href="${path}" class="brand" lang="en">BigPlanner Partners</a>
    <details class="guide-languages"><summary>${escapeHtml(label)}</summary>
      <nav class="guide-language-links">${languages}</nav>
    </details>
  </div></header>
  <main>
    <section class="hero" aria-labelledby="guide-title"><div class="wrap">
      <h1 id="guide-title">${escapeHtml(copy.heading)}</h1>
      <p>${escapeHtml(copy.intro)}</p>
      <div class="actions">
        <a class="button" href="#checklist">${escapeHtml(copy.open)}</a>
        <a href="#compare-costs">${escapeHtml(link)}</a>
        <button class="print" id="print-checklist" type="button" hidden>${escapeHtml(copy.print)}</button>
      </div>
      ${renderPageShare(code, copy.title, canonical, copy.share.email, copy.share)}
    </div></section>
    <div class="wrap">
      <section class="section" id="checklist" aria-labelledby="scope-heading">
        <h2 id="scope-heading">${escapeHtml(copy.scopeHeading)}</h2>
        <div class="checks">
          ${checks}
        </div>
        <p class="note">${escapeHtml(copy.safety)}</p>
      </section>
      <section class="section" aria-labelledby="example-heading">
        <h2 id="example-heading">${escapeHtml(copy.exampleHeading)}</h2>
        <dl class="example">
          ${example}
        </dl>
        <p><a href="${videoPath}">${escapeHtml(copy.watch)}</a></p>
        <p>${escapeHtml(copy.interfaceNote)}</p>
      </section>
      <section class="section" aria-labelledby="measure-heading">
        <h2 id="measure-heading">${escapeHtml(copy.pilotHeading)}</h2>
        <p>${escapeHtml(copy.baseline)}</p>
        <ul class="measures">
          ${metrics}
        </ul>
        <p>${escapeHtml(copy.review)}</p>
        <div id="pilot-results" hidden></div>
        <p><a href="/fire-safety-ai/pilot-sheets/${code.toLowerCase()}.pdf" download="facilities-pilot-results-${code.toLowerCase()}.pdf">${escapeHtml(pilotSheetLinks[code])} <bdi dir="ltr">(A4 PDF)</bdi></a></p>
        <p class="reference">${escapeHtml(copy.referenceIntro)} <a href="${localReference ? hongKongPolicyReference : policyReference}" hreflang="${localReference ? code : 'en'}">${escapeHtml(copy.referenceLabel)}</a></p>
      </section>
      <section class="section" id="compare-costs" aria-labelledby="compare-heading">
        <h2 id="compare-heading">${escapeHtml(compareTitle)}</h2>
        <p><a href="${language.quotePath}">${escapeHtml(readBrief(code).open)}</a></p>
        <p>${escapeHtml(lead)}</p>
        <p class="quote-formula">${escapeHtml(calc)}</p>
        <div class="quote-comparison" hidden ${inputCopy}></div>
        <div class="actions">
          <a class="button" href="${inquiry}">${escapeHtml(inquiryCopy[code].title)}</a>
        </div>
      </section>
      <section class="section" aria-labelledby="pricing-heading">
        <h2 id="pricing-heading">${escapeHtml(copy.pricingHeading)}</h2>
        <p>${escapeHtml(copy.pricing)}</p>
        <div class="actions">
          <a class="button" href="${request}">${escapeHtml(copy.demoLabel)}</a>
          <a class="button proposal-link" href="${path}#proposal-request"><span>${escapeHtml(proposalCopy[code].submit)} <bdi dir="ltr">(PDF)</bdi></span></a>
        </div>
      </section>
      <section class="section" aria-labelledby="materials-heading">
        <h2 id="materials-heading">${escapeHtml(copy.resourcesHeading)}</h2>
        <ul class="materials">
          ${materialLinks}
        </ul>
      </section>
    </div>
  </main>
  <footer><div class="wrap">
    <span lang="en">BigPlanner Partners</span>
    <a href="${feedPath}" type="application/rss+xml">${escapeHtml(copy.rss)}</a>
    <a href="/privacy/" hreflang="ko">${escapeHtml(copy.privacy)}</a>
  </div></footer>
  <script>
    const printChecklist = document.getElementById('print-checklist');
    printChecklist.addEventListener('click', () => window.print());
    printChecklist.hidden = false;
  </script>
</body>
</html>
`;
}

export function renderAdoptionPages() {
  const files = new Map(fireSafetyTranslations.map((language) =>
    [`${language.adoptionPath}index.html`, renderAdoptionGuide(language, readAdoptionCopy(language.code))]));
  // Paper copies return to the corresponding language without any entered counts.
  for (const { adoptionPath } of fireSafetyLanguages) {
    const qr = qrcode(0, 'M');
    qr.addData(siteOrigin + adoptionPath + '#pilot-results', 'Byte');
    qr.make();
    files.set(adoptionPath + 'pilot-results.svg', qr.createSvgTag({ cellSize: 3, margin: 12 }));
  }
  return files;
}
