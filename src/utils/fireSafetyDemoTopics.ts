import { fireSafetyLanguages } from './fireSafetyLocales.js';

export const demoTopics = ['parking', 'cooling', 'schedule', 'cost', 'repeat'] as const;
export type DemoTopic = typeof demoTopics[number];
type TopicCopy = Record<DemoTopic | 'add', string>;

const labels: Record<string, TopicCopy> = {
  'ko': {
    repeat: '공용부 고장 재접수와 후속 확인',
    parking: '방문객 주차 안내', cooling: '냉방 민원 접수와 교대 인계', schedule: '주말 작업 승인 절차',
    cost: '도입 비용과 연동 범위', add: '시연 주제 추가',
  },
  'en': {
    repeat: 'Recurring faults in shared areas and follow-up',
    parking: 'Visitor parking guidance', cooling: 'Cooling requests and shift handover', schedule: 'Weekend work approvals',
    cost: 'Setup costs and integrations', add: 'Add a demo topic',
  },
  'de': {
    repeat: 'Wiederholte Störungen in Gemeinschaftsbereichen nachverfolgen',
    parking: 'Besucherparken', cooling: 'Kühlungsstörungen und Schichtübergabe', schedule: 'Freigabe von Wochenendarbeiten',
    cost: 'Einrichtungskosten und Schnittstellen', add: 'Thema für die Demo hinzufügen',
  },
  'fr': {
    repeat: 'Suivi des pannes récurrentes dans les parties communes',
    parking: 'Stationnement des visiteurs', cooling: 'Climatisation et relève des équipes', schedule: 'Autorisation de travaux le week-end',
    cost: 'Coût de mise en place et intégrations', add: 'Ajouter un sujet pour la démo',
  },
  'ja': {
    repeat: '共用部の不具合の再受付と対応確認',
    parking: '来訪者の駐車案内', cooling: '冷房不調の受付と引き継ぎ', schedule: '週末作業の承認手順',
    cost: '導入費用とシステム連携', add: 'デモで確認したい項目を追加',
  },
  'zh-Hant': {
    repeat: '公用地方重複報修與跟進',
    parking: '訪客泊車指引', cooling: '冷氣不足個案的接報與交更', schedule: '週末工程審批流程',
    cost: '導入費用及系統對接', add: '加入示範主題',
  },
  'ar': {
    repeat: 'متابعة الأعطال المتكررة في المرافق المشتركة',
    parking: 'إرشادات مواقف الزوار', cooling: 'بلاغات التبريد والتسليم بين المناوبات', schedule: 'اعتماد أعمال نهاية الأسبوع',
    cost: 'تكلفة الإعداد وربط الأنظمة', add: 'إضافة موضوع للعرض التوضيحي',
  },
  'nb': {
    repeat: 'Oppfølging av gjentatte feil i fellesarealer',
    parking: 'Besøksparkering', cooling: 'Kjøleproblemer og vaktskifte', schedule: 'Godkjenning av helgearbeid',
    cost: 'Oppstartskostnader og integrasjoner', add: 'Legg til et tema for demoen',
  },
  'da': {
    repeat: 'Opfølgning på gentagne fejl i fællesarealer',
    parking: 'Gæsteparkering', cooling: 'Køleproblemer og vagtskifte', schedule: 'Godkendelse af weekendarbejde',
    cost: 'Opstartsomkostninger og integrationer', add: 'Tilføj et emne til demoen',
  },
  'nl': {
    repeat: 'Terugkerende defecten in gemeenschappelijke delen opvolgen',
    parking: 'Bezoekersparkeren', cooling: 'Koelproblemen en overdracht bij ploegwissel', schedule: 'Goedkeuring van weekendwerk',
    cost: 'Inrichtingskosten en koppelingen', add: 'Onderwerp toevoegen aan de demo',
  },
  'sv': {
    repeat: 'Uppföljning av återkommande fel i gemensamma utrymmen',
    parking: 'Besöksparkering', cooling: 'Kylproblem och skiftöverlämning', schedule: 'Godkännande av helgarbete',
    cost: 'Startkostnader och integrationer', add: 'Lägg till ett ämne för demonstrationen',
  },
  'fi': {
    repeat: 'Yhteisten tilojen toistuvien vikojen seuranta',
    parking: 'Vieraspysäköinti', cooling: 'Jäähdytysongelmat ja vuoronvaihto', schedule: 'Viikonlopputöiden hyväksyntä',
    cost: 'Käyttöönottokustannukset ja integraatiot', add: 'Lisää aihe esittelyyn',
  },
  'it': {
    repeat: 'Gestione dei guasti ricorrenti nelle parti comuni',
    parking: 'Parcheggio visitatori', cooling: 'Problemi di climatizzazione e cambio turno', schedule: 'Autorizzazione dei lavori nel fine settimana',
    cost: 'Costi di avvio e integrazioni', add: 'Aggiungi un argomento per la demo',
  },
  'he': {
    repeat: 'מעקב אחר תקלות חוזרות בשטחים משותפים',
    parking: 'הנחיות לחניית מבקרים', cooling: 'תקלות מיזוג והעברה בין משמרות', schedule: 'אישור עבודות בסוף השבוע',
    cost: 'עלויות הקמה וחיבור למערכות', add: 'הוספת נושא להדגמה',
  },
  'es': {
    repeat: 'Seguimiento de averías recurrentes en zonas comunes',
    parking: 'Aparcamiento de visitantes', cooling: 'Incidencias de climatización y relevo de turno', schedule: 'Autorización de trabajos en fin de semana',
    cost: 'Costes de implantación e integraciones', add: 'Añadir un tema a la demostración',
  },
  'is': {
    repeat: 'Eftirfylgni með endurteknum bilunum í sameign',
    parking: 'Gestabílastæði', cooling: 'Kælivandamál og vaktaskipti', schedule: 'Samþykki fyrir helgarvinnu',
    cost: 'Stofnkostnaður og kerfistengingar', add: 'Bæta við efni fyrir kynninguna',
  },
  'pt': {
    repeat: 'Acompanhamento de avarias recorrentes nas partes comuns',
    parking: 'Estacionamento de visitantes', cooling: 'Problemas de climatização e passagem de turno', schedule: 'Autorização de trabalhos ao fim de semana',
    cost: 'Custos de implementação e integrações', add: 'Adicionar um tema à demonstração',
  },
};

