import qrcode from 'qrcode-generator';
import { escapeHtml as esc } from './sharing.js';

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
      intro: copy.intro, notice: copy.emergency, fields: copy.fields.map(([field]) => field),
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
        </div>`,
    source: `<footer class="intake-source" dir="ltr">
        <img src="${variants[''].image}" width="108" height="108" alt="">
        <div><b lang="en">BigPlanner Partners</b><br><a href="${canonical}">${canonical}</a></div>
      </footer>`,
    data: `<script type="application/json" id="intake-languages">${JSON.stringify(variants).replaceAll('<', '\\u003c')}</script>`,
  };
}
