import { useContext } from 'react';
import { Navigate } from 'react-router-dom';
import { AuthContext } from '../utils/auth';
export default function ProtectedRoute({ children }) {
  const { ready, user } = useContext(AuthContext);
  if (!ready) return <p role="status">Restoring your session…</p>;
  return user ? children : <Navigate to="/login" replace />;
}
