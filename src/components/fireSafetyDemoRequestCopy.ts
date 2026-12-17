import { DEMO_ROLES, type DemoFormValues, type DemoRole } from '../utils/fireSafetyDemo';

const englishRoles = {
  'head-office': 'Corporate office',
  site: 'On-site team',
  other: 'Other',
} satisfies Record<DemoRole, string>;

export const englishDemoFieldErrors = {
  company: 'Enter your company or organization’s name (up to 120 characters).',
  name: 'Enter your name (up to 80 characters).',
  email: 'Enter a valid email address.',
  role: 'Select the team you work with.',
  buildingCount: 'Enter a whole number from 1 to 100,000.',
  interests: 'Keep your message to 1,000 characters or fewer.',
  consent: 'To request a demo, check the box to agree to how we collect and use your information.',
} satisfies Record<keyof DemoFormValues, string>;

export const demoRequestCopy = {
  ko: {
    heading: '온라인 시연 신청',
    required: '필수 입력',
    introduction: '시연 일정은 이메일로 조율합니다.',
    legend: '시연 신청 정보',
    company: '회사·기관명',
    companyPlaceholder: '회사명 또는 건물명',
    name: '담당자 성함',
    namePlaceholder: '이름',
    role: '근무처',
    rolePlaceholder: '근무처 선택',
    roles: DEMO_ROLES,
    email: '연락받을 이메일',
    emailPlaceholder: 'demo@company.co.kr',
    buildingCount: '관리 건물 수',
    buildingCountPlaceholder: '예) 3',
    interests: '시연에서 보고 싶은 업무',
    interestsPlaceholder: '방문 주차 안내, 냉난방 민원 접수, 교대 시 미처리 건 인계 등',
    interestsHint: '민원인의 이름이나 연락처 등 개인정보와 내부 자료는 입력하지 마세요.',
    optional: '선택',
    website: '웹사이트',
    consent: '온라인 시연 신청을 위한 개인정보 수집·이용에 동의합니다.',
    consentRequired: '(필수)',
    submit: '시연 신청하기',
    submitting: '신청서를 보내고 있습니다',
    afterSubmit: '신청할 때 매뉴얼이나 민원 자료를 준비하지 않으셔도 됩니다.',
    validationSummary: '표시된 항목을 확인한 뒤 다시 신청해 주세요.',
    invalidRequest: '신청서를 보내지 못했습니다. 입력 내용을 확인한 뒤 다시 시도해 주세요.',
    failedRequest: '신청서를 보내지 못했습니다. 입력하신 내용은 그대로 남아 있으니 잠시 후 다시 시도해 주세요. 문제가 계속되면 아래 이메일로 문의해 주세요.',
    successLabel: '신청 완료',
    successTitle: '온라인 시연 신청을 받았습니다.',
    successText: '입력하신 이메일로 연락드려 시연 일정을 잡겠습니다.',
    emailLabel: '문의',
    reset: '새 신청서 작성',
    privacy: {
      title: '개인정보 수집·이용 안내',
      rows: [
        ['수집·이용 주체', '빅플래너파트너스'],
        ['이용 목적', '온라인 시연 신청 접수, 도입 상담 및 시연 일정 조율'],
        ['수집 항목', '회사·기관명, 담당자 성함, 이메일, 근무처 구분. 관리 건물 수와 시연에서 보고 싶은 업무는 입력한 경우에만 수집합니다.'],
        ['보유 기간', '접수일로부터 최대 90일. 삭제를 원하시면 아래 이메일로 요청할 수 있습니다.'],
        ['동의 거부', '동의를 거부할 수 있으며, 이 경우 온라인 시연 신청이 제한됩니다.'],
      ],
      contact: '문의·삭제 요청',
    },
  },
  en: {
    heading: 'Request an online demo',
    required: 'Required fields',
    introduction: 'We’ll email you to find a time that works for your team.',
    legend: 'Demo request details',
    company: 'Company or organization',
    companyPlaceholder: 'You can also use the name of the building you manage.',
    name: 'Your name',
    namePlaceholder: 'Full name',
    role: 'Which team do you work with?',
    rolePlaceholder: 'Select a team',
    roles: englishRoles,
    email: 'Email address',
    emailPlaceholder: 'you@example.com',
    buildingCount: 'How many buildings do you manage?',
    buildingCountPlaceholder: 'e.g., 3',
    interests: 'What would you like to see in the demo?',
    interestsPlaceholder: 'For example, logging AC issues, answering parking questions, or handing off open tickets',
    interestsHint: 'Please leave out personal details, including tenant contact information, and any internal documents.',
    optional: 'Optional',
    website: 'Website',
    consent: 'I agree that BigPlanner Partners may collect and use my personal information to process my demo request.',
    consentRequired: '(Required)',
    submit: 'Request a demo',
    submitting: 'Sending your request…',
    afterSubmit: 'You don’t need to share a handbook or any tenant records to request a demo.',
    validationSummary: 'Review the highlighted fields and try again.',
    invalidRequest: 'We couldn’t send your request. Check your entries and try again.',
    failedRequest: 'We couldn’t send your request. Your entries are still in the form. Try again in a moment or email us below.',
    successLabel: 'Demo request',
    successTitle: 'Thanks, we got your request.',
    successText: 'We’ll email you to schedule your demo.',
    emailLabel: 'Contact',
    reset: 'Start another request',
    privacy: {
      title: 'How we collect and use your personal information',
      rows: [
        ['Who collects and uses your information', 'BigPlanner Partners'],
        ['Why we use it', 'To handle your request, discuss how the chatbot would work in your building, and schedule an online demo.'],
        ['What we collect', 'Your company or organization, name, email address, and team. We also collect the number of buildings you manage and what you’d like to see in the demo if you fill in those optional fields.'],
        ['How long we keep it', 'Up to 90 days after we receive your request. To ask us to delete your information, email us at the address below.'],
        ['Your choice', 'You can decline. We need your consent to accept a demo request through this form.'],
      ],
      contact: 'Questions and deletion requests',
    },
  },
} as const;

type FormTextFields = keyof Omit<typeof demoRequestCopy.en, 'roles' | 'privacy'>;
export type DemoRequestFormTranslation = {
  form: Record<FormTextFields, string> & {
    roles: Readonly<Record<DemoRole, string>>;
    privacy: {
      title: string;
      rows: readonly (readonly string[])[];
      contact: string;
    };
  };
  errors: Record<keyof DemoFormValues, string>;
};
