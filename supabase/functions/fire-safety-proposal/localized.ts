// One allowlisted, immutable object per published language. The client never supplies a path.
export const pdfFiles = {
  "ko": {
    "file": "proposal-v1.pdf",
    "sha256": "d232cb00ab6ed79188e788c7364a0ce890e6bb1430f6a16b4d2f76fd26e2dee9"
  },
  "en": {
    "file": "proposal-en-c64ddcfd8936.pdf",
    "sha256": "c64ddcfd8936ee4bf333ed11d291d97309df06d68ef35017a8869eb47826938b"
  },
  "de": {
    "file": "proposal-de-7c63cd8de9d2.pdf",
    "sha256": "7c63cd8de9d2c4b036759e123389d6ba18362f9e787a9bae0a385b86c77ad9b1"
  },
  "fr": {
    "file": "proposal-fr-2a00b673ad03.pdf",
    "sha256": "2a00b673ad038fed5b198a44aa936334eaae2b5d9294cdcf4ab50165b6ad0d21"
  },
  "ja": {
    "file": "proposal-ja-d661fca6d554.pdf",
    "sha256": "d661fca6d55468e1fea9a9afa1fdb79d997eadade4ec48b6d46abec539914d3d"
  },
  "zh-Hant": {
    "file": "proposal-zh-Hant-5ad876193b28.pdf",
    "sha256": "5ad876193b285dad39bd77a0d79a41267eaf13323fb423a5989655d30a7195b0"
  },
  "ar": {
    "file": "proposal-ar-d92d35f7a99d.pdf",
    "sha256": "d92d35f7a99d983848a76884869acfa418030064e49424030d77bc603fa704d2"
  },
  "nb": {
    "file": "proposal-nb-b2c7f6c62260.pdf",
    "sha256": "b2c7f6c6226093cdbf8ad1607587362c509d8cbeb180e2fcd69cdc2187fb9bb0"
  },
  "da": {
    "file": "proposal-da-78f3a0cbdf38.pdf",
    "sha256": "78f3a0cbdf38d1f58d1148a0ebee8892cc2c02970c11f0d1fd0317ceca3bc47b"
  },
  "nl": {
    "file": "proposal-nl-6307b67ef08e.pdf",
    "sha256": "6307b67ef08eff2cbd6c2fa686a46db907955573939dd6410063f1f81de3bf87"
  },
  "sv": {
    "file": "proposal-sv-5a96bdbb0f0d.pdf",
    "sha256": "5a96bdbb0f0d457f22cb920d0d265f41f29e0e75e911de087f8cbaf4779990fa"
  },
  "fi": {
    "file": "proposal-fi-efe803807fd0.pdf",
    "sha256": "efe803807fd01cf0fd076683ffb1a2220d329a02802e6c988a4771102c30c384"
  },
  "it": {
    "file": "proposal-it-d6913ae98963.pdf",
    "sha256": "d6913ae98963ed5077d748541025898d26e9241149ed5b0004e05a3b445cfbaf"
  },
  "he": {
    "file": "proposal-he-bd2e3135518c.pdf",
    "sha256": "bd2e3135518c33927e85a8023e2c9ce08d94eb01792a2998139c3e679b14cd77"
  },
  "es": {
    "file": "proposal-es-e1c63333ffcd.pdf",
    "sha256": "e1c63333ffcd35dd79545f61bbacda05bdc01aff23538114d2f8f95a3955a7fc"
  },
  "is": {
    "file": "proposal-is-6d94bc0eb462.pdf",
    "sha256": "6d94bc0eb462619fcb40d9e278973b76ffdbd7db7d13f5dcd69d291f7dcde6d3"
  },
  "pt": {
    "file": "proposal-pt-37b9aa3ca828.pdf",
    "sha256": "37b9aa3ca8280c425d516374c979c20c7bdc04ed8aa7f509285c8ab0faad7c4e"
  }
} as const;
export type ProposalLocale = keyof typeof pdfFiles;
export function isProposalLocale(value: unknown): value is ProposalLocale {
  return typeof value === "string" && Object.hasOwn(pdfFiles, value);
}

