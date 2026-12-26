export const VIEW_IDS = ['hoy', 'metas', 'habitos', 'vision', 'diario'] as const;
export type PrimaryView = (typeof VIEW_IDS)[number];
export type ViewId = PrimaryView | 'ajustes';
export type HoyMode = 'dia' | 'semana';
export type Route = { view: ViewId; mode: HoyMode };

/** Rutas de la app. Las viejas `inicio` y `semana` siguen vivas y caen en Hoy. */
const ROUTES: Record<string, Route> = {
  hoy: { view: 'hoy', mode: 'dia' },
  inicio: { view: 'hoy', mode: 'dia' },
  semana: { view: 'hoy', mode: 'semana' },
  metas: { view: 'metas', mode: 'dia' },
  habitos: { view: 'habitos', mode: 'dia' },
  vision: { view: 'vision', mode: 'dia' },
  diario: { view: 'diario', mode: 'dia' },
  ajustes: { view: 'ajustes', mode: 'dia' },
};

export const DEFAULT_ROUTE: Route = ROUTES.hoy;

/** Devuelve la sección y el modo de Hoy para un id de ruta, o `null` si no existe. */
export const resolveView = (id: string): Route | null =>
  Object.prototype.hasOwnProperty.call(ROUTES, id) ? ROUTES[id] : null;

export const isView = (v: string): v is ViewId => resolveView(v) !== null;

export const pathFor = (view: ViewId) => `#app-${view}`;
