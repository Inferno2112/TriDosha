import { getAuthToken } from './storage';

export const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5001/api';

export const apiCall = async (endpoint, options = {}) => {
  const token = getAuthToken();
  const headers = {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
    ...options.headers,
  };

  const response = await fetch(`${API_BASE_URL}${endpoint}`, {
    ...options,
    headers,
  });

  let payload = null;
  try {
    payload = await response.json();
  } catch {
    payload = null;
  }

  if (!response.ok) {
    const message =
      payload?.error || payload?.message || `Request failed with status ${response.status}`;
    const error = new Error(message);
    error.status = response.status;
    error.payload = payload;
    throw error;
  }

  return payload;
};

export const getHealthCheck = () => apiCall('/health-check');
export const getTest = () => apiCall('/test');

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

export const submitSymptom = ({
  symptom,
  wake_up_time,
  sleep_time,
  age_group,
  lifestyle,
  activity_level,
}) =>
  apiCall('/health/symptom', {
    method: 'POST',
    body: JSON.stringify({
      symptom,
      wake_up_time,
      sleep_time,
      age_group,
      lifestyle,
      activity_level,
    }),
  });

export const getHealthHistory = () => apiCall('/health/history');

export const getAllSymptoms = () => apiCall('/recommendations');

export const getRecommendationBySymptom = (symptom) =>
  apiCall(`/recommendations/${encodeURIComponent(symptom)}`);
