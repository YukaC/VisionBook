import { describe, expect, it } from 'vitest';
import { DISMISS_VELOCITY, project, rubberband, shouldDismiss } from '../src/lib/gesture.ts';
import { addGoal, addHabit, addTask, newState } from '../src/lib/model.ts';

describe('project: proyección de inercia', () => {
  it('con rate 0.998 un gesto de 1000 px/s proyecta 499 px', () => {
    expect(project(0)).toBe(0);
    expect(project(1000)).toBeCloseTo(499, 6);
    expect(project(-1000)).toBeCloseTo(-499, 6);
    expect(project(2000)).toBeCloseTo(998, 6);
    expect(project(500)).toBeCloseTo(249.5, 6);
  });

  it('respeta el rate que le pasen', () => {
    expect(project(1000, 0.99)).toBeCloseTo(99, 6);
    expect(project(1000, 0.9)).toBeCloseTo(9, 6);
    expect(project(1000, 0.998)).toBeCloseTo(499, 6);
  });
});

describe('rubberband: resistencia elástica', () => {
  it('sin exceso no resiste nada', () => {
    expect(rubberband(0, 800)).toBe(0);
  });

  it('frena el exceso sin devolverlo nunca como lineal', () => {
    expect(rubberband(100, 800)).toBeCloseTo(51.462, 3);
    expect(rubberband(100, 800)).toBeLessThan(100);
    expect(rubberband(50, 400)).toBeLessThan(50);
  });

  it('es simétrico para el arrastre hacia arriba', () => {
    expect(rubberband(-100, 800)).toBeCloseTo(-51.462, 3);
    expect(rubberband(-100, 800)).toBe(-rubberband(100, 800));
  });

  it('nunca se pasa de la dimensión por más que el dedo corra', () => {
    expect(rubberband(1e9, 800)).toBeLessThan(800);
    expect(rubberband(1e9, 800)).toBeGreaterThan(790);
    expect(rubberband(-1e9, 800)).toBeGreaterThan(-800);
  });

  it('el coeficiente c cambia la resistencia', () => {
    expect(rubberband(100, 800, 1)).toBeCloseTo(88.8889, 3);
    expect(rubberband(100, 800, 1)).toBeGreaterThan(rubberband(100, 800, 0.55));
  });

  it('una dimensión inválida no rompe la cuenta', () => {
    expect(rubberband(100, 0)).toBe(0);
  });
});

describe('shouldDismiss: ¿se cierra la hoja al soltar?', () => {
  const height = 800;

  it('un arrastre corto y quieto se queda', () => {
    expect(shouldDismiss({ offset: 0, velocity: 0, height })).toBe(false);
    expect(shouldDismiss({ offset: 60, velocity: 0, height })).toBe(false);
    expect(shouldDismiss({ offset: 399, velocity: 0, height })).toBe(false);
  });

  it('sin velocidad, solo cierra si pasó la mitad de la altura', () => {
    expect(shouldDismiss({ offset: 400, velocity: 0, height })).toBe(false);
    expect(shouldDismiss({ offset: 401, velocity: 0, height })).toBe(true);
    expect(shouldDismiss({ offset: 420, velocity: 0, height: 844 })).toBe(false);
  });

  it('la velocidad proyectada cuenta aunque el dedo no haya llegado a la mitad', () => {
    // 400 px/s proyecta 199.6 px: 300 + 199.6 = 499.6 > 400
    expect(shouldDismiss({ offset: 300, velocity: 400, height })).toBe(true);
    // 200 px/s proyecta 99.8 px: 100 + 99.8 = 199.8 < 400
    expect(shouldDismiss({ offset: 100, velocity: 200, height })).toBe(false);
  });

  it('un flick hacia abajo cierra aunque el arrastre sea mínimo', () => {
    expect(DISMISS_VELOCITY).toBe(700);
    expect(shouldDismiss({ offset: 0, velocity: 700, height })).toBe(true);
    expect(shouldDismiss({ offset: 40, velocity: 900, height })).toBe(true);
    expect(shouldDismiss({ offset: 0, velocity: 699, height })).toBe(false);
  });

  it('un flick hacia arriba siempre se queda, aunque el offset sea grande', () => {
    expect(shouldDismiss({ offset: 80, velocity: -1200, height })).toBe(false);
    expect(shouldDismiss({ offset: 500, velocity: -900, height })).toBe(false);
    expect(shouldDismiss({ offset: 600, velocity: -2000, height })).toBe(false);
  });

  it('un rebote elástico hacia arriba (offset negativo) se queda', () => {
    expect(shouldDismiss({ offset: -30, velocity: -200, height })).toBe(false);
    expect(shouldDismiss({ offset: -30, velocity: 0, height })).toBe(false);
  });

  it('el flick hacia abajo cierra aunque venga de un rebote', () => {
    expect(shouldDismiss({ offset: -20, velocity: 700, height })).toBe(true);
  });

  it('una altura nula no cierra por posición', () => {
    expect(shouldDismiss({ offset: 0, velocity: 0, height: 0 })).toBe(false);
  });
});

// Las altas compartidas por los formularios de siempre y la captura rápida guardan
// exactamente la misma forma de objeto que guardaban los formularios sueltos.
describe('altas compartidas: misma forma guardada que los formularios de siempre', () => {
  it('addTask guarda la tarea con la forma de siempre', () => {
    const s = newState('x');
    addTask(s, { date: '2027-03-10', title: 'Regar', time: '', area: undefined });
    expect({ ...s.tasks[0], id: '<uid>' }).toEqual({ id: '<uid>', date: '2027-03-10', title: 'Regar', done: false, time: undefined, area: undefined });
    expect(Object.keys(s.tasks[0])).toEqual(['id', 'date', 'title', 'done', 'time', 'area']);
    addTask(s, { date: '2027-03-10', title: 'Llamar', time: '16:30', area: 'vinculos' });
    expect({ ...s.tasks[1], id: '<uid>' }).toEqual({ id: '<uid>', date: '2027-03-10', title: 'Llamar', done: false, time: '16:30', area: 'vinculos' });
    expect(s.tasks[0].id).not.toBe(s.tasks[1].id);
  });

  it('addHabit guarda el hábito con la forma de siempre y sin marcas', () => {
    const s = newState('x');
    addHabit(s, { title: 'Caminar', area: 'cuerpo', target: 4 });
    expect(Object.keys(s.habits[0])).toEqual(['id', 'title', 'area', 'target', 'marks']);
    expect({ ...s.habits[0], id: '<uid>' }).toEqual({ id: '<uid>', title: 'Caminar', area: 'cuerpo', target: 4, marks: [] });
  });

  it('addGoal guarda la meta arriba de todo, con la forma de siempre', () => {
    const s = newState('x');
    addGoal(s, { title: 'Vieja', why: '', area: 'oficio', month: 6 });
    addGoal(s, { title: 'Nueva', why: 'Porque sí.', area: 'casa', month: 1 });
    expect(s.goals.map((g) => g.title)).toEqual(['Nueva', 'Vieja']);
    expect(Object.keys(s.goals[0])).toEqual(['id', 'title', 'why', 'area', 'month', 'steps']);
    expect({ ...s.goals[0], id: '<uid>' }).toEqual({ id: '<uid>', title: 'Nueva', why: 'Porque sí.', area: 'casa', month: 1, steps: [] });
  });
});
