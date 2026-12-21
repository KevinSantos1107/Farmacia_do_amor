import { useState, useEffect } from 'react';
import { useNavigate, useLocation } from 'react-router-dom';
import { signInWithEmailAndPassword, sendPasswordResetEmail } from 'firebase/auth';
import { auth } from '../../services/firebase/auth';
import { Button } from '../../shared/ui/Button';
import { Input } from '../../shared/ui/Input';
import { Card, CardContent, CardHeader, CardTitle } from '../../shared/ui/Card';
import { Heart } from 'lucide-react';

import { useAuth } from './AuthContext';

export default function LoginPage() {
  const { user } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [error, setError] = useState('');
  const [info, setInfo] = useState('');

  const navigate = useNavigate();
  const location = useLocation();
  const state = location.state as { from?: { pathname?: string } } | null;
  const from = state?.from?.pathname || '/admin';

  // Redireciona automaticamente quando o contexto de auth for atualizado
  // Isso evita a "race condition" de redirecionar antes do AuthContext ler os claims
  useEffect(() => {
    if (user && user.email) {
      navigate(from, { replace: true });
    }
  }, [user, navigate, from]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);
    setError('');
    setInfo('');

    try {
      await signInWithEmailAndPassword(auth, email.trim(), password);
      // O redirect agora acontece pelo useEffect acima,
      // garantindo que o estado global `user` já está preenchido
    } catch {
      setError('E-mail ou senha incorretos.');
      setIsLoading(false);
    }
  };

  const handleForgotPassword = async () => {
    const trimmed = email.trim();
    if (!trimmed || !trimmed.includes('@')) {
      setError('Digite seu e-mail acima para receber o link de redefinição de senha.');
      setInfo('');
      return;
    }
    setIsResetting(true);
    setError('');
    setInfo('');
    try {
      await sendPasswordResetEmail(auth, trimmed);
      setInfo('Se este e-mail estiver cadastrado, você receberá um link para redefinir sua senha.');
    } catch {
      setError('Não foi possível enviar o e-mail de redefinição agora. Tente novamente.');
    } finally {
      setIsResetting(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-theme-bg p-4 font-sans">
      <Card className="w-full max-w-md bg-theme-card-bg shadow-xl border-theme-card-border animate-in fade-in zoom-in-95 duration-500">
        <CardHeader className="text-center space-y-2">
          <Heart className="w-12 h-12 mx-auto text-theme-primary" />
          <CardTitle className="text-2xl font-bold text-theme-text font-serif">
            Área do Casal
          </CardTitle>
          <p className="text-sm text-theme-text-secondary">Faça login para editar seu site.</p>
        </CardHeader>
        <CardContent>
          <form onSubmit={handleLogin} className="space-y-4">
            {error && (
              <div className="bg-rose-500/10 border border-rose-500/25 text-rose-300 p-3 rounded-xl text-sm text-center">
                {error}
              </div>
            )}
            {info && (
              <div className="bg-emerald-500/10 border border-emerald-500/25 text-emerald-300 p-3 rounded-xl text-sm text-center">
                {info}
              </div>
            )}
            <div className="space-y-2">
              <label className="text-sm font-medium text-theme-text-secondary">E-mail</label>
              <Input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="seu@email.com"
                className="w-full"
              />
            </div>
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <label className="text-sm font-medium text-theme-text-secondary">Senha</label>
                <button
                  type="button"
                  onClick={handleForgotPassword}
                  disabled={isResetting}
                  className="text-xs text-theme-secondary hover:text-white transition-colors cursor-pointer disabled:opacity-50"
                >
                  {isResetting ? 'Enviando...' : 'Esqueci minha senha'}
                </button>
              </div>
              <Input
                type="password"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••"
                className="w-full"
              />
            </div>
            <Button type="submit" variant="primary" className="w-full mt-4" isLoading={isLoading}>
              Entrar
            </Button>
          </form>
        </CardContent>
      </Card>
    </div>
  );
}
