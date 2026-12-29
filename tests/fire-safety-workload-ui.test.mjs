// Run against a local production preview. Block external traffic and stub clipboard writes.
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages } from '../src/utils/fireSafetyLocales.js';

const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname));
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking', '--no-sandbox'],
});
const errors = [];
const defaults = {
  'typical-total': 440, 'peak-total': 540, 'typical-hours': 14.7, 'peak-hours': 18,
  'typical-review': 264, 'peak-review': 324, 'typical-fte': 0.092, 'peak-fte': 0.113,
};
const normalize = text => text.normalize('NFKC')
  .replace(/[٠-٩۰-۹]/g, digit => String(digit.charCodeAt(0) & 15))
  .replace(/[\u061C\u200E\u200F\u2066-\u2069]/g, '').replace(/[,٫]/g, '.').trim();

function checkValues(values, expected, label) {
  for (const [key, value] of Object.entries(expected)) {
    assert.ok(values[key]?.trim(), label + ' missing ' + key);
    assert.equal(Number(normalize(values[key])), value, label + ' ' + key + ': ' + values[key]);
  }
}

function checkLinks(links, language, source = 'workload_calculator') {
  const { code, path } = language;
  assert.equal(links.filter(link => link.endsWith('#cost-inquiry')).length, 1, code + ' pricing link count');
  for (const hash of ['#demo-request', '#proposal-request', '#cost-inquiry']) {
    const url = new URL(links.find(link => link.endsWith(hash)) || 'about:blank');
    assert.equal(url.origin + url.pathname, base.origin + path, code + ' ' + hash);
    const expected = {
      topic: 'cost', utm_source: source, utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
      utm_content: source === 'github_gist' ? 'widget_library_en' : code.toLowerCase(),
    };
    assert.equal(url.searchParams.size, Object.keys(expected).length, 'Unexpected URL fields');
    assert.deepEqual(Object.fromEntries(url.searchParams), expected, code + ' ' + hash);
  }
}

async function checkQuickLinks(page, { code, path, quotePath }, label, referral) {
  const links = await page.$$eval('.calculator-quick a', anchors => anchors.map(a => {
    const rect = a.getBoundingClientRect();
    return {
      key: a.dataset.quick, text: a.innerText.trim(), href: a.getAttribute('href'), url: a.href,
      visible: a.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
        getComputedStyle(a).pointerEvents !== 'none' && rect.width > 0 &&
        rect.left >= -1 && rect.right <= innerWidth + 1 &&
        rect.bottom <= document.querySelector('#busy-days').getBoundingClientRect().top,
      height: rect.height,
    };
  }));
  assert.deepEqual(links.map(link => link.key).sort(), ['compare', 'contact', 'demo'], label);
  const ko = code === 'ko';
  const expected = referral || {
    utm_source: 'workload_calculator', utm_medium: 'referral',
    utm_campaign: ko ? 'fire_safety_launch' : 'fire_safety_global', utm_content: code.toLowerCase(),
  };
  for (const link of links) {
    const name = label + ' quick ' + link.key;
    assert.ok(link.visible && link.text, name + ' must be visible and labelled');
    assert.ok(link.height >= 44, name + ' height ' + link.height);
    if (link.key === 'compare') {
      assert.equal(link.href, '#busy-days', name);
      continue;
    }
    const url = new URL(link.url);
    const demo = link.key === 'demo';
    assert.equal(url.origin + url.pathname, base.origin + (ko ? path : demo ? path + 'request/' : quotePath), name);
    assert.equal(url.hash, ko ? (demo ? '#demo-request' : '#callback-request') : '', name);
    assert.equal(url.searchParams.size, 4, name + ' unexpected or repeated parameters');
    assert.deepEqual(Object.fromEntries(url.searchParams), expected, name);
  }
}

async function checkQuickHidden(page, label) {
  const visible = await page.$$eval('.calculator-quick, .calculator-quick a', nodes =>
    nodes.some(node => node.checkVisibility({ checkOpacity: true, checkVisibilityCSS: true }) &&
      node.getClientRects().length > 0));
  assert.equal(visible, false, label + ' quick links must not be displayed');
}

function checkBalance(row, state, amount) {
  assert.equal(row.state, state, row.text);
  if (state === 'invalid') assert.equal(row.text, '—');
  if (amount !== undefined) {
    assert.ok(row.number?.trim(), 'Missing balance amount: ' + row.text);
    assert.equal(Number(normalize(row.number)), amount, row.text);
    assert.ok(row.text.replace(row.number, '').trim(), 'Missing balance label: ' + row.text);
  }
}

