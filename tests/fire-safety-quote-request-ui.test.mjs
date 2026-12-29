// Local production preview only. Never dispatch email, open print UI, or write to the host clipboard.
import assert from 'node:assert/strict';
import { existsSync, mkdirSync } from 'node:fs';
import puppeteer from 'puppeteer';
import { fireSafetyLanguages, facilitiesEmail, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { readBrief } from '../scripts/fire-safety-global/quote-request.js';

const base = new URL(process.env.FIRE_SAFETY_TEST_URL || 'http://127.0.0.1:4173');
assert.ok(['localhost', '127.0.0.1'].includes(base.hostname) && ['http:', 'https:'].includes(base.protocol));
assert.equal(fireSafetyLanguages.length, 17);
const capture = process.env.CAPTURE_RFQ === '1';
if (capture) mkdirSync('coverage', {recursive:true});
const chrome = 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const browser = await puppeteer.launch({
  executablePath: process.env.CHROME_PATH || (existsSync(chrome) ? chrome : undefined),
  args: ['--disable-background-networking', '--no-sandbox'],
});
const violations = [];
try {
  const page = await browser.newPage();
  page.setDefaultTimeout(12000);
  await page.setBypassServiceWorker(true);
  await page.setRequestInterception(true);
  page.on('pageerror', e => violations.push(e.message));
  page.on('request', req => {
    if (req.method() === 'GET') {
      if (/87321|6254319|８７３２１|٦٢٥٤٣١٩|qa@example\.invalid/i.test(decodeURIComponent(req.url()))) violations.push('Scope left the page');
      const origin = new URL(req.url()).origin;
      if (origin === base.origin) return req.continue();
      // The existing product and demo pages also load fonts, analytics, public
      // images and site settings. Block those reads without relaxing the RFQ.
      if (!req.frame()?.url().includes('/quote-request/') && [
        'https://cdn.jsdelivr.net','https://injrbniytgtubemniaps.supabase.co',
        'https://www.googletagmanager.com','https://images.unsplash.com',
      ].includes(origin)) return req.abort();
    }
    violations.push(req.method() + ' ' + new URL(req.url()).origin);
    return req.abort();
  });
  await page.evaluateOnNewDocument(() => {
    Object.defineProperty(navigator, 'clipboard', {value: {
      writeText: async text => { window.rfqCopied = text; },
    }});
    window.print = () => { window.rfqPrinted = true; };
    const create = URL.createObjectURL.bind(URL);
    URL.createObjectURL = blob => {
      window.rfqFile = blob;
      return create(blob);
    };
    document.addEventListener('click', event => {
      const a = event.target.closest('a[download]');
      if (a) {
        event.preventDefault();
        window.rfqFileName = a.download;
      }
    }, true);
  });
  for (const language of fireSafetyLanguages) {
    const {code, direction = 'ltr', path, adoptionPath} = language;
    const copy = readBrief(code);
    const route = language.quotePath ?? path + 'quote-request/';
    for (const width of [320,1280]) {
      const id = code + ' ' + width;
      await page.setViewport({width, height: 860});
      const url = base.origin + route + '?email=PrivateQA&amount=DiscardQA';
      await page.goto(url, {waitUntil:'load'});
      await page.waitForSelector('#q-copy', {visible:true});
      await page.evaluate(() => document.fonts.ready);
      const doc = await page.evaluate(() => ({
        lang:document.documentElement.lang, dir:document.documentElement.dir,
        canonical:document.querySelector('link[rel=canonical]').href,
        links:[...document.querySelectorAll('header nav a')].map(a => a.pathname),
        compare:document.querySelector('a[href$="#compare-costs"]').href,
        contact:document.querySelector('.contact bdi').textContent,
        email:document.getElementById('q-email').textContent,
        overflow:document.documentElement.scrollWidth - innerWidth,
      }));
      assert.equal(doc.lang,code,id);
      assert.equal(doc.dir,direction,id);
      assert.equal(doc.canonical,siteOrigin + route,id);
      assert.deepEqual(doc.links,fireSafetyLanguages.map(l => l.quotePath ?? l.path+'quote-request/'),id);
      assert.equal(doc.compare,base.origin + adoptionPath + '#compare-costs',id);
      assert.equal(doc.contact,facilitiesEmail,id);
      assert.equal(doc.email,copy.email,id);
      const direct = await page.$eval(code === 'ko' ? '#q-call' : '#q-demo', el => el.href);
      const demo = new URL(await page.$eval('#q-demo', el => el.href));
      assert.equal(demo.origin,base.origin,id);
      assert.equal(demo.pathname,code === 'ko' ? path : language.requestPath,id);
      assert.equal(demo.searchParams.get('topic'),'cost',id);
      assert.equal(demo.hash,code === 'ko' ? '#demo-request' : '',id);
      const target = new URL(direct);
      assert.equal(target.origin,base.origin,id);
      assert.equal(target.pathname,code==='ko'?path:language.requestPath,id);
      assert.equal(target.searchParams.get('utm_source'),'quote_request',id);
      assert.equal(target.searchParams.get('utm_content'),code.toLowerCase(),id);
      assert.ok(!direct.includes('PrivateQA') && !direct.includes('DiscardQA'),id);
      if (code==='ko') assert.equal(target.hash,'#callback-request',id);
      else assert.equal(target.searchParams.get('topic'),'cost',id);
      await page.click('#q-address');
      assert.equal(await page.evaluate(()=>window.rfqCopied),facilitiesEmail,id+' address copy');
      assert.ok(await page.$eval('#q-address-status',el=>el.textContent.length>0),id);
      assert.ok(doc.overflow <= 1, id + ' initial overflow ' + doc.overflow);
      await page.click('header summary');
      assert.ok(await page.$eval('header nav', el => {
        const bounds = el.getBoundingClientRect();
        return bounds.width > 0 && bounds.left >= -1 && bounds.right <= innerWidth+1;
      }),id+' language menu');
      await page.keyboard.press('Escape');
      assert.ok(await page.$eval('header details',el => !el.open), id+' close menu');

      const result = await page.evaluate(async () => {
        const $ = key => document.getElementById('q-'+key);
        const boxes = [...document.querySelectorAll('.editor input[type=checkbox]')];
        const actions = ['copy','save','print','email'];
        const summary = () => [...document.querySelectorAll('#brief dd')].map(el=>el.textContent);
        const links = () => [...document.links].map(a=>a.href);
        const defaults = summary();
        const before = links();
        function numberInputs(sites,monthly) {
          $('sites').value = sites;
          $('monthly').value = monthly;
          $('monthly').dispatchEvent(new Event('input',{bubbles:true}));
        }
        const failures = [];
        for (const [sites,monthly] of [['0','1'],['100000',''],['','10000000'],['1','-1'],['1.2','1'],['1','1e2'],['','12,456']]) {
          numberInputs(sites,monthly);
          if ($('invalid').hidden || !actions.every(k=>$(k).disabled)) failures.push([sites,monthly]);
        }
        const fmt = new Intl.NumberFormat(document.documentElement.lang,{useGrouping:false});
        for (const [sites,monthly,n,m] of [['1','0',1,0],['99999','9999999',99999,9999999],['۱۲','٦٤',12,64]]) {
          numberInputs(sites,monthly);
          if (!$('invalid').hidden || actions.some(k=>$(k).disabled) ||
              summary()[0] !== fmt.format(n) || summary()[1] !== fmt.format(m)) failures.push([sites,monthly]);
        }
        numberInputs('８７３２１','٦٢٥٤٣١٩');
        boxes[1].click();
        const empty = summary()[2];
        boxes[0].click();
        boxes[2].click();
        $('log').selectedIndex = 2;
        $('log').dispatchEvent(new Event('change',{bubbles:true}));
        $('copy').click();
        await Promise.resolve();
        const copied = window.rfqCopied;
        const copiedStatus = $('status').textContent;
        $('save').click();
        const saved = await window.rfqFile.text();
        $('print').click();
        return {
          defaults, empty, failures, summary:summary(), copied, copiedStatus,
          saved:saved.replace(/\r\n/g,'\n'), filename:window.rfqFileName, printed:window.rfqPrinted,
          numbers:[fmt.format(87321),fmt.format(6254319)], before, after:links(),
          overflow:document.documentElement.scrollWidth - innerWidth,
          storage:JSON.stringify([localStorage,sessionStorage]),
        };
      });
      assert.deepEqual(result.defaults,[copy.unknown,copy.unknown,copy.choices[1],copy.unknown],id);
      assert.deepEqual(result.failures,[],id);
      assert.equal(result.empty,copy.unknown,id);
      assert.equal(result.summary[3],copy.systems[1],id);
      assert.deepEqual(result.summary.slice(0,2),result.numbers,id);
      for (const term of [copy.subject,copy.opening,...copy.items,copy.closing,copy.choices[0],copy.choices[2],...result.summary]) {
        assert.ok(result.copied.includes(term),id+' missing from copy '+term);
      }
      assert.ok(!result.copied.includes(copy.choices[1]),id);
      assert.doesNotMatch(result.copied,/PrivateQA|DiscardQA|bigplanner0799@gmail\.com/i,id);
      assert.equal(result.copiedStatus,copy.copied,id);
      assert.equal(result.saved,result.copied,id);
      assert.ok(result.filename.endsWith('.txt') && result.printed,id);
      assert.equal(page.url(),url,id);
      assert.deepEqual(result.after,result.before,id);
      assert.doesNotMatch(result.storage,/87321|6254319|８７３２１|٦٢٥٤٣١٩/,id);
      assert.ok(result.overflow<=1,id+' updated overflow '+result.overflow);
      await page.emulateMediaType('print');
      const printed = await page.evaluate(() => document.body.innerText);
      assert.ok(printed.includes(copy.subject) && result.numbers.every(n=>printed.includes(n)),id);
      assert.doesNotMatch(printed,/PrivateQA|DiscardQA|bigplanner0799@gmail\.com/i,id);
      assert.ok(!printed.includes(copy.email) && !printed.includes(copy.copy),id);
      if (width === 1280) {
        const pdf = Buffer.from(await page.pdf({format:'A4',preferCSSPageSize:true,displayHeaderFooter:false}));
        assert.equal((pdf.toString('latin1').match(/\/Type\s*\/Page\b/g) || []).length,1,id+' single A4 sheet');
      }
      await page.emulateMediaType('screen');

      const reset = await page.evaluate(() => {
        document.getElementById('q-reset').click();
        return {
          values:[...document.querySelectorAll('.counts input')].map(el=>el.value),
          checked:[...document.querySelectorAll('.editor input[type=checkbox]')].map(el=>el.checked),
          log:document.getElementById('q-log').selectedIndex,
          summary:[...document.querySelectorAll('#brief dd')].map(el=>el.textContent),
        };
      });
      assert.deepEqual(reset,{values:['',''],checked:[false,true,false],log:0,summary:result.defaults},id);
      if (capture && ['ko','en','ar'].includes(code)) {
        await page.evaluate(() => { document.activeElement.blur(); window.scrollTo(0,0); });
        await page.screenshot({path:'coverage/rfq-'+code+'-'+width+'.png',fullPage:true});
      }
    }
    // Exercise the published links from the pricing panel and the Gist.
    const params = new URLSearchParams({utm_source:'github_gist',utm_medium:'referral',
      utm_campaign:code==='ko'?'fire_safety_launch':'fire_safety_global',utm_content:'rfq_'+code.toLowerCase()});
    await page.goto(base.origin+path+'?'+params+'&email=PrivateQA#cost-inquiry',{waitUntil:'load'});
    await page.waitForFunction(() => document.querySelector('#cost-inquiry .fa-quote-link')?.href.includes('rfq_'));
    const entry = await page.$eval('.fa-quote-link', a=>a.href);
    assert.equal(entry,base.origin+route+'?'+params,code+' pricing link');
    await page.goto(entry+'&amount=DiscardQA',{waitUntil:'load'});
    const next = new URL(await page.$eval(code === 'ko' ? '#q-call' : '#q-demo', a=>a.href));
    const demo = new URL(await page.$eval('#q-demo', a=>a.href));
    assert.equal(demo.searchParams.toString(),params.toString()+'&topic=cost',code+' demo source');
    if (code!=='ko') params.set('topic','cost');
    assert.equal(next.searchParams.toString(),params.toString(),code+' published source');
    await page.goto(next.href,{waitUntil:'load'});
    if (code === 'ko') {
      await page.waitForSelector('#callback-request[open] #fa-call-phone',{visible:true});
      assert.equal(await page.$eval('#fa-call-phone',e=>e.value),'');
    } else {
      await page.waitForSelector('button[name="role"][value="site"]',{visible:true});
      await page.click('button[name="role"][value="site"]');
      await page.waitForSelector('#fa-demo-company',{visible:true});
      await page.type('#fa-demo-company','QA');
      await page.click('.fa-form-next');
      await page.waitForSelector('#fa-demo-email',{visible:true});
      await page.type('#fa-demo-name','QA');
      await page.type('#fa-demo-email','qa@example.invalid');
      await page.click('.fa-form-next');
      await page.waitForSelector('.fa-topic-suggestion [data-topic="cost"]',{visible:true});
      assert.equal(await page.$eval('#fa-demo-consent',e=>e.checked),false);
      assert.equal(await page.$eval('#fa-demo-interests',e=>e.value),'');
      assert.equal(await page.$eval('#fa-demo-buildingCount',e=>e.value),'');
    }
    assert.ok(!page.url().includes('DiscardQA')&&!page.url().includes('PrivateQA'));
    console.log('PASS',code,'320, 1280, editor, copy, export, print, reset, direct quote links and campaign handoff');
  }
  assert.deepEqual(violations,[]);
} finally {
  await browser.close();
}
