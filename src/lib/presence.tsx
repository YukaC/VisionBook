import { useCallback } from 'react';
import { animate } from 'motion';

/** Curva --ease-out del sistema, en números para Motion. */
export const EASE_OUT = [0.23, 1, 0.32, 1] as const;

/** Duración de la salida de filas y toasts, en segundos. */
export const EXIT_DURATION = 0.18;

/** Resorte del pop de controles (ánimo, agua, hoja de hábito). */
export const POP = { type: 'spring' as const, bounce: 0.35, duration: 0.4 };

/** Resorte crítico de la pastilla de navegación. */
export const PILL = { type: 'spring' as const, bounce: 0, duration: 0.35 };

/** Resorte de entrada del dock inferior: sube desde abajo una sola vez por sesión. */
export const DOCK = { type: 'spring' as const, bounce: 0.25, duration: 0.5, delay: 0.12 };

export type ExitTiming = { animate: boolean; duration: number; ease: readonly [number, number, number, number] };

/** Salida animada de 180 ms; con movimiento reducido es instantánea. */
export function exitTiming(reduced: boolean): ExitTiming {
  return { animate: !reduced, duration: reduced ? 0 : EXIT_DURATION, ease: EASE_OUT };
}

/** Opciones del pop de resorte; null si la persona prefiere menos movimiento. */
export function popOptions(reduced: boolean) {
  return reduced ? null : POP;
}

/** Opciones de la pastilla deslizante; null si la persona prefiere menos movimiento. */
export function pillOptions(reduced: boolean) {
  return reduced ? null : PILL;
}

/** Opciones de la entrada del dock; null si la persona prefiere menos movimiento (fundido simple). */
export function dockOptions(reduced: boolean) {
  return reduced ? null : DOCK;
}

const reducedQuery = '(prefers-reduced-motion: reduce)';
const prefersReduced = () =>
  typeof matchMedia === 'function' && matchMedia(reducedQuery).matches;

const pops = new WeakMap<Element, ReturnType<typeof animate>>();

type Playback = ReturnType<typeof animate>;
const exits = new WeakMap<Element, { play: Playback; token: object }>();

/** Corre `fn` después de que Motion termine de commitear sus estilos finales. */
export function afterCommit(fn: () => void) {
  requestAnimationFrame(() => requestAnimationFrame(fn));
}

/** Cancela una salida en curso y limpia los estilos inline que haya dejado. */
export function cancelExit(el: Element | null, props: readonly string[] = ['opacity', 'transform']) {
  if (!(el instanceof HTMLElement)) return;
  const active = exits.get(el);
  if (active) {
    exits.delete(el);
    active.play.stop();
  }
  for (const prop of props) el.style.removeProperty(prop);
}

/**
 * Pop de resorte para un control puntual (escala desde 1 hasta el reposo `end`).
 * Corta cualquier pop anterior del mismo elemento, ignora el movimiento reducido
 * y limpia el transform inline al terminar para no pisar el estado en CSS.
 */
export function pop(el: Element | null, end = 1, reduced = prefersReduced()) {
  const options = popOptions(reduced);
  if (!el || !options) return;
  pops.get(el)?.stop();
  const node = el as HTMLElement | SVGElement;
  node.style.setProperty('transition', 'none');
  const peak = end + 0.12;
  const play = animate(node, { scale: [1, peak, end] }, options);
  pops.set(el, play);
  void play.then(() => {
    if (pops.get(el) !== play) return;
    pops.delete(el);
    node.style.removeProperty('transform');
    node.style.removeProperty('transition');
  });
}

export type ExitMode = 'collapse' | 'fade';

/**
 * Saca un elemento de escena antes de aplicar el cambio en el store.
 * `exit(el, done)` desvanece y colapsa la altura (~180 ms ease-out), limpia los
 * estilos inline y recién ahí llama a `done`; con movimiento reducido llama a
 * `done` en el acto. `mode: 'fade'` solo desvanece y baja un poco (toast).
 */
export function useExit() {
  return useCallback((el: Element | null, done: () => void, mode: ExitMode = 'collapse') => {
    const timing = exitTiming(prefersReduced());
    if (!(el instanceof HTMLElement) || !timing.animate) {
      done();
      return;
    }
    const options = { duration: timing.duration, ease: timing.ease };
    const previous = exits.get(el);
    if (previous) {
      exits.delete(el);
      previous.play.stop();
    }
    const token = {};
    const finish = (props: readonly string[]) => {
      if (exits.get(el)?.token !== token) return;
      afterCommit(() => {
        if (exits.get(el)?.token !== token) return;
        exits.delete(el);
        for (const prop of props) el.style.removeProperty(prop);
        done();
      });
    };
    if (mode === 'fade') {
      const play = animate(el, { opacity: [1, 0], y: [0, 12] }, options);
      exits.set(el, { play, token });
      void play.then(() => finish(['opacity', 'transform']));
      return;
    }
    const cs = getComputedStyle(el);
    const height = el.offsetHeight;
    const padTop = parseFloat(cs.paddingTop) || 0;
    const padBottom = parseFloat(cs.paddingBottom) || 0;
    const marginBottom = parseFloat(cs.marginBottom) || 0;
    el.style.overflow = 'hidden';
    el.style.minHeight = '0px';
    el.style.pointerEvents = 'none';
    const play = animate(
      el,
      {
        opacity: [1, 0],
        height: [height, 0],
        paddingTop: [padTop, 0],
        paddingBottom: [padBottom, 0],
        marginBottom: [marginBottom, 0],
      },
      options,
    );
    exits.set(el, { play, token });
    void play.then(() => finish([
      'overflow',
      'min-height',
      'pointer-events',
      'opacity',
      'height',
      'padding-top',
      'padding-bottom',
      'margin-bottom',
    ]));
  }, []);
}
