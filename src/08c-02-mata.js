/* =====================================================================================================
   FASE 2: MATA DOS CIPÓS
   Três andares, com troca de um para o outro o tempo todo:
     copas .............. galhos, cipós que balançam e bromélias que fazem quicar: o mais rápido para quem acerta
     chão ............... raízes, toras, lama e sapos: o seguro
     embaixo das raízes . dois túneis com cogumelos que brilham
   Ovos: dentro do gigante oco; no mirante, acima de todas as copas; na gruta atrás das samambaias.
   ===================================================================================================== */

const FASE_MATA = (() => {
  const GROUND = [
    [0, 310], [58, 300], [58, 60], [150, 40], [470, 40], [600, 52], [690, 44], [900, 40], // a beira da mata e a largada
    [1000, 64], [1110, 64], [1200, 30], [1330, 30], [1430, 70], [1600, 76], // o primeiro balanço
    [1770, 72], [1782, -70, 'r'], [1786, -156, 'r'], [1864, -156], [1868, -70, 'r'], [1882, 62, 'r'], // buraco para o primeiro túnel
    [1990, 70], [2150, 70], [2232, 58], [2300, 58], [2470, 92], [2560, 94],
    [2564, 94], [2574, -60, 'r'], [2578, -156, 'r'], [2636, -156], [2640, -60, 'r'], [2652, 90, 'r'], [2700, 90], // buraco antes do gigante
    // rampa que sai de baixo dele
    [2900, 86], [2950, 84], [2956, 84], [2962, -156, 'r'], [2990, -156], [3006, -146], [3244, 68, 'r'], [3276, 88],
    [3320, 96], [3530, -40], [3590, -26], [3600, -26], // descida comprida
    [3604, -150, 'r'], [3700, -170], [3900, -164], [4040, -170], [4120, -118], [4230, -34], [4330, 40], // igarapé, com praia do outro lado
    [4390, 44], [4400, 20, 'r'], [4446, 20], [4482, 46, 'r'], [4600, 56], // lama, de margem mansa: quem só anda também sai
    [4640, 56], [4650, -60, 'r'], [4654, -150, 'r'], [4724, -150], [4728, -60, 'r'], [4740, 60, 'r'], // entrada do segundo túnel
    [4900, 88], [5040, 100], [5240, 40], [5400, 34],
    [5430, 34], [5438, -60, 'r'], [5442, -180, 'r'], [5520, -180], [5524, -60, 'r'], [5534, 40, 'r'], // e a saída
    [5700, 66], [5860, 60], [5960, 60], [6100, 44], [6240, 50],
    [6300, 64], [6440, 150], [6560, 156], [6690, 120], [6786, 84], [6790, 84], [6790, 26], [6950, 36], // o morro de raízes da samaúma
    // o vale
    [7020, 44], [7290, -150], [7600, -160], [7800, -140], [8010, -150], [8022, -176, 'r'], [8082, -176], [8118, -152, 'r'], [8210, -144],
    [8216, -92, 'r'], [8312, -82], [8318, -34, 'r'], [8414, -20], [8420, 22, 'r'], [8490, 56], // degraus largos: quem escorrega cai num só
    [8580, 74], [8760, 20], [9100, 20], [9500, 44],
  ];

  const MUD = [{ x: 4390, width: 90, level: 40 }, { x: 8010, width: 106, level: -155 }]; // as duas poças de lama
  const PITS = [[1770, 1882], [2564, 2652], [4640, 4740], [5430, 5534]].map(([from, to]) =>
    GROUND.filter(([x]) => x >= from && x <= to));

  const levelAt = (x) => heightOn(GROUND, x); // altura do chão, sem túnel nem galho
  const picture = (sprite, x, y, look = {}) => thing('decor', x, { on: levelAt(x) + 4, up: Math.round(y - levelAt(x)), frames: [sprite],
    ...look });
  // Traçado que acompanha o chão de "from" a "to", "sink(x)" px abaixo dele
  const along = (from, to, sink = () => 0) => Array.from({ length: to - from + 1 }, (_, i) =>
    [from + i, levelAt(from + i) - sink(from + i), 'r']);
  // Leito molhado: uma cunha de barro rente ao chão, que não muda a altura dele
  const bed = (from, to) => block(along(from, to), along(from, to, (x) => Math.min(26, (x - from) * 0.8, (to - x) * 0.8)),
    { kind: 'areia' });
  // preso no tronco pela esquerda, pelo meio (M) ou pela direita (E)
  const bough = (x, y, width, held = '', look = {}) => ledge(x, y, width, { skin: `galho${held}`, ...look });
  const tree = (kind, x, look = {}) => picture(`mataTronco${kind}`, x, levelAt(x) - 9, { far: true, ...look });

  // Sauveiro com a boca no ponto "x": o desenho dele tem a boca 45 px à esquerda do meio e o chão 12 px abaixo do alto
  const nest = (kind, x, { flip = false } = {}) => picture(`mataSauveiro${kind}`, x + (flip ? -45 : 45),
    levelAt(x) + 14 - SPRITES[`mataSauveiro${kind}`].height, { flip });

  // Árvore na ladeira: um desenho só dela, com as raízes acompanhando o chão
  const hillTree = (kind, x, tall = 470) => {
    const name = `mataTronco${kind}em${x}`, { width } = ARVORES_MATA.TREES[kind], left = x - width / 2,
      levels = Array.from({ length: width }, (_, i) => levelAt(left + i));
    const low = Math.floor(Math.min(...levels)) - 14, height = Math.round(tall + levels[width / 2] - low);
    addSprites({ [name]: ARVORES_MATA.paintRooted(kind, height, (column) => height - levels[
      clamp(Math.round(column), 0, width - 1)] + low - 2) });
    return picture(name, x, low, { far: true });
  };

  addSprites({ mataSamauma: ARVORES_MATA.big(520, 440, ARVORES_MATA.paintSamauma((x) => 520 - levelAt(6240 + x)), 74) });

  // Teto da mata: as copas das árvores em que se anda. Abre-se uma clareira em volta da emergente, onde se vê o céu
  const ROOF = [
    [60, 452], [270, 440], [480, 452], [700, 444], [930, 452], [1150, 442], [1370, 456], [1590, 446], [1810, 458], [2030, 452], [2250, 462],
    [2480, 486], [2700, 470], [2920, 452], [3140, 446], [3360, 440], [3580, 448], [3800, 440], [4020, 446], [4240, 452], [4470, 474],
    [4690, 454], [4910, 450], [5130, 456], [5340, 462],
    [6560, 462], [6780, 452], [7000, 446], [7220, 440], [7440, 446], [7660, 440], [7880, 446], [8100, 440], [8320, 450], [8540, 446],
    [8760, 452], [8990, 446], [9220, 452], [9440, 444],
  ];
  const roof = ROOF.map(([x, y], i) => picture(`mataCopa${1 + ((i * 7) % 3)}`, x, y - 24, { front: true, flip: i % 4 > 1 }));

  // --- O que há em cada trecho -----------------------------------------------------------------------------------

  const onSoil = (kind, x, look = {}) => thing(kind, x, { on: levelAt(x) + 8, ...look }); // no chão, mesmo com um galho por cima
  const row = (x, count, { step = 28, up = 14 } = {}) => Array.from({ length: count }, (_, i) => onSoil('pequi', x + i * step, { up }));
  // Fileira solta no ar, a partir da altura "y" do mundo: desenha o pulo ou o balanço que leva ao próximo galho
  const strand = (x, y, count, look = {}) => trail('pequi', x, count, { flat: true, on: levelAt(x) + 4, up: Math.round(y - levelAt(x)),
    ...look });
  // dentro de túnel, a partir da altura "on"
  const deep = (x, on, count = 1, look = {}) => trail('pequi', x, count, { on, step: 28, ...look });

  const toucan = (x, on) => thing('mataMorador', x, { on, rest: ['mataTucano1', 'mataTucano2'], alert: 'mataTucano2', turns: true });
  const howler = (x, on) => thing('mataMorador', x, { on, rest: ['mataBugio1', 'mataBugio2'], alert: 'mataBugio2', turns: true, every: 5 });
  // pendurada no galho de altura y
  const sloth = (x, y) => thing('mataMorador', x, { y: y - 24, rest: ['mataPreguica1', 'mataPreguica2'], alert: 'mataPreguica2',
    every: 6 });
  const morpho = (x, to, up) => onSoil('critter', x, { to, up, frames: ['mataAzul1', 'mataAzul2', 'mataAzul3', 'mataAzul2'], rate: 10,
    speed: 36, fly: true, wave: 15, pace: 2.6, mood: 'manso' });
  const fish = (x, to, up) => onSoil('critter', x, { to, up, frames: ['mataPeixe1', 'mataPeixe2'], rate: 6, speed: 34, fly: true, wave: 7,
    pace: 1.4, mood: 'manso' });
  const frog = (x, power) => onSoil('critter', x, { frames: ['mataSapo1', 'mataSapo1', 'mataSapo2'], rate: 1.6, mood: 'mola', power });
  const coral = (x, to, look = {}) => onSoil('critter', x, { to, frames: ['mataCoral1', 'mataCoral2', 'mataCoral3'], rate: 8, speed: 42,
    mood: 'bravo', ...look });
  const bloom = (x, on, look = {}) => thing('bouncer', x, { on, skin: 'mataBromelia', ...look });
  const cap = (x, on, power) => thing('bouncer', x, { on, power, skin: 'mataChapeu', width: 44 });
  // 0 é um punhado de miúdos; 1 a 3, cogumelos-lanterna
  const glow = (x, on, size = 0, look = {}) => thing('lamp', x, { on, skin: size ? `mataLanterna${size}` : 'mataLuzes',
    radius: [84, 110, 140, 88][size], ...look });
  const shrooms = (x) => onSoil('obstacle', x, { sprite: 'mataCogumelos', traits: { soft: true } });

  const EDGE = [ // a beira da mata e o primeiro balanço
    onSoil('bunch', 150), onSoil('birdie', 300), row(464, 3, { step: 32 }), strand(716, 124, 3, { step: 0, rise: 34 }),
    morpho(610, 800, 96), toucan(774, 200), strand(884, 226, 3, { step: 28, arc: 18 }),
    onSoil('small', 940), row(1010, 2), strand(1096, 214, 6, { step: 46, arc: -48 }),
    thing('mataSauvas', 1100, { width: 210 }), nest(1, 1318),
    onSoil('worm', 1262), morpho(1190, 1340, 74),
  ];
  const HILL = [ // do morro do primeiro buraco ao pé do gigante
    shrooms(1500), frog(1622, 800), trail('pequi', 1400, 3, { on: 178, step: 30 }), strand(1528, 234, 3, { step: 24, arc: 22 }),
    strand(1616, 300, 2, { step: 24, rise: 20 }), thing('birdie', 1744, { on: 300 }), strand(1794, 96, 3, { step: 32, arc: 48 }),
    strand(1808, 14, 3, { step: 8, rise: -50 }),
    strand(1810, 326, 3, { step: 32, arc: 22 }), sloth(1984, 278), strand(2042, 312, 5, { step: 43, arc: -46 }), bloom(2336, 300),
    strand(2354, 356, 3, { step: 26, rise: 28 }), howler(2520, 380), strand(2574, 380, 4, { step: 34, rise: -23 }),
    deep(2046, 90, 3, { up: 8 }), thing('egg', 2076, { on: 130 }), strand(2584, 122, 3, { step: 28, arc: 48 }),
    strand(2676, 172, 1), strand(2668, 230, 1), toucan(2866, 270),
    // o primeiro túnel
    glow(1940, -90), deep(1994, -140, 3, { up: 6 }), glow(2166, -90, 3), thing('worm', 2212, { on: -90 }), deep(2390, -90, 2),
    glow(2352, -90, 1), deep(2245, -80), deep(2286, -20), deep(2245, 30),
    glow(2470, -130), deep(2700, -100, 2), glow(2840, -90, 3), glow(2932, -90),
    thing('mataVagalumes', 2262, { on: -120, up: 50, spread: 60, count: 6 }),
    thing('bunch', 2828, { on: 150 }), thing('worm', 2806, { on: 110 }), // dentro do gigante
    row(2362, 4, { step: 30 }),
  ];
  const SLOPE = [ // a descida comprida, e as copas por cima dela
    row(3052, 5, { step: 34 }), onSoil('capy', 3290), onSoil('capy', 3352), row(3352, 5, { step: 34 }), howler(3216, 270), bloom(3292, 270),
    thing('birdie', 2990, { on: 280 }),
    strand(3108, 306, 3, { step: 28, arc: 20 }), strand(3316, 334, 3, { step: 28, rise: 26 }),
    trail('pequi', 3600, 4, { on: 350, step: 48 }),
  ];
  const CREEK = [ // igarapé e lama
    strand(3626, 44, 3, { step: 24, arc: 12 }), strand(3752, 92, 3, { step: 34, arc: -20 }), strand(3922, 92, 3, { step: 34, arc: -20 }),
    strand(4086, 78, 3, { step: 32, rise: -18 }),
    [3782, 3962].map((x) => thing('float', x, { y: -47, width: 60, skin: 'mataBoia', sinks: 26, pace: 16 })), fish(3640, 3780, 70),
    fish(3820, 3990, 46), fish(3900, 4060, 88), onSoil('bunch', 3890),
    strand(3818, 270, 3, { step: 28, arc: 18 }), toucan(4070, 246), strand(4154, 288, 3, { step: 28, arc: 18 }), sloth(4290, 256),
    onSoil('capy', 4226), strand(4400, 80, 3, { step: 32, arc: 24 }),
    bloom(4366, 262), strand(4386, 322, 3, { step: 26, rise: 28 }), thing('birdie', 4540, { on: 370 }),
    trail('pequi', 4632, 3, { on: 340, step: 44 }), frog(4608, 840),
  ];
  const HALL = [ // o salão dos cogumelos, e o que passa por cima dele
    strand(4662, 84, 3, { step: 28, arc: 48 }), strand(4686, 0, 3, { step: 6, rise: -46 }), glow(4796, -110, 3),
    deep(4850, -134, 3, { up: 6 }), glow(4972, -90, 1), glow(5030, -70, 2), glow(5250, -70, 2), glow(5204, -70, 3), glow(5340, -110),
    glow(5420, -110, 3),
    coral(4986, 5034, { on: -90 }), [5084, 5160].map((x) => cap(x, -70, 560)), strand(5098, -112, 3, { step: 24, arc: 26 }),
    thing('bunch', 5122, { on: -70, up: 136 }),
    thing('mataVagalumes', 5120, { on: -70, up: 76, spread: 130, count: 16 }),
    thing('worm', 5290, { on: -110 }), deep(5376, -110, 2), cap(5480, -100, 840), strand(5480, -104, 3, { step: 0, rise: 56 }),
    strand(5506, 80, 2),
    bloom(4866, 220), strand(4886, 266, 3, { step: 26, rise: 26 }), strand(5120, 330, 5, { step: 45, arc: -46 }), howler(5060, 310),
    thing('birdie', 5440, { on: 300 }), strand(5500, 324, 2, { step: 28 }),
    thing('mataSauvas', 4794, { width: 170, count: 9, pace: -13 }), nest(2, 4784), onSoil('large', 5180), onSoil('worm', 5310),
    row(4872, 4, { step: 30 }), strand(5138, 108, 4, { step: 28, arc: 22 }),
  ];
  const GIANT_TOP = [ // a emergente, com o ninho da harpia no alto
    row(5640, 3, { step: 30 }), strand(5776, 112, 3, { step: 0, rise: 34 }), row(5984, 3, { step: 30 }), // o sapo joga até o cipó
    morpho(5600, 5760, 90), frog(5776, 760), strand(5884, 352, 1), bloom(5962, 336, { power: 700 }),
    strand(5964, 384, 2, { step: 0, rise: 34 }), strand(5706, 332, 2, { step: 28, rise: 8 }), strand(5798, 396, 3, { step: 22, rise: 34 }),
    thing('mataMorador', 6028, { on: 460, rest: ['mataHarpia1', 'mataHarpia2'], alert: 'mataHarpia3', near: 170, turns: true }),
    trail('pequi', 6104, 5, { on: 450, step: 44 }), onSoil('mound', 6090), sloth(6172, 248), bloom(6266, 256),
    strand(6292, 320, 3, { step: 30, rise: 30 }),
  ];
  const KNOLL = [ // o morro da samaúma e a gruta das samambaias
    row(6350, 2, { step: 34 }), onSoil('small', 6610), howler(6532, 386), thing('birdie', 6470, { on: 386 }),
    trail('pequi', 6596, 4, { on: 380, step: 46 }), toucan(6920, 280), strand(6800, 298, 2, { step: 36 }), strand(6804, 74, 1),
    deep(6640, 22, 4, { step: 32 }),
    glow(6428, -20, 3, { wakes: true }), glow(6478, -20, 1, { wakes: true }), glow(6532, -10, 0, { wakes: true }),
    thing('bunch', 6506, { on: -10 }), thing('mataVagalumes', 6476, { on: -10, up: 44, spread: 46, count: 7 }),
  ];
  const VALLEY = [ // o vale dos cipós, o tobogã e a chegada
    onSoil('capy', 7050), onSoil('capy', 7108), row(7086, 5, { step: 34 }), onSoil('bunch', 7384), onSoil('mound', 7450), frog(7530, 860),
    thing('bigEgg', 7444, { on: 70 }), bloom(7654, 70), coral(7916, 7984),
    row(7560, 4, { step: 30 }), row(7752, 4, { step: 30 }), strand(8036, -96, 3, { step: 26, arc: 22 }), onSoil('birdie', 8166),
    row(8246, 2), row(8340, 2), // um par em cada degrau do último barranco
    thing('birdie', 7076, { on: 300 }), strand(7136, 328, 2, { step: 32 }),
    [7276, 7481, 7686].map((x) => strand(x, 322, 3, { step: 40, arc: 24 })), // de cipó em cipó
    trail('pequi', 8050, 5, { on: 310, step: 54 }), morpho(7300, 7480, 120), morpho(7760, 7940, 80),
    trail('pequi', 8366, 5, { on: 240, step: 44 }), toucan(7966, 306), onSoil('bunch', 8430), onSoil('small', 8520), row(8716, 3),
    morpho(8680, 8860, 84), onSoil('birdie', 8800), thing('mataVagalumes', 8994, { up: 34, spread: 60, count: 9 }), howler(9110, 60),
    thing('mataSauvas', 9150, { width: 240, count: 13 }), nest(3, 9400),
  ];

  return {
    id: 'mata', name: 'MATA DOS CIPÓS', line: 'POR CIMA, PELO CHÃO OU POR BAIXO', biome: BIOMA_MATA, hour: 0, dark: 2, par: 52, gold: 31,
    ground: GROUND,
    relief: [
      bed(3605, 4204), bed(4391, 4479), bed(8012, 8116),
      // os buracos, com terra no fundo em vez de céu
      ...PITS.map((points) => cave([points[0], points.at(-1)], points, { back: true, rough: 0 })),
      // primeiro túnel, com uma clareira no meio
      cave([[1862, -76], [1940, -84], [1980, -128], [2080, -130], [2120, -86], [2250, -50], [2400, -70], [2480, -112], [2580, -84]],
        [[1862, -156], [1960, -158], [1980, -156], [2080, -156], [2200, -176], [2320, -170], [2440, -150], [2580, -156]]),
      cave([[2232, 58], [2300, 58]], [[2232, -100], [2300, -100]], { back: true, rough: 0 }),
      ledge(2232, -96, 26, { skin: 'raiz' }), ledge(2272, -34, 28, { skin: 'raiz' }), ledge(2232, 20, 26, { skin: 'raiz' }),
      // tora oca
      cave([[2010, 98], [2140, 98]], [[2010, 70], [2140, 70]], { back: true, rough: 0 }),
      block([[2010, 118], [2140, 118]], [[2010, 98], [2140, 98]], { kind: 'madeira' }),
      // por baixo do gigante
      cave([[2634, -70], [2760, -96], [2880, -80], [2964, -60]], [[2634, -156], [2800, -164], [2964, -156]]),
      // o gigante oco
      cave([[2736, 262], [2846, 262]], along(2736, 2846), { back: true, rough: 0 }),
      cave([[2700, 116], [2738, 116]], [[2700, 90], [2738, 90]], { back: true, rough: 0 }),
      block([[2700, 262], [2738, 262]], [[2700, 116], [2738, 116]], { kind: 'madeira' }),
      block([[2846, 262], [2884, 262]], [[2846, 84], [2855, 52], [2861, 62], [2869, 40], [2876, 60], [2884, 82]], { kind: 'madeira' }),
      ledge(2736, 262, 112, { skin: 'galho' }), ledge(2808, 138, 38, { skin: 'raiz' }),
      // o bolsão do ninho, por cima da entrada: só se chega a ele por cima do tabique
      block([[2738, 158], [2790, 158]], [[2738, 134], [2790, 134]], { kind: 'madeira' }),
      block([[2781, 222], [2790, 222]], [[2781, 158], [2790, 158]], { kind: 'madeira' }),
      ledge(2652, 146, 48, { skin: 'orelhaE' }), ledge(2640, 204, 60, { skin: 'orelhaE' }),
      // segundo túnel: o salão dos cogumelos. O trecho baixo tem as faces retas, para dar altura a quem quica num bicho na frente dele
      cave([[4722, -70], [4800, -88], [4836, -92, 'r'], [4840, -122, 'r'], [4918, -122, 'r'], [4922, -78, 'r'], [4960, -58], [5080, -30],
        [5220, -50], [5300, -100], [5444, -96]],
        [[4722, -150], [4840, -150], [4920, -150], [4980, -200], [5200, -204], [5280, -180], [5444, -180]]),
      // a gruta das samambaias, embaixo do morro: boca virada para a direita, parede de samambaias no fundo
      cave([[6590, 14], [6700, 60], [6792, 76]], [[6590, -36], [6690, -26], [6792, 26]]),
      cave([[6410, -12], [6446, 26], [6504, 32], [6556, 8]], [[6410, -78], [6452, -90], [6512, -72], [6556, -38]]),
      cave([[6550, 10], [6594, 12]], [[6550, -38], [6594, -38]]),
      plug('mata-samambaias', 'enter', [[6552, 12], [6592, 16]], [[6552, -40], [6592, -40]]),
      // cobre também a terra em volta, que a luz dos cogumelos clareia
      plug('mata-gruta', 'enter', [[6390, 48], [6552, 48]], [[6390, -130], [6552, -130]]),
      // copas: a beira e o primeiro balanço
      bough(742, 196, 130, 'M'), bough(960, 182, 104, 'M'), bough(1370, 168, 148, 'E'), ledge(1470, 120, 46, { skin: 'orelhaE' }),
      ledge(1564, 222, 48, { skin: 'orelha' }), bough(1640, 290, 150, 'M'), bough(1900, 278, 116, 'M'),
      bough(2230, 290, 124, 'E'), bough(2424, 368, 124, 'M'), bough(2546, 368, 146, '', { to: 272 }),
      // depois do gigante
      bough(2900, 272, 190), bough(3190, 262, 124, 'M'), bough(3420, 366, 142, 'M'), bough(3560, 366, 246, '', { to: 240 }),
      bough(3850, 236, 290, 'E'),
      bough(4230, 256, 160, 'M'), bough(4450, 362, 130, 'M'), bough(4578, 362, 212, 'E', { to: 256 }), bough(4826, 212, 70),
      bough(4960, 300, 140, 'M'),
      bough(5330, 290, 150, 'M'),
      // a emergente
      bough(5560, 285, 124, 'M'), bough(5880, 204, 150, 'M'), ledge(5862, 312, 42, { skin: 'orelhaE' }), bough(5926, 324, 62),
      ledge(5850, 446, 210, { skin: 'ninho' }), bough(6056, 440, 270, '', { to: 296 }), bough(6130, 248, 160, 'M'),
      bough(6410, 378, 150, 'M'), bough(6558, 378, 236, '', { to: 254 }),
      // o vale dos cipós
      bough(6880, 270, 110, 'M'), bough(7010, 290, 110, 'M'), bough(7892, 296, 112, 'M'), ledge(7878, 236, 50, { skin: 'orelhaE' }),
      bough(8002, 296, 360, 'E', { to: 210 }), bough(8362, 210, 258, '', { to: 92 }),
      bough(7424, 60, 116, 'E'), bough(7560, 60, 120),
    ],
    pools: [{ kind: 'water', x: 3600, width: 626, level: -48 }, ...MUD.map((pool) => ({ kind: 'mud', ...pool }))],
    vines: [
      { x: 716, top: 300, bottom: 82 },
      { x: 1220, top: 330, bottom: 104, swing: 50, period: 3 },
      { x: 2122, top: 440, bottom: 226, swing: 54, period: 2.8 },
      { x: 3700, top: 292, bottom: 30, swing: 44, period: 2.8 }, { x: 3870, top: 240, bottom: 30, swing: 44, period: 2.8, phase: 0.5 },
      { x: 4040, top: 240, bottom: 30, swing: 44, period: 2.8 },
      { x: 5215, top: 440, bottom: 236, swing: 54, period: 2.8 },
      { x: 5768, top: 450, bottom: 214, swing: 74, period: 3 },
      ...[0, 1, 2, 3].map((i) => ({ x: 7215 + i * 205, top: 440, bottom: 220, swing: 62, period: 2.6, phase: 0.6 - 0.29 * i })),
    ],
    items: [
      roof, thing('mataCipos', 0, { width: 9500 }), MUD.map(({ x, width, level }) => thing('mataLama', x, { width, y: level })),
      picture('mataGiganteGalhos', 2792, 226, { far: true }), picture('mataGigantePe', 2792, 50),
      thing('mataFachada', 2792, { on: 95, up: -5, sprite: 'mataGiganteCasca', room: [2, 146, 0, 172] }),
      picture('mataRaizArco', 2680, 84, { front: true }),
      picture('mataEmergente', 5920, 49, { far: true }), picture('mataSamauma', 6500, 80, { far: true }),
      thing('mataSerragem', 2697, { on: 95, tall: 26 }), thing('mataVagalumes', 2694, { on: 95, up: 26, spread: 26, count: 5 }),
      tree(2, 806), tree(1, 1030, { flip: true }), tree(3, 1540), tree(2, 1712, { flip: true }), tree(1, 1956), tree(3, 2342),
      tree(2, 2486), hillTree(1, 3250), hillTree(7, 3470, 530), hillTree(3, 4262), tree(2, 4510), tree(1, 4806), hillTree(3, 5030),
      tree(1, 5404), tree(5, 5620), tree(4, 6200, { flip: true }), picture('mataCopa2', 5610, 292, { far: true }),
      picture('mataCopa1', 6214, 296, { far: true }), hillTree(1, 6706), tree(2, 6930), hillTree(3, 7064),
      hillTree(6, 8364, 520), tree(6, 7548), hillTree(6, 3546, 560), hillTree(7, 7352, 630),
      tree(6, 7946, { flip: true }), tree(6, 4146),
      // os galhos e os tufos em que os cipós se prendem
      picture('mataEsteio1', 748, 276, { far: true, flip: true }), picture('mataEsteio2', 1135, 290, { far: true }),
      [[716, 276], [1220, 306], [2122, 434], [5215, 434], [5768, 426], [7215, 430], [7420, 430], [7625, 430], [7830, 430]].map(
        ([x, y], i) => picture('mataFolhas1', x, y, { front: true, flip: i % 2 > 0 })),
      thing('mataFachada', 5880, { on: 470, up: -14, sprite: 'mataFolhas3', room: [-40, 260, -6, 200] }),
      thing('mataFachada', 2075, { on: 74, up: -4, sprite: 'mataTora', room: [10, 142, 0, 34] }),
      picture('mataSamaumaFim', 8994, 2, { far: true }),
      PITS.map((points) => picture('mataBeira', (points[0][0] + points.at(-1)[0]) / 2, points[0][1] - 8, { far: true })),
      thing('decor', 2245, { on: 24, up: 28, frames: ['mataBeira'], far: true }),
      PITS.flatMap((points) => [[points[0], 1], [points.at(-1), 2]]).map(([[x, y], kind]) =>
        picture(`mataSamambaia${kind}`, x + (kind === 1 ? 3 : -4), y - (kind === 1 ? 54 : 42), { front: true })),
      thing('mataFeixe', 2268, { y: -170, tall: 234, beam: 62, well: [2233, 2300, -44] }), thing('mataCortina', 6552, { y: 20, width: 44 }),
      thing('mataVagalumes', 6664, { on: 30, up: 34, spread: 30, count: 6, into: [6570, -8] }),
      thing('sign', 560, { text: 'SEGURE O PULO PARA AGARRAR E SUBIR O CIPÓ' }),
      onSoil('sign', 1130, { text: 'SALTE QUANDO ELE BALANÇAR PARA A FRENTE' }),
      [EDGE, HILL, SLOPE, CREEK, HALL, GIANT_TOP, KNOLL, VALLEY].flat(3),
    ],
    eggs: [
      { name: 'OVO DO GIGANTE OCO', hint: 'CAI SERRAGEM DO PÉ DO VELHO GIGANTE', x: 2759, on: 180,
        look: { shell: ['canaryLight', 'canary', 'canaryDark'], mark: 'birdDark', pattern: 'anel' },
        hatch: { name: 'TUCANINHO', frames: ['mataFilhoteA1', 'mataFilhoteA2'] } },
      { name: 'OVO DA HARPIA', hint: 'ACIMA DE TODAS AS COPAS HÁ MAIS UMA', x: 5880, on: 470,
        look: { shell: ['white', 'eggLight', 'eggDark'], mark: 'ticoRust', pattern: 'lascas' },
        hatch: { name: 'HARPIAZINHA', frames: ['mataFilhoteB1', 'mataFilhoteB2'] } },
      { name: 'OVO DA SAMAMBAIA', hint: 'AS SAMAMBAIAS DANÇAM, MAS NÃO VENTA', x: 6452, on: -20,
        look: { shell: ['leafLight', 'leaf', 'leafDark'], mark: 'spark', pattern: 'ondas' },
        hatch: { name: 'RÃZINHA', frames: ['mataFilhoteC1', 'mataFilhoteC2'] } },
    ],
    start: { x: 420 }, exit: { x: 8950, y: 20 },
    // Aperta à medida que a mata fecha. Encosta de vez só depois do último barranco, que pede tempo de quem escala
    fire: {
      from: -880, speed: [[500, 119], [2600, 137], [5200, 148], [8950, 154]], maxLead: [[7400, 960], [8100, 800], [8420, 800], [8640, 450]],
    },
  };
})();
