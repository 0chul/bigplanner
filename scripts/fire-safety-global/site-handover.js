import { escapeHtml as esc } from './sharing.js';

const cases = {
  ko: {
    title: '스터디카페 예시 · 자리를 옮긴 뒤에도 남는 조명 고장',
    report: '“어제 점검한 12번 자리 조명이 또 깜빡여서 15번으로 옮겼어요.”',
    handover: '가상 인계 기록 S-12 · 19시 10분, 가람점 A구역. 점검 대상은 원래 좌석인 12번이다. 15번은 이용자가 옮겨 간 자리다.',
    next: '좌석 이동 안내는 끝났다. 조명 점검은 처리 중으로 둔다. 다음 근무자는 전날 작업 내역을 확인하고 20시까지 지점장에게 진행 상황을 알린다. 이용자 이름이나 결제 내역은 필요 없다.',
    prompt: '지점 운영팀과 함께 AI가 정리한 내용과 담당자가 확인할 항목을 비교해 보세요.',
    demo: '좌석 고장 인계 시연 신청', call: '전화로 시연 일정 문의',
  },
  ja: {
    title: 'シェアオフィスの例｜受付時間外に再発した照明の不具合',
    report: '「昨日直してもらった会議室前の照明が、また消えています。」',
    handover: '架空の引き継ぎ記録 O-19。19時10分、南館3階、会議室Bの前の廊下。受付スタッフの勤務は18時まで。前日の作業記録を確認する必要がある。',
    next: '受付済みのまま翌朝の施設担当者に引き継ぐ。担当者は前回の修理内容を確認し、10時までに入居者へ経過を連絡する。点灯を確認してから対応を完了する。',
    prompt: 'AIが聞き取った内容と、翌朝の担当者が確認する項目をデモで見比べられます。',
    demo: '夜間の不具合を引き継ぐデモを申し込む',
  },
  'zh-Hant': {
    title: '停車場範例｜充電區旁的走道燈又不亮了',
    report: '「昨天才檢查過，今天充電區旁邊的走道燈又不亮了。」',
    handover: '虛構交班紀錄 P-08。19:10，地下二樓，充電區通往電梯的走道。報修的是走道照明，充電設備並未接獲故障通報。',
    next: '值班人員先查上次的維修紀錄，再交由設施組確認照明狀況。下一班於 20:00 前回報進度。確認燈具恢復正常後才結案。無須提供車牌或交易資料。',
    prompt: '透過示範，比較 AI 能記下的資訊與值班人員仍需查核的項目。',
    demo: '預約走道照明報修與交班示範',
  },
  en: {
    title: 'Airport retail example · A shop reports weak cooling again',
    report: '“The shop is still warm after the last visit. We can meet a technician after 18:30.”',
    handover: 'Fictional ticket R-12. At 17:50, a tenant in the terminal retail gallery reports weak cooling since 17:30. The previous visit record needs checking.',
    next: 'At 18:00 the incoming facilities lead checks the earlier work order and asks for a new visit time. Keep the case open. Staff still need to approve access and confirm the appointment.',
    prompt: 'See how the chatbot records a report and what the next shift must verify.',
    demo: 'Request a retail maintenance demo',
  },
  de: {
    title: 'Beispiel aus dem Flughafenterminal · Die Kühlung im Laden lässt wieder nach',
    report: '„Seit der letzten Wartung ist es im Laden immer noch zu warm. Ab 18:30 Uhr können wir jemanden empfangen.“',
    handover: 'Fiktiver Vorgang R-12. Um 17:50 Uhr meldet ein Laden in der Einkaufspassage des Terminals, dass die Kühlung seit 17:30 Uhr zu schwach ist.',
    next: 'Um 18 Uhr prüft die nächste Schicht den letzten Arbeitsauftrag und fragt nach einem neuen Termin. Der Vorgang bleibt offen. Das Team muss den Zutritt noch freigeben und den Termin bestätigen.',
    prompt: 'In der Demo sehen Sie, welche Angaben der Chatbot erfasst und was der technische Dienst noch prüfen muss.',
    demo: 'Demo zur Schichtübergabe anfragen',
  },
};

export function renderSiteHandover({code, path}) {
  const sample = cases[code];
  if (!sample) return '';
  const ko = code === 'ko';
  const query = new URLSearchParams({
    utm_source: 'site_handover', utm_medium: 'referral',
    utm_campaign: ko ? 'fire_safety_launch' : 'fire_safety_global',
    utm_content: code.toLowerCase(),
  });
  const demo = (ko ? path : path + 'request/') + '?' + query + '&topic=repeat' + (ko ? '#demo-request' : '');
  const call = path + '?' + query + '#callback-request';
  return `<details class="site-handover">
          <summary>${esc(sample.title)}</summary>
          <div class="repeat-body" id="site-handover">
            <p class="repeat-report">${esc(sample.report)}</p>
            <ol><li>${esc(sample.handover)}</li><li>${esc(sample.next)}</li></ol>
            <p>${esc(sample.prompt)}</p>
            <div class="links">
              <a class="button" href="${esc(demo)}" data-guide-demo="repeat">${esc(sample.demo)}</a>
              ${ko ? `<a href="${esc(call)}">${esc(sample.call)}</a>` : ''}
            </div>
          </div>
        </details>`;
}
