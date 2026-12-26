const pad = (n: number) => String(n).padStart(2, '0');
export const iso = (d: Date) => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const today = () => iso(new Date());
export const parse = (s: string) => {
  const [y, m, d] = s.split('-').map(Number);
  return new Date(y, m - 1, d);
};
export const addDays = (s: string, n: number) => {
  const d = parse(s);
  d.setDate(d.getDate() + n);
  return iso(d);
};
/** 0 = lunes … 6 = domingo */
export const weekday = (s: string) => (parse(s).getDay() + 6) % 7;
export const weekOf = (s: string) => {
  const monday = addDays(s, -weekday(s));
  return Array.from({ length: 7 }, (_, i) => addDays(monday, i));
};
export const DAYS = ['Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb', 'Dom'];
export const MONTHS = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
export const capital = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);
export const longDate = (s: string) =>
  capital(new Intl.DateTimeFormat('es-AR', { weekday: 'long', day: 'numeric', month: 'long' }).format(parse(s)));
export const dayNumber = (s: string) => Number(s.slice(8));
export const monthName = (s: string) => MONTHS[Number(s.slice(5, 7)) - 1];
