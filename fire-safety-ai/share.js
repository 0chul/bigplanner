(() => {
  const shareInstalled = Symbol.for('bigplanner.fireSafetyShare');
  if (window[shareInstalled]) return;
  window[shareInstalled] = true;

  // Static guides have no visitor storage. Pass only published campaign codes
  // on local navigation, keeping the reusable share/print addresses clean.
  const query = new URLSearchParams(location.search);
  const openDirsEntry = query.get('ref') === 'opendirs' && document.querySelector('[data-product-languages]');
  function publishedCampaign() {
    const languages = 'ko en de fr ja zh-hant ar nb da nl sv fi it he es is pt'.split(' ');
    const language = document.documentElement.lang.toLowerCase();
    if (openDirsEntry && languages.includes(language)) {
      return { utm_source: 'opendirs', utm_medium: 'referral', utm_campaign: 'fire_safety_global', utm_content: language };
    }
    const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
    if (!keys.every(key => query.getAll(key).length === 1)) return;
    const [source, medium, campaign, content] = keys.map(key => query.get(key));
    const domestic = campaign === 'fire_safety_launch';
    if (!domestic && campaign !== 'fire_safety_global') return;
    const codes = domestic ? ['ko'] : languages.slice(1);
    let allowed = [];
    if (medium === 'organic_social' && source === 'naver_blog') {
      allowed = domestic
        ? ['handover_checklist', 'pilot_checklist', 'blog_home_widget', 'blog_start', 'faq_manual',
          'faq_worksheet_ko', 'faq_article_parking', 'quote_checklist', 'bilingual_form', 'bilingual_handoff',
          'maintenance_request_form', 'maintenance_request_video', 'workload_example', 'workload_video']
        : ['blog_language_library', 'blog_pt_library', 'faq_library'];
    } else if (medium === 'referral') {
      const shared = new Map([
        ['github_release', [...codes.flatMap(code => ['maintenance_form_' + code, 'maintenance_bundle_' + code, 'faq_' + code]),
          ...(domestic ? ['pilot_kit_ko', 'pilot_guides_ko'] : ['pilot_kit_en', 'pilot_guides_en'])]],
        ['github_gist', [domestic ? 'widget_ko' : 'widget_en', 'widget_library',
          ...codes.flatMap(code => ['widget_library_' + code, 'cooling_' + code, 'cost_' + code, 'faq_' + code])]],
        ['github', codes], ['workload_embed', codes],
        ['faq_bundle', domestic ? ['ko'] : [...codes, 'zh-Hant']],
      ]);
      const local = new Map([
        ['naver_blog', ['quote_mobile']], ['facility_community', ['handover_template']],
        ['handoff_share', ['checklist_share']], ['venturesquare', ['editorial_pitch']],
        ['proptech_forum', ['newsletter_pitch']], ['jarang', ['startup_times']],
        ['facilities_kit', ['kr_ko_video', 'kr_ko_demo']],
      ]);
      const global = new Map([
        ['opendirs', languages], ['offline_kit', languages.map(code => 'paired_' + code)],
        ['the_tool_directory', ['en']], ['techtools_launchpad', ['en', 'workload_calculator_en']],
        ['ai_tool_picked', ['fr']], ['chuzoly', ['ja']], ['business_tool_vault', ['chatbot']],
        ['outils_immo', ['fr']], ['omr_reviews', ['de']], ['itreview', ['ja']],
        ['nemitek', ['editorial_tip']], ['persberichten_biz', ['press_release']],
        ['pm_daily', ['shift_handover']], ['founderomni', ['it_handover']], ['freesaaslist', ['es_workload']],
        ...['means_methods_lab', 'ai_for_proptech', 'ai_nav', 'discoverai'].map(name => [name, ['tenant_service_desk']]),
        ...['freenosignup', 'nosignuptools', 'lorik_roo'].map(name => [name, ['workload_calculator_en']]),
        ['facilities_kit', ('ch_de ch_fr ch_it no_nb lu_fr lu_en lu_pt is_is us_en us_es ie_en sg_en dk_da qa_ar ' +
          'nl_nl au_en se_sv hk_zh-hant hk_en at_de de_de be_nl be_fr be_de ca_en ca_fr il_he fi_fi gb_en fr_fr it_it jp_ja es_es pt_pt')
          .split(' ').flatMap(pair => [pair + '_video', pair + '_demo'])],
      ]);
      allowed = shared.get(source) || (domestic ? local : global).get(source) || [];
    } else if (medium === 'rss' && source === 'facilities_feed') {
      allowed = codes.map(code => 'mp4_' + code);
    }
    if (allowed.includes(content)) return { utm_source: source, utm_medium: medium, utm_campaign: campaign, utm_content: content };
  }

  const campaign = publishedCampaign();
  if (campaign) {
    const route = /^\/fire-safety-ai\/(?:(?:en|de|fr|ja|zh-hant|ar|nb|da|nl|sv|fi|it|he|es|is|pt)\/)?(?:(?:request|demo-video|resources|maintenance-request-form|workload-calculator|adoption-guide|faq-manual|after-hours-hvac-request|shift-handover|handoff-checklist)\/)?$/;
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
      if (link.hasAttribute('data-tour-request')) {
        link.dataset.campaignTopic = '';
        const selected = document.querySelector('#product-demo [role="tab"][aria-selected="true"]')?.dataset.example;
        if (['cooling', 'parking', 'schedule'].includes(selected)) next.set('topic', selected);
      } else if (previous === 'adoption_guide') next.set('topic', 'cost');
      else if (previous === 'demo_video') next.set('topic', 'cooling');
      url.search = next;
      link.href = url.href;
    }
    document.querySelectorAll('a[href]').forEach(carry);
    // The second-language example is rebuilt when a visitor changes the pair.
    const second = document.querySelector('.intake-second-example');
    if (second) {
      document.querySelector('#second-language')?.addEventListener('change', () => carry(second));
      window.addEventListener('hashchange', () => carry(second));
    }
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
