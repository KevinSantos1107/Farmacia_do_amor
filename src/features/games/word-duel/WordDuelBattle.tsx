import { useState, useCallback, useEffect, useRef, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { Swords, Eye, User, Sparkles } from 'lucide-react';
import { WordGrid } from '../word/WordGrid';
import { WordKeyboard } from '../word/WordKeyboard';
import { WordGameStyles } from '../word/WordGameStyles';
import { normalizeWord, buildGridRows, getKeyboardStates } from '../word/wordLogic';
import { DailyScorePill } from './DailyScorePill';
import type { LetterCell } from '../word/types';

interface WordDuelBattleProps {
  myPlayerId?: string;
  currentTurn?: string;
  myDisplayName?: string;
  partnerDisplayName: string;
  myGuesses: LetterCell[][];
  partnerGuesses: LetterCell[][];
  partnerDraft?: { text: string; cursor: number };
  isMyTurn: boolean;
  isRoundOver?: boolean;
  dailyScore?: {
    myWins: number;
    partnerWins: number;
  };
  isValidWord: (w: string) => boolean;
  onMakeGuess: (w: string) => Promise<{
    success: boolean;
    error?: string;
    states?: ('correct' | 'present' | 'absent')[];
    row?: LetterCell[];
    isWin?: boolean;
  }>;
  onDraftChange?: (text: string, cursor: number) => void;
  isSubmitting: boolean;
  errorMsg: string | null;
}

const FLIP_STAGGER_MS = 180;
const FLIP_MIDPOINT_MS = 250;
const FLIP_TOTAL_MS = 4 * FLIP_STAGGER_MS + 500 + 80; // 1300ms (idêntico ao modo solo)

export function WordDuelBattle({
  myPlayerId,
  currentTurn,
  myDisplayName = 'Você',
  partnerDisplayName,
  myGuesses,
  partnerGuesses,
  partnerDraft,
  isMyTurn,
  isRoundOver = false,
  dailyScore,
  isValidWord,
  onMakeGuess,
  onDraftChange,
  isSubmitting,
  errorMsg,
}: WordDuelBattleProps) {
  const [currentInput, setCurrentInput] = useState('');
  const [cursorPos, setCursorPos] = useState(0);
  const [shake, setShake] = useState(false);
  const [toast, setToast] = useState('');

  // Submissão otimista & revelação direta (sem esperar segundo roundtrip do Firestore)
  const [pendingGuess, setPendingGuess] = useState<{ rowIdx: number; word: string } | null>(null);
  const [localRevealed, setLocalRevealed] = useState<{
    rowIdx: number;
    row: LetterCell[];
    isWin: boolean;
  } | null>(null);

  // Animações para o jogador atual
  const [revealingRow, setRevealingRow] = useState(-1);
  const [revealProgress, setRevealProgress] = useState(-1);
  const [bounceRow, setBounceRow] = useState(-1);
  const [lastTypedIdx, setLastTypedIdx] = useState(-1);
  const isSubmittingRef = useRef(false);
  const [isSubmittingLocal, setIsSubmittingLocal] = useState(false);
  const animatedCountRef = useRef(myGuesses.length);
  const revealTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Animações para o espectador (assistindo o parceiro jogar ao vivo)
  const [partnerRevealingRow, setPartnerRevealingRow] = useState(-1);
  const [partnerRevealProgress, setPartnerRevealProgress] = useState(-1);
  const [partnerBounceRow, setPartnerBounceRow] = useState(-1);
  const prevPartnerGuessesCount = useRef(partnerGuesses.length);
  const partnerRevealTimersRef = useRef<ReturnType<typeof setTimeout>[]>([]);

  // Debounce do liveDraft para evitar enxurrada de writes e contenção na transação do Enter
  const draftDebounceRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  // Containers de scroll para manter linhas além da 6ª sempre visíveis sem pulos
  const myDesktopScrollRef = useRef<HTMLDivElement | null>(null);
  const partnerDesktopScrollRef = useRef<HTMLDivElement | null>(null);
  const mobileScrollRef = useRef<HTMLDivElement | null>(null);

  // Aba selecionada no mobile: 'my' ou 'partner'
  const [activeTab, setActiveTab] = useState<'my' | 'partner'>('my');
  const activeTabRef = useRef<'my' | 'partner'>('my');

  // Banner de transição de turno (usado no mobile para alternar entre minha tela e espectador)
  const [turnBanner, setTurnBanner] = useState<{
    title: string;
    subtitle: string;
    targetTab: 'my' | 'partner';
  } | null>(null);

  const prevTurnRef = useRef<string | null>(null);
  const turnTransitionTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const bannerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const myGuessesRef = useRef(myGuesses);
  myGuessesRef.current = myGuesses;
  const partnerGuessesRef = useRef(partnerGuesses);
  partnerGuessesRef.current = partnerGuesses;

  const clearMyRevealTimers = useCallback(() => {
    for (const t of revealTimersRef.current) clearTimeout(t);
    revealTimersRef.current = [];
  }, []);

  const clearPartnerRevealTimers = useCallback(() => {
    for (const t of partnerRevealTimersRef.current) clearTimeout(t);
    partnerRevealTimersRef.current = [];
  }, []);

  const cancelDraftSync = useCallback(() => {
    if (draftDebounceRef.current) {
      clearTimeout(draftDebounceRef.current);
      draftDebounceRef.current = null;
    }
  }, []);

  const scheduleDraftSync = useCallback(
    (text: string, cursor: number) => {
      if (!onDraftChange) return;
      cancelDraftSync();
      draftDebounceRef.current = setTimeout(() => {
        draftDebounceRef.current = null;
        onDraftChange(text, cursor);
      }, 140);
    },
    [onDraftChange, cancelDraftSync]
  );

  useEffect(() => {
    return () => {
      cancelDraftSync();
      clearMyRevealTimers();
      clearPartnerRevealTimers();
    };
  }, [cancelDraftSync, clearMyRevealTimers, clearPartnerRevealTimers]);

  const startMyFlipAnimation = useCallback(
    (rowIdx: number, isWin: boolean) => {
      clearMyRevealTimers();
      setRevealingRow(rowIdx);
      setRevealProgress(0);

      for (let i = 0; i < 5; i++) {
        const stepTimer = setTimeout(() => {
          setRevealProgress(i + 1);
        }, i * FLIP_STAGGER_MS + FLIP_MIDPOINT_MS);
        revealTimersRef.current.push(stepTimer);
      }

      const finishTimer = setTimeout(() => {
        setRevealingRow(-1);
        setRevealProgress(-1);
        isSubmittingRef.current = false;
        setIsSubmittingLocal(false);
        if (isWin) {
          setBounceRow(rowIdx);
        }
      }, FLIP_TOTAL_MS);
      revealTimersRef.current.push(finishTimer);
    },
    [clearMyRevealTimers]
  );

  // Limpa localRevealed assim que o snapshot do Firestore alcançar a mesma linha
  useEffect(() => {
    if (localRevealed && myGuesses.length > localRevealed.rowIdx) {
      setLocalRevealed(null);
    }
  }, [myGuesses.length, localRevealed]);

  // Safety net: se myGuesses for zerado (reset da rodada), limpa qualquer estado preso
  useEffect(() => {
    if (myGuesses.length === 0) {
      clearMyRevealTimers();
      cancelDraftSync();
      setPendingGuess(null);
      setLocalRevealed(null);
      setRevealingRow(-1);
      setRevealProgress(-1);
      setBounceRow(-1);
      setCurrentInput('');
      setCursorPos(0);
      isSubmittingRef.current = false;
      setIsSubmittingLocal(false);
      animatedCountRef.current = 0;
    }
  }, [myGuesses.length, clearMyRevealTimers, cancelDraftSync]);

  useEffect(() => {
    if (partnerGuesses.length === 0) {
      clearPartnerRevealTimers();
      setPartnerRevealingRow(-1);
      setPartnerRevealProgress(-1);
      setPartnerBounceRow(-1);
      prevPartnerGuessesCount.current = 0;
    }
  }, [partnerGuesses.length, clearPartnerRevealTimers]);

  // Fallback / sincronização caso o Firestore entregue um palpite antes da resposta HTTP (ou ao reconectar)
  useEffect(() => {
    if (myGuesses.length > animatedCountRef.current) {
      const newRowIdx = myGuesses.length - 1;
      const latestGuess = myGuessesRef.current[newRowIdx];
      const isWin = !!(latestGuess && latestGuess.every((c) => c.state === 'correct'));

      animatedCountRef.current = myGuesses.length;
      setPendingGuess(null);
      setCurrentInput('');
      setCursorPos(0);
      setLastTypedIdx(-1);

      startMyFlipAnimation(newRowIdx, isWin);
    }
  }, [myGuesses.length, startMyFlipAnimation]);

  // ── Animação de revelação das tentativas do parceiro (Espectador) ──────────
  useEffect(() => {
    if (partnerGuesses.length > prevPartnerGuessesCount.current) {
      const newRowIdx = partnerGuesses.length - 1;
      const latestGuess = partnerGuessesRef.current[newRowIdx];
      const isWin = !!(latestGuess && latestGuess.every((c) => c.state === 'correct'));

      prevPartnerGuessesCount.current = partnerGuesses.length;
      clearPartnerRevealTimers();

      setPartnerRevealingRow(newRowIdx);
      setPartnerRevealProgress(0);

      for (let i = 0; i < 5; i++) {
        const stepTimer = setTimeout(() => {
          setPartnerRevealProgress(i + 1);
        }, i * FLIP_STAGGER_MS + FLIP_MIDPOINT_MS);
        partnerRevealTimersRef.current.push(stepTimer);
      }

      const finishTimer = setTimeout(() => {
        setPartnerRevealingRow(-1);
        setPartnerRevealProgress(-1);
        if (isWin) {
          setPartnerBounceRow(newRowIdx);
        }
      }, FLIP_TOTAL_MS);
      partnerRevealTimersRef.current.push(finishTimer);
    } else {
      prevPartnerGuessesCount.current = partnerGuesses.length;
    }
  }, [partnerGuesses.length, clearPartnerRevealTimers]);

  // ── Transição suave de turno no mobile/tablet (desabilitada em round_over e desktop) ──
  useEffect(() => {
    if (isRoundOver) {
      if (turnTransitionTimerRef.current) clearTimeout(turnTransitionTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
      setTurnBanner(null);
      return;
    }

    const activeTurn = currentTurn || (isMyTurn ? (myPlayerId ?? 'me') : 'partner');

    if (prevTurnRef.current === null) {
      prevTurnRef.current = activeTurn;
      const initialTab = isMyTurn ? 'my' : 'partner';
      activeTabRef.current = initialTab;
      setActiveTab(initialTab);
      return;
    }

    if (prevTurnRef.current !== activeTurn && activeTurn) {
      prevTurnRef.current = activeTurn;

      if (turnTransitionTimerRef.current) clearTimeout(turnTransitionTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);

      const hasPreviousGuesses =
        (myGuessesRef.current?.length || 0) > 0 || (partnerGuessesRef.current?.length || 0) > 0;
      const turnChangeDelay = hasPreviousGuesses ? 1650 : 0;

      turnTransitionTimerRef.current = setTimeout(() => {
        // No desktop (>= 1024px) os dois tabuleiros já ficam lado a lado — não precisa de banner nem troca de aba
        const isMobileViewport = typeof window !== 'undefined' && window.innerWidth < 1024;
        if (!isMobileViewport) return;

        const currentTab = activeTabRef.current;
        if (isMyTurn && currentTab !== 'my') {
          setTurnBanner({
            title: 'Sua Vez!',
            subtitle: `Hora de tentar decifrar a palavra de ${partnerDisplayName}`,
            targetTab: 'my',
          });
          bannerTimerRef.current = setTimeout(() => {
            activeTabRef.current = 'my';
            setActiveTab('my');
            setTurnBanner(null);
          }, 1200);
        } else if (!isMyTurn && currentTab !== 'partner') {
          setTurnBanner({
            title: `Turno de ${partnerDisplayName}`,
            subtitle: 'Acompanhe as tentativas em tempo real',
            targetTab: 'partner',
          });
          bannerTimerRef.current = setTimeout(() => {
            activeTabRef.current = 'partner';
            setActiveTab('partner');
            setTurnBanner(null);
          }, 1200);
        }
      }, turnChangeDelay);
    }

    return () => {
      if (turnTransitionTimerRef.current) clearTimeout(turnTransitionTimerRef.current);
      if (bannerTimerRef.current) clearTimeout(bannerTimerRef.current);
    };
  }, [currentTurn, isMyTurn, isRoundOver, myPlayerId, partnerDisplayName]);

  const handleTabClick = (tab: 'my' | 'partner') => {
    if (bannerTimerRef.current) {
      clearTimeout(bannerTimerRef.current);
      bannerTimerRef.current = null;
    }
    setTurnBanner(null);
    activeTabRef.current = tab;
    setActiveTab(tab);
  };

  const showToast = (msg: string) => {
    setToast(msg);
    setTimeout(() => setToast(''), 2200);
  };

  const isMyPending = pendingGuess !== null;
  const isMyRevealing = revealingRow >= 0;
  const isMyInputBlocked =
    !isMyTurn || isRoundOver || isSubmitting || isSubmittingRef.current || isSubmittingLocal || isMyPending || isMyRevealing;

  const handleKey = useCallback(
    async (key: string) => {
      if (
        !isMyTurn ||
        isRoundOver ||
        isSubmitting ||
        isSubmittingRef.current ||
        isSubmittingLocal ||
        pendingGuess !== null ||
        revealingRow >= 0
      ) {
        return;
      }

      const chars = currentInput.split('');
      while (chars.length < 5) chars.push(' ');

      // ── BACKSPACE ──────────────────────────────────────────────────────────
      if (key === '⌫' || key === 'BACKSPACE') {
        let newStr = '';
        let newCur = cursorPos;
        if (cursorPos < 5 && chars[cursorPos] !== ' ') {
          chars[cursorPos] = ' ';
          newStr = chars.join('').replace(/ +$/, '');
          setCurrentInput(newStr);
          setLastTypedIdx(-1);
        } else if (cursorPos > 0) {
          const prev = cursorPos - 1;
          chars[prev] = ' ';
          newStr = chars.join('').replace(/ +$/, '');
          newCur = prev;
          setCurrentInput(newStr);
          setCursorPos(prev);
          setLastTypedIdx(-1);
        }
        scheduleDraftSync(newStr, newCur);
        return;
      }

      // ── ENTER ──────────────────────────────────────────────────────────────
      if (key === 'ENTER') {
        const fullWord = chars.join('');
        if (fullWord.includes(' ')) {
          showToast('Preencha as 5 letras!');
          setShake(true);
          setTimeout(() => setShake(false), 500);
          return;
        }

        const normalized = normalizeWord(fullWord);
        if (!isValidWord(normalized)) {
          showToast('Palavra inválida');
          setShake(true);
          setTimeout(() => setShake(false), 500);
          return;
        }

        // Cancela qualquer rascunho pendente para não competir com a transação do servidor
        cancelDraftSync();

        // Trava síncrona + feedback imediato em 0ms na própria linha
        isSubmittingRef.current = true;
        setIsSubmittingLocal(true);

        const targetRowIdx = myGuessesRef.current.length;
        setPendingGuess({ rowIdx: targetRowIdx, word: normalized });
        setCurrentInput('');
        setCursorPos(0);
        setLastTypedIdx(-1);

        const res = await onMakeGuess(normalized);
        if (!res.success) {
          setPendingGuess(null);
          isSubmittingRef.current = false;
          setIsSubmittingLocal(false);
          setCurrentInput(normalized);
          setCursorPos(4);
          showToast(res.error || 'Erro ao enviar palpite');
          setShake(true);
          setTimeout(() => setShake(false), 500);
          return;
        }

        // Se o onSnapshot já disparou a animação desta linha antes do HTTP retornar, não duplica
        if (animatedCountRef.current >= targetRowIdx + 1) {
          return;
        }

        if (res.row && res.row.length === 5) {
          animatedCountRef.current = targetRowIdx + 1;
          setPendingGuess(null);
          setLocalRevealed({
            rowIdx: targetRowIdx,
            row: res.row,
            isWin: !!res.isWin,
          });
          startMyFlipAnimation(targetRowIdx, !!res.isWin);
        }
        return;
      }

      // ── LETRA NORMAL ───────────────────────────────────────────────────────
      const letter = normalizeWord(key);
      if (letter.length === 1 && letter >= 'A' && letter <= 'Z') {
        chars[cursorPos] = letter;
        const newStr = chars.join('');
        const newCur = cursorPos < 4 ? cursorPos + 1 : cursorPos;
        setCurrentInput(newStr);
        setLastTypedIdx(cursorPos);
        setCursorPos(newCur);
        scheduleDraftSync(newStr, newCur);
      }
    },
    [
      isMyTurn,
      isRoundOver,
      isSubmitting,
      isSubmittingLocal,
      pendingGuess,
      revealingRow,
      currentInput,
      cursorPos,
      isValidWord,
      onMakeGuess,
      scheduleDraftSync,
      cancelDraftSync,
      startMyFlipAnimation,
    ]
  );

  // Escuta teclado físico do computador (inclui acentos/Ç do teclado BR)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey) return;
      if (activeTab !== 'my' && typeof window !== 'undefined' && window.innerWidth < 1024) return;
      if (isMyInputBlocked) return;
      if (e.key === 'Backspace') {
        e.preventDefault();
        handleKey('⌫');
      } else if (e.key === 'Enter') {
        e.preventDefault();
        handleKey('ENTER');
      } else {
        const letter = e.key.toUpperCase();
        if (/^[A-ZÁÉÍÓÚÀÂÊÎÔÛÃÕÇ]$/.test(letter)) {
          e.preventDefault();
          handleKey(letter);
        }
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [handleKey, activeTab, isMyInputBlocked]);

  // Junta palpites confirmados + linha otimista pendente + linha recém-revelada via HTTP
  const displayMyGuesses: LetterCell[][] = useMemo(() => {
    const list = [...myGuesses];
    if (localRevealed && localRevealed.rowIdx >= list.length) {
      list[localRevealed.rowIdx] = localRevealed.row;
    }
    if (pendingGuess && pendingGuess.rowIdx >= list.length) {
      list[pendingGuess.rowIdx] = pendingGuess.word.split('').map((letter) => ({
        letter,
        state: 'typed' as const,
      }));
    }
    return list;
  }, [myGuesses, localRevealed, pendingGuess]);

  const isPartnerRevealing = partnerRevealingRow >= 0;

  const isMyWinning = displayMyGuesses.some(
    (row) => row.length === 5 && row.every((c) => c.state === 'correct')
  );
  const isPartnerWinning = partnerGuesses.some(
    (row) => row.length === 5 && row.every((c) => c.state === 'correct')
  );

  // Mantém mínimo de 6 linhas fixas (como no modo solo) para ZERO pulo vertical durante o reveal
  const myMaxAttempts = Math.max(
    6,
    displayMyGuesses.length + (isMyWinning || isMyPending || isMyRevealing ? 0 : 1)
  );
  const partnerMaxAttempts = Math.max(
    6,
    partnerGuesses.length + (isPartnerWinning || isPartnerRevealing ? 0 : 1)
  );

  const myRows = buildGridRows(
    displayMyGuesses,
    isMyPending || isMyRevealing || isMyWinning ? 'ANIMATING' : currentInput,
    isMyPending || isMyRevealing || isMyWinning ? -1 : cursorPos,
    5,
    isMyWinning,
    myMaxAttempts
  );

  const partnerInputDraft =
    !isMyTurn && !isRoundOver && !isPartnerRevealing && !isPartnerWinning
      ? partnerDraft?.text || ''
      : '';
  const partnerCursorDraft =
    !isMyTurn && !isRoundOver && !isPartnerRevealing && !isPartnerWinning
      ? partnerDraft?.cursor ?? -1
      : -1;

  const partnerRows = buildGridRows(
    partnerGuesses,
    isPartnerRevealing || isPartnerWinning ? 'ANIMATING' : partnerInputDraft,
    isPartnerRevealing || isPartnerWinning ? -1 : partnerCursorDraft,
    5,
    isPartnerWinning,
    partnerMaxAttempts
  );

  // Rola suavemente quando ultrapassar 6 linhas
  useEffect(() => {
    if (myRows.length > 6) {
      myDesktopScrollRef.current?.scrollTo({
        top: myDesktopScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
      if (activeTab === 'my') {
        mobileScrollRef.current?.scrollTo({
          top: mobileScrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    }
  }, [myRows.length, activeTab]);

  useEffect(() => {
    if (partnerRows.length > 6) {
      partnerDesktopScrollRef.current?.scrollTo({
        top: partnerDesktopScrollRef.current.scrollHeight,
        behavior: 'smooth',
      });
      if (activeTab === 'partner') {
        mobileScrollRef.current?.scrollTo({
          top: mobileScrollRef.current.scrollHeight,
          behavior: 'smooth',
        });
      }
    }
  }, [partnerRows.length, activeTab]);

  const keyStates = getKeyboardStates(displayMyGuesses, revealingRow, revealProgress);

  // Só atenua o teclado visualmente quando realmente for a vez do parceiro (evita flash ao apertar Enter)
  const isKeyboardVisuallyDisabled = !isMyTurn && !isMyPending && !isMyRevealing;

  return (
    <div className="relative flex flex-col items-center justify-between w-full flex-1 max-w-sm sm:max-w-md md:max-w-xl lg:max-w-5xl mx-auto py-1 px-1 sm:px-3">
      <WordGameStyles />

      {/* Overlay de Transição de Turno no mobile */}
      <AnimatePresence>
        {turnBanner && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => handleTabClick(turnBanner.targetTab)}
            className="absolute inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm p-4 cursor-pointer"
          >
            <motion.div
              initial={{ scale: 0.88, y: 12 }}
              animate={{ scale: 1, y: 0 }}
              exit={{ scale: 0.92, y: -8 }}
              className="bg-neutral-900 border border-amber-500/40 rounded-3xl p-6 sm:p-8 text-center shadow-2xl flex flex-col items-center gap-3 max-w-sm"
            >
              <div className="w-14 h-14 rounded-full bg-amber-500/15 border border-amber-500/30 flex items-center justify-center mb-1">
                <Swords className="w-7 h-7 text-amber-400 animate-pulse" />
              </div>
              <h3 className="text-2xl sm:text-3xl font-bold text-white tracking-wide">
                {turnBanner.title}
              </h3>
              <p className="text-xs sm:text-sm text-neutral-300">{turnBanner.subtitle}</p>
              <span className="text-[11px] text-amber-400/80 mt-2 font-medium">
                Toque para continuar
              </span>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Indicador de Turno Superior + Placar Minimalista */}
      <div className="w-full mb-2 sm:mb-3 flex flex-col gap-2">
        {dailyScore && (
          <div className="flex justify-center">
            <DailyScorePill
              myName={myDisplayName}
              partnerName={partnerDisplayName}
              myWins={dailyScore.myWins}
              partnerWins={dailyScore.partnerWins}
            />
          </div>
        )}

        {/* Seletor de visualização visível apenas em telas menores (< 1024px) */}
        <div className="grid grid-cols-2 p-1 bg-black/40 border border-white/10 rounded-2xl lg:hidden">
          <button
            onClick={() => handleTabClick('my')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'my'
                ? 'bg-amber-500 text-neutral-950 shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <User className="w-3.5 h-3.5" />
            Minha Tela {isMyTurn && <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />}
          </button>
          <button
            onClick={() => handleTabClick('partner')}
            className={`flex items-center justify-center gap-2 py-2.5 rounded-xl text-xs sm:text-sm font-bold transition-all cursor-pointer ${
              activeTab === 'partner'
                ? 'bg-indigo-500 text-white shadow-md'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Eye className="w-3.5 h-3.5" />
            Ver {partnerDisplayName}{' '}
            {!isMyTurn && !isRoundOver && (
              <span className="text-[10px] text-amber-300 font-normal animate-pulse">(jogando)</span>
            )}
          </button>
        </div>

        {/* Indicador de Turno */}
        <div
          className={`flex items-center justify-between px-4 py-2 rounded-2xl border text-xs sm:text-sm font-semibold transition-all ${
            isMyTurn
              ? 'bg-amber-500/15 border-amber-500/40 text-amber-300 shadow-[0_0_15px_rgba(245,158,11,0.15)]'
              : 'bg-white/5 border-white/10 text-neutral-400'
          }`}
        >
          <div className="flex items-center gap-2">
            <Swords
              className={`w-4 h-4 sm:w-5 sm:h-5 ${isMyTurn ? 'text-amber-400 animate-pulse' : 'text-neutral-500'}`}
            />
            <span>
              {isRoundOver
                ? 'Rodada encerrada!'
                : isMyTurn
                  ? 'Sua vez de jogar!'
                  : `Vez de ${partnerDisplayName} jogar...`}
            </span>
          </div>
          <span className="text-[11px] sm:text-xs text-neutral-400 font-medium tabular-nums">
            {displayMyGuesses.length} × {partnerGuesses.length} palpites
          </span>
        </div>
      </div>

      {/* Mensagem Toast */}
      {toast && (
        <motion.div
          initial={{ opacity: 0, y: -8 }}
          animate={{ opacity: 1, y: 0 }}
          className="mb-2 px-4 py-1.5 bg-rose-500 text-white text-xs sm:text-sm font-semibold rounded-full shadow-lg"
        >
          {toast}
        </motion.div>
      )}

      {errorMsg && (
        <div className="mb-2 text-rose-400 text-xs sm:text-sm font-medium bg-rose-500/10 border border-rose-500/20 px-4 py-2 rounded-xl">
          {errorMsg}
        </div>
      )}

      {/* ── MODO DESKTOP (>= 1024px): ARENA 2 COLUNAS LADO A LADO + TECLADO CENTRALIZADO ─── */}
      <div className="hidden lg:flex lg:flex-col lg:items-center lg:w-full lg:flex-1 lg:justify-between">
        <div className="grid grid-cols-2 gap-6 w-full max-w-4xl items-start my-auto">
          {/* Coluna 1: Minha Tela */}
          <div className="flex flex-col items-center bg-white/[0.02] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <div className="text-xs uppercase tracking-wider font-semibold text-neutral-300 mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400"></span>
              Seu Tabuleiro (Adivinhando palavra de {partnerDisplayName})
            </div>
            <div
              ref={myDesktopScrollRef}
              className="w-full flex justify-center max-h-[42vh] overflow-y-auto no-scrollbar py-2"
            >
              <WordGrid
                rows={myRows}
                guesses={displayMyGuesses}
                revealingRow={revealingRow}
                revealProgress={revealProgress}
                pendingRow={pendingGuess?.rowIdx ?? -1}
                bounceRow={bounceRow}
                lastTypedIdx={lastTypedIdx}
                shake={shake}
                gameOver={isRoundOver}
                onTileClick={(idx) => {
                  if (!isMyInputBlocked) setCursorPos(idx);
                }}
              />
            </div>
          </div>

          {/* Coluna 2: Tela do Adversário (Ao Vivo) */}
          <div className="flex flex-col items-center bg-white/[0.02] border border-white/10 rounded-3xl p-5 shadow-2xl">
            <div className="text-xs uppercase tracking-wider font-semibold text-neutral-300 mb-3 flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-indigo-400 animate-pulse"></span>
              Tabuleiro de {partnerDisplayName} (Ao Vivo)
            </div>
            <div
              ref={partnerDesktopScrollRef}
              className="w-full flex justify-center max-h-[42vh] overflow-y-auto no-scrollbar py-2"
            >
              <WordGrid
                rows={partnerRows}
                guesses={partnerGuesses}
                revealingRow={partnerRevealingRow}
                revealProgress={partnerRevealProgress}
                bounceRow={partnerBounceRow}
                lastTypedIdx={-1}
                shake={false}
                gameOver={isRoundOver}
                onTileClick={() => {}}
              />
            </div>
            <div className="w-full mt-3 text-center min-h-[30px] flex items-center justify-center">
              {!isMyTurn && !isRoundOver && partnerInputDraft ? (
                <span className="text-xs text-amber-300 font-medium italic flex items-center gap-1.5 animate-pulse">
                  <Sparkles className="w-3.5 h-3.5" /> {partnerDisplayName} está digitando ao vivo...
                </span>
              ) : !isMyTurn && !isRoundOver ? (
                <span className="text-xs text-neutral-400">
                  Aguardando jogada de {partnerDisplayName}...
                </span>
              ) : isRoundOver ? (
                <span className="text-xs text-emerald-400 font-medium">Partida finalizada!</span>
              ) : (
                <span className="text-xs text-neutral-500">Sua vez de jogar!</span>
              )}
            </div>
          </div>
        </div>

        {/* Teclado Desktop Centralizado */}
        <div className="w-full max-w-lg mt-auto pt-3">
          <WordKeyboard
            onKey={handleKey}
            keyStates={keyStates}
            disabled={isKeyboardVisuallyDisabled}
          />
        </div>
      </div>

      {/* ── MODO MOBILE / TABLET (< 1024px): 1 COLUNA COM ABAS ──────────────────────────────── */}
      <div className="flex lg:hidden flex-col items-center w-full flex-1 justify-between">
        <div
          ref={mobileScrollRef}
          className="w-full flex flex-col gap-4 my-auto overflow-y-auto max-h-[48vh] sm:max-h-[52vh] px-1 no-scrollbar"
        >
          {activeTab === 'my' ? (
            <div className="flex flex-col items-center">
              <div className="text-xs uppercase tracking-wider font-semibold text-neutral-400 mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-400"></span>
                Descobrindo a palavra de {partnerDisplayName}
              </div>
              <WordGrid
                rows={myRows}
                guesses={displayMyGuesses}
                revealingRow={revealingRow}
                revealProgress={revealProgress}
                pendingRow={pendingGuess?.rowIdx ?? -1}
                bounceRow={bounceRow}
                lastTypedIdx={lastTypedIdx}
                shake={shake}
                gameOver={isRoundOver}
                onTileClick={(idx) => {
                  if (!isMyInputBlocked) setCursorPos(idx);
                }}
              />
            </div>
          ) : (
            <div className="flex flex-col items-center">
              <div className="text-xs uppercase tracking-wider font-semibold text-neutral-400 mb-1.5 flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-indigo-400 animate-pulse"></span>
                Assistindo {partnerDisplayName} tentando achar sua palavra
              </div>
              <WordGrid
                rows={partnerRows}
                guesses={partnerGuesses}
                revealingRow={partnerRevealingRow}
                revealProgress={partnerRevealProgress}
                bounceRow={partnerBounceRow}
                lastTypedIdx={-1}
                shake={false}
                gameOver={isRoundOver}
                onTileClick={() => {}}
              />
              {!isMyTurn && !isRoundOver && partnerInputDraft && (
                <span className="text-[11px] text-amber-300/80 mt-2 italic flex items-center gap-1">
                  <Sparkles className="w-3 h-3" /> Digitando ao vivo...
                </span>
              )}
            </div>
          )}
        </div>

        {/* Teclado (ativo apenas na minha tela e no meu turno) */}
        <div className="w-full mt-auto pt-2">
          <WordKeyboard
            onKey={handleKey}
            keyStates={keyStates}
            disabled={isKeyboardVisuallyDisabled || activeTab !== 'my'}
          />
        </div>
      </div>
    </div>
  );
}
