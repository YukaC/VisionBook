# VisionBook

Vision board, metas, hábitos y diario de cada año en un solo lugar. Proyecto open source con licencia MIT, sin pagos ni publicidad.

## Qué incluye

- Landing responsive con vistas previas hechas con las pantallas reales de la app.
- Registro e inicio de sesión. Sin sesión no se accede a la app ni a los datos.
- Seis vision boards con fotos, frases y dibujos, descargables en PNG para compu, celular y A4.
- Metas por pasos, tareas del día, semana, rutinas, reloj de foco, hábitos, ánimo, agua, diario, cierre de mes y carta para diciembre.
- Tres paletas de color.

## Cómo correrlo

Necesita Node 22.18 o superior.

```bash
npm install
npm run dev        # web en http://localhost:5173 y API en http://localhost:8787
```

Producción, detrás de HTTPS:

```bash
npm run build
npm start          # sirve la web y la API en el puerto 8787
```

| Variable | Uso | Por defecto |
| --- | --- | --- |
| `PORT` | Puerto del servidor | `8787` |
| `DATABASE_URL` | Conexión a Postgres | Postgres embebido en `data/pg` |
| `COOKIE_INSECURE` | `1` para probar `npm start` en localhost sin HTTPS | sin definir |


### Vercel

Importá el repo y, en **Storage**, conectá una base Postgres (por ejemplo, Neon en São Paulo, cerca de la función). La integración agrega `DATABASE_URL`; después hay que volver a desplegar. Las tablas se crean solas.

`npm run build:demo` genera `dist-demo/index.html`, una demo de un solo archivo y sin servidor que guarda las cuentas en el navegador. Es para mostrar el proyecto, no para usarlo en serio.

`npm test` corre las pruebas de la API y de la lógica.

## Cómo está hecho

- `src/`: React, TypeScript y CSS propio. `src/lib` tiene el modelo de datos, el tablero y la conexión con el servidor; `src/views`, las pantallas.
- `server/`: API con Hono y Postgres (PGlite en desarrollo). `api/index.ts` la publica como función de Vercel. Contraseñas con scrypt, sesiones en cookie `HttpOnly` y límite de intentos de ingreso.
- Fotos: se achican y comprimen en el navegador, sin subir el original. `src/lib/compress.ts` prueba calidades de AVIF sobre una muestra de recortes, mide el parecido con SSIMULACRA 2 y usa la compresión más fuerte que casi no se nota. Si no puede cargar AVIF, usa WebP o JPG.

Limitaciones actuales: no hay recuperación de contraseña ni verificación de mail, y los datos no están cifrados dentro de la base.

## Licencias

Código e ilustraciones: [MIT](LICENSE). Tipografías Young Serif y Atkinson Hyperlegible Next: SIL OFL 1.1. Íconos propios: MIT. Compresión de fotos: ver [THIRD_PARTY.md](THIRD_PARTY.md).
