import { getProductCopy } from '../fireSafetyProduct';
import { FIRE_SAFETY_INCIDENT as incident, FIRE_SAFETY_STORY_STEPS as koreanSteps } from '../fireSafetyStory';
import { workflowLabels } from './translations';

export type WorkflowCopy = { workflowTitle: string; subtitles: string[] };

const koreanProduct = getProductCopy('ko');
const korean = {
  steps: koreanSteps,
  nav: '민원 처리 단계',
  heading: '냉방 민원은 어떻게 처리할까요?',
  intro: '5층 공용 회의실에서 들어온 민원을 예로 접수부터 인수인계까지 살펴봅니다.',
  motion: '모션 줄이기',
  motionOn: '모션 줄이기 적용 중',
  aside: '냉방 민원 처리 단계별 화면',
  panelLabel: (label: string) => `${incident.id} · ${incident.location} · ${incident.message} · ${label} 예시`,
  product: koreanProduct,
  room: '5층 공용 회의실',
  floorNumber: incident.floor,
  floorTitle: '공용 회의실',
  floorDetail: '냉방 민원 접수',
  buildingAlt: '5층 공용 회의실에서 냉방 민원이 들어온 가상 빌딩',
  manual: '건물 운영 매뉴얼',
  instruction: '시설팀에 현장 점검 요청',
  manualAlt: '건물 운영 매뉴얼의 냉방 민원 항목에서 ‘시설팀에 현장 점검 요청’이 강조되어 있습니다.',
  manager: '방재실',
  technician: '시설팀',
  visit: '현장 점검',
  handoffAlt: `방재실 근무자가 시설팀 담당자에게 5층 공용 회의실 냉방 민원 ${incident.id}를 전달합니다.`,
  log: '근무일지',
  logIssue: '5층 공용 회의실 · 냉방',
  logAlt: `5층 공용 회의실 냉방 민원 ${incident.id}의 인계 사항을 기록한 근무일지`,
  intakeLocation: '발생 장소',
  next: '다음 조치',
  nextAction: '접수 내용 확인 후 시설팀 담당자 지정',
  received: '민원 접수 완료',
  answer: koreanProduct.request.answer,
  source: '건물 운영 매뉴얼 · 냉난방 민원',
  checkLocation: '점검 장소',
  issue: '증상',
  detail: '냉방 약함',
  assignAction: '접수 확인 및 담당자 지정',
  siteAction: '현장 점검 및 조치',
  sameCard: '입주사 요청 내용',
  assignedLocation: '점검 장소',
  assigned: '담당 부서',
  sent: '시설팀에 현장 점검 요청 완료',
  historyTitle: '처리 내역',
  history: [
    ['민원 접수', koreanProduct.request.summary],
    ['입주사 안내', '접수 완료 및 시설팀 점검 예정'],
    ['담당자 지정', '시설팀 냉난방 담당'],
    ['현장 점검 요청', '시설팀에 위치 및 증상 전달'],
  ],
  remaining: '인계 사항',
  remainingAction: '시설팀 점검 결과 및 조치 여부 확인 필요',
};

export function getWorkflow(locale: string, copy?: WorkflowCopy) {
  if (!copy || locale === 'ko') return korean;
  const labels = workflowLabels[locale];
  const product = getProductCopy(locale);
  const { request } = product;
  // The introduction and three milestones follow the same incident as the film.
  const [intro, intake, assign, handover] = copy.subtitles;
  const descriptions = [intake, labels.reply, assign, handover];
  const benefits = [labels.intakeBenefit, product.guide.followup, request.followup, labels.handoverBenefit];
  const steps = labels.stages.map(([label, summary, title], index) => ({
    id: koreanSteps[index].id, label, summary, role: summary, title: [title],
    description: descriptions[index], takeaway: benefits[index],
  }));
  return {
    steps,
    nav: copy.workflowTitle,
    heading: copy.workflowTitle,
    intro,
    motion: labels.motion,
    motionOn: labels.motion,
    aside: request.summary,
    panelLabel: (label: string) => `${incident.id} · ${request.location} · ${request.question} · ${label}`,
    product,
    room: request.location,
    floorNumber: null,
    floorTitle: request.location,
    floorDetail: request.topic,
    buildingAlt: product.building,
    manual: labels.manual,
    instruction: labels.instruction,
    manualAlt: `${labels.manual} · ${request.topic} · ${labels.instruction}`,
    manager: labels.manager,
    technician: labels.technician,
    visit: request.label,
    handoffAlt: assign,
    log: labels.log,
    logIssue: request.location,
    logAlt: `${labels.log} · ${incident.id} · ${request.summary}`,
    intakeLocation: product.location,
    next: labels.next,
    nextAction: product.assign,
    received: request.status,
    answer: request.answer,
    source: `${labels.manual} · ${request.category}`,
    checkLocation: product.location,
    issue: product.type,
    detail: request.topic,
    assignAction: product.assign,
    siteAction: request.label,
    sameCard: product.requestNumber,
    assignedLocation: product.location,
    assigned: product.assigned,
    sent: product.notified,
    historyTitle: request.topic,
    history: [
      [request.status, request.location],
      [product.guide.status, labels.manual],
      [product.assigned, labels.technician],
      [product.notified, labels.log],
    ],
    remaining: labels.next,
    remainingAction: labels.instruction,
  };
}

export type Workflow = ReturnType<typeof getWorkflow>;
