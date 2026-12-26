import { describe, expect, it } from 'vitest';
import { FORMATS } from '../src/lib/board.ts';
import { weekOf, weekday } from '../src/lib/dates.ts';
import { habitProgress, newState, sampleState, sendStep, toggleStep, toggleTask } from '../src/lib/model.ts';

describe('fechas', () => {
  it('arranca la semana el lunes, también al cambiar de año', () => {
    expect(weekday('2027-01-01')).toBe(4);
    expect(weekOf('2027-01-01')[0]).toBe('2026-12-28');
    expect(weekOf('2027-01-03')[6]).toBe('2027-01-03');
  });
});

describe('metas y tareas', () => {
  it('mantiene unidos el paso y la tarea', () => {
    const s = sampleState('2027-03-10');
    sendStep(s, s.goals[0], 's3', '2027-03-10');
    sendStep(s, s.goals[0], 's3', '2027-03-11');
    const linked = s.tasks.filter((t) => t.stepId === 's3');
    expect(linked.map((t) => t.date)).toEqual(['2027-03-11']);
    toggleTask(s, linked[0].id);
    expect(s.goals[0].steps[2].done).toBe(true);
    toggleStep(s, 'g1', 's3');
    expect(linked[0].done).toBe(false);
  });
});

it('no deja que un hábito compense a otro', () => {
  const w = weekOf('2027-03-10');
  const base = { area: 'casa' as const, title: '' };
  expect(habitProgress([{ ...base, id: 'a', target: 2, marks: w }, { ...base, id: 'b', target: 2, marks: [] }], w[0]).ratio).toBe(0.5);
  expect(habitProgress([], w[0]).ratio).toBe(0);
});

it('cada formato cubre toda la grilla sin superponer piezas', () => {
  for (const { grid: [gx, gy], rects } of Object.values(FORMATS)) {
    const seen = new Set<string>();
    for (const [x, y, w, h] of rects) for (let i = x; i < x + w; i++) for (let j = y; j < y + h; j++) {
      expect(seen.has(`${i},${j}`)).toBe(false);
      seen.add(`${i},${j}`);
    }
    expect(seen.size).toBe(gx * gy);
  }
  for (const cells of Object.values(newState('x').boards)) expect(cells).toHaveLength(8);
});
