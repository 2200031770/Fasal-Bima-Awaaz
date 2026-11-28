import { normalize } from '../lib/parse.js';

/* ─────────────────────────────────────────────
   SHARED UI STRINGS  (English base)
───────────────────────────────────────────── */
const ENGLISH_UI = {
  appName: 'Fasal Bima Awaaz',
  disclaimer: 'This is a guide. It does NOT file your claim.',
  chooseLanguage: 'Choose your language',
  tapToSpeak: '🎤  Tap here and speak',
  listening: '🔴  Listening…  Tap to stop',
  listenAgain: '🔊  Hear question again',
  typeInstead: '⌨️  Type instead',
  useMicInstead: '🎤  Use microphone',
  iDontKnow: "Skip — I don't know",
  back: '← Back',
  submitTyped: '✓  Use this answer',
  understoodLabel: 'I heard:',
  confirmYes: '✓  Yes, correct',
  confirmNo: '✗  No, say again',
  lowConfidenceNote: 'Hard to hear — please check the answer carefully.',
  truncatedLast4Note: 'Using the last 4 digits. Please check.',
  invalidPhone: 'Need 10 digits starting with 6–9. Try again.',
  invalidLast4: 'Please give 4 digits. Try again.',
  emptyTyped: 'Please type something or tap Skip.',
  questionProgress: '{current} of {total}',
  tryDemo: 'See a demo report',
  demoBanner: 'Demo — not a real report',
  myReportsLink: 'My saved reports',
  changeLanguage: '🌐  Change language',
  errors: {
    'not-allowed': 'Microphone was blocked. Please type below.',
    unsupported: 'Voice not supported. Please type below.',
    network: 'No internet for voice. Please type below.',
    'no-voice': 'No voice installed for this language. Question shown on screen.',
    'language-not-supported': 'Voice not available for this language. Please type below.',
    'audio-capture': 'No microphone found. Please type below.',
    'no-speech': 'Did not hear you. Please try again.',
    aborted: 'Stopped listening. Tap mic to try again.',
    insecure: 'Microphone needs https. Please type below.',
  },
  countdown: {
    title: '⏰  Time left to report',
    leftSuffix: 'of 72 hours remaining',
    urgent: '⚠️  Less than 12 hours left — report now!',
    expired: '⚠️  72 hours may have passed. Report NOW — ask your bank or agriculture office.',
    readTimeLeft: '🔊  Hear time left',
  },
  summary: {
    title: 'Your report is ready',
    missingBadge: '— missing —',
    optionalSection: 'Optional',
    yourNameLabel: 'Your name',
    yourNamePlaceholder: 'Type your name',
    stateLabel: 'State',
    statePlaceholder: 'Select state',
    stateNote: 'Rules may differ by state.',
    areaWideLabel: 'Whole village / area was damaged',
    readToMe: '🔊  Read report to me',
    englishCopyTitle: 'English copy',
    callScriptTitle: '📞  Say this when you call',
    callScriptEnglishTitle: 'Call script (English)',
    waysToReportTitle: '📋  How to report',
    photoReminder: '📷  Take photos of the damage before calling.',
    verifyReminder: 'Check the PMFBY website for official rules.',
    expiredOrAreaNote: 'Report now anyway — ask your bank or agriculture office.',
    saveOnPhone: '💾  Save on this phone',
    savedConfirm: '✓  Saved on this phone.',
    startNew: 'Start a new report',
    fieldLabels: {
      damageType: 'Damage',
      when: 'When',
      crop: 'Crop',
      plot: 'Plot / Survey no.',
      policy: 'Policy / App. no.',
      phone: 'Mobile',
      bankName: 'Bank',
      bankLast4: 'Acct. last 4 digits',
    },
    damageLabels: {
      hail: 'Hailstorm',
      flood: 'Flooding',
      landslide: 'Landslide',
      other: 'Other damage',
    },
    whenLabels: {
      today: 'Today',
      yesterday: 'Yesterday',
      twoDaysAgo: '2 days ago',
      morning: 'Morning',
      afternoon: 'Afternoon',
      evening: 'Evening',
      night: 'Night',
    },
  },
  reports: {
    title: 'Saved reports',
    empty: 'No saved reports yet.',
    open: 'Open',
    deleteOne: 'Delete',
    deleteAll: 'Delete all',
    backHome: '← Home',
    windowPassed: '72 hrs may have passed',
  },
  voiceCheck: {
    title: 'Voice check',
    backHome: '← Home',
    secureContext: 'Secure (https / localhost)',
    recognitionSupport: 'Speech recognition',
    synthesisSupport: 'Text-to-speech',
    yesLabel: '✓ Yes',
    noLabel: '✗ No',
    voiceAvailable: '✓ Voice found',
    noVoiceAvailable: '✗ No voice',
    speakTest: '🔊  Speak test',
    listenTest: '🎤  Listen test',
    transcriptLabel: 'Transcript',
    confidenceLabel: 'Confidence',
    digitsLabel: 'Digits',
    errorLabel: 'Error',
  },
};

/* ─────────────────────────────────────────────
   ENGLISH
───────────────────────────────────────────── */
export const ENGLISH = {
  code: 'en',
  name: 'English',
  englishName: 'English',
  speechCode: 'en-IN',
  status: 'full',
  greeting: 'Hello. I will help you prepare your crop damage report.',
  questions: {
    damageType: 'What happened to your crop? Say: Hail, Flood, Landslide, or Other.',
    when: 'When did it happen? Say: Today, Yesterday, or Two days ago.',
    crop: 'Which crop was damaged? For example: Paddy, Cotton, Wheat.',
    plot: 'What is your survey or plot number?',
    policy: 'What is your policy or application number?',
    phone: 'What is your 10-digit mobile number?',
    bankName: 'What is your bank name?',
    bankLast4: 'What are the last 4 digits of your bank account?',
  },
  confirm: 'Is this correct?',
  retry: 'Did not hear you. Please try again.',
  ui: ENGLISH_UI,
  yes: ['yes', 'yeah', 'yep', 'ok', 'okay', 'correct', 'right', 'confirm', 'sure', 'done', 'haan', 'ha'],
  no: ['no', 'nope', 'wrong', 'incorrect', 'cancel', 'nahi', 'na'],
  fillers: ['um', 'uh', 'hmm', 'ah', 'er', 'like', 'so'],
  correctionMarkers: ['no', 'i mean', 'sorry', 'wait', 'actually'],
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
    today: ['today', 'tonight', 'this morning', 'this afternoon', 'this evening'],
    yesterday: ['yesterday'],
    twoDaysAgo: ['two days ago', '2 days ago', 'day before yesterday', 'the day before'],
  },
  timeOfDay: {
    morning: ['morning', 'early morning', 'dawn'],
    afternoon: ['afternoon', 'noon', 'midday'],
    evening: ['evening', 'dusk'],
    night: ['night', 'tonight', 'midnight', 'late night'],
  },
  damage: {
    hail: ['hail', 'hailstorm', 'hailstones', 'icy rain', 'ice stones'],
    flood: ['flood', 'flooding', 'floods', 'waterlogging', 'submerged', 'inundated', 'water'],
    landslide: ['landslide', 'landslip', 'mudslide', 'rockslide', 'soil erosion'],
  },
  crops: {
    paddy: ['paddy', 'rice'],
    cotton: ['cotton'],
    chilli: ['chilli', 'chili', 'chillies', 'pepper', 'mirchi'],
    maize: ['maize', 'corn'],
    groundnut: ['groundnut', 'peanut', 'peanuts'],
    sugarcane: ['sugarcane', 'cane'],
    turmeric: ['turmeric', 'haldi'],
    redgram: ['redgram', 'red gram', 'pigeonpea', 'pigeon pea', 'toor', 'arhar', 'tur dal'],
    blackgram: ['blackgram', 'black gram', 'urad', 'urad dal'],
    greengram: ['greengram', 'green gram', 'moong', 'mung'],
    jowar: ['jowar', 'sorghum'],
    bajra: ['bajra', 'pearl millet', 'millet'],
    wheat: ['wheat'],
    chickpea: ['chickpea', 'gram', 'chana', 'bengal gram', 'kala chana'],
    mustard: ['mustard', 'sarson'],
    soybean: ['soybean', 'soya', 'soy'],
    onion: ['onion', 'pyaz', 'kanda'],
    tomato: ['tomato'],
    potato: ['potato', 'aloo'],
  },
};

