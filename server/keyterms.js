/**
 * Recognition hints ("keyterms") for Sarvam saaras:v4. They BIAS the model toward words a farmer is
 * likely to say; they never force a word that was not spoken. Up to 50 terms, each up to 64 chars.
 *
 * Why this file changed: the old list was English only and was sent for every language, so a Tamil
 * or Marathi farmer got English hints. Hints are now keyed by language and written in that language's
 * OWN script, matching how Sarvam writes the transcript.
 *
 * STATUS: first-pass vocabulary. Every list below needs a native-speaker review before the pitch
 * (add the words your farmers actually use, remove any that sound unnatural). A language with no
 * list simply gets no hints, which is safe.
 */

const CROPS = {
  'te-IN': ['వరి', 'పత్తి', 'మొక్కజొన్న', 'వేరుశనగ', 'చెరకు', 'మిరప', 'పసుపు', 'కంది', 'పెసర', 'మినుము', 'జొన్న', 'సజ్జ', 'శనగ', 'సోయాబీన్', 'ఉల్లి', 'టమాటో', 'గోధుమ'],
  'hi-IN': ['धान', 'चावल', 'कपास', 'गेहूं', 'मक्का', 'मूंगफली', 'गन्ना', 'सोयाबीन', 'मिर्च', 'हल्दी', 'अरहर', 'चना', 'उड़द', 'मूंग', 'ज्वार', 'बाजरा', 'सरसों', 'प्याज', 'टमाटर', 'आलू'],
  'en-IN': ['Paddy', 'Rice', 'Cotton', 'Wheat', 'Maize', 'Groundnut', 'Sugarcane', 'Soybean', 'Chilli', 'Turmeric', 'Red gram', 'Bengal gram', 'Green gram', 'Black gram', 'Jowar', 'Bajra', 'Mustard', 'Onion', 'Tomato', 'Potato'],
  'mr-IN': ['भात', 'तांदूळ', 'कापूस', 'गहू', 'मका', 'भुईमूग', 'ऊस', 'सोयाबीन', 'मिरची', 'हळद', 'तूर', 'हरभरा', 'उडीद', 'मूग', 'ज्वारी', 'बाजरी', 'कांदा', 'टोमॅटो'],
  'ta-IN': ['நெல்', 'பருத்தி', 'கோதுமை', 'மக்காச்சோளம்', 'நிலக்கடலை', 'கரும்பு', 'மிளகாய்', 'மஞ்சள்', 'துவரை', 'உளுந்து', 'பாசிப்பயறு', 'சோளம்', 'கம்பு', 'வெங்காயம்', 'தக்காளி'],
  'kn-IN': ['ಭತ್ತ', 'ಹತ್ತಿ', 'ಗೋಧಿ', 'ಮೆಕ್ಕೆಜೋಳ', 'ಕಡಲೆಕಾಯಿ', 'ಕಬ್ಬು', 'ಮೆಣಸಿನಕಾಯಿ', 'ಅರಿಶಿನ', 'ತೊಗರಿ', 'ಉದ್ದು', 'ಹೆಸರುಕಾಳು', 'ಜೋಳ', 'ರಾಗಿ', 'ಈರುಳ್ಳಿ', 'ಟೊಮೆಟೊ'],
  'bn-IN': ['ধান', 'চাল', 'পাট', 'গম', 'ভুট্টা', 'চিনাবাদাম', 'আখ', 'লঙ্কা', 'হলুদ', 'অড়হর', 'মুগ', 'সরিষা', 'পেঁয়াজ', 'টমেটো', 'আলু'],
  'gu-IN': ['ડાંગર', 'કપાસ', 'ઘઉં', 'મકાઈ', 'મગફળી', 'શેરડી', 'મરચું', 'હળદર', 'તુવેર', 'ચણા', 'અડદ', 'મગ', 'બાજરી', 'જુવાર', 'રાઈ', 'ડુંગળી', 'બટાટા'],
  'ml-IN': ['നെല്ല്', 'പരുത്തി', 'ഗോതമ്പ്', 'ചോളം', 'നിലക്കടല', 'കരിമ്പ്', 'മുളക്', 'മഞ്ഞൾ', 'തുവര', 'ഉഴുന്ന്', 'ചെറുപയർ', 'വാഴ', 'തെങ്ങ്', 'റബ്ബർ', 'ഉള്ളി', 'തക്കാളി'],
  'pa-IN': ['ਝੋਨਾ', 'ਕਣਕ', 'ਕਪਾਹ', 'ਮੱਕੀ', 'ਮੂੰਗਫਲੀ', 'ਗੰਨਾ', 'ਮਿਰਚ', 'ਹਲਦੀ', 'ਸਰ੍ਹੋਂ', 'ਛੋਲੇ', 'ਮੂੰਗੀ', 'ਜਵਾਰ', 'ਬਾਜਰਾ', 'ਪਿਆਜ਼', 'ਆਲੂ'],
};

