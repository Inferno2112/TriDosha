// Original exploratory prompts informed by https://pmc.ncbi.nlm.nih.gov/articles/PMC12780516/
// TODO owner review. This is not the validated inventory.
const questions = [
  ['Build', 'Light', 'Medium', 'Broad'],
  ['Skin', 'Dry', 'Warm', 'Smooth'],
  ['Hair', 'Dry', 'Fine', 'Thick'],
  ['Hands', 'Often cold', 'Often warm', 'Usually cool'],
  ['Appetite', 'Variable', 'Strong', 'Steady'],
  ['Thirst', 'Irregular', 'Frequent', 'Infrequent'],
  ['Energy', 'In bursts', 'Intense', 'Sustained'],
  ['Walking pace', 'Quick', 'Purposeful', 'Unhurried'],
  ['Speech', 'Fast', 'Direct', 'Measured'],
  ['Sleep', 'Light', 'Moderate', 'Deep'],
  ['Waking', 'Variable', 'Prompt', 'Gradual'],
  ['Weather sensitivity', 'Wind', 'Heat', 'Damp'],
  ['Learning', 'Quick to start', 'Analytical', 'Gradual'],
  ['Memory', 'Variable', 'Precise', 'Long-lasting'],
  ['Focus', 'Shifting', 'Concentrated', 'Steady'],
  ['Planning', 'Spontaneous', 'Organised', 'Consistent'],
  ['Reaction to change', 'Excited', 'Decisive', 'Cautious'],
  ['Under pressure', 'Worried', 'Irritable', 'Withdrawn'],
  ['Work style', 'Creative', 'Goal-oriented', 'Methodical'],
  ['Daily rhythm', 'Flexible', 'Scheduled', 'Regular'],
];
const types = ['Vata', 'Pitta', 'Kapha'];
function score(answers) {
  const counts = types.map((_, i) => answers.filter((x) => x === i).length);
  const leaders = types.filter((_, i) => counts[i] === Math.max(...counts));
  return {
    vata: counts[0] * 5,
    pitta: counts[1] * 5,
    kapha: counts[2] * 5,
    dominant: leaders.length === 1 ? leaders[0] : null,
    takenAt: new Date(),
  };
}
const router = require('express').Router();
const User = require('../../models/User');
const { z } = require('zod');
router.get('/questions', async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('prakriti');
    res.json({ success: true, data: { questions, result: user?.prakriti } });
  } catch (e) {
    next(e);
  }
});
router.post(
  '/submit',
  require('../../middleware/validate').validate({
    body: z
      .object({ answers: z.array(z.number().int().min(0).max(2)).length(questions.length) })
      .strict(),
  }),
  async (req, res, next) => {
    try {
      const result = score(req.body.answers);
      await User.updateOne({ _id: req.user.id }, { prakriti: result });
      res.json({ success: true, data: { result } });
    } catch (e) {
      next(e);
    }
  },
);
module.exports = { router, score };