/* ─────────────────────────────────────────────
   TELUGU
───────────────────────────────────────────── */
// TODO: native speaker check on all Telugu strings
export const TELUGU = {
  code: 'te',
  name: 'తెలుగు',
  englishName: 'Telugu',
  speechCode: 'te-IN',
  status: 'full',
  greeting: 'నమస్కారం. మీ పంట నష్టం రిపోర్ట్ సిద్ధం చేయడంలో నేను సహాయం చేస్తాను.',
  questions: {
    damageType: 'మీ పంటకు ఏమైంది? వడగళ్ల వాన, వరద, కొండచరియలు, లేదా వేరే ఏదైనా చెప్పండి.',
    when: 'ఇది ఎప్పుడు జరిగింది? ఈ రోజు, నిన్న, లేదా రెండు రోజుల క్రితం?',
    crop: 'ఏ పంట నష్టపోయింది? ఉదాహరణకు వరి, పత్తి, మొక్కజొన్న.',
    plot: 'మీ పొలం సర్వే నంబర్ చెప్పండి.',
    policy: 'మీ పాలసీ లేదా దరఖాస్తు నంబర్ చెప్పండి.',
    phone: 'మీ 10 అంకెల మొబైల్ నంబర్ చెప్పండి.',
    bankName: 'మీ బ్యాంకు పేరు చెప్పండి.',
    bankLast4: 'మీ ఖాతా నంబర్ చివరి నాలుగు అంకెలు చెప్పండి.',
  },
  confirm: 'ఇది సరైనదేనా?',
  retry: 'వినిపించలేదు. దయచేసి మళ్ళీ చెప్పండి.',
  ui: {
    ...ENGLISH_UI,
    disclaimer: 'ఇది కేవలం మార్గదర్శి. ఇది మీ క్లెయిమ్ దాఖలు చేయదు.',
    chooseLanguage: 'మీ భాషను ఎంచుకోండి',
    tapToSpeak: '🎤  నొక్కి మాట్లాడండి',
    listening: '🔴  వింటున్నాను…  ఆపడానికి నొక్కండి',
    listenAgain: '🔊  మళ్ళీ వినండి',
    typeInstead: '⌨️  టైప్ చేయండి',
    useMicInstead: '🎤  మైక్ వాడండి',
    iDontKnow: 'తెలియదు — దాటవేయండి',
    back: '← వెనక్కి',
    submitTyped: '✓  ఈ సమాధానం వాడండి',
    understoodLabel: 'నేను విన్నాను:',
    confirmYes: '✓  అవును, సరైనది',
    confirmNo: '✗  కాదు, మళ్ళీ చెప్పండి',
    lowConfidenceNote: 'సరిగా వినిపించలేదు — సమాధానం తనిఖీ చేయండి.',
    invalidPhone: '6–9తో మొదలయ్యే 10 అంకెలు అవసరం.',
    invalidLast4: '4 అంకెలు మాత్రమే చెప్పండి.',
    emptyTyped: 'ఏదైనా టైప్ చేయండి లేదా దాటవేయండి.',
    questionProgress: '{current} లో {total}',
    errors: {
      ...ENGLISH_UI.errors,
      'not-allowed': 'మైక్రోఫోన్ బ్లాక్ అయింది. దయచేసి టైప్ చేయండి.',
      unsupported: 'వాయిస్ అందుబాటులో లేదు. టైప్ చేయండి.',
      network: 'ఇంటర్నెట్ అవసరం. టైప్ చేయండి.',
      'no-voice': 'ఈ భాషకు వాయిస్ ఇన్స్టాల్ కాలేదు.',
      'no-speech': 'వినిపించలేదు. మళ్ళీ ప్రయత్నించండి.',
    },
    countdown: {
      ...ENGLISH_UI.countdown,
      title: '⏰  రిపోర్ట్ చేయడానికి మిగిలిన సమయం',
      leftSuffix: '72 గంటలలో మిగిలి ఉన్నాయి',
      urgent: '⚠️  12 గంటలకంటే తక్కువ సమయం — ఇప్పుడే రిపోర్ట్ చేయండి!',
      expired: '⚠️  72 గంటలు ముగిసి ఉండవచ్చు. ఇప్పుడే రిపోర్ట్ చేయండి.',
      readTimeLeft: '🔊  మిగిలిన సమయం వినండి',
    },
    summary: {
      ...ENGLISH_UI.summary,
      title: 'మీ రిపోర్ట్ సిద్ధంగా ఉంది',
      readToMe: '🔊  నాకు చదివి వినిపించండి',
      callScriptTitle: '📞  కాల్ చేసినప్పుడు ఇది చెప్పండి',
      waysToReportTitle: '📋  రిపోర్ట్ చేయడానికి మార్గాలు',
      photoReminder: '📷  కాల్ చేయడానికి ముందు నష్టం ఫోటోలు తీయండి.',
      saveOnPhone: '💾  ఈ ఫోన్‌లో సేవ్ చేయండి',
      savedConfirm: '✓  సేవ్ అయింది.',
      startNew: 'కొత్త రిపోర్ట్ ప్రారంభించండి',
      damageLabels: {
        hail: 'వడగళ్ల వాన',
        flood: 'వరద',
        landslide: 'కొండచరియలు',
        other: 'ఇతర నష్టం',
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
    reports: {
      ...ENGLISH_UI.reports,
      title: 'సేవ్ చేసిన రిపోర్ట్లు',
      empty: 'ఇంకా రిపోర్ట్లు లేవు.',
      open: 'తెరవండి',
      deleteOne: 'తొలగించు',
      deleteAll: 'అన్నీ తొలగించు',
      backHome: '← ముందుకు',
      windowPassed: '72 గంటలు ముగిసి ఉండవచ్చు',
    },
    voiceCheck: { ...ENGLISH_UI.voiceCheck, title: 'వాయిస్ తనిఖీ', backHome: '← ముందుకు' },
  },
  yes: ['అవును', 'సరే', 'సరైనదే', 'ఔను', 'అవు', 'avunu', 'sare', 'yes', 'ok', 'okay', 'ha', 'haan'],
  no: ['కాదు', 'లేదు', 'తప్పు', 'వద్దు', 'kaadu', 'ledu', 'tappu', 'no', 'nahi', 'nope'],
  fillers: ['అంటే', 'ఏంటంటే', 'ఉమ్', 'హ్మ్', 'aa', 'ante', 'entante', 'um', 'uh', 'hmm', 'err'],
  correctionMarkers: ['కాదు', 'కాదు కాదు', 'సారీ', 'కాదులే', 'kaadu', 'sorry', 'no wait'],
  digitWords: {
    0: ['సున్నా', 'sunna', 'zero', 'oh'],
    1: ['ఒకటి', 'okati', 'one'],
    2: ['రెండు', 'rendu', 'two'],
    3: ['మూడు', 'moodu', 'three'],
    4: ['నాలుగు', 'naalugu', 'four'],
    5: ['ఐదు', 'aidu', 'five'],
    6: ['ఆరు', 'aaru', 'six'],
    7: ['ఏడు', 'edu', 'seven'],
    8: ['ఎనిమిది', 'enimidi', 'eight'],
    9: ['తొమ్మిది', 'tommidi', 'nine'],
  },
  when: {
    today: ['ఈ రోజు', 'ఇవాళ', 'నేడు', 'ee roju', 'ivala', 'today', 'ippude'],
    yesterday: ['నిన్న', 'ninna', 'yesterday'],
    twoDaysAgo: ['రెండు రోజుల క్రితం', 'మొన్న', 'monna', 'two days ago', 'parson'],
  },
  timeOfDay: {
    morning: ['ఉదయం', 'పొద్దున', 'udayam', 'morning'],
    afternoon: ['మధ్యాహ్నం', 'madhyahnam', 'afternoon'],
    evening: ['సాయంత్రం', 'sayantram', 'evening'],
    night: ['రాత్రి', 'ratri', 'raatri', 'night'],
  },
  damage: {
    hail: ['వడగళ్ళు', 'వడగళ్ల', 'వడగండ్ల', 'vadagallu', 'hail', 'hailstorm'],
    flood: ['వరద', 'వరదలు', 'varada', 'flood', 'flooding'],
    landslide: ['కొండచరియలు', 'కొండ చరియలు', 'kondachariyalu', 'landslide'],
  },
  crops: {
    paddy: ['వరి', 'vari', 'dhaan', 'rice', 'paddy'],
    cotton: ['పత్తి', 'patti', 'cotton'],
    chilli: ['మిరప', 'మిర్చి', 'mirapa', 'mirchi', 'chilli'],
    maize: ['మొక్కజొన్న', 'mokkajonna', 'maize', 'corn'],
    groundnut: ['వేరుశెనగ', 'verusenaga', 'groundnut', 'peanut'],
    sugarcane: ['చెరకు', 'cherku', 'sugarcane'],
    turmeric: ['పసుపు', 'pasupu', 'turmeric', 'haldi'],
    redgram: ['కంది', 'kandi', 'redgram', 'arhar', 'toor'],
    blackgram: ['మినుము', 'minumu', 'blackgram', 'urad'],
    greengram: ['పెసర', 'pesara', 'greengram', 'moong'],
    jowar: ['జొన్న', 'jonna', 'jowar', 'sorghum'],
    wheat: ['గోధుమ', 'godhuma', 'wheat'],
    chickpea: ['శనగ', 'senaga', 'chickpea', 'chana'],
    mustard: ['ఆవాలు', 'avalu', 'mustard'],
    soybean: ['సోయా', 'soya', 'soybean'],
    onion: ['ఉల్లి', 'ulli', 'onion'],
    tomato: ['టొమాటో', 'tomato'],
  },
};

/* ─────────────────────────────────────────────
   HINDI
───────────────────────────────────────────── */
// TODO: native speaker check on all Hindi strings
export const HINDI = {
  code: 'hi',
  name: 'हिन्दी',
  englishName: 'Hindi',
  speechCode: 'hi-IN',
  status: 'full',
  greeting: 'नमस्कार। मैं आपकी फसल नुकसान की रिपोर्ट तैयार करने में मदद करूँगा।',
  questions: {
    damageType: 'आपकी फसल को क्या हुआ? बोलें: ओले, बाढ़, भूस्खलन, या कुछ और।',
    when: 'यह कब हुआ? बोलें: आज, कल, या परसों।',
    crop: 'कौन सी फसल नष्ट हुई? जैसे: धान, कपास, गेहूं।',
    plot: 'अपने खेत का सर्वे या खसरा नंबर बताइए।',
    policy: 'अपना पॉलिसी या आवेदन नंबर बताइए।',
    phone: 'अपना 10 अंकों का मोबाइल नंबर बताइए।',
    bankName: 'अपने बैंक का नाम बताइए।',
    bankLast4: 'अपने खाते के आख़िरी 4 अंक बताइए।',
  },
  confirm: 'क्या यह सही है?',
  retry: 'सुनाई नहीं दिया। कृपया फिर से बोलिए।',
  ui: {
    ...ENGLISH_UI,
    disclaimer: 'यह सिर्फ़ मार्गदर्शिका है। यह दावा दर्ज नहीं करती।',
    chooseLanguage: 'अपनी भाषा चुनें',
    tapToSpeak: '🎤  यहाँ दबाएँ और बोलें',
    listening: '🔴  सुन रहा हूँ…  रोकने के लिए दबाएँ',
    listenAgain: '🔊  सवाल फिर सुनें',
    typeInstead: '⌨️  टाइप करें',
    useMicInstead: '🎤  माइक से बोलें',
    iDontKnow: 'पता नहीं — छोड़ें',
    back: '← पीछे',
    submitTyped: '✓  यह उत्तर लें',
    understoodLabel: 'मैंने सुना:',
    confirmYes: '✓  हाँ, सही है',
    confirmNo: '✗  नहीं, फिर पूछें',
    lowConfidenceNote: 'ठीक से सुनाई नहीं दिया — उत्तर जाँचें।',
    invalidPhone: '6–9 से शुरू 10 अंक चाहिए।',
    invalidLast4: 'सिर्फ़ 4 अंक बताइए।',
    emptyTyped: 'कुछ टाइप करें या छोड़ें।',
    questionProgress: '{total} में से {current}',
    errors: {
      ...ENGLISH_UI.errors,
      'not-allowed': 'माइक की अनुमति नहीं। टाइप करें।',
      unsupported: 'वॉइस उपलब्ध नहीं। टाइप करें।',
      network: 'इंटरनेट नहीं। टाइप करें।',
      'no-voice': 'इस भाषा के लिए आवाज़ नहीं मिली।',
      'no-speech': 'आवाज़ नहीं सुनी। फिर बोलें।',
    },
    countdown: {
      ...ENGLISH_UI.countdown,
      title: '⏰  रिपोर्ट के लिए बचा समय',
      leftSuffix: '72 घंटे में बचा समय',
      urgent: '⚠️  12 घंटे से कम — अभी रिपोर्ट करें!',
      expired: '⚠️  72 घंटे बीत गए होंगे। अभी रिपोर्ट करें।',
      readTimeLeft: '🔊  बचा समय सुनें',
    },
    summary: {
      ...ENGLISH_UI.summary,
      title: 'आपकी रिपोर्ट तैयार है',
      readToMe: '🔊  मुझे पढ़कर सुनाएँ',
      callScriptTitle: '📞  फ़ोन करते समय यह बोलें',
      waysToReportTitle: '📋  रिपोर्ट करने के तरीके',
      photoReminder: '📷  फ़ोन से पहले नुकसान की फ़ोटो लें।',
      saveOnPhone: '💾  फ़ोन में सेव करें',
      savedConfirm: '✓  सेव हो गया।',
      startNew: 'नई रिपोर्ट शुरू करें',
      damageLabels: {
        hail: 'ओलावृष्टि',
        flood: 'बाढ़',
        landslide: 'भूस्खलन',
        other: 'अन्य नुकसान',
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
    reports: {
      ...ENGLISH_UI.reports,
      title: 'सेव की गई रिपोर्ट',
      empty: 'अभी कोई रिपोर्ट नहीं।',
      open: 'खोलें',
      deleteOne: 'हटाएँ',
      deleteAll: 'सब हटाएँ',
      backHome: '← वापस',
      windowPassed: '72 घंटे बीत गए होंगे',
    },
    voiceCheck: { ...ENGLISH_UI.voiceCheck, title: 'वॉइस जाँच', backHome: '← वापस' },
  },
  yes: ['हाँ', 'हां', 'जी', 'सही', 'ठीक है', 'ठीक', 'बिल्कुल', 'haan', 'ji', 'theek', 'yes', 'ok', 'okay'],
  no: ['नहीं', 'नही', 'गलत', 'नहीं है', 'नहीं चाहिए', 'nahi', 'nahin', 'galat', 'no'],
  fillers: ['मतलब', 'अरे', 'matlab', 'arre', 'um', 'uh', 'hmm', 'woh', 'bas'],
  correctionMarkers: ['नहीं', 'रुकिए', 'सॉरी', 'nahi', 'ruko', 'sorry', 'no wait'],
  digitWords: {
    0: ['शून्य', 'zero', 'shunya', 'oh'],
    1: ['एक', 'ek', 'one'],
    2: ['दो', 'do', 'two'],
    3: ['तीन', 'teen', 'three'],
    4: ['चार', 'chaar', 'char', 'four'],
    5: ['पाँच', 'पांच', 'paanch', 'panch', 'five'],
    6: ['छह', 'chhah', 'chhe', 'six'],
    7: ['सात', 'saat', 'seven'],
    8: ['आठ', 'aath', 'eight'],
    9: ['नौ', 'nau', 'nine'],
  },
  when: {
    today: ['आज', 'aaj', 'today', 'abhi'],
    yesterday: ['कल', 'kal', 'yesterday'],
    twoDaysAgo: ['परसों', 'दो दिन पहले', 'parson', 'two days ago'],
  },
  timeOfDay: {
    morning: ['सुबह', 'subah', 'morning'],
    afternoon: ['दोपहर', 'dopahar', 'afternoon'],
    evening: ['शाम', 'shaam', 'evening'],
    night: ['रात', 'raat', 'night'],
  },
  damage: {
    hail: ['ओले', 'ओला', 'ओलावृष्टि', 'ole', 'ola', 'hail', 'hailstorm'],
    flood: ['बाढ़', 'बाढ', 'baadh', 'flood', 'flooding', 'paani'],
    landslide: ['भूस्खलन', 'पहाड़ टूटा', 'bhuskhalan', 'landslide'],
  },
  crops: {
    paddy: ['धान', 'चावल', 'dhaan', 'chawal', 'rice', 'paddy'],
    cotton: ['कपास', 'kapas', 'cotton'],
    chilli: ['मिर्च', 'mirch', 'chilli', 'mirchi'],
    maize: ['मक्का', 'makka', 'maize', 'corn'],
    groundnut: ['मूंगफली', 'moongfali', 'groundnut', 'peanut'],
    sugarcane: ['गन्ना', 'ganna', 'sugarcane'],
    turmeric: ['हल्दी', 'haldi', 'turmeric'],
    redgram: ['अरहर', 'तूर', 'arhar', 'tur', 'redgram'],
    blackgram: ['उड़द', 'urad', 'blackgram'],
    greengram: ['मूंग', 'moong', 'greengram'],
    jowar: ['ज्वार', 'jowar', 'sorghum'],
    bajra: ['बाजरा', 'bajra', 'millet'],
    wheat: ['गेहूं', 'गेहूँ', 'gehun', 'wheat'],
    chickpea: ['चना', 'chana', 'chickpea'],
    mustard: ['सरसों', 'sarson', 'mustard'],
    soybean: ['सोयाबीन', 'soyabean', 'soybean'],
    onion: ['प्याज', 'pyaz', 'onion'],
    tomato: ['टमाटर', 'tamatar', 'tomato'],
    potato: ['आलू', 'aloo', 'potato'],
  },
};

/* ─────────────────────────────────────────────
   HELPER: build a full non-English language from
   minimal native-language overrides + English fallbacks
───────────────────────────────────────────── */
function makeFullLanguage({
  code, name, englishName, speechCode,
  greeting, questions, confirm, retry,
  uiOverrides = {},
  yes, no, fillers, correctionMarkers,
  digitWords, when, timeOfDay, damage, crops,
}) {
  return {
    code, name, englishName, speechCode,
    status: 'full',
    greeting,
    questions: { ...ENGLISH.questions, ...questions },
    confirm,
    retry,
    ui: {
      ...ENGLISH_UI,
      ...uiOverrides,
      countdown: { ...ENGLISH_UI.countdown, ...(uiOverrides.countdown || {}) },
      summary: { ...ENGLISH_UI.summary, ...(uiOverrides.summary || {}) },
      reports: { ...ENGLISH_UI.reports, ...(uiOverrides.reports || {}) },
      voiceCheck: { ...ENGLISH_UI.voiceCheck, ...(uiOverrides.voiceCheck || {}) },
      errors: { ...ENGLISH_UI.errors, ...(uiOverrides.errors || {}) },
    },
    yes: [...(yes || []), ...ENGLISH.yes],
    no: [...(no || []), ...ENGLISH.no],
    fillers: [...(fillers || []), ...ENGLISH.fillers],
    correctionMarkers: [...(correctionMarkers || []), ...ENGLISH.correctionMarkers],
    digitWords: mergeDigitWords(digitWords),
    when: mergeWhen(when),
    timeOfDay: mergeTimeOfDay(timeOfDay),
    damage: mergeDamage(damage),
    crops: mergeCrops(crops),
  };
}

function mergeDigitWords(native) {
  const result = {};
  for (let i = 0; i <= 9; i++) {
    result[i] = [...(native?.[i] || []), ...ENGLISH.digitWords[i]];
  }
  return result;
}
function mergeWhen(native) {
  return {
    today: [...(native?.today || []), ...ENGLISH.when.today],
    yesterday: [...(native?.yesterday || []), ...ENGLISH.when.yesterday],
    twoDaysAgo: [...(native?.twoDaysAgo || []), ...ENGLISH.when.twoDaysAgo],
  };
}
function mergeTimeOfDay(native) {
  return {
    morning: [...(native?.morning || []), ...ENGLISH.timeOfDay.morning],
    afternoon: [...(native?.afternoon || []), ...ENGLISH.timeOfDay.afternoon],
    evening: [...(native?.evening || []), ...ENGLISH.timeOfDay.evening],
    night: [...(native?.night || []), ...ENGLISH.timeOfDay.night],
  };
}
function mergeDamage(native) {
  return {
    hail: [...(native?.hail || []), ...ENGLISH.damage.hail],
    flood: [...(native?.flood || []), ...ENGLISH.damage.flood],
    landslide: [...(native?.landslide || []), ...ENGLISH.damage.landslide],
  };
}
function mergeCrops(native) {
  const result = {};
  const allKeys = new Set([...Object.keys(ENGLISH.crops), ...Object.keys(native || {})]);
  for (const k of allKeys) {
    result[k] = [...(native?.[k] || []), ...(ENGLISH.crops[k] || [])];
  }
  return result;
}

/* ─────────────────────────────────────────────
   MARATHI
───────────────────────────────────────────── */
// TODO: native speaker check
export const MARATHI = makeFullLanguage({
  code: 'mr', name: 'मराठी', englishName: 'Marathi', speechCode: 'mr-IN',
  greeting: 'नमस्कार. मी तुम्हाला पीक नुकसान अहवाल तयार करण्यात मदत करेन.',
  questions: {
    damageType: 'तुमच्या पिकाला काय झाले? सांगा: गारपीट, पूर, भूस्खलन, किंवा इतर.',
    when: 'हे कधी झाले? आज, काल, किंवा परवा?',
    crop: 'कोणते पीक खराब झाले? उदा. धान, कापूस, गहू.',
    plot: 'तुमचा सर्व्हे किंवा गट नंबर सांगा.',
    policy: 'तुमचा पॉलिसी किंवा अर्ज नंबर सांगा.',
    phone: 'तुमचा 10 अंकी मोबाइल नंबर सांगा.',
    bankName: 'तुमच्या बँकेचे नाव सांगा.',
    bankLast4: 'खात्याचे शेवटचे 4 अंक सांगा.',
  },
  confirm: 'हे बरोबर आहे का?',
  retry: 'ऐकू आले नाही. कृपया पुन्हा सांगा.',
  uiOverrides: {
    disclaimer: 'हे फक्त मार्गदर्शक आहे. हे दावा दाखल करत नाही.',
    tapToSpeak: '🎤  इथे दाबा आणि बोला',
    listening: '🔴  ऐकतोय…  थांबवण्यासाठी दाबा',
    confirmYes: '✓  हो, बरोबर',
    confirmNo: '✗  नाही, पुन्हा सांगा',
    iDontKnow: 'माहीत नाही — वगळा',
    back: '← मागे',
    summary: {
      ...ENGLISH_UI.summary,
      damageLabels: { hail: 'गारपीट', flood: 'पूर', landslide: 'भूस्खलन', other: 'इतर' },
      whenLabels: { today: 'आज', yesterday: 'काल', twoDaysAgo: 'परवा', morning: 'सकाळी', afternoon: 'दुपारी', evening: 'संध्याकाळी', night: 'रात्री' },
    },
  },
  yes: ['हो', 'हाय', 'बरोबर', 'ठीक', 'ho', 'hay', 'theek'],
  no: ['नाही', 'चुकीचे', 'nahi', 'chukiche'],
  fillers: ['म्हणजे', 'हं', 'mhanje', 'hm'],
  correctionMarkers: ['नाही', 'थांब', 'nahi', 'thamb', 'sorry'],
  digitWords: {
    0: ['शून्य', 'shunya'], 1: ['एक', 'ek'], 2: ['दोन', 'don'], 3: ['तीन', 'teen'],
    4: ['चार', 'char'], 5: ['पाच', 'paach'], 6: ['सहा', 'saha'], 7: ['सात', 'saat'],
    8: ['आठ', 'aath'], 9: ['नऊ', 'nau'],
  },
  when: { today: ['आज', 'aaj'], yesterday: ['काल', 'kaal'], twoDaysAgo: ['परवा', 'parva'] },
  timeOfDay: { morning: ['सकाळी', 'sakali'], afternoon: ['दुपारी', 'dupari'], evening: ['संध्याकाळी', 'sandhyakali'], night: ['रात्री', 'ratri'] },
  damage: { hail: ['गारपीट', 'garpit'], flood: ['पूर', 'pur'], landslide: ['भूस्खलन', 'bhuskhalan'] },
  crops: { paddy: ['धान', 'तांदूळ', 'dhaan'], cotton: ['कापूस', 'kapus'], wheat: ['गहू', 'gahu'], onion: ['कांदा', 'kanda'], soybean: ['सोयाबीन', 'soyabean'] },
});

/* ─────────────────────────────────────────────
   TAMIL
───────────────────────────────────────────── */
// TODO: native speaker check
export const TAMIL = makeFullLanguage({
  code: 'ta', name: 'தமிழ்', englishName: 'Tamil', speechCode: 'ta-IN',
  greeting: 'வணக்கம். உங்கள் பயிர் சேதத்தை தயாரிக்க உதவுவேன்.',
  questions: {
    damageType: 'உங்கள் பயிருக்கு என்ன ஆனது? கல் மழை, வெள்ளம், நிலச்சரிவு, அல்லது வேறு என்று சொல்லுங்கள்.',
    when: 'இது எப்போது நடந்தது? இன்று, நேற்று, அல்லது இரண்டு நாட்களுக்கு முன்பு?',
    crop: 'எந்த பயிர் பாதிக்கப்பட்டது? எ.கா. நெல், பருத்தி, கோதுமை.',
    plot: 'உங்கள் நில அளவீட்டு எண்ணை சொல்லுங்கள்.',
    policy: 'உங்கள் பாலிசி அல்லது விண்ணப்ப எண்ணை சொல்லுங்கள்.',
    phone: 'உங்கள் 10 இலக்க மொபைல் எண்ணை சொல்லுங்கள்.',
    bankName: 'உங்கள் வங்கியின் பெயரை சொல்லுங்கள்.',
    bankLast4: 'உங்கள் வங்கி கணக்கின் கடைசி 4 இலக்கங்களை சொல்லுங்கள்.',
  },
  confirm: 'இது சரியா?',
  retry: 'கேட்கவில்லை. மீண்டும் சொல்லுங்கள்.',
  uiOverrides: {
    disclaimer: 'இது வழிகாட்டி மட்டுமே. இது உங்கள் க்ளெய்மை தாக்கல் செய்யாது.',
    tapToSpeak: '🎤  இங்கே அழுத்தி பேசுங்கள்',
    listening: '🔴  கேட்கிறேன்…  நிறுத்த அழுத்துங்கள்',
    confirmYes: '✓  ஆம், சரியானது',
    confirmNo: '✗  இல்லை, மீண்டும் கேளுங்கள்',
    iDontKnow: 'தெரியாது — தவிர்க்கவும்',
    back: '← பின்னால்',
    summary: {
      ...ENGLISH_UI.summary,
      damageLabels: { hail: 'கல் மழை', flood: 'வெள்ளம்', landslide: 'நிலச்சரிவு', other: 'மற்றவை' },
      whenLabels: { today: 'இன்று', yesterday: 'நேற்று', twoDaysAgo: 'இரண்டு நாட்கள் முன்', morning: 'காலை', afternoon: 'பிற்பகல்', evening: 'மாலை', night: 'இரவு' },
    },
  },
  yes: ['ஆம்', 'சரி', 'ஆமாம்', 'am', 'sari', 'aamam'],
  no: ['இல்லை', 'தவறு', 'illai', 'thavaru', 'no'],
  fillers: ['என்னன்னா', 'உம்', 'um', 'uh', 'hmm'],
  correctionMarkers: ['இல்லை', 'சொரி', 'illai', 'sorry', 'no wait'],
  digitWords: {
    0: ['சுன்னம்', 'sunnam'], 1: ['ஒன்று', 'ondru'], 2: ['இரண்டு', 'irandu'], 3: ['மூன்று', 'moondru'],
    4: ['நான்கு', 'naangu'], 5: ['ஐந்து', 'aindhu'], 6: ['ஆறு', 'aaru'], 7: ['ஏழு', 'eezhu'],
    8: ['எட்டு', 'ettu'], 9: ['ஒன்பது', 'onbadhu'],
  },
  when: { today: ['இன்று', 'indru'], yesterday: ['நேற்று', 'neetru'], twoDaysAgo: ['இரண்டு நாட்கள் முன்', 'munnadi'] },
  timeOfDay: { morning: ['காலை', 'kaalai'], afternoon: ['பிற்பகல்', 'pirpagal'], evening: ['மாலை', 'maalai'], night: ['இரவு', 'iravu'] },
  damage: { hail: ['கல் மழை', 'kal mazhai'], flood: ['வெள்ளம்', 'vellam'], landslide: ['நிலச்சரிவு', 'nilachariv'] },
  crops: { paddy: ['நெல்', 'nel', 'arisi'], cotton: ['பருத்தி', 'parutti'], wheat: ['கோதுமை', 'godhumai'], sugarcane: ['கரும்பு', 'karumbu'] },
});

/* ─────────────────────────────────────────────
   KANNADA
───────────────────────────────────────────── */
// TODO: native speaker check
export const KANNADA = makeFullLanguage({
  code: 'kn', name: 'ಕನ್ನಡ', englishName: 'Kannada', speechCode: 'kn-IN',
  greeting: 'ನಮಸ್ಕಾರ. ನಿಮ್ಮ ಬೆಳೆ ನಷ್ಟ ವರದಿ ತಯಾರಿಸಲು ನಾನು ಸಹಾಯ ಮಾಡುತ್ತೇನೆ.',
  questions: {
    damageType: 'ನಿಮ್ಮ ಬೆಳೆಗೆ ಏನಾಯಿತು? ಆಲಿಕಲ್ಲು, ಪ್ರವಾಹ, ಭೂಕುಸಿತ, ಅಥವಾ ಬೇರೆ ಏನಾದರೂ ಹೇಳಿ.',
    when: 'ಇದು ಯಾವಾಗ ಆಯಿತು? ಇಂದು, ನಿನ್ನೆ, ಅಥವಾ ಎರಡು ದಿನ ಹಿಂದೆ?',
    crop: 'ಯಾವ ಬೆಳೆ ಹಾಳಾಯಿತು? ಉದಾ: ಭತ್ತ, ಹತ್ತಿ, ಗೋಧಿ.',
    plot: 'ನಿಮ್ಮ ಸರ್ವೆ ನಂಬರ್ ಹೇಳಿ.',
    policy: 'ನಿಮ್ಮ ಪಾಲಿಸಿ ಅಥವಾ ಅರ್ಜಿ ನಂಬರ್ ಹೇಳಿ.',
    phone: 'ನಿಮ್ಮ 10 ಅಂಕಿ ಮೊಬೈಲ್ ನಂಬರ್ ಹೇಳಿ.',
    bankName: 'ನಿಮ್ಮ ಬ್ಯಾಂಕ್ ಹೆಸರು ಹೇಳಿ.',
    bankLast4: 'ಖಾತೆಯ ಕೊನೆಯ 4 ಅಂಕಿಗಳನ್ನು ಹೇಳಿ.',
  },
  confirm: 'ಇದು ಸರಿಯಾಗಿದೆಯೇ?',
  retry: 'ಕೇಳಿಸಲಿಲ್ಲ. ದಯವಿಟ್ಟು ಮತ್ತೆ ಹೇಳಿ.',
  uiOverrides: {
    disclaimer: 'ಇದು ಮಾರ್ಗದರ್ಶಿ ಮಾತ್ರ. ಇದು ಕ್ಲೇಮ್ ದಾಖಲಿಸುವುದಿಲ್ಲ.',
    tapToSpeak: '🎤  ಇಲ್ಲಿ ಒತ್ತಿ ಮಾತನಾಡಿ',
    listening: '🔴  ಕೇಳುತ್ತಿದ್ದೇನೆ…  ನಿಲ್ಲಿಸಲು ಒತ್ತಿ',
    confirmYes: '✓  ಹೌದು, ಸರಿಯಾಗಿದೆ',
    confirmNo: '✗  ಇಲ್ಲ, ಮತ್ತೆ ಕೇಳಿ',
    iDontKnow: 'ಗೊತ್ತಿಲ್ಲ — ಬಿಟ್ಟುಬಿಡಿ',
    back: '← ಹಿಂದೆ',
    summary: {
      ...ENGLISH_UI.summary,
      damageLabels: { hail: 'ಆಲಿಕಲ್ಲು ಮಳೆ', flood: 'ಪ್ರವಾಹ', landslide: 'ಭೂಕುಸಿತ', other: 'ಇತರೆ' },
      whenLabels: { today: 'ಇಂದು', yesterday: 'ನಿನ್ನೆ', twoDaysAgo: 'ಎರಡು ದಿನ ಹಿಂದೆ', morning: 'ಬೆಳಿಗ್ಗೆ', afternoon: 'ಮಧ್ಯಾಹ್ನ', evening: 'ಸಂಜೆ', night: 'ರಾತ್ರಿ' },
    },
  },
  yes: ['ಹೌದು', 'ಸರಿ', 'haudu', 'sari'],
  no: ['ಇಲ್ಲ', 'ತಪ್ಪು', 'illa', 'tappu'],
  fillers: ['ಅಂದರೆ', 'ಉಮ್', 'andare', 'um', 'hmm'],
  correctionMarkers: ['ಇಲ್ಲ', 'ನಿಲ್ಲಿ', 'illa', 'nilli', 'sorry'],
  digitWords: {
    0: ['ಸೊನ್ನೆ', 'sonne'], 1: ['ಒಂದು', 'ondu'], 2: ['ಎರಡು', 'eradu'], 3: ['ಮೂರು', 'mooru'],
    4: ['ನಾಲ್ಕು', 'naalku'], 5: ['ಐದು', 'aidu'], 6: ['ಆರು', 'aaru'], 7: ['ಏಳು', 'eelu'],
    8: ['ಎಂಟು', 'entu'], 9: ['ಒಂಬತ್ತು', 'ombattu'],
  },
  when: { today: ['ಇಂದು', 'indu'], yesterday: ['ನಿನ್ನೆ', 'ninne'], twoDaysAgo: ['ಎರಡು ದಿನ ಹಿಂದೆ', 'monne'] },
  timeOfDay: { morning: ['ಬೆಳಿಗ್ಗೆ', 'beligge'], afternoon: ['ಮಧ್ಯಾಹ್ನ', 'madhyahna'], evening: ['ಸಂಜೆ', 'sanje'], night: ['ರಾತ್ರಿ', 'raatri'] },
  damage: { hail: ['ಆಲಿಕಲ್ಲು', 'alikal'], flood: ['ಪ್ರವಾಹ', 'pravaha'], landslide: ['ภูกุสิต', 'bhookusita'] },
  crops: { paddy: ['ಭತ್ತ', 'bhatta'], cotton: ['ಹತ್ತಿ', 'hatti'], wheat: ['ಗೋಧಿ', 'godhi'], sugarcane: ['ಕಬ್ಬು', 'kabbu'] },
});

/* ─────────────────────────────────────────────
   BENGALI
───────────────────────────────────────────── */
// TODO: native speaker check
export const BENGALI = makeFullLanguage({
  code: 'bn', name: 'বাংলা', englishName: 'Bengali', speechCode: 'bn-IN',
  greeting: 'নমস্কার। আমি আপনার ফসল ক্ষতির রিপোর্ট তৈরি করতে সাহায্য করব।',
  questions: {
    damageType: 'আপনার ফসলের কী হয়েছে? বলুন: শিলাবৃষ্টি, বন্যা, ভূমিধস, অথবা অন্য কিছু।',
    when: 'এটা কখন হয়েছে? আজ, গতকাল, নাকি দুইদিন আগে?',
    crop: 'কোন ফসল নষ্ট হয়েছে? যেমন: ধান, তুলা, গম।',
    plot: 'আপনার জমির সার্ভে নম্বর বলুন।',
    policy: 'আপনার পলিসি বা আবেদন নম্বর বলুন।',
    phone: 'আপনার ১০ ডিজিটের মোবাইল নম্বর বলুন।',
    bankName: 'আপনার ব্যাংকের নাম বলুন।',
    bankLast4: 'আপনার ব্যাংক অ্যাকাউন্টের শেষ ৪ ডিজিট বলুন।',
  },
  confirm: 'এটা কি ঠিক?',
  retry: 'শুনতে পাইনি। আবার বলুন।',
  uiOverrides: {
    disclaimer: 'এটি শুধু গাইড। এটি দাবি দাখিল করে না।',
    tapToSpeak: '🎤  এখানে চাপুন এবং বলুন',
    listening: '🔴  শুনছি…  থামাতে চাপুন',
    confirmYes: '✓  হ্যাঁ, ঠিক আছে',
    confirmNo: '✗  না, আবার বলুন',
    iDontKnow: 'জানি না — বাদ দিন',
    back: '← পেছনে',
    summary: {
      ...ENGLISH_UI.summary,
      damageLabels: { hail: 'শিলাবৃষ্টি', flood: 'বন্যা', landslide: 'ভূমিধস', other: 'অন্যান্য' },
      whenLabels: { today: 'আজ', yesterday: 'গতকাল', twoDaysAgo: 'দুইদিন আগে', morning: 'সকাল', afternoon: 'দুপুর', evening: 'বিকাল', night: 'রাত' },
    },
  },
  yes: ['হ্যাঁ', 'ঠিক', 'হয়', 'haan', 'thik', 'hoi'],
  no: ['না', 'ভুল', 'naa', 'bhul'],
  fillers: ['মানে', 'উম', 'mane', 'um', 'hmm'],
  correctionMarkers: ['না', 'দাঁড়ান', 'naa', 'darao', 'sorry'],
  digitWords: {
    0: ['শূন্য', 'shunno'], 1: ['এক', 'ek'], 2: ['দুই', 'dui'], 3: ['তিন', 'tin'],
    4: ['চার', 'char'], 5: ['পাঁচ', 'paach'], 6: ['ছয়', 'chhoy'], 7: ['সাত', 'saat'],
    8: ['আট', 'aat'], 9: ['নয়', 'noy'],
  },
  when: { today: ['আজ', 'aaj'], yesterday: ['গতকাল', 'gotokal'], twoDaysAgo: ['দুইদিন আগে', 'dui din age'] },
  timeOfDay: { morning: ['সকাল', 'sokal'], afternoon: ['দুপুর', 'dupur'], evening: ['বিকাল', 'bikaal'], night: ['রাত', 'raat'] },
  damage: { hail: ['শিলাবৃষ্টি', 'shilabrishti'], flood: ['বন্যা', 'banya'], landslide: ['ভূমিধস', 'bhumidhosh'] },
  crops: { paddy: ['ধান', 'dhaan'], cotton: ['তুলা', 'tula'], wheat: ['গম', 'gom'], jute: ['পাট', 'pat'] },
});

/* ─────────────────────────────────────────────
   GUJARATI
───────────────────────────────────────────── */
// TODO: native speaker check
export const GUJARATI = makeFullLanguage({
  code: 'gu', name: 'ગુજરાતી', englishName: 'Gujarati', speechCode: 'gu-IN',
  greeting: 'નમસ્તે. હું તમારો પાક નુકસાન અહેવાલ તૈયાર કરવામાં મદદ કરીશ.',
  questions: {
    damageType: 'તમારા પાકને શું થયું? કહો: કરા, પૂર, ભૂસ્ખલન, અથવા બીજું.',
    when: 'ક્યારે થયું? આજ, ગઈ કાલ, અથવા બે દિવસ પહેલાં?',
    crop: 'કયો પાક નુકસાન પામ્યો? દા.ત. ડાંગર, કપાસ, ઘઉં.',
    plot: 'તમારો સર્વે નંબર કહો.',
    policy: 'તમારો પૉલિસી અથવા અરજી નંબર કહો.',
    phone: 'તમારો 10 આંકડાનો મોબાઇલ નંબર કહો.',
    bankName: 'તમારી બૅન્કનું નામ કહો.',
    bankLast4: 'ખાતાના છેલ્લા 4 આંકડા કહો.',
  },
  confirm: 'આ બરાબર છે?',
  retry: 'સંભળ્યું નહિ. ફરીથી કહો.',
  uiOverrides: {
    disclaimer: 'આ ફક્ત માર્ગદર્શક છે. આ દાવો દાખલ નહિ કરે.',
    tapToSpeak: '🎤  અહીં દબાવો અને બોલો',
    listening: '🔴  સાંભળું છું…  રોકવા દબાવો',
    confirmYes: '✓  હા, બરાબર',
    confirmNo: '✗  ના, ફરી પૂછો',
    iDontKnow: 'ખબર નથી — છોડો',
    back: '← પાછળ',
    summary: {
      ...ENGLISH_UI.summary,
      damageLabels: { hail: 'કરા', flood: 'પૂર', landslide: 'ભૂસ્ખલન', other: 'અન્ય' },
      whenLabels: { today: 'આજ', yesterday: 'ગઈ કાલ', twoDaysAgo: 'બે દિવસ પહેલાં', morning: 'સવારે', afternoon: 'બપોરે', evening: 'સાંજે', night: 'રાતે' },
    },
  },
  yes: ['હા', 'ઠીક', 'હાં', 'haa', 'thik', 'haan'],
  no: ['ના', 'ખોટું', 'naa', 'khotu'],
  fillers: ['મતલબ', 'ઉમ', 'matlab', 'um', 'hmm'],
  correctionMarkers: ['ના', 'ઊભા', 'naa', 'ubha', 'sorry'],
  digitWords: {
    0: ['શૂન્ય', 'shunya'], 1: ['એક', 'ek'], 2: ['બે', 'be'], 3: ['ત્રણ', 'tran'],
    4: ['ચાર', 'char'], 5: ['પાંચ', 'paanch'], 6: ['છ', 'chha'], 7: ['સાત', 'saat'],
    8: ['આઠ', 'aath'], 9: ['નવ', 'nav'],
  },
  when: { today: ['આજ', 'aaj'], yesterday: ['ગઈ કાલ', 'gaai kaal'], twoDaysAgo: ['બે દિવસ પહેલાં', 'parsho'] },
  timeOfDay: { morning: ['સવારે', 'savare'], afternoon: ['બપોરે', 'bapore'], evening: ['સાંજે', 'saanje'], night: ['રાતે', 'raate'] },
  damage: { hail: ['કરા', 'kara'], flood: ['પૂર', 'pur'], landslide: ['ભૂસ્ખલન', 'bhuskhalan'] },
  crops: { paddy: ['ડાંગર', 'daangar'], cotton: ['કપાસ', 'kapas'], wheat: ['ઘઉં', 'ghau'], groundnut: ['મગફળી', 'magfali'] },
});

/* ─────────────────────────────────────────────
   MALAYALAM
───────────────────────────────────────────── */
// TODO: native speaker check
export const MALAYALAM = makeFullLanguage({
  code: 'ml', name: 'മലയാളം', englishName: 'Malayalam', speechCode: 'ml-IN',
  greeting: 'നമസ്കാരം. ഞാൻ നിങ്ങളുടെ വിള നഷ്ടം റിപ്പോർട്ട് തയ്യാറാക്കാൻ സഹായിക്കും.',
  questions: {
    damageType: 'നിങ്ങളുടെ വിളക്ക് എന്ത് സംഭവിച്ചു? ആലിപ്പഴം, വെള്ളപ്പൊക്കം, മണ്ണിടിച്ചിൽ, അല്ലെങ്കിൽ മറ്റെന്തെങ്കിലും.',
    when: 'ഇത് എപ്പോൾ സംഭവിച്ചു? ഇന്ന്, ഇന്നലെ, അല്ലെങ്കിൽ രണ്ട് ദിവസം മുമ്പ്?',
    crop: 'ഏത് വിള നശിച്ചു? ഉദാ: നെല്ല്, പരുത്തി, ഗോതമ്പ്.',
    plot: 'നിങ്ങളുടെ സർവ്വേ നമ്പർ പറയൂ.',
    policy: 'നിങ്ങളുടെ പോളിസി അല്ലെങ്കിൽ അപേക്ഷ നമ്പർ പറയൂ.',
    phone: 'നിങ്ങളുടെ 10 അക്ക മൊബൈൽ നമ്പർ പറയൂ.',
    bankName: 'നിങ്ങളുടെ ബാങ്കിന്റെ പേര് പറയൂ.',
    bankLast4: 'ബാങ്ക് അക്കൗണ്ടിന്റെ അവസാന 4 അക്കങ്ങൾ പറയൂ.',
  },
  confirm: 'ഇത് ശരിയാണോ?',
  retry: 'കേൾക്കാൻ കഴിഞ്ഞില്ല. ദയവായി വീണ്ടും പറയൂ.',
  uiOverrides: {
    disclaimer: 'ഇത് ഒരു ഗൈഡ് മാത്രം. ഇത് ക്ലെയിം ഫയൽ ചെയ്യില്ല.',
    tapToSpeak: '🎤  ഇവിടെ ടാപ്പ് ചെയ്ത് സംസാരിക്കൂ',
    listening: '🔴  കേൾക്കുന്നു…  നിർത്താൻ ടാപ്പ് ചെയ്യൂ',
    confirmYes: '✓  അതെ, ശരിയാണ്',
    confirmNo: '✗  ഇല്ല, വീണ്ടും ചോദിക്കൂ',
    iDontKnow: 'അറിയില്ല — ഒഴിവാക്കൂ',
    back: '← പിന്നോക്കം',
    summary: {
      ...ENGLISH_UI.summary,
      damageLabels: { hail: 'ആലിപ്പഴം', flood: 'വെള്ളപ്പൊക്കം', landslide: 'മണ്ണിടിച്ചിൽ', other: 'മറ്റുള്ളവ' },
      whenLabels: { today: 'ഇന്ന്', yesterday: 'ഇന്നലെ', twoDaysAgo: 'രണ്ട് ദിവസം മുമ്പ്', morning: 'രാവിലെ', afternoon: 'ഉച്ചക്ക്', evening: 'വൈകിട്ട്', night: 'രാത്രി' },
    },
  },
  yes: ['അതെ', 'ശരി', 'ate', 'shari'],
  no: ['ഇല്ല', 'തെറ്റ്', 'illa', 'thettu'],
  fillers: ['എന്ന്', 'ഉം', 'ennu', 'um', 'hmm'],
  correctionMarkers: ['ഇല്ല', 'നിൽക്കൂ', 'illa', 'nilkkoo', 'sorry'],
  digitWords: {
    0: ['പൂജ്യം', 'poojyam'], 1: ['ഒന്ന്', 'onnu'], 2: ['രണ്ട്', 'randu'], 3: ['മൂന്ന്', 'moonnu'],
    4: ['നാല്', 'naal'], 5: ['അഞ്ച്', 'anchu'], 6: ['ആറ്', 'aaru'], 7: ['ഏഴ്', 'eezhu'],
    8: ['എട്ട്', 'ettu'], 9: ['ഒൻപത്', 'onpat'],
  },
  when: { today: ['ഇന്ന്', 'innu'], yesterday: ['ഇന്നലെ', 'innale'], twoDaysAgo: ['രണ്ട് ദിവസം മുമ്പ്', 'munnilathe'] },
  timeOfDay: { morning: ['രാവിലെ', 'ravile'], afternoon: ['ഉച്ചക്ക്', 'uchakku'], evening: ['വൈകിട്ട്', 'vaikittu'], night: ['രാത്രി', 'raathri'] },
  damage: { hail: ['ആലിപ്പഴം', 'aalippazham'], flood: ['വെള്ളപ്പൊക്കം', 'vellappokam'], landslide: ['മണ്ണിടിച്ചിൽ', 'mannidichil'] },
  crops: { paddy: ['നെല്ല്', 'nellu'], cotton: ['പരുത്തി', 'parutti'], wheat: ['ഗോതമ്പ്', 'gothampu'], coconut: ['തെങ്ങ്', 'thengu'] },
});

/* ─────────────────────────────────────────────
   PUNJABI
───────────────────────────────────────────── */
// TODO: native speaker check
export const PUNJABI = makeFullLanguage({
  code: 'pa', name: 'ਪੰਜਾਬੀ', englishName: 'Punjabi', speechCode: 'pa-IN',
  greeting: 'ਸਤ ਸ੍ਰੀ ਅਕਾਲ। ਮੈਂ ਤੁਹਾਡੀ ਫ਼ਸਲ ਦੇ ਨੁਕਸਾਨ ਦੀ ਰਿਪੋਰਟ ਤਿਆਰ ਕਰਨ ਵਿੱਚ ਮਦਦ ਕਰਾਂਗਾ।',
  questions: {
    damageType: 'ਤੁਹਾਡੀ ਫ਼ਸਲ ਨੂੰ ਕੀ ਹੋਇਆ? ਕਹੋ: ਗੜੇਮਾਰੀ, ਹੜ੍ਹ, ਭੂਚਾਲ, ਜਾਂ ਕੁਝ ਹੋਰ।',
    when: 'ਇਹ ਕਦੋਂ ਹੋਇਆ? ਅੱਜ, ਕੱਲ੍ਹ, ਜਾਂ ਦੋ ਦਿਨ ਪਹਿਲਾਂ?',
    crop: 'ਕਿਹੜੀ ਫ਼ਸਲ ਖਰਾਬ ਹੋਈ? ਜਿਵੇਂ: ਝੋਨਾ, ਕਪਾਹ, ਕਣਕ।',
    plot: 'ਆਪਣਾ ਜ਼ਮੀਨ ਦਾ ਸਰਵੇ ਨੰਬਰ ਦੱਸੋ।',
    policy: 'ਆਪਣਾ ਪਾਲਿਸੀ ਜਾਂ ਅਰਜ਼ੀ ਨੰਬਰ ਦੱਸੋ।',
    phone: 'ਆਪਣਾ 10 ਅੰਕਾਂ ਦਾ ਮੋਬਾਈਲ ਨੰਬਰ ਦੱਸੋ।',
    bankName: 'ਆਪਣੇ ਬੈਂਕ ਦਾ ਨਾਮ ਦੱਸੋ।',
    bankLast4: 'ਖਾਤੇ ਦੇ ਆਖ਼ਰੀ 4 ਅੰਕ ਦੱਸੋ।',
  },
  confirm: 'ਕੀ ਇਹ ਠੀਕ ਹੈ?',
  retry: 'ਸੁਣਾਈ ਨਹੀਂ ਦਿੱਤਾ। ਦੁਬਾਰਾ ਕਹੋ।',
  uiOverrides: {
    disclaimer: 'ਇਹ ਸਿਰਫ਼ ਮਾਰਗਦਰਸ਼ਕ ਹੈ। ਇਹ ਦਾਅਵਾ ਦਾਖ਼ਲ ਨਹੀਂ ਕਰਦਾ।',
    tapToSpeak: '🎤  ਇੱਥੇ ਦਬਾਓ ਅਤੇ ਬੋਲੋ',
    listening: '🔴  ਸੁਣ ਰਿਹਾ ਹਾਂ…  ਰੋਕਣ ਲਈ ਦਬਾਓ',
    confirmYes: '✓  ਹਾਂ, ਠੀਕ ਹੈ',
    confirmNo: '✗  ਨਹੀਂ, ਦੁਬਾਰਾ ਪੁੱਛੋ',
    iDontKnow: 'ਪਤਾ ਨਹੀਂ — ਛੱਡੋ',
    back: '← ਪਿੱਛੇ',
    summary: {
      ...ENGLISH_UI.summary,
      damageLabels: { hail: 'ਗੜੇਮਾਰੀ', flood: 'ਹੜ੍ਹ', landslide: 'ਭੂਚਾਲ', other: 'ਹੋਰ' },
      whenLabels: { today: 'ਅੱਜ', yesterday: 'ਕੱਲ੍ਹ', twoDaysAgo: 'ਦੋ ਦਿਨ ਪਹਿਲਾਂ', morning: 'ਸਵੇਰੇ', afternoon: 'ਦੁਪਹਿਰ', evening: 'ਸ਼ਾਮ', night: 'ਰਾਤ' },
    },
  },
  yes: ['ਹਾਂ', 'ਠੀਕ', 'haan', 'theek'],
  no: ['ਨਹੀਂ', 'ਗਲਤ', 'nahi', 'galat'],
  fillers: ['ਮਤਲਬ', 'ਉਮ', 'matlab', 'um', 'hmm'],
  correctionMarkers: ['ਨਹੀਂ', 'ਰੁਕੋ', 'nahi', 'ruko', 'sorry'],
  digitWords: {
    0: ['ਜ਼ੀਰੋ', 'zero'], 1: ['ਇੱਕ', 'ikk'], 2: ['ਦੋ', 'do'], 3: ['ਤਿੰਨ', 'tinn'],
    4: ['ਚਾਰ', 'char'], 5: ['ਪੰਜ', 'panj'], 6: ['ਛੇ', 'chhe'], 7: ['ਸੱਤ', 'satt'],
    8: ['ਅੱਠ', 'atth'], 9: ['ਨੌਂ', 'naun'],
  },
  when: { today: ['ਅੱਜ', 'ajj'], yesterday: ['ਕੱਲ੍ਹ', 'kal'], twoDaysAgo: ['ਦੋ ਦਿਨ ਪਹਿਲਾਂ', 'parson'] },
  timeOfDay: { morning: ['ਸਵੇਰੇ', 'savere'], afternoon: ['ਦੁਪਹਿਰ', 'duphar'], evening: ['ਸ਼ਾਮ', 'shaam'], night: ['ਰਾਤ', 'raat'] },
  damage: { hail: ['ਗੜੇਮਾਰੀ', 'garemaari'], flood: ['ਹੜ੍ਹ', 'harrh'], landslide: ['ਭੂਚਾਲ', 'bhoochal'] },
  crops: { paddy: ['ਝੋਨਾ', 'jhona'], cotton: ['ਕਪਾਹ', 'kapaah'], wheat: ['ਕਣਕ', 'kanak'], mustard: ['ਸਰ੍ਹੋਂ', 'sarho'] },
});

/* ─────────────────────────────────────────────
   LANGUAGE MAP
───────────────────────────────────────────── */
export const LANGUAGES = {
  te: TELUGU,
  hi: HINDI,
  en: ENGLISH,
  mr: MARATHI,
  ta: TAMIL,
  kn: KANNADA,
  bn: BENGALI,
  gu: GUJARATI,
  ml: MALAYALAM,
  pa: PUNJABI,
};

export const ALL_LANGUAGES = Object.values(LANGUAGES);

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

// Keep these exports for backward compat with tests
export const FULL_LANGUAGES = ALL_LANGUAGES;
export const BETA_LANGUAGES = [];
