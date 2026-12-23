/* =====================================================================================================
   BIOMA DA VEREDA ALAGADA: o campo debaixo d'água na cheia, do sol dourado ao primeiro escuro
   A água é o céu de ponta-cabeça até a linha da tona; dali para baixo o mundo é outro, frio e violeta.
   ===================================================================================================== */

const BIOMA_VEREDA = (() => {
  // --- Paleta ------------------------------------------------------------------------------------------
  // Três horas contam nesta fase: a tarde dourada da largada, o entardecer e o começo da noite, no abrigo
  const tone = (day, dusk, night) => [day, dusk, night, day];
  const TONES = {
    sky0: tone('#4a78b4', '#3d2c72', '#0e1238'), sky1: tone('#7ea0c8', '#6f3d8e', '#1c1e54'), sky2: tone('#bcb6cc', '#b04e90', '#362a6c'),
    sky3: tone('#f2bfa4', '#e8677c', '#5c3a7c'), sky4: tone('#ffce84', '#fd9862', '#94528a'), sky5: tone('#fff0b2', '#ffd27c', '#cc808e'),
    farLight: tone('#d6b8c0', '#d47a90', '#54407c'), far: tone('#b49cba', '#aa5a8c', '#3e3370'),
    farDark: tone('#9486ac', '#7e4684', '#2c285e'),
    haze: tone('#f6d8b4', '#f7a07c', '#7c4e86'), mist: tone('#e2c4b0', '#e27e7e', '#5e4280'),
    hillLight: tone('#bcb67c', '#c26c78', '#43397a'), hill: tone('#8c9a6c', '#8c4970', '#2e2c66'),
    hillDark: tone('#688066', '#633868', '#201f54'),
    treeLight: tone('#c2ba58', '#c87a58', '#3c4478'), tree: tone('#748c50', '#723e58', '#262e62'),
    treeDark: tone('#466450', '#472a52', '#171c48'),
    fieldLight: tone('#f4dc8c', '#f7ac6c', '#5c5a88'), field: tone('#c8b468', '#c47860', '#40447a'),
    fieldDark: tone('#8f8a54', '#84505c', '#2a305e'),
    grassLight: tone('#d6e06a', '#ecba5e', '#4e8c84'), grass: tone('#86ac4c', '#988a4e', '#326a72'),
    grassDark: tone('#4a7a4a', '#575a50', '#22485e'),
    soilLight: tone('#b07e5c', '#a4665a', '#46406c'), soil: tone('#7e5648', '#744854', '#322e5a'),
    soilDark: tone('#573c42', '#4f324c', '#24224a'),
    soilDeep: tone('#3c2b3a', '#362442', '#191938'), burrow: tone('#291e32', '#241836', '#0f102a'),
    rockLight: tone('#dcd0bc', '#e0a694', '#7480ac'), rock: tone('#9c9494', '#93708a', '#4c5686'),
    rockDark: tone('#64607a', '#59456e', '#303a66'),
    leafLight: tone('#c6ec7a', '#d2e274', '#7ed2a6'), leaf: tone('#5ab262', '#72a65a', '#368c82'),
    leafDark: tone('#2c7258', '#3a685e', '#1c5060'),
    logLight: tone('#e2b68c', '#e8a074', '#74739e'), log: tone('#9e7056', '#9a5a5c', '#484878'),
    logDark: tone('#5e424a', '#573552', '#2a2c56'),
    poolShine: tone('#fff4bc', '#ffd68c', '#a9a2cc'), poolLight: tone('#b8ccb0', '#ea8a90', '#6070b4'),
    poolMid: tone('#5a86a4', '#67509e', '#323f86'), poolDark: tone('#2f5c88', '#37408a', '#1a2660'),
    // aqui o que brilha é verde a qualquer hora
    glow: tone('#4cc88c', '#5fe39c', '#7dffa0'), glowCore: tone('#e6ffc8', '#eaffd0', '#e8ffd2'),
    // debaixo d'água, da tona ao fundo; depois as sombras do mato submerso, a de longe e a de perto
    extra1: tone('#c0b49c', '#cc7890', '#5c62a8'), extra2: tone('#86949c', '#91579a', '#414c94'),
    extra3: tone('#5a7894', '#654a96', '#303c80'),
    extra4: tone('#416488', '#474490', '#25316e'), extra5: tone('#305076', '#35397c', '#1b265c'),
    extra6: tone('#243c60', '#272c64', '#141c4a'),
    extra7: tone('#4c7088', '#573f86', '#293474'), extra8: tone('#2a4668', '#2d3170', '#172152'),
    // couro de jacaré e de cágado: luz, meio, sombra e barriga
    extra9: tone('#b4c46c', '#c8b45c', '#5e9a8e'), extra10: tone('#6e8e4e', '#7e7a48', '#3a7072'),
    extra11: tone('#3f5e44', '#4c4a48', '#22485c'), extra12: tone('#f2e2aa', '#f8cc92', '#aabccc'),
    // areia e barro do leito
    extra13: tone('#ecd8a8', '#f0be9c', '#8088b0'), extra14: tone('#c0a67e', '#c08a84', '#5a608e'),
    extra15: tone('#8a7462', '#85586e', '#3c4070'), extra16: tone('#584c50', '#54385a', '#262a54'),
  };

  // --- Reflexo -----------------------------------------------------------------------------------------

  const SWAY = [0, 0, 1, 1, 0, 0, -1, -1]; // quanto o reflexo balança para o lado, linha a linha
  // Que cor cada coisa ganha de ponta-cabeça na água
  const REFLECTED = new Map([
    [COLOR.farLight, COLOR.haze], [COLOR.far, COLOR.mist], [COLOR.hillLight, COLOR.mist], [COLOR.hill, COLOR.mist],
    [COLOR.hillDark, COLOR.hillLight],
    [COLOR.treeLight, COLOR.mist], [COLOR.tree, COLOR.hillLight], [COLOR.treeDark, COLOR.hill], [COLOR.logLight, COLOR.mist],
    [COLOR.log, COLOR.hillLight],
    [COLOR.logDark, COLOR.hill], [COLOR.fieldLight, COLOR.haze], [COLOR.field, COLOR.mist], [COLOR.fieldDark, COLOR.hillLight],
    [COLOR.lampGlow, COLOR.lampGlow],
    [COLOR.white, COLOR.haze],
  ]);

  // Vira para baixo o que está pintado acima da linha "shore", de "from" a "to", até "depth" linhas, com "squash" linhas do original em
  // cada uma. A cada cinco linhas uma falha, que é a marola passando
  const paintReflection = (brush, from, to, shore, depth, squash = 1) => {
    for (let row = 1; row <= depth; row++) {
      const sway = row > 3 ? SWAY[(row + from) & 7] : 0, broken = row > 6 && row % 5 === 3;
      for (let x = from; x <= to; x++) {
        const color = REFLECTED.get(brush.get(x + sway, shore - Math.round(row * squash)));
        if (color && !(broken && Math.sin(x * 0.5 + row) > -0.3)) brush.put(x, shore + row, color);
      }
    }
  };

  // --- Morros ao longe -----------------------------------------------------------------------------------

  // Uma serra baixa: a encosta virada para a direita pega a luz, e o pé se perde na névoa
  const paintRange = (brush, crest, tones, haze) => {
    for (let x = 0; x < brush.width; x++) {
      const top = Math.round(brush.rowAt(crest[x])), rise = crest[wrap(x + 4, brush.width)] - crest[wrap(x - 4, brush.width)];
      for (let y = top; y < brush.height; y++) brush.put(x, y, ramp(x, y, (y - top) / haze - rise * 0.13 + 0.25, tones, 0.8));
    }
  };
  const paintSerra = (brush) => {
    const { width } = brush;
    const bump = (center, half, tall) => (x) => {
      const away = Math.abs(wrap(x - center + width / 2, width) - width / 2) / half;
      return away < 1 ? tall * smoothstep((1 - away) * 2.4) : 0;
    };
    const table = bump(620, 96, 22), dome = bump(208, 70, 15);
    paintRange(
      brush, waves(width, [2, 7, 0.1], [5, 4, 0.35], [11, 1.6, 0.7]).map((wave, x) => 92 + wave + table(x)),
      [COLOR.farLight, COLOR.haze, COLOR.haze], 26,
    );
    paintRange(
      brush, waves(width, [3, 6, 0.55], [7, 3.4, 0.2], [17, 1.1, 0.4]).map((wave, x) => 78 + wave + dome(x)),
      [COLOR.far, COLOR.farLight, COLOR.haze], 15,
    );
  };

  // --- A outra margem e o espelho d'água -------------------------------------------------------------------

  const FAR_SHORE = 62; // altura da margem de lá acima da linha do chão
  const MIRROR = [COLOR.sky5, COLOR.sky5, COLOR.sky4, COLOR.sky4, COLOR.sky3, COLOR.sky3, COLOR.sky2, COLOR.sky2, COLOR.sky2, COLOR.sky1];

  // Mata baixa e buritis miúdos, em manchas, com clareiras entre elas
  const paintFarWoods = (brush, shore) => {
    const { width } = brush, crowd = waves(width, [4, 1, 0.1], [9, 0.8, 0.5], [2, 0.6, 0.8]);
    for (let x = 0; x < width; x += 4) if (crowd[x] > -0.9) {
      paintFoliage(brush, x, shore - 3 - crowd[x] * 1.6, 6, 3.4 + crowd[x], [COLOR.mist, COLOR.hillLight, COLOR.hill], { tuft: 1.3 });
    }
    for (let x = 5; x < width; x += 9 + brush.randomInt(22)) {
      if (crowd[x] < -0.4) continue;
      const isTall = brush.chance(0.4);
      paintPalm(
        brush, isTall ? 'palmS' : 'palmXS', x, shore - 2, (isTall ? 12 : 8) + brush.randomInt(8),
        [COLOR.hillLight, COLOR.hill, COLOR.hillDark, COLOR.hill],
      );
    }
    for (let x = 0; x < width; x += 3) if (crowd[x] > -0.2) {
      paintFoliage(brush, x, shore - 1, 4, 2.6 + crowd[x] * 0.7, [COLOR.hillLight, COLOR.hill, COLOR.hillDark], { tuft: 1.1 });
    }
    brush.line(0, width - 1, shore, COLOR.hillDark);
  };

  // O céu de ponta-cabeça: perto da margem devolve o horizonte; perto de nós, o alto. As marolas crescem com a perspectiva
  const paintMirror = (brush, shore) => {
    const { width, height } = brush, { sin } = Math, turn = Math.PI * 2;
    for (let row = shore + 1; row < height; row++) {
      const near = row - shore, cycles = Math.max(3, Math.round(width / (9 + near * 1.15))), slow = Math.round(cycles * 0.43);
      const lean = brush.random() * turn, other = brush.random() * turn, depth = 0.3 + 9 * (near / 100) ** 0.72;
      for (let x = 0; x < width; x++) {
        const swell = sin((x * cycles * turn) / width + lean) + 0.7 * sin((x * slow * turn) / width + other);
        brush.put(x, row, ramp(x, row, depth + (swell > 1.15 ? -1.5 : swell < -1.2 ? 0.9 : 0), MIRROR, 0.5));
      }
    }
  };

  const paintFarShore = (brush) => {
    const shore = brush.rowAt(FAR_SHORE);
    paintMirror(brush, shore);
    paintFarWoods(brush, shore);
    paintReflection(brush, 0, brush.width - 1, shore, 15);
  };

  // A cada quadro: o facho do sol na água, estreito lá longe e largo perto de nós, feito de riscos que piscam
  const sunlight = (frame, { view, rowAt, skyline, phase, time }) => {
    const { height, x } = placeLight(LIGHTS[0], view, skyline, phase), first = rowAt(FAR_SHORE) + 2, bright = clamp(height * 4 + 1.1, 0, 1);
    if (bright <= 0) return;
    for (let i = 0; i < 110; i++) {
      const beat = time * (1.1 + (i % 5) * 0.16) + i * 0.618, rng = createRng(i * 97 + Math.floor(beat) * 13);
      const near = Math.floor(rng() ** 1.4 * 92), row = first + near, half = 3 + near * 0.42;
      if (row >= frame.height || beat % 1 > 0.35 + bright * 0.55) continue;
      const aside = (rng() + rng() - 1) * half, length = 2 + Math.floor(rng() * (2 + near * 0.16));
      const color = Math.abs(aside) < half * 0.4 ? COLOR.sunCore : near < 34 ? COLOR.sun : COLOR.sky5;
      for (let k = 0; k < length; k++) frame.set(Math.round(x + aside - length / 2 + k), row, color);
    }
  };

  // Fio de luz, falhado, onde uma coisa toca a água
  const paintWaterline = (brush, from, to, row) => {
    for (let x = from; x <= to; x++) if (Math.sin(x * 0.7) + Math.sin(x * 0.23 + 2) > -0.7) brush.put(x, row, COLOR.sky5);
  };

  // --- Palafitas e ilhotas do meio da lagoa -----------------------------------------------------------------

  // Casinha de longe, em cima de estacas, com a janela acesa
  const paintTinyHouse = (brush, x, shore, wide, tall) => {
    const floor = shore - 7;
    for (let i = 1; i < wide; i += Math.floor((wide - 3) / 3)) for (let k = 0; k < 7; k++) brush.put(x + i, shore - k, COLOR.treeDark);
    brush.line(x - 2, x + wide + 1, floor, COLOR.logDark);
    for (let i = 0; i < wide; i++) for (let k = 1; k <= tall; k++) {
      brush.put(x + i, floor - k, i > wide - 4 ? COLOR.log : (i + k) % 5 ? COLOR.tree : COLOR.treeDark);
    }
    for (let k = 0; k < 8; k++) for (let i = -3 + k; i < wide + 3 - k * 0.5; i++) {
      brush.put(x + i, floor - tall - k, i > wide - k * 0.5 - 2 ? COLOR.fieldLight : k < 1 ? COLOR.fieldDark : COLOR.field);
    }
    const pane = Math.floor(wide * 0.45);
    for (let i = 0; i < 3; i++) for (let k = 0; k < 4; k++) brush.put(x + pane + i, floor - 3 - k, COLOR.lampGlow);
  };

  // Ilhota de capim: um lombo baixo com moitas e uns buritis, e o fio de luz onde ela encosta na água
  const paintIslet = (brush, x, shore, half, palms) => {
    for (const [shift, trunk, size] of palms) {
      paintPalm(brush, size, x + shift, shore - 3, trunk, [COLOR.treeLight, COLOR.tree, COLOR.treeDark, COLOR.fieldDark]);
    }
    for (let i = -half * 0.72; i <= half * 0.72; i += 6) {
      const middle = 1 - Math.abs(i / half) ** 2;
      paintFoliage(
        brush, x + i, shore - 3 - middle * 2, 7, 2 + middle * 3 + brush.random() * 1.6, [COLOR.treeLight, COLOR.tree, COLOR.treeDark],
        { tuft: 1.5 },
      );
    }
    for (let i = -half; i <= half; i++) {
      const rise = Math.round(3.2 * Math.sqrt(1 - (i / half) ** 2) + brush.random() * 1.2);
      for (let k = 0; k <= rise; k++) brush.put(x + i, shore - k, k === rise ? COLOR.treeLight : k > 0 ? COLOR.tree : COLOR.treeDark);
    }
    paintWaterline(brush, x - half - 5, x + half + 5, shore + 1);
  };

  const LAGOON_SHORE = 44;
  const paintLagoon = (brush) => {
    const shore = brush.rowAt(LAGOON_SHORE);
    paintIslet(brush, 96, shore, 40, [[-20, 22, 'palmM'], [4, 30, 'palmL'], [22, 17, 'palmS']]);
    paintIslet(brush, 540, shore, 58, [[-40, 18, 'palmS'], [-14, 34, 'palmL'], [10, 25, 'palmM'], [36, 20, 'palmM']]);
    paintIslet(brush, 920, shore, 26, [[2, 38, 'palmL']]);
    paintIslet(brush, 1288, shore, 72, [[-52, 16, 'palmS'], [-30, 24, 'palmM'], [-4, 20, 'palmM'], [24, 33, 'palmL'], [50, 18, 'palmS']]);
    paintIslet(brush, 1640, shore, 30, [[-12, 14, 'palmS'], [8, 22, 'palmM']]);
    paintIslet(brush, 1968, shore, 46, [[-24, 30, 'palmL'], [-2, 40, 'palmL'], [22, 24, 'palmM']]);
    const huts = [
      [214, 22, 9], [250, 28, 11], [300, 20, 9], [706, 30, 12], [1064, 20, 9], [1096, 26, 10], [1420, 24, 10], [1476, 22, 9],
      [1506, 32, 12], [1548, 20, 8], [1790, 26, 11],
    ];
    for (const [x, wide, tall] of huts) paintTinyHouse(brush, x, shore + 1, wide, tall);
    for (const [x, wide] of [[232, 34], [1080, 20], [1440, 116], [1816, 44]]) { // passarelas
      for (let i = 0; i < wide; i++) {
        brush.put(x + i, shore - 6, COLOR.logDark);
        if (i % 9 === 4) for (let k = 0; k < 6; k++) brush.put(x + i, shore - k, COLOR.treeDark);
      }
    }
    const mirrored = [
      [40, 152], [208, 326], [468, 612], [700, 742], [884, 956], [1060, 1128], [1206, 1370], [1416, 1574], [1604, 1676], [1786, 1864],
      [1914, 2022],
    ];
    for (const [from, to] of mirrored) paintReflection(brush, from, to, shore + 1, 26);
  };

  // --- Buritizal: os buritis de perto ----------------------------------------------------------------------

  const GROVE_SHORE = 25;
  const LEAF = [COLOR.treeLight, COLOR.tree, COLOR.treeDark], BARK = [COLOR.fieldDark, COLOR.treeDark];

  // Um grupo de buritis com moita no pé e reflexo. Cada um é [distância até "x", tronco, raio da copa]
  const paintStand = (brush, x, shore, palms) => {
    for (const [shift, trunk, reach] of palms) DESENHOS_VEREDA.paintBuriti(brush, x + shift, shore, trunk, reach, LEAF, BARK);
    const from = Math.min(...palms.map(([shift]) => shift)) - 16, to = Math.max(...palms.map(([shift]) => shift)) + 18;
    for (let i = from; i <= to; i += 7) paintFoliage(brush, x + i, shore - 3, 8, 4 + brush.random() * 4, LEAF, { tuft: 1.8 });
    for (let i = from - 4; i <= to + 4; i++) for (let k = 0; k < 2 + Math.sin(i * 0.4) + (i > from && i < to ? 1 : 0); k++) {
      brush.put(x + i, shore - k, k ? COLOR.tree : COLOR.treeDark);
    }
    return [x + from - 14, x + to + 14];
  };

  // Capelinha que a cheia alcançou: a água bate no meio da porta, e ficou uma vela acesa no óculo. "x" é o meio da fachada
  const CROSS_TOP = { axis: 2, rows: ['..d..', '..d..', 'ddddd', '..d..', '..d..', '..d..'] };
  const paintChapel = (brush, x, shore) => {
    const half = 22, eaves = 30, ridge = 52, nave = 40;
    for (let i = -half - nave; i < -half; i++) { // a nave, que se estende para trás
      const top = Math.min(38, 38 - (-half - nave + 6 - i) * 2);
      for (let k = 0; k < top; k++) {
        const roof = (i + k * 2) % 6 ? COLOR.tree : COLOR.treeDark, wall = k === 22 ? COLOR.treeDark : COLOR.treeLight;
        brush.put(x + i, shore - k, k > 22 ? roof : wall);
      }
    }
    for (let i = -half; i <= half; i++) {
      const top = Math.round(ridge - (Math.abs(i) / half) * (ridge - eaves)), stain = 9 + Math.sin(i * 0.9) * 1.5;
      const wall = i > half - 3 ? COLOR.field : COLOR.fieldDark, cornice = i > 0 ? COLOR.fieldLight : COLOR.treeLight;
      for (let k = 0; k <= top; k++) brush.put(x + i, shore - k, k > top - 3 ? cornice : k < stain ? COLOR.treeLight : wall);
    }
    for (let k = 0; k < 19; k++) for (let i = -5; i <= 5; i++) if (Math.abs(i) < 19 - k) { // porta em arco, com a folha entreaberta
      brush.put(x + i, shore - k, i > 1 ? COLOR.treeDark : i === 1 ? COLOR.lampGlow : COLOR.tree);
    }
    brush.disc(x, shore - 32, 4.2, COLOR.treeDark); brush.disc(x, shore - 32, 2.8, COLOR.lampGlow);
    brush.stamp(CROSS_TOP, x, shore - ridge - 1, { d: COLOR.treeDark });
    return [x - half - nave - 6, x + half + 5];
  };

  // Buriti morto, sem copa: nos ocos dele moram as araras
  const MACAW = { axis: 1, rows: ['.bb', '.by', '.by', '.b.', '.b.', 'b..', 'b..'] }; // azul em cima e amarela embaixo
  const paintDeadPalm = (brush, x, shore, tall) => {
    for (let k = 0; k < tall; k++) {
      const half = 3.4 - (k / tall) * 0.9 - (k > tall - 5 ? brush.random() * 2 : 0), column = x + Math.sin(k / 26) * 2;
      for (let i = -half; i <= half; i++) {
        brush.put(column + i, shore - k, i > half - 1.6 ? COLOR.fieldDark : k % 6 ? COLOR.tree : COLOR.treeDark);
      }
    }
    for (const down of [12, 27]) brush.oval(x + 1, shore - tall + down, 1.8, 3, COLOR.ink);
    brush.line(x + 2, x + 10, shore - tall + 9, COLOR.treeDark); // o toco de folha em que uma delas pousou
    for (const [aside, high] of [[4, tall - 24], [0, tall - 2], [9, tall - 11]]) {
      brush.stamp(MACAW, x + aside, shore - high, { b: COLOR.hatWool, y: COLOR.hatGold });
    }
    for (let i = -9; i <= 9; i += 6) paintFoliage(brush, x + i, shore - 2, 6, 3, LEAF, { tuft: 1.6 });
    return [x - 20, x + 22];
  };

  // Cerca que entra na água, com um biguá secando as asas num dos mourões
  const CORMORANT = {
    axis: 8,
    rows: [
      '........#####', '........##...', '........#....', '........##...', '.##.....##...', '.####..###..#', '######.######',
      '#############', '##.#######.##', '#...#####...#', '.....####....', '......##.....',
    ],
  };
  const paintFence = (brush, from, count, shore) => {
    const posts = Array.from({ length: count }, (_, n) => ({ x: from + n * 15, tall: Math.round(17 - n * 1.3 + brush.jitter(1.6)) }));
    posts.forEach(({ x, tall }, n) => {
      brush.limb([[x + 1, shore], [x + 1 + brush.jitter(1.6), shore - tall]], 3, 3, COLOR.fieldDark, COLOR.treeDark);
      const next = posts[n + 1];
      if (next) for (const share of [0.8, 0.45]) for (let i = 0; i < 15; i++) { // dois fios frouxos
        brush.put(x + i, shore - lerp(tall, next.tall, i / 15) * share + Math.sin((i / 15) * Math.PI) * 2, COLOR.treeDark);
      }
    });
    brush.stamp(CORMORANT, posts[2].x + 1, shore - posts[2].tall - 1, { '#': COLOR.ink });
    return [from - 4, from + count * 15];
  };

  // Pinguela em arco, de uma ilhota a outra, com um lampião no meio
  const paintFootbridge = (brush, from, wide, shore) => {
    const deckAt = (i) => shore - 9 - Math.round(Math.sin((i / wide) * Math.PI) * 9);
    for (let i = 6; i < wide; i += 18) {
      brush.limb([[from + i, shore], [from + i, deckAt(i)]], 2, 2, COLOR.tree, COLOR.treeDark);
      brush.limb([[from + i, deckAt(i)], [from + i, deckAt(i) - 11]], 1, 1, COLOR.treeDark);
    }
    for (let i = 0; i <= wide; i++) {
      const plank = i % 4 ? COLOR.fieldLight : COLOR.fieldDark, row = deckAt(i);
      for (const [down, color] of [[-9, COLOR.tree], [0, plank], [1, COLOR.treeDark], [2, COLOR.treeDark]]) {
        brush.put(from + i, row + down, color);
      }
    }
    const x = from + (wide >> 1), row = deckAt(wide >> 1);
    brush.limb([[x, row], [x, row - 20], [x + 5, row - 21]], 2, 1, COLOR.treeDark);
    for (let k = 0; k < 4; k++) brush.line(x + 4, x + 6, row - 19 + k, COLOR.lampGlow);
    return [from - 2, from + wide + 2];
  };

  // Um lugar atrás do outro, sem repetir: a camada é quase do tamanho do que se atravessa
  const paintGrove = (brush) => {
    const shore = brush.rowAt(GROVE_SHORE);
    const places = [
      paintStand(brush, 70, shore, [[-26, 52, 21], [6, 74, 25], [30, 44, 19]]),
      paintStand(brush, 420, shore, [[-10, 62, 24], [20, 46, 20]]),
      paintDeadPalm(brush, 640, shore, 58),
      paintStand(brush, 846, shore, [[-34, 46, 19], [-6, 80, 26], [24, 60, 22], [50, 40, 17]]),
      paintStand(brush, 1190, shore, [[-44, 40, 18], [-20, 58, 22], [2, 86, 27], [30, 66, 23], [56, 48, 20], [78, 36, 16]]),
      paintStand(brush, 1500, shore, [[-8, 38, 18], [10, 60, 22]]), paintChapel(brush, 1602, shore),
      paintFence(brush, 1712, 8, shore), paintStand(brush, 1960, shore, [[0, 72, 25]]),
      paintStand(brush, 2150, shore, [[-14, 44, 19], [10, 58, 22]]), paintFootbridge(brush, 2178, 112, shore),
      paintStand(brush, 2312, shore, [[-8, 66, 24], [22, 40, 18]]), paintDeadPalm(brush, 2468, shore, 40),
    ];
    for (const [from, to] of places) {
      paintReflection(brush, from, to, shore, 70, 1.6);
      paintWaterline(brush, from + 5, to - 5, shore + 1);
    }
  };

  // Aguapés que a cheia arrastou: passam devagar, com o céu entre eles
  const drift = (frame, { rowAt, scroll, time }) => {
    for (let i = 0; i < 9; i++) {
      const x = wrap(i * 173 + 60 - time * (5 + (i % 3) * 2) - scroll, 1560) - 60;
      const row = rowAt(20 - (i * 7) % 17) + Math.round(Math.sin(time * 1.3 + i) * 0.7), wide = 13 + (i * 5) % 12;
      for (let k = 0; k < wide; k++) {
        const tall = 1 + Math.round(Math.sin((k / (wide - 1)) * Math.PI) * 2 + ((k * 7 + i) % 3) * 0.8);
        for (let j = 0; j < tall; j++) frame.set(Math.round(x) + k, row - j, j === tall - 1 ? COLOR.treeLight : COLOR.tree);
        frame.set(Math.round(x) + k, row + 1, COLOR.treeDark);
      }
      if (i % 2) for (const [dx, dy] of [[0, 0], ...CROSS]) {
        frame.set(Math.round(x) + 5 + dx, row - 5 + dy, dx || dy ? COLOR.bloom : COLOR.white);
      }
    }
  };

  // --- Taboal: o que está logo atrás do caminho ------------------------------------------------------------------

  const REED_SHORE = 6;
  // Vitória-régia vista de quem está na altura da água: uma elipse baixa com a borda virada para cima
  const paintGreatLeaf = (brush, x, y, half) => {
    const flat = Math.max(2, half * 0.2);
    brush.oval(x, y + 1, half + 1, flat + 1, COLOR.treeDark);
    brush.oval(
      x, y, half, flat,
      (distance, across, down) => (
        distance > 0.74 ? (down > 0 ? COLOR.tree : COLOR.treeLight) : Math.abs(Math.sin(Math.atan2(down, across) * 6)) < 0.2 ? COLOR.tree
          : COLOR.fieldDark
      ),
    );
  };
  const paintReeds = (brush, x, foot, count, tall) => {
    for (let i = 0; i < count; i++) {
      const shift = brush.jitter(count * 3.4), height = tall * (0.6 + brush.random() * 0.5), lean = shift * 0.25 + brush.jitter(5);
      const isLit = brush.chance(0.3);
      brush.limb(
        [[x + shift, foot], [x + shift + lean * 0.4, foot - height * 0.6], [x + shift + lean, foot - height]], 2, 1,
        isLit ? COLOR.tree : COLOR.treeDark, COLOR.treeDark,
      );
      if (i % 4 === 0) {
        brush.limb(
          [[x + shift + lean * 0.7, foot - height * 0.78], [x + shift + lean * 0.9, foot - height * 0.96]], 3, 3, COLOR.log, COLOR.logDark,
        );
      }
    }
  };
  const paintReedBed = (brush) => {
    const foot = brush.rowAt(REED_SHORE);
    const clumps = [[60, 14, 34], [104, 8, 24], [388, 18, 40], [440, 10, 27], [700, 12, 32], [930, 20, 42], [986, 9, 26], [1120, 7, 22]];
    for (const [x, count, tall] of clumps) {
      paintReeds(brush, x, foot + 6, count, tall);
      paintReflection(brush, x - count * 3, x + count * 3, foot + 6, 16);
    }
    const pads = [[180, 2, 20], [226, 7, 15], [268, 0, 13], [540, 3, 22], [586, 8, 16], [800, 1, 17], [842, 6, 22], [1050, 4, 18]];
    for (const [x, down, half] of pads) paintGreatLeaf(brush, x, foot + down, half);
    for (const [x, down] of [[204, 2], [562, 4], [823, 1], [1064, 2]]) { // a flor: branca na primeira noite, cor-de-rosa na segunda
      for (let k = -2; k <= 2; k++) {
        brush.limb([[x, foot + down], [x + k * 2.4, foot + down - 7 + Math.abs(k)]], 2, 1, COLOR.white, COLOR.bloom);
      }
      brush.put(x, foot + down - 2, COLOR.bloomCore);
    }
  };

  // --- Terra, pedra, leito e madeira --------------------------------------------------------------------------------

  // As últimas linhas de um material se repetem até o fundo do mapa: por isso ele termina num escuro liso
  const fadeOut = (brush, tone, tall = 60) => {
    const first = brush.height - tall;
    for (let k = 0; k < tall; k++) for (let x = 0; x < brush.width; x++) {
      const dots = BAYER[((first + k) & 3) * 4 + (x & 3)] + 1;
      if (k * 17 > (tall - 8) * dots) brush.put(x, first + k, tone);
    }
  };

  // Turfa: terra preta de vereda, encharcada, com veios de barro cinza e muita raiz fina de buriti
  const paintPeat = (brush) => {
    const { width } = brush, shallow = waves(width, [5, 3, 0.1], [14, 1.8, 0.4], [37, 1]);
    const deep = waves(width, [3, 8, 0.6], [7, 4, 0.2], [23, 1.6]);
    paintStrata(brush, shallow, deep);
    for (const [depth, thick] of [[46, 3], [84, 4], [150, 5]]) for (let x = 0; x < width; x++) {
      const y = GROUND_LINE + depth + deep[x] * 0.7 + shallow[x];
      const fat = thick * (0.5 + 0.5 * Math.sin((x / width) * Math.PI * 2 * 9 + depth));
      for (let k = 0; k < fat; k++) brush.put(x, y + k, k < 1 ? COLOR.extra15 : COLOR.extra16);
    }
    paintClods(brush);
    for (let x = 12; x < width; x += 16 + brush.randomInt(34)) {
      paintRoot(brush, { x, depth: 5, length: 18 + brush.randomInt(60), width: 1 + brush.randomInt(3) });
    }
    for (const x of [140, 420, 690, 980]) for (let k = -3; k <= 3; k++) {
      paintRoot(brush, { x: x + k * 3, depth: 6, length: 80 + brush.randomInt(70), width: 3, lean: k * 0.3 });
    }
    paintTurf(brush);
    for (let x = 9; x < width; x += 24 + brush.randomInt(60)) {
      brush.put(x, GROUND_LINE - 3, COLOR.white); brush.put(x + 1, GROUND_LINE - 3, COLOR.white);
      brush.put(x, GROUND_LINE - 2, COLOR.bloomCore);
    }
    fadeOut(brush, COLOR.burrow);
  };

  // Leito: areia penteada pela correnteza, com conchas e seixos, por cima de barro cinza
  const paintBed = (brush) => {
    const { width, height } = brush, comb = waves(width, [31, 1.2, 0.1], [47, 0.8, 0.5]), dune = waves(width, [4, 4, 0.3], [9, 2.4, 0.1]);
    const sand = [COLOR.extra13, COLOR.extra14, COLOR.extra15, COLOR.extra16, COLOR.soilDark, COLOR.soilDeep, COLOR.burrow];
    for (let x = 0; x < width; x++) for (let y = GROUND_LINE; y < height; y++) {
      const depth = y - GROUND_LINE, isComb = depth > 3 && depth < 20 && wrap(depth + comb[x] * 1.5, 5) < 1;
      brush.put(x, y, ramp(x, y, depth < 2 ? 0.2 : 1 + (depth + dune[x]) / 26 + (isComb ? 0.8 : 0), sand, 0.35));
    }
    for (let i = 0; i < 150; i++) {
      paintLump(
        brush, brush.randomInt(width), GROUND_LINE + 5 + brush.randomInt(76), 1 + brush.randomInt(5), 1 + brush.randomInt(3),
        [COLOR.rockLight, COLOR.rock, COLOR.rockDark],
      );
    }
    // cascalho
    for (let x = 0; x < width; x += 5 + brush.randomInt(9)) {
      paintLump(
        brush, x, GROUND_LINE + 52 + dune[x] * 1.5 + brush.randomInt(5), 2 + brush.randomInt(4), 1 + brush.randomInt(3),
        [COLOR.extra14, COLOR.extra15, COLOR.extra16],
      );
    }
    for (let x = 20; x < width; x += 60 + brush.randomInt(90)) {
      brush.disc(x, GROUND_LINE + 1, 1.6, COLOR.white); brush.put(x - 1, GROUND_LINE + 1, COLOR.extra14);
      brush.put(x + 1, GROUND_LINE + 2, COLOR.extra14);
    }
    fadeOut(brush, COLOR.burrow);
  };

  // Pedras encaixadas: cada ponto é da semente mais próxima, e as divisas são as fendas. Cada pedra tem a luz em cima e à direita
  const REACH = 2; // sementes vizinhas que contam, para cada lado; as das pontas se repetem do outro, que o desenho dá a volta
  const scatterSeeds = (brush, across, down) => {
    const { width, height } = brush, columns = Math.round(width / across), rows = Math.ceil(height / down) + 2, line = columns + REACH * 2;
    const [xs, ys, owns] = [0, 0, 0].map(() => new Float64Array(rows * line));
    for (let j = 0; j < rows; j++) {
      for (let i = 0; i < columns; i++) {
        const at = j * line + i + REACH;
        xs[at] = ((i + (j % 2) * 0.5 + brush.jitter(0.7)) * width) / columns; ys[at] = (j - 0.5 + brush.jitter(0.7)) * down;
        owns[at] = brush.jitter(0.7);
      }
      for (let i = 0; i < REACH; i++) for (const [to, from, lap] of [[i, i + columns, -width], [i + columns + REACH, i + REACH, width]]) {
        xs[j * line + to] = xs[j * line + from] + lap; ys[j * line + to] = ys[j * line + from]; owns[j * line + to] = owns[j * line + from];
      }
    }
    return { xs, ys, owns, columns, rows, line };
  };
  const paintCobbles = (brush, across, down) => {
    const { width, height } = brush, { xs, ys, owns, columns, rows, line } = scatterSeeds(brush, across, down);
    const squeeze = (down / across) ** 2, { sin, sqrt } = Math, FAR = 1e9;
    const rock = [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.soilDeep];
    const nearest = (x, y, top, bottom) => { // as duas sementes mais perto do ponto: a distância delas, ao quadrado, e o lugar da primeira
      const column = Math.floor((x * columns) / width);
      let first = FAR, second = FAR, near = 0;
      for (let j = top; j <= bottom; j++) for (let at = j * line + column, end = at + REACH * 2; at <= end; at++) {
        const dx = x - xs[at], dy = y - ys[at], far = dx * dx * squeeze + dy * dy;
        if (far < first) { second = first; first = far; near = at; } else if (far < second) second = far;
      }
      return [first, second, near];
    };
    for (let y = GROUND_LINE; y < height; y++) {
      const middle = Math.floor(y / down) + 1, top = Math.max(0, middle - 1), bottom = Math.min(rows - 1, middle + 1);
      for (let x = 0; x < width; x++) {
        const [first, second, near] = nearest(x, y, top, bottom), gap = sqrt(second) - sqrt(first);
        const high = (y - ys[near]) / down, aside = (x - xs[near]) / across, isLit = high < -0.1 && aside > -0.3;
        const level = 1.3 + owns[near] + high * 0.9 - aside * 0.7 + sin(x * 0.23 + y * 0.31) * 0.12;
        brush.put(
          x, y,
          gap < 1.1 ? COLOR.soilDeep : gap < 2.4 && isLit ? COLOR.rockLight : gap < 2.6 && high > 0.1 ? COLOR.rockDark
            : ramp(x, y, level, rock, 0.7),
        );
      }
    }
  };

  // Lajedo: pedras grandes com musgo em cima e, nas primeiras fiadas, limo que escorre
  const paintStone = (brush) => {
    const { width } = brush, tips = grassHeights(brush, ['0010', '0200', '0', '01', '00310']);
    paintCobbles(brush, 42, 23);
    for (let x = 0; x < width; x += 6 + brush.randomInt(13)) {
      for (let k = 0, tall = 4 + brush.randomInt(22), wide = 1 + brush.randomInt(3); k < tall; k++) {
        for (let i = 0; i < wide * (1 - k / tall); i++) {
          if (brush.chance(0.85)) brush.put(x + i, GROUND_LINE + 4 + k, k < 3 ? COLOR.leaf : COLOR.leafDark);
        }
      }
    }
    for (let x = 0; x < width; x++) for (let k = -tips[x], deep = 3 + tips[wrap(x * 3, width)]; k <= deep; k++) {
      brush.put(x, GROUND_LINE + k, k < 1 ? COLOR.leafLight : k < deep ? COLOR.leaf : COLOR.leafDark);
    }
    fadeOut(brush, COLOR.burrow, 90);
  };

  const paintPlanks = (brush) => {
    const { width, height } = brush;
    for (let y = GROUND_LINE; y < height; y++) for (let x = 0; x < width; x++) {
      const row = y - GROUND_LINE, board = Math.floor(row / 9), line = row % 9, seam = wrap(x + board * 57, 96);
      const vein = Math.sin(x * 0.09 + board * 5 + Math.sin(x * 0.031) * 3 + line * 1.7);
      brush.put(
        x, y,
        line === 8 || seam === 0 ? COLOR.logDark : line === 0 ? COLOR.logLight : vein > 0.72 || (seam < 4 && line === 4) ? COLOR.logDark
          : COLOR.log,
      );
    }
  };

  // Parede do fundo das grutas: barro escuro com pedras apagadas e raízes que descem
  const paintCaveWall = (brush) => {
    const { width, height } = brush;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) brush.put(x, y, COLOR.burrow);
    for (let i = 0; i < 90; i++) {
      paintLump(
        brush, brush.randomInt(width), 8 + brush.randomInt(height - 16), 5 + brush.randomInt(9), 3 + brush.randomInt(4),
        [COLOR.soilDeep, COLOR.burrow, 0],
      );
    }
    for (let i = 0; i < 11; i++) {
      let x = brush.randomInt(width);
      for (let y = 0; y < height; y++) { if (brush.chance(0.25)) x += brush.chance(0.5) ? 1 : -1; brush.put(x, y, COLOR.soilDeep); }
    }
  };

  // --- Enfeites que nascem sozinhos ---------------------------------------------------------------------------------
  // A linha cresce para baixo a partir da tona: até DRY é terra seca, de WET em diante é fundo d'água
  const DRY = -14, WET = 24;

  // Lâmina de capim ou de alga: sobe em curva e afina
  const blade = (pen, x, foot, tall, lean, light, dark, wide = 2) => pen.limb(
    [[x, foot], [x + lean * 0.35, foot - tall * 0.55], [x + lean, foot - tall]], wide, 1, light, dark,
  );

  const TRIMS = [
    { // touceira de capim, com hastes de semente
      on: 'top', every: 44, odds: 0.7, reach: 24, paint: (pen, x, row) => {
        if (row > DRY) return;
        for (let i = 0; i < 11; i++) {
          blade(
            pen, x + pen.jitter(15), row + 1, 6 + pen.randomInt(10), pen.jitter(16), pen.chance(0.4) ? COLOR.grassLight : COLOR.grass,
            COLOR.grassDark,
          );
        }
        for (let i = 0; i < 3; i++) {
          const tall = 16 + pen.randomInt(9), lean = pen.jitter(14);
          blade(pen, x + i * 2 - 2, row, tall, lean, COLOR.fieldDark, COLOR.fieldDark, 1);
          pen.disc(x + i * 2 - 2 + lean, row - tall, 1, COLOR.fieldLight);
        }
      },
    },
    { // chuveirinho: um buquê de bolinhas brancas na ponta das hastes
      on: 'top', every: 130, odds: 0.55, reach: 20, paint: (pen, x, row) => {
        if (row > DRY) return;
        for (let i = 0; i < 4; i++) {
          const tall = 13 + pen.randomInt(12), lean = pen.jitter(22), headX = x + lean, headY = row - tall;
          blade(pen, x, row, tall, lean, COLOR.leaf, COLOR.leafDark, 1);
          for (let k = 0; k < 9; k++) {
            pen.put(headX + Math.cos(k * 0.7) * 3.4, headY + Math.sin(k * 0.7) * 3.4, k % 2 ? COLOR.white : COLOR.cloudLight);
          }
          pen.put(headX, headY, COLOR.bloomCore);
        }
      },
    },
    { // muda de buriti: um leque só, rente ao chão
      on: 'top', every: 210, odds: 0.5, reach: 24, paint: (pen, x, row) => {
        if (row > DRY) return;
        for (const [angle, reach] of [[2.5, 15], [0.6, 16], [1.5, 19]]) {
          const tipX = x + Math.cos(angle) * reach * 0.7, tipY = row - Math.sin(angle) * reach * 0.7;
          blade(pen, x, row + 1, row + 1 - tipY, tipX - x, COLOR.leaf, COLOR.leafDark, 1);
          for (let spread = -1.2; spread <= 1.2; spread += 0.3) {
            pen.limb(
              [[tipX, tipY], [tipX + Math.cos(angle + spread) * 8, tipY - Math.sin(angle + spread) * 8 + 1]], 1, 1,
              spread < 0.2 ? COLOR.leafLight : COLOR.leaf,
            );
          }
        }
      },
    },
    { // no leito: moita de alga em fita
      on: 'top', every: 36, odds: 0.62, reach: 20, paint: (pen, x, row) => {
        if (row < WET) return;
        for (let i = 0; i < 6; i++) {
          blade(
            pen, x + pen.jitter(13), row + 2, 7 + pen.randomInt(15), pen.jitter(12), pen.chance(0.35) ? COLOR.leafLight : COLOR.leaf,
            COLOR.leafDark,
          );
        }
      },
    },
    { // no leito: pedras roladas, com um caramujo em cima
      on: 'top', every: 88, odds: 0.6, reach: 20, paint: (pen, x, row) => {
        if (row < WET) return;
        for (let i = 0; i < 3; i++) {
          paintLump(
            pen, x + pen.jitter(24), row, 3 + pen.randomInt(6), 2 + pen.randomInt(3), [COLOR.rockLight, COLOR.rock, COLOR.rockDark],
          );
        }
        if (pen.chance(0.5)) return;
        pen.disc(x, row - 5, 2.4, COLOR.extra14); pen.disc(x, row - 5, 1, COLOR.extra15); pen.put(x + 2, row - 7, COLOR.extra13);
        pen.limb([[x - 2, row - 2], [x + 5, row - 2]], 1, 1, COLOR.extra13);
      },
    },
    { // no leito: planta de folhas largas, avermelhada
      on: 'top', every: 118, odds: 0.6, reach: 20, paint: (pen, x, row) => {
        if (row < WET) return;
        const tall = 16 + pen.randomInt(14), lean = pen.jitter(8);
        blade(pen, x, row + 1, tall, lean, COLOR.bloom, COLOR.extra12, 1);
        for (let k = 3; k < tall; k += 4) for (const side of [-1, 1]) {
          pen.limb(
            [[x + lean * (k / tall), row - k], [x + lean * (k / tall) + side * (8 - k * 0.2), row - k - 3]], 2, 1,
            side > 0 ? COLOR.bloom : COLOR.worm, COLOR.wormDark,
          );
        }
      },
    },
    { // no teto das grutas: raízes de buriti penduradas
      on: 'roof', every: 30, odds: 0.75, room: 40, reach: 16, paint: (pen, x, row) => {
        for (let i = 0; i < 3; i++) {
          const length = 7 + pen.randomInt(16), at = x + pen.jitter(12);
          pen.limb(
            [[at, row - 1], [at + pen.jitter(5), row + length * 0.6], [at + pen.jitter(9), row + length]], 2, 1, COLOR.soilLight,
            COLOR.soilDark,
          );
        }
      },
    },
    { // no piso das grutas: limo e pedrinhas
      on: 'floor', every: 26, odds: 0.7, room: 40, reach: 12, paint: (pen, x, row) => {
        for (let i = 0; i < 5; i++) {
          blade(pen, x + pen.jitter(11), row + 1, 3 + pen.randomInt(6), pen.jitter(6), COLOR.leafLight, COLOR.leafDark, 1);
        }
        if (pen.chance(0.5)) paintLump(pen, x + 6, row, 3, 2, [COLOR.rockLight, COLOR.rock, COLOR.rockDark]);
      },
    },
    { // na parede das grutas: conchas presas no barro
      on: 'back', every: 64, odds: 0.6, room: 50, reach: 12, paint: (pen, x, row) => {
        for (let k = 0; k < 9; k++) {
          pen.put(
            x + Math.cos(k * 0.85) * (4.6 - k * 0.42), row + Math.sin(k * 0.85) * (4.6 - k * 0.42), k < 5 ? COLOR.soilDark : COLOR.soil,
          );
        }
        for (let i = 0; i < 4; i++) pen.disc(x + 12 + pen.jitter(14), row + pen.jitter(14), pen.random() * 1.6, COLOR.soilDeep);
      },
    },
  ];

  // As plataformas e engenhocas vêm de um arquivo que é lido depois deste: aqui fica só o nome de cada uma, para a hora do uso
  const later = (group, names) => Object.fromEntries(names.map((name) => [name, (...args) => ENGENHOCAS_VEREDA[group][name](...args)]));

  return deepFreeze({
    id: 'vereda', tones: TONES,
    layers: [
      { name: 'serra', parallax: 0.03, width: 960, height: 80, top: 116, liftShare: 0.6, seed: 5, paint: paintSerra },
      {
        name: 'margem', parallax: 0.08, climb: 0.05, width: 1200, height: 330, top: 94, liftShare: 0.55, seed: 303, paint: paintFarShore,
        animate: sunlight, below: 'sky1',
      },
      { name: 'lagoa', parallax: 0.17, climb: 0.1, width: 2080, height: 130, top: 96, liftShare: 0.45, seed: 87, paint: paintLagoon },
      {
        name: 'buritizal', parallax: 0.31, climb: 0.18, width: 2640, height: 190, top: 136, liftShare: 0.25, seed: 1204, paint: paintGrove,
        animate: drift,
      },
      { name: 'taboal', parallax: 0.52, climb: 0.3, width: 1200, height: 84, top: 56, liftShare: 0, seed: 31, paint: paintReedBed },
      { name: 'submerso', parallax: 0, width: 1024, height: 340, top: -3000, seed: 9, paint: (brush) => AGUA_VEREDA.paintDepths(brush) },
    ],
    water: { body: (frame, stage) => AGUA_VEREDA.drawSea(frame, stage), veil: (frame, stage) => AGUA_VEREDA.drawVeil(frame, stage) },
    soil: { width: 1200, height: 280, seed: 71, paint: paintPeat },
    stone: { width: 512, height: 340, seed: 52, paint: paintStone },
    sand: { width: 640, height: 230, seed: 19, paint: paintBed },
    wood: { width: 480, height: 90, seed: 4, paint: paintPlanks },
    wall: { width: 256, height: 256, seed: 77, paint: paintCaveWall },
    edges: {
      floor: [COLOR.soilLight, COLOR.soilLight, COLOR.soil], roof: [COLOR.soilDeep, COLOR.soilDark], side: [COLOR.soilLight, COLOR.soil],
    },
    edgesOf: {
      pedra: {
        floor: [COLOR.leafLight, COLOR.leaf, COLOR.rockLight], roof: [COLOR.rockDark, COLOR.rock], side: [COLOR.rockLight, COLOR.rock],
      },
      areia: { floor: [COLOR.extra13, COLOR.extra14], roof: [COLOR.extra16], side: [COLOR.extra14, COLOR.extra15] },
      madeira: { floor: [COLOR.logLight], roof: [COLOR.logDark], side: [COLOR.logLight, COLOR.log] },
    },
    trims: TRIMS,
    ledges: later(
      'ledges', [
        'veredaTrapiche', 'veredaPalha', 'veredaGalhoDireito', 'veredaGalhoEsquerdo', 'veredaGalhoSeco', 'veredaNinho', 'veredaPoste',
        'veredaVerga', 'veredaGavea',
      ],
    ),
    skins: later('skins', [
      'veredaFolha', 'veredaTora', 'veredaAguape', 'veredaRede', 'veredaPuca', 'veredaJorro', 'veredaAlga', 'veredaVagalume',
      'veredaLamparina', 'veredaSucuri',
    ]),
    shelter: (brush, size) => DESENHOS_VEREDA.paintRefuge(brush, size),
    air: (frame, stage) => ENGENHOCAS_VEREDA.air(frame, stage),
    paintNext: () => ENGENHOCAS_VEREDA.paintNextCoils(),
    obstacles: {
      small: ['veredaCovo', 'veredaPote'], large: ['veredaCaixotes', 'veredaTonel'], mound: [{ sprite: 'veredaMurundu', breakable: true }],
    },
  });
})();
