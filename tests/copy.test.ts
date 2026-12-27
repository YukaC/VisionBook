import { describe, expect, it } from 'vitest';
import { FEATURES, MARQUEE, NOTES, TOUR } from '../src/copy.ts';
import { VIEW_IDS } from '../src/lib/nav.ts';

describe('copy de la portada', () => {
  it('todas las cadenas están completas', () => {
    const strings = [
      ...MARQUEE,
      ...NOTES,
      ...FEATURES.flatMap(([, title, desc]) => [title, desc]),
      ...TOUR.map(([, name]) => name),
    ];
    expect(strings.length).toBeGreaterThan(0);
    for (const s of strings) {
      expect(typeof s).toBe('string');
      expect(s.trim().length).toBeGreaterThan(0);
    }
    for (const [icon] of FEATURES) expect(icon).toBeTruthy();
  });

  it('tiene 4 notas positivas y 6 features', () => {
    expect(NOTES).toHaveLength(4);
    expect(FEATURES).toHaveLength(6);
  });

  it('el tour usa las 5 vistas válidas sin repetir', () => {
    const ids = TOUR.map(([id]) => id);
    expect(ids).toHaveLength(5);
    expect(new Set(ids).size).toBe(5);
    for (const id of ids) expect(VIEW_IDS).toContain(id);
  });
});
