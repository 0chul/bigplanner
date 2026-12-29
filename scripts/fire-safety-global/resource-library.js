import { readFileSync } from 'node:fs';
import { previewTags } from './preview.js';
import {
  facilitiesHandoverPath,
  fireSafetyAdoptionPath,
  fireSafetyChecklistPath,
  fireSafetyEnglishAdoptionPath,
  fireSafetyEnglishAfterHoursPath,
  fireSafetyEnglishFaqPath,
  fireSafetyEnglishFeedPath,
  fireSafetyEnglishOverviewPdf,
  fireSafetyEnglishPath,
  fireSafetyEnglishResourcesPath,
  fireSafetyEnglishVideoPath,
  fireSafetyEnglishWorkloadPath,
  fireSafetyKoreanAfterHoursPath,
  fireSafetyKoreanFaqPath,
  fireSafetyKoreanFeedPath,
  fireSafetyKoreanOverviewPdf,
  fireSafetyKoreanResourcesPath,
  fireSafetyKoreanVideoPath,
  fireSafetyKoreanWorkloadPath,
  fireSafetyLanguages,
  fireSafetyPath,
  fireSafetyResourcesAlternates,
  fireSafetyTranslations,
  siteOrigin,
} from '../../src/utils/fireSafetyLocales.js';
import { readAdoptionCopy, readQuoteCopy } from './adoption-guide.js';
import { captionedDownload } from './video.js';
import { buildingAlt } from '../../src/utils/fireSafetyBuilding.js';
import { faqBundlePath, faqManualFor, faqWorksheetName } from './faq-authoring.js';
import { maintenanceRequestResource } from './maintenance-intake.js';
import { hotelResource } from './hotel-desk.js';
import { parkingResource } from './visitor-parking.js';
import { pilotKits, requestHandoverBundleUrl } from './pilot-kits.js';
import { escapeHtml, renderPageShare, shareAssets } from './sharing.js';
import { readWorkloadCopy } from './workload-calculator.js';
import { staffingDownload } from './maintenance-staffing.js';
import { readWalkthrough, worksheetLink } from './walkthrough.js';
import { integrationCopy, integrationReview } from './integration.js';
import { readBrief } from './quote-request.js';
import { renderScorecard, scorecardText } from './demo-scorecard.js';

const artworkPath = '/images/fire-safety-building.webp';
const faqBundleLabels = {
  ko: '17개 언어 FAQ 가이드와 엑셀 모음', en: 'FAQ guides and Excel templates in 17 languages',
  de: 'FAQ-Leitfäden und Excel-Vorlagen in 17 Sprachen', fr: 'Guides FAQ et modèles Excel en 17 langues',
  ja: '17言語のFAQ作成ガイドとExcelテンプレート', 'zh-Hant': '17 種語言的常見問題指南與 Excel 範本',
  ar: 'أدلة الأسئلة الشائعة ونماذج Excel بـ 17 لغة', nb: 'Veiledninger og Excel-maler for vanlige spørsmål på 17 språk',
  da: 'FAQ-vejledninger og Excel-skabeloner på 17 sprog', nl: 'FAQ-handleidingen en Excel-sjablonen in 17 talen',
  sv: 'Guider och Excel-mallar för vanliga frågor på 17 språk', fi: 'UKK-ohjeet ja Excel-pohjat 17 kielellä',
  it: 'Guide alle FAQ e modelli Excel in 17 lingue', he: 'מדריכים לשאלות נפוצות ותבניות Excel ב־17 שפות',
  es: 'Guías de preguntas frecuentes y plantillas de Excel en 17 idiomas',
  is: 'Leiðbeiningar og Excel-sniðmát fyrir algengar spurningar á 17 tungumálum',
  pt: 'Guias de perguntas frequentes e modelos Excel em 17 idiomas',
};
const rssType = 'application/rss+xml';
const localizedCopy = JSON.parse(readFileSync(new URL('./resource-library-copy.json', import.meta.url), 'utf8'));

export function facilityResourceTitle(code) {
  return code === 'en' ? 'Facilities resource library' : localizedCopy[code].title;
}

