import { useState } from 'react';
import { Mail, MailOpen } from 'lucide-react';
import { capital, longDate, monthName, today } from '../lib/dates.ts';
import { letterFor } from '../lib/year.ts';
import { useStore } from '../lib/store.tsx';
import { SectionMark, WeekStrip } from './parts.tsx';

const DAILY = [['thanks', 'Tres cosas que agradezco'], ['best', 'Lo mejor del día'], ['release', 'Lo que quiero soltar']] as const;
const MONTHLY = [['kept', '¿Qué te hizo bien este mes?'], ['learned', '¿Qué aprendiste, aunque haya costado?'], ['next', '¿Qué te llevás al mes que viene?']] as const;

export function Diario() {
  const { state, update } = useStore();
  const [date, setDate] = useState(today);
  const month = date.slice(0, 7);
  const { letter } = state;
  // La carta dice a qué diciembre va: el de este año o el que viene (desde el 8/12).
  const carta = letterFor();
  return (
    <>
      <header className="view-head"><SectionMark id="diario" /><h1>Mi diario</h1><p>{longDate(date)}</p></header>
      <WeekStrip date={date} onPick={setDate} />
      <div className="cols diary-cols">
        <section className="panel journal">
          <h2>Un ratito para vos</h2>
          {DAILY.map(([k, q]) => <label key={k}>{q}<textarea rows={3} maxLength={2000} value={state.days[date]?.[k] ?? ''} onChange={(e) => update((s) => { s.days[date] = { ...s.days[date], [k]: e.target.value }; })} /></label>)}
          <p className="soft">Se guarda solo.</p>
        </section>
        <section className="panel letter">
          <h2>{carta.label}</h2>
          <p className="soft">Escribila hoy, abrila en diciembre de {carta.year}.</p>
          {letter.sealed ? (
            <div className="sealed"><Mail /><p>Tu carta está guardada. La idea es abrirla en diciembre de {carta.year}.</p><button className="btn ghost small" onClick={() => update((s) => { s.letter.sealed = false; })}><MailOpen />Abrirla</button></div>
          ) : (
            <><label>Contale a tu yo de diciembre de {carta.year} qué esperás de este año<textarea rows={6} maxLength={6000} value={letter.text} onChange={(e) => update((s) => { s.letter.text = e.target.value; })} /></label><button className="btn small" disabled={!letter.text.trim()} onClick={() => update((s) => { s.letter.sealed = true; })}><Mail />Guardar en el sobre</button></>
          )}
        </section>
        <section className="panel journal">
          <h2>Cierre de {monthName(date)}</h2>
          {MONTHLY.map(([k, q]) => <label key={k}>{q}<textarea rows={2} maxLength={2000} aria-label={`${capital(monthName(date))}: ${q}`} value={state.months[month]?.[k] ?? ''} onChange={(e) => update((s) => { s.months[month] = { ...s.months[month], [k]: e.target.value }; })} /></label>)}
        </section>
      </div>
    </>
  );
}
