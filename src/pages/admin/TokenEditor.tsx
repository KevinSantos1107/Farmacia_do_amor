import { useState, useEffect, useCallback } from 'react';
import {
  getDocs,
  setDoc,
  deleteDoc,
  serverTimestamp,
  Timestamp,
} from 'firebase/firestore';
import { getAuth } from 'firebase/auth';
import { siteCollection, siteDoc } from '../../services/firestore/paths';
import { useAuth } from '../../features/auth/AuthContext';
import { Card, CardContent, CardHeader, CardTitle } from '../../shared/ui/Card';
import { Button } from '../../shared/ui/Button';
import { Input } from '../../shared/ui/Input';
import { useToast } from '../../shared/ui/ToastProvider';
import { ConfirmModal } from '../../shared/ui/ConfirmModal';
import { Trash2, Copy, Plus, RefreshCw, ExternalLink } from 'lucide-react';

import { useSiteConfigStore } from '../../store/siteConfigStore';
import { getPlayerIds } from '../../features/auth/playerIds';
import { copyToClipboard } from '../../shared/utils/clipboard';
import { AdminPageHeader } from './AdminPageHeader';

interface PlayerToken {
  id: string;
  player: string;
  label?: string;
  createdAt?: Timestamp | { toMillis?: () => number } | null;
}

