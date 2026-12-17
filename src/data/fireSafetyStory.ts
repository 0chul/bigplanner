export const FIRE_SAFETY_INCIDENT = {
  id: 'DEMO-012',
  building: '가상 빌딩',
  floor: '5F',
  location: '가상 빌딩 · 5층 공용 회의실',
  message: '5층 공용 회의실인데 냉방이 잘 안 돼요.',
  contact: '010-****-0000',
  image: '/images/fire-safety-building.webp',
} as const;

export const FIRE_SAFETY_STORY_STEPS = [
  {
    id: 'fa-story-step-1',
    label: '민원 접수',
    summary: '장소와 증상 기록',
    role: '민원 접수 내역',
    title: ['민원 발생 장소와 증상을', '한눈에 확인합니다.'],
    description: '챗봇은 입주사가 남긴 내용을 ‘5층 공용 회의실 냉방 불량’으로 정리하고 연락처도 함께 기록합니다.',
    takeaway: '방재실에서 위치나 연락처를 다시 묻는 일이 줄어듭니다.',
  },
  {
    id: 'fa-story-step-2',
    label: '초기 안내',
    summary: '건물 매뉴얼에 따라 답변',
    role: '입주사에 보낸 답변',
    title: ['입주사에 점검 절차를', '바로 안내합니다.'],
    description: '챗봇이 입주사에 접수번호를 알려 주고, 건물 매뉴얼에 따라 시설팀에 점검을 요청하겠다고 답합니다.',
    takeaway: '입주사는 방재실에 다시 전화하지 않아도 접수 여부를 알 수 있습니다.',
  },
  {
    id: 'fa-story-step-3',
    label: '담당자 지정',
    summary: '시설팀에 점검 요청',
    role: '시설팀 전달 내역',
    title: ['접수한 내용 그대로', '시설팀에 전달합니다.'],
    description: '방재실 근무자가 접수 내역을 보고 시설팀 담당자를 지정합니다. 담당자는 현장에 가기 전에 위치와 증상, 연락처를 확인할 수 있습니다.',
    takeaway: '시설팀에 점검을 요청할 때 민원 내용을 다시 옮겨 적을 필요가 없습니다.',
  },
  {
    id: 'fa-story-step-4',
    label: '인수인계',
    summary: '미처리 건과 담당자 확인',
    role: '근무일지',
    title: ['교대할 때는', '미처리 건을 인계합니다.'],
    description: '다음 근무자는 접수번호로 입주사에 안내한 내용과 담당자를 확인합니다. 5층 회의실 건은 시설팀에 점검을 요청한 상태라 결과를 확인해야 합니다.',
    takeaway: '교대할 때 메신저 대화를 일일이 찾아볼 필요가 없습니다.',
  },
] as const;
