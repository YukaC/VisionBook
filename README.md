# VisionBook

Vision board, metas, hábitos y diario de 2027 en un solo lugar. Proyecto universitario de código abierto, sin pagos ni publicidad.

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
| `DB_PATH` | Archivo SQLite con cuentas, planes y fotos | `data/visionbook.db` |
| `COOKIE_INSECURE` | `1` para probar `npm start` en localhost sin HTTPS | sin definir |

El hosting tiene que conservar el archivo de `DB_PATH` entre reinicios. Las plataformas serverless no sirven sin cambiar la base de datos.

`npm run build:demo` genera `dist-demo/index.html`, una demo de un solo archivo y sin servidor que guarda las cuentas en el navegador. Es para mostrar el proyecto, no para usarlo en serio.

`npm test` corre las pruebas de la API y de la lógica.

## Cómo está hecho

- `src/`: React, TypeScript y CSS propio. `src/lib` tiene el modelo de datos, el tablero y la conexión con el servidor; `src/views`, las pantallas.
- `server/`: API con Hono y SQLite (`node:sqlite`). Contraseñas con scrypt, sesiones en cookie `HttpOnly` y límite de intentos de ingreso.

Limitaciones actuales: no hay recuperación de contraseña ni verificación de mail, y los datos no están cifrados dentro de la base.

## Licencias

Código e ilustraciones: [MIT](LICENSE). Tipografías Yeseva One y Figtree: SIL OFL 1.1. Íconos Lucide: ISC.
