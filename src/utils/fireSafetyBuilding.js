// The blue band identifies the floor in the example tenant request.
const descriptions = {
  ko: '냉방 민원이 접수된 층을 파란색으로 표시한 예시 사무용 건물',
  en: 'Office building with the floor that reported a cooling problem highlighted in blue',
  de: 'Bürogebäude mit blau markiertem Stockwerk, aus dem ein Kühlproblem gemeldet wurde',
  fr: 'Immeuble de bureaux avec, en bleu, l’étage où un problème de climatisation a été signalé',
  ja: '冷房の不具合が報告されたフロアを青色で示したオフィスビルの例',
  'zh-Hant': '辦公大樓示意圖，藍色標示接獲冷氣故障報告的樓層',
  ar: 'مبنى مكاتب يظهر فيه باللون الأزرق الطابق الذي ورد منه بلاغ عن مشكلة في التبريد',
  nb: 'Kontorbygg der etasjen som meldte fra om et kjøleproblem, er markert med blått',
  da: 'Kontorbygning med blå markering af den etage, hvor der er meldt om problemer med kølingen',
  nl: 'Kantoorgebouw met in het blauw de verdieping waar een probleem met de koeling is gemeld',
  sv: 'Kontorsbyggnad där våningen som anmält ett problem med kylningen är markerad i blått',
  fi: 'Toimistorakennus, jossa jäähdytysongelmasta ilmoittanut kerros on merkitty sinisellä',
  it: 'Edificio per uffici con il piano da cui è stato segnalato un problema di climatizzazione evidenziato in blu',
  he: 'בניין משרדים שבו הקומה שממנה דווחה בעיית מיזוג מסומנת בכחול',
  es: 'Edificio de oficinas con la planta donde se notificó un problema de climatización resaltada en azul',
  is: 'Skrifstofubygging þar sem hæðin sem tilkynnt var um kælivandamál á er merkt með bláu',
  pt: 'Edifício de escritórios com o piso onde foi comunicado um problema de climatização assinalado a azul',
};

export function buildingAlt(code) {
  if (!Object.prototype.hasOwnProperty.call(descriptions, code)) throw new Error(`Missing building image description for ${code}`);
  return descriptions[code];
}
