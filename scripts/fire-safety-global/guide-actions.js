import { escapeHtml as esc } from './sharing.js';
import { readBrief } from './quote-request.js';

// A self-guided example and a live demo are separate actions. The example
// matches the worked case in the worksheet. It never contains worksheet data.
const labels = {
  ko: ['방문 주차 AI 응답 보기', '냉방 민원 AI 접수 보기'],
  en: ['See how AI answers a parking question', 'See how AI logs a cooling issue'],
  de: ['KI-Antwort zum Besucherparken ansehen', 'Kühlungsstörung mit KI erfassen – Beispiel'],
  fr: ['Voir la réponse de l’IA sur le stationnement', 'Voir comment l’IA enregistre un problème de climatisation'],
  ja: ['来訪者の駐車案内をAIで試す', '冷房の不具合をAIで受け付ける例を見る'],
  'zh-Hant': ['查看 AI 如何解答訪客泊車問題', '查看 AI 如何記錄冷氣報修'],
  ar: ['مثال لردّ الذكاء الاصطناعي على سؤال عن مواقف الزوّار', 'مثال لتسجيل بلاغ عن ضعف التبريد بالذكاء الاصطناعي'],
  nb: ['Se KI-svaret om gjesteparkering', 'Se hvordan KI registrerer svak kjøling'],
  da: ['Se AI-svaret om gæsteparkering', 'Se, hvordan AI registrerer svag køling'],
  nl: ['Bekijk het AI-antwoord over bezoekersparkeren', 'Bekijk hoe AI een koelprobleem registreert'],
  sv: ['Se AI-svaret om besöksparkering', 'Se hur AI registrerar ett kylproblem'],
  fi: ['Katso tekoälyn vastaus vieraspysäköinnistä', 'Katso, miten tekoäly kirjaa jäähdytysongelman'],
  it: ['Vedi la risposta dell’IA sul parcheggio visitatori', 'Vedi come l’IA registra un guasto al climatizzatore'],
  he: ['דוגמה למענה של בינה מלאכותית על חניית אורחים', 'דוגמה לרישום תקלת מיזוג בעזרת בינה מלאכותית'],
  es: ['Ver la respuesta de la IA sobre el aparcamiento de visitas', 'Ver cómo registra la IA un problema de climatización'],
  is: ['Sjá svar gervigreindar um gestastæði', 'Sjá hvernig gervigreind skráir ófullnægjandi kælingu'],
  pt: ['Ver a resposta da IA sobre estacionamento de visitantes', 'Ver como a IA regista uma falha de climatização'],
};

export const guideActionStyles = `
  .guide-actions { display: flex; flex-wrap: wrap; align-items: baseline; gap: .2rem 1.35rem; margin-block-start: .85rem; border-block-start: 1px solid var(--rule); padding-block-start: .5rem; }
  .guide-actions a { display: inline-flex; align-items: center; min-height: 2.75rem; max-width: 100%; font-size: .96rem; line-height: 1.45; font-weight: 650; color: var(--green); overflow-wrap: anywhere; }
  .guide-actions a[data-guide-case] { font-weight: 500; }
  @media (max-width: 33rem) {
    .guide-actions:lang(ko) a[data-guide-case] { flex-basis: 100%; }
  }
  @media print { .guide-actions { display: none; } }
`;

export function guideLinks({ code, path, requestPath }, source) {
  const parking = source === 'faq_manual_guide' || source === 'visitor_parking';
  const topic = parking ? 'parking' : 'cooling';
  const campaign = code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global';
  const tags = new URLSearchParams({
    utm_source: source, utm_medium: 'referral', utm_campaign: campaign, utm_content: code.toLowerCase(),
  });
  const sample = path + '?' + tags + '#sample-' + topic;
  const demo = (code === 'ko' ? path : requestPath) + '?' + tags + '&topic=' + topic + (code === 'ko' ? '#demo-request' : '');
  const call = code === 'ko' ? path + '?' + tags + '#callback-request' : '';
  return { sample, demo, call, topic };
}

export function guideActions(language, source, requestLabel) {
  const { sample, demo, call, topic } = guideLinks(language, source);
  const callback = call ? `<a href="${esc(call)}">전화 상담 요청</a>` : '';
  const quote = ['faq_manual_guide', 'handover_template', 'maintenance_request_form'].includes(source)
    ? `<a data-guide-quote href="${esc(language.quotePath)}">${esc(readBrief(language.code).open)}</a>`
    : '';
  return `<div class="guide-actions">
          <a data-guide-case href="${esc(sample)}">${esc(labels[language.code][topic === 'parking' ? 0 : 1])}</a>
          <a data-guide-demo="${topic}" href="${esc(demo)}">${esc(requestLabel)}</a>
          ${callback}${quote}
        </div>`;
}
