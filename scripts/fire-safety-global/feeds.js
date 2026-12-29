import { readFile, stat, writeFile } from 'node:fs/promises';
import path from 'node:path';
import {
  facilitiesHandoverPath,
  fireSafetyAdoptionPath,
  fireSafetyChecklistPath,
  fireSafetyEnglishAdoptionPath,
  fireSafetyEnglishAfterHoursPath,
  fireSafetyEnglishFaqPath,
  fireSafetyEnglishFeedPath,
  fireSafetyEnglishPath,
  fireSafetyEnglishVideoPath,
  fireSafetyKoreanFeedPath,
  fireSafetyKoreanAfterHoursPath,
  fireSafetyKoreanFaqPath,
  fireSafetyKoreanVideoPath,
  fireSafetyLanguages,
  fireSafetyPath,
  siteOrigin,
} from '../../src/utils/fireSafetyLocales.js';
import { maintenanceRequestResource } from './maintenance-intake.js';
import { repeatExerciseCopy } from './repeat-exercise-copy.js';
import { lightReports } from './repeat-exercise.js';
import { hotelDesks } from './hotel-desk.js';
import { parkingLanguages } from './visitor-parking.js';
import { maintenancePlanArticle } from './resource-library.js';
import { faqManualFor } from './faq-authoring.js';
import { escapeHtml } from './sharing.js';
import { pilotKits } from './pilot-kits.js';
import { publicationDate } from './publication-dates.js';
import { captionedDownload, readLocalizedProduct } from './video.js';
import { readWorkloadCopy } from './workload-calculator.js';
import { staffingArticle, staffingFile } from './maintenance-staffing.js';
import { readBrief } from './quote-request.js';
import { readWalkthrough, worksheetFor } from './walkthrough.js';
import { integrationCopy, integrationReview } from './integration.js';
import { renderScorecard, scorecardFile, scorecardText } from './demo-scorecard.js';

const practicePrompts = {
  ko: '교대 전에 한 줄로 남겨 보세요. 누가 몇 시에 회의실을 점검하나요?',
  en: 'Write one line for the next shift. Who will check the meeting room, and at what time?',
  de: 'Halten Sie für die nächste Schicht in einem Satz fest, wer den Besprechungsraum um welche Uhrzeit überprüft.',
  fr: 'Notez en une phrase pour la relève qui ira vérifier la salle de réunion et à quelle heure.',
  ja: '次の勤務者への引き継ぎとして、誰が何時に会議室を点検するかを一文で書いてみましょう。',
  'zh-Hant': '試寫一句交更備註，列明由誰在甚麼時間到會議室檢查。',
  ar: 'اكتبوا سطرًا للمناوبة التالية. من سيتولى فحص غرفة الاجتماعات، وفي أي ساعة؟',
  nb: 'Skriv én setning til neste vakt. Hvem skal sjekke møterommet, og når?',
  da: 'Skriv én sætning til næste vagt. Hvem skal tjekke mødelokalet, og hvornår?',
  nl: 'Noteer in één zin voor de volgende dienst wie de vergaderruimte controleert en hoe laat.',
  sv: 'Skriv en mening till nästa arbetspass. Vem ska kontrollera mötesrummet och vid vilken tid?',
  fi: 'Kirjoita seuraavalle vuorolle yhdellä lauseella, kuka tarkistaa kokoushuoneen ja mihin aikaan.',
  it: 'Scrivete in una riga per il turno successivo chi controllerà la sala riunioni e a che ora.',
  he: 'כתבו שורה אחת למשמרת הבאה. מי יבדוק את חדר הישיבות ובאיזו שעה?',
  es: 'Anota en una línea para el siguiente turno quién revisará la sala de reuniones y a qué hora.',
  is: 'Skrifið eina setningu fyrir næstu vakt. Hver mun athuga fundarherbergið og klukkan hvað?',
  pt: 'Registe numa linha para o turno seguinte quem vai verificar a sala de reuniões e a que horas.',
};

