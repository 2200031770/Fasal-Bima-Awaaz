import { normalize } from '../lib/parse.js';

const ENGLISH_UI = {
  appName: 'Fasal Bima Awaaz',
  tagline: 'Voice-first helper to prepare your 72-hour PMFBY crop damage report.',
  disclaimer: 'This is a guide. It does not file your claim and is not an official insurance app.',
  chooseLanguage: 'Choose your language',
  fullLanguagesLabel: 'Full support (voice + text)',
  betaLanguagesLabel: 'Beta languages (typing recommended)',
  betaNotice: 'This language is in beta. Recognition may be less accurate. Typing is recommended.',
  tryDemo: 'Try with demo data',
  demoBanner: 'Demo data, not a real report',
  voiceCheckLink: 'Voice check',
  myReportsLink: 'My reports',
  changeLanguage: 'Language',
  questionProgress: 'Question {current} of {total}',
  tapToSpeak: 'Tap to speak',
  listening: 'Listening… tap to stop',
  listenAgain: 'Listen again',
  typeInstead: 'Type answer instead',
  useMicInstead: 'Use microphone instead',
  iDontKnow: "I don't know",
  back: 'Back',
  submitTyped: 'Use this answer',
  understoodLabel: 'I understood:',
  confirmYes: 'Yes, correct',
  confirmNo: 'No, ask again',
  confirmHint: 'Tap Yes or No, or tap the mic and say Yes or No.',
  confirmSpeakMic: 'Say Yes or No',
  lowConfidenceNote: 'Sound was unclear. Please check carefully.',
  truncatedLast4Note: 'Using the last 4 digits. Please check.',
  invalidPhone: 'Mobile number must be 10 digits starting with 6, 7, 8, or 9. Please try again.',
  invalidLast4: 'Please give the last 4 digits of your bank account.',
  emptyTyped: 'Please type an answer or tap "I don\'t know".',
  errors: {
    'not-allowed': 'Microphone permission was blocked. Continuing in typed mode.',
    unsupported: 'Voice input is not supported in this browser. Continuing in typed mode.',
    network: 'Voice recognition needs internet in Chrome. Continuing in typed mode.',
    'no-voice': 'No speaking voice is installed for this language. Reading is shown on screen.',
    'language-not-supported': 'This browser does not support voice for this language. Continuing in typed mode.',
    'audio-capture': 'No working microphone was found. Continuing in typed mode.',
    'no-speech': 'I could not hear an answer. Please try again or type below.',
    aborted: 'Listening stopped. Tap the mic to try again.',
    insecure: 'Microphone only works on https or localhost. Continuing in typed mode.',
  },
  countdown: {
    title: '72-hour reporting window',
    leftSuffix: 'left of 72 hours',
    urgent: 'Urgent: less than 12 hours left.',
    expired: '72-hour window may have passed. Report now anyway and ask your bank or agriculture office.',
    readTimeLeft: 'Read time left',
  },
  summary: {
    title: 'Your damage report summary',
    missingBadge: 'Missing — ask or check before calling',
    optionalSection: 'Optional details',
    yourNameLabel: 'Your name (optional)',
    yourNamePlaceholder: 'Type your name',
    stateLabel: 'State (optional)',
    statePlaceholder: 'Select state',
    stateNote: 'Rules may differ by state.',
    areaWideLabel: 'Damage covers a whole village or area',
    readToMe: 'Read this to me',
    englishCopyTitle: 'English copy',
    callScriptTitle: 'Read this when you call',
    callScriptEnglishTitle: 'Call script (English)',
    waysToReportTitle: 'Official ways to report',
    photoReminder: 'Take clear photos of the damage.',
    verifyReminder: 'Check the official PMFBY website before relying on any number or rule.',
    expiredOrAreaNote: 'Rules may differ or the window may have passed. Report now anyway and ask your bank or agriculture office.',
    saveOnPhone: 'Save on this phone',
    savedConfirm: 'Saved on this phone.',
    startNew: 'Start a new report',
    fieldLabels: {
      damageType: 'Damage type',
      when: 'When it happened',
      crop: 'Crop',
      plot: 'Plot / survey number',
      policy: 'Policy / application number',
      phone: 'Mobile number',
      bankName: 'Bank name',
      bankLast4: 'Account last 4 digits',
    },
    damageLabels: {
      hail: 'Hailstorm',
      flood: 'Flooding / waterlogging',
      landslide: 'Landslide',
      other: 'Other crop damage',
    },
    whenLabels: {
      today: 'Today',
      yesterday: 'Yesterday',
      twoDaysAgo: 'Two days ago',
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      night: 'Night',
    },
  },
  reports: {
    title: 'Saved reports',
    empty: 'No reports saved on this phone yet.',
    open: 'Open',
    deleteOne: 'Delete',
    deleteAll: 'Delete all reports',
    backHome: 'Back to home',
    windowPassed: '72-hour window may have passed',
  },
  voiceCheck: {
    title: 'Voice check',
    backHome: 'Back to home',
    secureContext: 'Secure context (https or localhost)',
    recognitionSupport: 'SpeechRecognition API',
    synthesisSupport: 'SpeechSynthesis API',
    yesLabel: 'Yes',
    noLabel: 'No',
    voiceAvailable: 'Voice available',
    noVoiceAvailable: 'No voice found',
    speakTest: 'Speak a test sentence',
    listenTest: 'Listen test',
    transcriptLabel: 'Transcript',
    confidenceLabel: 'Confidence',
    digitsLabel: 'Digits found (toDigits)',
    errorLabel: 'Error',
  },
};

