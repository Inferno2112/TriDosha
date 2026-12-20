// Counts include the current check-in. Ignore skipped severity ratings in the trend.
function pattern(symptom, previous) {
  const historyCount = previous + 1;
  return {
    historyCount,
    patternAlert:
      historyCount >= 3
        ? 'You logged ' +
          symptom +
          ' ' +
          historyCount +
          ' times in 30 days. Consider discussing it with a doctor.'
        : '',
  };
}
module.exports = { pattern };
