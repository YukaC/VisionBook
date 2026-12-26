import { useEffect, useLayoutEffect, useRef, useState, type PointerEvent as ReactPointerEvent, type ReactNode } from 'react';
import { animate } from 'motion';
import { X } from 'lucide-react';
import { ART, artUrl } from './lib/art.ts';
import { rubberband, shouldDismiss } from './lib/gesture.ts';
import { backend } from './lib/backend.ts';
import { FORMATS, TONES, frames, type Format } from './lib/board.ts';
import { DRAG_THRESHOLD, dragStarted, hitPiece } from './lib/swap.ts';
import { AREAS, type Area, type Cell } from './lib/model.ts';
import { afterCommit } from './lib/presence.tsx';

export const Logo = () => (
  <span className="logo">
    <svg viewBox="0 0 32 32" aria-hidden="true"><path d="M16 29V14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /><path d="M16 19C8 20 3 15 3 7c8-1 13 4 13 12Z" fill="var(--coral)" /><path d="M16 15c0-7 5-12 13-12 1 8-5 13-13 12Z" fill="var(--manteca)" /><path d="M9 29h14" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" /></svg>
    VisionBook
  </span>
);

/** La planta crece con el avance (0 a 1) y florece al llegar. */
export function Plant({ value, label }: { value: number; label: string }) {
  const v = Math.max(0, Math.min(1, value));
  const top = 124 - 88 * (0.12 + v * 0.88);
  const pairs = [0.12, 0.36, 0.6, 0.84];
  return (
    <svg className="plant" viewBox="0 0 160 176" role="img" aria-label={label}>
      <ellipse cx="80" cy="168" rx="46" ry="5" fill="var(--sombra)" />
      <path d={`M80 126Q${80 + 5 * v} ${(126 + top) / 2} 80 ${top}`} fill="none" stroke="var(--hoja)" strokeWidth="4" strokeLinecap="round" />
      {pairs.map((p, i) => {
        const y = 124 - 88 * (0.12 + p * 0.8);
        const s = v >= p ? 1 - i * 0.14 : 0;
        return (
          <g key={p} className="leafpair" style={{ transform: `translate(80px, ${y}px) scale(${s})` }}>
            <path d="M0 0c-18 3-33-7-36-24C-17-26-2-17 0 0Z" fill="var(--hoja)" />
            <path d="M0 0c18 3 33-7 36-24C17-26 2-17 0 0Z" fill="var(--hoja-clara)" />
          </g>
        );
      })}
      <g className="leafpair" style={{ transform: `translate(80px, ${top}px) scale(${v >= 1 ? 1 : 0})` }}>
        {[0, 72, 144, 216, 288].map((a) => <ellipse key={a} cy="-13" rx="8.5" ry="13" fill="var(--coral)" transform={`rotate(${a})`} />)}
        <circle r="7" fill="var(--manteca)" />
      </g>
      <path d="M48 126h64l-8 40H56Z" fill="var(--fram)" />
      <path d="M43 119h74v13H43z" fill="var(--coral)" />
    </svg>
  );
}

export const Art = ({ name }: { name: string }) => <img src={artUrl(name)} alt={ART[name]?.name ?? ''} draggable={false} />;

function Photo({ cell }: { cell: Extract<Cell, { kind: 'photo' }> }) {
  const [url, setUrl] = useState('');
  useEffect(() => {
    let on = true;
    void backend.photoUrl(cell.id).then((u) => on && setUrl(u), () => {});
    return () => { on = false; };
  }, [cell.id]);
  return url ? <img src={url} alt="Tu foto" style={{ objectPosition: `${cell.x}% ${cell.y}%` }} draggable={false} /> : null;
}

export function Piece({ cell }: { cell: Cell }) {
  if (cell.kind === 'art') return <Art name={cell.art} />;
  if (cell.kind === 'photo') return <Photo cell={cell} />;
  const [bg, ink] = TONES[cell.tone];
  // Tamaño según el largo del texto y de su palabra más larga, para que siempre entre en la pieza.
  const byArea = Math.min(24, 85 / Math.sqrt(cell.text.length));
  const byWord = 84 / (0.62 * Math.max(...cell.text.split(/\s+/).map((x) => x.length)));
  return <span className="piece-text" style={{ background: bg, color: ink, fontSize: `min(${byArea}cqmin, ${byWord}cqw)` }}><span>{cell.text}</span></span>;
}

