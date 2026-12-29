import { publishedCampaign } from './campaign.js';

(() => {
  const shareInstalled = Symbol.for('bigplanner.fireSafetyShare');
  if (window[shareInstalled]) return;
  window[shareInstalled] = true;

  // Pass only published campaign codes
  // on local navigation, keeping the reusable share/print addresses clean.
  const query = new URLSearchParams(location.search);
  const openDirsEntry = query.get('ref') === 'opendirs' && document.querySelector('[data-product-languages]');
  // Published links to the Korean calculator may have no query string. Use
  // fixed codes for the known outlet only. Never copy the referring URL.
  const newsVisit = location.pathname === '/fire-safety-ai/workload-calculator/' &&
    !location.search && document.referrer.startsWith('https://newsmeter.co.kr/');
  const campaign = newsVisit
    ? { utm_source: 'newsmeter', utm_medium: 'referral', utm_campaign: 'fire_safety_launch', utm_content: 'workload_ko' }
    : publishedCampaign(query, openDirsEntry ? document.documentElement.lang : '');
  if (campaign) {
    const route = /^\/fire-safety-ai\/(?:(?:en|de|fr|ja|zh-hant|ar|nb|da|nl|sv|fi|it|he|es|is|pt)\/)?(?:(?:request|demo-video|resources|quote-request|maintenance-request-form|workload-calculator|adoption-guide|faq-manual|after-hours-hvac-request|shift-handover|handoff-checklist)\/)?$/;
    function carry(link) {
      if (!link.href || link.hasAttribute('download') || link.closest('[data-fs-share], .intake-source, .calculator-embedding')) return;
      if (!link.href.startsWith(location.origin + '/fire-safety-ai/')) return;
      const url = new URL(link.href);
      if (url.pathname === location.pathname || !route.test(url.pathname)) return;
      const previous = url.searchParams.get('utm_source');
      const next = new URLSearchParams(campaign);
      // The first OpenDirs link has no UTM values. Its language picker assigns
      // the visitor's selected locale before any subsequent handoff.
      if (openDirsEntry && link.closest('[data-product-languages]')) return;
      if (previous === 'handover_time') {
        // Preserve the exercise while giving the incoming channel credit for the visit.
        next.set('topic', 'cleaning');
      } else if (['parking', 'cooling', 'repeat'].includes(link.dataset.guideDemo)) {
        next.set('topic', link.dataset.guideDemo);
      } else if (link.hasAttribute('data-tour-request')) {
        link.dataset.campaignTopic = '';
        const selected = document.querySelector('#product-demo [role="tab"][aria-selected="true"]')?.dataset.example;
        if (['cooling', 'parking', 'schedule'].includes(selected)) next.set('topic', selected);
      } else if (previous === 'adoption_guide' || link.closest('#integration-review, #busy-days') ||
        (previous === 'quote_request' && link.id === 'q-demo')) next.set('topic', 'cost');
      else if (previous === 'demo_video') next.set('topic', 'cooling');
      else if (link.closest('.intake-repeat')) next.set('topic', 'repeat');
      url.search = next;
      link.href = url.href;
    }
    document.querySelectorAll('a[href]').forEach(carry);
    // The second-language links are rebuilt when a visitor changes the pair.
    const second = document.querySelector('.intake-second-example');
    if (second) {
      const carryPair = () => {
        carry(second);
        document.querySelectorAll('[data-repeat-link], [data-cooling-link], [data-light-link]').forEach(carry);
      };
      document.querySelector('#second-language')?.addEventListener('change', carryPair);
      window.addEventListener('hashchange', carryPair);
    }
  }

  for (const button of document.querySelectorAll(':is(.integration-sample, .intake-contact) :is([data-copy-request], [data-copy-address])')) {
    const intake = button.closest('#intake-cost');
    if (!intake && typeof navigator.clipboard?.writeText !== 'function') continue;
    const panel = intake || button.closest('.integration-sample');
    const sample = panel.querySelector(button.hasAttribute('data-copy-address')
      ? '.integration-address bdi, .intake-contact bdi' : 'blockquote, [data-intake-draft]');
    const status = panel.querySelector('[role="status"]');
    if (!sample || !status) continue;
    button.hidden = false;
    button.addEventListener('click', async () => {
      status.textContent = '';
      try {
        await navigator.clipboard.writeText(sample.textContent);
        status.textContent = button.dataset.done;
      } catch {
        // Include the published example URL when the draft must be copied by hand.
        sample.querySelector('span[hidden]')?.removeAttribute('hidden');
        const range = document.createRange();
        range.selectNodeContents(sample);
        window.getSelection()?.removeAllRanges();
        window.getSelection()?.addRange(range);
      }
    });
  }

  function showSupportedActions(panel) {
    const url = panel.querySelector('[data-fs-share-url]').value;
    const nativeButton = panel.querySelector('[data-fs-share-native]');
    const copyButton = panel.querySelector('[data-fs-share-copy]');
    nativeButton.hidden = typeof navigator.share !== 'function' ||
      (typeof navigator.canShare === 'function' && !navigator.canShare({ url }));
    copyButton.hidden = typeof navigator.clipboard?.writeText !== 'function';
  }

  document.querySelectorAll('[data-fs-share][open]').forEach(showSupportedActions);
  document.addEventListener('toggle', (event) => {
    if (event.target.matches('[data-fs-share][open]')) showSupportedActions(event.target);
  }, true);

  document.addEventListener('click', async (event) => {
    const button = event.target.closest('button[data-fs-share-native], button[data-fs-share-copy]');
    if (!button || button.hidden) return;
    const panel = button.closest('[data-fs-share]');
    const field = panel.querySelector('[data-fs-share-url]');
    const status = panel.querySelector('[data-fs-share-status]');
    status.textContent = '';
    try {
      if (button.hasAttribute('data-fs-share-native')) {
        await navigator.share({ title: document.title, url: field.value });
      } else {
        await navigator.clipboard.writeText(field.value);
        status.textContent = status.dataset.copied;
      }
    } catch (error) {
      if (error?.name === 'AbortError') return;
      status.textContent = status.dataset.manual;
      field.focus();
      field.select();
    }
  });
})();
