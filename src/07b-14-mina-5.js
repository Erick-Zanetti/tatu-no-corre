/* =====================================================================================================
   BIOMA DA MINA, QUINTA PARTE: enfeites que nascem sozinhos, plataformas, elevador, a casinha do vigia e o desabamento
   O bioma (07b-14-mina) pega tudo daqui por nome, na hora de desenhar
   ===================================================================================================== */

const CENAS_MINA = (() => {
  const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math;
  const { plank, chain, lazy, inked, WOOD, FAR_WOOD } = ENGENHOCAS_MINA, { paintCrystal, TEAL } = SALOES_MINA;
  const { paintOre, paintBoards, dither, IRON, RED } = DESENHOS_MINA;

  // --- Enfeites que nascem sozinhos ---------------------------------------------------------------------------
  const GRASS = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];
  const paintTuft = (pen, x, row) => { // capim da superfície
    for (let n = 0, count = 5 + pen.randomInt(5); n < count; n++) {
      const side = (n / (count - 1)) * 2 - 1, tall = (6 + pen.randomInt(7)) * (1 - abs(side) * 0.35);
      for (let k = 0; k < tall; k++)
        pen.put(x + side * (2 + (k / tall) ** 2 * 5), row - k, GRASS[k > tall * 0.7 ? 0 : k > tall * 0.35 ? 1 : 2]);
    }
  };
  const paintBush = (pen, x, row) => {
    for (const [shift, reach] of [[-9, 6], [8, 7], [0, 9]]) paintFoliage(pen, x + shift, row - reach + 3, reach + 3, reach, GRASS);
  };
  const paintRubble = (pen, x, row) => { // lascas de pedra caídas, e às vezes uma pepita
    for (let i = 0; i < 4; i++) paintOre(pen, x + i * 5 - 8 + pen.jitter(3), row - 1, 1 + pen.randomInt(3), pen.chance(0.12));
  };
  const paintMushrooms = (pen, x, row) => { // cogumelos que brilham no escuro
    for (const [shift, tall] of [[-5, 4], [0, 7], [5, 5]]) {
      for (let k = 0; k < tall; k++) pen.put(x + shift, row - k, COLOR.taboaDark);
      for (let i = -2; i <= 2; i++) {
        pen.put(x + shift + i, row - tall, abs(i) > 1 ? COLOR.taboaDark : COLOR.taboaLeaf);
        if (abs(i) < 2) pen.put(x + shift + i, row - tall - 1, i > 0 ? COLOR.taboaLight : COLOR.taboaLeaf);
      }
    }
  };
  const paintScrap = (pen, x, row) => { // pedaço de trilho arrancado, com o dormente
    pen.limb([[x - 12, row - 1], [x + 13, row - 5]], 2, 2, COLOR.rockLight, COLOR.rockDark);
    for (let i = -7; i <= 7; i++) for (let k = 0; k < 4; k++)
      pen.put(x + i, row - k, k > 2 ? COLOR.logLight : k < 1 ? COLOR.logDark : COLOR.log);
  };
  const paintPuddle = (pen, x, row) => { // poça rasa, que espelha a luz
    for (let i = -15; i <= 15; i++) for (let k = 0; k < 3 - (abs(i) > 11 ? 1 : 0); k++)
      pen.put(x + i, row + 1 + k, k < 1 ? (wrap(i * 3, 11) < 4 ? COLOR.poolShine : COLOR.poolLight) : COLOR.poolMid);
  };
  const paintDrip = (pen, x, row) => { // escorrido no teto, com a gota na ponta
    const long = 5 + pen.randomInt(9);
    for (let k = 0; k < long; k++) for (let i = 0; i < 3 - (k / long) * 2; i++) pen.put(x + i, row + k, i ? COLOR.soilDeep : COLOR.soil);
    pen.put(x, row + long, COLOR.poolLight); pen.put(x, row + long + 1, COLOR.white);
  };
  const paintHook = (pen, x, row) => { // corrente com gancho
    const long = 14 + pen.randomInt(22);
    for (let k = 0; k < long; k++) pen.put(x + (k % 5 < 3 ? (k % 2 ? 1 : -1) : 0), row + k, k % 5 < 3 ? COLOR.leaf : COLOR.leafLight);
    for (const [i, k] of [[0, 0], [0, 1], [1, 2], [2, 3], [2, 4], [1, 5], [0, 5], [-1, 4]])
      pen.put(x + i, row + long + k, k < 3 ? COLOR.leafLight : COLOR.leaf);
  };
  const paintWeb = (pen, x, row) => { // teia pendurada no teto
    const reach = 15 + pen.randomInt(9);
    for (let ray = 0; ray <= 5; ray++) {
      const angle = 0.12 + (ray / 5) * (PI - 0.24);
      for (let k = 0; k < reach; k += 1.4) pen.put(x + cos(angle) * k, row + sin(angle) * k * 0.8, COLOR.extra13);
      if (ray < 5) for (const ring of [0.4, 0.68, 0.94]) for (let t = 0; t <= 1; t += 0.12) {
        const at = angle + t * (PI - 0.24) / 5, far = reach * ring * (1 - sin(t * PI) * 0.12);
        pen.put(x + cos(at) * far, row + sin(at) * far * 0.8, COLOR.extra13);
      }
    }
  };
  // Desenhos a giz na parede: um tatu e os dias contados
  const CHALK = deepFreeze([
    [
      '.....######.......', '...##.#.#.##......', '..#..#.#.#..#.#...', '.#..#..#..#..###..', '.#..#..#..#...#.#.', '#...#..#..#...#..#',
      '#################.', '..#..#....#..#....'
    ],
    [
      '#.#.#.#..#.#.#.#', '#.#.#.#..#.#.#.#', '#.#.###..#.#.###', '#.###.#..#.###.#', '###.#.#..###.#.#', '#.#.#.#..#.#.#.#',
      '#.#.#.#..#.#.#.#'
    ],
  ]);
  const paintChalk = (pen, x, row) => {
    const rows = CHALK[pen.randomInt(CHALK.length)];
    rows.forEach((line, k) => [...line].forEach((dot, i) => {
      if (dot === '#' && !pen.chance(0.14)) pen.put(x + i - 9, row + k, COLOR.soilLight);
    }));
  };
  const paintLode = (pen, x, row) => { // veio de ouro à vista na parede
    let column = x - 20, y = row + 9, turn = 0;
    for (let k = 0; k < 44; k++) {
      turn = clamp(turn * 0.86 + pen.jitter(0.6), -0.8, 0.8); column += 0.9; y += turn - 0.28;
      const reach = max(0, sin(k * 0.2 + x)) * 1.8 + 0.4;
      pen.oval(column, y, reach + 0.9, reach + 0.9, COLOR.nestDark);
      if (reach > 0.7) pen.oval(column, y, reach, reach, k % 7 < 2 ? COLOR.nestLight : COLOR.nest);
    }
  };
  const paintPatch = (pen, x, row) => { // tábuas pregadas por cima de uma rachadura
    for (let k = -12; k < 26; k++) pen.put(x + sin(k * 0.4) * 3, row + k, COLOR.extra16);
    for (const [shift, lean] of [[-4, 0.12], [6, -0.1], [15, 0.05]]) for (let i = -16; i <= 16; i++) for (let k = 0; k < 6; k++) {
      pen.put(x + i, row + shift + k + i * lean, FAR_WOOD[k < 1 ? 0 : k > 4 ? 2 : 1]);
      if (abs(abs(i) - 13) < 1 && k === 3) pen.put(x + i, row + shift + k + i * lean, COLOR.rockLight);
    }
  };
  // Na ordem de TRIM_PLACES, do bioma
  const paintTrim = [
    paintTuft, paintBush, paintRubble, paintMushrooms, paintScrap, paintPuddle, paintDrip, paintHook, paintWeb, paintLode, paintChalk,
    paintPatch,
  ];

  // --- Plataformas -----------------------------------------------------------------------------------------------------
  const ledges = {
    // Por baixo dos trilhos altos: quem aparece é o próprio trilho
    minaPonte: () => {},
    // Tábuas mal pregadas, com uma travessa por baixo
    minaTabua: (brush, { width, drop }) => {
      for (let left = 0; left < width; left += 15) {
        const sag = brush.randomInt(2), long = min(14, width - left), isShort = brush.chance(0.25);
        for (let i = 0; i < long; i++) for (let k = 0; k < 5; k++) {
          const y = (drop * (left + i)) / width + sag + k;
          if (!(isShort && k > 2 && i > long - 5))
            brush.put(left + i, y, i === long - 1 ? COLOR.logDark : k < 1 ? COLOR.logLight : k > 3 ? COLOR.logDark : COLOR.log);
        }
        brush.put(left + 3, (drop * left) / width + sag + 2, COLOR.rockLight);
        brush.put(left + long - 4, (drop * left) / width + sag + 2, COLOR.rockLight);
      }
      for (let x = 3; x < width - 3; x++) for (let k = 6; k < 9; k++)
        brush.put(x, (drop * x) / width + k, k > 7 ? COLOR.logDark : COLOR.log);
      for (const [x, side] of [[2, 1], [width - 3, -1]]) for (let k = 0; k < 13; k++) for (let i = 0; i < 3; i++)
        brush.put(x + side * k + i, (x > 9 ? drop : 0) + 21 - k, i > 1 ? COLOR.logLight : COLOR.logDark);
    },
    // Poleiro: um toco de tora com palha por cima, sujo de quem dorme ali
    minaToraPoleiro: (brush, { width }) => {
      for (let x = 0; x < width; x++) for (let k = 0; k < 7; k++) {
        const isEnd = x < 3 || x > width - 4;
        brush.put(
          x, k, k < 1 || (isEnd && x > 9) ? COLOR.logLight : k > 5 || isEnd || wrap(x + k * 3, 17) === 0 ? COLOR.logDark : COLOR.log
        );
      }
      for (let x = 2; x < width - 2; x += 2 + brush.randomInt(3)) {
        const long = 2 + brush.randomInt(7);
        brush.limb([[x, 0], [x + brush.jitter(3), brush.chance(0.45) ? -2 : long]], 1, 1, COLOR.moundLight, COLOR.mound);
      }
      for (let n = 0; n < 5; n++) {
        const x = 5 + brush.randomInt(width - 10), long = 2 + brush.randomInt(4);
        for (let k = 0; k < long; k++) brush.put(x, k, COLOR.white);
      }
    },
    // Cabeça de pilar: a sapata de madeira em que o trilho se apoiava
    minaVigaSapata: (brush, { width }) => {
      paintBoards(brush, -3, 0, width + 6, 7, 7); paintBoards(brush, 3, 7, width - 6, 6, 6);
      for (let x = 2; x < width; x += 13) { brush.put(x, 3, COLOR.rockLight); brush.put(x, 10, COLOR.rockDark); }
      for (const [x, side] of [[6, 1], [width - 9, -1]]) brush.limb([[x, 13], [x + side * 6, 25]], 5, 5, COLOR.logLight, COLOR.logDark);
    },
    // Cristal deitado, que serve de rampa: em volta dele, primeiro o contorno
    minaCristal: (brush, { width, drop }) => {
      const angle = Math.atan2(drop, width), long = hypot(width, drop) + 14, x = -8 - sin(angle) * 9, y = 9 - (drop * 8) / width;
      const lay = (grow, tones) => paintCrystal(
        brush, { x: x - cos(angle) * grow, y: y - sin(angle) * grow, angle, length: long + grow * 2, wide: 19 + grow * 2, tones }
      );
      lay(1.4, TEAL.map(() => COLOR.ink)); lay(0, TEAL);
      for (let i = 0; i < width; i++) brush.put(i, (drop * i) / width, COLOR.white);
    },
  };

  // --- Elevador e jangada ---------------------------------------------------------------------------------------------------
  const skins = {
    // Gaiola de madeira e ferro, pendurada na corrente que passa por uma roldana; do outro lado dela desce o contrapeso
    minaTabuaJaula: (frame, item, { lens, time, world: { ground } }) => {
      const { x, width, height, from, to } = item, left = lens.column(x), foot = lens.row(height), middle = left + width / 2;
      const crown = min(roofAt({ ...ground, solids: NOTHING }, x + width / 2, to[1] + 30), to[1] + 600), top = lens.row(crown),
        other = lens.row(from[1] + to[1] - height + 120);
      const isMoving = item.along > 0 && item.along < 1, turn = isMoving ? time * 9 : 0;
      chain(frame, middle, top + 8, middle, foot - 52); chain(frame, middle + 13, top + 8, middle + 13, other);
      // contrapeso
      frame.rect(middle + 7, other, 13, 24, COLOR.ink);
      IRON.forEach((tone, i) => frame.rect(middle + 16 - i * 4, other + 1, 4, 22, tone));
      for (let j = -8; j <= 8; j++) for (let i = -8; i <= 8; i++) { // roldana
        const far = hypot(i, j), spoke = abs(i * cos(turn) + j * sin(turn)) < 1 || abs(j * cos(turn) - i * sin(turn)) < 1;
        if (far < 8.4)
          frame.set(
            middle + 6 + i, top + 8 + j,
            far > 7.2 ? COLOR.ink : far > 5.4 ? (i > j ? COLOR.rockLight : COLOR.rock) : spoke ? COLOR.rock : COLOR.burrow
          );
      }
      for (const side of [2, width - 4]) for (let k = 0; k < 50; k++)
        frame.rect(round(lerp(left + side, middle, max(0, k - 38) / 13)), foot - k, 2, 1, k % 9 < 1 ? COLOR.rockLight : COLOR.rock);
      frame.rect(left + 3, foot - 26, width - 6, 1, COLOR.rockDark); frame.rect(left + 3, foot - 25, width - 6, 1, COLOR.rock);
      plank(frame, left - 1, foot, width + 2, 7); frame.rect(left - 1, foot + 7, width + 2, 1, COLOR.ink);
      for (const side of [0, width - 7]) frame.rect(left + side, foot, 7, 7, COLOR.rockDark);
    },
    // Dois barriletes com uma tábua em cima, que boiam no lago
    minaTabuaJangada: (frame, item, { lens, time }) => {
      const bob = round(sin(time * 1.9 + item.x * 0.07) * 0.8), art = RAFT(), extra = round((item.width - art.width) / 2);
      frame.blit(art, lens.column(item.x) + extra, lens.row(item.height) - 1 + bob);
    },
  };
  const RAFT = lazy(() => {
    const raster = new Raster(64, 22), put = (x, y, color) => raster.set(round(x), round(y), color), brush = { put };
    for (const center of [16, 47]) for (let j = -7; j <= 7; j++) for (let i = -12; i <= 12; i++) {
      const side = j / 7.4, isHoop = abs(i) > 9 || abs(abs(i) - 4) < 1, [light, middle, dark] = isHoop ? IRON : WOOD;
      if (hypot(max(0, abs(i) - 8) / 5, side) < 1) put(center + i, 13 + j, side < -0.45 ? light : side > 0.4 ? dark : middle);
    }
    paintBoards(brush, 1, 1, 62, 5, 5);
    for (let x = 14; x < 62; x += 15) for (let k = 1; k < 6; k++) put(x, k, COLOR.logDark);
    return inked(raster);
  });

  // --- A casinha do vigia -------------------------------------------------------------------------------------------------------
  // Tábuas em pé, telhado de zinco cedido, chaminé, a porta que nunca fechou direito e, no lugar do galo, um canário no cata-vento
  const HUT = deepFreeze({ left: -66, right: 70 });
  const eaveAt = (x) => 84 - abs(x + 6) * 0.44 + (x > 0 ? -3 : 0) + sin(x * 0.05) * 2; // a altura do beiral ao cume
  const paintChimney = (brush) => {
    for (let k = 0; k < 40; k++) for (let i = 0; i < 13; i++) {
      const isJoint = k > 36 || (i + (k >> 2) * 3) % 7 === 0 || k % 4 === 0;
      brush.put(-46 + i, -78 - k, isJoint ? COLOR.soilDark : i > 9 ? COLOR.soilLight : COLOR.soil);
    }
  };
  const paintWall = (brush) => {
    for (let x = HUT.left; x <= HUT.right; x++) for (let y = 0; y < eaveAt(x) + 14; y++) {
      const board = wrap(x, 11), isSeam = board === 0 || (board === 6 && grain(floor(x / 11), y >> 4) > 0.7);
      const isKnot = board < 10 && grain(x >> 2, y >> 3) > 0.93, isLit = board === 10 || x > HUT.right - 5;
      brush.put(x, -y, isSeam || isKnot ? COLOR.logDark : isLit ? COLOR.logLight : y < 4 ? COLOR.logDark : COLOR.log);
    }
  };
  const paintRoof = (brush) => { // zinco ondulado, manchado de ferrugem
    for (let x = HUT.left - 14; x <= HUT.right + 14; x++) for (let k = 0; k < 15; k++) {
      const wave = wrap(x + k * 0.4, 6), isRusty = grain(x >> 3, k >> 2) > 0.7;
      const zinc = wave < 2 ? COLOR.rockLight : wave < 5 ? COLOR.rock : COLOR.rockDark, rust = wave < 2 ? COLOR.nestDark : COLOR.moundDark;
      brush.put(x, -eaveAt(x) - 10 - k, k > 12 ? COLOR.rockLight : k < 2 ? COLOR.rockDark : isRusty ? rust : zinc);
    }
  };
  // O vão, torto, com a luz lá de dentro, a cama com a manta e o lampião
  const paintDoorway = (brush, mouth, tall) => {
    const lintelAt = (i) => tall - 3 + i * 0.1;
    for (let i = -mouth + 3; i <= mouth - 3; i++) for (let y = 0; y < lintelAt(i); y++) {
      const glow = hypot(i - 9, (y - 38) * 0.9) / 40;
      brush.put(i, -y, ramp(i + 99, y, glow * 3.1, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow, COLOR.burrow], 0.6));
    }
    for (let i = -25; i < -2; i++) for (let k = 0; k < 13; k++) {
      const quilt = wrap(i, 6) < 3 ? RED[1] : COLOR.moundLight;
      brush.put(i, -k, k > 11 ? COLOR.moundLight : k > 7 ? quilt : k > 5 ? COLOR.logLight : COLOR.logDark);
    }
    for (let k = 0; k < 11; k++) brush.put(9, -tall + 4 + k, COLOR.logDark);
    brush.disc(9, -tall + 19, 4, COLOR.lampGlow); brush.disc(9, -tall + 19, 2, COLOR.lampCore);
    for (let i = -mouth; i <= mouth; i++) for (let k = 0; k < 5; k++) {
      brush.put(i, -lintelAt(i) - k, k > 3 ? COLOR.logLight : k < 1 ? COLOR.logDark : COLOR.log);
    }
    for (const x of [-mouth - 1, mouth - 3]) for (let y = 0; y < tall; y++) for (let k = 0; k < 4; k++) {
      brush.put(x + k, -y, k > 2 ? COLOR.logLight : k < 1 ? COLOR.logDark : COLOR.log);
    }
  };
  const paintCrookedDoor = (brush, mouth) => { // presa por uma dobradiça só
    for (let i = 0; i < 26; i++) for (let y = 0; y < 55; y++) {
      const isRim = i < 1 || i > 24 || y < 1 || y > 53, isBrace = abs(y - 8 - i * 1.5) < 2.5 || y < 6 || y > 48;
      const board = wrap(i, 6) < 1 ? COLOR.logDark : i > 20 ? COLOR.logLight : COLOR.log, brace = i > 20 ? COLOR.logLight : COLOR.mound;
      brush.put(mouth + 2 + i - y * 0.13, -y - 1 - i * 0.16, isRim ? COLOR.ink : isBrace ? brace : board);
    }
    brush.disc(mouth + 7, -26, 1.6, COLOR.nest);
  };
  // Janela acesa, lenha empilhada e um vagonete velho que virou vaso
  const paintYard = (brush) => {
    for (let i = 0; i < 17; i++) for (let k = 0; k < 15; k++) {
      const isFrame = i < 2 || i > 14 || k < 2 || k > 12 || i === 8 || k === 7;
      brush.put(-58 + i, -34 - k, isFrame ? COLOR.logDark : i + k > 18 ? COLOR.lampGlow : COLOR.lampNear);
    }
    for (const [x, up] of [[-86, 4], [-77, 4], [-68, 4], [-82, 11], [-73, 11], [-77, 18]]) {
      brush.oval(x, -up, 4.6, 4, (far) => (far > 0.8 ? COLOR.ink : far > 0.55 ? COLOR.logDark : far > 0.25 ? COLOR.logLight : COLOR.log));
    }
    for (let k = 0; k < 13; k++) for (let i = -11 - k * 0.25; i <= 11 + k * 0.25; i++) {
      const paint = k > 4 && k < 8 ? COLOR.moundLight : i > 6 ? RED[0] : i < -6 ? RED[2] : RED[1];
      brush.put(80 + i, -4 - k, abs(i) > 10 + k * 0.25 ? COLOR.ink : k > 10 ? COLOR.rockLight : paint);
    }
    for (const x of [74, 87]) brush.disc(x, -3, 3, COLOR.rockDark);
    paintFoliage(brush, 80, -21, 11, 6, [COLOR.leafLight, COLOR.grass, COLOR.grassDark]);
    for (const [x, y] of [[73, -23], [80, -26], [87, -22], [77, -19]]) {
      brush.disc(x, y, 1.6, COLOR.canary);
      brush.put(x, y, COLOR.white);
    }
  };
  const paintVane = (brush) => { // um canário de lata
    for (let k = 0; k < 17; k++) brush.put(-6, -96 - k, k % 3 ? COLOR.rock : COLOR.rockLight);
    brush.line(-12, 0, -103, COLOR.rock);
    brush.oval(-5, -114, 6, 4, (_, across, down) => (across - down > 0.4 ? COLOR.nestLight : COLOR.nest));
    brush.disc(1, -118, 2.6, COLOR.nestLight);
    brush.put(5, -118, COLOR.buritiFruit);
    brush.limb([[-10, -114], [-16, -118]], 3, 1, COLOR.nest, COLOR.nestDark);
  };
  const shelter = (brush, { mouth, tall }) => {
    paintChimney(brush); paintWall(brush); paintRoof(brush);
    paintDoorway(brush, mouth, tall); paintCrookedDoor(brush, mouth);
    paintYard(brush); paintVane(brush);
  };

  // --- Ar ------------------------------------------------------------------------------------------------------------------------
  // Poeira que passeia na luz: ouro nas galerias, e um pouco de tudo lá fora
  const floatDust = (frame, { lens, time }) => {
    const { width, height, shade } = frame;
    for (let n = 0; n < 34; n++) {
      const x = floor(wrap(grain(n, 5) * width + sin(time * 0.5 + n) * 12 + time * 4 - lens.left * (0.85 + grain(n, 6) * 0.4), width));
      const y = floor(wrap(grain(n, 7) * height + time * (3 + grain(n, 8) * 7) + lens.base * 0.95, height));
      if (sin(time * 1.6 + n * 1.7) > 0 && (shade[y * width + x] & 7) < 2) frame.set(x, y, n % 3 ? COLOR.nestLight : COLOR.nest);
    }
  };

  // --- O desabamento ---------------------------------------------------------------------------------------------------------------
  // O que vem atrás: a montanha cai, e a poeira empurra pedra e escora quebrada na frente dela. Lá dentro o grisu pega fogo, em clarões.
  // Tudo é feito de novelos: bolas gomadas, com a luz no alto à direita e, na barriga, a brasa do que queima lá atrás
  const TILE_SIDE = 256;
  // Percorre os pontos de um novelo; "level" vai de 0, na luz, a 4, na sombra
  const eachInPuff = (reach, seed, visit) => {
    const edge = ceil(reach * 1.2), lobes = Array.from({ length: 8 }, (_, i) => {
      const angle = (i / 8) * PI * 2 + grain(i, seed) * 0.9, far = reach * (0.5 + grain(i, seed + 2) * 0.22);
      return { x: cos(angle) * far, y: sin(angle) * far, reach: reach * (0.36 + grain(i, seed + 5) * 0.24) };
    });
    for (let y = -edge; y <= edge; y++) for (let x = -edge; x <= edge; x++) {
      const slant = (x * 0.62 - y * 0.8) / reach;
      let level = hypot(x, y) < reach * 0.78 ? 1.9 - slant : null;
      for (const lobe of lobes) {
        const i = x - lobe.x, j = y - lobe.y;
        if (i * i + j * j < lobe.reach ** 2) level = 1.75 - ((i * 0.62 - j * 0.8) / lobe.reach) * 0.95 - slant * 0.85;
      }
      if (level !== null) visit(x, y, level);
    }
  };
  const puffOf = (reach, seed, tones, belly) => {
    const size = ceil(reach * 1.2) * 2 + 1, middle = (size - 1) / 2, raster = new Raster(size, size);
    eachInPuff(reach, seed, (i, j, level) => {
      const x = middle + i, y = middle + j, isHot = belly && level > 2.3 && (level - 2.3) * 11 > dither(x, y) + 2;
      raster.set(x, y, isHot ? belly : ramp(x, y, level, tones, 0.4));
    });
    return raster;
  };
  // A massa: um azulejo de novelos, o mesmo duas vezes, frio à esquerda e em chamas à direita. É pintado com as camadas de fundo
  const paintDust = (brush) => {
    const cold = [COLOR.mound, COLOR.moundDark, COLOR.field, COLOR.fieldDark],
      hot = [COLOR.fireCore, COLOR.fireLight, COLOR.fire, COLOR.fireDark];
    const { pixels } = brush, side = TILE_SIDE, wide = side * 2, count = 81;
    for (let y = 0; y < side; y++) {
      pixels.fill(COLOR.fieldDark, y * wide, y * wide + side); pixels.fill(COLOR.fireDark, y * wide + side, (y + 1) * wide);
    }
    for (let n = 0; n < count; n++) { // espalhados numa grade de 9 por 9, fora de ordem, para não sobrar buraco
      const cell = (n * 37) % count, middleX = round(((cell % 9) + brush.random()) * (side / 9)),
        middleY = round((floor(cell / 9) + brush.random()) * (side / 9));
      eachInPuff(30 - (n / count) * 15, n * 3, (i, j, level) => {
        const x = (middleX + i) & (side - 1), y = (middleY + j) & (side - 1), at = y * wide + x;
        pixels[at] = ramp(x, y, level, cold, 0.4); pixels[at + side] = ramp(x, y, level, hot, 0.4);
      });
    }
  };
  const BILLOWS = lazy(() => {
    const front = [COLOR.moundLight, COLOR.mound, COLOR.moundDark, COLOR.field],
      back = [COLOR.mound, COLOR.moundDark, COLOR.field, COLOR.fieldDark];
    return [
      [32, 27, 36].map((reach, i) => puffOf(reach, i * 7, back, COLOR.fireDark)),
      [22, 27, 18].map((reach, i) => puffOf(reach, i * 7 + 31, front, COLOR.fireDark)),
      [11, 15, 8].map((reach, i) => puffOf(reach, i * 7 + 62, front, null)),
    ];
  });
  // Os planos da frente: um novelo a cada "step" px, "ahead" px adiante, caindo a "pace" px/s
  const PLANES = deepFreeze(
    [{ step: 27, ahead: -8, pace: 44, sway: 8 }, { step: 23, ahead: 3, pace: 78, sway: 11 }, { step: 25, ahead: 20, pace: 128, sway: 17 }]
  );
  const lay = ({ pixels, shade, width, height }, art, left, top) => { // cola um desenho e o tira do escuro
    for (let y = max(0, -top); y < min(art.height, height - top); y++) for (let x = max(0, -left); x < min(art.width, width - left); x++) {
      const color = art.pixels[y * art.width + x], at = (top + y) * width + left + x;
      if (color) { pixels[at] = color; shade[at] = 0; }
    }
  };
  // Escora partida que voa, girando
  const flingBeam = (frame, x, y, angle, long) => {
    for (let k = -long; k <= long; k++) for (let i = -3; i <= 3; i++) {
      const isTorn = k > long - 5 && (i + k) % 3 === 0, edge = abs(i) === 3 || abs(k) > long - 1,
        tone = edge ? COLOR.ink : i < -1 ? COLOR.logLight : i > 1 ? COLOR.logDark : COLOR.log;
      if (!isTorn) frame.set(round(x + cos(angle) * k - sin(angle) * i), round(y + sin(angle) * k + cos(angle) * i), tone);
    }
  };
  const flingRock = (frame, x, y, reach) => {
    for (let j = -reach; j <= reach; j++) for (let i = -reach; i <= reach; i++) {
      const far = hypot(i, j) + (grain((i + 20) >> 1, j + reach) - 0.5) * 1.2;
      if (far <= reach)
        frame.set(
          x + i, y + j,
          far > reach - 1.1 ? COLOR.ink : i - j > reach * 0.4 ? COLOR.soilLight : i - j < -reach * 0.5 ? COLOR.soilDark : COLOR.soil
        );
    }
  };
  // Clarões do grisu: três, cada um num lugar que muda a cada estouro. O brilho sobe de uma vez e se apaga devagar
  const flashesOf = (time, edge, height) => [0, 1, 2].map((n) => {
    const turn = time * 0.62 + n / 3, beat = floor(turn), age = turn - beat,
      power = age < 0.08 ? age / 0.08 : max(0, 1 - (age - 0.08) * 1.35);
    return {
      x: edge - 34 - grain(beat, n + 3) * 190, y: height * (0.1 + grain(beat, n + 9) * 0.8), reach: (70 + grain(beat, n) * 90) * power
    };
  }).filter(({ reach }) => reach > 6);
  const fillDust = ({ pixels, shade, width, height }, { time, edge, scroll }) => {
    const { pixels: dust } = pictureOf(BIOMA_MINA, 'minaPoeira') ?? {}, last = min(width, edge - 6), mask = TILE_SIDE - 1;
    if (!dust) return;
    const flashes = flashesOf(time, edge, height), slide = floor(time * 64), drift = floor(scroll * 0.3 - time * 22);
    for (let y = 0; y < height; y++) {
      const line = ((y - slide) & mask) * TILE_SIDE * 2, stop = min(last, edge - 12 + sin(y * 0.045 + time * 1.7) * 6);
      const near = flashes.filter((flash) => abs(y - flash.y) < flash.reach);
      for (let x = 0, at = y * width; x < stop; x++, at++) {
        const behind = edge - x, dots = BAYER[(y & 3) * 4 + (x & 3)];
        if (behind > 520 && dots > 16 - (behind - 520) * 0.05 && dots > 6) continue; // lá atrás a poeira baixa
        let heat = 0;
        for (const flash of near) heat = max(heat, 1 - hypot(x - flash.x, y - flash.y) / flash.reach);
        pixels[at] = dust[line + ((x + drift) & mask) + (heat * 26 > dots + 1 ? TILE_SIDE : 0)]; shade[at] = 0;
      }
    }
  };
  const chase = (frame, scene) => {
    const { time, edge, groundAt } = scene, { width, height } = frame;
    fillDust(frame, scene);
    PLANES.forEach(({ step, ahead, pace, sway }, plane) => {
      const art = BILLOWS()[plane], count = ceil((height + 110) / step);
      for (let n = 0; n < count; n++) {
        const own = grain(n, plane + 20), y = wrap(n * step + time * pace, count * step) - 55, picture = art[floor(own * 3)];
        const bulge = sin(y * 0.017 + time * 0.9 + plane) * 11 + sin(y * 0.05 - time * 1.4) * 5,
          x = edge + ahead - 14 + bulge + sin(time * (1.6 + own * 1.7) + n * 2.4) * sway * 0.6 - own * 6;
        lay(frame, picture, round(x - picture.width / 2), round(y - picture.height / 2));
      }
    });
    // o que ela joga para a frente: pedras e pedaços de escora, que ela mesma alcança depois
    for (let n = 0; n < 16; n++) {
      const life = 0.9 + grain(n, 41) * 0.6, turn = time / life + grain(n, 42), beat = floor(turn), t = (turn - beat) * life,
        own = grain(beat * 13 + n, 43);
      const x = edge - 6 + (70 + own * 150) * t - 40 * t * t,
        y = height * (0.05 + grain(beat * 7 + n, 44) * 0.85) - (50 + own * 90) * t + 340 * t * t;
      if (n % 4 === 0) flingBeam(frame, x, y, own * 6 + t * (own > 0.5 ? 8 : -7), 9 + floor(own * 9));
      else flingRock(frame, round(x), round(y), 2 + floor(own * 6.4));
    }
    // o que se solta do teto antes de ela chegar, e a poeira rasteira
    for (let n = 0; n < 16; n++) {
      const x = round(edge + 14 + grain(n, 61) * 150), y = round(wrap(time * (190 + grain(n, 62) * 160) + n * 97, height + 60) - 30),
        floorRow = groundAt(clamp(x, 0, width - 1));
      if (y < floorRow) for (let k = 0; k < 4 + (n % 3) * 3; k++) frame.set(x, y - k, k < 2 ? COLOR.moundLight : COLOR.mound);
      frame.set(x + n % 5, round(floorRow - 2 - grain(n, floor(time * 9)) * 12), COLOR.mound);
    }
    for (let n = 0; n < 4; n++) {
      const x = edge + 14 + n * 12 + sin(time * 3 + n) * 4, art = BILLOWS()[2][n % 3];
      if (x > 0 && x < width)
        lay(frame, art, round(x - art.width / 2), round(groundAt(x)) - 12 + n * 3 - (sin(time * 5 + n * 2) > 0 ? 1 : 0));
    }
  };
  // De longe, só se vê a coluna de poeira que sobe da serra
  const FAR_PUFFS = lazy(
    () => [0, 1, 2].map((i) => puffOf(9 + i * 3, i * 5 + 90, [COLOR.haze, COLOR.mist, COLOR.farLight, COLOR.far], null))
  );
  const farChase = (frame, { time, edge, baseY }) => {
    for (let n = 0; n < 44; n++) {
      const life = 5 + grain(n, 51) * 3, t = wrap(time / life + grain(n, 52), 1), art = FAR_PUFFS()[n % 3],
        back = grain(n, 53) ** 1.5 * 190;
      const x = edge - back - t * 26, y = baseY - t * (34 + grain(n, 54) * 70) * (1 - back / 320);
      frame.blit(art, round(x - art.width / 2), round(y - art.height / 2));
    }
  };

  return { paintTrim, ledges, skins, shelter, floatDust, chase, farChase, paintDust };
})();
