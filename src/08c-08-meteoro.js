/* =====================================================================================================
   FASE 8: NOITE DO METEORO
   O que cai do céu abre caminho: uma estrela fura o morro, outra acende a galeria, cinco viram ponte, e a maior delas muda a fase
   ===================================================================================================== */

const FASE_METEORO = (() => {
  // O bioma desenha as engenhocas, mas a tabela delas só existe depois dele. O sopro é o vento do motor com outra cara
  addGadgets({ ...BIOMA_METEORO.gadgets, meteoroSopro: { ...GADGETS.gust, front: true, draw: BIOMA_METEORO.skins.sopro } });
  const { crater: { x: C }, meteor: METEOR } = BIOMA_METEORO;
  // O murundu em que o meteoro cai: cobre tudo o que só existe depois do tombo
  const HILL = [[C - 360, 52], [C - 20, 118], [C + 30, 118], [C + 170, 101], [C + 270, 92], [C + 340, 60]];
  const ground = [
    // largada e morro
    [0, 236], [110, 220], [290, 60], [430, 0], [600, 14], [800, -8], [1040, 6], [1040, 88], [1046, 99], [1060, 106], [1180, 132],
    [1330, 170], [1420, 173], [1442, 166], [1452, 148], [1452, 22],
    // cidade dos cupins
    [1700, 28], [1850, 56], [2010, 60], [2120, 34], [2400, 26], [2480, 40], [2600, 40], [2740, 70], [2890, 46], [3080, 32], [3300, 34],
    // murundus
    [3480, 96], [3620, 44], [3780, 100], [3872, 54], [3948, 54], [4070, 108], [4230, 48], [4420, 50], [4640, 42], [4800, 54], ...HILL,
    // blocos que o tombo levantou
    [5700, 58], [5820, 66], [6010, 66], [6010, 124], [6190, 158, 'r'], [6240, 158], [6240, 204], [6290, 204], [6450, 172, 'r'],
    [6500, 172], [6500, 236], [6560, 236], [6740, 206, 'r'],
    // fenda grande e chegada
    [7050, 58], [7300, 66], [7480, 62], [8380, 62], [8500, 130], [8620, 134], [8960, 22], [9170, 18], [9370, 18], [9790, 70],
  ];
  const at = (x) => Math.round(heightOn(ground, x)), flat = (from, to, y) => [[from, y], [to, y]];
  const burnt = ground.filter(([x]) => x >= C + 174 && x <= 8380); // o chão que o meteoro cozinhou

  // Torre de cupim: barro que se escala, com um arco na base por onde o campo passa e janelas que acendem
  const tower = (x, width, top, door = 62) => {
    const end = x + width, left = at(x), right = at(end);
    const dome = [[x, top - 16], [x + 8, top - 5], [x + 20, top], [end - 20, top], [end - 8, top - 5], [end, top - 16]];
    const arch = [[x, left + door - 6], [x + 14, left + door], [end - 14, right + door], [end, right + door - 6]];
    return [
      block(dome, [[x, left - 2], [end, right - 2]], { kind: 'madeira' }), cave(arch, [[x, left], [end, right]], { back: true, rough: 2 }),
    ];
  };
  const windows = (x, width, top, count, low = at(x + width / 2) + 78) => thing('meteoroJanelas', x, { width, low, high: top - 14, count });
  const lights = (ember, ...spots) => thing('meteoroLume', spots[0][0], { spots, ember });

  const sky = { y: -400, tall: 1400 }; // o aviso vale para todos os caminhos, do fundo da galeria ao alto das torres
  const star = (n, x, y, sensor, options) => [
    thing('sensor', sensor, { ...sky, id: `meteoro-risco${n}` }), thing('meteoroEstrela', x, { y, waits: `meteoro-risco${n}`, ...options }),
  ];
  const pillars = [[7600, 12], [7742, 2], [7884, 16], [8026, 4], [8168, 14]]; // [meio, topo] das agulhas da fenda grande
  const pit = [[7480, 20], [7700, -196, 'r'], [7760, -206], [8290, -206]], deep = (x) => heightOn(pit, x);

  // --- Traçado, na ordem em que se passa ---------------------------------------------------------------------

  const hillside = [
    cave([[1040, 58], [1240, 64], [1452, 82]], [[1040, 6], [1200, -2], [1290, 0], [1452, 22]]), // túnel do morro
    plug('meteoro-boca', 'event', flat(1040, 1100, 68), flat(1040, 1100, 0)),
    cave(flat(1208, 1274, 4), flat(1208, 1274, -150)), ledge(1204, -2, 74, { skin: 'raiz' }), // poço embaixo da ponte de raiz
  ];
  const gallery = [
    cave(
      [ // teto
        [1130, -100], [1200, -84], [1400, -88], [1600, -138], [1690, -150], [1724, -181], [1880, -181], [1916, -148], [2060, -120],
        [2196, -112], [2300, -116], [2420, -76], [2664, -74], [2760, -112], [3040, -118], [3100, -96], [3420, -96], [3480, -150],
        [3700, -156], [3960, -126], [4130, -112], [4180, -76], [4330, 62, 'r'], [4392, 70],
      ],
      [ // chão
        [1130, -150], [1270, -152], [1400, -158], [1620, -208], [1960, -208], [2040, -208], [2150, -176], [2300, -180], [2440, -184],
        [2880, -188], [3040, -250], [3090, -252], [3090, -320], [3430, -320], [3430, -246], [3560, -232], [3760, -206], [3960, -194],
        [4120, -178], [4160, -164], [4392, 50, 'r'],
      ],
    ),
    cave(flat(2196, 2256, -14), flat(2196, 2256, -130)), cave(flat(2250, 2344, -14), flat(2250, 2344, -72)), // nicho do ovo de ema
    cave(flat(2800, 2858, 90), flat(2800, 2858, -130)),
    plug('meteoro-claraboia', 'event', [[2797, at(2797)], [2861, at(2861)]], flat(2797, 2861, -112)),
    ledge(4310, 50, 92, { skin: 'raiz' }),
  ];
  const city = [
    ...tower(1560, 96, 152), ...tower(1768, 80, 204), ...tower(1948, 88, 238),
    block(flat(1846, 1950, 142), [[1846, 112], [1898, 122], [1950, 112]], { kind: 'madeira' }), // passarela de barro
    block([[2132, 82], [2146, 96], [2200, 98], [2290, 90], [2356, 66]], [[2132, 32], [2356, 25]], { kind: 'madeira' }), // a torre caída
    cave([[2132, 62], [2356, 55]], [[2132, 34], [2356, 27]], { back: true, rough: 1 }),
    // a torre com uma chaminé que sobe da galeria
    ...tower(2480, 104, 208), cave(flat(2510, 2554, 204), flat(2510, 2554, -80), { back: true }),
    cave(flat(2510, 2554, 230), flat(2510, 2554, 200)), ledge(2506, 40, 52, { skin: 'raiz' }),
    ...tower(2700, 70, 190), ...tower(2880, 84, 150),
    ledge(2110, 222, 84, { skin: 'pequi' }), ledge(2276, 244, 80, { skin: 'pequi' }),
    // a torre-lanterna: pé de pedra, em que a unha não entra, e a torre de barro oca por cima
    block(flat(3120, 3290, 206), [[3120, 30], [3290, 32]], { kind: 'pedra' }),
    cave([[3120, 96], [3140, 104], [3270, 104], [3290, 96]], [[3120, 33], [3290, 34]], { back: true }),
    block([[3132, 316], [3150, 334], [3180, 342], [3230, 342], [3260, 334], [3278, 316]], flat(3132, 3278, 200), { kind: 'madeira' }),
    // dentro dela: a câmara do alto, com a porta do lado de cá, a chaminé que desce até o arco e a parede que racha sem o ovo
    cave(flat(3132, 3262, 318), flat(3132, 3262, 270), { back: true }),
    cave(flat(3192, 3236, 274), flat(3192, 3236, 98), { back: true }), ledge(3188, 270, 52, { skin: 'raiz' }),
    cave(flat(3258, 3282, 316), flat(3258, 3282, 270)),
    plug('meteoro-janela', 'event', flat(3258, 3278, 318), flat(3258, 3278, 268), { kind: 'madeira' }),
    ledge(3040, 94, 80, { skin: 'orelha' }),
  ];
  const branches = [[3350, 236, 92], [3420, 150, 70], [3520, 196, 84], [3660, 214, 90], [3830, 190, 84], [3990, 206, 90], [4160, 166, 84]];
  const mounds = [
    ...branches.map(([x, y, width]) => ledge(x, y, width, { skin: 'pequi' })),
    // o ninho das corujas: cava-se por cima, e um poço o liga à galeria
    cave([[3790, -12], [3850, 4], [3960, 4], [4000, -12]], flat(3790, 4000, -52)),
    cave(flat(3888, 3930, 90), flat(3888, 3930, -4)), plug('meteoro-montinho', 'dig', flat(3885, 3933, 54), flat(3885, 3933, 0)),
    cave(flat(3946, 3986, -50), flat(3946, 3986, -130)), ledge(3942, -52, 48, { skin: 'raiz' }),
  ];
  // O sulco que o meteoro abre, o meteoro encalhado no fim dele e a fresta de trás. Depois do poço, a terra sobe em degraus de laje até a
  // beirada que o tombo levantou: quem cai ali sai sem pensar, e quem olha para baixo vê a luz
  const furrow = [
    [C - 360, 52], [C - 170, -36], [C - 110, METEOR.floor, 'd'], [C + 154, METEOR.floor], [C + 154, -46], [C + 178, -42, 'r'],
    [C + 178, -10], [C + 202, -6, 'r'], [C + 202, 28], [C + 222, 32, 'r'], [C + 222, 72], [C + 246, 90], [C + 268, 90], [C + 340, 60],
  ];
  const bed = [ // até onde o tombo mexeu na terra: um palmo embaixo do sulco, e bem mais debaixo do meteoro
    [C - 360, 47], [C - 334, 18], [C - 290, -24], [C - 170, -84], [C - 112, -128], [C + 60, -140], [C + 154, -124], [C + 178, -92, 'r'],
    [C + 202, -58, 'r'], [C + 224, -20, 'r'], [C + 250, 40, 'r'], [C + 270, 48], [C + 316, 34], [C + 340, 55],
  ];
  const farRim = [[C - 360, 52], [C - 290, 26], [C - 150, -8], [C + 60, -14], [C + 190, 12], [C + 262, 48], [C + 340, 60]], altar = -46;
  const crater = [
    // Os remendos vêm antes de tudo, porque furam o que encontram: o que o tombo deixa se monta depois, dentro do vão do murundu
    plug(METEOR.plug, 'event', flat(C - 20, C + 18, 80), flat(C - 20, C + 18, 34), { kind: 'pedra' }),
    plug(METEOR.crater, 'event', HILL, bed),
    cave(flat(C - 360, C + 340, 300), farRim, { open: true, rough: 0 }), // o céu, até a beirada de trás da cratera
    block(furrow, bed, { kind: 'areia' }),
    // a cama do meteoro, com as camadas em rampa para emendar na terra que ele empurrou, o meteoro e essa terra
    block([[C - 112, 17], [C - 84, 44], [C + 30, METEOR.floor], [C + 114, METEOR.floor]], flat(C - 112, C + 114, -126), { kind: 'areia' }),
    block(METEOR.top, flat(C - 112, C + 112, METEOR.floor), { kind: 'pedra' }),
    block([[C - 172, -38], [C - 120, 10, 'r'], [C - 84, 44, 'r']],
      [[C - 172, -84], [C - 112, -126], ...flat(C - 112, C - 84, METEOR.floor)], { kind: 'areia' }),
    cave(METEOR.roof, flat(C - 72, C + 113, METEOR.floor), { back: true, rough: 0 }),
    cave(flat(C - 20, C + 18, 110), flat(C - 20, C + 18, 28)),
    ledge(C - 23, altar, 44, { skin: 'ouro' }),
  ];
  // Rachadura: do alto, vê-se o céu só até um palmo abaixo da beirada; dali para o fundo é a parede da terra, com a brasa lá embaixo
  const crack = (from, to, y) => {
    const middle = (from + to) / 2, [left, right] = [at(from - 1), at(to + 1)], notch = Math.min(left, right) - 26;
    const rim = [
      [from, left - 10], [middle - 26, notch, 'r'], [middle - 4, notch + 9, 'r'], [middle + 14, notch - 5, 'r'], [to, right - 14, 'r'],
    ];
    return [cave(flat(from, to, 330), rim, { open: true, rough: 0 }), cave(rim, flat(from, to, y), { rough: 0 })];
  };
  // Três rachaduras a céu aberto e a galeria quente que as liga. Lá na frente há um aperto em que só a bola passa
  const cracks = [
    ...crack(5832, 5940, -150), ...crack(6190, 6290, -168), ...crack(6450, 6560, -176),
    cave([[5936, -84], [6194, -100]], [[5936, -150], [6194, -168]]), cave([[6286, -100], [6454, -108]], [[6286, -168], [6454, -176]]),
    cave(
      [[6556, -108], [6700, -130], [6900, -170], [7100, -186], [7300, -190], [7330, -226, 'r'], [7376, -226], [7400, -184, 'r'],
        [7480, -180], [7710, -130]],
      [[6556, -176], [6700, -200], [6900, -240], [7060, -252], [7480, -250], [7710, -204]],
    ),
  ];
  // Agulha: cabeça larga em que se pisa, pescoço fino e pé aberto, com um arco por onde passa quem vai pelo fundo
  const needle = ([x, top], i) => {
    const span = 32, [left, right] = [x - span, x + span], lean = (i % 2 ? 3 : -3), neck = x + lean, high = top - 30;
    const above = (rise) => [[left, deep(left) + rise], [right, deep(right) + rise]];
    const foot = [
      [left, deep(left) + 50], [x - 17, deep(x) + 74], [neck - 13, deep(x) + 128], [neck + 13, deep(x) + 128], [x + 17, deep(x) + 74],
    ];
    const arch = [[left, deep(left) + 34], [x - 12, deep(x - 12) + 42], [x + 12, deep(x + 12) + 42], [right, deep(right) + 34]];
    const under = [[x - 22, top - 27], [neck - 12, top - 44], [neck + 12, top - 44], [x + 22, top - 25]];
    return [
      ...(x > 7700 ? [block([...foot, [right, deep(right) + 50]], above(-14), { kind: 'areia' })] : []), // na ladeira, o pé já é a terra
      block(flat(neck - 13, neck + 13, high), flat(neck - 13, neck + 13, deep(x) + (x > 7700 ? 60 : -20)), { kind: 'areia' }),
      block([[x - 22, top - 10], [x - 12, top], [x + 12, top], [x + 22, top - 10]], under, { kind: 'areia' }),
      cave(arch, above(0), { back: true, rough: 1 }),
    ];
  };
  // A fenda grande: ponte de estrelas em cima, meia-lua com arcos embaixo
  const chasm = [
    cave(flat(7480, 8290, 300), pit, { open: true }), ...pillars.flatMap(needle),
    // na parede do fim, orelhas-de-pau acesas: iluminam o paredão e fazem escada para quem errou o sopro
    ...[[8250, -132, 44], [8262, -54, 34], [8252, 20, 42]].map(([x, y, width]) => ledge(x, y, width, { skin: 'orelha' })),
  ];

  // --- Coisas e bichos ------------------------------------------------------------------------------------------

  const tree = (x, name, on) => thing('decor', x, { on, frames: [`meteoroPequi${name}`], far: true });
  const scenery = [
    tree(2246, 'D', 40), tree(3480, 'A', 110), tree(3780, 'B', 110), tree(4072, 'C', 116),
    windows(1560, 96, 152, 3), windows(1768, 80, 204, 5), windows(1948, 88, 238, 6), windows(2700, 70, 190, 3), windows(2880, 84, 150, 2),
    windows(8736, 80, 176, 4),
    lights(false, [3214, 90, 50]),
    lights(false, [1180, -90], [1390, -100], [1560, -150], [1850, -190], [2010, -170], [2130, -140], [2330, -130], [2620, -130],
      [2980, -150], [3120, -200], [3420, -200], [3640, -170], [3850, -150], [4060, -130]),
    lights(true, [5990, -100], [6160, -110], [6370, -120], [6640, -150], [6860, -190], [7060, -200], [7250, -200], [7440, -200]),
    lights(true, [7670, -100], [7820, -100], [7955, -100], [8100, -100]),
  ];
  const flicker = (name, count) => Array.from({ length: count }, (_, i) => `meteoro${name}${i + 1}`);
  // As galerias, por dentro da parede: jardins de fungo, raízes e, no salão embaixo da chaminé, a rainha dos cupins
  const REACH = { A: 84, B: 66, C: 52 }; // até onde vai a luz de cada tamanho de jardim
  const garden = (x, size, on, up) => thing('meteoroCamara', x, { on, up, frames: [`meteoroJardim${size}`], reach: REACH[size] });
  const curtain = (x, on, up) => thing('decor', x, { on, up, frames: flicker('Cortina', 4), rate: 1.6 });
  const cellar = [
    garden(1300, 'C', -120, 36), garden(1500, 'B', -120, 38), garden(2136, 'C', -140, 34), garden(2420, 'B', -120, 56),
    thing('meteoroCamara', 2690, { on: -130, up: 60, frames: flicker('Rainha', 2), rate: 1.2, reach: 110 }),
    garden(2990, 'B', -140, 44), garden(3142, 'A', -260, 150), garden(3264, 'A', -260, 116), garden(3386, 'B', -260, 158),
    garden(3600, 'B', -180, 40), garden(3820, 'C', -150, 34), garden(4040, 'B', -140, 38),
    curtain(3506, -180, 48), curtain(3716, -170, 14), curtain(3930, -140, 24),
  ];
  const opening = [
    thing('sign', 860, { text: 'O QUE CAI ABRE CAMINHO!' }), thing('small', 720), trail('pequi', 520, 5),
    trail('pequi', 1016, 4, { step: 0, rise: 26, up: 24 }),
    star(1, 1056, 44, 440, { opens: ['meteoro-boca'], time: 1.5 }), trail('pequi', 1112, 4, { on: 40 }),
    trail('pequi', 1240, 4, { on: -60, up: 108, step: 0, rise: -26 }), trail('pequi', 1320, 5, { on: 60 }),
  ];
  const below = [
    trail('pequi', 1330, 6, { on: -120 }), trail('worm', 1800, 3, { on: -190 }),
    thing('critter', 1960, { to: 2090, on: -150, frames: ['meteoroCanastra1', 'meteoroCanastra2'], rate: 4, speed: 26, mood: 'manso' }),
    thing('bouncer', 2226, { on: -140, width: 44, tall: 26, power: 660 }), thing('bigEgg', 2312, { on: -40 }), // cogumelo e ninho da ema
    trail('pequi', 2226, 4, { on: -140, up: 50, step: 0, rise: 22 }),
    // a estrela que fura o teto da galeria
    thing('sensor', 2690, { y: -260, tall: 160, id: 'meteoro-claro' }),
    thing('meteoroEstrela', 2829, {
      y: -146, width: 50, tall: 42, from: [-60, 420], time: 1.3, waits: 'meteoro-claro', opens: ['meteoro-claraboia'],
    }),
    trail('pequi', 2420, 6, { on: -130 }), trail('pequi', 2829, 5, { on: -130, up: 60, step: 0, rise: 30 }),
    [3150, 3262, 3372].map((x) => thing('bouncer', x, { on: -280, width: 56, tall: 54, power: 560 })),
    [3206, 3317].map((x) => trail('pequi', x - 26, 3, { on: -280, up: 130, arc: 20, flat: true })), trail('worm', 3560, 3, { on: -190 }),
    trail('pequi', 3980, 5, { on: -150 }),
  ];
  const bats = (x, to, up) => thing('critter', x, {
    to, on: 1, up, frames: ['meteoroMorcego1', 'meteoroMorcego2'], rate: 8, speed: 54, fly: true, wave: 16, pace: 3, mood: 'manso',
  });
  const treetops = [
    trail('pequi', 1474, 4, { up: 128, arc: 14, flat: true }), trail('pequi', 1664, 4, { on: 60, up: 150, rise: 14, arc: 16, flat: true }),
    trail('birdie', 1880, 2, { on: 160 }),
    trail('pequi', 2116, 3), trail('pequi', 2284, 3), trail('pequi', 2366, 4, { on: 60, up: 232, arc: 16, flat: true }),
    trail('pequi', 2602, 4, { up: 194, arc: 14, flat: true }),
    thing('meteoroSopro', 2510, { y: -184, width: 44, tall: 404, lift: 2500 }),
    // a torre-lanterna: o tamanduá-mirim que olha para ela, a frente de barro, o facho e a rachadura
    thing('critter', 3084, {
      on: 120, frames: ['meteoroMirim1', 'meteoroMirim1', 'meteoroMirim1', 'meteoroMirim2'], rate: 3, mood: 'mola', power: 560,
    }),
    thing('cover', 3205, { on: 290, sprite: 'meteoroLanterna', room: [0, 146, 0, 52] }),
    thing('meteoroFacho', 3205, { y: 296, wall: 3268, plug: 'meteoro-janela', egg: 2 }), thing('meteoroRacha', 3268, { y: 294 }),
    windows(3146, 118, 272, 4, 212),
    bats(2150, 2290, 292), bats(3400, 3540, 272), bats(3700, 3860, 262), bats(4000, 4150, 258), // vêm pela flor do pequi
    trail('pequi', 3362, 3), trail('pequi', 3676, 3), trail('pequi', 4006, 3),
    trail('pequi', 3606, 3, { on: 60, up: 190, arc: 12, flat: true }), trail('pequi', 3922, 4, { on: 60, up: 176, arc: 18, flat: true }),
  ];
  const pile = 3909, owl = (x) => thing('meteoroCoruja', x, { looks: pile, on: 120 }); // todas olham para o montinho
  const field = [
    thing('small', 1712), thing('mound', 2076), thing('large', 3016), thing('mound', 3390, { on: 120 }), thing('large', 3634, { on: 120 }),
    thing('mound', 4132, { on: 120 }), thing('mound', 4610),
    trail('pequi', 1600, 4, { on: 60 }), trail('pequi', 1920, 5, { on: 80 }), trail('pequi', 2170, 6, { on: 50 }), trail('pequi', 2770, 5),
    trail('pequi', 3170, 4, { on: 60 }), trail('pequi', 3480, 6, { on: 120 }), trail('pequi', 4250, 5, { on: 80 }),
    [3722, 3776, 3834, 3990, 4052, 4090].map(owl),
    thing('meteoroTampa', 3786, { width: 218, low: -56, high: 8 }), thing('meteoroMonte', pile, { on: 120, until: 'meteoro-montinho' }),
    thing('critter', 3560, { to: 3716, on: 120, frames: ['ema1', 'ema2', 'ema3', 'ema4'], rate: 12, speed: 150, mood: 'mola', power: 560 }),
    thing('sign', 4440, { text: 'AQUI NUNCA ACONTECE NADA.' }),
  ];
  const impact = [
    thing('sensor', C - 820, { ...sky, id: 'meteoro-ceu' }), thing('meteoroFumaca', C), thing('meteoroOuro', C), thing('meteoroCasca', C),
    thing('comet', C, { y: 26, from: [-1060, 270], time: 2.2, waits: 'meteoro-ceu', opens: [METEOR.crater] }),
    thing('meteoroTeto', C - 1, { y: 34, width: 38, crest: 86, plug: METEOR.plug, egg: 0 }),
    trail('pequi', C - 30, 5, { up: 22, arc: 12, flat: true }), trail('pequi', C + 124, 4, { up: 30, arc: 16, flat: true }),
  ];
  const ember = (x, size, traits) => thing('obstacle', x, { sprite: `meteoroBrasa${size}`, traits }); // caco do meteoro
  const handful = ([x, y]) => [-24, 0, 24].map((off) => { // três pequis em arco, medidos do chão, que no fundo da fenda é outro
    const floor = x > 7600 ? -204 : deep(x + off);
    return thing('pequi', x + off, { on: floor + 30, up: y - Math.abs(off) / 2 - floor });
  });
  const ruin = (x, name, count, options) => thing('meteoroTombo', x, {
    after: METEOR.crater, frames: flicker(name, count), rate: 3, ...options,
  });
  const gash = (from, to, low, open) => [ // o que se vê dentro de uma rachadura
    thing('meteoroBrasido', from, { width: to - from, low, high: Math.min(at(from - 1), at(to + 1)) - 32, open }),
    thing('decor', from - 4, { up: -63, frames: ['meteoroQuina'] }),
    thing('decor', to + 4, { up: -63, frames: ['meteoroQuina'], flip: true }),
  ];
  const wreck = [
    gash(5832, 5940, -150, [false, true]), gash(6190, 6290, -168), gash(6450, 6560, -176),
    ruin(5668, 'TombadaB', 3), ruin(6100, 'TorreRota', 2), ruin(6380, 'Caco', 2), ruin(6680, 'TombadaA', 3, { up: -16 }),
    ruin(7230, 'TombadaB', 3), ruin(7420, 'TorreRota', 2, { flip: true }),
  ];
  const scorched = [
    ember(5736, 1), ember(7030, 2, { breakable: true }), ember(7330, 1),
    thing('geyser', 5886, { on: 0, tall: 250, every: 2.6, blows: 1.3, skin: 'vapor' }),
    thing('geyser', 6240, { on: 0, tall: 350, every: 2.8, blows: 1.4, phase: 1, skin: 'vapor' }),
    trail('pequi', 5846, 4, { from: 5820, up: 70, arc: 20, flat: true }), trail('pequi', 6200, 4, { up: 104, arc: 14, flat: true }),
    trail('pequi', 6466, 4, { up: 116, arc: 14, flat: true }),
    trail('pequi', 6620, 8, { step: 34 }), trail('pequi', 6020, 5, { on: -110 }), trail('pequi', 6320, 4, { on: -120 }),
    trail('worm', 6720, 3, { on: -170 }), trail('pequi', 7180, 5, { on: -200 }),
    // a ponte: uma estrela por agulha e um punhado por salto
    pillars.map(([x, top], i) => star(i + 2, x, top + 46, x - 520, { width: 50, tall: 44, time: 1.3 })),
    [[7530, 112], [7671, 106], [7813, 108], [7955, 108], [8097, 112]].map(handful),
    // o fundo da fenda e o sopro quente que devolve ao campo
    trail('pequi', 7700, 15, { on: -170, step: 30 }), thing('meteoroSopro', 8206, { y: -206, width: 60, tall: 330, lift: 2500 }),
    trail('pequi', 8236, 5, { on: -150, up: 60, step: 0, rise: 40 }),
  ];
  const homestretch = [
    thing('ema', 8560), thing('mound', 8890), trail('pequi', 8400, 4), trail('pequi', 8752, 3), trail('pequi', 8640, 6, { step: 30 }),
    trail('pequi', 9010, 7),
  ];

  return {
    id: 'meteoro', name: 'NOITE DO METEORO', line: 'O CÉU RISCA E O CHÃO ACENDE', biome: BIOMA_METEORO, hour: 2, dark: 2, par: 51, gold: 35,
    ground,
    relief: [
      block(burnt, burnt.map(([x, y, shape], i) => [x, y - 34 - (i % 3) * 7, shape]), { kind: 'areia' }),
      ...hillside, ...gallery, ...city, ...mounds, ...crater, ...cracks, ...chasm, ...tower(8736, 80, 176),
    ],
    items: [scenery, cellar, opening, below, treetops, field, impact, wreck, scorched, homestretch].flat(4),
    eggs: [
      {
        name: 'OVO DA MÃE-DO-OURO', hint: 'NEM TUDO QUE CAI DO CÉU É MACIÇO', x: C - 1, up: altar - at(C),
        look: { shell: ['white', 'fireCore', 'fireLight'], mark: 'ember', pattern: 'estrela' },
        hatch: { name: 'OURINHO', frames: ['meteoroOurinho1', 'meteoroOurinho2'] },
      },
      {
        name: 'OVO DA BURAQUEIRA', hint: 'AS CORUJAS NÃO OLHAM PRA VOCÊ', x: 3834, on: -20,
        look: { shell: ['white', 'birdCream', 'ticoLight'], mark: 'tico', pattern: 'lascas' },
        hatch: { name: 'BURAQUEIRINHA', frames: ['meteoroBuraqueirinha1', 'meteoroBuraqueirinha2'] },
      },
      {
        name: 'OVO DA LANTERNA', hint: 'O TAMANDUÁ SABE QUAL TORRE É OCA', x: 3250, on: 300,
        look: { shell: ['glowCore', 'glow', 'leaf'], mark: 'birdDark', pattern: 'ondas' },
        hatch: { name: 'PICAPAUZINHO', frames: ['meteoroPicapauzinho1', 'meteoroPicapauzinho2'] },
      },
    ],
    gaze: [{ x: C + 30, width: 150, low: 60, high: 260, down: 0.27 }], // de cima do meteoro, o poço atrás dele e a luz lá no fundo
    start: { x: 430 }, exit: { x: 9250, y: 18 },
    // em volta do meteoro ele dá um tempo, para olhar o que caiu do céu; depois o tombo o atiça
    fire: {
      from: -820, speed: [[430, 156], [C - 300, 136], [C + 200, 136], [C + 600, 174], [9250, 174]],
      maxLead: [[C - 900, 720], [C - 300, 1100], [C + 300, 1100], [C + 1300, 720], [8250, 720], [8850, 450]], // e encosta na reta final
    },
  };
})();
