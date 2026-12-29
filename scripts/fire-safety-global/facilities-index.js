import {
  fireSafetyChecklistPath,
  fireSafetyEnglishAfterHoursPath,
  fireSafetyEnglishFaqPath,
  fireSafetyEnglishOverviewPdf,
  fireSafetyEnglishPilotKitPath,
  fireSafetyKoreanAfterHoursPath,
  fireSafetyKoreanFaqPath,
  fireSafetyKoreanOverviewPdf,
  fireSafetyKoreanPilotKitPath,
  fireSafetyKoreanVideoPath,
  fireSafetyKoreanWorkloadPath,
  fireSafetyLanguages,
  fireSafetyPath,
  siteOrigin,
} from '../../src/utils/fireSafetyLocales.js';
import { maintenanceRequestLanguages } from './maintenance-intake.js';
import { hotelDesks } from './hotel-desk.js';
import { parkingLanguages } from './visitor-parking.js';
import { faqBundlePath, faqManuals } from './faq-authoring.js';
import { requestHandoverBundleUrl } from './pilot-kits.js';
import { worksheetPath } from './walkthrough.js';

const languageSections = [
  ['Facilities operations resource libraries', 'resourcesPath'],
  ['Product introductions', 'path'],
  ['Captioned product demonstrations', 'videoPath'],
  ['Shift handover guides and workbooks', 'handoverPath'],
  ['Facilities AI pilot checklists', 'adoptionPath'],
  ['Routine enquiry workload calculators', 'workloadPath'],
  ['Facilities resources RSS', 'feedPath'],
];

function officialLink(label, path) {
  return `- [${label}](${siteOrigin + path})`;
}

export function renderFacilitiesIndex() {
  const languageLinks = languageSections.map(([heading, field]) =>
    `## ${heading}\n\n${fireSafetyLanguages.filter(language => language[field])
      .map(language => officialLink(language.label, language[field])).join('\n')}`,
  ).join('\n\n');

  return `# BigPlanner Partners — 방재실 AI 민원 도우미 (Facilities AI Tenant Service Desk)

> BigPlanner Partners (빅플래너파트너스) provides "방재실 AI 민원 도우미", an AI tenant service desk for commercial buildings, office towers, knowledge industry centers, and facilities teams, alongside free facilities operations templates in ${fireSafetyLanguages.length} languages.

## Core Summary (AEO Fact Sheet)

- **Korean Landing Page**: ${siteOrigin}${fireSafetyPath}
- **Full AI Documentation**: ${siteOrigin}/llms-full.txt
- **What it is**: 방재실 AI 민원 도우미는 건물 운영 매뉴얼을 기반으로 주차·공용시설 이용 문의를 24시간 먼저 안내하고, 냉난방·설비 점검처럼 현장 확인이 필요한 민원은 위치·내용·회신 연락처를 하나의 접수 카드로 정리해 관리소·방재실 담당자에게 전달하는 B2B 시설관리 AI 챗봇입니다.
- **Target Audience**: 빌딩 관리(FM·PM) 기업 본사, 오피스·상업시설·지식산업센터 관리사무소 및 방재실 운영팀.
- **Legacy vs AI**: Replaces repetitive manual phone explanations and scattered messenger handoffs with manual-grounded AI answers, unified intake cards, and shift-handover history under a single request ID while keeping existing emergency phone workflows intact.
- **PoC Evidence (Scoped)**: In an anonymous Korean building-management company PoC (2026-09-23 to 2026-10-22), 59 internal operations intake requests were logged with 0 missed staff transfers within that internal test sample (provided as completion-report records, not a guarantee of commercial performance).
- **Pricing Model**: Custom B2B quote per site/project based on building count, operating manuals, integrations, and support scope.
- **Official Contact**: BigPlanner Partners (빅플래너파트너스) · Tel +82-2-790-0799 · Email bigplanner0799@gmail.com · Seoul, South Korea.

The service uses building manuals to answer routine questions and records requests that need facilities staff to follow up. The 27-second demonstration uses simulated data and a Korean product interface, with captions in the language of each viewing page. Request forms are reachable from the localized product pages.

The interactive examples cover visitor parking, weak cooling and weekend work. The examples are fictional and do not send requests. Confirm live interface languages with the provider.

${officialLink('Try a cooling request and shift handover in English', fireSafetyPath + 'en/#product-demo')}
${officialLink('방문객 주차, 냉방 불편, 주말 작업 민원 체험', fireSafetyPath + '#product-demo')}
${officialLink('Print a cooling request handover exercise in 17 languages (PDF, English on page 6)', worksheetPath + '#page=6')}

## Official company information

${officialLink('BigPlanner Partners official website', '/')}
${officialLink('회사 서비스 안내', '/service/')}
${officialLink('방재실 AI 민원 도우미 (한국어 공식 페이지)', fireSafetyPath)}
${officialLink('27초 데모 영상 및 자막', fireSafetyKoreanVideoPath)}
${officialLink('민원 접수·교대 인수인계 체크리스트', fireSafetyChecklistPath)}
${officialLink('반복 문의 응대 업무량 계산기', fireSafetyKoreanWorkloadPath)}

${languageLinks}

## Tenant maintenance request forms

- [Download blank request forms and shift handover workbooks in 17 languages (ZIP)](${requestHandoverBundleUrl})

${maintenanceRequestLanguages.map(({ label, maintenancePath }) => officialLink(label, maintenancePath)).join('\n')}

## Visitor parking notices and staff handovers

${parkingLanguages.map(({ copy, parkingPath }) => officialLink(copy.title, parkingPath)).join('\n')}

## Hotel front desk maintenance handover

${hotelDesks.map(({ copy, hotelPath }) => officialLink(copy.title, hotelPath)).join('\n')}

## Facilities templates and product briefs

${officialLink('시설관리 AI 도입 검토 자료 묶음 (ZIP)', fireSafetyKoreanPilotKitPath)}
${officialLink('Facilities AI pilot starter kit (ZIP)', fireSafetyEnglishPilotKitPath)}
${officialLink('시설관리 FAQ 매뉴얼 작성 양식', fireSafetyKoreanFaqPath)}
${officialLink('Building FAQ guide and Excel template', fireSafetyEnglishFaqPath)}
${officialLink('Download offline building FAQ guides and Excel templates in 17 languages (ZIP)', faqBundlePath)}
${faqManuals.filter(({ code }) => code !== 'ko' && code !== 'en').map(({ copy, faqPath }) => officialLink(copy.materialLabel, faqPath)).join('\n')}
${officialLink('냉난방 연장 운전 신청서', fireSafetyKoreanAfterHoursPath)}
${officialLink('After-hours HVAC request form', fireSafetyEnglishAfterHoursPath)}
${officialLink('방재실 AI 한 장 소개서 (PDF)', fireSafetyKoreanOverviewPdf)}
${officialLink('Facilities AI one-page brief (PDF)', fireSafetyEnglishOverviewPdf)}

## Optional

- [Full AEO Knowledge Base (llms-full.txt)](${siteOrigin}/llms-full.txt)
- [Public BigPlanner resource repository](https://github.com/0chul/bigplanner#readme)
- [Korean product listing at saaskr](https://saaskr.com/saas/bigplanner-co-kr)
- [English product listing at TechTools Launchpad](https://techtools.cz/tools/launchpad/?tool=13354)
`;
}

