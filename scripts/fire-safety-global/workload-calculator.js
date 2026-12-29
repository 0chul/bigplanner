import { readFileSync } from 'node:fs';
import {
  fireSafetyEnglishFaqPath,
  fireSafetyKoreanFaqPath,
  fireSafetyLanguages,
  fireSafetyWorkloadAlternates,
  siteOrigin,
} from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml, renderPageShare, shareAssets } from './sharing.js';
import { faqManualFor } from './faq-authoring.js';
import { comparisonPanel, comparisonStyles, comparisonCopy } from './workload-comparison.js';
import { workloadActions } from './workload-actions.js';
import { staffingJump, staffingSection, staffingStyles } from './maintenance-staffing.js';

const faqPaths = { ko: fireSafetyKoreanFaqPath, en: fireSafetyEnglishFaqPath };
const embedCopy = JSON.parse(readFileSync(new URL('./workload-calculator/embed-copy.json', import.meta.url), 'utf8'));

const inputs = [
  { name: 'requests', max: 100000, mode: 'numeric', value: 20 },
  { name: 'minutes', max: 1440, mode: 'decimal', value: 2 },
  { name: 'days', max: 31, mode: 'numeric', value: 22 },
  { name: 'eligible', max: 100, mode: 'numeric', value: 60 },
];

const examples = [
  { name: 'baseline', value: 14.7, unit: 'hours' },
  { name: 'review', value: 8.8, unit: 'hours' },
  { name: 'requests', value: 264, unit: 'cases' },
];

export function readWorkloadCopy(code) {
  return JSON.parse(readFileSync(new URL(`./workload-calculator/${code}.json`, import.meta.url), 'utf8'));
}

