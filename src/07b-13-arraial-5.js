/* =====================================================================================================
   AS COISAS DO ARRAIAL: o que há no porão, na cisterna e no depósito, os obstáculos, o forno de barro e mais lugares de pisar
   ===================================================================================================== */

const COISAS_ARRAIAL = (() => {
  const { abs, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
  const { RED, GOLD, BLUE, GREEN, CREAM, PARTY } = ENGENHOCAS_ARRAIAL;
  const { PINK, TILE, WOOD, STONE, box, framed, write, paintLantern, paintCob } = CASAS_ARRAIAL;
  const STRAW = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark];

  // --- Barris, caixas e palha --------------------------------------------------------------------------------------

  // Barril em pé: aduelas, arcos de ferro e a barriga no meio
  const paintBarrel = (brush, x, y, wide, tall, tones = WOOD) => {
    for (let j = 0; j < tall; j++) {
      const half = wide * (0.41 + 0.09 * sin((j / (tall - 1)) * PI)), isBand = [0.1, 0.3, 0.68, 0.88].some((at) => abs(j - at * tall) < 1);
      for (let i = -round(half); i <= half; i++) {
        const across = i / half, stave = floor((across + 1) * 3.5), isSeam = floor(((i + 1) / half + 1) * 3.5) !== stave;
        brush.put(
          x + i, y + j,
          isBand ? STONE[across > 0.3 ? 0 : across < -0.4 ? 2 : 1] : isSeam ? COLOR.extra10
            : tones[across > 0.35 ? 0 : across < -0.45 ? 2 : 1]
        );
      }
    }
  };
  // Barril deitado, visto de frente
  const paintCask = (brush, x, y, radius) => {
    brush.disc(x, y, radius, STONE[2]); brush.disc(x, y, radius - 2, WOOD[1]);
    for (let i = -radius; i <= radius; i++) for (let j = -radius; j <= radius; j++) {
      const far = hypot(i, j);
      if (far > radius) continue;
      if (far > radius - 2) brush.put(x + i, y + j, i - j > radius * 0.5 ? STONE[0] : STONE[2]);
      else if (i % 7 === 0) brush.put(x + i, y + j, WOOD[2]); else if (i - j > radius * 0.7) brush.put(x + i, y + j, WOOD[0]);
    }
    for (let i = -radius + 2; i < radius - 1; i++) for (let j = -2; j < 2; j++) brush.put(x + i, y + j, j < -1 ? WOOD[0] : WOOD[2]);
    brush.disc(x, y + radius * 0.6, 2, GOLD[1]); box(brush, x - 1, y + radius * 0.6 + 2, 2, 3, GOLD[2]);
  };
  const paintTun = (brush) => { // a pipa grande no berço
    const { width, height } = brush;
    box(brush, 3, height - 7, width - 6, 7, WOOD[2]); box(brush, 3, height - 7, width - 6, 1, WOOD[0]);
    paintCask(brush, width / 2, height - 27, 23);
    for (const side of [-1, 1]) {
      brush.limb([[width / 2 + side * 22, height - 6], [width / 2 + side * 14, height - 12]], 5, 4, WOOD[0], WOOD[2]);
    }
  };
  const paintCasks = (brush) => {
    const { width, height } = brush;
    for (const [x, y] of [[13, 12], [width - 14, 12], [width / 2, 34]]) paintCask(brush, x, height - 1 - y, 12);
  };

  // Caixote de tábuas com uma estrela carimbada
  const paintCrate = (brush, x, y, wide, tall, stamp = RED) => {
    framed(brush, x, y, wide, tall, COLOR.extra10, WOOD[1]);
    for (let j = 1; j < tall - 1; j++) for (let i = 1; i < wide - 1; i++) {
      const isRim = i < 4 || i > wide - 5 || j < 4 || j > tall - 5, isGap = !isRim && j % 6 === 1;
      brush.put(
        x + i, y + j,
        isGap ? COLOR.extra10 : j === 1 || (isRim && i === wide - 2) ? WOOD[0]
          : isRim && (j === 3 || j === tall - 2 || i === 3) ? WOOD[2] : isRim ? WOOD[1] : (i * 3 + j) % 17 < 2 ? WOOD[2] : WOOD[1]
      );
    }
    if (wide < 22 || tall < 18) return;
    const [middle, row] = [x + wide / 2, y + tall / 2], size = min(7, tall * 0.3);
    for (let j = -size; j <= size; j++) for (let i = -size; i <= size; i++) {
      const turn = Math.atan2(j, i) + PI / 2, reach = size * (0.62 + 0.38 * cos(turn * 5));
      if (hypot(i, j) < reach) brush.put(middle + i, row + j, stamp[1]);
    }
  };
  // Palha enfardada, com duas cordas
  const paintBale = (brush, x, y, wide, tall) => {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
      const isRope = abs(i - wide * 0.27) < 1 || abs(i - wide * 0.73) < 1, end = min(i, wide - 1 - i, j, tall - 1 - j);
      if (end === 0 && (i * 7 + j * 5) % 3 === 0) continue;
      brush.put(
        x + i, y + j,
        isRope ? COLOR.moundDark : j < 2 ? STRAW[0] : j > tall - 4 || i < 3 ? STRAW[2]
          : (i * 3 + j * 7 + floor(i / 5)) % 11 < 3 ? STRAW[0] : (i + j * 3) % 9 < 2 ? STRAW[2] : STRAW[1]
      );
    }
    for (let i = 3; i < wide; i += 7) { brush.put(x + i, y - 1, STRAW[0]); brush.put(x + i + 1, y - 2, STRAW[1]); }
  };

  // --- O porão da venda -------------------------------------------------------------------------------------------------

  const paintShelf = (brush, goods) => {
    const { width, height } = brush;
    for (const x of [0, width - 4]) for (let y = 0; y < height; y++) for (let i = 0; i < 4; i++) {
      brush.put(x + i, y, i > 2 ? WOOD[0] : i ? WOOD[1] : WOOD[2]);
    }
    for (let y = 20; y < height; y += 22) {
      box(brush, 0, y, width, 4, WOOD[1]); box(brush, 0, y, width, 1, WOOD[0]); box(brush, 0, y + 3, width, 1, COLOR.extra10);
      for (let x = 6; x < width - 8;) x += goods(brush, x, y);
    }
  };
  const PANTRY = [ // cada um pinta em (x, linha da prateleira) e devolve a largura que ocupou
    (brush, x, y) => { // garrafa
      box(brush, x, y - 10, 5, 10, GREEN[1]); box(brush, x + 3, y - 10, 1, 10, GREEN[0]); box(brush, x + 1, y - 14, 3, 4, GREEN[2]);
      return 8;
    },
    (brush, x, y) => { // compota, com pano na tampa
      box(brush, x, y - 9, 9, 9, PINK[1]); box(brush, x + 6, y - 9, 2, 9, PINK[0]); box(brush, x, y - 11, 9, 2, CREAM[0]);
      return 12;
    },
    (brush, x, y) => { // queijo
      box(brush, x, y - 6, 12, 6, GOLD[1]); box(brush, x, y - 6, 12, 1, GOLD[0]);
      brush.put(x + 4, y - 3, GOLD[2]); brush.put(x + 8, y - 4, GOLD[2]);
      return 15;
    },
    (brush, x, y) => { // pote de barro
      box(brush, x, y - 12, 6, 12, TILE[1]); box(brush, x + 4, y - 12, 1, 12, TILE[0]); box(brush, x + 1, y - 14, 4, 2, TILE[2]);
      return 9;
    },
  ];
  const paintPantry = (brush) => paintShelf(brush, (pen, x, y) => PANTRY[pen.randomInt(4)](pen, x, y));
  const paintSacks = (brush) => {
    const { height } = brush, foot = height - 1;
    for (const [x, wide, tall, grain] of [[38, 13, 21, COLOR.moundDark], [14, 14, 24, COLOR.nest]]) {
      brush.oval(x, foot - tall * 0.5, wide, tall * 0.56, (distance, across, down) => (
        across + (down * 0.3) > 0.5 ? CREAM[1] : across < -0.55 || distance > 0.85 ? COLOR.emaDark
          : (across * 40 + 60) % 9 < 1 ? COLOR.ema : CREAM[2]
      ));
      brush.oval(x, foot - tall, wide * 0.72, 4, grain);
      brush.oval(x + 1, foot - tall - 1, wide * 0.5, 2, grain === COLOR.nest ? COLOR.nestLight : COLOR.mound);
    }
    paintCob(brush, 24, foot, 8); brush.disc(32, foot - 3, 4, COLOR.canaryHead); brush.disc(33, foot - 4, 2, COLOR.nest);
  };
  // Réstias de alho, linguiça e pernil pendurados num varão
  const paintRack = (brush) => {
    const { width } = brush; box(brush, 0, 4, width, 3, WOOD[1]); box(brush, 0, 4, width, 1, WOOD[0]);
    for (const x of [4, width - 6]) box(brush, x, 0, 2, 4, STONE[2]);
    for (let k = 0; k < 8; k++) for (const side of [-2, 2]) brush.disc(12 + side + (k % 2), 10 + k * 2.6, 2, k % 3 ? CREAM[0] : CREAM[1]);
    for (let n = 0; n < 5; n++) {
      const x = 27 + n * 4;
      for (let k = 0; k < 14; k++) for (let i = 0; i < 3; i++) {
        brush.put(x + i, 7 + k - abs(n - 2), k % 6 === 5 ? RED[2] : i > 1 ? RED[0] : RED[1]);
      }
    }
    brush.oval(60, 17, 7, 10, (distance, across) => (across > 0.3 ? TILE[0] : across < -0.4 ? TILE[2] : TILE[1]));
    box(brush, 59, 7, 2, 3, CREAM[0]); brush.disc(60, 28, 2, CREAM[0]);
  };

  // --- O depósito de fogos --------------------------------------------------------------------------------------------------

  const FIREWORKS = [ // cada um pinta e devolve a largura, como os do porão
    (brush, x, y) => { // três rojões de vara
      for (let n = 0; n < 3; n++) {
        const [light, main, dark] = PARTY[(x + n) % 5], left = x + n * 5;
        box(brush, left, y - 13, 4, 11, main); box(brush, left + 3, y - 13, 1, 11, light); brush.put(left + 1, y - 15, light);
        box(brush, left + 1, y - 14, 2, 1, dark); box(brush, left + 1, y - 2, 1, 2, WOOD[0]);
      }
      return 18;
    },
    (brush, x, y) => { // caixa com rótulo
      paintCrate(brush, x, y - 13, 20, 13); box(brush, x + 5, y - 9, 10, 5, RED[1]);
      brush.put(x + 9, y - 7, GOLD[0]); brush.put(x + 10, y - 8, GOLD[0]);
      return 23;
    },
    (brush, x, y) => { // bomba redonda
      brush.disc(x + 6, y - 6, 6, BLUE[2]); brush.disc(x + 6, y - 6, 4, BLUE[1]); brush.disc(x + 7, y - 7, 1.4, CREAM[0]);
      return 15;
    },
  ];
  const paintStock = (brush) => paintShelf(brush, (pen, x, y) => (x > pen.width - 26 ? 40 : FIREWORKS[pen.randomInt(3)](pen, x, y)));
  const FLAME = { axis: 2, rows: ['..r', '..r', '.ror', 'roor', 'rooor', 'rooor', '.ror', '..r'] };
  const paintPowderKeg = (brush) => { // barril de pólvora, com a chama no rótulo
    const { width, height } = brush, label = round(height * 0.38);
    paintBarrel(brush, width / 2, 0, width, height, [COLOR.extra8, COLOR.moundDark, COLOR.extra9]);
    box(brush, width / 2 - 6, label, 13, 11, COLOR.extra1);
    brush.stamp(FLAME, width / 2, label + 8, { r: COLOR.buritiFruit, o: COLOR.nest });
  };
  const paintTallWindow = (brush) => { // janela alta, por onde entra a noite
    const { width, height } = brush, night = [COLOR.sky1, COLOR.sky2, COLOR.sky3];
    framed(brush, 0, 0, width, height, COLOR.extra10, WOOD[1]); box(brush, 1, 1, width - 2, 1, WOOD[0]);
    for (let y = 4; y < height - 4; y++) for (let x = 4; x < width - 4; x++) {
      const isBar = x % 13 === 4 || y === floor(height / 2);
      brush.put(x, y, isBar ? WOOD[2] : ramp(x, y, (y / height) * 3, night, 0.5));
    }
    for (const [x, y] of [[9, 8], [21, 13], [34, 7], [28, 22], [12, 21]]) if (x < width - 5) brush.put(x, y, COLOR.star);
  };
  const paintPoster = (brush) => { // cartaz com um estouro pintado
    const { width, height } = brush, inks = [RED, BLUE, GREEN, GOLD].map(([, main]) => main);
    framed(brush, 0, 0, width, height, COLOR.extra10, COLOR.extra1);
    for (let n = 0; n < 12; n++) for (let k = 4; k < 13; k++) {
      const angle = (n * PI) / 6; brush.put(width / 2 + cos(angle) * k, 14 + sin(angle) * k * 0.8, k % 3 ? inks[n % 4] : COLOR.extra2);
    }
    write(brush, 'FOGOS', width / 2, height - 12, COLOR.buritiFruit);
  };
  const paintCrates = (brush) => { paintCrate(brush, 0, 0, 48, 24, BLUE); paintCrate(brush, 4, 23, 44, 24); };

  // --- A cisterna ---------------------------------------------------------------------------------------------------------------

  // Cordão de lanterninhas do tamanho de um sapo
  const paintPaperLanterns = (brush) => {
    const { width } = brush;
    for (let x = 0; x < width; x++) {
      const y = 1 + 9 * (1 - ((x / width) * 2 - 1) ** 2); brush.put(x, y, COLOR.extra2);
      if (x % 18 === 9) paintLantern(brush, x, y + 3, PARTY[floor(x / 18) % 5], 4);
    }
  };
  const LILY = { // folha boiando, com a flor aberta
    axis: 12, rows: [
      '............w............',
      '.........w.www.w.........',
      '........wpwwpwwpw........',
      '.......wwppwywppww.......',
      '........ppwwywwpp........',
      '...LLLLLLLppyppLLLLLLL...',
      '.LLLLlllLLLLLLLLlllLLLLL.',
      '...llllllllddllllllllll..',
    ],
  };
  const LILY_COLORS = { w: COLOR.white, p: COLOR.extra7, y: COLOR.nest, L: COLOR.leafLight, l: COLOR.leaf, d: COLOR.leafDark };
  const paintLilyPad = (brush) => brush.stamp(LILY, 12, 8, LILY_COLORS);

  // --- Obstáculos ---------------------------------------------------------------------------------------------------------------------

  const paintPumpkin = (brush) => {
    const { width, height } = brush, middle = width / 2, row = height - 9;
    for (const [shift, half] of [[-6, 6], [6, 6], [0, 6]]) {
      brush.oval(middle + shift, row, half, 8, (distance, across, down) => (
        across * 0.6 - down > 0.55 ? COLOR.nest : distance > 0.72 && across < 0 ? COLOR.moundDark : across - down < -0.7 ? COLOR.mound
          : COLOR.canaryHead
      ));
    }
    brush.limb([[middle, row - 7], [middle + 2, 1]], 3, 2, COLOR.leafLight, COLOR.leaf); inkAround(brush);
  };
  const paintJar = (brush, x, foot, size, tones = TILE) => { // pote de barro
    for (let j = 0; j < size * 1.9; j++) {
      const t = j / (size * 1.9), belly = 0.5 + 0.5 * sin(min(1, (t - 0.24) / 0.7) * PI);
      const half = size * (t < 0.14 ? 0.62 : t < 0.24 ? 0.44 : belly);
      for (let i = -round(half); i <= half; i++) {
        brush.put(
          x + i, foot - size * 1.9 + j,
          t < 0.06 ? tones[0] : abs(t - 0.52) < 0.04 ? CREAM[0] : i > half * 0.35 ? tones[0] : i < -half * 0.45 ? tones[2] : tones[1]
        );
      }
    }
  };
  const paintClayPot = (brush) => { paintJar(brush, brush.width / 2, brush.height - 1, 10); inkAround(brush); };
  const paintPotPile = (brush) => {
    const { width, height } = brush;
    for (const [x, up, size] of [[9, 1, 8], [width - 10, 1, 8], [width / 2, 1, 8], [15, 15, 7], [width - 16, 15, 7]]) {
      paintJar(brush, x, height - up, size, size > 7 ? TILE : [TILE[0], TILE[0], TILE[1]]);
    }
    inkAround(brush);
  };
  const paintCans = (brush) => { // a pirâmide do jogo de latas: a bola passa e derruba tudo
    const { width, height } = brush;
    for (let level = 0; level < 3; level++) for (let n = 0; n < 3 - level; n++) {
      const x = width / 2 - (3 - level) * 6 + n * 12, y = height - 1 - (level + 1) * 12, tones = PARTY[(level * 2 + n) % 5];
      framed(brush, x, y, 12, 13, COLOR.ink, tones[1]); box(brush, x + 1, y + 1, 10, 2, STONE[0]);
      box(brush, x + 1, y + 10, 10, 2, STONE[1]); box(brush, x + 8, y + 3, 2, 7, tones[0]); box(brush, x + 1, y + 3, 1, 7, tones[2]);
      box(brush, x + 3, y + 5, 4, 3, CREAM[0]);
    }
  };
  const paintKeg = (brush) => { paintBarrel(brush, brush.width / 2 - 0.5, 1, brush.width - 2, brush.height - 2); inkAround(brush); };
  // A fileira de baixo da pilha de feno
  const paintHayRow = (brush) => { for (let x = 1; x < brush.width - 40; x += 45) paintBale(brush, x, 3, 43, brush.height - 3); };
  const paintHayBale = (brush) => { paintBale(brush, 1, 4, brush.width - 2, brush.height - 5); inkAround(brush); };

  // --- Mais lugares de pisar -----------------------------------------------------------------------------------------------------------

  const LEDGES = {
    // o aro do pau de sebo, com os prêmios amarrados em fitas
    arraialPremio: (brush, { width }) => {
      for (let x = -2; x < width + 2; x++) for (let k = 0; k < 5; k++) {
        brush.put(x, k, k < 1 ? CREAM[0] : k < 4 ? (wrap(x, 8) < 4 ? RED[1] : CREAM[1]) : COLOR.extra9);
      }
      for (let n = 0; n < 6; n++) {
        const x = 2 + n * 8, long = 10 + (n * 5) % 9;
        for (let k = 5; k < long; k++) brush.put(x + (k % 4 < 2 ? 0 : 1), k, PARTY[n % 5][k % 4 < 2 ? 0 : 1]);
      }
      framed(brush, 4, 13, 9, 8, COLOR.ink, BLUE[1]); box(brush, 8, 14, 1, 6, GOLD[0]); box(brush, 5, 16, 7, 1, GOLD[0]);
      framed(brush, 32, 15, 8, 9, COLOR.ink, RED[1]); box(brush, 35, 16, 2, 7, CREAM[0]);
    },
    arraialCogumelo: (brush, { width }) => {
      for (let k = 6; k < 26; k++) for (let i = -5; i < 6; i++) {
        brush.put(width / 2 + i + sin(k * 0.3), k, i > 2 ? CREAM[0] : i < -2 ? CREAM[2] : CREAM[1]);
      }
      for (let x = -4; x < width + 4; x++) {
        const across = (x - width / 2) / (width / 2 + 4), thick = round(12 * sqrt(max(0, 1 - across * across)));
        for (let k = 0; k < thick; k++) {
          const isDot = hypot(wrap(x, 13) - 6, k - 5) < 2.4, skin = PINK[k < 2 || across > 0.4 ? 0 : across < -0.5 ? 2 : 1];
          brush.put(x, k, k > 1 && k > thick - 3 ? CREAM[1] : k > 1 && isDot ? CREAM[0] : skin);
        }
      }
    },
    arraialCaixa: (brush, { width }) => {
      for (let x = 0; x < width; x++) for (let k = 0; k < 5; k++) {
        brush.put(x, k, k < 1 ? WOOD[0] : k > 3 ? COLOR.extra10 : wrap(x, 21) === 20 ? WOOD[2] : WOOD[1]);
      }
    },
    arraialFeno: (brush, { width }) => { for (let x = 0; x < width - 20; x += 43) paintBale(brush, x, 0, 43, 26); },
    arraialCarroca: (brush, { width }) => {
      for (let x = -4; x < width + 4; x++) for (let k = -2 - ((x * 7) % 5 === 0 ? 1 : 0); k < 22; k++) {
        if (k > -1 || (x * 5 + k) % 3 === 0) {
          brush.put(x, k, k < 1 ? STRAW[0] : (x * 3 + k * 5) % 11 < 4 ? STRAW[0] : (x + k * 2) % 7 < 2 || k > 18 ? STRAW[2] : STRAW[1]);
        }
      }
      for (let x = 0; x < width; x += 14) for (let k = 6; k < 22; k++) { brush.put(x, k, WOOD[1]); brush.put(x + 1, k, WOOD[0]); }
    },
    arraialGalho: (brush, { width }) => {
      brush.limb([[width + 8, 9], [width * 0.6, 4], [-6, 5]], 7, 3, WOOD[0], WOOD[1]);
      for (let x = -2; x < width + 6; x += 9 + brush.randomInt(6)) {
        paintFoliage(brush, x, 6, 11, 6, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark]);
      }
    },
  };

  // --- O forno de barro: o abrigo -------------------------------------------------------------------------------------------
  // Como em todo abrigo, a origem do pincel é o meio da boca, no chão, com as linhas negativas para cima

  const paintDome = (brush) => { // a cúpula de barro, com trincas
    const clay = [COLOR.extra2, COLOR.moundLight, COLOR.mound, COLOR.moundDark];
    for (let y = 0; y <= 100; y++) {
      const half = 78 * sqrt(max(0, 1 - (y / 101) ** 2.3));
      for (let i = -round(half); i <= half; i++) {
        const light = (i / 80) * 0.75 + (y / 100) * 0.85 + (grain(i >> 3, y >> 2) - 0.5) * 0.35, isEdge = half - abs(i) < 1.5 || y > 99;
        brush.put(i, -y, isEdge ? COLOR.ink : clay[light > 1.02 ? 0 : light > 0.62 ? 1 : light > 0.05 ? 2 : 3]);
      }
    }
    for (const [x, y, long] of [[-52, 60, 15], [44, 72, 12], [56, 34, 13], [-20, 90, 9], [-64, 26, 10]]) {
      for (let k = 0, at = x; k < long; k++) {
        at += (k * 7) % 3 - 1; brush.put(at, -y + k, COLOR.moundDark); brush.put(at + 1, -y + k, COLOR.moundLight);
      }
    }
  };
  const paintMouth = (brush, { mouth, tall }) => { // a boca, com o arco de tijolos e a luz de uma vela lá no fundo
    const halfAt = (y, wide, high) => wide * sqrt(max(0, 1 - (y / high) ** 2.6));
    const glow = [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow];
    for (let y = 0; y < tall + 8; y++) {
      const outer = round(halfAt(y, mouth + 8, tall + 8)), inner = y < tall ? round(halfAt(y, mouth, tall)) : -1;
      for (let i = -outer; i <= outer; i++) {
        const turn = Math.atan2(y, i) * 7.2, brick = abs(turn - round(turn)) < 0.1 ? COLOR.extra10 : i > 0 ? TILE[0] : TILE[1];
        const inside = inner - abs(i) < 2 ? COLOR.ink : ramp(i + 99, y, (hypot(i + 12, (y - 16) * 1.2) / 30) * 2.6 + 0.3, glow, 0.6);
        brush.put(i, -y, abs(i) <= inner ? inside : brick);
      }
    }
    for (let i = -mouth + 4; i < mouth - 3; i++) for (let k = 0; k < 3 + sin(i * 0.3) * 1.4; k++) { // cinza fria
      brush.put(i, -k, k < 1 ? STONE[2] : STONE[1]);
    }
    box(brush, -14, -11, 3, 9, COLOR.extra1); // a vela
    for (const [up, color] of [[12, COLOR.lampGlow], [13, COLOR.lampCore], [14, COLOR.lampGlow]]) brush.put(-13, -up, color);
  };
  const paintOven = (brush, size) => {
    for (let k = 0; k < 24; k++) for (let i = -9; i < 10; i++) { // a chaminé
      const isJoint = k % 6 === 5 || (i + (k > 11 ? 4 : 0)) % 8 === 0;
      brush.put(38 + i, -92 - k, k > 20 ? COLOR.extra10 : i > 5 ? TILE[0] : i < -5 || isJoint ? TILE[2] : TILE[1]);
    }
    paintDome(brush); paintMouth(brush, size);
    for (let y = 0; y < 52; y++) for (let i = 0; i < 13; i++) { // a porta de ferro, aberta para o lado
      if (y > 44 && i > 57 - y) continue;
      const isEdge = i < 1 || i > 11 || y < 1 || y > 50, isBar = y === 12 || y === 36;
      brush.put(-56 + i + round(y * 0.08), -y, isEdge ? COLOR.ink : isBar ? STONE[0] : i > 8 ? STONE[1] : STONE[2]);
    }
    for (const [x, y] of [[62, 4], [71, 4], [80, 4], [66, 11], [75, 11], [71, 18]]) { // lenha
      brush.disc(x, -y, 4.4, COLOR.ink); brush.disc(x, -y, 3.4, WOOD[0]); brush.disc(x, -y, 1.6, WOOD[1]);
    }
    brush.limb([[-88, 0], [-70, -78]], 3, 3, WOOD[0], WOOD[2]); // a pá
    brush.oval(-69, -84, 8, 10, (distance, across) => (distance > 0.75 ? WOOD[2] : across > 0.2 ? WOOD[0] : WOOD[1]));
  };

  // Pinguela sobre a saída do canal: esteios fincados na água, escoras e um corrimão de bambu
  const paintFootbridge = (brush) => {
    const { width, height } = brush, deck = 26;
    for (let x = 12; x < width; x += 50) {
      brush.limb([[x, deck], [x - 3, height - 1]], 7, 8, WOOD[0], WOOD[2]); brush.limb([[x, deck], [x, 2]], 4, 4, WOOD[0], WOOD[1]);
      brush.limb([[x + 3, deck + 28], [x + 22, deck + 4]], 3, 3, WOOD[1], WOOD[2]);
      brush.limb([[x - 4, deck + 28], [x - 20, deck + 4]], 3, 3, WOOD[1], WOOD[2]);
    }
    box(brush, 0, deck + 5, width, 5, WOOD[2]); box(brush, 0, deck + 5, width, 1, COLOR.extra10);
    box(brush, 0, 5, width, 3, WOOD[1]); box(brush, 0, 5, width, 1, WOOD[0]);
  };

  // --- Aparência de engenhocas ------------------------------------------------------------------------------------------------

  const SKINS = {
    // lampião pendurado numa corrente, com um halo pontilhado que respira
    arraialLampiao: (frame, item, { lens }) => {
      const x = lens.column(item.x + 10), y = lens.row(item.height);
      const beat = (sin(item.age * 9) + sin(item.age * 23)) / 2, halo = 17 + beat, flame = round(beat);
      for (let j = -17; j <= 17; j++) for (let i = -17; i <= 17; i++) {
        const near = 1 - hypot(i, j) / halo;
        if (near > 0 && near * 12 > BAYER[((y + j) & 3) * 4 + ((x + i) & 3)]) frame.set(x + i, y + j, COLOR.lampFar);
      }
      for (let k = 9; k < 24; k++) frame.set(x + (k % 3 === 0 ? 1 : 0), y - k, COLOR.rock);
      frame.rect(x - 2, y - 10, 5, 2, COLOR.ink); frame.rect(x - 5, y - 8, 11, 3, COLOR.ink); frame.rect(x - 3, y - 7, 7, 1, COLOR.rock);
      frame.rect(x - 5, y - 5, 11, 12, COLOR.ink); frame.rect(x - 4, y - 5, 9, 11, COLOR.lampNear);
      frame.rect(x - 3, y - 4, 7, 9, COLOR.lampGlow); frame.rect(x - 1, y - 3 - flame, 3, 7 + flame, COLOR.lampCore);
      frame.rect(x - 6, y + 6, 13, 2, COLOR.ink); frame.rect(x - 5, y + 6, 11, 1, COLOR.rock);
    },
    // balde do poço: a corda sobe até o sarilho
    arraialBalde: (frame, item, { lens }) => {
      const left = lens.column(item.x), top = lens.row(item.height), middle = left + (item.width >> 1);
      for (let row = lens.row(46); row < top - 24; row++) frame.set(middle, row, row % 3 ? COLOR.extra2 : COLOR.extra3);
      for (const side of [-1, 1]) for (let k = 0; k < 20; k++) frame.set(middle + side * round((k / 20) * 17), top - 24 + k, COLOR.rock);
      for (let i = 0; i < item.width; i++) for (let k = -4; k < 12; k++) {
        const inset = k > 0 ? k >> 2 : 0, end = min(i, item.width - 1 - i) - inset;
        if (end < 0 || (k < 0 && i > 2 && i < item.width - 3)) continue;
        const stave = i % 7 === 0 ? COLOR.logDark : i > item.width - 9 ? COLOR.logLight : COLOR.log;
        frame.set(left + i, top + k, end === 0 || k === 11 ? COLOR.ink : k === 2 || k === 8 ? COLOR.rock : stave);
      }
    },
  };

  const MADE = { // nome: [largura, altura, pintar, semente]
    arraialPipa: [54, 52, paintTun, 1], arraialPipas: [52, 48, paintCasks, 2], arraialDespensa: [74, 60, paintPantry, 31],
    arraialSacos: [52, 32, paintSacks, 4], arraialVarao: [72, 34, paintRack, 5],
    arraialEstoqueA: [84, 54, paintStock, 61], arraialEstoqueB: [84, 62, paintStock, 64], arraialPolvora: [29, 35, paintPowderKeg, 7],
    arraialJanelao: [44, 34, paintTallWindow, 8], arraialCartaz: [44, 42, paintPoster, 9],
    arraialPilha: [52, 47, paintCrates, 10], arraialLanterninhas: [126, 24, paintPaperLanterns, 11],
    arraialNenufar: [25, 8, paintLilyPad, 12], arraialPinguela: [230, 128, paintFootbridge, 21],
    arraialAbobora: [27, 20, paintPumpkin, 13], arraialPote: [23, 22, paintClayPot, 14], arraialPotes: [40, 32, paintPotPile, 15],
    arraialLatas: [37, 37, paintCans, 16], arraialBarril: [28, 35, paintKeg, 17], arraialFardo: [42, 29, paintHayBale, 18],
    arraialFardos: [94, 32, paintHayRow, 22],
  };
  addSprites(Object.fromEntries(Object.entries(MADE).map(
    ([name, [width, height, paint, seed]]) => [name, drawing(width, height, paint, seed)]
  )));

  return {
    ledges: LEDGES, skins: SKINS, shelter: paintOven, sizeOf: (name) => MADE[name],
    obstacles: {
      small: ['arraialAbobora', 'arraialPote'], large: ['arraialBarril', 'arraialFardo'],
      mound: [{ sprite: 'arraialLatas', breakable: true }, { sprite: 'arraialPotes', breakable: true }],
    },
  };
})();
