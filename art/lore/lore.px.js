// Láminas del Archivo de Zhyr (pixel art como código, claude-pxl).
// Ambiente: ciudad industrial por capas y brillo verde (aire FFVII Remake), niebla, óxido y
// formas que no deberían estar ahí para el terror (aire Silent Hill). Diseños propios.
// Construir: npm run art:lore  →  assets/lore/<escena>.png
pal({
  k: "#06070b", d: "#10131c", D: "#1a1f2c", s: "#272e3d", S: "#3b4457", m: "#5d6880", M: "#8a93a8",
  f: "#5f6367", F: "#9a9ea2", i: "#cfd1cd", W: "#f2efe6",
  n: "#0b3a2c", N: "#157a52", g: "#3fd18a", G: "#b4ffd9",
  c: "#0e6f86", C: "#4fe3f5",
  a: "#6b3410", A: "#d9822b", y: "#ffd36b",
  r: "#3a1c14", R: "#7a3520", o: "#b8602e",
  b: "#4a0d12", B: "#9a1b22",
  z: "#4a3626", Z: "#8c6a45", w: "#d1ad78",
  h: "#c4562a", H: "#f5b45c",
  p: "#2b1640", P: "#8b5cf6",
  t: "#d6bfa0", T: "#8f7559",
  j: "#2f4f2a", e: "#5c8a4a", E: "#9cc27a", u: "#e9e27a",
})
ramps("kdDsSmMi", "fFiW", "nNgG", "cC", "aAy", "rRo", "bB", "zZw", "hH", "pP", "Tt", "jeE")

const W = 120, H = 72

// Silueta humana de pie (3x7), para multitudes y filas.
sprite("_person", "\n.k.\nkkk\nkkk\n.k.\n.k.\nk.k")
sprite("_person2", "\n.k.\nkkk\nkkk\nkkk\n.k.\nk.k")
group("_people", ["_person", "_person", "_person2"])

// ------------------------------------------------------------------ 1. Zhyr
scene("zhyr", { w: W, h: H, bg: "p" },
  grad(0, 0, W, 44, "pbBhH", "v", 0.6),
  circ(38, 30, 6, "W"), circ(38, 30, 4, "y"),
  circ(84, 16, 3, "W"),
  // Dunas en capas, la del fondo más fría
  poly([0, 44, 20, 39, 46, 42, 70, 37, 96, 41, 120, 38, 120, 72, 0, 72], "z"),
  poly([0, 52, 30, 46, 60, 50, 88, 45, 120, 49, 120, 72, 0, 72], "Z"),
  poly([0, 60, 40, 55, 76, 59, 120, 54, 120, 72, 0, 72], "w"),
  // Cinco crestas peinadas por el viento, siempre la misma inclinación
  (c) => { for (let k = 0; k < 5; k++) { const y = 58 + k * 3; c.line(6 + k * 9, y + 3, 40 + k * 14, y - 2, "Z"); c.line(60 + k * 6, y + 2, 100 + k * 4, y - 3, "Z") } },
  // El monolito, lejos, y tres figuras que bajan hacia él
  rect(97, 33, 2, 9, "k"), px(97, 32, "k"),
  stamp("_person", 52, 44), stamp("_person2", 57, 45), stamp("_person", 62, 44),
  glow("Wy", { r: 12, strength: 0.45 }))

// ------------------------------------------------------------------ 2. El monolito
scene("monolito", { w: W, h: H, bg: "k" },
  grad(0, 0, W, 50, "kdDs", "v", 0.6),
  poly([0, 50, 120, 46, 120, 72, 0, 72], "z"),
  noise(0, 48, W, 24, "rZ", 0.06, 3),
  // Grietas en abanicos de cinco alrededor de la base
  (c) => { for (const [ox, dir] of [[50, -1], [70, 1]]) for (let k = 0; k < 5; k++) c.line(ox, 56, ox + dir * (14 + k * 7), 58 + k * 3, "k") },
  // La piedra: negra, sin base, sin escombro
  poly([50, 6, 70, 4, 72, 57, 48, 58], "k"),
  line(51, 7, 49, 57, "D"),
  // Símbolos que se mueven por dentro, como bajo el agua
  (c) => { const marks = [[55, 14], [62, 18], [58, 25], [65, 31], [54, 36], [61, 42], [57, 49]]; for (const [x, y] of marks) { c.hline(x, y, 3, "c"); c.px(x + 1, y + 1, "C"); c.px(x + (y % 2 ? 2 : 0), y - 1, "c") } },
  glow("C", { r: 5, strength: 0.6 }), glow("c", { r: 3, strength: 0.3 }))

