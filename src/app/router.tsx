import { lazy, Suspense } from 'react';
import { createBrowserRouter, Navigate } from 'react-router-dom';
import { Shell } from './layout/Shell';
import { AdminShell } from './layout/AdminShell';
import { ProtectedRoute } from '../features/auth/ProtectedRoute';
import { AuthProvider } from '../features/auth/AuthContext';
import { ModuleGuard } from '../features/modules/ModuleGuard';
import { Spinner } from '../shared/ui/Spinner';

// Lazy load pages
const DevotionalPage = lazy(() => import('../features/devotional/DevotionalPage'));
const QuizPage = lazy(() => import('../features/quiz/QuizPage'));
const WordGamePage = lazy(() => import('../features/games/word/WordGamePage'));
const WordDuelPage = lazy(() => import('../features/games/word-duel/WordDuelPage'));
const UltimateTicTacToePage = lazy(() => import('../features/games/ultimate-tic-tac-toe/UltimateTicTacToePage'));
const SnakePage = lazy(() => import('../features/games/snake/SnakePage'));
const StarMapPage = lazy(() => import('../features/maps/StarMapPage'));
const TimelinePage = lazy(() => import('../features/timeline/TimelinePage'));
const MilestonesPage = lazy(() => import('../features/milestones/MilestonesPage'));
const MemoryGamePage = lazy(() => import('../features/games/memory/MemoryGamePage'));
const SyncPage = lazy(() => import('../features/games/sync/SyncPage'));
const RetrospectivePage = lazy(() => import('../features/retrospective-v2/RetrospectivePage'));
const LoginPage = lazy(() => import('../features/auth/LoginPage'));
const SalesBuilderPage = lazy(() => import('../features/sales-builder/SalesBuilderPage'));

// Lazy load admin pages
const AdminDashboard = lazy(() => import('../pages/admin/AdminDashboard'));
const ConfigPage = lazy(() => import('../pages/admin/ConfigPage'));
const AlbumEditor = lazy(() => import('../pages/admin/AlbumEditor'));
const TimelineEditor = lazy(() => import('../pages/admin/TimelineEditor'));
const PlaylistEditor = lazy(() => import('../pages/admin/PlaylistEditor'));
const RouletteEditor = lazy(() => import('../pages/admin/RouletteEditor'));
const StarMapEditor = lazy(() => import('../pages/admin/StarMapEditor'));
const RetrospectiveEditor = lazy(() => import('../pages/admin/RetrospectiveEditor'));
const SharePage = lazy(() => import('../pages/admin/SharePage'));
const QuizEditor = lazy(() => import('../pages/admin/QuizEditor'));
const TokenEditor = lazy(() => import('../pages/admin/TokenEditor'));
const Unauthorized = lazy(() => import('../pages/admin/Unauthorized'));

const SuspenseWrapper = ({ children }: { children: React.ReactNode }) => (
  <Suspense
    fallback={
      <div className="flex h-full items-center justify-center p-8">
        <Spinner size="lg" />
      </div>
    }
  >
    {children}
  </Suspense>
);