const libraries = [
  {
    code: 'ko', locale: 'ko_KR', path: fireSafetyKoreanResourcesPath, product: fireSafetyPath,
    otherCode: 'en', otherLabel: 'English', otherPath: fireSafetyEnglishResourcesPath,
    feed: fireSafetyKoreanFeedPath, brand: '빅플래너파트너스',
    title: '시설관리 운영 자료',
    intro: '입주사 민원 접수, FAQ 매뉴얼 작성, 교대 인계에 쓰는 무료 양식과 시연 자료입니다.',
    cardsHeading: '실무 도구와 시연 자료',
    workloadPath: fireSafetyKoreanWorkloadPath, workloadLabel: '반복 문의 응대 업무량 계산기',
    bundleLabel: '시설보수 요청서·교대 인계대장 17개 언어 다운로드 (ZIP)',
    languagesHeading: '언어별 제품과 자료',
    languageLinks: ['제품 소개', '시연 영상', '교대 인계', '업무량 계산기', '시연 신청', '도입 체크리스트', 'FAQ 작성표'],
    privacy: '개인정보 처리방침',
    emailShare: '이메일로 공유',
    shareCopy: {
      summary: '링크 공유', address: '페이지 주소', native: '앱으로 공유', copy: '링크 복사',
      copied: '링크를 복사했습니다.', manual: '위 주소를 선택해 복사해 주세요.',
    },
    resources: [
      { url: fireSafetyChecklistPath, title: '교대 인계 체크리스트', detail: '접수 위치, 담당자와 다음 확인 시점을 같은 기록에 남깁니다.',
        download: { url: `${fireSafetyChecklistPath}handoff-log.xlsx`, label: '교대 인계대장 엑셀 다운로드' } },
      { url: fireSafetyKoreanFaqPath, title: 'FAQ 매뉴얼 작성 양식', detail: '반복 문의의 답변 근거와 적용 범위를 정리하고 현장 책임자 승인을 기록합니다.',
        download: { url: fireSafetyKoreanFaqPath + faqWorksheetName, label: 'FAQ 작성용 엑셀 다운로드' } },
      { url: fireSafetyKoreanAfterHoursPath, title: '야간·휴일 냉난방 연장 운전 신청서', detail: '요청 구역과 사용 시간, 확인이 필요한 조건을 정리합니다.' },
      { url: fireSafetyKoreanVideoPath, title: '27초 냉방 민원 시연', detail: '가상 냉방 민원의 접수부터 담당자 배정과 교대 인계까지 확인합니다.', download: captionedDownload('ko') },
      { url: fireSafetyKoreanOverviewPdf, title: '방재실 AI 소개서 (PDF)', detail: '업무 흐름과 내부 실증 범위를 담은 한 장의 자료를 동료와 공유하세요.' },
      { url: fireSafetyAdoptionPath, title: '시설관리 도입 체크리스트와 견적 비교표', detail: '시범 운영과 시스템 연동 범위를 정하고 최대 세 곳의 초기 비용과 월 운영비를 첫 12개월 기준으로 비교하세요.',
        pair: { url: fireSafetyAdoptionPath + '#compare-costs', label: '첫해 비용 바로 계산하기' },
        download: { url: fireSafetyAdoptionPath + 'facilities-quote-comparison.xlsx', label: '도입 견적 비교표 엑셀 다운로드' } },
    ],
  },
  {
    code: 'en', locale: 'en_US', path: fireSafetyEnglishResourcesPath, product: fireSafetyEnglishPath,
    otherCode: 'ko', otherLabel: '한국어', otherPath: fireSafetyKoreanResourcesPath,
    feed: fireSafetyEnglishFeedPath, brand: 'BigPlanner Partners',
    title: 'Facilities operations resources',
    intro: 'Free templates and a short demo for managing tenant requests, writing building FAQs and handing over work between shifts.',
    cardsHeading: 'Tools, templates and demos',
    workloadPath: fireSafetyEnglishWorkloadPath, workloadLabel: 'Routine enquiry workload calculator',
    bundleLabel: 'Download request and handover templates in 17 languages (ZIP)',
    languagesHeading: 'Product and resources by language',
    languageLinks: ['Product', 'Demo video', 'Handover guide', 'Workload calculator', 'Request a demo', 'Pilot checklist', 'FAQ worksheet'],
    privacy: 'Privacy policy (Korean)',
    emailShare: 'Share by email',
    resources: [
      { url: facilitiesHandoverPath, title: 'Shift handover checklist', detail: 'Pass open requests to the next shift with the exact location, responsible person and next check.',
        download: { url: `${facilitiesHandoverPath}facilities-shift-handover-log.xlsx`, label: 'Download the handover Excel log' } },
      { url: fireSafetyEnglishFaqPath, title: 'Building FAQ worksheet', detail: 'Draft routine answers, cite the governing building manual and record on-site approval.',
        download: { url: fireSafetyEnglishFaqPath + faqWorksheetName, label: 'Download the FAQ Excel worksheet' } },
      { url: fireSafetyEnglishAfterHoursPath, title: 'After-hours HVAC request form', detail: 'Record the area, operating hours requested and details for facilities staff to check.' },
      { url: fireSafetyEnglishVideoPath, title: '27-second cooling request demo', detail: 'Follow a simulated cooling issue across intake, assignment and handover. Korean interface with English captions.', download: captionedDownload('en') },
      { url: fireSafetyEnglishOverviewPdf, title: 'Facilities AI overview (PDF)', detail: 'Forward a one-page summary of the workflow and the internal pilot sample.' },
      { url: fireSafetyEnglishAdoptionPath, title: 'Facilities AI pilot checklist', detail: 'Choose a pilot building, define which requests staff handle and compare records using a consistent baseline.',
        pair: { url: fireSafetyEnglishAdoptionPath + '#compare-costs', label: readQuoteCopy('en').link } },
    ],
  },
];

