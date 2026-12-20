const VALID_AGE_GROUPS = ['young', 'adult', 'elderly'];
const VALID_LIFESTYLES = ['student', 'working', 'other'];
const VALID_ACTIVITY_LEVELS = ['low', 'medium', 'high'];

const normalizeProfile = (profile = {}) => {
  const ageGroup = VALID_AGE_GROUPS.includes(profile.age_group) ? profile.age_group : 'adult';
  const lifestyle = VALID_LIFESTYLES.includes(profile.lifestyle) ? profile.lifestyle : 'other';
  const activityLevel = VALID_ACTIVITY_LEVELS.includes(profile.activity_level)
    ? profile.activity_level
    : 'medium';
  return { ageGroup, lifestyle, activityLevel };
};

module.exports = { normalizeProfile };
