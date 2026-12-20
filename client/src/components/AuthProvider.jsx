import { useEffect, useState } from 'react';
import { AuthContext } from '../utils/auth';
import { getCurrentUser, isAuthenticated } from '../utils/storage';
import { refreshAccessToken } from '../utils/api';
export default function AuthProvider({ children }) {
  const [session, setSession] = useState(() => ({
    ready: !getCurrentUser() || isAuthenticated(),
    user: isAuthenticated() ? getCurrentUser() : null,
  }));
  useEffect(() => {
    const sync = () =>
      setSession({ ready: true, user: isAuthenticated() ? getCurrentUser() : null });
    window.addEventListener('session-change', sync);
    if (getCurrentUser() && !isAuthenticated()) void refreshAccessToken();
    return () => window.removeEventListener('session-change', sync);
  }, []);
  return <AuthContext.Provider value={session}>{children}</AuthContext.Provider>;
}