type BoardDrag = {
  id: number;
  from: number;
  pointerType: string;
  startX: number;
  startY: number;
  baseX: number;
  baseY: number;
  active: boolean;
  moved: boolean;
  timer: number;
  liveX: number;
  liveY: number;
  target: number;
  lastX: number;
  lastY: number;
  lastT: number;
  vx: number;
  vy: number;
};

type PendingFlip = {
  from: number;
  to: number;
  draggedDX: number;
  draggedDY: number;
  targetDX: number;
  targetDY: number;
  vx: number;
  vy: number;
};

/** Live transform of an element, or null when it has none. */
function liveTransform(el: Element) {
  const t = getComputedStyle(el).transform;
  return t && t !== 'none' ? t : null;
}

const TOUCH_HOLD = 250;

export function Board({ cells, format, onPick, onSwap }: { cells: Cell[]; format: Format; onPick?: (i: number) => void; onSwap?: (from: number, to: number) => void }) {
  const [w, h] = FORMATS[format].size;
  const fs = frames(format);
  const editable = !!onPick;
  const boardRef = useRef<HTMLDivElement>(null);
  const pieceRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const anims = useRef(new Map<number, Playback>());
  const drag = useRef<BoardDrag | null>(null);
  const pendingFlip = useRef<PendingFlip | null>(null);
  const suppressClick = useRef(false);

  useEffect(() => () => {
    const d = drag.current;
    if (d) clearTimeout(d.timer);
    for (const a of anims.current.values()) a.stop();
    anims.current.clear();
  }, []);

  const markTarget = (index: number) => {
    for (const node of pieceRefs.current) node?.removeAttribute('data-target');
    if (index >= 0) pieceRefs.current[index]?.setAttribute('data-target', '');
  };

  /** Springs a piece from its live offset back to its slot (or snaps with reduced motion). */
  const settle = (i: number, node: HTMLButtonElement, dx: number, dy: number, fromScale: number, vx: number, vy: number) => {
    anims.current.get(i)?.stop();
    anims.current.delete(i);
    if (matchMedia(REDUCED_QUERY).matches) {
      node.style.transform = '';
      node.style.zIndex = '';
      return;
    }
    node.style.transform = `translate(${dx}px, ${dy}px) scale(${fromScale})`;
    const spring = (velocity: number) => ({ type: 'spring' as const, bounce: 0, duration: 0.35, velocity });
    const play = animate(node, { x: [dx, 0], y: [dy, 0], scale: [fromScale, 1] }, { x: spring(vx), y: spring(vy), scale: spring(0) });
    anims.current.set(i, play);
    void play.then(() => {
      if (anims.current.get(i) !== play) return;
      afterCommit(() => {
        if (anims.current.get(i) !== play) return;
        anims.current.delete(i);
        node.style.removeProperty('transform');
        node.style.removeProperty('z-index');
      });
    });
  };

  // FLIP after a swap: the dragged content flies from its live spot to the
  // target slot and the target content flies to the old slot.
  useLayoutEffect(() => {
    const p = pendingFlip.current;
    pendingFlip.current = null;
    if (!p) return;
    const toNode = pieceRefs.current[p.to];
    const fromNode = pieceRefs.current[p.from];
    if (toNode) settle(p.to, toNode, p.draggedDX, p.draggedDY, 1.04, p.vx, p.vy);
    if (fromNode) settle(p.from, fromNode, p.targetDX, p.targetDY, 1, 0, 0);
  }, [cells]);

  const onPointerDown = (e: ReactPointerEvent<HTMLButtonElement>, i: number) => {
    if (e.button !== 0 || drag.current) return;
    const node = e.currentTarget;
    const from = i;
    suppressClick.current = false;
    anims.current.get(from)?.stop();
    anims.current.delete(from);
    const frozen = liveTransform(node);
    if (frozen) node.style.transform = frozen;
    const m = frozen ? new DOMMatrixReadOnly(frozen) : null;
    const baseX = m?.m41 ?? 0;
    const baseY = m?.m42 ?? 0;
    const pointerType = e.pointerType || 'mouse';
    const d: BoardDrag = {
      id: e.pointerId, from, pointerType, startX: e.clientX, startY: e.clientY, baseX, baseY,
      active: false, moved: false, timer: 0, liveX: baseX, liveY: baseY, target: -1,
      lastX: e.clientX, lastY: e.clientY, lastT: performance.now(), vx: 0, vy: 0,
    };
    // Touch scrolls the page (touch-action: pan-y): hold ~250ms to lift the
    // piece, then drag; moving before that cancels and lets the page scroll.
    if (pointerType === 'touch') {
      d.timer = window.setTimeout(() => {
        if (drag.current !== d) return;
        d.active = true;
        node.dataset.dragging = '';
        node.style.transform = `translate(${d.baseX}px, ${d.baseY}px) scale(1.04)`;
      }, TOUCH_HOLD);
    }
    drag.current = d;
    try { node.setPointerCapture(e.pointerId); } catch { /* pointer unavailable */ }
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLButtonElement>) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    const node = e.currentTarget;
    const dx = e.clientX - d.startX;
    const dy = e.clientY - d.startY;
    if (!d.active) {
      if (d.pointerType === 'touch') {
        if (dragStarted(dx, dy, DRAG_THRESHOLD)) {
          clearTimeout(d.timer);
          drag.current = null;
          try { node.releasePointerCapture(e.pointerId); } catch { /* already released */ }
          suppressClick.current = true;
        }
        return;
      }
      if (!dragStarted(dx, dy, DRAG_THRESHOLD)) return;
      d.active = true;
      node.dataset.dragging = '';
    }
    d.moved = true;
    const now = performance.now();
    const dt = now - d.lastT;
    if (dt > 0) {
      d.vx = d.vx * 0.6 + ((e.clientX - d.lastX) / dt) * 1000 * 0.4;
      d.vy = d.vy * 0.6 + ((e.clientY - d.lastY) / dt) * 1000 * 0.4;
      d.lastX = e.clientX;
      d.lastY = e.clientY;
      d.lastT = now;
    }
    const board = boardRef.current;
    if (!board) return;
    const b = board.getBoundingClientRect();
    const frame = fs[d.from];
    const slotLeft = frame.x * b.width;
    const slotTop = frame.y * b.height;
    const slotW = frame.w * b.width;
    const slotH = frame.h * b.height;
    let liveX = d.baseX + dx;
    let liveY = d.baseY + dy;
    // Rubber-band only once the piece itself pushes past the board edge.
    const localLeft = slotLeft + liveX;
    const localTop = slotTop + liveY;
    if (localLeft < 0) liveX += -rubberband(-localLeft, b.width) - localLeft;
    else if (localLeft + slotW > b.width) {
      const over = localLeft + slotW - b.width;
      liveX += rubberband(over, b.width) - over;
    }
    if (localTop < 0) liveY += -rubberband(-localTop, b.height) - localTop;
    else if (localTop + slotH > b.height) {
      const over = localTop + slotH - b.height;
      liveY += rubberband(over, b.height) - over;
    }
    d.liveX = liveX;
    d.liveY = liveY;
    node.style.transform = `translate(${liveX}px, ${liveY}px) scale(1.04)`;
    let hit = hitPiece({ x: (e.clientX - b.left) / b.width, y: (e.clientY - b.top) / b.height }, fs);
    if (hit === d.from) hit = -1;
    if (hit !== d.target) {
      d.target = hit;
      markTarget(hit);
    }
  };

  const endDrag = (e: ReactPointerEvent<HTMLButtonElement>, cancelled: boolean) => {
    const d = drag.current;
    if (!d || d.id !== e.pointerId) return;
    clearTimeout(d.timer);
    drag.current = null;
    const node = e.currentTarget;
    const i = d.from;
    delete node.dataset.dragging;
    markTarget(-1);
    try { node.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    if (!d.active) {
      if (d.baseX !== 0 || d.baseY !== 0) settle(i, node, d.baseX, d.baseY, 1, 0, 0);
      return;
    }
    if (d.moved) suppressClick.current = true;
    const board = boardRef.current;
    const target = !cancelled && d.target >= 0 && d.target !== i ? d.target : -1;
    if (target >= 0 && onSwap && board) {
      const b = board.getBoundingClientRect();
      const a = fs[i];
      const z = fs[target];
      const fromLeft = a.x * b.width;
      const fromTop = a.y * b.height;
      const toLeft = z.x * b.width;
      const toTop = z.y * b.height;
      node.style.transform = '';
      if (!matchMedia(REDUCED_QUERY).matches) {
        pendingFlip.current = {
          from: i,
          to: target,
          draggedDX: (fromLeft + d.liveX) - toLeft,
          draggedDY: (fromTop + d.liveY) - toTop,
          targetDX: toLeft - fromLeft,
          targetDY: toTop - fromTop,
          vx: cancelled ? 0 : d.vx,
          vy: cancelled ? 0 : d.vy,
        };
      }
      onSwap(i, target);
      return;
    }
    settle(i, node, d.liveX, d.liveY, 1.04, cancelled ? 0 : d.vx, cancelled ? 0 : d.vy);
  };

  if (!editable) {
    return (
      <div className="board" data-format={format} style={{ aspectRatio: `${w} / ${h}` }}>
        {cells.map((cell, i) => {
          const style = { left: `${fs[i].x * 100}%`, top: `${fs[i].y * 100}%`, width: `${fs[i].w * 100}%`, height: `${fs[i].h * 100}%` };
          return <div key={i} className="piece" style={style}><Piece cell={cell} /></div>;
        })}
      </div>
    );
  }
  return (
    <div ref={boardRef} className="board" data-format={format} data-editable="" style={{ aspectRatio: `${w} / ${h}` }}>
      {cells.map((cell, i) => {
        const style = { left: `${fs[i].x * 100}%`, top: `${fs[i].y * 100}%`, width: `${fs[i].w * 100}%`, height: `${fs[i].h * 100}%` };
        return (
          <button
            key={i}
            ref={(el) => { pieceRefs.current[i] = el; }}
            className="piece"
            style={style}
            onClick={(e) => {
              if (suppressClick.current) {
                suppressClick.current = false;
                e.preventDefault();
                return;
              }
              onPick(i);
            }}
            onPointerDown={(e) => onPointerDown(e, i)}
            onPointerMove={onPointerMove}
            onPointerUp={(e) => endDrag(e, false)}
            onPointerCancel={(e) => endDrag(e, true)}
            aria-label={`Cambiar pieza ${i + 1}`}
          >
            <Piece cell={cell} />
          </button>
        );
      })}
    </div>
  );
}