export const ENGLISH = {
  code: 'en',
  name: 'English',
  englishName: 'English',
  speechCode: 'en-IN',
  status: 'full',
  greeting: 'Hello. I will help you prepare your crop damage report.',
  questions: {
    damageType: 'What happened to your crop? Hail, flooding, landslide, or something else?',
    when: 'When did this happen? Today, yesterday, or two days ago?',
    crop: 'Which crop was damaged?',
    plot: 'Tell me your farm survey or plot number.',
    policy: 'Tell me your policy or application number.',
    phone: 'Tell me your mobile number.',
    bankName: 'Tell me your bank name.',
    bankLast4: 'Tell me the last four digits of your bank account number.',
  },
  confirm: 'Is this right? Say yes or no.',
  retry: 'I could not hear you. Please say that again.',
  ui: ENGLISH_UI,
  yes: ['yes', 'yeah', 'yep', 'ok', 'okay', 'correct', 'right', 'confirm'],
  no: ['no', 'nope', 'wrong', 'incorrect', 'cancel'],
  fillers: ['um', 'uh', 'hmm', 'ah', 'er'],
  correctionMarkers: ['no', 'i mean', 'sorry', 'wait'],
  digitWords: {
    0: ['zero', 'oh', 'naught'],
    1: ['one'],
    2: ['two'],
    3: ['three'],
    4: ['four'],
    5: ['five'],
    6: ['six'],
    7: ['seven'],
    8: ['eight'],
    9: ['nine'],
  },
  when: {
    today: ['today', 'tonight'],
    yesterday: ['yesterday'],
    twoDaysAgo: ['two days ago', '2 days ago', 'day before yesterday'],
  },
  timeOfDay: {
    morning: ['morning'],
    afternoon: ['afternoon'],
    evening: ['evening'],
    night: ['night', 'tonight'],
  },
  damage: {
    hail: ['hail', 'hailstorm', 'hailstones'],
    flood: ['flood', 'flooding', 'floods', 'waterlogging', 'submerged'],
    landslide: ['landslide', 'landslides', 'landslip', 'mudslide'],
  },
  crops: {
    paddy: ['paddy', 'rice'],
    cotton: ['cotton'],
    chilli: ['chilli', 'chili', 'chillies'],
    maize: ['maize', 'corn'],
    groundnut: ['groundnut', 'peanut', 'peanuts'],
    sugarcane: ['sugarcane'],
    turmeric: ['turmeric'],
    redgram: ['redgram', 'red gram', 'pigeonpea', 'pigeon pea', 'toor', 'arhar'],
    blackgram: ['blackgram', 'black gram', 'urad'],
    greengram: ['greengram', 'green gram', 'moong'],
    jowar: ['jowar', 'sorghum'],
    bajra: ['bajra', 'pearl millet'],
    wheat: ['wheat'],
    chickpea: ['chickpea', 'gram', 'chana', 'bengal gram'],
    mustard: ['mustard'],
  },
};

