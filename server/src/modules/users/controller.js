const usersService = require('./service');
const { REFRESH_COOKIE_NAME } = require('../auth/service');

async function updatePreferences(req, res, next) {
  try {
    const user = await usersService.updatePreferences(req.user.id, req.body);
    return res.status(200).json({
      success: true,
      data: { user },
    });
  } catch (error) {
    return next(error);
  }
}

async function exportData(req, res, next) {
  try {
    const payload = await usersService.exportUserData(req.user.id);
    return res.status(200).json({
      success: true,
      data: payload,
    });
  } catch (error) {
    return next(error);
  }
}

async function deleteAccount(req, res, next) {
  try {
    const result = await usersService.deleteUserAccount(req.user.id);
    res.clearCookie(REFRESH_COOKIE_NAME, { path: '/api/auth' });
    return res.status(200).json({
      success: true,
      data: result,
    });
  } catch (error) {
    return next(error);
  }
}

module.exports = { updatePreferences, exportData, deleteAccount };
