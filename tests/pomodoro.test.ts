import { describe, expect, it } from 'vitest';
import { durationOf, formatClock, nextMode } from '../src/lib/pomodoro.ts';

describe('pomodoro', () => {
  it('cada modo dura lo suyo en segundos', () => {
    expect(durationOf('focus')).toBe(25 * 60);
    expect(durationOf('short')).toBe(5 * 60);
    expect(durationOf('long')).toBe(15 * 60);
  });

  it('terminado el foco sigue el descanso corto, y el largo cada 4.º foco', () => {
    expect(nextMode('focus', 1)).toBe('short');
    expect(nextMode('focus', 2)).toBe('short');
    expect(nextMode('focus', 3)).toBe('short');
    expect(nextMode('focus', 4)).toBe('long');
    expect(nextMode('focus', 5)).toBe('short');
    expect(nextMode('focus', 8)).toBe('long');
    expect(nextMode('focus', 0)).toBe('short');
  });

  it('terminado el descanso vuelve el foco', () => {
    expect(nextMode('short', 1)).toBe('focus');
    expect(nextMode('short', 4)).toBe('focus');
    expect(nextMode('long', 4)).toBe('focus');
  });

  it('formatClock da MM:SS con ceros y nunca negativo', () => {
    expect(formatClock(25 * 60)).toBe('25:00');
    expect(formatClock(5 * 60)).toBe('05:00');
    expect(formatClock(15 * 60)).toBe('15:00');
    expect(formatClock(65)).toBe('01:05');
    expect(formatClock(9)).toBe('00:09');
    expect(formatClock(0)).toBe('00:00');
    expect(formatClock(-3)).toBe('00:00');
  });
});
