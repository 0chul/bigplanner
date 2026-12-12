import { existsSync, readFileSync } from 'node:fs';
import { fireSafetyPath } from '../../src/utils/fireSafetyLocales.js';

export const demoVideo = {
  thumbnail: `${fireSafetyPath}handoff-checklist/handoff-demo-cover.jpg`,
  content: `${fireSafetyPath}handoff-checklist/handoff-demo.mp4`,
  duration: 27,
  uploadDate: '2026-11-27T10:26:31+09:00',
};

export const demoWorkflowImage = {
  path: `${fireSafetyPath}handoff-checklist/tenant-cooling-request-handover.jpg`,
  width: 2826,
  height: 2230,
};

export function readLocalizedProduct(code) {
  return JSON.parse(readFileSync(new URL(`./${code.toLowerCase()}.json`, import.meta.url), 'utf8'));
}

// The web player keeps selectable WebVTT. Downloads have permanent captions and a local demo QR.
const captionedLabels = {
  'ko': '한국어 자막 포함 영상 받기 (MP4)',
  'en': 'Download with English captions (MP4)',
  'de': 'MP4 mit deutschen Untertiteln herunterladen',
  'fr': 'Télécharger la vidéo sous-titrée en français (MP4)',
  'it': 'Scarica il video con sottotitoli in italiano (MP4)',
  'pt': 'Descarregar o vídeo com legendas em português (MP4)',
  'ar': 'تنزيل الفيديو بترجمة عربية مدمجة (MP4)',
  'he': 'הורדת הסרטון עם כתוביות מובנות בעברית (MP4)',
  'zh-hant': '下載內嵌繁體中文字幕的短片（MP4）',
  'ja': '日本語字幕を埋め込んだ動画をダウンロード（MP4）',
  'es': 'Descargar el vídeo con subtítulos en español integrados (MP4)',
  'nb': 'Last ned med innebygde norske undertekster (MP4)',
  'is': 'Sækja með innbyggðum íslenskum skjátexta (MP4)',
  'da': 'Download med indbyggede danske undertekster (MP4)',
  'fi': 'Lataa video kiinteällä suomenkielisellä tekstityksellä (MP4)',
  'sv': 'Ladda ner med inbränd svensk text (MP4)',
  'nl': 'Downloaden met vaste Nederlandse ondertiteling (MP4)',
};

export function captionedDownload(code) {
  const lang = code.toLowerCase();
  const label = captionedLabels[lang];
  const url = `${fireSafetyPath}demo-captions/tenant-handover-${lang}.mp4`;
  if (!label || !existsSync(new URL(`../../public${url}`, import.meta.url))) {
    throw new Error(`Missing facilities video download for ${code}`);
  }
  return { url, label };
}