function practiceArticle({ language, home }, direction) {
  const prompt = practicePrompts[language];
  if (!prompt) throw new Error(`Missing shift exercise for ${language}`);
  const tour = readWalkthrough(language);
  const example = tour.cooling;
  const sheet = worksheetFor(language);
  const url = siteOrigin + home + '#product-demo';
  const row = (label, text) => `<p><strong>${escapeHtml(label)}</strong><br>${escapeHtml(text)}</p>`;
  return {
    title: sheet.label,
    url,
    body: `<div lang="${language}" dir="${direction}">
      <p>${escapeHtml(tour.intro)} ${escapeHtml(tour.note)}</p>
      ${row(tour.tenant, example.question)}
      ${row('AI', example.answer)}
      <h3>${escapeHtml(tour.team)} · <bdi dir="ltr">DEMO-012</bdi> · ${escapeHtml(example.summary)}</h3>
      ${row(tour.location, example.place)}
      ${row(example.status, example.next)}
      ${row(tour.assigned, example.handoff)}
      <p><strong>${escapeHtml(prompt)}</strong></p>
      <p><a href="${siteOrigin + sheet.path}">${escapeHtml(sheet.label)} <bdi dir="ltr">(A4 PDF)</bdi></a></p>
      <p><a href="${url}">${escapeHtml(tour.title)}</a></p>
    </div>`,
  };
}

const clipPrompts = {
  'ko': '무음 영상입니다. 12초에 잠시 멈추고 다음 근무자에게 어느 공간의 어떤 문제를 누가 맡았는지 설명해 보세요. 끝에 나오는 QR 코드로 온라인 시연을 신청할 수 있습니다.',
  'en': 'Pause this silent clip at 12 seconds. Tell the next shift which room is affected, what went wrong and who is handling it. The final QR code opens the demo request form.',
  'de': 'Halten Sie das Video ohne Ton nach 12 Sekunden an. Erklären Sie der nächsten Schicht, welcher Raum betroffen ist, was gemeldet wurde und wer sich darum kümmert. Der QR-Code am Ende führt zur Demo-Anfrage.',
  'fr': 'Mettez cette vidéo sans son en pause à 12 secondes. Indiquez à l’équipe de relève la salle concernée, le problème signalé et la personne chargée du suivi. Le code QR final ouvre le formulaire de demande de démonstration.',
  'ja': '音声のない動画です。12秒の時点で一時停止し、どの部屋で何が起き、誰が対応するのかを次の勤務者に伝えてみましょう。最後のQRコードからデモを申し込めます。',
  'zh-Hant': '這段短片沒有聲音。請在第 12 秒暫停，試向接更同事交代哪個房間出了甚麼問題，以及由誰跟進。掃描片尾的二維碼即可申請示範。',
  'ar': 'أوقفوا الفيديو الصامت عند الثانية 12. أخبروا زملاء المناوبة التالية بأيّ غرفة يتعلّق البلاغ، وما المشكلة، ومن يتولّى متابعتها. يفتح رمز الاستجابة السريعة في النهاية نموذج طلب عرض توضيحي.',
  'nb': 'Sett videoen uten lyd på pause etter 12 sekunder. Fortell neste vakt hvilket rom det gjelder, hva problemet er og hvem som følger opp. QR-koden på slutten åpner skjemaet for å bestille en demo.',
  'da': 'Sæt videoen uden lyd på pause efter 12 sekunder. Fortæl næste vagt, hvilket lokale det drejer sig om, hvad problemet er, og hvem der følger op. QR-koden til sidst åbner formularen til at bestille en demo.',
  'nl': 'Pauzeer de video zonder geluid na 12 seconden. Vertel de volgende ploeg om welke ruimte het gaat, wat er is gemeld en wie de melding oppakt. De QR-code aan het einde opent het aanvraagformulier voor een demo.',
  'sv': 'Pausa filmen utan ljud efter 12 sekunder. Berätta för nästa skift vilket rum det gäller, vad problemet är och vem som följer upp. QR-koden i slutet öppnar formuläret för att boka en demo.',
  'fi': 'Pysäytä äänetön video 12 sekunnin kohdalla. Kerro seuraavalle vuorolle, mitä huonetta ilmoitus koskee, mikä on vikana ja kuka hoitaa asian. Lopun QR-koodi avaa esittelypyyntölomakkeen.',
  'it': 'Metti in pausa il video senza audio dopo 12 secondi. Spiega a chi subentra di quale sala si tratta, qual è il problema e chi se ne occupa. Il codice QR finale apre il modulo per richiedere una demo.',
  'he': 'עצרו את הסרטון ללא הקול בשנייה ה־12. ספרו למשמרת הבאה באיזה חדר מדובר, מה התקלה ומי מטפל בה. סריקת קוד ה־QR בסוף הסרטון תפתח טופס לבקשת הדגמה.',
  'es': 'Pausa el vídeo sin sonido en el segundo 12. Explica al siguiente turno de qué sala se trata, qué problema se ha comunicado y quién se encarga de resolverlo. El código QR del final abre el formulario para solicitar una demostración.',
  'is': 'Gerið hlé á hljóðlausa myndskeiðinu eftir 12 sekúndur. Segið næstu vakt hvaða herbergi málið varðar, hver vandinn er og hver sér um eftirfylgnina. QR-kóðinn í lokin opnar eyðublað til að óska eftir kynningu.',
  'pt': 'Faça uma pausa aos 12 segundos do vídeo sem som. Indique ao turno seguinte qual é a sala, que problema foi comunicado e quem está a tratar do assunto. O código QR no fim abre o formulário para pedir uma demonstração.',
};