const libraryStyles = `
.library-lead { background: var(--paper); border-block-end: 1px solid var(--rule); }
.library-lead-inner { display: grid; grid-template-columns: minmax(0, 1.15fr) minmax(0, .9fr); align-items: center; gap: clamp(1.4rem, 5vw, 4rem); padding-block: clamp(1.8rem, 5vw, 3.5rem); }
.library-lead h1 { max-width: 20ch; font-size: clamp(2.05rem, 5vw, 3.65rem); }
.library-lead-inner:lang(da) > div { container-type: inline-size; }
.library-lead h1:lang(da) { font-size: clamp(1.45rem, 9.5cqi, 3.65rem); }
.library-lead .intro { color: var(--muted); margin-block: .9rem; }
.library-lead-image { display: block; width: 100%; height: auto; border-radius: .6rem; }
.library-section { padding-block: clamp(1.75rem, 4vw, 3.25rem); }
:lang(ko):is(.library-lead, .library-section) { word-break: keep-all; }
.library-section + .library-section { border-block-start: 1px solid var(--rule); }
.library-file-links { display: flex; flex-wrap: wrap; column-gap: 1.3rem; }
.library-grid, .library-languages { display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 1rem; padding: 0; margin: 1.05rem 0 0; list-style: none; }
.library-grid-four { grid-template-columns: repeat(2, minmax(0, 1fr)); }
.library-card { height: 100%; padding: clamp(.95rem, 2.2vw, 1.45rem); border: 1px solid var(--rule); border-block-start: 2px solid var(--green); border-radius: .45rem; }
.library-card h3 { font-size: 1.13rem; }
.library-card p { margin-block: .48rem 0; color: var(--muted); }
.library-card a[download] { display: inline-flex; align-items: center; min-height: 2.75rem; margin-block-start: .15rem; font-size: .94rem; }
.library-pilot { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: .9rem 1.5rem; padding: clamp(1rem, 3vw, 1.65rem); border: 1px solid var(--rule); border-radius: .6rem; background: var(--paper); }
.library-pilot > div { flex: 1 1 24rem; min-width: 0; }
.library-pilot h2 { font-size: clamp(1.3rem, 3vw, 1.9rem); }
.library-pilot p { max-width: 58ch; margin-block-start: .4rem; color: var(--muted); }
.library-pilot .button { display: inline-flex; align-items: center; min-height: 2.75rem; font-weight: 650; }
.library-languages { gap: 0 1.3rem; }
.library-language { padding-block: .75rem .5rem; border-block-start: 1px solid var(--rule); }
.library-language h3 { font-size: 1.08rem; }
.library-language-links { display: flex; flex-wrap: wrap; gap: 0 .65rem; }
.library-language-links a { display: inline-flex; align-items: center; min-height: 2.75rem; font-size: .9rem; }
.library-language-list { display: flex; flex-wrap: wrap; gap: .45rem; padding: 0; margin-block: 1rem 0; list-style: none; }
.library-language-list a { display: inline-flex; align-items: center; min-height: 2.75rem; padding-inline: .8rem; border: 1px solid var(--rule); border-radius: .4rem; }
.library-footer { border-block-start: 1px solid var(--rule); }
.library-footer nav { display: flex; flex-wrap: wrap; gap: .6rem 1.1rem; }
.library-plan { display: grid; grid-template-columns: minmax(0, 4fr) minmax(0, 5fr); gap: 1.3rem 3rem; scroll-margin-block: 1rem; }
.library-plan h2 { font-size: clamp(1.6rem, 3vw, 2.2rem); }
.library-plan p { margin-block-start: .8rem; color: var(--muted); }
#demo-scorecard .links { margin-block: 1.1rem .45rem; }
#demo-scorecard .links a { max-width: 100%; white-space: normal; }
#demo-scorecard .resource-link { display: inline-flex; align-items: center; min-height: 2.75rem; }
.library-plan ol { margin: 0; padding-inline-start: 1.6rem; }
.library-plan li { padding-inline-start: .4rem; }
.library-plan li::marker { color: var(--green); font-weight: 750; }
.library-plan li + li { padding-block-start: .75rem; border-block-start: 1px solid var(--rule); margin-block-start: .75rem; }
#integration-review { grid-template-columns: minmax(0, 5fr) minmax(0, 4fr); align-items: start; }
#integration-review ol { margin-block-start: 1.2rem; }
.integration-sample { padding: clamp(1.1rem, 2.7vw, 2rem); background: var(--paper); border-radius: .6rem; }
.integration-sample blockquote { margin: .8rem 0 .4rem; padding-inline-start: 1rem; border-inline-start: 3px solid var(--green); user-select: all; }
.integration-sample button { background: none; border: 0; text-decoration: underline; text-underline-offset: .2em; font: inherit; font-size: .94rem; color: var(--green); padding: .6rem 0; min-height: 44px; cursor: pointer; }
.integration-contact, .integration-address { display: flex; align-items: center; flex-wrap: wrap; gap: .25rem 1rem; }
.integration-contact { padding-block: .55rem; }
.integration-contact a { max-width: 100%; font-weight: 650; min-height: 44px; overflow-wrap: anywhere; }
.integration-address bdi { user-select: all; font-size: .95rem; overflow-wrap: anywhere; }
.integration-sample [role="status"] { font-size: .875rem; color: var(--green); }
.integration-sample .links { border-block-start: 1px solid var(--rule); padding-block-start: 1rem; margin-block-start: .6rem; }
.integration-sample .links a { min-height: 44px; max-width: 100%; padding-block: .55rem; line-height: 1.5; }
.integration-sample .links bdi { white-space: nowrap; }
@media (max-width: 48rem) { #integration-review { grid-template-columns: minmax(0, 1fr); } }
@media print { .integration-sample button, .integration-contact, .integration-sample .links, .integration-sample [role="status"] { display: none; } }
@media (max-width: 57rem) {
  .library-grid, .library-languages { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 38rem) {
  .library-lead-inner, .library-grid, .library-languages, .library-plan { grid-template-columns: minmax(0, 1fr); }
  .library-lead-image { display: none; }
}
`;

