// One allowlisted, immutable object per published language. The client never supplies a path.
export const pdfFiles = {
  "ko": {
    "file": "proposal-v1.pdf",
    "sha256": "d232cb00ab6ed79188e788c7364a0ce890e6bb1430f6a16b4d2f76fd26e2dee9"
  },
  "en": {
    "file": "proposal-en-4bf892e4f2a4.pdf",
    "sha256": "4bf892e4f2a450a46c12ebde47d9acb83dfce3f1e0e58fd1495f21d086067ee2"
  },
  "de": {
    "file": "proposal-de-6ce84ff58a47.pdf",
    "sha256": "6ce84ff58a47526d5ddc42bef8a98f51aed818f5778e8d6f26e144121a70f823"
  },
  "fr": {
    "file": "proposal-fr-ab4221f3576b.pdf",
    "sha256": "ab4221f3576bab5f1d2f62999f0f5386e1ea92357dd654e999dc53d5b2038162"
  },
  "ja": {
    "file": "proposal-ja-9cfee944dd88.pdf",
    "sha256": "9cfee944dd88e7e5b2274dd09c4e901fb31bcccd202f9fbfb9440eb96e7a899a"
  },
  "zh-Hant": {
    "file": "proposal-zh-Hant-fb03f567d2f5.pdf",
    "sha256": "fb03f567d2f5c8d0fc2edc552f926bb14a9a00fce1e72cab9c33e26b2c3ccb80"
  },
  "ar": {
    "file": "proposal-ar-3a4e3f87407f.pdf",
    "sha256": "3a4e3f87407ff3dbd8ea77b518a7aa3a3fe6cbda54a9867cbcb8ec52cd4ef9d6"
  },
  "nb": {
    "file": "proposal-nb-d16c54c17912.pdf",
    "sha256": "d16c54c179126622d982a5bd8bde92616b79304c7b13e5823928aa4b321040a2"
  },
  "da": {
    "file": "proposal-da-65a32d108d4c.pdf",
    "sha256": "65a32d108d4c793fa55dfab766e281395eaeda5a28f6e4db847fb80d4119fcfe"
  },
  "nl": {
    "file": "proposal-nl-1b907bea7b50.pdf",
    "sha256": "1b907bea7b50e65cb7257afec28c3bd051fea740fde1309b07241cf83df22ab5"
  },
  "sv": {
    "file": "proposal-sv-14dd13b5fa06.pdf",
    "sha256": "14dd13b5fa0631129f6b9401c689a7e880ee511ac5182192a1bcc3d4eb89cfb2"
  },
  "fi": {
    "file": "proposal-fi-b1d5e7376558.pdf",
    "sha256": "b1d5e7376558a24ba01e6801b28655cc53c1d9390ff7fdf43283bd309a77f46e"
  },
  "it": {
    "file": "proposal-it-c65fc92a4ca4.pdf",
    "sha256": "c65fc92a4ca4e3650fddd24d66e0cc0004dc17668bb50410335099112e0b9282"
  },
  "he": {
    "file": "proposal-he-4561ff148db1.pdf",
    "sha256": "4561ff148db1960ebb598eb303b57900d6eca12c919144e58b7b90e1b0424880"
  },
  "es": {
    "file": "proposal-es-40a636f3daff.pdf",
    "sha256": "40a636f3daffa4bb9b8769d908266db25bb5391a6e2c49007e59a664e2a0961a"
  },
  "is": {
    "file": "proposal-is-fc802569489c.pdf",
    "sha256": "fc802569489c82478f78a9354b3a3b1e86c69cbbeb84c5cf0e8dc771fd19909d"
  },
  "pt": {
    "file": "proposal-pt-59f54f13eeea.pdf",
    "sha256": "59f54f13eeeaf903a5ca83e4fd35eecdda39f1ce3f0706d3381e9d6cf1c4b4ba"
  }
} as const;
export type ProposalLocale = keyof typeof pdfFiles;
export function isProposalLocale(value: unknown): value is ProposalLocale {
  return typeof value === "string" && Object.hasOwn(pdfFiles, value);
}

