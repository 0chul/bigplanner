type DemoConversation = {
  role: string;
  company: string;
  contact: string;
  review: string;
  details: string;
  back: string;
  next: string;
  close: string;
  edit: string;
};

export const demoConversation: Record<string, DemoConversation> = {
  ko: {
    role: '어디에서 근무하시나요?',
    company: '회사나 건물 이름을 알려주세요.',
    contact: '시연 일정은 누구에게 안내해 드릴까요?',
    review: '신청 내용을 확인해 주세요.',
    details: '건물 수와 관심 업무 추가',
    back: '이전', next: '다음', close: '닫기', edit: '수정',
  },
  en: {
    role: 'Which team do you work with?',
    company: 'What’s the name of your company or building?',
    contact: 'Who should we email to schedule the demo?',
    review: 'Please check your details before sending.',
    details: 'Add the number of buildings and what you’d like to see',
    back: 'Back', next: 'Next', close: 'Close', edit: 'Edit',
  },
  de: {
    role: 'In welchem Bereich arbeiten Sie?',
    company: 'Wie heißt Ihr Unternehmen oder das Gebäude, das Sie betreuen?',
    contact: 'Mit wem dürfen wir den Termin für die Demo vereinbaren?',
    review: 'Bitte prüfen Sie Ihre Angaben.',
    details: 'Gebäudeanzahl und Themen für die Demo ergänzen',
    back: 'Zurück', next: 'Weiter', close: 'Schließen', edit: 'Bearbeiten',
  },
  fr: {
    role: 'Dans quelle équipe travaillez-vous ?',
    company: 'Quel est le nom de votre entreprise ou de votre immeuble ?',
    contact: 'Qui pouvons-nous contacter pour fixer la date de la démo ?',
    review: 'Vérifiez les informations de votre demande.',
    details: 'Préciser le nombre d’immeubles et les sujets de la démo',
    back: 'Retour', next: 'Suivant', close: 'Fermer', edit: 'Modifier',
  },
  ja: {
    role: 'どのような業務を担当されていますか？',
    company: '会社名またはビル名を教えてください。',
    contact: 'デモの日程について、どなたにご連絡すればよろしいですか？',
    review: 'お申し込み内容をご確認ください。',
    details: '管理棟数とデモで見たい内容を追加',
    back: '戻る', next: '次へ', close: '閉じる', edit: '修正',
  },
  'zh-Hant': {
    role: '你在哪個團隊工作？',
    company: '請告訴我們公司或大廈的名稱。',
    contact: '我們應該聯絡誰安排示範時間？',
    review: '請核對申請資料。',
    details: '補充大廈數目及希望示範的工作流程',
    back: '上一步', next: '下一步', close: '關閉', edit: '修改',
  },
  ar: {
    role: 'في أي فريق تعمل؟',
    company: 'ما اسم شركتك أو المبنى الذي تديره؟',
    contact: 'مع من نتواصل لتحديد موعد العرض؟',
    review: 'يرجى مراجعة بيانات طلبك.',
    details: 'إضافة عدد المباني ومواضيع العرض المطلوبة',
    back: 'السابق', next: 'التالي', close: 'إغلاق', edit: 'تعديل',
  },
  nb: {
    role: 'Hvor jobber du?',
    company: 'Hva heter virksomheten eller bygget?',
    contact: 'Hvem skal vi kontakte for å avtale tid for demoen?',
    review: 'Se over opplysningene før du sender inn.',
    details: 'Legg til antall bygg og temaer for demoen',
    back: 'Tilbake', next: 'Neste', close: 'Lukk', edit: 'Rediger',
  },
  da: {
    role: 'Hvor arbejder du?',
    company: 'Hvad hedder virksomheden eller ejendommen?',
    contact: 'Hvem skal vi kontakte for at aftale tid til demoen?',
    review: 'Tjek dine oplysninger, før du sender.',
    details: 'Tilføj antal ejendomme og emner til demoen',
    back: 'Tilbage', next: 'Næste', close: 'Luk', edit: 'Rediger',
  },
  nl: {
    role: 'Waar werkt u?',
    company: 'Hoe heet uw bedrijf of het gebouw dat u beheert?',
    contact: 'Met wie kunnen we een afspraak maken voor de demo?',
    review: 'Controleer de gegevens van uw aanvraag.',
    details: 'Aantal gebouwen en onderwerpen voor de demo toevoegen',
    back: 'Terug', next: 'Volgende', close: 'Sluiten', edit: 'Wijzigen',
  },
  sv: {
    role: 'Var arbetar du?',
    company: 'Vad heter företaget eller fastigheten?',
    contact: 'Vem ska vi kontakta för att boka en tid för demon?',
    review: 'Kontrollera dina uppgifter innan du skickar.',
    details: 'Lägg till antal byggnader och ämnen för demon',
    back: 'Tillbaka', next: 'Nästa', close: 'Stäng', edit: 'Ändra',
  },
  fi: {
    role: 'Missä työskentelet?',
    company: 'Mikä on yrityksesi tai kiinteistön nimi?',
    contact: 'Kenen kanssa voimme sopia esittelyn ajankohdasta?',
    review: 'Tarkista tiedot ennen lähettämistä.',
    details: 'Lisää rakennusten määrä ja esittelyn aiheet',
    back: 'Takaisin', next: 'Seuraava', close: 'Sulje', edit: 'Muokkaa',
  },
  it: {
    role: 'Dove lavori?',
    company: 'Come si chiama la tua azienda o l’edificio che gestisci?',
    contact: 'Chi possiamo contattare per fissare la data della demo?',
    review: 'Controlla i dati della tua richiesta.',
    details: 'Aggiungi il numero di edifici e i temi della demo',
    back: 'Indietro', next: 'Avanti', close: 'Chiudi', edit: 'Modifica',
  },
  he: {
    role: 'באיזה צוות אתם עובדים?',
    company: 'מה שם החברה או הבניין שאתם מנהלים?',
    contact: 'עם מי ניצור קשר כדי לתאם את מועד ההדגמה?',
    review: 'בדקו את פרטי הבקשה לפני השליחה.',
    details: 'הוספת מספר הבניינים ונושאים להדגמה',
    back: 'חזרה', next: 'הבא', close: 'סגירה', edit: 'עריכה',
  },
  es: {
    role: '¿En qué equipo trabajas?',
    company: '¿Cómo se llama tu empresa o el edificio que gestionas?',
    contact: '¿A quién escribimos para acordar la fecha de la demo?',
    review: 'Revisa los datos de tu solicitud.',
    details: 'Añadir el número de edificios y los temas de la demo',
    back: 'Atrás', next: 'Siguiente', close: 'Cerrar', edit: 'Editar',
  },
  is: {
    role: 'Hvar starfar þú?',
    company: 'Hvað heitir fyrirtækið eða húsið?',
    contact: 'Við hvern eigum við að hafa samband til að finna tíma fyrir kynninguna?',
    review: 'Farðu yfir upplýsingarnar áður en þú sendir beiðnina.',
    details: 'Bæta við fjölda húsa og óskum um efni kynningarinnar',
    back: 'Til baka', next: 'Áfram', close: 'Loka', edit: 'Breyta',
  },
  pt: {
    role: 'A que equipa pertence?',
    company: 'Qual é o nome da sua empresa ou do edifício que gere?',
    contact: 'Quem devemos contactar para marcar a demonstração?',
    review: 'Confirme os dados do seu pedido.',
    details: 'Indicar o número de edifícios e os temas da demonstração',
    back: 'Voltar', next: 'Seguinte', close: 'Fechar', edit: 'Editar',
  },
};
