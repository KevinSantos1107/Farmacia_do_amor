export type RouteAccess = 'loading' | 'login' | 'unauthorized' | 'allow';

export interface RouteAccessOptions {
  user: { email?: string | null; role?: string | null; siteId?: string } | null;
  isLoading: boolean;
  requireSuperAdmin?: boolean;
  /** ID do site atual para validar isolamento de tenant para site_admin */
  targetSiteId?: string;
}

export const getRouteAccess = ({
  user,
  isLoading,
  requireSuperAdmin = false,
  targetSiteId,
}: RouteAccessOptions): RouteAccess => {
  if (isLoading) {
    return 'loading';
  }

  if (!user || !user.email) {
    return 'login';
  }

  // Bloqueia contas autenticadas sem papel administrativo atribuído (role: null)
  if (user.role !== 'super_admin' && user.role !== 'site_admin') {
    return 'unauthorized';
  }

  if (requireSuperAdmin && user.role !== 'super_admin') {
    return 'unauthorized';
  }

  // Isolamento multi-tenant: site_admin só pode acessar o painel do seu próprio siteId
  if (user.role === 'site_admin' && targetSiteId && user.siteId !== targetSiteId) {
    return 'unauthorized';
  }

  return 'allow';
};
