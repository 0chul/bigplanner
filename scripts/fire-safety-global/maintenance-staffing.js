import { siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml as esc } from './sharing.js';

export const staffingFile = '/fire-safety-ai/facility-maintenance-staffing.xlsx';

// The workbook has two independent tabs. Show the available languages before a download.
const labels = {
  ko: '시설관리 인력·업무량 계산표',
  en: 'Facility maintenance staffing calculator',
  de: 'Personalbedarf für die Gebäudewartung',
  fr: 'Besoin en personnel de maintenance',
  ja: '設備管理の業務量・必要人員計算シート',
  'zh-Hant': '設施維護人力與工時計算表',
  ar: 'حساب ساعات العمل واحتياجات فريق الصيانة',
  nb: 'Bemanningsbehov for bygningsdrift',
  da: 'Bemandingsbehov til bygningsdrift',
  nl: 'Personeelsbehoefte voor gebouwonderhoud',
  sv: 'Bemanningsbehov för fastighetsunderhåll',
  fi: 'Kiinteistönhuollon henkilöstötarve',
  it: 'Calcolo del fabbisogno di personale per la manutenzione',
  he: 'חישוב עומס העבודה של צוות התחזוקה',
  es: 'Cálculo de personal para mantenimiento de edificios',
  is: 'Mönnunarþörf við viðhald bygginga',
  pt: 'Cálculo das necessidades de pessoal de manutenção',
};

export function staffingDownload(code) {
  if (!labels[code]) throw new Error('Missing staffing download label for ' + code);
  return `<a class="resource-link" href="${staffingFile}" download>${esc(labels[code])} <bdi dir="ltr">(XLSX · English / 한국어)</bdi></a>`;
}

const notes = {
  ko: {
    jump: '점검·수리까지 포함한 엑셀 계산표 보기',
    title: '시설관리 인력 계산표로 점검·수리 시간까지 비교하기',
    lead: '한 달에 점검 40건과 수리 32건을 처리하고, 한 건에 한 사람이 2시간씩 일하면 현장에만 144시간이 듭니다. 월 160시간을 쓸 수 있다면 문의 응대에 16시간이 남습니다.',
    example: '월 22일, 건당 2분을 가정한 예시입니다. 점검과 수리 시간은 두 달 모두 같습니다.',
    columns: ['월간 업무량', '평소', '문의 집중'],
    rows: [
      ['문의 건수', '440건', '540건'],
      ['문의 응대', '14시간 40분', '18시간'],
      ['현장 업무 포함', '158시간 40분', '162시간'],
      ['160시간 기준', '1시간 20분 여유', '2시간 부족'],
    ],
    note: '엑셀은 위의 가상 수치로 시작합니다. 웹 입력값은 옮겨지지 않습니다. 근무조 편성과 비상 대응 인력은 별도로 검토하세요.',
    action: 'AI가 접수할 내용과 직원이 확인할 내용을 시연으로 비교하려면 온라인 시연을 신청하세요.',
    demo: '민원 접수 시연 신청',
  },
  en: {
    jump: 'Include inspections and repairs in Excel',
    title: 'Facility maintenance staffing calculator in Excel',
    lead: 'At two staff hours per job, 40 inspections and 32 repairs take 144 hours a month. That leaves 16 of the team’s 160 hours for tenant enquiries.',
    example: 'This example uses 22 working days and two minutes per enquiry. Only enquiry volume changes.',
    columns: ['Monthly workload', 'Usual', 'Busier'],
    rows: [
      ['Enquiries', '440', '540'],
      ['Enquiry time', '14 h 40 min', '18 h'],
      ['Total with site work', '158 h 40 min', '162 h'],
      ['Against 160 hours', '1 h 20 min left', '2 h short'],
    ],
    note: 'The workbook starts with this example. Your browser inputs stay here. Plan shift coverage and emergency staffing separately.',
    action: 'See which details the AI can collect and what the person taking the next shift needs to verify.',
    demo: 'Request a tenant service demo',
  },
};

