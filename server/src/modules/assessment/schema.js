const { z } = require('zod');

const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

const createAssessmentSchema = z
  .object({
    symptom: z
      .string()
      .trim()
      .min(1, 'Symptom is required')
      .max(300, 'Symptom input must be at most 300 characters'),
    wake_up_time: z.string().regex(timeRegex, 'wake_up_time must be in HH:MM 24-hour format'),
    sleep_time: z.string().regex(timeRegex, 'sleep_time must be in HH:MM 24-hour format'),
    age_group: z.enum(['young', 'adult', 'elderly']).optional().default('adult'),
    lifestyle: z.enum(['student', 'working', 'other']).optional().default('other'),
    activity_level: z.enum(['low', 'medium', 'high']).optional().default('medium'),
    urgent: z.boolean().default(false),
    course: z.enum(['new', 'improving', 'same', 'worse']).default('new'),
    duration_days: z.coerce.number().int().min(0).max(365).optional(),
    self_severity: z.coerce.number().int().min(1).max(5).optional(),
  })
  .strict()
  .refine((x) => x.wake_up_time !== x.sleep_time, 'Wake and sleep must differ');

const historyQuerySchema = z
  .object({
    cursor: z.string().trim().max(128).optional(),
    limit: z.coerce.number().int().min(1).max(50).optional().default(20),
  })
  .strict();

const idParamSchema = z
  .object({
    id: z.string().regex(/^[0-9a-fA-F]{24}$/, 'Invalid assessment id'),
  })
  .strict();

module.exports = { createAssessmentSchema, historyQuerySchema, idParamSchema };
