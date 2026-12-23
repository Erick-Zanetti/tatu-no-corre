/* =====================================================================================================
   FASE 4: SERRA DAS DUAS TRILHAS
   Uma montanha sozinha. A mecânica é o vento: rajada que ajuda ou atrapalha o pulo, e corrente que sobe na beira do paredão.
     por cima .... patamares, zigue-zague, a grota do vento, o paredão, o sumidouro, a crista, o pico e a descida
     por dentro .. parede rachada ao pé da serra, salão das pinturas, rio frio, galeria da pedra, lago, salão das frestas
     no meio ..... a toca do gigante, que ninguém conta que existe: da laje da pedra, por cima do sumidouro, até a sacada das frestas
   As trilhas se cruzam na chaminé de terra (nos dois sentidos) e no sumidouro (para baixo, e do lago à toca por um cipó), e se
   juntam embaixo da beirada. O fim é um voo só: a rampa, o abismo e a última mesa.
   Ovos: embaixo da parede pintada, onde falta um bicho; na agulha além do pico; na prateleira embaixo da beirada.
   ===================================================================================================== */

addGadgets(BIOMA_SERRA.gadgets());

const FASE_SERRA = (() => {
  const GROUND = [
    // a largada, o outeiro e o pé da serra
    [0, 150], [140, 132], [330, 40], [520, 0], [900, 0], [1170, 36], [1300, 40], [1540, -48], [1660, -48],
    // a lapa, a chapada e o zigue-zague
    [1660, 44], [1940, 56], [1940, 150], [2160, 166], [2400, 196], [2400, 240], [2700, 262], [2790, 262], [2790, 386],
    [2930, 404], [3070, 398], [3070, 324], [3220, 324], [3220, 386], [3290, 386], [3680, 212], [4180, 208], // a grota do vento e a sela
    // o paredão e o sumidouro
    [4180, 470], [4440, 486], [4440, 540], [4690, 550], [4690, 468], [4860, 438], [4970, 438], [5140, 464], [5140, 564],
    [5290, 600], [5350, 602], [5350, 550], [5434, 550], [5434, 612], [5560, 624], [5560, 568], [5654, 568], [5654, 632], // a crista
    [5770, 648], [5770, 700], [5930, 724], [6050, 724], // o pico
    // as rampas de cima e a beirada
    [6050, 604], [6160, 590, 'r'], [6520, 424, 'r'], [6600, 418], [6600, 378], [6680, 366], [6900, 308], [7000, 308],
    // a boca do túnel, a rampa de baixo e o abismo, com a beirada virada para cima: quem vem rolando decola
    [7000, 130], [7110, 126], [7400, 36, 'r'], [7470, 34], [7470, -2], [7540, -6], [7800, -78, 'r'], [7870, -88], [7950, -56, 'r'],
    [7950, -192], [8410, -192], [8410, -46],
    [8520, -58], [8640, -52], [8640, 72], [8664, 92], [8860, 124], [8980, 120], [9230, 22, 'r'], [9230, -46], // a última mesa
    // a onda do campo e o abrigo
    [9360, -40], [9480, -44], [9660, -104], [9760, -110], [9920, -72], [10020, -82], [10340, -84], [10700, -60],
  ];
  // Terra em cima da pedra: acompanha o chão entre dois x, até "deep" px de fundura, e se afina onde encosta no paredão
  const earthOver = (from, to, deep) => {
    const top = [[from, heightOn(GROUND, from)], ...GROUND.filter(([x]) => x > from && x < to), [to, heightOn(GROUND, to - 0.01)]];
    const base = Array.from({ length: Math.ceil((to - from) / 60) + 1 }, (_, i) => {
      const x = Math.min(to, from + i * 60), ends = Math.min(1, 0.2 + Math.min(x - from, to - x) / 170);
      return [x, heightOn(GROUND, Math.min(x, to - 0.01)) - deep * ends * (0.75 + 0.45 * ((i * 7) % 5) / 4)];
    });
    return block(top, base, { kind: 'terra' });
  };
  // Barranco encaixado na pedra: a face em pé, que se escala, fica em x, e a terra some em cunha para o lado de "wide".
  // Dentro de uma gruta, entra antes dela e mais alto que o piso: a gruta o corta, e assim não nasce capim no escuro
  const bank = (x, top, base, wide = 58) => {
    const low = [[0, base], [0.3, base + (top - base) * 0.12], [0.72, base + (top - base) * 0.6],
      [1, top - 14]].map(([share, y]) => [x + wide * share, y]);
    const points = [[x, top], [x + wide, top]];
    return block(wide > 0 ? points : points.reverse(), wide > 0 ? low : low.reverse(), { kind: 'terra' });
  };
  // A toca do gigante, a terceira trilha: começa em cima da laje de onde rola a pedra, cruza o sumidouro no ar e desce até uma sacada
  // no salão das frestas. A terra que ele revirou forra os dois lados do vão, a partir de "dug"
  const DEN = {
    west: {
      dug: 3972,
      roof: [[3936, 116], [3972, 158], [4010, 168], [4170, 172], [4300, 196], [4420, 228], [4480, 284], [4560, 306], [4640, 290],
        [4700, 268], [4780, 302], [4878, 334]],
      floor: [[3936, 100], [4006, 100], [4006, 112], [4170, 114], [4300, 138], [4430, 170], [4640, 172], [4720, 204], [4800, 246],
        [4878, 262]],
    },
    east: {
      dug: 4962,
      roof: [[4962, 306], [5040, 300], [5130, 262], [5240, 214], [5330, 194], [5440, 202], [5530, 216], [5640, 198], [5740, 188],
        [5860, 192], [5936, 200]],
      floor: [[4962, 236], [5030, 233], [5120, 196], [5230, 146], [5330, 126], [5430, 136], [5520, 150], [5640, 130], [5740, 120],
        [5850, 124], [5936, 128]],
    },
  };
  const den = ({ roof, floor }) => cave(roof, floor, { rough: 1 });
  const dugAround = ({ dug, roof, floor }) => {
    const shifted = (line, by) => line.filter(([x]) => x >= dug).map(([x, y]) => [x, y + by]);
    return block(shifted(roof, 26), shifted(floor, -24), { kind: 'areia', rough: 5 });
  };
  // O sumidouro, em lances de cima para baixo: [teto, piso, esquerda, direita]. A pedra em camadas quebra em degraus
  const SINKHOLE = [[444, 424, 4858, 4982], [426, 396, 4866, 4972], [398, 336, 4871, 4967], [338, 232, 4876, 4972], [234, 150, 4882, 4966],
    [152, 84, 4873, 4960], [86, 20, 4867, 4954]];
  const wind = (x, y, width, tall, options) => thing('serra-vento', x, { y, width, tall, ...options });
  const beam = (x, y, long, wide, options) => thing('serra-fresta', x, { y, long, wide, ...options });
  const decor = (x, frames, options) => thing('decor', x, { frames: [frames].flat(), ...options });
  const quartz = (x, on, radius = 74) => thing('lamp', x, { on, radius, skin: 'quartzo' });
  const hidden = (behind, x, on, radius = 74) => thing('serra-cristal', x, { behind, on, radius }); // cristal atrás de uma fachada
  const glow = (x, y) => thing('lamp', x, { y, radius: 64, skin: 'larvas' }); // larvas acesas no teto da toca
  const slab = (x, y, width) => thing('crumble', x, { y, width, skin: 'laje' });
  const flier = (x, frames, options) => thing('critter', x, { frames, fly: true, mood: 'manso', ...options });
  const BATS = ['serraMorcego1', 'serraMorcego2'], LIZARD = ['serraCalango1', 'serraCalango2'];

  return {
    id: 'serra', name: 'SERRA DAS DUAS TRILHAS', line: 'POR CIMA OU POR DENTRO?', biome: BIOMA_SERRA,
    hour: [3, 3.9], dark: 2.6, sight: 116, kind: 'pedra', par: 46, gold: 30,
    ground: GROUND,
    relief: [
      earthOver(0, 1660, 74), earthOver(8410, 8640, 60), earthOver(8640, 9230, 30), earthOver(9230, 10700, 70),
      block([[3760, 211], [4000, 209]], [[3760, 192], [3812, 120], [3850, 40], [3906, 40], [3948, 110], [4000, 190]]), // a terra da chaminé
      // --- a toca do gigante: a terra que ele revirou, e o vão que abriu nela, da galeria da pedra ao salão das frestas
      dugAround(DEN.west), dugAround(DEN.east), den(DEN.west), den(DEN.east),
      bank(3640, -52, -186), bank(3710, 34, -98), bank(5350, -22, -146), bank(6240, 48, -90), // barrancos das grutas
      // --- a galeria do sopro, o salão das pinturas e a câmara do ovo
      cave([[1660, 14], [1800, 10], [2060, -14], [2310, 6]],
        [[1660, -48], [1760, -50], [1900, -66], [2060, -86], [2190, -84], [2310, -90]]),
      cave(
        [[2306, 6], [2400, 76], [2580, 100], [2860, 92], [2980, 50], [3084, -20]],
        [[2306, -90], [2470, -92], [2470, -68], [2520, -62], [2600, -62], [2640, -68], [2640, -90], [3084, -90]],
      ),
      cave([[2620, -146], [2700, -138], [2800, -134], [3086, -138]], [[2620, -192], [3086, -192]]),
      cave([[2770, -88], [2834, -88]], [[2770, -138], [2834, -138]], { rough: 0 }),
      // --- o rio frio, a subida e a encruzilhada com a chaminé
      cave([[3084, -20], [3120, 40], [3200, 116], [3310, 146], [3410, 112], [3490, 20], [3582, -50]], [[3084, -262], [3582, -262]]),
      cave([[3580, -50], [3640, -10], [3700, 50], [3760, 66], [3920, 66]],
        [[3580, -180], [3640, -184], [3640, -92], [3710, -94], [3710, -6], [3920, -6]]),
      cave([[3850, 260], [3906, 260]], [[3850, 40], [3906, 40]], { rough: 0 }),
      // --- a galeria da pedra, com duas portas no fim, e o lago embaixo do sumidouro
      cave([[3900, 116], [4002, 118], [4040, 88], [4110, 76], [4180, 58], [4320, 38], [4842, -34]], [[3900, -6], [3980, -6], [4842, -116]]),
      cave([[4840, -56], [4868, -56]], [[4840, -116], [4868, -116]], { rough: 0 }),
      cave([[4838, 6], [4870, 6]], [[4838, -46], [4870, -46]], { rough: 0 }),
      cave([[4866, 20], [4920, 40], [5180, 10], [5302, -40]],
        [[4866, -116], [4894, -116], [4894, -216], [5240, -216], [5240, -140], [5302, -140]]),
      ...SINKHOLE.map(([top, base, left, right]) => cave([[left, top], [right, top]], [[left, base], [right, base]], { rough: 0 })),
      // a ilha
      block([[4972, -212], [4984, -172], [4998, -148], [5018, -140], [5046, -140], [5064, -148], [5078, -172], [5090, -212]],
        [[4972, -222], [5090, -222]]),
      // --- a escadaria, o aperto, o salão das frestas e a boca do túnel
      cave([[5300, -40], [5350, 20], [5480, 50], [5732, 70]],
        [[5300, -140], [5350, -140], [5350, -62], [5560, -40], [5560, 0], [5732, 10]]),
      cave([[5730, 36], [5862, 20]], [[5730, 10], [5862, -6]], { rough: 0 }),
      cave(
        [[5860, 40], [5904, 90], [5932, 100], [5932, 200], [5966, 240], [6060, 270], [6180, 280], [6270, 252], [6420, 230], [6502, 150]],
        [[5860, -6], [6060, -6], [6060, -84], [6240, -84], [6240, 8], [6502, 20]],
      ),
      // a janela: um vão redondo na parede do fundo, com a parede de novo em cima dele
      cave([[6266, 186], [6420, 186]], [[6266, 128], [6276, 98], [6304, 79], [6343, 71], [6382, 79], [6410, 98], [6420, 128]],
        { open: true, rough: 0 }),
      cave([[6262, 257], [6300, 248], [6343, 256], [6400, 242], [6424, 230]],
        [[6262, 128], [6266, 128], [6276, 158], [6304, 177], [6343, 185], [6382, 177], [6410, 158], [6420, 128], [6424, 128]],
        { back: true }),
      cave([[6500, 140], [6600, 180], [6800, 200], [7002, 190]], [[6500, 20], [6500, 84], [6700, 96], [6700, 130], [7002, 130]]),
      // --- a prateleira embaixo da beirada, a lapa, o morro furado e o vão atrás da cachoeira
      cave([[6896, 266], [6930, 284], [7002, 284]], [[6896, 232], [7002, 232]]),
      block([[6984, 232], [7064, 232]], [[6984, 214], [7002, 207], [7034, 213], [7064, 226]], { kind: 'pedra' }),
      cave([[1936, 112], [1990, 124], [2060, 110]], [[1936, 56], [2060, 56]]),
      cave([[8638, 8], [8700, 26], [8800, 46], [8920, 44], [9060, 22], [9232, -4]], [[8638, -52], [8800, -48], [9232, -46]]),
      cave([[7876, -106], [7902, -94], [7952, -96]], [[7876, -138], [7952, -138]]),
      bank(5140, 564, 446), bank(6050, 724, 594, -60), bank(8410, -46, -198, 80), bank(8640, 72, 4), // barrancos a céu aberto
      plug('serra-porta', 'roll', [[1660, 14], [1686, 14]], [[1660, -48], [1686, -48]], { kind: 'pedra' }),
      plug('serra-rocha', 'enter', [[1686, 17], [1800, 14], [2060, -8], [2306, 11]],
        [[1686, -52], [1760, -54], [1900, -70], [2060, -90], [2190, -88], [2306, -94]], { kind: 'pedra' }),
      plug('serra-pintura', 'dig', [[2770, -90], [2834, -90]], [[2770, -138], [2834, -138]], { kind: 'areia' }),
      plug('serra-camara', 'enter', [[2620, -141], [2700, -133], [2800, -129], [3060, -132]], [[2620, -196], [3060, -196]],
        { kind: 'pedra' }),
      plug('serra-rachada', 'roll', [[3060, -138], [3084, -138]], [[3060, -192], [3084, -192]], { kind: 'pedra' }),
      plug('serra-cachoeira', 'enter', [[7876, -101], [7902, -89], [7948, -91]], [[7876, -142], [7948, -142]], { kind: 'pedra' }),
      plug('serra-pedra', 'roll', [[4840, -56], [4868, -56]], [[4840, -116], [4868, -116]], { kind: 'pedra' }),
      plug('serra-ninho', 'enter', [[6896, 270], [6930, 288], [7000, 288]], [[6896, 228], [7000, 228]], { kind: 'pedra' }),
      ledge(1556, 6, 84, { skin: 'canela' }), ledge(1868, 104, 72, { skin: 'lasca' }), ledge(2700, 310, 90, { skin: 'lasca' }),
      ledge(2614, 354, 64, { skin: 'canela' }),
      ledge(3842, 210, 72, { skin: 'raiz' }), ledge(4236, 552, 52, { skin: 'mesa' }), ledge(6275, 728, 62, { skin: 'mesa' }),
      ledge(3170, -112, 44, { skin: 'laje' }), ledge(3296, -122, 44, { skin: 'laje' }), ledge(3422, -112, 44, { skin: 'laje' }),
      ledge(3926, 44, 78, { skin: 'laje' }), ledge(4730, -66, 84, { skin: 'laje' }), ledge(4928, 236, 46, { skin: 'raiz' }),
    ],
    pools: [
      { kind: 'water', x: 3084, width: 496, level: -204, flow: 70 }, { kind: 'water', x: 4894, width: 346, level: -158 },
      { kind: 'water', x: 7950, width: 460, level: -142, flow: 40 },
    ],
    vines: [{ x: 4944, top: 232, bottom: -112 }], // sobe do lago à toca
    items: [
      // --- o ar e a luz
      wind(1598, -46, 60, 40, { push: -40 }), // o sopro que sai da parede rachada
      wind(3000, 364, 290, 240, { push: 520, flags: [3052, 3236] }),
      wind(3850, -6, 56, 316, { lift: 2050 }),
      wind(4096, 206, 84, 320, { lift: 2050 }),
      wind(4650, 540, 530, 220, { push: 420, flags: [4676] }),
      wind(5280, 540, 450, 260, { push: -1000, every: 4.4, blows: 1.7, flags: [5330, 5500] }),
      wind(5990, 690, 430, 260, { push: 600, every: 4.2, blows: 2.3, cap: 390, flags: [6030] }),
      wind(7074, 120, 54, 124, { lift: 2050 }), // sobe rente à prateleira: quem sai do túnel chega nela por aqui
      wind(7900, -90, 540, 330, { push: 420, lift: 1780, cap: 430 }),
      wind(8440, 10, 200, 260, { push: 300, lift: 2300, cap: 430 }), // só lá no alto: quem voou bem, ou pula ali, chega em cima da mesa
      thing('serra-abismo', 7950, { y: -192, width: 460, tall: 132 }), thing('curtain', 7964, { y: -142, width: 26, tall: 72 }),
      beam(1990, -8, 74, 18, { behind: 'serra-rocha' }), beam(2690, 88, 176, 26, { lean: -0.3 }), beam(3352, 136, 340, 30),
      beam(4932, 430, 588, 66, { lean: -0.04 }), beam(6090, 268, 274, 26), beam(6212, 270, 350, 32),
      hidden('serra-rocha', 1850, 0), hidden('serra-rocha', 2210, -20),
      hidden('serra-camara', 2748, -160, 66), hidden('serra-camara', 2872, -160, 66), hidden('serra-camara', 3004, -160, 60),
      quartz(2350, 0, 90), quartz(2490, 0, 90), quartz(2616, 0, 90), quartz(2740, 0, 90), quartz(2876, 0, 90), quartz(3010, 0, 80),
      quartz(2042, 80, 60),
      quartz(3600, -100), quartz(3694, -40), quartz(3750, 40),
      quartz(4170, 0), quartz(4400, 0), quartz(4620, -40),
      quartz(5270, -100), quartz(5420, 0), quartz(5600, 40), quartz(5900, 60), quartz(6460, 60), quartz(6650, 150),
      // --- o que cede e o que rola
      slab(4786, 558, 60), slab(4964, 564, 60), slab(6076, -4, 52), slab(6164, 2, 52),
      thing('sensor', 3890, { y: -60, tall: 160, id: 'serra-pedra' }),
      thing('serra-pedra', 3976, { on: 80, size: 36, toward: 1, waits: 'serra-pedra', speed: 262, ends: 4842 }),
      // --- a largada e o pé da serra
      decor(446, 'serraCanelinha', { far: true }), decor(1024, 'serraCanelinha', { far: true }),
      thing('obstacle', 890, { sprite: 'serraFrade' }), trail('pequi', 822, 5, { arc: 44, up: 28, step: 34 }),
      thing('ema', 980), thing('ema', 1048), thing('sign', 1236, { text: 'UMA TRILHA SE ESCONDE' }),
      trail('pequi', 1340, 6, { step: 36 }),
      decor(1642, 'serraCanela'), decor(1650, ['serraMoita1', 'serraMoita2', 'serraMoita3', 'serraMoita2'], { rate: 4, front: true }),
      // --- saliências nos paredões: [x da quina, tamanho, quanto abaixo do alto dela]
      ...[
        [2790, 1, 86], [3069, 2, 56], [3220, 2, 58], [4180, 3, 104], [4180, 1, 186], [4180, 2, 250], [4440, 2, 52], [4689, 1, 78],
        [5349, 2, 50], [5434, 2, 56], [5559, 2, 52], [5654, 2, 58], [5770, 2, 50], [6999, 2, 56],
      ].map(([x, size, down]) => decor(x, `serraSaliencia${size}`, { far: true, up: -down })),
      // --- por cima: a chapada e o zigue-zague
      trail('pequi', 1576, 3, { on: 60 }), trail('pequi', 1700, 3), decor(1790, LIZARD, { rate: 1.3 }),
      thing('bunch', 2010, { on: 80, up: 6 }), decor(1978, 'serraMao', { on: 80, up: 26 }),
      thing('obstacle', 2140, { sprite: 'serraFacheiro' }), thing('serra-moco', 2060, { to: 2196 }), decor(2196, 'serraToca'),
      decor(2330, 'serraArco', { far: true }),
      trail('pequi', 2230, 5, { step: 38 }), thing('worm', 2290),
      thing('bird', 2440), trail('pequi', 2718, 3, { on: 330, step: 28 }),
      trail('pequi', 2630, 2, { on: 370, step: 28 }), decor(2604, 'serraCanela2'),
      // --- a grota do vento, a sela e o paredão
      thing('sign', 2880, { text: 'PULE A FAVOR DO VENTO!' }), trail('pequi', 3090, 5, { arc: 44, up: 84, flat: true }),
      trail('pequi', 3330, 7, { step: 46 }), thing('mound', 3520),
      thing('serra-moco', 3752, { to: 3872 }), thing('birdie', 3960), thing('obstacle', 4030, { sprite: 'serraTotem' }),
      trail('pequi', 4138, 6, { step: 0, rise: 42, up: 30, flat: true }),
      decor(4262, 'serraPilar', { far: true, on: 520, up: -20 }),
      thing('bunch', 4262, { on: 570, up: 6 }), decor(4560, LIZARD, { rate: 1.3 }), trail('pequi', 4590, 3),
      // --- o sumidouro, a crista e o pico
      trail('pequi', 4860, 4, { arc: 34, up: 156, flat: true, step: 28 }), decor(4838, 'serraSamambaia'), decor(5000, 'serraSamambaia'),
      decor(4920, 'serraBoca', { on: 0, up: 616 }), decor(4868, 'serraPendente1', { on: 420, up: -30 }),
      decor(4968, 'serraPendente2', { on: 420, up: -20 }), decor(4876, 'serraPendente1', { on: 300, up: -24 }),
      thing('worm', 5390), trail('pequi', 5450, 4), thing('worm', 5610),
      trail('pequi', 5790, 4, { step: 34 }), decor(5934, 'serraMarco'), thing('serra-gaviao', 5936, { on: 740, up: 33 }),
      flier(5700, ['serraPlana1', 'serraPlana2'], { to: 6300, up: 130, rate: 1.4, speed: 46, wave: 16, pace: 0.7 }),
      decor(6306, 'serraAgulha', { far: true, on: 600, up: -83 }), thing('serra-gaviao', 6314, { on: 740, nest: true }),
      // --- as rampas de cima e a beirada
      trail('pequi', 6190, 7, { step: 50, on: 640 }), trail('pequi', 6700, 4, { step: 36 }), thing('mound', 6856),
      decor(6972, 'serraSempreVivas'), decor(7044, 'serraTufo', { on: 250 }),
      flier(7076, ['serraColibri1', 'serraColibri2', 'serraColibri3', 'serraColibri2'],
        { to: 7094, on: 200, up: 122, rate: 22, speed: 12, wave: 4, pace: 3 }),
      // --- por dentro: a galeria e o salão
      trail('pequi', 1726, 4, { on: 0 }), decor(1790, 'serraMao', { on: 0, up: 26 }),
      flier(1900, BATS, { to: 2240, on: -20, up: 40, rate: 9, speed: 74, wave: 9, pace: 3 }), thing('egg', 2150, { on: -20 }),
      decor(2412, 'serraPinturaMapa', { on: 0, up: 22 }), decor(2556, 'serraPinturaVeado', { on: 0, up: 16 }),
      decor(2656, 'serraPinturaEma', { on: 0, up: 26 }), decor(2732, 'serraPinturaTatu', { on: 0, up: 34 }),
      decor(2816, 'serraPinturaFalta', { on: 0, up: 28 }), decor(2900, 'serraPinturaPeixe', { on: 0, up: 40 }),
      decor(2976, 'serraPinturaGente', { on: 0, up: 24 }),
      decor(2852, 'serraCaco', { on: 0 }), thing('worm', 2756, { on: 0 }), decor(2716, 'serraPinturaLagarto', { on: -160, up: 14 }),
      thing('serra-retrato', 2648, { on: -160, to: 'pintura' }), // a porta da fase secreta: no fundo da câmara, atrás do ovo
      trail('pequi', 2736, 2, { on: -160 }), trail('pequi', 2920, 2, { on: -160 }),
      // --- a toca do gigante
      glow(4110, 164), glow(4400, 214), glow(4730, 272), glow(5150, 244), glow(5420, 196), glow(5720, 186),
      decor(4562, 'serraPinturaGigante', { on: 200, up: 20 }),
      trail('pequi', 4060, 5, { on: 130, step: 44 }), thing('bunch', 4562, { on: 200, up: 8 }),
      trail('pequi', 4898, 4, { on: 0, step: 20, arc: 24, up: 506, flat: true }), trail('pequi', 5060, 4, { on: 240, step: 40 }),
      trail('pequi', 5220, 5, { on: 190, step: 40 }),
      thing('worm', 5480, { on: 160 }), trail('pequi', 5570, 6, { on: 160, step: 46 }), thing('worm', 4250, { on: 150 }),
      // --- o rio, a chaminé e a galeria da pedra
      decor(3192, 'serraColuna1', { on: -230 }), decor(3318, 'serraColuna2', { on: -230, up: -8 }),
      decor(3444, 'serraColuna3', { on: -230 }),
      ...[3106, 3234, 3360].map((x) => trail('pequi', x, 3, { step: 22, arc: 22, up: 180, on: -60, flat: true })),
      trail('pequi', 3650, 2, { on: -40 }),
      decor(3878, 'serraRaizes', { on: 40, up: 60 }), trail('pequi', 3878, 5, { step: 0, rise: 38, up: 30, on: 30, flat: true }),
      trail('pequi', 4090, 5, { on: 0, step: 46 }), trail('pequi', 4460, 5, { on: -30, step: 46 }),
      thing('bunch', 4772, { on: -50, up: 6 }), flier(4330, BATS, { to: 4700, on: 0, up: 48, rate: 9, speed: 90, wave: 8, pace: 3 }),
      // --- o lago, a escadaria e o salão das frestas
      decor(5012, 'serraSamambaia', { on: -100 }), decor(5046, 'serraTufo', { on: -100 }), thing('birdie', 5052, { on: -100 }),
      thing('bunch', 5030, { on: -100, up: 34 }),
      trail('pequi', 5400, 4, { on: 0 }), trail('pequi', 5756, 4, { on: 18, up: 4 }),
      trail('pequi', 6078, 6, { step: 28, arc: 26, up: 106, on: 60, flat: true }), thing('worm', 6120, { on: -40 }),
      thing('worm', 6190, { on: -40 }),
      decor(6343, 'serraJanela', { on: 60, up: 40 }),
      trail('pequi', 6560, 3, { on: 150 }), decor(6532, 'serraPinturaSol', { on: 100, up: 24 }),
      trail('pequi', 6780, 5, { on: 160, step: 44 }), decor(6330, LIZARD, { on: 60, rate: 1.3 }),
      // --- presos na rocha maciça: os ossos do parente gigante do tatu, em cima da galeria da pedra, e os geodos
      thing('serra-preso', 4560, { sprite: 'serraFossil', on: 0, up: 124, dim: 1 }),
      ...[
        [2250, 1, 0, 128], [2500, 2, 0, 194], [3420, 1, -230, 470], [3862, 1, 0, -118], [4480, 2, 700, -150], [4240, 2, 0, -92],
        [4290, 1, 500, -178], [5300, 1, 700, -170], [5650, 2, 20, -92], [5850, 1, 760, -155], [5600, 2, 700, -230], [6720, 1, 160, 106],
      ].map(([x, size, on, up]) => thing('serra-preso', x, { sprite: `serraGeodo${size}`, on, up, dim: 1, glints: true })),
      // --- a descida de baixo, o abismo e a chegada
      trail('pequi', 7480, 7, { step: 54 }), trail('pequi', 8000, 9, { step: 46, arc: 60, up: 262, flat: true }),
      thing('bigEgg', 7906, { on: -100 }), thing('birdie', 8520),
      trail('pequi', 8820, 5, { on: 0, step: 60 }), trail('pequi', 8910, 4, { step: 40 }), thing('bunch', 9140),
      trail('pequi', 9292, 6, { arc: 44, up: 96, flat: true, step: 36 }), thing('ema', 9400), decor(9270, 'serraCanelinha', { far: true }),
      trail('pequi', 9560, 9, { step: 40 }), decor(9900, 'serraMuro', { far: true }), decor(10380, 'serraMuro', { far: true }),
      decor(10500, 'serraCanelinha', { far: true }),
    ],
    eggs: [
      {
        name: 'OVO DA PEDRA PINTADA', hint: 'FALTA UM BICHO NA PAREDE PINTADA', x: 2690, on: -150,
        hatch: { name: 'LAGARTINHO', frames: ['serraFilhoteB1', 'serraFilhoteB2'] },
        look: { shell: ['rockLight', 'rock', 'rockDark'], mark: 'taboaSpike', pattern: 'ondas' },
      },
      {
        name: 'OVO DA AGULHA', hint: 'ALÉM DO PICO, SÓ O VENTO ALCANÇA', x: 6314, on: 760,
        hatch: { name: 'GAVIÃOZINHO', frames: ['serraFilhoteA1', 'serraFilhoteA2'] },
        look: { shell: ['white', 'cloud', 'cloudDark'], mark: 'ipe', pattern: 'estrela' },
      },
      {
        name: 'OVO DAS SEMPRE-VIVAS', hint: 'QUEM PASSA VOANDO NÃO VÊ A FLOR', x: 6936, on: 270,
        hatch: { name: 'BEIJA-FLORZINHO', frames: ['serraFilhoteC1', 'serraFilhoteC2'] },
        look: { shell: ['leafLight', 'leaf', 'leafDark'], mark: 'white', pattern: 'pintas' },
      },
    ],
    start: { x: 640 }, exit: { x: 10100, y: -82 },
    fire: { // encosta na última descida: quem corre bem entra no abrigo vendo o fogo
      from: -660, speed: [[300, 128], [3000, 164], [6000, 188], [9000, 200]], maxLead: [[8800, 880], [9500, 450]],
    },
  };
})();
