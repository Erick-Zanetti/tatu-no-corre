/* =====================================================================================================
   REFÚGIO, TERRA: o chão fofo de chuva, a pedra molhada com musgo, a areia da praia, a parede da gruta, os galhos e os enfeites
   ===================================================================================================== */

const TERRA_REFUGIO = (() => {
  const { paintLeaves, paintFern, paintBromeliad } = PINCEIS_MATA, { paintBlades, createClouds } = PINCEIS_REFUGIO;
  const { round, floor, sin, cos, min, max, abs, sqrt, PI } = Math;
  const LEAVES = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark];

  // --- O chão -------------------------------------------------------------------------------------------------

  // Borda de capim alto e macio: três linhas de luz, franja comprida e, aqui e ali, um trevo
  const paintLushTurf = (brush) => {
    const { width, put } = brush, wave = waves(width, [31, 1.6], [83, 1.3, 0.3], [17, 1.1, 0.7]);
    for (let x = 0; x < width; x++) {
      const tip = grain(x, 3) > 0.62 ? 1 + floor(grain(x, 4) * 4) : 0, fringe = 8 + round(wave[x] + grain(x >> 1, 7) * 3);
      for (let k = -tip; k < fringe + 3; k++) {
        const isBright = k === -tip || (k >= 0 && k < 2);
        const tone = isBright ? COLOR.grassLight : k < fringe - 3 ? COLOR.grass : k < fringe ? COLOR.grassDark : COLOR.soilDeep;
        put(x, GROUND_LINE + k, tone);
      }
      if (grain(x, 9) > 0.86) {
        put(x, GROUND_LINE + 3 + (x % 3), COLOR.grassDark); put(x + 1, GROUND_LINE + 3 + (x % 3), COLOR.grassLight);
      }
    }
  };

  // Toca com um tatu dormindo na palha: o vale também é casa de outros
  const paintDen = (brush, x, depth, isFamily) => {
    const floorAt = GROUND_LINE + depth + 9;
    brush.oval(x, GROUND_LINE + depth, 34, 17, COLOR.soilDeep);
    brush.oval(x, GROUND_LINE + depth, 32, 15, COLOR.burrow);
    paintStraw(brush, x, floorAt + 1);
    const coat = { l: COLOR.shell, m: COLOR.shellDark, d: COLOR.soilDeep, s: COLOR.skinDark, t: COLOR.mound, '#': COLOR.soilDeep };
    brush.stamp('sleeper', x - (isFamily ? 8 : 2), floorAt + 1, coat);
    if (!isFamily) return;
    brush.oval(x + 17, floorAt - 3, 6, 4.4, (distance, across, down) => (
      down > 0.7 ? COLOR.soilDeep : abs((across * 6) % 3) < 0.8 ? COLOR.shellDark : across - down > 0.5 ? COLOR.shellLight : COLOR.shell
    ));
  };

  const paintSoil = (brush) => {
    const { width } = brush;
    const shallow = waves(width, [5, 3, 0.2], [13, 2, 0.5], [37, 1]), deep = waves(width, [3, 10, 0.4], [7, 5, 0.1], [23, 1.5]);
    paintStrata(brush, shallow, deep);
    paintClods(brush);
    paintStones(brush, deep);
    for (let i = 0; i < 9; i++) { // seixos de rio, em fileira
      const x = 60 + i * 142 + brush.randomInt(40), y = GROUND_LINE + 52 + brush.randomInt(40), count = 3 + brush.randomInt(4);
      for (let k = 0; k < count; k++) {
        const left = x + k * 8 + brush.randomInt(3), top = y + brush.randomInt(4), wide = 3 + brush.randomInt(2);
        paintLump(brush, left, top, wide, 2 + brush.randomInt(2), [COLOR.rockLight, COLOR.rock, COLOR.rockDark]);
      }
    }
    for (const [x, length, wide] of [
      [52, 96, 4], [214, 132, 5], [470, 84, 4], [604, 150, 6], [806, 100, 4], [960, 126, 5], [1180, 90, 4],
    ]) paintRoot(brush, { x, depth: 6, length, width: wide });
    paintDen(brush, 700, 74, true); paintDen(brush, 140, 176, false);
    paintLushTurf(brush);
    paintFlowers(brush);
  };

  // --- A pedra -------------------------------------------------------------------------------------------------

  // Pedra em blocos de tamanhos diferentes: cada ponto é da semente mais perto (umas puxam mais do que outras), e a fenda fica onde duas
  // empatam. Casa nos quatro lados
  const paintFacets = (brush, top, [light, middle, dark, crack], { across, down, seed, contrast = 1 }) => {
    const { width, height } = brush, tall = height - top, columns = round(width / across), rows = round(tall / down);
    const wide = width / columns, high = tall / rows, count = columns + 4;
    const tones = [light, middle, dark], rough = createClouds(5, 4, seed);
    const field = (visit) => Float32Array.from({ length: count * (rows + 4) }, (_, n) => {
      const i = (n % count) - 2, j = floor(n / count) - 2;
      return visit(i, j, wrap(i, columns), wrap(j, rows));
    });
    const spotX = field((i, j, a, b) => (i + 0.06 + grain(a + seed, b * 7) * 0.88) * wide);
    const spotY = field((i, j, a, b) => (j + 0.06 + grain(a * 5 + 3, b + seed) * 0.88) * high);
    const shade = field((i, j, a, b) => grain(a * 3 + seed, b * 3 + 1));
    const pull = field((i, j, a, b) => grain(a * 11 + 2, b * 5 + seed) * 0.42);
    for (let y = 0; y < tall; y++) for (let x = 0; x < width; x++) {
      const i = floor(x / wide) + 1, j = floor(y / high) + 1, bend = sin(x * 0.19 + y * 0.07) * 1.6; // a fenda não é reta
      let best = 1e9, next = 1e9, owner = 0;
      for (let b = j; b < j + 3; b++) for (let a = i; a < i + 3; a++) {
        const n = b * count + a, dx = (x + bend - spotX[n]) / across, dy = (y - spotY[n]) / down;
        const far = sqrt(dx * dx + dy * dy) - pull[n];
        if (far < best) { next = best; best = far; owner = n; } else if (far < next) next = far;
      }
      const gap = next - best, lean = ((x - spotX[owner]) / across) * 0.8 - ((y - spotY[owner]) / down) * 1.05;
      const tone = 1.05 - lean * 1.2 * contrast + (shade[owner] - 0.5) * 1.1 + (rough(x, y) - 0.5) * 0.7;
      const rim = lean > 0.05 ? light : lean < -0.2 ? dark : 0; // a quina de cada bloco
      brush.put(x, top + y, gap < 0.05 ? crack : (gap < 0.12 && rim) || ramp(x, y, tone, tones, 0.35));
    }
  };

  // Uma coluna de musgo, da beirada para baixo: fofo e claro em cima, ralo e escuro na franja. "most" é o quanto ele pode descer
  const paintMoss = (brush, x, row, most, seed = 0) => {
    const [light, middle, dark] = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];
    const wide = grain(x >> 3, seed) * 0.6 + grain(x >> 1, seed + 5) * 0.4, extra = grain(x, seed + 9) > 0.7 ? 3 : 0;
    const long = min(most, round(2 + wide * 7 + extra)), tip = grain(x, seed + 13) > 0.55 ? 1 + floor(grain(x, seed + 14) * 2.4) : 0;
    for (let k = -tip; k < long; k++) {
      const speck = grain(x, k * 3 + seed), depth = k / max(3, long);
      const high = speck > 0.45 ? light : middle, half = speck > 0.75 ? light : speck > 0.25 ? middle : dark;
      brush.put(x, row + k, k < 1 ? light : depth < 0.4 ? high : depth < 0.75 ? half : speck > 0.4 ? dark : COLOR.leafDark);
    }
  };

  const paintStone = (brush) => {
    paintFacets(brush, GROUND_LINE, [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.extra10], { across: 24, down: 25, seed: 5 });
    for (let n = 0; n < 70; n++) { // manchas de musgo e de líquen
      const x = brush.randomInt(brush.width), y = 26 + brush.randomInt(brush.height - 34);
      const size = 2 + brush.randomInt(4), isPale = brush.chance(0.3);
      for (let k = 0; k < size * size; k++) {
        const angle = brush.random() * 7, far = brush.random() * size;
        brush.put(x + cos(angle) * far * 1.5, y + sin(angle) * far, isPale ? COLOR.mist : far < size * 0.5 ? COLOR.grass : COLOR.leafDark);
      }
    }
    for (let x = 0; x < brush.width; x++) paintMoss(brush, x, GROUND_LINE, 13, 21);
  };

  // Areia da praia: dourada em cima, com marolas, e conchas
  const paintSand = (brush) => {
    const { width, height } = brush, tones = [COLOR.extra13, COLOR.extra14, COLOR.extra15, COLOR.extra16];
    const rough = createClouds(8, 4, 2);
    for (let x = 0; x < width; x++) for (let y = GROUND_LINE; y < height; y++) {
      const depth = y - GROUND_LINE, wave = sin((x / width) * PI * 2 * 23 + sin(depth * 0.21) * 1.6) * 0.16;
      brush.put(x, y, ramp(x, y, depth < 2 ? 0 : 0.25 + depth / 44 + wave + (rough(x, y) - 0.5) * 0.4, tones, 0.5));
    }
    for (let x = 9; x < width; x += 26 + brush.randomInt(40)) { // conchas e pedrinhas
      const y = GROUND_LINE + 5 + brush.randomInt(22);
      if (brush.chance(0.4)) {
        brush.oval(x, y, 2, 1.6, COLOR.white); brush.put(x - 1, y + 1, COLOR.extra1); brush.put(x + 1, y, COLOR.extra1);
      } else paintLump(brush, x, y, 2, 1, [COLOR.extra13, COLOR.extra15, COLOR.extra16]);
    }
  };

  // Parede da gruta: ardósia azul, com o brilho apagado de cristais pequenos
  const paintWall = (brush) => {
    paintFacets(brush, 0, [COLOR.extra9, COLOR.extra10, COLOR.extra11, COLOR.extra11], { across: 26, down: 21, seed: 11, contrast: 0.8 });
    for (let n = 0; n < 34; n++) {
      const x = brush.randomInt(brush.width), y = 4 + brush.randomInt(brush.height - 12), tall = 2 + brush.randomInt(4);
      for (let k = 0; k < tall; k++) {
        brush.put(x + (k >> 1), y - k, k === tall - 1 ? COLOR.extra5 : COLOR.extra7); brush.put(x + 1 + (k >> 1), y - k, COLOR.extra8);
      }
    }
  };

  // --- Galhos em que se pisa -------------------------------------------------------------------------------------

  // Só o que cobre o galho: musgo, samambaia e bromélia. A madeira é a da árvore, pintada com ela
  const paintMossyBough = (brush, { width, drop }) => {
    const at = (x) => (drop * x) / width;
    for (let x = -5; x < width + 6; x++) {
      const edge = min(x + 6, width + 6 - x), thick = min(10, 4 + edge * 0.35);
      const hang = grain(x >> 1, 31) > 0.62 ? 3 + floor(grain(x >> 1, 32) * 6) : 1;
      for (let k = 0; k < thick; k++) {
        const isDark = k >= 2 && (k >= thick - 3 || grain(x >> 2, k) > 0.68);
        brush.put(x, at(x) + 1 + k, isDark ? COLOR.logDark : COLOR.log);
      }
      if (edge < 3) continue;
      for (let k = -1; k < hang + 1; k++) brush.put(x, at(x) + k, k < 1 ? COLOR.grassLight : k < hang ? COLOR.grass : COLOR.grassDark);
    }
    for (let x = 10 + brush.randomInt(10); x < width - 8; x += 34 + brush.randomInt(26)) {
      paintFern(brush, x, at(x) + 1, 9 + brush.randomInt(4), LEAVES, { count: 5 });
    }
    if (width > 90) paintBromeliad(brush, width * 0.72, at(width * 0.72) + 1, 11, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
    for (let x = 4 + brush.randomInt(20); x < width; x += 24 + brush.randomInt(30)) {
      const long = 7 + brush.randomInt(12); // barba-de-velho
      for (let k = 0; k < long; k++) brush.put(x + sin(k * 0.5) * 0.8, at(x) + 9 + k, k % 3 ? COLOR.mist : COLOR.hillLight);
    }
  };

  // --- Enfeites que nascem sozinhos pelo mapa ----------------------------------------------------------------------

  const SPROUT = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];
  const paintMushroom = (pen, x, row, tall, [cap, shade]) => {
    for (let k = 0; k < tall; k++) pen.put(x, row - k, COLOR.white);
    for (let i = -3; i <= 3; i++) for (let k = 0; k < (abs(i) > 2 ? 2 : 3); k++) {
      if (abs(i) + k < 5) pen.put(x + i, row - tall - k + 1, k === 0 ? shade : cap);
    }
    pen.put(x + 1, row - tall - 1, COLOR.white);
  };
  const paintShrub = (pen, x, row) => {
    for (const [shift, size] of [[-10, 8], [9, 7], [0, 10]]) {
      paintLeaves(pen, x + shift, row - size * 0.7, size + 4, size * 0.8, LEAVES, { length: 6, width: 3 });
    }
  };
  const paintHangingFern = (pen, x, row) => {
    const long = 12 + pen.randomInt(22);
    for (let k = 0; k < long; k++) {
      const column = x + sin(k * 0.35) * 1.4;
      pen.put(column, row + k, COLOR.leafDark);
      if (k % 3 === 1) for (const side of [-1, 1]) {
        pen.put(column + side, row + k, COLOR.leaf); pen.put(column + side * 2, row + k + 1, COLOR.leafLight);
      }
    }
  };
  const paintWaterWeed = (pen, x, row, tall) => {
    for (const [shift, share] of [[-4, 0.7], [0, 1], [4, 0.8]]) for (let k = 0; k < tall * share; k++) {
      const column = x + shift + sin(k * 0.28 + shift) * 1.6;
      pen.put(column, row - k, k % 4 < 2 ? COLOR.leaf : COLOR.leafDark);
      if (k % 5 === 2) for (let i = 1; i < 4; i++) pen.put(column + (k % 10 < 5 ? i : -i), row - k - (i >> 1), COLOR.leaf);
    }
  };
  const paintTuft = (pen, x, row) => paintBlades(pen, x, row, 9 + pen.randomInt(9), SPROUT, 5 + pen.randomInt(4));
  const paintShortTuft = (pen, x, row) => paintBlades(pen, x, row, 5 + pen.randomInt(5), SPROUT, 5);
  const paintBigFern = (pen, x, row) => paintFern(pen, x, row + 1, 19 + pen.randomInt(9), LEAVES);
  // a gruta e a praia não têm capim: só o que combina com a pedra e com a areia
  const TRIMS = [
    { on: 'top', kind: 'terra', every: 34, odds: 0.62, reach: 14, paint: paintTuft },
    { on: 'top', kind: 'terra', every: 190, odds: 0.5, reach: 30, paint: paintBigFern },
    { on: 'top', kind: 'terra', every: 330, odds: 0.5, reach: 34, room: 60, paint: paintShrub },
    { on: 'top', kind: 'terra', every: 260, odds: 0.45, reach: 16, paint: (pen, x, row) => {
      for (const [shift, tall] of [[-6, 5], [1, 8], [7, 4]]) paintMushroom(pen, x + shift, row, tall, [COLOR.fungus, COLOR.moundDark]);
    } },
    { on: 'top', kind: 'pedra', every: 30, odds: 0.55, reach: 12, paint: paintShortTuft },
    // na areia: capim seco na praia e, dentro d'água, plantas compridas que ficam em pé
    { on: 'top', kind: 'areia', every: 30, odds: 0.6, reach: 12, room: 0, paint: (pen, x, row) => {
      if (row > 22) paintWaterWeed(pen, x, row, 12 + pen.randomInt(min(26, row - 16)));
      else if (row < -4) paintBlades(pen, x, row, 8 + pen.randomInt(6), [COLOR.nestLight, COLOR.nest, COLOR.nestDark], 4);
    } },
    { on: 'roof', every: 24, odds: 0.6, reach: 8, room: 34, paint: paintHangingFern },
  ];

  return {
    soil: { width: 1280, height: 274, seed: 811, paint: paintSoil },
    stone: { width: 504, height: 274, seed: 812, fixed: true, paint: paintStone },
    sand: { width: 512, height: 96, seed: 813, paint: paintSand },
    wall: { width: 260, height: 252, seed: 814, paint: paintWall },
    edges: {
      floor: [COLOR.extra9, COLOR.extra9, COLOR.extra10], roof: [COLOR.extra11, COLOR.extra10], side: [COLOR.soilLight, COLOR.soil],
    },
    edgesOf: { pedra: { floor: [COLOR.rockLight, COLOR.rock], roof: [COLOR.rockDark], side: [COLOR.rockLight, COLOR.rock] } },
    ledges: { refugioGalho: paintMossyBough },
    trims: TRIMS, LEAVES, paintFacets, paintMoss,
  };
})();