export function renderWorkloadCalculatorPages(styles) {
  const alternates = fireSafetyWorkloadAlternates.map(({ code, path }) =>
    `  <link rel="alternate" hreflang="${code}" href="${siteOrigin + path}">`).join('\n');
  return new Map(fireSafetyLanguages.flatMap((language) => {
    const { code, label, locale, direction = 'ltr', path: product, workloadPath, workloadEmbedPath, videoPath, feedPath, handoverPath } = language;
    const copy = readWorkloadCopy(code);
    const { capacity } = copy;
    if (!['heading', 'label', 'result', 'note', 'example'].every(key => capacity?.[key]?.trim())) {
      throw new Error(`Incomplete working-hours comparison for ${code}`);
    }
    const canonical = siteOrigin + workloadPath;
    const title = escapeHtml(`${copy.pageTitle} | BigPlanner Partners`);
    const description = escapeHtml(copy.description);
    const numberLocale = locale.replace('_', '-');
    const numberFormat = new Intl.NumberFormat(numberLocale);
    const percent = new Intl.NumberFormat(numberLocale, { style: 'percent', maximumFractionDigits: 1 });
    const request = code === 'ko' ? product : `${product}request/`;
    const campaign = code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global';
    const fragment = code === 'ko' ? '#demo-request' : '';
    const query = `utm_source=workload_calculator&utm_medium=referral&utm_campaign=${campaign}&utm_content=${code.toLowerCase()}`;
    const requestUrl = `${request}?${query}${fragment}`;
    const embeddedRequestUrl = requestUrl.replace('utm_source=workload_calculator', 'utm_source=workload_embed');
    const embeddedCalculatorUrl = `${canonical}?utm_source=workload_embed&utm_medium=referral&utm_campaign=${campaign}&utm_content=${code.toLowerCase()}`;
    const frameCode = `<iframe src="${siteOrigin + workloadEmbedPath}" title="${escapeHtml(copy.pageTitle)}" width="900" height="1060" loading="lazy" referrerpolicy="no-referrer" sandbox="allow-scripts allow-popups allow-popups-to-escape-sandbox" style="display:block;box-sizing:border-box;width:100%;max-width:900px;height:clamp(760px,calc(1920px - 100vw),1500px);border:1px solid #cdd9d2;border-radius:12px;"></iframe>\n<a href="${escapeHtml(embeddedCalculatorUrl)}">${escapeHtml(copy.open)} · BigPlanner Partners</a>`;
    const { label: embedLabel, instruction: embedInstruction } = embedCopy[code];
    const navigation = fireSafetyLanguages.map(({ code: itemCode, label: itemLabel, workloadPath: itemPath }) =>
      `<a href="${itemPath}" hreflang="${itemCode}" lang="${itemCode}" dir="auto"${itemCode === code ? ' aria-current="page"' : ''}>${escapeHtml(itemLabel)}</a>`).join('\n            ');
    const fields = inputs.map(({ name, max, mode, value }) => `
              <label>
                <span>${escapeHtml(copy.fields[name])}</span>
                <input type="text" inputmode="${mode}" name="${name}" data-workload-max="${max}" value="${numberFormat.format(value)}" autocomplete="off" dir="auto" required aria-describedby="${name}-range">
                <small id="${name}-range"><bdi>${numberFormat.format(0)}–${numberFormat.format(max)}</bdi></small>
              </label>`).join('');
    const results = examples.map(({ name, value, unit }) => `
              <div>
                <dt>${escapeHtml(copy.result[name])}</dt>
                <dd><strong><bdi data-workload-result="${name}">${numberFormat.format(value)}</bdi></strong> ${escapeHtml(copy.result[unit])}</dd>
              </div>`).join('');
    const guidePath = faqPaths[code] ?? handoverPath;
    const faq = faqManualFor(code);
    const renderPage = (embedded) => `<!doctype html>
<html lang="${code}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
${embedded ? '  <meta name="robots" content="noindex, follow">' : alternates}
  <link rel="alternate" type="application/rss+xml" title="${escapeHtml(copy.rssLabel)}" href="${siteOrigin + feedPath}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="BigPlanner Partners">
  <meta property="og:locale" content="${locale}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  <meta property="og:image" content="${siteOrigin}/images/fire-safety-organic-og.jpg">
  <meta name="twitter:card" content="summary_large_image">
  ${embedded ? '' : shareAssets}
  <script defer src="/fire-safety-ai/workload-calculator.js?v=20261230a"></script>
  <style>${styles}
    .calculator-wrap { width: min(64rem, 100% - 2rem); margin-inline: auto; }
    html[lang="ko"] .calculator-wrap { word-break: keep-all; }
    .site-header .calculator-wrap { position: relative; }
    .calculator-language summary { min-height: 2.75rem; align-content: center; padding-inline: .5rem; color: var(--green); cursor: pointer; }
    .calculator-language nav { position: absolute; z-index: 1; inset-block-start: calc(100% - .35rem); inset-inline-end: 0; width: min(22rem, 80vw); padding: .6rem; border: 1px solid var(--rule); border-radius: .5rem; background: #fff; box-shadow: 0 8px 24px #17302a15; }
    .calculator-language nav a { display: inline-flex; align-items: center; min-height: 2.75rem; }
    .calculator-head { padding-block: clamp(1.9rem, 4vw, 3.6rem) 1.8rem; }
    .calculator-head h1 { max-width: 25ch; font-size: clamp(2rem, 4.8vw, 3.65rem); }
    .calculator-head .intro { max-width: 65ch; margin-block-end: 0; }
    .calculator-body { padding-block: 1.4rem 2.5rem; }
    .calculator-grid { display: grid; grid-template-columns: minmax(0, 1.05fr) minmax(0, 1fr); gap: 1.2rem; align-items: start; }
    .calculator-panel { min-width: 0; border: 1px solid var(--rule); border-radius: .75rem; padding: clamp(1rem, 2.6vw, 1.65rem); }
    .calculator-panel fieldset { padding: 0; margin: 0; border: 0; min-width: 0; }
    .calculator-panel legend, .calculator-panel h2 { margin: 0; padding: 0; font-size: 1.26rem; font-weight: 750; line-height: 1.3; }
    .calculator-fields { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .9rem 1rem; margin-block: 1.05rem; }
    .calculator-fields label { display: grid; grid-template-rows: 1fr auto auto; gap: .25rem; align-items: end; font-weight: 650; line-height: 1.4; }
    .calculator-fields small { font-size: .81rem; font-weight: 450; color: var(--muted); }
    .calculator-fields input { width: 100%; min-height: 2.8rem; border: 1px solid #839b90; border-radius: .38rem; padding: .45rem .62rem; color: var(--ink); background: #fff; font: inherit; font-variant-numeric: tabular-nums; }
    .calculator-fields input:focus-visible, .calculator-reset:focus-visible { outline: 3px solid #367e71; outline-offset: 2px; }
    .calculator-fields input[aria-invalid="true"] { border-color: #a32727; }
    .calculator-fields input:disabled { background: var(--paper); }
    .calculator-reset { min-height: 2.75rem; border: 1px solid #839b90; border-radius: .38rem; padding: .35rem .75rem; background: #fff; color: var(--green); font: inherit; font-weight: 650; cursor: pointer; }
    .calculator-reset:hover { background: var(--paper); }
    .calculator-reset:disabled { color: var(--muted); cursor: default; }
    .calculator-invalid { color: #8e2626; margin-block: .65rem 0; }
    .calculator-results { background: var(--paper); }
    .calculator-results dl { margin: .7rem 0 .8rem; }
    .calculator-results dl > div { display: flex; flex-wrap: wrap; align-items: baseline; justify-content: space-between; gap: .05rem .75rem; padding: .5rem 0; border-block-end: 1px solid var(--rule); }
    .calculator-results dt { font-size: .95rem; }
    .calculator-results dd { color: var(--green); margin: 0; }
    .calculator-results strong { font-size: 1.55rem; line-height: 1.15; font-variant-numeric: tabular-nums; }
    .calculator-share-label { display: block; font-size: .85rem; color: var(--muted); }
    .calculator-results progress { display: block; width: 100%; margin-block-start: .25rem; accent-color: var(--green); }
    .calculator-example { color: var(--muted); font-size: .93rem; margin: .85rem 0 1.5rem; }
    .calculator-capacity { margin-bottom: 1.8rem; }
    .calculator-capacity .calculator-fields { align-items: center; margin-block-end: .8rem; }
    .calculator-capacity p { margin: .55rem 0 0; max-width: 82ch; }
    .capacity-result { padding: .85rem 1rem; background: var(--paper); border-radius: .5rem; }
    .capacity-result strong { display: block; font-size: 1.8rem; line-height: 1.35; color: var(--green); font-variant-numeric: tabular-nums; overflow-wrap: anywhere; }
    @media (max-width: 38rem) { .calculator-capacity .calculator-fields { grid-template-columns: minmax(0, 1fr); } }
    .calculator-method { border-block-start: 1px solid var(--rule); padding-block-start: 1.5rem; }
    .calculator-method h2 { font-size: clamp(1.25rem, 2.6vw, 1.75rem); }
    .calculator-method ol { margin-block: .65rem; padding-inline-start: 1.4rem; max-width: 72ch; }
    .calculator-method li + li { margin-block-start: .42rem; }
    .calculator-embedding { margin-block-start: .65rem; }
    .calculator-embedding summary { color: var(--green); min-height: 2.75rem; align-content: center; cursor: pointer; font-weight: 650; }
    .calculator-embedding textarea { display: block; margin-block-start: .35rem; width: 100%; max-width: 58rem; resize: vertical; border: 1px solid var(--rule); border-radius: .38rem; padding: .65rem; background: var(--paper); color: var(--ink); font: .88rem/1.45 ui-monospace, monospace; }
    .calculator-embed .calculator-head { padding-block: .9rem .8rem; }
    .calculator-embed .calculator-head h1 { font-size: clamp(1.5rem, 4.8vw, 2.1rem); max-width: 32ch; }
    .calculator-embed .calculator-body { padding-block: .8rem 1rem; }
    .calculator-embed .calculator-panel { padding: .85rem; }
    .calculator-embed .calculator-fields { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: .6rem .7rem; }
    .calculator-embed .calculator-fields label { font-size: .9rem; }
    .calculator-embed .calculator-results dl > div { padding-block: .35rem; }
    .calculator-embed .links { margin-block-start: .75rem; }
    footer { border-block-start: 1px solid var(--rule); }
    @media (max-width: 46rem) {
      .calculator-grid { grid-template-columns: 1fr; gap: .9rem; }
    }
    @media (max-width: 25rem) {
      .calculator-fields { grid-template-columns: 1fr; }
    }
    ${embedded ? '' : comparisonStyles}
    ${!embedded && ['en','ko'].includes(code) ? staffingStyles : ''}
  </style>
</head>
<body${embedded ? ' class="calculator-embed"' : ''}>
  ${embedded ? '' : `<header class="site-header">
    <div class="calculator-wrap header-content">
      <a class="brand" href="${product}" lang="en">BigPlanner <span>Partners</span></a>
      <details class="calculator-language">
        <summary aria-label="${escapeHtml(`${copy.languageLabel} · ${label}`)}"><bdi lang="${code}">${escapeHtml(label)}</bdi></summary>
        <nav class="languages" aria-label="${escapeHtml(copy.languageLabel)}">
            ${navigation}
        </nav>
      </details>
    </div>
  </header>`}
  <main>
    <section class="hero" aria-labelledby="calculator-title">
      <div class="calculator-wrap calculator-head">
        <h1 id="calculator-title">${escapeHtml(embedded && code === 'en' ? copy.open : copy.heading)}</h1>
        <p class="intro">${escapeHtml(embedded && ['ko','en'].includes(code) ? copy.example : copy.intro)}</p>
        ${embedded ? '' : workloadActions(language, requestUrl, query)}
        ${embedded ? '' : staffingJump(code)}
      </div>
    </section>
    <div class="calculator-wrap calculator-body">
      <div class="calculator-grid">
        <form class="calculator-panel" id="workload" data-workload-form data-number-locale="${numberLocale}" novalidate>
          <fieldset data-workload-fields disabled>
            <legend>${escapeHtml(copy.inputsHeading)}</legend>
            <div class="calculator-fields">${fields}
            </div>
            <button class="calculator-reset" type="button" data-workload-reset>${escapeHtml(copy.reset)}</button>
          </fieldset>
          <p class="calculator-invalid" data-workload-invalid role="status" hidden>${escapeHtml(copy.invalid)}</p>
          <noscript><p>${escapeHtml(copy.enableScripts)}</p></noscript>
        </form>
        <section class="calculator-panel calculator-results" aria-labelledby="results-title">
          <h2 id="results-title">${escapeHtml(copy.resultsHeading)}</h2>
          <div aria-live="polite" aria-atomic="true">
            <dl>${results}
            </dl>
          </div>
          <span class="calculator-share-label" id="review-share">${escapeHtml(copy.result.share)}</span>
          <progress data-workload-share aria-labelledby="review-share" value="60" max="100"></progress>
          ${embedded ? '' : `<a class="scenario-jump" href="#busy-days">${escapeHtml(comparisonCopy[code].heading)} <span aria-hidden="true">↓</span></a>`}
        </section>
      </div>
      ${embedded ? '' : `
      <section class="calculator-panel calculator-capacity" id="staff-hours" aria-labelledby="capacity-title">
        <h2 id="capacity-title">${escapeHtml(capacity.heading)}</h2>
        <div class="calculator-fields">
          <label>
            <span>${escapeHtml(capacity.label)}</span>
            <input type="text" form="workload" name="staffHours" value="${numberFormat.format(160)}" inputmode="decimal" dir="auto" disabled
              data-workload-max="744" data-workload-min="0.1" required autocomplete="off" aria-describedby="staff-hours-range capacity-invalid">
            <small id="staff-hours-range"><bdi>${numberFormat.format(0.1)}–${numberFormat.format(744)}</bdi></small>
          </label>
          <div class="capacity-result" aria-live="polite" aria-atomic="true">
            <span>${escapeHtml(capacity.result)}</span>
            <strong><bdi data-capacity-percent>${percent.format(20 * 2 * 22 / 60 / 160)}</bdi></strong>
          </div>
        </div>
        <p class="calculator-invalid" id="capacity-invalid" role="status" hidden>${escapeHtml(copy.invalid)}</p>
        <p>${escapeHtml(capacity.note)}</p>
      </section>
      ${comparisonPanel({ code, copy, numberFormat, product, campaign })}
      ${staffingSection(code, requestUrl.replace(`utm_content=${code.toLowerCase()}`, `utm_content=${code.toLowerCase()}_site`))}`}
      ${embedded ? `<div class="links">
        <a class="button" href="${escapeHtml(embeddedRequestUrl)}" target="_blank" rel="noopener">${escapeHtml(copy.request)}</a>
        <a href="${escapeHtml(embeddedCalculatorUrl)}" target="_blank" rel="noopener">${escapeHtml(copy.open)} · <span lang="en">BigPlanner Partners</span></a>
      </div>` : `<section class="calculator-method" aria-labelledby="method-title">
        <h2 id="method-title">${escapeHtml(copy.methodHeading)}</h2>
        <ol>
          ${copy.method.map(item => `<li>${escapeHtml(item)}</li>`).join('\n          ')}
        </ol>
        <details class="calculator-example"><summary>${escapeHtml(copy.fields.requests)} · <bdi>${numberFormat.format(20)}</bdi></summary><p>${escapeHtml(copy.example)}</p><p>${escapeHtml(capacity.example)}</p></details>
        ${code === 'ko' ? '<p><a href="https://blog.naver.com/bigplannerpartners/224513634236">예시로 보기 · 방재실 주차 문의 100건을 두 유형으로 나누는 법</a></p>' : ''}
        <div class="links">
          <a href="${guidePath}">${escapeHtml(copy.readGuide)}</a>
          ${faq && faq.faqPath !== guidePath ? `<a href="${faq.faqPath}">${escapeHtml(faq.copy.materialLabel)}</a>` : ''}
          <a href="${videoPath}">${escapeHtml(copy.watch)}</a>
        </div>
        ${renderPageShare(code, copy.pageTitle, canonical, copy.share.email, copy.share)}
        <details class="calculator-embedding" id="embed-calculator">
          <summary>${escapeHtml(embedLabel)}</summary>
          <label>${escapeHtml(embedInstruction)}
            <textarea dir="ltr" rows="6" spellcheck="false" readonly>${escapeHtml(frameCode)}</textarea>
          </label>
        </details>
      </section>`}
    </div>
  </main>
  ${embedded ? '' : `<footer><div class="calculator-wrap header-content"><span lang="en">BigPlanner Partners</span><a href="${feedPath}" type="application/rss+xml">${escapeHtml(copy.rssLabel)}</a><a href="/privacy/" hreflang="ko">${escapeHtml(copy.privacy)}</a></div></footer>`}
</body>
</html>
`;
    return [
      [`${workloadPath}index.html`, renderPage(false)],
      [`${workloadEmbedPath}index.html`, renderPage(true)],
    ];
  }));
}
