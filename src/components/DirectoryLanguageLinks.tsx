import { ArrowRight, Globe2 } from 'lucide-react';
import { fireSafetyLanguages } from '../utils/fireSafetyLocales.js';
import { directoryEntry, guideLink } from '../utils/fireSafetyNavigation';
import { trackFireSafetyEvent } from '../utils/fireSafetyAnalytics';

export const directoryLabels: Record<string, [string, string]> = {
  ja: ['日本語で見る', '導入費用を問い合わせる'],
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

export default function DirectoryLanguageLinks({ search }: { search: string }) {
  const source = directoryEntry(search);
  if (!source) return null;
  const primary = navigator.language.toLowerCase().split('-')[0];
  if (primary === 'ja') return null;
  const locale = primary === 'zh' ? 'zh-Hant' : primary === 'no' ? 'nb' : primary;
  const selected = fireSafetyLanguages.find(item => item.code === locale)
    ?? fireSafetyLanguages.find(item => item.code === 'en')!;
  const [intro, pricing] = directoryLabels[selected.code];
  const url = guideLink(selected.path, search, selected.code);
  return (
    <div className="fa-directory-language" lang={selected.code} dir={selected.direction ?? 'ltr'} translate="no">
      <div className="fa-container">
        <a href={url} hrefLang={selected.code}
          onClick={() => trackFireSafetyEvent('directory_language_click', {source: source + '_product'})}>
          <Globe2 size={17} aria-hidden="true" />{intro}
        </a>
        <a href={url + '#cost-inquiry'} hrefLang={selected.code}
          onClick={() => trackFireSafetyEvent('directory_language_click', {source: source + '_pricing'})}>
          {pricing}<ArrowRight size={16} aria-hidden="true" />
        </a>
      </div>
    </div>
  );
}