export const router = createBrowserRouter([
  {
    path: '/criar',
    element: (
      <SuspenseWrapper>
        <SalesBuilderPage />
      </SuspenseWrapper>
    ),
  },
  {
    path: '/vendas',
    element: <Navigate to="/criar" replace />,
  },
  {
    path: '/montar',
    element: <Navigate to="/criar" replace />,
  },
  {
    path: '/',
    element: <Shell />,
    children: [
      {
        index: true,
        element: null,
      },
      {
        path: 'devotional',
        element: (
          <ModuleGuard module="enableDevotional">
            <SuspenseWrapper>
              <DevotionalPage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'quiz',
        element: (
          <ModuleGuard module="enableQuiz">
            <SuspenseWrapper>
              <QuizPage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'couple-quiz',
        element: <Navigate to="/quiz" replace />,
      },
      {
        path: 'word-game',
        element: (
          <ModuleGuard module="enableWordGame">
            <SuspenseWrapper>
              <WordGamePage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'palavras',
        element: <Navigate to="/word-game" replace />,
      },
      {
        path: 'word-duel',
        element: (
          <ModuleGuard module="enableWordDuel">
            <SuspenseWrapper>
              <WordDuelPage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'duelo',
        element: <Navigate to="/word-duel" replace />,
      },
      {
        path: 'ultimate-tic-tac-toe',
        element: (
          <ModuleGuard module="enableUltimateTicTacToe">
            <SuspenseWrapper>
              <UltimateTicTacToePage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'velha-suprema',
        element: <Navigate to="/ultimate-tic-tac-toe" replace />,
      },
      {
        path: 'jogo-da-velha',
        element: <Navigate to="/ultimate-tic-tac-toe" replace />,
      },
      {
        path: 'snake',
        element: (
          <ModuleGuard module="enableSnake">
            <SuspenseWrapper>
              <SnakePage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'cobrinha',
        element: <Navigate to="/snake" replace />,
      },
      {
        path: 'star-map',
        element: (
          <ModuleGuard module="enableStarMap">
            <SuspenseWrapper>
              <StarMapPage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'starmap',
        element: <Navigate to="/star-map" replace />,
      },
      {
        path: 'mapa-estelar',
        element: <Navigate to="/star-map" replace />,
      },
      {
        path: 'timeline',
        element: (
          <ModuleGuard module="enableTimeline">
            <SuspenseWrapper>
              <TimelinePage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'historia',
        element: <Navigate to="/timeline" replace />,
      },
      {
        path: 'nossa-historia',
        element: <Navigate to="/timeline" replace />,
      },
      {
        path: 'universe',
        element: (
          <ModuleGuard module="enableMilestones">
            <SuspenseWrapper>
              <MilestonesPage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'marcos',
        element: <Navigate to="/universe" replace />,
      },
      {
        path: 'universo',
        element: <Navigate to="/universe" replace />,
      },
      {
        path: 'memory-game',
        element: (
          <ModuleGuard module="enableMemoryGame">
            <SuspenseWrapper>
              <MemoryGamePage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'memoria',
        element: <Navigate to="/memory-game" replace />,
      },
      {
        path: 'sync',
        element: (
          <ModuleGuard module="enableSync">
            <SuspenseWrapper>
              <SyncPage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'sincronia',
        element: <Navigate to="/sync" replace />,
      },
      {
        path: 'retrospective',
        element: (
          <ModuleGuard module="enableRetrospective">
            <SuspenseWrapper>
              <RetrospectivePage />
            </SuspenseWrapper>
          </ModuleGuard>
        ),
      },
      {
        path: 'retrospectiva',
        element: <Navigate to="/retrospective" replace />,
      },
      {
        path: '*',
        element: <Navigate to="/" replace />,
      },
    ],
  },
  {
    path: '/admin/login',
    element: (
      <AuthProvider>
        <SuspenseWrapper>
          <LoginPage />
        </SuspenseWrapper>
      </AuthProvider>
    ),
  },
  {
    path: '/admin',
    element: (
      <AuthProvider>
        <ProtectedRoute>
          <AdminShell />
        </ProtectedRoute>
      </AuthProvider>
    ),
    children: [
      {
        index: true,
        element: (
          <SuspenseWrapper>
            <AdminDashboard />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'config',
        element: (
          <SuspenseWrapper>
            <ConfigPage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'album',
        element: (
          <SuspenseWrapper>
            <AlbumEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'timeline',
        element: (
          <SuspenseWrapper>
            <TimelineEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'playlist',
        element: (
          <SuspenseWrapper>
            <PlaylistEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'roulette',
        element: (
          <SuspenseWrapper>
            <RouletteEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'starmap',
        element: (
          <SuspenseWrapper>
            <StarMapEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'retrospective',
        element: (
          <SuspenseWrapper>
            <RetrospectiveEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'share',
        element: (
          <SuspenseWrapper>
            <SharePage />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'quiz',
        element: (
          <SuspenseWrapper>
            <QuizEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'tokens',
        element: (
          <SuspenseWrapper>
            <TokenEditor />
          </SuspenseWrapper>
        ),
      },
      {
        path: 'unauthorized',
        element: (
          <SuspenseWrapper>
            <Unauthorized />
          </SuspenseWrapper>
        ),
      },
    ],
  },
]);