function renderResource({ url, title, detail, download, language, pair }) {
  return `<li><article class="library-card">
          <h3><a href="${escapeHtml(url)}"${language ? ` hreflang="${language}"` : ''}>${escapeHtml(title)}</a></h3>
          <p>${escapeHtml(detail)}</p>
          ${pair ? `<a class="resource-link" href="${escapeHtml(pair.url)}">${escapeHtml(pair.label)}</a><br>` : ''}
          ${download ? `<a href="${escapeHtml(download.url)}" download>${escapeHtml(download.label)}</a>` : ''}
        </article></li>`;
}

function renderLanguage(language, labels, requests, sourceCode) {
  const { code, label, path, videoPath, handoverPath, workloadPath, feedPath, resourcesPath, adoptionPath } = language;
  const base = code === 'ko' ? path : requests.get(code);
  if (!base) throw new Error(`Missing resource library request route for ${code}`);
  const campaign = code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global';
  const requestPath = `${base}?utm_source=resource_library&utm_medium=referral&utm_campaign=${campaign}&utm_content=${sourceCode}_list_${code.toLowerCase()}${code === 'ko' ? '#demo-request' : ''}`;
  const links = [path, videoPath, handoverPath, workloadPath, requestPath, adoptionPath, faqManualFor(code).faqPath].map((url, index) => {
    const text = labels[index];
    return `<a href="${escapeHtml(url)}" hreflang="${code}" aria-label="${escapeHtml(`${text} (${label})`)}">${escapeHtml(text)}</a>`;
  }).join('\n            ');
  return `<li class="library-language">
          <h3><a href="${resourcesPath}" lang="${code}" hreflang="${code}" dir="auto">${escapeHtml(label)}</a></h3>
          <div class="library-language-links">
            ${links}
            <a href="${escapeHtml(feedPath)}" type="${rssType}" hreflang="${code}" aria-label="${escapeHtml(`RSS (${label})`)}">RSS</a>
          </div>
        </li>`;
}

