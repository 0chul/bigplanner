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
    jump: '점검·수리 시간 더하기 · 엑셀 내려받기',
    title: '점검과 수리를 더하면 몇 시간이 남을까요?',
    fields: ['월 점검 건수', '점검 한 건당 투입 시간', '월 수리 건수', '수리 한 건당 투입 시간', '팀 전체 월 가용 시간'],
    edit: '문의 건수·응대 시간 수정',
    copy: '점검·수리 포함 회의 요약 복사',
    hint: '두 명이 한 시간씩 일했다면 2시간으로 입력하세요. 팀 전체 시간에는 점검·수리·응대를 모두 포함합니다. 위의 문의 전용 시간과 별도로 비교합니다.',
    liveRows: ['문의 응대 시간', '점검·수리 시간', '월 합계 시간', '전일제 환산 인원', '팀 전체 시간 대비'],
    invalid: '문의·근무시간과 현장 업무 입력값을 확인하세요. 이 표는 0~100,000 범위에서 건수는 정수로, 시간은 소수점 첫째 자리까지 입력합니다.',
    capacity: '1인당 월 근무시간 수정',
    gap: '바쁜 달의 부족분을 검토 대상 문의에서만 메우려면 건당 평균 약 {seconds}초를 줄여야 합니다. 시연에서 직원의 확인 시간까지 재 보세요.',
    exceeds: '바쁜 달에는 검토 대상 문의 시간을 모두 빼도 시간이 부족합니다. 현장 업무와 인력 배치를 함께 살펴보세요.',
    covered: '바쁜 달도 총시간 범위 안에 들어옵니다. 문의가 동시에 몰릴 때 누가 응대할 수 있는지 확인하세요.',
    lead: '한 달에 점검 40건과 수리 32건을 처리하고, 한 건에 한 사람이 2시간씩 일하면 현장에만 144시간이 듭니다. 월 160시간을 쓸 수 있다면 문의 응대에 16시간이 남습니다.',
    example: '월 22일, 건당 2분을 가정한 예시입니다. 점검과 수리 시간은 두 달 모두 같습니다.',
    columns: ['월간 업무량', '평소', '문의 집중'],
    rows: [
      ['문의 건수', '440건', '540건'],
      ['문의 응대', '14시간 40분', '18시간'],
      ['현장 업무 포함', '158시간 40분', '162시간'],
      ['160시간 기준', '1시간 20분 여유', '2시간 부족'],
    ],
    note: '엑셀은 가상 예시로 시작하며 웹 입력값은 옮겨지지 않습니다. 근무조 편성과 비상 대응 인력은 별도로 검토하세요.',
    action: '시연에서 AI가 접수할 항목과 직원이 직접 확인할 항목을 비교해 보세요.',
    demo: '민원 접수 시연 신청',
  },
  en: {
    jump: 'Add inspections and repairs · Get Excel',
    title: 'How many hours are left after inspections and repairs?',
    fields: ['Inspections per month', 'Staff hours per inspection', 'Repairs per month', 'Staff hours per repair', 'Total team hours available per month'],
    edit: 'Edit enquiry volume and time',
    copy: 'Copy summary with site work',
    hint: 'Two people working one hour each count as two staff hours. Enter the hours available for all three tasks. This comparison is independent of the enquiry-only allowance above.',
    liveRows: ['Enquiry hours', 'Inspection and repair hours', 'Total hours', 'Total workload in FTE', 'Team capacity balance'],
    invalid: 'Check the inputs for enquiries, working hours and site work. This section accepts 0 to 100,000. Use whole job counts and up to one decimal place for hours.',
    capacity: 'Edit monthly hours per employee',
    gap: 'To close the busy-month gap through the enquiries under review alone, you would need to save about {seconds} seconds per enquiry on average. Time the staff checks in a demo, too.',
    exceeds: 'Even removing all the enquiry time under review would leave a shortfall in the busier month. Check site tasks and staffing together.',
    covered: 'The busier month fits within the total hours available. Check who can handle enquiries that arrive at the same time.',
    lead: 'At two staff hours per job, 40 inspections and 32 repairs take 144 hours a month. That leaves 16 of the team’s 160 hours for tenant enquiries.',
    example: 'This example uses 22 working days and two minutes per enquiry. Only enquiry volume changes.',
    columns: ['Monthly workload', 'Usual', 'Busier'],
    rows: [
      ['Enquiries', '440', '540'],
      ['Enquiry time', '14 h 40 min', '18 h'],
      ['Total with site work', '158 h 40 min', '162 h'],
      ['Against 160 hours', '1 h 20 min left', '2 h short'],
    ],
    note: 'The Excel workbook uses sample figures. Your browser inputs stay here. Plan shift coverage and emergency staffing separately.',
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
  #maintenance-staffing [hidden] { display: none; }
  #maintenance-staffing [data-state="short"] { color: #983512; background: #fff0e3; }
  #maintenance-staffing .staffing-insight { border-inline-start: .22rem solid var(--green); padding: .5rem .9rem; margin-block: 1rem; }
  #maintenance-staffing .staffing-links { display: flex; flex-wrap: wrap; gap: .6rem 1.1rem; align-items: center; }
  #maintenance-staffing .staffing-links a { color: var(--green); padding-block: .5rem; }
  @media (min-width: 54rem) {
    #maintenance-staffing .calculator-fields { grid-template-columns: repeat(5, minmax(0, 1fr)); }
  }
  @media (max-width: 32rem) {
    #maintenance-staffing table { font-size: .9rem; table-layout: fixed; }
    #maintenance-staffing th, #maintenance-staffing td { padding: .55rem .2rem; overflow-wrap: anywhere; }
  }
  @media print {
    .staffing-jump, #maintenance-staffing .staffing-links, #maintenance-staffing .button, #maintenance-staffing .staffing-demo { display: none !important; }
    #maintenance-staffing { margin: .8rem 0; }
    #maintenance-staffing th, #maintenance-staffing td { padding: .28rem; }
    #maintenance-staffing .staffing-note { font-size: 9pt; }
  }
`;

export function staffingJump(code) {
  return notes[code] ? `<a class="staffing-jump" href="#maintenance-staffing">${esc(notes[code].jump)} <span aria-hidden="true">↓</span></a>` : '';
}

const jobs = [
  ['inspectionJobs', 40, 'numeric'], ['inspectionHours', 2, 'decimal'],
  ['repairJobs', 32, 'numeric'], ['repairHours', 2, 'decimal'], ['siteCapacity', 160, 'decimal'],
];

// The static example remains available if JavaScript is disabled or an older script is cached.
export function staffingSection(code, requestUrl) {
  const copy = notes[code];
  if (!copy) return '';
  const inputs = jobs.map(([name, value, mode], i) => `<label>
      <span>${esc(copy.fields[i])}</span>
      <input type="text" inputmode="${mode}" name="${name}" form="workload" value="${value}" required
        autocomplete="off" data-workload-max="100000" aria-describedby="site-hint site-invalid">
    </label>`).join('');
  const headers = `<thead><tr>${copy.columns.map(c => '<th scope="col">' + esc(c) + '</th>').join('')}</tr></thead>`;
  const rows = ['enquiry','jobs','total','fte','balance'].map((key,i) =>
    `<tr><th scope="row">${esc(copy.liveRows[i])}</th><td data-site="typical-${key}"></td><td data-site="peak-${key}"></td></tr>`).join('');
  return `<section class="calculator-panel" id="maintenance-staffing" aria-labelledby="staffing-title">
    <h2 id="staffing-title">${esc(copy.title)}</h2>
    <div data-site-live hidden>
      <p id="site-hint">${esc(copy.hint)}</p>
      <div class="staffing-links"><a href="#workload">${esc(copy.edit)} ↑</a><a href="#staff-hours">${esc(copy.capacity)} ↑</a></div>
      <div class="calculator-fields">${inputs}</div>
      <p role="status" class="calculator-invalid" id="site-invalid" hidden>${esc(copy.invalid)}</p>
      <table aria-labelledby="staffing-title">${headers}<tbody>${rows}</tbody></table>
      <p class="staffing-insight" aria-live="polite" data-gap="${esc(copy.gap)}" data-exceeds="${esc(copy.exceeds)}" data-covered="${esc(copy.covered)}"></p>
      <div class="scenario-copy">
        <button type="button" class="calculator-reset" data-site-copy>${esc(copy.copy)}</button>
        <span role="status"></span>
        <textarea readonly hidden rows="8" aria-label="${esc(copy.copy)}"></textarea>
      </div>
    </div>
    <div data-site-static>
    <p>${esc(copy.lead)}</p>
    <p id="staffing-example">${esc(copy.example)}</p>
    <table aria-labelledby="staffing-title" aria-describedby="staffing-example">
      ${headers}
      <tbody>${copy.rows.map(([name, a, b]) => `<tr><th scope="row">${esc(name)}</th><td>${esc(a)}</td><td>${esc(b)}</td></tr>`).join('')}</tbody>
    </table>
    </div>
    <p>${esc(copy.action)} <a class="staffing-demo" href="${esc(requestUrl)}">${esc(copy.demo)}</a></p>
    <p class="staffing-note">${esc(copy.note)}</p>
    <a class="button" download href="${staffingFile}">${code === 'ko' ? '엑셀 무료 다운로드' : 'Download the free workbook'} <bdi dir="ltr">(XLSX · English / 한국어)</bdi></a>
  </section>`;
}

export function staffingArticle(code, calculatorUrl) {
  const copy = notes[code];
  if (!copy) return;
  const url = calculatorUrl + '#maintenance-staffing';
  const conclusion = code === 'ko'
    ? '평소 하루 20건이던 문의가 닷새 동안 하루 40건으로 늘면 2시간이 부족합니다. 전체 540건 중 60%인 324건에서 이 차이를 메우려면 건당 약 22.2초가 필요합니다. 실제로 줄일 수 있는 시간은 시범 운영에서 확인하세요.'
    : 'At 20 enquiries a day, doubling the volume on five days leaves a two-hour gap. To cover it by reviewing 60% of the 540 enquiries, the team would need to save about 22.2 seconds per reviewed enquiry. Measure actual time saved in a pilot.';
  return {
    url, title: copy.title,
    body: `<div lang="${code}"><p>${esc(copy.lead)}</p><p>${esc(copy.example)} ${esc(conclusion)}</p><p><a href="${url}">${esc(copy.jump)}</a> · <a href="${siteOrigin + staffingFile}">Excel (English / 한국어)</a></p></div>`,
  };
}
