import { useNavigate } from 'react-router-dom';
import { signOut } from 'firebase/auth';
import { ShieldAlert, LogOut } from 'lucide-react';
import { auth } from '../../services/firebase/auth';
import { useAuth } from '../../features/auth/AuthContext';
import { Button } from '../../shared/ui/Button';

export default function Unauthorized() {
  const navigate = useNavigate();
  const { user } = useAuth();

  const handleLogout = async () => {
    await signOut(auth);
    navigate('/admin/login', { replace: true });
  };

  const hasValidRole = user?.role === 'super_admin' || user?.role === 'site_admin';

  return (
    <div className="flex-1 flex items-center justify-center p-4 min-h-[70vh]">
      <div className="max-w-md w-full bg-slate-950 border border-slate-800 rounded-2xl p-8 text-center shadow-xl flex flex-col items-center">
        <div className="w-16 h-16 rounded-2xl bg-red-500/10 border border-red-500/20 flex items-center justify-center mb-6 text-red-400">
          <ShieldAlert className="w-8 h-8" />
        </div>

        <h1 className="text-2xl font-serif font-bold text-white mb-2">
          Acesso Restrito
        </h1>

        <p className="text-sm text-slate-400 leading-relaxed mb-3">
          {!hasValidRole
            ? 'Sua conta ainda não possui permissão administrativa vinculada a um site.'
            : 'Sua conta não tem permissão para acessar este site ou seção.'}
        </p>

        {user?.email && (
          <p className="text-xs text-slate-500 mb-6 break-all">
            Conectado como: <span className="text-slate-300 font-medium">{user.email}</span>
            {user.siteId ? ` (${user.siteId})` : ''}
          </p>
        )}

        <div className="w-full space-y-2.5">
          {hasValidRole && (
            <Button
              onClick={() => navigate('/admin')}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all shadow-lg shadow-indigo-600/20"
            >
              Voltar ao Painel
            </Button>
          )}
          <Button
            variant="secondary"
            onClick={handleLogout}
            className="w-full bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 flex items-center justify-center gap-2 py-2.5 rounded-xl text-sm font-medium transition-all"
          >
            <LogOut className="w-4 h-4" />
            Sair / Trocar de conta
          </Button>
        </div>
      </div>
    </div>
  );
}
