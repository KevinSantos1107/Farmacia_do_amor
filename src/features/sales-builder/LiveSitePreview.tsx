import { useEffect, useMemo, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Heart,
  Lock,
  Music,
  Images,
  Clock,
  Sparkles,
  Stars,
  PlayCircle,
  BookOpen,
  Dices,
  Gamepad2,
  Swords,
  Layers,
  Worm,
  Grid3X3,
  MessageCircleHeart,
  Smartphone,
  Monitor,
  Play,
  SkipForward,
  RefreshCw,
} from 'lucide-react';
import {
  COVER_PRESETS,
  buildAcrosticSample,
  countActiveModules,
  getThemePreset,
  isGameEnabled,
  slugifySiteId,
  type SalesDraft,
} from './builderTypes';
import { MODULE_REGISTRY } from '../../config/modules';

interface LiveSitePreviewProps {
  draft: SalesDraft;
  activeStep: number;
  device: 'mobile' | 'desktop';
  onDeviceChange: (device: 'mobile' | 'desktop') => void;
}

function getTimeDiff(startDateStr: string) {
  const safe = startDateStr ? new Date(`${startDateStr}T00:00:00`) : new Date('2024-06-12T00:00:00');
  const startMs = Number.isNaN(safe.getTime()) ? Date.now() : safe.getTime();
  const diffMs = Math.max(0, Date.now() - startMs);
  const totalSec = Math.floor(diffMs / 1000);
  const days = Math.floor(totalSec / 86400);
  const hours = Math.floor((totalSec % 86400) / 3600);
  const minutes = Math.floor((totalSec % 3600) / 60);
  const seconds = totalSec % 60;
  return { days, hours, minutes, seconds };
}

const PREVIEW_STARS = Array.from({ length: 24 }, (_, i) => ({
  id: i,
  top: (i * 37 + 9) % 94,
  left: (i * 53 + 7) % 94,
  size: (i % 3) + 1.5,
  delay: (i % 7) * 0.4,
}));