// ------------------------------------------------------------------ 3. Piedad, el dron caído
// Cuadricóptero en tres cuartos, volcado en la arena; un brazo partido y su rotor lejos.
sprite("_dron", { w: 70, h: 30, outline: "k" },
  line(24, 18, 10, 26, "S", 2), ellipse(10, 27, 3, 2, "s"), line(4, 25, 16, 28, "M"),
  line(50, 18, 63, 25, "S", 2), ellipse(63, 26, 3, 2, "s"), line(57, 24, 69, 27, "M"),
  line(26, 12, 16, 6, "S", 2), ellipse(16, 5, 3, 2, "s"), line(10, 4, 22, 6, "M"),
  line(48, 10, 53, 7, "S", 2), px(54, 6, "m"), px(55, 5, "M"),
  poly([20, 16, 26, 10, 46, 8, 54, 13, 50, 20, 26, 22], "S"),
  poly([26, 11, 44, 9, 50, 13, 28, 15], "m"), line(30, 11, 42, 10, "M"),
  poly([22, 19, 50, 19, 49, 21, 26, 22], "s"),
  circ(38, 24, 3, "s"), circ(38, 24, 1, "k"), px(39, 23, "m"),
  // Sensores apagados de atrás hacia delante: solo el último guarda brillo
  px(30, 17, "D"), px(34, 17, "D"), px(38, 17, "D"), px(42, 17, "c"), px(46, 17, "C"))
scene("piedad", { w: W, h: H, bg: "d" },
  grad(0, 0, W, 36, "dDhH", "v", 0.5),
  circ(70, 34, 4, "W"), circ(98, 30, 2, "H"),
  poly([0, 36, 40, 33, 80, 36, 120, 33, 120, 72, 0, 72], "z"),
  poly([0, 50, 50, 46, 120, 48, 120, 72, 0, 72], "Z"),
  poly([40, 72, 120, 60, 120, 72], "w"),
  // Canto de la piedra a la izquierda, con un símbolo que todavía se mueve
  poly([0, 0, 20, 0, 24, 60, 0, 64], "k"), line(20, 1, 23, 58, "D"), hline(10, 30, 3, "c"), px(11, 31, "C"),
  // Surco de cuando se arrastró
  line(26, 60, 46, 57, "z"), line(26, 62, 46, 59, "z"),
  layer("sombra", { shade: 2 }, ellipse(72, 59, 28, 4, "k")),
  stamp("_dron", 35, 29),
  // El rotor que se soltó
  ellipse(104, 65, 3, 2, "s"), line(98, 64, 110, 67, "M"), px(96, 66, "m"), px(112, 62, "m"),
  glow("C", { r: 4, strength: 0.6 }), glow("W", { r: 12, strength: 0.4 }))

// ------------------------------------------------------------------ 4. La libreta de Alexia
scene("libreta", { w: W, h: H, bg: "r" },
  // Forro de la bota: cuero con costura
  grad(0, 0, W, H, "rRr", "v", 0.4),
  (c) => { for (let x = 3; x < W; x += 4) c.px(x, 4, "o"), c.px(x, 67, "o") },
  layer("sombra", { shade: 2 }, rect(18, 13, 88, 54, "k")),
  rect(16, 10, 44, 54, "i"), rect(60, 10, 44, 54, "W"), vline(59, 10, 54, "F"), vline(60, 10, 54, "f"),
  // Página 31: «Cosas que no cuadran»
  text(20, 14, "P.31", "B"),
  (c) => { for (let y = 22; y < 60; y += 4) { c.hline(20, y, 8 + ((y * 7) % 26), "m"); c.px(19, y, "S") } },
  text(20, 54, "38.", "B"), hline(32, 56, 22, "B"),
  // Al otro lado, la piedra dibujada a mano y una cara repetida en dos fichas
  poly([72, 16, 80, 15, 81, 40, 71, 41], "s"), line(70, 44, 66, 48, "S"), line(82, 44, 86, 48, "S"),
  box(66, 46, 14, 14, "m"), box(84, 46, 14, 14, "m"),
  circ(73, 51, 2, "S"), hline(71, 56, 5, "S"), circ(91, 51, 2, "S"), hline(89, 56, 5, "S"),
  line(80, 52, 84, 52, "B"), ring(91, 52, 5, "B"))