const planStyles = `
.plan-preview { container-type: inline-size; margin: 0; min-width: 0; background: #fff; border: 1px solid var(--rule); border-radius: .65rem; scroll-margin-block-start: 1rem; }
.plan-preview figcaption { padding: 1rem 1.2rem; background: var(--ink); color: white; border-radius: .6rem .6rem 0 0; }
.plan-preview figcaption strong { display: block; font-size: 1.1rem; }
.plan-preview figcaption span { font-size: .9rem; color: #cce6dc; }
.plan-preview table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; line-height: 1.4; font-size: .9rem; }
.plan-preview th, .plan-preview td { text-align: left; border-bottom: 1px solid var(--rule); padding: .57rem .52rem; vertical-align: top; }
.plan-preview th { color: var(--muted); font-weight: 550; }
.plan-preview thead th { background: var(--paper); color: var(--green); }
.plan-preview th span, .plan-preview td strong { display: block; }
.plan-preview tbody td { width: 36%; }
.plan-preview p { padding: .75rem 1rem; color: var(--muted); font-size: .87rem; }
.plan-preview a { display: inline-block; padding-top: .35rem; font-weight: 650; }
.plan-shift { padding: 1rem 1.25rem; border-inline-start: 3px solid var(--green); background: var(--paper); margin-top: 1.2rem; }
.plan-shift h3 { font-size: 1.08rem; }
.plan-shift a { display: inline-flex; align-items: center; min-height: 2.75rem; font-weight: 700; }
@container (max-width: 28rem) {
  .plan-preview table, .plan-preview tbody, .plan-preview thead { display: block; }
  .plan-preview tr { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .plan-preview tbody th { grid-column: 1/-1; padding-bottom: 0; border: 0; font-size: .8rem; }
  .plan-preview tbody td { width: auto; padding-top: .22rem; }
  .plan-preview td, .plan-preview thead th { font-size: clamp(.78rem, 4.35cqi, .9rem); }
  .plan-preview thead td { display: none; }
}
`;

function renderPlanExample(plan) {
  const cells = plan.rows.map(row => row.map(escapeHtml));
  return `<figure class="plan-preview" id="plan-example" aria-labelledby="plan-caption">
    <figcaption id="plan-caption"><strong>${escapeHtml(plan.caption)}</strong><span>${escapeHtml(plan.period)}</span></figcaption>
    <table aria-labelledby="plan-caption">
      <thead><tr><td></td>${cells.map(([id, status]) => `<th scope="col">${id}<span>${status}</span></th>`).join('')}</tr></thead>
      <tbody>${plan.fields.map((field, i) => `<tr><th scope="row">${escapeHtml(field)}</th>${cells.map(row =>
        `<td>${i === 0 ? `<strong>${row[2]}</strong>${row[3]}` : row[i + 3]}</td>`).join('')}</tr>`).join('')}</tbody>
    </table>
    <p>${escapeHtml(plan.note)}<br><a href="#maintenance-plan">${escapeHtml(plan.question)}</a></p>
  </figure>`;
}

