import qrcode from 'qrcode-generator';
import { escapeHtml as esc } from './sharing.js';
import { readWalkthrough } from './walkthrough.js';
import { commonAreaCopy, intakeDemoUrl } from './common-area.js';
import { lightingCopy } from './repeat-exercise.js';

// The second language describes the same eight fields. Only one set of boxes
// is filled in, so both teams can use the same copy at shift handover.
const controls = {
  ko: ['함께 표시할 언어', '한국어만', '두 언어로 요청서 만들기'],
  en: ['Second language on the form', 'English only', 'Create a bilingual request form'],
  de: ['Zweite Sprache im Formular', 'Nur Deutsch', 'Zweisprachiges Formular erstellen'],
  fr: ['Deuxième langue du formulaire', 'Français uniquement', 'Créer un formulaire bilingue'],
  ja: ['併記する言語', '日本語のみ', '2言語併記の依頼書を作成'],
  'zh-Hant': ['表格第二語言', '只用繁體中文', '製作雙語報修表'],
  ar: ['اللغة الثانية في النموذج', 'العربية فقط', 'إنشاء نموذج طلب صيانة بلغتين'],
  nb: ['Andre språk på skjemaet', 'Bare norsk bokmål', 'Lag et tospråklig skjema'],
  da: ['Andet sprog på blanketten', 'Kun dansk', 'Lav en tosproget blanket'],
  nl: ['Tweede taal op het formulier', 'Alleen Nederlands', 'Maak een tweetalig formulier'],
  sv: ['Andra språk på blanketten', 'Endast svenska', 'Skapa en tvåspråkig blankett'],
  fi: ['Lomakkeen toinen kieli', 'Vain suomi', 'Luo kaksikielinen lomake'],
  it: ['Seconda lingua del modulo', 'Solo italiano', 'Crea un modulo bilingue'],
  he: ['שפה נוספת בטופס', 'עברית בלבד', 'יצירת טופס בקשת תחזוקה דו־לשוני'],
  es: ['Segundo idioma del formulario', 'Solo español', 'Crear un formulario bilingüe'],
  is: ['Annað tungumál á eyðublaðinu', 'Aðeins íslenska', 'Búa til tvítyngt eyðublað'],
  pt: ['Segundo idioma do formulário', 'Apenas português', 'Criar um formulário bilingue'],
};

const coolingExample = {
  ko: '냉방 민원 작성 예시', en: 'Sample cooling request', de: 'Beispiel für eine Kühlungsstörung',
  fr: 'Exemple de signalement de climatisation', ja: '冷房の不具合の記入例', 'zh-Hant': '冷氣報修填寫範例',
  ar: 'مثال على طلب صيانة التكييف', nb: 'Eksempel på en melding om svak kjøling',
  da: 'Eksempel på en fejlmelding om køling', nl: 'Voorbeeldmelding over de koeling',
  sv: 'Exempel på felanmälan av kylning', fi: 'Esimerkki jäähdytyksen vikailmoituksesta',
  it: 'Esempio di segnalazione per il climatizzatore', he: 'דוגמה לדיווח על תקלה במיזוג',
  es: 'Ejemplo de aviso sobre el aire acondicionado', is: 'Dæmi um tilkynningu um ónóga kælingu',
  pt: 'Exemplo de pedido sobre o ar condicionado',
};

// Let the second reader recognize the switch in their own language.
const showFirst = {
  ko: '한국어 먼저 보기', en: 'Show English first', de: 'Deutsch zuerst anzeigen',
  fr: 'Afficher le français en premier', ja: '日本語を先に表示', 'zh-Hant': '先顯示繁體中文',
  ar: 'عرض العربية أولًا', nb: 'Vis norsk bokmål først', da: 'Vis dansk først',
  nl: 'Nederlands eerst tonen', sv: 'Visa svenska först', fi: 'Näytä suomi ensin',
  it: 'Mostra prima l’italiano', he: 'הצגת עברית תחילה', es: 'Mostrar español primero',
  is: 'Sýna íslensku fyrst', pt: 'Mostrar português primeiro',
};

function sourceQr(url) {
  const code = qrcode(0, 'M');
  code.addData(url, 'Byte');
  code.make();
  return code.createDataURL(3, 12);
}

export function bilingualExample(code, path) {
  const other = code === 'en' ? 'es' : 'en';
  return { label: controls[code][2], url: path + '#with=' + other };
}

export function renderIntakeOptions(code, canonical, languages, readCopy) {
  const [label, single] = controls[code];
  const options = [];
  const variants = {};
  for (const item of languages) {
    const copy = readCopy(item.code);
    const primary = item.code === code;
    const key = primary ? '' : item.code.toLowerCase();
    if (!primary) {
      options.push(`<option value="${key}" lang="${item.code}" dir="auto">${esc(item.label)}</option>`);
    }
    const url = canonical + (primary ? '' : '#with=' + key);
    variants[key] = {
      lang: item.code, dir: item.direction ?? 'ltr', title: copy.title, heading: copy.fieldsTitle,
      example: readWalkthrough(item.code).title, examplePath: item.path + '#product-demo', swap: showFirst[item.code],
      intro: copy.intro, notice: copy.emergency, fields: copy.fields.map(([field]) => field),
      cooling: !primary && copy.publishedExample ? {
        label: coolingExample[item.code], title: copy.exampleTitle, note: copy.exampleNote,
        values: copy.publishedExample, url: intakeDemoUrl(item),
      } : undefined,
      repeat: commonAreaCopy(item),
      lighting: primary ? undefined : lightingCopy(item),
      url, image: sourceQr(url),
    };
  }
  return {
    picker: `<div class="intake-pair" hidden>
          <label for="second-language">${esc(label)}</label>
          <select id="second-language" autocomplete="off">
            <option value="">${esc(single)}</option>
            ${options.join('\n            ')}
          </select>
          <a class="intake-swap" hidden><span aria-hidden="true">⇄</span> <bdi></bdi></a>
        </div>
        <div class="intake-examples" hidden>
          <a href="${variants[''].examplePath}">${esc(variants[''].example)}</a>
          <a class="intake-second-example"></a>
        </div>`,
    shortcut: `<a class="intake-jump" href="#example-title">${esc(coolingExample[code])}</a>`,
    source: `<footer class="intake-source" dir="ltr">
        <img src="${variants[''].image}" width="108" height="108" alt="">
        <div><b lang="en">BigPlanner Partners</b><br><a href="${canonical}">${canonical}</a></div>
      </footer>`,
    data: `<script type="application/json" id="intake-languages">${JSON.stringify(variants).replaceAll('<', '\\u003c')}</script>`,
  };
}