// ------------------------------------------------------------------ 5. El fragmento que late
scene("fragmento", { w: W, h: H, bg: "d" },
  grad(0, 0, W, H, "dDs", "v", 0.5),
  // Báscula de laboratorio
  rect(28, 46, 64, 4, "M"), rect(34, 50, 52, 14, "S"), rect(34, 50, 52, 1, "m"),
  rect(48, 53, 24, 8, "k"), text(50, 55, "4.07", "g"),
  // El fragmento y su pulso cada diez segundos
  poly([52, 45, 56, 30, 63, 26, 69, 33, 68, 45], "k"), line(57, 31, 55, 44, "D"),
  ring(60, 37, 15, "c"), ring(60, 37, 22, "n"),
  px(61, 35, "C"), px(62, 39, "C"),
  glow("g", { r: 3, strength: 0.5 }), glow("C", { r: 6, strength: 0.6 }), glow("c", { r: 2, strength: 0.25 }))

// ------------------------------------------------------------------ 6. La celda de Kael, 03:17
scene("celda", { w: W, h: H, bg: "D" },
  rect(0, 0, W, 52, "s"), (c) => { for (let x = 0; x < W; x += 20) c.vline(x, 0, 52, "D") },
  rect(0, 52, W, 20, "d"), hline(0, 52, W, "k"),
  // Panel de pared: cifras que por un parpadeo son letras
  rect(46, 12, 32, 14, "k"), box(45, 11, 34, 16, "m"),
  text(49, 16, "03:17", "C"), text(49, 22, "A.I", "c"),
  // Suelo de baldosa en caída hacia el desagüe del centro
  (c) => { for (let x = 0; x <= W; x += 12) c.line(60 + (x - 60) * 0.55, 53, x, 71, "D"); for (const y of [57, 63]) c.hline(0, y, W, "D") },
  ellipse(60, 63, 11, 4, "m"), ellipse(60, 63, 9, 3, "k"), (c) => { for (let x = 53; x <= 67; x += 3) c.vline(x, 61, 5, "D") },
  line(62, 67, 70, 71, "R"), line(64, 67, 74, 71, "r"),
  // Kael sentado contra la pared, sin traje ni botas
  rect(8, 44, 7, 14, "m"), circ(11, 41, 3, "t"), px(10, 41, "k"),
  poly([15, 50, 25, 49, 27, 58, 24, 58, 23, 53, 15, 56], "m"), rect(23, 58, 5, 2, "t"),
  line(14, 48, 23, 51, "M"), hline(8, 58, 8, "k"),
  // Rejilla de ventilación con óxido
  rect(92, 8, 16, 10, "D"), (c) => { for (let y = 9; y < 18; y += 2) c.hline(93, y, 14, "k") }, vline(96, 18, 6, "R"),
  layer("luz", { light: 1, density: 0.5 }, poly([46, 26, 78, 26, 98, 72, 26, 72], "W")),
  glow("C", { r: 7, strength: 0.55 }))

// ------------------------------------------------------------------ 7. Eidolon
scene("eidolon", { w: W, h: H, bg: "k" },
  // Pasillo de racks hacia un punto de fuga: diecinueve niveles, ochenta decibelios
  poly([0, 0, 120, 0, 72, 28, 48, 28], "d"), poly([0, 72, 120, 72, 72, 40, 48, 40], "D"),
  poly([0, 0, 48, 28, 48, 40, 0, 72], "s"), poly([120, 0, 72, 28, 72, 40, 120, 72], "s"),
  (c) => {
    for (let k = 1; k < 7; k++) {
      const t = k / 7, xl = Math.round(48 * t), xr = Math.round(120 - 48 * t)
      const top = Math.round(28 * t), bot = Math.round(72 - 32 * t)
      c.vline(xl, top, bot - top, "k"); c.vline(xr, top, bot - top, "k")
      for (let y = top + 3; y < bot - 2; y += 4) { c.px(xl + 2, y, (y + k) % 3 ? "N" : "g"); c.px(xr - 3, y, (y * k) % 4 ? "N" : "g") }
    }
  },
  // El monitor de mantenimiento: cinco letras negras sobre blanco
  rect(44, 26, 32, 16, "S"), rect(46, 28, 28, 12, "W"), text(48, 31, "AITOR", "k"),
  glow("g", { r: 3, strength: 0.5 }), glow("W", { r: 8, strength: 0.25 }))