export const staffingStyles = `
  .staffing-jump { display: inline-flex; align-items: center; min-height: 2.75rem; color: var(--green); font-weight: 600; gap: .35rem; }
  #maintenance-staffing { margin-block: 1.5rem 2rem; scroll-margin-top: 1rem; }
  #maintenance-staffing p { max-width: 75ch; margin-block: .65rem; }
  #maintenance-staffing table { border-collapse: collapse; width: 100%; font-variant-numeric: tabular-nums; }
  #maintenance-staffing th, #maintenance-staffing td { padding: .65rem .5rem; border-block-end: 1px solid var(--rule); text-align: end; }
  #maintenance-staffing th:first-child { text-align: start; width: 38%; }
  #maintenance-staffing tbody th { font-weight: 500; }
  #maintenance-staffing thead, #maintenance-staffing tr:last-child td { background: var(--paper); color: var(--green); font-weight: 700; }
  #maintenance-staffing .button { white-space: normal; overflow-wrap: anywhere; }
  #maintenance-staffing .staffing-note { color: var(--muted); font-size: .92rem; }
  #maintenance-staffing .staffing-demo { display: inline-block; padding-block: .45rem; }
  @media (max-width: 32rem) {
    #maintenance-staffing table { font-size: .9rem; table-layout: fixed; }
    #maintenance-staffing th, #maintenance-staffing td { padding: .55rem .2rem; overflow-wrap: anywhere; }
  }
  @media print { #maintenance-staffing, .staffing-jump { display: none !important; } }
`;

export function staffingJump(code) {
  return notes[code] ? `<a class="staffing-jump" href="#maintenance-staffing">${esc(notes[code].jump)} <span aria-hidden="true">↓</span></a>` : '';
}

// The static workbook example is separate from the live calculator and its print view.
export function staffingSection(code, requestUrl) {
  const copy = notes[code];
  if (!copy) return '';
  return `<section class="calculator-panel" id="maintenance-staffing" aria-labelledby="staffing-title">
    <h2 id="staffing-title">${esc(copy.title)}</h2>
    <p>${esc(copy.lead)}</p>
    <p id="staffing-example">${esc(copy.example)}</p>
    <table aria-labelledby="staffing-title" aria-describedby="staffing-example">
      <thead><tr>${copy.columns.map(c => '<th scope="col">' + esc(c) + '</th>').join('')}</tr></thead>
      <tbody>${copy.rows.map(([name, a, b]) => `<tr><th scope="row">${esc(name)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody>
    </table>
    <p class="staffing-note">${esc(copy.note)}</p>
    <a class="button" download href="${staffingFile}">${code === 'ko' ? '엑셀 무료 다운로드' : 'Download the free workbook'} <bdi dir="ltr">(XLSX · English / 한국어)</bdi></a>
    <p>${esc(copy.action)} <a class="staffing-demo" href="${esc(requestUrl)}">${esc(copy.demo)}</a></p>
  </section>`;
}

export function staffingArticle(code, calculatorUrl) {
  const copy = notes[code];
  if (!copy) return;
  const url = calculatorUrl + '#maintenance-staffing';
  const conclusion = code === 'ko'
    ? '평소 하루 20건이던 문의가 닷새 동안 하루 40건으로 늘면 응대에 18시간이 들어 2시간이 부족합니다.'
    : 'At 20 enquiries a day, doubling the volume on five days brings enquiry time to 18 hours. That puts the team two hours over capacity.';
  return {
    url, title: copy.title,
    body: `<div lang="${code}"><p>${esc(copy.lead)}</p><p>${esc(copy.example)} ${esc(conclusion)}</p><p><a href="${url}">${esc(copy.jump)}</a> · <a href="${siteOrigin + staffingFile}">Excel (English / 한국어)</a></p></div>`,
  };
}
