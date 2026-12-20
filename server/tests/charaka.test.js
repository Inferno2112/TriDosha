const { lookup, cite, language, abstain } = require('../src/modules/knowledge/charaka');
const chapters = require('../data/charaka.json');
it('covers every chapter, including four quarters in each of the first two Cikitsa chapters', () => {
  const counts = [30, 8, 8, 8, 12, 30, 12, 12];
  for (const [i, count] of counts.entries())
    for (let j = 1; j <= count; j++) {
      const parts = chapters.filter(
        (c) => c.key.split('.').slice(0, 2).join('.') === i + 1 + '.' + j,
      );
      expect(parts).toHaveLength(i === 5 && j <= 2 ? 4 : 1);
      expect(
        parts.every(
          (c) =>
            c.units.length && c.url.startsWith('https://sushrutaproject.github.io/eTexts/eCaraka/'),
        ),
      ).toBe(true);
    }
  expect(chapters.flatMap((x) => x.units).filter(([n]) => n)).toHaveLength(9685);
});
it.each(['1.1.57', '2.1.1', '3.8.95', '4.1.1', '5.1.1', '6.1.3.1', '7.1.1', '8.12.1'])(
  'looks up %s',
  (id) => {
    const rows = lookup('Explain CS ' + id);
    expect(rows.length).toBeGreaterThan(0);
    expect(rows.every((x) => x.key + '.' + x.number === id)).toBe(true);
  },
);
it('never substitutes a topic for an invalid reference', () =>
  expect(lookup('CS 1.99.99 dosha')).toEqual([]));
it('cites only supplied passages', () => {
  const rows = lookup('CS 1.1.57');
  expect(
    cite(rows, { explanation: 'The text names three bodily doshas.', sources: [1] }),
  ).toContain('Sūtrasthāna 1 · 57');
  expect(cite(rows, { explanation: 'Example', sources: [2] })).toBe(abstain);
  expect(cite(rows, { explanation: 'Take 5 grams.', sources: [1] })).toBe(abstain);
});
it('locates sleep and the six tastes', () => {
  expect(lookup('नींद').some((x) => x.key === '1.21' && x.number === '36')).toBe(true);
  expect(lookup('six tastes')[0].text).toContain('ṣaḍ eva rasā');
  expect(lookup('unknown', ['jvara']).length).toBeGreaterThan(0);
});
it.each([
  ['What is Vata?', 'English'],
  ['पित्त क्या है', 'Hindi'],
  ['Vata kya hai', 'Hinglish'],
])('detects language of %s', (q, l) => expect(language(q)).toContain(l));
