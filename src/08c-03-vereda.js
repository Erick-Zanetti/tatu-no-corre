/* =====================================================================================================
   FASE 3: VEREDA ALAGADA
   A fase da água. O nível dela é a altura 0 no mapa inteiro, e quase todo lugar tem três andares:
     por cima .... folhas, trapiches, telhados de palafita, garças e costas de jacaré: seco, pede ritmo
     na tona ..... a nado entre as ilhas, com correnteza ora contra, ora a favor
     no fundo .... a correnteza ajuda sempre, e há um túnel de pedra embaixo de cada ilha
   Ovos: na cabine da chalana afundada; na gruta seca dentro da ilha de pedra; no ninho do tuiuiú.
   ===================================================================================================== */

const FASE_VEREDA = (() => {
  addGadgets(ENGENHOCAS_VEREDA.gadgets);

  const SHORE = 1196, FAR_SHORE = 7860; // da primeira à última margem
  const ABYSS = -330, BEDROCK = -600;   // abaixo de todo leito, e até onde vão a areia e a pedra

  // --- Terras secas ----------------------------------------------------------------------------------------

  // Barranco que entra na água: quase a prumo até a tona e, embaixo dela, em degraus até o leito. "side" 1 desce, -1 sobe
  const bluff = (x, top, bed, side) => {
    const steps = [[0, top], [3, top * 0.4], [5, -22], [15, -38], [18, bed * 0.55], [31, bed * 0.72], [35, bed * 0.9], [58, bed]];
    const points = steps.map(([aside, y]) => [x + aside * side, Math.round(y), 'r']);
    return side > 0 ? points : points.reverse();
  };

  const BANK = [
    [0, 236], [60, 224], [100, 150], [170, 128], [250, 52], [330, 44], [540, 44], // barranco do ovo de codorna e a largada
    // o morrote, a ladeira de rolar e a rampa que joga na água
    [740, 132], [800, 134], [1080, 12], [1110, 12], ...bluff(SHORE, 46, -80, 1),
  ];
  const ISLET = [...bluff(2060, 30, -80, -1), [2140, 38], ...bluff(2250, 34, -176, 1)];
  const STONE_ISLAND = [...bluff(2990, 84, -190, -1), [3090, 112], [3300, 122], [3440, 112], ...bluff(3560, 84, -190, 1)];
  const TREE_ISLAND = [...bluff(4080, 84, -190, -1), [4200, 108], [4330, 112], [4480, 108], ...bluff(4580, 88, -250, 1)];
  const BEACH = [...bluff(6880, 18, -250, -1), [6960, 26], ...bluff(7060, 20, -170, 1)];
  const HIGH_ISLAND = [ // o último paredão, a prumo; em cima dele, a ladeira até o rancho
    [7848, -174], [7851, -120, 'r'], [7855, -60, 'r'], [7857, -22, 'r'], [FAR_SHORE, 168, 'r'],
    [7930, 178], [8010, 174], [8190, 122], [8260, 124], [8350, 136], [8620, 136], [8760, 110], [8900, 60], [9100, 74],
  ];

  // --- Leitos ------------------------------------------------------------------------------------------------
  // Chão do mapa, entre uma terra e outra, coberto de areia

  const SHALLOWS = [[1254, -80], [1480, -90], [1800, -86], [2002, -80]];
  const VILLAGE_BED = [[2308, -176], [2400, -186], [2700, -194], [2932, -190]];
  const EGRET_BED = [[3618, -190], [3800, -182], [4022, -190]];
  const LAGOON_BED = [
    [4638, -250], [4800, -238], [4880, -232], [5092, -238], [5260, -262], [5400, -266], [5600, -252], [5910, -252],
    [6040, -246], [6190, -262], [6300, -306], [6440, -308], [6540, -252], [6700, -236], [6822, -250],
  ];
  const CHANNEL_BED = [[7118, -170], [7240, -182], [7460, -174], [7660, -184], [7790, -176]];

  // --- O que se cava e o que se põe -----------------------------------------------------------------------------

  const flat = (from, to, y) => [[from, y], [to, y]];
  const FOOT = 70; // quanto a pedra de uma ilha avança por baixo da areia em volta

  // Areia do leito. Nas pontas ela sobe numa cunha por cima do pé das ilhas, para não acabar num corte reto
  const seabed = (points) => {
    const [[left, first], [right, last]] = [points[0], points.at(-1)];
    const top = [[left - 44, first - 4], ...points.map(([x, y]) => [x, y + 2]), [right + 44, last - 4]];
    const base = [
      [left - 44, first - 5], [left - 16, first - 18], [left + FOOT, BEDROCK], [right - FOOT, BEDROCK], [right + 16, last - 18],
      [right + 44, last - 5],
    ];
    return block(top, base, { kind: 'areia' });
  };

  // Pedra com o contorno dado. O bloco é reto e o contorno se cava nele: assim o desenho das pedras não entorta nas encostas
  const boulder = (outline, high, low = BEDROCK) => {
    const from = outline[0][0], to = outline.at(-1)[0];
    return [
      block(flat(from, to, high), flat(from, to, low), { kind: 'pedra' }),
      cave(flat(from, to, high + 6), outline, { rough: 0 }),
    ];
  };

  // Ilha com o miolo de pedra até a altura "high" e, por cima dele, terra até o contorno
  const core = (island, high) => {
    const [[left, first], [right, last]] = [island[0], island.at(-1)], isSoil = (x) => heightOn(island, x) > high + 2;
    let [from, to] = [left, right];
    while (!isSoil(from)) from++;
    while (!isSoil(to - 1)) to--;
    const cap = [[from, heightOn(island, from)], ...island.filter(([x]) => x > from && x < to), [to, heightOn(island, to), 'r']];
    const count = Math.ceil((to - from) / 9), seam = Array.from({ length: count + 1 }, (_, i) => {
      const x = lerp(from, to, i / count);
      return [x, Math.min(high + jag(i * 13, left) * 7, heightOn(island, x) - 1), 'r'];
    });
    return [...boulder([[left - FOOT, first - 6], ...island, [right + FOOT, last - 6, 'r']], high + 14), block(cap, seam)];
  };
  const slab = (from, to, high, low) => block([[from, high], [to, high]], [[from, low], [to, low]], { kind: 'madeira' }); // tábua grossa

  const isletTunnel = cave(
    [[2000, -14], [2060, -18], [2120, -34], [2250, -106], [2310, -112]],
    [[2000, -80], [2060, -82], [2130, -98], [2250, -172], [2310, -176]],
  );

  // Ilha de pedra: o túnel de baixo; no alto, a gruta seca, com um poço que desce até a boca no paredão da direita
  const CHAMBER = [[3210, 34], [3240, 56], [3330, 68], [3420, 62], [3566, 54]];
  const stoneIsland = [
    cave(
      [[2930, -112], [2990, -118], [3110, -132], [3230, -114], [3350, -144], [3440, -138], [3560, -136], [3620, -130]],
      [[2930, -190], [3100, -198], [3230, -180], [3350, -208], [3460, -192], [3620, -190]],
    ),
    cave(CHAMBER, [[3210, 8], [3566, 6]]),
    cave(flat(3388, 3466, 10), [
      [3388, 7], [3393, -4, 'r'], [3396, -34, 'r'], [3402, -58, 'r'], [3405, -102, 'r'],
      [3449, -102], [3450, -44, 'r'], [3455, -24, 'r'], [3458, -4, 'r'], [3466, 7, 'r'],
    ]),
    cave([[3420, -44], [3500, -38], [3560, -46], [3620, -42]], [[3420, -102], [3620, -100]]),
    plug('vereda-camara', 'enter', CHAMBER.map(([x, y]) => [Math.min(x, 3565), y + 4]), [ // de fora, é tudo terra
      [3210, 3], [3390, 3], [3398, -9, 'r'], [3412, -4, 'r'], [3430, -8, 'r'], [3446, -3, 'r'], [3458, -10, 'r'], [3464, 3, 'r'], [3565, 3],
    ]),
  ];

  // Ilha da árvore: o arco alagado e a chaminé dele; embaixo, o túnel, com uma cova no chão
  const ARCH = [[4020, 36], [4080, 40], [4160, 50], [4330, 58], [4480, 50], [4640, 36]]; // o teto do arco, de onde descem as raízes
  const treeIsland = [
    cave(ARCH, [[4020, -58], [4330, -64], [4640, -58]]),
    cave(flat(4484, 4564, 170), [[4484, 109], [4494, 84, 'r'], [4501, 40, 'r'], [4547, 40], [4553, 70, 'r'], [4564, 104, 'r']]),
    cave(
      [[4020, -118], [4080, -124], [4300, -130], [4580, -176], [4640, -180]],
      [[4020, -190], [4300, -196], [4580, -244], [4640, -250]],
    ),
    cave(flat(4322, 4392, -170), [[4322, -200], [4329, -230, 'r'], [4340, -240], [4376, -240], [4384, -226, 'r'], [4392, -212, 'r']]),
  ];

  // Pedra furada: põe a cabeça de fora no meio da lagoa e deixa passar por baixo
  const holedStone = [
    ...boulder([
      [4875, -98], [4902, -84, 'r'], [4906, -30, 'r'], [4926, -20, 'r'], [4930, 8, 'r'], [4980, 18], [5030, 12],
      [5034, -34, 'r'], [5058, -44, 'r'], [5062, -120, 'r'], [5091, -130, 'r'],
    ], 18, -226),
    cave([[4875, -168], [4985, -150], [5091, -174]], [[4875, -232], [4985, -240], [5091, -242]], { back: true }),
  ];

  // A chalana, da proa (à esquerda) à popa. O porão está rombudo dos dois lados e a correnteza passa por dentro dele. O alçapão do
  // teto sobe para a cabine, onde ficou preso o ar
  const boat = [
    slab(5616, 5900, -240, -250), slab(5600, 5828, -182, -194), slab(5872, 5904, -182, -194), // fundo e convés
    slab(5636, 5646, -122, -182), slab(5876, 5886, -122, -182), slab(5628, 5894, -110, -124), // paredes e teto da cabine
  ];

  const beachTunnel = cave(
    [[6820, -186], [6880, -190], [6970, -140], [7060, -104], [7120, -98]],
    [[6820, -250], [6880, -250], [6970, -206], [7060, -170], [7120, -170]],
  );

  const dock = (x, y, width) => ledge(x, y, width, { skin: 'veredaTrapiche' });
  const roof = (x, y, width, to) => ledge(x, y, width, { skin: 'veredaPalha', to });
  const pole = (x, y) => ledge(x - 13, y, 26, { skin: 'veredaPoste' });
  const EGRETS = [[6335, 40], [6505, 84], [6676, 122]]; // a escada de garças: cada poste mais alto que o anterior
  const platforms = [
    dock(1628, 30, 92), dock(2236, 40, 140), dock(2448, 40, 192), dock(2716, 42, 250), // o trapiche velho e a vila
    dock(5940, 26, 150), // o jirau
    roof(2440, 110, 104, 158), roof(2544, 158, 104, 110), roof(2750, 126, 100, 172), roof(2850, 172, 100, 126),
    pole(4050, 86), ...EGRETS.map(([x, y]) => pole(x, y)),
    // a árvore do ninho: os degraus passam uns por cima dos outros rente ao tronco, e por ali se sobe
    ledge(4172, 188, 190, { skin: 'veredaGalhoEsquerdo' }), ledge(4322, 256, 168, { skin: 'veredaGalhoDireito' }),
    ledge(4186, 324, 172, { skin: 'veredaGalhoEsquerdo' }), ledge(4350, 392, 118, { skin: 'veredaNinho' }),
    ledge(4556, 88, 90, { skin: 'veredaGalhoSeco' }), // trampolim por cima da lagoa
    ledge(5752, 44, 48, { skin: 'veredaVerga' }), ledge(5748, 106, 56, { skin: 'veredaGavea' }),
  ];

  // --- Correntezas -------------------------------------------------------------------------------------------------
  // Cada trecho vai da tona até a altura "base", e o primeiro da lista que serve é o que vale

  const CABIN = -183; // a água dentro da cabine, rente ao assoalho
  const stream = (from, to, base, flow, level = 0) => ({ kind: 'water', x: from, width: to - from, level, base, flow });
  const pools = [
    stream(SHORE, 2060, -46, 0), stream(2250, 2990, -70, -45), stream(3400, 3700, -112, 0), stream(3560, 4080, -70, 0),
    stream(4080, 4580, -70, 45), stream(4580, 5600, -70, -45), stream(5600, 5904, -108, 60), stream(5904, 6880, -70, 50),
    stream(7060, FAR_SHORE, -70, -55),
    stream(SHORE, 5646, ABYSS, 130), stream(5646, 5876, ABYSS, 70, CABIN), stream(5876, FAR_SHORE, ABYSS, 130),
  ];

  // --- Peças que se repetem -------------------------------------------------------------------------------------------

  const NOWHERE = BEDROCK - 160; // embaixo do mapa não há chão: dali se mede uma altura certa, na água ou no ar
  const at = (y) => ({ on: NOWHERE - 1, up: y - NOWHERE });
  const decor = (x, name, options) => thing('decor', x, { frames: [name], ...options });
  const planted = (x, name, options) => decor(x, name, { far: true, up: -6, ...options }); // de pé enterrado, atrás do barranco
  const pad = (x, width = 64) => thing('float', x, { y: 5, width, sinks: 30, skin: 'veredaFolha' });
  const log = (x, to, period) => thing('mover', x, { y: 6, to: [to, 6], width: 84, period, skin: 'veredaTora' });
  const caiman = (x, reach, phase, period) => thing('veredaJacare', x, { reach, phase, period });
  const egret = (x) => thing('veredaGarca', x, { on: 140 });
  // Pequis no caminho exato de quem é arremessado a "power" px/s de (x, y) e segue correndo, do instante "from" ao "to"
  const flight = (x, y, power, count, from, to) => Array.from({ length: count }, (_, i) => {
    const t = lerp(from, to, i / (count - 1));
    return thing('pequi', Math.round(x + CONFIG.run.speed * t), at(Math.round(y + 8 + power * t - (CONFIG.jump.gravity / 2) * t ** 2)));
  });
  // Sucuri inteira, a partir do meio da primeira volta: o rabo na árvore afogada, quatro voltas e a cabeça, que arremessa
  const SNAKE_STEP = 104, SNAKE_COILS = 4;
  const anaconda = (x) => [
    decor(x + 48, 'veredaSucuriRabo', { ...at(-274), far: true }),
    ...Array.from({ length: SNAKE_COILS }, (_, i) => thing('veredaVolta', x + i * SNAKE_STEP, { phase: 0.1 - i * 0.2 })),
    thing('bouncer', x + SNAKE_COILS * SNAKE_STEP - 4, { ...at(27), width: 46, tall: 14, power: 720, skin: 'veredaSucuri' }),
  ];
  const posts = (x, to, top, options) => thing('veredaEstacas', x, { to, top, ...options });
  const weeds = (x, look, options) => thing('veredaMato', x, { look, ...options });
  const reeds = (x, options) => weeds(x, 'taboa', { on: -4, tall: 66, count: 5, spread: 11, ...options }); // na beirada rasa do barranco
  const shoal = (x, y, options) => thing('veredaCardume', x, { y, ...options });
  const bubbles = (x, y, options) => thing('veredaBolhas', x, { y, ...options });
  const algae = (x, on, radius = 40) => thing('lamp', x, { on, radius, skin: 'veredaAlga' });
  const fireflies = (x, options) => thing('lamp', x, { radius: 36, skin: 'veredaVagalume', ...options });
  const oilLamp = (x, y, radius = 60) => thing('lamp', x, { y, radius, skin: 'veredaLamparina' });
  const swimmer = (x, to) => thing('critter', x, {
    to, ...at(-9), frames: ['veredaCapivara1', 'veredaCapivara2'], rate: 4, speed: 26, fly: true, wave: 1.5, mood: 'manso',
  });
  const piranha = (x, to, y) => thing('critter', x, {
    to, ...at(y), frames: ['veredaPiranha1', 'veredaPiranha2'], rate: 5, speed: 62, fly: true, wave: 9, mood: 'bravo',
  });
  const frog = (x, options) => decor(
    x, 'veredaSapo1', { frames: ['veredaSapo1', 'veredaSapo1', 'veredaSapo1', 'veredaSapo2'], rate: 1.6, ...options },
  );
  const basker = (x, options) => decor(x, 'veredaTracaja', options);

  // --- Lugar por lugar ---------------------------------------------------------------------------------------------------

  const camp = [ // a largada: um acampamento de pesca que ficou para trás
    planted(300, 'veredaBuriti1'), planted(588, 'veredaBuriti2'), planted(842, 'veredaBuriti1'), planted(182, 'veredaBuriti2'),
    decor(486, 'veredaVaral'), decor(372, 'veredaTralha'), decor(546, 'veredaCanoa', { up: -3 }),
    trail('pequi', 296, 4, { step: -26 }), thing('egg', 84), thing('worm', 140),
    trail('pequi', 620, 4),
    trail('pequi', 850, 9, { step: 30 }),
    trail('pequi', 1190, 5, { step: 34, arc: 40, up: 34, flat: true }),
  ];

  const shallows = [
    reeds(1226, { on: 60, tall: 88, count: 9, spread: 42 }), reeds(2030, { on: 60, tall: 90, count: 9, spread: 42 }), weeds(1390, 'fita'),
    weeds(1600, 'pinheirinho', { tall: 48 }), weeds(1860, 'fita'),
    pad(1330, 90), pad(1490, 74), trail('pequi', 1414, 4, { ...at(60), step: 26, arc: 22 }),
    posts(1636, 1712, 30, { every: 38, braced: true }),
    thing('sign', 1656, { on: 60, text: 'JACARÉ DÁ CARONA. QUANDO BORBULHAR, PULE FORA!' }),
    decor(1707, 'veredaGancho', { on: 60 }), oilLamp(1714, 48), caiman(1748, 152, 0, 5), trail('pequi', 1800, 5, { ...at(26), step: 34 }),
    trail('pequi', 2000, 4, { ...at(58), step: 22, arc: 20 }),
    shoal(1440, -44), shoal(1800, -50, { look: 'veredaMatoGrosso', count: 9 }),
    trail('pequi', 1700, 6, { on: -60, step: 32 }), trail('pequi', 2070, 7, { on: -60, step: 30 }), algae(2160, -60),
    decor(1560, 'veredaCanoa', { on: -60, up: -4 }),
  ];

  const village = [
    planted(2116, 'veredaBuriti2'), frog(2170), trail('pequi', 2110, 4),
    thing('sign', 2206, { keys: '↓', text: 'MERGULHE: LÁ NO FUNDO A CORRENTEZA EMPURRA' }), // daqui em diante, a tona empurra para trás
    posts(2246, 2366, 40, { every: 40, braced: true }), posts(2458, 2630, 40, { every: 43, braced: true }),
    posts(2724, 2958, 42, { every: 47, braced: true }),
    decor(2544, 'veredaCasa1', { on: 60 }), decor(2850, 'veredaCasa2', { on: 60 }), decor(2300, 'veredaVaral', { on: 60 }),
    decor(2606, 'veredaTralha', { on: 60 }), oilLamp(2452, 96), oilLamp(2944, 112),
    trail('pequi', 2260, 4, { on: 60 }), trail('pequi', 2412, 4, { ...at(18), step: 0, rise: -30 }), // pelo vão, para baixo
    trail('pequi', 2456, 7, { on: 200, step: 28 }),
    thing('worm', 2590, { on: 60 }),
    thing('bouncer', 2678, { ...at(26), width: 64, tall: 14, power: 600, skin: 'veredaRede' }),
    trail('pequi', 2680, 4, { ...at(84), step: 22, rise: 16 }),
    trail('pequi', 2790, 5, { on: 200, step: 30 }), thing('bunch', 2850, { on: 240, up: 26 }), thing('large', 2806, { on: 60 }),
    decor(2684, 'veredaCanoa', at(-9)), reeds(2259), reeds(2981), swimmer(2290, 2480),
    weeds(2360, 'fita', { tall: 90 }), weeds(2520, 'pinheirinho', { tall: 74 }), weeds(2760, 'fita', { tall: 110, count: 9 }),
    weeds(2900, 'pinheirinho'),
    decor(2482, 'veredaPote', { on: -120, up: -5 }), decor(2640, 'veredaCovo', { on: -120, up: -4 }),
    piranha(2500, 2780, -104), shoal(2380, -120, { look: 'veredaMatoGrosso' }), shoal(2850, -140),
    trail('pequi', 2320, 5, { on: -120, step: 34 }), trail('pequi', 2760, 6, { on: -120, step: 34 }),
  ];

  const stoneIslandLife = [
    planted(3040, 'veredaBuriti1'), planted(3486, 'veredaBuriti2'), planted(3522, 'veredaBuriti1', { flip: true }),
    trail('pequi', 3020, 4, { step: 30 }), thing('mound', 3170), fireflies(3330, { up: 4 }), trail('pequi', 3230, 4),
    thing('small', 3396), trail('pequi', 3350, 5, { step: 26, arc: 34 }), frog(3530),
    algae(3060, -150), algae(3240, -150), trail('pequi', 3020, 8, { on: -150, step: 44 }), weeds(3150, 'fita', { on: -150, tall: 40 }),
    algae(3548, -60, 56), algae(3424, -60, 48), algae(3632, -120, 48), bubbles(3590, -100, { width: 20 }), // a boca que brilha
    fireflies(3268, { on: 40 }), fireflies(3340, { on: 40 }), fireflies(3500, { on: 40 }), frog(3300, { on: 40 }),
  ];

  const egretPool = [
    reeds(3569), pad(3690), pad(3984), trail('pequi', 3640, 3, { ...at(62), step: 26 }),
    thing('bouncer', 3872, { ...at(1), width: 56, tall: 14, power: 760, skin: 'veredaAguape' }),
    trail('pequi', 3890, 5, { ...at(70), step: 20, rise: 26 }),
    posts(4050, 4050, 86, { wide: 7 }), egret(4050), shoal(3760, -70), shoal(3900, -140, { look: 'veredaMatoGrosso', count: 14 }),
    weeds(3700, 'pinheirinho', { tall: 70 }), weeds(3860, 'fita', { tall: 100, count: 9 }), weeds(3990, 'fita', { tall: 80 }),
    trail('pequi', 3720, 7, { on: -100, step: 36 }),
  ];

  const root = (x, name, tall, options) => decor(x, name, { ...at(Math.round(heightOn(ARCH, x)) + 7 - tall), ...options });
  const treeIslandLife = [
    root(4124, 'veredaRaiz1', 118, { front: true }), root(4204, 'veredaRaiz2', 102), root(4272, 'veredaRaiz1', 118, { flip: true }),
    root(4352, 'veredaRaiz2', 102, { flip: true }), root(4458, 'veredaRaiz1', 118), root(4554, 'veredaRaiz2', 102, { front: true }),
    planted(4350, 'veredaArvore', { on: 150 }), thing('veredaTuiuiu', 4448, { on: 420 }),
    thing('cover', 4411, { on: 420, up: -8, sprite: 'veredaNinhoFrente', room: [6, 116, 0, 70] }),
    thing('veredaTuiuiu', 4308, { on: 150, up: 334 }),
    trail('pequi', 4110, 4, { on: 150, step: 30 }), [188, 256, 324].map((y) => thing('pequi', 4341, at(y + 26))),
    thing('egg', 4214, { on: 340 }),
    trail('pequi', 4380, 5, { on: 150 }), trail('pequi', 4580, 6, { ...at(120), step: 28, arc: 30 }),
    algae(4150, -20), algae(4400, -20), trail('pequi', 4170, 6, { ...at(-22), step: 40 }), frog(4300, { on: 0 }),
    algae(4210, -140), trail('pequi', 4100, 5, { on: -140, step: 40 }), trail('pequi', 4420, 5, { on: -190, step: 34 }),
    thing('bigEgg', 4358, { on: -190 }),
    bubbles(4358, -236, { to: -138, count: 5, width: 26 }), // sobem da cova
  ];

  const lagoon = [
    pad(4740), basker(4990), planted(4964, 'veredaBuriti2'), trail('pequi', 4900, 4, { ...at(54), step: 28, arc: 14 }),
    anaconda(5170), trail('pequi', 5170, 4, { ...at(78), step: 104 }),
    weeds(4720, 'fita', { tall: 120, count: 9 }), weeds(5170, 'fita', { tall: 130 }), weeds(5394, 'pinheirinho', { tall: 90 }),
    weeds(5500, 'fita', { tall: 110 }),
    decor(5452, 'veredaAfogada2', { on: -120, up: -6, far: true }),
    shoal(4780, -90), shoal(4960, -186, { look: 'veredaMatoGrosso' }), shoal(5380, -76, { count: 18 }), piranha(5360, 5560, -118),
    trail('pequi', 4900, 6, { on: -190, step: 34 }), trail('pequi', 5400, 6, { on: -160, step: 34 }),
  ];

  const wreck = [ // a chalana: porão e cabine por dentro, casco e fachada por fora, e o que denuncia que há ar lá embaixo
    decor(5758, 'veredaPorao', at(-240)), decor(5761, 'veredaAposento', at(-182)), oilLamp(5774, -146, 80),
    thing('veredaFachada', 5757, { ...at(-242), sprite: 'veredaCasco', room: [10, 312, 0, 62], isWet: true }),
    thing('veredaFachada', 5761, { ...at(-184), sprite: 'veredaCabine', room: [32, 256, 0, 60] }),
    decor(5776, 'veredaMastro', { on: -100 }), decor(5762, 'veredaMartim', { on: 60 }), thing('bunch', 5776, { on: 130, up: 26 }),
    flight(5582, 41, 720, 5, 0.1, 0.66), flight(5790, 106, 540, 6, 0.12, 0.78),
    bubbles(5700, -108, { width: 26, count: 12 }), bubbles(5850, -236, { to: -186, count: 5, width: 20 }),
    bubbles(5612, -214, { width: 14, count: 8 }),
    trail('pequi', 5690, 4, { on: -200, step: 36 }), thing('bunch', 5850, at(-178)), pad(5850),
  ];

  const birdLane = [ // jirau, rede de içar e três garças: um pulo atrás do outro por cima da fossa
    posts(5948, 6082, 26, { every: 44, braced: true }), decor(6010, 'veredaTralha', { on: 60 }), decor(5951, 'veredaGancho', { on: 60 }),
    oilLamp(5958, 44), trail('pequi', 5970, 4, { on: 60, step: 30 }),
    thing('bouncer', 6150, { ...at(12), width: 76, tall: 14, power: 640, skin: 'veredaPuca' }),
    flight(6150, 26, 640, 5, 0.16, 0.62), EGRETS.map(([x, y]) => [posts(x, x, y, { wide: 7 }), egret(x)]),
    EGRETS.map(([x, y], i) => flight(x, y + 40, 560, i < 2 ? 4 : 7, 0.14, i < 2 ? 0.56 : 0.9)),
    caiman(6210, 170), log(6480, 6580, 4.4), pad(6750, 74),
    weeds(6080, 'fita', { tall: 130, count: 9 }), weeds(6560, 'pinheirinho', { tall: 100 }), weeds(6740, 'fita', { tall: 120 }),
    thing('critter', 6330, { to: 6420, ...at(-296), frames: ['veredaJau'], speed: 7, fly: true, wave: 3, pace: 1, mood: 'manso' }),
    shoal(6060, -120), shoal(6600, -130, { look: 'veredaMatoGrosso', count: 14 }), trail('pequi', 6240, 8, { on: -200, step: 36 }),
    thing('bunch', 6370, { on: -200, up: 30 }),
  ];

  const beach = [
    reeds(6871), reeds(7069), basker(6936), basker(7000, { flip: true }), planted(6970, 'veredaBuriti2'), trail('pequi', 6900, 6),
    algae(6930, -205), trail('pequi', 6840, 4, { on: -205, step: 34 }), trail('pequi', 6976, 4, { on: -155, step: 34 }),
  ];

  const channel = [ // a fila de três jacarés
    caiman(7090, 150), caiman(7350, 150, 0.65), caiman(7610, 84, 0.3),
    trail('pequi', 7160, 4, { ...at(30), step: 34 }), trail('pequi', 7300, 4, { ...at(64), step: 24, arc: 22 }),
    trail('pequi', 7430, 4, { ...at(30), step: 34 }),
    trail('pequi', 7570, 4, { ...at(64), step: 24, arc: 22 }),
    weeds(7200, 'fita', { tall: 90 }), weeds(7380, 'pinheirinho', { tall: 70 }), weeds(7560, 'fita', { tall: 100, count: 9 }),
    weeds(7720, 'fita', { tall: 60 }), decor(7472, 'veredaAfogada1', { on: -120, up: -6, far: true }),
    shoal(7280, -80), shoal(7560, -110, { look: 'veredaMatoGrosso' }), trail('pequi', 7180, 7, { on: -100, step: 36 }),
    trail('pequi', 7560, 6, { on: -100, step: 36 }),
    piranha(7230, 7520, -124),
    thing('geyser', 7828, { on: -100, width: 40, tall: 384, every: 1, blows: 1, skin: 'veredaJorro' }),
    trail('pequi', 7828, 7, { ...at(-126), step: 0, rise: 48 }),
  ];

  const refuge = [ // a ilha alta, e o rancho
    planted(7936, 'veredaBuriti1'), planted(8126, 'veredaBuriti2'), planted(8330, 'veredaBuriti1'),
    planted(8640, 'veredaBuriti1', { flip: true }), planted(8700, 'veredaBuriti2'),
    thing('capy', 7980), thing('capy', 8050), thing('mound', 8236), trail('pequi', 7880, 4), trail('pequi', 8020, 6, { step: 28 }),
    trail('pequi', 8290, 5),
    decor(8330, 'veredaTralha'), decor(8610, 'veredaVaral'), fireflies(8260, { up: 8 }), fireflies(8590, { up: 12 }), frog(8560),
    decor(8810, 'veredaCanoa', { up: -3 }),
  ];

  return {
    id: 'vereda', name: 'VEREDA ALAGADA', line: 'A ENCHENTE COBRIU O CAMINHO', biome: BIOMA_VEREDA, hour: [0.55, 1.35], dark: 2, par: 48, gold: 32,
    ground: [
      ...BANK, ...SHALLOWS, ...ISLET, ...VILLAGE_BED, ...STONE_ISLAND, ...EGRET_BED, ...TREE_ISLAND, ...LAGOON_BED, ...BEACH,
      ...CHANNEL_BED, ...HIGH_ISLAND,
    ],
    relief: [
      ...core(ISLET, -96), ...core(STONE_ISLAND, -14), ...core(TREE_ISLAND, -58), ...core(BEACH, -150), ...core(HIGH_ISLAND, -44),
      ...[SHALLOWS, VILLAGE_BED, EGRET_BED, LAGOON_BED, CHANNEL_BED].map(seabed),
      isletTunnel, ...stoneIsland, ...treeIsland, ...holedStone, ...boat, beachTunnel, ...platforms,
    ],
    pools, vines: [{ x: 4524, top: 108, bottom: -8 }, { x: 4444, top: 400, bottom: 266 }], // o da chaminé e o que pende do ninho
    items: [
      camp, shallows, village, stoneIslandLife, egretPool, treeIslandLife, lagoon, wreck, birdLane, beach, channel, refuge,
    ].flat(3),
    eggs: [
      {
        name: 'OVO DA CHALANA', hint: 'UM MASTRO RESPIRA NO MEIO DA LAGOA', x: 5748, on: -150,
        look: { shell: ['leafLight', 'leaf', 'leafDark'], mark: 'white', pattern: 'lascas' },
        hatch: { name: 'JACAREZINHO', frames: ['veredaFilhoteA1', 'veredaFilhoteA2'] },
      },
      {
        name: 'OVO DA CÂMARA DE AR', hint: 'UMA DAS ILHAS BRILHA POR BAIXO', x: 3244, on: 30,
        look: { shell: ['white', 'cloud', 'cloudDark'], mark: 'glow', pattern: 'rede' },
        hatch: { name: 'TARTARUGUINHA', frames: ['veredaFilhoteB1', 'veredaFilhoteB2'] },
      },
      {
        name: 'OVO DO TUIUIÚ', hint: 'LÁ DE CIMA ALGUÉM OLHA A CHEIA', x: 4410, on: 440,
        look: { shell: ['white', 'cloud', 'cloudDark'], mark: 'bloom', pattern: 'anel' },
        hatch: { name: 'TUIUIUZINHO', frames: ['veredaFilhoteC1', 'veredaFilhoteC2'] },
      },
    ],
    start: { x: 420 }, exit: { x: 8420, y: 136 },
    // Aperta aos poucos, dispara depois do último ovo e encosta no fim: quem corre bem entra no abrigo vendo o fogo
    fire: {
      from: -880, speed: [[300, 112], [1200, 133], [4000, 143], [5900, 147], [6900, 160]],
      maxLead: [[600, 1100], [1700, 930], [6900, 930], [7850, 740], [8120, 455]],
    },
  };
})();