export const translatedMail = {
  "en": {
    "title": "AI assistant for facilities teams",
    "documentType": "Business proposal",
    "greeting": "Thank you for your interest in Bigplanner Partners.",
    "introduction": "The proposal you requested is attached as a PDF.",
    "guide": "Inside the proposal",
    "length": "7 pages",
    "scope": "Visitor parking and air conditioning requests",
    "pilot": "A six-week pilot and staff training",
    "cost": "Setup and monthly costs",
    "invitation": "To discuss how the chatbot could work in your building or arrange an online demo, please reply to this email.",
    "followUp": "Our team will be in touch.",
    "regards": "Kind regards,",
    "contact": "Consultations and demos"
  },
  "de": {
    "title": "KI-Assistent für das Gebäudemanagement",
    "documentType": "Projektvorschlag",
    "greeting": "Vielen Dank für Ihr Interesse an Bigplanner Partners.",
    "introduction": "Im Anhang erhalten Sie den angeforderten Projektvorschlag als PDF.",
    "guide": "Inhalt des Projektvorschlags",
    "length": "7 Seiten",
    "scope": "Besucherparkplätze und Störungen der Klimaanlage",
    "pilot": "Sechswöchiger Pilotbetrieb und Schulung",
    "cost": "Einmalige und monatliche Kosten",
    "invitation": "Möchten Sie den Einsatz in Ihrem Gebäude besprechen oder eine Online-Demo vereinbaren? Antworten Sie einfach auf diese E-Mail.",
    "followUp": "Unser Team meldet sich bei Ihnen.",
    "regards": "Mit freundlichen Grüßen",
    "contact": "Beratung und Vorführungen"
  },
  "fr": {
    "title": "Assistant IA pour les services techniques",
    "documentType": "Proposition commerciale",
    "greeting": "Merci de l’intérêt que vous portez à Bigplanner Partners.",
    "introduction": "Vous trouverez ci-joint la proposition commerciale que vous avez demandée, au format PDF.",
    "guide": "Au sommaire",
    "length": "7 pages",
    "scope": "Stationnement et climatisation",
    "pilot": "Essai de six semaines et formation des équipes",
    "cost": "Mise en place et frais mensuels",
    "invitation": "Pour échanger sur les besoins de votre immeuble ou organiser une démonstration en ligne, répondez à cet e-mail.",
    "followUp": "Notre équipe vous recontactera.",
    "regards": "Cordialement,",
    "contact": "Conseil et démonstrations"
  },
  "ja": {
    "title": "施設管理AIアシスタント",
    "documentType": "法人向け導入提案書",
    "greeting": "Bigplanner Partnersにご関心をお寄せいただき、ありがとうございます。",
    "introduction": "ご希望の導入提案書をPDFファイルでお送りします。",
    "guide": "提案書の主な内容",
    "length": "全7ページ",
    "scope": "来客用駐車場の案内と冷房の不具合への対応",
    "pilot": "6週間の試験導入とスタッフ研修",
    "cost": "初期費用と月額運用費",
    "invitation": "導入のご相談やオンラインデモをご希望の際は、このメールにご返信ください。",
    "followUp": "担当者よりご連絡いたします。",
    "regards": "どうぞよろしくお願いいたします。",
    "contact": "導入のご相談・デモのご予約"
  },
  "zh-Hant": {
    "title": "設施管理 AI 助手",
    "documentType": "企業應用建議書",
    "greeting": "感謝您查詢 Bigplanner Partners 的服務。",
    "introduction": "隨電郵附上您索取的建議書（PDF）。",
    "guide": "建議書重點",
    "length": "共 7 頁",
    "scope": "訪客泊車指引及冷氣問題處理",
    "pilot": "六星期試行計劃及員工培訓",
    "cost": "初期設置及每月營運費用",
    "invitation": "如欲商討貴公司的物業管理需要或預約網上示範，請回覆此電郵。",
    "followUp": "我們會安排專人與您聯絡。",
    "regards": "順祝商祺",
    "contact": "查詢及預約示範"
  },
  "ar": {
    "title": "مساعد إدارة المرافق بالذكاء الاصطناعي",
    "documentType": "مقترح للشركات",
    "greeting": "نشكركم على اهتمامكم بخدمات Bigplanner Partners.",
    "introduction": "نرفق لكم المقترح الذي طلبتموه بصيغة PDF.",
    "guide": "محتويات المقترح",
    "length": "7 صفحات",
    "scope": "إرشادات مواقف الزوار ومتابعة بلاغات التكييف",
    "pilot": "تجربة لستة أسابيع وتدريب الموظفين",
    "cost": "تكاليف التأسيس والتشغيل الشهري",
    "invitation": "لمناقشة احتياجات مبناكم أو ترتيب عرض توضيحي عبر الإنترنت، يرجى الرد على هذه الرسالة.",
    "followUp": "سيتواصل معكم فريقنا.",
    "regards": "مع خالص التحية،",
    "contact": "الاستشارات والعروض التوضيحية"
  },
  "nb": {
    "title": "KI-assistent for byggdrift",
    "documentType": "Løsningsforslag",
    "greeting": "Takk for at du viser interesse for Bigplanner Partners.",
    "introduction": "Løsningsforslaget du ba om, ligger vedlagt som PDF.",
    "guide": "Innhold i forslaget",
    "length": "7 sider",
    "scope": "Gjesteparkering og kjøleproblemer",
    "pilot": "Seks ukers utprøving og opplæring",
    "cost": "Etablering og månedlige kostnader",
    "invitation": "Svar på denne e-posten hvis du vil drøfte behovene i bygget eller avtale en digital demonstrasjon.",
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
    "invitation": "Svar på denne mail, hvis du vil drøfte jeres behov eller aftale en demonstration på nettet.",
    "followUp": "Vi kontakter dig.",
    "regards": "Med venlig hilsen",
    "contact": "Rådgivning og demonstration"
  },
  "nl": {
    "title": "AI-assistent voor de facilitaire dienst",
    "documentType": "Zakelijk voorstel",
    "greeting": "Bedankt voor uw belangstelling voor Bigplanner Partners.",
    "introduction": "In de bijlage vindt u het aangevraagde voorstel als pdf.",
    "guide": "In dit voorstel",
    "length": "7 pagina’s",
    "scope": "Bezoekersparkeren en meldingen over de airco",
    "pilot": "Proef van zes weken en personeelstraining",
    "cost": "Inrichting en maandelijkse kosten",
    "invitation": "Wilt u bespreken hoe de chatbot in uw gebouw kan werken of een online demonstratie plannen? Reageer dan op deze e-mail.",
    "followUp": "Ons team neemt contact met u op.",
    "regards": "Met vriendelijke groet,",
    "contact": "Advies en demonstraties"
  },
  "sv": {
    "title": "AI-assistent för fastighetsdrift",
    "documentType": "Lösningsförslag",
    "greeting": "Tack för ditt intresse för Bigplanner Partners.",
    "introduction": "Vi bifogar lösningsförslaget du bad om som PDF.",
    "guide": "Förslagets innehåll",
    "length": "7 sidor",
    "scope": "Besöksparkering och felanmälningar om kylning",
    "pilot": "Sex veckors pilotprojekt och utbildning",
    "cost": "Startkostnad och månadskostnader",
    "invitation": "Svara på det här mejlet om du vill diskutera behoven i er fastighet eller boka en digital demonstration.",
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
    "invitation": "Vastaa tähän viestiin, jos haluat keskustella kiinteistönne tarpeista tai sopia etäesittelystä.",
    "followUp": "Otamme sinuun yhteyttä.",
    "regards": "Ystävällisin terveisin",
    "contact": "Neuvonta ja esittely"
  },
  "it": {
    "title": "Assistente IA per i servizi tecnici",
    "documentType": "Proposta commerciale",
    "greeting": "Grazie per l’interesse verso Bigplanner Partners.",
    "introduction": "In allegato trova la proposta richiesta in formato PDF.",
    "guide": "Contenuti della proposta",
    "length": "7 pagine",
    "scope": "Parcheggio visitatori e problemi di climatizzazione",
    "pilot": "Sei settimane di prova e formazione",
    "cost": "Costi iniziali e mensili",
    "invitation": "Per parlare delle esigenze del suo edificio o fissare una dimostrazione online, risponda a questa e-mail.",
    "followUp": "Il nostro team la contatterà.",
    "regards": "Cordiali saluti,",
    "contact": "Consulenza e dimostrazioni"
  },
  "he": {
    "title": "עוזר חכם לפניות תחזוקה",
    "documentType": "הצעה עסקית",
    "greeting": "תודה על התעניינותכם בשירותי Bigplanner Partners.",
    "introduction": "ההצעה שביקשתם מצורפת בקובץ PDF.",
    "guide": "עיקרי ההצעה",
    "length": "7 עמודים",
    "scope": "הנחיות לחניית אורחים ופניות בנושא מיזוג",
    "pilot": "פיילוט של שישה שבועות והדרכת הצוות",
    "cost": "עלויות הקמה ותפעול חודשי",
    "invitation": "לשיחה על צורכי הבניין שלכם או לתיאום הדגמה מקוונת, השיבו להודעה זו.",
    "followUp": "נציג מטעמנו ייצור איתכם קשר.",
    "regards": "בברכה,",
    "contact": "ייעוץ והדגמות"
  },
  "es": {
    "title": "Asistente de IA para servicios técnicos",
    "documentType": "Propuesta comercial",
    "greeting": "Gracias por su interés en Bigplanner Partners.",
    "introduction": "Adjuntamos la propuesta comercial que nos ha solicitado en formato PDF.",
    "guide": "Contenido de la propuesta",
    "length": "7 páginas",
    "scope": "Aparcamiento y climatización",
    "pilot": "Proyecto piloto de seis semanas y formación",
    "cost": "Costes iniciales y mensuales",
    "invitation": "Si desea comentar las necesidades de su edificio o concertar una demostración en línea, responda a este correo.",
    "followUp": "Nuestro equipo se pondrá en contacto con usted.",
    "regards": "Un cordial saludo,",
    "contact": "Consultas y demostraciones"
  },
  "is": {
    "title": "Gervigreind í fasteignarekstri",
    "documentType": "Tillaga að lausn",
    "greeting": "Takk fyrir áhugann á þjónustu Bigplanner Partners.",
    "introduction": "Tillagan sem þú óskaðir eftir fylgir með sem PDF-skjal.",
    "guide": "Efni tillögunnar",
    "length": "7 síður",
    "scope": "Gestastæði og beiðnir vegna kælingar",
    "pilot": "Sex vikna tilraun og þjálfun starfsfólks",
    "cost": "Uppsetning og mánaðarlegur kostnaður",
    "invitation": "Svaraðu þessum tölvupósti ef þú vilt ræða hvernig lausnin hentar ykkur eða bóka kynningu á netinu.",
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
    "invitation": "Para falar sobre as necessidades do seu edifício ou marcar uma demonstração online, responda a este email.",
    "followUp": "A nossa equipa entrará em contacto consigo.",
    "regards": "Com os melhores cumprimentos,",
    "contact": "Consultas e demonstrações"
  }
} as const;
