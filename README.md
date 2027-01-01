<img src="resources/icon-only.png" width="96" align="right" alt="Icono de Nakasthu">

# Nakasthu

Sos el Operador del Bastión. Escaneás a cada persona que llega, la interrogás y decidís si entra, mientras el núcleo pierde energía y la grieta del Monolito crece. Todo desde una terminal industrial.

**[Jugar en el navegador](https://yosoymitxel.github.io/nakasthu/)** · [APK para Android, sin internet](https://github.com/yosoymitxel/nakasthu/releases/download/apk/nakasthu.apk)

![Consola de mando en escritorio](docs/screenshots/ops-escritorio.webp)

- **Cuatro escáneres** que gastan energía, y reglas de admisión que cambian con la historia.
- **Dos rutas**, la técnica y la de la Orden, con textos, colores y recursos propios.
- **El Pozo:** sacás residuo de la grieta y comprás extractores, pero cada gota empuja hacia el Caos.
- **Emergencias** que hay que estabilizar a tiempo.

| El Pozo en la ruta técnica | Las ofrendas en la ruta de la Orden |
|---|---|
| ![Pozo en la ruta técnica](docs/screenshots/pozo-tras-compras-escritorio.webp) | ![Pozo en la ruta de la Orden](docs/screenshots/pozo-orden-escritorio.webp) |

## Correrlo en tu máquina

No se compila:

```bash
git clone https://github.com/yosoymitxel/nakasthu
cd nakasthu
python3 run_game.py
```

Para las pruebas: `npm install` y `npm test`. Las de navegador son `npm run test:browser`, después de `npx playwright install chromium`. Si cambiás clases de Tailwind, corré `npm run build:css`.

Está hecho con JavaScript, React, Three.js y Tailwind. El APK se arma con GitHub Actions y Android pide permitir apps de origen desconocido para instalarlo.

Más en [diseño del juego](docs/GAME_DESIGN.md), [mecánicas](docs/MECHANICS.md), [historia](docs/HistoriaCompleta.md) y [estructura](docs/STRUCTURE.md).