async function clipArticle({ language, home, videoPath }, direction, distPath) {
  const prompt = clipPrompts[language];
  if (!prompt) throw new Error(`Missing video exercise for ${language}`);
  const korean = language === 'ko';
  const { demoTitle, watch, formAction } = korean ? {
    demoTitle: '냉방 민원 교대 인계 27초 영상 실습',
    watch: { description: '가상의 5층 회의실 냉방 민원을 AI가 접수하고 관리자가 담당자를 배정합니다. 다음 근무자가 같은 접수번호로 이력을 확인하는 과정을 담았습니다.' },
    formAction: '온라인 시연 신청',
  } : readLocalizedProduct(language);
  const download = captionedDownload(language);
  const file = await stat(path.join(distPath, download.url));
  if (!file.isFile() || !file.size) throw new Error(`Invalid video attachment for ${language}`);
  const mediaUrl = siteOrigin + download.url;
  const request = new URL(korean ? '#demo-request' : 'request/', siteOrigin + home);
  request.search = new URLSearchParams({
    utm_source: 'facilities_feed', utm_medium: 'rss',
    utm_campaign: korean ? 'fire_safety_launch' : 'fire_safety_global',
    utm_content: 'mp4_' + language.toLowerCase(),
  });
  return {
    title: `${demoTitle} · MP4`,
    url: siteOrigin + videoPath + '#captioned-video',
    enclosure: { url: mediaUrl, length: file.size },
    body: `<div lang="${language}" dir="${direction}">
      <p>${escapeHtml(watch.description)}</p>
      <p><a href="${mediaUrl}">${escapeHtml(download.label)}</a></p>
      <p>${escapeHtml(prompt)}</p>
      <p><a href="${escapeHtml(request.href)}">${escapeHtml(formAction)}</a></p>
    </div>`,
  };
}

const feeds = [
  {
    language: 'ko',
    title: '빅플래너파트너스 시설관리 자료',
    description: '시설관리 FAQ 작성·연장 운전 양식, 교대 인계 체크리스트, 도입 가이드와 방재실 AI 민원 도우미 데모입니다.',
    path: fireSafetyKoreanFeedPath,
    home: fireSafetyPath,
    videoPath: fireSafetyKoreanVideoPath,
    watchLabel: '공식 페이지에서 데모 영상 보기',
    resources: [fireSafetyKoreanFaqPath, fireSafetyKoreanAfterHoursPath, fireSafetyKoreanVideoPath, fireSafetyChecklistPath, fireSafetyAdoptionPath],
  },
  {
    language: 'en',
    title: 'Facilities resources from BigPlanner Partners',
    description: 'Facilities resources including a pilot checklist, building FAQ worksheet, after-hours HVAC request form, handover workbook and tenant service desk demo.',
    path: fireSafetyEnglishFeedPath,
    home: fireSafetyEnglishPath,
    videoPath: fireSafetyEnglishVideoPath,
    watchLabel: 'Watch the demo on the product site',
    resources: [fireSafetyEnglishAdoptionPath, fireSafetyEnglishFaqPath, fireSafetyEnglishAfterHoursPath, fireSafetyEnglishVideoPath, facilitiesHandoverPath],
  },
];

