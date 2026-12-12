(() => {
  // OpenDirs uses one Japanese destination for its entire multilingual listing.
  // Let visitors decide whether to switch. Keep the original page and share URL.
  const query = new URLSearchParams(location.search);
  const incoming = query.get('ref') === 'opendirs';
  if (!incoming && query.get('utm_source') !== 'opendirs') return;
  const navigation = document.querySelector('[data-product-languages]');
  if (!navigation) return;
  const options = new Map();
  function attribute(link, code) {
    // Send only known campaign values, not the incoming URL or browser settings.
    const url = new URL(link.href);
    if (url.origin !== location.origin) return;
    url.search = new URLSearchParams({
      utm_source: 'opendirs', utm_medium: 'referral',
      utm_campaign: 'fire_safety_global', utm_content: code.toLowerCase(),
    });
    link.href = url.href;
  }
  for (const link of navigation.querySelectorAll('a[hreflang]')) {
    options.set(link.hreflang, link);
    if (!link.hasAttribute('aria-current')) attribute(link, link.hreflang);
  }
  for (const request of document.querySelectorAll('#contact a.button, [data-tour-request]')) {
    attribute(request, document.documentElement.lang);
  }
  if (!incoming) return;
  const labels = {
    ko: '한국어로 보기', en: 'View in English', ja: '日本語で見る', 'zh-Hant': '查看繁體中文',
    de: 'Auf Deutsch ansehen', fr: 'Voir en français', ar: 'عرض بالعربية', he: 'הצגה בעברית',
    es: 'Ver en español', pt: 'Ver em português', it: 'Leggi in italiano', nl: 'Bekijk in het Nederlands',
    nb: 'Vis på norsk', da: 'Vis på dansk', sv: 'Visa på svenska', fi: 'Näytä suomeksi', is: 'Skoða á íslensku',
  };
  const aliases = { zh: 'zh-Hant', no: 'nb', iw: 'he' };
  const preferred = (navigator.languages || [navigator.language])
    .map(tag => tag.split('-')[0].toLowerCase())
    .map(code => options.get(aliases[code] || code))
    .find(Boolean) || options.get('en');
  if (!preferred || preferred.hasAttribute('aria-current') || !labels[preferred.hreflang]) return;
  preferred.textContent = labels[preferred.hreflang];
  preferred.classList.add('preferred-language');
  navigation.prepend(preferred);
})();
