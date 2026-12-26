# Motion polish — landing + app
Pass over every animation in VisionBook: one motion system (tokens), compositor-only properties, no new dependencies, reduced-motion respected.

## Specs
- S1 "revisa y mejora todas las animaciones de este sitio, desde la landing hasta la app" — every existing transition/animation reviewed against the animation framework (easing, duration, properties, press feedback).
- S2 "altos estandares de produccion y profesionalismo, con un look moderno y de altas animaciones" — landing gets entrance, scroll-reveal and accordion motion; app gets view-enter, dialog, toast, list/check feedback.
- S3 "cuidando el rendimiento de la misma web" — animate transform/opacity only (bars excepted, tiny), scroll motion via CSS scroll-driven animations (no JS), no `transition: all`, reduced motion honored.

- S4 "mucho más agresivo. Que tenga efectos de revelación o de scroll mucho más lindos, modernos. Y que sean impactantes a la vista" — landing gets bold scroll-linked reveals and parallax.

## Tasks
- T1 (S1,S3) Motion tokens + reduced-motion rewrite + press/hover/focus feedback — inline — commit: pending
- T2 (S2) App: view enter, dialog enter, toast, checks, habits leaves, plant, focus bar, loader, photo fade — inline — commit: pending
- T3 (S2,S3) Landing: hero entrance, scroll reveals, accordion, sticky bar, auth — inline — commit: pending
- T5 (S4,S3) Landing bold scroll choreography + fallback — inline — commit: pending
- T4 (S1-S3) Verify: typecheck, tests, build, browser check — inline — commit: pending

## Log
L1: revisa y mejora todas las animaciones de este sitio, desde la landing hasta la app, debe quedar y cumplir con los mas altos estandares de produccion y profesionalismo, con un look moderno y de altas animaciones cuidando el rendimiento de la misma web
L2: Estuviste demasiado tranquilo con las animaciones. Quiero que sea algo mucho más agresivo. Que tenga efectos de revelación o de scroll mucho más lindos, modernos. Y que sean impactantes a la vista. Quiero que sea una web que realmente llame la atención.
L3: Decision: escalate landing only (scroll-driven reveals, parallax, word reveal, clip-path wipes, marquee, scroll progress, IO fallback); app stays restrained (high-frequency use).
L4: Evidence: tsc clean, vitest 13/13, vite build ok; browser (Chromium, scroll timelines supported) checked word reveal, notes scatter-in mid-scroll, progress bar, marquee tilt, rail coverflow (center 1 / sides .82 + rotateY), closing circle clip-path. Not checked: Firefox IO fallback, real-device perf profile, app views visually.
