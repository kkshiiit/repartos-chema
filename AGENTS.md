# Chema Andamios: guía para agentes

App de alquiler de andamios (Expo / React Native) con equipo sincronizado. Ver README.md y docs/ARQUITECTURA.md.

<!-- leyes-ux:inicio -->

## Leyes de UX de Shitakoi (obligatorio)

Esta app es parte de la familia Shitakoi 下恋. Toda pantalla, texto visible, README y página sigue [`docs/LEYES-UX.md`](docs/LEYES-UX.md): Fitts, Hick, Miller, Jakob, Tesler, Zeigarnik, Zajonc, Uniformidad, Proximidad y Prägnanz.

- Leé `docs/LEYES-UX.md` antes de tocar cualquier cosa que se vea.
- Después de cada cambio visible, hacé el **repaso**: capturas de todas las pantallas, ventanas, menús y diálogos (claro y oscuro, celular y compu donde aplique), lista de chequeo pantalla por pantalla, arreglar y repetir hasta que una vuelta entera no encuentre nada. Buscá también bugs (botones que no hacen nada, textos cortados, cosas fuera de pantalla, Atrás que no vuelve) sin que te los pidan.
- La revisión automática corre en GitHub Actions: `npm run build:web && npm run test:ux` (necesita Chromium de Playwright): abre todas las pantallas de la versión web en un celular de 360 x 800, claro y oscuro, con un equipo de prueba y sin servidor, y revisa que todo lo que se toca mida 48 o más, que nada se salga de la pantalla y que los botones tengan nombre. Si agregás una pantalla, sumala a `PANTALLAS` en `scripts/revision-ux.mjs`. Tiene que quedar en verde.
- En la PR, completá las casillas de la plantilla y poné capturas de antes y después.
- No digas que algo está revisado si no miraste las capturas.

<!-- leyes-ux:fin -->
