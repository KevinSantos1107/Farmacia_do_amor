import { useEffect, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  ArrowLeft,
  ArrowRight,
  Check,
  Eye,
  Heart,
  Lock,
  Sparkles,
  X,
} from 'lucide-react';
import type { FeatureKey } from '../../config/siteConfig.schema';
import {
  BUILDER_STEPS,
  DEFAULT_SALES_DRAFT,
  countActiveModules,
  getThemePreset,
  type SalesDraft,
} from './builderTypes';
import { LiveSitePreview } from './LiveSitePreview';
import { BuilderSteps } from './BuilderSteps';
import { PlansCheckoutStep } from './PlansCheckoutStep';

export default function SalesBuilderPage() {
  const [draft, setDraft] = useState<SalesDraft>(DEFAULT_SALES_DRAFT);
  const [step, setStep] = useState(1);
  const [maxUnlockedStep, setMaxUnlockedStep] = useState(1);
  const [device, setDevice] = useState<'mobile' | 'desktop'>('mobile');
  const [mobilePreviewOpen, setMobilePreviewOpen] = useState(false);

  const theme = getThemePreset(draft.themeId);
  const activeStepDef = BUILDER_STEPS.find((s) => s.id === step) || BUILDER_STEPS[0];
  const isFinalStep = step === 6;
  const activeModules = countActiveModules(draft.features);
  const progressPct = Math.round(((step - 1) / (BUILDER_STEPS.length - 1)) * 100);

  useEffect(() => {
    document.title = 'Crie o Site do Seu Casal — Preview ao Vivo';
  }, []);

  const handlePatch = (patch: Partial<SalesDraft>) => {
    setDraft((prev) => ({ ...prev, ...patch }));
  };

  const handleToggleFeature = (key: FeatureKey, value: boolean) => {
    setDraft((prev) => ({
      ...prev,
      features: {
        ...prev.features,
        [key]: value,
      },
    }));
  };

  const goToStep = (next: number) => {
    const clamped = Math.max(1, Math.min(BUILDER_STEPS.length, next));
    setStep(clamped);
    setMaxUnlockedStep((prev) => Math.max(prev, clamped));
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div
      className="min-h-screen text-white relative overflow-x-clip font-sans transition-colors duration-700"
      style={{
        backgroundColor: theme.bg,
        backgroundImage: `radial-gradient(ellipse 80% 50% at 15% -10%, ${theme.primary}2c, transparent 60%), radial-gradient(ellipse 65% 45% at 88% 10%, ${theme.accent}22, transparent 58%), radial-gradient(ellipse 60% 40% at 50% 100%, ${theme.primary}18, transparent 60%)`,
      }}
    >
      {/* Top Sticky Header */}
      <header className="sticky top-0 z-40 border-b border-white/10 bg-[#07050f]/80 backdrop-blur-2xl">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div
              className="w-9 h-9 rounded-xl flex items-center justify-center border shrink-0"
              style={{
                backgroundColor: `${theme.primary}24`,
                borderColor: `${theme.primary}55`,
                boxShadow: `0 0 20px ${theme.primary}38`,
              }}
            >
              <Heart className="w-4.5 h-4.5" style={{ color: theme.secondary, fill: theme.secondary }} />
            </div>
            <div className="min-w-0">
              <div className="text-sm font-serif font-bold text-white leading-tight truncate">
                Nosso Espaço Studio
              </div>
              <div className="text-[10px] text-white/50 truncate hidden sm:block">
                Monte o site perfeito e veja tudo ganhar vida antes de pagar
              </div>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0">
            <span
              className="hidden md:inline-flex items-center gap-1.5 text-[11px] font-semibold px-3 py-1.5 rounded-full border"
              style={{
                backgroundColor: `${theme.primary}18`,
                borderColor: `${theme.primary}45`,
                color: theme.secondary,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              {activeModules} módulos no seu site
            </span>

            <button
              type="button"
              onClick={() => setMobilePreviewOpen(true)}
              className="lg:hidden inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-semibold text-white cursor-pointer"
            >
              <Eye className="w-3.5 h-3.5" />
              Preview
            </button>
          </div>
        </div>

        {/* Thin Progress Bar */}
        <div className="h-[2px] w-full bg-white/[0.06]">
          <motion.div
            animate={{ width: `${progressPct}%` }}
            transition={{ type: 'spring', stiffness: 200, damping: 28 }}
            className="h-full"
            style={{
              background: `linear-gradient(90deg, ${theme.primary}, ${theme.secondary})`,
              boxShadow: `0 0 12px ${theme.primary}`,
            }}
          />
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6 sm:py-10 pb-28 lg:pb-14">
        {/* Hero Intro (only prominent on step 1) */}
        {step === 1 && (
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            className="text-center max-w-3xl mx-auto mb-8 sm:mb-10 space-y-3"
          >
            <div
              className="inline-flex items-center gap-2 px-3.5 py-1 rounded-full text-[11px] font-bold uppercase tracking-widest border"
              style={{
                backgroundColor: `${theme.primary}1a`,
                borderColor: `${theme.primary}45`,
                color: theme.secondary,
              }}
            >
              <Sparkles className="w-3.5 h-3.5" />
              Monte antes • Pague só no final
            </div>
            <h1 className="text-3xl sm:text-5xl font-serif font-bold tracking-tight text-white leading-[1.1]">
              Crie um presente digital{' '}
              <span
                className="bg-clip-text text-transparent"
                style={{
                  backgroundImage: `linear-gradient(90deg, ${theme.secondary}, ${theme.primary}, ${theme.accent})`,
                }}
              >
                inesquecível
              </span>
            </h1>
            <p className="text-sm sm:text-base text-white/65 max-w-2xl mx-auto leading-relaxed">
              Personalize nomes, tema, carta, músicas, álbum e jogos em tempo real. Você acompanha a evolução ao vivo e só escolhe o plano quando amar o resultado.
            </p>
          </motion.div>
        )}

        {/* Stepper Navigation */}
        <div className="mb-7 overflow-x-auto no-scrollbar">
          <div className="flex items-center gap-2 min-w-max sm:justify-center px-1">
            {BUILDER_STEPS.map((s) => {
              const isCurrent = s.id === step;
              const isDone = s.id < step;
              const isLocked = s.id === 6 && maxUnlockedStep < 6;
              const canClick = s.id <= maxUnlockedStep;

              return (
                <button
                  key={s.id}
                  type="button"
                  disabled={!canClick}
                  onClick={() => canClick && goToStep(s.id)}
                  className={`flex items-center gap-2 px-3.5 py-2 rounded-2xl border text-xs font-semibold transition-all ${
                    isCurrent
                      ? 'bg-white/[0.12] text-white shadow-lg'
                      : isDone
                      ? 'bg-white/[0.06] border-white/15 text-white/90 hover:bg-white/[0.1] cursor-pointer'
                      : canClick
                      ? 'bg-white/[0.04] border-white/10 text-white/65 hover:text-white cursor-pointer'
                      : 'bg-white/[0.02] border-white/8 text-white/30 cursor-not-allowed'
                  }`}
                  style={
                    isCurrent
                      ? { borderColor: theme.primary, boxShadow: `0 0 22px ${theme.primary}30` }
                      : undefined
                  }
                >
                  <span
                    className="w-5 h-5 rounded-full flex items-center justify-center text-[10px] font-bold shrink-0"
                    style={
                      isDone || isCurrent
                        ? { backgroundColor: theme.primary, color: '#07050f' }
                        : { backgroundColor: 'rgba(255,255,255,0.08)', color: 'rgba(255,255,255,0.45)' }
                    }
                  >
                    {isDone ? (
                      <Check className="w-3 h-3 stroke-[3]" />
                    ) : isLocked ? (
                      <Lock className="w-2.5 h-2.5" />
                    ) : (
                      s.id
                    )}
                  </span>
                  <span>{s.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>

        {/* Content Grid: Builder vs Sticky Live Preview */}
        {isFinalStep ? (
          <div className="space-y-8">
            <PlansCheckoutStep
              draft={draft}
              onEmailChange={(email) => handlePatch({ ownerEmail: email })}
            />

            <div className="flex items-center justify-start pt-2">
              <button
                type="button"
                onClick={() => goToStep(5)}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-2xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-sm font-semibold text-white/85 transition-all cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                Voltar e ajustar configuração
              </button>
            </div>
          </div>
        ) : (
          <div className="grid lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Step Form */}
            <div className="lg:col-span-7 space-y-6">
              <div className="rounded-3xl border border-white/12 bg-[#0f0c1d]/82 backdrop-blur-2xl p-5 sm:p-7 shadow-[0_24px_70px_rgba(0,0,0,0.55)]">
                <div className="mb-6 pb-4 border-b border-white/10 flex items-start justify-between gap-4">
                  <div>
                    <div
                      className="text-[11px] font-bold uppercase tracking-widest mb-1"
                      style={{ color: theme.secondary }}
                    >
                      Passo {step} de {BUILDER_STEPS.length}
                    </div>
                    <h2 className="text-xl sm:text-2xl font-serif font-bold text-white leading-tight">
                      {activeStepDef.title}
                    </h2>
                    <p className="text-xs sm:text-sm text-white/60 mt-1 leading-relaxed">
                      {activeStepDef.subtitle}
                    </p>
                  </div>
                </div>

                <AnimatePresence mode="wait">
                  <motion.div
                    key={step}
                    initial={{ opacity: 0, x: 14 }}
                    animate={{ opacity: 1, x: 0 }}
                    exit={{ opacity: 0, x: -14 }}
                    transition={{ duration: 0.22 }}
                  >
                    <BuilderSteps
                      step={step}
                      draft={draft}
                      onChange={handlePatch}
                      onToggleFeature={handleToggleFeature}
                    />
                  </motion.div>
                </AnimatePresence>

                {/* Desktop Navigation Controls */}
                <div className="hidden lg:flex items-center justify-between gap-4 mt-8 pt-5 border-t border-white/10">
                  <button
                    type="button"
                    disabled={step === 1}
                    onClick={() => goToStep(step - 1)}
                    className="inline-flex items-center gap-2 h-11 px-5 rounded-xl bg-white/[0.06] hover:bg-white/[0.12] border border-white/12 text-sm font-semibold text-white/80 disabled:opacity-35 disabled:cursor-not-allowed transition-all cursor-pointer"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Voltar
                  </button>

                  <button
                    type="button"
                    onClick={() => goToStep(step + 1)}
                    className="inline-flex items-center gap-2 h-11 px-6 rounded-xl text-sm font-bold transition-all shadow-lg hover:brightness-110 cursor-pointer"
                    style={{
                      backgroundColor: theme.primary,
                      color: '#07050f',
                      boxShadow: `0 8px 25px ${theme.primary}45`,
                    }}
                  >
                    <span>
                      {step === 5 ? 'Ver planos e finalizar' : 'Próximo passo'}
                    </span>
                    <ArrowRight className="w-4 h-4" />
                  </button>
                </div>
              </div>
            </div>

            {/* Right Column: Sticky Live Preview (Desktop) */}
            <div className="hidden lg:block lg:col-span-5 lg:sticky lg:top-24">
              <LiveSitePreview
                draft={draft}
                activeStep={step}
                device={device}
                onDeviceChange={setDevice}
              />
            </div>
          </div>
        )}
      </main>

      {/* Mobile Sticky Bottom Navigation */}
      {!isFinalStep && (
        <div className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t border-white/12 bg-[#07050f]/92 backdrop-blur-xl px-4 py-3 flex items-center gap-2.5">
          <button
            type="button"
            disabled={step === 1}
            onClick={() => goToStep(step - 1)}
            className="h-11 px-4 rounded-xl bg-white/[0.06] border border-white/12 text-white/80 disabled:opacity-35 flex items-center justify-center"
            aria-label="Voltar"
          >
            <ArrowLeft className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={() => setMobilePreviewOpen(true)}
            className="h-11 px-3.5 rounded-xl bg-white/[0.08] border border-white/15 text-xs font-semibold text-white flex items-center gap-1.5"
          >
            <Eye className="w-4 h-4" />
            Ver
          </button>

          <button
            type="button"
            onClick={() => goToStep(step + 1)}
            className="flex-1 h-11 px-4 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 shadow-lg"
            style={{
              backgroundColor: theme.primary,
              color: '#07050f',
            }}
          >
            <span>{step === 5 ? 'Ver planos' : 'Continuar'}</span>
            <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Mobile Full-Screen Live Preview Sheet */}
      <AnimatePresence>
        {mobilePreviewOpen && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="lg:hidden fixed inset-0 z-50 bg-black/85 backdrop-blur-md overflow-y-auto p-4 pb-10"
          >
            <div className="flex items-center justify-between mb-3">
              <span className="text-sm font-bold text-white">Evolução do seu site</span>
              <button
                type="button"
                onClick={() => setMobilePreviewOpen(false)}
                className="p-2 rounded-xl bg-white/10 text-white"
                aria-label="Fechar preview"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <LiveSitePreview
              draft={draft}
              activeStep={step}
              device="mobile"
              onDeviceChange={setDevice}
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
