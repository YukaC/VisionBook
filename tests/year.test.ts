import { afterEach, describe, expect, it, vi } from 'vitest';
import { ROLLOVER_DAY, ROLLOVER_MONTH, letterFor, targetYear, yearLabel } from '../src/lib/year.ts';
import { newState, sampleState } from '../src/lib/model.ts';

afterEach(() => { vi.useRealTimers(); });

describe('año objetivo', () => {
  it('el 7 de diciembre todavía es el año en curso', () => {
    expect(ROLLOVER_MONTH).toBe(11);
    expect(ROLLOVER_DAY).toBe(8);
    expect(targetYear(new Date(2026, 11, 7, 23, 59, 59))).toBe(2026);
  });

  it('desde el 8 de diciembre ya es el año que entra', () => {
    expect(targetYear(new Date(2026, 11, 8, 0, 0, 0))).toBe(2027);
  });

  it('el 31 de diciembre ya es el año que entra', () => {
    expect(targetYear(new Date(2026, 11, 31, 23, 59, 59))).toBe(2027);
  });

  it('el 1 de enero es el año nuevo y no salta al siguiente', () => {
    expect(targetYear(new Date(2027, 0, 1, 0, 0, 0))).toBe(2027);
    expect(targetYear(new Date(2027, 0, 1, 23, 59, 59))).toBe(2027);
  });

  it('a mitad de año es el año en curso', () => {
    expect(targetYear(new Date(2027, 5, 15, 12))).toBe(2027);
    expect(targetYear(new Date(2026, 11, 1, 12))).toBe(2026);
  });

  it('año bisiesto: el 29 de febrero sigue en el año en curso y el 8 de diciembre salta', () => {
    expect(targetYear(new Date(2028, 1, 29, 9))).toBe(2028);
    expect(targetYear(new Date(2028, 11, 8, 9))).toBe(2029);
  });

  it('sin argumento usa la fecha actual (reloj fijo)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 10));
    expect(targetYear()).toBe(2027);
    vi.setSystemTime(new Date(2026, 11, 5, 10));
    expect(targetYear()).toBe(2026);
  });

  it('yearLabel devuelve el año como texto', () => {
    expect(yearLabel(2027)).toBe('2027');
    expect(yearLabel(2026)).toBe('2026');
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 8, 0));
    expect(yearLabel()).toBe('2027');
  });
});

describe('la carta del sobre dice a qué diciembre va', () => {
  it('antes del 8 de diciembre es el diciembre de este año', () => {
    expect(letterFor(new Date(2026, 11, 5, 10))).toEqual({ year: 2026, thisDecember: true, label: 'Carta para este diciembre (diciembre de 2026)' });
    expect(letterFor(new Date(2026, 11, 7, 23, 59))).toEqual({ year: 2026, thisDecember: true, label: 'Carta para este diciembre (diciembre de 2026)' });
    expect(letterFor(new Date(2027, 5, 15, 12))).toEqual({ year: 2027, thisDecember: true, label: 'Carta para este diciembre (diciembre de 2027)' });
  });

  it('desde el 8 de diciembre es el diciembre del año que viene', () => {
    expect(letterFor(new Date(2026, 11, 8, 0))).toEqual({ year: 2027, thisDecember: false, label: 'Carta para diciembre de 2027, el que viene' });
    expect(letterFor(new Date(2026, 11, 26, 10))).toEqual({ year: 2027, thisDecember: false, label: 'Carta para diciembre de 2027, el que viene' });
  });

  it('en enero ya vuelve a ser el diciembre de este año', () => {
    expect(letterFor(new Date(2027, 0, 1, 0, 0))).toEqual({ year: 2027, thisDecember: true, label: 'Carta para este diciembre (diciembre de 2027)' });
  });

  it('sin argumento usa la fecha actual (reloj fijo)', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 5, 10));
    expect(letterFor()).toEqual({ year: 2026, thisDecember: true, label: 'Carta para este diciembre (diciembre de 2026)' });
    vi.setSystemTime(new Date(2026, 11, 26, 10));
    expect(letterFor()).toEqual({ year: 2027, thisDecember: false, label: 'Carta para diciembre de 2027, el que viene' });
  });
});

describe('tableros por defecto con el año objetivo', () => {
  it('la portada nueva usa el año objetivo y un tablero guardado no cambia', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 26, 10));
    const s = newState('Juli');
    expect(s.boards.portada).toContainEqual({ kind: 'text', text: '2027, con raíz', tone: 'frambuesa' });
    expect(sampleState('2026-12-26').boards.portada).toContainEqual({ kind: 'text', text: '2027, con raíz', tone: 'frambuesa' });
  });

  it('antes de diciembre la portada nueva usa el año en curso', () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 11, 5, 10));
    expect(newState('Juli').boards.portada).toContainEqual({ kind: 'text', text: '2026, con raíz', tone: 'frambuesa' });
  });

  it('un tablero ya guardado conserva el texto con el que nació', () => {
    const saved = { kind: 'text' as const, text: '2027, con raíz', tone: 'frambuesa' as const };
    vi.useFakeTimers();
    vi.setSystemTime(new Date(2026, 5, 1));
    const s = { ...newState('Juli') };
    s.boards = { ...s.boards, portada: [saved, ...s.boards.portada.slice(1)] };
    expect(s.boards.portada[0]).toEqual({ kind: 'text', text: '2027, con raíz', tone: 'frambuesa' });
    expect(newState('Juli').boards.portada).toContainEqual({ kind: 'text', text: '2026, con raíz', tone: 'frambuesa' });
  });
});