const hotelCooling: Record<string, string> = {
  ko: '호텔 객실 냉방 불편 접수와 프런트·시설팀 인계',
  en: 'Handing a hotel room cooling issue from the front desk to engineering',
  ja: '客室の冷房トラブルをフロントから設備担当へ引き継ぐ',
  'zh-Hant': '客房冷氣報修及前台與工程部的交接',
  de: 'Klimaanlage im Hotelzimmer – Übergabe an die Haustechnik',
  fr: 'Climatisation en chambre – relais entre la réception et la maintenance',
  ar: 'إحالة بلاغ ضعف تبريد الغرفة من الاستقبال إلى صيانة الفندق',
  nb: 'Svak kjøling på hotellrommet – fra resepsjonen til teknisk avdeling',
  da: 'Utilstrækkelig køling på hotelværelset – fra reception til teknisk afdeling',
  nl: 'Een slecht werkende airco in de hotelkamer doorgeven aan de technische dienst',
  sv: 'Svag kylning på hotellrummet – från receptionen till fastighetsteknikern',
  fi: 'Hotellihuoneen heikko jäähdytys – vastaanotosta huollolle',
  it: 'Climatizzazione in camera – passaggio dalla reception alla manutenzione',
  he: 'העברת תלונה על קירור חלש בחדר המלון מהקבלה לצוות התחזוקה',
  es: 'Cómo pasar un aviso de climatización en la habitación a mantenimiento',
  is: 'Lítil kæling á hótelherbergi – frá móttöku til viðhaldsteymis',
  pt: 'Como encaminhar uma falha no ar condicionado do quarto para a manutenção',
};

const handoverTopics: Record<string, string> = {
  ko: '스터디카페 좌석 이동 후 조명 재점검 인계',
  ja: 'シェアオフィスで夜間に再発した照明の不具合の引き継ぎ',
  'zh-Hant': '停車場走道照明重複報修與交班',
  en: 'Handing over a recurring cooling issue in a terminal shop',
  de: 'Schichtübergabe bei erneuter Kühlstörung im Laden am Flughafen',
};

export function topicCopy(locale: string, source?: string) {
  const copy = labels[locale] ?? labels.ko;
  if (source === 'site_handover' && handoverTopics[locale]) return { ...copy, repeat: handoverTopics[locale] };
  if (source === 'hotel_desk' && hotelCooling[locale]) return { ...copy, cooling: hotelCooling[locale] };
  if (source === 'maintenance_plan') {
    if (locale === 'sv') return { ...copy, cooling: 'Följa upp en felanmälan om rum 5 vid skiftbyte' };
    if (locale === 'da') return { ...copy, cooling: 'Opfølgning på en fejlmelding om lokale 5 ved vagtskifte' };
  }
  if (source === 'after_hours_hvac_guide') {
    if (locale === 'ko') return { ...copy, cooling: '냉난방 연장 신청과 고장 접수를 구분하는 방법' };
    if (locale === 'en') return { ...copy, cooling: 'Distinguishing after-hours HVAC requests from equipment faults' };
  }
  return copy;
}

export function directTopic(search: string): DemoTopic | undefined {
  const params = new URLSearchParams(search);
  return demoTopics.find(id => params.get('topic') === id);
}

// Suggested text is always local copy, never content taken from the address bar.
export function suggestedTopic(search: string): DemoTopic | undefined {
  const direct = directTopic(search);
  if (direct) return direct;
  const params = new URLSearchParams(search);
  const source = params.get('utm_source');
  if (source === 'product_demo') {
    const content = params.get('utm_content');
    return demoTopics.find(id => id !== 'cost' &&
      fireSafetyLanguages.some(({ code }) => content === code.toLowerCase() + '_' + id));
  }
  if (source === 'adoption_guide') return 'cost';
  if (['demo_mp4', 'demo_video'].includes(source ?? '')) return 'cooling';
}

export function appendDemoTopic(current: string, label: string) {
  const included = current.split('\n').some(line => line.trim() === label);
  const next = current + (current && !current.endsWith('\n') ? '\n' : '') + label;
  return { included, next: included || next.length > 1000 ? current : next };
}