const DAMAGE = {
  'te-IN': ['వడగళ్ల వాన', 'వరద', 'కొండచరియలు', 'భారీ వర్షం', 'అకాల వర్షం', 'తుఫాను', 'నీట మునిగింది'],
  'hi-IN': ['ओलावृष्टि', 'ओले', 'बाढ़', 'भूस्खलन', 'भारी बारिश', 'बेमौसम बारिश', 'चक्रवात', 'जलभराव'],
  'en-IN': ['hailstorm', 'hail', 'flood', 'landslide', 'cyclone', 'unseasonal rain', 'heavy rain', 'waterlogging'],
  'mr-IN': ['गारपीट', 'पूर', 'भूस्खलन', 'अवकाळी पाऊस', 'मुसळधार पाऊस', 'चक्रीवादळ', 'पाणी साचले'],
  'ta-IN': ['ஆலங்கட்டி மழை', 'வெள்ளம்', 'நிலச்சரிவு', 'கனமழை', 'பருவமில்லா மழை', 'புயல்', 'தண்ணீர் தேங்கி'],
  'kn-IN': ['ಆಲಿಕಲ್ಲು ಮಳೆ', 'ಪ್ರವಾಹ', 'ನೆರೆ', 'ಭೂಕುಸಿತ', 'ಭಾರೀ ಮಳೆ', 'ಅಕಾಲಿಕ ಮಳೆ', 'ಚಂಡಮಾರುತ'],
  'bn-IN': ['শিলাবৃষ্টি', 'বন্যা', 'ভূমিধস', 'ভারী বৃষ্টি', 'অকাল বৃষ্টি', 'ঘূর্ণিঝড়', 'জলমগ্ন'],
  'gu-IN': ['કરા', 'પૂર', 'ભૂસ્ખલન', 'ભારે વરસાદ', 'કમોસમી વરસાદ', 'વાવાઝોડું', 'પાણી ભરાયા'],
  'ml-IN': ['ആലിപ്പഴം', 'വെള്ളപ്പൊക്കം', 'ഉരുൾപൊട്ടൽ', 'കനത്ത മഴ', 'അകാല മഴ', 'ചുഴലിക്കാറ്റ്', 'വെള്ളം കയറി'],
  'pa-IN': ['ਗੜੇਮਾਰੀ', 'ਹੜ੍ਹ', 'ਜ਼ਮੀਨ ਖਿਸਕਣਾ', 'ਭਾਰੀ ਮੀਂਹ', 'ਬੇਮੌਸਮੀ ਮੀਂਹ', 'ਤੂਫ਼ਾਨ', 'ਪਾਣੀ ਭਰ ਗਿਆ'],
};

