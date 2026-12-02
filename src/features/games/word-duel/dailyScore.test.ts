import { describe, it, expect } from 'vitest';
import {
  getDailyScoreDateKey,
  getMsUntilNextDailyReset,
  resolveEffectiveDailyScore,
} from './dailyScore';

describe('Word Duel Daily Score (reset à meia-noite)', () => {
  it('gera a chave do dia em America/Sao_Paulo e vira exatamente à meia-noite', () => {
    // 2026-12-02 23:59:59-03:00 === 2026-12-03T02:59:59Z
    const beforeMidnight = new Date('2026-12-03T02:59:59.000Z');
    // 2026-12-03 00:00:00-03:00 === 2026-12-03T03:00:00Z
    const atMidnight = new Date('2026-12-03T03:00:00.000Z');

    expect(getDailyScoreDateKey(beforeMidnight)).toBe('2026-12-02');
    expect(getDailyScoreDateKey(atMidnight)).toBe('2026-12-03');
  });

  it('calcula o tempo até a próxima meia-noite de Brasília', () => {
    // 23:59:50 em Brasília => faltam ~10s
    const nearMidnight = new Date('2026-12-03T02:59:50.000Z');
    const ms = getMsUntilNextDailyReset(nearMidnight);
    expect(ms).toBeGreaterThanOrEqual(9000);
    expect(ms).toBeLessThanOrEqual(11500);
  });

  it('zera o placar automaticamente quando o registro salvo é de outro dia', () => {
    const resolved = resolveEffectiveDailyScore(
      {
        date: '2026-12-01',
        p1Wins: 5,
        p2Wins: 3,
        previousP1Wins: 4,
        previousP2Wins: 3,
        lastWinnerId: 'kevin',
      },
      'kevin',
      'iara',
      '2026-12-02'
    );

    expect(resolved).toEqual({
      date: '2026-12-02',
      p1Wins: 0,
      p2Wins: 0,
      previousP1Wins: 0,
      previousP2Wins: 0,
      lastWinnerId: null,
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
});
