import { commonAreaAsia } from './common-area-asia.js';
import { commonAreaNordic } from './common-area-nordic.js';
import { commonAreaWest } from './common-area-west.js';
import { escapeHtml as esc } from './sharing.js';
import { readWorkloadCopy } from './workload-calculator.js';

const examples = {
  ko: {
    title: '공동주택 예시 · 복도 조명이 다시 꺼졌을 때',
    reported: '“엘리베이터 옆 조명이 또 꺼졌어요.”',
    record: 'B동 3층 엘리베이터 옆 조명. 5월 11일 기사가 다녀간 뒤 5월 12일 오후 6시에 같은 조명이 다시 꺼졌다. 이전 접수번호는 E-17이다.',
    next: '처리 중으로 둔다. 관리사무소에서 이전 작업 내역을 확인하고 5월 13일 오전 10시까지 입주민에게 진행 상황을 알린다. 조명이 정상적으로 켜지는지 확인한 뒤 종결한다.',
    ask: '시연에서 AI가 기록할 수 있는 내용과 담당자가 직접 확인할 항목을 나란히 살펴보세요.',
  },
  en: {
    title: 'Apartment example · The hallway light is out again',
    reported: '“The light next to the lift is out again.”',
    record: 'Block B, level 3, light next to the lift. A technician visited on 11 May. The same light went out again on 12 May at 18:00. Previous request E-17.',
    next: 'Keep the case open. The building manager will check the previous work order and update residents by 10:00 on 13 May. Confirm the light works before closing the case.',
    ask: 'See what the AI assistant can record and what your team still needs to check in a live demo.',
  },
  ...commonAreaAsia,
  ...commonAreaWest,
  ...commonAreaNordic,
};

export function intakeDemoUrl({ code, path }, recurring = false) {
  const route = code === 'ko' ? path : path + 'request/';
  const campaign = code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global';
  const suffix = recurring ? '_repeat&topic=repeat' : '';
  return route + '?utm_source=maintenance_request_form&utm_medium=referral&utm_campaign=' + campaign
    + '&utm_content=' + code.toLowerCase() + suffix + (code === 'ko' ? '#demo-request' : '');
}

// Only fixed translations and local destinations travel with each language pair.
export function commonAreaCopy(language) {
  const example = examples[language.code];
  if (!example) throw new Error('Missing common area example for ' + language.code);
  return { ...example, url: intakeDemoUrl(language, true), button: readWorkloadCopy(language.code).request };
}

export function renderCommonArea(language) {
  const sample = commonAreaCopy(language);
  return `<details class="intake-repeat" id="repeat-example">
          <summary data-repeat="title">${esc(sample.title)}</summary>
          <div class="repeat-body">
            <p class="repeat-report" data-repeat="reported">${esc(sample.reported)}</p>
            <ol>
              <li data-repeat="record">${esc(sample.record)}</li>
              <li data-repeat="next">${esc(sample.next)}</li>
            </ol>
            <p data-repeat="ask">${esc(sample.ask)}</p>
            <div class="links">
              <a class="button" href="${esc(sample.url)}">${esc(sample.button)}</a>
            </div>
          </div>
        </details>`;
}
