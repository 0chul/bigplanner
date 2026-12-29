import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import puppeteer from 'puppeteer';
import express from 'express';
import { fireSafetyAdoptionAlternates, fireSafetyAlternates, fireSafetyChecklistPath, fireSafetyEnglishAfterHoursPath, fireSafetyHandoverAlternates, fireSafetyKoreanAfterHoursPath, fireSafetyKoreanResourcesPath, fireSafetyLanguages, fireSafetyPath, fireSafetyRequestPages, fireSafetyTranslations, fireSafetyVideoAlternates, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { faqBundlePath, faqManuals, faqWorksheetName } from './fire-safety-global/faq-authoring.js';
import { writeResourceFeeds } from './fire-safety-global/feeds.js';
import { maintenanceRequestLanguages } from './fire-safety-global/maintenance-intake.js';
import { hotelDesks } from './fire-safety-global/hotel-desk.js';
import { parkingLanguages } from './fire-safety-global/visitor-parking.js';
import { demoVideo } from './fire-safety-global/video.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const distPath = path.resolve(__dirname, '../dist');
const landingPages = new Map(fireSafetyLanguages.map(language => [language.path, language]));
const videoPages = new Map(fireSafetyLanguages.map(language => [language.videoPath, language]));
const indexedCampaignPages = [...landingPages.keys(), ...videoPages.keys()];
const fireSafetyStaticPaths = [
  fireSafetyKoreanAfterHoursPath, fireSafetyEnglishAfterHoursPath,
  ...faqManuals.map(({ faqPath }) => faqPath),
  ...maintenanceRequestLanguages.map(({ maintenancePath }) => maintenancePath),
  ...hotelDesks.map(({ hotelPath }) => hotelPath),
  ...parkingLanguages.map(({ parkingPath }) => parkingPath),
  ...fireSafetyLanguages.flatMap(({ adoptionPath, handoverPath, workloadPath, resourcesPath }) =>
    [adoptionPath, handoverPath, workloadPath, resourcesPath]),
];
const servicePath = '/service/';
const contactPath = '/contact/';
const requiredSpaRoutes = new Set(['/', servicePath, contactPath, ...indexedCampaignPages, ...fireSafetyRequestPages.keys()]);

async function verifyFireSafetyPage(page, language, isVideo, sitemap) {
  const { code, path: landingPath, handoverPath, videoPath, resourcesPath, workloadPath, adoptionPath, captions } = language;
  const route = isVideo ? videoPath : landingPath;
  const links = isVideo ? [handoverPath] :
    [handoverPath, videoPath, resourcesPath, workloadPath, adoptionPath, landingPath + 'faq-manual/'];
  if (!isVideo && code === 'ko') links.push(fireSafetyKoreanAfterHoursPath);
  await page.waitForSelector(isVideo ? 'main video track' : '#demo-request button[aria-controls="fa-demo-dialog"]');
  await page.waitForSelector('#fa-demo-dialog:not([open]) form button[name="role"]');
  await page.waitForSelector('head script[type="application/ld+json"]');
  await page.waitForSelector('head link[rel="alternate"][hreflang="x-default"]');
  const schema = await page.evaluate(({ language, links, route, isVideo, alternates, origin }) => {
    const { code, requestPath, direction = 'ltr' } = language;
    const koreanLanding = code === 'ko' && !isVideo;
    const expectedImage = koreanLanding ? origin + '/images/fire-safety-organic-og.jpg'
      : origin + '/fire-safety-ai/previews/' + (isVideo ? 'video-' : 'product-') + code.toLowerCase() + '.jpg';
    const canonical = document.head.querySelectorAll('link[rel="canonical"]');
    const ogUrl = document.head.querySelectorAll('meta[property="og:url"]');
    const description = document.head.querySelectorAll('meta[name="description"]');
    const shareImages = document.head.querySelectorAll('meta[property="og:image"]');
    const twitterImage = document.head.querySelector('meta[name="twitter:image"]');
    const robots = document.head.querySelectorAll('meta[name="robots"]');
    const googlebot = document.head.querySelectorAll('meta[name="googlebot"]');
    const author = document.head.querySelectorAll('meta[name="author"]');
    const describedby = document.head.querySelectorAll('link[rel="describedby"]');
    const ldJsonScripts = document.querySelectorAll('script[type="application/ld+json"]');
    if (document.documentElement.lang !== code || document.documentElement.dir !== direction ||
        canonical.length !== 1 || ogUrl.length !== 1 || description.length !== 1 || shareImages.length !== 1 ||
        ldJsonScripts.length !== 1 || !document.title || !description[0].content ||
        document.head.querySelectorAll('script[type="application/ld+json"]').length !== 1 ||
        shareImages[0].content !== expectedImage || twitterImage?.content !== expectedImage ||
        ogUrl[0].content !== canonical[0].href || (!koreanLanding && canonical[0].href !== origin + route) ||
        document.head.querySelector('meta[name="robots"][content*="noindex"]') ||
        (koreanLanding && (robots.length !== 1 || googlebot.length !== 0 || author.length !== 1 || describedby.length !== 1 ||
          !description[0].content.includes('방재실') || !document.title.includes('방재실')))) {
      throw new Error('Invalid fire safety metadata for ' + route);
    }
    const graphData = JSON.parse(ldJsonScripts[0].textContent || '{}');
    if (isVideo) {
      const track = document.querySelector('main video track[kind="captions"]');
      if (track?.getAttribute('src') !== language.captions || track?.getAttribute('srclang') !== code) {
        throw new Error('Missing localized video captions for ' + route);
      }
    } else {
      const orgs = (graphData['@graph'] || []).filter((item) => item['@type'] === 'Organization');
      if (orgs.length !== 1 || orgs[0]?.logo?.url !== origin + '/images/bigplanner-logo.png') {
        throw new Error('Fire safety landing page must expose a single unified @graph Organization schema.');
      }
    }
    for (const destination of links) {
      if (!document.querySelector(`a[href="${destination}"]`)) throw new Error(`Missing link to ${destination} on ${route}`);
    }
    if (code !== 'ko') {
      const request = isVideo
        ? `${requestPath}?utm_source=demo_video&utm_medium=referral&utm_campaign=fire_safety_global&utm_content=${code.toLowerCase()}`
        : requestPath + '?';
      if (!document.querySelector(`a[href^="${request}"]`)) throw new Error('Missing demo request link for ' + route);
    }
    for (const { code, path } of alternates) {
      const matches = document.head.querySelectorAll(`link[rel="alternate"][hreflang="${code}"]`);
      if (matches.length !== 1 || matches[0]?.href !== origin + path) {
        throw new Error(`Invalid fire safety language alternate: ${code}`);
      }
    }
    return isVideo ? graphData : null;
  }, { language, links, route, isVideo, alternates: isVideo ? fireSafetyVideoAlternates : fireSafetyAlternates, origin: siteOrigin });
  if (isVideo) verifyVideoPage(schema, sitemap, videoPath, code, captions);
}

async function verifyDemoRequest(page, { code, requestPath, direction = 'ltr' }) {
  await page.waitForSelector('#demo-request form button[name="role"]');
  await page.waitForSelector('head meta[name="robots"][content*="noindex"]');
  const expectedHeading = code === 'en' ? 'Request an online demo' : JSON.parse(fs.readFileSync(
    new URL(`../src/components/fireSafetyDemoRequestLocales/${code.toLowerCase()}.json`, import.meta.url), 'utf-8'
  )).form.heading;
  await page.evaluate(({ expectedUrl, code, direction, expectedHeading }) => {
    const robots = document.querySelectorAll('meta[name="robots"]');
    const canonical = document.querySelectorAll('link[rel="canonical"]');
    const heading = document.getElementById('fa-form-title');
    if (document.documentElement.lang !== code || document.documentElement.dir !== direction ||
        robots.length !== 1 || !robots[0].content.includes('noindex') ||
        canonical.length !== 1 || canonical[0].href !== expectedUrl || heading?.textContent.trim() !== expectedHeading ||
        document.querySelectorAll('#demo-request form button[name="role"]').length !== 3) {
      throw new Error(`Invalid demo request page for ${code}.`);
    }
  }, { expectedUrl: siteOrigin + requestPath, code, direction, expectedHeading });
}

function verifyVideoPage(data, sitemap, videoPath, code, captionsPath) {
  const entry = sitemap.split(`<loc>${siteOrigin}${videoPath}</loc>`)[1]?.split('</url>')[0];
  const captions = fs.readFileSync(path.join(distPath, captionsPath), 'utf-8');
  if (!captions.startsWith('WEBVTT') ||
      data['@type'] !== 'VideoObject' || data.contentUrl !== siteOrigin + demoVideo.content ||
      data.thumbnailUrl !== siteOrigin + demoVideo.thumbnail || data.caption?.contentUrl !== siteOrigin + captionsPath ||
      data.caption?.inLanguage !== code || !entry?.includes(`<video:content_loc>${data.contentUrl}</video:content_loc>`) ||
      !entry?.includes(`<video:title><![CDATA[${data.name}]]></video:title>`) ||
      !entry?.includes(`<video:description><![CDATA[${data.description}]]></video:description>`)) {
    throw new Error(`Missing video metadata, localized captions, or language links for ${videoPath}`);
  }
}

async function verifyCorporateFaq(page) {
  await page.waitForSelector('#faq-trigger-facilities-pilot');
  await page.evaluate(() => {
    const questions = [...document.querySelectorAll('#faq [data-faq-question]')];
    const schemas = [...document.querySelectorAll('script[type="application/ld+json"]')]
      .filter(node => node.textContent.includes('"FAQPage"'))
      .map(node => JSON.parse(node.textContent));
    const entries = schemas[0]?.mainEntity;
    if (schemas.length !== 1 || schemas[0]['@type'] !== 'FAQPage' || schemas[0].inLanguage !== 'ko' ||
        entries?.length !== questions.length || !questions.every((question, i) => {
          const panel = document.getElementById(question.closest('button').getAttribute('aria-controls'));
          return entries[i].name === question.textContent.trim() &&
            entries[i].acceptedAnswer?.text === panel?.querySelector('p')?.textContent.trim();
        })) {
      throw new Error('Corporate FAQ structured data does not match the rendered answers.');
    }
    for (const topic of ['intake', 'handover', 'pilot']) {
      const link = document.querySelector(`#faq-panel-facilities-${topic} a[href]`);
      if (!link?.pathname.startsWith('/fire-safety-ai/')) throw new Error(`Missing corporate FAQ link: ${topic}`);
    }
  });
}

async function verifyServicePage(page) {
  await page.waitForSelector('#service-fire-safety a[href]');
  await page.evaluate((servicePath, fireSafetyPath, resourcesPath) => {
    const canonical = document.head.querySelectorAll('link[rel="canonical"]');
    const ogUrl = document.head.querySelectorAll('meta[property="og:url"]');
    const description = document.head.querySelectorAll('meta[name="description"]');
    const demoLink = document.querySelector('#service-fire-safety a');
    const resourcesLink = document.querySelector(`#service-fire-safety a[href="${resourcesPath}"]`);
    const expectedUrl = 'https://bigplanner.co.kr' + servicePath;
    const destination = new URL(demoLink.getAttribute('href'), expectedUrl);
    const pointsToProduct = destination.protocol === 'https:' && (
      (destination.hostname === 'bigplanner.co.kr' && destination.pathname === fireSafetyPath) ||
      (destination.hostname.endsWith('.bigplanner.co.kr') && destination.pathname === '/')
    );
    if (canonical.length !== 1 || canonical[0].href !== expectedUrl || ogUrl.length !== 1 ||
        ogUrl[0].content !== expectedUrl || description.length !== 1 || !description[0].content.includes('방재실') ||
        !document.title.startsWith('서비스 | ') || !pointsToProduct || !resourcesLink) {
      throw new Error('Invalid services page metadata, demo or resource library link.');
    }
  }, servicePath, fireSafetyPath, fireSafetyKoreanResourcesPath);
}

async function prerender() {
  console.log('Starting pre-rendering process...');
  // GitHub Pages serves this login-gated deep link, including the proposal preview.
  const pmDirectory = path.join(distPath, 'admin', 'pm-estimates');
  fs.mkdirSync(pmDirectory, { recursive: true });
  fs.copyFileSync(path.join(distPath, 'index.html'), path.join(pmDirectory, 'index.html'));

  // 1. Start a local server to serve the dist folder
  const app = express();
  // Workers replace index.html as they finish. Always start SPA routes with the
  // pristine Vite shell, never an earlier worker's prerendered SEO or markup.
  const appShell = fs.readFileSync(path.join(distPath, 'index.html'));
  const serveShell = (_req, res) => res.type('html').send(appShell);
  app.get([...requiredSpaRoutes], serveShell);
  app.use(express.static(distPath));
  app.get('*', serveShell);

  const server = app.listen(0, () => {
    console.log(`Local server started on port ${server.address().port}`);
  });
  const port = server.address().port;

  // 2. Read sitemap to get URLs
  const sitemapPath = path.join(distPath, 'sitemap.xml');
  if (!fs.existsSync(sitemapPath)) {
    console.error('sitemap.xml not found in dist folder. Run build first.');
    server.close();
    process.exit(1);
  }

  const sitemapContent = fs.readFileSync(sitemapPath, 'utf-8');
  const urls = [];
  const regex = /<loc>(.*?)<\/loc>/g;
  let match;
  while ((match = regex.exec(sitemapContent)) !== null) {
    const url = match[1].replace('https://bigplanner.co.kr', '');
    urls.push(url === '' ? '/' : url);
  }

  const libraryPaths = fireSafetyLanguages.map(({ resourcesPath }) => resourcesPath);
  const sitemapLibraries = urls.filter((url) => url.startsWith(fireSafetyPath) && url.endsWith('/resources/'));
  if (sitemapLibraries.length !== libraryPaths.length || !libraryPaths.every((libraryPath) => sitemapLibraries.includes(libraryPath))) {
    throw new Error('Expected exactly one sitemap entry for each localized fire safety resource library.');
  }

  for (const resourcePath of fireSafetyStaticPaths) {
    const resourceFile = path.join(distPath, resourcePath, 'index.html');
    const canonical = `<link rel="canonical" href="https://bigplanner.co.kr${resourcePath}">`;
    if (!urls.includes(resourcePath) || !fs.existsSync(resourceFile) ||
        !fs.readFileSync(resourceFile, 'utf-8').includes(canonical)) {
      throw new Error(`Missing static fire safety page, canonical, or sitemap entry for ${resourcePath}`);
    }
  }
  for (const { code, direction = 'ltr', adoptionPath, workloadPath, workloadEmbedPath } of fireSafetyLanguages) {
    const html = fs.readFileSync(path.join(distPath, adoptionPath, 'index.html'), 'utf-8');
    if (!html.includes(`<html lang="${code}" dir="${direction}">`) || !fireSafetyAdoptionAlternates.every(({ code, path }) =>
      html.includes(`<link rel="alternate" hreflang="${code}" href="${siteOrigin}${path}">`))) {
      throw new Error(`Missing adoption checklist language, direction or reciprocal alternates for ${adoptionPath}`);
    }
    const embed = fs.readFileSync(path.join(distPath, workloadEmbedPath, 'index.html'), 'utf-8');
    if (urls.includes(workloadEmbedPath) ||
        !embed.includes(`<html lang="${code}" dir="${direction}">`) ||
        !embed.includes('<meta name="robots" content="noindex, follow">') ||
        !embed.includes(`<link rel="canonical" href="${siteOrigin}${workloadPath}">`) ||
        !embed.includes('data-workload-form') ||
        !embed.includes('utm_source=workload_embed')) {
      throw new Error(`Invalid embedded calculator for ${workloadEmbedPath}`);
    }
  }
  for (const { code, direction = 'ltr', faqPath: resourcePath, resourcesPath, workloadPath } of faqManuals) {
    const directory = path.join(distPath, resourcePath);
    const guide = fs.readFileSync(path.join(directory, 'index.html'), 'utf-8');
    const library = fs.readFileSync(path.join(distPath, resourcesPath, 'index.html'), 'utf-8');
    if (!guide.includes(`<html lang="${code}" dir="${direction}">`) ||
        !guide.includes(`href="${resourcesPath}"`) || !guide.includes(`href="${workloadPath}"`) ||
        !faqManuals.every(item => guide.includes(`<link rel="alternate" hreflang="${item.code}" href="${siteOrigin}${item.faqPath}">`)) ||
        !fs.existsSync(path.join(directory, faqWorksheetName)) || !guide.includes(`href="${faqWorksheetName}" download`) ||
        !fs.existsSync(path.join(distPath, faqBundlePath)) || !library.includes(`href="${faqBundlePath}" download`) ||
        !library.includes(`href="${resourcePath}"`) || !library.includes(`href="${resourcePath}${faqWorksheetName}" download`)) {
      throw new Error(`Missing FAQ localization, cross-link or workbook for ${resourcePath}`);
    }
  }
  const workbookName = 'facilities-shift-handover-log.xlsx';
  for (const { code, path: languagePath, handoverPath, requestPath, videoPath } of fireSafetyTranslations) {
    const handoverDirectory = path.join(distPath, handoverPath);
    const guide = fs.readFileSync(path.join(handoverDirectory, 'index.html'), 'utf-8');
    const guideRequestUrl = `${requestPath}?utm_source=handover_template&amp;utm_medium=referral&amp;utm_campaign=fire_safety_global&amp;utm_content=${code.toLowerCase()}`;
    if (!sitemapContent.includes(`<loc>${siteOrigin}${handoverPath}</loc>`) ||
        !fs.existsSync(path.join(handoverDirectory, workbookName)) ||
        !guide.includes(`href="${workbookName}" download`) ||
        !guide.includes(`<link rel="canonical" href="${siteOrigin}${handoverPath}">`) ||
        !guide.includes(`<html lang="${code}"`) || !guide.includes(`href="${languagePath}"`) ||
        !guide.includes(`href="${videoPath}?`) ||
        !guide.includes(`href="${guideRequestUrl}" hreflang="${code}"`) ||
        !fireSafetyHandoverAlternates.every(({ code, path }) =>
          guide.includes(`<link rel="alternate" hreflang="${code}" href="${siteOrigin}${path}">`))) {
      throw new Error(`Missing handover workbook, language links, or sitemap entry for ${handoverPath}`);
    }
  }
  const koreanChecklist = fs.readFileSync(path.join(distPath, fireSafetyChecklistPath, 'index.html'), 'utf-8');
  for (const { code, path: resourcePath } of fireSafetyHandoverAlternates) {
    const tag = `<link rel="alternate" hreflang="${code}" href="${siteOrigin}${resourcePath}">`;
    if (!koreanChecklist.includes(tag)) throw new Error(`Missing ${code} language link on the Korean handover checklist.`);
  }
  for (const assetName of ['handoff-log.xlsx', 'handoff-demo.mp4', 'handoff-demo-cover.jpg']) {
    if (!fs.existsSync(path.join(distPath, fireSafetyChecklistPath, assetName))) {
      throw new Error(`Missing fire safety handoff asset: ${assetName}`);
    }
  }
  // Keep the existing general-site prerender budget separate from all localized pages.
  for (const route of indexedCampaignPages) {
    if (!urls.includes(route)) throw new Error('Missing fire safety page in sitemap: ' + route);
  }
  const spaUrls = urls.filter((url) => !fireSafetyStaticPaths.includes(url) && !indexedCampaignPages.includes(url));
  const targetUrls = process.env.PRERENDER_ALL === 'true' ? spaUrls : spaUrls.slice(0, 25);
  if (!targetUrls.includes(servicePath)) throw new Error('Missing services page in sitemap.');
  if (!targetUrls.includes(contactPath)) throw new Error('Missing contact page in sitemap.');
  // Request forms are linked from their localized pages and intentionally absent from the sitemap.
  if (urls.some((url) => fireSafetyRequestPages.has(url))) throw new Error('Demo request forms must stay out of the sitemap.');
  targetUrls.push(...indexedCampaignPages, ...fireSafetyRequestPages.keys());
  console.log(`Prerendering ${targetUrls.length} routes for fast, reliable build...`);

  // 3. Launch Puppeteer
  const browser = await puppeteer.launch({
    headless: 'new',
    executablePath: process.env.CHROME_PATH || (process.platform === 'win32' && fs.existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe')
      ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
      '--disable-gpu',
      '--disable-background-networking',
    ]
  });

  // 4. Prerender URLs with concurrency pool
  const CONCURRENCY = 6;
  let cursor = 0;

  async function worker(workerId) {
    const page = await browser.newPage();
    try {
      await page.setBypassServiceWorker(true);
      await page.setRequestInterception(true);
      page.on('request', (req) => {
        const type = req.resourceType();
        const reqUrl = req.url();
        if (['image', 'media', 'font'].includes(type) || /google-analytics\.com|googletagmanager\.com|dapi\.kakao\.com|t1\.daumcdn\.net/.test(reqUrl)) {
          req.abort();
        } else if (/cdn\.jsdelivr\.net/.test(reqUrl) && type === 'stylesheet') {
          req.respond({ status: 200, contentType: 'text/css', body: '' });
        } else {
          req.continue();
        }
      });

      while (cursor < targetUrls.length) {
        const index = cursor++;
        const url = targetUrls[index];

        try {
          const activePort = server.address()?.port || port;
          await page.goto(`http://localhost:${activePort}${url}`, {
            waitUntil: 'domcontentloaded',
            timeout: requiredSpaRoutes.has(url) ? 30000 : 6000
          });

          const language = landingPages.get(url) ?? videoPages.get(url);
          const requestLanguage = fireSafetyRequestPages.get(url);
          if (language) await verifyFireSafetyPage(page, language, videoPages.has(url), sitemapContent);
          else if (requestLanguage) await verifyDemoRequest(page, requestLanguage);
          else if (url === servicePath) await verifyServicePage(page);
          else if (url === contactPath) {
            await page.waitForSelector('[data-facilities-contact="contact"]');
            await page.waitForSelector('form #phone');
            await page.waitForSelector('link[rel="canonical"][href="' + siteOrigin + contactPath + '"]');
            // Only the mounted React form may accept personal details.
            await page.$$eval('form input, form textarea, form button', fields => {
              fields.forEach(field => { field.disabled = true; });
            });
          }
          else if (url === '/') await page.waitForSelector('#services-overview a[href="' + fireSafetyPath + '"]');
          else await new Promise(r => setTimeout(r, 50));
          if (url === '/' || url === servicePath) await verifyCorporateFaq(page);
          if (url === '/' || url === servicePath || url === contactPath) {
            const links = await page.$$eval('[data-facilities-contact] a', anchors => anchors.map(a => a.getAttribute('href')));
            if (!links.includes(fireSafetyPath + '#callback-request') || !links.includes(fireSafetyPath + 'quote-request/')) {
              throw new Error('Missing facilities quote or callback link on ' + url);
            }
          }
          if (language || requestLanguage) {
            // The saved form must not accept input before React attaches the submit handler.
            await page.$eval('.fa-request-form form fieldset', (fieldset) => { fieldset.disabled = true; });
          }
          const html = await page.content();

          const routePath = url === '/' ? '/index.html' : `${url}/index.html`;
          const filePath = path.join(distPath, routePath);
          const dirPath = path.dirname(filePath);

          if (!fs.existsSync(dirPath)) {
            fs.mkdirSync(dirPath, { recursive: true });
          }

          fs.writeFileSync(filePath, html);
          console.log(`[${index + 1}/${targetUrls.length}] Saved ${routePath}`);
        } catch (error) {
          if (requiredSpaRoutes.has(url)) throw error;
          console.warn(`[${index + 1}/${targetUrls.length}] Skip ${url}: ${error.message}`);
        }
      }
    } finally {
      await page.close().catch(() => {});
    }
  }

  try {
    const workers = Array.from({ length: CONCURRENCY }, (_, i) => worker(i));
    await Promise.all(workers);
    await writeResourceFeeds(browser, distPath);
    fs.copyFileSync(path.join(distPath, 'index.html'), path.join(distPath, '404.html'));
  } finally {
    await browser.close().catch(() => {});
    server.close();
  }
  console.log('Pre-rendering completed successfully!');
  process.exit(0);
}

prerender().catch(err => {
  console.error('Prerendering failed:', err.message);
  process.exit(1);
});