export const TELUGU = {
  code: 'te',
  name: 'తెలుగు',
  englishName: 'Telugu',
  speechCode: 'te-IN',
  status: 'full',
  // TODO: native speaker check
  greeting: 'నమస్కారం. మీ పంట నష్టం రిపోర్ట్ సిద్ధం చేయడంలో నేను సహాయం చేస్తాను.',
  // TODO: native speaker check
  questions: {
    damageType: 'మీ పంటకు ఏమైంది? వడగళ్ల వాన, వరద, కొండచరియలు విరిగిపడటం, లేదా ఇంకేమైనా?',
    when: 'ఇది ఎప్పుడు జరిగింది? ఈ రోజు, నిన్న, లేదా రెండు రోజుల క్రితం?',
    crop: 'ఏ పంట నష్టపోయింది?',
    plot: 'మీ పొలం సర్వే నంబర్ చెప్పండి.',
    policy: 'మీ పాలసీ లేదా దరఖాస్తు నంబర్ చెప్పండి.',
    phone: 'మీ మొబైల్ నంబర్ చెప్పండి.',
    bankName: 'మీ బ్యాంకు పేరు చెప్పండి.',
    bankLast4: 'మీ ఖాతా నంబర్ చివరి నాలుగు అంకెలు చెప్పండి.',
  },
  // TODO: native speaker check
  confirm: 'ఇది సరైనదేనా? అవును లేదా కాదు అని చెప్పండి.',
  // TODO: native speaker check
  retry: 'నాకు వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.',
  // TODO: native speaker check (UI labels)
  ui: {
    ...ENGLISH_UI,
    tagline: '72 గంటల PMFBY పంట నష్టం రిపోర్ట్ సిద్ధం చేయడానికి వాయిస్ సహాయకం.',
    disclaimer: 'ఇది కేవలం మార్గదర్శి మాత్రమే. ఇది మీ క్లెయిమ్ దాఖలు చేయదు మరియు అధికారిక బీమా యాప్ కాదు.',
    chooseLanguage: 'మీ భాషను ఎంచుకోండి',
    tapToSpeak: 'మాట్లాడటానికి నొక్కండి',
    listening: 'వింటున్నాను… ఆపడానికి నొక్కండి',
    listenAgain: 'మళ్ళీ వినండి',
    typeInstead: 'బదులుగా టైప్ చేయండి',
    useMicInstead: 'మైక్ వాడండి',
    iDontKnow: 'నాకు తెలియదు',
    back: 'వెనక్కి',
    submitTyped: 'ఈ సమాధానం వాడండి',
    understoodLabel: 'నాకు అర్థమైంది:',
    confirmYes: 'అవును, సరైనదే',
    confirmNo: 'కాదు, మళ్ళీ అడగండి',
    confirmHint: 'అవును లేదా కాదు నొక్కండి, లేదా మైక్‌లో చెప్పండి.',
    invalidPhone: 'మొబైల్ నంబర్ 6, 7, 8 లేదా 9తో మొదలయ్యే 10 అంకెలు ఉండాలి.',
    invalidLast4: 'మీ ఖాతా చివరి 4 అంకెలు చెప్పండి.',
    errors: {
      'not-allowed': 'మైక్రోఫోన్ అనుమతి నిరాకరించబడింది. టైపింగ్ మోడ్‌లో కొనసాగండి.',
      unsupported: 'ఈ బ్రౌజర్‌లో వాయిస్ అందుబాటులో లేదు. టైపింగ్ మోడ్‌లో కొనసాగండి.',
      network: 'వాయిస్ గుర్తింపుకు ఇంటర్నెట్ అవసరం. టైపింగ్ మోడ్‌లో కొనసాగండి.',
      'no-voice': 'ఈ భాషకు వాయిస్ అందుబాటులో లేదు. టెక్స్ట్ స్క్రీన్‌పై కనిపిస్తుంది.',
      'language-not-supported': 'ఈ భాషకు వాయిస్ మద్దతు లేదు. టైపింగ్ మోడ్‌లో కొనసాగండి.',
      'audio-capture': 'మైక్రోఫోన్ కనుగొనబడలేదు. టైపింగ్ మోడ్‌లో కొనసాగండి.',
      'no-speech': 'నాకు వినిపించలేదు. మళ్ళీ ప్రయత్నించండి లేదా కింద టైప్ చేయండి.',
      aborted: 'వినడం ఆగిపోయింది. మళ్ళీ మాట్లాడటానికి మైక్ నొక్కండి.',
      insecure: 'మైక్రోఫోన్ https లేదా localhost లో మాత్రమే పనిచేస్తుంది. టైపింగ్ మోడ్‌లో కొనసాగండి.',
    },
    countdown: {
      ...ENGLISH_UI.countdown,
      title: '72 గంటల గడువు',
      leftSuffix: '72 గంటలలో మిగిలి ఉన్నాయి',
      urgent: 'అత్యవసరం: 12 గంటల కంటే తక్కువ సమయం ఉంది.',
      expired: '72 గంటల గడువు ముగిసి ఉండవచ్చు. అయినా వెంటనే మీ బ్యాంకు లేదా వ్యవసాయ కార్యాలయాన్ని సంప్రదించండి.',
      readTimeLeft: 'మిగిలిన సమయం చదవండి',
    },
    summary: {
      ...ENGLISH_UI.summary,
      title: 'మీ పంట నష్టం రిపోర్ట్ వివరాలు',
      readToMe: 'నాకు చదివి వినిపించండి',
      callScriptTitle: 'కాల్ చేసినప్పుడు ఇది చదవండి',
      waysToReportTitle: 'రిపోర్ట్ చేయడానికి అధికారిక మార్గాలు',
      photoReminder: 'నష్టపోయిన పంట స్పష్టమైన ఫోటోలు తీయండి.',
      verifyReminder: 'ఏ నంబర్ లేదా నియమాన్ని నమ్మే ముందు అధికారిక PMFBY వెబ్‌సైట్‌లో తనిఖీ చేయండి.',
      saveOnPhone: 'ఈ ఫోన్‌లో సేవ్ చేయండి',
      savedConfirm: 'ఈ ఫోన్‌లో సేవ్ చేయబడింది.',
      startNew: 'కొత్త రిపోర్ట్ ప్రారంభించండి',
      damageLabels: {
        hail: 'వడగళ్ల వాన',
        flood: 'వరద',
        landslide: 'కొండచరియలు విరిగిపడటం',
        other: 'ఇతర పంట నష్టం',
      },
      whenLabels: {
        today: 'ఈ రోజు',
        yesterday: 'నిన్న',
        twoDaysAgo: 'రెండు రోజుల క్రితం',
        morning: 'ఉదయం',
        afternoon: 'మధ్యాహ్నం',
        evening: 'సాయంత్రం',
        night: 'రాత్రి',
      },
    },
  },
  // TODO: native speaker check
  yes: ['అవును', 'సరే', 'సరైనదే', 'avunu', 'sare', 'yes', 'ok'],
  // TODO: native speaker check
  no: ['కాదు', 'లేదు', 'తప్పు', 'kaadu', 'ledu', 'no'],
  // TODO: native speaker check (do NOT add "ఈ" because it is in "ఈ రోజు")
  fillers: ['అంటే', 'ఏంటంటే', 'ఏమిటంటే', 'ఉమ్', 'హ్మ్', 'ante', 'entante', 'aa', 'um', 'uh', 'hmm'],
  // TODO: native speaker check
  correctionMarkers: ['కాదు', 'kaadu'],
  // TODO: native speaker check
  digitWords: {
    0: ['సున్నా', 'sunna'],
    1: ['ఒకటి', 'okati'],
    2: ['రెండు', 'rendu'],
    3: ['మూడు', 'moodu'],
    4: ['నాలుగు', 'naalugu'],
    5: ['ఐదు', 'aidu'],
    6: ['ఆరు', 'aaru'],
    7: ['ఏడు', 'edu'],
    8: ['ఎనిమిది', 'enimidi'],
    9: ['తొమ్మిది', 'tommidi'],
  },
  // TODO: native speaker check
  when: {
    today: ['ఈ రోజు', 'ఇవాళ', 'నేడు', 'ee roju', 'ivala'],
    yesterday: ['నిన్న', 'ninna'],
    twoDaysAgo: ['రెండు రోజుల క్రితం', 'మొన్న', 'monna'],
  },
  // TODO: native speaker check
  timeOfDay: {
    morning: ['ఉదయం', 'పొద్దున', 'udayam'],
    afternoon: ['మధ్యాహ్నం', 'madhyahnam'],
    evening: ['సాయంత్రం', 'sayantram'],
    night: ['రాత్రి', 'ratri', 'raatri'],
  },
  // TODO: native speaker check
  damage: {
    hail: ['వడగళ్ళు', 'వడగళ్ల', 'వడగండ్ల', 'vadagallu'],
    flood: ['వరద', 'వరదలు', 'varada'],
    landslide: ['కొండచరియలు', 'కొండ చరియలు', 'kondachariyalu'],
  },
  // TODO: native speaker check
  crops: {
    paddy: ['వరి', 'vari', 'dhaan', 'rice'],
    cotton: ['పత్తి', 'patti'],
    chilli: ['మిరప', 'మిర్చి', 'mirapa', 'mirchi'],
    maize: ['మొక్కజొన్న', 'mokkajonna'],
    groundnut: ['వేరుశెనగ', 'verusenaga'],
    sugarcane: ['చెరకు', 'cherku'],
    turmeric: ['పసుపు', 'pasupu'],
    redgram: ['కంది', 'kandi'],
    blackgram: ['మినుము', 'minumu'],
    greengram: ['పెసర', 'pesara'],
    jowar: ['జొన్న', 'jonna'],
    wheat: ['గోధుమ', 'godhuma'],
    chickpea: ['శనగ', 'senaga'],
    mustard: ['ఆవాలు', 'avalu'],
  },
};

