import { fireSafetyLanguages, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml as esc } from './sharing.js';

export const scorecardFile = '/fire-safety-ai/facilities-ai-demo-scorecard.xlsx';
export const scorecardText = {
  ko: {
    title: '방재실 AI 시연 평가표',
    lead: '“시설팀에 전달했습니다”라는 답변만으로 냉방 민원이 끝난 걸까요? 가상 사례 세 가지를 열고 입주사가 받은 답변과 다음 근무자가 확인할 기록을 비교해 보세요.',
    help: '공개 화면에서 6개 항목을 확인하고, 매뉴얼 수정과 교대 기록 등 나머지 3개는 담당자에게 시연을 요청하세요. 실제 민원이나 개인정보는 적지 마세요.',
    file: '시연 평가표 받기 (한·영 Excel)',
    contact: '기존 관리대장 연동과 비용 문의',
    cases: [
      ['parking', '방문 주차', '등록 방법을 안내한 뒤, 현장 규정을 따로 확인할 질문은 무엇인가요?'],
      ['cooling', '냉방 불편', '다음 근무자가 회의실 위치와 담당자, 현장 확인이 남아 있다는 사실을 알 수 있나요?'],
      ['schedule', '주말 작업', '신청만 접수한 상태에서 입주사가 승인된 것으로 오해할 표현은 없나요?'],
    ],
  },
  en: {
    title: 'Facilities AI demo scorecard',
    lead: 'The desk says a cooling request has been passed to the facilities team. Can the next shift tell what still needs checking? Compare the tenant’s reply with the staff record in three sample scenarios.',
    help: 'Check six items in the examples. Ask staff to show the other three, including a manual update and a shift change. Keep real work orders and personal details out of the workbook.',
    file: 'Download the scorecard (English and Korean Excel)',
    contact: 'Ask about pricing and integration with your existing log',
    cases: [
      ['parking', 'Visitor parking', 'Which questions can the desk answer from the registration instructions, and which need a local policy check?'],
      ['cooling', 'A warm meeting room', 'Can the incoming shift identify the room, the assignee and the outstanding site check?'],
      ['schedule', 'Weekend work', 'Can the tenant tell whether the team has received the request or approved the work?'],
    ],
  },
};

export function renderScorecard(code, rss = false) {
  const t = scorecardText[code];
  if (!t) return '';
  const { path } = fireSafetyLanguages.find(lang => lang.code === code);
  const origin = rss ? siteOrigin : '';
  const query = new URLSearchParams({
    utm_source: rss ? 'facilities_feed' : 'resource_library',
    utm_medium: rss ? 'rss' : 'referral',
    utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
    utm_content: 'scorecard_' + code,
  });
  const target = esc(origin + path + '?' + query);
  const file = `<a href="${origin + scorecardFile}"${rss ? '' : ' class="button" download'}>${esc(t.file)}</a>`;
  const topics = t.cases.map(([id, label, question]) =>
    `<li><a href="${target}#sample-${id}"><strong>${esc(label)}</strong></a><br>${esc(question)}</li>`).join('');
  const contact = `<a class="resource-link" href="${target}#cost-inquiry">${esc(t.contact)}</a>`;
  if (rss) return `<div lang="${code}"><p>${esc(t.lead)}</p><ol>${topics}</ol><p>${esc(t.help)}</p><p>${file}</p><p>${contact}</p></div>`;
  return `<section class="wrap library-section library-plan" id="demo-scorecard" aria-labelledby="scorecard-title">
      <div>
        <h2 id="scorecard-title">${esc(t.title)}</h2>
        <p>${esc(t.lead)}</p>
        <div class="links">${file}</div>
        ${contact}
      </div>
      <div><ol>${topics}</ol><p>${esc(t.help)}</p></div>
    </section>`;
}
