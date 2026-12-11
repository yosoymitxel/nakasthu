<img src="resources/icon-only.png" width="96" align="right" alt="Icono de Nakasthu">

# NAKASTHU OS

Simulador de gestión y control de acceso con estética de terminal industrial. Sos el Operador del Bastión: escaneás a cada sujeto, lo interrogás y decidís si entra o se sacrifica, mientras el núcleo pierde energía y la grieta del Monolito no deja de crecer.

**Jugar en el navegador:** https://yosoymitxel.github.io/nakasthu/
**APK para Android (sin internet):** [descargar la última versión](https://github.com/yosoymitxel/nakasthu/releases/download/apk/nakasthu.apk)

![Consola de mando en escritorio](docs/screenshots/ops-escritorio.webp)

## Qué se juega

- **Escanear, interrogar, sentenciar.** Cuatro escáneres (térmico, neural, Nakara, biométrico) cuestan energía; las reglas de admisión cambian en cada paso de la historia.
- **Dos rutas.** La técnica, con Drexler y el casco del Bastión, y la de la Orden, con Kamin y el altar. Cada una cambia textos, colores y recursos.
- **El Pozo.** Una capa de extracción en el Monitor: bombeás residuo de la grieta, comprás extractores y cada gota inclina la balanza hacia el Caos.
- **Emergencias.** Resonancia, protocolos y red eléctrica fallan bajo presión y hay que estabilizarlos a tiempo.

| Ruta técnica: el Pozo tras unas compras | Ruta de la Orden: ofrendas en el altar |
|---|---|
| ![Pozo en la ruta técnica](docs/screenshots/pozo-tras-compras-escritorio.webp) | ![Pozo en la ruta de la Orden](docs/screenshots/pozo-orden-escritorio.webp) |

| Móvil: consola | Móvil: Pozo | Móvil: Orden |
|---|---|---|
| ![Consola en móvil](docs/screenshots/ops-movil.webp) | ![Pozo en móvil](docs/screenshots/pozo-abierto-movil.webp) | ![Orden en móvil](docs/screenshots/pozo-orden-movil.webp) |

Las capturas salen de las pruebas de navegador en GitHub Actions.

## Correrlo en tu máquina

No tiene paso de compilación: es HTML, JS y CSS estáticos.

```bash
python3 run_game.py        # o cualquier servidor estático en la raíz
```

## Pruebas

```bash
npm install
npm test                   # sintaxis, registro, CSS compilado y vitest
npx playwright install chromium
npm run test:browser       # smoke, e2e, regresión y móvil con Playwright
```

Si cambiás clases de Tailwind, regenerá el CSS con `npm run build:css`.

## APK

El workflow `android-apk.yml` arma el APK en cada push a `main` y lo publica en la release [`apk`](https://github.com/yosoymitxel/nakasthu/releases/tag/apk). Un tag `v*` crea además una release con ese nombre.

El APK trae todo adentro (modelos 3D, música y texturas; los efectos se sintetizan), así que funciona sin conexión. Es un APK de depuración: para instalarlo, Android pide permitir apps de origen desconocido.

## Documentación

- [Diseño del juego](docs/GAME_DESIGN.md)
- [Mecánicas](docs/MECHANICS.md) y [detalle](docs/MECHANICS_DETAIL.md)
- [Historia completa](docs/HistoriaCompleta.md) y [lore](docs/LORE.md)
- [Estructura](docs/STRUCTURE.md) y [especificación técnica](docs/TECHNICAL_SPEC.md)
