const { z } = require('zod');

const registerSchema = z
  .object({
    name: z.string().trim().min(2, 'Name must be at least 2 characters').max(80),
    email: z.string().trim().email('email must be a valid address').max(160),
    password: z
      .string()
      .min(8, 'Password must be at least 8 characters')
      .max(128, 'Password must be at most 128 characters'),
  })
  .strict();

const loginSchema = z
  .object({
    email: z.string().trim().email('email must be a valid address').max(160),
    password: z.string().min(1, 'Password is required').max(128),
  })
  .strict();

module.exports = { registerSchema, loginSchema };
