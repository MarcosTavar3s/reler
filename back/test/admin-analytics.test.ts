import { describe, expect, it } from 'vitest';
import { activityDays } from '../src/admin/analytics.js';

describe('períodos do painel administrativo', () => {
  it('usa o dia de Brasília mesmo quando UTC já está no ano seguinte', () => {
    const days = activityDays(new Date('2026-01-01T01:00:00.000Z'));
    expect(days).toHaveLength(14);
    expect(days[0].date).toBe('2025-12-18');
    expect(days[13].date).toBe('2025-12-31');
    expect(days[13].start.toISOString()).toBe('2025-12-31T03:00:00.000Z');
    expect(days[13].end.toISOString()).toBe('2026-01-01T01:00:00.000Z');
    expect(days[0].end).toEqual(days[1].start);
  });
  it('inicia um novo dia às 03h UTC e mantém o dia atual parcial', () => {
    const days = activityDays(new Date('2026-01-01T03:00:00.000Z'));
    expect(days[13].date).toBe('2026-01-01');
    expect(days[13].start).toEqual(days[13].end);
  });
});
