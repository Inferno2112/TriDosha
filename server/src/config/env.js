const { z } = require('zod');

const envSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(5001),
    MONGO_URI: z.string().min(1, 'MONGO_URI is required'),
    JWT_SECRET: z.string().min(32, 'JWT_SECRET must be at least 32 characters long'),
    JWT_ACCESS_EXPIRES_IN: z.string().min(1).default('15m'),
    JWT_REFRESH_EXPIRES_DAYS: z.coerce.number().int().min(1).max(90).default(7),
    CORS_ORIGINS: z.string().default(''),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    RATE_LIMIT_AUTH_MAX: z.coerce.number().int().min(1).default(5),
    RATE_LIMIT_CHAT_MAX: z.coerce.number().int().min(1).default(30),
    DAILY_TOKEN_BUDGET: z.coerce.number().int().min(1000).default(50000),
    GOOGLE_GENERATIVE_AI_API_KEY: z.string().optional().default(''),
    SUPERMEMORY_API_KEY: z.string().optional().default(''),
    REPORT_KEY: z.union([z.literal(''), z.string().regex(/^[a-fA-F0-9]{64}$/)]).default(''),
    GOOGLE_CLIENT_ID: z.string().trim().default(''),
    GEMINI_MODEL: z.string().min(1).default('gemini-2.5-flash'),
    GEMINI_EMBEDDING_MODEL: z.string().min(1).default('gemini-embedding-001'),
  })
  .superRefine((data, ctx) => {
    const origins = data.CORS_ORIGINS.split(',')
      .map((s) => s.trim())
      .filter(Boolean);
    if (data.NODE_ENV === 'production' && origins.length === 0) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ['CORS_ORIGINS'],
        message: 'CORS_ORIGINS must be non-empty in production',
      });
    }
  });

function parseEnv(rawEnv = process.env) {
  const parsed = envSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((issue) => `${issue.path.join('.') || 'env'}: ${issue.message}`)
      .join('; ');
    throw new Error(`Invalid environment configuration: ${details}`);
  }

  const allowedOrigins = parsed.data.CORS_ORIGINS.split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);

  return {
    ...parsed.data,
    allowedOrigins,
  };
}

let cachedEnv = null;

function getEnv() {
  if (!cachedEnv) {
    cachedEnv = parseEnv(process.env);
  }
  return cachedEnv;
}

function resetEnvCache() {
  cachedEnv = null;
}

module.exports = { parseEnv, getEnv, resetEnvCache };
