/* =====================================================================================================
   FASE 1: CAMPO ABERTO
   Onde se aprende a jogar: pular, rolar na descida, escalar barranco, cavar e quicar em bicho. E que buraco, aqui, é caminho.
     por cima .... campo, morro e, no fim, as copas do pequizal
     por baixo ... a toca do morro, a galeria que liga as duas voçorocas e a toca do canastra, que passa debaixo da lagoa
   Ovos: atrás do morro à esquerda da largada; na câmara embaixo do cupinzeiro gigante; no alto do ipê. O bicho que nasce de
   cada um mora perto dele: a codorna, a coruja-buraqueira e os periquitos.
   ===================================================================================================== */

const FASE_CAMPO = (() => {
  const GROUND = [
    [0, 210], [84, 196], [84, 36], [250, 36], [430, 112], [650, 0], // a grota do ovo, e o morro que a esconde da largada
    [1240, 0], [1480, 58], [1686, 60],
    [1686, -14], [1760, -14], [1760, 66], [1980, 150], [2100, 154], [2332, 62], // a boca da toca do morro, e o morro
    [2332, -20], [2850, -20], // a saída dela, no barranco de onde a bola decola
    [2850, -150], [2890, -150], [2890, -184], [3010, -184], [3010, -150], [3070, -150], [3070, -26], // primeira voçoroca
    [3340, 24], [3560, 30], [3900, -10], [3900, -150], [4010, -150], [4330, 24], // cupinzeiro gigante e a segunda voçoroca
    [4500, 46], [4660, 30], [4780, 40], [5236, 40], // o campo do ipê
    [5236, -36], [5340, -40], [5340, 44], [5640, 150], [5720, 152], [6260, -110], [6420, -62], [6440, -62], // a ladeira comprida
    [6440, -210], [6700, -210], [6700, -74], [7000, -60], [7012, -61], // lagoa
    [7012, -144], [7040, -134], [7250, 26], [7420, 70], // vala por onde a toca do canastra sai
    [7760, 20], [8060, 20], [8330, 70], [8700, 70], [9120, 90], // o pequizal e a chegada
  ];

  const DEN = { // a toca do canastra: desce por dentro do morro, passa por baixo da lagoa e sai do outro lado
    roof: [[5338, 18], [5460, 6], [5640, -12], [5840, -62], [6040, -126], [6240, -182], [6440, -238], [6700, -240], [6820, -214],
      [6920, -160], [7014, -104]],
    floor: [[5338, -40], [5460, -54], [5640, -82], [5840, -138], [6040, -202], [6240, -260], [6440, -300], [6620, -304],
      [6760, -286], [6900, -224], [7014, -145]],
  };

  const relief = [
    // a toca do morro. O teto é liso e só sobe, para um pulo lá dentro não prender ninguém pela cabeça
    cave([[1758, 38], [1800, 39], [1880, 43], [1960, 44], [2040, 47], [2130, 47], [2210, 50], [2334, 50]],
      [[1758, -14], [1802, -15], [1900, -30], [2020, -34], [2130, -33], [2240, -25], [2334, -20]], { rough: 0 }),
    // a galeria das voçorocas, com um trecho em que só se passa enrolado
    cave([[3068, -96], [3300, -92], [3640, -100], [3690, -124], [3770, -124], [3800, -98], [3902, -92]],
      [[3068, -150], [3200, -157], [3330, -146], [3480, -156], [3660, -150], [3902, -150]]),
    cave([[3376, -20], [3420, 0], [3560, -4], [3600, -14]], [[3376, -62], [3600, -62]]), // a câmara do cupinzeiro
    cave([[3560, -40], [3602, -40]], [[3560, -150], [3602, -150]]), // e o poço que a liga à galeria
    plug('campo-cupinzeiro', 'dig', [[3440, 29], [3484, 30]], [[3440, -8], [3484, -8]]),
    cave(DEN.roof, DEN.floor),
    cave([[6236, -80], [6296, -80]], [[6236, -200], [6296, -200]]), // poço no fundo do vale, que cai dentro dela
    // o lajedo: três pedras em escada, a do meio mais alta
    block([[4734, 54], [4740, 66], [4756, 70], [4786, 68]], [[4734, 18], [4786, 18]], { kind: 'pedra' }),
    block([[4780, 84], [4786, 98], [4802, 107], [4840, 106], [4858, 100], [4866, 84]], [[4780, 18], [4866, 18]], { kind: 'pedra' }),
    block([[4860, 66], [4884, 68], [4900, 62], [4906, 50]], [[4860, 18], [4906, 18]], { kind: 'pedra' }),
    ledge(4892, 190, 86, { skin: 'ipe' }), ledge(4968, 268, 70, { skin: 'ipe' }), ledge(4908, 344, 92, { skin: 'ipe' }),
    ledge(5064, 214, 92, { skin: 'ipe', to: 222 }),
    ledge(7340, 138, 84, { skin: 'pequi' }), ledge(7446, 194, 100, { skin: 'pequi' }), ledge(7640, 178, 94, { skin: 'pequi' }),
    ledge(7806, 204, 98, { skin: 'pequi' }), ledge(7994, 166, 90, { skin: 'pequi' }),
  ];

  // --- O que há em cada trecho ----------------------------------------------------------------------------------

  const DROPS = [1, 2, 3, 4, 5, 6, 7, 8, 8, 8, 8, 8].map((i) => `campoGota${i}`); // a gota e a espera até a próxima
  const dripping = (x, delay) => thing('decor', x, { on: -250, frames: DROPS.slice(delay).concat(DROPS.slice(0, delay)), rate: 8 });

  // O que está enterrado, com o alto "depth" px abaixo do chão. Só onde a terra é funda: nenhum túnel corta uma toca ao meio
  const buried = (sprite, x, { depth = 14, flip = false } = {}) => (
    thing('decor', x, { up: -depth - SPRITES[sprite].height, frames: [sprite], flip })
  );
  const termites = (kind, x, look) => buried(`campoGaleria${kind}`, x, { depth: 5, ...look }); // a galeria de um cupinzeiro

  const neighbor = (name, x, look) => (
    thing('campoVizinho', x, { rest: [`campo${name}1`, `campo${name}2`], alert: `campo${name}3`, ...look })
  );
  const parakeet = (x, on, look) => (
    thing('campoVizinho', x, { on, rest: ['campoPeriquito1', 'campoPeriquito1'], alert: 'campoPeriquito2', ...look })
  );

  const START = [ // a largada, e a trilha que puxa para a esquerda
    trail('pequi', 470, 4, { step: 44 }), thing('campoCodorna', 604, { to: 176 }), thing('mound', 262),
    thing('sign', 660, { text: 'ANDE PARA OS DOIS LADOS: CADA FASE ESCONDE TRÊS OVOS', keys: '←→' }), // lida antes do primeiro passo
    trail('pequi', 1010, 6, { arc: 58 }), thing('obstacle', 1078, { sprite: 'moundS2' }), thing('worm', 1330), thing('small', 1440),
    termites(1, 262), termites(2, 1078), buried('campoToca1', 812),
  ];
  const HILL = [ // o primeiro morro: por cima, a descida; por baixo, a toca
    neighbor('Coruja', 1660, { near: 90 }), trail('pequi', 1560, 4), thing('birdie', 1870),
    trail('pequi', 1690, 3, { step: 27, up: 88, arc: 16, flat: true, on: 0 }),
    trail('pequi', 2126, 7, { step: 30 }), trail('pequi', 2426, 4, { step: 30 }), // quem desceu rolando segue embalado até os cupinzeiros
    thing('mound', 2590), thing('mound', 2650), thing('egg', 2760),
    trail('pequi', 1716, 6, { on: 0, step: 30 }), thing('bunch', 2072, { on: 10, up: 8 }), thing('worm', 2170, { on: 10 }),
    [[1836, 64], [1990, 76], [2206, 56]].map(([x, radius]) => thing('lamp', x, { on: 0, radius })),
    buried('campoToca2', 2402, { flip: true }), termites(2, 2590),
  ];
  const GULLIES = [ // as voçorocas, a galeria entre elas e o cupinzeiro
    thing('worm', 2870, { on: -100 }), thing('worm', 3040, { on: -100 }), trail('pequi', 3110, 6), thing('birdie', 3300),
    thing('decor', 3352, { frames: ['campoCupim'] }), thing('decor', 3620, { frames: ['campoCupim'], far: true }), thing('small', 3760),
    neighbor('Coruja', 3352, { up: 103, near: 150 }), thing('bunch', 3460, { on: -30, up: 8 }),
    thing('lamp', 3580, { on: -30, radius: 60 }), thing('decor', 3462, { up: -2, frames: ['campoBeira'], far: true }),
    trail('pequi', 3140, 8, { on: -110, step: 28 }), thing('lamp', 3230, { on: -110, radius: 60 }),
    thing('sign', 3640, { on: -110, text: 'SEGURE PARA PASSAR ROLANDO', keys: '↓' }),
    trail('pequi', 3692, 4, { on: -126, up: 6 }), thing('worm', 3850, { on: -110 }),
    termites(2, 3344), termites(2, 3634, { flip: true }),
    thing('campoPanapana', 3916, { on: -100, width: 84 }), thing('egg', 3960, { on: -100 }), trail('pequi', 4060, 6, { step: 34 }),
  ];
  const IPE = [ // o campo do ipê
    thing('large', 4440), thing('capy', 4560), thing('capy', 4650), buried('campoToca1', 4450, { flip: true }),
    thing('decor', 4986, { on: 60, frames: ['campoIpe'], far: true }), thing('decor', 4990, { on: 60, frames: ['campoPetalas'] }),
    trail('pequi', 4906, 3, { on: 200 }), thing('bunch', 5110, { on: 260, up: 8 }), thing('birdie', 5030, { on: 300 }),
    parakeet(4988, 360, { flip: true }), parakeet(5012, 280, { turns: true }),
    trail('pequi', 4596, 4, { step: 30, up: 84, arc: 28, flat: true }), // o quique, de uma capivara até o lajedo
    trail('pequi', 4822, 3, { on: 120, step: 23, up: 22, rise: 26, flat: true }), // e do lajedo ao primeiro galho
  ];
  const BURROW = [ // a toca do canastra, com pequis que caem dentro dela
    trail('pequi', 5290, 3, { on: 0, step: 0, up: 34, rise: 32 }), thing('worm', 5290, { on: 0 }),
    trail('pequi', 5430, 8, { on: -20, step: 36 }), thing('worm', 5800, { on: -80 }),
    thing('worm', 5930, { on: -120 }), trail('pequi', 6080, 5, { on: -190, step: 34 }),
    thing('decor', 6574, { on: -250, frames: ['campoCanastra1', 'campoCanastra2'], rate: 2.2 }),
    thing('bunch', 6480, { on: -250, up: 8 }), thing('egg', 6690, { on: -250 }), trail('pequi', 6830, 6, { on: -230, step: 38 }),
    [6466, 6536, 6648].map((x, i) => dripping(x, i * 2)),
    [[5560, -30], [6010, -140], [6440, -250], [6610, -250], [6790, -250]].map(([x, on]) => thing('lamp', x, { on, radius: 64 })),
  ];
  const LAGOON = [ // a ladeira comprida, o poço do vale e a lagoa
    trail('pequi', 5420, 4, { step: 34 }),
    thing('mound', 5786), trail('pequi', 5836, 13, { step: 30 }), // quem rola quebra o cupinzeiro e desce embalado
    buried('campoToca2', 5656), termites(1, 5786, { flip: true }),
    thing('decor', 6266, { on: -60, up: 152, frames: ['campoBeira'], far: true }), // o capim da beira do poço
    trail('pequi', 6266, 3, { on: -60, step: 0, up: 82, rise: 36 }), thing('campoPanapana', 6352, { width: 80, count: 18 }),
    trail('pequi', 6400, 9, { step: 34, arc: 84, up: 20, flat: true }), thing('bigEgg', 6570, { on: -140 }), thing('ema', 6860),
    trail('pequi', 6950, 4, { step: 30, up: 84, arc: 26, flat: true }), // o quique na ema passa por cima da vala
  ];
  const ORCHARD = [ // o pequizal, de copa em copa até perto do abrigo
    trail('pequi', 7262, 3, { step: 32 }),
    [['A', 7440], ['B', 7768], ['C', 8040]].map(([kind, x]) => thing('decor', x, { on: 120, frames: [`campoPequi${kind}`], far: true })),
    trail('pequi', 7356, 3, { on: 150, step: 24 }), trail('pequi', 7462, 4, { on: 210, step: 24 }),
    thing('bunch', 7690, { on: 200, up: 8 }), thing('birdie', 7862, { on: 220 }), trail('pequi', 7820, 4, { on: 220, step: 24 }),
    thing('egg', 8040, { on: 200 }), thing('bird', 7560, { on: 120 }), thing('large', 7560, { on: 120 }),
    trail('pequi', 7640, 6, { on: 120 }), thing('worm', 7900, { on: 120 }), thing('mound', 7980, { on: 120 }), termites(2, 7980),
    trail('pequi', 8130, 6), buried('campoToca1', 8250),
    thing('egg', 8300), neighbor('Lobo', 8650, { near: 210, turns: true }),
  ];

  return {
    id: 'campo', name: 'CAMPO ABERTO', line: 'A QUEIMADA VEM VINDO', biome: BIOMA_CAMPO, hour: 0, dark: 2, par: 45, gold: 30,
    ground: GROUND, relief,
    pools: [{ kind: 'water', x: 2890, width: 120, level: -156 }, { kind: 'water', x: 6440, width: 260, level: -132 }],
    items: [START, HILL, GULLIES, IPE, BURROW, LAGOON, ORCHARD].flat(3),
    eggs: [
      { name: 'OVO DO CAPIM', hint: 'NEM TODO CAMINHO VAI PARA A DIREITA', x: 140,
        look: { shell: ['leafLight', 'leaf', 'leafDark'], mark: 'canaryLight', pattern: 'ondas' },
        hatch: { name: 'CODORNINHA', frames: ['campoFilhoteA1', 'campoFilhoteA2'] } },
      { name: 'OVO DO CUPINZEIRO', hint: 'AO PÉ DO GIGANTE A TERRA É FOFA', x: 3410, on: -30,
        look: { shell: ['moundLight', 'mound', 'moundDark'], mark: 'glow', pattern: 'pintas' },
        hatch: { name: 'CORUJINHA', frames: ['campoFilhoteB1', 'campoFilhoteB2'] } },
      { name: 'OVO DO IPÊ', hint: 'A FLOR MAIS ALTA GUARDA UM NINHO', x: 4950, on: 360,
        look: { shell: ['white', 'cloud', 'cloudDark'], mark: 'ipe', pattern: 'estrela' },
        hatch: { name: 'PERIQUITO', frames: ['campoFilhoteC1', 'campoFilhoteC2'] } },
    ],
    start: { x: 740 }, exit: { x: 8480, y: 70 },
    // Folgado na largada, que tem um ovo atrás. No pequizal ele encosta, sem alcançar: quem corre bem entra no abrigo vendo o fogo
    fire: {
      from: -620, speed: [[900, 120], [2850, 132], [5236, 140], [8480, 146]], maxLead: [[800, 1560], [1900, 920], [6900, 920], [7700, 450]],
    },
  };
})();
