// Run after npm run build. Only the loopback preview serves requests.
import { strict as assert } from 'node:assert';
import { existsSync, readFileSync } from 'node:fs';
import { preview } from 'vite';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const paths = fireSafetyLanguages.map(language => language.resourcesPath);
const worker = readFileSync(new URL('../dist/sw.js', import.meta.url), 'utf8');
assert.equal(paths.length, 17);
for (const path of paths) assert.ok(!worker.includes(path.slice(1) + 'index.html'), path);
assert.ok(worker.includes('fire-safety-ai/en/workload-calculator/index.html'));

let revision = 'old';
const server = await preview({
  configFile: false, logLevel: 'error',
  preview: { host: '127.0.0.1', port: 0 },
  plugins: [{
    name: 'library-publication-test',
    configurePreviewServer(server) {
      server.middlewares.use((req, res, next) => {
        const path = new URL(req.url, 'http://localhost').pathname;
        if (path !== '/sw-test' && !paths.includes(path)) return next();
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
  for (const path of paths) await visit(path + '#demo-scorecard', 'new');
  await visit(paths[0] + '?utm_source=example&note=unsaved', 'new');
  const urls = await page.evaluate(async () => {
    const cache = await caches.open('facilities-resource-library');
    // Chrome retains the most recent section fragment on the stored request.
    return (await cache.keys()).map(r => r.url.split('#')[0]);
  });
  assert.deepEqual(urls.sort(), paths.map(path => origin + path).sort());
  await page.setOfflineMode(true);
  for (const path of paths.slice().reverse()) await visit(path, 'new');
  console.log('PASS: 17 returning visits, 17 offline visits, no query strings stored');
} finally {
  await browser?.close();
  await server.close();
}
