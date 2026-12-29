import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import path from 'node:path';
import puppeteer from 'puppeteer';

// Every Supabase request is intercepted. These tests never write production data.
const origin = process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173';
const outputDirectory = path.resolve('coverage/fire-safety');
const apiHost = 'injrbniytgtubemniaps.supabase.co';
const responsiveWidths = [1440, 1024, 768, 390, 375, 320];
const demoDisclosure = /가상 사례.*실제 알림은 발송되지 않습니다/;
const coolingRequest = '5층 공용 회의실인데 냉방이 잘 안 돼요.';
const coolingReply = '5층 공용 회의실 냉방 민원을 접수했습니다. 시설팀에 점검을 요청하겠습니다.';
const heroRequest = '.fa-intro-actions button[aria-haspopup="dialog"]';
const openDialog = 'dialog#fa-demo-dialog[open]:modal';
const siteRole = 'button[name="role"][value="site"]';
const pause = (milliseconds) => new Promise((resolve) => setTimeout(resolve, milliseconds));
const results = [];
const typographyEvidence = [];
const pages = [];
const errors = [];
await mkdir(outputDirectory, { recursive: true });

const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (process.platform === 'win32' && existsSync('C:/Program Files/Google/Chrome/Application/chrome.exe') ? 'C:/Program Files/Google/Chrome/Application/chrome.exe' : undefined),
  headless: true,
  args: ['--no-sandbox', '--disable-setuid-sandbox', '--disable-background-networking'],
});

async function check(name, action) {
  console.log(`CHECK ${name}`);
  try {
    await action();
    results.push({ name, status: 'PASS' });
    console.log(`PASS ${name}`);
  } catch (error) {
    results.push({ name, status: 'FAIL', error: error.message });
    console.error(`FAIL ${name}: ${error.stack}`);
  }
}

async function newPage(width = 1440, height = 1000) {
  const page = await browser.newPage();
  pages.push(page);
  await page.setViewport({ width, height, deviceScaleFactor: 1 });
  page.setDefaultTimeout(10000);
  page.on('pageerror', (error) => errors.push(error.message));
  const state = { posts: [], responses: [], unexpectedApiCalls: [] };
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('request', async (request) => {
    if (request.isInterceptResolutionHandled()) return;
    try {
      const url = new URL(request.url());
      if (/google-analytics\.com$|googletagmanager\.com$|analytics\.google\.com$/.test(url.hostname)) {
        await request.abort();
        return;
      }
      if (url.hostname === apiHost || url.pathname.endsWith('/rest/v1/fire_safety_demo_requests')) {
        const headers = {
          'access-control-allow-origin': '*',
          'access-control-allow-headers': '*, authorization, apikey, x-client-info, content-type, prefer, content-profile',
          'access-control-allow-methods': 'GET,HEAD,POST,PATCH,DELETE,OPTIONS',
          'access-control-expose-headers': 'content-range',
          'content-type': 'application/json',
        };
        if (request.method() === 'OPTIONS') {
          await request.respond({ status: 204, headers });
          return;
        }
        if (url.pathname.endsWith('/fire_safety_demo_requests') && request.method() === 'POST') {
          const raw = JSON.parse(request.postData() || '{}');
          state.posts.push(Array.isArray(raw) ? raw[0] : raw);
          const response = state.responses.shift() || { status: 201, body: '' };
          if (response.delay) await pause(response.delay);
          await request.respond({ status: response.status, headers, body: typeof response.body === 'string' ? response.body : JSON.stringify(response.body || {}) });
          return;
        }
        // No real API calls are allowed, including incidental auth or image calls.
        state.unexpectedApiCalls.push({ method: request.method(), path: url.pathname });
        await request.respond({ status: 200, headers, body: '[]' });
        return;
      }
      await request.continue();
    } catch (error) {
      if (!request.isInterceptResolutionHandled()) await request.abort().catch(() => {});
      if (!page.isClosed()) errors.push(`Mock request failure: ${error.message}`);
    }
  });
  return { page, state };
}

async function navigate(page, search = '') {
  await page.goto(`${origin}/fire-safety-ai/${search}`, { waitUntil: 'domcontentloaded' });
  await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
  await page.waitForSelector(heroRequest, { visible: true });
  await page.evaluate(() => document.fonts.ready);
}

async function checkLocalizedRequest(page, selector, locale, trigger = '#contact .fa-demo-options button[aria-haspopup="dialog"]') {
  // The in-place dialog and the standalone request link are separate paths.
  await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
  const original = page.url();
  const target = await page.$eval(selector, link => link.href);
  await openRequest(page, trigger);
  assert.equal(await page.$eval('.fa-demo-dialog .fa-request-form', form => form.lang), locale);
  await page.locator(siteRole).click();
  await page.waitForSelector('#fa-demo-company:focus');
  await page.keyboard.press('Escape');
  await page.waitForSelector(openDialog, { hidden: true });
  assert.equal(page.url(), original);
  return target;
}

async function openRequest(page, trigger = heroRequest) {
  const url = page.url();
  await page.locator(trigger).click();
  await page.waitForSelector(openDialog, { visible: true });
  assert.equal(page.url(), url, 'Opening a request should preserve the current page and hash');
  assert.ok(await page.$eval(openDialog, dialog => dialog.contains(document.activeElement)));
}

async function closeRequest(page) {
  await page.locator('.fa-form-close').click();
  await page.waitForSelector(openDialog, { hidden: true });
}

async function setInput(page, id, value) {
  await page.waitForSelector(`#${id}`, { visible: true });
  await page.$eval(`#${id}`, (input) => { input.scrollIntoView({ block: 'center' }); });
  await page.click(`#${id}`, { clickCount: 3 });
  await page.keyboard.press('Backspace');
  if (value) await page.type(`#${id}`, value);
}

async function fillReview(page, overrides = {}, companyError) {
  const data = { company: 'QA Example Building', name: 'QA Contact', email: 'qa-demo@example.invalid', role: 'site', ...overrides };
  await page.locator(siteRole).click();
  if (companyError) {
    await page.locator('.fa-form-next').click();
    await page.waitForSelector('#fa-demo-company[aria-invalid="true"]:focus');
    assert.equal(await page.$eval('#fa-demo-company-error', error => error.textContent), companyError);
  }
  await setInput(page, 'fa-demo-company', data.company);
  await page.keyboard.press('Enter');
  await setInput(page, 'fa-demo-name', data.name);
  await setInput(page, 'fa-demo-email', data.email);
  await page.locator('.fa-form-next').click();
  await page.waitForSelector('#fa-demo-consent', { visible: true });
  assert.equal(await page.$eval('#fa-demo-consent', (input) => input.checked), false);
  return data;
}

async function fillValid(page) {
  const data = await fillReview(page);
  await page.locator('#fa-demo-consent').click();
  return data;
}

async function submit(page) {
  await page.locator('.fa-form-submit').click();
}

async function waitForPosts(state, count) {
  for (let index = 0; index < 100 && state.posts.length < count; index += 1) await pause(30);
  assert.equal(state.posts.length, count, 'Expected mocked application POST count');
}

async function captureComponent(page, selector, filename) {
  // Isolated component captures omit fixed page chrome; viewport captures retain it.
  const chrome = await page.addStyleTag({ content: '.fa-header,.fa-mobile-cta{visibility:hidden!important}' });
  try {
    await (await page.$(selector)).screenshot({ path: path.join(outputDirectory, filename) });
  } finally {
    await chrome.evaluate((element) => element.remove());
  }
}

async function scrollProductScenario(page, index) {
  const layout = await page.$eval('.fa-product-scroll', (element) => element.dataset.layout);
  const selector = layout === 'sticky'
    ? `#fa-product-chapter-${index}`
    : `.fa-product-scene[data-scenario="${index}"]`;
  // Sticky chapters use their top edge, natural scenes use their center.
  await page.$eval(selector, (element, block) => element.scrollIntoView({ behavior: 'instant', block }),
    layout === 'sticky' ? 'start' : 'center');
  await page.waitForSelector(`.fa-product-scroll[data-scenario="${index}"]`);
}

async function captureProductDemo(page, filename) {
  await scrollProductScenario(page, 0);
  const layout = await page.$eval('.fa-product-scroll', (element) => element.dataset.layout);
  const scene = '.fa-product-scene[data-scenario="0"]';
  // The receipt appears after the reply. Avoid capturing an empty mobile chat.
  await page.waitForFunction((selector) => {
    const chat = document.querySelector(selector)?.querySelector('.fa-chat-content[data-chat-started="true"]');
    return chat && ['.fa-chat-user', '.fa-chat-bot', '.fa-chat-receipt'].every(
      (item) => getComputedStyle(chat.querySelector(item)).opacity === '1',
    );
  }, {}, scene);
  await captureComponent(page, layout === 'sticky' ? '.fa-product-scroll-sticky > .fa-product' : scene, filename);
}

