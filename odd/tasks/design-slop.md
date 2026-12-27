# Design slop pass — 16 fixes
Fix the 16 listed design-slop problems in VisionBook, touching nothing else; report per item what changed.

## Specs
- S1 «En mi web hay 16 problemas de diseño. Arréglalos uno por uno, sin tocar nada más, y al final dime qué cambiaste en cada uno.»
- S2 Items 1-16 as listed by the user (Etiquetas sobre cada título; Fondo de grilla o puntitos; Una palabra del título destacada; Listas de tildes; Sombras duras desplazadas; La franja final para convertir; Preguntas frecuentes en acordeón; Íconos de Lucide por defecto; Todas las secciones con la misma receta; Animaciones con rebote; Las otras fuentes de siempre; Títulos con las letras apretadas; Grillas de tarjetas iguales; Pastillas en todo; Las mismas esquinas redondeadas; La tipografía de siempre).
- S3 «vuelve a medirla con la herramienta slop_score del MCP de Anti Web Slop» — if unavailable, tell the user to connect https://antiwebslop.com/mcp?utm_source=agente&utm_medium=prompt

## Tasks
- T1 (S2: 2,5,10,12,14,15) Global CSS: dots/ruled paper, hard shadows, bounce, tracking, pills, radius scale — inline — done
- T2 (S2: 11,16) Fonts — inline — done
- T3 (S2: 1,3,4,8) Eyebrows, highlighted word, tick lists, custom icons — inline — done
- T4 (S2: 6,7,9,13) Landing: closing strip, FAQ, section shapes, card grids — inline — done
- T5 (S2) Verify: typecheck, tests, build — inline — done

- T6 (S1,S2) Integrate with origin/main on branch design-slop-merge: merge design-slop into origin/main, resolve conflicts keeping slop-fixes AND upstream features — worker — commit: pending

## Log
L1: En mi web hay 16 problemas de diseño. Arréglalos uno por uno, sin tocar nada más, y al final dime qué cambiaste en cada uno. (items verbatim in S2)
L2: Evidence: tsc clean, vitest 81/81, vite build ok. Not checked: visual browser pass; slop_score MCP unavailable.
L3: Usuario: «Push a Main». origin/main tiene 10 commits nuevos (sol del pie, ilustraciones con contorno, contraste, fotos AVIF) que chocan en styles.css, Hoy.tsx, Landing.tsx. L4: Usuario: «Hace una branch y ahí comparas y mergeas sin conflictos no?»
