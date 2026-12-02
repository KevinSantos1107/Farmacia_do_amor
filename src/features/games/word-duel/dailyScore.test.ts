import { describe, it, expect } from 'vitest';
import {
  getDailyScoreDateKey,
  getMsUntilNextDailyReset,
  isPresencePlayerOffline,
  resolveEffectiveDailyScore,
} from './dailyScore';

describe('Word Duel Daily Score (reset à meia-noite após ambos fecharem o site)', () => {
  it('gera a chave do dia em America/Sao_Paulo e vira exatamente à meia-noite', () => {
    // 2026-12-02 23:59:59-03:00 === 2026-12-03T02:59:59Z
    const beforeMidnight = new Date('2026-12-03T02:59:59.000Z');
    // 2026-12-03 00:00:00-03:00 === 2026-12-03T03:00:00Z
    const atMidnight = new Date('2026-12-03T03:00:00.000Z');

    expect(getDailyScoreDateKey(beforeMidnight)).toBe('2026-12-02');
    expect(getDailyScoreDateKey(atMidnight)).toBe('2026-12-03');
  });

  it('calcula o tempo até a próxima meia-noite de Brasília', () => {
    const nearMidnight = new Date('2026-12-03T02:59:50.000Z');
    const ms = getMsUntilNextDailyReset(nearMidnight);
    expect(ms).toBeGreaterThanOrEqual(9000);
    expect(ms).toBeLessThanOrEqual(11500);
  });

  it('zera o placar quando é outro dia e não há sessão ativa atravessando a meia-noite', () => {
    const resolved = resolveEffectiveDailyScore(
      {
        date: '2026-12-02',
        p1Wins: 6,
        p2Wins: 5,
        previousP1Wins: 5,
        previousP2Wins: 5,
        lastWinnerId: 'kevin',
      },
      'kevin',
      'iara',
      '2026-12-03',
      false
    );

    expect(resolved).toEqual({
      date: '2026-12-03',
      p1Wins: 0,
      p2Wins: 0,
      previousP1Wins: 0,
      previousP2Wins: 0,
      lastWinnerId: null,
    });
  });

  it('mantém o placar após 00:00 se os jogadores continuarem online/jogando (23:30 → 00:30)', () => {
    const resolved = resolveEffectiveDailyScore(
      {
        date: '2026-12-02',
        p1Wins: 3,
        p2Wins: 2,
        previousP1Wins: 2,
        previousP2Wins: 2,
        lastWinnerId: 'kevin',
      },
      'kevin',
      'iara',
      '2026-12-03',
      true
    );

    expect(resolved).toEqual({
      date: '2026-12-02',
      p1Wins: 3,
      p2Wins: 2,
      previousP1Wins: 2,
      previousP2Wins: 2,
      lastWinnerId: 'kevin',
    });
  });

  it('preserva placar atual e placar anterior no mesmo dia para animar a subida do vencedor', () => {
    const resolved = resolveEffectiveDailyScore(
      {
        date: '2026-12-02',
        p1Wins: 3,
        p2Wins: 2,
        previousP1Wins: 2,
        previousP2Wins: 2,
        lastWinnerId: 'kevin',
      },
      'kevin',
      'iara',
      '2026-12-02'
    );

    expect(resolved).toEqual({
      date: '2026-12-02',
      p1Wins: 3,
      p2Wins: 2,
      previousP1Wins: 2,
      previousP2Wins: 2,
      lastWinnerId: 'kevin',
    });
  });

  it('infere previous wins com segurança quando campos previous não estiverem presentes', () => {
    const resolved = resolveEffectiveDailyScore(
      {
        date: '2026-12-02',
        p1Wins: 1,
        p2Wins: 4,
        lastWinnerId: 'iara',
      },
      'kevin',
      'iara',
      '2026-12-02'
    );

    expect(resolved.previousP1Wins).toBe(1);
    expect(resolved.previousP2Wins).toBe(3);
  });

  it('identifica corretamente jogador offline por estado ou heartbeat expirado (>25s)', () => {
    const now = 1_700_000_000_000;
    expect(isPresencePlayerOffline('offline', now - 1000, now)).toBe(true);
    expect(isPresencePlayerOffline(undefined, now - 1000, now)).toBe(true);
    expect(isPresencePlayerOffline('site', now - 30_000, now)).toBe(true);
    expect(isPresencePlayerOffline('game', now - 10_000, now)).toBe(false);
    expect(isPresencePlayerOffline('site', now - 5_000, now)).toBe(false);
  });
});
