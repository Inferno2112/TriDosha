const { z } = require('zod');

const updatePreferencesSchema = z
  .object({
    rememberChats: z.boolean(),
  })
  .strict();

module.exports = { updatePreferencesSchema };
