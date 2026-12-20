import { clearAuthSession, getAuthToken, setAuthSession } from './storage';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api';

let refreshPromise = null;

export async function refreshAccessToken() {
  if (!refreshPromise) {
    refreshPromise = fetch(`${API_BASE_URL}/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    })
      .then(async (res) => {
        if (!res.ok) {
          clearAuthSession();
          return null;
        }
        const payload = await res.json().catch(() => null);
        const token = payload?.data?.token;
        const user = payload?.data?.user;
        if (token) {
          setAuthSession(token, user);
          return token;
        }
        clearAuthSession();
        return null;
      })
      .catch(() => {
        clearAuthSession();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }
  return refreshPromise;
}

export const apiCall = async (endpoint, options = {}, retryOn401 = true) => {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    credentials: 'include',
    ...options,
    headers,
  });

  if (
    response.status === 401 &&
    retryOn401 &&
    !endpoint.startsWith('/auth/google') &&
    !endpoint.startsWith('/auth/login') &&
    !endpoint.startsWith('/auth/register') &&
    !endpoint.startsWith('/auth/refresh')
  ) {
    const newToken = await refreshAccessToken();
    if (newToken) {
      return apiCall(endpoint, options, false);
    }
    if (typeof window !== 'undefined' && window.location.pathname !== '/login') {
      window.location.assign('/login');
    }
  }

  if (
    response.ok &&
    endpoint.startsWith('/reports/') &&
    response.headers.get('content-type')?.includes('application/octet-stream')
  )
    return response.blob();
  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.error?.details?.[0]?.issue ||
      (typeof payload?.error === 'string' ? payload.error : payload?.error?.message) ||
      payload?.message ||
      `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.code = payload?.error?.code;
    error.details = payload?.error?.details;
    error.payload = payload;
    throw error;
  }

  return payload;
};

export const registerUser = ({ name, email, password }) =>
  apiCall('/auth/register', {
    method: 'POST',
    body: JSON.stringify({ name, email, password }),
  });

export const loginUser = ({ email, password }) =>
  apiCall('/auth/login', {
    method: 'POST',
    body: JSON.stringify({ email, password }),
  });

export const logoutUser = () =>
  apiCall('/auth/logout', {
    method: 'POST',
  });

export const getMe = () => apiCall('/auth/me');

export const submitSymptom = (data) =>
  apiCall('/assessments', { method: 'POST', body: JSON.stringify(data) });
export const getHealthHistory = async (cursor) => {
  const { data } = await apiCall(
    '/assessments' + (cursor ? '?cursor=' + encodeURIComponent(cursor) : ''),
  );
  return {
    data: {
      nextCursor: data.nextCursor,
      history: data.items.map((item) => ({
        ...item,
        _id: item.id,
        symptom: item.matchedSymptom,
        date: item.createdAt,
        severityScore: item.parsed.selfSeverity,
        ...item.profile,
      })),
    },
  };
};

export const getAllSymptoms = () => apiCall('/knowledge/symptoms');

export const getSnapshot = (id) => apiCall(`/assessments/${id}`);
