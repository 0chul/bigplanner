import { siteOrigin, fireSafetyPath } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml } from './sharing.js';

// The video is in Korean. The translated text describes the available subtitles.
const labels = {
  'ko': ['냉방 민원, 다음 근무자에게 어떻게 넘길까?', '한국어 자막', '무료 실무 양식'],
  'en': ['From a cooling request to shift handover', 'English subtitles', 'Free templates'],
  'de': ['Von der Kühlstörung zur Schichtübergabe', 'Deutsche Untertitel', 'Kostenlose Vorlagen'],
  'fr': ['Climatisation trop faible, comment passer le relais ?', 'Sous-titres français', 'Modèles gratuits'],
  'ja': ['冷房の相談を次のシフトへ引き継ぐ', '日本語字幕', '無料テンプレート'],
  'zh-Hant': ['冷氣不足，如何交更跟進？', '繁體中文字幕', '免費表格'],
  'ar': ['من بلاغ ضعف التبريد إلى تسليم المناوبة', 'ترجمة عربية', 'نماذج مجانية'],
  'nb': ['Fra melding om dårlig kjøling til vaktskifte', 'Norske undertekster', 'Gratis maler'],
  'da': ['Fra melding om svag køling til vagtskifte', 'Danske undertekster', 'Gratis skabeloner'],
  'nl': ['Een koelprobleem overdragen aan de volgende dienst', 'Nederlandse ondertiteling', 'Gratis sjablonen'],
  'sv': ['Från felanmälan om kyla till skiftöverlämning', 'Svensk textning', 'Gratis mallar'],
  'fi': ['Jäähdytysongelma vuoronvaihdossa', 'Suomenkielinen tekstitys', 'Maksuttomat pohjat'],
  'it': ['Dal problema di raffrescamento al cambio turno', 'Sottotitoli in italiano', 'Modelli gratuiti'],
  'he': ['מתקלה במיזוג ועד להעברת המשמרת', 'כתוביות בעברית', 'טפסים להורדה בחינם'],
  'es': ['De un aviso de climatización al relevo de turno', 'Subtítulos en español', 'Plantillas gratuitas'],
  'is': ['Frá tilkynningu um lélega kælingu til vaktaskipta', 'Íslenskur skjátexti', 'Ókeypis sniðmát'],
  'pt': ['Da falha de climatização à passagem de turno', 'Legendas em português', 'Modelos gratuitos'],
};

export function previewCopy(kind, code, title) {
  const [video, captions, templates] = labels[code];
  if (kind === 'video') return { headline: video, note: captions, alt: [video, '0:27', captions].join(' · ') };
  if (kind === 'library') return { headline: title, note: templates, alt: [title, templates, 'PDF / XLSX'].join(' · ') };
  const headline = ({ ja: 'ビル管理のテナント対応を支援するAI', 'zh-Hant': '物業管理 AI 助手　查詢、維修與交更' })[code] ?? title;
  return { headline, alt: headline };
}

export function previewPath(kind, code) {
  return fireSafetyPath + 'previews/' + kind + '-' + code.toLowerCase() + '.jpg';
}

export function previewTags(kind, code, title) {
  const image = siteOrigin + previewPath(kind, code);
  const alt = escapeHtml(previewCopy(kind, code, title).alt);
  return `<meta property="og:image" content="${image}">
  <meta property="og:image:type" content="image/jpeg">
  <meta property="og:image:width" content="1200">
  <meta property="og:image:height" content="630">
  <meta property="og:image:alt" content="${alt}">
  <meta name="twitter:card" content="summary_large_image">
  <meta name="twitter:image" content="${image}">
  <meta name="twitter:image:alt" content="${alt}">`;
}
