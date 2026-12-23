/* =====================================================================================================
   FASE SECRETA: O ARRAIAL
   A noite de festa em que alguém soltou um balão. Ele sobe do largo, cai no paiol, e dali o fogo sai atrás do tatu.
     por cima ... varais de bandeirinhas, telhados, a torre da igreja, a roda-gigante e os balões amarrados
     por baixo .. o porão da venda, a ladeira, o depósito de fogos por dentro e o canal do milharal
   ===================================================================================================== */

const FASE_ARRAIAL = (() => {
  addGadgets({ ...ENGENHOCAS_ARRAIAL.gadgets, ...HISTORIA_ARRAIAL.gadgets, ...BICHOS_ARRAIAL.gadgets });
  const YARD = -44, STREET = 76, FAIR = -210, FIELD = -200, CANAL = -238, HOME = -250; // o chão de cada lugar

  // --- Atalhos da ficha ---
  const LOOSE = { posts: [false, false] }; // varal amarrado nas casas, sem poste
  const rope = (x, y, to, end, options) => thing('arraialVaral', x, { y, to, end, seed: x % 5, ...options });
  const rocket = (x, options) => thing('arraialFoguete', x, options);
  const balloon = (x, y, options) => thing('arraialBalao', x, { y, look: x % 4, ...options });
  // Enfeite com o pé no chão, e enfeite com o canto de cima, à esquerda, num ponto certo do mapa
  const decor = (sprite, x, options) => thing('decor', x, { frames: [sprite], ...options });
  const sizeOf = (sprite) => CASAS_ARRAIAL.sizeOf(sprite) ?? COISAS_ARRAIAL.sizeOf(sprite) ?? BICHOS_ARRAIAL.sizeOf(sprite);
  const hang = (sprite, left, top, options) => {
    const [width, height] = sizeOf(sprite);
    return thing('arraialEnfeite', left + width / 2, { y: top - height + SINK, frames: [sprite], ...options });
  };
  const FAR = { far: true }, lantern = (x, y, radius = 92) => thing('lamp', x, { y, radius, skin: 'arraialLampiao' });
  // Pequi, ou outro coletável, numa altura certa do mapa; e fileiras de um ponto a outro, que "high" encurva como um pulo
  const at = (kind, x, y) => thing(kind, Math.round(x), { from: 9040, up: y - HOME });
  const row = (x, y, to, end, count, high = 0) => Array.from({ length: count }, (_, i) => {
    const t = i / (count - 1); return at('pequi', lerp(x, to, t), lerp(y, end, t) + Exact.sin(t * Math.PI) * high);
  });
  const critter = (who, x, options) => thing('arraialBicho', x, { who, ...options });
  const UNDER = { far: false, flees: null, on: -100 }, GONE = { flees: 'arraial-fogo', near: 300 }; // quem está embaixo da terra só dança
  // Telhado de duas águas: beirais em "y", cumeeira "rise" px acima
  const gable = (x, y, width, rise) => {
    const half = Math.round(width / 2), skin = 'arraialTelha';
    return [ledge(x, y, half, { to: y + rise, skin }), ledge(x + half, y + rise, width - half, { to: y, skin })];
  };
  // Telhado do depósito: dentes de serra de "from" a "to"
  const teeth = (from, to, low, high, wide) => {
    const points = [];
    for (let x = from; x < to; x += wide) points.push([x, low], [Math.min(to, x + wide), high, 'r']);
    return points;
  };
  // A roda-gigante inteira: a armação e as cadeiras
  const wheel = (x, y, radius, seats) => [
    thing('arraialRoda', x, { y, radius, seats, on: y - radius }),
    Array.from({ length: seats }, (_, i) => thing('arraialCadeira', x, { y, radius, share: i / seats })),
  ];

  return {
    id: 'arraial', name: 'O ARRAIAL', line: 'A NOITE EM QUE TUDO COMEÇOU', moral: 'BALÃO BONITO É O QUE NÃO SOBE',
    secret: { beside: 'campo', eggs: 12 }, biome: BIOMA_ARRAIAL,
    hour: [2, 2], dark: 2, par: 50, gold: 30,
    ground: [
      // do alto da entrada se vê a festa inteira; depois, o largo
      [0, 132], [150, 112], [320, 88], [540, 82], [660, 80], [880, 0], [1640, 0],
      [1800, -10], [2060, YARD], [2720, YARD], // o paiol
      [2720, STREET], [3040, STREET], [3130, 98], [3330, 98], [3480, 84], // a rua de cima
      [3480, 0], [3530, 0], [3570, 22, 'r'], [3780, 22], [3820, 0, 'r'], [3940, 0], // o largo da igreja
      // a ladeira e o depósito
      [3960, 0], [4240, -64, 'r'], [4330, -70], [4640, -150, 'r'], [4730, -156], [4960, -206, 'r'], [5080, FAIR], [6240, FAIR],
      [6340, FIELD], [6500, FIELD], // o milharal, com o canal aberto em três lugares
      [6500, -280], [6620, -280], [6620, -198], [6740, -174], [6880, -174], [7000, -196],
      [7000, -284], [7120, -284], [7120, -194], [7250, -186], [7400, -158], [7530, -162], [7580, -176],
      [7580, -300], [7700, -300], [7790, -280], [7950, -196, 'r'], [7980, -196],
      [8240, -90], [8310, -86], [8880, HOME, 'r'], [8960, HOME], [9180, HOME], [9320, -240], [9640, -222], // a última descida
    ],
    relief: [
      // --- O largo ---
      ledge(546, 150, 96, { skin: 'arraialToldo' }), ledge(1004, 106, 124, { skin: 'arraialToldoAzul' }),
      block([[1030, 34], [1038, 34]], [[1030, -8], [1038, -8]], { kind: 'madeira' }),
      block([[1094, 34], [1102, 34]], [[1094, -8], [1102, -8]], { kind: 'madeira' }),
      cave([[1038, 2], [1094, 2]], [[1038, -214], [1094, -214]], { rough: 0 }), // da tina se desce à cisterna
      cave([[1090, -166], [1130, -166], [1190, -118], [1240, -80]], [[1090, -214], [1190, -214], [1240, -170]]),
      cave([[1230, -88], [1280, -68], [1400, -64], [1476, -84]], [[1230, -178], [1256, -158], [1476, -158]]),
      cave([[1386, 2], [1428, 2]], [[1386, -158], [1428, -158]], { rough: 0 }),
      plug('arraial-tina', 'enter', [[1038, -2], [1094, -2]], [[1038, -20], [1094, -20]], { kind: 'madeira' }),
      plug('arraial-poco', 'event', [[1386, 0], [1428, 0]], [[1386, -9], [1428, -9]], { kind: 'madeira' }),
      ledge(1160, 44, 170, { skin: 'arraialPalco' }), ledge(1172, 132, 146, { skin: 'arraialCoreto' }),
      ledge(1306, -136, 46, { skin: 'arraialCogumelo' }),

      // --- O muro, o porão da venda e a rua de cima ---
      ledge(2430, 10, 76, { skin: 'arraialCarroca' }),
      block([[2720, STREET], [2760, STREET]], [[2720, 0], [2760, 0]], { kind: 'pedra' }),
      cave(
        [[2716, 16], [2790, 8], [2880, -12], [3220, -12], [3330, 12], [3484, 56]],
        [[2716, YARD], [2790, -50], [2880, -96, 'r'], [3240, -96], [3484, 0, 'r']],
      ),
      cave([[3086, -90], [3134, -90]], [[3086, -150], [3134, -150]], { rough: 0 }),
      plug('arraial-adega', 'dig', [[3086, -96], [3134, -96]], [[3086, -112], [3134, -112]]),
      gable(2776, 146, 140, 24), ledge(2990, 162, 140, { skin: 'arraialTelha' }), gable(3204, 166, 140, 26),

      // --- O largo da igreja ---
      gable(3556, 98, 134, 36), ledge(3690, 236, 58, { skin: 'arraialTelha' }), ledge(3858, 318, 44, { skin: 'arraialPremio' }),

      // --- As casas da ladeira ---
      gable(4060, 60, 130, 24), gable(4290, 24, 130, 24), gable(4560, -46, 130, 24), gable(4800, -92, 130, 24),

      // --- O depósito de fogos ---
      ledge(5236, -166, 48, { skin: 'arraialCaixa' }), ledge(5254, -120, 46, { skin: 'arraialToldo' }),
      cave([[5300, -80], [6180, -80]], [[5300, FAIR], [6180, FAIR]], { back: true, rough: 0 }),
      block(teeth(5300, 5560, -84, -50, 130), [[5300, -98], [5560, -98]], { kind: 'madeira' }),
      block(teeth(5640, 5900, -84, -50, 130), [[5640, -98], [5900, -98]], { kind: 'madeira' }),
      block(teeth(5980, 6180, -84, -50, 100), [[5980, -98], [6180, -98]], { kind: 'madeira' }),
      block([[5300, -90], [5310, -90]], [[5300, -148], [5310, -148]], { kind: 'madeira' }),
      plug('arraial-parede', 'roll', [[6166, -98], [6180, -98]], [[6166, FAIR], [6180, FAIR]], { kind: 'madeira' }),
      ledge(5450, -156, 84, { skin: 'arraialCaixa' }), ledge(5790, -148, 84, { skin: 'arraialCaixa' }),

      // --- O milharal: o canal passa por baixo ---
      cave([[6616, -216], [6800, -212], [7004, -216]], [[6616, -280], [7004, -284]]),
      cave([[7116, -216], [7350, -218], [7584, -226]], [[7116, -284], [7584, -300]]),
      ledge(7188, -146, 86, { skin: 'arraialFeno' }), ledge(7446, 124, 60, { skin: 'arraialGalho' }),
      ledge(7690, -196, 230, { skin: 'arraialCaixa' }),
    ].flat(),
    pools: [
      { kind: 'water', x: 1038, width: 56, level: 28 }, { kind: 'water', x: 1094, width: 170, level: -166, flow: 60 },
      { kind: 'water', x: 6500, width: 1350, level: CANAL, flow: 90 },
    ],
    vines: [],
    items: [
      // --- O largo da festa ---
      decor('arraialArco', 400, FAR), thing('sign', 500, { text: 'ROLE NO FOGUETE E SUBA!' }),
      hang('arraialBarracaMilho', 546, 150, FAR), rope(642, 148, 906, 98, { posts: [false, true] }), rope(906, 98, 1004, 104, LOOSE),
      rocket(872, { power: 700, tone: 3, reach: 200 }), thing('arraialFogueira', 966),
      critter('Raposa', 662), critter('Gamba', 742, { flip: true }), critter('Seriema', 790, { flip: true }),
      hang('arraialPescaria', 1004, 106, FAR), hang('arraialTina', 1029, 30, { front: true }),
      hang('arraialCoretoCorpo', 1160, 132, FAR),
      critter('Sanfoneiro', 1202, { y: 44, still: true }), critter('Zabumbeiro', 1246, { y: 44, still: true }),
      critter('Triangueiro', 1294, { y: 44, still: true }), rope(1318, 128, 1500, 76, { posts: [false, true] }),
      decor('arraialPoco', 1407, FAR),
      thing('sensor', 1290, { y: -166, width: 30, tall: 90, id: 'arraial-poco' }),
      thing('lift', 1388, { y: -154, to: [1388, 8], width: 38, speed: 130, skin: 'arraialBalde' }), lantern(1270, -96), lantern(1366, -92),
      hang('arraialLanterninhas', 1246, -84), hang('arraialNenufar', 1130, -159), hang('arraialNenufar', 1202, -159),
      critter('Sapo', 1276, UNDER), critter('Sapo', 1366, { ...UNDER, flip: true }),
      critter('Sanfoneiro', 1450, { ...UNDER, still: true, flip: true }),
      critter('Raposa', 1532, { still: true }), critter('Seriema', 1590, { still: true, flip: true }),
      critter('Gamba', 1660), critter('Coruja', 1692, { flip: true }), critter('Sapo', 1724), critter('Seriema', 1756, { flip: true }),
      trail('pequi', 700, 4, { step: 38, on: 90 }), row(908, 92, 1058, 160, 5, 48), row(1196, 150, 1298, 150, 4),
      row(1348, 146, 1480, 100, 4), row(1066, -52, 1066, -150, 4),
      row(1120, -186, 1216, -160, 3), trail('pequi', 1640, 3, { step: 40 }),
      thing('arraialBalaoGrande', 1560, { y: 6, hover: [1960, 122], crash: [2230, 62], wakes: 1150, drops: 1650 }),

      // --- O balão cai no paiol ---
      thing('arraialPaiol', 2230), thing('mound', 1770), thing('mound', 2400),
      trail('pequi', 1860, 6, { step: 42 }), trail('pequi', 2190, 3, { step: 40, on: 0 }),
      thing('sensor', 2440, { y: -300, tall: 900, id: 'arraial-fogo', sound: 'ignite' }),

      // --- O muro e as duas ruas ---
      decor('arraialCarro', 2472, { on: 0 }), rope(2500, 42, 2770, 142), rocket(2620, { power: 860, tone: 0, reach: 250 }),
      rope(2918, 146, 2990, 160, LOOSE), rope(3130, 160, 3204, 166, LOOSE), rope(3346, 166, 3556, 100, { posts: [true, false] }),
      hang('arraialSoleira', 2708, YARD), hang('arraialAdega', 2716, 78), hang('arraialDegrau', 3464, 0), hang('arraialSaida', 3450, 87),
      hang('arraialCasaRosa', 2776, 170, FAR), hang('arraialVenda', 2990, 162, FAR), hang('arraialCasaAzul', 3204, 192, FAR),
      decor('arraialPipa', 2912, { on: -40 }), decor('arraialPipas', 3030, { on: -40 }), decor('arraialDespensa', 3184, { on: -40 }),
      decor('arraialSacos', 3214, { on: -40 }),
      hang('arraialVarao', 2990, -12), lantern(2806, -14), lantern(2960, -40), lantern(3140, -40), lantern(3350, 0),
      row(2524, 64, 2748, 152, 6), row(2820, 176, 2870, 176, 2), row(3024, 178, 3096, 178, 3), row(3250, 196, 3300, 196, 2),
      trail('pequi', 3060, 3, { step: 34, on: 130 }),
      row(2690, -28, 2800, -36, 4), trail('pequi', 2850, 3, { step: 36, on: -40 }), row(3110, -34, 3110, -80, 3),
      trail('pequi', 3230, 7, { step: 38, on: 40 }),
      thing('arraialBombinhas', 2940, { width: 77, on: 100 }), rocket(3160, { power: 640, tone: 2, reach: 220, on: 130 }),
      [2946, 2976].map((x) => thing('mound', x, { on: -60 })), thing('bigEgg', 3110, { on: -140 }),

      // --- O largo da igreja ---
      hang('arraialIgreja', 3550, 252, FAR), rocket(3512, { power: 780, tone: 1, reach: 240 }),
      row(3548, 116, 3664, 208, 5, 26), at('pequi', 3719, 268), row(3764, 250, 3850, 256, 4), row(3910, 240, 4110, 112, 6),
      trail('pequi', 3800, 3, { step: 36, on: 40 }),
      thing('arraialSino', 3719, { y: 168, power: 640 }), rope(3748, 236, 3880, 246, LOOSE),
      critter('Gamba', 3606, { ...GONE, on: 60 }), critter('Raposa', 3786, GONE), critter('Seriema', 3916, GONE),
      critter('Coruja', 4125, { ...GONE, y: 84, still: true }),
      thing('arraialMastro', 3880, { on: 20, top: 318 }), rope(3880, 246, 4126, 88, LOOSE),

      // --- A ladeira ---
      hang('arraialCasaBranca', 4060, 84, FAR), hang('arraialCasaVerde', 4290, 48, FAR), hang('arraialCasaAmarela', 4560, -22, FAR),
      hang('arraialCasaCoral', 4800, -68, FAR),
      thing('arraialBuscape', 3816, { to: 3930, on: 20, tone: 1 }), thing('large', 4706, { on: -120 }),
      trail('pequi', 3976, 7, { step: 40, on: 20 }), row(4148, 98, 4190, 80, 2), row(4330, 58, 4378, 58, 2), at('pequi', 4490, 60),
      at('pequi', 4490, 92), trail('pequi', 4520, 9, { step: 42, on: -90 }),
      row(4600, -12, 4650, -12, 2), row(4712, -32, 4790, -74, 3), row(4840, -58, 4890, -58, 2),
      rocket(4262, { power: 640, tone: 1, reach: 200, on: -40 }), rocket(4880, { power: 860, tone: 2, reach: 240, on: -160 }),
      [4430, 4458].map((x) => thing('mound', x, { on: -60 })),
      rope(4192, 60, 4290, 26, LOOSE), balloon(4490, 26, { on: -60 }), rope(4692, -46, 4800, -90, LOOSE),

      // --- A roda-gigante e o depósito ---
      critter('Sapo', 5040, GONE), critter('Raposa', 5214, GONE), wheel(5104, -66, 84, 6), hang('arraialPilha', 5236, -166),
      hang('arraialEstoqueA', 5450, -156), hang('arraialEstoqueB', 5790, -148),
      hang('arraialJanelao', 5342, -116), hang('arraialJanelao', 5686, -112), hang('arraialJanelao', 5916, -112),
      hang('arraialJanelao', 6060, -112), hang('arraialCartaz', 5396, -112),
      decor('arraialPolvora', 5562, { on: -170 }), decor('arraialPolvora', 6030, { on: -170 }),
      decor('arraialPolvora', 6058, { on: -170 }), lantern(5500, -124, 80), lantern(5840, -118, 80),
      at('bunch', 5104, 34), row(5226, -58, 5290, -50, 3, 20), row(5380, -52, 5420, -38, 2), row(5510, -50, 5548, -36, 2),
      row(5574, -28, 5626, -28, 3, 16), row(5720, -50, 5760, -36, 2), row(5850, -50, 5888, -36, 2),
      row(5914, -28, 5966, -28, 3, 16), row(6030, -50, 6068, -36, 2), trail('pequi', 5474, 3, { step: 34, on: -190 }),
      at('bunch', 5808, -128), trail('pequi', 5830, 3, { step: 36, on: -190 }), trail('pequi', 6206, 5, { step: 40 }),
      rocket(5600, { power: 820, tone: 0, reach: 230, on: -150 }),
      thing('arraialBombinhas', 5690, { width: 119, on: -170 }), thing('mound', 5960, { on: -180 }),
      thing('arraialPavio', 5320, {
        path: [[5320, -112], [6156, -112], [6164, -190]], wakes: 5330, speed: 262, id: 'arraial-bum', opens: 'arraial-parede',
        pops: [[5480, -20, 0], [5680, 10, 1], [5870, -10, 2], [6060, 0, 3]],
      }),
      thing('arraialSalva', 6090, {
        y: -96, waits: 'arraial-bum',
        shots: [
          [0, 150, -52, 3, 84], [0.25, 290, -22, 0, 60, 'anel'], [0.6, 170, -44, 2, 78], [0.95, 310, -58, 1, 70, 'estrela'],
          [1.3, 190, -24, 0, 80], [1.7, 310, -40, 3, 86, 'chorao'], [2.1, 170, -30, 1, 66, 'anel'], [2.5, 290, -46, 2, 84],
        ],
      }),

      // --- O milharal ---
      rocket(6440, { power: 760, tone: 1, reach: 230 }), balloon(6650, -88, { on: -150 }), balloon(6850, -66, { on: -150 }),
      balloon(7056, -84, { on: -150 }),
      [[6608, -280], [6986, -284], [7106, -284], [7566, -300]].map(([x, y]) => hang('arraialSoleira', x, y)), // nas bocas da galeria
      hang('arraialFardos', 7184, -168, FAR), rocket(7240, { power: 640, aim: 262, tone: 3, reach: 200, id: 'arraial-acende', on: -140 }),
      row(6676, -48, 6824, -28, 5, 34), row(6880, -36, 7030, -46, 5, 34), row(7082, -46, 7178, -110, 4, 26),
      row(7262, -66, 7390, -34, 4, 26), trail('pequi', 6700, 2, { step: 34, on: -160 }), trail('pequi', 6890, 3, { step: 38, on: -160 }),
      thing('small', 7336, { on: -150 }), trail('pequi', 7380, 3, { step: 40, on: -150 }), row(6560, -252, 7080, -262, 9),
      row(7180, -260, 7560, -266, 6), row(7650, -264, 7740, -262, 3), trail('pequi', 7720, 2, { step: 32 }),
      trail('pequi', 7900, 8, { step: 42 }),
      thing('arraialBuscape', 6256, { to: 6380, tone: 2 }), thing('arraialBuscape', 8232, { to: 8326, tone: 3 }),
      hang('arraialArvore', 7400, 200, FAR), decor('arraialEspantalho', 6300, FAR),
      thing('cover', 7482, { on: 160, up: -16, sprite: 'arraialRamada', room: [-46, 110, -62, 90] }), // abre-se na subida
      ['A', 'B', 'C', 'A', 'C', 'B', 'A', 'C'].map((kind, n) => decor(
        `arraialMilho${kind}`, [6372, 6640, 6904, 6936, 7142, 7306, 7340, 7506][n], { ...FAR, on: -120 }
      )),
      ['B', 'C', 'A'].map((kind, n) => decor(`arraialMilho${kind}`, [6400, 6966, 8010][n], { front: true, on: -120 })),
      thing('arraialBalaozinho', 7414, { y: -62, to: 130, waits: 'arraial-acende' }),
      [6780, 6816].map((x) => thing('mound', x, { on: -160 })), hang('arraialPinguela', 7690, -170, FAR),
      thing('small', 7852, { on: -190 }),

      // --- A última descida ---
      rocket(8420, { power: 700, tone: 2, reach: 240, on: -80 }),
      rocket(8640, { power: 900, aim: 330, tone: 0, reach: 280, size: 110, on: -120 }),
      [8556, 8780].map((x) => thing('mound', x)), trail('pequi', 8340, 2, { step: 32 }), trail('pequi', 8460, 4, { step: 40 }),
      trail('pequi', 8690, 5, { step: 42 }),
      thing('arraialGirandola', 8330, {
        wakes: 8250, shots: [
          [0, 300, 130, 3, 60], [0.35, 420, 96, 0, 66, 'anel'], [0.7, 540, 56, 1, 60], [1.05, 650, 20, 2, 70, 'estrela'],
          [1.45, 770, -4, 3, 84, 'chorao'], [1.85, 880, 4, 0, 76], [2.2, 990, -20, 1, 64, 'anel'],
        ],
      }),
      ['Seriema', 'Gamba', 'Sapo', 'Raposa'].map((who, n) => critter(who, 8888 + n * 32, {
        ...GONE, near: 330, far: false, calls: true, flip: true, den: 9090,
      })),
    ].flat(2),
    eggs: [
      {
        name: 'OVO DA PESCARIA', hint: 'A TINA É MAIS FUNDA DO QUE PARECE', x: 1329, on: -100,
        look: { shell: ['taboaSpikeLight', 'taboaSpike', 'taboaSpikeDark'], mark: 'nestLight', pattern: 'ondas' },
        hatch: { name: 'SAPINHO SANFONEIRO', frames: ['arraialSapinho1', 'arraialSapinho2'] },
      },
      {
        name: 'OVO DO PAU DE SEBO', hint: 'MASTRO COM SEBO. E POR CIMA?', x: 3880, on: 370,
        look: { shell: ['extra1', 'extra2', 'extra3'], mark: 'buritiFruit', pattern: 'listras' },
        hatch: { name: 'CORUJINHA DE CHAPÉU', frames: ['arraialCorujinha1', 'arraialCorujinha2'] },
      },
      {
        name: 'OVO DO BALÃOZINHO', hint: 'DORME NO GALHO, ACORDA COM FOGUETE', x: 7476, on: 160,
        look: { shell: ['nestLight', 'nest', 'nestDark'], mark: 'buritiFruit', pattern: 'estrela' },
        hatch: { name: 'SERIEMINHA DE CHITA', frames: ['arraialSeriemma1', 'arraialSeriemma2'] },
      },
    ],
    start: { x: 400 }, exit: { x: 9040, y: HOME },
    fire: { from: -850, waits: 'arraial-fogo', born: 2170, speed: [[2170, 126], [3500, 160], [6000, 172], [9040, 181]], maxLead: 610 },
  };
})();
