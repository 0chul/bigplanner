import { ArrowRight, Globe2 } from 'lucide-react';
import { fireSafetyLanguages } from '../utils/fireSafetyLocales.js';
import { referral } from '../utils/fireSafetyNavigation';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';

const labels: Record<string, [string, string]> = {
  ko: ['한국어로 보기', '도입 비용 문의'],
  en: ['View in English', 'Ask about pricing'],
  de: ['Auf Deutsch ansehen', 'Preise anfragen'],
  fr: ['Voir en français', 'Demander les tarifs'],
  'zh-Hant': ['查看繁體中文介紹', '洽詢導入費用'],
  ar: ['عرض بالعربية', 'الاستفسار عن الأسعار'],
  nb: ['Vis på norsk', 'Spør om pris'],
  da: ['Vis på dansk', 'Spørg om pris'],
  nl: ['Bekijk in het Nederlands', 'Vraag naar de prijs'],
  sv: ['Visa på svenska', 'Fråga om pris'],
  fi: ['Näytä suomeksi', 'Kysy hintaa'],
  it: ['Leggi in italiano', 'Chiedi un preventivo'],
  he: ['הצגה בעברית', 'בירור עלויות'],
  es: ['Ver en español', 'Consultar precios'],
  is: ['Skoða á íslensku', 'Spyrja um verð'],
  pt: ['Ver em português', 'Pedir orçamento'],
};

// Only the unmodified directory entry has a single source tag. A manual switch
// back to Japanese carries the complete campaign and must respect that choice.
export default function DirectoryLanguageLinks({ search }: { search: string }) {
  const campaign = referral(search, 'ja');
  if (campaign?.utm_source !== 'toolsbot-com' || new URLSearchParams(search).has('utm_medium')) return null;
  const primary = navigator.language.toLowerCase().split('-')[0];
  if (primary === 'ja') return null;
  const locale = primary === 'zh' ? 'zh-Hant' : primary === 'no' ? 'nb' : primary;
  const selected = fireSafetyLanguages.find(item => item.code === locale)
    ?? fireSafetyLanguages.find(item => item.code === 'en')!;
  const [intro, pricing] = labels[selected.code];
  const url = selected.path + '?' + new URLSearchParams(campaign);
  return (
    <div className="fa-directory-language" lang={selected.code} dir={selected.direction ?? 'ltr'}>
      <div className="fa-container">
        <a href={url} hrefLang={selected.code}
          onClick={() => trackFireSafetyEvent('directory_language_click', {source: 'toolsbot_product'})}>
          <Globe2 size={17} aria-hidden="true" />{intro}
        </a>
        <a href={url + '#cost-inquiry'} hrefLang={selected.code}
          onClick={() => trackFireSafetyEvent('directory_language_click', {source: 'toolsbot_pricing'})}>
          {pricing}<ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
