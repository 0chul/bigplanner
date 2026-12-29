import { readFileSync } from 'node:fs';
import { fireSafetyEnglishOverviewPdf, fireSafetyHandoverAlternates, fireSafetyLanguages, fireSafetyTranslations, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { readAdoptionCopy, renderAdoptionPages } from './adoption-guide.js';
import { readBrief, renderQuoteRequests } from './quote-request.js';
import { faqManualFor, faqManuals, renderFaqManualPages } from './faq-authoring.js';
import { renderFacilitiesFullIndex, renderFacilitiesIndex } from './facilities-index.js';
import { integrationCopy } from './integration.js';
import { guideActions, guideActionStyles } from './guide-actions.js';
import { hotelDesks, renderHotelDesks } from './hotel-desk.js';
import { parkingLanguages, renderParkingPages } from './visitor-parking.js';
import { maintenanceRequestLanguages, renderMaintenanceRequestPages } from './maintenance-intake.js';
import { repeatExerciseCopy } from './repeat-exercise-copy.js';
import { facilityResourceTitle, renderFacilityResourcePages } from './resource-library.js';
import { escapeHtml, renderPageShare, shareAssets } from './sharing.js';
import { captionedDownload, demoVideo, readLocalizedProduct } from './video.js';
import { readWorkloadCopy, renderWorkloadCalculatorPages } from './workload-calculator.js';
import { worksheetFor } from './walkthrough.js';

const pagePaths = new Set([
  ...hotelDesks.map(({ hotelPath }) => hotelPath),
  ...parkingLanguages.map(({ parkingPath }) => parkingPath),
  ...faqManuals.map(({ faqPath }) => faqPath),
  ...maintenanceRequestLanguages.map(({ maintenancePath }) => maintenancePath),
  ...fireSafetyLanguages.flatMap(({ resourcesPath, workloadPath, workloadEmbedPath }) => [resourcesPath, workloadPath, workloadEmbedPath]),
  ...fireSafetyTranslations.flatMap(({ path, handoverPath, videoPath }) => [path, handoverPath, videoPath]),
  ...fireSafetyTranslations.map(({ adoptionPath }) => adoptionPath),
  ...fireSafetyLanguages.map(({ quotePath }) => quotePath),
]);
const contentTypes = { '.vtt': 'text/vtt', '.txt': 'text/plain', '.html': 'text/html', '.svg': 'image/svg+xml' };
const styles = readFileSync(new URL('./landing.css', import.meta.url), 'utf8');
const handoverTemplate = readFileSync(new URL('./shift-handover.html', import.meta.url), 'utf8');
const cueTimes = ['00:00:00.000', '00:00:04.400', '00:00:09.800', '00:00:15.300', '00:00:21.400', '00:00:27.000'];
const englishOverviewDownload = `<a href="${fireSafetyEnglishOverviewPdf}" download="bigplanner-facilities-ai-en.pdf">Download the facilities AI overview (PDF)</a>`;
const handoverTime = JSON.parse(readFileSync(new URL('./handover-time.json', import.meta.url), 'utf8'));
const cleaningDownloads = {
  en: `<a href="/fire-safety-ai/cleaning-repair-handover.pdf#page=2">Open the English handover exercise (PDF, page 2)</a>
          <a href="/fire-safety-ai/cleaning-repair-kit.zip" download>Get the exercise and four Excel workbooks (ZIP, English and Korean)</a>`,
  'zh-Hant': '<a href="/fire-safety-ai/venue-handover-zh-hant.pdf" download>下載會議中心場務交接單（繁體中文 PDF，A4 一頁）</a>',
};

function resourceFeedTags({ code, feedPath }, guideTitle) {
  const title = code === 'en' ? 'Facilities operations resources RSS' : escapeHtml(`${guideTitle} RSS`);
  const label = code === 'en' ? 'Facilities resources RSS' : 'RSS';
  const accessibleLabel = code === 'en' ? label : title;
  return {
    rssHead: `<link rel="alternate" type="application/rss+xml" title="${title}" href="${siteOrigin + feedPath}">`,
    rssLink: `<a href="${feedPath}" type="application/rss+xml" aria-label="${accessibleLabel}">${label}</a>`,
  };
}

function renderHandover(language, content, formAction) {
  const { code, path, handoverPath, requestPath, videoPath, locale, direction = 'ltr' } = language;
  const url = siteOrigin + handoverPath;
  const tracking = 'utm_source=handover_template&utm_medium=referral&utm_campaign=fire_safety_global';
  const { title, note, ...labels } = handoverTime[code];
  const drillTags = new URLSearchParams({
    utm_source: 'handover_time', utm_medium: 'referral', utm_campaign: 'fire_safety_global',
    utm_content: code.toLowerCase(), topic: 'cleaning',
  });
  const demoUrl = `${videoPath}?${tracking}&utm_content=${code.toLowerCase()}`;
  const requestUrl = `${requestPath}?${tracking}&utm_content=${code.toLowerCase()}`;
  const values = {
    ...Object.fromEntries(Object.entries(content)
      .filter(([, value]) => typeof value === 'string')
      .map(([key, value]) => [key, escapeHtml(value)])),
    code, direction, locale, url, productPath: path, styles: styles + guideActionStyles, ...resourceFeedTags(language, content.h1),
    practiceTitle: escapeHtml(title), practiceNote: escapeHtml(note),
    practiceLabels: escapeHtml(JSON.stringify(labels)),
    practiceRequest: escapeHtml(requestPath + '?' + drillTags),
    guideActions: guideActions(language, 'handover_template', formAction),
    alternates: fireSafetyHandoverAlternates.map(({ code, path }) =>
      `  <link rel="alternate" hreflang="${code}" href="${siteOrigin}${path}">`).join('\n'),
    navigation: fireSafetyLanguages.map(({ code: itemCode, label, handoverPath }) =>
      `<a href="${handoverPath}" lang="${itemCode}" hreflang="${itemCode}" dir="auto"${itemCode === code ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a>`).join('\n          '),
    checklist: content.checklist.map((step) => `<li>${escapeHtml(step)}</li>`).join('\n          '),
    example: content.example.map(([label, value]) =>
      `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`).join('\n          '),
    // Previously cached sharing scripts drop the exercise when carrying a blog referral.
    shareAssets: shareAssets.replace('share.js"', 'share.js?v=handover-time"'),
    pageShare: renderPageShare(code, content.h1, url, content.share),
    resourcesPath: language.resourcesPath,
    integrationTitle: escapeHtml(integrationCopy[code].title),
    demoUrl: escapeHtml(demoUrl),
    requestUrl: escapeHtml(requestUrl),
    formAction: escapeHtml(formAction),
  };
  const template = handoverTemplate
    .replace('{{overviewDownload}}', code === 'en' ? englishOverviewDownload : '')
    .replace('{{cleaningDownloads}}', cleaningDownloads[code] ?? '');
  return template.replace(/{{(\w+)}}/g, (_, key) => {
    if (!Object.hasOwn(values, key) || !values[key]) throw new Error(`Missing handover ${code} value for ${key}`);
    return values[key];
  });
}

function renderCaptions(subtitles) {
  if (subtitles.length !== cueTimes.length - 1) throw new Error('Incorrect number of demo captions');
  return `WEBVTT\n\n${subtitles.map((line, index) => `${cueTimes[index]} --> ${cueTimes[index + 1]}\n${line}`).join('\n\n')}\n`;
}

export function fireSafetyGlobalPages() {
  const localizations = fireSafetyTranslations.map((language) => {
    const filename = `${language.code.toLowerCase()}.json`;
    const content = readLocalizedProduct(language.code);
    const handover = JSON.parse(readFileSync(new URL(`./handover/${filename}`, import.meta.url), 'utf8'));
    return { language, content, handover };
  });
  const files = new Map([
    ['/llms.txt', renderFacilitiesIndex()],
    ['/llms-full.txt', renderFacilitiesFullIndex()],
    ...renderAdoptionPages(),
    ...renderQuoteRequests(),
    ...renderFaqManualPages(styles),
    ...renderMaintenanceRequestPages(styles),
    ...renderHotelDesks(),
    ...renderParkingPages(),
    ...renderFacilityResourcePages(styles, localizations),
    ...renderWorkloadCalculatorPages(styles),
  ]);
  for (const { language, content, handover } of localizations) {
    files.set(`${language.path}demo.vtt`, renderCaptions(content.subtitles));
    files.set(`${language.handoverPath}index.html`, renderHandover(language, handover, content.formAction));
  }
  // Send only the translated link labels to React, not the full guide content.
  const links = Object.fromEntries(fireSafetyLanguages.map(({ code }) => {
    const handover = localizations.find(item => item.language.code === code)?.handover;
    const { open, sites, monthly, tasks, records, choices, systems, unknown } = readBrief(code);
    return [code, {
      library: code === 'ko' ? '시설관리 자료실' : facilityResourceTitle(code),
      handover: handover?.landingLink ?? '민원 접수·인수인계 체크리스트',
      lighting: repeatExerciseCopy[code].title,
      faq: faqManualFor(code).copy.materialLabel,
      workload: readWorkloadCopy(code).open,
      quote: open,
      quoteFields: { sites, monthly, tasks, records, choices, systems, unknown },
      adoption: code === 'ko' ? '도입 체크리스트' : readAdoptionCopy(code).title,
      worksheet: worksheetFor(code),
      download: captionedDownload(code),
    }];
  }));
  const moduleName = 'virtual:fire-safety-resources';
  return {
    name: 'fire-safety-global-pages',
    resolveId(id) {
      if (id === moduleName) return '\0' + id;
    },
    load(id) {
      if (id === '\0' + moduleName) return 'export default ' + JSON.stringify({ links, demoVideo });
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const { pathname, search } = new URL(req.url ?? '/', siteOrigin);
        if (pagePaths.has(`${pathname}/`)) {
          res.writeHead(302, { Location: `${pathname}/${search}` });
          return res.end();
        }
        const filePath = pathname.endsWith('/') ? `${pathname}index.html` : pathname;
        const body = files.get(filePath);
        if (!body) return next();
        const extension = filePath.slice(filePath.lastIndexOf('.'));
        res.setHeader('Content-Type', `${contentTypes[extension]}; charset=utf-8`);
        res.end(body);
      });
    },
    generateBundle() {
      for (const [filePath, source] of files) {
        this.emitFile({ type: 'asset', fileName: filePath.slice(1), source });
      }
    },
  };
}