export const HINDI = {
  code: 'hi',
  name: 'हिन्दी',
  englishName: 'Hindi',
  speechCode: 'hi-IN',
  status: 'full',
  // TODO: native speaker check
  greeting: 'नमस्कार। मैं आपकी फसल के नुकसान की रिपोर्ट तैयार करने में मदद करूँगा।',
  // TODO: native speaker check
  questions: {
    damageType: 'आपकी फसल को क्या हुआ? ओले, बाढ़, भूस्खलन या कुछ और?',
    when: 'यह कब हुआ? आज, कल, या परसों?',
    crop: 'कौन सी फसल?',
    plot: 'अपने खेत का सर्वे या खसरा नंबर बताइए।',
    policy: 'अपना पॉलिसी या आवेदन नंबर बताइए।',
    phone: 'अपना मोबाइल नंबर बताइए।',
    bankName: 'अपने बैंक का नाम बताइए।',
    bankLast4: 'खाता नंबर के आख़िरी चार अंक बताइए।',
  },
  // TODO: native speaker check
  confirm: 'क्या यह सही है? हाँ या नहीं बोलिए।',
  // TODO: native speaker check
  retry: 'मैं सुन नहीं पाया। कृपया फिर से बोलिए।',
  // TODO: native speaker check (UI labels)
  ui: {
    ...ENGLISH_UI,
    tagline: '72 घंटे की PMFBY फसल नुकसान रिपोर्ट तैयार करने के लिए वॉइस सहायक।',
    disclaimer: 'यह एक मार्गदर्शिका है। यह आपका दावा दर्ज नहीं करती और न ही कोई आधिकारिक बीमा ऐप है।',
    chooseLanguage: 'अपनी भाषा चुनें',
    tapToSpeak: 'बोलने के लिए दबाएँ',
    listening: 'सुन रहा हूँ… रोकने के लिए दबाएँ',
    listenAgain: 'फिर से सुनें',
    typeInstead: 'बोलने के बजाय लिखें',
    useMicInstead: 'माइक से बोलें',
    iDontKnow: 'मुझे नहीं पता',
    back: 'पीछे',
    submitTyped: 'यह उत्तर चुनें',
    understoodLabel: 'मैंने समझा:',
    confirmYes: 'हाँ, सही है',
    confirmNo: 'नहीं, फिर से पूछें',
    confirmHint: 'हाँ या नहीं दबाएँ, या माइक पर बोलें।',
    invalidPhone: 'मोबाइल नंबर 6, 7, 8 या 9 से शुरू होने वाला 10 अंकों का होना चाहिए।',
    invalidLast4: 'कृपया बैंक खाते के आख़िरी 4 अंक बताइए।',
    errors: {
      'not-allowed': 'माइक्रोफ़ोन की अनुमति नहीं मिली। टाइपिंग मोड में आगे बढ़ें।',
      unsupported: 'इस ब्राउज़र में वॉइस उपलब्ध नहीं है। टाइपिंग मोड में आगे बढ़ें।',
      network: 'वॉइस पहचान के लिए इंटरनेट चाहिए। टाइपिंग मोड में आगे बढ़ें।',
      'no-voice': 'इस भाषा के लिए आवाज़ उपलब्ध नहीं है। पाठ स्क्रीन पर दिखाया जा रहा है।',
      'language-not-supported': 'इस भाषा के लिए वॉइस समर्थन नहीं है। टाइपिंग मोड में आगे बढ़ें।',
      'audio-capture': 'माइक्रोफ़ोन नहीं मिला। टाइपिंग मोड में आगे बढ़ें।',
      'no-speech': 'आवाज़ सुनाई नहीं दी। फिर से बोलें या नीचे लिखें।',
      aborted: 'सुनना बंद हो गया। फिर से कोशिश करने के लिए माइक दबाएँ।',
      insecure: 'माइक्रोफ़ोन केवल https या localhost पर चलता है। टाइपिंग मोड में आगे बढ़ें।',
    },
    countdown: {
      ...ENGLISH_UI.countdown,
      title: '72 घंटे की समय सीमा',
      leftSuffix: '72 घंटे में से शेष',
      urgent: 'तत्काल: 12 घंटे से कम समय बचा है।',
      expired: '72 घंटे की समय सीमा बीत चुकी हो सकती है। फिर भी अभी रिपोर्ट करें और अपने बैंक या कृषि कार्यालय से पूछें।',
      readTimeLeft: 'बचा हुआ समय सुनें',
    },
    summary: {
      ...ENGLISH_UI.summary,
      title: 'आपकी फसल नुकसान रिपोर्ट का सारांश',
      readToMe: 'मुझे पढ़कर सुनाएँ',
      callScriptTitle: 'कॉल करते समय यह पढ़ें',
      waysToReportTitle: 'रिपोर्ट करने के आधिकारिक तरीके',
      photoReminder: 'नुकसान की साफ़ फ़ोटो लें।',
      verifyReminder: 'किसी भी नंबर या नियम पर भरोसा करने से पहले आधिकारिक PMFBY वेबसाइट देखें।',
      saveOnPhone: 'इस फ़ोन पर सेव करें',
      savedConfirm: 'इस फ़ोन पर सेव हो गया।',
      startNew: 'नई रिपोर्ट शुरू करें',
      damageLabels: {
        hail: 'ओलावृष्टि (ओले)',
        flood: 'बाढ़ / जलभराव',
        landslide: 'भूस्खलन',
        other: 'अन्य फसल नुकसान',
      },
      whenLabels: {
        today: 'आज',
        yesterday: 'कल',
        twoDaysAgo: 'परसों',
        morning: 'सुबह',
        afternoon: 'दोपहर',
        evening: 'शाम',
        night: 'रात',
      },
    },
  },
  // TODO: native speaker check
  yes: ['हाँ', 'हां', 'जी', 'सही', 'ठीक है', 'haan', 'ji', 'sahi', 'theek hai', 'yes', 'ok'],
  // TODO: native speaker check
  no: ['नहीं', 'नही', 'गलत', 'nahi', 'nahin', 'galat', 'no'],
  // TODO: native speaker check
  fillers: ['मतलब', 'अरे', 'matlab', 'arre', 'um', 'uh', 'hmm'],
  // TODO: native speaker check
  correctionMarkers: ['नहीं', 'nahi'],
  // TODO: native speaker check
  digitWords: {
    0: ['शून्य', 'shunya'],
    1: ['एक', 'ek'],
    2: ['दो', 'do'],
    3: ['तीन', 'teen'],
    4: ['चार', 'chaar', 'char'],
    5: ['पाँच', 'पांच', 'paanch', 'panch'],
    6: ['छह', 'chhe', 'chhah'],
    7: ['सात', 'saat'],
    8: ['आठ', 'aath'],
    9: ['नौ', 'nau'],
  },
  // TODO: native speaker check
  when: {
    today: ['आज', 'aaj'],
    yesterday: ['कल', 'kal'],
    twoDaysAgo: ['परसों', 'दो दिन पहले', 'parson'],
  },
  // TODO: native speaker check
  timeOfDay: {
    morning: ['सुबह', 'subah'],
    afternoon: ['दोपहर', 'dopahar'],
    evening: ['शाम', 'shaam'],
    night: ['रात', 'raat'],
  },
  // TODO: native speaker check
  damage: {
    hail: ['ओले', 'ओला', 'ओलावृष्टि', 'ola', 'ole'],
    flood: ['बाढ़', 'baadh'],
    landslide: ['भूस्खलन', 'bhuskhalan'],
  },
  // TODO: native speaker check
  crops: {
    paddy: ['धान', 'चावल', 'dhaan'],
    cotton: ['कपास', 'kapas'],
    chilli: ['मिर्च', 'mirch'],
    maize: ['मक्का', 'makka'],
    groundnut: ['मूंगफली', 'moongfali'],
    sugarcane: ['गन्ना', 'ganna'],
    turmeric: ['हल्दी', 'haldi'],
    redgram: ['अरहर', 'तूर', 'arhar', 'tur'],
    blackgram: ['उड़द', 'urad'],
    greengram: ['मूंग', 'moong'],
    jowar: ['ज्वार', 'jowar'],
    bajra: ['बाजरा', 'bajra'],
    wheat: ['गेहूं', 'गेहूँ', 'gehun'],
    chickpea: ['चना', 'chana'],
    mustard: ['सरसों', 'sarson'],
  },
};

