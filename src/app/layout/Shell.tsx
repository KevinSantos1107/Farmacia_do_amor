import { useState, useEffect, useRef } from 'react';
import { Outlet, useLocation } from 'react-router-dom';
import { cn } from '../../shared/utils/cn';
import { SplashScreen } from '../../features/core/SplashScreen';
import { HamburgerMenu } from '../../features/core/HamburgerMenu';
import { useSiteConfigStore } from '../../store/siteConfigStore';
import { isModuleEnabled } from '../../config/modules';
import { lazy, Suspense } from 'react';
import Home from '../../pages/Home';
import { GlobalModals } from '../../features/modals/GlobalModals';
import { PlayerAuthInit } from '../../features/auth/PlayerAuthInit';
import { AccessDeniedPanel } from '../../features/auth/AccessDeniedPanel';
import { usePlayerIdentityStore } from '../../store/usePlayerIdentityStore';
import { lockBodyScroll } from '../../shared/utils/scrollLock';
import { getCoupleDisplayName } from '../../shared/utils/siteMetadata';

const RetroShell = lazy(() => import('../../features/retrospective-v2/components/RetroShell').then(m => ({ default: m.RetroShell })));
const AudioEngine = lazy(() => import('../../features/player/AudioEngine').then(m => ({ default: m.AudioEngine })));
const ReturnToGameToast = lazy(() => import('../../features/games/sync/components/ReturnToGameToast').then(m => ({ default: m.ReturnToGameToast })));
const SyncPresenceBeacon = lazy(() => import('../../features/games/sync/components/SyncPresenceBeacon').then(m => ({ default: m.SyncPresenceBeacon })));
const SyncInviteToast = lazy(() => import('../../features/games/sync/components/SyncInviteToast').then(m => ({ default: m.SyncInviteToast })));
const WordDuelInviteToast = lazy(() => import('../../features/games/word-duel/WordDuelInviteToast').then(m => ({ default: m.WordDuelInviteToast })));
const ReturnToWordDuelToast = lazy(() => import('../../features/games/word-duel/ReturnToWordDuelToast').then(m => ({ default: m.ReturnToWordDuelToast })));
const UltimateTicTacToeInviteToast = lazy(() => import('../../features/games/ultimate-tic-tac-toe/UltimateTicTacToeInviteToast').then(m => ({ default: m.UltimateTicTacToeInviteToast })));
const ReturnToUltimateTicTacToeToast = lazy(() => import('../../features/games/ultimate-tic-tac-toe/ReturnToUltimateTicTacToeToast').then(m => ({ default: m.ReturnToUltimateTicTacToeToast })));

export function Shell() {
  const [showSplash, setShowSplash] = useState(true);
  const { config } = useSiteConfigStore();
  const tokenStatus = usePlayerIdentityStore((s) => s.tokenStatus);
  const location = useLocation();

  // O site está pronto para renderizar assim que a configuração estiver disponível (do cache ou Firestore)
  const isReady = !!config;
  const requirePrivateAccess = isModuleEnabled(config, 'enablePrivateAccess');
  const isAccessGranted = !requirePrivateAccess || tokenStatus === 'authorized';
  const showAccessDenied = requirePrivateAccess && tokenStatus === 'unauthorized';

  const enableMusic = isModuleEnabled(config, 'enableMusic');
  const enableRetrospective = isModuleEnabled(config, 'enableRetrospective');
  const enableSync = isModuleEnabled(config, 'enableSync');
  const enableWordDuel = isModuleEnabled(config, 'enableWordDuel');
  const enableUltimateTicTacToe = isModuleEnabled(config, 'enableUltimateTicTacToe');

  const title = getCoupleDisplayName(config?.couple);

  // Se o usuário acessou diretamente uma rota de overlay (/quiz, /word-game, /devotional, etc.)
  // como primeira página da sessão (idx === 0), prepara a raiz '/' no histórico.
  // Assim, se o usuário pressionar Voltar no navegador ou notebook, ele voltará para a Home
  // em vez de ser jogado para fora do site (ex: tela inicial do Google).
  const initialPathnameRef = useRef(location.pathname);
  useEffect(() => {
    const isOverlayRoute =
      initialPathnameRef.current !== '/' && !initialPathnameRef.current.startsWith('/admin');
    const isFirstEntry = window.history.state?.idx === 0;

    if (isOverlayRoute && isFirstEntry) {
      const currentPath = window.location.pathname + window.location.search + window.location.hash;
      try {
        window.history.replaceState({ ...window.history.state, idx: 0 }, '', '/');
        window.history.pushState({ ...window.history.state, idx: 1 }, '', currentPath);
      } catch {
        // Ignora em caso de restrição do ambiente
      }
    }
  }, []); // Executa apenas na carga inicial

  // Previne rolagem do body enquanto a splash screen estiver ativa
  useEffect(() => {
    if (showSplash) {
      const unlock = lockBodyScroll();
      return () => {
        unlock();
      };
    }
  }, [showSplash]);

  return (
    <div className="min-h-screen bg-theme-bg text-theme-text transition-colors duration-700 font-sans relative">
      <PlayerAuthInit />

      {/* Se o modo privado está ativo e o token não foi autorizado */}
      {showAccessDenied ? (
        <AccessDeniedPanel />
      ) : (
        <>
          {/* Splash Screen fica sobreposto até terminar sua animação de saída */}
          {showSplash && (
            <SplashScreen
              isReady={isReady && isAccessGranted}
              onComplete={() => setShowSplash(false)}
              title={title}
            />
          )}

          {/* Renderiza o site por baixo apenas quando as configurações e autorização estiverem prontas. */}
          {isReady && isAccessGranted && (
            <div 
              className={cn(
                "flex flex-col min-h-screen",
                showSplash ? "pointer-events-none h-screen overflow-hidden" : ""
              )}
            >
              {enableRetrospective && (
                <Suspense fallback={null}>
                  <RetroShell />
                </Suspense>
              )}
              
              <HamburgerMenu />

              <main className="flex-1">
                <Home />
                <Outlet />
              </main>

              {enableMusic && (
                <Suspense fallback={null}>
                  <AudioEngine />
                </Suspense>
              )}
              <GlobalModals />
              {(enableSync || enableWordDuel || enableUltimateTicTacToe) && (
                <Suspense fallback={null}>
                  {enableSync && (
                    <>
                      <ReturnToGameToast />
                      <SyncPresenceBeacon />
                      <SyncInviteToast />
                    </>
                  )}
                  {enableWordDuel && (
                    <>
                      <WordDuelInviteToast />
                      <ReturnToWordDuelToast />
                    </>
                  )}
                  {enableUltimateTicTacToe && (
                    <>
                      <UltimateTicTacToeInviteToast />
                      <ReturnToUltimateTicTacToeToast />
                    </>
                  )}
                </Suspense>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