export function LiveSitePreview({
  draft,
  activeStep,
  device,
  onDeviceChange,
}: LiveSitePreviewProps) {
  const theme = getThemePreset(draft.themeId);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [tick, setTick] = useState(0);
  const [msgPulse, setMsgPulse] = useState(0);

  useEffect(() => {
    const id = window.setInterval(() => setTick((t) => t + 1), 1000);
    return () => window.clearInterval(id);
  }, []);

  const time = useMemo(() => {
    void tick;
    return getTimeDiff(draft.startDate);
  }, [draft.startDate, tick]);

  const p1 = draft.partner1Name.trim() || 'Ana';
  const p2 = draft.partner2Name.trim() || 'Lucas';
  const slug = slugifySiteId(p1, p2);
  const activeCount = countActiveModules(draft.features);
  const coverPreset = COVER_PRESETS.find((c) => c.id === draft.coverPresetId) || COVER_PRESETS[0];

  const letterGreeting =
    draft.letterDirection === 'p2-to-p1'
      ? `${p1},`
      : draft.letterDirection === 'couple'
      ? `${p1} & ${p2},`
      : `${p2},`;
  const letterSignature =
    draft.letterDirection === 'p2-to-p1'
      ? `${p2} 💕`
      : draft.letterDirection === 'couple'
      ? `${p1} & ${p2} 💕`
      : `${p1} 💕`;

  const acrosticItems = useMemo(
    () => buildAcrosticSample(draft.acrosticWord),
    [draft.acrosticWord]
  );

  // Auto-scroll preview to the section corresponding to the current step
  useEffect(() => {
    const el = scrollRef.current;
    if (!el) return;
    const sectionMap: Record<number, string> = {
      1: 'pv-hero',
      2: 'pv-hero',
      3: 'pv-letter',
      4: 'pv-sections',
      5: 'pv-games',
      6: 'pv-hero',
    };
    const targetId = sectionMap[activeStep];
    const target = targetId ? el.querySelector<HTMLElement>(`#${targetId}`) : null;
    if (target) {
      el.scrollTo({ top: Math.max(0, target.offsetTop - 20), behavior: 'smooth' });
    }
  }, [activeStep]);

  const experiences = [
    { enabled: draft.features.enableStarMap, label: 'Mapa das Estrelas', Icon: Stars },
    { enabled: draft.features.enableMilestones, label: 'Universo de Marcos', Icon: Sparkles },
    { enabled: draft.features.enableRetrospective, label: 'Retrospectiva', Icon: PlayCircle },
    { enabled: draft.features.enableDevotional, label: 'Devocional', Icon: BookOpen },
    { enabled: draft.features.enableRoulette, label: 'Roleta', Icon: Dices },
  ].filter((x) => x.enabled);

  const games = [
    { enabled: isGameEnabled(draft, 'enableQuiz'), label: 'Quiz do Casal', Icon: MessageCircleHeart },
    { enabled: isGameEnabled(draft, 'enableWordGame'), label: 'Palavras', Icon: Gamepad2 },
    { enabled: isGameEnabled(draft, 'enableWordDuel'), label: 'Duelo', Icon: Swords },
    { enabled: isGameEnabled(draft, 'enableMemoryGame'), label: 'Memória', Icon: Layers },
    { enabled: isGameEnabled(draft, 'enableSnake'), label: 'Cobrinha', Icon: Worm },
    { enabled: isGameEnabled(draft, 'enableSync'), label: 'Sincronia', Icon: Heart },
    { enabled: isGameEnabled(draft, 'enableUltimateTicTacToe'), label: 'Velha Supreme', Icon: Grid3X3 },
  ].filter((g) => g.enabled);

  const isDesktop = device === 'desktop';

  return (
    <div className="flex flex-col items-center gap-3 w-full">
      {/* Top Preview Controls */}
      <div className="w-full flex items-center justify-between gap-3 px-1">
        <div className="flex items-center gap-2 min-w-0">
          <span className="relative flex h-2.5 w-2.5 shrink-0">
            <span
              className="animate-ping absolute inline-flex h-full w-full rounded-full opacity-75"
              style={{ backgroundColor: theme.primary }}
            />
            <span
              className="relative inline-flex rounded-full h-2.5 w-2.5"
              style={{ backgroundColor: theme.primary }}
            />
          </span>
          <span className="text-xs font-semibold text-white/90 truncate">Preview ao vivo</span>
          <span className="text-[11px] text-white/45 hidden sm:inline">
            • {activeCount}/{MODULE_REGISTRY.length} módulos
          </span>
        </div>

        <div className="flex items-center p-1 rounded-xl bg-white/[0.05] border border-white/10">
          <button
            type="button"
            onClick={() => onDeviceChange('mobile')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
              !isDesktop ? 'bg-white/15 text-white' : 'text-white/45 hover:text-white/80'
            }`}
          >
            <Smartphone className="w-3.5 h-3.5" />
            Celular
          </button>
          <button
            type="button"
            onClick={() => onDeviceChange('desktop')}
            className={`flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium transition-all cursor-pointer ${
              isDesktop ? 'bg-white/15 text-white' : 'text-white/45 hover:text-white/80'
            }`}
          >
            <Monitor className="w-3.5 h-3.5" />
            Desktop
          </button>
        </div>
      </div>

      {/* Realistic Browser/Phone Frame */}
      <motion.div
        layout
        transition={{ type: 'spring', stiffness: 260, damping: 28 }}
        className={`relative rounded-[2.2rem] p-2.5 bg-gradient-to-b from-white/15 via-white/5 to-white/10 shadow-[0_30px_90px_rgba(0,0,0,0.75)] ${
          isDesktop ? 'w-full' : 'w-full max-w-[360px]'
        }`}
      >
        <div
          className="relative overflow-hidden rounded-[1.7rem] border border-white/15 flex flex-col"
          style={{
            background: theme.previewBg,
            height: isDesktop ? '610px' : '640px',
          }}
        >
          {/* Floating ambient particles */}
          <div className="absolute inset-0 pointer-events-none overflow-hidden z-0">
            {PREVIEW_STARS.map((s) => (
              <motion.span
                key={s.id}
                animate={{ opacity: [0.18, 0.85, 0.18], scale: [1, 1.35, 1] }}
                transition={{ duration: 2.8, delay: s.delay, repeat: Infinity }}
                className="absolute rounded-full"
                style={{
                  top: `${s.top}%`,
                  left: `${s.left}%`,
                  width: s.size,
                  height: s.size,
                  backgroundColor: draft.themeId === 'hearts' ? '#ff70a6' : theme.secondary,
                  boxShadow: `0 0 8px ${theme.primary}`,
                }}
              />
            ))}
          </div>

          {/* Chrome Bar */}
          <div className="relative z-10 flex items-center justify-between gap-2 px-3.5 py-2.5 bg-black/45 backdrop-blur-md border-b border-white/10 shrink-0">
            <div className="flex items-center gap-1.5 shrink-0">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-400/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-400/70" />
            </div>

            <div className="flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-white/[0.07] border border-white/10 text-[10px] text-white/70 max-w-[70%] truncate">
              {draft.features.enablePrivateAccess && (
                <Lock className="w-2.5 h-2.5 shrink-0" style={{ color: theme.secondary }} />
              )}
              <span className="truncate font-mono">{slug}.nossoespaco.app</span>
            </div>

            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full shrink-0"
              style={{
                backgroundColor: `${theme.primary}28`,
                color: theme.secondary,
              }}
            >
              {theme.name}
            </span>
          </div>

          {/* Scrollable Preview Content */}
          <div
            ref={scrollRef}
            className="relative z-10 flex-1 overflow-y-auto px-4 pb-8 pt-6 space-y-6 no-scrollbar"
          >
            {/* ── HERO ── */}
            <section id="pv-hero" className="text-center space-y-4 pt-2">
              <div className="flex justify-center">
                <motion.div
                  animate={{ scale: [1, 1.12, 1] }}
                  transition={{ duration: 1.9, repeat: Infinity, ease: 'easeInOut' }}
                  className="w-14 h-14 rounded-2xl flex items-center justify-center border"
                  style={{
                    backgroundColor: `${theme.primary}20`,
                    borderColor: `${theme.primary}55`,
                    boxShadow: `0 0 32px ${theme.primary}55`,
                  }}
                >
                  <Heart
                    className="w-7 h-7"
                    style={{ color: theme.secondary, fill: theme.secondary }}
                  />
                </motion.div>
              </div>

              <div>
                <h3
                  className="font-serif font-bold text-3xl sm:text-4xl text-white leading-tight tracking-tight break-words"
                  style={{ textShadow: `0 0 24px ${theme.primary}` }}
                >
                  {p1}
                  <span
                    className="block text-2xl my-0.5"
                    style={{ fontFamily: "'Dancing Script', cursive", color: theme.secondary }}
                  >
                    &amp;
                  </span>
                  {p2}
                </h3>
                <p className="text-xs sm:text-sm text-white/80 italic font-light mt-3 max-w-[260px] mx-auto leading-relaxed">
                  &ldquo;{draft.heroSubtitle.trim() || 'Você é o melhor capítulo da minha vida'}&rdquo;
                </p>
              </div>

              {draft.features.enableCountdown && (
                <div
                  className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border text-[11px] font-semibold text-white backdrop-blur-md"
                  style={{
                    backgroundColor: `${theme.primary}18`,
                    borderColor: `${theme.primary}45`,
                    boxShadow: `0 0 18px ${theme.primary}30`,
                  }}
                >
                  <Clock className="w-3.5 h-3.5" style={{ color: theme.secondary }} />
                  <span>{time.days} dias juntos</span>
                </div>
              )}
            </section>

            {/* ── CARTA DE AMOR ── */}
            <AnimatePresence>
              {draft.features.enableLetter && (
                <motion.section
                  id="pv-letter"
                  layout
                  initial={{ opacity: 0, y: 14 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, scale: 0.96 }}
                  className="rounded-3xl overflow-hidden border backdrop-blur-xl"
                  style={{
                    backgroundColor: theme.cardBg,
                    borderColor: theme.cardBorder,
                    boxShadow: `0 12px 35px rgba(0,0,0,0.45), 0 0 25px ${theme.primary}1a`,
                  }}
                >
                  <div className="relative h-28 overflow-hidden">
                    {draft.customCoverDataUrl ? (
                      <img
                        src={draft.customCoverDataUrl}
                        alt="Capa personalizada"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <div className="w-full h-full" style={{ background: coverPreset.style }}>
                        <div className="w-full h-full flex items-center justify-center opacity-30">
                          <Heart className="w-12 h-12 text-white fill-white" />
                        </div>
                      </div>
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/20 to-transparent" />
                    <span
                      className="absolute bottom-2 left-3 text-[10px] font-bold uppercase tracking-widest px-2 py-0.5 rounded-full backdrop-blur-md text-white border border-white/20"
                      style={{ backgroundColor: `${theme.primary}35` }}
                    >
                      💌 Uma Carta Para Você
                    </span>
                  </div>

                  <div className="p-4 space-y-2.5">
                    <p
                      className="text-xl font-bold text-white"
                      style={{ fontFamily: "'Dancing Script', cursive" }}
                    >
                      {letterGreeting}
                    </p>
                    <p className="text-[11px] sm:text-xs text-white/80 leading-relaxed font-light whitespace-pre-line line-clamp-5">
                      {draft.letterBody.trim() ||
                        'Escreva uma mensagem especial para aparecer aqui...'}
                    </p>
                    <div className="pt-2 border-t border-white/10 text-right">
                      <p className="text-[10px] text-white/45 uppercase tracking-wider">
                        {draft.letterClosing.trim() || 'Com todo meu amor,'}
                      </p>
                      <p
                        className="text-lg font-bold text-white"
                        style={{
                          fontFamily: "'Dancing Script', cursive",
                          textShadow: `0 0 12px ${theme.primary}`,
                        }}
                      >
                        {letterSignature}
                      </p>
                    </div>
                  </div>
                </motion.section>
              )}
            </AnimatePresence>

            {/* ── CONTADOR DETALHADO ── */}
            <div id="pv-sections" className="space-y-4">
              {draft.features.enableCountdown && (
                <div className="grid grid-cols-4 gap-2">
                  {[
                    { label: 'Dias', value: time.days },
                    { label: 'Horas', value: String(time.hours).padStart(2, '0') },
                    { label: 'Min', value: String(time.minutes).padStart(2, '0') },
                    { label: 'Seg', value: String(time.seconds).padStart(2, '0') },
                  ].map((item) => (
                    <div
                      key={item.label}
                      className="rounded-2xl py-2.5 px-1 text-center border backdrop-blur-md"
                      style={{
                        backgroundColor: theme.cardBg,
                        borderColor: theme.cardBorder,
                      }}
                    >
                      <div className="text-sm sm:text-base font-bold text-white tabular-nums">
                        {item.value}
                      </div>
                      <div className="text-[9px] uppercase tracking-wider text-white/50">
                        {item.label}
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* ── MÚSICA ── */}
              {draft.features.enableMusic && (
                <div
                  className="rounded-2xl p-3 border flex items-center gap-3 backdrop-blur-md"
                  style={{
                    backgroundColor: theme.cardBg,
                    borderColor: theme.cardBorder,
                  }}
                >
                  <div
                    className="w-10 h-10 rounded-xl flex items-center justify-center shrink-0"
                    style={{ backgroundColor: `${theme.primary}30`, color: theme.secondary }}
                  >
                    <Music className="w-5 h-5" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="text-xs font-semibold text-white truncate">
                      Nossa Trilha Sonora
                    </div>
                    <div className="text-[10px] text-white/50 truncate">
                      Playlists &amp; músicas do casal
                    </div>
                    <div className="mt-1.5 h-1 rounded-full bg-white/10 overflow-hidden">
                      <motion.div
                        animate={{ width: ['18%', '76%', '18%'] }}
                        transition={{ duration: 9, repeat: Infinity, ease: 'easeInOut' }}
                        className="h-full rounded-full"
                        style={{ backgroundColor: theme.primary }}
                      />
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-white/75 shrink-0">
                    <Play className="w-3.5 h-3.5 fill-current" />
                    <SkipForward className="w-3.5 h-3.5" />
                  </div>
                </div>
              )}

              {/* ── ÁLBUM ── */}
              {draft.features.enableAlbum && (
                <div className="space-y-2">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    <span className="flex items-center gap-1.5">
                      <Images className="w-3 h-3" style={{ color: theme.secondary }} />
                      Nosso Álbum
                    </span>
                    <span>Carrossel</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2">
                    {['Viagem', 'Primeiro Encontro', 'Memórias'].map((label, idx) => (
                      <div
                        key={label}
                        className="aspect-[3/4] rounded-2xl border border-white/15 p-2 flex items-end relative overflow-hidden"
                        style={{
                          background:
                            COVER_PRESETS[(idx + 1) % COVER_PRESETS.length].style,
                        }}
                      >
                        <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-transparent to-transparent" />
                        <span className="relative text-[9px] font-semibold text-white leading-tight">
                          {label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── ACRÓSTICO ── */}
              {draft.features.enableAcrostic && acrosticItems.length > 0 && (
                <div className="space-y-1.5">
                  <div className="text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    ✨ Acróstico — {acrosticItems.map((i) => i.letter).join(' ')}
                  </div>
                  <div className="space-y-1.5">
                    {acrosticItems.slice(0, 4).map((item, idx) => (
                      <div
                        key={`${item.letter}-${idx}`}
                        className="rounded-xl px-3 py-2 border flex items-center gap-2.5"
                        style={{
                          backgroundColor: theme.cardBg,
                          borderColor: theme.cardBorder,
                        }}
                      >
                        <span
                          className="font-serif font-bold text-base w-5 text-center shrink-0"
                          style={{ color: theme.secondary }}
                        >
                          {item.letter}
                        </span>
                        <span className="text-[11px] text-white/80 truncate">{item.short}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* ── MENSAGENS ROMÂNTICAS ── */}
              {draft.features.enableLoveMessages && (
                <div
                  className="rounded-2xl p-4 border text-center space-y-2"
                  style={{
                    backgroundColor: theme.cardBg,
                    borderColor: theme.cardBorder,
                  }}
                >
                  <div className="text-[10px] uppercase tracking-widest font-semibold" style={{ color: theme.secondary }}>
                    {draft.loveMessagesTitle.trim() || 'Mensagens de Carinho'}
                  </div>
                  <p className="text-xs italic text-white/90 leading-relaxed">
                    &ldquo;{draft.loveMessageSample.trim() || 'Seu carinho muda o meu dia.'}&rdquo;
                  </p>
                  <button
                    type="button"
                    onClick={() => setMsgPulse((n) => n + 1)}
                    className="inline-flex items-center gap-1 text-[10px] px-2.5 py-1 rounded-full bg-white/10 text-white/80 hover:bg-white/15 transition-colors cursor-pointer"
                  >
                    <RefreshCw
                      className="w-2.5 h-2.5 transition-transform"
                      style={{ transform: `rotate(${msgPulse * 180}deg)` }}
                    />
                    Nova frase
                  </button>
                </div>
              )}

              {/* ── TIMELINE ── */}
              {draft.features.enableTimeline && (
                <div
                  className="rounded-2xl px-3.5 py-3 border flex items-center justify-between gap-2"
                  style={{
                    backgroundColor: theme.cardBg,
                    borderColor: theme.cardBorder,
                  }}
                >
                  <div className="flex items-center gap-2.5">
                    <div
                      className="w-8 h-8 rounded-full flex items-center justify-center"
                      style={{ backgroundColor: `${theme.primary}25`, color: theme.secondary }}
                    >
                      <Clock className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-white">Nossa História</div>
                      <div className="text-[10px] text-white/50">Linha do tempo com fotos</div>
                    </div>
                  </div>
                  <span
                    className="w-2 h-2 rounded-full animate-pulse"
                    style={{ backgroundColor: theme.primary }}
                  />
                </div>
              )}

              {/* ── EXPERIÊNCIAS ── */}
              {experiences.length > 0 && (
                <div className="space-y-2">
                  <div className="text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    Experiências Ativas
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {experiences.map((exp) => (
                      <span
                        key={exp.label}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium border text-white/90"
                        style={{
                          backgroundColor: `${theme.primary}1e`,
                          borderColor: `${theme.primary}45`,
                        }}
                      >
                        <exp.Icon className="w-3 h-3" style={{ color: theme.secondary }} />
                        {exp.label}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* ── JOGOS ── */}
            <div id="pv-games">
              {games.length > 0 && (
                <div className="space-y-2 pt-1">
                  <div className="flex items-center justify-between text-[10px] uppercase tracking-wider text-white/55 font-semibold">
                    <span>🎮 Jogos do Casal ({games.length})</span>
                    {draft.features.enableAiFeatures && (
                      <span style={{ color: theme.secondary }}>+ IA Gemini</span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    {games.map((game) => (
                      <div
                        key={game.label}
                        className="rounded-xl px-2.5 py-2 border flex items-center gap-2"
                        style={{
                          backgroundColor: theme.cardBg,
                          borderColor: theme.cardBorder,
                        }}
                      >
                        <game.Icon
                          className="w-3.5 h-3.5 shrink-0"
                          style={{ color: theme.secondary }}
                        />
                        <span className="text-[10px] font-medium text-white/85 truncate">
                          {game.label}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Bottom glow strip like the real site */}
          <div
            className="h-1 w-full shrink-0"
            style={{
              background: `linear-gradient(90deg, transparent, ${theme.primary}, transparent)`,
              boxShadow: `0 0 18px ${theme.primary}`,
            }}
          />
        </div>
      </motion.div>

      <p className="text-[11px] text-white/45 text-center">
        Prévia interativa — tudo poderá ser editado depois no seu painel admin.
      </p>
    </div>
  );
}
