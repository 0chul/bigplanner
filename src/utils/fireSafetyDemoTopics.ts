import { fireSafetyLanguages } from './fireSafetyLocales.js';

export const demoTopics = ['parking', 'cooling', 'schedule', 'cost'] as const;
export type DemoTopic = typeof demoTopics[number];
type TopicCopy = Record<DemoTopic | 'add', string>;

const labels: Record<string, TopicCopy> = {
  'ko': {
    parking: '방문객 주차 안내', cooling: '냉방 민원 접수와 교대 인계', schedule: '주말 작업 승인 절차',
    cost: '도입 비용과 연동 범위', add: '시연 주제 추가',
  },
  'en': {
    parking: 'Visitor parking guidance', cooling: 'Cooling requests and shift handover', schedule: 'Weekend work approvals',
    cost: 'Setup costs and integrations', add: 'Add a demo topic',
  },
  'de': {
    parking: 'Besucherparken', cooling: 'Kühlungsstörungen und Schichtübergabe', schedule: 'Freigabe von Wochenendarbeiten',
    cost: 'Einrichtungskosten und Schnittstellen', add: 'Thema für die Demo hinzufügen',
  },
  'fr': {
    parking: 'Stationnement des visiteurs', cooling: 'Climatisation et relève des équipes', schedule: 'Autorisation de travaux le week-end',
    cost: 'Coût de mise en place et intégrations', add: 'Ajouter un sujet pour la démo',
  },
  'ja': {
    parking: '来訪者の駐車案内', cooling: '冷房不調の受付と引き継ぎ', schedule: '週末作業の承認手順',
    cost: '導入費用とシステム連携', add: 'デモで確認したい項目を追加',
  },
  'zh-Hant': {
    parking: '訪客泊車指引', cooling: '冷氣不足個案的接報與交更', schedule: '週末工程審批流程',
    cost: '導入費用及系統對接', add: '加入示範主題',
  },
  'ar': {
    parking: 'إرشادات مواقف الزوار', cooling: 'بلاغات التبريد والتسليم بين المناوبات', schedule: 'اعتماد أعمال نهاية الأسبوع',
    cost: 'تكلفة الإعداد وربط الأنظمة', add: 'إضافة موضوع للعرض التوضيحي',
  },
  'nb': {
    parking: 'Besøksparkering', cooling: 'Kjøleproblemer og vaktskifte', schedule: 'Godkjenning av helgearbeid',
    cost: 'Oppstartskostnader og integrasjoner', add: 'Legg til et tema for demoen',
  },
  'da': {
    parking: 'Gæsteparkering', cooling: 'Køleproblemer og vagtskifte', schedule: 'Godkendelse af weekendarbejde',
    cost: 'Opstartsomkostninger og integrationer', add: 'Tilføj et emne til demoen',
  },
  'nl': {
    parking: 'Bezoekersparkeren', cooling: 'Koelproblemen en overdracht bij ploegwissel', schedule: 'Goedkeuring van weekendwerk',
    cost: 'Inrichtingskosten en koppelingen', add: 'Onderwerp toevoegen aan de demo',
  },
  'sv': {
    parking: 'Besöksparkering', cooling: 'Kylproblem och skiftöverlämning', schedule: 'Godkännande av helgarbete',
    cost: 'Startkostnader och integrationer', add: 'Lägg till ett ämne för demonstrationen',
  },
  'fi': {
    parking: 'Vieraspysäköinti', cooling: 'Jäähdytysongelmat ja vuoronvaihto', schedule: 'Viikonlopputöiden hyväksyntä',
    cost: 'Käyttöönottokustannukset ja integraatiot', add: 'Lisää aihe esittelyyn',
  },
  'it': {
    parking: 'Parcheggio visitatori', cooling: 'Problemi di climatizzazione e cambio turno', schedule: 'Autorizzazione dei lavori nel fine settimana',
    cost: 'Costi di avvio e integrazioni', add: 'Aggiungi un argomento per la demo',
  },
  'he': {
    parking: 'הנחיות לחניית מבקרים', cooling: 'תקלות מיזוג והעברה בין משמרות', schedule: 'אישור עבודות בסוף השבוע',
    cost: 'עלויות הקמה וחיבור למערכות', add: 'הוספת נושא להדגמה',
  },
  'es': {
    parking: 'Aparcamiento de visitantes', cooling: 'Incidencias de climatización y relevo de turno', schedule: 'Autorización de trabajos en fin de semana',
    cost: 'Costes de implantación e integraciones', add: 'Añadir un tema a la demostración',
  },
  'is': {
    parking: 'Gestabílastæði', cooling: 'Kælivandamál og vaktaskipti', schedule: 'Samþykki fyrir helgarvinnu',
    cost: 'Stofnkostnaður og kerfistengingar', add: 'Bæta við efni fyrir kynninguna',
  },
  'pt': {
    parking: 'Estacionamento de visitantes', cooling: 'Problemas de climatização e passagem de turno', schedule: 'Autorização de trabalhos ao fim de semana',
    cost: 'Custos de implementação e integrações', add: 'Adicionar um tema à demonstração',
  },
};

export function topicCopy(locale: string) {
  return labels[locale] ?? labels.ko;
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
