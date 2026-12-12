import { readFileSync } from 'node:fs';
import { fireSafetyHandoverWorksheetPdf } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml as esc, renderPageShare } from './sharing.js';

export const worksheetPath = fireSafetyHandoverWorksheetPdf;

// Link to the appropriate page of the same printable document. Its bookmarks
// provide a fallback when the PDF viewer does not understand page fragments.
const worksheets = {
  ko: [1, '냉방 민원 인수인계 실습지 · 17개 언어'],
  de: [2, 'Übungsblatt zur Übergabe einer Kühlungsstörung in 17 Sprachen'],
  nb: [3, 'Øvingsark for vaktskifte ved kjøleproblemer på 17 språk'],
  fr: [4, 'Fiche d’exercice sur la relève en cas de climatisation insuffisante en 17 langues'],
  is: [5, 'Æfingablað um vaktaskipti vegna ófullnægjandi kælingar á 17 tungumálum'],
  en: [6, 'Cooling request handover worksheet in 17 languages'],
  da: [7, 'Øvelsesark til vagtskifte ved køleproblemer på 17 sprog'],
  ar: [8, 'ورقة تدريب على تسليم بلاغات التبريد بين المناوبات بـ 17 لغة'],
  nl: [9, 'Oefenblad voor de overdracht van een koelprobleem in 17 talen'],
  sv: [10, 'Övningsblad för överlämning av kylärenden på 17 språk'],
  'zh-Hant': [11, '冷氣不足個案交更練習表（17 種語言）'],
  he: [12, 'דף תרגול להעברת פנייה על בעיית קירור בין משמרות ב־17 שפות'],
  fi: [13, 'Harjoituslomake jäähdytysongelman siirrosta seuraavalle vuorolle 17 kielellä'],
  it: [14, 'Scheda pratica per il passaggio di consegne su un problema di raffrescamento in 17 lingue'],
  ja: [15, '冷房不調の申し出を引き継ぐ練習シート（17言語）'],
  es: [16, 'Ficha de práctica para el relevo de turno ante una incidencia de climatización en 17 idiomas'],
  pt: [17, 'Ficha de exercício para a passagem de turno em caso de arrefecimento insuficiente em 17 línguas'],
};

export function worksheetFor(code) {
  const [page, label] = worksheets[code];
  return { path: `${worksheetPath}#page=${page}`, label };
}

export function worksheetLink(code) {
  const { path, label } = worksheetFor(code);
  return `<a class="resource-link" href="${path}" type="application/pdf">${esc(label)} <bdi>(A4 PDF)</bdi></a>`;
}

const examples = [
  ['cooling', 'DEMO-012', 'M12 2v20M3 7l18 10M3 17 21 7M9 4l3 3 3-3M9 20l3-3 3 3M3 11l4-1-1-4M18 18l-1-4 4-1M3 13l4 1-1 4M18 6l-1 4 4 1'],
  ['parking', 'DEMO-011', 'M5 3h14a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2ZM10 17V7h3a3 3 0 1 1 0 6h-3'],
  ['schedule', 'DEMO-013', 'M5 5h14a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2ZM7 3v4M17 3v4M3 10h18M7 15h3M14 15h3'],
];

