import { readFileSync } from 'node:fs';
import { facilitiesEmail, fireSafetyLanguages, siteOrigin } from '../../src/utils/fireSafetyLocales.js';
import { escapeHtml as esc } from './sharing.js';

const proposal = JSON.parse(readFileSync(new URL('../../src/data/fireSafetyProposal.json', import.meta.url), 'utf8'));
const inquiry = {
  ...JSON.parse(readFileSync(new URL('../../src/data/fireSafetyInquiry.json', import.meta.url), 'utf8')),
  ...JSON.parse(readFileSync(new URL('../../src/data/fireSafetyInquiryEurope.json', import.meta.url), 'utf8')),
};

const composeLabel = {
  ko: '이 내용으로 메일 쓰기', en: 'Draft an email with this request',
  'zh-Hant': '用這段文字撰寫電郵', ja: 'この内容でメールを作成',
  ar: 'كتابة رسالة بريد بهذا الطلب', he: 'כתיבת מייל עם נוסח הבקשה',
  fr: 'Préparer un e-mail avec ce texte', de: 'E-Mail mit diesem Text verfassen',
  it: 'Scrivi un’email con questo testo', es: 'Redactar un correo con este texto',
  pt: 'Escrever um e-mail com este texto', nl: 'Schrijf een e-mail met deze tekst',
  nb: 'Skriv en e-post med denne teksten', da: 'Skriv en mail med denne tekst',
  fi: 'Kirjoita viesti tällä tekstillä', sv: 'Skriv ett mejl med den här texten',
  is: 'Skrifa tölvupóst með þessum texta',
};
export const integrationCopy = {
  ...JSON.parse(readFileSync(new URL('./integration-eu.json', import.meta.url), 'utf8')),
  ko: {
    title: '방재실 AI와 기존 관리대장, 어디까지 연동할까요?',
    example: '입주사가 “5층 회의실이 더워요”라고 전화합니다. 방재실은 엑셀에 적고 시설팀에 다시 전달합니다. 이 한 건을 다음 근무자가 인계받는 과정까지 따라가 보세요.',
    questions: ['챗봇이 위치와 증상을 접수한 뒤 방재실에서 다시 입력할 항목은 무엇인가요?', '다음 근무자는 담당자와 마지막 조치 내용을 어디서 확인하나요?', '기존 시스템과 연결하려면 어떤 추가 개발이 필요하며 초기 비용과 월 운영비는 각각 얼마인가요?'],
    request: '오피스 한 곳에서 엑셀 관리대장을 계속 쓰려고 합니다. 냉방 민원 한 건을 다음 근무자에게 넘길 때까지 시연해 주세요. 수기로 남는 작업과 연동 비용도 궁금합니다.',
  },
  en: {
    title: 'Can an AI helpdesk work with our existing maintenance log?',
    example: 'A tenant reports a warm meeting room. The desk logs it in a spreadsheet, then calls a technician. Before connecting the systems, follow that request through a shift change.',
    questions: ['Which details would staff still need to enter twice?', 'Where will the next shift see the assignee and the latest update?', 'Which connections need custom work, and what are the one-time and recurring costs?'],
    request: 'We want to keep our spreadsheet. Please show us how a cooling request reaches the next shift, which steps stay manual and what integration would cost.',
  },
  ja: {
    title: '設備管理の台帳を残したままAIを導入できますか？',
    example: '「5階の会議室が暑い」と入居者から連絡が入りました。防災センターでExcelの台帳に記入し、設備担当者に電話します。この一件を次の勤務者に引き継ぐまで追ってみましょう。',
    questions: ['チャットボットで受け付けた後、どの項目を台帳に再入力する必要がありますか？', '次の勤務者は担当者と直近の対応内容をどこで確認しますか？', '追加開発が必要な連携はどれですか？初期費用と月々の運用費はいくらですか？'],
    request: '現在のExcel台帳を使い続けたいと考えています。冷房の不具合を受け付けてから引き継ぐまでの流れを実演し、手作業で残る部分と連携費用を教えてください。',
  },
  'zh-Hant': {
    title: '引入 AI 客服後，還能沿用現有的維修紀錄表嗎？',
    example: '租戶來電說五樓會議室太熱。管理處先把資料記在 Excel，再致電通知維修人員。試跟進這宗個案，看看同事如何交更。',
    questions: ['聊天機械人接報後，哪些資料仍要人手再輸入一次？', '接更的同事在哪裏查看負責人和最新進度？', '哪些系統連接需要額外開發？一次性費用和每月營運費用各是多少？'],
    request: '我們想沿用現有的 Excel 紀錄表。請示範冷氣報修從接報到交更的過程，並說明哪些步驟仍需人手處理，以及系統整合的費用。',
  },
  ar: {
    title: 'هل يمكن ربط مساعد الذكاء الاصطناعي بسجل الصيانة الحالي؟',
    example: 'أبلغ مستأجر عن ارتفاع الحرارة في قاعة الاجتماعات. سجّل الموظف البلاغ في جدول إكسل ثم اتصل بالفني. تتبّعوا مسار البلاغ حتى تسليمه إلى المناوبة التالية.',
    questions: ['ما البيانات التي سيحتاج الموظفون إلى إدخالها مرتين؟', 'أين يرى فريق المناوبة التالية اسم المسؤول وآخر إجراء اتُّخذ؟', 'ما جوانب الربط التي تتطلب تطويرًا إضافيًا؟ وكم تبلغ التكلفة الأولية والمصاريف الشهرية؟'],
    request: 'نرغب في الاستمرار باستخدام جدول إكسل الحالي. نود مشاهدة عرض يوضح انتقال بلاغ عن ضعف التبريد إلى المناوبة التالية، والخطوات التي ستبقى يدوية، وتكلفة الربط.',
  },
  he: {
    title: 'האם אפשר לחבר את עוזר הבינה המלאכותית ליומן התחזוקה הקיים?',
    example: 'שוכר מדווח שחם בחדר הישיבות. במוקד רושמים את הפנייה בגיליון אקסל ומתקשרים לטכנאי. כדאי לעקוב אחר הפנייה עד למסירתה למשמרת הבאה.',
    questions: ['אילו פרטים עדיין יצטרכו העובדים להזין פעמיים?', 'היכן יוכל הצוות במשמרת הבאה לראות מי מטפל בפנייה ומה העדכון האחרון?', 'אילו חיבורים דורשים פיתוח נוסף ומהן עלויות ההקמה והתפעול החודשי?'],
    request: 'אנחנו רוצים להמשיך לעבוד עם גיליון האקסל הקיים. נשמח לראות בהדגמה איך פנייה על בעיית מיזוג עוברת למשמרת הבאה, אילו שלבים יישארו ידניים וכמה יעלה החיבור.',
  },
};

