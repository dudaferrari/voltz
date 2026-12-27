import { Navigate, Outlet } from 'react-router-dom';
import { LoadingScreen } from '../components/ui';
import { useAuth } from '../features/auth/AuthProvider';

/** Só renderiza as telas internas se houver sessão ativa */
export function ProtectedLayout() {
  const { session, loading } = useAuth();
  if (loading) return <LoadingScreen />;
  if (!session) return <Navigate to="/entrar" replace />;
  return <Outlet />;
}
