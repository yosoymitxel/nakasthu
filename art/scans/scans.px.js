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

// Iconos de los cinco escaneos del Bio-escáner, para sus registros en el Archivo.
// Construir: npm run art:scans  →  assets/scans/<tipo>.png (24×24)

// Térmico: busto con la firma de calor, más caliente en el pecho
sprite("thermal", { w: 24, h: 24 },
  circ(12, 8, 5, "B"), circ(12, 8, 3, "h"), circ(12, 9, 1, "H"),
  poly([3, 23, 5, 16, 9, 14, 15, 14, 19, 16, 21, 23], "B"),
  poly([6, 23, 8, 17, 11, 16, 13, 16, 16, 17, 18, 23], "h"),
  poly([9, 23, 10, 18, 14, 18, 15, 23], "H"), rect(11, 19, 2, 3, "y"))

// Neural: cerebro de perfil con sinapsis encendidas
sprite("neural", { w: 24, h: 24 },
  ellipse(12, 11, 9, 7, "c"), ellipse(12, 11, 8, 6, "D"),
  line(5, 9, 10, 7, "c"), line(10, 7, 12, 11, "c"), line(12, 11, 17, 8, "c"), line(12, 11, 15, 15, "c"), line(7, 14, 12, 11, "c"),
  px(10, 7, "C"), px(12, 11, "C"), px(17, 8, "C"), px(15, 15, "C"), px(7, 14, "C"), px(5, 9, "C"),
  rect(13, 17, 3, 5, "D"), vline(14, 17, 5, "c"),
  glow("C", { r: 2, strength: 0.5 }))

// Sonda Nakara: aguja que baja a un pozo con brillo verde
sprite("nakara", { w: 24, h: 24 },
  rect(10, 0, 4, 3, "m"), rect(11, 3, 2, 10, "M"), px(11, 13, "i"), px(12, 14, "i"),
  ellipse(12, 19, 9, 3, "n"), ellipse(12, 19, 7, 2, "k"), ellipse(12, 19, 3, 1, "N"), px(12, 19, "G"),
  line(3, 19, 21, 19, "N"),
  glow("G", { r: 4, strength: 0.6 }))

// Biométrico: huella dactilar
sprite("biometric", { w: 24, h: 24 },
  ellipse(12, 12, 8, 11, "N"), ellipse(12, 12, 7, 10, "k"), ellipse(12, 13, 6, 8, "g"), ellipse(12, 13, 5, 7, "k"),
  ellipse(12, 14, 4, 5, "N"), ellipse(12, 14, 3, 4, "k"), ellipse(12, 15, 2, 2, "g"), ellipse(12, 15, 1, 1, "k"),
  // Cresta cortada, como en cualquier huella
  line(4, 17, 8, 13, "k"), line(5, 18, 9, 14, "k"))

// Resonancia: ondas que salen de un punto
sprite("resonance", { w: 24, h: 24 },
  ring(1, 12, 21, "p"), ring(1, 12, 16, "P"), ring(1, 12, 11, "P"), ring(1, 12, 6, "P"), circ(1, 12, 2, "W"),
  glow("W", { r: 3, strength: 0.5 }))
