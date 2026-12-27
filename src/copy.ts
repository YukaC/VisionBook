import { BookHeart, CalendarDays, Images, Leaf, Palette, Target, type Icon } from './icons.tsx';
import type { ViewId } from './lib/nav.ts';

/** Cinta que corre bajo la portada. */
export const MARQUEE: readonly string[] = ['Vision board', 'Metas por pasos', 'Hábitos', 'Tu día', 'Tu semana', 'Diario', 'Cierre de mes', 'Carta a diciembre'];

/** Lo que ya tenés en marzo: cuatro notas cortas y en positivo. */
export const NOTES: readonly string[] = [
  'Tu tablero de fondo de pantalla, a la vista cada día.',
  'Tres metas con su próximo paso, sin lista eterna.',
  'Una planta que florece con tus hábitos.',
  'Un diario corto que sí escribís.',
];

/** Pantallas reales de la app que se muestran en el tour. */
export const TOUR: readonly (readonly [ViewId, string])[] = [
  ['hoy', 'Tu día'],
  ['metas', 'Tus metas, por pasos'],
  ['habitos', 'Tus hábitos'],
  ['vision', 'Tu vision board'],
  ['diario', 'Tu diario'],
];

/** Todo lo que trae la app, en una línea cada cosa. */
export const FEATURES: readonly (readonly [Icon, string, string])[] = [
  [Images, 'Vision board con tus fotos', 'Seis tableros para armar y descargar en compu, celu o A4.'],
  [Target, 'Metas por pasos', 'Cada meta se parte en pasos y ves cuánto avanzaste.'],
  [CalendarDays, 'Tu día y tu semana', 'Tareas con horario, foco y rutinas que vuelven solas.'],
  [Leaf, 'Hábitos, ánimo y agua', 'Marcás cada día con una hoja y ves crecer tu planta.'],
  [BookHeart, 'Diario y cierre de mes', 'Tres preguntas por día, un cierre de mes y una carta a diciembre.'],
  [Palette, 'Tus colores', 'Rosa, salvia o noche, con tu nombre y tu frase del año.'],
];

