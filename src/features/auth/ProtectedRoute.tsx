import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from './AuthContext';
import { useSiteConfigStore } from '../../store/siteConfigStore';
import { DEFAULT_SITE_ID } from '../../config/defaults';
import { Spinner } from '../../shared/ui/Spinner';
import { getRouteAccess } from './routeAccess';


interface ProtectedRouteProps {
  children: React.ReactElement;
  requireSuperAdmin?: boolean;
}

export function ProtectedRoute({ children, requireSuperAdmin = false }: ProtectedRouteProps) {
  const { user, isLoading } = useAuth();
  const configSiteId = useSiteConfigStore((s) => s.config?.id);
  const location = useLocation();
  const targetSiteId = import.meta.env.VITE_SITE_ID || configSiteId || DEFAULT_SITE_ID;

  const access = getRouteAccess({ user, isLoading, requireSuperAdmin, targetSiteId });

  if (access === 'loading') {
    return (
      <div className="min-h-screen flex items-center justify-center bg-theme-bg">
        <Spinner size="xl" className="text-theme-primary" />
      </div>
    );
  }

  if (access === 'login') {
    // Redireciona para o login passando a rota que o usuário tentou acessar
    return <Navigate to="/admin/login" state={{ from: location }} replace />;
  }

  if (access === 'unauthorized') {
    return <Navigate to="/admin/unauthorized" replace />;
  }

  return children;
}