async function localizedFeed({ code, path: home, feedPath, videoPath, handoverPath, resourcesPath, adoptionPath }) {
  const { h1, description, demoAction } = JSON.parse(await readFile(
    new URL(`./handover/${code.toLowerCase()}.json`, import.meta.url), 'utf8',
  ));
  const { demoNote } = readLocalizedProduct(code);
  if (!feedPath || ![h1, description, demoAction, demoNote].every((value) => typeof value === 'string' && value.trim())) {
    throw new Error(`Missing localized feed path or text for ${code}`);
  }
  return {
    language: code,
    title: `${h1} | BigPlanner Partners`,
    description: `${description} ${demoNote}`,
    path: feedPath,
    home,
    videoPath,
    watchLabel: demoAction,
    resources: [faqManualFor(code)?.faqPath, adoptionPath, resourcesPath, videoPath, handoverPath].filter(Boolean),
  };
}

function extractArticle({ html, url, language, watchLabel }, origin) {
  const document = new DOMParser().parseFromString(html, 'text/html');
  const title = document.title.trim();
  const canonicals = document.head.querySelectorAll('link[rel="canonical"]');
  const mains = document.body.querySelectorAll('main');
  if (!title || canonicals.length !== 1 || canonicals[0].getAttribute('href') !== url ||
      mains.length !== 1 || document.documentElement.lang !== language) {
    throw new Error(`Missing or invalid feed source title, canonical, language, or main: ${url}`);
  }

  const main = mains[0];
  for (const video of main.querySelectorAll('video')) {
    if (watchLabel) {
      const paragraph = document.createElement('p');
      const anchor = document.createElement('a');
      anchor.href = url;
      anchor.textContent = watchLabel;
      paragraph.append(anchor);
      video.replaceWith(paragraph);
    } else {
      video.remove();
    }
  }

  const discard = 'script, style, template, noscript, iframe, object, embed, svg, math, audio, source, track, ' +
    'header, footer, nav.languages, .intake-trail, .manual-trail, #repeat-check, [aria-labelledby="library-languages"], .library-lead-image, ' +
    '.share, #integration-review, #demo-scorecard, .calculator-embedding, form, button, input, select, textarea, [hidden], [aria-hidden="true"]';
  for (const element of main.querySelectorAll(discard)) element.remove();

  function siteUrl(value) {
    if (!value?.trim()) return null;
    try {
      const absolute = new URL(value, url);
      if (absolute.protocol === 'https:' && absolute.origin === origin && !absolute.username && !absolute.password) {
        return absolute.href;
      }
    } catch {
      // An invalid URL cannot be represented as a working feed link.
    }
    return null;
  }

  const tags = new Set(('a article aside b bdi blockquote br caption code dd details div dl dt em figcaption figure ' +
    'h1 h2 h3 h4 h5 h6 hr i img li nav ol p pre s section small span strong sub summary sup table td th thead tbody ' +
    'tfoot time tr u ul').split(' '));
  for (const element of main.querySelectorAll('*')) {
    const tag = element.localName;
    if (!tags.has(tag)) {
      element.replaceWith(...element.childNodes);
      continue;
    }

    for (const { name } of Array.from(element.attributes)) {
      const metadata = name === 'lang' || name === 'dir';
      const anchor = tag === 'a' && ['href', 'download', 'hreflang'].includes(name);
      const image = tag === 'img' && ['src', 'alt'].includes(name);
      const table = (tag === 'td' || tag === 'th') && ['colspan', 'rowspan', 'scope'].includes(name);
      if (!metadata && !anchor && !image && !table) element.removeAttribute(name);
    }

    if (tag === 'a') {
      const href = element.getAttribute('href');
      const absolute = siteUrl(href);
      if (absolute) element.setAttribute('href', absolute);
      else if (href?.trim().toLowerCase().startsWith('mailto:')) element.remove();
      else element.replaceWith(...element.childNodes);
    } else if (tag === 'img') {
      const absolute = siteUrl(element.getAttribute('src'));
      if (absolute) element.setAttribute('src', absolute);
      else element.replaceWith(document.createTextNode(element.alt));
    }
  }

  if (!main.querySelector('h1')?.textContent.trim() || !main.textContent.trim()) {
    throw new Error(`Feed source has no readable article: ${url}`);
  }
  const body = main.innerHTML.trim();
  return {
    title,
    url,
    body: document.documentElement.dir === 'rtl' ? `<div lang="${language}" dir="rtl">${body}</div>` : body,
  };
}

