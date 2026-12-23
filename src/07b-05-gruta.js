/* =====================================================================================================
   BIOMA DA GRUTA DOS CRISTAIS: calcário arroxeado, calcita clara e o escuro
   Quatro luzes contam a fase: ciano, magenta, âmbar e violeta, uma por trecho. Cada uma é uma rampa de cinco cores, do escuro
   ao claro, usada no cristal e em tudo o que ele ilumina.
   ===================================================================================================== */

const BIOMA_GRUTA = (() => {
  const MOUTH = 640, CLIFF = 8890; // x em que a gruta começa e em que ela acaba
  const tonesOf = (...names) => names.map((name) => COLOR[name]);
  const HUES = {
    ciano: tonesOf('buritiTrunkDark', 'buritiTrunk', 'buritiTrunkLight', 'buritiLight', 'buritiFruitLight'),
    magenta: tonesOf('emaDark', 'ema', 'emaLight', 'buritiLeaf', 'buritiFruit'),
    ambar: tonesOf('capyDark', 'capy', 'capyLight', 'buritiDark', 'buritiFruitDark'),
    violeta: tonesOf('taboaDark', 'taboaLeaf', 'taboaLight', 'taboaSpikeLight', 'taboaTip'),
  };
  const WALL = tonesOf('treeDark', 'tree', 'treeLight', 'haze', 'mist', 'waterfall'); // parede do fundo, da sombra para a luz
  const ROCK = tonesOf('burrow', 'soilDeep', 'soilDark', 'soil', 'soilLight');
  const CALCITE = tonesOf('soilDark', 'rockDark', 'rock', 'rockLight'); // lisa e fria: não dá para escalar
  const HONEY = tonesOf('ipeDark', 'fieldDark', 'field', 'fieldLight'); // porosa e quente: dá para escalar

  // --- Relevo ------------------------------------------------------------------------------------------

  // Ruído suave que dá a volta nas duas direções: sorteios numa grade, ligados por curvas. "cellX" e "cellY" são o tamanho das
  // manchas, e "amount", a força. Soma no campo dado, para juntar vários ruídos
  const noiseField = (width, height, cellX, cellY, seed, amount = 1, field = new Float32Array(width * height)) => {
    const columns = Math.round(width / cellX), rows = Math.max(1, Math.round(height / cellY)), rng = createRng(seed),
      line = new Float32Array(columns + 1);
    const grid = Float32Array.from({ length: columns * rows }, () => (rng() * 2 - 1) * amount), place = (x) => (x * columns) / width;
    const cells = Uint16Array.from({ length: width }, (_, x) => Math.floor(place(x))),
      shares = Float32Array.from({ length: width }, (_, x) => smoothstep(place(x) - cells[x]));
    for (let y = 0, i = 0; y < height; y++) {
      const at = (y * rows) / height, row = Math.floor(at), upper = row * columns, lower = ((row + 1) % rows) * columns,
        down = smoothstep(at - row);
      for (let c = 0; c <= columns; c++) line[c] = lerp(grid[upper + (c % columns)], grid[lower + (c % columns)], down);
      for (let x = 0; x < width; x++, i++) { const left = line[cells[x]]; field[i] += left + (line[cells[x] + 1] - left) * shares[x]; }
    }
    return field;
  };

  // Soma de ruídos, cada um [tamanho em x, tamanho em y, altura, semente]
  const reliefOf = (width, height, parts) =>
    parts.reduce((field, [cellX, cellY, amount, seed]) => noiseField(width, height, cellX, cellY, seed, amount, field),
    new Float32Array(width * height));

  // Quanto a luz, que vem do alto e da direita, bate em cada ponto de uma linha do relevo
  const lightAlong = (field, width, height, y) => {
    const up = Math.max(0, y - 1) * width, down = Math.min(height - 1, y + 1) * width;
    return (x) => field[down + (x ? x - 1 : width - 1)] - field[up + (x + 1 === width ? 0 : x + 1)];
  };

  // O mesmo que "ramp", enxuto: as texturas fazem esta conta em centenas de milhares de pontos
  const toneAt = (x, y, level, tones, soft) => {
    const most = tones.length - 0.001, place = level < 0 ? 0 : level > most ? most : level, band = place | 0;
    const isNext = band + 1 < tones.length && ((place - band - 1 + soft) / soft) * 16 > BAYER[(y & 3) * 4 + (x & 3)];
    return tones[isNext ? band + 1 : band];
  };

  // --- Terra, pedra e parede -----------------------------------------------------------------------------

  // Rocha maciça em blocos achatados: cada ponto é do bloco de centro mais próximo, e entre dois blocos há uma fresta. Sai um
  // azulejo que casa para todos os lados. Em cada ponto: 0 fresta, 1 borda na luz, 2 borda na sombra, 3 a 6 o miolo do bloco
  const blockTile = (width, height, cellX, cellY, dice) => {
    const columns = width / cellX, rows = height / cellY, count = columns * rows, codes = new Uint8Array(width * height);
    const placeX = Float32Array.from({ length: count }, () => (0.15 + dice.random() * 0.7) * cellX),
      placeY = Float32Array.from({ length: count }, () => (0.15 + dice.random() * 0.7) * cellY);
    const tints = Uint8Array.from({ length: count }, () => dice.randomInt(4)), { sqrt } = Math;
    const nearX = new Float64Array(9), nearY = new Float64Array(9), nearTint = new Uint8Array(9), falls = new Float64Array(9);
    for (let row = 0; row < rows; row++) for (let column = 0; column < columns; column++) {
      for (let k = 0; k < 9; k++) { // o bloco desta casa e os oito vizinhos
        const i = (k % 3) - 1, j = Math.floor(k / 3) - 1, at = wrap(row + j, rows) * columns + wrap(column + i, columns);
        nearX[k] = i * cellX + placeX[at]; nearY[k] = j * cellY + placeY[at]; nearTint[k] = tints[at];
      }
      for (let y = 0; y < cellY; y++) {
        for (let k = 0; k < 9; k++) falls[k] = (y - nearY[k]) * 1.5;
        for (let x = 0; x < cellX; x++) {
          let near = 1e9, next = 1e9, best = 0;
          for (let k = 0; k < 9; k++) {
            const dx = x - nearX[k], far = dx * dx + falls[k] * falls[k];
            if (far < near) { next = near; near = far; best = k; } else if (far < next) next = far;
          }
          const rim = sqrt(next) - sqrt(near);
          codes[(row * cellY + y) * width + column * cellX + x] = rim < 1.6 ? 0 : rim >= 3.4 ? 3 + nearTint[best]
            : x - nearX[best] > falls[best] ? 1 : 2;
        }
      }
    }
    return codes;
  };

  // Fósseis presos na rocha, do tempo em que ali era mar: concha enrolada, espinha de peixe e folha
  const paintFossil = (brush, x, y, kind, [dark, light]) => {
    const line = (points, color) => brush.limb(points, 1, 1, color, color);
    if (kind === 0) for (let turn = 0, radius = 7 + brush.randomInt(5); turn < 15; turn += 0.1) {
      const far = radius * (1 - turn / 16), rib = Math.floor(turn * 3.2) % 2;
      brush.put(x + Math.cos(turn) * far, y + Math.sin(turn) * far, rib ? light : dark);
      brush.put(x + Math.cos(turn) * (far - 1.3), y + Math.sin(turn) * (far - 1.3), dark);
    }
    if (kind === 1) {
      line([[x - 14, y], [x + 10, y - 1]], light); brush.oval(x + 13, y - 1, 4, 3, light); brush.put(x + 14, y - 2, dark);
      for (let i = 0; i < 8; i++) for (const side of [-1, 1])
        line([[x - 9 + i * 2.6, y], [x - 12 + i * 2.6, y + side * (3 + Math.sin(i * 0.45) * 3)]], light);
      for (const side of [-1, 1]) line([[x - 14, y], [x - 19, y + side * 5]], light);
    }
    if (kind === 2) for (let i = 0; i < 12; i++) {
      const at = [x + i * 2, y - i * 1.3 + Math.sin(i * 0.4) * 2], long = (12 - i) * 0.75;
      brush.put(at[0], at[1], light); line([at, [at[0] - long * 0.5, at[1] - long]], light);
      line([at, [at[0] + long, at[1] + long * 0.4]], light);
    }
  };

  // Calcário: perto da superfície, claro e quebrado; no fundo, escuro, com veios e um cristal ou outro preso na rocha
  const paintLimestone = (brush) => {
    const { width, height, pixels } = brush, tall = 300, tile = blockTile(width, tall, 64, 30, brush),
      blotches = noiseField(width, height, 85, 60, 5), [shade, deep, dark, middle, light] = ROCK, body = [deep, dark, dark, middle];
    for (let y = GROUND_LINE; y < height; y++) {
      // cada volta do azulejo entra deslocada
      const line = (y % tall) * width, shift = Math.floor(y / tall) * 190, fall = 1.3 - Math.min(1, y / 190),
        rims = [deep, y < 150 ? light : middle, deep], start = y * width;
      for (let x = 0; x < width; x++) {
        const code = tile[line + ((x + shift) % width)];
        pixels[start + x] = code < 3 ? rims[code] : toneAt(x, y, fall + blotches[start + x] * 0.5 + (code - 3) * 0.16, body, 0.3);
      }
    }
    for (let i = 0; i < height / 5; i++) { // seixos e veios
      const x = brush.randomInt(width), y = 30 + brush.randomInt(height - 40);
      if (i % 3) paintLump(brush, x, y, 2 + brush.randomInt(4), 1 + brush.randomInt(3), [middle, dark, shade]);
      else brush.limb([[x, y], [x + 8 + brush.randomInt(18), y - 3 - brush.randomInt(9)],
        [x + 26 + brush.randomInt(30), y + brush.jitter(10)]], 1, 1, middle, middle);
    }
    for (let i = 0; i < height / 70; i++) {
      const tones = HUES[['ciano', 'magenta', 'violeta'][i % 3]], x = brush.randomInt(width), y = 210 + brush.randomInt(height - 230);
      for (const [dx, up] of [[-3, 3], [0, 6], [3, 4]]) brush.limb([[x + dx * 0.4, y], [x + dx, y - up]], 2, 1, tones[2], tones[1]);
    }
    for (let i = 0; i < height / 62; i++)
      paintFossil(brush, 40 + brush.randomInt(width - 80), 90 + i * 60 + brush.randomInt(30), i % 3, [deep, i % 2 ? middle : light]);
    for (let x = 0; x < width; x++) brush.put(x, height - 1, deep);
    paintTurf(brush);
  };

  // Calcita que escorreu e endureceu: dobras verticais, com o alto coberto de um glacê que pinga. "tones" vai da sombra à luz
  const paintFlowstone = (brush, tones, { fold = 26, icing = 7, seed = 3 }) => {
    const { width, height, pixels } = brush, top = tones.length - 1, sway = noiseField(width, height, 64, 90, seed + 1);
    const field = reliefOf(width, height, [[fold, 120, 6, seed], [fold / 2, 40, 2.2, seed + 7], [90, 34, 5, seed + 9]]);
    const edges = waves(width, [9, 2.4], [17, 1.8, 0.3], [31, 1.4, 0.7]).map((drip, x) => icing + drip + (wrap(x * 7, 23) < 5 ? 3 : 0));
    for (let y = GROUND_LINE; y < height; y++) {
      const depth = y - GROUND_LINE, high = top - 1.25 - Math.min(1.1, depth / 170), start = y * width;
      const lit = lightAlong(field, width, height, y);
      for (let x = 0; x < width; x++) {
        const edge = edges[x];
        pixels[start + x] = depth < edge ? tones[depth < 2 || depth < edge - 3 ? top : top - 1] : depth < edge + 2 ? tones[0]
          : toneAt(x, y, high + lit(x) * 0.75 + sway[start + x] * 0.35, tones, 0.3);
      }
    }
  };

  // Parede do fundo dos túneis: cortinas de pedra, nichos escuros e colunas que juntaram teto e piso
  const paintCaveWall = (brush) => {
    const { width, height, pixels } = brush, folds = noiseField(width, height, 128, 170, 21), { sin } = Math;
    const field = reliefOf(width, height, [[128, 86, 15, 11], [57, 64, 8, 12], [26, 22, 2.6, 13]]);
    const turns = Float64Array.from({ length: width }, (_, x) => (x / width) * Math.PI * 34);
    for (let y = 0, i = 0; y < height; y++) {
      const sag = sin(y * 0.02454) * 1.2;
      for (let x = 0; x < width; x++, i++) if (folds[i] > 0) field[i] += sin(turns[x] + folds[i] * 5 + sag) * 3.4 * folds[i];
    }
    for (let y = 0, i = 0; y < height; y++) {
      const lit = lightAlong(field, width, height, y);
      for (let x = 0; x < width; x++, i++) pixels[i] = toneAt(x, y, 1.75 + lit(x) * 0.62 + field[i] * 0.045, WALL, 0.28);
    }
    for (let i = 0; i < 46; i++) { // brilhos miúdos de cristal na rocha
      const x = brush.randomInt(width), y = brush.randomInt(height), tones = HUES[['ciano', 'violeta', 'magenta'][i % 3]];
      brush.put(x, y, tones[3]); brush.put(x - 1, y, tones[1]); brush.put(x, y + 1, tones[1]);
    }
  };

  // --- Enfeites que nascem no piso, no teto e na parede -------------------------------------------------------

  // Agulha de calcita, com o pé em (x, linha): para baixo do teto ou, com "rises", para cima do piso
  const paintSpike = (pen, x, row, length, half, tones, rises = false) => {
    const way = rises ? -1 : 1, last = tones.length - 1, ring = 5 + pen.randomInt(5);
    for (let k = -2; k < length; k++) {
      const share = Math.max(0, k) / length, wide = half * (1 - share) ** (rises ? 0.6 : 0.85) + (k % ring === 0 ? 0.7 : 0);
      for (let i = -Math.round(wide); i <= Math.round(wide); i++) {
        const place = wide < 0.8 ? 0.4 : i / wide;
        pen.put(x + i, row + k * way, tones[place > 0.55 ? last : place > -0.1 ? last - 1 : place > -0.65 ? Math.max(0, last - 2) : 0]);
      }
    }
  };

  // Cortina: uma folha de pedra que desce do teto, listrada, com a barra ondulada
  const paintDrapery = (pen, x, row) => {
    const width = 22 + pen.randomInt(24), tall = 14 + pen.randomInt(26), sway = pen.random() * 6, tones = pen.chance(0.5) ? HONEY : CALCITE;
    for (let i = 0; i < width; i++) {
      const share = i / width, drop = tall * Math.sin(Math.PI * Math.min(1, share * 1.12 + 0.05)) ** 0.7 + Math.sin(i * 0.42 + sway) * 3;
      const fold = Math.sin(i * 0.42 + sway + 1.4);
      for (let k = -9; k < drop; k++) {
        const stripe = Math.floor(k - i * 0.25) % 9 === 0;
        pen.put(x - width / 2 + i, row + k, tones[k > drop - 2 ? 3 : stripe ? 0 : fold > 0.35 ? 2 : fold > -0.5 ? 1 : 0]);
      }
    }
  };

  // Coluna: escorrido que juntou teto e piso, engrossado nas duas pontas. Fica colada na parede do fundo. Em vão muito alto ela
  // não alcança os dois, e a ponta solta afina
  const paintColumn = (pen, x, row) => {
    const half = 7 + pen.randomInt(9), sway = pen.random() * 6, tones = [WALL[0], WALL[2], WALL[3], WALL[4], WALL[5]];
    const [first, last] = pen.rows ?? [-Infinity, Infinity]; // as linhas do ladrilho: o resto da coluna fica para os vizinhos
    for (let k = Math.max(-150, first - row); k < Math.min(150, last - row); k++) {
      const swell = half * (0.72 + 0.5 * (Math.abs(k) / 150) ** 1.6) + Math.sin(k * 0.09 + sway) * 1.6 + (wrap(k, 17) < 3 ? 1.4 : 0);
      const wide = swell * Math.sqrt(Math.min(1, (151 - Math.abs(k)) / 44));
      for (let i = -Math.round(wide) - 2; i <= wide; i++) {
        const place = i / wide, flute = Math.sin(place * 7 + sway + k * 0.01) * 0.5, level = place < -1 ? 0 : 2.1 + place * 1.3 + flute;
        pen.put(x + i, row + k, tones[clamp(Math.round(level), 0, 4)]);
      }
    }
  };

  // Geodo aberto na parede: oco escuro, forrado de pontas de cristal
  const paintGeode = (pen, x, row) => {
    const radius = 7 + pen.randomInt(8), tones = HUES[pen.chance(0.6) ? 'violeta' : 'magenta'];
    pen.oval(x, row, radius + 3, radius * 0.8 + 3, (far, across, down) => WALL[across - down > 0.3 ? 5 : across - down > -0.5 ? 4 : 2]);
    pen.oval(x, row, radius, radius * 0.8, WALL[0]);
    for (let angle = 0; angle < 6.2; angle += 0.42) {
      const long = radius * (0.35 + pen.random() * 0.3), fromX = x + Math.cos(angle) * radius, fromY = row + Math.sin(angle) * radius * 0.8;
      pen.limb([[fromX, fromY], [fromX - Math.cos(angle) * long, fromY - Math.sin(angle) * long * 0.8]], 3, 1,
        tones[pen.chance(0.3) ? 4 : 3], tones[1]);
    }
  };

  // Passarela de calcita: prateleira que escorreu para fora da parede, com franja de pingos embaixo
  const paintShelf = (brush, { width, drop }) => {
    const phase = brush.random() * 6;
    for (let x = -6; x < width + 6; x++) {
      const inside = Math.min(x + 6, width + 5 - x), row = Math.round((drop * clamp(x, 0, width)) / width),
        drip = Math.sin(x * 0.55 + phase) > 0.72 ? 5 + brush.randomInt(6) : 0;
      const tall =
        Math.round(Math.min(inside * 0.9 + 1, 7 + 5 * Math.sin((Math.PI * inside) / (width + 12)) + Math.sin(x * 0.23 + phase) * 1.6))
        + (inside > 8 ? drip : 0);
      for (let k = 0; k < tall; k++)
        brush.put(x, row + k, k < 2 ? COLOR.rockLight : k === tall - 1 ? COLOR.soilDark : k < 5 + Math.sin(x * 0.4) * 1.5 ? COLOR.rock
          : COLOR.rockDark);
    }
  };

  // Lá fora: tufos de capim alto, moitas baixas e samambaias em volta do buraco
  const paintPlant = (pen, x, row) => {
    if (row > 60 && x < CLIFF) return; // topo de ilha dentro da gruta: lá não chega sol
    const pick = pen.random();
    if (pick < 0.4)
      return paintFoliage(pen, x, row - 5, 11 + pen.randomInt(7), 7 + pen.randomInt(4), tonesOf('extra4', 'extra5', 'extra6'),
        { tuft: 2.4 });
    const blades = pick < 0.75 ? 9 : 7, tall = pick < 0.75 ? 13 : 18;
    for (let i = 0; i < blades; i++) {
      const lean = (i / (blades - 1)) * 2 - 1, long = tall * (1 - Math.abs(lean) * 0.35) * (0.8 + pen.random() * 0.3),
        tip = [x + lean * (pick < 0.75 ? 9 : 17), row - long + Math.abs(lean) * (pick < 0.75 ? 0 : 7)];
      pen.limb([[x + lean * 2, row + 1], [x + lean * 7, row - long * 0.7], tip], 2, 1, COLOR[i % 2 ? 'extra4' : 'extra5'], COLOR.extra6);
    }
  };

  const TRIMS = [
    { on: 'top', every: 38, odds: 0.62, reach: 22, room: 60, paint: paintPlant },
    { on: 'back', every: 236, odds: 0.62, reach: 26, room: 60, paint: paintColumn },
    { on: 'back', every: 310, odds: 0.5, reach: 20, room: 64, paint: paintGeode },
    { on: 'roof', every: 118, odds: 0.55, reach: 36, room: 84, paint: paintDrapery },
    { on: 'roof', every: 29, odds: 0.72, reach: 12, room: 62,
      paint: (pen, x, row) => paintSpike(pen, x, row, 7 + pen.randomInt(pen.chance(0.25) ? 34 : 14), 2 + pen.random() * 3, pen.chance(0.3)
      ? HONEY : CALCITE) },
    { on: 'roof', every: 41, odds: 0.6, reach: 12, room: 62, paint: (pen, x, row) => {
      for (let i = 0, count = 3 + pen.randomInt(5); i < count; i++) for (let k = 0, long = 5 + pen.randomInt(20); k < long; k++)
        pen.put(x + i * 3 - count, row + k, k > long - 3 ? COLOR.rockLight : COLOR.rock);
    } },
    { on: 'floor', every: 47, odds: 0.6, reach: 14, room: 52,
      paint: (pen, x, row) => paintSpike(pen, x, row + 1, 5 + pen.randomInt(12), 2.4 + pen.random() * 3, pen.chance(0.35) ? HONEY : CALCITE,
      true) },
    { on: 'floor', every: 34, odds: 0.55, reach: 12, room: 30, paint: (pen, x, row) => {
      for (let i = 0; i < 3; i++)
        paintLump(pen, x + i * 5 - 5, row, 1.5 + pen.randomInt(3), 1 + pen.randomInt(2), [COLOR.rockLight, COLOR.rock, COLOR.rockDark]);
    } },
  ];

  // --- Fundo dos salões -----------------------------------------------------------------------------------
  // Pintado como se estivesse aceso: no escuro, "behind" o apaga quase todo, e ele aparece quando um salão inteiro se ilumina.
  // O alto de cada plano some em pontilhado, porque ali o teto se perde na escuridão

  const FADE = 74; // linhas em que o alto de um plano vai aparecendo
  const isFaded = (x, y, fade = FADE) => y < fade && (y / fade) * 16 < BAYER[(y & 3) * 4 + (x & 3)] + 1;

  // Clarão distante, em pontilhado: quanto mais perto do centro, mais pontos
  const paintGlow = (brush, centerX, centerY, radius, [outer, inner]) => brush.oval(centerX, centerY, radius, radius * 0.7,
    (far, across, down) => {
    const x = Math.round(centerX + across * radius), y = Math.round(centerY + down * radius * 0.7), dots = (1 - Math.sqrt(far)) * 15;
    const order = BAYER[(y & 3) * 4 + (wrap(x, 4))];
    return isFaded(x, y) ? 0 : dots > order + 7 ? inner : dots > order ? outer : 0;
  });

  // Coluna de um lado a outro do plano: cintura fina, anéis e caneluras. "tones" vai da sombra à luz
  const paintPillar = (brush, center, half, waist, tones) => {
    const { height } = brush, sway = brush.random() * 6, bend = brush.jitter(14);
    for (let y = 0; y < height; y++) {
      const place = (y - waist) / height,
        wide = half * (0.52 + 2.6 * place * place) + Math.sin(y * 0.11 + sway) * half * 0.05
          + (wrap(y + sway * 9, 26) < 4 ? half * 0.08 : 0);
      const middle = center + Math.sin(y * 0.012 + sway) * bend;
      for (let i = -Math.round(wide); i <= wide; i++) {
        const x = Math.round(middle + i), across = i / wide, flute = Math.sin(across * 9 + sway + y * 0.006) * 0.42;
        if (isFaded(x, y)) continue;
        brush.put(x, y, ramp(wrap(x, brush.width), y, clamp((across + 1) * 0.5 * (tones.length - 1) + flute, 0, tones.length - 0.01), tones,
          0.35));
      }
    }
  };

  // Agulhas de um plano: para cima do pé dele ou, com "hangs", para baixo do escuro do alto
  const paintNeedle = (brush, center, foot, tall, half, tones, hangs = false) => {
    for (let k = 0; k < tall; k++) {
      const y = hangs ? foot + k : foot - k, wide = half * (1 - k / tall) ** 0.75 + (k % 13 < 2 ? 1 : 0);
      for (let i = -Math.round(wide); i <= Math.round(wide); i++) {
        const x = Math.round(center + i), across = wide < 1 ? 0.5 : i / wide;
        if (!hangs || !isFaded(x, y)) brush.put(x, y, tones[across > 0.5 ? 2 : across > -0.35 ? 1 : 0]);
      }
    }
  };

  // Moita de cristal ao longe: três ou quatro pontas e um clarão em volta
  const paintFarCrystals = (brush, x, y, size, tones) => {
    paintGlow(brush, x, y - size * 0.6, size * 3.4, [tones[0], tones[1]]);
    for (const lean of [-0.8, 0.75, -0.35, 0.3, 0]) {
      const tall = size * (1.5 - Math.abs(lean) * 0.8) * (0.85 + brush.random() * 0.3);
      brush.limb([[x + lean * size * 0.3, y], [x + lean * size, y - tall]], Math.max(2, size * 0.36), 1, tones[3], tones[2]);
    }
  };

  // O mais longe: abismo com névoa, colunas finas e clarões de cristais que ninguém alcança
  const paintAbyss = (brush) => {
    const { width, height } = brush, mist = [...tonesOf('sky3', 'sky4', 'sky5', 'farDark')];
    const crest = waves(width, [2, 12], [5, 7, 0.3], [11, 3, 0.6]);
    for (let x = 0; x < width; x++) for (let y = 188 + Math.round(crest[x]); y < height; y++)
      brush.put(x, y, ramp(x, y, (y - 188 - crest[x]) / 38, mist, 0.8));
    [[120, 210, 84, 'ciano'], [430, 160, 66, 'magenta'], [700, 226, 96, 'ciano'], [880, 130, 52, 'violeta']]
      .forEach(([x, y, radius, hue]) => paintGlow(brush, x, y, radius, HUES[hue]));
    for (let x = 18; x < width - 20; x += 44 + brush.randomInt(58))
      paintPillar(brush, x, 7 + brush.randomInt(13), 150 + brush.randomInt(60), tonesOf('sky3', 'farDark', 'far', 'farDark', 'far'));
    for (let i = 0; i < 34; i++)
      paintNeedle(brush, brush.randomInt(width), 60 + brush.randomInt(20), 20 + brush.randomInt(60), 3 + brush.randomInt(4),
        tonesOf('sky3', 'farDark', 'far'), true);
  };

  // No meio: colunas grossas como árvores, com moitas de cristal no pé
  const paintPillars = (brush) => {
    const { width, height } = brush, tones = tonesOf('hillDark', 'hillDark', 'hill', 'hill', 'hillLight', 'farLight');
    for (let i = 0; i < 26; i++)
      paintNeedle(brush, brush.randomInt(width), 50 + brush.randomInt(24), 30 + brush.randomInt(80), 4 + brush.randomInt(8),
        tonesOf('hillDark', 'hill', 'hillLight'), true);
    [[90, 26], [262, 17], [418, 36], [640, 21], [796, 44], [1010, 24], [1130, 15]]
      .forEach(([x, half]) => paintPillar(brush, x + brush.jitter(20), half, 140 + brush.randomInt(60), tones));
    const floor = waves(width, [3, 14], [7, 8, 0.2], [16, 4, 0.7]);
    for (let x = 0; x < width; x++) for (let y = 262 + Math.round(floor[x]); y < height; y++)
      brush.put(x, y, COLOR[y - 262 - floor[x] < 2 ? 'hillLight' : y - 262 - floor[x] < 12 ? 'hill' : 'hillDark']);
    for (let i = 0; i < 30; i++) {
      const x = brush.randomInt(width);
      paintNeedle(brush, x, 270 + floor[x], 14 + brush.randomInt(46), 4 + brush.randomInt(7), tonesOf('hillDark', 'hill', 'hillLight'));
    }
    [[176, 11, 'ciano'], [350, 8, 'violeta'], [540, 13, 'magenta'], [716, 8, 'ciano'], [930, 12, 'ciano'], [1086, 9, 'magenta']]
      .forEach(([x, size, hue]) => paintFarCrystals(brush, x, 264 + floor[x], size, HUES[hue]));
  };

  // Entre as colunas e as pontas: cortinas de calcita que descem do escuro em pregas largas, com a barra recortada
  const VEILS = [[30, 214, 172], [330, 96, 104], [520, 262, 196], [858, 120, 128], [1040, 176, 160]]; // [começo, largura, queda]
  const paintVeils = (brush) => {
    const tones = tonesOf('treeDark', 'tree', 'treeLight', 'haze', 'mist');
    for (const [from, wide, drop] of VEILS) {
      const turn = brush.random() * 6, pace = 0.12 + brush.random() * 0.04;
      for (let i = 0; i < wide; i++) {
        const x = wrap(from + i, brush.width), share = i / (wide - 1), rim = Math.min(1, Math.min(share, 1 - share) * 5) ** 0.5;
        const fold = Math.sin(i * pace + turn) + Math.sin(i * pace * 0.41 + turn * 2) * 0.7;
        const hem = Math.round(FADE * 0.6 + (drop - FADE * 0.6) * rim * (0.72 + 0.26 * Math.sin(share * 5 + turn)) + fold * 6);
        for (let y = 0; y < hem; y++) {
          if (isFaded(x, y)) continue;
          const crease = Math.sin(i * 0.9 + y * 0.015 + turn) > 0.86 ? -0.7 : 0;
          brush.put(x, y, hem - y < 3 ? COLOR.mist : ramp(x, y, clamp(2 + fold * 0.95 + crease - (y / hem) * 0.5, 0, 4), tones, 0.35));
        }
      }
    }
  };

  // O mais perto: pontas escuras que sobem do abismo
  const paintNeedles = (brush) => {
    const { width, height } = brush, tones = tonesOf('treeDark', 'tree', 'haze'), floor = waves(width, [2, 16], [5, 11, 0.4], [13, 5, 0.1]);
    for (let i = 0; i < 40; i++) {
      const x = brush.randomInt(width); paintNeedle(brush, x, 150 + floor[x], 40 + brush.randomInt(90), 6 + brush.randomInt(12), tones);
    }
    for (let x = 0; x < width; x++) for (let y = 140 + Math.round(floor[x]); y < height; y++)
      brush.put(x, y, COLOR[y - 140 - floor[x] < 2 ? 'treeLight' : y - 140 - floor[x] < 9 ? 'tree' : 'treeDark']);
    [[210, 15, 'magenta'], [604, 18, 'ciano'], [990, 14, 'violeta'], [1230, 16, 'ciano']]
      .forEach(([x, size, hue]) => paintFarCrystals(brush, x, 146 + floor[x], size, HUES[hue]));
  };

  // Névoa que anda devagar entre as colunas e vaga-lumes de teto que piscam
  const driftMist = (frame, { rowAt, scroll, time }) => {
    const { width, height, pixels } = frame, thickness = new Float32Array(width), color = COLOR.sky5, { sin } = Math;
    for (let band = 0; band < 4; band++) {
      const middle = rowAt(26 - band * 24), thick = 7 + band * 2, pace = time * (5 + band * 3) + scroll, puffs = []; // [de, até]
      if (middle + thick < 0 || middle - thick > height) continue;
      for (let x = 0; x < width; x += 4) { // a névoa é macia: basta medir de quatro em quatro pontos
        const level = (sin((x + pace) * 0.011 + band * 2) + sin((x + pace) * 0.027 + band) * 0.6 - 0.35) * 9;
        if (level <= 1) continue;
        thickness.fill(level, x, x + 4);
        if (puffs.at(-1)?.[1] === x) puffs.at(-1)[1] = Math.min(width, x + 4); else puffs.push([x, Math.min(width, x + 4)]);
      }
      for (let row = Math.max(0, middle - thick); row < Math.min(height, middle + thick); row++) {
        const share = Math.max(0.01, 1 - Math.abs(row - middle) / thick), start = row * width;
        const limits = [0, 1, 2, 3].map((x) => (BAYER[(row & 3) * 4 + x] + 1) / share);
        for (const [from, to] of puffs) for (let x = from; x < to; x++) if (thickness[x] > limits[x & 3]) pixels[start + x] = color;
      }
    }
  };
  const blinkWorms = (frame, { rowAt, scroll, time }) => {
    for (let i = 0; i < 46; i++) {
      const x = wrap(Math.floor(grain(i, 3) * 1200) - scroll, 1200), row = rowAt(228 - Math.floor(grain(i, 8) ** 2 * 90));
      if (x < frame.width && Math.sin(time * (0.7 + grain(i, 5)) + i * 2.4) > -0.2) frame.set(x, row, COLOR[i % 4 ? 'spark' : 'star']);
    }
  };

  // --- Lá fora: o mato em volta da boca da gruta, na largada e na chegada ----------------------------------------

  const HORIZON = 236; // linha do desenho em que a mata encontra o céu
  const paintOutdoors = (brush) => {
    const { width, height } = brush, sky = tonesOf('moonDark', 'moon', 'moonLight', 'starDim'),
      put = (x, y, color) => brush.put(wrap(x, width), y, color), wide = { ...brush, ...createShapes(put), put };
    for (let y = 0; y < HORIZON; y++) for (let x = 0; x < width; x++) brush.put(x, y, ramp(x, y, (y / HORIZON) * 3.6, sky, 0.5));
    for (const [x, y, size] of [[130, 70, 1], [420, 112, 0.7], [690, 48, 1.2], [960, 96, 0.8], [1190, 58, 0.9]]) {
      for (const [dx, dy, radius] of [[-30, 4, 13], [-12, -4, 18], [12, -6, 20], [33, 3, 13], [2, 5, 16]]) {
        wide.oval(x + dx * size, y + dy * size, radius * size * 1.25, radius * size * 0.72,
          (_, across, down) => COLOR[down > 0.35 ? 'cloudDark' : across - down > 0.35 ? 'cloudLight' : 'cloud']);
      }
    }
    const far = waves(width, [2, 16], [5, 9, 0.2], [9, 5, 0.6]), near = waves(width, [3, 10, 0.4], [8, 7], [19, 3, 0.2]);
    for (let x = 0; x < width; x++) {
      const mesa = Math.max(far[x], 6 + Math.min(12, far[x] * 0.2)), top = Math.round(HORIZON - 44 - mesa),
        wood = Math.round(HORIZON - 22 - near[x]);
      for (let y = top; y < height; y++)
        brush.put(x, y, COLOR[y < top + 2 ? 'extra1' : (x * 3 + y) % 17 < 4 && y > top + 6 ? 'extra3' : 'extra2']);
      for (let y = wood; y < height; y++) brush.put(x, y, COLOR.extra3);
    }
    for (let x = 0; x < width; x += 13)
      paintFoliage(wide, x, HORIZON - 20 - near[x], 13 + brush.randomInt(8), 9 + brush.randomInt(5), tonesOf('extra2', 'extra3', 'extra6'),
        { tuft: 2.4 });
    for (let y = HORIZON; y < height; y++) for (let x = 0; x < width; x++) brush.put(x, y, COLOR.extra6);
    for (let line = 0; line < 3; line++) for (let x = 0; x < width; x += 26 + brush.randomInt(12))
      paintFoliage(wide, x, HORIZON + 4 + line * 30, 24 + brush.randomInt(12), 17 + brush.randomInt(8),
        tonesOf('extra4', 'extra5', 'extra6'), { tuft: 3 });
  };
  addSprites({ grutaFora: drawing(1280, 360, paintOutdoors, 91) });

  // A céu aberto só ficam as duas pontas do mapa e o alto da serra, que se vê da câmara do sino: [de, até, altura do chão ali,
  // até onde o céu desce]
  const OPEN_AIR = [[-400, 1000, 0, -Infinity], [1000, 8800, 190, 120], [8800, 12000, -560, -Infinity]];
  const DIM = 2; // quanto os salões ficam apagados

  const paintBehind = (frame, { lens, view, world }) => {
    const { width, height, pixels, shade } = frame, mother = world.items.find(({ kind }) => kind === 'grutaMae');
    shade.fill(DIM);
    if (mother?.radius > 0) for (let row = 0; row < height; row++) { // a luz do cristal-mãe também acende o fundo do salão
      const chord = mother.radius ** 2 - (row - lens.row(mother.height) + 60) ** 2, x = lens.column(mother.x + mother.width / 2);
      if (chord > 0)
        shade.fill(0, row * width + clamp(Math.round(x - Math.sqrt(chord)), 0, width),
          row * width + clamp(Math.round(x + Math.sqrt(chord)), 0, width));
    }
    for (const [from, to, ground, lowest] of OPEN_AIR) {
      const left = Math.max(0, lens.column(from)), right = Math.min(width, lens.column(to)), last = Math.min(height, lens.row(lowest));
      if (left >= right || last <= 0) continue;
      const picture = SPRITES.grutaFora, first = Math.round(view.groundY - HORIZON - 24 + (lens.row(ground) - view.groundY) * 0.35),
        scroll = Math.floor(lens.left * 0.14);
      for (let row = 0; row < last; row++) {
        const line = clamp(row - first, 0, picture.height - 1) * picture.width, start = row * width;
        for (let x = left; x < right;) { // copia a linha aos trechos, dando a volta no desenho
          const from = wrap(scroll + x, picture.width), many = Math.min(right - x, picture.width - from);
          pixels.set(picture.pixels.subarray(line + from, line + from + many), start + x); x += many;
        }
        shade.fill(0, start + left, start + right);
      }
    }
  };

  // --- Ar: poeira que brilha onde há luz, gotas que pingam e a parede que pisca de volta ----------------------------

  const isLit = ({ shade, width, height }, x, row, most = 1) => x >= 0 && row >= 0 && x < width && row < height
    && (shade[row * width + x] & DARK_BITS) <= most;

  const paintDust = (frame, { lens, time }) => {
    for (let i = 0; i < 70; i++) {
      const x = wrap(Math.round(i * 173.3 + Math.sin(time * 0.3 + i) * 14 - lens.left), 700) - 30,
        row = wrap(Math.round(i * 97.7 + time * (4 + (i % 5)) + lens.base), 420) - 40;
      if (Math.sin(time * (1.4 + (i % 7) * 0.2) + i * 2.3) > 0.45 && isLit(frame, x, row, 0))
        frame.set(x, row, i % 3 ? COLOR.rock : COLOR.rockLight);
    }
  };

  // Cada goteira tem o seu lugar no teto e o seu compasso
  const DRIP = 104;
  const paintDrips = (frame, { lens, time, world: { ground, hero } }) => {
    for (let cell = Math.floor(lens.left / DRIP); cell * DRIP < lens.left + frame.width; cell++) {
      const x = Math.round((cell + 0.2 + grain(cell, 1) * 0.6) * DRIP), beat = 1.7 + grain(cell, 2) * 1.9,
        moment = (time + grain(cell, 3) * 9) % beat, roof = roofAt(ground, x, hero.y + 12);
      if (!Number.isFinite(roof) || grain(cell, 4) > 0.7) continue;
      const fallen = 240 * moment * moment, floor = floorAt(ground, x, roof - 3), column = x - lens.left, y = roof - fallen;
      if (moment < 0.25 || y > floor) {
        for (let k = 0; k < 3; k++) {
          const row = lens.row(y) - k; if (isLit(frame, column, row, 2)) frame.set(column, row, k ? COLOR.poolLight : COLOR.poolShine);
        }
        continue;
      }
      const splash = moment - Math.sqrt((roof - floor) / 240);
      if (splash < 0.2) for (const side of [-1, 1]) {
        const row = lens.row(floor) - Math.round(2 + Math.sin(splash * 15) * 3);
        if (isLit(frame, column + side * 3, row, 2)) frame.set(column + Math.round(side * (2 + splash * 16)), row, COLOR.poolLight);
      }
    }
  };

  // Dois pontinhos do outro lado da parede devolvem a luz do tatu: só faíscam com ele por perto, um depois do outro
  const BLINK = { plug: 'gruta-parede', x: 7166, y: -358 };
  const paintBlink = (frame, { lens, time, world: { hero, opened } }) => {
    if (opened[BLINK.plug] !== undefined || Math.abs(hero.x - BLINK.x) > 230 || Math.abs(hero.y - BLINK.y) > 90) return;
    const spark = (x, row, color) => {
      if (x < 0 || row < 0 || x >= frame.width || row >= frame.height) return; frame.set(x, row, color);
      frame.shade[row * frame.width + x] = 0;
    };
    for (const [dx, up, wait] of [[0, 0, 0], [13, 9, 0.2]]) {
      const moment = wrap(time * 0.55 - wait, 1) / 0.34, x = lens.column(BLINK.x + dx), row = lens.row(BLINK.y + up),
        long = Math.round(Math.sin(Math.min(1, moment) * Math.PI) * 5);
      if (moment >= 1) continue;
      for (let k = 1; k <= long; k++) for (const [i, j] of CROSS)
        spark(x + i * k, row + j * k, k * 2 <= long ? COLOR.taboaTip : COLOR.taboaSpikeLight);
      spark(x, row, COLOR.white);
    }
  };

  const paintAir = (frame, stage) => {
    ENGENHOCAS_GRUTA.rehearse(stage); paintDust(frame, stage); paintDrips(frame, stage); paintBlink(frame, stage);
  };

  // --- O fogo dentro da gruta ------------------------------------------------------------------------------------
  // Ele vem por todo o vão, do piso ao teto, lambendo as paredes: a frente é uma onda de labaredas deitadas

  const FLAMES = tonesOf('fireDark', 'fire', 'fireLight', 'fireCore', 'fireLight', 'fire', 'fireDark');
  const FLAME_ENDS = [5, 16, 34, 74, 120, 178, 236]; // a quantos px da frente acaba cada cor
  const blazeThrough = (frame, { time, edge, stage: { map, lens, world: { ground } } }) => {
    const { width, height, pixels, shade } = frame, left = lens.left + Math.round(edge) - 250,
      pools = ground.pools.filter(({ kind, x, width: wide }) => kind === 'water' && x < left + 270 && x + wide > left),
      tongues = Float32Array.from({ length: height }, (_, row) => {
      const y = row - lens.base;
      return Math.abs(Math.sin(y * 0.058 + time * 5.3)) * 17 + Math.sin(y * 0.19 - time * 9) * 6 + Math.sin(y * 0.43 + time * 15) * 3 - 9;
    });
    for (let x = Math.max(0, Math.round(edge - 250)); x < Math.min(width, edge + 20); x++) {
      const column = clamp(lens.left + x, 0, map.length - 1);
      for (let i = map.start[column]; i < map.start[column + 1]; i++) {
        const roof = i > map.start[column] ? map.bases[i - 1] : Infinity, floor = map.tops[i],
          pool = pools.find(({ x: from, width: wide, level }) => column >= from && column < from + wide && level > floor && level < roof);
        // na água, ele para na tona
        const first = Math.max(0, lens.row(roof)), last = Math.min(height, lens.row(pool ? pool.level + 1 : floor));
        for (let row = first; row < last; row++) {
          const deep = edge + tongues[row] - x, order = BAYER[(row & 3) * 4 + (x & 3)];
          if (deep < 0) continue;
          const boil = deep > 20 ? (Math.sin(row * 0.11 + time * 7 + x * 0.04) + Math.sin(x * 0.12 - time * 11 + row * 0.07)) * 15 : 0;
          const band = FLAME_ENDS.findIndex((end) => deep + boil + order * 0.7 < end), at = row * width + x;
          if (band < 0 || (deep > 90 && order > 19 - deep / 12)) continue;
          pixels[at] = FLAMES[band]; shade[at] = 0;
        }
      }
    }
    for (let i = 0; i < 26; i++) { // fagulhas que correm na frente, avisando
      const age = (time * (0.7 + (i % 4) * 0.16) + i * 0.173) % 1, x = Math.round(edge + age * 120 - 8),
        row = Math.round(height * grain(i, 7) + Math.sin(age * 5 + i) * 10 - age * 14);
      if (age < 0.9 && isLit(frame, x, row, 3)) frame.set(x, row, age < 0.4 ? COLOR.fireLight : COLOR.fire);
    }
  };
  const chase = (frame, data) => { // no mato, a queimada de sempre; dali para baixo, a da gruta
    const { stage: { lens, map, world: { hero } }, edge } = data, x = lens.left + edge,
      isUnder = map.surface[clamp(Math.round(hero.x), 0, map.length - 1)] - hero.y > 60;
    ((x < MOUTH && !isUnder) || x > CLIFF ? drawFire : blazeThrough)(frame, data);
  };

  return deepFreeze({
    id: 'gruta', kit: { HUES, WALL, ROCK, CALCITE, HONEY, isFaded, paintNeedle, DIM },
    tones: {
      sky0: '#0b1030', sky1: '#111d44', sky2: '#182f5e', sky3: '#20467a', sky4: '#2c6399', sky5: '#3b86b6',
      farDark: '#28548a', far: '#3f7fb2', farLight: '#72bfe0', hillDark: '#1d2866', hill: '#304694', hillLight: '#5676c4',
      treeDark: '#141030', tree: '#201a44', treeLight: '#302760', haze: '#453a80', mist: '#63579f', waterfall: '#9186c8', spark: '#8ffcf0',
      star: '#d8fff6',
      moonDark: '#4aa7d4', moon: '#86cfe0', moonLight: '#c9eedf', starDim: '#f1f6d6',
      extra1: '#a8cfc4', extra2: '#7fb0a4', extra3: '#5c8f8c', extra4: '#9ccb62', extra5: '#5a9d58', extra6: '#2f6d52',
      grassLight: '#c4e070', grass: '#7dbb50', grassDark: '#43874c',
      soilLight: '#a79bd0', soil: '#7469a6', soilDark: '#544a85', soilDeep: '#3b3266', burrow: '#1a1433',
      rockLight: '#efe8fb', rock: '#bdb2da', rockDark: '#8177ad', fieldLight: '#ffe2c4', field: '#dba88f', fieldDark: '#a46f7d',
      ipeDark: '#6c4763',
      ipeLight: '#d8683f', ipe: '#a2443a', birdLight: '#c39ae0', bird: '#7d5fa8', birdDark: '#4d3a78',
      poolLight: '#8defff', poolShine: '#e9ffff', poolMid: '#2a7fb0', poolDark: '#14487c',
      buritiTrunkDark: '#0f3f63', buritiTrunk: '#1778a0', buritiTrunkLight: '#2fbcd8', buritiLight: '#86f0f4', buritiFruitLight: '#e4fffb',
      emaDark: '#4a1458', ema: '#8f2a91', emaLight: '#d94cc0', buritiLeaf: '#ff9be4', buritiFruit: '#ffe6fa',
      capyDark: '#5c2a1c', capy: '#a5521f', capyLight: '#ec9a2c', buritiDark: '#ffd25e', buritiFruitDark: '#fff6c8',
      taboaDark: '#2c1a66', taboaLeaf: '#5433a8', taboaLight: '#8a5be0', taboaSpikeLight: '#c3a0ff', taboaTip: '#f1e6ff',
    },
    layers: [
      { name: 'abismo', parallax: 0.05, climb: 0.02, width: 960, height: 340, top: 240, liftShare: 0.4, seed: 601, paint: paintAbyss,
        animate: driftMist },
      { name: 'colunas', parallax: 0.13, climb: 0.05, width: 1200, height: 340, top: 236, liftShare: 0.3, seed: 602, paint: paintPillars,
        animate: blinkWorms },
      { name: 'cortinas', parallax: 0.2, climb: 0.075, width: 1280, height: 230, top: 250, liftShare: 0.2, seed: 604, paint: paintVeils },
      { name: 'agulhas', parallax: 0.27, climb: 0.1, width: 1360, height: 250, top: 74, liftShare: 0.1, seed: 603, paint: paintNeedles,
        below: 'treeDark' },
    ],
    clouds: false, lights: false, stars: false, fireflies: false,
    soil: { width: 512, height: 1180, seed: 505, paint: paintLimestone },
    stone: { width: 512, height: 380, seed: 52, paint: (brush) => paintFlowstone(brush, CALCITE, { fold: 34, icing: 5, seed: 31 }) },
    sand: { width: 512, height: 320, seed: 53, paint: (brush) => paintFlowstone(brush, HONEY, { fold: 22, icing: 8, seed: 41 }) },
    wall: { width: 512, height: 512, seed: 77, paint: paintCaveWall },
    edges: { floor: tonesOf('rockLight', 'rock', 'rock', 'rockDark', 'soilLight'), roof: tonesOf('soilLight', 'soil', 'soilDark'),
      side: tonesOf('rockDark', 'soilLight', 'soil') },
    edgesOf: {
      pedra: { floor: tonesOf('rockLight', 'rock'), roof: tonesOf('rockDark', 'soilDark'), side: tonesOf('rock', 'rockDark') },
      areia: { floor: tonesOf('fieldLight', 'field'), roof: tonesOf('fieldDark', 'ipeDark'), side: tonesOf('field', 'fieldDark') },
    },
    shadow: 'burrow',
    trims: TRIMS, behind: paintBehind, air: paintAir, chase,
    obstacles: { small: ['grutaEstaca1', 'grutaEstaca2'], large: ['grutaEstaca3', 'grutaEstaca4'],
      mound: [{ sprite: 'grutaGomo1', breakable: true }, { sprite: 'grutaGomo2', breakable: true }] },
    ledges: { grutaCalcita: paintShelf }, shelter: (...args) => ENGENHOCAS_GRUTA.paintShelter(...args),
    skins: Object.fromEntries(['grutaJato', 'grutaJangada', 'grutaCasca', 'grutaAgulha', 'grutaQueda']
      .map((name) => [name, (...args) => ENGENHOCAS_GRUTA.skins[name](...args)])),
  });
})();
