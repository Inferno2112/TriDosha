const authService = require('./service');

async function register(req, res, next) {
  try {
    const { token, user, refresh } = await authService.registerUser(req.body);
    res.cookie(
      authService.REFRESH_COOKIE_NAME,
      refresh.rawRefreshToken,
      authService.getRefreshCookieOptions(refresh.expiresAt),
    );
    return res.status(201).json({
      success: true,
      data: { token, user },
    });
  } catch (error) {
    return next(error);
  }
}

async function login(req, res, next) {
  try {
    const { token, user, refresh } = await authService.loginUser(req.body);
    res.cookie(
      authService.REFRESH_COOKIE_NAME,
      refresh.rawRefreshToken,
      authService.getRefreshCookieOptions(refresh.expiresAt),
    );
    return res.status(200).json({
      success: true,
      data: { token, user },
    });
  } catch (error) {
    return next(error);
  }
}

async function refresh(req, res, next) {
  try {
    const rawRefreshToken = req.cookies && req.cookies[authService.REFRESH_COOKIE_NAME];
    const result = await authService.rotateRefreshToken(rawRefreshToken);
    res.cookie(
      authService.REFRESH_COOKIE_NAME,
      result.refresh.rawRefreshToken,
      authService.getRefreshCookieOptions(result.refresh.expiresAt),
    );
    return res.status(200).json({
      success: true,
      data: { token: result.token, user: result.user },
    });
  } catch (error) {
    return next(error);
  }
}

async function logout(req, res, next) {
  try {
    const rawRefreshToken = req.cookies && req.cookies[authService.REFRESH_COOKIE_NAME];
    await authService.revokeRefreshToken(rawRefreshToken);
    res.clearCookie(authService.REFRESH_COOKIE_NAME, { path: '/api/auth' });
    return res.status(200).json({
      success: true,
      data: { message: 'Logged out successfully' },
    });
  } catch (error) {
    return next(error);
  }
}

async function me(req, res, next) {
  try {
    const user = await authService.getCurrentUserById(req.user.id);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { register, login, refresh, logout, me };
