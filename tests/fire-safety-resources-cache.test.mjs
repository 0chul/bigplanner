// Run after npm run build. Only the loopback preview serves requests.
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { preview } from 'vite';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const paths = fireSafetyLanguages.flatMap(({ resourcesPath, workloadPath }) => [resourcesPath, workloadPath]);
const worker = readFileSync(new URL('../dist/sw.js', import.meta.url), 'utf8');
assert.equal(new Set(paths).size, 34);
for (const path of paths) assert.ok(!worker.includes(path.slice(1) + 'index.html'), path);
for (const { workloadEmbedPath } of fireSafetyLanguages) {
  assert.ok(worker.includes(workloadEmbedPath.slice(1) + 'index.html'), workloadEmbedPath);
}

let revision = 'old';
let offline = false;
const server = await preview({
  configFile: false, logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
  plugins: [{
    name: 'library-publication-test',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url, 'http://localhost').pathname;
        if (path !== '/sw-test' && !paths.includes(path)) return next();
        // A service worker can still reach loopback when only the page is offline.
        // Fail on the server too, so this check exercises the saved response.
        if (offline) return res.destroy();
        res.setHeader('Content-Type', 'text/html');
        res.setHeader('Cache-Control', 'no-store');
        res.end('<main>' + revision + '</main>');
      });
    },
  }],
});
const origin = 'http://127.0.0.1:' + server.httpServer.address().port;
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
let browser;
try {
  browser = await puppeteer.launch({
    executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
    args: ['--disable-background-networking', '--no-sandbox'],
  });
  const page = await browser.newPage();
  page.setDefaultTimeout(20000);
  await page.goto(origin + '/sw-test');
  await page.evaluate(() => navigator.serviceWorker.register('/sw.js').then(() => true));
  await page.waitForFunction(() => !!navigator.serviceWorker.controller);
  async function visit(path, expected) {
    const response = await page.goto(origin + path, {waitUntil:'load'});
    assert.equal(response.status(), 200, path);
    assert.equal(await page.$eval('main', main => main.innerText), expected, path);
  }
  for (const path of paths) await visit(path, 'old');
  revision = 'new';
  for (const { resourcesPath, workloadPath } of fireSafetyLanguages) {
    await visit(resourcesPath + '#demo-scorecard', 'new');
    await visit(workloadPath + '#maintenance-staffing', 'new');
  }
  revision = 'referral';
  for (const path of paths.slice(0, 2)) await visit(path + '?utm_source=example&note=unsaved', 'referral');
  const urls = await page.evaluate(async () => {
    const cache = await caches.open('facilities-resource-library');
    // Chrome retains the most recent section fragment on the stored request.
    return (await cache.keys()).map(r => r.url.split('#')[0]);
  });
  assert.deepEqual(urls.sort(), paths.map(path => origin + path).sort());
  offline = true;
  await page.setOfflineMode(true);
  for (const path of paths.slice().reverse()) await visit(path, 'new');
  console.log('PASS: 34 returning visits, 34 offline visits, 17 embeds precached, no referral data stored');
} finally {
  await browser?.close();
  await server.close();
}
