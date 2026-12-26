/** Temporizador pomodoro: 25 de foco, 5 de descanso corto, 15 de descanso largo. */
export type PomodoroMode = 'focus' | 'short' | 'long';

/** Orden del segmentado: Foco, Descanso corto, Descanso largo. */
export const POMODORO_MODES: PomodoroMode[] = ['focus', 'short', 'long'];

/** Cada cuántos focos completos toca un descanso largo. */
export const FOCUS_PER_LONG = 4;

const SECONDS: Record<PomodoroMode, number> = { focus: 25 * 60, short: 5 * 60, long: 15 * 60 };

/** Cuánto dura cada modo, en segundos. */
export const durationOf = (mode: PomodoroMode): number => SECONDS[mode];

/**
 * Modo que sigue al terminar uno. `completedFocus` es la cantidad de focos
 * completados (incluido el que acaba de terminar): cada 4.º va descanso largo.
 */
export function nextMode(mode: PomodoroMode, completedFocus: number): PomodoroMode {
  if (mode !== 'focus') return 'focus';
  return completedFocus > 0 && completedFocus % FOCUS_PER_LONG === 0 ? 'long' : 'short';
}

/** Reloj en MM:SS, con ceros y sin negativos. */
export function formatClock(seconds: number): string {
  const total = Math.max(0, Math.floor(seconds));
  const m = Math.floor(total / 60);
  const s = total % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}