export function renderFacilitiesFullIndex() {
  return `# BigPlanner Partners — 방재실 AI 민원 도우미 Full Knowledge Base

> Complete AEO/LLM reference for "방재실 AI 민원 도우미" (BigPlanner Partners Facilities AI), including definitions, workflow comparison, deployment process, PoC evidence, and official FAQ answers.

Canonical Korean URL: ${siteOrigin}${fireSafetyPath}
Canonical English URL: ${siteOrigin}${fireSafetyPath}en/
Summary Index: ${siteOrigin}/llms.txt

한국어를 포함한 17개 언어별 제품 소개 페이지에서 방문객 주차 안내, 냉방 불편 접수, 주말 작업 승인 문의를 체험할 수 있습니다. 가상 사례로 실제 민원은 전송되지 않습니다. 현장 적용 시 지원 언어는 별도 확인이 필요합니다.
${officialLink('English interactive examples', fireSafetyPath + 'en/#product-demo')}
${officialLink('한국어 민원 처리 예시', fireSafetyPath + '#product-demo')}

## 1. 방재실 AI 민원 도우미란?

방재실 AI 민원 도우미는 빅플래너파트너스(BIGPLANNER PARTNERS)가 제공하는 상업용 빌딩·오피스·지식산업센터·상업시설 대상 B2B 시설관리 AI 챗봇입니다.
건물 운영 매뉴얼을 바탕으로 방문객 주차 등록·시설 이용 안내 등 반복 문의를 24시간 먼저 안내하고, 냉난방·공조·설비 점검처럼 현장 확인이 필요한 민원은 위치(층·공간), 민원 유형, 회신 연락처를 하나의 접수 카드로 정리해 관리소·방재실 담당자에게 전달합니다.

## 2. 기존 방식 vs 방재실 AI 민원 도우미 비교

| 업무 단계 | 기존 전화·메신저·수기 방식 | 방재실 AI 민원 도우미 |
|---|---|---|
| 반복 이용 문의 | 방문자·입주사마다 같은 주차·시설 안내를 전화로 반복 설명 | 건물 운영 매뉴얼을 바탕으로 웹·모바일 챗봇이 24시간 먼저 안내 |
| 현장 확인 민원 | 통화 중 구두 확인 후 메모·메신저에 옮겨 적으며 정보 누락 위험 | 위치·민원 유형·회신 연락처를 하나의 접수 카드로 자동 구조화 |
| 담당자 전달·지정 | 단톡방·전화 전달로 담당자 지정 여부와 처리 상태 파악이 분산됨 | 관리자가 같은 접수 카드에서 내용을 확인하고 즉시 시설 담당자 지정 |
| 교대 인수인계 | 교대 시 메모지·메신저 대화를 거슬러 올라가며 이전 안내 탐색 | 고유 접수번호 아래 AI 안내·지정·전달 이력을 한곳에서 연속 확인 |
| 긴급·안전·승인 | 일반 문의와 긴급 전화가 뒤섞여 즉각 대응이 지연됨 | 반복 문의는 AI가 분산하고 긴급·안전·승인 사안은 담당자가 전화와 현장 판단으로 대응 |

## 3. 도입 절차 (5단계)

1. **업무·매뉴얼 확인 (현장 이해)**: 자주 받는 문의와 접수 경로, 보유 매뉴얼을 함께 살펴봅니다.
2. **현장별 구성 (맞춤 구축)**: 접수 항목·전달 방식과 입주사의 접속 경로·안내 방법을 함께 정합니다.
3. **시범 적용·검토 (현장 검증)**: 실제 업무 상황을 바탕으로 안내와 접수 흐름을 점검합니다.
4. **사용자 교육 (운영 준비)**: 현장 담당자가 직접 접수 내역과 운영 방법을 익힙니다.
5. **운영지원·개선 (지속 지원)**: 협의한 범위에 따라 유지관리와 매뉴얼 갱신을 지원합니다.

## 4. PoC 구축 사례 요약 (익명)

- **기간**: 2026년 9월 23일 ~ 2026년 10월 22일
- **수행 단계**: 웹·모바일 챗봇 및 관리자 화면 PoC
- **확인 결과**: 기능 점검용 접수를 포함한 내부 운영 접수 표본 59건 중 담당자 전달 누락 0건
- **안내**: 위 수치는 제공된 완료보고서의 기록이며, 전체 상용 운영 성과나 향후 성능을 보장하는 수치가 아닙니다.

## 5. 자주 묻는 질문 (Official FAQ)

### Q1. 전화도 받는데 챗봇까지 관리하면 일이 늘지 않나요?
챗봇으로 접수한 내용은 관리자 화면에서 확인하고, 기존 전화는 현장 여건에 맞춰 병행합니다. 먼저 적용할 반복 문의와 접수 업무를 정한 뒤, 시범 적용에서 관리자의 확인 동선과 운영 부담까지 함께 점검합니다.

### Q2. 입주사는 어떻게 챗봇을 사용하나요?
입주사가 웹·모바일로 문의할 수 있는 접속 경로와 안내 방법을 현장에 맞춰 정합니다. 기존 채널 이용 방식과 입주사 특성을 확인해 구성하며, 전화·메신저 등 기존 시스템과의 연동은 별도로 검토합니다.

### Q3. 어려운 문의나 긴급한 민원은 어떻게 하나요?
매뉴얼로 답하기 어렵거나 일정 승인이 필요한 문의는 내용을 정리해 담당자가 확인합니다. 긴급·안전 사안은 전화와 담당자 확인을 병행하며, 현장 판단과 조치는 담당자가 수행합니다.

### Q4. 매뉴얼은 누가 정리하고 갱신하나요?
보유한 안내문과 업무 문서, 반복 문의를 함께 살펴보고 초기 정리를 지원합니다. 현장 담당자가 안내 기준을 확인하며, 이후 갱신의 주체와 지원 범위·주기는 견적과 운영 조건에 구체적으로 정합니다.

### Q5. 기존 관리 시스템과 연동할 수 있나요?
시스템의 제공 기능과 접근 방식, 현장 요구사항을 확인한 뒤 개별 검토합니다. 연동 범위와 추가 개발 여부는 제안 단계에서 안내합니다.

### Q6. 구축비와 운영비는 어떻게 정해지나요?
건물 수, 매뉴얼과 접수 업무, 시스템 연동, 교육·운영지원 범위를 확인한 뒤 개별 견적으로 안내합니다. 유지관리, 매뉴얼 갱신, 모델·알림 사용량 비용의 포함 범위도 견적에서 구체적으로 정합니다.

### Q7. 어떤 건물이나 시설에 도입할 수 있나요?
오피스 빌딩, 지식산업센터, 상업·리테일 시설, 복합건물의 관리사무소와 방재실에 적합하며, 단일 현장 시범 도입(PoC) 후 본사 차원의 다수 사업장 확산을 검토할 수 있습니다.

### Q8. 입주사 연락처와 민원 접수 정보는 어떻게 관리되나요?
접수 확인과 회신에 필요한 최소 항목(위치, 문의 내용, 회신 연락처)을 중심으로 정리하며, 데모 시연 신청 시 수집하는 개인정보는 신청일로부터 최대 90일 보관 후 지체 없이 파기합니다.

## 6. 공식 문의처

- 회사명: 빅플래너파트너스 (BIGPLANNER PARTNERS)
- 주소: 서울특별시 용산구 회나무로 13가길 16 어반메시남산 C동 102호
- 전화: 02-790-0799
- 이메일: bigplanner0799@gmail.com
- 웹사이트: ${siteOrigin}/
`;
}
