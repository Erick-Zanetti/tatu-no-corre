/* =====================================================================================================
   FASE 7: DUNAS E FERVEDOUROS
   A fase do embalo: rolar na descida, decolar da crista e cair na descida seguinte. A velocidade escolhe o caminho.
     por cima .... salta das dunas para as mesas de arenito, passa voando pela janela da Pedra Furada e segue pelo mar de dunas
     por baixo ... o oásis à sombra das mesas, o vão da Pedra Furada e as galerias em que a areia escorre do teto
   Os jatos dos fervedouros ligam um ao outro, e o maior de todos leva os dois ao alto da última duna.
   Ovos: embaixo da areia movediça que gira; na toca das araras, atrás da Pedra Furada; na lagoa em que a palmeira se escondeu.
   ===================================================================================================== */

const FASE_DUNAS = (() => {
  addGadgets(BIOMA_DUNAS.gadgets);

  // --- Relevo --------------------------------------------------------------------------------------------

  // Perfil de areia: passa por cada nó [x, altura, inclinação ao chegar, inclinação ao sair]. Com as duas iguais, a curva é lisa;
  // diferentes, fazem a quina de uma crista. Nós no mesmo x fazem um paredão
  const sand = (knots, step = 14) => knots.flatMap(([x, y, slope = 0], i) => {
    if (i === 0) return [[x, y]];
    const [fromX, fromY, slopeIn = 0, slopeOut = slopeIn] = knots[i - 1], width = x - fromX;
    if (width <= 0) return [[x, y]];
    const count = Math.max(2, Math.round(width / step));
    return Array.from({ length: count }, (_, n) => {
      const t = (n + 1) / count, u = t * t * (3 - 2 * t);
      return [Math.round(fromX + width * t), lerp(fromY, y, u) + width * (slopeOut * t * (1 - t) ** 2 - slope * t * t * (1 - t)), 'r'];
    });
  });

  // Tigela de um fervedouro, com a tona em "level". "indoor" é o de dentro de uma gruta
  const bowl = (x, level, width, deep, indoor) => {
    const left = x - width / 2, right = x + width / 2, slant = Math.min(18, width * 0.2), side = level - deep * 0.7;
    const floor = [[left, level + 2], [left + slant, side], [x, level - deep], [right - slant, side], [right, level + 2]];
    return { hole: cave([[left, level + 26], [right, level + 26]], floor, { open: !indoor }),
      pool: { kind: 'water', x: left, width, level } };
  };
  // Fervedouro que jorra: a tigela, a água e o jato no meio dela, que passa "tall" px da tona
  const spring = (x, level, { width = 104, deep = 24, jet = 44, tall = 200, indoor = false, ...rhythm } = {}) => (
    { ...bowl(x, level, width, deep, indoor),
      jet: thing('geyser', x, { on: level, width: jet, tall: tall + deep, every: 1, blows: 1, ...rhythm }) }
  );
  // Fervedouro manso: a areia branca ferve no fundo, mas ele não jorra nunca. "x" é onde ela ferve, perto da entrada; dali para a frente
  // o fundo sobe numa praia tão deitada que até a bola devagar, só com a seta, sai da água
  const WELL = { deep: 21, shore: 28, beach: 92 };
  const well = (x, level) => {
    const { deep, shore, beach } = WELL, left = x - shore, right = x + beach;
    return {
      hole: cave([[left, level + 26], [right, level + 26]],
        [[left, level + 2], [left + 12, level - deep * 0.7], [x, level - deep], [x + 8, level - deep], [right, level + 2]], { open: true }),
      pool: { kind: 'water', x: left, width: shore + beach, level },
      jet: thing('geyser', x, { on: level, width: 40, tall: 10, every: 1e6, blows: 0 }),
    };
  };

  // Areia movediça rasa: uma tigela de que se sai andando pelo fundo
  const MIRE = 122;
  const mire = (x, level, deep = 30) => ({
    hole: cave(
      [[x, level + 24], [x + MIRE, level + 24]],
      [[x, level], [x + 46, level - deep, 'r'], [x + MIRE - 46, level - deep, 'r'], [x + MIRE, level, 'r']], { open: true },
    ),
    pool: { kind: 'sand', x, width: MIRE, level, painted: true }, // quem a pinta é 'dunas-areia'
    jet: thing('dunas-areia', x, { width: MIRE }),
  });

  // Mesa de arenito com duna em cima: "top" é a areia, e a pedra vai até "base"
  const mesa = (top, base, cap = 16) => [
    block(top.map(([x, y, ...shape]) => [x, y - cap, ...shape]), base, { kind: 'pedra' }),
    block(top, top.map(([x, y, ...shape]) => [x, y - cap - 2, ...shape]), { kind: 'areia' }),
  ];
  // Terra úmida, com capim: uma manta por cima da areia, de "thick" px no meio, que se acaba aos poucos nas pontas
  const turf = (line, thick) => {
    const first = line[0][0], last = line.at(-1)[0], depthAt = (x) => 3 + (thick - 3) * smoothstep(Math.min(x - first, last - x) / 150);
    return block(line, line.map(([x, y, ...shape]) => [x, y - depthAt(x), ...shape]));
  };

  // O chão do oásis, à sombra das mesas, e o da veredinha no meio do mar de dunas. No oásis nenhuma subida passa de 0,3: é até onde a
  // seta ainda empurra a bola devagar (veja "crawl" na física), e quem o atravessa sem soltar o botão de rolar não empaca
  const meadow = [
    [2925, -90, 0], [3095, -62, 0], [3190, -108, -0.1], [3322, -110, 0], [3440, -91, 0], [3480, -92, 0],
    [3740, -92, 0], [3803, -92, 0], [3947, -92, 0], [4090, -66, 0], [4180, -90, 0], [4310, -93, 0], [4506, -62, 0],
    [4596, -102, 0], [4718, -102, 0], [4770, -95, 0], [5060, -96, 0], [5130, -108, 0], [5250, -108, 0], [5300, -97, 0.3],
  ];
  const vale = [[7376, 90, -0.4], [7440, 50, -0.1], [7490, 50, 0.1], [7560, 74, 0.36]];
  // Banco de areia que passa um pouco da tona do lago
  const bank = (x) => [
    [x - 62, -256, 0, 0.7], [x - 40, -226, 1.2], [x - 22, -210, 0.5], [x, -206, 0], [x + 24, -209, -0.3], [x + 42, -226, -1.3],
    [x + 64, -256, -0.7, 0],
  ];

  const waters = {
    calm: spring(1334, 90, { width: 120, jet: 40, tall: 96 }),
    first: spring(2861, -92, { tall: 212, jet: 46 }),
    still: well(3225, -110),
    second: spring(3561, -94, { tall: 240, jet: 46 }),
    ahead: spring(4965, -98, { tall: 294, jet: 40, width: 92 }),
    arch: well(5164, -110),
    back: spring(5503, -48, { tall: 303, jet: 40, width: 94 }),
    valley: spring(6012, -64, { tall: 190, jet: 40, width: 84, every: 3, blows: 1.5 }),
    shaft: spring(7150, -152, { tall: 366, jet: 42, width: 92, deep: 18, indoor: true }),
    shelf: spring(7668, -186, { tall: 103, jet: 32, width: 76, deep: 16, indoor: true }),
  };
  const mires = { first: mire(2010, 55), second: mire(4596, -102) };
  const pits = [...Object.values(waters), ...Object.values(mires)];

  const ground = sand([
    // largada no alto e o primeiro escorregão
    [0, 442, -0.2], [200, 386, -0.3], [360, 336, -0.12], [450, 332, 0], [560, 330, -0.02], [650, 302, -0.56], [900, 162, -0.56],
    [1020, 118, 0],
    // o fervedouro manso, a areia movediça e a rampa das mesas
    [1190, 166, 0.16, -0.2], [1272, 94, -0.15], [1396, 94, 0.08], [1500, 128, 0.1, -0.22], [1640, 66, -0.3], [1730, 48, 0],
    [1900, 104, 0.16, -0.25], [1990, 60, -0.3], [2008, 56, 0], [2132, 56, 0.1], [2215, 84, 0.12, -0.35], [2300, 40, -0.55], [2360, 8, -0.4],
    [2420, -4, 0], [2600, 58, 0.4, -0.45], [2820, -80, -0.35], ...meadow,
    // debaixo da Pedra Furada e a duna de trás
    [5440, -55, 0.3], [5456, -50, 0.1], [5550, -48, 0], [5690, 26, 0.3, -0.3], [5850, -60, -0.1], [5884, -62, 0], [5946, -40, 0.42, -0.5],
    [5970, -62, 0], [6089, -62, 0],
    // o mar de dunas e o Grande Fervedouro
    [6089, 54, 0.33], [6285, 121, 0.33, -0.3], [6425, 60, 0], [6625, 124, 0.12, -0.35], [6755, 56, 0], [6990, 150, 0.14, -0.4],
    [7150, 34, 0],
    [7330, 116, 0.14, -0.35], ...vale, [7660, 122, 0.12, -0.35], [7795, 50, 0], [8000, 112, 0.12, 0], [8115, 104, 0], [8115, -226, 0],
    [8225, -226, 0],
    // o alto, a palmeira enterrada e o escorregão
    [8225, 336, 0.1], [8485, 370, 0.08], [8655, 384, 0, 0], [8745, 379, -0.05], [8835, 374, -0.05], [8945, 340, -0.55], [9765, -170, -0.6],
    [9865, -204, 0], [9975, -174, 0.36, -2.6],
    // o lago com dois bancos de areia e a chegada
    [9984, -204, -2.6], [9996, -236, -1.6], [10014, -253, -0.4], [10030, -256, 0], ...bank(10145), ...bank(10335), [10495, -256, 0],
    [10515, -200, 0.4], [10565, -186, 0.1, -0.1], [10725, -224, 0], [10885, -214, 0], [11585, -210, 0],
  ]);

  const relief = [
    turf(sand(meadow), 120), turf(sand(vale), 44), ...pits.map(({ hole }) => hole),
    // as três mesas, com a quina de baixo gasta
    ...mesa(
      sand([[2915, 104, 0], [2975, 112, 0], [3045, 100, -0.3], [3215, 46, -0.1], [3265, 46, 0.1], [3385, 80, 0.36]]),
      [[2915, 82], [2932, 58], [2975, 38], [3025, 26], [3225, -6], [3330, 16], [3385, 56]],
    ),
    ...mesa(
      sand([[3615, 136, 0], [3675, 144, 0], [3745, 132, -0.3], [3935, 72, -0.1], [3985, 72, 0.1], [4115, 110, 0.38]]),
      [[3615, 114], [3632, 90], [3675, 70], [3745, 58], [3955, 18], [4060, 40], [4115, 84]],
    ),
    ...mesa(
      sand([[4325, 170, 0], [4385, 178, 0], [4455, 166, -0.3], [4625, 108, -0.1], [4650, 104, 0], [4712, 128, 0.25], [4792, 132, 0]]),
      [[4325, 148], [4342, 122], [4385, 102], [4445, 92], [4645, 54], [4740, 70], [4792, 108]],
    ),
    // o sumidouro: um funil de areia que dá numa câmara, e o poço do jato que tira de lá
    cave(
      [[3803, -70], [3947, -70]],
      [[3803, -92], [3853, -123, 'r'], [3854, -192], [3896, -192], [3897, -123], [3947, -92, 'r']], { open: true },
    ),
    cave([[3595, -200], [3655, -188], [3865, -180], [4085, -186], [4235, -196], [4309, -196]],
      [[3595, -262], [3636, -272], [3676, -266], [3720, -251], [4309, -250]]),
    cave([[4245, -60], [4305, -60]], [[4245, -250], [4305, -250]]),
    // a Pedra Furada: um bloco com o vão por baixo, a janela no meio e, na face de trás, a toca das araras
    block(
      [[5015, 278], [5065, 289], [5125, 306], [5225, 332], [5335, 356], [5420, 354], [5443, 346], [5455, 326]],
      [[5015, 74], [5036, 44], [5085, 26], [5225, 14], [5385, 36], [5455, 56]], { kind: 'pedra', rough: 3 },
    ),
    cave(
      [[5013, 256], [5065, 258], [5225, 240], [5385, 222], [5457, 212]],
      [[5013, 128], [5065, 134], [5385, 116], [5457, 112]], { open: true, rough: 3 },
    ),
    cave(
      [[5306, 277], [5312, 292], [5322, 304], [5344, 314], [5400, 318], [5457, 314]],
      [[5306, 276], [5313, 265], [5326, 258], [5344, 256], [5457, 252]], { back: true, rough: 2 },
    ),
    cave([[5436, 274], [5441, 292], [5448, 307], [5457, 316]], [[5436, 273], [5443, 261], [5457, 251]], { open: true, rough: 2 }),
    // de frente ela é pedra inteira: só a boca, na face de trás, aparece
    plug('dunas-toca', 'enter', [[5300, 284], [5310, 302], [5330, 317], [5400, 323], [5426, 321], [5436, 308], [5441, 292]],
      [[5300, 270], [5312, 259], [5330, 251], [5426, 247], [5436, 254], [5441, 268]], { kind: 'pedra' }),
    // as galerias, o poço que sobe ao mar de dunas e o vão da laje
    // o teto delas sobe debaixo de cada crista e desce debaixo de cada vale: cada duna lá em cima é um salão aqui embaixo
    cave(
      [[6087, 14], [6170, 4], [6330, -50], [6440, -66], [6490, -44], [6540, -2], [6590, 26], [6640, 34], [6690, 18], [6735, -20],
        [6780, -50], [6850, -56], [6910, -30], [6965, 2], [7015, 4], [7070, -24], [7122, -56], [7178, -56], [7240, -44], [7300, -14],
        [7350, -10], [7400, -36],
        [7440, -58], [7520, -60], [7640, -90], [7860, -96], [7940, -66], [8010, -46], [8060, -52], [8117, -84]],
      [[6087, -60], [6170, -66], [6330, -148, 'r'], [6430, -164], [6530, -136], [6700, -132], [6860, -160],
        [7060, -150], [7240, -146], [7400, -128], [7600, -180], [7720, -184], [7860, -184], [8117, -188]],
    ),
    // a boca delas: uma laje de arenito com areia em cima, a sombra que começa em curva e a areia que o vento soprou para dentro
    cave([[6086, 8], [6126, 9]], [[6086, -58], [6093, -40], [6102, -20], [6113, -4], [6126, 8]], { open: true, rough: 2 }),
    block(
      [[6050, 20], [6058, 30], [6089, 35], [6146, 34], [6192, 14], [6236, -13], [6262, -26]],
      [[6050, 16], [6062, 8], [6089, 9], [6130, 5], [6170, 0], [6214, -14], [6262, -29]], { kind: 'pedra', rough: 2 },
    ),
    block(
      sand([[6048, 34, 0], [6060, 44, 0.4], [6089, 54, 0.33], [6103, 58.7, 0.34], [6117, 63.5, 0.34], [6131, 68.2, 0.34]]),
      [[6048, 24], [6058, 28], [6090, 33], [6131, 34]], { kind: 'areia' },
    ),
    block([[6048, -62], [6087, -60], [6170, -66]], [[6048, -64], [6076, -86], [6112, -84], [6170, -68]], { kind: 'areia' }),
    // o casco do gliptodonte, em que se sobe, e a laje do salão seguinte
    ledge(6580, -68, 30, { skin: 'dunasCasco', to: -53 }), ledge(6610, -52, 56, { skin: 'dunasCasco' }),
    ledge(6666, -53, 30, { skin: 'dunasCasco', to: -68 }),
    block([[6912, -78], [6922, -72], [7022, -72], [7034, -77]], [[6912, -82], [6930, -89], [7010, -90], [7034, -83]], { kind: 'pedra' }),
    waters.shaft.hole, waters.shelf.hole,
    cave([[7122, 70], [7178, 70]], [[7122, -150], [7178, -150]]),
    cave([[7630, -90], [7690, -26], [7800, -22], [7862, -92]], [[7630, -110], [7862, -110]]),
    block([[7718, -88], [7728, -84], [7826, -84], [7838, -90]], [[7718, -92], [7734, -100], [7820, -101], [7838, -94]], { kind: 'pedra' }),
    // o Grande Fervedouro, com a parede do fundo que o separa da paisagem
    cave([[8115, 106], [8225, 338]], [[8115, -226], [8225, -226]], { back: true }),
    block(
      [[8030, -258], [8070, -236], [8110, -228], [8170, -232], [8232, -228], [8280, -240], [8330, -262]],
      [[8030, -266], [8080, -298], [8170, -312], [8270, -294], [8330, -268]], { kind: 'pedra', rough: 3 },
    ),
    // a lagoa escondida: a copa do buriti tapa o buraco, e um jato sai pelo outro lado, no meio da descida
    cave([[8745, 420], [8835, 420]], [[8745, 200], [8835, 200]]),
    cave(
      [[8655, 124], [8674, 152], [8725, 194], [8795, 232], [8885, 214], [8985, 176], [9067, 152]],
      [[8655, 113], [8680, 104], [8738, 99], [8766, 93], [8784, 72], [8806, 63],
        [8940, 62], [8970, 73], [8994, 94], [9012, 99], [9067, 100]],
    ),
    cave([[9015, 360], [9067, 330]], [[9015, 99], [9067, 100]]),
    plug('dunas-palmeira', 'enter', [[8741, 378], [8839, 373]], [[8741, 214], [8839, 214]], { kind: 'areia' }),
    ledge(8743, 379, 94, { skin: 'dunasRente', to: 374 }),
    // copas dos buritis do oásis e da veredinha
    ledge(3384, -12, 84, { skin: 'dunasCopa' }), ledge(3442, 70, 92, { skin: 'dunasCopa' }), ledge(7418, 178, 92, { skin: 'dunasCopa' }),
  ];

  // --- O que há no caminho ---------------------------------------------------------------------------------

  const LEFT_END = 442; // altura do chão em x = 0
  // Coisa solta no ar, em qualquer altura do mapa
  const afloat = (kind, x, y, options = {}) => thing(kind, x, { from: 0, up: y - LEFT_END, ...options });
  // Pequis no desenho de um salto: do ponto de partida ao mais alto, e dele ao pouso
  const flight = (from, [topX, topY], to, count) => Array.from({ length: count }, (_, i) => {
    const x = Math.round(lerp(from[0], to[0], (i + 0.5) / count)), [endX, endY] = x < topX ? from : to;
    return afloat('pequi', x, topY + 8 - (topY - endY) * ((topX - x) / (topX - endX)) ** 2);
  });
  const picture = (x, sprite, options = {}) => thing('decor', x, { frames: [sprite], ...options });
  const lizard = (x, to, on) => (
    thing('critter', x, { to, on, frames: [1, 2, 3, 4].map((n) => `dunasCalango${n}`), rate: 13, speed: 74, mood: 'manso' })
  );
  const flier = (name, frames, defaults) => (x, to, on, up, options = {}) => (
    thing('critter', x, { to, on, up, frames: frames.map((n) => `dunas${name}${n}`), fly: true, mood: 'manso', ...defaults, ...options })
  );
  const macaw = flier('Arara', [1, 2, 3, 4], { rate: 9, speed: 120, wave: 14, pace: 1.6 });
  const butterfly = flier('Borboleta', [1, 2], { rate: 9, speed: 22, wave: 11, pace: 3.1 });
  const dragonfly = flier('Libelula', [1, 2], { rate: 22, speed: 64, wave: 5, pace: 4.3 });
  const duck = flier('Pato', [1, 2], { rate: 1.6, speed: 13, wave: 1, pace: 2 });

  const LOW = -20, DEEP = -100; // de onde procurar o chão do oásis, embaixo das mesas, e o das galerias

  const items = [
    ...['dunasTalo1', 'dunasTalo2', 'dunasTalo3', 'dunasPedraFundo'].map((sprite) => thing('dunas-fundo', 0, { sprite })),
    ...pits.map(({ jet }) => jet),

    // o primeiro escorregão
    thing('sign', 590, { text: 'ROLE, PULE NA CRISTA E VOE!' }), picture(416, 'dunasTronco', { far: true }),
    trail('pequi', 690, 6, { step: 54 }), thing('dunas-seriema', 800, { to: 1150 }), thing('mound', 1040),
    flight([1190, 166], [1380, 278], [1531, 120], 7), afloat('bunch', 1334, 186), trail('pequi', 1566, 4, { step: 38 }),
    thing('mound', 1752),
    // a areia movediça e o salto para as mesas
    thing('dunas-seriema', 1640, { to: 1930 }), thing('sign', 1976, { text: 'AREIA MOVEDIÇA: VÁ PULANDO' }),
    flight([1900, 104], [2065, 222], [2234, 80], 7), trail('pequi', 2262, 4, { step: 36 }), flight([2600, 58], [2800, 184], [2954, 112], 7),

    // por cima das mesas
    trail('pequi', 3004, 6, { step: 54 }), lizard(3190, 3290), flight([3385, 80], [3580, 198], [3708, 142], 6),
    trail('pequi', 3754, 4, { step: 54 }), thing('mound', 3966), flight([4115, 110], [4310, 228], [4418, 176], 6),
    trail('pequi', 4460, 4, { step: 48 }), lizard(4600, 4690),
    thing('geyser', 4745, { width: 64, tall: 262, every: 1, blows: 1, skin: 'dunas-olho' }),

    // o oásis, por baixo delas
    picture(3426, 'dunasBuritiC', { on: LOW, far: true }), picture(3488, 'dunasBuritiB', { on: LOW, far: true }),
    trail('pequi', 2944, 3, { on: LOW, step: 34 }), thing('small', 3072, { on: LOW }), afloat('bunch', 3240, -102),
    thing('worm', 3336, { on: LOW }), trail('pequi', 3404, 3, { on: 20, step: 22 }), trail('pequi', 3466, 3, { on: 100, step: 22 }),
    thing('birdie', 3426, { on: 0 }),
    dragonfly(3190, 3290, LOW, 46), butterfly(3110, 3170, LOW, 34),
    butterfly(3640, 3720, LOW, 40), butterfly(4030, 4110, LOW, 36),
    thing('small', 3690, { on: LOW }), trail('pequi', 3738, 3, { on: LOW, step: 24 }), trail('pequi', 3976, 4, { on: LOW, step: 34 }),
    lizard(4090, 4170, LOW), thing('large', 4506, { on: LOW }), thing('bunch', 4750, { on: LOW }),
    trail('pequi', 4366, 3, { on: LOW, step: 36 }),
    // o sumidouro e a câmara dele
    thing('dunas-areia', 3803, { width: 144, spins: true, funnel: [50, 31] }),
    thing('dunas-fio', 3875, { on: -200, width: 40, flow: 0.5, roof: -186 }),
    ...[3716, 3990, 4128].map((x) => thing('dunas-fio', x, { on: -200 })),
    trail('pequi', 3950, 5, { on: -200, step: 46 }), thing('lamp', 4196, { on: -200, radius: 60 }),
    thing('geyser', 4275, { on: -200, width: 50, tall: 440, every: 1, blows: 1 }),

    // a Pedra Furada: o alto, a janela, o vão e a toca das araras
    trail('pequi', 5080, 3, { on: 400, step: 50 }), thing('bunch', 5250, { on: 400 }), thing('bunch', 5330, { on: 400 }),
    macaw(5150, 5400, 400, 74),
    trail('pequi', 5072, 7, { on: 200, step: 54 }), macaw(5120, 5380, 200, 74, { wave: 6 }),
    trail('pequi', 5050, 2, { on: LOW, step: 34 }), afloat('bunch', 5192, -102), thing('dunas-reflexo', 5112, { on: 10, width: 170 }),
    dragonfly(5140, 5240, LOW, 48), thing('small', 5352, { on: LOW }), trail('pequi', 5390, 2, { on: LOW, step: 30 }),
    ...[60, 120, 180, 240].map((y) => afloat('pequi', 5503, y)), picture(5346, 'dunasNinho', { on: 270 }),
    thing('decor', 5444, { on: 270, up: -3, frames: ['dunasPousada1', 'dunasPousada2'], rate: 0.9 }), macaw(5480, 5680, 0, 330),
    trail('pequi', 5716, 4, { step: 34 }), thing('mound', 5870), afloat('bunch', 6012, 96),

    // o mar de dunas
    lizard(6130, 6220), flight([6285, 128], [6490, 248], [6644, 119], 7), thing('mound', 6792), thing('dunas-seriema', 6850, { to: 7080 }),
    flight([6990, 150], [7177, 274], [7361, 104], 7), macaw(6560, 7240, 140, 210), macaw(6620, 7300, 140, 184, { pace: 1.9 }),
    picture(7464, 'dunasBuritiA', { far: true, on: 120 }), trail('pequi', 7436, 3, { on: 200, step: 26 }), butterfly(7410, 7500, 120, 34),
    flight([7660, 122], [7840, 240], [8070, 108], 7), thing('mound', 7818), trail('pequi', 8014, 3, { step: 36 }),

    // as galerias embaixo dele
    trail('pequi', 6076, 6, { on: LOW, step: 44 }), thing('mound', 6356, { on: DEEP }), picture(6622, 'dunasFossil', { on: DEEP }),
    ...[6446, 6800, 7480, 7900].map((x) => thing('dunas-fio', x, { on: DEEP })),
    ...[[6256, -40], [6640, DEEP, 46], [6968, -40, 26], [7350, DEEP], [7990, DEEP, 24]].map(([x, on, width = 16]) => (
      thing('dunas-fresta', x, { on, width })
    )),
    flight([6500, -140], [6638, -4], [6776, -140], 7), thing('small', 6880, { on: DEEP }), thing('worm', 7010, { on: DEEP }),
    trail('pequi', 6946, 3, { on: -40, step: 28 }), afloat('bunch', 6638, -26),
    // as raízes do buriti da veredinha, que desceram atrás de água
    thing('decor', 7510, { frames: [1, 2, 3, 4, 5, 6].map((n) => `dunasRaizes${n}`), rate: 5, on: DEEP, up: 26 }),
    ...[7436, 7462, 7480, 7544].map((x) => picture(x, 'dunasAvenca', { on: DEEP })),
    trail('pequi', 7240, 4, { on: DEEP, step: 46 }), thing('mound', 7604, { on: DEEP }), thing('bigEgg', 7784, { on: -60 }),
    thing('dunas-fresta', 7772, { on: -60, width: 22 }), trail('pequi', 7746, 4, { on: DEEP - 10, step: 42 }),
    thing('worm', 8040, { on: DEEP }), lizard(7030, 7090, DEEP), lizard(7920, 8020, DEEP),

    // o Grande Fervedouro e o alto da última duna
    thing('geyser', 8170, { on: -100, width: 96, tall: 576, every: 1, blows: 1 }),
    ...[130, 190, 250, 310, 370].map((y) => afloat('pequi', 8170, y)),
    // o que aparece na areia funda enquanto o jato sobe
    picture(8312, 'dunasVeio', { up: -470 }), picture(8297, 'dunasVeio2', { up: -220 }), picture(8318, 'dunasConcha', { up: -330 }),
    picture(8404, 'dunasConcha', { up: -180 }),
    trail('pequi', 8310, 6, { step: 58 }), lizard(8420, 8540), trail('pequi', 8690, 3, { step: 24 }),
    // a palmeira enterrada até o pescoço, com o pé na lagoa
    picture(8790, 'dunasCopaSolta'), picture(8790, 'dunasEstipe', { on: 200 }),
    ...[336, 296, 256, 216].map((y) => afloat('pequi', 8790, y)),
    ...[[8803, 22, 0.02], [8766, 12, -0.13]].map(([x, width, lean]) => thing('dunas-fresta', x, { on: 200, roof: 372, width, lean })),
    thing('birdie', 8800), duck(8880, 8950, 200, 34), dragonfly(8860, 8960, 200, 84),
    thing('geyser', 9041, { on: 120, width: 46, tall: 266, every: 1, blows: 1 }),
    // o escorregão, o lago e a chegada
    trail('pequi', 9120, 10, { step: 62 }), thing('mound', 9850), flight([9975, -174], [10130, -72], [10292, -206], 7),
    ...[10045, 10240, 10430].map((x, i) => thing('geyser', x, { on: -240, width: 40, tall: 130, every: 2.4, blows: 1.3, phase: i * 0.8 })),
    thing('bunch', 10145), thing('bunch', 10335), duck(10200, 10280, -200, 40), duck(10390, 10480, -200, 40),
    thing('capy', 10640), thing('capy', 10700), trail('pequi', 10790, 5, { step: 44 }),
    ...[[10618, 'dunasBuritiA'], [10930, 'dunasBuritiB'], [11230, 'dunasBuritiA']].map(([x, sprite]) => picture(x, sprite, { far: true })),
  ];

  return {
    id: 'dunas', name: 'DUNAS E FERVEDOUROS', line: 'O EMBALO É O CAMINHO', biome: BIOMA_DUNAS, hour: [0.55, 1.06], dark: 1, par: 58, gold: 32,
    kind: 'areia', swift: true, ground, relief, vines: [], items,
    pools: [
      ...pits.map(({ pool }) => pool),
      { kind: 'sand', x: 3803, width: 144, level: -92, base: -186, painted: true },
      { kind: 'water', x: 8115, width: 110, level: -194 },
      { kind: 'water', x: 8755, width: 250, level: 96 },
      { kind: 'water', x: 9975, width: 540, level: -216 },
    ],
    gaze: [{ x: 660, width: 340, low: 100, high: 330, down: 0.14 }, { x: 8850, width: 940, low: -190, high: 460, down: 0.24 }],
    eggs: [
      {
        name: 'OVO DO SUMIDOURO', hint: 'NA AREIA, QUEM NÃO LUTA VÊ O FUNDO', x: 3641, on: -200,
        look: { shell: ['canaryLight', 'canary', 'ipeDark'], mark: 'leaf', pattern: 'pintas' },
        hatch: { name: 'CALANGUINHO', frames: ['dunasCalanguinho1', 'dunasCalanguinho2'] },
      },
      {
        name: 'OVO DA PEDRA FURADA', hint: 'AS ARARAS MORAM ATRÁS DA PEDRA', x: 5346, on: 270, up: 9,
        look: { shell: ['hatWoolLight', 'hatWool', 'hatWoolDark'], mark: 'canary', pattern: 'anel' },
        hatch: { name: 'ARARA-AZUL', frames: ['dunasAraraAzul1', 'dunasAraraAzul2'] },
      },
      {
        name: 'OVO DA LAGOA ESCONDIDA', hint: 'UM BURITI ENTERRADO ATÉ O PESCOÇO', x: 8705, on: 120,
        look: { shell: ['white', 'eggLight', 'eggDark'], mark: 'leafDark', pattern: 'ondas' },
        hatch: { name: 'PATO-MERGULHÃO', frames: ['dunasMergulhao1', 'dunasMergulhao2'] },
      },
    ],
    start: { x: 480 }, exit: { x: 11045, y: -212 },
    fire: { from: -770, speed: 174, maxLead: [[9700, 750], [10450, 450]] }, // encosta na reta final: quem corre bem entra no abrigo vendo o fogo
  };
})();