// ------------------------------------------------------------------ 8. Dispay, las plazas
scene("dispay", { w: W, h: H, bg: "d" },
  grad(0, 0, W, 50, "kdDa", "v", 0.6),
  // La torre de la Custodia, visible desde cualquier plaza
  rect(52, 2, 16, 48, "k"), rect(56, 0, 8, 4, "k"),
  (c) => { for (let y = 6; y < 46; y += 4) for (let x = 54; x < 66; x += 3) if ((x * y) % 7) c.px(x, y, "A") },
  // Bloques por capas, de lejos a cerca
  poly([0, 30, 14, 30, 14, 22, 30, 22, 30, 34, 44, 34, 44, 26, 52, 26, 52, 50, 0, 50], "D"),
  poly([68, 50, 68, 24, 80, 24, 80, 30, 96, 30, 96, 20, 108, 20, 108, 32, 120, 32, 120, 50], "D"),
  (c) => { for (const [x, y] of [[4, 34], [18, 26], [36, 38], [72, 28], [86, 34], [100, 24], [112, 36]]) c.rect(x, y, 2, 2, "a") },
  rect(0, 50, W, 22, "s"), noise(0, 50, W, 22, "S", 0.05, 4),
  // Farolas de sodio
  vline(10, 30, 22, "m"), rect(8, 29, 5, 2, "y"), vline(108, 30, 22, "m"), rect(106, 29, 5, 2, "y"),
  // Multitud con pancartas: una foto y un nombre a rotulador
  scatter("_people", 4, 56, 112, 14, 70, { seed: 4 }),
  (c) => {
    for (const [x, y] of [[14, 44], [30, 41], [47, 45], [66, 42], [84, 44], [100, 41]]) {
      c.vline(x + 4, y + 9, 6, "T"); c.rect(x, y, 9, 10, "i"); c.rect(x + 2, y + 1, 5, 5, "F"); c.circ(x + 4, y + 3, 1, "t"); c.hline(x + 1, y + 8, 7, "k")
    }
  },
  glow("y", { r: 14, strength: 0.5 }), glow("A", { r: 2, strength: 0.4 }))

// ------------------------------------------------------------------ 9. La mesa servida
scene("mesa", { w: W, h: H, bg: "f" },
  rect(0, 0, W, 46, "f"), rect(0, 46, W, 26, "s"),
  // Ventana de niebla: la luz entra gris y no deja ver la calle
  rect(78, 6, 30, 26, "i"), box(77, 5, 32, 28, "D"), vline(93, 6, 26, "D"), hline(78, 19, 30, "D"),
  dither(78, 20, 30, 12, "i", "F", 0.3),
  // Mesa con los platos todavía servidos
  rect(16, 40, 64, 4, "T"), rect(18, 44, 3, 18, "a"), rect(74, 44, 3, 18, "a"),
  ellipse(30, 39, 6, 1, "W"), ellipse(30, 38, 3, 1, "A"), ellipse(48, 39, 6, 1, "W"), ellipse(48, 38, 3, 1, "o"), ellipse(66, 39, 6, 1, "W"),
  rect(39, 35, 3, 4, "i"), rect(57, 35, 3, 4, "i"),
  // Vapor de lo que sigue tibio
  (c) => { for (const x of [30, 48, 40]) for (let y = 28; y < 36; y += 2) c.px(x + ((y / 2) % 2), y, "W") },
  // Sillas vacías; en una, la ropa todavía con la forma de alguien
  rect(6, 28, 3, 34, "a"), rect(6, 44, 12, 3, "a"), rect(15, 47, 2, 15, "a"),
  rect(84, 28, 3, 34, "a"), rect(76, 44, 11, 3, "a"), rect(77, 47, 2, 15, "a"),
  poly([84, 28, 90, 30, 88, 46, 80, 44], "m"), poly([86, 30, 89, 31, 87, 40], "S"),
  glow("i", { r: 10, strength: 0.2 }))

