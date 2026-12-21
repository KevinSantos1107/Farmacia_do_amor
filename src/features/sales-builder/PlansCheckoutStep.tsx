import { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import {
  Check,
  Sparkles,
  ShieldCheck,
  QrCode,
  CreditCard,
  Download,
  Crown,
  ArrowRight,
  Lock,
  RefreshCw,
} from 'lucide-react';
import {
  SALES_PLANS,
  countActiveModules,
  exportDraftToProfileJson,
  getRecommendedPlanId,
  getThemePreset,
  slugifySiteId,
  type PlanId,
  type SalesDraft,
} from './builderTypes';

interface PlansCheckoutStepProps {
  draft: SalesDraft;
  onEmailChange: (email: string) => void;
}

export function PlansCheckoutStep({ draft, onEmailChange }: PlansCheckoutStepProps) {
  const recommendedId = useMemo(() => getRecommendedPlanId(draft.features), [draft.features]);
  const [selectedPlanId, setSelectedPlanId] = useState<PlanId>(recommendedId);
  const [paymentMethod, setPaymentMethod] = useState<'pix' | 'card'>('pix');
  const [submitted, setSubmitted] = useState(false);

  const theme = getThemePreset(draft.themeId);
  const selectedPlan = SALES_PLANS.find((p) => p.id === selectedPlanId) || SALES_PLANS[1];
  const p1 = draft.partner1Name.trim() || 'Parceiro 1';
  const p2 = draft.partner2Name.trim() || 'Parceiro 2';
  const siteSlug = slugifySiteId(p1, p2);
  const activeModulesCount = countActiveModules(draft.features);

  const handleDownloadProfileJson = () => {
    const profile = exportDraftToProfileJson(draft);
    const blob = new Blob([JSON.stringify(profile, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `perfil-${siteSlug}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const handleCheckout = (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitted(true);
  };

  return (
    <div className="space-y-8">
      {/* Celebratory Summary Banner */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="rounded-3xl p-5 sm:p-6 border backdrop-blur-xl relative overflow-hidden"
        style={{
          background: `linear-gradient(135deg, ${theme.primary}22 0%, rgba(15,12,29,0.92) 60%)`,
          borderColor: `${theme.primary}55`,
          boxShadow: `0 20px 60px ${theme.primary}25`,
        }}
      >
        <div className="flex flex-wrap items-center gap-2 mb-3">
          <span
            className="inline-flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider px-3 py-1 rounded-full text-white"
            style={{ backgroundColor: `${theme.primary}45` }}
          >
            <Sparkles className="w-3.5 h-3.5" />
            Configuração pronta
          </span>
          <span className="text-xs text-white/65">
            {activeModulesCount} módulos escolhidos • Tema {theme.name}
          </span>
        </div>

        <h3 className="text-2xl sm:text-3xl font-serif font-bold text-white leading-tight">
          O site de <span style={{ color: theme.secondary }}>{p1} &amp; {p2}</span> ficou incrível!
        </h3>
        <p className="text-sm text-white/70 mt-2 max-w-2xl leading-relaxed">
          Com base no que vocês escolheram, recomendamos o plano{' '}
          <strong className="text-white">
            {SALES_PLANS.find((p) => p.id === recommendedId)?.name}
          </strong>
          . Escolha abaixo e finalize para receber seu link e acesso exclusivo ao painel.
        </p>
      </motion.div>

      {/* Plans Grid */}
      <div className="grid md:grid-cols-3 gap-4">
        {SALES_PLANS.map((plan) => {
          const isSelected = selectedPlanId === plan.id;
          const isRecommended = recommendedId === plan.id;
          return (
            <button
              key={plan.id}
              type="button"
              onClick={() => {
                setSelectedPlanId(plan.id);
                setSubmitted(false);
              }}
              className={`relative text-left rounded-3xl p-5 border transition-all flex flex-col cursor-pointer ${
                isSelected
                  ? 'bg-white/[0.09] scale-[1.02] shadow-2xl'
                  : 'bg-white/[0.03] border-white/12 hover:bg-white/[0.06] hover:border-white/25'
              }`}
              style={
                isSelected
                  ? {
                      borderColor: theme.primary,
                      boxShadow: `0 18px 50px rgba(0,0,0,0.5), 0 0 32px ${theme.primary}35`,
                    }
                  : undefined
              }
            >
              <div className="flex items-center justify-between gap-2 mb-3">
                <span className="text-base font-bold text-white flex items-center gap-1.5">
                  {plan.id === 'eterno' && (
                    <Crown className="w-4 h-4 text-amber-300 shrink-0" />
                  )}
                  {plan.name}
                </span>
                {(isRecommended || plan.badge) && (
                  <span
                    className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full shrink-0"
                    style={{
                      backgroundColor: isRecommended ? theme.primary : 'rgba(255,255,255,0.12)',
                      color: isRecommended ? '#07050f' : '#fff',
                    }}
                  >
                    {isRecommended ? 'Ideal pra vocês' : plan.badge}
                  </span>
                )}
              </div>

              <p className="text-xs text-white/60 leading-snug mb-4">{plan.tagline}</p>

              <div className="mb-4 pb-4 border-b border-white/10">
                <div className="flex items-baseline gap-2">
                  <span className="text-xs text-white/40 line-through">
                    R$ {plan.oldPrice}
                  </span>
                  <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-300">
                    Pix com desconto
                  </span>
                </div>
                <div className="text-3xl font-extrabold text-white mt-1 tabular-nums">
                  R$ {plan.pricePix}
                  <span className="text-xs font-normal text-white/50 ml-1">à vista</span>
                </div>
                <div className="text-[11px] text-white/55 mt-0.5">
                  {plan.installments} • {plan.billingLabel}
                </div>
              </div>

              <ul className="space-y-2 flex-1 mb-5">
                {plan.highlights.map((item) => (
                  <li key={item} className="flex items-start gap-2 text-xs text-white/80 leading-snug">
                    <Check
                      className="w-3.5 h-3.5 shrink-0 mt-0.5"
                      style={{ color: theme.secondary }}
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>

              <div
                className="w-full h-10 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-all"
                style={
                  isSelected
                    ? { backgroundColor: theme.primary, color: '#07050f' }
                    : { backgroundColor: 'rgba(255,255,255,0.08)', color: '#fff' }
                }
              >
                {isSelected ? 'Plano selecionado' : 'Escolher este plano'}
              </div>
            </button>
          );
        })}
      </div>

      {/* Checkout Panel */}
      <form
        onSubmit={handleCheckout}
        className="rounded-3xl p-5 sm:p-6 bg-[#0f0c1d]/92 border border-white/12 backdrop-blur-xl space-y-5"
      >
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pb-4 border-b border-white/10">
          <div>
            <h4 className="text-base font-bold text-white">Finalizar pedido — {selectedPlan.name}</h4>
            <p className="text-xs text-white/55 mt-0.5">
              Link reservado: <span className="font-mono text-white/80">{siteSlug}.nossoespaco.app</span>
            </p>
          </div>
          <div className="text-left sm:text-right">
            <span className="block text-[11px] text-white/45">Total</span>
            <span className="text-2xl font-extrabold text-white tabular-nums">
              R$ {selectedPlan.pricePix},00
            </span>
          </div>
        </div>

        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-1.5">
              Seu e-mail para receber o painel exclusivo
            </label>
            <input
              type="email"
              required
              value={draft.ownerEmail}
              onChange={(e) => onEmailChange(e.target.value)}
              placeholder="cliente@email.com"
              className="w-full h-11 px-3.5 rounded-xl bg-white/[0.05] border border-white/15 text-white placeholder-white/30 text-sm focus:outline-none focus:border-white/40"
            />
          </div>

          <div>
            <span className="block text-xs font-semibold uppercase tracking-wider text-white/60 mb-1.5">
              Forma de pagamento
            </span>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setPaymentMethod('pix')}
                className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  paymentMethod === 'pix'
                    ? 'bg-emerald-500/15 border-emerald-400/50 text-emerald-200'
                    : 'bg-white/[0.04] border-white/12 text-white/65 hover:text-white'
                }`}
              >
                <QrCode className="w-4 h-4" />
                Pix na hora
              </button>
              <button
                type="button"
                onClick={() => setPaymentMethod('card')}
                className={`h-11 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer ${
                  paymentMethod === 'card'
                    ? 'bg-indigo-500/15 border-indigo-400/50 text-indigo-200'
                    : 'bg-white/[0.04] border-white/12 text-white/65 hover:text-white'
                }`}
              >
                <CreditCard className="w-4 h-4" />
                Cartão
              </button>
            </div>
          </div>
        </div>

        {submitted && (
          <motion.div
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            className="rounded-2xl border border-emerald-400/40 bg-emerald-500/10 p-4 space-y-2"
          >
            <div className="text-sm font-bold text-emerald-200">
              Pré-pedido registrado! 🎉 (Modo de demonstração)
            </div>
            <p className="text-xs text-white/75 leading-relaxed">
              Quando você conectar seu gateway de pagamento (Pix/Stripe/Mercado Pago/Kiwify), o webhook vai disparar automaticamente o provisionamento com o perfil JSON deste casal e criar a conta isolada para{' '}
              <strong className="text-white">{draft.ownerEmail}</strong>.
            </p>
          </motion.div>
        )}

        <div className="flex flex-col sm:flex-row gap-3 pt-1">
          <button
            type="submit"
            className="flex-1 h-12 rounded-2xl font-bold text-sm flex items-center justify-center gap-2 transition-all shadow-xl hover:brightness-110 cursor-pointer"
            style={{
              backgroundColor: theme.primary,
              color: '#07050f',
              boxShadow: `0 10px 30px ${theme.primary}45`,
            }}
          >
            <span>
              {paymentMethod === 'pix' ? 'Gerar Pix e publicar meu site' : 'Ir para pagamento seguro'}
            </span>
            <ArrowRight className="w-4 h-4" />
          </button>

          <button
            type="button"
            onClick={handleDownloadProfileJson}
            className="h-12 px-4 rounded-2xl border border-white/15 bg-white/[0.06] hover:bg-white/[0.12] text-white text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer shrink-0"
            title="Baixar JSON pronto para o script scripts/seed.mjs --profile"
          >
            <Download className="w-4 h-4" />
            Baixar perfil JSON
          </button>
        </div>

        {/* Trust Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-white/10 text-[11px] text-white/55">
          <div className="flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
            <span>Garantia de 7 dias</span>
          </div>
          <div className="flex items-center gap-2">
            <Lock className="w-4 h-4 shrink-0" style={{ color: theme.secondary }} />
            <span>E-mail e dados 100% isolados</span>
          </div>
          <div className="flex items-center gap-2">
            <RefreshCw className="w-4 h-4 text-sky-400 shrink-0" />
            <span>Edite fotos e textos quando quiser</span>
          </div>
        </div>
      </form>
    </div>
  );
}
