import { useState, type ChangeEvent } from 'react';
import { Download, ImagePlus } from 'lucide-react';
import { ART } from '../lib/art.ts';
import { backend } from '../lib/backend.ts';
import { FORMATS, TONES, renderBoard, shrinkPhoto, type Format } from '../lib/board.ts';
import { AREAS, BOARD_IDS, uid, type BoardId, type Cell, type Tone } from '../lib/model.ts';
import { saveFile } from '../lib/save.ts';
import { swapCells } from '../lib/swap.ts';
import { useStore } from '../lib/store.tsx';
import { Art, Board, Dialog, Piece } from '../ui.tsx';
import { SectionMark } from './parts.tsx';

const nameOf = (b: BoardId) => (b === 'portada' ? 'Portada' : AREAS[b].name);

function CellEditor({ cell, index, count, onMove, onChange, onClose }: { cell: Cell; index: number; count: number; onMove: (to: number) => void; onChange: (c: Cell) => void; onClose: () => void }) {
  const { say } = useStore();
  const [tab, setTab] = useState<'photo' | 'text' | 'art'>(cell.kind);
  const [text, setText] = useState(cell.kind === 'text' ? cell.text : '');
  const [tone, setTone] = useState<Tone>(cell.kind === 'text' ? cell.tone : 'frambuesa');
  const [busy, setBusy] = useState(false);
  async function upload(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    setBusy(true);
    try {
      const id = uid();
      await backend.putPhoto(id, await shrinkPhoto(file));
      onChange({ kind: 'photo', id, x: 50, y: 50 });
    } catch (err) {
      say((err as Error).message);
    }
    setBusy(false);
  }
  return (
    <Dialog title="Cambiar esta pieza" onClose={onClose}>
      <div className="stack">
        <label>Mover a…
          <select value={index} onChange={(e) => { const to = Number(e.target.value); if (to !== index) { onMove(to); onClose(); } }}>
            {Array.from({ length: count }, (_, i) => <option key={i} value={i}>Pieza {i + 1}</option>)}
          </select>
        </label>
      </div>
      <div className="segmented">{([['photo', 'Foto'], ['text', 'Frase'], ['art', 'Dibujo']] as const).map(([id, n]) => <button key={id} aria-pressed={tab === id} onClick={() => setTab(id)}>{n}</button>)}</div>
      {tab === 'photo' && (
        <div className="stack">
          {cell.kind === 'photo' && (
            <>
              <div className="crop"><Piece cell={cell} /></div>
              <label>Mover a lo ancho<input type="range" value={cell.x} onChange={(e) => onChange({ ...cell, x: +e.target.value })} /></label>
              <label>Mover a lo alto<input type="range" value={cell.y} onChange={(e) => onChange({ ...cell, y: +e.target.value })} /></label>
            </>
          )}
          <label className="upload"><ImagePlus />{busy ? 'Preparando la foto…' : cell.kind === 'photo' ? 'Elegir otra foto' : 'Elegir una foto'}<input type="file" accept="image/*" onChange={upload} disabled={busy} /></label>
          <p className="soft">La achicamos en tu dispositivo antes de guardarla. Solo se ve desde tu cuenta.</p>
        </div>
      )}
      {tab === 'text' && (
        <form className="stack" onSubmit={(e) => { e.preventDefault(); if (text.trim()) { onChange({ kind: 'text', text: text.trim(), tone }); onClose(); } }}>
          <label>Tu frase<input value={text} onChange={(e) => setText(e.target.value)} maxLength={60} placeholder="Corta, como un cartelito" /></label>
          <fieldset className="tones"><legend>Color</legend>{(Object.keys(TONES) as Tone[]).map((t) => <button type="button" key={t} aria-pressed={tone === t} aria-label={t} style={{ background: TONES[t][0], color: TONES[t][1] }} onClick={() => setTone(t)}>Aa</button>)}</fieldset>
          <button className="btn wide" disabled={!text.trim()}>Poner la frase</button>
        </form>
      )}
      {tab === 'art' && <div className="art-grid">{Object.keys(ART).map((a) => <button key={a} aria-pressed={cell.kind === 'art' && cell.art === a} onClick={() => { onChange({ kind: 'art', art: a }); onClose(); }}><Art name={a} /></button>)}</div>}
    </Dialog>
  );
}

export function Vision() {
  const { state, update, say, preview } = useStore();
  const [board, setBoard] = useState<BoardId>('portada');
  const [format, setFormat] = useState<Format>(preview ? 'celu' : innerWidth < 700 ? 'celu' : 'compu');
  const [picked, setPicked] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const cells = state.boards[board];

  const change = (i: number, next: Cell) => {
    const old = cells[i];
    if (old.kind === 'photo' && (next.kind !== 'photo' || next.id !== old.id)) void backend.dropPhoto(old.id).catch(() => {});
    update((s) => { s.boards[board][i] = next; });
  };
  const swap = (from: number, to: number) => {
    if (from === to) return;
    update((s) => { s.boards[board] = swapCells(s.boards[board], from, to); });
  };
  async function download() {
    setBusy(true);
    try {
      await saveFile(await renderBoard(cells, format, backend.photoUrl), `visionbook-${board}-${format}.png`);
      say('Listo, tu tablero ya está descargado.');
    } catch (e) {
      say((e as Error).message);
    }
    setBusy(false);
  }
  return (
    <>
      <header className="view-head"><SectionMark id="vision" /><h1>Tu vision board</h1><p>Tocá una pieza para poner tu foto, una frase o un dibujo.</p></header>
      <div className="chips" role="group" aria-label="Tablero">{BOARD_IDS.map((b) => <button key={b} aria-pressed={b === board} onClick={() => setBoard(b)}>{nameOf(b)}</button>)}</div>
      <div className="board-tools">
        <div className="segmented" role="group" aria-label="Formato">{(Object.keys(FORMATS) as Format[]).map((f) => <button key={f} aria-pressed={f === format} onClick={() => setFormat(f)}>{FORMATS[f].name}</button>)}</div>
        <button className="btn small" onClick={download} disabled={busy}><Download />{busy ? 'Armando…' : 'Descargar'}</button>
      </div>
      <div className="board-stage" data-format={format}><Board cells={cells} format={format} onPick={setPicked} onSwap={swap} /></div>
      {picked !== null && <CellEditor cell={cells[picked]} index={picked} count={cells.length} onMove={(to) => { if (picked !== null) swap(picked, to); }} onChange={(c) => change(picked, c)} onClose={() => setPicked(null)} />}
    </>
  );
}