function renderMaintenancePlan(plan, product, download, request) {
  if (!plan) return '';
  return `<section class="wrap library-section library-plan" id="maintenance-plan" aria-labelledby="plan-title">
      <div>
        <h2 id="plan-title">${escapeHtml(plan.heading)}</h2>
        <p>${escapeHtml(plan.intro)}</p>
        <div class="links">${download}</div>
        <div class="plan-shift">
          <h3>${escapeHtml(plan.question)}</h3>
          <p>${escapeHtml(plan.answer)}</p>
          <a href="${escapeHtml(request)}" data-guide-demo="cooling">${escapeHtml(plan.request)}</a>
        </div>
      </div>
      <div>
        <ol>${plan.steps.map(step => `<li>${escapeHtml(step)}</li>`).join('')}</ol>
        <div class="links">
          <a href="${product}shift-handover/">${escapeHtml(plan.handover)}</a>
          <a href="${product}#sample-cooling">${escapeHtml(plan.demo)}</a>
        </div>
      </div>
    </section>`;
}

function planDemoUrl(path, code) {
  return `${path}?utm_source=maintenance_plan&utm_medium=referral&utm_campaign=fire_safety_global&utm_content=${code}&topic=cooling`;
}

export function maintenancePlanArticle(code, product) {
  const plan = localizedCopy[code]?.plan;
  if (!plan) return;
  const library = siteOrigin + product + 'resources/';
  return {
    url: library + '#plan-example',
    title: plan.caption + ' · Excel',
    body: `<div lang="${code}"><p>${escapeHtml(plan.period)}. ${escapeHtml(plan.note)}</p>
      <p>${escapeHtml(plan.question)} ${escapeHtml(plan.answer)}</p>
      <p><a href="${library}#plan-example">${escapeHtml(plan.jump)}</a> · <a href="${library}${plan.file}">${escapeHtml(plan.download)} (XLSX)</a></p>
      <p><a href="${escapeHtml(planDemoUrl(siteOrigin + product + 'request/', code))}">${escapeHtml(plan.request)}</a></p></div>`,
  };
}

