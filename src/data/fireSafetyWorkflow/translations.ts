type Stage = [label: string, summary: string, headline: string];

type WorkflowLabels = {
  motion: string;
  next: string;
  manager: string;
  technician: string;
  manual: string;
  instruction: string;
  log: string;
  stages: [Stage, Stage, Stage, Stage];
  intakeBenefit: string;
  reply: string;
  handoverBenefit: string;
};

// The tenant's message, reply, and field names are shared with the product demo.
export const workflowLabels: Record<string, WorkflowLabels> = {
  en: {
    motion: 'Reduce motion', next: 'Next step', manager: 'Supervisor', technician: 'Technician',
    manual: 'Building handbook', instruction: 'Ask maintenance to check the AC', log: 'Shift log',
    stages: [
      ['Report', 'Issue and location', 'Log the problem and the room'],
      ['Reply', 'Building policy', 'Let the tenant know what happens next'],
      ['Assign', 'Technician', 'Send the ticket to a technician'],
      ['Handoff', 'Shift notes', 'Pick up where the last shift left off'],
    ],
    intakeBenefit: 'The technician knows where to go without calling the tenant back.',
    reply: 'The building handbook calls for an on-site check. The chatbot tells the tenant it will ask maintenance to take a look.',
    handoverBenefit: 'The next shift can see what’s still open without digging through messages.',
  },
  de: {
    motion: 'Animationen reduzieren', next: 'Nächster Schritt', manager: 'Schichtleitung', technician: 'Haustechnik',
    manual: 'Gebäudehandbuch', instruction: 'Prüfung vor Ort anfordern', log: 'Schichtbuch',
    stages: [
      ['Meldung', 'Raum und Störung', 'Die Störung mit dem genauen Ort erfassen'],
      ['Antwort', 'Gebäudehandbuch', 'Dem Mieter sagen, wie es weitergeht'],
      ['Zuweisung', 'Zuständigkeit', 'Die Haustechnik einschalten'],
      ['Übergabe', 'Schichtbuch', 'Offene Aufgaben an die nächste Schicht übergeben'],
    ],
    intakeBenefit: 'Die Haustechnik weiß sofort, in welchem Raum sie nachsehen muss.',
    reply: 'Laut Gebäudehandbuch muss die Anlage vor Ort geprüft werden. Der Chatbot teilt dem Mieter mit, dass er die Haustechnik informiert.',
    handoverBenefit: 'Das Team sieht bei Schichtbeginn, was noch zu tun ist, ohne alte Nachrichten durchsuchen zu müssen.',
  },
  fr: {
    motion: 'Réduire les animations', next: 'Prochaine étape', manager: 'Responsable', technician: 'Technicien',
    manual: 'Guide de l’immeuble', instruction: 'Prévoir un contrôle sur place', log: 'Cahier de liaison',
    stages: [
      ['Demande', 'Lieu et problème', 'Toutes les informations sur une seule fiche'],
      ['Réponse', 'Consignes du site', 'Une réponse conforme aux consignes de l’immeuble'],
      ['Attribution', 'Choix du technicien', 'Le technicien reçoit la fiche d’intervention'],
      ['Relève', 'Suivi du dossier', 'L’équipe suivante reprend le dossier'],
    ],
    intakeBenefit: 'Le technicien sait où se rendre sans avoir à rappeler le locataire.',
    reply: 'Le guide prévoit un contrôle sur place. Le chatbot prévient le locataire que l’équipe technique viendra vérifier la climatisation.',
    handoverBenefit: 'À la relève, chacun voit ce qu’il reste à faire sans avoir à relire tous les messages.',
  },
  ja: {
    motion: '動きを減らす', next: '次の対応', manager: '管理者', technician: '設備担当者',
    manual: 'ビルの運用マニュアル', instruction: '設備担当者に現地確認を依頼', log: '引き継ぎ日誌',
    stages: [
      ['受付', '場所と症状を記録', 'どこで何が起きたかを記録'],
      ['案内', 'マニュアルに沿って回答', 'この後の対応をテナントに案内'],
      ['割り当て', '設備担当者に連絡', '受付内容をそのまま設備担当者へ'],
      ['引き継ぎ', '対応履歴を共有', '勤務交代時も同じ記録で状況を確認'],
    ],
    intakeBenefit: '確認に向かう部屋がわかるので、テナントに場所を聞き直す必要がありません。',
    reply: '冷房の不具合には現地確認が必要です。AIがマニュアルに沿って、設備担当者に確認を依頼する旨をテナントに伝えます。',
    handoverBenefit: '過去のメッセージを探し回らずに、次に何をすべきか確認できます。',
  },
  'zh-Hant': {
    motion: '減少動態效果', next: '下一步', manager: '管理處主管', technician: '技術人員',
    manual: '大廈管理指引', instruction: '請工程部派員到場檢查', log: '交更簿',
    stages: [
      ['接報', '記下地點和詳情', '記錄租戶反映的問題和地點'],
      ['回覆', '按指引回覆', '向租戶交代跟進安排'],
      ['派工', '指派同事跟進', '將個案連同紀錄轉交工程部'],
      ['交更', '查閱跟進紀錄', '接更時查看還有甚麼要跟進'],
    ],
    intakeBenefit: '同事一看紀錄便知道要到哪間會議室，毋須再致電租戶查問。',
    reply: '按大廈管理指引，冷氣不足須安排人員到場檢查。AI 會告知租戶，個案將交由工程部跟進。',
    handoverBenefit: '接更同事只需查閱個案紀錄，毋須逐一翻查之前的訊息。',
  },
  ar: {
    motion: 'تقليل الحركة', next: 'الخطوة التالية', manager: 'المشرف', technician: 'فني الصيانة',
    manual: 'دليل المبنى', instruction: 'طلب معاينة من فريق الصيانة', log: 'سجل المناوبة',
    stages: [
      ['التسجيل', 'الموقع والتفاصيل', 'تسجيل موقع المشكلة وتفاصيلها'],
      ['الرد', 'وفق دليل المبنى', 'إبلاغ المستأجر بما سيحدث بعد تسجيل البلاغ'],
      ['الإسناد', 'تكليف الفني', 'إحالة البلاغ إلى فني الصيانة'],
      ['التسليم', 'متابعة البلاغ', 'مواصلة العمل في المناوبة التالية'],
    ],
    intakeBenefit: 'يعرف الفني موقع القاعة من البلاغ مباشرةً من دون الحاجة إلى الاتصال بالمستأجر مرة أخرى.',
    reply: 'يتطلّب ضعف التكييف معاينة ميدانية وفق دليل المبنى. يخبر المساعد المستأجر بأنه سيحوّل البلاغ إلى فريق الصيانة لفحص المكيّف.',
    handoverBenefit: 'يعرف الفريق عند استلام المناوبة ما بقي من مهام من دون الرجوع إلى المحادثات السابقة.',
  },
  nb: {
    motion: 'Reduser bevegelse', next: 'Neste steg', manager: 'Vaktleder', technician: 'Driftstekniker',
    manual: 'Driftshåndbok', instruction: 'Be driftsteamet sjekke anlegget', log: 'Vaktlogg',
    stages: [
      ['Melding', 'Sted og feil', 'Registrer hvor feilen er og hva den gjelder'],
      ['Svar', 'Driftshåndbok', 'Gi leietakeren svar ut fra rutinene i bygget'],
      ['Tildeling', 'Ansvarlig', 'Gi teknikeren tilgang til hele saken'],
      ['Vaktskifte', 'Vaktlogg', 'La neste vakt fortsette der dere slapp'],
    ],
    intakeBenefit: 'Driftsteamet vet hvilket rom det gjelder, uten å ringe leietakeren tilbake.',
    reply: 'Driftshåndboken sier at anlegget må sjekkes på stedet. Chatboten gir leietakeren beskjed om at driftsteamet følger opp.',
    handoverBenefit: 'Neste vakt ser hva som gjenstår uten å måtte lete i gamle meldinger.',
  },
  da: {
    motion: 'Begræns bevægelse', next: 'Næste skridt', manager: 'Driftsleder', technician: 'Tekniker',
    manual: 'Driftsvejledning', instruction: 'Bed en tekniker tjekke anlægget', log: 'Vagtlog',
    stages: [
      ['Melding', 'Sted og fejl', 'Saml oplysningerne i én sag'],
      ['Svar', 'Driftsvejledning', 'Svar ud fra ejendommens driftsvejledning'],
      ['Fordeling', 'Ansvarlig', 'Giv teknikeren hele sagen med det samme'],
      ['Vagtskifte', 'Vagtlog', 'Lad næste vagt fortsætte, hvor I slap'],
    ],
    intakeBenefit: 'Driftsteamet ved, hvilket lokale det drejer sig om, uden at ringe tilbage til lejeren.',
    reply: 'Ifølge driftsvejledningen skal en tekniker se på anlægget. Chatbotten fortæller lejeren, at driftsteamet vil tjekke kølingen.',
    handoverBenefit: 'Næste vagt kan se, hvad der mangler, uden at lede i gamle beskeder.',
  },
  nl: {
    motion: 'Minder beweging', next: 'Volgende stap', manager: 'Teamleider', technician: 'Monteur',
    manual: 'Gebouwhandboek', instruction: 'Laat de technische dienst kijken', log: 'Logboek',
    stages: [
      ['Melden', 'Storing en locatie', 'Leg vast wat er mis is en waar'],
      ['Antwoord', 'Gebouwhandboek', 'Vertel de huurder wat er nu gebeurt'],
      ['Toewijzen', 'Monteur', 'Schakel de technische dienst in'],
      ['Overdracht', 'Logboek', 'Geef openstaande meldingen door aan de volgende dienst'],
    ],
    intakeBenefit: 'De monteur weet waar hij moet zijn en hoeft de huurder niet terug te bellen.',
    reply: 'Volgens het gebouwhandboek moet er iemand langskomen. De chatbot laat de huurder weten dat hij de technische dienst inschakelt.',
    handoverBenefit: 'Collega’s hoeven geen oude berichten door te spitten om te zien wat er nog moet gebeuren.',
  },
  sv: {
    motion: 'Minska rörelser', next: 'Nästa steg', manager: 'Arbetsledare', technician: 'Drifttekniker',
    manual: 'Driftinstruktioner', instruction: 'Be en tekniker kontrollera på plats', log: 'Skiftlogg',
    stages: [
      ['Anmälan', 'Plats och fel', 'Samla uppgifterna i ett ärende'],
      ['Svar', 'Instruktioner', 'Ge hyresgästen besked enligt husets rutiner'],
      ['Fördelning', 'Ansvarig', 'Skicka hela ärendet till teknikern'],
      ['Skiftbyte', 'Skiftlogg', 'Låt nästa skift ta vid där ni slutade'],
    ],
    intakeBenefit: 'Teknikern vet vilket rum det gäller utan att behöva ringa upp hyresgästen.',
    reply: 'Enligt driftinstruktionerna behöver en tekniker komma ut. Chattboten meddelar hyresgästen att någon kommer att kontrollera luftkonditioneringen.',
    handoverBenefit: 'Nästa skift ser vad som återstår utan att leta bland gamla meddelanden.',
  },
  fi: {
    motion: 'Vähennä liikettä', next: 'Seuraavaksi', manager: 'Vuorovastaava', technician: 'Huoltoteknikko',
    manual: 'Kiinteistön ohjeet', instruction: 'Pyydä huolto paikalle', log: 'Vuoropäiväkirja',
    stages: [
      ['Ilmoitus', 'Tila ja vika', 'Tila ja vian kuvaus samaan pyyntöön'],
      ['Vastaus', 'Kiinteistön ohjeet', 'Vuokralainen saa vastauksen kiinteistön ohjeiden mukaan'],
      ['Työnjako', 'Tekijän valinta', 'Huolto saa alkuperäisen pyynnön'],
      ['Vuoronvaihto', 'Muistiinpanot', 'Seuraava vuoro jatkaa siitä, mihin edellinen jäi'],
    ],
    intakeBenefit: 'Huolto näkee suoraan, mihin tilaan pitää mennä. Vuokralaiselta ei tarvitse kysyä asiaa uudestaan.',
    reply: 'Ohjeiden mukaan jäähdytys pitää tarkistaa paikan päällä. Chatbot kertoo vuokralaiselle, että huolto käy tarkistamassa tilanteen.',
    handoverBenefit: 'Seuraava vuoro näkee, mitä on vielä tehtävä, eikä joudu etsimään tietoja vanhoista viesteistä.',
  },
  it: {
    motion: 'Riduci le animazioni', next: 'Passaggio successivo', manager: 'Responsabile', technician: 'Tecnico',
    manual: 'Manuale operativo', instruction: 'Richiedere un sopralluogo', log: 'Registro di turno',
    stages: [
      ['Apertura', 'Luogo e problema', 'Tutti i dati della segnalazione in una scheda'],
      ['Risposta', 'Indicazioni del manuale', 'Una risposta in linea con il manuale operativo'],
      ['Incarico', 'Scelta del tecnico', 'Il tecnico riceve la scheda già compilata'],
      ['Consegne', 'Cambio di turno', 'Chi subentra riparte dalla stessa scheda'],
    ],
    intakeBenefit: 'Il tecnico sa in quale sala intervenire senza dover richiamare l’inquilino.',
    reply: 'Il manuale prevede un sopralluogo. Il chatbot avvisa l’inquilino che un tecnico passerà a controllare il climatizzatore.',
    handoverBenefit: 'Chi entra in turno vede subito cosa resta da fare, senza dover rileggere i messaggi.',
  },
  he: {
    motion: 'הפחתת תנועה', next: 'השלב הבא', manager: 'מנהל המשמרת', technician: 'טכנאי',
    manual: 'נוהלי הבניין', instruction: 'להזמין טכנאי לבדיקה במקום', log: 'יומן משמרת',
    stages: [
      ['דיווח', 'פרטי התקלה', 'פותחים קריאה עם כל הפרטים'],
      ['מענה', 'נוהלי הבניין', 'מסבירים לשוכר מה יקרה עכשיו'],
      ['הקצאה', 'בחירת טכנאי', 'מעבירים את הקריאה לטכנאי'],
      ['חפיפה', 'העברת משמרת', 'ממשיכים מאותה נקודה במשמרת הבאה'],
    ],
    intakeBenefit: 'הצוות יודע לאיזה חדר להגיע בלי להתקשר שוב לשוכר.',
    reply: 'לפי נוהלי הבניין נדרשת בדיקה במקום. הצ׳אטבוט מעדכן את השוכר שהקריאה תועבר לצוות האחזקה לבדיקת המזגן.',
    handoverBenefit: 'הצוות הנכנס רואה מה עדיין דורש טיפול בלי לחפש בהודעות קודמות.',
  },
  es: {
    motion: 'Reducir las animaciones', next: 'Siguiente paso', manager: 'Responsable', technician: 'Técnico',
    manual: 'Manual del edificio', instruction: 'Pedir una revisión en la sala', log: 'Parte de turno',
    stages: [
      ['Aviso', 'Lugar y problema', 'Los datos del aviso quedan en una sola ficha'],
      ['Respuesta', 'Manual del edificio', 'El chatbot sigue las indicaciones del manual'],
      ['Asignación', 'Técnico asignado', 'El técnico recibe la ficha con todos los datos'],
      ['Relevo', 'Parte de turno', 'El siguiente turno retoma la incidencia'],
    ],
    intakeBenefit: 'El técnico sabe a qué sala acudir sin tener que volver a llamar al inquilino.',
    reply: 'El manual indica que hay que comprobar el equipo en la sala. El chatbot avisa al inquilino de que mantenimiento pasará a revisar el aire acondicionado.',
    handoverBenefit: 'El equipo que entra de turno ve qué queda pendiente sin tener que buscar entre los mensajes.',
  },
  is: {
    motion: 'Draga úr hreyfingu', next: 'Næsta skref', manager: 'Vaktstjóri', technician: 'Tæknimaður',
    manual: 'Rekstrarhandbók', instruction: 'Biðja tæknimann að skoða búnaðinn', log: 'Vaktbók',
    stages: [
      ['Tilkynning', 'Staður og bilun', 'Allar upplýsingar fylgja sama erindi'],
      ['Svar', 'Handbók', 'Leigutakinn fær svar samkvæmt handbók hússins'],
      ['Úthlutun', 'Ábyrgð', 'Tæknimaðurinn fær erindið í heild'],
      ['Vaktaskipti', 'Vaktbók', 'Næsta vakt tekur við þar sem frá var horfið'],
    ],
    intakeBenefit: 'Tæknimaðurinn sér strax hvaða herbergi á að skoða og þarf ekki að hringja aftur í leigutakann.',
    reply: 'Samkvæmt handbókinni þarf að skoða búnaðinn á staðnum. Spjallmennið segir leigutakanum að tæknimaður muni athuga loftkælinguna.',
    handoverBenefit: 'Næsta vakt sér hvað er óunnið án þess að leita í gömlum skilaboðum.',
  },
  pt: {
    motion: 'Reduzir animações', next: 'Passo seguinte', manager: 'Responsável', technician: 'Técnico',
    manual: 'Manual do edifício', instruction: 'Pedir uma verificação no local', log: 'Registo de turno',
    stages: [
      ['Registo', 'Local e problema', 'O pedido fica registado numa só ficha'],
      ['Resposta', 'Regras do edifício', 'O assistente segue as indicações do manual'],
      ['Atribuição', 'Técnico designado', 'O técnico recebe a ficha já preenchida'],
      ['Turno', 'Passagem de turno', 'A equipa seguinte retoma o pedido na mesma ficha'],
    ],
    intakeBenefit: 'O técnico sabe a que sala se dirigir sem ter de voltar a ligar ao inquilino.',
    reply: 'O manual prevê uma verificação no local. O assistente avisa o inquilino de que um técnico vai passar na sala para verificar o ar condicionado.',
    handoverBenefit: 'Quem entra ao serviço vê o que falta fazer sem ter de procurar nas mensagens anteriores.',
  },
};
