import { readFileSync } from 'node:fs';
import { fireSafetyAlternates, fireSafetyEnglishAfterHoursPath, fireSafetyEnglishOverviewPdf, fireSafetyEnglishPilotKitPath, fireSafetyHandoverAlternates, fireSafetyLanguages, fireSafetyPath, fireSafetyTranslations, fireSafetyVideoAlternates, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { fireSafetyProductStructuredData } from '../../src/utils/fireSafetyStructuredData.js';
import { buildingAlt } from '../../src/utils/fireSafetyBuilding.js';
import { readAdoptionCopy, renderAdoptionPages } from './adoption-guide.js';
import { faqManualFor, faqManuals, renderFaqManualPages } from './faq-authoring.js';
import { renderFacilitiesFullIndex, renderFacilitiesIndex } from './facilities-index.js';
import { maintenanceRequestLanguages, renderMaintenanceRequestPages } from './maintenance-intake.js';
import { facilityResourceTitle, renderFacilityResourcePages } from './resource-library.js';
import { escapeHtml, renderPageShare, shareAssets } from './sharing.js';
import { captionedDownload, demoVideo, demoWorkflowImage, readLocalizedProduct } from './video.js';
import { readWorkloadCopy, renderWorkloadCalculatorPages } from './workload-calculator.js';
import { readWalkthrough, renderWalkthrough } from './walkthrough.js';

const pagePaths = new Set([
  ...faqManuals.map(({ faqPath }) => faqPath),
  ...maintenanceRequestLanguages.map(({ maintenancePath }) => maintenancePath),
  ...fireSafetyLanguages.flatMap(({ resourcesPath, workloadPath, workloadEmbedPath }) => [resourcesPath, workloadPath, workloadEmbedPath]),
  ...fireSafetyTranslations.flatMap(({ path, handoverPath, videoPath }) => [path, handoverPath, videoPath]),
  ...fireSafetyTranslations.map(({ adoptionPath }) => adoptionPath),
]);
const contentTypes = { '.vtt': 'text/vtt', '.txt': 'text/plain', '.html': 'text/html', '.svg': 'image/svg+xml' };
const artworkPath = '/images/fire-safety-building.webp';
const styles = readFileSync(new URL('./landing.css', import.meta.url), 'utf8');
const tourStyles = readFileSync(new URL('./walkthrough.css', import.meta.url), 'utf8');
const handoverTemplate = readFileSync(new URL('./shift-handover.html', import.meta.url), 'utf8');
const cueTimes = ['00:00:00.000', '00:00:04.400', '00:00:09.800', '00:00:15.300', '00:00:21.400', '00:00:27.000'];
const demoEmail = 'bigplanner0799@gmail.com';
const englishOverviewDownload = `<a href="${fireSafetyEnglishOverviewPdf}" download="bigplanner-facilities-ai-en.pdf">Download the facilities AI overview (PDF)</a>`;

function resourceFeedTags({ code, feedPath }, guideTitle) {
  const title = code === 'en' ? 'Facilities operations resources RSS' : escapeHtml(`${guideTitle} RSS`);
  const label = code === 'en' ? 'Facilities resources RSS' : 'RSS';
  const accessibleLabel = code === 'en' ? label : title;
  return {
    rssHead: `<link rel="alternate" type="application/rss+xml" title="${title}" href="${siteOrigin + feedPath}">`,
    rssLink: `<a href="${feedPath}" type="application/rss+xml" aria-label="${accessibleLabel}">${label}</a>`,
  };
}

function renderLanding(language, content, handover) {
  const { code, label, path, handoverPath, requestPath, videoPath, resourcesPath, workloadPath, adoptionPath, locale, direction = 'ltr' } = language;
  const { open: workloadLabel, share } = readWorkloadCopy(code);
  const tour = readWalkthrough(code);
  const manual = faqManualFor(code);
  const adoptionLabel = code === 'en' ? 'Facilities AI pilot checklist' : readAdoptionCopy(code).title;
  const { rssHead, rssLink } = resourceFeedTags(language, handover.h1);
  const url = `${siteOrigin}${path}`;
  const title = escapeHtml(`${content.title} | BigPlanner Partners`);
  const description = escapeHtml(content.description);
  const productData = fireSafetyProductStructuredData({
    ...language,
    url,
    title: content.title,
    description: content.description,
    image: siteOrigin + artworkPath,
    faqs: content.faq,
    steps: content.steps,
    howToName: content.workflowTitle,
    videoMeta: {
      name: content.watch.title,
      description: content.watch.description,
      thumbnailUrl: siteOrigin + demoVideo.thumbnail,
      contentUrl: siteOrigin + demoVideo.content,
      uploadDate: demoVideo.uploadDate,
      duration: `PT${demoVideo.duration}S`,
    },
  });
  const alternates = fireSafetyAlternates.map(({ code, path }) =>
    `  <link rel="alternate" hreflang="${code}" href="${siteOrigin}${path}">`).join('\n');
  const navigation = fireSafetyLanguages.map(({ code: itemCode, label: itemLabel, path: itemPath }) =>
    `<a href="${itemPath}" lang="${itemCode}" hreflang="${itemCode}" dir="auto"${itemCode === code ? ' aria-current="page"' : ''}>${itemLabel}</a>`).join('\n        ');
  const steps = content.steps.map(([title, text]) =>
    `<li><h3>${escapeHtml(title)}</h3><p>${escapeHtml(text)}</p></li>`).join('\n        ');
  const scenes = content.subtitles.slice(0, 4).map((text) => `<li>${escapeHtml(text)}</li>`).join('\n          ');
  const faq = content.faq.map(([question, answer]) =>
    `<details><summary>${escapeHtml(question)}</summary><p>${escapeHtml(answer)}</p></details>`).join('\n        ');
  const caseCounts = [59, 0];
  if (content.caseLabels.length !== caseCounts.length) throw new Error(`Missing case evidence labels for ${code}`);
  const caseStats = caseCounts.map((count, index) =>
    `<div><dt>${escapeHtml(content.caseLabels[index])}</dt><dd>${count}</dd></div>`).join('\n          ');
  const requestUrl = `${requestPath}?utm_source=international&amp;utm_medium=referral&amp;utm_campaign=fire_safety_global&amp;utm_content=${code.toLowerCase()}`;
  const mailUrl = `mailto:${demoEmail}?subject=${encodeURIComponent(content.subject)}`;
  return `<!doctype html>
<html lang="${code}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${title}</title>
  <meta name="description" content="${description}">
  <meta name="robots" content="index, follow, max-snippet:-1, max-image-preview:large, max-video-preview:-1">
  <link rel="canonical" href="${url}">
${alternates}
  <link rel="describedby" href="${siteOrigin}/llms.txt">
  <link rel="alternate" type="text/plain" title="LLMs Full Documentation" href="${siteOrigin}/llms-full.txt">
  <script type="application/ld+json">${productData}</script>
  ${rssHead}
  <meta property="og:type" content="website">
  <meta property="og:site_name" content="BigPlanner Partners">
  <meta property="og:locale" content="${locale}">
  <meta property="og:title" content="${title}">
  <meta property="og:description" content="${description}">
  <meta property="og:url" content="${url}">
  <meta property="og:image" content="${siteOrigin}${artworkPath}">
  <meta property="og:image:alt" content="${escapeHtml(buildingAlt(code))}">
  <meta name="twitter:card" content="summary_large_image">
  <script defer src="/fire-safety-ai/product-language.js"></script>
  <script defer src="/fire-safety-ai/walkthrough.js"></script>
  ${shareAssets}
  <style>${styles}${tourStyles}</style>
</head>
<body>
  <header class="site-header">
    <div class="wrap header-content">
      <a class="brand" href="/" lang="en">BigPlanner <span>Partners</span></a>
      <nav class="languages" data-product-languages aria-label="${escapeHtml(content.navLabel)}">
        ${navigation}
      </nav>
    </div>
  </header>
  <main>
    <section class="hero" aria-labelledby="page-title">
      <div class="wrap hero-content">
        <div class="hero-copy">
          <h1 id="page-title">${escapeHtml(content.heading)}</h1>
          <p class="intro">${escapeHtml(content.intro)}</p>
          <p class="audience">${escapeHtml(content.audience)}</p>
          <div class="links">
            <a class="button" href="#product-demo">${escapeHtml(tour.title)}</a>
            <a href="#contact">${escapeHtml(content.contactTitle)}</a>
            <a href="${videoPath}">${escapeHtml(content.demoTitle)}</a>
            <a href="${resourcesPath}">${escapeHtml(facilityResourceTitle(code))}</a>
          </div>
          ${renderPageShare(code, content.title, url, handover.share)}
        </div>
        <img class="building" src="${artworkPath}" width="1672" height="941" alt="${escapeHtml(buildingAlt(code))}" fetchpriority="high">
      </div>
    </section>
    ${renderWalkthrough(code, tour, requestUrl.replace('utm_source=international', 'utm_source=product_demo'), content.formAction, { canonical: url, share })}
    <section class="wrap section" aria-labelledby="workflow-title">
      <h2 id="workflow-title">${escapeHtml(content.workflowTitle)}</h2>
      <ul class="steps">
        ${steps}
      </ul>
      <a class="resource-link" href="${handoverPath}">${escapeHtml(handover.landingLink)}</a>
      <div class="links">
        ${code === 'en' ? `
          <a href="${fireSafetyEnglishAfterHoursPath}">After-hours HVAC request form</a>
          <a href="${fireSafetyEnglishPilotKitPath}" download>Facilities AI pilot starter kit (ZIP)</a>` : ''}
        ${manual ? `<a href="${manual.faqPath}">${escapeHtml(manual.copy.materialLabel)}</a>` : ''}
        <a href="${workloadPath}">${escapeHtml(workloadLabel)}</a>
        <a href="${adoptionPath}">${escapeHtml(adoptionLabel)}</a>
      </div>
    </section>
    <section class="demo-band" id="demo" aria-labelledby="demo-title">
      <div class="wrap section demo-section">
        <div>
          <h2 id="demo-title">${escapeHtml(content.demoTitle)}</h2>
          <p class="demo-note" id="demo-note">${escapeHtml(content.demoNote)}</p>
          <ol class="scenes">
          ${scenes}
          </ol>
          <a class="resource-link" href="${videoPath}">${escapeHtml(handover.demoAction)}</a>
        </div>
        <video controls playsinline preload="none" width="1080" height="1920" aria-labelledby="demo-title" aria-describedby="demo-note" src="${demoVideo.content}" poster="${demoVideo.thumbnail}">
          <track kind="captions" src="${path}demo.vtt" srclang="${code}" label="${label}" default>
          <a href="${demoVideo.content}">${escapeHtml(content.videoFallback)}</a>
        </video>
      </div>
    </section>
    <section class="wrap section case-study" id="case-study" aria-labelledby="case-title">
      <div>
        <h2 id="case-title">${escapeHtml(content.caseTitle)}</h2>
        <p class="case-summary">${escapeHtml(content.caseSummary)}</p>
        <a class="resource-link" href="${fireSafetyPath}#case-study" hreflang="ko">${escapeHtml(content.caseLink)}</a>
        ${code === 'en' ? `<p class="resource-link">${englishOverviewDownload}</p>` : ''}
      </div>
      <div class="case-evidence">
        <dl class="case-stats">
          ${caseStats}
        </dl>
        <p class="case-scope">${escapeHtml(content.caseScope)}</p>
      </div>
    </section>
    <section class="wrap section faq" aria-labelledby="faq-title">
      <h2 id="faq-title">${escapeHtml(content.faqTitle)}</h2>
      <div>
        ${faq}
      </div>
    </section>
    <section class="contact-band" id="contact" aria-labelledby="contact-title">
      <div class="wrap section">
        <h2 id="contact-title">${escapeHtml(content.contactTitle)}</h2>
        <p>${escapeHtml(content.contactText)}</p>
        <div class="quote-details">
          <h3>${escapeHtml(content.quoteTitle)}</h3>
          <p>${escapeHtml(content.quoteText)}</p>
        </div>
        <div class="links">
          <a class="button" href="${requestUrl}">${escapeHtml(content.formAction)}</a>
          <a href="${mailUrl}">${escapeHtml(content.contactAction)}</a>
        </div>
        <p class="email" dir="ltr">${demoEmail}</p>
      </div>
    </section>
  </main>
  <footer><div class="wrap"><span lang="en">BigPlanner Partners</span>${rssLink}<a href="/privacy/" hreflang="ko">${escapeHtml(content.privacy)}</a></div></footer>
</body>
</html>
`;
}

function renderVideo(language, content, handover) {
  const { rssHead, rssLink } = resourceFeedTags(language, handover.h1);
  const { code, label, locale, path, videoPath, handoverPath, requestPath, direction = 'ltr' } = language;
  const videoUrl = siteOrigin + videoPath;
  const download = captionedDownload(code);
  const captionsPath = path + 'demo.vtt';
  const { title, description, timelineTitle } = content.watch;
  const { thumbnail, content: media, uploadDate, duration } = demoVideo;
  const data = JSON.stringify({
    '@context': 'https://schema.org', '@type': 'VideoObject', name: title, description,
    thumbnailUrl: siteOrigin + thumbnail, contentUrl: siteOrigin + media,
    uploadDate, duration: `PT${duration}S`, inLanguage: 'ko',
    caption: { '@type': 'MediaObject', contentUrl: siteOrigin + captionsPath, encodingFormat: 'text/vtt', inLanguage: code },
  }).replaceAll('<', '\\u003c');
  const timeline = content.subtitles.map((line, index) => {
    const seconds = Number(cueTimes[index].slice(6));
    const time = `0:${String(Math.floor(seconds)).padStart(2, '0')}`;
    return `<li><time datetime="PT${seconds}S" dir="ltr">${time}</time><span>${escapeHtml(line)}</span></li>`;
  }).join('\n          ');
  const alternates = fireSafetyVideoAlternates.map(({ code, path }) =>
    `  <link rel="alternate" hreflang="${code}" href="${siteOrigin}${path}">`).join('\n');
  const navigation = fireSafetyLanguages.map(({ code: itemCode, label: itemLabel, videoPath: itemPath }) =>
    `<a href="${itemPath}" lang="${itemCode}" hreflang="${itemCode}" dir="auto"${itemCode === code ? ' aria-current="page"' : ''}>${escapeHtml(itemLabel)}</a>`).join('\n          ');
  const requestUrl = `${requestPath}?utm_source=demo_video&amp;utm_medium=referral&amp;utm_campaign=fire_safety_global&amp;utm_content=${code.toLowerCase()}`;
  const workflowFigure = code === 'en' ? `
    <figure class="watch-workflow">
      <img src="${demoWorkflowImage.path}" width="${demoWorkflowImage.width}" height="${demoWorkflowImage.height}" loading="lazy" decoding="async"
        alt="Korean demo screens showing a tenant’s cooling request, the facilities supervisor’s assignment and the same request history at shift change.">
      <figcaption>
        In this simulated case, a tenant reports weak cooling in a fifth-floor meeting room. Request DEMO-012 keeps the tenant’s message, staff assignment and handover history together.
        <a href="${demoWorkflowImage.path}">View the full-size demo image</a>
      </figcaption>
    </figure>` : '';

  return `<!doctype html>
<html lang="${code}" dir="${direction}">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <title>${escapeHtml(title)} | BigPlanner Partners</title>
  <meta name="description" content="${escapeHtml(description)}">
  <link rel="canonical" href="${videoUrl}">
${alternates}
  ${rssHead}
  <meta property="og:type" content="video.other">
  <meta property="og:site_name" content="BigPlanner Partners">
  <meta property="og:locale" content="${locale}">
  <meta property="og:title" content="${escapeHtml(title)}">
  <meta property="og:description" content="${escapeHtml(description)}">
  <meta property="og:url" content="${videoUrl}">
  <meta property="og:image" content="${siteOrigin}${thumbnail}">
  <meta name="twitter:card" content="summary">
  ${shareAssets}
  <script type="application/ld+json">${data}</script>
  <style>
${styles}
    .watch { max-width: 53rem; padding-block: clamp(1.4rem, 4vw, 2.8rem); }
    .watch h1 { font-size: clamp(1.8rem, 4.5vw, 3rem); margin-block-end: .95rem; }
    .watch .intro { margin-block: 0 .9rem; color: var(--muted); }
    .watch .video-download { display: inline-block; font-weight: 650; padding-block: .55rem; }
    .watch-header .header-content { position: relative; }
    .watch-language { color: var(--green); font-weight: 650; }
    .watch-language summary { cursor: pointer; }
    .watch-language .languages { position: absolute; z-index: 2; inset-block-start: calc(100% + .15rem); inset-inline-end: 0; width: min(17rem, 78vw); padding: .45rem; border: 1px solid var(--rule); border-radius: .55rem; background: #fff; box-shadow: 0 .25rem 1rem #17302a24; }
    .watch-stage { display: grid; grid-template-columns: minmax(12rem, 17rem) minmax(0, 1fr); gap: clamp(1.2rem, 4vw, 3rem); align-items: start; }
    .watch-stage video { max-width: 17rem; }
    .watch-details { padding: 1rem 1.15rem; background: var(--paper); border: 1px solid var(--rule); border-radius: .6rem; }
    .watch-details h2 { font-size: 1.25rem; }
    .watch-timeline { margin-block: .55rem 0; padding: 0; list-style: none; }
    .watch-timeline li { display: grid; grid-template-columns: 2.8rem minmax(0, 1fr); gap: .4rem; padding-block: .5rem; }
    .watch-timeline li + li { border-block-start: 1px solid var(--rule); }
    .watch-timeline time { font-variant-numeric: tabular-nums; font-weight: 700; color: var(--green); }
    ${workflowFigure ? `
    .watch-workflow { margin: clamp(1.5rem, 4vw, 2.4rem) 0 0; border: 1px solid var(--rule); border-radius: .6rem; overflow: hidden; }
    .watch-workflow img { display: block; width: 100%; height: auto; }
    .watch-workflow figcaption { padding: .8rem 1rem; background: var(--paper); color: var(--muted); }
    .watch-workflow figcaption a { display: inline-block; margin-block-start: .3rem; font-weight: 650; }` : ''}
    @media (max-width: 41rem) { .watch-stage { grid-template-columns: minmax(0, 1fr); } .watch-stage video { max-width: min(100%, 14.5rem); } }
    @media (max-width: 23rem) {
      .watch-header .header-content { gap: .35rem .65rem; padding-block: .6rem; }
      .watch-header .brand { font-size: 1rem; }
      .watch-language { font-size: .85rem; }
      .watch { padding-block: .9rem 1.7rem; }
      .watch h1 { font-size: 1.6rem; margin-block-end: .65rem; }
      .watch-stage video { max-width: min(100%, 12rem); }
    }
  </style>
</head>
<body>
  <header class="site-header watch-header"><div class="wrap header-content">
    <a class="brand" href="${path}" lang="en" dir="ltr">BigPlanner <span>Partners</span></a>
    <details class="watch-language">
      <summary>${escapeHtml(content.navLabel)}</summary>
      <nav class="languages" aria-label="${escapeHtml(content.navLabel)}">
          ${navigation}
      </nav>
    </details>
  </div></header>
  <main class="wrap watch">
    <h1 id="video-title">${escapeHtml(title)}</h1>
    <div class="watch-stage">
      <video controls playsinline preload="metadata" width="1080" height="1920" aria-labelledby="video-title" aria-describedby="video-description" src="${media}" poster="${thumbnail}">
        <track kind="captions" src="${captionsPath}" srclang="${code}" label="${label}" default>
        <a href="${media}">${escapeHtml(content.videoFallback)}</a>
      </video>
      <div>
        <p class="intro"><span id="video-description">${escapeHtml(description)}</span><br>
          <a id="captioned-video" class="video-download" href="${download.url}" type="video/mp4" download>${escapeHtml(download.label)}</a>
        </p>
        <section class="watch-details" aria-labelledby="transcript-title">
          <h2 id="transcript-title">${escapeHtml(timelineTitle)}</h2>
          <ol class="watch-timeline">
          ${timeline}
          </ol>
        </section>
        <div class="links">
          <a class="button" href="${requestUrl}">${escapeHtml(content.formAction)}</a>
          <a href="${handoverPath}">${escapeHtml(handover.landingLink)}</a>
        </div>
        ${renderPageShare(code, title, videoUrl, handover.share)}
      </div>
    </div>${workflowFigure}
  </main>
  <footer><div class="wrap"><span lang="en" dir="ltr">BigPlanner Partners</span>${rssLink}<a href="/privacy/" hreflang="ko">${escapeHtml(content.privacy)}</a></div></footer>
</body>
</html>
`;
}

function renderHandover(language, content, formAction) {
  const { code, path, handoverPath, requestPath, videoPath, locale, direction = 'ltr' } = language;
  const url = siteOrigin + handoverPath;
  const tracking = 'utm_source=handover_template&utm_medium=referral&utm_campaign=fire_safety_global';
  const demoUrl = `${videoPath}?${tracking}&utm_content=${code.toLowerCase()}`;
  const requestUrl = `${requestPath}?${tracking}&utm_content=${code.toLowerCase()}`;
  const values = {
    ...Object.fromEntries(Object.entries(content)
      .filter(([, value]) => typeof value === 'string')
      .map(([key, value]) => [key, escapeHtml(value)])),
    code, direction, locale, url, productPath: path, styles, ...resourceFeedTags(language, content.h1),
    alternates: fireSafetyHandoverAlternates.map(({ code, path }) =>
      `  <link rel="alternate" hreflang="${code}" href="${siteOrigin}${path}">`).join('\n'),
    navigation: fireSafetyLanguages.map(({ code: itemCode, label, handoverPath }) =>
      `<a href="${handoverPath}" lang="${itemCode}" hreflang="${itemCode}" dir="auto"${itemCode === code ? ' aria-current="page"' : ''}>${escapeHtml(label)}</a>`).join('\n          '),
    checklist: content.checklist.map((step) => `<li>${escapeHtml(step)}</li>`).join('\n          '),
    example: content.example.map(([label, value]) =>
      `<dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd>`).join('\n          '),
    shareAssets,
    pageShare: renderPageShare(code, content.h1, url, content.share),
    demoUrl: escapeHtml(demoUrl),
    requestUrl: escapeHtml(requestUrl),
    formAction: escapeHtml(formAction),
  };
  const template = handoverTemplate.replace('{{overviewDownload}}', code === 'en' ? englishOverviewDownload : '');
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
    ...renderFaqManualPages(styles),
    ...renderMaintenanceRequestPages(styles),
    ...renderFacilityResourcePages(styles, localizations),
    ...renderWorkloadCalculatorPages(styles),
  ]);
  for (const { language, content, handover } of localizations) {
    files.set(`${language.path}index.html`, renderLanding(language, content, handover));
    files.set(`${language.path}demo.vtt`, renderCaptions(content.subtitles));
    files.set(`${language.handoverPath}index.html`, renderHandover(language, handover, content.formAction));
    files.set(`${language.videoPath}index.html`, renderVideo(language, content, handover));
  }
  return {
    name: 'fire-safety-global-pages',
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
