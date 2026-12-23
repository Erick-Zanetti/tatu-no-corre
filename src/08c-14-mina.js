/* =====================================================================================================
   FASE SECRETA: MINA VELHA
   O morro é oco: entra-se pela boca da mina, de noite, e sai-se voando do outro lado, com o sol nascendo.
     pelos trilhos ... três corridas de vagonete, o elevador de contrapeso e o balde que cruza o lago
     a pé ............ as galerias de baixo: poço, túnel de tatu, o canário, as jangadas do lago e o chão do salão de cristais
   Os dois caminhos se encontram no salão dos baldes, no píer do lago e na boca da saída.
   ===================================================================================================== */

const FASE_MINA = (() => {
  addGadgets({ ...ENGENHOCAS_MINA.gadgets, ...DESENHOS_MINA.gadgets, ...BICHOS_MINA.gadgets });
  const { layTrack, railAt } = ENGENHOCAS_MINA, { abs, ceil, min, round } = Math;

  // --- Os trilhos ---
  const FIRST = layTrack([[1400, -30], [1590, -30], [1880, -186], [2260, -190], [2440, -136], [2660, -136], [2840, -206], [3010, -210]]);
  // A trança: dois trilhos em volta de uma linha do meio, ora um por cima, ora o outro. "APART" é quanto o de trás está acima do da frente
  const MIDDLE = [[4660, 182], [4820, 182], [5010, 92], [5330, 84], [5500, 100], [5830, 92], [6010, 20], [6340, 14]];
  const APART = [[4660, 64], [5330, 66], [5500, -66], [5830, -66], [6010, 66], [6340, 66]];
  const strand = (side) => Array.from({ length: 85 }, (_, i) => {
    const x = 4660 + i * 20;
    return [x, heightOn(MIDDLE, x) + (heightOn(APART, x) / 2) * side, 'r'];
  });
  const DISTANT = layTrack(strand(1));
  const NEAR = layTrack([...strand(-1), [6500, -24], [6700, -44], [7010, -44]]);
  const RUSTY = layTrack([[4100, -44], [4185, -44], [4385, 58], [4445, 84], [4590, 84]]);
  // O cabo do balde sai do poste do píer e cede com o peso, até quase tocar o lago
  const CABLE = layTrack([[7120, 6], [7172, 6], ...Array.from({ length: 31 }, (_, i) => {
    const t = (i + 1) / 31;
    return [7172 + round(773 * t), 6 + 124 * t - 236 * 4 * t * (1 - t), 'r'];
  })]);
  const THIRD = layTrack(
    [
      [7950, 60], [8140, 60], [8400, -70], [8520, -84], [8580, -72, 'r'], [8760, -110], [8880, -116], [9080, -226], [9240, -236],
      [9300, -224, 'r'], [9490, -250], [9600, -252], [9760, -210], [9985, -100, 'r'], [10385, -96], [10700, -90], [10760, -90],
    ],
    { gaps: [[8580, 8760], [9300, 9490], [9985, 10385]] },
  );

  // --- Atalhos da ficha ---
  // Coletável numa altura certa do mapa, sem olhar o que há embaixo: a conta parte do pátio, que é plano e fica na altura 0
  const at = (kind, x, y, options) => thing(kind, round(x), { from: 500, up: y, ...options });
  // Tábuas por baixo do trilho, onde ele passa longe do chão: quem cai do vagonete segue a pé por ali
  const deck = (track, from, to, step = 32) => Array.from({ length: ceil((to - from) / step) }, (_, i) => from + i * step)
    .filter((x) => !track.gaps.some(([start, end]) => x + step > start && x < end))
    .map((x) => ledge(x, round(railAt(track, x)), min(step, to - x), { to: round(railAt(track, min(to, x + step))), skin: 'minaPonte' }));
  // Pequis que se pegam pulando do vagonete que passa em "x"
  const leap = (track, x, count, pace = 420) => Array.from({ length: count }, (_, i) => {
    const t = 0.08 + (i * 0.56) / (count - 1), there = x + pace * t;
    return at('pequi', there, railAt(track, there) + 14 + 540 * t - 750 * t * t);
  });
  // Por onde o tatu voa quando a última rampa o arremessa para fora da montanha
  const FLIGHT_OUT = [
    [10037, 41], [10080, 106], [10124, 158], [10164, 195], [10209, 224], [10256, 240], [10306, 243], [10356, 234], [10397, 214],
    [10435, 181], [10481, 135], [10525, 77], [10568, 11], [10605, -49],
  ];
  // E os que se pegam sentado nele
  const along = (track, x, count, { step = 30, up = 24 } = {}) => (
    Array.from({ length: count }, (_, i) => at('pequi', x + i * step, railAt(track, x + i * step) + up))
  );
  const rails = (track, options) => thing('minaTrilho', track.from, { track, ...options });
  // Escora baixa, com o aviso dela 240 px antes
  const beam = (track, x) => [thing('minaEscora', x, { y: railAt(track, x) }), thing('minaAviso', x - 240, { y: railAt(track, x - 240) })];
  // O contorno de um trilho, "rise" px acima dele, para escavar o túnel por onde ele passa
  const over = (track, from, to, rise) => track.heights.reduce((all, y, i) => {
    const x = track.from + i;
    return i % 12 === 0 && x >= from && x <= to ? [...all, [x, y + rise]] : all;
  }, []);
  const each = (kind, places, options) => places.map((x) => thing(kind, x, options));
  const onTrack = (kind, track, places) => places.map((x) => thing(kind, x, { on: railAt(track, x) + 30 }));
  // Coisa que só enfeita, atrás do tatu
  const scene = (frames, x, on, options) => thing('decor', x, { frames: [frames].flat(), on, ...options });

  // --- O relevo, parte por parte ---
  const TUNNEL = [ // o piso da galeria de entrada e do túnel da primeira corrida
    [748, 0], [900, -6], [1080, -14], [1400, -30], [1590, -30], [1880, -186], [2260, -190], [2440, -136], [2660, -136], [2840, -206],
    [3000, -210],
  ];
  const ENTRANCE = [ // a galeria de entrada, o túnel da primeira corrida, o alçapão e a galeria de baixo
    cave([[748, 84], [1080, 78], [1300, 84], [1380, 127], [1426, 127]], TUNNEL),
    // o teto desce na forma da calha que pende em cima do primeiro vagonete
    cave([[1426, 108], [1452, 42, 'r'], [1452, 19], [1508, 19], [1508, 42], [1534, 108, 'r']], TUNNEL, { rough: 0 }),
    cave(
      [[1534, 127], [1600, 130], [1880, -20], [2260, -26], [2440, 30], [2660, 30], [2840, -30], [3000, -40]], TUNNEL
    ),
    cave([[1112, 10], [1172, 10]], [[1112, -342], [1172, -342]], { rough: 0 }),
    cave(
      [
        [1060, -262], [1280, -264], [1350, -204], [1500, -208], [1560, -262], [1800, -280], [1880, -282], [1884, -320], [2120, -320],
        [2124, -276], [2300, -250], [2420, -236], [2500, -178], [2690, -182], [2790, -220], [3000, -200],
      ],
      [
        [1060, -340], [1240, -342], [1320, -324], [1400, -326], [1470, -352], [1552, -352], [1580, -436], [1700, -444], [1802, -352],
        [1880, -346], [2120, -346], [2240, -344], [2240, -306], [2420, -300], [2500, -276], [2590, -276], [2700, -296], [2860, -290],
        [3000, -262],
      ],
    ),
    ledge(1106, -15, 72, { skin: 'minaTabua' }), // o alçapão
  ];
  const HEART = [ // o salão dos baldes, a galeria alta, o buraco do vagonete velho e a sala que ninguém vê
    cave(
      [[2990, 150], [3060, 270], [3200, 300], [3560, 304], [3700, 280], [3720, 244]], [[2990, -262], [3400, -266], [3720, -262]],
      { open: true, rough: 5 }
    ),
    cave(
      [[3700, 262], [3860, 278], [4000, 284], [4130, 266], [4300, 250], [4600, 260], [4660, 300], [4680, 304]],
      [[3700, 150], [3880, 150], [3950, 182], [4060, 182], [4140, 150], [4680, 150]],
    ),
    cave([[4414, 156], [4600, 156]], [[4414, 84], [4600, 84]], { rough: 0 }),
    cave([[4166, 18], ...over(RUSTY, 4190, 4400, 58), [4430, 142]], [[4166, -44], ...over(RUSTY, 4190, 4400, 0), [4430, 84]], { rough: 2 }),
    cave([[3930, 32], [3990, 64], [4100, 62], [4176, 18]], [[3930, -44], [4176, -44]]),
    ledge(4408, 150, 200, { skin: 'minaTabua' }), // a ponte de tábuas
    // dali não se vê nem o fim do trilho: parece que a rocha o engoliu
    plug(
      'mina-quarto', 'enter', [[3922, 86], [4110, 86], [4186, 38], ...over(RUSTY, 4190, 4310, 74)],
      [[3922, -72], [4184, -72], ...over(RUSTY, 4190, 4310, -26)], { kind: 'pedra' },
    ),
  ];
  const DEEP = [ // a galeria do canário, a parede oca, o quartinho atrás dela e a galeria funda
    cave(
      [[3700, -128], [3800, -134], [3850, -150], [3920, -196], [4280, -204], [4640, -212], [4654, -216]],
      [[3700, -262], [3860, -262], [3930, -244], [4020, -244], [4090, -262], [4300, -262], [4420, -264], [4654, -278]],
    ),
    cave([[4290, -230], [4352, -230]], [[4290, -362], [4352, -362]], { rough: 0 }),
    cave(
      [
        [4260, -300], [4500, -308], [4780, -322], [4880, -306], [4940, -238], [5090, -236], [5180, -262], [5310, -250], [5390, -204],
        [5720, -178]
      ],
      [
        [4260, -362], [4420, -368], [4640, -394], [4730, -394], [4880, -392], [4990, -372], [5060, -352], [5104, -352], [5126, -430],
        [5206, -436], [5300, -346], [5420, -340], [5520, -320], [5720, -290],
      ],
    ),
    cave([[4674, -216], [4760, -200], [4872, -214]], [[4674, -278], [4872, -278]]),
    cave([[4690, 6], [4784, 2]], [[4690, -278], [4784, -278]], { rough: 2 }), // o respiro da mina, onde moram os canários que fugiram
    ...[[4734, -222], [4690, -166], [4734, -110], [4690, -54]].map(([x, y]) => ledge(x, y, 50, { skin: 'minaToraPoleiro' })),
    cave([[4834, -260], [4872, -260]], [[4834, -392], [4872, -392]], { rough: 0 }),
    plug('mina-canario', 'roll', [[4650, -200], [4678, -200]], [[4650, -282], [4678, -282]], { kind: 'pedra' }),
    plug(
      'mina-oca', 'enter', [[4678, -186], [4682, -186], [4682, 18], [4794, 18], [4794, -186], [4880, -186]],
      [[4678, -302], [4830, -302], [4830, -313], [4880, -313]], { kind: 'pedra' },
    ),
  ];
  const BRAID = [ // a caverna da trança, com a chaminé por onde entra o luar
    cave(
      [[4650, 300], [4900, 306], [5600, 300], [6400, 308], [7010, 290]],
      [
        [4650, 150], [4824, 150], [4828, -60], [5300, -76], [5640, -90], [5700, -290], [5790, -292], [5860, -264], [5930, -264],
        [6010, -298], [6110, -304], [6120, -344], [6330, -346], [6340, -304], [6440, -298], [6530, -256], [6600, -256], [6710, -294],
        [7010, -292],
      ], { open: true, rough: 5 },
    ),
    cave([[5450, 400], [5512, 400]], [[5446, 290], [5516, 290]], { open: true, rough: 6 }),
    ...deck(DISTANT, 4660, 6340), ...deck(NEAR, 4820, 7004),
  ];
  const LAKE = [ // o salão do lago, a passagem debaixo do píer e, no fundo, o baú sem fundo
    cave(
      [[7000, 290], [7300, 306], [7700, 300], [7960, 270]],
      [[7000, -44], [7176, -44], [7180, -400], [7300, -440], [7620, -442], [7704, -402], [7824, -292], [7960, -290]],
      { open: true, rough: 5 },
    ),
    // a passagem: a parede dela acaba no esteio do portal, e dali em diante já é o salão
    cave([[6990, -190], [7100, -196], [7156, -198]], [[6990, -292], [7100, -296], [7190, -440]]),
    cave([[7156, -198], [7190, -200]], [[6990, -292], [7100, -296], [7190, -440]], { open: true }),
    // a casinha do guincho: quem pula para passar por cima do balde bate nela e cai dentro dele
    block([[7108, 80], [7146, 104, 'r'], [7184, 80, 'r']], [[7108, 8], [7184, 8]], { kind: 'pedra' }),
    cave([[7540, -430], [7590, -430]], [[7540, -606], [7590, -606]], { rough: 0 }),
    cave([[7540, -554], [7716, -554]], [[7540, -606], [7716, -606]], { rough: 1 }),
    cave([[7684, -470], [7780, -462], [7892, -474]], [[7684, -606], [7716, -606], [7720, -540], [7892, -540]]),
    cave([[7836, -280], [7884, -280]], [[7836, -540], [7884, -540]], { rough: 0 }),
    // nada disso se vê do lago: o baú parece pousado no fundo, e a tampa do poço por onde se sobe, um pedaço do piso
    plug(
      'mina-bau', 'enter',
      [
        [7534, -441], [7596, -441], [7596, -550], [7678, -550], [7678, -452], [7828, -452], [7828, -291], [7892, -291], [7892, -462],
        [7900, -462]
      ],
      [[7534, -632], [7724, -632], [7724, -566], [7900, -566]], { kind: 'pedra' },
    ),
    ledge(7830, -290, 60, { skin: 'minaPonte' }),
  ];
  const CRYSTALS = [ // a estação da terceira corrida, o salão de cristais e a rampa da boca
    cave([[7950, 270], [8130, 270], [8160, 300]], [[7950, 60], [8160, 60]], { open: true }),
    cave([[7940, -214], [8180, -230]], [[7940, -290], [8180, -300]]),
    cave(
      [[8130, 300], [8600, 310], [9300, 300], [9600, 150], [9720, 0]],
      [
        [8130, 60], [8150, 60], [8154, -300], [8290, -352], [8420, -356], [8620, -378], [8760, -380], [8850, -344], [8950, -344],
        [9060, -386], [9240, -388], [9330, -352], [9420, -352], [9520, -384], [9690, -380], [9694, -226], [9720, -222],
      ], { open: true, rough: 5 },
    ),
    cave([[9700, 0], [9850, 40], [10000, 90]], [[9700, -226], [9760, -210], [9985, -100, 'r'], [10000, -96]], { open: true, rough: 4 }),
    ...deck(THIRD, 8146, 9696),
    ledge(8450, -340, 130, { to: -296, skin: 'minaCristal' }), ledge(8980, -330, 120, { to: -288, skin: 'minaCristal' }),
  ];
  const PIERS = [10062, 10172, 10282]; // o que sobrou da ponte
  const VALLEY = [
    // a cabeceira da ponte, de toras: quem caiu no vale sobe por ela
    block([[10744, -91], [10800, -86]], [[10744, -290], [10800, -290]], { kind: 'madeira' }),
    ...deck(THIRD, 10385, 10756), ...PIERS.map((x) => ledge(x, -114, 64, { skin: 'minaVigaSapata' })),
  ];

  // --- O que há em cada parte ---
  const OWNER = {
    frames: ['minaCoruja1', 'minaCoruja1', 'minaCoruja3', 'minaCoruja1', 'minaCoruja2', 'minaCoruja1', 'minaCoruja3', 'minaCoruja3'],
    rate: 1.4
  };
  const start = [
    scene('minaPilha', 566, 60), thing('small', 640), ...trail('pequi', 480, 4), ...trail('pequi', 664, 5, { arc: 26, on: 60 }),
    thing('birdie', 540),
    scene('minaTabuleta', 806, 330, { up: -118 }), scene(OWNER.frames, 742, 340, { rate: OWNER.rate, flip: true }),
    each('minaPortal', [830, 1010, 1240, 1384], { on: 30 }), each('minaLampiao', [920, 1324, 1562], { on: 30 }),
    scene('minaCabide', 968, 30, { up: 14 }),
    ...[-60, -110, -160, -210, -260].map((y) => at('pequi', 1142, y)),
    thing('sign', 1236, { on: 30, text: 'ENTRE NO VAGONETE. NELE, PULE E ABAIXE COMO SEMPRE' }),
  ];
  const firstRun = [
    rails(FIRST, { legs: true }), thing('minaVagonete', 1480, { track: FIRST, depot: 1420 }), thing('minaCalha', 1480, { y: 18 }),
    beam(FIRST, 2600),
    onTrack('minaPortal', FIRST, [1610, 1790, 1970, 2140, 2305, 2510, 2680, 2826]),
    onTrack('minaLampiao', FIRST, [1700, 1880, 2060, 2220, 2420, 2600, 2780]),
    ...leap(FIRST, 1910, 9), ...along(FIRST, 2330, 6, { up: 16 }), thing('minaMorcegos', 2160, { on: -100, count: 6 }),
  ];
  const lowerGallery = [
    each('minaLampiao', [1230, 1500, 1840, 2330], { on: -296 }), each('minaLampiao', [2640, 2900], { on: -256 }),
    each('minaPortal', [1440, 2380], { on: -290 }), thing('minaPortal', 2800, { on: -256 }),
    ...trail('pequi', 1190, 4, { on: -300 }), thing('worm', 1262, { on: -300 }), thing('worm', 2216, { on: -290 }),
    thing('worm', 2560, { on: -240 }), thing('minaTatuzinho', 1300, { on: -300, to: 1400 }), thing('small', 1420, { on: -290 }),
    thing('float', 1646, { y: -356, width: 64, sinks: 12, skin: 'minaTabuaJangada' }), at('bunch', 1650, -430),
    ...trail('pequi', 1586, 7, { on: -356, up: 40, arc: 14, flat: true }),
    ...trail('pequi', 1912, 8, { on: -330, up: 6 }), thing('mound', 2330, { on: -290 }), thing('minaAranha', 2470, { on: -270 }),
    thing('small', 2660, { on: -260 }),
    ...trail('pequi', 2690, 5, { on: -260 }), thing('minaMorcegos', 2790, { on: -256, count: 4 }),
    scene(['minaSapo1', 'minaSapo1', 'minaSapo1', 'minaSapo2'], 1530, -300, { rate: 3 }),
  ];
  const bucketHall = [
    scene('minaPilha', 3110, -200), scene('minaCabide', 3318, -200, { up: 10 }), thing('mound', 3436, { on: -200 }),
    // rente à parede e tão largo que quem só corre sobe com ele e sai andando na galeria de cima; para a do canário, pula-se por cima
    thing('lift', 3580, { y: -262, to: [3580, 150], width: 136, speed: 320, skin: 'minaTabuaJaula' }),
    ...[-110, -45, 20, 85].map((y) => at('pequi', 3700, y)), at('bunch', 3690, 224),
    ...[[3572, -220], [3606, -178], [3640, -162], [3674, -170], [3706, -204]].map(([x, y]) => at('pequi', x, y)),
    ...trail('pequi', 3728, 3, { on: -200, step: 22 }),
  ];
  const upperGallery = [
    each('minaPortal', [3760, 4264, 4660], { on: 190 }), each('minaLampiao', [3840, 4120, 4330, 4550], { on: 200 }),
    thing('small', 3850, { on: 200 }), ...trail('pequi', 3930, 6, { on: 230, arc: 18 }), thing('mound', 4180, { on: 200 }),
    scene('minaPilha', 4320, 200),
    ...trail('pequi', 4290, 3, { on: 200 }), thing('worm', 4060, { on: 230 }), thing('minaAranha', 4500, { on: 200, long: 30 }),
    rails(RUSTY),
    thing(
      'minaVagonete', 4520,
      { track: RUSTY, toward: -1, end: 4140, shuttle: true, skin: 'minaVelho', throws: [150, 200], returns: [120, 470] }
    ),
    ...along(RUSTY, 4440, 3, { step: -44, up: 26 }), scene('minaQuarto', 4034, -10, { flip: true }),
    thing('minaLampiao', 4024, { on: -10, long: 12, radius: 120, behind: 'mina-quarto' }), scene('minaBateia', 3990, -10),
    thing('bunch', 3956, { on: -10 }),
    thing('sign', 4634, { on: 200, text: 'DOIS TRILHOS: PULE DE UM PARA O OUTRO' }),
  ];
  const canaryGallery = [
    each('minaLampiao', [3790, 4060, 4420], { on: -230 }), each('minaPortal', [3740, 4180], { on: -230 }),
    thing('minaGaiola', 3920, { on: -220 }),
    thing('minaGaiola', 4240, { on: -230 }), thing('minaGaiola', 4590, { on: -230, hollow: 4660 }),
    ...trail('pequi', 3890, 6, { on: -220, arc: 14 }), ...[-292, -322].map((y) => at('pequi', 4321, y)),
    ...trail('pequi', 4380, 3, { on: -230 }), thing('worm', 4120, { on: -230 }),
    scene('minaRespiro', 4737, -240), scene('minaNinho', 4716, -30), scene('minaNinhoFrente', 4716, -30, { front: true }),
    at('bunch', 4762, -88),
    thing(
      'minaViveiro', 4690,
      {
        y: -278, width: 94, tall: 282, behind: 'mina-oca',
        perches: [[84, 58], [9, 113], [86, 169], [19, 113], [77, 239], [18, 211], [30, 85], [60, 85]]
      }
    ),
    ...[[4756, -196], [4712, -140], [4756, -84]].map(([x, y]) => at('pequi', x, y)),
  ];
  const deepGallery = [
    each('minaLampiao', [4450, 5000, 5340], { on: -330 }), thing('minaLampiao', 5600, { on: -270 }),
    each('minaPortal', [4600, 5056], { on: -330 }), thing('minaPortal', 5480, { on: -290 }), thing('small', 4972, { on: -330 }),
    ...trail('pequi', 4720, 7, { on: -340 }), thing('float', 5168, { y: -356, width: 64, sinks: 12, skin: 'minaTabuaJangada' }),
    ...trail('pequi', 5132, 5, { on: -350, up: 36, arc: 16, flat: true }), at('bunch', 5170, -424),
    thing('minaMorcegos', 5560, { on: -270, count: 4 }), thing('worm', 4390, { on: -340 }), thing('worm', 5400, { on: -290 }),
  ];
  const braidHall = [
    rails(DISTANT, { legs: true, far: true }), rails(NEAR, { legs: true }),
    thing('minaVagonete', 4740, { track: DISTANT, id: 'trança-longe', twin: 'trança-perto' }),
    thing('minaVagonete', 4740, { track: NEAR, id: 'trança-perto', depot: 4690, throws: [300, 230] }),
    beam(NEAR, 5220), beam(DISTANT, 5700), beam(NEAR, 6210), ...leap(NEAR, 5020, 7), ...leap(DISTANT, 5530, 7), ...leap(NEAR, 6020, 7),
    ...trail('pequi', 5840, 5, { on: -200 }), thing('small', 5985, { on: -200 }),
    thing('float', 6196, { y: -314, width: 64, sinks: 12, skin: 'minaTabuaJangada' }),
    ...trail('pequi', 6150, 7, { on: -300, up: 38, arc: 20, flat: true }), scene('minaPilha', 6420, -200),
    ...trail('pequi', 6540, 4, { on: -200 }),
    thing('mound', 6730, { on: -200 }), thing('lift', 6876, { y: -293, to: [6876, -44], width: 60, speed: 240, skin: 'minaTabuaJaula' }),
    ...[-230, -170, -110].map((y) => at('pequi', 6906, y)),
  ];
  const lake = [
    thing(
      'minaVagonete', 7150, { track: CABLE, hangs: 46, skin: 'minaBalde', cruise: 330, limits: [250, 440], end: 7930, throws: [240, 240] }
    ),
    rails(CABLE, { cable: true }), thing('minaGuincho', 7108, { y: 8 }), thing('minaPortal', 7128, { on: -250 }),
    ...[7270, 7390, 7510, 7640, 7750].map((x) => thing('float', x - 32, { y: -298, width: 64, sinks: 12, skin: 'minaTabuaJangada' })),
    ...[7270, 7390, 7510, 7640, 7750].map((x) => at('pequi', x + 60, -240)), ...along(CABLE, 7260, 9, { step: 62, up: -4 }),
    scene('minaBauFundo', 7565, -400, { up: 164 }), scene('minaBauFrente', 7565, -400, { up: 164, front: true }),
    thing('minaMaeDoOuro', 7565, { shore: -304, bed: -440 }),
    thing(
      'critter', 7240,
      { to: 7500, on: -400, up: 60, frames: ['minaPeixe1', 'minaPeixe2'], fly: true, wave: 12, speed: 46, mood: 'manso', rate: 6 }
    ),
    thing(
      'critter', 7690,
      { to: 7590, on: -390, up: 64, frames: ['minaPeixe1', 'minaPeixe2'], fly: true, wave: 9, speed: 38, mood: 'manso', rate: 6 }
    ),
    ...trail('pequi', 7564, 3, { on: -500, up: 14, step: 0, rise: 34 }), scene('minaOuro', 7772, -500),
    thing('minaBrilho', 7772, { y: -512, behind: 'mina-bau' }),
    thing('lift', 7838, { y: -540, to: [7838, -290], width: 44, speed: 220, skin: 'minaTabuaJaula' }),
    thing('lift', 7888, { y: -290, to: [7888, 60], width: 58, speed: 240, skin: 'minaTabuaJaula' }),
  ];
  const crystalHall = [
    each('minaLampiao', [8040], { on: -250 }), thing('worm', 8060, { on: -250 }), rails(THIRD, { legs: true }), beam(THIRD, 9180),
    thing('minaBalanca', 9395, { y: railAt(THIRD, 9395) + 94 }), at('bigEgg', 9395, railAt(THIRD, 9395) + 96),
    thing('minaVagonete', 8030, { track: THIRD, depot: 7970, cruise: 450, end: 10690 }), ...leap(THIRD, 8570, 8, 470),
    ...leap(THIRD, 9290, 8, 470).filter(({ x }) => abs(x - 9395) > 30),
    thing('small', 8556, { on: -330 }), ...[8640, 8710, 8780, 8850, 8920].map((x, i) => thing('minaSino', x, { on: -250, degree: i })),
    ...trail('pequi', 8470, 5, { on: -250 }), ...trail('pequi', 8990, 4, { on: -200 }), thing('large', 9500, { on: -300 }),
    thing('minaTatuzinho', 9340, { on: -300, to: 9420 }), ...trail('pequi', 9452, 5, { on: -300, arc: 44, flat: true }),
    thing('lift', 9626, { y: -384, to: [9626, -222], width: 64, speed: 220, skin: 'minaTabuaJaula' }),
  ];
  const valley = [
    thing('minaTapume', 9956, { y: railAt(THIRD, 9956) }),
    ...FLIGHT_OUT.map(([x, y]) => at('pequi', x, y)), ...PIERS.map((x) => thing('minaPilar', x, { y: -114, width: 64 })),
    ...PIERS.map((x) => at('pequi', x + 32, -92)),
    scene(OWNER.frames, 10850, 0, { rate: OWNER.rate }), ...trail('birdie', 10560, 2, { on: 0, step: 90 }), at('bunch', 10410, -400),
  ];

  return {
    id: 'mina', name: 'MINA VELHA', line: 'QUEM ENTRA, SAI VOANDO', caught: 'A MINA DESABOU', secret: { beside: 'gruta', eggs: 24 },
    biome: BIOMA_MINA, hour: [2, 3], dark: 3, sight: 118, bedded: 400, par: 55, gold: 38, kind: 'pedra',
    ground: [
      [0, 30], [120, 14], [300, 0], [752, 0], [752, 126], [778, 146], [796, 190], [838, 212], [866, 258], [922, 282], [956, 326],
      [1040, 350], [2600, 372], [4200, 350], [6000, 366], [8200, 352], [9660, 340], [9760, 312], [9800, 270], [9868, 246], [9900, 194],
      [9958, 164], [9992, 130], [9992, -424], [10100, -432], [10390, -430], [10560, -368], [10700, -290], [10744, -276], [10752, -276],
      [10752, -90], [10830, -84], [11100, -84], [11300, -70], [11560, -40],
    ],
    relief: [...ENTRANCE, ...HEART, ...DEEP, ...BRAID, ...LAKE, ...CRYSTALS, ...VALLEY],
    pools: [
      { x: 1556, width: 246, level: -362 }, { x: 5106, width: 194, level: -362 }, { x: 6116, width: 226, level: -320 },
      { x: 7122, width: 702, level: -304 }, { x: 7590, width: 95, level: -553, base: -606 }, { x: 7684, width: 34, level: -546 },
    ],
    vines: [],
    items: [
      ...start, ...firstRun, ...lowerGallery, ...bucketHall, ...upperGallery, ...canaryGallery, ...deepGallery, ...braidHall, ...lake,
      ...crystalHall, ...valley,
    ],
    eggs: [
      {
        name: 'OVO DO GARIMPEIRO', hint: 'O VAGONETE MAIS VELHO ANDA PARA TRÁS', x: 4060, on: -10, up: 22,
        look: { shell: ['extra9', 'nest', 'nestDark'], mark: 'buritiFruit', pattern: 'listras' },
        hatch: { name: 'JABUTI-LANTERNA', frames: ['minaJabuti1', 'minaJabuti2'] },
      },
      {
        name: 'OVO DO CANÁRIO', hint: 'O CANÁRIO SÓ CANTA ONDE CORRE AR', x: 4714, on: -30, up: 5,
        look: { shell: ['white', 'canaryLight', 'canary'], mark: 'canaryDark', pattern: 'pintas' },
        hatch: { name: 'CANARINHO-DA-MINA', frames: ['minaCanarinho1', 'minaCanarinho2'] },
      },
      {
        name: 'OVO DO LAGO DOURADO', hint: 'A LUZ DO LAGO MERGULHA SEMPRE NUM LUGAR SÓ', x: 7770, on: -500,
        look: { shell: ['glowCore', 'nestLight', 'nest'], mark: 'white', pattern: 'estrela' },
        hatch: { name: 'FILHA-DO-OURO', frames: ['minaFilha1', 'minaFilha2'] },
      },
    ],
    start: { x: 420 }, exit: { x: 10960, y: -84 },
    // o vagonete foge do fogo sozinho: é a folga máxima, curta, que o mantém por perto. Ela só se abre em volta da ponte de tábuas, de onde
    // se volta atrás do vagonete enferrujado. No vale ele anda devagar, para dar tempo de quem caiu subir pela pilha de toras
    fire: {
      from: -730, speed: [[3000, 156], [3600, 131], [4750, 131], [5200, 173], [9700, 173], [10100, 110]],
      maxLead: [[2600, 720], [3400, 1130], [4700, 1130], [5400, 695], [8000, 695], [9600, 620], [10500, 500]],
    },
  };
})();