function escapeXml(text) {
  return text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;').replaceAll("'", '&apos;');
}

function renderFeed(feed, articles) {
  const dated = articles.map(article => ({ ...article, published: publicationDate(article.url) }));
  dated.sort((a, b) => b.published - a.published);
  const entries = dated.map(({ title, url, body, published, enclosure }) => `    <item>
      <title>${escapeXml(title)}</title>
      <link>${escapeXml(url)}</link>
      <guid isPermaLink="true">${escapeXml(url)}</guid>
      <pubDate>${published.toUTCString()}</pubDate>${enclosure ?
        `\n      <enclosure url="${escapeXml(enclosure.url)}" length="${enclosure.length}" type="video/mp4" />` : ''}
      <description><![CDATA[${body.replaceAll(']]>', ']]]]><![CDATA[>')}]]></description>
    </item>`).join('\n');
  return `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">
  <channel>
    <title>${escapeXml(feed.title)}</title>
    <link>${escapeXml(siteOrigin + feed.home)}</link>
    <description>${escapeXml(feed.description)}</description>
    <language>${feed.language}</language>
    <atom:link href="${escapeXml(siteOrigin + feed.path)}" rel="self" type="application/rss+xml" />
${entries}
  </channel>
</rss>
`;
}

export async function writeResourceFeeds(browser, distPath) {
  const workbook = await stat(path.join(distPath, scorecardFile));
  if (!workbook.isFile() || !workbook.size) throw new Error('Missing demo scorecard');
  const staffing = await stat(path.join(distPath, staffingFile));
  if (!staffing.isFile() || !staffing.size) throw new Error('Missing staffing workbook');
  const languages = fireSafetyLanguages.filter(({ code }) => code !== 'ko' && code !== 'en');
  const workloadLanguages = new Map(fireSafetyLanguages.map(language => [language.code, language]));
  const localized = await Promise.all(languages.map(localizedFeed));
  const page = await browser.newPage();
  try {
    await page.setOfflineMode(true);
    for (const feed of [...feeds, ...localized]) {
      const maintenance = maintenanceRequestResource(feed.language);
      const paths = maintenance ? [maintenance.url, ...feed.resources] : feed.resources;
      const articles = await Promise.all(paths.map(async (resourcePath) => {
        const html = await readFile(path.join(distPath, resourcePath, 'index.html'), 'utf8');
        const watchLabel = resourcePath === feed.videoPath ? feed.watchLabel : null;
        return page.evaluate(extractArticle, {
          html, url: siteOrigin + resourcePath, language: feed.language, watchLabel,
        }, siteOrigin);
      }));

      const { workloadPath, direction = 'ltr' } = workloadLanguages.get(feed.language);
      const copy = readWorkloadCopy(feed.language);
      const url = siteOrigin + workloadPath;
      const calculator = {
        title: copy.pageTitle,
        url,
          body: `<div lang="${feed.language}" dir="${direction}"><p>${escapeHtml(copy.description)}</p><p>${escapeHtml(copy.capacity.example)}</p><p><a href="${url}">${escapeHtml(copy.open)}</a></p></div>`,
      };
      const clip = await clipArticle(feed, direction, distPath);
      const review = {
        title: integrationCopy[feed.language].title,
        url: siteOrigin + feed.home + 'resources/#integration-review',
        body: integrationReview(feed.language, feed.language === 'ko' ? '온라인 시연 신청' : readLocalizedProduct(feed.language).formAction, true),
      };
      const brief = readBrief(feed.language);
      const briefUrl = siteOrigin + feed.home + 'quote-request/';
      const rfq = {
        url: briefUrl, title: brief.title,
        body: `<div lang="${feed.language}" dir="${direction}"><p>${escapeHtml(brief.intro)}</p><ol>${brief.items.map(s => '<li>' + escapeHtml(s) + '</li>').join('')}</ol><p><a href="${briefUrl}">${escapeHtml(brief.open)}</a></p></div>`,
      };
      const items = [rfq, review, clip, practiceArticle(feed, direction), calculator, ...articles];
      const exercise = repeatExerciseCopy[feed.language];
      if (exercise) {
        const exerciseUrl = siteOrigin + maintenance.url + '#repeat-check';
        const [prior, report] = lightReports[0];
        const place = (pattern, [block, floor, zone]) => escapeHtml(
          pattern.replace('{b}', block).replace('{f}', floor).replace('{z}', exercise.zones[zone]),
        );
        items.push({
          title: exercise.title,
          url: exerciseUrl,
          body: `<div lang="${feed.language}" dir="${direction}">
            <p>${escapeHtml(exercise.help)}</p>
            <p><strong>${escapeHtml(exercise.prior)}</strong><br>${place(exercise.place, prior)}</p>
            <p><strong>${escapeHtml(exercise.now)}</strong><br>${place(exercise.report, report)}</p>
            <p><a href="${exerciseUrl}">${escapeHtml(exercise.title)}</a></p>
          </div>`,
        });
      }
      const example = staffingArticle(feed.language, url);
      if (example) items.push(example);
      const plan = maintenancePlanArticle(feed.language, feed.home);
      if (plan) items.push(plan);
      const parking = parkingLanguages.find(page => page.code === feed.language);
      if (parking) {
        const { copy: c, parkingPath } = parking;
        items.push({
          title: c.title,
          url: siteOrigin + parkingPath,
          body: `<div lang="${parking.code}"><p>${escapeHtml(c.description)}</p><p>${escapeHtml(c.reply[1])}</p><p><a href="${siteOrigin + parkingPath}">${escapeHtml(c.heading)}</a></p></div>`,
        });
      }
      const hotel = hotelDesks.find(desk => desk.code === feed.language);
      if (hotel) {
        const { copy: c, hotelPath } = hotel;
        items.push({
          title: c.title,
          url: siteOrigin + hotelPath,
          body: `<div lang="${hotel.code}" dir="${direction}"><p>${escapeHtml(c.description)}</p><p>${escapeHtml(c.sample)}</p><p><a href="${siteOrigin + hotelPath}">${escapeHtml(c.short)}</a></p></div>`,
        });
      }
      if (scorecardText[feed.language]) {
        items.unshift({
          title: scorecardText[feed.language].title,
          url: siteOrigin + feed.home + 'resources/#demo-scorecard',
          body: renderScorecard(feed.language, true),
        });
      }
      const kit = pilotKits[feed.language];
      if (kit) {
        items.unshift({
          title: kit.title,
          url: `${siteOrigin}${kit.libraryPath}#pilot-kit`,
          body: `<p>${escapeHtml(kit.description)}</p><p><a href="${siteOrigin + kit.path}">${escapeHtml(kit.download)}</a></p>`,
        });
      }
      const xml = renderFeed(feed, items);
      const valid = await page.evaluate((content, count, video) => {
        const document = new DOMParser().parseFromString(content, 'application/xml');
        const entries = Array.from(document.querySelectorAll('rss > channel > item'));
        const dates = entries.map((entry) => {
          const values = entry.querySelectorAll(':scope > pubDate');
          return values.length === 1 ? Date.parse(values[0].textContent) : NaN;
        });
        const ids = entries.map(entry => entry.querySelector('guid')?.textContent);
        const attachments = document.querySelectorAll('rss > channel > item > enclosure');
        const media = attachments[0];
        if (attachments.length !== 1 || media.parentElement.querySelector('guid')?.textContent !== video.url ||
            media.getAttribute('type') !== 'video/mp4' || media.getAttribute('url') !== video.enclosure.url ||
            media.getAttribute('length') !== String(video.enclosure.length)) return false;
        return document.documentElement.localName === 'rss' && !document.querySelector('parsererror') &&
          new Set(ids).size === count && ids.every((id, i) => id && id === entries[i].querySelector('link')?.textContent) &&
          entries.length === count && dates.every((date, i) => Number.isFinite(date) && (!i || date <= dates[i - 1]));
      }, xml, items.length, clip);
      if (!valid) throw new Error(`Invalid resource feed XML: ${feed.path}`);
      await writeFile(path.join(distPath, feed.path), xml, 'utf8');
    }
  } finally {
    await page.close();
  }
}