export const translatedMail = {
  "en": {
    "title": "AI assistant for facility requests",
    "documentType": "Business proposal",
    "greeting": "Thank you for your interest in Bigplanner Partners.",
    "introduction": "Your requested proposal is attached as a PDF.",
    "guide": "Inside the proposal",
    "length": "7 pages",
    "scope": "Parking guidance and cooling requests",
    "pilot": "Six-week pilot and staff training",
    "cost": "Setup and monthly costs",
    "invitation": "To discuss your building or arrange an online demo, reply to this email.",
    "followUp": "Our team will be in touch.",
    "regards": "Kind regards,",
    "contact": "Consultations and demos"
  },
  "de": {
    "title": "KI-Assistent für Gebäudeservice",
    "documentType": "Angebot für Unternehmen",
    "greeting": "Vielen Dank für Ihr Interesse an Bigplanner Partners.",
    "introduction": "Im Anhang finden Sie das gewünschte Angebot als PDF.",
    "guide": "Inhalt des Angebots",
    "length": "7 Seiten",
    "scope": "Besucherparkplätze und Kühlprobleme",
    "pilot": "Sechswöchiger Pilotbetrieb und Schulung",
    "cost": "Einrichtung und monatliche Kosten",
    "invitation": "Für ein Gespräch über Ihr Gebäude oder eine Online-Vorführung antworten Sie einfach auf diese E-Mail.",
    "followUp": "Unser Team meldet sich bei Ihnen.",
    "regards": "Mit freundlichen Grüßen",
    "contact": "Beratung und Vorführungen"
  },
  "fr": {
    "title": "Assistant IA pour les services techniques",
    "documentType": "Proposition commerciale",
    "greeting": "Merci de l’intérêt que vous portez à Bigplanner Partners.",
    "introduction": "Vous trouverez en pièce jointe la proposition demandée au format PDF.",
    "guide": "Au sommaire",
    "length": "7 pages",
    "scope": "Stationnement et climatisation",
    "pilot": "Pilote de six semaines et formation",
    "cost": "Mise en place et frais mensuels",
    "invitation": "Pour discuter de votre immeuble ou convenir d’une démonstration en ligne, répondez à cet e-mail.",
    "followUp": "Notre équipe vous recontactera.",
    "regards": "Cordialement,",
    "contact": "Conseil et démonstrations"
  },
  "ja": {
    "title": "施設管理AIアシスタント",
    "documentType": "法人向け導入提案書",
    "greeting": "Bigplanner Partnersにご関心をお寄せいただき、ありがとうございます。",
    "introduction": "ご依頼の導入提案書をPDFで添付いたします。",
    "guide": "提案書の主な内容",
    "length": "全7ページ",
    "scope": "来客駐車の案内と冷房不具合の受付",
    "pilot": "6週間の試験導入とスタッフ研修",
    "cost": "初期費用と月額運用費",
    "invitation": "貴社の物件への導入やオンラインデモをご希望の際は、このメールにご返信ください。",
    "followUp": "担当者よりご連絡いたします。",
    "regards": "どうぞよろしくお願いいたします。",
    "contact": "導入のご相談・デモのご予約"
  },
  "zh-Hant": {
    "title": "設施管理 AI 助手",
    "documentType": "企業導入建議書",
    "greeting": "感謝您關注 Bigplanner Partners 的服務。",
    "introduction": "隨函附上您索取的 PDF 建議書。",
    "guide": "建議書重點",
    "length": "共 7 頁",
    "scope": "訪客泊車指引及冷氣問題處理",
    "pilot": "六星期試行計劃及員工培訓",
    "cost": "初期設置及每月營運費用",
    "invitation": "如欲討論貴公司的物業需要或預約網上示範，請回覆此電郵。",
    "followUp": "我們會安排專人與您聯絡。",
    "regards": "順祝商祺",
    "contact": "查詢及預約示範"
  },
  "ar": {
    "title": "مساعد إدارة المرافق بالذكاء الاصطناعي",
    "documentType": "مقترح للشركات",
    "greeting": "نشكركم على اهتمامكم بخدمات Bigplanner Partners.",
    "introduction": "نرفق المقترح الذي طلبتموه بصيغة PDF.",
    "guide": "محتويات المقترح",
    "length": "7 صفحات",
    "scope": "إرشادات مواقف الزوار وطلبات التكييف",
    "pilot": "تجربة لستة أسابيع وتدريب الموظفين",
    "cost": "تكاليف التأسيس والتشغيل الشهري",
    "invitation": "لمناقشة احتياجات مبناكم أو حجز عرض عبر الإنترنت، يرجى الرد على هذه الرسالة.",
    "followUp": "سيتواصل معكم فريقنا.",
    "regards": "مع خالص التحية،",
    "contact": "الاستشارات والعروض التوضيحية"
  },
  "nb": {
    "title": "KI-assistent for byggdrift",
    "documentType": "Løsningsforslag",
    "greeting": "Takk for interessen for Bigplanner Partners.",
    "introduction": "Løsningsforslaget du ba om, ligger vedlagt som PDF.",
    "guide": "Innhold i forslaget",
    "length": "7 sider",
    "scope": "Gjesteparkering og kjøleproblemer",
    "pilot": "Seks ukers utprøving og opplæring",
    "cost": "Etablering og månedlige kostnader",
    "invitation": "Svar på denne e-posten hvis du vil diskutere bygget ditt eller avtale en digital demonstrasjon.",
    "followUp": "Vi tar kontakt.",
    "regards": "Med vennlig hilsen",
    "contact": "Rådgivning og demonstrasjon"
  },
  "da": {
    "title": "AI-assistent til ejendomsdrift",
    "documentType": "Løsningsforslag",
    "greeting": "Tak for din interesse i Bigplanner Partners.",
    "introduction": "Det ønskede løsningsforslag er vedhæftet som PDF.",
    "guide": "Forslagets indhold",
    "length": "7 sider",
    "scope": "Gæsteparkering og problemer med køling",
    "pilot": "Seks ugers pilotforløb og oplæring",
    "cost": "Etablering og månedlig drift",
    "invitation": "Svar på denne mail, hvis du vil drøfte din ejendom eller aftale en online demonstration.",
    "followUp": "Vi kontakter dig.",
    "regards": "Med venlig hilsen",
    "contact": "Rådgivning og demonstration"
  },
  "nl": {
    "title": "AI-assistent voor facilitaire meldingen",
    "documentType": "Zakelijk voorstel",
    "greeting": "Bedankt voor uw belangstelling voor Bigplanner Partners.",
    "introduction": "U vindt het aangevraagde voorstel als pdf in de bijlage.",
    "guide": "In dit voorstel",
    "length": "7 pagina’s",
    "scope": "Bezoekersparkeren en meldingen over koeling",
    "pilot": "Proef van zes weken en personeelstraining",
    "cost": "Inrichting en maandelijkse kosten",
    "invitation": "Wilt u uw gebouw bespreken of een online demonstratie plannen? Beantwoord dan deze e-mail.",
    "followUp": "Ons team neemt contact met u op.",
    "regards": "Met vriendelijke groet,",
    "contact": "Advies en demonstraties"
  },
  "sv": {
    "title": "AI-assistent för fastighetsdrift",
    "documentType": "Lösningsförslag",
    "greeting": "Tack för ditt intresse för Bigplanner Partners.",
    "introduction": "Det bifogade PDF-dokumentet innehåller det lösningsförslag du bad om.",
    "guide": "Förslagets innehåll",
    "length": "7 sidor",
    "scope": "Besöksparkering och problem med kylan",
    "pilot": "Sex veckors pilotprojekt och utbildning",
    "cost": "Startkostnad och månadskostnader",
    "invitation": "Svara på det här mejlet om du vill diskutera din fastighet eller boka en digital demonstration.",
    "followUp": "Vi hör av oss.",
    "regards": "Med vänliga hälsningar",
    "contact": "Rådgivning och demonstration"
  },
  "fi": {
    "title": "Kiinteistönhuollon tekoälyavustaja",
    "documentType": "Ratkaisuehdotus",
    "greeting": "Kiitos kiinnostuksestasi Bigplanner Partnersin palveluihin.",
    "introduction": "Pyytämäsi ratkaisuehdotus on liitteenä PDF-tiedostona.",
    "guide": "Ehdotuksen sisältö",
    "length": "7 sivua",
    "scope": "Vieraspysäköinti ja jäähdytysongelmat",
    "pilot": "Kuuden viikon kokeilu ja koulutus",
    "cost": "Käyttöönotto ja kuukausimaksut",
    "invitation": "Vastaa tähän viestiin, jos haluat keskustella kiinteistöstäsi tai sopia etäesittelyn.",
    "followUp": "Otamme sinuun yhteyttä.",
    "regards": "Ystävällisin terveisin",
    "contact": "Neuvonta ja esittely"
  },
  "it": {
    "title": "Assistente IA per i servizi tecnici",
    "documentType": "Proposta commerciale",
    "greeting": "Grazie per l’interesse dimostrato verso Bigplanner Partners.",
    "introduction": "In allegato trova la proposta richiesta in formato PDF.",
    "guide": "Contenuti della proposta",
    "length": "7 pagine",
    "scope": "Parcheggi e richieste di climatizzazione",
    "pilot": "Sei settimane di prova e formazione",
    "cost": "Costi iniziali e mensili",
    "invitation": "Per parlare delle esigenze del suo edificio o fissare una dimostrazione online, risponda a questa e-mail.",
    "followUp": "Il nostro team la ricontatterà.",
    "regards": "Cordiali saluti,",
    "contact": "Consulenza e dimostrazioni"
  },
  "he": {
    "title": "עוזר חכם לפניות תחזוקה",
    "documentType": "הצעה עסקית",
    "greeting": "תודה על התעניינותכם בשירותי Bigplanner Partners.",
    "introduction": "ההצעה שביקשתם מצורפת בקובץ PDF.",
    "guide": "בהצעה",
    "length": "7 עמודים",
    "scope": "הנחיות לחניית אורחים ופניות בנושא מיזוג",
    "pilot": "פיילוט של שישה שבועות והדרכת הצוות",
    "cost": "עלויות הקמה ותפעול חודשי",
    "invitation": "לשיחה על צורכי הבניין שלכם או לתיאום הדגמה מקוונת, השיבו למייל זה.",
    "followUp": "הצוות שלנו ייצור אתכם קשר.",
    "regards": "בברכה,",
    "contact": "ייעוץ והדגמות"
  },
  "es": {
    "title": "Asistente de IA para servicios técnicos",
    "documentType": "Propuesta comercial",
    "greeting": "Gracias por su interés en Bigplanner Partners.",
    "introduction": "Le enviamos adjunta la propuesta solicitada en formato PDF.",
    "guide": "Contenido de la propuesta",
    "length": "7 páginas",
    "scope": "Aparcamiento y climatización",
    "pilot": "Prueba de seis semanas y formación",
    "cost": "Costes iniciales y mensuales",
    "invitation": "Si desea comentar las necesidades de su edificio o concertar una demostración en línea, responda a este correo.",
    "followUp": "Nuestro equipo se pondrá en contacto con usted.",
    "regards": "Un cordial saludo,",
    "contact": "Consultas y demostraciones"
  },
  "is": {
    "title": "Gervigreind í fasteignarekstri",
    "documentType": "Tillaga að lausn",
    "greeting": "Þökkum áhugann á þjónustu Bigplanner Partners.",
    "introduction": "Tillagan sem þú óskaðir eftir fylgir með sem PDF-skjal.",
    "guide": "Efni tillögunnar",
    "length": "7 síður",
    "scope": "Gestastæði og beiðnir vegna kælingar",
    "pilot": "Sex vikna tilraun og þjálfun starfsfólks",
    "cost": "Uppsetning og mánaðarlegur kostnaður",
    "invitation": "Svaraðu þessum tölvupósti ef þú vilt ræða þarfir hússins eða bóka kynningu á netinu.",
    "followUp": "Við höfum samband.",
    "regards": "Með kveðju,",
    "contact": "Ráðgjöf og kynningar"
  },
  "pt": {
    "title": "Assistente de IA para serviços técnicos",
    "documentType": "Proposta comercial",
    "greeting": "Agradecemos o seu interesse na Bigplanner Partners.",
    "introduction": "Enviamos em anexo a proposta solicitada em formato PDF.",
    "guide": "Conteúdo da proposta",
    "length": "7 páginas",
    "scope": "Estacionamento e climatização",
    "pilot": "Projeto-piloto de seis semanas e formação",
    "cost": "Custos iniciais e mensais",
    "invitation": "Para falar sobre o seu edifício ou marcar uma demonstração online, responda a este email.",
    "followUp": "A nossa equipa entrará em contacto consigo.",
    "regards": "Com os melhores cumprimentos,",
    "contact": "Consultas e demonstrações"
  }
} as const;
