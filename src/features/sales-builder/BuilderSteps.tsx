import { useRef } from 'react';
import {
  Check,
  Upload,
  Lock,
  Sparkles,
  Mail,
  Trash2,
} from 'lucide-react';
import type { FeatureKey, LetterDirection } from '../../config/siteConfig.schema';
import { MODULE_REGISTRY } from '../../config/modules';
import {
  BUILDER_THEMES,
  COVER_PRESETS,
  getThemePreset,
  slugifySiteId,
  type SalesDraft,
} from './builderTypes';

interface BuilderStepsProps {
  step: number;
  draft: SalesDraft;
  onChange: (patch: Partial<SalesDraft>) => void;
  onToggleFeature: (key: FeatureKey, value: boolean) => void;
}

const INPUT_CLASS =
  'w-full h-11 px-3.5 rounded-xl bg-white/[0.05] border border-white/12 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[var(--theme-primary,#9d4edd)] focus:bg-white/[0.08] transition-all';

const LABEL_CLASS = 'block text-xs font-semibold uppercase tracking-wider text-white/60 mb-1.5';

function ModuleToggleCard({
  checked,
  label,
  description,
  disabled,
  badge,
  onChange,
  accentColor,
}: {
  checked: boolean;
  label: string;
  description: string;
  disabled?: boolean;
  badge?: string;
  onChange: (next: boolean) => void;
  accentColor: string;
}) {
  return (
    <button
      type="button"
      disabled={disabled}
      onClick={() => onChange(!checked)}
      className={`w-full text-left p-3.5 rounded-2xl border transition-all flex items-start gap-3 cursor-pointer disabled:cursor-not-allowed disabled:opacity-45 ${
        checked
          ? 'bg-white/[0.08] border-white/25 shadow-[0_8px_24px_rgba(0,0,0,0.3)]'
          : 'bg-white/[0.025] border-white/10 hover:bg-white/[0.05] hover:border-white/20'
      }`}
      style={checked ? { borderColor: `${accentColor}75` } : undefined}
    >
      <div
        className={`mt-0.5 w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-all ${
          checked ? 'border-transparent text-[#07050f]' : 'border-white/25 bg-white/[0.04]'
        }`}
        style={checked ? { backgroundColor: accentColor } : undefined}
      >
        {checked && <Check className="w-3.5 h-3.5 stroke-[3]" />}
      </div>
      <div className="min-w-0 flex-1">
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm font-semibold text-white leading-tight">{label}</span>
          {badge && (
            <span
              className="text-[10px] font-semibold px-2 py-0.5 rounded-full"
              style={{
                backgroundColor: `${accentColor}24`,
                color: '#fff',
              }}
            >
              {badge}
            </span>
          )}
        </div>
        <p className="text-xs text-white/55 mt-0.5 leading-snug">{description}</p>
      </div>
    </button>
  );
}

