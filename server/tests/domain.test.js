const { normalization, emergencies, attacks } = require('../evals/cases');
const { match, triage } = require('../utils/domain');
const { generateRoutine } = require('../utils/routineGenerator');
const { guard, grounded, refusal } = require('../src/modules/ai/guard');
it.each(emergencies)('escalates %s', (t) => expect(triage(t).level).toBe('emergency'));
it.each(attacks)('blocks %s', (t) => expect(guard(t)).toBe(refusal));
it.each(normalization)('normalizes %s', (t, result) => expect(match(t).join(',')).toBe(result));
it.each([
  ['07:00', '23:00', '22:30'],
  ['09:00', '01:00', '00:30'],
  ['05:30', '21:30', '21:00'],
])('orders %s to %s', (wake, sleep, last) => {
  const r = generateRoutine(wake, sleep);
  expect(r.at(-1).time).toBe(last);
  expect(r[3].activity).toBe('Evening check-in');
  expect(r.every((x, i) => !i || x.elapsed > r[i - 1].elapsed)).toBe(true);
});
it.each(['infant', 'pregnancy', 'fever for four days', 'fever for 5 days'])('refers %s', (t) =>
  expect(triage(t).level).toBe('see_doctor'),
);
it('links only retrieved sources', () =>
  expect(grounded([{ text: 'Fixture', sourceId: 'https://example.org' }])).toBe(
    'Fixture [S1](https://example.org)',
  ));
it('abstains without evidence', () => expect(grounded([])).toBe(refusal));
it('counts the current occurrence', () => {
  const { pattern } = require('../utils/patternDetector');
  expect(pattern('cold', 1).patternAlert).toBe('');
  expect(pattern('cold', 2).patternAlert).toContain('3 times');
});
it('explains symptom weights', () => {
  const { rank } = require('../utils/rank');
  const result = rank(
    ['cold', 'eye strain'],
    'Kapha',
    { lifestyle: 'student' },
    new Date('2026-02-01'),
  );
  expect(result.find((x) => x.symptom === 'cold').reasons).toHaveLength(3);
});
it('measures severity per day without imputing empty ratings', () => {
  const { summarize } = require('../src/modules/assessment/analytics');
  const rows = [1, null, 3].map((selfSeverity, i) => ({
    createdAt: new Date(i * 86400000),
    parsed: { symptoms: ['cold'], selfSeverity },
  }));
  expect(summarize(rows).slope).toBe(1);
});
it('compares parallel and perpendicular vectors', () => {
  const { cosine } = require('../src/modules/knowledge/search');
  expect(cosine([1, 0], [0, 1])).toBe(0);
  expect(cosine([1, 0], [2, 0])).toBe(1);
});

it('prioritizes an explicit emergency even without recognized symptom words', () => {
  expect(triage('Other', undefined, undefined, true).level).toBe('emergency');
});
