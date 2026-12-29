// Only propagate complete, known public codes. No storage or arbitrary query fields.
export function publishedCampaign(query, openDirsLanguage = '') {
  const languages = 'ko en de fr ja zh-hant ar nb da nl sv fi it he es is pt'.split(' ');
  const language = openDirsLanguage.toLowerCase();
  if (languages.includes(language)) {
    return { utm_source: 'opendirs', utm_medium: 'referral', utm_campaign: 'fire_safety_global', utm_content: language };
  }
  const keys = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
  // ToolsBot sends readers of every translation to one Japanese listing URL.
  // Keep the listing locale fixed, never attach the browser's language list.
  if (query.getAll('utm_source').length === 1 && query.get('utm_source') === 'toolsbot-com' &&
      keys.slice(1).every(key => !query.has(key))) {
    return { utm_source: 'toolsbot-com', utm_medium: 'referral', utm_campaign: 'fire_safety_global', utm_content: 'ja' };
  }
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
        'maintenance_request_form', 'maintenance_request_video', 'workload_example', 'workload_video',
        'blog_header_service', 'blog_header_video', 'blog_header_resources', 'blog_header_guide', 'blog_header_request',
        'blog_integration_pdf', 'blog_integration_demo', 'blog_integration_cost', 'blog_header_pdf', 'blog_quote_pdf']
      : ['blog_language_library', 'blog_pt_library', 'faq_library', 'blog_home_widget', 'blog_start', 'video_watch'];
  } else if (medium === 'referral') {
    const shared = new Map([
      ['github_release', [...codes.flatMap(code => ['maintenance_form_' + code, 'maintenance_bundle_' + code, 'faq_' + code]),
        ...(domestic ? ['pilot_kit_ko', 'pilot_guides_ko', 'pilot_cost_ko'] : ['pilot_kit_en', 'pilot_guides_en', 'pilot_cost_en'])]],
      ['github_gist', [domestic ? 'widget_ko' : 'widget_en', 'widget_library',
        ...codes.flatMap(code => ['widget_library_' + code, 'cooling_' + code, 'cost_' + code, 'faq_' + code, 'rfq_' + code])]],
      ['github', codes], ['quote_request', codes], ['workload_embed', codes],
      ['workload_calculator', [...codes, domestic ? 'ko_site' : 'en_site']],
      ['workload_xlsx', domestic ? ['ko'] : ['en']],
      ['handover_drill', domestic ? ['ko'] : ['en']],
      ['workshop_pdf', domestic ? ['ko'] : ['en', 'zh-hant']],
      ['handover_time', codes],
      ['maintenance_request_form', codes.flatMap(code => [code, code + '_repeat', code + '_repeat_check'])],
      ['site_handover', domestic ? ['ko'] : ['en', 'de', 'ja', 'zh-hant']],
      ['faq_manual_guide', domestic ? ['ko'] : [...codes, 'zh-Hant']],
      ['visitor_parking', domestic ? ['ko'] : ['en', 'de', 'fr', 'ja', 'zh-hant']],
      ['hotel_desk', codes],
      ['after_hours_hvac_guide', domestic ? ['ko'] : ['en']],
      ['maintenance_plan', domestic ? [] : ['da', 'sv']],
      ['handover_template', domestic ? [] : codes],
      ['adoption_guide', [...codes, ...codes.map(code => 'pilot_results_' + code), ...(domestic ? [] : ['zh-Hant'])]],
      // Directory links use the destination campaign. The two Nordic plan
      // examples have their own source for the main request link.
      ['resource_library', [domestic ? 'scorecard_ko' : 'scorecard_en',
        ...codes.filter(code => code !== 'da' && code !== 'sv'),
        ...codes.flatMap(code => ['ko_list_' + code, 'en_list_' + code])]],
      ['shift_samples', domestic ? ['ko'] : ['ja', 'en']],
      ['faq_bundle', domestic ? ['ko'] : [...codes, 'zh-Hant']],
    ]);
    const local = new Map([
      ['linkai', ['ko']], ['aifinder', ['ko']],
      ['newsmeter', ['workload_ko']],
      ['naver_blog', ['quote_mobile', 'weekend_work']], ['facility_community', ['handover_template']],
      ['handoff_checklist', ['ko']], ['handoff_share', ['checklist_share']], ['venturesquare', ['editorial_pitch']],
      ['proptech_forum', ['newsletter_pitch']], ['jarang', ['startup_times']],
      ['facilities_kit', ['kr_ko_video', 'kr_ko_demo']],
    ]);
    const global = new Map([
      ['aiso_tools', ['en']],
      ['opendirs', languages], ['toolsbot-com', ['ja']], ['offline_kit', languages.map(code => 'paired_' + code)],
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
    allowed = [...codes.flatMap(code => ['mp4_' + code, 'integration_' + code]), domestic ? 'scorecard_ko' : 'scorecard_en'];
  }
  if (allowed.includes(content)) return { utm_source: source, utm_medium: medium, utm_campaign: campaign, utm_content: content };
}
