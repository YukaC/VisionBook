import type { ComponentType, ReactNode, SVGProps } from 'react';

export type Icon = ComponentType<SVGProps<SVGSVGElement>>;

/** Trazo redondeado y a mano alzada, sobre una grilla de 24: los íconos propios de VisionBook. */
const draw = (body: ReactNode): Icon => ({ className, ...rest }) => (
  <svg className={className ? `ico ${className}` : 'ico'} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>{body}</svg>
);
const p = (d: string) => <path d={d} />;

export const ArrowRight = draw(p('M4 12.5c5 .4 10 .2 15-.5M13.5 6.5 19.5 12l-6 5.5'));
export const ArrowLeft = draw(p('M20 12.5c-5 .4-10 .2-15-.5M10.5 6.5 4.5 12l6 5.5'));
export const Check = draw(p('M4.5 12.8 9.6 18 19.5 6.5'));
export const ChevronLeft = draw(p('M14.5 5 8 12l6.5 7'));
export const ChevronRight = draw(p('M9.5 5 16 12l-6.5 7'));
export const Plus = draw(p('M12 5v14M5 12.2h14'));
export const Minus = draw(p('M5 12.2h14'));
export const X = draw(p('M6 6l12 12M18 6 6 18'));
export const Code = draw(p('M8.5 7 3.5 12l5 5M15.5 7l5 5-5 5'));
export const Download = draw(p('M12 4v10M7.5 10 12 14.5l4.5-4.5M5 19h14'));
export const Droplet = draw(p('M12 3.5C8 8 6 11 6 14.2a6 6 0 0 0 12 0C18 11 16 8 12 3.5z'));
export const Eye = draw(<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><circle cx="12" cy="12" r="3" /></>);
export const EyeOff = draw(<><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z" /><path d="M4 4l16 16" /></>);
export const ImagePlus = draw(p('M13 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h11a2 2 0 0 0 2-2V11M4.5 16.5l4-4 3.5 3.5 2-2M17 3v6M14 6h6'));
export const Images = draw(p('M4 8.5a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2zM7.5 6.5V5a2 2 0 0 1 2-2H18a2 2 0 0 1 2 2v8.5a2 2 0 0 1-2 2h-1M5 16.5l4-4 3 3 2-2 3 3'));
export const Leaf = draw(p('M5 19C4 10 9 4.5 19.5 4.5 19.5 14 15 19.5 5 19zM5 19c3-5 6-8 10-10'));
export const ListChecks = draw(p('M10 6.5h10M10 12h10M10 17.5h10M3.5 6.5l1.5 1.6 2.5-3M3.5 17l1.5 1.6 2.5-3'));
export const LogOut = draw(p('M10 4.5H6a2 2 0 0 0-2 2v11a2 2 0 0 0 2 2h4M15 8l4 4-4 4M19 12H9.5'));
export const Mail = draw(p('M4 6.5h16v11H4zM4.5 7.5 12 13.5l7.5-6'));
export const MailOpen = draw(p('M4 10l8-5.5 8 5.5v8.5H4zM4.5 10.5 12 15.5l7.5-5M8 12.5V8h8v4.5'));
export const Palette = draw(<><path d="M12 3.5a8.5 8.5 0 1 0 0 17c1.5 0 2-1 1.3-2.2-.8-1.4.2-2.8 1.7-2.8H17a3.5 3.5 0 0 0 3.5-3.5C20.5 6.7 16.8 3.5 12 3.5z" /><path d="M7.5 11h.01M10 7.5h.01M14.5 7.5h.01" /></>);
export const Pause = draw(p('M8 5v14M16 5v14'));
export const Play = draw(p('M7 4.5v15l12-7.5z'));
export const RotateCcw = draw(p('M4.5 12a7.5 7.5 0 1 0 2.3-5.4L4 9.5M4 4.5v5h5'));
export const Settings = draw(p('M4 7h9M17 7h3M4 17h3M11 17h9M15 4.5v5M9 14.5v5'));
export const Smile = draw(p('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM8.5 14c1 1.6 2.2 2.3 3.5 2.3s2.5-.7 3.5-2.3M9 9.5v.5M15 9.5v.5'));
export const Sprout = draw(p('M12 20.5V11M12 12C12 8 9 6 5 6c0 4 3 6.5 7 6zM12 15c0-3.5 2.5-5.5 7-5.5 0 3.5-3 5.8-7 5.5z'));
export const Sun = draw(p('M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8zM12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.2 5.2 7 7M17 17l1.8 1.8M5.2 18.8 7 17M17 7l1.8-1.8'));
export const Target = draw(p('M12 3.5a8.5 8.5 0 1 0 0 17 8.5 8.5 0 0 0 0-17zM12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z'));
export const Timer = draw(p('M12 7v5l3 2M12 4a8 8 0 1 0 0 16 8 8 0 0 0 0-16zM9.5 2h5'));
export const Trash2 = draw(p('M4.5 6.5h15M9 6.5V4.5h6v2M6.5 6.5l1 13h9l1-13M10 10.5v5.5M14 10.5v5.5'));
export const BookHeart = draw(p('M5 4.5h11a3 3 0 0 1 3 3v12H8a3 3 0 0 1-3-3zM5 16.5a3 3 0 0 1 3-3h11M12 11.5c-2-1.4-2.6-2.6-2.6-3.5a1.5 1.5 0 0 1 2.6-.9 1.5 1.5 0 0 1 2.6.9c0 .9-.6 2.1-2.6 3.5z'));
export const CalendarDays = draw(p('M4.5 6.5h15v13h-15zM4.5 10.5h15M8 4v4M16 4v4M8.5 14h.01M12 14h.01M15.5 14h.01'));