// ------------------------------------------------------------------ 10. La galería siete
scene("galeria7", { w: W, h: H, bg: "k" },
  // Túnel de Prisiat: arcos de entibado hacia el fondo
  (c) => {
    for (let k = 0; k < 5; k++) {
      const m = 4 + k * 9, col = ["R", "R", "r", "r", "D"][k]
      c.rect(m, m, W - 2 * m, 3, col); c.rect(m, m, 3, H - m - 2, col); c.rect(W - m - 3, m, 3, H - m - 2, col)
    }
  },
  rect(0, 64, W, 8, "z"),
  // El techo vencido: escombro que tapa el fondo
  poly([26, 70, 40, 46, 52, 40, 64, 44, 78, 38, 96, 70], "Z"),
  poly([34, 70, 46, 52, 58, 48, 70, 54, 86, 70], "z"),
  line(44, 46, 60, 34, "R", 2), line(66, 40, 80, 32, "r", 2),
  // Cascos con la lámpara aún encendida
  ellipse(30, 66, 4, 2, "A"), px(32, 65, "y"), ellipse(88, 67, 4, 2, "A"), px(86, 66, "y"),
  // Un siete a plantilla, corrido por el óxido
  text(10, 20, "7", "o", { scale: 2 }), vline(12, 30, 6, "R"), vline(15, 30, 4, "R"),
  glow("y", { r: 8, strength: 0.5 }))

// ------------------------------------------------------------------ 11. El espejo de Kamin
// Kamin, de espaldas y quieto. En el espejo, la cabeza ladeada y la boca a media palabra.
scene("espejo", { w: W, h: H, bg: "d" },
  rect(0, 0, W, 58, "d"), (c) => { for (let x = 3; x < W; x += 6) c.vline(x, 0, 58, "D") },
  // Humedad que baja del marco
  vline(70, 61, 0, "r"), (c) => { for (const [x, l] of [[72, 6], [76, 9], [90, 5], [95, 8]]) c.vline(x, 61, 0, "r"), c.vline(x, 61 - 0, 0, "r") },
  rect(0, 58, W, 14, "r"), hline(0, 58, W, "k"), hline(0, 63, W, "z"), hline(0, 68, W, "z"),
  (c) => { for (const x of [14, 46, 80, 108]) c.vline(x, 59, 4, "k"); for (const x of [30, 64, 96]) c.vline(x, 64, 4, "k") },
  // Espejo de cuerpo entero, marco de madera
  rect(62, 2, 38, 58, "r"), box(63, 3, 36, 56, "R"), hline(63, 3, 36, "o"),
  rect(66, 6, 30, 50, "s"), grad(66, 6, 30, 50, "SsD", "v", 0.5),
  // Reflejo: la vela, al fondo
  px(69, 46, "A"), px(69, 45, "y"),
  // Reflejo: túnica de frente con la estola
  poly([70, 56, 72, 40, 77, 36, 87, 36, 92, 40, 94, 56], "p"), poly([87, 36, 92, 40, 94, 56, 88, 56], "k"),
  vline(80, 38, 18, "a"), vline(84, 38, 18, "a"),
  // Reflejo: la cabeza ladeada dentro de la capucha
  poly([76, 36, 77, 25, 82, 20, 88, 22, 91, 30, 89, 37], "p"), poly([78, 34, 79, 26, 83, 23, 87, 25, 88, 33, 85, 36], "k"),
  poly([80, 32, 81, 27, 84, 25, 86, 28, 86, 33, 83, 35], "t"), poly([84, 25, 86, 28, 86, 33, 84, 34], "T"),
  px(81, 28, "k"), px(82, 28, "k"), px(84, 28, "k"), px(85, 29, "k"),
  rect(82, 31, 3, 2, "k"), px(83, 32, "B"),
  // Grieta y brillo del cristal
  line(93, 8, 88, 18, "M"), line(88, 18, 91, 24, "M"), line(68, 10, 74, 6, "S"),
  // Kamin real, de espaldas, sin moverse
  poly([14, 72, 16, 46, 24, 39, 44, 39, 52, 46, 54, 72], "p"), poly([34, 39, 44, 39, 52, 46, 54, 72, 36, 72], "k"),
  ellipse(34, 30, 9, 10, "p"), poly([34, 20, 43, 30, 41, 38, 34, 40], "k"), vline(34, 21, 18, "k"),
  // Luz de vela en el borde de la figura
  line(29, 21, 26, 25, "P"), line(26, 25, 25, 33, "P"), line(25, 33, 27, 38, "P"), line(24, 40, 17, 46, "P"), line(16, 47, 14, 71, "P"),
  // Vela en una mesita
  rect(2, 52, 12, 2, "R"), vline(3, 54, 4, "r"), vline(12, 54, 4, "r"),
  rect(7, 46, 2, 6, "i"), px(7, 44, "y"), px(8, 45, "A"), px(7, 45, "y"),
  glow("y", { r: 24, strength: 0.35, color: "#d9822b" }), glow("P", { r: 2, strength: 0.3 }))

