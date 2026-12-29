import { escapeHtml as esc } from './sharing.js';

// Keep the calculator usable without scripts. Only the Korean desk accepts
// domestic callback numbers. Each other locale has its own quote worksheet.
const labels = {
  ko: ['문의가 몰리는 날 비교', 'AI 시연 신청', '전화 상담 신청'],
  en: ['Compare busy days', 'Request an AI demo', 'Quote worksheet'],
  de: ['Spitzentage vergleichen', 'KI-Demo anfragen', 'Angebotsvorlage'],
  fr: ['Comparer les jours de pointe', 'Demander une démo IA', 'Modèle de demande de devis'],
  ja: ['繁忙日と比較', 'AIデモを申し込む', '見積依頼書'],
  'zh-Hant': ['比較繁忙日', '預約 AI 示範', '報價申請表'],
  ar: ['مقارنة أيام الذروة', 'طلب عرض للذكاء الاصطناعي', 'نموذج طلب عرض سعر'],
  nb: ['Sammenlign travle dager', 'Be om en KI-demo', 'Mal for prisforespørsel'],
  da: ['Sammenlign travle dage', 'Bestil en AI-demo', 'Skabelon til tilbudsforespørgsel'],
  nl: ['Vergelijk drukke dagen', 'Vraag een AI-demo aan', 'Model voor offerteaanvraag'],
  sv: ['Jämför dagar med hög belastning', 'Boka en AI-demo', 'Mall för offertförfrågan'],
  fi: ['Vertaa ruuhkapäiviä', 'Pyydä tekoälyn esittely', 'Tarjouspyyntöpohja'],
  it: ['Confronta i giorni di punta', 'Richiedi una demo IA', 'Modello di richiesta preventivo'],
  he: ['השוואת ימי עומס', 'בקשת הדגמה של כלי הבינה המלאכותית', 'טופס בקשת הצעת מחיר'],
  es: ['Comparar días de alta demanda', 'Solicitar una demo de IA', 'Modelo de solicitud de presupuesto'],
  is: ['Bera saman álagsdaga', 'Óska eftir kynningu á gervigreind', 'Sniðmát fyrir tilboðsbeiðni'],
  pt: ['Comparar dias de maior procura', 'Pedir uma demonstração de IA', 'Modelo de pedido de orçamento'],
};

export function workloadActions({code, path, quotePath}, requestUrl, query) {
  const [compare, demo, contact] = labels[code];
  const contactUrl = code === 'ko' ? path + '?' + query + '#callback-request' : quotePath + '?' + query;
  return `<div class="calculator-quick">
          <a data-quick="compare" href="#busy-days">${esc(compare)} <span aria-hidden="true">↓</span></a>
          <a data-quick="demo" class="button" href="${esc(requestUrl)}">${esc(demo)}</a>
          <a data-quick="contact" href="${esc(contactUrl)}">${esc(contact)}</a>
        </div>`;
}
