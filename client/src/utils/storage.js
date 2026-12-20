let accessToken = '';
const USER_KEY = 'user';
const LATEST_RESULT_PREFIX = 'tridosha_latest_result_';

export const getAuthToken = () => {
  if (typeof window === 'undefined') return '';
  return accessToken;
};

export const getCurrentUser = () => {
  if (typeof window === 'undefined') return null;
  try {
    const raw = sessionStorage.getItem(USER_KEY);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const setAuthSession = (token, user) => {
  if (token) {
    accessToken = token;
  }
  if (user) {
    sessionStorage.setItem(USER_KEY, JSON.stringify(user));
  }
  window.dispatchEvent(new Event('session-change'));
};

export const clearAuthSession = () => {
  const user = getCurrentUser();
  sessionStorage.removeItem(LATEST_RESULT_PREFIX + (user?.id || user?.email));
  accessToken = '';
  sessionStorage.removeItem(USER_KEY);
  window.dispatchEvent(new Event('session-change'));
};

export const isAuthenticated = () => {
  try {
    const body = accessToken.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    return !!getCurrentUser() && JSON.parse(atob(body)).exp * 1000 > Date.now();
  } catch {
    return false;
  }
};

export const getLatestResult = (userId) => {
  if (typeof window === 'undefined' || !userId) return null;
  try {
    const raw = sessionStorage.getItem(`${LATEST_RESULT_PREFIX}${userId}`);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
};

export const saveLatestResult = (userId, result) => {
  if (typeof window === 'undefined' || !userId) return;
  sessionStorage.setItem(`${LATEST_RESULT_PREFIX}${userId}`, JSON.stringify(result));
};
