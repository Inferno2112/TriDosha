const weights = require('../src/config/weights');
const { catalog } = require('./domain');
function rank(symptoms, constitution, profile, date = new Date()) {
  const month = Number(
    new Intl.DateTimeFormat('en', { timeZone: 'Asia/Kolkata', month: 'numeric' }).format(date),
  );
  const [season, focus] = weights.seasons[Math.floor((month - 1) / 2)];
  return symptoms
    .map((symptom) => {
      const { dosha } = catalog.find((x) => x.symptom === symptom);
      let score = weights.symptom;
      const reasons = ['Matched ' + symptom + ' · ' + dosha];
      if (dosha === constitution) {
        score += weights.constitution;
        reasons.push('Matches your quiz result');
      }
      if (dosha === focus) {
        score += weights.season;
        reasons.push(season + ' seasonal weighting');
      }
      if (
        (symptom === 'eye strain' && profile.lifestyle === 'student') ||
        (symptom === 'sedentary fatigue' && profile.activityLevel === 'low')
      ) {
        score += weights.lifestyle;
        reasons.push('Matches your activity profile');
      }
      return { symptom, dosha, score, reasons };
    })
    .sort((a, b) => b.score - a.score);
}
module.exports = { rank };
