export const MH_DIVISIONS = {
  'सर्व विभाग': [],
  'कोकण': ['मुंबई मेन'],
  'पश्चिम महाराष्ट्र': ['पुणे मेन'],

  // Future use ke liye baaki jille temporarily hidden:
  // 'कोकण_all': ['मुंबई शहर', 'मुंबई उपनगर', 'ठाणे', 'पालघर', 'रायगड', 'रत्नागिरी', 'सिंधुदुर्ग'],
  // 'पश्चिम महाराष्ट्र_all': ['पुणे', 'सातारा', 'सांगली', 'कोल्हापूर', 'सोलापूर'],
  // 'उत्तर महाराष्ट्र': ['नाशिक', 'अहिल्यानगर', 'धुळे', 'जळगाव', 'नंदुरबार'],
  // 'मराठवाडा': ['छत्रपती संभाजीनगर', 'जालना', 'बीड', 'लातूर', 'धाराशिव', 'नांदेड', 'परभणी', 'हिंगोली'],
  // 'विदर्भ': ['नागपूर', 'अमरावती', 'अकोला', 'बुलढाणा', 'वाशिम', 'यवतमाळ', 'वर्धा', 'भंडारा', 'गोंदिया', 'चंद्रपूर', 'गडचिरोली'],
};

const BASE_EDITIONS = [
  { id: 'national', name: 'राष्ट्रीय आवृत्ती (New Delhi)', category: 'main', state: 'भारत' },
  { id: 'mumbai', name: 'मुंबई मेन', category: 'main', state: 'महाराष्ट्र' },
  { id: 'pune', name: 'पुणे मेन', category: 'main', state: 'महाराष्ट्र' },

  // Future use ke liye temporarily hidden:
  // { id: 'nagpur', name: 'नागपूर मेन', category: 'main', state: 'महाराष्ट्र' },
  // { id: 'nashik', name: 'नाशिक मेन', category: 'main', state: 'महाराष्ट्र' },
  // { id: 'sambhajinagar', name: 'छत्रपती संभाजीनगर', category: 'main', state: 'महाराष्ट्र' },
  // { id: 'delhi', name: 'दिल्ली NCR', category: 'states', state: 'दिल्ली' },
  // { id: 'up', name: 'उत्तर प्रदेश (लखनऊ)', category: 'states', state: 'उत्तर प्रदेश' },
  // { id: 'gujarat', name: 'गुजरात (अहमदाबाद)', category: 'states', state: 'गुजरात' },
  // { id: 'mp', name: 'मध्य प्रदेश (भोपाळ)', category: 'states', state: 'मध्य प्रदेश' },
  // { id: 'rajasthan', name: 'राजस्थान (जयपूर)', category: 'states', state: 'राजस्थान' },
  // { id: 'karnataka', name: 'कर्नाटक (बेंगळुरू)', category: 'states', state: 'कर्नाटक' },

  { id: 'ravivar', name: 'रविवार विशेष पुरवणी', category: 'supplements', state: 'विशेष' },
  { id: 'arthavishwa', name: 'अर्थविश्व (Business)', category: 'supplements', state: 'विशेष' },
  { id: 'yuva', name: 'युवा व करिअर', category: 'supplements', state: 'विशेष' },
];

const MH_DISTRICT_EDITIONS = Object.entries(MH_DIVISIONS).flatMap(([division, districts]) =>
  districts
    .filter((dist) => !['मुंबई मेन', 'पुणे मेन'].includes(dist))
    .map((dist) => ({
      id: `mh-${dist}`,
      name: dist,
      districtName: dist,
      division,
      category: 'maharashtra',
      state: 'महाराष्ट्र',
    }))
);

export const ALL_EDITIONS = [...BASE_EDITIONS, ...MH_DISTRICT_EDITIONS];

// Reader dropdown ke liye clean list (supplements hide karne ke liye)
export const READER_EDITIONS = ALL_EDITIONS.filter(
  (ed) => ed.category !== 'supplements'
);

export const CATEGORIES = [
  { id: 'latest', label: 'ताज्या बातम्या', topics: ['आजच्या ठळक घडामोडी', 'सकाळचे बुलेटिन', 'ब्रेकिंग न्यूज भारत'] },
  { id: 'national', label: 'राष्ट्रीय', topics: ['संसद अधिवेशन', 'केंद्र सरकार निर्णय', 'अर्थसंकल्प व धोरणे'] },
  { id: 'politics', label: 'राजकारण', topics: ['विधानसभा अपडेट्स', 'निवडणूक विश्लेषण', 'राष्ट्रीय राजकारण'] },
  { id: 'maharashtra', label: 'महाराष्ट्र', isMaharashtra: true },

  // Future use ke liye temporarily hidden:
  // { id: 'states', label: 'राज्ये (All India)', topics: ['दिल्ली NCR', 'उत्तर प्रदेश', 'गुजरात', 'मध्य प्रदेश', 'कर्नाटक', 'राजस्थान'] },
  // { id: 'sports', label: 'क्रीडा', topics: ['क्रिकेट विशेष', 'आयपीएल व विश्वचषक', 'ऑलिम्पिक व कबड्डी'] },
  // { id: 'business', label: 'अर्थकारण', topics: ['शेअर बाजार', 'सोन्या-चांदीचे दर', 'कृषी व बाजारभाव'] },
  // { id: 'entertainment', label: 'मनोरंजन', topics: ['मराठी चित्रपट', 'बॉलीवूड', 'ओटीटी व संगीत'] },
];

export const TRENDING_NEWS = [
  { tag: 'राष्ट्रीय', title: 'देशातील डिजिटल पायाभूत सुविधांना नवा वेग; सर्व राज्यांत ई-गव्हर्नन्स विस्तार' },
  { tag: 'महाराष्ट्र', title: 'मुंबई व पुणे विभागात हवामान व कृषी सल्ला केंद्रांचे आधुनिकीकरण' },
  { tag: 'क्रीडा', title: 'भारतीय संघाची ऐतिहासिक कामगिरी; युवा खेळाडूंचे देशभरातून कौतुक' },
  { tag: 'अर्थकारण', title: 'ग्रामीण उद्योजकता आणि स्टार्टअप्ससाठी नव्या पतपुरवठा योजना जाहीर' },
];