function makeBetaLanguage({ code, name, englishName, speechCode }) {
  return {
    ...ENGLISH,
    code,
    name,
    englishName,
    speechCode,
    status: 'beta',
  };
}

export const LANGUAGES = {
  te: TELUGU,
  hi: HINDI,
  en: ENGLISH,
  ta: makeBetaLanguage({ code: 'ta', name: 'தமிழ்', englishName: 'Tamil', speechCode: 'ta-IN' }),
  kn: makeBetaLanguage({ code: 'kn', name: 'ಕನ್ನಡ', englishName: 'Kannada', speechCode: 'kn-IN' }),
  mr: makeBetaLanguage({ code: 'mr', name: 'मराठी', englishName: 'Marathi', speechCode: 'mr-IN' }),
  bn: makeBetaLanguage({ code: 'bn', name: 'বাংলা', englishName: 'Bengali', speechCode: 'bn-IN' }),
  gu: makeBetaLanguage({ code: 'gu', name: 'ગુજરાતી', englishName: 'Gujarati', speechCode: 'gu-IN' }),
  ml: makeBetaLanguage({ code: 'ml', name: 'മലയാളം', englishName: 'Malayalam', speechCode: 'ml-IN' }),
  pa: makeBetaLanguage({ code: 'pa', name: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', speechCode: 'pa-IN' }),
};

export const FULL_LANGUAGES = Object.values(LANGUAGES).filter((l) => l.status === 'full');
export const BETA_LANGUAGES = Object.values(LANGUAGES).filter((l) => l.status === 'beta');

export function getLanguage(code) {
  return LANGUAGES[code] || ENGLISH;
}

export function collectContentWords(lang) {
  const words = new Set();
  const addList = (list) => {
    if (!Array.isArray(list)) return;
    for (const item of list) {
      const n = normalize(item);
      if (n) words.add(n);
    }
  };

  addList(lang.yes);
  addList(lang.no);
  addList(lang.correctionMarkers);
  Object.values(lang.digitWords || {}).forEach(addList);
  Object.values(lang.when || {}).forEach(addList);
  Object.values(lang.timeOfDay || {}).forEach(addList);
  Object.values(lang.damage || {}).forEach(addList);
  Object.values(lang.crops || {}).forEach(addList);
  return words;
}