export const AreaTag = ({ area }: { area: Area }) => <span className="area" data-area={area}>{AREAS[area].short}</span>;

export const Bar = ({ value, area, label }: { value: number; area?: Area; label: string }) => (
  <div className="bar" data-area={area} role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${value * 100}%` }} /></div>
);

const MOBILE_QUERY = '(max-width: 600px)';
const REDUCED_QUERY = '(prefers-reduced-motion: reduce)';
// Critically damped spring (bounce 0 === damping ratio 1).
const SPRING = { type: 'spring', bounce: 0, duration: 0.35 } as const;
const FADE = 0.15;
const CLOSE_EASE = [0.32, 0.72, 0, 1] as const;

/** Live translateY of a dialog, read from its computed transform. */
function liveY(el: Element) {
  const t = getComputedStyle(el).transform;
  if (!t || t === 'none') return 0;
  return new DOMMatrixReadOnly(t).m42;
}

type Playback = ReturnType<typeof animate>;
type Drag = { id: number; grab: number; start: number; lastT: number; lastY: number; v: number };

/**
 * Modal dialog over <dialog>.showModal(): bottom sheet with drag-to-close on
 * mobile (max-width 600px), scale+fade from the trigger on desktop, 150ms
 * cross-fade when the person prefers reduced motion. Only transform/opacity.
 */
export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  const anim = useRef<Playback | null>(null);
  const closing = useRef(false);
  const live = useRef(0);
  const drag = useRef<Drag | null>(null);
  const closeRef = useRef(onClose);
  closeRef.current = onClose;
  const restore = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const el = ref.current!;
    const reduced = matchMedia(REDUCED_QUERY).matches;
    const mobile = matchMedia(MOBILE_QUERY).matches;
    const trigger = document.activeElement instanceof HTMLElement && document.activeElement !== document.body ? document.activeElement : null;
    restore.current = trigger;
    el.showModal();
    if (reduced) {
      anim.current = animate(el, { opacity: [0, 1] }, { duration: FADE, ease: 'easeOut' });
    } else if (mobile) {
      live.current = el.offsetHeight || window.innerHeight;
      anim.current = animate(el, { y: [live.current, 0], opacity: [0, 1] }, SPRING);
    } else {
      if (trigger) {
        // Grow from the control that opened it when that point is inside the dialog.
        const box = el.getBoundingClientRect();
        const from = trigger.getBoundingClientRect();
        const x = Math.min(Math.max(from.left + from.width / 2 - box.left, 0), box.width);
        const y = Math.min(Math.max(from.top + from.height / 2 - box.top, 0), box.height);
        el.style.transformOrigin = `${x}px ${y}px`;
      }
      anim.current = animate(el, { opacity: [0, 1], scale: [0.94, 1] }, SPRING);
    }
    const started = anim.current;
    void started.then(() => { if (anim.current === started) { anim.current = null; live.current = 0; el.style.transform = ''; } });
    return () => {
      started.stop();
      anim.current?.stop();
      el.close();
      // Native focus restore fails once the dialog is detached: hand focus back to the trigger.
      const back = restore.current;
      if (back?.isConnected && !document.querySelector('dialog[open]')) back.focus();
    };
  }, []);

  /** Animated close. Interruptible: grabbing mid-close stops it from the live value. */
  const requestClose = () => {
    const el = ref.current;
    if (!el || closing.current) return;
    closing.current = true;
    const reduced = matchMedia(REDUCED_QUERY).matches;
    const mobile = matchMedia(MOBILE_QUERY).matches;
    anim.current?.stop();
    el.dataset.closing = '';
    let playback: Playback;
    if (reduced) playback = animate(el, { opacity: [1, 0] }, { duration: FADE, ease: 'easeIn' });
    else if (mobile) playback = animate(el, { y: [liveY(el), el.offsetHeight || window.innerHeight] }, { duration: 0.22, ease: CLOSE_EASE });
    else playback = animate(el, { opacity: [1, 0], scale: [1, 0.96] }, { duration: FADE, ease: 'easeIn' });
    anim.current = playback;
    void playback.then(() => { if (anim.current === playback) closeRef.current(); });
  };

  const onPointerDown = (e: ReactPointerEvent<HTMLElement>) => {
    if (e.button !== 0 || drag.current || (e.target as HTMLElement).closest('button')) return;
    if (matchMedia(REDUCED_QUERY).matches || !matchMedia(MOBILE_QUERY).matches) return;
    const el = ref.current;
    if (!el) return;
    anim.current?.stop();
    anim.current = null;
    closing.current = false;
    delete el.dataset.closing;
    const current = liveY(el);
    live.current = current;
    el.style.transform = `translateY(${current}px)`;
    drag.current = { id: e.pointerId, grab: e.clientY, start: current, lastT: performance.now(), lastY: e.clientY, v: 0 };
    el.dataset.dragging = '';
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onPointerMove = (e: ReactPointerEvent<HTMLElement>) => {
    const d = drag.current;
    const el = ref.current;
    if (!d || !el || e.pointerId !== d.id) return;
    const height = el.offsetHeight || window.innerHeight;
    let next = d.start + (e.clientY - d.grab);
    if (next < 0) next = rubberband(next, height);
    const now = performance.now();
    const dt = now - d.lastT;
    if (dt > 0) {
      d.v = d.v * 0.6 + ((e.clientY - d.lastY) / dt) * 1000 * 0.4;
      d.lastT = now;
      d.lastY = e.clientY;
    }
    live.current = next;
    el.style.transform = `translateY(${next}px)`;
  };

  const onPointerEnd = (e: ReactPointerEvent<HTMLElement>, cancelled: boolean) => {
    const d = drag.current;
    const el = ref.current;
    if (!d || !el || e.pointerId !== d.id) return;
    drag.current = null;
    delete el.dataset.dragging;
    try { e.currentTarget.releasePointerCapture(e.pointerId); } catch { /* already released */ }
    const height = el.offsetHeight || window.innerHeight;
    const idle = performance.now() - d.lastT;
    const velocity = cancelled || idle > 100 ? 0 : d.v;
    const offset = live.current;
    anim.current?.stop();
    if (!cancelled && shouldDismiss({ offset, velocity, height })) {
      closing.current = true;
      const down: Playback = animate(el, { y: [offset, height] }, { duration: 0.22, ease: CLOSE_EASE });
      anim.current = down;
      void down.then(() => { if (anim.current === down) closeRef.current(); });
      return;
    }
    const back: Playback = animate(el, { y: [offset, 0] }, { ...SPRING, velocity });
    anim.current = back;
    void back.then(() => {
      if (anim.current !== back) return;
      anim.current = null;
      live.current = 0;
      el.style.transform = '';
      el.style.opacity = '';
    });
  };

  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); requestClose(); }} onClick={(e) => { if (e.target === ref.current) requestClose(); }}>
      <div className="dialog-in">
        <header
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={(e) => onPointerEnd(e, false)}
          onPointerCancel={(e) => onPointerEnd(e, true)}
        >
          <span className="sheet-grip" aria-hidden="true" />
          <h2>{title}</h2>
          <button className="icon-btn" onClick={requestClose} aria-label="Cerrar"><X /></button>
        </header>
        {children}
      </div>
    </dialog>
  );
}
