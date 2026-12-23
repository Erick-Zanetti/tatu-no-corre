/* =====================================================================================================
   FASE 6: CÂNION DAS CACHOEIRAS
   A fase desce: sai do alto do chapadão e termina no remanso, no fundo do cânion.
     pela borda ... agulhas de pedra, pontes de corda e o vão, com a bruma das quedas para segurar a bola
     pelo rio ..... poços, toras e a galeria que passa atrás das cachoeiras
   ===================================================================================================== */

const FASE_CANION = (() => {
  addGadgets({ ...ENGENHOCAS_CANION.gadgets, ...BICHOS_CANION });
  const FINE = -134, RIVER = -206, DEEP = -300, GREAT = -548, CALM = -760; // a tona de cada poço, do alto para o fundo

  // --- Atalhos da ficha ---
  // Ponte de corda: tábuas que esfarelam, cada uma um pouco mais baixa até o meio do vão
  const planks = (x, y, count, { to = y, sag = 14, step = 50 } = {}) => Array.from({ length: count }, (_, i) => {
    const t = (i + 0.5) / count;
    return thing('canionTabua', x + 2 + i * step, { y: Math.round(lerp(y, to, t) - sag * 4 * t * (1 - t)), width: step - 4 });
  });
  const rope = (x, to, y, end, options) => thing('canionCorda', x, { to, y, end, ...options });
  // a bruma levanta a bola; por cima dela, um véu ralo passa na frente do tatu
  const mist = (x, y, width, tall, drift) => [false, true].map((front) => thing('canionBruma', x, { y, width, tall, front, drift }));
  const fall = (x, y, width, tall, options) => thing('canionQueda', x, { y, width, tall, ...options });
  const back = (sprite, x, y, flip) => thing('canionFundo', x, { y, sprite, flip });
  const decor = (sprite, x, options) => thing('decor', x, { frames: [sprite], ...options });
  // Peixes que derrubam: a traíra ronda no meio da água; a arraia, rente à areia, em volta dos cachos do fundo
  const hunter = (name, x, to, on, options) => thing('canionCacador', x, {
    to, on, fly: true, mood: 'bravo', rate: 6, frames: [1, 2, 3, 4].map((n) => `${name}${n}`), ...options,
  });
  const ray = (x, to, on) => hunter('canionArraia', x, to, on, { up: 3, speed: 32, wave: 2 });
  const trahira = (x, to, on, up) => hunter('canionTraira', x, to, on, { up, speed: 48, wave: 9, pace: 1.5 });
  // flores que brilham, penduradas no teto
  const glow = (x, roof, radius = 62) => thing('lamp', x, { y: roof - 30, radius, skin: 'canionLumeTeto' });

  // Coletável numa altura certa do mapa, sem olhar o que há embaixo: a conta parte do chão plano do abrigo
  const at = (kind, x, y) => thing(kind, Math.round(x), { from: 8560, up: y + 744 });
  // Fileira de pequis de um ponto a outro; "high" a encurva como um pulo
  const row = (x, y, to, end, count, high = 0) => Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1);
    return at('pequi', lerp(x, to, t), lerp(y, end, t) + Exact.sin(t * Math.PI) * high);
  });
  // Fileira no caminho exato de quem se joga dali correndo
  const dive = (x, y, count) => Array.from({ length: count }, (_, i) => {
    const t = 0.13 + i * 0.085;
    return at('pequi', x + 250 * t, y - 750 * t * t);
  });

  // O teto da janela da galeria: uma linha só para o vão e para os dois cantos, senão a luz vaza entre eles
  const LINTEL = [
    [2768, -95], [2777, -93], [2786, -95], [2798, -91], [2807, -94], [2816, -95], [2832, -91], [2846, -95], [2858, -93], [2872, -95],
    [2892, -91], [2908, -95], [2919, -92], [2930, -95], [2941, -93], [2952, -95],
  ];
  // O chão
  const GROUND = [
    [0, 104], [110, 98], [250, 52], [400, 26], [520, 18], [632, 2], [662, -12], [1000, -12], // o chapadão e o riacho
    [1000, -186], [1060, -194], [1170, -194], [1262, -156], [1300, -138], [1396, -138], // poço do véu fino
    [1396, -286], [1460, -298], [1700, -292], [1870, -280], [1980, -232], [2050, -200], // poço das toras e o sumidouro
    [2140, -188], [2260, -195], [2410, -184], [2520, -190], [2600, -190], // praia das borboletas
    [2600, 4], [2680, 10], [2860, 62], [2960, 46], [3056, 14], [3154, 10], [3240, -4], [3340, -2], [3480, 34], [3560, 26], // a mesa
    [3560, -300], [3640, -338], [3840, -340], [3930, -272], [3990, -212], [4060, -211], // garganta das agulhas
    [4060, -400], [4140, -424], [4440, -420], [4540, -340], [4600, -296], // o poço de baixo
    [4680, -280], [4740, -289], [4900, -289], // a poça rasa
    [4900, -34], [4960, -28], [5100, -34], [5200, -42], // o alto da queda das andorinhas
    [5200, -292], [5280, -304], [5600, -300], [5700, -240], [5790, -240], // poço da ponte quebrada
    // a rampa, em cima do túnel do rio
    [5790, -14], [5850, -4], [5940, -18], [6080, -66], [6240, -124], [6320, -146], [6364, -146], [6400, -134],
    // poço grande
    [6400, -764], [6460, -774], [6700, -770], [6800, -720], [6880, -620], [6950, -560], [7010, -540], [7080, -512], [7140, -500],
    // escorrega
    [7190, -500], [7210, -504], [7400, -604, 'r'], [7430, -608], [7470, -598], [7470, -640], [7530, -656], [7710, -742, 'r'], [7750, -746],
    [7790, -738],
    // remanso e abrigo
    [7790, -806], [7860, -826], [8060, -830], [8180, -790], [8250, -756], [8330, -744], [8720, -744], [8900, -722], [9200, -690],
    [9200, -1000], // o mapa vai até aqui embaixo: com o celular em pé, a tela mostra muita rocha debaixo dos pés
  ];

  // Areia por cima do chão, de um ponto dele a outro: praias e fundo dos poços
  const sand = (from, to) => {
    const line = GROUND.filter(
      ([x], i) => x >= from && x <= to && !(x === from && GROUND[i + 1][0] === from) && !(x === to && GROUND[i - 1][0] === to)
    );
    return block(line, line.map(([x, y, shape]) => [x, y - 12, shape]), { kind: 'areia' });
  };

  // Areia que entra numa gruta e se acaba aos poucos
  const lastSand = (x, y, to, end) => block([[x, y], [to, end]], [[x, y - 12], [to, end - 1]], { kind: 'areia' });

  // Boca de gruta num paredão em "x", com a gruta para o lado de "to": o fundo acaba num arco gasto pela água, e não num corte reto
  const mouth = (x, to, roof, floor) => {
    const middle = lerp(roof, floor, 0.45), side = Math.sign(to - x), inOrder = (points) => (side > 0 ? points : [...points].reverse());
    const curve = (from) => inOrder([
      [x, from], [lerp(x, to, 0.3), lerp(from, middle, 0.1)], [lerp(x, to, 0.66), lerp(from, middle, 0.34)],
      [to - side * 3, lerp(from, middle, 0.7)], [to, middle],
    ]);
    const line = (y) => inOrder([[x, y], [to, y]]), back = { back: true, rough: 0 };
    return [
      cave(line(roof), line(floor), { open: true, rough: 0 }), cave(line(roof), curve(roof), back), cave(curve(floor), line(floor), back),
    ];
  };

  return {
    id: 'canion', name: 'CÂNION DAS CACHOEIRAS', short: 'CÂNION', line: 'O RIO SABE O CAMINHO',
    biome: BIOMA_CANION, hour: [0, 0.6], dark: 2, par: 50, gold: 33,
    bedded: 150,
    ground: GROUND,
    relief: [
      sand(1000, 1300), sand(1396, 2600), sand(3560, 3990), sand(4060, 4900), sand(5200, 5790), sand(6400, 6950), sand(7790, 8330),
      // segredo 1: o corredor atrás do véu fino
      cave(
        [[556, -112], [559, -94], [566, -78], [580, -66], [600, -62], [690, -66], [760, -72], [930, -72], [1004, -66]],
        [[556, -116], [660, -116], [860, -120], [1004, -126]],
      ),
      // o fundo do corredor parece o fim dele: o teto desce em curva até o chão
      plug(
        'canion-veu', 'enter',
        [[552, -56], [866, -56]],
        [[552, -126], [820, -128], [829, -118], [835, -103], [840, -88], [849, -76], [866, -68]],
      ),
      // primeira agulha: a laje de cima; o arco por onde o rio passa é desenho, lá atrás
      block([[1296, 4], [1330, 16], [1412, 12]], [[1296, -52], [1350, -46], [1412, -50]]),
      ledge(1650, 10, 110, { skin: 'cume' }), ledge(2014, 0, 120, { skin: 'cume' }),
      // a lasca de pedra que desce para a praia e, na ponta, o tronco deitado: por baixo dele se pula e se sobe
      block([[2190, -10], [2240, -14], [2360, -54], [2386, -62]], [[2190, -48], [2226, -64], [2360, -70], [2386, -67]]),
      ledge(2378, -59, 124, { to: -110, skin: 'arvore' }),
      // a galeria atrás dos véus, a janela e a fenda
      cave(
        // o teto sobe em cúpula em cima da pilha de pedras: dá para pulá-la ou quebrá-la
        [
          [2594, -104], [2700, -98], [2900, -102], [3060, -96], [3200, -104], [3262, -84], [3340, -56], [3404, -62], [3470, -94],
          [3510, -103], [3566, -106],
        ],
        [
          [2594, -190], [2744, -190], [2744, -250], [2800, -262], [2920, -262], [2976, -214], [3000, -192], [3050, -190], [3056, -216],
          [3076, -234], [3132, -238], [3152, -220], [3160, -192], [3300, -188], [3566, -194],
        ],
      ),
      cave(LINTEL, [[2768, -254], [2800, -262], [2920, -262], [2952, -234]], { open: true, rough: 0 }),
      // os cantos da janela, gastos pela água: a parede de fundo volta e desenha um arco
      cave(
        LINTEL.slice(0, 6),
        [[2768, -254], [2771, -204], [2775, -168], [2777, -150], [2784, -142], [2787, -122], [2797, -116], [2803, -104], [2816, -98]],
        { back: true, rough: 0 },
      ),
      cave(
        LINTEL.slice(-5),
        [[2908, -98], [2920, -103], [2926, -116], [2936, -121], [2939, -146], [2945, -152], [2948, -190], [2952, -236]],
        { back: true, rough: 0 },
      ),
      cave([[3056, 80], [3154, 80]], [[3056, -216], [3076, -234], [3132, -238], [3154, -216]], { open: true, rough: 0 }),
      // as paredes da fenda, gastas pela água, engrossam na altura da galeria
      cave(
        [[3056, 14], [3059, -10], [3062, -44], [3068, -72], [3076, -88], [3088, -106]],
        [[3056, -204], [3060, -188], [3066, -162], [3072, -152], [3076, -134], [3088, -112]],
        { back: true, rough: 0 },
      ),
      cave(
        [[3124, -114], [3135, -96], [3143, -76], [3148, -40], [3151, -14], [3154, 10]],
        [[3124, -118], [3134, -134], [3139, -152], [3146, -160], [3150, -192], [3154, -218]],
        { back: true, rough: 0 },
      ),
      // garganta das agulhas, com o arco das araras por cima
      ledge(3680, 28, 110, { skin: 'cume' }), ledge(3812, 190, 420, { skin: 'cume' }), ledge(4100, 34, 110, { skin: 'cume' }),
      ledge(4450, 38, 120, { skin: 'cume' }), ledge(4640, 4, 110, { skin: 'arvore' }),
      // queda das andorinhas: atrás dela, a escada por onde a água do poço seguinte escapa; e, a meia altura, o ninho
      cave(
        // o teto fica alto na entrada: quem pula ali passa por baixo, sem se agarrar na beirada do ninho
        [[4894, -177], [4940, -178], [5010, -181], [5070, -176], [5120, -148], [5160, -136], [5172, -138]],
        [
          [4894, -289], [5012, -289], [5012, -264], [5072, -264], [5072, -239], [5132, -239], [5132, -213], [5172, -213],
        ],
      ),
      ...mouth(5200, 5168, -132, -213), lastSand(4896, -289, 4984, -289),
      // segredo 3: entra-se no ninho por trás da queda. Lá dentro, o chão cede e devolve o tatu à escada; por baixo, ele é rocha firme
      cave([[4896, -92], [4970, -88], [5014, -92], [5034, -100], [5044, -116], [5050, -140]], [[4896, -156], [5050, -156]]),
      cave([[5018, -150], [5050, -150]], [[5018, -190], [5050, -190]], { rough: 0 }),
      plug('canion-piso', 'event', [[5018, -156], [5050, -156]], [[5018, -182], [5050, -179]]),
      plug(
        'canion-ninho', 'enter',
        [[4922, -82], [5056, -82]],
        [[4922, -89], [4938, -94], [4945, -106], [4949, -122], [4955, -140], [4962, -156], [4970, -160], [5056, -160]],
      ),
      // túnel do rio: no meio, o teto entra na água, e só se passa mergulhando
      cave(
        [
          [5786, -146], [5880, -150], [5938, -158], [5966, -188], [5978, -200], [5978, -231], [6026, -234], [6074, -231], [6074, -200],
          [6088, -182], [6112, -158], [6166, -148], [6240, -160], [6300, -172], [6402, -168],
        ],
        [
          [5786, -240], [5876, -250], [5950, -300], [6072, -306], [6156, -262], [6280, -250], [6340, -222], [6370, -210], [6402, -210],
        ],
      ),
      ...mouth(5790, 5830, -142, -245), ...mouth(6400, 6368, -164, -211), lastSand(5786, -240, 5876, -250),
      // segredo 2: o arco no fundo do poço grande, a câmara seca e a chaminé que sobe para trás da queda
      cave([[6300, -700], [6330, -714], [6404, -712]], [[6250, -764], [6404, -764]]),
      cave(
        [[6110, -686], [6113, -664], [6120, -642], [6134, -622], [6158, -612], [6322, -610]],
        [[6110, -690], [6240, -690], [6300, -764], [6322, -764]],
      ),
      cave([[6262, -484], [6330, -478], [6404, -486]], [[6262, -540], [6404, -540]]),
      cave([[6262, -500], [6318, -500]], [[6262, -640], [6318, -640]], { rough: 0 }),
      plug(
        'canion-arco', 'enter',
        [[6106, -604], [6258, -604], [6258, -556], [6322, -556], [6322, -604], [6370, -604]],
        [[6106, -768], [6330, -768], [6338, -754], [6343, -738], [6352, -724], [6370, -712]],
      ),
      plug('canion-camara', 'event', [[6262, -540], [6318, -540]], [[6262, -556], [6318, -556]], { kind: 'pedra' }),
      // trilha das árvores penduradas, por cima do escorrega
      ledge(7150, -330, 100, { skin: 'arvore' }), ledge(7330, -352, 100, { skin: 'arvore' }), ledge(7690, -366, 110, { skin: 'cume' }),
    ],
    pools: [
      { kind: 'water', x: 640, width: 360, level: -4, flow: 60 },
      { kind: 'water', x: 1000, width: 396, level: FINE, flow: 50 },
      { kind: 'water', x: 1396, width: 660, level: RIVER, flow: 70 },
      { kind: 'water', x: 2744, width: 250, level: -196, flow: 50 }, { kind: 'water', x: 3050, width: 110, level: -196 },
      { kind: 'water', x: 3560, width: 500, level: RIVER, flow: 60 }, { kind: 'water', x: 4060, width: 536, level: DEEP, flow: 40 },
      { kind: 'water', x: 4680, width: 332, level: -283 }, // a poça rasa no pé das andorinhas, e a água que escorre pela escada
      { kind: 'water', x: 5012, width: 60, level: -259 }, { kind: 'water', x: 5072, width: 60, level: -234 },
      { kind: 'water', x: 5132, width: 1268, level: RIVER, flow: 90 },
      { kind: 'water', x: 5978, width: 96, level: -238, sunk: 32, flow: 130 }, // o sifão, alagado até o teto
      { kind: 'water', x: 6400, width: 620, level: GREAT, flow: 30 },
      // a passagem alagada e o poço da câmara
      { kind: 'water', x: 6322, width: 78, level: -716, base: -764 }, { kind: 'water', x: 6240, width: 82, level: -700 },
      { kind: 'water', x: 7790, width: 470, level: CALM, flow: 40 },
    ],
    vines: [{ x: 3945, top: 176, bottom: 52, swing: 58, period: 2.8 }, { x: 4700, top: 0, bottom: -262 }],
    items: [
      // --- O que fica atrás: o corpo das agulhas, o arco e as árvores com o pé na terra ---
      back('canionAgulhaA', 1647, -4), back('canionAgulhaB', 2022, -14), back('canionAgulhaC', 2204, -40),
      back('canionAgulhaC', 2424, -98, true), back('canionPortal', 1289, -40), back('canionUltimo', 8436, -744 + 262),
      back('canionArco', 3802, 190), back('canionAgulhaB', 3684, 16), back('canionAgulhaA', 4098, 22, true),
      back('canionAgulhaA', 4452, 26),
      back('canionToco', 4562, 22), back('canionToco', 7072, -312, true), back('canionToco', 7268, -338), back('canionAgulhaA', 7687, -378),
      [[706], [2092, -150], [2548, -150], [4822, -250], [7066, -440], [8396]]
        .map(([x, on]) => decor('canionPalmeira', x, { on, far: true, flip: x % 4 === 0 })),
      [[906], [2196, -150], [4650, -250], [5128], [7142, -440], [8478]].map(([x, on]) => decor('canionSamambaiacu', x, { on, far: true })),
      [330, 3246, 4992].map((x) => decor('canionCanela', x)), [520, 2716, 2992, 5880].map((x) => decor('canionCanelaB', x)),

      // --- Água: quedas, bruma e o que vive nela ---
      fall(1000, FINE, 44, 130, { thin: true }), fall(1396, RIVER, 50, 70), fall(2566, -190, 34, 196, { lip: 0 }),
      fall(2796, -196, 46, 106, { thin: true, lip: 0 }), fall(2884, -196, 36, 106, { thin: true, lip: 0 }),
      fall(3090, -196, 30, 208, { lip: 0 }),
      fall(3562, RIVER, 40, 232), fall(4060, DEEP, 40, 94), fall(4856, -286, 44, 254, { lip: 0 }),
      [[5002, -288, 27], [5062, -263, 27], [5122, -238, 34]].map(([x, y, tall]) => fall(x, y, 11, tall, { lip: -1 })), // a escada
      fall(6400, GREAT, 100, 340),
      fall(8556, -744, 96, 206, { thin: true, lip: 0 }), // o último véu, na boca do abrigo
      mist(1104, FINE, 100, 238), mist(1480, RIVER, 110, 262), mist(2496, -190, 94, 236, 8), mist(3066, -200, 80, 300, 8),
      mist(4270, DEEP, 120, 520),
      mist(4770, -286, 86, 310), mist(5440, RIVER, 110, 244), mist(6990, -548, 90, 254), mist(6264, -700, 52, 200, 0),
      [
        [1000, 396, FINE], [1396, 660, RIVER], [3560, 500, RIVER], [4060, 536, DEEP], [5200, 590, RIVER], [6400, 620, GREAT, 1.4],
        [7790, 470, CALM],
      ]
        .map(([x, width, y, power]) => thing('canionMergulho', x, { y, width, power })),
      [[2490, -190, 150, 24], [3540, RIVER, 130, 22], [4040, DEEP, 150, 24], [6370, GREAT, 330, 60], [8470, -744, 260, 18]]
        .map(([x, y, width, tall]) => thing('canionNevoa', x, { y, width, tall })),
      [
        [1100, 90, -150], [1640, 110, -250], [1810, 80, -250], [3700, 100, -300], [3900, 60, -300], [4240, 120, -380], [4420, 80, -380],
        [5330, 120, -280], [5560, 90, -280],
      ]
        .map(([x, width, on], i) => thing('canionAlga', x, { width, on, count: 5 + (i % 3) * 2, tall: 34 + (i % 4) * 7 })),
      [[6476, 80, 70], [6660, 130, 96], [6760, 60, 60]]
        .map(([x, width, tall]) => thing('canionAlga', x, { width, on: -700, count: 8, tall })),
      thing('canionAlga', 7930, { width: 150, on: -800, count: 9, tall: 36 }),
      [
        [1010, FINE, 250, 60], [1410, RIVER, 520, 90], [3580, RIVER, 380, 120], [4070, DEEP, 440, 120], [5210, RIVER, 520, 90],
        [6410, GREAT, 470, 210], [7800, CALM, 380, 66],
      ]
        .map(([x, y, width, deep]) => thing('canionRaio', x, { y, width, deep })),
      thing('canionArcoIris', 6620, { y: GREAT, radius: 150 }), thing('canionSumidouro', 1992, { y: RIVER }),
      [
        [1010, 1230, -166, 5, 20], [1430, 1960, -252, 8], [2770, 2950, -230, 5, 18], [3600, 3970, -284, 8], [4170, 4530, -366, 8, 40],
        [5230, 5720, -262, 9],
      ]
        .map(([x, to, y, count, tall]) => thing('canionCardume', x, { to, y, count, tall })),
      thing('canionCardume', 6500, { to: 6830, y: -660, count: 10, tall: 60 }),
      thing('canionCardume', 7830, { to: 8170, y: -800, count: 7 }),
      // nenhum deles ronda onde se cai na água: quem despenca afunda até o chão e só volta à tona uns 150 px adiante
      ray(1690, 1810, -250), ray(4330, 4450, -380), ray(5290, 5390, -280), ray(6540, 6640, -700),
      trahira(3810, 3910, -300, 76), trahira(6440, 6560, -700, 118),
      [[1396, 2056, -230], [2744, 2994, -210], [3560, 4596, -230], [5200, 6100, -215], [6400, 7020, -560]]
        .map(([x, to, y]) => thing('canionLimpido', x, { to, y })),
      thing('canionPiracema', 4128, { y: DEEP, width: 72 }), thing('canionPiracema', 1470, { y: RIVER, width: 60, count: 2 }),
      [0, 0.36, 0.7].map((phase) => thing('canionTora', 1450, { to: 1960, y: RIVER + 2, phase })),
      [0, 0.5].map((phase) => thing('canionTora', 3590, { to: 4066, y: RIVER + 2, phase, falls: 92 })),
      thing('canionEscorrega', 7196, { to: 7466, on: -460 }), thing('canionEscorrega', 7474, { to: 7786, on: -620 }),

      // --- Pontes de corda ---
      rope(1754, 2018, 11, 1), planks(1762, 10, 5, { to: 0 }),
      rope(5196, 5404, -41, -46, { loose: 1 }), planks(5202, -42, 4, { to: -46 }),
      rope(5606, 5794, -42, -14, { loose: -1, sag: 6 }), planks(5610, -40, 3, { to: -20, sag: 6 }),
      rope(7428, 7694, -352, -365), planks(7434, -354, 5, { to: -366 }),

      // --- O chapadão e o véu fino ---
      trail('pequi', 474, 3, { step: 34 }), thing('small', 606), thing('obstacle', 800, { sprite: 'canionMatacoes' }),
      row(744, 22, 856, 22, 4, 60),
      thing('sign', 934, { text: 'NA BRUMA, ENROLE-SE NO AR: ELA SOBE COM VOCÊ' }),
      row(1020, 26, 1104, 60, 3, 12), row(1154, -40, 1154, 110, 5), row(1212, 108, 1290, 50, 3, 6), // pela borda
      row(1240, -118, 1390, -122, 4), // pelo rio
      // o véu deixa ver
      row(1050, -112, 854, -106, 6), thing('lamp', 944, { on: -80, radius: 64, skin: 'canionLume' }), glow(740, -71, 54),
      at('worm', 690, -116),
      thing('critter', 1080, {
        to: 1236, fly: true, up: 53, wave: 1, speed: 36, rate: 4, mood: 'manso', frames: ['canionLontraNada1', 'canionLontraNada2'],
      }),

      // --- Agulhas e ponte, em cima; toras, embaixo ---
      row(1535, -130, 1535, 50, 5), thing('canionCasal', 1716), row(1786, 36, 1992, 26, 5, -12), row(2130, 36, 2196, 28, 3, 32),
      trail('pequi', 2270, 5, { step: 44, on: 60 }), row(1500, -178, 1890, -178, 6), at('bunch', 1700, -286), at('bunch', 1360, 14),

      // --- Praia das borboletas ---
      thing('canionPanapana', 2316, { on: -150, width: 124, count: 22 }), thing('capy', 2236, { on: -150 }),
      thing('capy', 2446, { on: -150 }), decor('canionConcha', 2262, { on: -150, up: -72 }),
      thing('decor', 2044, { on: -150, frames: ['canionGarca1', 'canionGarca1', 'canionGarca2'], rate: 0.7 }),
      thing('decor', 2140, { on: -150, frames: ['canionLontra1', 'canionLontra2', 'canionLontra3', 'canionLontra4'], rate: 1.1 }),
      row(2543, -140, 2543, 20, 4),

      // --- A mesa ---
      trail('pequi', 2660, 4, { step: 42 }), thing('obstacle', 2868, { sprite: 'canionMandacaru' }), row(3050, 40, 3160, 36, 4, 38),
      thing('critter', 3236, {
        to: 3392, speed: 26, rate: 5, mood: 'mola', power: 600, frames: ['tamandua1', 'tamandua2', 'tamandua3', 'tamandua4'],
      }),
      thing('small', 3486), decor('canionConcha', 2712, { up: -66 }), decor('canionEspinha', 3440, { up: -84 }), at('birdie', 3380, 2),

      // --- A galeria, por trás dos véus ---
      thing('lamp', 2648, { on: -150, skin: 'canionLume' }), glow(2722, -99), glow(3012, -98), glow(3236, -103), glow(3478, -101),
      row(2690, -174, 2734, -174, 2), row(2800, -182, 2930, -182, 4), at('bunch', 2862, -258), row(3132, -150, 3132, -10, 4),
      trail('pequi', 3200, 3, { step: 40, on: -150 }), trail('pequi', 3410, 2, { step: 40, on: -150 }), thing('mound', 3352, { on: -150 }),
      thing('worm', 3520, { on: -150 }),

      // --- Garganta das agulhas ---
      row(3580, 66, 3684, 62, 4, 32), row(3806, 70, 3930, 84, 4, 20), row(3974, 92, 4098, 66, 4, 20), // de uma agulha a outra, pelo cipó
      // o arco
      row(4330, -210, 4330, 204, 8), row(4190, 206, 3980, 206, 5), thing('bigEgg', 3896, { on: 260 }),
      thing('canionCasal', 4080, { on: 260, near: 230 }),
      row(4590, 62, 4650, 36, 2, 0), row(4700, -40, 4700, -230, 4),
      row(3640, -182, 3960, -182, 5), at('bunch', 3780, -334), at('bunch', 4310, -418), row(4200, -276, 4520, -276, 5),

      // --- Queda das andorinhas ---
      trail('pequi', 4630, 3, { on: -250, step: 40 }), row(4813, -230, 4813, 10, 6),
      thing('canionBando', 4870, {
        y: -130, count: 8, pace: 10,
        loop: [[-340, 60], [-240, 118], [-100, 60], [0, -6], [84, -12], [140, 0], [96, 16], [10, 12], [-110, -32], [-250, -16]],
      }),
      decor('canionNinho', 4946, { on: -130, up: 30 }), decor('canionNinho', 4982, { on: -130, up: 38 }), glow(5012, -92, 44),
      thing('sensor', 4994, { y: -156, width: 24, tall: 60, id: 'canion-piso' }),
      trail('pequi', 5030, 4, { step: 38 }), decor('canionFolhaPedra', 5120, { up: -72 }),
      glow(4964, -178), glow(5112, -152, 54), row(4920, -262, 4992, -262, 3), row(5030, -226, 5186, -178, 5, 22), // a escada

      // --- A ponte quebrada e a rampa; embaixo, o túnel do rio ---
      row(5226, -14, 5380, -18, 4, -8), row(5495, -140, 5495, 30, 5), row(5550, 30, 5620, 0, 3, 8), row(5680, -6, 5770, 8, 3, -4),
      trail('pequi', 5846, 3, { step: 36 }), thing('small', 5956), trail('pequi', 6030, 7, { step: 46 }), thing('mound', 6140),
      thing('mound', 6184),
      decor('canionTrepadeira', 5788, { on: -100, up: 104 }), decor('canionEspinha', 5990, { up: -88 }),
      row(5250, -180, 5730, -180, 7), at('bunch', 5420, -296), glow(5866, -149), glow(6172, -148), glow(6324, -171),
      row(5830, -188, 5926, -190, 3), row(5964, -232, 6092, -226, 5, -42), row(6136, -188, 6350, -188, 5), // o sifão no meio do túnel
      thing('canionCardume', 5890, { to: 6124, y: -270, count: 4, tall: 14 }),

      // --- A grande queda e o que há embaixo dela ---
      dive(6404, -124, 8), at('bunch', 6580, -768), thing('canionBolhas', 6406, { y: -738, level: GREAT, reach: 110 }),
      thing('sensor', 6180, { y: -700, width: 30, tall: 90, id: 'canion-camara' }), glow(6150, -613, 58),
      thing('lamp', 6222, { on: -640, skin: 'canionLume' }),
      thing('worm', 6190, { on: -640 }), row(6290, -650, 6290, -500, 5), row(6330, -524, 6384, -524, 3),

      // --- Escorrega, embaixo; árvores penduradas, em cima ---
      trail('pequi', 6964, 3, { step: 36, on: -480 }), row(7035, -470, 7035, -306, 5), row(7170, -312, 7230, -312, 2),
      row(7262, -304, 7332, -326, 3, 22),
      row(7460, -330, 7670, -342, 5, -6), at('bunch', 7752, -364), dive(7802, -348, 7),
      trail('pequi', 7230, 5, { step: 46, on: -440 }), thing('mound', 7352, { on: -460 }), // no meio do escorrega, para a bola quebrar
      trail('pequi', 7510, 6, { step: 44, on: -600 }),
      decor('canionConcha', 7330, { on: -440, up: -74 }), decor('canionFolhaPedra', 7612, { on: -600, up: -84 }),

      // --- O remanso ---
      thing('decor', 8262, { frames: ['canionGarca1', 'canionGarca1', 'canionGarca2'], rate: 0.6 }), thing('capy', 8296),
      thing('critter', 8340, { to: 8386, speed: 7, rate: 2, mood: 'manso', frames: ['canionTartaruga1', 'canionTartaruga2'] }),
      trail('pequi', 8330, 4, { step: 44 }),
    ],
    eggs: [
      {
        name: 'OVO DO VÉU', hint: 'O VÉU MAIS FINO DEIXA PASSAR A LUZ', x: 596, on: -80,
        look: { shell: ['poolShine', 'poolLight', 'poolMid'], mark: 'white', pattern: 'ondas' },
        hatch: { name: 'ARARINHA', frames: ['canionArarinha1', 'canionArarinha2'] },
      },
      {
        name: 'OVO DO FUNDO', hint: 'NEM TODA BOLHA SOBE DO MESMO LUGAR', x: 6142, on: -640,
        look: { shell: ['hatLeatherLight', 'hatLeather', 'hatLeatherDark'], mark: 'sproutLight', pattern: 'rede' },
        hatch: { name: 'BARBICHINHA', frames: ['canionTartaruguinha1', 'canionTartaruguinha2'] },
      },
      {
        name: 'OVO DAS ANDORINHAS', hint: 'ELAS ENTRAM NA ÁGUA E NÃO SE MOLHAM', x: 4994, on: -130,
        look: { shell: ['white', 'cloud', 'cloudDark'], mark: 'tamanduaDark', pattern: 'anel' },
        hatch: { name: 'ANDORINHÃO', frames: ['canionAndorinhinha1', 'canionAndorinhinha2'] },
      },
    ],
    start: { x: 420 }, exit: { x: 8560, y: -744 },
    // o fogo aperta na borda, perde força na garganta molhada, onde se explora o poço grande, e volta a correr no fim
    fire: { // folgado onde um ovo pede tempo, na largada e no poço grande, e perto na reta final, para se entrar no abrigo vendo o fogo
      from: -830, speed: [[300, 116], [1200, 138], [4000, 144], [5000, 130], [6200, 130], [7000, 160]],
      maxLead: [[700, 1200], [1700, 920], [4900, 920], [5800, 1180], [6900, 920], [7500, 920], [8200, 450]],
    },
    gaze: [ // na borda, a câmera olha para o vão; na grande queda, para o poço
      { x: 900, width: 1240, low: -60, high: 110, down: 0.22 }, { x: 3560, width: 1340, low: -40, high: 130, down: 0.22 },
      { x: 6250, width: 420, low: -520, high: 40, down: 0.42 }, { x: 7120, width: 680, low: -420, high: -240, down: 0.13 },
    ],
  };
})();
