import { describe, expect, it } from 'vitest';
import { exitTiming, pillOptions, popOptions, dockOptions, EXIT_DURATION, POP, DOCK } from '../src/lib/presence.tsx';

describe('exitTiming: salida de filas y toast', () => {
  it('con movimiento: 180 ms con la curva ease-out del sistema', () => {
    const t = exitTiming(false);
    expect(t.animate).toBe(true);
    expect(t.duration).toBe(EXIT_DURATION);
    expect(t.duration).toBe(0.18);
    expect(t.ease).toEqual([0.23, 1, 0.32, 1]);
  });

  it('con movimiento reducido: instantáneo, sin duración ni curva', () => {
    const t = exitTiming(true);
    expect(t.animate).toBe(false);
    expect(t.duration).toBe(0);
    expect(t.ease).toEqual([0.23, 1, 0.32, 1]);
  });
});

describe('popOptions: pop de resorte al elegir ánimo, agua u hoja', () => {
  it('resorte con rebote .35 y duración .4', () => {
    expect(POP).toEqual({ type: 'spring', bounce: 0.35, duration: 0.4 });
    expect(popOptions(false)).toEqual({ type: 'spring', bounce: 0.35, duration: 0.4 });
  });

  it('con movimiento reducido no hay pop', () => {
    expect(popOptions(true)).toBeNull();
  });
});

describe('pillOptions: pastilla deslizante de navegación', () => {
  it('resorte crítico (rebote 0) de 350 ms', () => {
    expect(pillOptions(false)).toEqual({ type: 'spring', bounce: 0, duration: 0.35 });
  });

  it('con movimiento reducido salta sin animación', () => {
    expect(pillOptions(true)).toBeNull();
  });
});

describe('dockOptions: entrada del dock inferior', () => {
  it('resorte con rebote .25, 500 ms y 120 ms de retardo', () => {
    expect(DOCK).toEqual({ type: 'spring', bounce: 0.25, duration: 0.5, delay: 0.12 });
    expect(dockOptions(false)).toEqual({ type: 'spring', bounce: 0.25, duration: 0.5, delay: 0.12 });
  });

  it('con movimiento reducido no hay resorte (fundido simple)', () => {
    expect(dockOptions(true)).toBeNull();
  });
});
