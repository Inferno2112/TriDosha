const crypto = require('node:crypto');
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const User = require('../../models/User');
const RefreshToken = require('../../models/RefreshToken');
const { getEnv } = require('../../config/env');
const { AppError } = require('../../utils/AppError');

const BCRYPT_COST = 12;
const REFRESH_COOKIE_NAME = 'tridosha_refresh';

function hashToken(rawToken) {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function serializeUser(user) {
  return {
    id: user._id.toString(),
    name: user.name,
    email: user.email,
    prakriti: user.prakriti || {
      vata: null,
      pitta: null,
      kapha: null,
      dominant: null,
      takenAt: null,
    },
    preferences: user.preferences || { rememberChats: false },
    createdAt: user.createdAt,
  };
}

function createAccessToken(user) {
  const env = getEnv();
  return jwt.sign({ id: user._id.toString() }, env.JWT_SECRET, {
    expiresIn: env.JWT_ACCESS_EXPIRES_IN,
  });
}

async function issueRefreshToken(userId) {
  const env = getEnv();
  const rawRefreshToken = crypto.randomBytes(48).toString('hex');
  const tokenHash = hashToken(rawRefreshToken);
  const expiresAt = new Date(Date.now() + env.JWT_REFRESH_EXPIRES_DAYS * 24 * 60 * 60 * 1000);

  await RefreshToken.create({
    userId,
    tokenHash,
    expiresAt,
  });

  return { rawRefreshToken, expiresAt };
}

function getRefreshCookieOptions(expiresAt) {
  const env = getEnv();
  return {
    httpOnly: true,
    sameSite: 'lax',
    secure: env.NODE_ENV === 'production',
    path: '/api/auth',
    expires: expiresAt,
  };
}

async function registerUser({ name, email, password }) {
  const normalizedEmail = email.toLowerCase();
  const existingUser = await User.findOne({ email: normalizedEmail });
  if (existingUser) {
    throw new AppError('User already exists with this email', {
      statusCode: 409,
      code: 'EMAIL_EXISTS',
    });
  }

  const passwordHash = await bcrypt.hash(password, BCRYPT_COST);
  const user = await User.create({
    name,
    email: normalizedEmail,
    passwordHash,
  });

  const token = createAccessToken(user);
  const refresh = await issueRefreshToken(user._id);

  return {
    token,
    user: serializeUser(user),
    refresh,
  };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.toLowerCase();
  // Legacy users have a bcrypt digest under password. Lean preserves that
  // field without exposing it through the explicit public serializer.
  const user = await User.findOne({ email: normalizedEmail }).lean();
  if (!user) {
    throw new AppError('Invalid credentials', {
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  }

  const digest = user.passwordHash ?? user.password;
  const validPassword = typeof digest === 'string' && (await bcrypt.compare(password, digest));
  if (!validPassword) {
    throw new AppError('Invalid credentials', {
      statusCode: 401,
      code: 'INVALID_CREDENTIALS',
    });
  }

  // Only promote a verified digest. Retain compatibility with the standalone server.
  if (!user.passwordHash)
    await User.updateOne(
      { _id: user._id, passwordHash: { $exists: false } },
      { $set: { passwordHash: digest } },
    );
  const token = createAccessToken(user);
  const refresh = await issueRefreshToken(user._id);
  return { token, user: serializeUser(user), refresh };
}

async function rotateRefreshToken(rawRefreshToken) {
  if (!rawRefreshToken) {
    throw new AppError('Missing refresh token', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  }

  const tokenHash = hashToken(rawRefreshToken);
  const existing = await RefreshToken.findOne({ tokenHash });
  if (!existing) {
    throw new AppError('Invalid refresh token', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  }

  if (existing.revokedAt) {
    // Reuse of a rotated refresh token invalidates the user's active token family.
    await RefreshToken.updateMany(
      { userId: existing.userId, revokedAt: null },
      { $set: { revokedAt: new Date() } },
    );
    throw new AppError('Refresh token already used', {
      statusCode: 401,
      code: 'TOKEN_REUSE',
    });
  }

  if (existing.expiresAt <= new Date()) {
    throw new AppError('Refresh token expired', {
      statusCode: 401,
      code: 'TOKEN_EXPIRED',
    });
  }

  const user = await User.findById(existing.userId);
  if (!user) {
    throw new AppError('User no longer exists', {
      statusCode: 401,
      code: 'UNAUTHORIZED',
    });
  }

  existing.revokedAt = new Date();
  await existing.save();

  const token = createAccessToken(user);
  const refresh = await issueRefreshToken(user._id);

  return {
    token,
    user: serializeUser(user),
    refresh,
  };
}

async function revokeRefreshToken(rawRefreshToken) {
  if (!rawRefreshToken) return;
  const tokenHash = hashToken(rawRefreshToken);
  await RefreshToken.updateOne({ tokenHash, revokedAt: null }, { $set: { revokedAt: new Date() } });
}

async function getCurrentUserById(userId) {
  const user = await User.findById(userId);
  if (!user) {
    throw new AppError('User not found', {
      statusCode: 404,
      code: 'NOT_FOUND',
    });
  }
  return serializeUser(user);
}

module.exports = {
  createAccessToken,
  issueRefreshToken,
  REFRESH_COOKIE_NAME,
  getRefreshCookieOptions,
  serializeUser,
  registerUser,
  loginUser,
  rotateRefreshToken,
  revokeRefreshToken,
  getCurrentUserById,
};
