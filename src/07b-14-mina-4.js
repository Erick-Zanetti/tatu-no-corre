/* =====================================================================================================
   BIOMA DA MINA, QUARTA PARTE: obstáculos e tralha de mineiro
   Montes de minério, caixotes, tonéis, a tabuleta da entrada, o quarto do último garimpeiro, o baú do fundo do lago, o respiro com os
   ninhos, o sol de ouro da sala alagada, a calha de minério, a casinha do guincho e o tapume da boca da saída
   ===================================================================================================== */

const DESENHOS_MINA = (() => {
  const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math;
  const { gleam, post, strut, WOOD } = ENGENHOCAS_MINA;
  const GOLD = [COLOR.nestLight, COLOR.nest, COLOR.nestDark], IRON = [COLOR.rockLight, COLOR.rock, COLOR.rockDark];
  const STONE = [COLOR.soilLight, COLOR.soil, COLOR.soilDark], RED = [COLOR.buritiFruitLight, COLOR.buritiFruit, COLOR.buritiFruitDark];
  const dither = (x, y) => BAYER[(y & 3) * 4 + (x & 3)];

  // --- Peças que se repetem ------------------------------------------------------------------------------------
  // Pedra de minério: facetada, com a quina clara no alto à direita e uma pepita de vez em quando
  const paintOre = (brush, x, y, reach, isGold = false) => {
    const [light, middle, dark] = isGold ? GOLD : STONE;
    brush.oval(x, y, reach + 0.4, reach * 0.8 + 0.4, (_, across, down) => {
      const face = across * 0.8 - down;
      return face > 0.62 ? light : face < -0.5 || (across < 0 && down > 0.2) ? dark : middle;
    });
    if (!isGold && reach > 2.5) { brush.put(x, y, COLOR.nest); brush.put(x + 1, y - 1, COLOR.nestLight); }
  };
  // Tábuas deitadas, de "thick" px cada uma
  const paintBoards = (brush, left, top, wide, tall, thick, [light, middle, dark] = WOOD) => {
    for (let k = 0; k < tall; k++) for (let i = 0; i < wide; i++) {
      const row = k % thick, knot = grain((left + i) >> 2, (top + k) >> 1) > 0.88;
      brush.put(left + i, top + k, row === 0 ? light : row === thick - 1 ? dark : knot ? dark : middle);
    }
  };
  const paintStaves = (brush, x, foot, half, tall, bulge = 3) => { // barril em pé: aduelas e três aros
    for (let k = 0; k < tall; k++) {
      const swell = half + sin((k / tall) * PI) * bulge, isHoop = k < 3 || k > tall - 4 || abs(k - tall / 2) < 1.6;
      for (let i = -ceil(swell); i <= swell; i++) {
        const side = i / swell, [light, middle, dark] = isHoop ? IRON : WOOD;
        if (abs(i) <= swell)
          brush.put(x + i, foot - k, wrap(i, 5) === 0 && !isHoop ? dark : side > 0.45 ? light : side < -0.5 ? dark : middle);
      }
    }
  };
  // Roda de carrinho de mão
  const paintWheel = (brush, x, y, reach) => {
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const far = hypot(i, j), isSpoke = abs(i) < 1 || abs(j) < 1;
      if (far <= reach + 0.3)
        brush.put(x + i, y + j, far > reach - 1.4 ? IRON[i > j ? 0 : 1] : far < 1.6 ? IRON[0] : isSpoke ? IRON[1] : COLOR.burrow);
    }
  };
  // Picareta: cabo de (x, y) na direção "angle" e o ferro curvo na ponta
  const paintPick = (brush, x, y, angle, long) => {
    const tipX = x + cos(angle) * long, tipY = y + sin(angle) * long;
    brush.limb([[x, y], [tipX, tipY]], 3, 2, COLOR.logLight, COLOR.logDark);
    for (let k = -9; k <= 9; k++) {
      const back = (k / 9) ** 2 * 4, left = tipX - sin(angle) * k - cos(angle) * back, row = tipY + cos(angle) * k - sin(angle) * back,
        thick = abs(k) > 6 ? 1 : 2;
      for (let i = 0; i < thick; i++) brush.put(left + i, row, k > 2 ? IRON[0] : IRON[1]);
      brush.put(left, row + 1, IRON[2]);
    }
  };

  // --- Obstáculos ------------------------------------------------------------------------------------------------
  const paintOreHeap = (brush) => { // montinho de minério
    const foot = brush.height - 2;
    for (
      const [x, up, reach, isGold] of [
        [7, 3, 4], [27, 3, 4], [12, 6, 4], [22, 6, 5], [17, 9, 5], [15, 3, 4], [21, 2, 3, true], [10, 9, 2, true]
      ]
    ) {
      paintOre(brush, x, foot - up, reach, isGold);
    }
    inkAround(brush);
  };
  const paintStuckPick = (brush) => { // picareta esquecida num bloco
    const foot = brush.height - 2;
    paintOre(brush, 12, foot - 4, 7); paintOre(brush, 22, foot - 3, 5); paintOre(brush, 5, foot - 2, 3, true);
    paintPick(brush, 14, foot - 7, -0.95, 17);
    inkAround(brush);
  };
  const paintBarrow = (brush) => { // carrinho de mão tombado, com a carga espalhada
    const foot = brush.height - 2;
    for (const [x, up, reach, isGold] of [[36, 3, 4], [43, 2, 3], [40, 6, 3, true], [47, 1, 2]])
      paintOre(brush, x, foot - up, reach, isGold);
    for (let k = 0; k < 17; k++) for (let i = -13 + k * 0.42; i < 14 - k * 0.3; i++) { // a caçamba, de boca para baixo
      const tone = k < 2 ? 2 : k > 14 || i > 9 - k * 0.3 ? 0 : i < -8 + k * 0.4 ? 2 : 1;
      brush.put(19 + i, foot - k - 1, k > 5 && k < 9 ? COLOR.moundLight : RED[tone]);
    }
    brush.limb([[1, foot - 11], [14, foot - 17], [28, foot - 19]], 3, 3, COLOR.logLight, COLOR.logDark); // varal
    brush.limb([[22, foot - 17], [31, foot - 20]], 2, 2, COLOR.rockLight, COLOR.rockDark);
    paintWheel(brush, 32, foot - 20, 6);
    inkAround(brush);
  };
  const paintKegs = (brush) => { // tonel de pé e barrilete deitado
    const foot = brush.height - 2;
    paintStaves(brush, 13, foot, 9, 30);
    for (let j = -8; j <= 8; j++) for (let i = -9; i <= 9; i++) { // o deitado mostra o fundo
      const far = hypot(i, j * 1.12);
      if (far > 9.4) continue;
      const hoop = i - j > 2 ? IRON[0] : IRON[1];
      const lid = far > 6.6 || wrap(i, 4) === 0 ? COLOR.logDark : i - j > 4 ? COLOR.logLight : COLOR.log;
      brush.put(33 + i, foot - 8 + j, far > 7.6 ? hoop : lid);
    }
    brush.oval(35, foot - 9, 1.6, 1.6, COLOR.burrow);
    inkAround(brush);
  };
  // Caixote de minério: rachado, a bola o desmancha
  const paintCrate = (brush) => {
    const foot = brush.height - 2, left = 3, wide = 32, tall = 25, top = foot - tall + 1;
    for (const [x, up, reach, isGold] of [[10, 26, 5], [25, 26, 5], [18, 28, 6], [30, 25, 3, true], [14, 30, 2, true]])
      paintOre(brush, x, foot - up, reach, isGold);
    paintBoards(brush, left, top, wide, tall, 6);
    for (let k = 0; k < tall; k++) for (let i = 0; i < 5; i++) { // ripas em pé, nas pontas, e a que cruza
      for (const at of [left + i, left + wide - 5 + i])
        brush.put(at, top + k, i === 0 ? COLOR.logDark : i === 4 ? COLOR.logLight : COLOR.log);
      const at = left + 5 + ((k + 0.5) / tall) * (wide - 14) + i;
      brush.put(at, top + k, i % 4 === 0 ? COLOR.logDark : i === 3 ? COLOR.logLight : COLOR.log);
    }
    for (const [x, y] of [[0, 0], [wide - 4, 0], [0, tall - 4], [wide - 4, tall - 4]]) { // cantoneiras
      for (let k = 0; k < 4; k++) for (let i = 0; i < 4; i++) {
        brush.put(left + x + i, top + y + k, (i + k) % 3 ? COLOR.rockDark : COLOR.rock);
      }
    }
    // racha
    for (let k = 0, x = left + 20; k < 16; k++) {
      x += brush.randomInt(3) - 1; brush.put(x, top + 2 + k, COLOR.burrow); if (k % 2) brush.put(x + 1, top + 2 + k, COLOR.logDark);
    }
    inkAround(brush);
  };

  // --- Tralha de mineiro ----------------------------------------------------------------------------------------------
  // Letras de tábua, de 3 por 5
  const LETTERS = deepFreeze({
    M: ['#.#', '###', '###', '#.#', '#.#'], I: ['###', '.#.', '.#.', '.#.', '###'], N: ['##.', '#.#', '#.#', '#.#', '#.#'],
    A: ['.#.', '#.#', '###', '#.#', '#.#'],
    V: ['#.#', '#.#', '#.#', '#.#', '.#.'], E: ['###', '#..', '##.', '#..', '###'], L: ['#..', '#..', '#..', '#..', '###'],
    H: ['#.#', '#.#', '###', '#.#', '#.#'],
  });
  const paintWord = (
    brush, word, left, top, zoom, color, slant = 0
  ) => [...word].forEach((letter, n) => LETTERS[letter]?.forEach((row, k) => (
    [...row].forEach((dot, i) => {
      if (dot === '#') for (let j = 0; j < zoom * zoom; j++) {
        const x = left + (n * 4 + i) * zoom + (j % zoom);
        brush.put(x, top + k * zoom + floor(j / zoom) + (x - left) * slant, color);
      }
    })
  )));
  // A tabuleta da entrada, pendurada torta por uma corrente só
  const paintBoard = (brush) => {
    const slant = 0.09;
    for (let i = 0; i < 88; i++) for (let k = 0; k < 19; k++) {
      const torn = i > 82 && grain(k >> 1, 4) > (88 - i) / 6,
        tone = k < 1 ? COLOR.logLight : k > 16 ? COLOR.logDark : k === 9 || grain(i >> 3, k) > 0.9 ? COLOR.logDark : COLOR.log;
      if (!torn) brush.put(4 + i, 12 + k + i * slant, tone);
    }
    paintWord(brush, 'MINA VELHA', 9, 16, 2, COLOR.logDark, slant); paintWord(brush, 'MINA VELHA', 8, 15, 2, COLOR.moundLight, slant);
    for (let k = 0; k < 14; k++) brush.put(12 + (k % 4 < 2 ? 0 : 1), k, k % 2 ? COLOR.rockLight : COLOR.rock); // a corrente que ficou
    inkAround(brush);
  };
  // Pilha de caixotes e barris, encostada na parede
  const paintStack = (brush) => {
    const foot = brush.height - 1;
    paintBoards(brush, 2, foot - 23, 30, 24, 6); paintBoards(brush, 34, foot - 17, 26, 18, 6); paintBoards(brush, 9, foot - 41, 24, 18, 6);
    for (const [left, top, wide, tall] of [[2, 23, 30, 24], [34, 17, 26, 18], [9, 41, 24, 18]]) {
      for (let k = 0; k < tall; k++) for (const i of [0, 1, wide - 2, wide - 1]) {
        brush.put(left + i, foot - top + k, i % 2 ? COLOR.log : COLOR.logDark);
      }
    }
    paintStaves(brush, 72, foot, 8, 25);
    brush.limb([[42, foot - 19], [54, foot - 25]], 2, 2, COLOR.rockLight, COLOR.rockDark); // pé de cabra largado em cima
  };
  // Cabideiro: pá, picareta, corda e capacete nos pregos
  const paintRack = (brush) => {
    paintBoards(brush, 0, 5, 70, 5, 5);
    paintPick(brush, 13, 44, -PI / 2, 33);
    brush.limb([[33, 9], [32, 36]], 2, 2, COLOR.logLight, COLOR.logDark);
    for (let k = 0; k < 13; k++) for (let i = -5 + max(0, k - 8); i <= 5 - max(0, k - 8); i++)
      brush.put(32 + i, 36 + k, i > 2 ? IRON[0] : i < -2 ? IRON[2] : IRON[1]);
    for (let turn = 0; turn < 3; turn++) for (let angle = 0; angle < PI * 2; angle += 0.09) { // rolo de corda
      brush.put(50 + cos(angle) * (6 - turn), 19 + sin(angle) * (9 - turn * 1.6), (angle * 9 | 0) % 3 ? COLOR.mound : COLOR.moundLight);
    }
    paintHelmet(brush, 64, 16);
  };
  const paintHelmet = (brush, x, y) => {
    brush.oval(
      x, y, 6.5, 6,
      (_, across, down) => (down > 0.1 ? 0 : across - down > 0.8 ? COLOR.nestLight : across < -0.4 ? COLOR.nestDark : COLOR.nest)
    );
    brush.line(x - 8, x + 8, y + 1, COLOR.nestDark);
    brush.disc(x + 5, y - 3, 1.7, COLOR.rockLight);
    brush.put(x + 6, y - 3, COLOR.glowCore);
  };
  // O quarto do último garimpeiro: rede armada, prateleira com latas, mesinha com o bule e, na parede, os dias contados a giz
  const paintRoom = (brush) => {
    const { width, height } = brush, foot = height - 1;
    for (const x of [14, 104]) { brush.limb([[x, foot], [x + (x > 50 ? 2 : -2), 14]], 5, 4, COLOR.logLight, COLOR.logDark); }
    for (let x = 14; x <= 104; x++) { // rede listrada, com a varanda de franjas
      const t = (x - 14) / 90, sag = 4 * t * (1 - t), top = 24 + sag * 30, deep = max(1, sag * 13), band = wrap(x, 13);
      for (let k = 0; k < deep; k++) {
        const cream = band < 6 ? COLOR.moundLight : k < 2 ? COLOR.white : k > deep - 3 ? COLOR.mound : COLOR.moundLight;
        brush.put(x, top + k, band > 3 ? cream : k < 2 ? RED[0] : RED[1]);
      }
      if (sag > 0.3) for (let k = 0; k < 5; k++) if ((x + k) % 3 === 0) brush.put(x, top + deep + k, COLOR.moundLight);
    }
    paintBoards(brush, 120, 20, 40, 3, 3);
    for (const [x, tall, tones] of [[123, 9, RED], [133, 12, IRON], [143, 7, GOLD], [151, 10, IRON]]) { // latas
      for (let k = 0; k < tall; k++) for (let i = 0; i < 7; i++) {
        brush.put(x + i, 19 - k, k === tall - 1 || i > 4 ? tones[0] : i < 2 ? tones[2] : tones[1]);
      }
    }
    paintBoards(brush, 118, foot - 26, 44, 4, 4); // mesinha, com o bule e a caneca
    for (const x of [122, 155]) brush.limb([[x, foot - 22], [x, foot]], 3, 3, COLOR.logLight, COLOR.logDark);
    for (let k = 0; k < 12; k++) for (let i = -5 + (k >> 2); i <= 5 - (k >> 2); i++)
      brush.put(132 + i, foot - 27 - k, i > 2 ? COLOR.cloudLight : i < -2 ? IRON[2] : IRON[1]);
    brush.limb([[137, foot - 30], [142, foot - 37]], 2, 1, IRON[0], IRON[1]);
    brush.oval(126, foot - 32, 2, 4, (far) => (far > 0.4 ? IRON[2] : 0));
    for (let k = 0; k < 5; k++) for (let i = 0; i < 6; i++) brush.put(147 + i, foot - 27 - k, i > 3 ? RED[0] : RED[1]);
    // riscos de giz: quatro em pé e um atravessado
    for (let n = 0; n < 5; n++) for (let group = 0; group < 3; group++) for (let k = 0; k < 9; k++) {
      const x = 30 + group * 17 + (n < 4 ? n * 3 : k * 1.5 - 1), y = 3 + (n < 4 ? k : 8 - k * 0.9);
      brush.put(x, y, COLOR.soilLight);
    }
  };
  // Bateia com pepitas, a peneira de quem lava ouro
  const paintPan = (brush) => {
    brush.oval(
      16, 6, 15, 5,
      (far, across, down) => (far > 0.72 ? (down > 0 ? COLOR.logDark : COLOR.logLight) : down < -0.2 ? COLOR.logDark : COLOR.log)
    );
    for (let i = 0; i < 9; i++) {
      const x = 8 + brush.randomInt(17), y = 5 + brush.randomInt(4); brush.put(x, y, GOLD[1]); brush.put(x + 1, y - 1, GOLD[0]);
    }
    for (let i = -11; i <= 11; i++) for (let k = 0; k < 4 - abs(i) / 4; k++) brush.put(16 + i, 11 + k, COLOR.logDark);
  };
  // O baú do fundo do lago. A tampa e o fundo ficam atrás de quem entra; a frente, com a fechadura, na frente dele
  const CHEST = deepFreeze({ width: 84, height: 60 });
  const paintChestBack = (brush) => {
    const foot = brush.height - 1;
    for (let k = 0; k < 24; k++) { // a tampa, caída para trás
      const half = 35 - (k > 17 ? (k - 17) ** 1.6 : 0) - k * 0.1;
      for (let i = -half; i <= half; i++) {
        const hoop = abs(abs(i) - 24) < 2.6 || k < 2, [light, middle, dark] = hoop ? IRON : WOOD;
        brush.put(42 + i, foot - 31 - k, k > 20 || i > 27 ? light : k % 7 === 6 || i < -28 ? dark : middle);
      }
    }
    for (let k = 0; k < 32; k++) for (let i = -35; i <= 35; i++)
      brush.put(42 + i, foot - k, k > 28 ? COLOR.logDark : dither(i + 64, k) > k * 0.7 ? COLOR.burrow : COLOR.soilDeep);
    // ouro até a borda
    for (let i = 0; i < 40; i++) {
      const x = 12 + brush.randomInt(60);
      paintOre(brush, x, foot - 27 + brush.randomInt(4) + abs(x - 42) * 0.05, 1 + brush.randomInt(2), true);
    }
    inkAround(brush);
  };
  const paintChestFront = (brush) => {
    const foot = brush.height - 1;
    for (let k = 0; k < 26; k++) for (let i = -35; i <= 35; i++) {
      const isHoop = abs(abs(i) - 24) < 2.6 || k > 23 || k < 2, [light, middle, dark] = isHoop ? IRON : WOOD;
      brush.put(42 + i, foot - k, k > 24 || i > 32 ? light : k % 8 === 7 || i < -32 ? dark : grain(i >> 3, k) > 0.86 ? dark : middle);
    }
    for (let k = 0; k < 10; k++) for (let i = -5; i <= 5; i++)
      brush.put(42 + i, foot - 13 - k, abs(i) < 2 && k > 2 && k < 7 ? COLOR.burrow : i > 2 ? GOLD[0] : i < -3 ? GOLD[2] : GOLD[1]);
    for (let i = 0; i < 22; i++) paintOre(brush, 10 + brush.randomInt(64), foot - 25 - brush.randomInt(2), 1 + brush.randomInt(2), true);
    inkAround(brush);
  };

  // O respiro da mina por dentro: toras empilhadas de parede a parede, ninhos nas frestas e o luar que passa pela grade lá do alto. Onde o
  // poço acaba, no teto da sala, só a luz continua
  const SHAFT = deepFreeze({ width: 94, height: 286, lined: 206 });
  const COLD = [COLOR.treeDark, COLOR.hillDark, COLOR.hill, COLOR.hillLight, COLOR.capyLight, COLOR.white];
  const moonAt = (x, y) => { // quanto luar bate em cada ponto, de 0 a 1
    const across = (x - 40 - y * 0.05) / (17 + y * 0.1);
    return max(0, 1 - across * across) * (1 - (y / SHAFT.height) * 0.4);
  };
  const STRAW = [COLOR.moundLight, COLOR.mound, COLOR.moundDark];
  const paintStraw = (brush, x, y, wide, tall) => { // tigela de palha trançada, com fiapos soltos na borda
    for (let i = -wide; i <= wide; i++) {
      const side = i / (wide + 0.5), deep = tall * Math.sqrt(1 - side * side);
      for (let k = 0; k < deep; k++)
        brush.put(
          x + i, y + k,
          wrap(i + k * 2, 5) === 0 ? STRAW[2] : k < 2 || side > 0.55 ? STRAW[0] : k > deep - 2 || side < -0.6 ? STRAW[2] : STRAW[1]
        );
      if (grain(i, wide) > 0.6) brush.limb([[x + i, y], [x + i * 1.12, y - 2 - grain(i, 3) * 3]], 1, 1, STRAW[0], STRAW[1]);
    }
  };
  const paintShaft = (brush) => {
    const { width, height, lined } = SHAFT;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const moon = moonAt(x, y);
      if (y >= lined) {
        if (dither(x, y) < moon * 21 - 3) brush.put(x, y, moon > 0.3 && dither(x + 2, y) < 7 ? COLOR.hillLight : COLOR.hill); continue;
      }
      const row = y % 14, log = floor(y / 14), round = row < 1 ? 0.8 : row > 12 ? -1.3 : row > 9 ? -0.5 : row < 4 ? 0.35 : 0,
        knot = grain((x + log * 37) >> 3, log * 5 + (row >> 2)) > 0.84;
      brush.put(x, y, ramp(x, y, 0.95 + round - (knot ? 0.4 : 0) + moon * 3.1, COLD, 0.7));
    }
    // o céu, e a grade de tábuas
    for (let i = 0; i < width; i++) for (let k = 0; k < 15; k++) if (k < 13 || (i % 19 > 4 && dither(i, k) < 9))
      brush.put(i, k, k < 2 ? COLOR.white : COLD[4]);
    for (let left = -4; left < width; left += 19) for (let i = 0; i < 9; i++) for (let k = 0; k < 13; k++)
      brush.put(left + i + k * 0.2, k, i > 7 ? COLOR.hill : COLOR.treeDark);
    for (let i = 0; i < width; i++) for (let k = 0; k < 4; k++) brush.put(i, 5 + k, k < 1 ? COLOR.hill : COLOR.treeDark);
    for (const [x, y] of [[14, 74], [78, 47], [77, 132], [12, 172]]) { // buracos com ninho
      brush.oval(x, y, 10, 9, (far, across, down) => (far > 0.86 ? (down > 0.3 ? COLD[3] : COLD[0]) : COLOR.burrow));
      paintStraw(brush, x, y + 2, 9, 7);
    }
    // os esteios dos cantos
    for (const [left, side] of [[0, 1], [width - 7, -1]]) for (let y = 0; y < lined; y++) for (let i = 0; i < 7; i++) {
      brush.put(
        left + i, y, side * (i - 3) > 1 ? COLOR.hillLight : side * (i - 3) < -1 || (y + left) % 37 < 2 ? COLOR.treeDark : COLOR.hill
      );
    }
    paintBoards(brush, 0, lined - 6, width, 9, 9);
  };
  // O ninho grande, no alto do respiro: a palha de trás e, na frente do ovo, a borda
  const paintNest = (brush) => {
    paintStraw(brush, 27, 8, 25, 12);
    // penas
    for (const [x, y, lean] of [[9, 6, -1], [44, 5, 1], [36, 4, 1]])
      brush.limb([[x, y + 4], [x + lean * 3, y - 3]], 3, 1, COLOR.canaryLight, COLOR.canary);
    inkAround(brush);
  };
  const paintNestFront = (brush) => { paintStraw(brush, 27, 1, 22, 8); };

  // A casa da Mãe-do-Ouro: um veio que se abre feito sol na rocha e, no chão, o ouro que ninguém voltou para buscar
  const paintGoldSun = (brush) => {
    const { width, height } = brush, centerX = width / 2, centerY = height - 27;
    for (let n = 0; n < 13; n++) { // os raios: grossos perto do meio, tortos e finos na ponta
      const angle = PI * (1.02 + (n / 12) * 0.96) + brush.jitter(0.08), long = (n % 2 ? 27 : 40) + brush.randomInt(9),
        bend = brush.jitter(0.34);
      const reach = (share, turn = 0) => [
        centerX + cos(angle + turn) * long * share * 1.25, centerY + sin(angle + turn) * long * share * 0.98
      ];
      brush.limb([reach(0.3), reach(0.62, bend * 0.5), reach(1, bend)], n % 2 ? 3 : 5, 1, GOLD[0], GOLD[2]);
      if (n % 2 === 0) brush.limb([reach(0.66, bend * 0.5), reach(0.94, bend + 0.24)], 2, 1, GOLD[0], GOLD[2]);
    }
    brush.oval(
      centerX, centerY, 15, 14, (far, across, down) => (far > 0.8 ? GOLD[across - down > 0.2 ? 0 : 2] : far > 0.62 ? GOLD[1] : COLOR.burrow)
    );
    for (let n = 0; n < 90; n++) { // o monte, mais alto nas beiradas, para não tapar o ovo
      const x = 4 + brush.randomInt(width - 8), away = abs(x - centerX) / centerX, tall = away * 13 * (0.55 + 0.45 * sin(x * 0.21) ** 2);
      paintOre(brush, x, height - 2 - brush.randomInt(max(1, ceil(tall))), 1 + brush.randomInt(3), true);
    }
    for (const x of [15, width - 21]) {
      brush.oval(x + 3, height - 8, 13, 5, (far, _, down) => (far > 0.74 ? WOOD[down > 0 ? 2 : 0] : WOOD[1]));
      for (let n = 0; n < 9; n++) paintOre(brush, x - 4 + brush.randomInt(15), height - 10 - brush.randomInt(4), 2, true);
    }
  };

  // --- A calha do primeiro vagonete --------------------------------------------------------------------------------------
  // Funil de tábuas por onde o minério cai na caçamba. "neck" é a linha em que ele vira boca, e "mouth", aquela em que ela acaba
  const CHUTE = deepFreeze({ width: 132, height: 110, wide: 56, half: 28, neck: 76, mouth: 101 });
  const chuteHalf = (y) => (y > CHUTE.neck ? CHUTE.half : CHUTE.wide - ((y - 9) / (CHUTE.neck - 9)) * (CHUTE.wide - CHUTE.half));
  const paintChute = (brush) => {
    const middleX = CHUTE.width / 2, { neck, mouth } = CHUTE;
    // a carga que aparece na boca
    for (let i = 0; i < 9; i++) paintOre(brush, middleX - 24 + i * 6, mouth - 1 + (i % 3), 3 + (i % 2) * 2, i % 4 === 1);
    for (let y = 9; y < mouth; y++) for (let i = -ceil(chuteHalf(y)); i <= chuteHalf(y); i++) {
      const side = i / chuteHalf(y), board = (side + 1) * 4, isGap = board % 1 < 0.13 && abs(side) < 0.98,
        knot = grain(floor(board) * 7, y >> 3) > 0.86 && wrap(y, 8) < 3;
      const isBand = [18, 46, neck].some((at) => y >= at && y < at + 5) || y > mouth - 7, isBolt = isBand && abs((board % 1) - 0.5) < 0.12;
      const [light, middle, dark] = isBand ? IRON : WOOD, isRivet = isBolt && wrap(y, 5) < 3;
      const tone = knot || side < -0.55 ? dark : side > 0.62 ? light : middle;
      if (abs(side) <= 1) brush.put(middleX + i, y, isRivet ? IRON[0] : isGap && !isBand ? COLOR.burrow : tone);
    }
    // a tábua que falta, com o minério aparecendo
    for (let y = 25; y < 45; y++) for (let i = -7 + (y > 40 ? 2 : 0); i < 5 - (y < 28 ? 3 : 0); i++) {
      brush.put(middleX + i, y, COLOR.burrow);
    }
    for (const [x, y, reach, isGold] of [[-3, 41, 4], [3, 42, 3, true], [0, 36, 3], [-4, 34, 2, true]]) {
      paintOre(brush, middleX + x, y, reach, isGold);
    }
    brush.limb([[middleX + CHUTE.half - 2, 90], [middleX + 40, 82], [middleX + 47, 72]], 4, 3, IRON[0], IRON[2]); // alavanca da comporta
    brush.disc(middleX + 48, 70, 3.4, RED[1]); brush.put(middleX + 49, 69, RED[0]);
    paintBoards(brush, 0, 0, CHUTE.width, 9, 9);
    for (const x of [22, 96]) for (let k = 0; k < 9; k++) for (let i = 0; i < 6; i++) brush.put(x + i, k, IRON[i > 3 ? 0 : i < 1 ? 2 : 1]);
    inkAround(brush);
  };
  // "x" é o meio dela e "y", a altura da boca. Pende tão perto do vagonete que quem pula ali cai dentro dele. Quando ele embarca, a carga
  // que estava presa despenca
  const SPILL = 2.4; // segundos até outra carga se juntar na boca
  const minaCalha = {
    create: ({ x, y }) => ({ x: x - CHUTE.width / 2, width: CHUTE.width, height: y, spilled: 0 }),
    step: (item, { hero }, dt) => {
      if (item.spilled) return { ...item, spilled: item.spilled > SPILL ? 0 : item.spilled + dt };
      const at = { x: centerX(item), y: item.height };
      if (!hero.ride || abs(hero.x - at.x) > 24) return item;
      return { item: { ...item, spilled: dt }, events: [{ type: 'crash', at, sound: 'crumble' }] };
    },
    draw: (frame, { x, height, spilled }, { lens, time }) => {
      const left = lens.column(x), mouth = lens.row(height), stones = spilled ? 11 : 1;
      for (let i = 0; i < stones; i++) { // o que cai: a carga toda no embarque, e de vez em quando uma pedrinha
        const since = spilled ? spilled - i * 0.035 : time % 2.3, fall = 750 * since * since;
        if (since < 0 || fall > 56) continue;
        const [light, , dark] = i % 3 === 0 ? GOLD : STONE, reach = spilled ? 2 + (i % 3) : 2, column = left + 44 + ((i * 17 + 20) % 44);
        frame.rect(column, mouth + fall - 2, reach + 1, reach + 1, dark); frame.rect(column + 1, mouth + fall - 2, reach, reach, light);
      }
      // cunhas entre a travessa e a rocha
      for (let i = 6; i < CHUTE.width - 8; i += 11) frame.rect(left + i, mouth - CHUTE.mouth - 6, 7, 6, COLOR.logDark);
      frame.blit(SPRITES.minaCalha, left, mouth - CHUTE.mouth);
    },
  };

  // --- A casinha do guincho -----------------------------------------------------------------------------------------------
  // Pende por cima do balde, no píer: telhado de zinco, janela acesa com alguém de vigia lá dentro e, do lado, a roda do guincho
  const HUT = deepFreeze({ width: 100, height: 118, left: 12, wide: 76, eaves: 44, foot: 111, window: [40, 71], hub: [76, 71] });
  const paintHutWalls = (brush) => { // tábuas em pé, com as quinas mais grossas e duas vigas deitadas embaixo
    const { left, wide, eaves, foot } = HUT;
    const plankTone = (i, y) => (i % 9 === 0 || y < eaves + 5 ? 2 : i > wide - 22 && i % 9 > 5 ? 0 : 1);
    for (let y = eaves - 6; y < foot; y++) for (let i = 0; i < wide; i++) {
      const up = foot - y, isBeam = up < 7 || (up > 11 && up < 15), isCorner = i < 5 || i > wide - 6;
      const isKnot = grain(floor(i / 9) * 5 + 2, y >> 3) > 0.88 && i % 9 > 2 && i % 9 < 6 && y % 8 < 3;
      const beamTone = up === 6 || up === 14 ? 0 : up === 1 ? 2 : 1, cornerTone = i % (wide - 5) > 3 ? 0 : 1;
      brush.put(left + i, y, WOOD[isBeam ? beamTone : isCorner ? cornerTone : isKnot ? 2 : plankTone(i, y)]);
    }
  };
  const paintHutWindow = (brush) => { // acesa, com uma coruja de vigia
    const [glassX, glassY] = HUT.window;
    for (let y = -11; y <= 11; y++) for (let x = -13; x <= 13; x++) {
      const isFrame = abs(x) > 10 || abs(y) > 8, isBar = x === 0 || y === -1;
      const glass = hypot(x - 3, y - 2) < 7 ? COLOR.glowCore : COLOR.glow;
      brush.put(glassX + x, glassY + y, isFrame ? WOOD[y < -8 || x > 10 ? 0 : 2] : isBar ? WOOD[2] : glass);
    }
    brush.oval(glassX - 5, glassY + 5, 4, 4, COLOR.ink);
    brush.oval(glassX - 5, glassY + 1, 3.2, 3.2, COLOR.ink);
    for (const x of [-7, -4]) { brush.put(glassX + x, glassY - 2, COLOR.ink); brush.put(glassX + x, glassY + 1, COLOR.glowCore); }
  };
  const paintHutRoof = (brush) => { // de duas águas, de folhas de zinco onduladas, remendadas e com ferrugem
    const { left, wide, eaves } = HUT, SEAM = 24;
    for (let y = 4; y < eaves + 3; y++) {
      const half = 3 + ((y - 4) / (eaves - 2)) * 46;
      for (let i = -ceil(half); i <= half; i++) {
        const isLit = i > 0, wave = wrap(i + (y > SEAM ? 2 : 0), 6), isRusty = wave > 0 && grain((i + 60) >> 3, (y >> 3) + 5) > 0.74;
        const zinc = isLit ? [COLOR.rockLight, COLOR.rock] : [COLOR.rock, COLOR.rockDark];
        const [crest, hollow] = isRusty ? [COLOR.extra11, COLOR.moundDark] : zinc;
        const sheet = y === SEAM || y === SEAM + 1 ? COLOR.ink : wave < 1 ? COLOR.rockDark : wave < 3 ? crest : hollow;
        brush.put(left + wide / 2 + i, y, half - abs(i) < 3.2 ? WOOD[isLit ? 0 : 1] : sheet);
      }
    }
  };
  const paintWinch = (brush) => { // a roda de ferro, de onde o cabo desce para o trilho do balde
    const [hubX, hubY] = HUT.hub;
    for (let y = hubY; y < HUT.foot + 3; y++) {
      brush.put(hubX - 9, y, y % 3 ? COLOR.white : COLOR.rock);
      brush.put(hubX - 8, y, COLOR.ink);
    }
    brush.oval(hubX, hubY, 10.4, 10.4, COLOR.ink);
    for (let y = -9; y <= 9; y++) for (let x = -9; x <= 9; x++) {
      const far = hypot(x, y);
      if (far < 9.4 && (far > 7 || far < 2 || x === 0 || y === 0)) brush.put(hubX + x, hubY + y, IRON[x - y > 3 ? 0 : x - y < -5 ? 2 : 1]);
    }
  };
  const paintHut = (brush) => { paintHutWalls(brush); paintHutWindow(brush); paintHutRoof(brush); paintWinch(brush); inkAround(brush); };
  // "x" é a ponta esquerda da casinha e "y", a altura do piso dela
  const minaGuincho = {
    create: ({ x, y }, ground) => ({ x: x - HUT.left, width: HUT.width, height: y, pier: floorAt(ground, x + 3, y - 20) }),
    draw: (frame, { x, height, pier }, { lens }) => {
      const left = lens.column(x), top = lens.row(height) - HUT.foot, [glassX, glassY] = HUT.window;
      post(frame, left + HUT.left + 1, lens.row(height), lens.row(pier) + 1, 7);
      strut(frame, left + HUT.left + 6, lens.row(height) + 16, left + HUT.left + 22, lens.row(height), 3);
      gleam(frame, left + glassX, top + glassY, 104);
      frame.blit(SPRITES.minaGuincho, left, top);
    },
  };

  // --- As tábuas da boca da saída -------------------------------------------------------------------------------------------
  const OLD_WOOD = [COLOR.log, COLOR.logDark, COLOR.soilDeep];
  // Tábua girada de "angle" em volta do meio dela, com o contorno escuro e um prego em cada ponta
  const drawBoard = (frame, x, y, angle, long, thick, [light, middle, dark]) => {
    const c = cos(angle), s = sin(angle), half = long / 2;
    for (const edge of [1, 0]) for (let i = -half - edge; i <= half + edge; i += 0.7) {
      for (let k = -thick / 2 - edge; k <= thick / 2 + edge; k += 0.7) {
        const isNail = abs(abs(i) - half + 6) < 1 && abs(k) < 1, isVein = abs(k - 0.5) < 0.5 && wrap(i, 17) < 8;
        const tone = k < 1.4 - thick / 2 ? light : isNail ? COLOR.ink : k > thick / 2 - 1.6 || isVein ? dark : middle;
        frame.set(round(x + i * c - k * s), round(y + i * s + k * c), edge ? COLOR.ink : tone);
      }
    }
  };
  // As peças do tapume, das de trás para as da frente: quanto o meio de cada uma fica para o lado e acima do piso, giro, comprimento,
  // grossura e madeira
  const FENCE = deepFreeze([
    [-19, 45, PI / 2, 108, 8, WOOD], [19, 52, PI / 2, 92, 8, WOOD],
    [2, 16, -0.05, 58, 10, OLD_WOOD], [-3, 39, 0.07, 54, 10, WOOD], [3, 62, -0.09, 60, 10, OLD_WOOD], [-2, 87, 0.06, 56, 10, WOOD],
    [0, 50, 0.84, 92, 9, WOOD], [0, 50, -0.84, 92, 9, WOOD],
  ]);
  const OPENING = 190; // a altura da galeria ali: nem quem pula passa sem bater nelas
  // Apodrecidas: quem chega embalado passa por elas, no vagonete ou a pé, sem perder a velocidade. "broken" é o tempo desde a batida, e
  // "push", a velocidade com que elas saem voando
  const minaTapume = {
    front: true,
    create: ({ x, y }) => ({ x: x - 24, width: 48, height: y, broken: 0, push: 0 }),
    boxes: ({ x, height, broken }) => (broken ? [] : [{ x: x + 10, y: -height - OPENING, width: 28, height: OPENING }]),
    step: (item, _, dt) => (item.broken > 1.3 ? { item: null, events: [] } : item.broken ? { ...item, broken: item.broken + dt } : item),
    touch: (hero, item) => ({
      item: { ...item, broken: 1 / 120, push: max(260, hero.vx, hero.ride ? 430 : 0) }, points: CONFIG.score.smash, tally: { smashes: 1 },
      events: [{ type: 'smash', at: { x: centerX(item), y: hero.y + 18 } }],
    }),
    draw: (frame, { x, width, height, broken, push }, { lens }) => {
      const column = lens.column(x + width / 2), foot = lens.row(height);
      if (!broken) for (let k = 4; k < 88; k++) for (let i = -18; i < 18; i++) { // o sol, pelas frestas
        frame.set(column + i, foot - k, abs(i) < 12 || dither(i + 32, k) < 9 ? COLOR.glowCore : COLOR.glow);
      }
      FENCE.forEach(([aside, up, angle, long, thick, wood], n) => {
        const kick = 0.6 + grain(n, 5) * 0.75, fly = broken * push * kick, fall = 700 * broken * broken - broken * 330 * grain(n, 8);
        drawBoard(frame, column + aside + fly, foot - up + fall, angle + broken * (grain(n, 2) - 0.4) * 16, long, thick, wood);
      });
    },
  };

  addSprites({
    minaCalha: drawing(CHUTE.width, CHUTE.height, paintChute, 25), minaGuincho: drawing(HUT.width, HUT.height, paintHut, 26),
    minaOuro: drawing(104, 70, paintGoldSun, 24),
    minaRespiro: drawing(SHAFT.width, SHAFT.height, paintShaft, 21), minaNinho: drawing(54, 22, paintNest, 22),
    minaNinhoFrente: drawing(54, 9, paintNestFront, 23),
    minaMinerio: drawing(34, 18, paintOreHeap, 2), minaPicareta: drawing(34, 29, paintStuckPick, 4),
    minaCarrinho: drawing(52, 32, paintBarrow, 6),
    minaTonel: drawing(46, 34, paintKegs, 3), minaCaixote: drawing(38, 38, paintCrate, 9),
    minaTabuleta: drawing(98, 44, paintBoard, 8), minaPilha: drawing(84, 46, paintStack, 11), minaCabide: drawing(74, 52, paintRack, 12),
    minaQuarto: drawing(170, 78, paintRoom, 13), minaBateia: drawing(33, 16, paintPan, 14),
    minaBauFundo: drawing(CHEST.width, CHEST.height, paintChestBack, 15), minaBauFrente: drawing(CHEST.width, 30, paintChestFront, 16),
  });

  return { paintOre, paintBoards, dither, IRON, RED, gadgets: { minaCalha, minaGuincho, minaTapume } };
})();
