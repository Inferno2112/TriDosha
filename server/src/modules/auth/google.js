const { OAuth2Client } = require('google-auth-library');
const { getEnv } = require('../../config/env');
const { AppError } = require('../../utils/AppError');
const User = require('../../models/User');
const service = require('./service');
const verifier = new OAuth2Client();
async function googleUser(credential, client = verifier) {
  const audience = getEnv().GOOGLE_CLIENT_ID;
  if (!audience)
    throw new AppError('Google sign-in is not configured.', {
      statusCode: 503,
      code: 'GOOGLE_DISABLED',
    });
  let identity;
  try {
    const ticket = await client.verifyIdToken({ idToken: credential, audience });
    identity = ticket.getPayload();
    if (!identity?.sub || !identity.email || identity.email_verified !== true) throw new Error();
  } catch {
    throw new AppError('Google could not verify this account. Please try again.', {
      statusCode: 401,
      code: 'INVALID_GOOGLE_ID',
    });
  }
  const googleSubject = identity.sub;
  const existing = await User.findOne({ googleSubject });
  if (existing) return existing;
  const email = identity.email.trim().toLowerCase();
  // Do not link separate identities solely because their email addresses match.
  if (await User.exists({ email }))
    throw new AppError('This address already uses a password. Sign in with email instead.', {
      statusCode: 409,
      code: 'PASSWORD_ACCOUNT',
    });
  return User.create({ googleSubject, email, name: identity.name?.trim() || email.split('@')[0] });
}
async function login(req, res, next) {
  try {
    const user = await googleUser(req.body.credential);
    const refresh = await service.issueRefreshToken(user.id);
    res.cookie(
      service.REFRESH_COOKIE_NAME,
      refresh.rawRefreshToken,
      service.getRefreshCookieOptions(refresh.expiresAt),
    );
    res.json({
      success: true,
      data: { token: service.createAccessToken(user), user: service.serializeUser(user) },
    });
  } catch (e) {
    next(e);
  }
}
module.exports = { login, googleUser };