function renderLibrary(copy, styles, requests) {
  const canonical = siteOrigin + copy.path;
  const plan = localizedCopy[copy.code]?.plan;
  const download = plan
    ? `<a class="button" href="${copy.path}${escapeHtml(plan.file)}" download>${escapeHtml(plan.download)} (XLSX)</a>`
    : '';
  const tour = readWalkthrough(copy.code);
  const video = copy.resources.find(item => item.url === copy.product + 'demo-video/');
  const ko = copy.code === 'ko';
  const requestPath = ko ? copy.product : requests.get(copy.code);
  const campaign = ko ? 'fire_safety_launch' : 'fire_safety_global';
  const requestUrl = `${requestPath}?utm_source=resource_library&utm_medium=referral&utm_campaign=${campaign}&utm_content=${copy.code.toLowerCase()}${ko ? '#demo-request' : ''}`;
  const planRequest = plan && planDemoUrl(requestPath, copy.code);
  const title = escapeHtml(copy.title);
  const description = escapeHtml(copy.intro);
  const brand = escapeHtml(copy.brand);
  const alternates = fireSafetyResourcesAlternates.map(({ code, path }) =>
    `  <link rel="alternate" hreflang="${code}" href="${siteOrigin}${path}">`).join('\n');
  const maintenance = maintenanceRequestResource(copy.code);
  const resources = [maintenance, parkingResource(copy.code), hotelResource(copy.code), ...copy.resources].filter(Boolean);
  const cards = resources.map(renderResource).join('\n        ');
  const languages = copy.languageLinks
    ? fireSafetyLanguages.map((language) => renderLanguage(language, copy.languageLinks, requests, copy.code)).join('\n        ')
    : fireSafetyLanguages.filter(({ code }) => code !== copy.code).map(({ code, label, resourcesPath }) =>
      `<li><a href="${resourcesPath}" lang="${code}" hreflang="${code}" dir="auto">${escapeHtml(label)}</a></li>`).join('\n        ');
  const kit = pilotKits[copy.code];
  const subscription = copy.rssLabel
    ? `<a href="${copy.feed}" type="${rssType}">${escapeHtml(copy.rssLabel)}</a>`
    : `<a href="${fireSafetyKoreanFeedPath}" type="${rssType}" lang="ko" hreflang="ko">한국어 RSS</a>
        <a href="${fireSafetyEnglishFeedPath}" type="${rssType}" lang="en" hreflang="en">English RSS</a>`;

  return `<!doctype html>
<html lang="${copy.code}" dir="${copy.direction ?? 'ltr'}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title} | ${brand}</title>
  <meta name="description" content="${description}">
  <link rel="canonical" href="${canonical}">
${alternates}
  <link rel="alternate" type="${rssType}" title="${title} RSS" href="${siteOrigin}${copy.feed}">
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="BigPlanner Partners">
  <meta property="og:locale" content="${copy.locale}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${canonical}">
  ${previewTags('library', copy.code, copy.title)}
  ${shareAssets}
  <style>${styles}${libraryStyles}${plan ? planStyles : ''}</style>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-content">
      <a class="brand" href="${copy.product}" lang="${copy.code === 'ko' ? 'ko' : 'en'}" dir="ltr">${brand}</a>
      ${copy.otherPath
        ? `<a href="${copy.otherPath}" lang="${copy.otherCode}" hreflang="${copy.otherCode}">${copy.otherLabel}</a>`
        : `<a href="#library-languages">${escapeHtml(copy.languagesHeading)}</a>`}
    </div>
  </header>
  <main>
    <section class="library-lead" aria-labelledby="resources-title">
      <div class="wrap library-lead-inner">
        <div>
          <h1 id="resources-title">${title}</h1>
          <p class="intro">${description}</p>
          <p class="audience">${escapeHtml(tour.intro)}</p>
          <div class="links">
            ${plan ? `${download}<a href="#plan-example">${escapeHtml(plan.jump)}</a>` : ''}
            <a${plan ? '' : ' class="button"'} href="${copy.product}#product-demo">${escapeHtml(tour.title)}</a>
            ${scorecardText[copy.code] ? `<a href="#demo-scorecard">${escapeHtml(scorecardText[copy.code].title)}</a>` : ''}
            <a href="${video.url}">${escapeHtml(video.title)}</a>
            <a href="${escapeHtml(planRequest || requestUrl)}"${plan ? ' data-guide-demo="cooling"' : ''}>${escapeHtml(plan?.request ?? copy.requestLabel ?? copy.languageLinks[4])}</a>
            ${ko ? `<a href="${escapeHtml(requestUrl.replace('#demo-request', '#callback-request'))}">시연 일정 전화로 문의</a>
            <a href="#field-notes">상황별 작성 예시</a>` : ''}
          </div>
          <p><a class="resource-link" href="#integration-review">${escapeHtml(integrationCopy[copy.code].title)}</a></p>
          ${renderPageShare(copy.code, copy.title, canonical, copy.emailShare, copy.shareCopy)}
        </div>
        ${plan ? renderPlanExample(plan) : `<img class="library-lead-image" src="${artworkPath}" width="1672" height="941" alt="${escapeHtml(buildingAlt(copy.code))}">`}
      </div>
    </section>
    ${renderScorecard(copy.code)}
    ${renderMaintenancePlan(plan, copy.product, download, planRequest)}
    ${kit ? `<section id="pilot-kit" class="wrap library-section" aria-labelledby="pilot-kit-title">
      <div class="library-pilot">
        <div>
          <h2 id="pilot-kit-title">${escapeHtml(kit.title)}</h2>
          <p>${escapeHtml(kit.description)}</p>
        </div>
        <a class="button" href="${kit.path}" download>${escapeHtml(kit.download)}</a>
      </div>
    </section>` : ''}
    <section class="wrap library-section" aria-labelledby="library-files">
      <h2 id="library-files">${escapeHtml(copy.cardsHeading)}</h2>
      <div class="library-file-links">
        <a class="resource-link" href="${copy.product}quote-request/">${escapeHtml(readBrief(copy.code).open)}</a>
        ${worksheetLink(copy.code)}
        ${copy.workloadPath ? `<a class="resource-link" href="${copy.workloadPath}">${escapeHtml(copy.workloadLabel)}</a>` : ''}
        ${staffingDownload(copy.code)}
        <a class="resource-link" href="${requestHandoverBundleUrl}">${escapeHtml(copy.bundleLabel)}</a>
        <a class="resource-link" href="${faqBundlePath}" download>${escapeHtml(faqBundleLabels[copy.code])} <bdi>(ZIP)</bdi></a>
      </div>
      <ul class="library-grid${resources.length === 4 ? ' library-grid-four' : ''}" role="list">
        ${cards}
      </ul>
    </section>
    ${integrationReview(copy.code, copy.requestLabel ?? copy.languageLinks[4])}
    ${copy.code === 'ko' ? `<section id="field-notes" class="wrap library-section library-plan" aria-labelledby="notes-title">
      <div>
        <h2 id="notes-title">시설관리 상황별 작성 예시</h2>
        <p>빅플래너파트너스 네이버 블로그에서 입주사에게 보낼 답장과 교대 근무자에게 남길 기록을 비교해 보세요.</p>
        <a class="resource-link" href="https://blog.naver.com/bigplannerpartners/224494404338">시설관리 실무 글 모아보기</a>
      </div>
      <ol>
        <li><strong>영어로 조명 고장을 접수했다면</strong><br><a href="https://blog.naver.com/bigplannerpartners/224513752486">회의실 위치를 묻는 한영 답장과 인계 기록</a></li>
        <li><strong>주말 작업 승인을 기다리고 있다면</strong><br><a href="https://blog.naver.com/bigplannerpartners/224513702638">접수와 승인을 구분하는 문구와 교대 기록 세 줄</a></li>
        <li><strong>주차 문의가 잦다면</strong><br><a href="https://blog.naver.com/bigplannerpartners/224513634236">방문객 등록과 요금 문의를 나눠 응대 시간 계산하기</a></li>
        <li><strong>AI 도입 견적을 요청한다면</strong><br><a href="https://blog.naver.com/bigplannerpartners/224494586010">같은 조건으로 비교할 네 가지와 견적 상담 예문</a></li>
      </ol>
    </section>` : ''}
    <section class="wrap library-section" aria-labelledby="library-languages">
      <h2 id="library-languages">${escapeHtml(copy.languagesHeading)}</h2>
      <ul class="${copy.languageLinks ? 'library-languages' : 'library-language-list'}" role="list">
        ${languages}
      </ul>
    </section>
  </main>
  <footer class="library-footer">
    <div class="wrap">
      <span>${brand}</span>
      <nav>
        ${subscription}
        <a href="/privacy/" hreflang="ko">${escapeHtml(copy.privacy)}</a>
      </nav>
    </div>
  </footer>
</body>
</html>
`;
}