// ------------------------------------------------------------------ 12. La consola cuatro
scene("consola", { w: W, h: H, bg: "d" },
  rect(0, 0, W, H, "D"), rect(0, 56, W, 16, "s"),
  // Pantalla de NAKASTHU OS con la ficha abierta
  rect(14, 4, 92, 48, "S"), rect(17, 7, 86, 42, "k"),
  rect(17, 7, 86, 6, "n"), text(19, 8, "CONSOLA 4", "g"),
  box(21, 16, 16, 20, "N"), circ(29, 23, 3, "N"), rect(25, 28, 9, 6, "N"),
  (c) => { for (let y = 17; y < 34; y += 4) c.hline(41, y, 24 + (y % 3) * 8, "N") },
  // La casilla por defecto, ya marcada
  box(41, 38, 5, 5, "g"), line(42, 39, 44, 41, "G"), line(44, 39, 42, 41, "G"), hline(48, 40, 30, "N"),
  // Cola en la cámara del pasillo
  rect(82, 16, 18, 14, "n"), (c) => { for (let x = 84; x < 99; x += 4) { c.px(x + 1, 21, "N"); c.rect(x, 22, 3, 6, "N") } },
  // Teclado
  rect(20, 58, 80, 8, "m"), (c) => { for (let x = 22; x < 98; x += 4) c.hline(x, 61, 2, "S"), c.hline(x + 1, 63, 2, "S") },
  glow("gG", { r: 4, strength: 0.4 }))

// ------------------------------------------------------------------ 13. El otro lado
scene("pradera", { w: W, h: H, bg: "i" },
  grad(0, 0, W, 36, "iiW", "v", 0.5),
  // Colinas con pliegues, como carne
  poly([0, 40, 18, 26, 40, 22, 62, 30, 80, 20, 104, 24, 120, 32, 120, 60, 0, 60], "T"),
  (c) => { for (const [x, y, l] of [[20, 30, 10], [36, 27, 14], [70, 28, 12], [90, 27, 10]]) { c.line(x, y, x + l, y + 4, "t"); c.line(x, y + 1, x + l, y + 5, "b") } },
  // Pelo en las crestas
  (c) => { for (let x = 30; x < 50; x += 2) c.vline(x, 21 + ((x / 2) % 2), 2, "k"); for (let x = 76; x < 92; x += 2) c.vline(x, 19 + ((x / 2) % 2), 2, "k") },
  // Dientes sueltos en la ladera
  (c) => { for (const [x, y] of [[54, 34], [58, 36], [62, 33], [100, 32], [12, 40]]) c.rect(x, y, 2, 3, "W"), c.px(x, y + 3, "T") },
  // Pradera con flores blancas y amarillas
  rect(0, 46, W, 26, "e"), grad(0, 46, W, 26, "eEe", "v", 0.6),
  scatter("_flower", 0, 48, W, 24, 60, { seed: 7 }),
  // La fila que sigue avanzando a paso corto
  (c) => { for (let k = 0; k < 7; k++) c.stamp("_person", 40 + k * 7, 52 - k * 2) },
  rect(0, 0, W, 1, "i"))

sprite("_flower_w", ".W.\nWuW\n.W.")
sprite("_flower_y", ".u.\nuyu\n.u.")
group("_flower", ["_flower_w", "_flower_w", "_flower_y"])
