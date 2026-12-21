import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';
import type { FeatureKey } from '../../config/siteConfig.schema';
import { isModuleEnabled } from '../../config/modules';
import { useSiteConfigStore } from '../../store/siteConfigStore';

interface ModuleGuardProps {
  module: FeatureKey;
  children: ReactNode;
  redirectTo?: string;
}

/**
 * Protege rotas de módulos desativados para o perfil atual.
 * Enquanto a config ainda está carregando, aguarda sem redirecionar prematuramente.
 */
export function ModuleGuard({ module, children, redirectTo = '/' }: ModuleGuardProps) {
  const { config, isLoading } = useSiteConfigStore();

  if (isLoading && !config) {
    return null;
  }

  if (!isModuleEnabled(config, module)) {
    return <Navigate to={redirectTo} replace />;
  }

  return <>{children}</>;
}
