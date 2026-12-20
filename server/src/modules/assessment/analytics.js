const Assessment = require('../../models/Assessment');
function summarize(rows) {
  const counts = new Map();
  const trend = [];
  for (const row of rows) {
    for (const name of row.parsed.symptoms) counts.set(name, (counts.get(name) || 0) + 1);
    if (row.parsed.selfSeverity)
      trend.push({ day: row.createdAt.getTime() / 86400000, severity: row.parsed.selfSeverity });
  }
  const mean = trend.reduce((n, x) => n + x.day, 0) / trend.length;
  const variance = trend.reduce((n, x) => n + (x.day - mean) ** 2, 0);
  const slope = variance
    ? trend.reduce((n, x) => n + (x.day - mean) * x.severity, 0) / variance
    : null;
  return {
    frequency: [...counts].sort((a, b) => b[1] - a[1]),
    trend,
    slope,
    balance: rows.map((x) => ({ date: x.createdAt, dosha: x.dosha })),
  };
}
async function summary(req, res, next) {
  try {
    const rows = await Assessment.find({
      userId: req.user.id,
      createdAt: { $gte: new Date(Date.now() - 30 * 86400000) },
    })
      .sort({ createdAt: 1 })
      .select('parsed dosha createdAt')
      .lean();
    res.json({ success: true, data: summarize(rows) });
  } catch (e) {
    next(e);
  }
}
module.exports = { summary, summarize };
