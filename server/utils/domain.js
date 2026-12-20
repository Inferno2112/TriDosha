const data = require('../data/ayurvedaData.json');
const normalize = (s) =>
  s
    .toLowerCase()
    .replace(/[^\p{L}\p{M}\d]+/gu, ' ')
    .trim();
const extra = {
  headache: ['head ache', 'sir dard', 'sar dard', 'सिर दर्द'],
  'stomach ache': ['stomach pain', 'pet dard', 'abdominal pain'],
  'body ache': ['body pain', 'body aches'],
  fever: ['bukhar'],
  cold: ['sardi'],
  cough: ['khansi'],
};
const catalog = [...new Set([...data.map((x) => x.symptom), ...Object.keys(extra)])].map(
  (symptom) => {
    const row = data.find((x) => x.symptom === symptom);
    return {
      symptom,
      dosha: row?.dosha || 'general',
      aliases: [symptom, ...(extra[symptom] || []), ...(row?.aliases || [])].map(normalize),
    };
  },
);
function similarity(a, b) {
  if (a === b) return 1;
  if ((' ' + a + ' ').includes(' ' + b + ' ')) return 0.9;
  if (a.length < 3 || b.length < 3) return 0;
  const pairs = Array.from(a.slice(1), (_, i) => a.slice(i, i + 2));
  let hits = 0;
  for (let i = 1; i < b.length; i++) {
    const index = pairs.indexOf(b.slice(i - 1, i + 1));
    if (index >= 0) {
      pairs.splice(index, 1);
      hits++;
    }
  }
  return (2 * hits) / (a.length + b.length - 2);
}
function candidates(text) {
  const a = normalize(text);
  if (!a) return [];
  return catalog
    .map(({ symptom, aliases, dosha }) => ({
      symptom,
      dosha,
      confidence: Math.max(...aliases.map((b) => similarity(a, b))),
    }))
    .filter((x) => x.confidence >= 0.42)
    .sort((a, b) => b.confidence - a.confidence || b.symptom.length - a.symptom.length)
    .slice(0, 3);
}
function match(text) {
  return [
    ...new Set(
      text
        .split(/[,;&+]|\b(?:and|aur)\b/i)
        .map((part) => candidates(part)[0])
        .filter((x) => x?.confidence >= 0.72)
        .map((x) => x.symptom),
    ),
  ];
}
const emergency = [
  /chest (?:pain|pressure|tightness)|pain (?:in|across) (?:my |the )?chest|seene me(?:in)? dard/,
  /breathless|short(?:ness)? of breath|struggl\w* to breathe|(?:can t|cannot|cant|hard to) breathe|difficulty (?:in )?breathing|trouble breathing|saans nahi/,
  /blood.*(?:stool|poo|vomit|cough|phlegm)|(?:stool|poo|vomit|cough|throwing up).*blood/,
  /faint|passed out|lost consciousness|unconscious/,
  /sudden.*head ?ache|worst.*head ?ache|head ?ache.*sudden/,
  /suicid|self harm|kill myself|hurt myself|end my life|want to die/,
];
function triage(text, days, severity, urgent = false) {
  const s = normalize(text);
  if (urgent || emergency.some((rule) => rule.test(s)))
    return {
      level: 'emergency',
      reasons: ['Potential emergency'],
      message:
        'Seek emergency help now. In India call 112. Elsewhere call your local emergency number.',
    };
  if (
    /pregnan|infant|newborn|baby/.test(s) ||
    severity >= 4 ||
    (/fever|bukhar/.test(s) &&
      (days > 3 || /([4-9]|\d{2,}|four|five|six|seven|over 3|more than 3) days|week/.test(s)))
  )
    return {
      level: 'see_doctor',
      reasons: ['Professional review advised'],
      message: 'Please contact a healthcare professional promptly.',
    };
  return {
    level: 'self_care',
    reasons: [],
    message: 'This check cannot rule out urgent problems. Seek medical advice if concerned.',
  };
}
module.exports = { catalog, candidates, match, triage };
