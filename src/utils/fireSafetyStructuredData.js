import { fireSafetyPath, siteOrigin } from './fireSafetyLocales.js';

function normalizeFaqList(faqs = []) {
  return faqs
    .map((item) => {
      if (Array.isArray(item)) return { q: item[0], a: item[1] };
      if (item && typeof item === 'object') return { q: item.q, a: item.a };
      return null;
    })
    .filter((item) => item?.q && item?.a);
}

function normalizeHowToSteps(steps = []) {
  return steps
    .map((item) => {
      if (Array.isArray(item)) return { name: item[0], text: item[1] };
      if (item && typeof item === 'object') return { name: item.title || item.name, text: item.text || item.description };
      return null;
    })
    .filter((item) => item?.name && item?.text);
}

export function fireSafetyProductStructuredData({
  code,
  url,
  title,
  description,
  requestPath = 'request/',
  videoPath,
  handoverPath,
  workloadPath,
  image,
  faqs = [],
  steps = [],
  howToName,
  videoMeta,
}) {
  const productUrl = siteOrigin + fireSafetyPath;
  const pageId = `${url}#page`;
  const serviceId = `${productUrl}#tenant-service-desk`;
  const softwareId = `${productUrl}#software`;
  const orgId = `${siteOrigin}/#organization`;
  const breadcrumbId = `${url}#breadcrumb`;
  const isKorean = code === 'ko';
  const primaryImage = image || `${siteOrigin}/images/fire-safety-organic-og.jpg`;

  const organization = {
    '@type': 'Organization',
    '@id': orgId,
    name: '빅플래너파트너스',
    alternateName: 'BIGPLANNER PARTNERS',
    url: `${siteOrigin}/`,
    logo: {
      '@type': 'ImageObject',
      url: `${siteOrigin}/images/bigplanner-logo.png`,
    },
    telephone: '+82-2-790-0799',
    email: 'bigplanner0799@gmail.com',
    address: {
      '@type': 'PostalAddress',
      streetAddress: '회나무로 13가길 16 어반메시남산 C동 102호',
      addressLocality: '용산구',
      addressRegion: '서울특별시',
      addressCountry: 'KR',
    },
    sameAs: [
      'https://blog.naver.com/bigplannerpartners',
      'https://saaskr.com/saas/bigplanner-co-kr',
      'https://github.com/0chul/bigplanner',
    ],
  };

  const service = {
    '@type': 'Service',
    '@id': serviceId,
    name: isKorean ? '방재실 AI 민원 도우미' : 'BigPlanner Partners Facilities AI',
    alternateName: isKorean
      ? ['BigPlanner Partners Facilities AI', '빌딩 방재실 VOC 챗봇', '건물관리 AI 민원 접수 도우미']
      : '방재실 AI 민원 도우미',
    url: productUrl,
    serviceType: isKorean
      ? '상업용 빌딩 방재실·관리사무소 AI 민원 응대 및 접수 관리 구축'
      : 'AI tenant service desk setup and facilities operations support',
    category: 'Facilities Management AI & Tenant Request Automation',
    areaServed: isKorean
      ? { '@type': 'Country', name: 'KR' }
      : 'Worldwide',
    audience: {
      '@type': 'BusinessAudience',
      audienceType: isKorean
        ? '빌딩 관리(FM/PM) 기업, 오피스·상업시설·지식산업센터 관리사무소 및 방재실'
        : 'Commercial property managers, facilities teams, and building managing agents',
    },
    provider: { '@id': orgId },
    sameAs: 'https://saaskr.com/saas/bigplanner-co-kr',
    offers: {
      '@type': 'Offer',
      url: isKorean ? `${url}#demo-request` : new URL(requestPath, url).href,
      priceCurrency: isKorean ? 'KRW' : 'USD',
      availability: 'https://schema.org/InStock',
      description: isKorean
        ? '건물 수, 매뉴얼 범위, 시스템 연동 및 운영지원 범위에 따라 개별 견적으로 제안합니다.'
        : 'Quoted per project based on building count, operating manuals, integrations, and support scope.',
    },
  };

  const software = {
    '@type': 'SoftwareApplication',
    '@id': softwareId,
    name: isKorean ? '방재실 AI 민원 도우미' : 'BigPlanner Partners Facilities AI',
    applicationCategory: 'BusinessApplication',
    operatingSystem: 'Web, Mobile Web',
    inLanguage: code,
    url: productUrl,
    image: primaryImage,
    description,
    provider: { '@id': orgId },
    featureList: isKorean
      ? [
          '건물 운영 매뉴얼 기반 주차·시설 이용 24시간 AI 자동 안내',
          '위치·민원 유형·회신 연락처의 접수 카드 자동 구조화',
          '관리자 화면에서 담당자 지정 및 교대 인수인계 이력 추적',
          '기존 방재실 전화·업무 채널과 병행 운영 및 긴급 사안 담당자 연계',
        ]
      : [
          'Building-manual guidance for routine visitor parking and facility questions',
          'Structured maintenance and HVAC intake cards with location and contact details',
          'Supervisor review, staff assignment, and shift handover history tracking',
        ],
  };

  const breadcrumb = {
    '@type': 'BreadcrumbList',
    '@id': breadcrumbId,
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: isKorean ? '홈' : 'Home',
        item: `${siteOrigin}/`,
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: isKorean ? '서비스' : 'Services',
        item: `${siteOrigin}/service/`,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: isKorean ? '방재실 AI 민원 도우미' : title,
        item: url,
      },
    ],
  };

  const webPage = {
    '@type': 'WebPage',
    '@id': pageId,
    url,
    name: title,
    description,
    inLanguage: code,
    dateModified: '2026-12-12',
    isPartOf: {
      '@type': 'WebSite',
      '@id': `${siteOrigin}/#website`,
      name: '빅플래너파트너스 | BIGPLANNER PARTNERS',
      url: `${siteOrigin}/`,
    },
    primaryImageOfPage: {
      '@type': 'ImageObject',
      url: primaryImage,
    },
    breadcrumb: { '@id': breadcrumbId },
    significantLink: [videoPath, handoverPath, workloadPath]
      .filter(Boolean)
      .map((resource) => siteOrigin + resource),
    mainEntity: { '@id': serviceId },
    about: [{ '@id': serviceId }, { '@id': softwareId }],
    ...(isKorean
      ? {
          speakable: {
            '@type': 'SpeakableSpecification',
            cssSelector: ['.fa-aeo-answer', '#fa-story-title', '.fa-faq-list summary', '.fa-faq-list details > p'],
          },
        }
      : {}),
  };

  const graph = [organization, service, software, breadcrumb, webPage];

  // The Korean landing page links to the watch page without embedding a player.
  if (!isKorean && videoMeta?.contentUrl && videoMeta?.thumbnailUrl) {
    graph.push({
      '@type': 'VideoObject',
      '@id': `${siteOrigin}${videoPath || '/fire-safety-ai/demo-video/'}#video`,
      name: videoMeta.name,
      description: videoMeta.description,
      thumbnailUrl: videoMeta.thumbnailUrl,
      contentUrl: videoMeta.contentUrl,
      uploadDate: videoMeta.uploadDate,
      duration: videoMeta.duration,
      inLanguage: 'ko',
      caption: {
        '@type': 'MediaObject',
        contentUrl: new URL('demo.vtt', url).href,
        encodingFormat: 'text/vtt',
        inLanguage: code,
      },
    });
  }

  const normalizedFaqs = normalizeFaqList(faqs);
  if (normalizedFaqs.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': `${url}#faq`,
      inLanguage: code,
      mainEntity: normalizedFaqs.map(({ q, a }) => ({
        '@type': 'Question',
        name: q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: a,
        },
      })),
    });
  }

  const normalizedSteps = normalizeHowToSteps(steps);
  if (normalizedSteps.length > 0) {
    graph.push({
      '@type': 'HowTo',
      '@id': `${url}#howto`,
      name: howToName || (isKorean ? '방재실 AI 민원 도우미 도입 및 운영 절차' : 'How to deploy BigPlanner Partners Facilities AI'),
      description,
      inLanguage: code,
      step: normalizedSteps.map((step, index) => ({
        '@type': 'HowToStep',
        position: index + 1,
        name: step.name,
        text: step.text,
      })),
    });
  }

  const data = {
    '@context': 'https://schema.org',
    '@graph': graph,
  };

  return JSON.stringify(data).replaceAll('<', '\\u003c');
}
