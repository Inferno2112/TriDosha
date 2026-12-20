const { z } = require('zod');
const list = z.array(z.string().trim().min(1));
const activity = z.object({ title: z.string().min(1), contraindications: list });
const schema = z
  .object({
    id: z.string().min(1),
    symptom: z.string().min(1),
    aliases: list,
    dosha: z.enum(['Vata', 'Pitta', 'Kapha']),
    reviewed: z.boolean(),
    sources: z.array(z.string().url().startsWith('https://')),
    diet: z.object({ eat: list, avoid: list }),
    lifestyle: list,
    yoga: z.array(activity),
    remedies: z.array(
      activity.extend({ ingredients: list, preparation: z.string(), frequency: z.string() }),
    ),
  })
  .refine(
    (x) =>
      !x.reviewed ||
      (x.sources.length &&
        x.remedies.length >= 2 &&
        x.remedies.every(
          (r) => r.ingredients.length && r.preparation.trim() && r.frequency.trim(),
        )),
    'Reviewed entries require sources and two complete remedies',
  );
const profiles = z
  .array(schema)
  .refine((rows) => new Set(rows.map((x) => x.id)).size === rows.length)
  .parse(require('../data/ayurvedaData.json'));
const reviewed = profiles.filter((x) => x.reviewed);
function chunks() {
  return reviewed.flatMap((x) =>
    [
      ...x.remedies.map((r) => ['remedy', JSON.stringify(r)]),
      ...x.diet.eat.map((t) => ['diet', 'Eat: ' + t]),
      ...x.diet.avoid.map((t) => ['diet', 'Avoid: ' + t]),
      ...x.yoga.map((y) => ['yoga', JSON.stringify(y)]),
      ...x.lifestyle.map((t) => ['lifestyle', t]),
    ].map(([type, text], i) => ({
      chunkId: x.id + '-' + i,
      profileId: x.id,
      dosha: x.dosha,
      type,
      text: x.symptom + ' — ' + text,
      sourceId: x.sources[0],
    })),
  );
}
if (require.main === module)
  console.log('Reviewed', reviewed.length, 'Unreviewed', profiles.length - reviewed.length);
module.exports = { chunks, reviewed };