const actions = {
  ko: ['시연 문의 예시', '문의 예시 복사', '복사했습니다'],
  en: ['Sample demo request', 'Copy request', 'Copied'],
  ja: ['デモ依頼文の例', '依頼文をコピー', 'コピーしました'],
  'zh-Hant': ['預約示範的查詢範例', '複製查詢內容', '已複製'],
  ar: ['نموذج لطلب عرض توضيحي', 'نسخ الطلب', 'تم النسخ'],
  he: ['דוגמה לבקשת הדגמה', 'העתקת הבקשה', 'הבקשה הועתקה'],
  de: ['Beispiel für eine Demoanfrage', 'Anfrage kopieren', 'Kopiert'],
  fr: ['Exemple de demande de démonstration', 'Copier la demande', 'Demande copiée'],
  it: ['Esempio di richiesta di demo', 'Copia la richiesta', 'Richiesta copiata'],
  es: ['Ejemplo de solicitud de demostración', 'Copiar solicitud', 'Solicitud copiada'],
  pt: ['Exemplo de pedido de demonstração', 'Copiar pedido', 'Pedido copiado'],
  nl: ['Voorbeeld van een demoaanvraag', 'Aanvraag kopiëren', 'Gekopieerd'],
  sv: ['Exempel på demoförfrågan', 'Kopiera förfrågan', 'Kopierad'],
  da: ['Eksempel på en demoforespørgsel', 'Kopiér forespørgsel', 'Kopieret'],
  nb: ['Eksempel på forespørsel om demo', 'Kopier forespørsel', 'Kopiert'],
  fi: ['Esimerkki esittelypyynnöstä', 'Kopioi pyyntö', 'Kopioitu'],
  is: ['Dæmi um beiðni um kynningu', 'Afrita beiðni', 'Afritað'],
};

