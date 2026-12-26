import { describe, expect, it } from 'vitest';
import { DEFAULT_ROUTE, VIEW_IDS, isView, pathFor, resolveView } from '../src/lib/nav.ts';

describe('navegación de la app', () => {
  it('resuelve las cinco secciones primarias en modo día', () => {
    expect(VIEW_IDS).toEqual(['hoy', 'metas', 'habitos', 'vision', 'diario']);
    for (const id of VIEW_IDS) expect(resolveView(id)).toEqual({ view: id, mode: 'dia' });
  });

  it('mapea las rutas viejas a Hoy', () => {
    expect(resolveView('inicio')).toEqual({ view: 'hoy', mode: 'dia' });
    expect(resolveView('semana')).toEqual({ view: 'hoy', mode: 'semana' });
    expect(resolveView('hoy')).toEqual({ view: 'hoy', mode: 'dia' });
  });

  it('acepta ajustes como sección especial', () => {
    expect(resolveView('ajustes')).toEqual({ view: 'ajustes', mode: 'dia' });
  });

  it('cae en Hoy para lo desconocido', () => {
    expect(resolveView('cualquiera')).toBeNull();
    expect(resolveView('')).toBeNull();
    expect(DEFAULT_ROUTE).toEqual({ view: 'hoy', mode: 'dia' });
  });

  it('isView reconoce las nuevas y las viejas, y arma las rutas', () => {
    for (const id of [...VIEW_IDS, 'inicio', 'semana', 'ajustes']) expect(isView(id)).toBe(true);
    expect(isView('otra')).toBe(false);
    expect(pathFor('hoy')).toBe('#app-hoy');
    expect(pathFor('ajustes')).toBe('#app-ajustes');
  });
});
