// --- Caixas de colisão feitas à mão -------------------------------------------------------------------
// Menores que o desenho, para a batida parecer justa. As dos obstáculos são tiradas do próprio desenho.

// Medidas a partir do ponto entre os pés do tatu, na base do desenho. Orelhas, focinho, cauda, pano e dedos ficam de fora
const HERO_BOXES = deepFreeze({
  stand: [
    { x: 4, y: -32, width: 11, height: 10 }, // cabeça
    { x: -15, y: -28, width: 19, height: 17 }, // casco
    { x: -3, y: -12, width: 8, height: 8 }, // pernas
  ],
  roll: [
    { x: -8, y: -17, width: 20, height: 11 },
    { x: -5, y: -21, width: 14, height: 19 },
  ],
});

// Medidas a partir do canto do sprite. Só a cabeça e o corpo do carcará machucam; asas, cauda e pés passam
const BIRD_BOXES = deepFreeze([
  { x: 3, y: 8, width: 12, height: 7 }, // cabeça
  { x: 10, y: 13, width: 18, height: 7 }, // corpo
]);