export function integrationReview(code, demoLabel, rss = false) {
  const { path, direction = 'ltr' } = fireSafetyLanguages.find(lang => lang.code === code);
  const { title, example, questions, request } = integrationCopy[code];
  const [label, copy, copied] = actions[code];
  if (!title || !example || !request || !demoLabel || questions.length !== 3 || questions.some(q => !q.trim())) {
    throw new Error('Missing integration review text for ' + code);
  }
  const source = rss ? {
    utm_source: 'facilities_feed', utm_medium: 'rss',
    utm_campaign: code === 'ko' ? 'fire_safety_launch' : 'fire_safety_global',
    utm_content: 'integration_' + code.toLowerCase(),
  } : {};
  const destination = (rss ? siteOrigin : '') + path;
  const query = new URLSearchParams({ ...source, topic: 'cost' });
  const demo = esc(destination + '?' + query + '#demo-request');
  const pdf = esc(destination + '?' + query + '#proposal-request');
  const items = questions.map(question => '<li>' + esc(question) + '</li>').join('');
  const sample = `<strong>${esc(label)}</strong><blockquote>${esc(request)}</blockquote>`;
  const links = `<a href="${demo}">${esc(demoLabel)}</a>
        <a href="${pdf}">${esc(proposal[code].submit)} <bdi dir="ltr">(PDF)</bdi></a>`;
  if (rss) return `<div lang="${code}" dir="${direction}"><p>${esc(example)}</p><ol>${items}</ol>${sample}<p>${links.replace('</a>', '</a> · ')}</p></div>`;
  // Encode the published sample at build time. Neither form data nor query strings enter the email.
  const { subject, copy: copyAddress, copied: addressCopied } = inquiry[code];
  if (!composeLabel[code] || !subject || !copyAddress || !addressCopied) throw new Error('Missing contact labels: ' + code);
  const mail = 'mailto:' + facilitiesEmail + '?subject=' + encodeURIComponent(subject) + '&body=' + encodeURIComponent(request);
  return `<section id="integration-review" class="wrap library-section library-plan" aria-labelledby="integration-title">
      <div>
        <h2 id="integration-title">${esc(title)}</h2>
        <p>${esc(example)}</p>
        <ol>${items}</ol>
      </div>
      <div class="integration-sample">
        ${sample}
        <div class="integration-contact">
          <a class="button" href="${esc(mail)}">${esc(composeLabel[code])}</a>
          <button type="button" data-copy-request data-done="${esc(copied)}" hidden>${esc(copy)}</button>
        </div>
        <div class="integration-address">
          <bdi dir="ltr">${esc(facilitiesEmail)}</bdi>
          <button type="button" data-copy-address data-done="${esc(addressCopied)}" hidden>${esc(copyAddress)}</button>
        </div>
        <div role="status"></div>
        <div class="links">${code === 'ko' ? '<a href="/fire-safety-ai/#callback-request">전화 상담 요청</a>' : ''}${links}</div>
      </div>
    </section>`;
}
