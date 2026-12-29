import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  createDemoRequestPayload, createRequestId, DEMO_CONSENT_VERSION, EMPTY_DEMO_FORM,
  prepareDemoRequest, validateDemoForm,
} from '../src/utils/fireSafetyDemo.ts';
import { trackFireSafetyEvent } from '../src/utils/fireSafetyAnalytics.ts';
import { fireSafetyKoreanVideoPath, fireSafetyPath, fireSafetyTranslations, siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { fireSafetyProductStructuredData } from '../src/utils/fireSafetyStructuredData.js';
import { renderIntakeOptions } from '../scripts/fire-safety-global/bilingual-intake.js';
import { maintenanceRequestLanguages } from '../scripts/fire-safety-global/maintenance-intake.js';
import { demoVideo } from '../scripts/fire-safety-global/video.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';
import { directoryEntry, productDirectory, referral, guideLink } from '../src/utils/fireSafetyNavigation.ts';
import { compareHandover } from '../public/fire-safety-ai/handover-time.js';
import { staffingArticle, staffingDownload, staffingFile, staffingJump, staffingSection } from '../scripts/fire-safety-global/maintenance-staffing.js';
import { publicationDate } from '../scripts/fire-safety-global/publication-dates.js';
import { appendDemoTopic, demoTopics, directTopic, isGuideCase, suggestedTopic, topicCopy } from '../src/utils/fireSafetyDemoTopics.ts';

test('Library tags reject unknown labels, duplicates and cross-campaign destinations', () => {
  for (const [campaign, content] of [
    ['launch', 'en'], ['launch', 'ko_list_ja'], ['global', 'en_list_ko'],
    ['global', 'fr_list_fr'], ['global', 'sv'], ['global', 'en_list_PersonalData'],
  ]) {
    const query = new URLSearchParams({utm_source:'resource_library', utm_medium:'referral',
      utm_campaign:'fire_safety_' + campaign, utm_content:content});
    assert.equal(publishedCampaign(query), undefined);
  }
  const tags = new URLSearchParams({utm_source:'resource_library', utm_medium:'referral',
    utm_campaign:'fire_safety_global', utm_content:'ko_list_zh-hant', message:'PrivateQA'});
  assert.equal(publishedCampaign(tags)?.utm_content, 'ko_list_zh-hant');
  assert.doesNotMatch(JSON.stringify(publishedCampaign(tags)), /PrivateQA/);
  tags.append('utm_source', 'resource_library');
  assert.equal(publishedCampaign(tags), undefined);
});

test('Only published hotel locales suggest the room handover example and preserve existing topics', () => {
  for (const code of ['ko', ...fireSafetyTranslations.map(lang => lang.code), 'unpublished']) {
    const tags = new URLSearchParams({utm_source: 'hotel_desk', utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global', utm_content: code.toLowerCase()});
    const source = publishedCampaign(tags)?.utm_source;
    const normal = topicCopy(code);
    const hotel = topicCopy(code, source);
    if (code === 'unpublished') {
      assert.equal(source, undefined);
      assert.deepEqual(hotel, normal);
    } else {
      assert.equal(source, 'hotel_desk');
      assert.notEqual(hotel.cooling, normal.cooling);
      assert.deepEqual({ ...hotel, cooling: normal.cooling }, normal);
    }
    tags.append('utm_source', 'private');
    assert.equal(publishedCampaign(tags), undefined);
    assert.deepEqual(topicCopy(code, 'other'), normal);
  }
});

test('Only the matching visitor parking and hotel cases can combine the guide topic and a price request', () => {
  const parking = new Set(['ko', 'en', 'ja', 'zh-Hant', 'de', 'fr']);
  for (const code of ['ko', ...fireSafetyTranslations.map(lang => lang.code)]) {
    const tags = new URLSearchParams({utm_source: 'visitor_parking', utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
      utm_content: code.toLowerCase(), topic: 'parking', issue: 'PrivateQA'});
    const source = referral('?' + tags, code)?.utm_source;
    const normal = topicCopy(code);
    const copy = topicCopy(code, source);
    assert.equal(isGuideCase(code, 'parking', source), parking.has(code));
    assert.equal(copy.parking !== normal.parking, parking.has(code));
    assert.deepEqual({ ...copy, parking: normal.parking }, normal);
    assert.doesNotMatch(copy.parking, /PrivateQA/);
    assert.equal(isGuideCase(code, 'cooling', 'hotel_desk'), true);
    for (const other of ['hotel_desk', 'faq_manual_guide', 'product_demo', undefined]) {
      assert.equal(isGuideCase(code, 'parking', other), false);
    }
    assert.equal(isGuideCase(code, 'cooling', 'visitor_parking'), false);
    assert.equal(isGuideCase(code, 'repeat', 'hotel_desk'), false);
    tags.append('utm_source', 'visitor_parking');
    assert.equal(isGuideCase(code, 'parking', referral('?' + tags, code)?.utm_source), false);
  }
});

test('HVAC worksheet tags accept only the two public language pairs and fixed local copy', () => {
  for (const code of ['ko', 'en', 'fr', 'ja']) {
    const tags = new URLSearchParams({utm_source: 'after_hours_hvac_guide', utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global', utm_content: code});
    const source = publishedCampaign(tags)?.utm_source;
    const normal = topicCopy(code);
    const next = topicCopy(code, source);
    if (code === 'ko' || code === 'en') {
      assert.equal(source, 'after_hours_hvac_guide');
      assert.match(next.cooling, /냉난방 연장 신청과 고장 접수|after-hours HVAC requests/);
      assert.deepEqual({ ...next, cooling: normal.cooling }, normal);
    } else {
      assert.equal(source, undefined);
      assert.deepEqual(next, normal);
    }
    tags.set('utm_campaign', code === 'ko' ? 'fire_safety_global' : 'fire_safety_launch');
    assert.equal(publishedCampaign(tags), undefined);
  }
});

test('Maintenance plan referrals can suggest the room 5 case only for the two published libraries', () => {
  for (const {code} of [{code:'ko'}, ...fireSafetyTranslations]) {
    const params = new URLSearchParams({utm_source:'maintenance_plan', utm_medium:'referral',
      utm_campaign:'fire_safety_global', utm_content:code.toLowerCase(), topic:'cooling'});
    const source = publishedCampaign(params)?.utm_source;
    const expected = ['da','sv'].includes(code);
    assert.equal(source, expected ? 'maintenance_plan' : undefined);
    assert.equal(/rum 5|lokale 5/.test(topicCopy(code, source).cooling),expected);
    assert.equal(topicCopy(code, source).cost,topicCopy(code).cost);
    params.append('utm_content','sv');
    assert.equal(publishedCampaign(params),undefined);
  }
});

test('product links without tags recognise only the published directory origins and destinations', () => {
  for (const [host, code, source] of [['linkai.kr','ko','linkai'],['www.linkai.kr','ko','linkai'],
    ['aifinder.im','ko','aifinder'],['aisotools.com','en','aiso_tools']]) {
    const path = fireSafetyPath + (code === 'ko' ? '' : 'en/');
    const tags = productDirectory('https://' + host + '/private?email=discard', path);
    assert.deepEqual(tags, {utm_source: source, utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global', utm_content: code});
    assert.deepEqual(publishedCampaign(new URLSearchParams(tags)),tags);
    assert.equal(productDirectory('https://' + host, path + 'request/'), undefined);
    assert.equal(productDirectory('https://' + host + '.invalid', path), undefined);
    assert.equal(productDirectory('https://' + host + '@example.org', path), undefined);
    assert.equal(productDirectory('http://' + host, path), undefined);
  }
  assert.equal(productDirectory('', fireSafetyPath), undefined);
  assert.equal(productDirectory('bad url', fireSafetyPath), undefined);
  assert.equal(productDirectory('https://linkai.kr', fireSafetyPath + 'en/'), undefined);
});

test('OpenDirs language labels follow the explicit destination and ambiguous entries stay untagged', () => {
  const entry = '?ref=opendirs';
  assert.equal(directoryEntry(entry + '&note=discard'), 'opendirs');
  for (const code of ['ko', ...fireSafetyTranslations.map(t => t.code)]) {
    const tags = referral(entry + '&name=discard',code);
    assert.deepEqual(tags,{utm_source:'opendirs',utm_medium:'referral',utm_campaign:'fire_safety_global',utm_content:code.toLowerCase()});
    const manual = '?' + new URLSearchParams(tags);
    assert.equal(directoryEntry(manual),undefined);
    assert.equal(referral(manual, 'fr').utm_content, 'fr');
    assert.doesNotMatch(guideLink(fireSafetyPath, entry + '&name=discard', code), /name|discard/);
  }
  for (const ext of ['ref=x','ref=opendirs','utm_source=toolsbot-com','utm_medium=referral','utm_campaign=x','utm_content=ja']) {
    assert.equal(directoryEntry(entry + '&' + ext),undefined);
    assert.equal(referral(entry + '&' + ext,'en'),undefined);
  }
  assert.equal(referral('?utm_source=opendirs&utm_content=ignore','ar').utm_content, 'ar');
  assert.equal(referral('?utm_source=opendirs&utm_source=private','en'),undefined);
});

test('ToolsBot single source stays attached to its Japanese listing across languages', () => {
  const source = 'utm_source=toolsbot-com';
  const expected = {
    utm_source: 'toolsbot-com', utm_medium: 'referral', utm_campaign: 'fire_safety_global', utm_content: 'ja',
  };
  for (const search of [source, source + '&email=discard&lang=discard', new URLSearchParams(expected)]) {
    assert.deepEqual(publishedCampaign(new URLSearchParams(search)), expected);
  }
  for (const extra of [source, 'utm_medium=referral', 'utm_campaign=unknown', 'utm_content=en']) {
    assert.equal(publishedCampaign(new URLSearchParams(source + '&' + extra)), undefined);
  }
  for (const change of [{utm_source: 'toolsbot'}, {utm_medium: 'email'}, {utm_campaign:'fire_safety_launch'}, {utm_content:'ko'}]) {
    assert.equal(publishedCampaign(new URLSearchParams({...expected, ...change})), undefined);
  }
});

test('calculator links accept their published language and campaign only', () => {
  for (const code of ['ko', ...fireSafetyTranslations.map(({ code }) => code.toLowerCase())]) {
    const valid = { utm_source: 'workload_calculator', utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global', utm_content: code };
    assert.deepEqual(publishedCampaign(new URLSearchParams({ ...valid, topic: 'cost', busyDays: '9' })), valid);
    for (const change of [{ utm_content: '123' }, { utm_content: code === 'ko' ? 'en' : 'ko' }, { utm_medium: 'email' }]) {
      assert.equal(publishedCampaign(new URLSearchParams({ ...valid, ...change })), undefined);
    }
  }
});

test('staffing planner downloads disclose tab languages and only those tabs can refer a demo', () => {
  for (const code of ['ko', ...fireSafetyTranslations.map(item => item.code)]) {
    const localized = code === 'ko' || code === 'en';
    const download = staffingDownload(code);
    assert.ok(download.includes(staffingFile) && download.includes('English / 한국어') && download.includes('download'));
    const tags = { utm_source: 'workload_xlsx', utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global', utm_content: code.toLowerCase() };
    const query = new URLSearchParams({ ...tags, staffHours: '160', unrelated: 'ignore' });
    assert.deepEqual(publishedCampaign(query), localized ? tags : undefined);
    query.append('utm_content', 'ko');
    assert.equal(publishedCampaign(query), undefined);
    const url = siteOrigin + '/fire-safety-ai/' + (code === 'ko' ? '' : code + '/') + 'workload-calculator/';
    const article = staffingArticle(code, url);
    const section = staffingSection(code, '/example?ref=test&lang=' + code);
    assert.equal(Boolean(staffingJump(code)), localized);
    assert.equal(Boolean(section), localized);
    assert.equal(Boolean(article), localized);
    const siteTags = { ...tags, utm_source: 'workload_calculator', utm_content: code.toLowerCase() + '_site' };
    assert.deepEqual(publishedCampaign(new URLSearchParams({ ...siteTags, siteCapacity: '160' })), localized ? siteTags : undefined);
    if (!localized) continue;
    assert.ok(article.body.includes('22.2'));
    assert.equal(article.url, url + '#maintenance-staffing');
    assert.ok(publicationDate(article.url) > publicationDate(url));
    assert.ok(article.body.includes(siteOrigin + staffingFile));
    assert.ok(section.includes('id="maintenance-staffing"') && section.includes('download href="' + staffingFile + '"'));
    assert.ok(section.includes('158') && section.includes('162') && section.includes('ref=test&amp;lang=' + code));
  }
});

test('handover time counts follow-up work, including increases, ties and bad entries', () => {
  assert.deepEqual(compareHandover([80,40,50,60], 324), {current:120, assisted:110, per:-10, month:-3240});
  assert.deepEqual(compareHandover([80,40,50,75], 2), {current:120, assisted:125, per:5, month:10});
  assert.equal(compareHandover([80,40,50,70], 324).per, 0);
  assert.equal(compareHandover([0,0,0,0], 1).month, 0);
  for (const invalid of [NaN, 0.5, -1, Infinity, Number.MAX_SAFE_INTEGER]) {
    assert.equal(compareHandover([80,40,50,invalid], 324), null);
    assert.equal(compareHandover([80,40,50,60], invalid), null);
  }
  assert.equal(compareHandover([1,1,1,1], 0), null);
});

test('handover calculator only suggests localized copy and carries no timings into attribution', () => {
  assert.equal(directTopic('?utm_source=handover_time&topic=repeat'), 'cleaning');
  assert.equal(directTopic('?utm_source=maintenance_request_form&topic=repeat'), 'repeat');
  for (const code of ['ko', ...fireSafetyTranslations.map(item => item.code)]) {
    const tags = {utm_source: 'handover_time', utm_medium: 'referral',
      utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global', utm_content: code.toLowerCase()};
    const query = new URLSearchParams({ ...tags, topic: 'cleaning', cases: '324', seconds: '80' });
    assert.deepEqual(publishedCampaign(query), tags);
    assert.equal(suggestedTopic('?' + query), 'cleaning');
    const topic = topicCopy(code, tags.utm_source).cleaning;
    assert.ok(topic && topic !== topicCopy(code).repeat);
    if (code !== 'ko') assert.notEqual(topic, topicCopy('ko').cleaning);
    assert.equal(topicCopy(code, 'naver_blog').cleaning, topic);
    assert.equal(suggestedTopic('?utm_source=naver_blog&topic=cleaning'), 'cleaning');
    assert.equal(appendDemoTopic('existing', topic).next, 'existing\n' + topic);
    query.set('utm_content', code === 'ko' ? 'en' : 'ko');
    assert.equal(publishedCampaign(query), undefined);
  }
});

test('printed workshop links keep only published language and campaign pairs, without venue details', () => {
  for (const campaign of ['launch', 'global']) {
    for (const lang of ['ko', 'en', 'zh-hant', 'zh-Hant', 'ja']) {
      const tags = { utm_source:'workshop_pdf', utm_medium:'referral',
        utm_campaign:'fire_safety_' + campaign, utm_content:lang };
      const published = campaign === 'launch' ? lang === 'ko' : ['en','zh-hant'].includes(lang);
      for (const topic of lang === 'zh-hant' ? ['cost','cleaning'] : ['cooling']) {
        const query = new URLSearchParams({ ...tags, topic, venue: 'PrivateQA' });
        assert.deepEqual(referral('?' + query, lang), published ? tags : undefined);
        assert.equal(suggestedTopic('?' + query), topic);
        query.append('utm_content', lang);
        assert.equal(publishedCampaign(query), undefined);
      }
    }
  }
});

test('the printed cleaning drill accepts the two published referral links only', () => {
  for (const [campaign,lang] of [['launch','ko'], ['global','en']]) {
    const tags = { utm_source:'handover_drill', utm_medium:'referral',
      utm_campaign:'fire_safety_' + campaign, utm_content:lang };
    const input = new URLSearchParams({ ...tags, task: 'fictional', minutes: '10' });
    assert.deepEqual(publishedCampaign(input), tags);
    input.set('utm_content', 'ja');
    assert.equal(publishedCampaign(input), undefined);
    input.set('utm_content', lang === 'en' ? 'ko' : 'en');
    assert.equal(publishedCampaign(input), undefined);
  }
});

test('Korean handoff and adoption links carry approved attribution on direct visits', () => {
  for (const [directory, source, hashes] of [
    ['handoff-checklist', 'handoff_checklist', ['#demo-request', '#product-demo', '#callback-request']],
    ['adoption-guide', 'adoption_guide', ['#demo-request', '#callback-request', '#cost-inquiry', '#demo-request']],
  ]) {
    const html = readFileSync(new URL('../public/fire-safety-ai/' + directory + '/index.html', import.meta.url), 'utf8');
    const links = [...html.matchAll(/href="(\/fire-safety-ai\/\?[^"]+)"/g)]
      .map(match => new URL(match[1].replaceAll('&amp;', '&'), siteOrigin))
      .filter(link => link.searchParams.get('utm_source') === source);
    assert.deepEqual(links.map(link => link.hash).sort(), hashes.sort());
    const tags = {utm_source:source, utm_medium:'referral', utm_campaign:'fire_safety_launch', utm_content:'ko'};
    for (const {searchParams} of links) {
      searchParams.append('note', 'private');
      assert.deepEqual(publishedCampaign(searchParams), tags);
      searchParams.append('utm_content', 'ko');
      assert.equal(publishedCampaign(searchParams), undefined);
    }
  }
  const invalid = new URLSearchParams({utm_source:'handoff_checklist', utm_medium:'referral',
    utm_campaign:'fire_safety_global', utm_content:'en'});
  assert.equal(publishedCampaign(invalid), undefined);
});

test('pilot worksheet demo preserves its cooling topic and only the published worksheet code', () => {
  for (const code of ['ko', ...fireSafetyTranslations.map(item => item.code)]) {
    const tags = {utm_source:'adoption_guide', utm_medium:'referral',
      utm_campaign:code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global', utm_content:'pilot_results_' + code.toLowerCase()};
    const query = new URLSearchParams({ ...tags, topic:'cooling', cases:'123' });
    assert.deepEqual(publishedCampaign(query), tags);
    assert.equal(suggestedTopic('?' + query), 'cooling');
    query.set('utm_content', code === 'ko' ? 'pilot_results_en' : 'pilot_results_ko');
    assert.equal(publishedCampaign(query), undefined);
  }
});

test('pricing links propagate only known campaign fields', () => {
  for (const [source, campaign, content] of [
    ['github_release', 'launch', 'pilot_cost_ko'], ['github_release', 'global', 'pilot_cost_en'],
    ['adoption_guide', 'launch', 'ko'], ['adoption_guide', 'global', 'zh-Hant'],
  ]) {
    const tags = { utm_source: source, utm_medium: 'referral', utm_campaign: 'fire_safety_' + campaign, utm_content: content };
    assert.deepEqual(publishedCampaign(new URLSearchParams({ ...tags, note: 'private', teamHours: '16' })), tags);
    assert.equal(publishedCampaign(new URLSearchParams({ ...tags, utm_content: 'unknown' })), undefined);
  }
});

test('only published Naver routes pass four campaign fields to local guides', () => {
  for (const [name, medium, contents] of [
    ['launch', 'organic_social', ['blog_integration_pdf', 'blog_integration_demo', 'blog_integration_cost', 'blog_header_pdf', 'blog_quote_pdf']],
    ['launch', 'organic_social', ['blog_header_service', 'blog_header_video', 'blog_header_guide', 'blog_header_resources', 'blog_header_request', 'blog_home_widget', 'blog_start']],
    ['global', 'organic_social', ['blog_home_widget', 'blog_start', 'video_watch', 'blog_language_library']],
    ['launch', 'referral', ['weekend_work', 'quote_mobile']],
  ]) {
    for (const content of contents) {
      const expected = { utm_source: 'naver_blog', utm_medium: medium, utm_campaign: 'fire_safety_' + name, utm_content: content };
      const query = new URLSearchParams({ ...expected, note: 'private', price: '1000', topic: 'parking' });
      assert.deepEqual(publishedCampaign(query), expected);
      query.append('utm_source', 'naver_blog');
      assert.equal(publishedCampaign(query), undefined);
      for (const key of Object.keys(expected)) {
        assert.equal(publishedCampaign(new URLSearchParams({ ...expected, [key]: 'unknown' })), undefined);
      }
    }
  }
});

test('fixed demo suggestions use only known topics, locales and referral patterns', () => {
  for (const language of ['ko', ...fireSafetyTranslations.map(({ code }) => code)]) {
    const labels = topicCopy(language);
    for (const id of demoTopics) {
      assert.ok(labels[id].length);
      if (language !== 'ko') assert.notEqual(labels[id], topicCopy('ko')[id]);
      assert.equal(directTopic('?topic=' + id), id);
      if (id !== 'cost') {
        assert.equal(suggestedTopic('?utm_source=product_demo&utm_content=' + language.toLowerCase() + '_' + id), id);
      }
    }
  }
  assert.equal(suggestedTopic('?utm_source=adoption_guide&price=65500'), 'cost');
  assert.equal(suggestedTopic('?utm_source=demo_video'), 'cooling');
  assert.equal(suggestedTopic('?utm_source=opendirs&topic=schedule&email=private'), 'schedule');
  for (const query of ['?utm_source=product_demo&utm_content=customer_cooling', '?topic=constructor', '?topic=private', '?topic=parking%0Afoo']) {
    assert.equal(suggestedTopic(query), undefined);
  }
});

test('topic insertions are optional, preserve input and never truncate notes', () => {
  const label = topicCopy('en').parking;
  const text = 'Existing note\n';
  assert.deepEqual(appendDemoTopic(text, label), { included: false, next: text + label });
  assert.deepEqual(appendDemoTopic(text + label, label), { included: true, next: text + label });
  const full = 'x'.repeat(1000);
  assert.equal(appendDemoTopic(full, label).next, full);
  assert.equal(appendDemoTopic('x'.repeat(999 - label.length), label).next.length, 1000);
});

test('product metadata localizes content and demo links without assuming software languages or sales terms', () => {
  const korean = { code: 'ko', path: fireSafetyPath, videoPath: fireSafetyKoreanVideoPath };
  for (const language of [korean, ...fireSafetyTranslations]) {
    const url = siteOrigin + language.path;
    const videoMeta = { contentUrl: siteOrigin + demoVideo.content, thumbnailUrl: siteOrigin + demoVideo.thumbnail };
    const graph = JSON.parse(fireSafetyProductStructuredData({
      ...language, url, videoMeta, faqs: [['Question', 'Answer']], steps: [['Step', 'Instructions']],
    }))['@graph'];
    const page = graph.find(item => item['@type'] === 'WebPage');
    const service = graph.find(item => item['@type'] === 'Service');
    const software = graph.find(item => item['@type'] === 'SoftwareApplication');
    const videos = graph.filter(item => item['@type'] === 'VideoObject');
    for (const type of ['WebPage', 'FAQPage', 'HowTo']) {
      assert.equal(graph.find(item => item['@type'] === type).inLanguage, language.code);
    }
    assert.equal(software.inLanguage, undefined);
    assert.equal(service.areaServed, undefined);
    assert.equal(service.offers['@type'], 'Offer');
    assert.ok(service.offers.description);
    for (const key of ['availability', 'price', 'priceCurrency']) {
      assert.equal(service.offers[key], undefined);
    }
    assert.ok(page.significantLink.includes(siteOrigin + language.videoPath));
    assert.equal(page.dateModified, '2026-12-17');
    if (language.code === 'ko') {
      assert.equal(service.offers.url, url + '#demo-request');
      assert.equal(videos.length, 0);
    } else {
      assert.equal(service.offers.url, siteOrigin + language.requestPath);
      assert.equal(videos.length, 1);
      assert.equal(videos[0].contentUrl, videoMeta.contentUrl);
      assert.equal(videos[0].inLanguage, 'ko');
      assert.deepEqual(videos[0].caption, {
        '@type': 'MediaObject', contentUrl: url + 'demo.vtt', encodingFormat: 'text/vtt', inLanguage: language.code,
      });
    }
  }
});

test('print and share URLs use a fixed public form and one supported second language', () => {
  const canonical = 'https://bigplanner.co.kr/fire-safety-ai/ar/maintenance-request-form/';
  const { data, picker } = renderIntakeOptions('ar', canonical, maintenanceRequestLanguages,
    code => ({ title: code, fields: [['Location', 'Unpublished example']] }));
  const variants = JSON.parse(data.slice(data.indexOf('>') + 1, data.lastIndexOf('<')));
  assert.equal(Object.keys(variants).length, 17);
  assert.equal(variants[''].url, canonical);
  assert.equal(variants[''].dir, 'rtl');
  assert.equal(variants['zh-hant'].url, canonical + '#with=zh-hant');
  assert.equal(variants.en.dir, 'ltr');
  assert.equal(variants.he.dir, 'rtl');
  assert.ok(!variants.ar && !picker.includes('value="ar"'));
  assert.ok(!data.includes('Unpublished example'));
  for (const item of Object.values(variants)) assert.match(item.image, /^data:image\/gif;base64,/);
});

const validApplication = {
  ...EMPTY_DEMO_FORM,
  company: '  예시 관리회사  ',
  name: '  신청 담당자  ',
  email: ' DEMO@EXAMPLE.INVALID ',
  role: 'head-office',
  consent: true,
};

test('older browsers validate roles and retry unchanged requests with the same secure UUID', () => {
  const originalCrypto = Object.getOwnPropertyDescriptor(globalThis, 'crypto');
  const originalHasOwn = Object.getOwnPropertyDescriptor(Object, 'hasOwn');
  let draws = 0;
  try {
    Object.defineProperty(globalThis, 'crypto', { configurable: true, value: {
      getRandomValues(bytes) {
        assert.ok(bytes instanceof Uint8Array);
        assert.equal(bytes.length, 16);
        return bytes.fill(draws++ === 0 ? 0xff : 0);
      },
    } });
    delete Object.hasOwn;
    assert.ok(validateDemoForm({ ...validApplication, role: 'constructor' }).role);
    const first = prepareDemoRequest(validApplication);
    assert.equal(first.id, 'ffffffff-ffff-4fff-bfff-ffffffffffff');
    const retry = prepareDemoRequest({ ...validApplication, email: 'demo@example.invalid' }, first);
    assert.equal(retry.id, first.id);
    assert.equal(draws, 1);
    const edited = prepareDemoRequest({ ...validApplication, role: 'site' }, retry);
    assert.equal(edited.id, '00000000-0000-4000-8000-000000000000');
    assert.equal(draws, 2);
    assert.throws(() => prepareDemoRequest(EMPTY_DEMO_FORM, edited), /Invalid demo application/);
    globalThis.crypto.randomUUID = () => first.id;
    assert.equal(createRequestId(), first.id);
    assert.equal(draws, 2);
  } finally {
    if (originalHasOwn) Object.defineProperty(Object, 'hasOwn', originalHasOwn);
    if (originalCrypto) Object.defineProperty(globalThis, 'crypto', originalCrypto);
    else delete globalThis.crypto;
  }
});

test('requires a real company, contact, email, role and explicit consent', () => {
  assert.deepEqual(Object.keys(validateDemoForm(EMPTY_DEMO_FORM)).sort(), ['company', 'consent', 'email', 'name', 'role']);
  assert.ok(validateDemoForm({ ...validApplication, company: ' \t ' }).company);
  assert.ok(validateDemoForm({ ...validApplication, name: '\n' }).name);
  assert.ok(validateDemoForm({ ...validApplication, email: 'broken@address' }).email);
  for (const email of ['visitor@example.invalid?bcc=copy%40attacker.invalid', 'a@example.invalid#fragment', 'a@-domain.invalid', 'a\0@example.invalid']) {
    assert.ok(validateDemoForm({ ...validApplication, email }).email, email);
  }
  assert.ok(validateDemoForm({ ...validApplication, consent: false }).consent);
  assert.ok(validateDemoForm({ ...validApplication, role: 'constructor' }).role);
  assert.ok(validateDemoForm({ ...validApplication, role: 'admin' }).role);
});

test('accepts optional fields empty and every supported buyer role', () => {
  for (const role of ['head-office', 'site', 'other']) {
    assert.deepEqual(validateDemoForm({ ...validApplication, role }), {});
  }
  assert.equal(createDemoRequestPayload(validApplication, 'test-id').building_count, null);
});

test('rejects fractional, negative, zero, nonnumeric and oversized building counts', () => {
  for (const buildingCount of ['1.5', '-1', '0', '1e3', '100001', 'hello']) {
    assert.ok(validateDemoForm({ ...validApplication, buildingCount }).buildingCount, buildingCount);
  }
  for (const buildingCount of ['1', '100000', ' 3 ']) {
    assert.deepEqual(validateDemoForm({ ...validApplication, buildingCount }), {});
  }
});

test('enforces text limits and rejects control characters', () => {
  for (const [key, value] of [['company', 'x'.repeat(121)], ['name', 'x'.repeat(81)], ['interests', 'x'.repeat(1001)], ['company', 'name\nother'], ['name', 'x\0'], ['interests', 'x\0']]) {
    assert.ok(validateDemoForm({ ...validApplication, [key]: value })[key], key);
  }
  assert.throws(() => createDemoRequestPayload(EMPTY_DEMO_FORM, 'test-id'));
});

test('normalizes applicant fields and never supplies server-controlled columns', () => {
  const payload = createDemoRequestPayload({ ...validApplication, buildingCount: '3', interests: '  냉난방 접수\n주차 안내  ' }, 'stable-request-id');
  assert.deepEqual(payload, {
    id: 'stable-request-id', company_name: '예시 관리회사', contact_name: '신청 담당자',
    email: 'demo@example.invalid', role: 'head-office', building_count: 3,
    interests: '냉난방 접수\n주차 안내', consent_granted: true,
    consent_version: DEMO_CONSENT_VERSION, source_path: '/fire-safety-ai',
  });
  for (const column of ['created_at', 'expires_at', 'status', 'admin_note']) {
    assert.equal(Object.hasOwn(payload, column), false);
  }
});

test('analytics omits personal form fields and failures never break an application', () => {
  const events = [];
  globalThis.window = { gtag: (...args) => events.push(args) };
  trackFireSafetyEvent('demo_request_success', { role: 'site', email: 'private@example.invalid', company: 'private-company' });
  assert.deepEqual(events, [['event', 'fire_safety_demo_request_success', { role: 'site', page_path: '/fire-safety-ai' }]]);
  globalThis.window.location = { pathname: '/fire-safety-ai/en/request/', search: '?email=private@example.invalid' };
  trackFireSafetyEvent('demo_request_success', { role: 'site', email: 'private@example.invalid' });
  assert.deepEqual(events[1], ['event', 'fire_safety_demo_request_success', { role: 'site', page_path: '/fire-safety-ai/en/request' }]);
  globalThis.window = { gtag: () => { throw new Error('Analytics blocked'); } };
  assert.doesNotThrow(() => trackFireSafetyEvent('demo_cta_click', { source: 'hero' }));
  delete globalThis.window;
  assert.doesNotThrow(() => trackFireSafetyEvent('landing_view'));
});