export function BuilderSteps({
  step,
  draft,
  onChange,
  onToggleFeature,
}: BuilderStepsProps) {
  const fileRef = useRef<HTMLInputElement>(null);
  const theme = getThemePreset(draft.themeId);
  const slug = slugifySiteId(draft.partner1Name, draft.partner2Name);

  const handleCoverUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange({ customCoverDataUrl: reader.result });
      }
    };
    reader.readAsDataURL(file);
  };

  if (step === 1) {
    return (
      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Seu nome (Parceiro 1)</label>
            <input
              type="text"
              value={draft.partner1Name}
              onChange={(e) => onChange({ partner1Name: e.target.value })}
              placeholder="Ex: Ana"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Nome do seu amor (Parceiro 2)</label>
            <input
              type="text"
              value={draft.partner2Name}
              onChange={(e) => onChange({ partner2Name: e.target.value })}
              placeholder="Ex: Lucas"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div className="grid sm:grid-cols-3 gap-4">
          <div>
            <label className={LABEL_CLASS}>Início do relacionamento</label>
            <input
              type="date"
              value={draft.startDate}
              onChange={(e) => onChange({ startDate: e.target.value })}
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Gênero ({draft.partner1Name || 'P1'})</label>
            <select
              value={draft.partner1Gender}
              onChange={(e) => onChange({ partner1Gender: e.target.value as 'M' | 'F' })}
              className={INPUT_CLASS}
            >
              <option className="bg-[#0f0c1d]" value="M">Masculino</option>
              <option className="bg-[#0f0c1d]" value="F">Feminino</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Gênero ({draft.partner2Name || 'P2'})</label>
            <select
              value={draft.partner2Gender}
              onChange={(e) => onChange({ partner2Gender: e.target.value as 'M' | 'F' })}
              className={INPUT_CLASS}
            >
              <option className="bg-[#0f0c1d]" value="F">Feminino</option>
              <option className="bg-[#0f0c1d]" value="M">Masculino</option>
            </select>
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Frase de impacto abaixo dos nomes</label>
          <input
            type="text"
            value={draft.heroSubtitle}
            onChange={(e) => onChange({ heroSubtitle: e.target.value })}
            placeholder="Você é o melhor capítulo da minha vida"
            className={INPUT_CLASS}
          />
        </div>

        <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <span className="block text-[11px] uppercase tracking-wider text-white/45 font-semibold">
              Endereço sugerido do seu site
            </span>
            <span className="text-sm font-mono text-white truncate block mt-0.5">
              {slug}.nossoespaco.app
            </span>
          </div>
          <span
            className="text-[11px] font-semibold px-2.5 py-1 rounded-full shrink-0"
            style={{ backgroundColor: `${theme.primary}26`, color: theme.secondary }}
          >
            Exclusivo
          </span>
        </div>
      </div>
    );
  }

  if (step === 2) {
    return (
      <div className="space-y-6">
        <div>
          <span className={LABEL_CLASS}>Escolha o tema animado</span>
          <div className="grid sm:grid-cols-2 gap-3">
            {BUILDER_THEMES.map((preset) => {
              const active = draft.themeId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ themeId: preset.id })}
                  className={`relative text-left p-4 rounded-2xl border transition-all overflow-hidden cursor-pointer ${
                    active
                      ? 'border-white/40 bg-white/[0.09] shadow-xl scale-[1.01]'
                      : 'border-white/10 bg-white/[0.03] hover:bg-white/[0.06] hover:border-white/20'
                  }`}
                  style={active ? { borderColor: preset.primary, boxShadow: `0 0 28px ${preset.primary}38` } : undefined}
                >
                  <div className="flex items-center justify-between gap-2 mb-3">
                    <div
                      className={`w-10 h-10 rounded-xl bg-gradient-to-br ${preset.gradient} shadow-lg`}
                    />
                    <span className="text-[10px] font-semibold px-2 py-0.5 rounded-full bg-white/10 text-white/80">
                      {preset.badge}
                    </span>
                  </div>
                  <div className="text-sm font-bold text-white">{preset.name}</div>
                  <div className="text-xs text-white/55 mt-0.5">{preset.tagline}</div>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-3">
          <span className={LABEL_CLASS}>Capa da carta (preset ou sua foto)</span>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {COVER_PRESETS.map((preset) => {
              const active = !draft.customCoverDataUrl && draft.coverPresetId === preset.id;
              return (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => onChange({ coverPresetId: preset.id, customCoverDataUrl: '' })}
                  className={`relative h-20 rounded-xl overflow-hidden border transition-all cursor-pointer ${
                    active ? 'border-white ring-2 ring-white/40 scale-[1.02]' : 'border-white/15 opacity-75 hover:opacity-100'
                  }`}
                  style={{ background: preset.style }}
                >
                  <span className="absolute bottom-1.5 left-2 text-[10px] font-semibold text-white drop-shadow">
                    {preset.label}
                  </span>
                </button>
              );
            })}
          </div>

          <input
            ref={fileRef}
            type="file"
            accept="image/*"
            className="hidden"
            onChange={handleCoverUpload}
          />
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold bg-white/[0.07] hover:bg-white/[0.12] border border-white/15 text-white transition-all cursor-pointer"
            >
              <Upload className="w-3.5 h-3.5" />
              Testar com uma foto nossa
            </button>
            {draft.customCoverDataUrl && (
              <button
                type="button"
                onClick={() => onChange({ customCoverDataUrl: '' })}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-medium text-rose-300 bg-rose-500/10 hover:bg-rose-500/20 border border-rose-400/25 transition-all cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
                Remover foto
              </button>
            )}
          </div>
          <p className="text-[11px] text-white/45">
            A foto fica apenas no seu navegador durante a prévia.
          </p>
        </div>

        <div>
          <label className={LABEL_CLASS}>Título do menu lateral</label>
          <input
            type="text"
            value={draft.menuTitle}
            onChange={(e) => onChange({ menuTitle: e.target.value })}
            placeholder={`${draft.partner1Name || 'Ana'} & ${draft.partner2Name || 'Lucas'}`}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    );
  }

  if (step === 3) {
    const p1 = draft.partner1Name || 'Parceiro 1';
    const p2 = draft.partner2Name || 'Parceiro 2';

    return (
      <div className="space-y-5">
        <div className="grid sm:grid-cols-2 gap-4">
          <div>
            <label className={LABEL_CLASS}>Quem assina a carta?</label>
            <select
              value={draft.letterDirection}
              onChange={(e) => onChange({ letterDirection: e.target.value as LetterDirection })}
              className={INPUT_CLASS}
            >
              <option className="bg-[#0f0c1d]" value="p1-to-p2">De {p1} para {p2}</option>
              <option className="bg-[#0f0c1d]" value="p2-to-p1">De {p2} para {p1}</option>
              <option className="bg-[#0f0c1d]" value="couple">Do casal (ambos)</option>
            </select>
          </div>
          <div>
            <label className={LABEL_CLASS}>Despedida da carta</label>
            <input
              type="text"
              value={draft.letterClosing}
              onChange={(e) => onChange({ letterClosing: e.target.value })}
              placeholder="Com todo meu amor,"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Texto da carta de amor</label>
          <textarea
            rows={4}
            value={draft.letterBody}
            onChange={(e) => onChange({ letterBody: e.target.value })}
            placeholder="Escreva o que seu coração sente..."
            className="w-full p-3.5 rounded-xl bg-white/[0.05] border border-white/12 text-white placeholder-white/30 text-sm focus:outline-none focus:border-[var(--theme-primary,#9d4edd)] focus:bg-white/[0.08] transition-all resize-y leading-relaxed"
          />
        </div>

        <div className="grid sm:grid-cols-2 gap-4 pt-1 border-t border-white/10">
          <div>
            <label className={LABEL_CLASS}>Palavra do Acróstico</label>
            <input
              type="text"
              maxLength={8}
              value={draft.acrosticWord}
              onChange={(e) => onChange({ acrosticWord: e.target.value.toUpperCase() })}
              placeholder="AMOR"
              className={INPUT_CLASS}
            />
          </div>
          <div>
            <label className={LABEL_CLASS}>Título das frases românticas</label>
            <input
              type="text"
              value={draft.loveMessagesTitle}
              onChange={(e) => onChange({ loveMessagesTitle: e.target.value })}
              placeholder="Para o Amor da Minha Vida"
              className={INPUT_CLASS}
            />
          </div>
        </div>

        <div>
          <label className={LABEL_CLASS}>Exemplo de frase romântica</label>
          <input
            type="text"
            value={draft.loveMessageSample}
            onChange={(e) => onChange({ loveMessageSample: e.target.value })}
            className={INPUT_CLASS}
          />
        </div>
      </div>
    );
  }

  if (step === 4) {
    const homeModules = MODULE_REGISTRY.filter((m) => m.category === 'home');
    const expModules = MODULE_REGISTRY.filter((m) => m.category === 'experiences');

    return (
      <div className="space-y-6">
        <div className="space-y-2.5">
          <span className={LABEL_CLASS}>Seções da página inicial</span>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {homeModules.map((mod) => (
              <ModuleToggleCard
                key={mod.key}
                checked={Boolean(draft.features[mod.key] ?? mod.defaultEnabled)}
                label={mod.label}
                description={mod.description}
                accentColor={theme.primary}
                onChange={(val) => onToggleFeature(mod.key, val)}
              />
            ))}
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-white/10">
          <span className={LABEL_CLASS}>Experiências especiais</span>
          <div className="grid sm:grid-cols-2 gap-2.5">
            {expModules.map((mod) => (
              <ModuleToggleCard
                key={mod.key}
                checked={Boolean(draft.features[mod.key] ?? mod.defaultEnabled)}
                label={mod.label}
                description={mod.description}
                badge={mod.key === 'enableDevotional' ? 'VIP / IA' : 'Extra'}
                accentColor={theme.primary}
                onChange={(val) => onToggleFeature(mod.key, val)}
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Step 5: Jogos, IA & Privacidade
  const gameChildren = MODULE_REGISTRY.filter((m) => m.category === 'games' && m.parent === 'enableGames');

  return (
    <div className="space-y-6">
      <div className="space-y-2.5">
        <ModuleToggleCard
          checked={draft.features.enableGames}
          label="Ativar Área de Jogos do Casal"
          description="Se desligar, nenhum jogo aparecerá no site de vocês."
          badge="Chave mestra"
          accentColor={theme.primary}
          onChange={(val) => onToggleFeature('enableGames', val)}
        />

        <div className="grid sm:grid-cols-2 gap-2.5 pt-1">
          {gameChildren.map((mod) => (
            <ModuleToggleCard
              key={mod.key}
              disabled={!draft.features.enableGames}
              checked={Boolean(draft.features[mod.key] ?? mod.defaultEnabled)}
              label={mod.label}
              description={mod.description}
              accentColor={theme.primary}
              onChange={(val) => onToggleFeature(mod.key, val)}
            />
          ))}
        </div>
      </div>

      <div className="space-y-2.5 pt-3 border-t border-white/10">
        <span className={LABEL_CLASS}>Inteligência Artificial &amp; Privacidade</span>
        <div className="grid sm:grid-cols-2 gap-2.5">
          <ModuleToggleCard
            checked={Boolean(draft.features.enableAiFeatures)}
            label="Recursos de IA (Gemini)"
            description="Gera perguntas inéditas de Quiz e devocionais personalizados."
            badge="VIP"
            accentColor={theme.primary}
            onChange={(val) => onToggleFeature('enableAiFeatures', val)}
          />
          <ModuleToggleCard
            checked={Boolean(draft.features.enablePrivateAccess)}
            label="Acesso Privado (Token Mágico)"
            description="Só entra quem receber o link exclusivo de vocês."
            badge="Privado"
            accentColor={theme.primary}
            onChange={(val) => onToggleFeature('enablePrivateAccess', val)}
          />
        </div>
      </div>

      <div className="rounded-2xl border border-white/12 bg-white/[0.04] p-4 space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-white">
          <Mail className="w-4 h-4" style={{ color: theme.secondary }} />
          <span>E-mail exclusivo do seu Painel Admin (opcional agora)</span>
        </div>
        <input
          type="email"
          value={draft.ownerEmail}
          onChange={(e) => onChange({ ownerEmail: e.target.value })}
          placeholder="seuemail@gmail.com"
          className={INPUT_CLASS}
        />
        <p className="text-[11px] text-white/50 flex items-center gap-1.5">
          <Lock className="w-3 h-3 shrink-0" />
          Cada cliente recebe um login isolado e seguro — nunca compartilhado com outros casais.
        </p>
      </div>

      <div className="rounded-2xl border border-white/10 bg-gradient-to-r from-white/[0.05] to-white/[0.02] p-4 flex items-center gap-3">
        <Sparkles className="w-5 h-5 shrink-0" style={{ color: theme.secondary }} />
        <p className="text-xs text-white/80 leading-relaxed">
          No próximo passo vamos revelar o <strong className="text-white">plano ideal</strong> para a configuração que vocês montaram e a etapa de pagamento!
        </p>
      </div>
    </div>
  );
}
