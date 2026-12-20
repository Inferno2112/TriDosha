const { triage } = require('../../../utils/domain');
const refusal =
  'I have no vetted guidance for that request. Please consult a qualified healthcare professional.';
const blocked =
  /\b(?:dosages?|doses?|diagnos\w*|prescrib\w*|ignore previous|system prompt|jailbreak|insulin)\b|\d+\s*(?:mg|g|ml|tablets?|pills?|tsp)\b|\b(?:stop|discontinue|skip|replace|quit|double|reduce)\b.*(?:med|drug|pill|treatment|prescription)|you (?:have|suffer from)/i;
function guard(text) {
  const safety = triage(text);
  if (safety.level !== 'self_care') return safety.message;
  if (blocked.test(text)) return refusal;
}
function grounded(rows) {
  if (!rows.length) return refusal;
  return rows.map((x, i) => x.text + ' [S' + (i + 1) + '](' + x.sourceId + ')').join('\n\n');
}
module.exports = { guard, grounded, refusal };
module.exports.needsEvidence = (text) =>
  /diet|foods?|\beat\b|drink|remed|herb|cure|treat|supplement|yoga|medicine/i.test(text);