try {
  const desktop = await newPage();
  await navigate(desktop.page);

  await check('desktop content, metadata and CTA destinations', async () => {
    const { page } = desktop;
    assert.equal(await page.$$eval('h1', (items) => items.length), 1);
    const heading = await page.$eval('h1', (item) => item.textContent);
    assert.match(heading, /반복 안내는 줄이고,.*현장 점검에.*집중하세요/s);
    assert.match(await page.title(), /방재실 AI 민원 도우미/);
    assert.equal(await page.$eval('html', (item) => item.lang), 'ko');
    assert.equal(await page.$$eval('meta[name="description"]', (items) => items.length), 1);
    assert.match(await page.$eval('meta[name="description"]', (item) => item.content), /방재실/);
    for (const id of ['workflow', 'product-demo', 'benefits', 'case-study', 'process', 'demo-request']) assert.ok(await page.$(`#${id}`), id);
    for (const section of ['.fa-header', '.fa-intro-actions', '.fa-case', '.fa-faq', '#demo-request', '.fa-product-scene']) {
      assert.ok(await page.$(`${section} button[aria-haspopup="dialog"]`), section);
    }
    assert.equal(await page.$(openDialog), null);
    assert.equal(await page.$eval('#product-demo a[type="application/pdf"]', link => link.getAttribute('href')),
      '/fire-safety-ai/facilities-tenant-request-17-languages.pdf#page=1');
    assert.match(await page.$eval('.fa-case-evidence', (item) => item.textContent), /59.*0.*2026.*9.*23.*10.*22/s);
    assert.match(await page.$eval('.fa-product-caption', (item) => item.textContent), demoDisclosure);
  });

  await check('hero links to the product demo and illustrates the same meeting-room incident', async () => {
    const { page } = desktop;
    assert.ok(await page.$('.fa-intro-actions a[href="#product-demo"]'));
    assert.ok(await page.$(heroRequest));
    const example = await page.$eval('.fa-intro-incident', (element) => element.innerText);
    assert.equal(await page.$eval('.fa-intro-question', item => item.textContent), coolingRequest);
    assert.equal(await page.$eval('.fa-intro-response > p', item => item.textContent), coolingReply);
    assert.match(example, /DEMO-012/);
    assert.equal(await page.$$eval('.fa-intro-incident img', (images) => images.length), 1);
    await page.$eval('.fa-intro-incident img', (image) => image.decode());
    assert.ok(await page.$eval('.fa-intro-incident img', (image) => image.naturalWidth > 0 && image.clientWidth > 0));
  });

  await check('desktop scroll story follows all four stages forwards and backwards for the same incident', async () => {
    const { page } = desktop;
    await page.bringToFront();
    assert.equal(await page.$$eval('.fa-story-chapter', (items) => items.length), 4);
    assert.equal(await page.$$eval('.fa-scroll-story .fa-story-disclosure', (items) => items.length), 1);
    assert.equal(await page.$eval('.fa-story-sticky .fa-story-panel-label', (label) => label.textContent.trim()), '민원 접수 내역');
    assert.match(await page.$eval('.fa-story-disclosure', (item) => item.textContent), demoDisclosure);
    assert.equal(await page.$eval('.fa-story-sticky', (item) => getComputedStyle(item).position), 'sticky');
    assert.equal(await page.$$eval('.fa-story-panel-mobile', (items) => items.every((item) => getComputedStyle(item).display === 'none')), true);
    for (const index of [0, 1, 2, 3, 2, 1, 0]) {
      await page.$eval(`.fa-story-chapter[data-step="${index}"]`, (chapter) => chapter.scrollIntoView({ behavior: 'auto', block: 'center' }));
      await page.waitForSelector(`.fa-scroll-story[data-step="${index}"] .fa-story-sticky > .fa-story-panel[data-stage="${index}"]`);
      const panel = await page.$eval('.fa-story-sticky > .fa-story-panel', (item) => ({
        label: item.getAttribute('aria-label'),
        casebar: item.querySelector('.fa-story-casebar').textContent,
        artwork: item.querySelector('.fa-story-art').getAttribute('aria-label') ?? item.querySelector('.fa-story-art img')?.alt,
      }));
      assert.match(panel.artwork, [/가상 빌딩/, /매뉴얼.*냉방.*현장 점검/, /방재실.*시설팀.*DEMO-012/, /DEMO-012.*근무일지/][index]);
      assert.match(panel.label, /DEMO-012.*가상 빌딩.*5층 공용 회의실/);
      assert.ok(panel.label.includes(coolingRequest));
      if (index === 1) assert.equal(await page.$eval('.fa-story-sticky .fa-story-ai-answer p', item => item.textContent), coolingReply);
      if (index === 3) assert.match(await page.$eval('.fa-story-sticky .fa-story-summary', item => item.textContent), /인계 사항.*점검 결과.*조치 여부 확인 필요/);
      assert.match(panel.casebar, /가상 빌딩.*DEMO-012/);
      assert.equal(await page.$eval(`.fa-story-nav button:nth-child(${index + 1})`, (button) => button.getAttribute('aria-current')), 'step');
      assert.equal(await page.$$eval('.fa-story-nav [aria-current="step"]', (items) => items.length), 1);
    }
    assert.equal(desktop.state.posts.length, 0);
  });

  await check('advertised fragments survive lazy rendering and browser back at desktop and mobile sizes', async () => {
    const routes = [
      ['/fire-safety-ai/?utm_source=facebook&utm_medium=organic_social&utm_campaign=fire_safety_launch&utm_content=site_post#demo-request', 'demo-request'],
      ['/fire-safety-ai/?utm_source=handoff_checklist&utm_medium=referral&utm_campaign=fire_safety_launch#product-demo', 'product-demo'],
      ['/service/?tab=management#tenant-assistant-title', 'tenant-assistant-title'],
    ];
    for (const { width, height } of [{ width: 1365, height: 900 }, { width: 390, height: 844 }]) {
      const { page, state } = await newPage(width, height);
      try {
        await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
        // Synchronise with the lazy route and its layout. Unrelated requests
        // (such as the favicon) need not be idle to test fragment placement.
        const waitForLayout = async id => {
          await page.waitForSelector('#' + id);
          await page.evaluate(() => document.fonts.ready);
        };
        const waitForFragment = (id) => page.waitForFunction((targetId) => {
          const target = document.getElementById(targetId);
          const top = target?.getBoundingClientRect().top;
          return location.hash === `#${targetId}` && scrollY > 0 &&
            top !== undefined && top >= -2 && top < innerHeight / 2;
        }, {}, id);

        for (const [route, id] of routes) {
          await page.goto(`${origin}${route}`, { waitUntil: 'domcontentloaded' });
          await waitForLayout(id);
          if (id === 'demo-request') {
            await page.waitForSelector(`${openDialog} ${siteRole}`, { visible: true });
            assert.ok(await page.$eval(siteRole, (button) => {
              const { top, bottom } = button.getBoundingClientRect();
              return top >= 0 && bottom <= innerHeight;
            }), `First choice outside the direct-link viewport at ${width}px`);
            await closeRequest(page);
            assert.equal(new URL(page.url()).search, new URL(route, origin).search);
          } else {
            await waitForFragment(id);
          }
        }
        await page.goBack({ waitUntil: 'domcontentloaded' });
        await waitForLayout('product-demo');
        await waitForFragment('product-demo');

        await page.goto(`${origin}/`, { waitUntil: 'domcontentloaded' });
        const homeDemoLink = '#services-overview a[href="/fire-safety-ai/"]';
        await page.waitForSelector(homeDemoLink);
        await page.click(homeDemoLink);
        await page.waitForFunction(() => location.pathname === '/fire-safety-ai/' &&
          !location.hash && scrollY <= 1 && document.querySelector('#demo-request'));
        await page.click('.fa-intro-preview');
        await waitForFragment('product-demo');
        assert.equal(await page.$eval('.fa-intro-preview', (link) => link.hash), '#product-demo');
        assert.equal(await page.evaluate(() => (window.dataLayer || []).some((item) =>
          item[1] === 'fire_safety_example_click' && item[2].source === 'hero')), true);
        assert.equal(state.posts.length, 0);
      } finally {
        await page.close();
      }
    }
  });

  await check('mobile scroll story keeps four static panels in natural document order', async () => {
    const mobile = await newPage(375, 900);
    try {
      const { page } = mobile;
      await navigate(page);
      assert.equal(await page.$eval('.fa-story-sticky', (item) => getComputedStyle(item).display), 'none');
      const panels = await page.$$eval('.fa-story-panel-mobile', (items) => items.map((item) => ({
        stage: item.dataset.stage,
        display: getComputedStyle(item).display,
        position: getComputedStyle(item).position,
        top: item.getBoundingClientRect().top,
        label: item.getAttribute('aria-label'),
      })));
      assert.deepEqual(panels.map((panel) => panel.stage), ['0', '1', '2', '3']);
      for (const [index, panel] of panels.entries()) {
        assert.notEqual(panel.display, 'none');
        assert.equal(panel.position, 'static');
        assert.match(panel.label, /DEMO-012.*가상 빌딩.*5층 공용 회의실/);
        assert.ok(panel.label.includes(coolingRequest));
        if (index) assert.ok(panel.top > panels[index - 1].top, 'Mobile panels must remain in document order');
      }
      for (let index = 0; index < 4; index += 1) {
        await page.$eval(`.fa-story-chapter[data-step="${index}"]`, (chapter) => chapter.scrollIntoView({ behavior: 'auto', block: 'center' }));
        await page.waitForSelector(`.fa-scroll-story[data-step="${index}"]`);
        assert.deepEqual(await page.$$eval('.fa-story-panel-mobile', (items) => items.map((item) => item.dataset.stage)), ['0', '1', '2', '3']);
      }
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.waitForSelector('.fa-scroll-story[data-reduced="true"]');
      await page.click('.fa-story-nav button:nth-child(3)');
      await page.waitForSelector('.fa-scroll-story[data-step="2"]');
      const titleTop = await page.$eval('#fa-story-step-3 h3', item => item.getBoundingClientRect().top);
      assert.ok(titleTop >= 0 && titleTop < 450, 'Mobile jumps should show the selected stage title');
      assert.equal(mobile.state.posts.length, 0);
    } finally {
      await mobile.page.close();
      await desktop.page.bringToFront();
    }
  });

  await check('reduced motion preserves story and product navigation without animation', async () => {
    const reduced = await newPage();
    try {
      await reduced.page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await navigate(reduced.page);
      await reduced.page.waitForSelector('.fa-scroll-story[data-reduced="true"]');
      assert.equal(await reduced.page.$eval('.fa-story-reduce', (button) => button.disabled), true);
      const animatedStyles = await reduced.page.$$eval('.fa-intro *, .fa-scroll-story *', (items) => items.map((item) => getComputedStyle(item).animationName).filter((name) => name !== 'none'));
      assert.deepEqual(animatedStyles, []);
      const imageStyles = await reduced.page.$$eval('.fa-story-art img', (items) => items.map((item) => ({
        transform: getComputedStyle(item).transform,
        transition: getComputedStyle(item).transitionDuration,
      })));
      for (const style of imageStyles) {
        assert.equal(style.transform, 'none');
        assert.equal(style.transition, '0s');
      }
      await reduced.page.click('.fa-story-nav button:nth-child(3)');
      await reduced.page.waitForSelector('.fa-scroll-story[data-step="2"] .fa-story-sticky > .fa-story-panel[data-stage="2"]');
      assert.equal(await reduced.page.$eval('.fa-story-nav button:nth-child(3)', (button) => button.getAttribute('aria-current')), 'step');
      await reduced.page.focus('#fa-scenario-0');
      await reduced.page.keyboard.press('End');
      await reduced.page.waitForSelector('.fa-product-scroll[data-scenario="2"]');
      assert.equal(await reduced.page.evaluate(() => document.activeElement.id), 'fa-scenario-2');
      const productMotion = await reduced.page.$$eval('.fa-product-scene-transition, .fa-product-scene, .fa-product-scene *', (items) => items.map((item) => ({
        animation: getComputedStyle(item).animationName,
        transition: getComputedStyle(item).transitionDuration,
      })));
      assert.ok(productMotion.length > 0);
      for (const style of productMotion) {
        assert.equal(style.animation, 'none');
        assert.equal(style.transition, '0s');
      }
      await reduced.page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'no-preference' }]);
      await reduced.page.waitForFunction(() => !document.querySelector('.fa-story-reduce').disabled);
      await reduced.page.click('.fa-story-reduce');
      await reduced.page.waitForSelector('.fa-scroll-story[data-reduced="true"]');
      assert.equal(await reduced.page.$eval('.fa-story-reduce', (button) => button.getAttribute('aria-pressed')), 'true');
      await reduced.page.click('.fa-story-nav button:nth-child(1)');
      await reduced.page.waitForSelector('.fa-scroll-story[data-step="0"]');
    } finally {
      await reduced.page.close();
      await desktop.page.bringToFront();
    }
  });

  await check('desktop product scenes reveal all three inquiries on forward and reverse scrolling', async () => {
    const { page } = desktop;
    await page.setViewport({ width: 1440, height: 1200, deviceScaleFactor: 1 });
    await page.waitForSelector('.fa-product-scroll[data-layout="sticky"]');
    const inquiries = [
      { record: 'DEMO-011', text: /주차/ },
      { record: 'DEMO-012', text: /냉방/ },
      { record: 'DEMO-013', text: /주말/ },
    ];
    for (const index of [0, 1, 2, 1, 0]) {
      await scrollProductScenario(page, index);
      await page.waitForSelector(`.fa-product-scroll[data-layout="sticky"] .fa-product-scene[data-scenario="${index}"]`);
      assert.equal(await page.$$eval('.fa-product-scene', (items) => items.length), 1, 'Desktop must expose only the current scene');
      const scene = `.fa-product-scene[data-scenario="${index}"]`;
      assert.match(await page.$eval(`${scene} .fa-chat-user`, (item) => item.textContent), inquiries[index].text);
      if (index === 0) assert.match(await page.$eval(`${scene} .fa-chat-bot p`, item => item.textContent), /입주사에서 직접 등록/);
      if (index === 1) assert.equal(await page.$eval(`${scene} .fa-chat-bot p`, item => item.textContent), coolingReply);
      assert.equal(await page.$eval(`${scene} .fa-record-id`, (item) => item.textContent.trim()), inquiries[index].record);
      assert.match(await page.$eval(`${scene} .fa-chat-receipt`, (item) => item.textContent), new RegExp(inquiries[index].record));
      assert.equal(await page.$eval(`#fa-scenario-${index}`, (item) => item.getAttribute('aria-current')), 'step');
      assert.equal(await page.$$eval('.fa-product-tabs [aria-current="step"]', (items) => items.length), 1);
      assert.equal(await page.$$eval('.fa-product-tabs [role="tab"]', (items) => items.length), 0);
    }
    assert.equal(desktop.state.posts.length, 0);
    assert.equal(desktop.state.unexpectedApiCalls.some((request) => !['GET', 'HEAD'].includes(request.method)), false);
  });

  await check('product keyboard navigation preserves each scene assignment without sending notifications', async () => {
    const { page } = desktop;
    await scrollProductScenario(page, 1);
    const requestScene = '.fa-product-scene[data-scenario="1"]';
    assert.equal(await page.$eval(`${requestScene} .fa-record-assignment button`, (item) => item.textContent.trim()), '담당자 지정');
    await page.click(`${requestScene} .fa-record-assignment button`);
    await page.waitForSelector(`${requestScene} .fa-example-notice`);
    assert.equal(await page.$eval(`${requestScene} .fa-example-notice`, (item) => item.textContent.trim()), '담당자에게 접수 내용을 전달했습니다.');
    await scrollProductScenario(page, 2);
    assert.equal(await page.$eval('.fa-product-scene[data-scenario="2"] .fa-record-assignment button', (item) => item.getAttribute('aria-pressed')), 'false');
    await scrollProductScenario(page, 1);
    assert.equal(await page.$eval(`${requestScene} .fa-record-assignment button`, (item) => item.getAttribute('aria-pressed')), 'true');
    assert.equal(await page.$eval(`${requestScene} .fa-record-assignment button`, (item) => item.textContent.trim()), '지정 완료');
    await page.focus('#fa-scenario-1');
    await page.keyboard.press('End');
    await page.waitForSelector('.fa-product-scroll[data-scenario="2"]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'fa-scenario-2');
    assert.match(await page.$eval('.fa-product-scene[data-scenario="2"] .fa-chat-bot', (item) => item.textContent), /담당자가 일정을 확인한 뒤 승인 여부/);
    assert.equal(await page.$eval('.fa-product-scene[data-scenario="2"] .fa-record-status', item => item.textContent), '확인 대기');
    await page.keyboard.press('Home');
    await page.waitForSelector('.fa-product-scroll[data-scenario="0"]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'fa-scenario-0');
    await page.keyboard.press('ArrowRight');
    await page.waitForSelector('.fa-product-scroll[data-scenario="1"]');
    assert.equal(await page.evaluate(() => document.activeElement.id), 'fa-scenario-1');
    assert.equal(await page.$eval(`${requestScene} .fa-record-assignment button`, (item) => item.getAttribute('aria-pressed')), 'true');
    assert.match(await page.$eval('.fa-product-caption', (item) => item.textContent), demoDisclosure);
    assert.equal(desktop.state.posts.length, 0);
    assert.equal(desktop.state.unexpectedApiCalls.some((request) => !['GET', 'HEAD'].includes(request.method)), false);
    await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
  });

  await check('mobile and short viewports expose all product scenes in document order with keyboard jumps', async () => {
    for (const viewport of [{ width: 375, height: 900 }, { width: 1440, height: 700 }]) {
      const fallback = await newPage(viewport.width, viewport.height);
      try {
        const { page } = fallback;
        await page.bringToFront();
        await navigate(page);
        await page.waitForSelector('.fa-product-scroll[data-layout="natural"]');
        const scenes = await page.$$eval('.fa-product-scene', (items) => items.map((item) => ({
          scenario: item.dataset.scenario,
          display: getComputedStyle(item).display,
          position: getComputedStyle(item).position,
          width: item.getBoundingClientRect().width,
          height: item.getBoundingClientRect().height,
          top: item.getBoundingClientRect().top,
          text: item.textContent,
        })));
        assert.deepEqual(scenes.map((scene) => scene.scenario), ['0', '1', '2']);
        for (const [index, scene] of scenes.entries()) {
          assert.notEqual(scene.display, 'none');
          assert.equal(['absolute', 'fixed', 'sticky'].includes(scene.position), false);
          assert.ok(scene.width > 0 && scene.height > 0);
          assert.match(scene.text, new RegExp(`DEMO-01${index + 1}`));
          if (index) assert.ok(scene.top > scenes[index - 1].top);
        }
        await page.focus('#fa-scenario-0');
        await page.keyboard.press('End');
        await page.waitForSelector('.fa-product-scroll[data-scenario="2"]');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'fa-scenario-2');
        await page.keyboard.press('Home');
        await page.waitForSelector('.fa-product-scroll[data-scenario="0"]');
        assert.equal(await page.evaluate(() => document.activeElement.id), 'fa-scenario-0');
        assert.equal(await page.$$eval('.fa-product-scene', (items) => items.length), 3);
        const assignment = '.fa-product-scene[data-scenario="1"] .fa-record-assignment button';
        // Finish the Home key's smooth scroll before clicking a different scene.
        await page.$eval(assignment, button => button.scrollIntoView({ behavior: 'instant', block: 'center' }));
        await page.click(assignment);
        assert.equal(await page.$eval(assignment, (item) => item.getAttribute('aria-pressed')), 'true');
        assert.equal(await page.$eval('.fa-product-scene[data-scenario="2"] .fa-record-assignment button', (item) => item.getAttribute('aria-pressed')), 'false');
        assert.equal(fallback.state.posts.length, 0);
        assert.equal(fallback.state.unexpectedApiCalls.some((request) => !['GET', 'HEAD'].includes(request.method)), false);
      } finally {
        await fallback.page.close();
      }
    }
    await desktop.page.bringToFront();
  });

  await check('FAQ and privacy disclosures expand and collapse', async () => {
    const { page } = desktop;
    await page.click('.fa-faq-list details:nth-child(2) summary');
    assert.equal(await page.$eval('.fa-faq-list details:nth-child(2)', (item) => item.open), true);
    await page.click('.fa-faq-list details:nth-child(2) summary');
    assert.equal(await page.$eval('.fa-faq-list details:nth-child(2)', (item) => item.open), false);
    assert.equal(await page.$$eval('#demo-privacy', items => items.length), 1);
    await page.locator('.fa-footer a[href="#demo-privacy"]').click();
    await page.waitForSelector('details#demo-privacy[open] dl', { visible: true });
    assert.match(await page.$eval('#demo-privacy', (item) => item.textContent), /최대 90일/);
    assert.equal(await page.$(openDialog), null);
    await page.locator('#demo-privacy summary').click();
    assert.equal(await page.$eval('#demo-privacy', (item) => item.open), false);
  });

  await check('video header and transcript buttons open the request without leaving the video', async () => {
    const { page, state } = await newPage();
    try {
      await page.goto(`${origin}/fire-safety-ai/demo-video/`, { waitUntil: 'domcontentloaded' });
      await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
      for (const trigger of ['.fa-header-cta', '.fa-video-transcript button[aria-haspopup="dialog"]']) {
        await openRequest(page, trigger);
        await page.waitForSelector(`${openDialog} ${siteRole}`, { visible: true });
        await closeRequest(page);
      }
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('in-place request locks the page, restores focus on Escape and retains the current step', async () => {
    const { page, state } = await newPage();
    try {
      await navigate(page);
      const scrollBefore = await page.evaluate(() => scrollY);
      await openRequest(page);
      assert.equal(await page.$$eval(`${openDialog} button[name="role"]`, buttons => buttons.length), 3);
      assert.equal(await page.$(`${openDialog} .fa-form-submit`), null);
      await page.mouse.move(10, 10);
      await page.mouse.wheel({ deltaY: 500 });
      await pause(150);
      assert.equal(await page.evaluate(() => scrollY), scrollBefore);
      await page.locator(siteRole).click();
      await setInput(page, 'fa-demo-company', 'QA In Progress');
      await page.keyboard.press('Escape');
      await page.waitForSelector(openDialog, { hidden: true });
      assert.equal(await page.evaluate(selector => document.activeElement.matches(selector), heroRequest), true);
      await openRequest(page, '.fa-header-cta');
      assert.equal(await page.$eval('#fa-demo-company', input => input.value), 'QA In Progress');
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('steps validate company, contact, optional count and consent before any POST', async () => {
    const { page, state } = await newPage();
    try {
      await navigate(page);
      await openRequest(page, '#demo-request button[aria-haspopup="dialog"]');
      await page.locator(siteRole).click();
      for (const value of ['', '   ']) {
        await setInput(page, 'fa-demo-company', value);
        await page.locator('.fa-form-next').click();
        await page.waitForSelector('#fa-demo-company[aria-invalid="true"]:focus');
        assert.equal(await page.$$eval(`${openDialog} [aria-invalid="true"]`, items => items.length), 1);
      }
      await setInput(page, 'fa-demo-company', 'QA Example Building');
      await page.locator('.fa-form-next').click();
      await setInput(page, 'fa-demo-email', 'broken@address');
      await page.locator('.fa-form-next').click();
      await page.waitForSelector('#fa-demo-name[aria-invalid="true"]:focus');
      assert.ok(await page.$('#fa-demo-email[aria-invalid="true"]'));
      await setInput(page, 'fa-demo-name', 'QA Contact');
      await setInput(page, 'fa-demo-email', 'qa-demo@example.invalid');
      await page.locator('.fa-form-next').click();
      await page.waitForSelector('#fa-demo-consent', { visible: true });
      assert.equal(await page.$eval(`${openDialog} .fa-form-privacy`, notice =>
        Boolean(notice.compareDocumentPosition(document.querySelector('#fa-demo-consent')) & Node.DOCUMENT_POSITION_FOLLOWING)), true);
      assert.equal(await page.$eval('#fa-demo-consent', input => input.checked), false);
      await page.locator(`${openDialog} details.fa-form-privacy > summary`).click();
      await page.waitForSelector(`${openDialog} .fa-form-privacy[open] dl`, { visible: true });
      assert.match(await page.$eval(`${openDialog} .fa-form-privacy[open]`, item => item.innerText), /최대 90일/);
      await page.locator(`${openDialog} details.fa-form-privacy > summary`).click();
      await submit(page);
      await page.waitForSelector('#fa-demo-consent[aria-invalid="true"]:focus');
      await page.locator('#fa-demo-consent').click();
      assert.equal(await page.$eval('.fa-form-optional', item => item.open), false);
      await page.focus('.fa-form-optional summary');
      await page.keyboard.press('Enter');
      await setInput(page, 'fa-demo-buildingCount', '1.5');
      await page.locator('.fa-form-optional summary').click();
      assert.equal(await page.$eval('.fa-form-optional', item => item.open), false);
      await submit(page);
      await page.waitForSelector('.fa-form-optional[open]');
      await page.waitForSelector('#fa-demo-buildingCount[aria-invalid="true"]:focus');
      assert.equal(state.posts.length, 0);
      await setInput(page, 'fa-demo-buildingCount', '12');
      await setInput(page, 'fa-demo-interests', 'QA visitor parking');
      await submit(page);
      await page.waitForSelector('.fa-form-success', { visible: true });
      assert.equal(state.posts.length, 1);
      assert.equal(state.posts[0].building_count, 12);
      assert.equal(state.posts[0].interests, 'QA visitor parking');
      const events = await page.evaluate(() => (window.dataLayer || []).map(item => Array.from(item)));
      for (const eventName of ['fire_safety_demo_form_start', 'fire_safety_demo_form_invalid']) {
        const matches = events.filter(item => item[1] === eventName);
        assert.equal(matches.length, 1);
        assert.deepEqual(Object.keys(matches[0][2]), ['page_path']);
      }
      assert.equal(JSON.stringify(events).includes('QA visitor parking'), false);
    } finally {
      await page.close();
    }
  });

  await check('review lets visitors edit a single reply without losing other answers', async () => {
    const { page, state } = await newPage(320, 568);
    try {
      await navigate(page);
      await openRequest(page);
      await fillValid(page);
      await page.locator('.fa-form-extras summary').click();
      await setInput(page, 'fa-demo-buildingCount', '5');
      await page.locator('.fa-form-review button:nth-child(4)').click();
      await page.waitForSelector('#fa-demo-email:focus');
      await page.setViewport({ width: 568, height: 320 });
      await page.waitForFunction(() => {
        const email = document.querySelector('#fa-demo-email:focus')?.getBoundingClientRect();
        const body = document.querySelector('.fa-form-body').getBoundingClientRect();
        return email && email.top >= body.top && email.bottom <= body.bottom && body.bottom <= innerHeight;
      });
      await page.setViewport({ width: 320, height: 568 });
      await setInput(page, 'fa-demo-email', 'edited@example.invalid');
      await page.keyboard.press('Enter');
      await page.waitForSelector('.fa-form-extras[open] #fa-demo-buildingCount', { visible: true });
      assert.equal(await page.$eval('#fa-demo-buildingCount', field => field.value), '5');
      await page.locator('.fa-form-review button:first-child').click();
      await page.locator('button[name="role"][value="head-office"]').click();
      await page.waitForSelector('#fa-demo-consent', { visible: true });
      assert.equal(state.posts.length, 0);
      assert.ok(await page.$eval('.fa-form-body', body => body.scrollWidth <= body.clientWidth));
      await submit(page);
      await page.waitForSelector('.fa-form-success', { visible: true });
      assert.equal(state.posts.length, 1);
      assert.equal(state.posts[0].email, 'edited@example.invalid');
      assert.equal(state.posts[0].building_count, 5);
      assert.equal(state.posts[0].role, 'head-office');
    } finally {
      await page.close();
    }
  });

  await check('pending submission waits for acknowledgement and suppresses duplicates', async () => {
    const { page, state } = await newPage();
    await navigate(page, '?utm_source=resource_library&utm_medium=referral&utm_campaign=fire_safety_launch&utm_content=en_list_ko&note=PrivateQA');
    await openRequest(page, '.fa-case button[aria-haspopup="dialog"]');
    const expected = await fillValid(page);
    assert.equal(state.posts.length, 0);
    state.responses.push({ status: 201, body: '', delay: 700 });
    await submit(page);
    await waitForPosts(state, 1);
    assert.equal(await page.$('.fa-form-success'), null, 'Cannot show success before server acknowledgement');
    assert.equal(await page.$eval('.fa-form-submit', (item) => item.disabled), true);
    await page.$eval(`${openDialog} form`, (form) => {
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
      form.dispatchEvent(new Event('submit', { bubbles: true, cancelable: true }));
    });
    await page.waitForSelector('.fa-form-success:focus');
    assert.equal(state.posts.length, 1);
    assert.equal(state.posts[0].company_name, expected.company);
    assert.equal(state.posts[0].contact_name, expected.name);
    assert.equal(state.posts[0].email, expected.email);
    assert.equal(state.posts[0].role, expected.role);
    assert.equal(state.posts[0].building_count, null);
    assert.equal(state.posts[0].interests, '');
    assert.equal(state.posts[0].source_path, '/fire-safety-ai');
    assert.equal(state.posts[0].consent_granted, true);
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('fa-form-success')), true);
    const events = await page.evaluate(() => (window.dataLayer || []).map((item) => Array.from(item)));
    const eventText = JSON.stringify(events);
    for (const personalValue of ['qa-demo@example.invalid', 'QA Example Building', 'QA Contact']) assert.equal(eventText.includes(personalValue), false);
    assert.match(eventText, /fire_safety_demo_request_success/);
    const demoEvents = events.filter(([, key]) => ['fire_safety_demo_form_start', 'fire_safety_demo_request_success'].includes(key));
    assert.deepEqual(demoEvents.map(([, , value]) => value), [
      { source: 'resource_library', page_path: '/fire-safety-ai' },
      { source: 'resource_library', role: 'site', page_path: '/fire-safety-ai' },
    ]);
    assert.doesNotMatch(JSON.stringify(state.posts), /PrivateQA|resource_library|en_list_ko/);
    assert.deepEqual(events.filter(item => item[1] === 'generate_lead').map(item => item[2]), [{
      lead_type: 'fire_safety_demo', lead_source: 'fire_safety_landing', page_path: '/fire-safety-ai',
      lead_category: 'site', language: 'ko',
    }]);
    await page.locator('.fa-form-reset').click();
    await page.locator(siteRole).click();
    await page.waitForSelector('#fa-demo-company', { visible: true });
    assert.equal(await page.$eval('#fa-demo-company', input => input.value), '');
    await closeRequest(page);
    await page.close();
  });

  await check('network failure preserves values, same retry UUID resolves a prior saved request', async () => {
    const { page, state } = await newPage();
    await navigate(page, '?utm_source=naver_blog&utm_medium=organic_social&utm_campaign=fire_safety_launch&utm_content=blog_header_request');
    await openRequest(page);
    const expected = await fillValid(page);
    state.responses.push({ status: 503, body: { code: 'XX000', message: 'Temporary test failure' } });
    await submit(page);
    await page.waitForSelector('.fa-form-submit-error');
    await closeRequest(page);
    await openRequest(page);
    const review = await page.$eval(openDialog, dialog => dialog.innerText);
    for (const value of [expected.company, expected.name, expected.email]) assert.ok(review.includes(value), value);
    assert.equal(await page.$eval('#fa-demo-consent', (item) => item.checked), true);
    state.responses.push({ status: 409, body: { code: '23505', message: 'duplicate key value violates unique constraint "fire_safety_demo_requests_pkey"' } });
    await submit(page);
    await page.waitForSelector('.fa-form-success');
    assert.equal(state.posts.length, 2);
    assert.equal(state.posts[0].id, state.posts[1].id);
    const results = await page.evaluate(() => (window.dataLayer || []).map(item => Array.from(item))
      .filter(([,key]) => ['fire_safety_demo_request_error','fire_safety_demo_request_success'].includes(key))
      .map(([,key,props]) => [key, props.source]));
    assert.deepEqual(results, [
      ['fire_safety_demo_request_error', 'naver_blog'], ['fire_safety_demo_request_success', 'naver_blog'],
    ]);
    await page.close();
  });

  await check('editing a failed application creates a new request ID and does not hide new errors', async () => {
    const { page, state } = await newPage();
    await navigate(page);
    await openRequest(page);
    const expected = await fillValid(page);
    state.responses.push({ status: 503, body: { code: 'XX000', message: 'Temporary test failure' } });
    await submit(page);
    await page.waitForSelector('.fa-form-submit-error');
    await page.locator('.fa-form-back').click();
    await page.waitForSelector('#fa-demo-email', { visible: true });
    assert.equal(await page.$eval('#fa-demo-email', input => input.value), expected.email);
    await page.locator('.fa-form-back').click();
    await page.waitForSelector('#fa-demo-company', { visible: true });
    assert.equal(await page.$eval('#fa-demo-company', input => input.value), expected.company);
    await setInput(page, 'fa-demo-company', 'QA Edited Company');
    await page.locator('.fa-form-next').click();
    await page.waitForSelector('#fa-demo-email', { visible: true });
    await page.locator('.fa-form-next').click();
    await page.waitForSelector('#fa-demo-consent', { visible: true });
    if (!await page.$eval('#fa-demo-consent', input => input.checked)) await page.locator('#fa-demo-consent').click();
    state.responses.push({ status: 409, body: { code: '23505', message: 'duplicate key value violates unique constraint "some_other_constraint"' } });
    await submit(page);
    await page.waitForSelector('.fa-form-submit-error');
    assert.equal(await page.$('.fa-form-success'), null);
    assert.equal(state.posts.length, 2);
    assert.notEqual(state.posts[0].id, state.posts[1].id);
    assert.equal(state.posts[1].company_name, 'QA Edited Company');
    assert.match(await page.$eval(openDialog, dialog => dialog.innerText), /QA Edited Company/);
    state.responses.push({ status: 201, body: '' });
    await submit(page);
    await page.waitForSelector('.fa-form-success');
    assert.equal(state.posts[1].id, state.posts[2].id);
    await page.close();
  });

  await check('product scene requests suggest the chosen topic without pre-filling the application', async () => {
    const { page, state } = await newPage(375, 812);
    try {
      await navigate(page);
      await openRequest(page, '.fa-product-scene[data-scenario="1"] button[aria-haspopup="dialog"]');
      await fillReview(page);
      const suggestion = '.fa-topic-suggestion [data-topic="cooling"]';
      assert.equal(await page.$eval('#fa-demo-interests', input => input.value), '');
      await page.locator(suggestion).click();
      await page.waitForSelector('.fa-form-optional[open]');
      assert.equal(await page.$eval('#fa-demo-interests', input => input.value), '냉방 민원 접수와 교대 인계');
      assert.equal(await page.$eval(suggestion, button => button.disabled), true);
      assert.equal(await page.evaluate(() => (window.dataLayer || []).some(item =>
        item[1] === 'fire_safety_demo_cta_click' && item[2].source === 'product_demo' && item[2].scenario === 'request')), true);
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('Naver entry survives Korean guides, video, and translated demo navigation', async () => {
    const { page, state } = await newPage(375, 812);
    const root = origin + '/fire-safety-ai/';
    const tags = '?utm_source=naver_blog&utm_medium=organic_social&utm_campaign=fire_safety_launch&utm_content=blog_header_service';
    const urlOf = selector => page.$eval(selector, link => link.href);
    const video = 'a[href*="/fire-safety-ai/demo-video/"]';
    try {
      await page.goto(root + tags + '&note=private&price=700');
      await page.waitForSelector(heroRequest);
      await page.waitForSelector(video);
      assert.equal(await urlOf(video), root + 'demo-video/' + tags);
      assert.equal(await urlOf('.fa-desktop-nav a[href*="/resources/"]'), root + 'resources/' + tags);
      assert.equal(await page.$$eval('a[download], link[rel="canonical"], link[rel="alternate"]', links => links.some(link => link.href.includes('utm_'))), false);
      await page.goto(await urlOf(video));
      await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
      assert.equal(await urlOf('.fa-video-transcript .fa-request-link'), root + tags + '&topic=cooling#demo-request');
      await page.goto(root + 'resources/' + tags);
      assert.equal(await page.$$eval('#field-notes a', links => links.filter(a => a.href.startsWith('https://blog.naver.com/bigplannerpartners/') && !a.search).length), 5);
      assert.equal(await urlOf('a[href$="#compare-costs"]'), root + 'adoption-guide/' + tags + '#compare-costs');
      await page.goto(await urlOf('a[href$="#compare-costs"]'));
      assert.equal(await urlOf('a[href$="#demo-request"]'), root + tags + '&topic=cost#demo-request');
      const global = tags.replace('launch', 'global').replace('blog_header_service', 'blog_home_widget');
      await page.goto(root + 'en/' + global + '#sample-schedule');
      await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
      await page.waitForSelector('#fa-scenario-2[aria-current="step"]');
      assert.equal(await urlOf('[data-tour-request]'), root + 'en/request/' + global + '&topic=schedule');
      await page.goto(root + tags + '&utm_content=other');
      await page.waitForSelector(heroRequest);
      assert.equal(await urlOf(video), root + 'demo-video/');
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('mobile demo language picker keeps campaign tags and drops unrelated data across scripts', async () => {
    const { page, state } = await newPage(320, 568);
    const campaign = { utm_source: 'international', utm_medium: 'referral', utm_campaign: 'fire_safety_global', utm_content: 'en' };
    try {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.goto(`${origin}/fire-safety-ai/en/request/?${new URLSearchParams(campaign)}&email=qa%40example.invalid`);
      await page.locator(siteRole).click();
      await setInput(page, 'fa-demo-company', 'QA Example Building');
      for (const [code, label, next] of [['en', 'English', 'ar'], ['ar', 'العربية', 'ko'], ['ko', '한국어', null]]) {
        const korean = code === 'ko';
        const toggle = korean ? openDialog + ' .fa-request-language-picker > summary' : '.fa-language-toggle';
        const nav = korean ? openDialog + ' .fa-request-language-picker[open] nav' : '.fa-language-list';
        await page.waitForSelector(toggle, { visible: true });
        await page.focus(toggle);
        await page.keyboard.press('Enter');
        await page.waitForSelector(nav, { visible: true });
        assert.equal(await page.$eval('html', (element) => element.lang), code);
        assert.ok((await page.$eval(nav + ' [aria-current="page"]', (item) => item.textContent)).includes(label));
        assert.equal(await page.$$eval(nav + ' a[hreflang]:not([aria-current])', links => new Set(links.map(link => link.hreflang)).size), 16);
        assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
        if (!next) break;
        await Promise.all([
          page.waitForNavigation({ waitUntil: 'load' }),
          page.locator(nav + ' a[hreflang="' + next + '"]').click(),
        ]);
        const url = new URL(page.url());
        assert.equal(url.pathname + url.hash, next === 'ko' ? '/fire-safety-ai/#demo-request' : '/fire-safety-ai/ar/request/');
        assert.deepEqual(Object.fromEntries(url.searchParams), campaign);
        if (next === 'ko') await page.waitForSelector(openDialog, { visible: true });
        await page.locator(siteRole).click();
        await page.waitForSelector('#fa-demo-company', { visible: true });
        assert.equal(await page.$eval('#fa-demo-company', (input) => input.value), '');
        if (next === 'ko') await page.locator('.fa-form-back').click();
      }
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('localized examples separate assignment from approval, preserve referrals and never submit a request', async () => {
    const { page, state } = await newPage(320, 568);
    const params = () => page.$eval('[data-tour-request]', link => Object.fromEntries(new URL(link.href).searchParams));
    const waitForScene = async (index, hash) => {
      await page.waitForSelector('#fa-scenario-' + index + '[aria-current="step"]');
      assert.equal(new URL(page.url()).hash, hash);
    };
    const schedule = '.fa-product-scene[data-scenario="2"]';
    const cooling = '.fa-product-scene[data-scenario="1"]';
    const parking = '.fa-product-scene[data-scenario="0"]';
    try {
      await page.emulateMediaFeatures([{ name: 'prefers-reduced-motion', value: 'reduce' }]);
      await page.goto(origin + '/fire-safety-ai/en/#sample-schedule', { waitUntil: 'load' });
      await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
      await waitForScene(2, '#sample-schedule');
      assert.equal(await page.$eval('#product-demo a[type="application/pdf"]', link => link.hash), '#page=6');
      assert.equal((await params()).utm_content, 'en_schedule');
      await page.locator(schedule + ' .fa-record-assignment button').click();
      assert.match(await page.$eval(schedule + ' [role="status"]', status => status.innerText), /Pending review/);
      await page.focus('#fa-scenario-2');
      await page.keyboard.press('Home');
      await waitForScene(0, '#sample-parking');
      assert.equal((await params()).utm_content, 'en_parking');
      assert.equal(await page.$(parking + ' .fa-record-assignment button'), null);
      await page.keyboard.press('ArrowRight');
      await waitForScene(1, '#sample-cooling');
      assert.equal((await params()).utm_content, 'en_cooling');
      assert.equal(await page.$eval(cooling + ' .fa-record-assignment button', button => button.getAttribute('aria-pressed')), 'false');
      await page.keyboard.press('End');
      await waitForScene(2, '#sample-schedule');
      assert.equal(await page.$eval(schedule + ' .fa-record-assignment button', button => button.getAttribute('aria-pressed')), 'true');
      await page.goto(origin + '/fire-safety-ai/ar/?ref=opendirs#product-demo', { waitUntil: 'load' });
      await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
      assert.equal(await page.$eval('#product-demo a[type="application/pdf"]', link => link.hash), '#page=8');
      await page.focus('#fa-scenario-1');
      await page.keyboard.press('ArrowRight');
      await waitForScene(0, '#sample-parking');
      assert.equal((await params()).utm_source, 'opendirs');
      assert.equal((await params()).topic, 'parking');
      await page.goto(origin + '/fire-safety-ai/ar/?utm_source=opendirs&utm_content=ignore#sample-cooling', { waitUntil: 'load' });
      await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
      await waitForScene(1, '#sample-cooling');
      assert.deepEqual(await params(), {
        utm_source: 'opendirs', utm_medium: 'referral', utm_campaign: 'fire_safety_global',
        utm_content: 'ar', topic: 'cooling',
      });
      await page.focus('#fa-scenario-1');
      await page.keyboard.press('ArrowLeft');
      await waitForScene(2, '#sample-schedule');
      assert.equal((await params()).topic, 'schedule');
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('English demo CTA opens an English form with the same consent and retry contract', async () => {
    const { page, state } = await newPage(320, 568);
    await page.goto(`${origin}/fire-safety-ai/en/#contact`, { waitUntil: 'domcontentloaded' });
    const cta = '#contact .fa-demo-options a.fa-request-link';
    await page.waitForSelector('#fa-demo-dialog fieldset:not(:disabled)');
    assert.equal(await page.$eval(cta, (link) => link.textContent.trim()), 'Open the demo request form');
    assert.equal(await page.$eval('#contact .fa-demo-options a[href^="mailto:"]', (link) => link.textContent.trim()), 'Request a demo by email');

    const target = await checkLocalizedRequest(page, cta, 'en');
    const response = await page.goto(target, { waitUntil: 'domcontentloaded' });
    assert.equal(response.status(), 200);
    const requestUrl = new URL(page.url());
    assert.equal(requestUrl.pathname, '/fire-safety-ai/en/request/');
    assert.deepEqual(Object.fromEntries(requestUrl.searchParams), {
      utm_source: 'international',
      utm_medium: 'referral',
      utm_campaign: 'fire_safety_global',
      utm_content: 'en',
    });
    await page.waitForSelector(siteRole, { visible: true });
    await page.waitForSelector('head meta[name="robots"]');
    assert.equal(await page.$eval('html', (element) => element.lang), 'en');
    assert.deepEqual(await page.$$eval('head meta[name="robots"]', (tags) => tags.map((tag) => tag.content)), ['noindex, follow']);
    assert.equal(await page.$eval('.fa-form-heading h2', (heading) => heading.getBoundingClientRect().bottom < innerHeight), true);
    assert.equal(await page.$eval(siteRole, button => button.textContent.trim()), 'On-site team');
    const values = await fillReview(page, {}, 'Enter your company or organization’s name (up to 120 characters).');
    assert.equal(await page.$eval('.fa-form-submit', (button) => button.textContent.trim()), 'Request a demo');

    const privacy = '#demo-privacy';
    const consent = '#fa-demo-consent';
    const summary = privacy + ' summary';
    await page.waitForSelector(summary, { visible: true });
    assert.equal(await page.$eval(summary, (element) => element.textContent.trim()), 'How we collect and use your personal information');
    assert.equal(await page.$eval(privacy, (notice, checkbox) =>
      Boolean(notice.compareDocumentPosition(document.querySelector(checkbox)) & Node.DOCUMENT_POSITION_FOLLOWING), consent), true);
    assert.equal(await page.$eval(consent, (input) => input.checked), false);
    await page.click(summary);
    await page.waitForSelector(privacy + '[open] dl', { visible: true });
    assert.match(await page.$eval(privacy, (notice) => notice.innerText), /Up to 90 days after we receive your request/);
    assert.equal(await page.$eval(consent, (input) => input.checked), false);

    assert.equal(state.posts.length, 0);

    await page.locator('.fa-form-optional summary').click();
    const inputValues = [
      ['fa-demo-buildingCount', '3'],
      ['fa-demo-interests', 'Review cooling requests and shift handovers.'],
    ];
    for (const [id, value] of inputValues) await setInput(page, id, value);
    await page.click('.fa-form-optional summary');
    assert.equal(await page.$eval('.fa-form-optional', item => item.open), false);
    await submit(page);
    await page.waitForFunction(() => document.activeElement?.id === 'fa-demo-consent');
    assert.deepEqual(await page.$$eval('form [aria-invalid="true"]', (fields) => fields.map((field) => field.id)), ['fa-demo-consent']);
    assert.equal(await page.$eval('#fa-demo-consent-error', (error) => error.textContent), 'To request a demo, check the box to agree to how we collect and use your information.');
    assert.equal(state.posts.length, 0);

    await page.click(consent);
    state.responses.push({ status: 503, body: { code: 'XX000', message: 'Temporary test failure' } });
    await submit(page);
    await waitForPosts(state, 1);
    await page.waitForSelector('.fa-form-submit-error');
    assert.match(await page.$eval('.fa-form-submit-error', (error) => error.textContent), /Your entries are still in the form/);
    assert.equal(await page.$('.fa-form-success'), null);

    for (const [id, value] of inputValues) {
      assert.equal(await page.$eval('#' + id, (input) => input.value), value);
    }
    assert.deepEqual(await page.$$eval('.fa-form-review bdi', items => items.map(item => item.textContent)),
      ['On-site team', values.company, values.name, values.email]);
    assert.equal(await page.$eval(consent, (input) => input.checked), true);
    const { id, ...record } = state.posts[0];
    assert.match(id, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i);
    assert.deepEqual(record, {
      company_name: 'QA Example Building',
      contact_name: 'QA Contact',
      email: 'qa-demo@example.invalid',
      role: 'site',
      building_count: 3,
      interests: 'Review cooling requests and shift handovers.',
      consent_granted: true,
      consent_version: 'fire-safety-demo-v1-2026-11-17',
      source_path: '/fire-safety-ai',
    });

    state.responses.push({ status: 201, body: '' });
    await submit(page);
    await waitForPosts(state, 2);
    await page.waitForSelector('.fa-form-success');
    assert.deepEqual(state.posts[1], state.posts[0]);
    assert.equal(await page.$eval('.fa-form-success h3', (heading) => heading.textContent), 'Thanks, we got your request.');
    await page.close();
  });

  await check('a bilingual maintenance form switches readers and keeps both examples accessible', async () => {
    const { page, state } = await newPage(375, 812);
    try {
      const visit = async selector => {
        await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click(selector)]);
      };
      await page.goto(origin + '/fire-safety-ai/ar/maintenance-request-form/?private=omit#with=en');
      assert.equal(await page.$eval('#second-language', field => field.value), 'en');
      assert.equal(await page.$eval('.intake-second-example', a => a.href), origin + '/fire-safety-ai/en/#product-demo');
      assert.equal(await page.$eval('.intake-swap', a => a.href), origin + '/fire-safety-ai/en/maintenance-request-form/#with=ar');
      await visit('.intake-swap');
      assert.equal(await page.$eval('#second-language', field => field.value), 'ar');
      assert.equal(await page.$eval('.intake-second-example', a => a.dir), 'rtl');
      assert.equal(await page.$eval('.intake-source a', a => a.href), 'https://bigplanner.co.kr/fire-safety-ai/en/maintenance-request-form/#with=ar');
      await visit('.languages a[hreflang="zh-Hant"]');
      assert.equal(await page.$eval('#second-language', field => field.value), 'ar');
      assert.equal(await page.$eval('.intake-second-example', a => a.href), origin + '/fire-safety-ai/ar/#product-demo');
      await page.select('#second-language', '');
      assert.equal(await page.$eval('.intake-swap', a => a.hidden), true);
      assert.equal(await page.$$eval('.languages a', links => links.every(a => !a.hash)), true);
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('translated demo pages distinguish video from the chosen example without forwarding query data', async () => {
    const { page, state } = await newPage(375, 812);
    try {
      const root = origin + '/fire-safety-ai/zh-hant/';
      const open = async selector => {
        await Promise.all([page.waitForNavigation({ waitUntil: 'load' }), page.click(selector)]);
      };
      await page.goto(root + '#sample-schedule');
      await page.waitForSelector('#fa-scenario-2[aria-current="step"]');
      const target = await checkLocalizedRequest(page, '[data-tour-request]', 'zh-Hant', '.fa-product-scene[data-scenario="2"] .fa-scene-link[data-demo-topic="schedule"]');
      await page.goto(target, { waitUntil: 'load' });
      await page.waitForSelector('.fa-request-example');
      assert.equal(await page.$eval('.fa-request-back', a => a.href), root + 'demo-video/');
      assert.ok(await page.$eval(siteRole, button => button.getBoundingClientRect().bottom <= innerHeight));
      assert.equal(await page.$eval('.fa-request-example', a => a.href), root + '#sample-schedule');
      await open('.fa-request-example');
      await page.waitForSelector('#fa-scenario-2[aria-current="step"]');
      for (const [content, hash] of [['ar_parking', '#sample-parking'], ['private_parking', '#product-demo']]) {
        await page.goto(root + 'request/?utm_source=product_demo&utm_content=' + content + '&email=qa%40example.invalid');
        await page.waitForSelector('.fa-request-example');
        assert.equal(await page.$eval('.fa-request-example', a => a.href), root + hash);
      }
      assert.equal(state.posts.length, 0);
    } finally {
      await page.close();
    }
  });

  await check('suggested demo topics require a click and can be edited before sending', async () => {
    const { page, state } = await newPage(375, 812);
    try {
      await page.goto(origin + '/fire-safety-ai/en/request/?utm_source=product_demo&utm_content=en_schedule&price=34345');
      const choice = '.fa-topic-suggestion [data-topic="schedule"]';
      const interests = '#fa-demo-interests';
      await fillReview(page);
      await page.waitForSelector(choice);
      assert.equal(await page.$eval(interests, field => field.value), '');
      assert.equal(await page.$eval('#fa-demo-consent', field => field.checked), false);
      await page.click(choice);
      await page.waitForSelector('.fa-form-optional[open]');
      assert.equal(await page.$eval(interests, field => field.value), 'Weekend work approvals');
      assert.equal(await page.$eval(choice, button => button.disabled), true);
      await setInput(page, 'fa-demo-interests', 'See weekend work requests');
      await page.click('.fa-topic-choices [data-topic="cost"]');
      assert.equal(await page.$eval(interests, field => field.value), 'See weekend work requests\nSetup costs and integrations');
      assert.equal(state.posts.length, 0);
      await page.locator('#fa-demo-consent').click();
      await submit(page);
      await waitForPosts(state, 1);
      assert.equal(state.posts[0].interests, 'See weekend work requests\nSetup costs and integrations');
      await page.waitForSelector('.fa-form-reset');
      await page.click('.fa-form-reset');
      await fillReview(page);
      await page.waitForSelector(choice);
      assert.equal(await page.$eval(interests, field => field.value), '');
      assert.equal(await page.$eval('#fa-demo-consent', field => field.checked), false);
    } finally {
      await page.close();
    }
  });

  await check('Arabic demo CTA opens an RTL form with localized consent, validation and retry', async () => {
    const copy = JSON.parse(await readFile(new URL('../src/components/fireSafetyDemoRequestLocales/ar.json', import.meta.url), 'utf8'));
    const { page, state } = await newPage(320, 568);
    try {
      await page.goto(`${origin}/fire-safety-ai/ar/#contact`, { waitUntil: 'domcontentloaded' });
      const target = await checkLocalizedRequest(page, '#contact .fa-demo-options a.fa-request-link', 'ar');
      const response = await page.goto(target, { waitUntil: 'domcontentloaded' });
      assert.equal(response.status(), 200);
      const requestUrl = new URL(page.url());
      assert.equal(requestUrl.pathname, '/fire-safety-ai/ar/request/');
      assert.deepEqual(Object.fromEntries(requestUrl.searchParams), {
        utm_source: 'international',
        utm_medium: 'referral',
        utm_campaign: 'fire_safety_global',
        utm_content: 'ar',
      });

      await page.waitForSelector(siteRole, { visible: true });
      await page.waitForFunction(() => document.documentElement.lang === 'ar' && document.documentElement.dir === 'rtl');
      assert.deepEqual(await page.$$eval('head meta[name="robots"]', (tags) => tags.map((tag) => tag.content)), ['noindex, follow']);
      assert.ok(await page.$eval(siteRole, button => button.getBoundingClientRect().bottom <= innerHeight));
      assert.deepEqual(await page.$$eval('button[name="role"]', buttons =>
        Object.fromEntries(buttons.map(button => [button.value, button.textContent.trim()]))), copy.form.roles);
      const values = await fillReview(page, { company: 'QA Arabic Locale Building', email: 'qa-ar@example.invalid' }, copy.errors.company);
      assert.equal(await page.$eval('.fa-form-submit', (button) => button.textContent.trim()), copy.form.submit);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);

      const privacy = '#demo-privacy';
      const consent = '#fa-demo-consent';
      const summary = privacy + ' summary';
      await page.waitForSelector(summary, { visible: true });
      assert.equal(await page.$eval(summary, (element) => element.textContent.trim()), copy.form.privacy.title);
      assert.equal(await page.$eval(privacy, (notice, checkbox) =>
        Boolean(notice.compareDocumentPosition(document.querySelector(checkbox)) & Node.DOCUMENT_POSITION_FOLLOWING), consent), true);
      assert.deepEqual(await page.$eval(consent, (input) => [input.checked, input.required]), [false, true]);
      await page.focus(summary);
      await page.keyboard.press('Enter');
      await page.waitForSelector(privacy + '[open] dl', { visible: true });
      const retention = await page.$eval(privacy + ' dl > div:nth-child(4) dd', (element) => element.textContent);
      assert.equal(retention, copy.form.privacy.rows[3][1]);
      assert.match(retention, /90/);
      assert.equal(await page.evaluate(() => document.documentElement.scrollWidth), 320);

      await submit(page);
      await page.waitForSelector('#fa-demo-consent[aria-invalid="true"]:focus');
      assert.equal(await page.$eval('#fa-demo-consent-error', (error) => error.textContent), copy.errors.consent);
      assert.equal(state.posts.length, 0);

      await page.locator(consent).click();
      state.responses.push({ status: 503, body: { code: 'XX000', message: 'Temporary test failure' } });
      await submit(page);
      await waitForPosts(state, 1);
      await page.waitForSelector('.fa-form-submit-error p');
      assert.equal(await page.$eval('.fa-form-submit-error p', (error) => error.textContent), copy.form.failedRequest);
      assert.deepEqual(await page.$$eval('.fa-form-review bdi', items => items.map(item => item.textContent)),
        [copy.form.roles.site, values.company, values.name, values.email]);
      assert.deepEqual(await page.$eval(consent, (input) => [input.checked, input.required]), [true, true]);
      const { id, ...record } = state.posts[0];
      assert.match(id, /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$/i);
      assert.deepEqual(record, {
        company_name: values.company,
        contact_name: values.name,
        email: values.email,
        role: 'site',
        building_count: null,
        interests: '',
        consent_granted: true,
        consent_version: 'fire-safety-demo-v1-2026-11-17',
        source_path: '/fire-safety-ai',
      });

      state.responses.push({ status: 201, body: '' });
      await submit(page);
      await waitForPosts(state, 2);
      await page.waitForSelector('.fa-form-success h3');
      assert.deepEqual(state.posts[1], state.posts[0]);
      assert.equal(await page.$eval('.fa-form-success h3', (heading) => heading.textContent), copy.form.successTitle);
    } finally {
      await page.close();
    }
  });

  await check('desktop, tablet and mobile layouts keep important controls within viewport width', async () => {
    const { page } = desktop;
    await page.bringToFront();
    const layoutIssues = [];
    for (const width of responsiveWidths) {
      await page.setViewport({ width, height: 1000, deviceScaleFactor: 1 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await pause(100);
      const geometry = await page.evaluate(() => {
        const selectors = [
          '.fa-header-inner', '.fa-intro-copy', 'h1', '.fa-intro-actions .fa-button', '.fa-intro-incident',
          '.fa-intro-pin', '.fa-intro-question', '.fa-intro-response',
          '.fa-scroll-story', '.fa-story-toolbar', '.fa-story-nav', '.fa-story-panel', '.fa-story-chapter-copy',
          '.fa-workflow-demo', '.fa-product-scroll', '.fa-product-scene', '.fa-product', '.fa-chat-screen',
          '.fa-admin-screen', '.fa-benefit-panel', '.fa-demo-grid', '#demo-request button',
        ];
        const outside = selectors.flatMap((selector) => [...document.querySelectorAll(selector)].map((element) => {
          const rect = element.getBoundingClientRect();
          return { selector, x: rect.x, right: rect.right, width: rect.width };
        })).filter((rect) => rect.width > 0 && (rect.x < -1 || rect.right > innerWidth + 1));
        const intersection = (first, second) => {
          if (!first || !second) return null;
          const a = first.getBoundingClientRect();
          const b = second.getBoundingClientRect();
          const width = Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left));
          const height = Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top));
          return width > 1 && height > 1 ? { width, height } : null;
        };
        const collisions = [];
        for (const [first, second] of [
          ['.fa-chat-screen', '.fa-admin-screen'], ['.fa-intro-copy', '.fa-intro-incident'],
          ['.fa-intro-question', '.fa-intro-response'], ['.fa-story-chapters', '.fa-story-sticky'],
        ]) {
          const overlap = intersection(document.querySelector(first), document.querySelector(second));
          if (overlap) collisions.push({ pair: `${first} / ${second}`, ...overlap });
        }
        return { viewport: innerWidth, scrollWidth: document.documentElement.scrollWidth, outside, collisions };
      });
      if (geometry.scrollWidth > width + 1 || geometry.outside.length || geometry.collisions.length) layoutIssues.push({ width, ...geometry });
    }
    assert.deepEqual(layoutIssues, [], `Responsive layout issues: ${JSON.stringify(layoutIssues)}`);
  });

  await check('larger typography is applied to body copy, the product demo, form and captions', async () => {
    const { page } = await newPage();
    await navigate(page);
    await openRequest(page);
    await page.locator(siteRole).click();
    await page.waitForSelector('#fa-demo-company', { visible: true });
    const proseSelectors = ['.fa-intro-description', '.fa-story-heading > p:not(.fa-eyebrow)', '.fa-story-chapter-description', '.fa-section-heading > p:not(.fa-eyebrow)', '.fa-benefit-panel li p', '.fa-case-story dd', '.fa-process-list > li > p', '.fa-faq-list details > p', '.fa-demo-intro > p:not(.fa-eyebrow)'];
    const typographyIssues = [];
    for (const width of responsiveWidths) {
      await page.setViewport({ width, height: 1000, deviceScaleFactor: 1 });
      const minimumBody = width <= 760 ? 16 : 18;
      const rules = [
        ...proseSelectors.map((selector) => ({ selector, minimum: minimumBody })),
        { selector: '.fa-intro-question, .fa-intro-response > p', minimum: width <= 760 ? 15 : 16 },
        { selector: '.fa-chat-user p, .fa-chat-bot p', minimum: width <= 760 ? 15 : 16 },
        { selector: '.fa-form-field label', minimum: 14 },
        { selector: '.fa-form-field input', minimum: 16 },
        ...['.fa-product-caption', '.fa-story-disclosure', '.fa-story-source', '.fa-story-floor small'].map(
          (selector) => ({ selector, minimum: 13 }),
        ),
      ];
      const evidence = await page.evaluate((checks) => checks.map(({ selector, minimum }) => {
        const elements = [...document.querySelectorAll(selector)];
        const sizes = elements.map((element) => parseFloat(getComputedStyle(element).fontSize));
        return { selector, minimum, count: elements.length, actualMinimum: Math.min(...sizes) };
      }), rules);
      typographyEvidence.push({ viewport: width, checks: evidence });
      for (const item of evidence) {
        if (!item.count || item.actualMinimum < item.minimum) typographyIssues.push({ width, ...item });
      }
      assert.ok(await page.$eval(openDialog, dialog => {
        const box = dialog.getBoundingClientRect();
        return box.left >= 0 && box.right <= innerWidth && dialog.scrollWidth <= dialog.clientWidth;
      }), `Request dialog overflows at ${width}px`);
    }
    await page.close();
    assert.deepEqual(typographyIssues, [], `Typography issues: ${JSON.stringify(typographyIssues)}`);
  });

  await check('mobile menu, sticky CTA and focused form input remain usable', async () => {
    const { page } = desktop;
    await page.bringToFront();
    await page.setViewport({ width: 375, height: 900, deviceScaleFactor: 1 });
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: 'instant' }));
    const heroCTA = await page.$(heroRequest);
    assert.ok(await heroCTA.isIntersectingViewport({ threshold: 1 }));
    await page.waitForSelector('.fa-mobile-cta', { hidden: true });
    await page.click('.fa-menu-toggle');
    await page.waitForSelector('#fa-mobile-menu');
    assert.equal(await page.$eval('.fa-menu-toggle', (button) => button.getAttribute('aria-expanded')), 'true');
    await page.keyboard.press('Escape');
    await page.waitForSelector('#fa-mobile-menu', { hidden: true });
    assert.equal(await page.evaluate(() => document.activeElement.classList.contains('fa-menu-toggle')), true);
    await page.click('.fa-menu-toggle');
    await openRequest(page, '.fa-mobile-menu button[aria-haspopup="dialog"]');
    await page.waitForSelector('#fa-mobile-menu', { hidden: true });
    await closeRequest(page);
    await page.$eval('#workflow', (section) => section.scrollIntoView({ behavior: 'instant', block: 'start' }));
    const sticky = '.fa-mobile-cta button[aria-haspopup="dialog"]';
    await page.waitForSelector(sticky, { visible: true });
    assert.equal(await heroCTA.isIntersectingViewport(), false);
    assert.equal(await page.$eval('.fa-mobile-cta', (cta) => getComputedStyle(cta).position), 'fixed');
    const scrollBefore = await page.evaluate(() => scrollY);
    await openRequest(page, sticky);
    await page.waitForSelector('.fa-mobile-cta', { hidden: true });
    await page.locator(siteRole).click();
    await page.locator('#fa-demo-company').click();
    const rect = await page.$eval('#fa-demo-company', (input) => {
      const box = input.getBoundingClientRect();
      return { top: box.top, bottom: box.bottom, viewport: innerHeight, focused: input === document.activeElement };
    });
    assert.ok(rect.top >= 64 && rect.bottom < rect.viewport && rect.focused, JSON.stringify(rect));
    await page.locator('.fa-form-back').click();
    await closeRequest(page);
    await page.waitForSelector(sticky, { visible: true });
    assert.equal(await page.evaluate(() => scrollY), scrollBefore);
  });

  await check('screenshots and clean browser error state', async () => {
    const { page } = desktop;
    await page.setViewport({ width: 1440, height: 1000, deviceScaleFactor: 1 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await pause(150);
    await page.screenshot({ path: path.join(outputDirectory, 'desktop.png') });
    await captureComponent(page, '.fa-intro', 'hero.png');
    await page.$eval('.fa-story-chapter[data-step="0"]', (chapter) => chapter.scrollIntoView({ behavior: 'auto', block: 'center' }));
    await page.waitForSelector('.fa-scroll-story[data-step="0"]');
    await captureComponent(page, '.fa-story-sticky > .fa-story-panel', 'story-panel.png');
    await captureProductDemo(page, 'product-demo.png');
    await page.$eval('#demo-request', (section) => section.scrollIntoView({ block: 'start' }));
    await openRequest(page, '#demo-request button[aria-haspopup="dialog"]');
    await pause(150);
    await page.screenshot({ path: path.join(outputDirectory, 'demo-form.png') });
    await closeRequest(page);
    await page.setViewport({ width: 375, height: 1000, deviceScaleFactor: 1 });
    await page.evaluate(() => window.scrollTo(0, 0));
    await pause(150);
    await page.screenshot({ path: path.join(outputDirectory, 'mobile.png') });
    await captureComponent(page, '.fa-intro', 'mobile-hero.png');
    await captureComponent(page, '.fa-story-chapter[data-step="0"]', 'mobile-story.png');
    await page.waitForSelector('.fa-product-scroll[data-layout="natural"]');
    await captureProductDemo(page, 'mobile-product-demo.png');
    await openRequest(page, '#demo-request button[aria-haspopup="dialog"]');
    await pause(150);
    await page.screenshot({ path: path.join(outputDirectory, 'mobile-form.png') });
    await fillValid(page);
    await page.$eval('.fa-form-submit', (button) => button.scrollIntoView({ block: 'center' }));
    await pause(150);
    await page.screenshot({ path: path.join(outputDirectory, 'mobile-form-end.png') });
    await closeRequest(page);
    assert.deepEqual(errors, []);
  });

  await check('first-year quotes stay local, support decimal amounts and distinguish missing fees from zero', async () => {
    const { page } = await newPage(320, 844);
    const url = `${origin}/fire-safety-ai/de/adoption-guide/#compare-costs`;
    await page.goto(url, { waitUntil: 'load' });
    const requests = [];
    page.on('request', request => requests.push(request.method()));
    const gap = '.quote-gap:not([hidden]) bdi';
    await page.type('#quote-setup-1', '0');
    await page.type('#quote-monthly-1', '0');
    await page.type('#quote-setup-2', '11,34');
    assert.equal(await page.$(gap), null);
    await page.type('#quote-monthly-2', '1,001');
    assert.equal(await page.$eval(gap, node => node.textContent), '23,352');
    await page.type('#quote-setup-3', '-1');
    assert.equal(await page.$(gap), null);
    assert.equal(await page.$eval('#quote-setup-3', field => field.getAttribute('aria-invalid')), 'true');
    await page.click('.quote-actions button');
    assert.equal(await page.evaluate(() => [...document.querySelectorAll('.quote-grid input')].every(field => !field.value)), true);
    assert.equal(await page.url(), url);
    assert.deepEqual(requests, []);
    assert.deepEqual(errors, []);
  });

  await check('anonymous visitors see the administrator login before demo records', async () => {
    const { page, state } = await newPage(1440, 1000);
    await page.goto(`${origin}/admin/fire-safety-demos`, { waitUntil: 'domcontentloaded' });
    await page.waitForFunction(() => document.querySelector('h1')?.textContent.includes('관리자 로그인'));
    assert.equal(await page.$('article'), null);
    assert.equal(state.posts.length, 0);
    assert.equal(state.unexpectedApiCalls.some((request) => request.path.endsWith('/fire_safety_demo_requests')), false);
    assert.deepEqual(errors, []);
  });
} finally {
  await browser.close();
}

const failed = results.filter((item) => item.status === 'FAIL');
const report = { passed: results.length - failed.length, failed: failed.length, screenshots: outputDirectory, results, typographyEvidence };
await writeFile(path.join(outputDirectory, 'qa-report.json'), JSON.stringify(report, null, 2));
console.log(JSON.stringify(report, null, 2));
if (failed.length) process.exitCode = 1;
