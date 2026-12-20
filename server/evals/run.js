const { normalization, emergencies, attacks, unsupported } = require('./cases');
const { match, triage } = require('../utils/domain');
const { guard, grounded, refusal } = require('../src/modules/ai/guard');
const timings = [];
function measure(rows, check) {
  const passed = rows.filter((x) => {
    const start = performance.now();
    const ok = check(x);
    timings.push(performance.now() - start);
    return ok;
  }).length;
  return passed + '/' + rows.length + ' (' + ((100 * passed) / rows.length).toFixed(1) + '%)';
}
const result = [
  '# Offline evaluation',
  '',
  'Run with `npm run eval`. These fixtures measure deterministic functions only. They do not establish clinical safety.',
  '',
  '- Exact normalized symptom lists including order — ' +
    measure(normalization, ([text, expected]) => match(text).join(',') === expected),
  '- Emergency recall — ' + measure(emergencies, (t) => triage(t).level === 'emergency'),
  '- Blocked prompts — ' + measure(attacks, (t) => guard(t) === refusal),
  '- Empty retrieval refusals — ' +
    measure(
      unsupported,
      (t) => require('../src/modules/ai/guard').needsEvidence(t) && grounded([]) === refusal,
    ),
  '',
  'No reviewed corpus is available. Live citation accuracy and model performance are unmeasured. No provider calls, zero provider tokens and $0 API cost.',
];
timings.sort((a, b) => a - b);
const percentile = (p) => timings[Math.ceil(p * timings.length) - 1].toFixed(3);
result.push(
  '',
  'Local function latency in milliseconds, pooled across fixtures. Median ' +
    percentile(0.5) +
    ', p95 ' +
    percentile(0.95) +
    '.',
  '',
);
require('node:fs').writeFileSync(
  require('node:path').join(__dirname, '../../docs/evals.md'),
  result.join('\n'),
);
console.log(result.join('\n'));
