import { readFileSync } from 'node:fs';
import { facilitiesEmail, fireSafetyLanguages, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml, renderPageShare, shareAssets } from './sharing.js';
import { readWorkloadCopy } from './workload-calculator.js';
import { readWalkthrough } from './walkthrough.js';
import { bilingualExample, renderIntakeOptions } from './bilingual-intake.js';
import { actions, inquiry, integrationCopy } from './integration.js';
import { guideActions, guideActionStyles } from './guide-actions.js';
import { readBrief } from './quote-request.js';
import { intakeCosts } from './maintenance-cost.js';
import { intakeDemoUrl, renderCommonArea } from './common-area.js';
import { renderSiteHandover } from './site-handover.js';
import { renderRepeatCheck, lightCheckStyles } from './repeat-exercise.js';

const downloadName = 'maintenance-request-form.txt';
export const maintenanceRequestLanguages = fireSafetyLanguages.map(language => ({
  ...language,
  maintenancePath: `${language.path}maintenance-request-form/`,
}));

const styles = `
.intake-page { width: min(54rem, 100% - 2rem); margin-inline: auto; }
.intake-page:lang(ko) { word-break: keep-all; }
.intake-page h1 { font-size: clamp(1.95rem, 5vw, 3.35rem); max-width: 27ch; }
.intake-page h2 { font-size: clamp(1.4rem, 3.5vw, 2rem); }
.intake-trail { margin-block-end: .8rem; font-size: .875rem; color: var(--muted); }
.intake-trail ol { display: flex; flex-wrap: wrap; gap: .15rem .5rem; margin: 0; padding: 0; list-style: none; }
.intake-trail li > span[aria-hidden] { margin-inline-end: .45rem; }
.intake-page section { padding-block: clamp(1.25rem, 4vw, 2.4rem); }
.intake-page section + section { border-block-start: 1px solid var(--rule); }
.intake-page section > p { max-width: 66ch; margin-block-start: .55rem; }
.intake-notice { padding: .7rem .9rem; border-inline-start: 3px solid var(--green); background: var(--paper); }
.intake-cost { margin-block-start: 1.5rem; padding: 1.15rem; border-inline-start: 3px solid var(--green); background: var(--paper); overflow-wrap: anywhere; }
.intake-cost h3 { margin: 0; font-size: 1.15rem; line-height: 1.4; }
.intake-cost p { max-width: 65ch; margin: .65rem 0 1rem; }
.intake-contact { display: flex; align-items: center; flex-wrap: wrap; gap: 0 1rem; margin-block-start: .65rem; border-block-start: 1px solid var(--rule); padding-block-start: .55rem; }
.intake-contact bdi { font-size: .95rem; user-select: all; }
.intake-contact button { font: inherit; font-size: .94rem; min-height: 44px; border: 0; padding: .5rem 0; background: none; color: var(--green); text-decoration: underline; text-underline-offset: .2em; cursor: pointer; overflow-wrap: anywhere; max-width: 100%; }
.intake-contact [role=status] { font-size: .875rem; color: var(--green); }
.intake-cost [data-draft-url] { display: block; font-size: .9rem; margin-block-start: .6rem; }
.intake-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .7rem; margin-block: 1.05rem 0; }
.intake-fields > div { padding: .65rem .8rem; border: 1px solid var(--rule); border-radius: .35rem; break-inside: avoid; }
.intake-fields dt { font-weight: 650; line-height: 1.35; }
.intake-fields dd { margin: .35rem 0 0; }
.intake-blank dd { min-height: 1.55rem; border-block-end: 1px solid var(--rule); }
.intake-jump { display: block; width: fit-content; padding-block: .65rem; font-weight: 650; text-underline-offset: .17em; overflow-wrap: anywhere; }
.intake-jump::before { content: '↓ '; }
.intake-example { overflow-wrap: anywhere; }
.intake-example h2 { scroll-margin-block-start: 1.25rem; }
.intake-example dd .intake-translation { margin-block-start: .55rem; border-block-start: 1px solid var(--rule); padding-block-start: .55rem; }
.intake-next .links a { white-space: normal; max-width: 100%; overflow-wrap: anywhere; }
.intake-print { font: inherit; color: var(--green); background: white; border: 1px solid var(--rule); border-radius: .4rem; padding: .65rem .95rem; cursor: pointer; }
.intake-print:focus-visible { outline: 3px solid #367e71; outline-offset: 4px; }
:is(.intake-repeat, .site-handover) { margin-block-start: 1rem; border: 1px solid var(--rule); border-radius: .45rem; overflow-wrap: anywhere; }
:is(.intake-repeat, .site-handover) summary { padding: .85rem 1rem; cursor: pointer; color: var(--green); font-weight: 700; }
:is(.intake-repeat, .site-handover) summary:focus-visible { outline: 3px solid var(--green); outline-offset: 2px; }
:is(.intake-repeat, .site-handover)[open] summary { background: var(--paper); }
#site-handover { scroll-margin-block-start: 7rem; }
.repeat-body { padding: 1rem; }
.repeat-report { font-weight: 650; font-size: 1.16rem; }
.repeat-body ol { margin: 1rem 0; padding-inline-start: 1.45rem; }
.repeat-body li + li { margin-block-start: .7rem; }
.repeat-body li::marker { color: var(--green); font-weight: 700; }
.repeat-body .links { margin-block-start: .8rem; }
.repeat-body .links a { white-space: normal; max-width: 100%; }
.repeat-body .intake-translation { margin-block-start: .45rem; }
.intake-tour { margin-block-start: 1.25rem; padding-inline-start: 1rem; border-inline-start: 3px solid var(--rule); color: var(--muted); }
.intake-tour .links { margin-block-start: .4rem; }
.intake-pair:not([hidden]) { display: flex; flex-wrap: wrap; align-items: center; gap: .45rem 1rem; margin-block-start: 1.2rem; }
.intake-pair label { font-weight: 650; }
.intake-swap:not([hidden]), .intake-examples:not([hidden]) { display: flex; flex-wrap: wrap; align-items: center; gap: .25rem .65rem; }
.intake-swap, .intake-examples a { padding-block: .6rem; font-weight: 650; text-underline-offset: .17em; }
.intake-examples:not([hidden]) { column-gap: 1.4rem; margin-block: .6rem; padding-inline: .85rem; background: var(--paper); border-inline-start: 3px solid var(--green); }
.intake-form.is-paired .intake-tour a[href$="#product-demo"] { display: none; }
.intake-pair select { font: inherit; padding: .45rem .6rem; min-height: 2.75rem; max-width: 100%; border: 1px solid var(--green); border-radius: .35rem; background: #fff; color: var(--ink); }
.intake-pair select:focus-visible { outline: 3px solid #367e71; outline-offset: 4px; }
.intake-translation { display: block; margin-block-start: .25rem; color: var(--muted); text-align: start; font-weight: 500; }
.intake-info .intake-translation, .intake-notice .intake-translation { margin-block-start: .55rem; }
.intake-source { display: none; }
@media screen and (max-width: 38rem) {
  .intake-fields { grid-template-columns: minmax(0, 1fr); }
}
@page { size: A4; margin: 12mm; }
@media print {
  .site-header, .intake-intro, .intake-example, .intake-next, .intake-actions, body > footer { display: none; }
  .intake-page { width: 100%; color: #000; font-size: 10pt; line-height: 1.3; }
  .intake-page .intake-form { padding: 0; border: 0; }
  .intake-form .intake-pair:not([hidden]), .intake-form .intake-examples:not([hidden]) { display: none; }
  .intake-form h2 { font-size: 16pt; }
  .intake-form h2 .intake-translation { font-size: 13pt; }
  .intake-page section > p { max-width: none; margin-block-start: 2mm; }
  .intake-notice { padding: 1.5mm 2mm; }
  .intake-form .intake-translation { color: #203b35; margin-block-start: .6mm; }
  .intake-fields { gap: 3mm 6mm; margin-block: 4mm 3mm; }
  .intake-fields > div { padding: 2mm 2.5mm; display: flex; flex-direction: column; }
  .intake-blank dd { min-height: 23mm; flex: 1; border-block-end-color: #65786f; }
  .is-paired .intake-blank dd { min-height: 17mm; }
  .intake-source { display: flex; gap: 4mm; align-items: center; break-inside: avoid; font-size: 9pt; }
  .intake-source img { width: 24mm; height: 24mm; image-rendering: pixelated; }
  .intake-source a { color: inherit; }
}
`;

