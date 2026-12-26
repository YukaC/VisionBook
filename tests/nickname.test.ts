import { describe, expect, it } from 'vitest';
import { displayName, newState } from '../src/lib/model.ts';

describe('apodo', () => {
  it('saluda con el apodo si está y si no con el nombre', () => {
    expect(displayName({ name: 'Agustina Pérez', nick: 'Agus' })).toBe('Agus');
    expect(displayName({ name: 'Agustina Pérez', nick: '  Agus  ' })).toBe('Agus');
    expect(displayName({ name: 'Agustina Pérez', nick: '' })).toBe('Agustina Pérez');
    expect(displayName({ name: 'Agustina Pérez', nick: '   ' })).toBe('Agustina Pérez');
    expect(displayName({ name: 'Agustina Pérez' })).toBe('Agustina Pérez');
  });

  it('el estado nuevo guarda el apodo y uno viejo sin apodo sigue andando', () => {
    expect(newState('Agustina', 'Agus').profile.nick).toBe('Agus');
    expect(newState('Agustina').profile.nick).toBe('');
    const old = { name: 'Juli', word: '', phrase: '', theme: 'rosa' as const };
    expect(displayName(old)).toBe('Juli');
  });
});