function checkDefaultTeam(result) {
  assert.equal(Number(normalize(result.teamHours)), 16);
  checkBalance(result.balance.typical, 'remaining', 1.3);
  checkBalance(result.balance.peak, 'short', 2);
}

try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setBypassServiceWorker(true);
  await page.setCacheEnabled(false);
  await page.setRequestInterception(true);
  page.on('pageerror', error => errors.push(error.message));
  page.on('request', req => {
    if (req.method() !== 'GET') errors.push('Unexpected ' + req.method() + ' request');
    if (req.method() === 'GET' && new URL(req.url()).origin === base.origin) return req.continue();
    return req.abort();
  });
  await page.evaluateOnNewDocument(() => {
    window.copies = [];
    Object.defineProperty(navigator, 'clipboard', {
      value: { writeText: async text => { window.copies.push(text); } },
    });
  });
  async function visit(path) {
    const res = await page.goto(base.origin + path, { waitUntil: 'load' });
    assert.equal(res.status(), 200, path);
    await page.waitForSelector('input[name="requests"]:enabled');
  }
  const edit = (name, value) => page.evaluate((name, value) => {
    const input = document.querySelector('input[name="' + name + '"]');
    if (!input || input.matches(':disabled') || input.readOnly) throw Error('Not editable: ' + name);
    input.value = String(value);
    input.dispatchEvent(new Event('input', { bubbles: true }));
  }, name, value);
  const read = () => page.evaluate(() => {
    const panel = document.querySelector('#busy-days');
    const copy = panel.querySelector('[data-meeting-copy]');
    return {
      direction: document.documentElement.dir, lang: document.documentElement.lang,
      overflow: document.documentElement.scrollWidth - innerWidth,
      links: [...panel.querySelectorAll('a[href]')].map(a => a.href),
      copyDisabled: copy.matches(':disabled'), copies: window.copies,
      teamHours: panel.querySelector('input[name="teamHours"]').value,
      balance: Object.fromEntries([...panel.querySelectorAll('[data-balance]')].map(node => [
        node.dataset.balance, {
          state: node.dataset.state, text: node.textContent.trim(), number: node.querySelector('bdi')?.textContent,
        },
      ])),
      values: Object.fromEntries([...panel.querySelectorAll('bdi[data-scenario]')]
        .map(node => [node.dataset.scenario, node.textContent])),
    };
  });
  async function checkSiteWork(label) {
    const expectPeak = async (total, state, fte) => {
      const peak = await page.$eval('#maintenance-staffing', panel => ({
        total: panel.querySelector('[data-site="peak-total"]').textContent.trim(),
        fte: panel.querySelector('[data-site="peak-fte"]').textContent.trim(),
        state: panel.querySelector('[data-site="peak-balance"]').dataset.state,
        overflow: panel.scrollWidth - panel.clientWidth,
      }));
      assert.ok(peak.overflow <= 1, label + ' site workload overflow');
      assert.equal(peak.state, state, label);
      if (state === 'invalid') assert.equal(peak.total, '—', label);
      else checkValues(peak, fte === undefined ? { total } : { total, fte }, label);
    };
    await expectPeak(162, 'short', 1.013);
    const insight = () => page.$eval('.staffing-insight', node => ({
      text: node.innerText, hidden: node.hidden, exceeds: node.dataset.exceeds, covered: node.dataset.covered,
    }));
    assert.match((await insight()).text, /22\.2/);
    await edit('eligible', 0);
    assert.equal((await insight()).text, (await insight()).exceeds);
    await edit('eligible', 60);
    const target = new URL(await page.$eval('.staffing-demo', link => link.href));
    assert.equal(target.searchParams.get('utm_content'), label.split(' ')[0] + '_site');
    assert.equal(target.searchParams.size, 4);
    await page.click('[data-site-copy]');
    const summary = (await read()).copies.at(-1);
    assert.match(summary, /22\.2/);
    assert.match(summary, /#maintenance-staffing/);
    assert.doesNotMatch(summary, /utm_|siteCapacity=|undefined/);
    await edit('repairJobs', 31);
    await expectPeak(160, 'even', 1);
    assert.equal((await insight()).text, (await insight()).covered);
    await edit('siteCapacity', 159.9);
    await expectPeak(160, 'short');
    await edit('inspectionJobs', 30.5);
    await expectPeak(null, 'invalid');
    await edit('inspectionJobs', 30);
    await edit('inspectionHours', 2.5);
    await expectPeak(155, 'remaining');
    await edit('repairHours', -1);
    await expectPeak(null, 'invalid');
    assert.equal((await insight()).hidden, true);
    assert.equal(await page.$eval('[data-site-copy]', button => button.disabled), true);
    await page.click('[data-workload-reset]');
    await expectPeak(162, 'short', 1.013);
    await edit('requests', 30);
    await expectPeak(171, 'short');
    await edit('minutes', 1);
    await expectPeak(157.5, 'remaining');
    await edit('requests', '');
    await expectPeak(null, 'invalid');
    await page.click('[data-workload-reset]');
    await expectPeak(162, 'short', 1.013);
  }
  assert.equal(fireSafetyLanguages.length, 17);
  for (const lang of fireSafetyLanguages) {
    const { code, workloadPath, workloadEmbedPath } = lang;
    for (const width of [320, 1280]) {
      const label = code + ' ' + width;
      await page.setViewport({ width, height: 840 });
      await visit(workloadPath + '#busy-days');
      await page.waitForSelector('#busy-days [data-meeting-copy]', { visible: true });
      const current = await read();
      assert.equal(current.direction, lang.direction || 'ltr', label);
      assert.equal(current.lang, code, label);
      assert.ok(current.overflow <= 1, label + ' overflow ' + current.overflow);
      assert.equal(current.copyDisabled, false, label);
      checkValues(current.values, defaults, label);
      checkDefaultTeam(current);
      checkLinks(current.links, lang);
      await checkQuickLinks(page, lang, label);
      assert.deepEqual(current.copies, [], label);
      await page.click('#busy-days [data-meeting-copy]');
      await page.waitForFunction(() => window.copies.length > 0);
      const { copies } = await read();
      assert.equal(copies.length, 1, label);
      assert.ok(normalize(copies[0]).includes('540'), label + ' missing peak volume');
      assert.ok(copies[0].includes('https://bigplanner.co.kr' + lang.path + '#proposal-request'));
      assert.ok(copies[0].includes(await page.$eval('#busy-days table + .scenario-note', el => el.textContent)), label + ' missing scope note');
      assert.ok(copies[0].includes(await page.$eval('#team-hint', el => el.textContent)), label + ' missing team hours assumption');
      const pricing = 'bigplanner.co.kr' + lang.path + '#cost-inquiry';
      assert.ok(copies[0].includes('https://' + pricing), label + ' missing pricing URL');
      assert.doesNotMatch(copies[0], /utm_|busyDays=|busyCount=|teamHours=/);
      await page.emulateMediaType('print');
      await checkQuickHidden(page, label + ' print');
      const printAddress = await page.$eval('#busy-days .scenario-print', node =>
        node.getClientRects().length && getComputedStyle(node).visibility === 'visible' ? node.innerText : '');
      assert.ok(printAddress.includes(pricing), label + ' missing printed pricing address');
      await page.emulateMediaType('screen');
      if (process.env.CAPTURE_WORKLOAD && ['ko', 'ar', 'en'].includes(code)) {
        await page.screenshot({path:'coverage/workload-' + code + '-' + width + '.png'});
      }
      if (['ko', 'en'].includes(code)) await checkSiteWork(label);
      else assert.equal(await page.$('#maintenance-staffing'), null, label);
      await visit(workloadEmbedPath);
      await checkQuickHidden(page, label + ' embed');
      assert.equal(await page.$('#maintenance-staffing'), null, label + ' embed');
      assert.equal(await page.$('#busy-days'), null, label + ' embed must remain compact');
      assert.equal(await page.$('a[href$="#cost-inquiry"], [name="teamHours"], [data-balance]'), null, label + ' full page only');
      await edit('requests', 25);
      const embedded = await page.evaluate(() => ({
        editable: document.querySelectorAll('[data-workload-fields] input:enabled:not([readonly])').length,
        count: document.querySelector('[data-workload-result="requests"]').textContent,
        overflow: document.documentElement.scrollWidth - innerWidth,
      }));
      assert.equal(embedded.editable, 4, label);
      assert.equal(Number(normalize(embedded.count)), 330, label);
      assert.ok(embedded.overflow <= 1, label + ' embed overflow ' + embedded.overflow);

      const referral = {
        utm_source: 'github_gist', utm_medium: 'referral',
        utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
        utm_content: 'widget_library_' + code.toLowerCase(),
      };
      await visit(workloadPath + '?' + new URLSearchParams(referral) + '&email=private&busyCount=777&teamHours=999');
      await edit('requests', 37);
      await checkQuickLinks(page, lang, label + ' GitHub Gist', referral);
    }
    console.log('PASS', code, '320/1280, scenarios, team hours, copy, print, quick links, referrals, CTAs, compact embed');
  }

  const en = fireSafetyLanguages.find(l => l.code === 'en');
  await visit(en.workloadPath + '?utm_source=github_gist&utm_medium=referral&utm_campaign=fire_safety_global' +
    '&utm_content=widget_library_en&email=private&busyCount=777&teamHours=999#busy-days');
  checkValues((await read()).values, defaults, 'query values ignored');
  checkDefaultTeam(await read());
  for (const [hours, typicalState, typical, peakState, peak] of [
    [0, 'short', 14.7, 'short', 18],
    [18, 'remaining', 3.3, 'even', undefined],
    [18.5, 'remaining', 3.8, 'remaining', 0.5],
  ]) {
    await edit('teamHours', hours);
    const result = await read();
    assert.equal(result.copyDisabled, false);
    checkValues(result.values, defaults, 'team hours do not affect workload or FTE');
    checkBalance(result.balance.typical, typicalState, typical);
    checkBalance(result.balance.peak, peakState, peak);
  }
  await edit('teamHours', 100000);
  assert.equal((await read()).balance.peak.state, 'remaining');
  for (const hours of [-1, 100001, '16.55', '']) {
    await edit('teamHours', hours);
    const invalid = await read();
    assert.equal(invalid.copyDisabled, true);
    checkBalance(invalid.balance.typical, 'invalid');
    checkBalance(invalid.balance.peak, 'invalid');
    checkValues(invalid.values, defaults, 'invalid team budget must not erase workload or FTE');
  }
  await page.click('[data-workload-reset]');
  const teamReset = await read();
  checkDefaultTeam(teamReset);
  assert.equal(teamReset.copyDisabled, false);
  for (const [name, value] of [['busyDays', 23], ['busyCount', 19]]) {
    await edit(name, value);
    const invalid = await read();
    assert.equal(invalid.copyDisabled, true, name);
    for (const key of Object.keys(defaults).filter(key => key.startsWith('peak-'))) {
      assert.equal(invalid.values[key].trim(), '—', name + ' ' + key);
    }
    await page.click('[data-workload-reset]');
    const restored = await read();
    checkValues(restored.values, defaults, 'reset after ' + name);
    assert.equal(restored.copyDisabled, false);
  }
  await edit('busyDays', 0);
  const zero = await read();
  for (const key of ['hours', 'total', 'review', 'fte']) {
    assert.equal(zero.values['peak-' + key], zero.values['typical-' + key], key);
  }
  // All days busy, ten per month. One minute per request, 25% in scope.
  for (const [name, value] of Object.entries({ days: 10, busyDays: 10, busyCount: 60, minutes: 1, eligible: 25, staffHours: 100 })) {
    await edit(name, value);
  }
  const changed = await read();
  checkValues(changed.values, { 'typical-total': 200, 'peak-total': 600, 'peak-hours': 10,
    'peak-fte': 0.1, 'peak-review': 150 }, 'all busy');
  checkBalance(changed.balance.peak, 'remaining', 6);
  checkLinks(changed.links, en, 'github_gist');
  assert.deepEqual(changed.copies, []);
  await page.click('#busy-days [data-meeting-copy]');
  await page.waitForFunction(() => window.copies.length > 0);
  const [summary] = (await read()).copies;
  assert.ok(summary.includes('600') && !summary.includes('540'), 'Copy must reflect the edited scenario');
  assert.ok(summary.includes('https://bigplanner.co.kr' + en.path + '#cost-inquiry'));
  assert.doesNotMatch(summary, /private|widget_library_en|busyCount=777|teamHours=|utm_/);
  assert.deepEqual(errors, []);
  console.log('PASS validation, reset, zero/all busy days, fresh summary and campaign privacy');
} finally {
  await browser.close();
}
