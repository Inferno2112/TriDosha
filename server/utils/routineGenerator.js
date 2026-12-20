const steps = [
  ['wake', 30, 'Morning check-in'],
  ['wake', 120, 'Breakfast'],
  ['wake', 360, 'Lunch'],
  ['sleep', -300, 'Evening check-in'],
  ['sleep', -180, 'Dinner'],
  ['sleep', -30, 'Sleep preparation'],
];
function minutes(time) {
  const [h, m] = time.split(':').map(Number);
  return h * 60 + m;
}
function generateRoutine(wake, sleep) {
  const start = minutes(wake);
  // Sort on elapsed minutes so midnight never moves bedtime ahead of breakfast.
  const duration = (minutes(sleep) - start + 1440) % 1440;
  return steps
    .map(([anchor, offsetMinutes, activity]) => {
      const elapsed = (anchor === 'wake' ? 0 : duration) + offsetMinutes;
      const clock = (start + elapsed + 1440) % 1440;
      return {
        anchor,
        offsetMinutes,
        elapsed,
        activity,
        time: [Math.floor(clock / 60), clock % 60].map((n) => String(n).padStart(2, '0')).join(':'),
        details: start + elapsed >= 1440 ? 'Next day' : '',
      };
    })
    .filter((x) => x.elapsed >= 0 && x.elapsed < duration)
    .sort((a, b) => a.elapsed - b.elapsed);
}
module.exports = { generateRoutine };
