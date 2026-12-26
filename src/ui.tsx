import { useEffect, useRef, useState, type ReactNode } from 'react';
import { X } from 'lucide-react';
import { ART, artUrl } from './lib/art.ts';
import { backend } from './lib/backend.ts';
import { FORMATS, TONES, frames, type Format } from './lib/board.ts';
import { AREAS, type Area, type Cell } from './lib/model.ts';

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

export function Board({ cells, format, onPick }: { cells: Cell[]; format: Format; onPick?: (i: number) => void }) {
  const [w, h] = FORMATS[format].size;
  const fs = frames(format);
  return (
    <div className="board" data-format={format} style={{ aspectRatio: `${w} / ${h}` }}>
      {cells.map((cell, i) => {
        const style = { left: `${fs[i].x * 100}%`, top: `${fs[i].y * 100}%`, width: `${fs[i].w * 100}%`, height: `${fs[i].h * 100}%` };
        return onPick
          ? <button key={i} className="piece" style={style} onClick={() => onPick(i)} aria-label={`Cambiar pieza ${i + 1}`}><Piece cell={cell} /></button>
          : <div key={i} className="piece" style={style}><Piece cell={cell} /></div>;
      })}
    </div>
  );
}

export const AreaTag = ({ area }: { area: Area }) => <span className="area" data-area={area}>{AREAS[area].short}</span>;

export const Bar = ({ value, area, label }: { value: number; area?: Area; label: string }) => (
  <div className="bar" data-area={area} role="progressbar" aria-label={label} aria-valuenow={Math.round(value * 100)} aria-valuemin={0} aria-valuemax={100}><i style={{ width: `${value * 100}%` }} /></div>
);

export function Dialog({ title, onClose, children }: { title: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const el = ref.current!;
    el.showModal();
    return () => el.close();
  }, []);
  return (
    <dialog ref={ref} aria-label={title} onCancel={(e) => { e.preventDefault(); onClose(); }} onClick={(e) => { if (e.target === ref.current) onClose(); }}>
      <div className="dialog-in">
        <header><h2>{title}</h2><button className="icon-btn" onClick={onClose} aria-label="Cerrar"><X /></button></header>
        {children}
      </div>
    </dialog>
  );
}
