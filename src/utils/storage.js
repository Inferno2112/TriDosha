const USERS_KEY = "tridosha_users"
const SESSION_KEY = "tridosha_session"
const HISTORY_PREFIX = "tridosha_history_"
const TOKEN_KEY = "token"
const USER_KEY = "user"
const LATEST_RESULT_PREFIX = "tridosha_latest_result_"

export const getAuthToken = () => {
  if (typeof window === "undefined") return ""
  return localStorage.getItem(TOKEN_KEY) || ""
}

export const getCurrentUser = () => {
  if (typeof window === "undefined") return null
  try {
    const raw = localStorage.getItem(USER_KEY)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const setAuthSession = (token, user) => {
  if (token) {
    localStorage.setItem(TOKEN_KEY, token)
  }
  if (user) {
    localStorage.setItem(USER_KEY, JSON.stringify(user))
  }
}

export const clearAuthSession = () => {
  localStorage.removeItem(TOKEN_KEY)
  localStorage.removeItem(USER_KEY)
}

export const isAuthenticated = () => Boolean(getAuthToken() && getCurrentUser())

export const getLatestResult = (userId) => {
  if (typeof window === "undefined" || !userId) return null
  try {
    const raw = localStorage.getItem(`${LATEST_RESULT_PREFIX}${userId}`)
    return raw ? JSON.parse(raw) : null
  } catch {
    return null
  }
}

export const saveLatestResult = (userId, result) => {
  if (typeof window === "undefined" || !userId) return
  localStorage.setItem(`${LATEST_RESULT_PREFIX}${userId}`, JSON.stringify(result))
}

export const getUsers = () => {
  const raw = localStorage.getItem(USERS_KEY)
  return raw ? JSON.parse(raw) : []
}

export const saveUsers = (users) => {
  localStorage.setItem(USERS_KEY, JSON.stringify(users))
}

export const getSession = () => {
  const raw = localStorage.getItem(SESSION_KEY)
  return raw ? JSON.parse(raw) : null
}

export const setSession = (session) => {
  localStorage.setItem(SESSION_KEY, JSON.stringify(session))
}

export const clearSession = () => {
  localStorage.removeItem(SESSION_KEY)
}

export const getHistory = (userId) => {
  const raw = localStorage.getItem(`${HISTORY_PREFIX}${userId}`)
  return raw ? JSON.parse(raw) : []
}

export const saveHistory = (userId, entries) => {
  localStorage.setItem(`${HISTORY_PREFIX}${userId}`, JSON.stringify(entries))
}
