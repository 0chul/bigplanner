import test from 'node:test';
import assert from 'node:assert/strict';
import { faqManuals, renderFaqManualPages } from '../scripts/fire-safety-global/faq-authoring.js';
import { siteOrigin } from '../src/utils/fireSafetyLocales.js';
import { publishedCampaign } from '../public/fire-safety-ai/campaign.js';

test('both FAQ demo links preserve the visitor parking example and published referral', () => {
  const pages = renderFaqManualPages('');
  assert.equal(pages.size, 17);
  for (const { code, faqPath, requestPath } of faqManuals) {
    const html = pages.get(faqPath + 'index.html');
    const links = html.match(/<a\b[^>]*data-guide-demo="parking"[^>]*>/g) ?? [];
    assert.equal(links.length, 2, code);
    const [intro, review] = links.map(link => link.match(/href="([^"]+)"/)[1].replaceAll('&amp;', '&'));
    assert.equal(review, intro, code);
    const url = new URL(review, siteOrigin);
    assert.equal(url.pathname + url.hash, requestPath, code);
    assert.deepEqual(url.searchParams.getAll('topic'), ['parking'], code);
    const campaign = publishedCampaign(url.searchParams);
    assert.equal(campaign?.utm_source, 'faq_manual_guide', code);
    assert.equal(campaign?.utm_content, code.toLowerCase(), code);
  }
});