function localizedLibrary({ language, content, handover }) {
  const { code, direction, locale, path, resourcesPath, feedPath, handoverPath, workloadPath, videoPath, requestPath, adoptionPath } = language;
  const { title, intro, resourcesHeading, languagesHeading, bundleLabel } = localizedCopy[code];
  const workload = readWorkloadCopy(code);
  const guide = readAdoptionCopy(code);
  const faq = faqManualFor(code);
  const resources = [
    { url: handoverPath, title: handover.h1, detail: handover.description,
      download: { url: `${handoverPath}facilities-shift-handover-log.xlsx`, label: handover.download } },
    ...(faq ? [{ url: faq.faqPath, title: faq.copy.materialLabel, detail: faq.copy.libraryDetail,
      download: { url: faq.faqPath + faqWorksheetName, label: faq.copy.libraryDownload } }] : []),
    { url: workloadPath, title: workload.pageTitle, detail: workload.description },
    { url: videoPath, title: content.demoTitle, detail: content.watch.description, download: captionedDownload(code) },
    { url: adoptionPath, title: guide.title, detail: guide.description,
      pair: { url: adoptionPath + '#compare-costs', label: readQuoteCopy(code).link } },
  ];
  return {
    code, direction, locale, path: resourcesPath, product: path, feed: feedPath, brand: 'BigPlanner Partners',
    title, intro, cardsHeading: resourcesHeading, languagesHeading, bundleLabel, rssLabel: workload.rssLabel,
    emailShare: handover.share, privacy: workload.privacy, requestPath, requestLabel: content.formAction,
    resources,
  };
}

export function renderFacilityResourcePages(styles, localizations) {
  const requests = new Map(fireSafetyTranslations.map(({ code, requestPath }) => [code, requestPath]));
  const otherLibraries = localizations.filter(({ language }) => language.code !== 'en').map(localizedLibrary);
  return new Map([...libraries, ...otherLibraries].map((copy) => [`${copy.path}index.html`, renderLibrary(copy, styles, requests)]));
}
