/** Mes (0–11) y día en que arranca el cuaderno del año que entra. */
export const ROLLOVER_MONTH = 11;
export const ROLLOVER_DAY = 8;

/**
 * Año objetivo del cuaderno: desde el 8 de diciembre (segunda semana) ya se
 * arma el año que entra; antes de esa fecha, el año en curso.
 */
export function targetYear(now: Date = new Date()): number {
  const year = now.getFullYear();
  const month = now.getMonth();
  const pastRollover = month > ROLLOVER_MONTH || (month === ROLLOVER_MONTH && now.getDate() >= ROLLOVER_DAY);
  return pastRollover ? year + 1 : year;
}

/** El año objetivo como texto, para títulos, portada y cartas. */
export const yearLabel = (year: number = targetYear()): string => String(year);

export type LetterFor = {
  /** Año de diciembre en que se abre el sobre. */
  year: number;
  /** true si ese diciembre es el de este mismo año; false si es el que viene. */
  thisDecember: boolean;
  /** Título del sobre, explícito sobre a qué diciembre va. */
  label: string;
};

/** A qué diciembre va la carta sellada: el de este año o el que viene (desde el 8/12). */
export function letterFor(now: Date = new Date()): LetterFor {
  const year = targetYear(now);
  const thisDecember = year === now.getFullYear();
  return {
    year,
    thisDecember,
    label: thisDecember
      ? `Carta para este diciembre (diciembre de ${year})`
      : `Carta para diciembre de ${year}, el que viene`,
  };
}
