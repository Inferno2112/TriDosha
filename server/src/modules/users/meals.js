const express = require('express');
const { z } = require('zod');
const { auth } = require('../../middleware/auth');
const { validate } = require('../../middleware/validate');
const User = require('../../models/User');
const router = express.Router();
const schema = z
  .object({
    style: z.enum(['Vegetarian', 'Plant-based', 'Include eggs', 'Include chicken']),
    avoid: z.array(z.enum(['Dairy', 'Wheat', 'Soy', 'Peanuts'])).max(4),
    seed: z.number().int().min(0).max(9999),
  })
  .strict();
const breakfast = [
  'Vegetable poha with peas',
  'Moong chilla with tomato chutney',
  'Millet upma with carrots',
  'Idli with vegetable sambar',
  'Ragi dosa with coriander chutney',
  'Besan chilla with spinach',
  'Brown rice dosa with sambar',
];
const grain = [
  'Brown rice',
  'Jowar roti',
  'Bajra roti',
  'Red rice',
  'Foxtail millet',
  'Ragi roti',
  'Little millet',
];
const pulse = [
  'moong dal',
  'chana masala',
  'rajma',
  'masoor dal',
  'black-eyed peas',
  'toor dal',
  'green gram',
];
const veg = [
  'carrot and cucumber salad',
  'sautéed green beans',
  'cabbage and peas',
  'roasted cauliflower',
  'spinach and tomato',
  'pumpkin and carrots',
  'okra and onion',
];
const fruit = ['Guava', 'Papaya', 'Apple', 'Orange', 'Banana', 'Pear', 'Pomegranate'];
function plan({ style, avoid, seed }) {
  const grainChoices = [...grain],
    protein = [...pulse];
  if (!avoid.includes('Wheat')) grainChoices[2] = 'Whole wheat roti';
  if (!avoid.includes('Soy')) protein[2] = 'tofu with peppers';
  if (style !== 'Plant-based' && !avoid.includes('Dairy')) protein[3] = 'paneer with peas';
  if (style === 'Include eggs') protein[0] = 'egg bhurji';
  if (style === 'Include chicken') protein[0] = 'grilled chicken';
  return Array.from({ length: 7 }, (_, day) => {
    const i = (day + seed) % 7;
    return {
      breakfast: breakfast[i],
      lunch: [grainChoices[(i + seed) % 7], protein[i], veg[(i + 1) % 7]].join(', '),
      snack:
        fruit[i] + (avoid.includes('Peanuts') ? ' with roasted chana' : ' with roasted peanuts'),
      dinner: [grainChoices[(i + 3 + seed) % 7], pulse[(i + 4) % 7], veg[(i + 5) % 7]].join(', '),
    };
  });
}
router.get('/', auth, async (req, res, next) => {
  try {
    const user = await User.findById(req.user.id).select('mealPlan');
    res.json({ success: true, data: user?.mealPlan || null });
  } catch (e) {
    next(e);
  }
});
router.put('/', auth, validate({ body: schema }), async (req, res, next) => {
  try {
    const mealPlan = { ...req.body, days: plan(req.body), updatedAt: new Date() };
    await User.updateOne({ _id: req.user.id }, { mealPlan });
    res.json({ success: true, data: mealPlan });
  } catch (e) {
    next(e);
  }
});
module.exports = { router, plan };