export function readWalkthrough(code) {
  if (code === 'ko') return {
    title: '민원 처리 예시 체험하기',
    note: '가상 건물의 사례입니다. 실제 민원은 전송되지 않습니다.',
    intro: '입주사의 문의가 다음 근무자도 확인할 수 있는 접수 기록으로 바뀌는 과정을 살펴보세요.',
    tenant: '입주사',
    team: '시설관리팀',
    location: '위치',
    assigned: '담당자 지정',
    cooling: {
      question: '5층 공용 회의실 냉방이 약해요.',
      answer: '5층 공용 회의실의 냉방 불편을 접수했습니다. 담당자가 확인할 수 있도록 내용을 남기겠습니다.',
      summary: '회의실 냉방 불편',
      status: '접수 완료',
      place: '5층 공용 회의실',
      next: '관리자가 접수 기록을 확인하고 회의실을 점검할 담당자를 지정합니다.',
      handoff: '다음 근무자는 같은 접수 기록에서 회의실 위치, 냉방 증상과 담당자를 함께 확인할 수 있습니다.',
    },
  };
  const copy = JSON.parse(readFileSync(new URL(`./walkthrough/${code.toLowerCase()}.json`, import.meta.url), 'utf8'));
  const fields = ['title', 'note', 'intro', 'tenant', 'team', 'location', 'assign', 'assigned'].map(key => copy[key]);
  for (const [id] of examples) {
    fields.push(...['tab', 'question', 'answer', 'summary', 'status', 'place', 'next'].map(key => copy[id]?.[key]));
    if (id !== 'parking') fields.push(copy[id]?.handoff);
  }
  if (fields.some(value => typeof value !== 'string' || !value.trim())) throw new Error(`Missing example text for ${code}`);
  return copy;
}

const shareExample = {
  en: 'Share this example',
  de: 'Dieses Beispiel teilen',
  fr: 'Partager cet exemple',
  ja: 'この事例を共有',
  'zh-Hant': '分享此個案',
  ar: 'مشاركة هذا المثال',
  nb: 'Del dette eksemplet',
  da: 'Del dette eksempel',
  nl: 'Dit voorbeeld delen',
  sv: 'Dela det här exemplet',
  fi: 'Jaa tämä esimerkki',
  it: 'Condividi questo esempio',
  he: 'שיתוף הדוגמה הזו',
  es: 'Compartir este ejemplo',
  is: 'Deila þessu dæmi',
  pt: 'Partilhar este exemplo',
};

export function renderWalkthrough(code, copy, requestUrl, requestLabel, { canonical, share }) {
  const disclosure = renderPageShare(code, copy.title, canonical + '#sample-cooling', share.email,
    { ...share, summary: shareExample[code] });
  const tabs = examples.map(([id, , icon]) => `<button id="tab-${id}" type="button" role="tab" aria-controls="case-${id}" data-example="${id}">
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="${icon}"/></svg>
        ${esc(copy[id].tab)}</button>`).join('\n      ');
  const panels = examples.map(([id, number]) => {
    const item = copy[id];
    return `<article class="tour-case" id="case-${id}">
        <h3 class="tour-fallback">${esc(item.tab)}</h3>
        <div class="tour-chat">
          <div><b>${esc(copy.tenant)}</b><p>${esc(item.question)}</p></div>
          <div><b><bdi dir="ltr">AI</bdi></b><p>${esc(item.answer)}</p></div>
        </div>
        <div class="tour-log">
          <div class="tour-ledger"><strong>${esc(copy.team)}</strong><bdi dir="ltr">${number}</bdi></div>
          <h3>${esc(item.summary)}</h3>
          <dl><dt>${esc(copy.location)}</dt><dd>${esc(item.place)}</dd></dl>
          <div role="status" aria-atomic="true">
            <strong class="tour-state">${esc(item.status)}</strong>
            <p>${esc(item.next)}</p>
            ${id === 'parking' ? '' : `<p hidden>${esc(item.handoff)}</p>`}
          </div>
          ${id === 'parking' ? '' : `<button type="button" class="tour-assign" hidden data-assigned="${esc(copy.assigned)}">${esc(copy.assign)}</button>`}
        </div>
      </article>`;
  }).join('\n      ');
  return `<section class="wrap section tour" id="product-demo" aria-labelledby="tour-title">
      ${examples.map(([id]) => `<span class="tour-anchor" id="sample-${id}"></span>`).join('')}
      <h2 id="tour-title">${esc(copy.title)}</h2>
      <p class="demo-note">${esc(copy.note)}</p>
      ${worksheetLink(code)}
      <div role="tablist" aria-labelledby="tour-title" hidden>
      ${tabs}
      </div>
      ${panels}
      <div class="links">
        <a class="button" data-tour-request href="${requestUrl}">${esc(requestLabel)}</a>
        <div data-tour-share="${esc(canonical)}" hidden>${disclosure}</div>
      </div>
    </section>`;
}