const INSURANCE = {
  'te-IN': ['పంట బీమా', 'పాలసీ నంబర్', 'దరఖాస్తు నంబర్', 'సర్వే నంబర్', 'ఎకరం', 'ఖరీఫ్', 'రబీ', 'గ్రామం', 'మండలం', 'జిల్లా'],
  'hi-IN': ['फसल बीमा', 'पॉलिसी नंबर', 'आवेदन संख्या', 'खसरा नंबर', 'एकड़', 'खरीफ', 'रबी', 'गांव', 'तहसील', 'जिला'],
  'en-IN': ['PMFBY', 'crop insurance', 'policy number', 'application number', 'survey number', 'acre', 'Kharif', 'Rabi', 'village', 'district'],
  'mr-IN': ['पीक विमा', 'पॉलिसी क्रमांक', 'अर्ज क्रमांक', 'सर्वे नंबर', 'गट नंबर', 'एकर', 'खरीप', 'रब्बी', 'गाव', 'तालुका', 'जिल्हा'],
  'ta-IN': ['பயிர் காப்பீடு', 'பாலிசி எண்', 'விண்ணப்ப எண்', 'சர்வே எண்', 'ஏக்கர்', 'காரிப்', 'ரபி', 'கிராமம்', 'வட்டம்', 'மாவட்டம்'],
  'kn-IN': ['ಬೆಳೆ ವಿಮೆ', 'ಪಾಲಿಸಿ ಸಂಖ್ಯೆ', 'ಅರ್ಜಿ ಸಂಖ್ಯೆ', 'ಸರ್ವೆ ನಂಬರ್', 'ಎಕರೆ', 'ಮುಂಗಾರು', 'ಹಿಂಗಾರು', 'ಗ್ರಾಮ', 'ತಾಲ್ಲೂಕು', 'ಜಿಲ್ಲೆ'],
  'bn-IN': ['ফসল বিমা', 'পলিসি নম্বর', 'আবেদন নম্বর', 'দাগ নম্বর', 'বিঘা', 'খারিফ', 'রবি', 'গ্রাম', 'ব্লক', 'জেলা'],
  'gu-IN': ['પાક વીમો', 'પોલિસી નંબર', 'અરજી નંબર', 'સર્વે નંબર', 'એકર', 'ખરીફ', 'રવિ', 'ગામ', 'તાલુકો', 'જિલ્લો'],
  'ml-IN': ['വിള ഇൻഷുറൻസ്', 'പോളിസി നമ്പർ', 'അപേക്ഷ നമ്പർ', 'സർവേ നമ്പർ', 'ഏക്കർ', 'ഖരീഫ്', 'റാബി', 'ഗ്രാമം', 'താലൂക്ക്', 'ജില്ല'],
  'pa-IN': ['ਫ਼ਸਲ ਬੀਮਾ', 'ਪਾਲਿਸੀ ਨੰਬਰ', 'ਅਰਜ਼ੀ ਨੰਬਰ', 'ਖਸਰਾ ਨੰਬਰ', 'ਏਕੜ', 'ਹਾੜ੍ਹੀ', 'ਸਾਉਣੀ', 'ਪਿੰਡ', 'ਤਹਿਸੀਲ', 'ਜ਼ਿਲ੍ਹਾ'],
};

const BANKS = ['State Bank of India', 'SBI', 'Union Bank of India', 'Canara Bank', 'Bank of Baroda', 'Punjab National Bank', 'HDFC Bank', 'ICICI Bank', 'Axis Bank', 'Indian Bank', 'Bank of India', 'Central Bank of India', 'Indian Overseas Bank', 'Kotak Mahindra Bank', 'India Post Payments Bank', 'Gramin Bank'];

const SETS = { crop: CROPS, damage: DAMAGE, insurance: INSURANCE };

// What to hint for each question key (story mode uses "story": a little of everything).
const HINT_PLAN = {
  crop: ['crop'],
  damage: ['damage'],
  policy: ['insurance'],
  plot: ['insurance'],
  insurance: ['insurance'],
  bank: ['bank'],
  story: ['crop', 'damage', 'insurance'],
};

const clip = (t) => String(t).slice(0, 64);

/** Terms for one question and one language. Unknown language or hint gives []. */
export function keytermsFor(hint, lang = 'en-IN') {
  const plan = HINT_PLAN[hint];
  if (!plan) return [];
  const out = [];
  for (const kind of plan) {
    if (kind === 'bank') {
      out.push(...BANKS);
      continue;
    }
    out.push(...(SETS[kind]?.[lang] || []));
  }
  // Story hints share the 50-term budget fairly: a slice of each list rather than only crops.
  if (hint === 'story' && out.length > 50) {
    const per = Math.floor(50 / plan.length);
    const fair = plan.flatMap((kind) => (SETS[kind]?.[lang] || []).slice(0, per));
    return [...new Set(fair.map(clip))].slice(0, 50);
  }
  return [...new Set(out.map(clip))].slice(0, 50);
}

export const KNOWN_HINTS = Object.keys(HINT_PLAN);
export const KEYTERM_LANGS = Object.keys(CROPS);