function readCopy(code) {
  const copy = JSON.parse(readFileSync(new URL(`./maintenance-intake/${code.toLowerCase()}.json`, import.meta.url), 'utf8'));
  if (!Array.isArray(copy.fields) || copy.fields.length !== 8 ||
      copy.fields.some(field => !Array.isArray(field) || field.length !== 2 || field.some(value => typeof value !== 'string' || !value.trim()))) {
    throw new Error(`Invalid maintenance request fields for ${code}`);
  }
  // Only the fictional ticket already printed on the public page can be paired.
  if (!copy.fields[7][1].includes('DEMO-012') || !copy.fields[1][1].includes('A-5.12')) {
    throw new Error('Unexpected cooling example for ' + code);
  }
  return { ...copy, publishedExample: copy.fields.map(([, value]) => value) };
}

export function maintenanceRequestResource(code) {
  const language = maintenanceRequestLanguages.find(item => item.code === code);
  if (!language) return null;
  const copy = readCopy(code);
  return {
    url: language.maintenancePath,
    title: copy.title,
    detail: copy.description,
    download: { url: language.maintenancePath + downloadName, label: copy.download },
    pair: bilingualExample(code, language.maintenancePath),
  };
}

function renderPage(language, copy, baseStyles) {
  const { code, label, locale, direction = 'ltr', path, maintenancePath, resourcesPath, handoverPath, adoptionPath, videoPath, feedPath } = language;
  const canonical = siteOrigin + maintenancePath;
  const brief = readBrief(code);
  const [costTitle, costQuestion] = intakeCosts[code];
  const [, copyDraft, draftCopied] = actions[code];
  const {copy: copyAddress, copied: addressCopied} = inquiry[code];
  const draft = costQuestion + '\n\n' + canonical + '#example-title';
  const mailto = 'mailto:' + facilitiesEmail + '?subject=' + encodeURIComponent(brief.subject) + '&body=' + encodeURIComponent(draft);
  const pair = renderIntakeOptions(code, canonical, maintenanceRequestLanguages, readCopy);
  const { share, request } = readWorkloadCopy(code);
  const tour = readWalkthrough(code);
  const demoRequestUrl = intakeDemoUrl(language);
  const exercise = renderRepeatCheck(language);
  const english = maintenanceRequestLanguages.find(item => item.code === 'en').maintenancePath;
  const linkTags = [...maintenanceRequestLanguages, { code: 'x-default', maintenancePath: english }]
    .map(item => `  <link rel="alternate" hreflang="${item.code}" href="${siteOrigin + item.maintenancePath}">`).join('\n');
  const navigation = maintenanceRequestLanguages.map(item =>
    `<a href="${item.maintenancePath}" lang="${item.code}" hreflang="${item.code}" dir="auto"${item.code === code ? ' aria-current="page"' : ''}>${escapeHtml(item.label)}</a>`).join('\n        ');
  const renderFields = blank => copy.fields.map(([field, value]) =>
    `<div><dt>${escapeHtml(field)}</dt><dd${blank ? ' aria-hidden="true"' : ''}>${blank ? '' : escapeHtml(value)}</dd></div>`).join('\n        ');
  const title = escapeHtml(copy.title);
  const description = escapeHtml(copy.description);
  const library = escapeHtml(copy.library);
  const breadcrumbs = JSON.stringify({
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: copy.library, item: siteOrigin + resourcesPath },
      { '@type': 'ListItem', position: 2, name: copy.title, item: canonical },
    ],
  }).replaceAll('<', '\\u003c');
  return `<!doctype html>
<html lang="${code}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | BigPlanner Partners</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
${linkTags}
  <link rel="alternate" type="application/rss+xml" title="RSS (${escapeHtml(label)})" href="${siteOrigin + feedPath}">
  <meta property="og:type" content="article">
  <meta property="og:locale" content="${locale}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:image" content="${siteOrigin}/images/fire-safety-organic-og.jpg">
  <meta name="twitter:card" content="summary_large_image">
  <script type="application/ld+json">${breadcrumbs}</script>
  ${shareAssets.replace('share.js"', 'share.js?v=intake-contact"')}
  <style>${baseStyles}${styles}${guideActionStyles}${exercise ? lightCheckStyles : ''}</style>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-content">
      <a class="brand" href="${resourcesPath}" lang="en" dir="ltr">BigPlanner <span>Partners</span></a>
      <nav class="languages" aria-label="${escapeHtml(copy.languageLabel)}">
        ${navigation}
      </nav>
    </div>
  </header>
  <main class="intake-page">
    <section class="intake-intro" aria-labelledby="page-title">
      <nav class="intake-trail" aria-label="${library}">
        <ol role="list">
          <li><a href="${resourcesPath}">${library}</a></li>
          <li><span aria-hidden="true">/</span><span aria-current="page">${title}</span></li>
        </ol>
      </nav>
      <h1 id="page-title">${title}</h1>
      <p>${description}</p>
      ${guideActions(language, 'maintenance_request_form', request)}
    </section>
    <section class="intake-form" id="blank-form" aria-labelledby="fields-title">
      <h2 id="fields-title">${escapeHtml(copy.fieldsTitle)}</h2>
      ${pair.picker}
      <p class="intake-info">${escapeHtml(copy.intro)}</p>
      <p class="intake-notice">${escapeHtml(copy.emergency)}</p>
      <div class="intake-actions">
        <div class="links">
          <a class="button" href="${maintenancePath + downloadName}" download>${escapeHtml(copy.download)}</a>
          <button type="button" class="intake-print" hidden>${escapeHtml(copy.print)}</button>
        </div>
        ${pair.shortcut}
        ${renderCommonArea(language)}
        ${exercise}
        ${renderSiteHandover(language)}
        <div class="intake-tour">
          <p>${escapeHtml(tour.intro)}</p>
          <div class="links">
            <a href="${path}#product-demo">${escapeHtml(tour.title)}</a>
            <a href="${videoPath}">${escapeHtml(copy.demo)}</a>
            <a href="${escapeHtml(demoRequestUrl)}">${escapeHtml(request)}</a>
          </div>
        </div>
        ${renderPageShare(code, copy.title, canonical, share.email, share)}
      </div>
      <dl class="intake-fields intake-blank">
        ${renderFields(true)}
      </dl>
      ${pair.source}
    </section>
    <section class="intake-example" aria-labelledby="example-title">
      <h2 id="example-title" tabindex="-1">${escapeHtml(copy.exampleTitle)}</h2>
      <p>${escapeHtml(copy.exampleNote)}</p>
      <dl class="intake-fields">
        ${renderFields(false)}
      </dl>
    </section>
    <section class="intake-next" aria-labelledby="next-title">
      <h2 id="next-title">${escapeHtml(copy.nextTitle)}</h2>
      <p>${escapeHtml(copy.nextText)}</p>
      <div class="links" data-intake-followup>
        <a href="${handoverPath}">${escapeHtml(copy.handover)}</a>
        <a href="${adoptionPath}">${escapeHtml(copy.pilot)}</a>
        <a href="${resourcesPath}#integration-review">${escapeHtml(integrationCopy[code].title)}</a>
        <a href="${videoPath}">${escapeHtml(copy.demo)}</a>
        <a href="${escapeHtml(demoRequestUrl)}">${escapeHtml(request)}</a>
      </div>
      <aside class="intake-cost" id="intake-cost" aria-labelledby="intake-cost-title">
        <h3 id="intake-cost-title">${escapeHtml(costTitle)}</h3>
        <p data-intake-draft>${escapeHtml(costQuestion)}<span hidden>\n\n<bdi data-draft-url dir="ltr">${escapeHtml(canonical)}#example-title</bdi></span></p>
        <div class="links">
          <a href="${language.quotePath}">${escapeHtml(brief.open)}</a>
          <a href="${escapeHtml(mailto)}">${escapeHtml(brief.email)}</a>
          ${code === 'ko' ? '<a href="/fire-safety-ai/#callback-request">전화로 비용 상담 신청</a>' : ''}
        </div>
        <div class="intake-contact">
          <bdi dir="ltr">${escapeHtml(facilitiesEmail)}</bdi>
          <button type="button" data-copy-address data-done="${escapeHtml(addressCopied)}" hidden>${escapeHtml(copyAddress)}</button>
          <button type="button" data-copy-request data-done="${escapeHtml(draftCopied)}" hidden>${escapeHtml(copyDraft)}</button>
          <span role="status"></span>
        </div>
      </aside>
    </section>
  </main>
  <footer><div class="wrap">
    <span lang="en" dir="ltr">BigPlanner Partners</span><a href="${resourcesPath}">${library}</a>
  </div></footer>
  ${pair.data}
  <script src="/fire-safety-ai/maintenance-languages.js?v=2"></script>
  <script src="/fire-safety-ai/repeat-check.js?v=3"></script>
</body>
</html>
`;
}

export function renderMaintenanceRequestPages(baseStyles) {
  return maintenanceRequestLanguages.flatMap(language => {
    const copy = readCopy(language.code);
    const plain = [copy.title, copy.intro, copy.emergency,
      ...copy.fields.map(([field]) => `${field}\n_______________________________________________`),
      `BigPlanner Partners · ${copy.library}\n${siteOrigin + language.maintenancePath}`,
    ].join('\n\n');
    return [
      [`${language.maintenancePath}index.html`, renderPage(language, copy, baseStyles)],
      [language.maintenancePath + downloadName, `${plain}\n`],
    ];
  });
}
