import { describe, expect, it } from 'vitest';
import { frames } from '../src/lib/board.ts';
import { DRAG_THRESHOLD, dragStarted, hitPiece, swapCells } from '../src/lib/swap.ts';

describe('swapCells: intercambio inmutable de piezas', () => {
  it('intercambia dos piezas sin mutar el arreglo original', () => {
    const cells = ['a', 'b', 'c', 'd'];
    const next = swapCells(cells, 0, 2);
    expect(next).toEqual(['c', 'b', 'a', 'd']);
    expect(cells).toEqual(['a', 'b', 'c', 'd']);
    expect(next).not.toBe(cells);
  });

  it('conserva las referencias de los elementos que no se movieron', () => {
    const a = { id: 1 };
    const b = { id: 2 };
    const c = { id: 3 };
    const next = swapCells([a, b, c], 1, 2);
    expect(next[0]).toBe(a);
    expect(next[1]).toBe(c);
    expect(next[2]).toBe(b);
  });

  it('devuelve el mismo arreglo si el índice es igual', () => {
    const cells = ['a', 'b', 'c'];
    expect(swapCells(cells, 1, 1)).toBe(cells);
  });

  it('devuelve el mismo arreglo si un índice está fuera de rango', () => {
    const cells = ['a', 'b', 'c'];
    expect(swapCells(cells, -1, 2)).toBe(cells);
    expect(swapCells(cells, 0, 3)).toBe(cells);
    expect(swapCells(cells, 3, 0)).toBe(cells);
    expect(swapCells(cells, 1, -2)).toBe(cells);
    expect(swapCells(cells, 1.5, 2)).toBe(cells);
    expect(swapCells([], 0, 0)).toEqual([]);
  });
});

describe('hitPiece: qué pieza queda bajo el puntero', () => {
  const rects = [
    { x: 0, y: 0, w: 0.5, h: 0.5 },
    { x: 0.5, y: 0, w: 0.5, h: 0.5 },
  ];

  it('encuentra la pieza que contiene el punto', () => {
    expect(hitPiece({ x: 0.25, y: 0.25 }, rects)).toBe(0);
    expect(hitPiece({ x: 0.75, y: 0.25 }, rects)).toBe(1);
  });

  it('incluye borde superior e izquierdo y excluye derecho e inferior', () => {
    expect(hitPiece({ x: 0, y: 0 }, rects)).toBe(0);
    expect(hitPiece({ x: 0.5, y: 0 }, rects)).toBe(1);
    expect(hitPiece({ x: 0.25, y: 0.5 }, rects)).toBe(-1);
    expect(hitPiece({ x: 0.5, y: 0.25 }, rects)).toBe(1);
    expect(hitPiece({ x: 1, y: 0.25 }, rects)).toBe(-1);
  });

  it('devuelve -1 fuera de todo o sin piezas', () => {
    expect(hitPiece({ x: -0.01, y: 0 }, rects)).toBe(-1);
    expect(hitPiece({ x: 0.25, y: 0.99 }, rects)).toBe(-1);
    expect(hitPiece({ x: 0.25, y: 0.25 }, [])).toBe(-1);
  });

  it('encuentra el centro de cada pieza en los marcos reales', () => {
    for (const format of ['compu', 'celu', 'a4'] as const) {
      const fs = frames(format);
      fs.forEach((r, i) => {
        expect(hitPiece({ x: r.x + r.w / 2, y: r.y + r.h / 2 }, fs)).toBe(i);
      });
    }
  });
});

describe('dragStarted: umbral de movimiento con histéresis', () => {
  it('el umbral por defecto es 8 px', () => {
    expect(DRAG_THRESHOLD).toBe(8);
  });

  it('no arranca por debajo del umbral', () => {
    expect(dragStarted(0, 0, 8)).toBe(false);
    expect(dragStarted(5, 5, 8)).toBe(false);
    expect(dragStarted(7.9, 0, 8)).toBe(false);
    expect(dragStarted(-4, -6, 8)).toBe(false);
  });

  it('arranca al alcanzar o pasar el umbral en cualquier dirección', () => {
    expect(dragStarted(8, 0, 8)).toBe(true);
    expect(dragStarted(-8, 0, 8)).toBe(true);
    expect(dragStarted(0, 8, 8)).toBe(true);
    expect(dragStarted(0, -8, 8)).toBe(true);
    expect(dragStarted(6, 6, 8)).toBe(true);
    expect(dragStarted(10, 0, 8)).toBe(true);
  });

  it('respeta el umbral que le pasen', () => {
    expect(dragStarted(3, 4, 5)).toBe(true);
    expect(dragStarted(3, 4, 5.1)).toBe(false);
    expect(dragStarted(0, 2, 1)).toBe(true);
    expect(dragStarted(0, 2, 3)).toBe(false);
  });
});
