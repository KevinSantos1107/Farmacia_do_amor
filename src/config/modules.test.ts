import { describe, it, expect } from 'vitest';
import { isModuleEnabled, normalizeFeatures, MODULE_REGISTRY } from './modules';
import type { SiteConfig } from './siteConfig.schema';

describe('modules registry', () => {
  const baseConfig = {
    id: 'cliente-teste',
    features: {
      enableTimeline: true,
      enableGames: true,
      enableMusic: true,
      enableAlbum: true,
    },
  } as SiteConfig;

  it('assume defaultEnabled (true) para flags opcionais ausentes em sites legados', () => {
    expect(isModuleEnabled(baseConfig, 'enableStarMap')).toBe(true);
    expect(isModuleEnabled(baseConfig, 'enableDevotional')).toBe(true);
    expect(isModuleEnabled(baseConfig, 'enablePrivateAccess')).toBe(true);
    expect(isModuleEnabled(baseConfig, 'enableQuiz')).toBe(true);
  });

  it('desativa todos os jogos filhos quando enableGames está false', () => {
    const cfg: SiteConfig = {
      ...baseConfig,
      features: { ...baseConfig.features, enableGames: false, enableQuiz: true, enableSnake: true },
    };
    expect(isModuleEnabled(cfg, 'enableGames')).toBe(false);
    expect(isModuleEnabled(cfg, 'enableQuiz')).toBe(false);
    expect(isModuleEnabled(cfg, 'enableSnake')).toBe(false);
    expect(isModuleEnabled(cfg, 'enableMusic')).toBe(true);
  });

  it('permite desativar jogos individuais mantendo os demais ativos', () => {
    const cfg: SiteConfig = {
      ...baseConfig,
      features: { ...baseConfig.features, enableGames: true, enableSnake: false },
    };
    expect(isModuleEnabled(cfg, 'enableSnake')).toBe(false);
    expect(isModuleEnabled(cfg, 'enableWordGame')).toBe(true);
  });

  it('normalizeFeatures preenche todas as chaves do catálogo', () => {
    const normalized = normalizeFeatures({ enableTimeline: false, enablePrivateAccess: false });
    for (const mod of MODULE_REGISTRY) {
      expect(typeof normalized[mod.key]).toBe('boolean');
    }
    expect(normalized.enableTimeline).toBe(false);
    expect(normalized.enablePrivateAccess).toBe(false);
    expect(normalized.enableAlbum).toBe(true);
  });
});