export default function TokenEditor() {
  const { user } = useAuth();
  const { config } = useSiteConfigStore();
  const partner1Name = config?.couple?.partner1?.name || 'Parceiro 1';
  const partner2Name = config?.couple?.partner2?.name || 'Parceiro 2';

  const [tokens, setTokens] = useState<PlayerToken[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [tokenToRevoke, setTokenToRevoke] = useState<PlayerToken | null>(null);
  const [isRevoking, setIsRevoking] = useState(false);
  const [tokenToOpen, setTokenToOpen] = useState<PlayerToken | null>(null);
  const { p1Id, p2Id } = getPlayerIds(config);
  const [newPlayer, setNewPlayer] = useState<string>(p2Id);
  const [newLabel, setNewLabel] = useState('');
  const { show } = useToast();

  // Garante que o token JWT do admin está fresco antes de qualquer query
  const ensureFreshToken = async () => {
    const currentUser = getAuth().currentUser;
    if (currentUser) {
      await currentUser.getIdToken(true);
    }
  };

  const loadTokens = useCallback(async () => {
    setIsLoading(true);
    try {
      await ensureFreshToken();
      const snap = await getDocs(siteCollection('player_tokens'));
      const list: PlayerToken[] = [];
      snap.forEach(docSnap => {
        list.push({ id: docSnap.id, ...docSnap.data() } as PlayerToken);
      });
      list.sort((a, b) => {
        const timeA = a.createdAt?.toMillis?.() || 0;
        const timeB = b.createdAt?.toMillis?.() || 0;
        return timeB - timeA;
      });
      setTokens(list);
    } catch (e: unknown) {
      console.error('Erro ao carregar tokens:', e);
      show('Erro ao carregar tokens. Verifique as permissões.', 'err');
    } finally {
      setIsLoading(false);
    }
  }, [show]);

  // Só carrega quando o Firebase Auth confirmar que o admin está autenticado
  useEffect(() => {
    if (user) {
      loadTokens();
    }
  }, [user, loadTokens]);

  const generateTokenString = () => {
    const array = new Uint8Array(24);
    window.crypto.getRandomValues(array);
    return btoa(String.fromCharCode(...array))
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  };

  const handleCreate = async () => {
    setIsGenerating(true);
    try {
      await ensureFreshToken();
      const token = generateTokenString();
      await setDoc(siteDoc('player_tokens', token), {
        player: newPlayer,
        label: newLabel || `Acesso de ${newPlayer === p2Id ? partner2Name : partner1Name}`,
        createdAt: serverTimestamp(),
      });
      show('Link mágico criado com sucesso!');
      setNewLabel('');
      await loadTokens();
    } catch (e: unknown) {
      console.error(e);
      const msg = e instanceof Error ? e.message : String(e);
      show('Erro ao criar token: ' + msg, 'err');
    } finally {
      setIsGenerating(false);
    }
  };

  const confirmRevokeToken = async () => {
    if (!tokenToRevoke) return;
    setIsRevoking(true);
    try {
      await ensureFreshToken();
      await deleteDoc(siteDoc('player_tokens', tokenToRevoke.id));
      show('Link de acesso revogado com sucesso!');
      setTokens(prev => prev.filter(t => t.id !== tokenToRevoke.id));
      setTokenToRevoke(null);
    } catch (e: unknown) {
      console.error(e);
      const msg = e instanceof Error ? e.message : String(e);
      show('Erro ao revogar link: ' + msg, 'err');
    } finally {
      setIsRevoking(false);
    }
  };

  const getTokenOwnerName = (player: string) =>
    player === p2Id ? partner2Name : player === p1Id ? partner1Name : player;

  const copyLink = async (tokenId: string) => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    const url = `${origin}/?token=${tokenId}`;
    const success = await copyToClipboard(url);
    if (success) {
      show('Link copiado para área de transferência!');
    } else {
      show('Não foi possível copiar automaticamente.', 'err');
    }
  };

  return (
    <div className="space-y-6 animate-in fade-in duration-500 max-w-4xl">
      <AdminPageHeader
        title="Acessos Mágicos"
        description="Gerencie os links de acesso para o casal. Crie, copie ou remova links quando precisar."
      />

      {/* Criar novo token */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader>
          <CardTitle className="text-white text-lg">Criar Novo Link</CardTitle>
        </CardHeader>
        <CardContent>
          <div className="flex flex-col sm:flex-row gap-4 items-end">
            <div className="w-full sm:w-1/3">
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Jogador
              </label>
              <select
                value={newPlayer}
                onChange={e => setNewPlayer(e.target.value)}
                className="w-full h-10 px-3 bg-slate-900 border border-slate-700 rounded-md text-white focus:ring-2 focus:ring-indigo-500 focus:outline-none"
              >
                <option value={p2Id}>{partner2Name} 🌸</option>
                <option value={p1Id}>{partner1Name} 👑</option>
              </select>
            </div>

            <div className="w-full sm:w-1/2">
              <label className="block text-sm font-medium text-slate-300 mb-1">
                Descrição (opcional)
              </label>
              <Input
                placeholder={`Ex: Celular novo de ${partner2Name}`}
                value={newLabel}
                onChange={e => setNewLabel(e.target.value)}
                className="bg-slate-900 border-slate-700"
              />
            </div>

            <Button
              onClick={handleCreate}
              disabled={isGenerating}
              className="w-full sm:w-auto h-10 bg-indigo-600 hover:bg-indigo-700 text-white"
            >
              {isGenerating ? (
                <RefreshCw className="w-4 h-4 animate-spin mr-2" />
              ) : (
                <Plus className="w-4 h-4 mr-2" />
              )}
              Gerar Link
            </Button>
          </div>
        </CardContent>
      </Card>

      {/* Lista de tokens */}
      <Card className="bg-slate-800 border-slate-700">
        <CardHeader className="flex flex-row items-center justify-between">
          <CardTitle className="text-white text-lg">Links Ativos</CardTitle>
          <Button
            variant="ghost"
            size="sm"
            onClick={loadTokens}
            disabled={isLoading}
            className="text-slate-400 hover:text-white"
          >
            <RefreshCw
              className={`w-4 h-4 ${isLoading ? 'animate-spin' : ''}`}
            />
          </Button>
        </CardHeader>
        <CardContent>
          {tokens.length === 0 ? (
            <div className="text-center py-8 text-slate-500 border border-dashed border-slate-700 rounded-lg">
              {isLoading ? 'Carregando...' : 'Nenhum token criado ainda.'}
            </div>
          ) : (
            <div className="space-y-3">
              {tokens.map(token => (
                <div
                  key={token.id}
                  className="bg-slate-900 border border-slate-700 rounded-lg p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                >
                  <div className="flex flex-col min-w-0">
                    <div className="flex items-center gap-2 mb-1">
                      <span
                        className={`px-2 py-0.5 rounded-full text-xs font-bold uppercase tracking-wide ${
                          token.player === p2Id
                            ? 'bg-pink-500/20 text-pink-400 border border-pink-500/30'
                            : 'bg-purple-500/20 text-purple-400 border border-purple-500/30'
                        }`}
                      >
                        {token.player}
                      </span>
                      <span className="text-white font-medium">
                        {token.label || 'Sem descrição'}
                      </span>
                    </div>
                    <div className="text-slate-500 text-xs font-mono truncate max-w-[200px] sm:max-w-xs md:max-w-md">
                      {token.id}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => copyLink(token.id)}
                      className="border-slate-700 text-slate-300 hover:text-white hover:bg-slate-800"
                    >
                      <Copy className="w-4 h-4 mr-2" />
                      Copiar Link
                    </Button>
                    <button
                      type="button"
                      onClick={() => setTokenToOpen(token)}
                      className="flex items-center justify-center w-9 h-9 rounded-md border border-slate-700 text-slate-400 hover:text-indigo-400 hover:bg-slate-800 transition-colors cursor-pointer"
                      title="Testar link (recomendado usar em aba anônima)"
                    >
                      <ExternalLink className="w-4 h-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => setTokenToRevoke(token)}
                      className="flex items-center justify-center w-9 h-9 rounded-md text-red-400 hover:text-red-300 hover:bg-red-500/10 transition-colors cursor-pointer"
                      title="Revogar link"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </CardContent>
      </Card>

      {/* Modal #1: Aviso personalizado ao abrir link mágico diretamente */}
      <ConfirmModal
        isOpen={Boolean(tokenToOpen)}
        onClose={() => setTokenToOpen(null)}
        onConfirm={() => {
          if (tokenToOpen) {
            window.open(`/?token=${tokenToOpen.id}`, '_blank', 'noopener,noreferrer');
          }
          setTokenToOpen(null);
        }}
        variant="warning"
        icon={<ExternalLink className="w-5 h-5" />}
        title="Abrir link mágico neste navegador?"
        message={
          tokenToOpen ? (
            <>
              Você está prestes a abrir o link de{' '}
              <strong className="text-white">{getTokenOwnerName(tokenToOpen.player)}</strong>
              {tokenToOpen.label ? ` (${tokenToOpen.label})` : ''} diretamente.
            </>
          ) : null
        }
        hint="Abrir aqui vai substituir sua sessão de jogador atual neste navegador. Para testar o outro perfil sem interferir, copie o link e abra em uma aba anônima."
        secondaryAction={{
          label: 'Copiar link',
          icon: <Copy className="w-3.5 h-3.5" />,
          onClick: async () => {
            if (!tokenToOpen) return;
            await copyLink(tokenToOpen.id);
            setTokenToOpen(null);
          },
        }}
        confirmText="Abrir mesmo assim"
        cancelText="Cancelar"
      />

      {/* Modal #2: Confirmação personalizada ao revogar link de acesso */}
      <ConfirmModal
        isOpen={Boolean(tokenToRevoke)}
        onClose={() => setTokenToRevoke(null)}
        onConfirm={confirmRevokeToken}
        variant="danger"
        isLoading={isRevoking}
        title="Revogar link de acesso?"
        message={
          tokenToRevoke ? (
            <>
              O link{' '}
              <strong className="text-white">
                {tokenToRevoke.label || 'Sem descrição'}
              </strong>{' '}
              ({getTokenOwnerName(tokenToRevoke.player)}) deixará de funcionar imediatamente.
            </>
          ) : null
        }
        hint="Qualquer aparelho conectado através deste link será desconectado na hora. Essa ação não pode ser desfeita."
        confirmText="Revogar link"
        cancelText="Manter link"
      />
    </div>
  );
}
