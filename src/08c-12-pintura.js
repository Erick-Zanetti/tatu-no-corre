// --- Fase secreta: DENTRO DA PINTURA -------------------------------------------------------------------------

const FASE_PINTURA = (() => {
  addGadgets({ ...GIGANTES_PINTURA.gadgets, ...MAO_PINTURA.gadgets, ...PAREDAO_PINTURA.gadgets, ...BICHOS_PINTURA.gadgets });

  const GROUND = [
    // largada, com a vala rasa da primeira mão
    [0, 150], [90, 140], [230, 24], [330, 2], [560, 0], [606, 0], [664, -35], [728, -36], [788, 4], [850, 6], [960, 38], [1170, 40],
    // descida até o avô; atrás dele, a fresta
    [1300, -50], [1716, -50], [1980, -50], [2060, -50], [2060, 236], [2160, 252], [2270, 234], [2340, 220], [2430, 250], [2510, 246],
    // escorregão, com a beirada de onde a bola voa
    [2770, 74], [2850, 76], [2850, -30], [3060, -34], [3200, -20], [3330, 16], [3440, 8], [3560, 0], [3620, 0],
    // o rio de tinta e a margem de lá
    [3620, -258], [4000, -266], [4600, -262], [5060, -258], [5060, 6], [5250, 12], [5440, 8], [5560, 0], [5640, 0],
    // morro do tigre
    [5760, 34], [5850, 24], [5960, 22], [6060, -8], [6290, -10],
    // ravina das mãos
    [6290, -206], [6500, -214], [6840, -206], [6880, -186], [7040, -34, 'r'], [7090, -10], [7300, -14], [7440, 12], [7560, -4], [7680, -10],
    [7800, -10],
    // o vazio da revoada
    [7800, -250], [8300, -262], [8690, -250], [8690, 62], [8820, 64], [9000, 64], [9200, 72], [9460, 120], [9460, -430],
  ];

  // Gigante parado, ou desenho na parede: a origem dele (axis, line) vai em (x, y)
  const figure = (frames, x, y, options) => thing('pinturaFigura', x, { y, frames: [frames].flat(), ...options });
  const wall = (frames, x, y, width) => figure(frames, x, y, { width, axis: width >> 1, line: 0 }); // y é a altura do topo
  const beast = (name, x, to, options) => thing('critter', x, { to, frames: [`${name}1`, `${name}2`], ...options });
  const back = (name, x, options) => thing('pinturaLombo', x, { frames: [`${name}1`, `${name}2`], ...options }); // de quicar em cima
  const stroke = (x, y, width, waits, options) => thing('pinturaTraco', x, { y, width, waits, ...options });

  // Na galeria: por onde correm, na parede, os desenhos que o tatu acorda. Na subida eles passam rente ao chão, e na boca se apagam
  const GALLERY = [[1700, -140], [2010, -148], [2360, -146], [2560, -140], [2700, -84], [2790, -28], [2860, -20]];
  const sleeper = (name, x, lead) => thing('pinturaAcorda', x, { name, lead, line: GALLERY });

  return {
    id: 'pintura', name: 'DENTRO DA PINTURA', line: 'QUEM TE PINTOU AINDA PINTA', caught: 'VOCÊ FOI ESQUECIDO', biome: BIOMA_PINTURA,
    secret: { beside: 'serra', door: true, rumor: 'DIZEM QUE UMA DAS PINTURAS DA SERRA SE MEXE' },
    hour: [[0, 5], [3620, 5], [5060, 4], [5700, 4], [7300, 3]], dark: 1, par: 50, gold: 33, // a parede anoitece no caminho: dia, âmbar e noite
    ground: GROUND,
    relief: [
      // o avô: o casco do gliptodonte. Por cima, corrida; por baixo, só enrolado
      block(
        [[1352, -22], [1358, 0], [1374, 24], [1404, 48], [1450, 68], [1500, 76], [1550, 70], [1598, 50], [1630, 24], [1644, 0],
          [1650, -22]],
        [[1352, -24], [1650, -24]], { kind: 'pedra' },
      ),
      // fresta 1
      cave([[1716, 40], [1792, 40]], [[1716, -186], [1792, -190]], { open: true, rough: 0 }),
      cave(
        [[1716, -96], [1900, -92], [2100, -104], [2300, -92], [2560, -100], [2700, -40], [2790, 14], [2860, 20]],
        [[1716, -184], [1800, -190], [2010, -196], [2020, -250], [2150, -250], [2160, -198], [2360, -190], [2560, -186], [2800, -34],
          [2860, -32]],
      ),
      // a preguiça, de pé, encostada no paredão
      block([[1968, 190], [2010, 204], [2060, 200]], [[1968, -60], [2060, -60]], { kind: 'areia' }),
      // o mastodonte que bebe água: a boca, a garganta, a barriga e a saída
      block(
        [[4680, -112], [4690, -84], [4716, -58], [4760, -42], [4800, -22], [4860, -8], [4940, -14], [4990, -26], [5010, -60]],
        [[4680, -190], [4760, -176], [4800, -164], [4950, -164], [5010, -124]], { kind: 'pedra' },
      ),
      cave(
        [[4676, -116], [4730, -108], [4790, -62], [4860, -48], [4930, -50], [4980, -62], [5014, -64]],
        [[4676, -168], [4730, -164], [4790, -148], [4930, -148], [4980, -112], [5014, -110]], { back: true, rough: 0 },
      ),
      // a praia escura embaixo da margem, que sai por uma abertura
      cave(
        [[5056, -124], [5160, -112], [5280, -76], [5400, -36], [5452, -18]],
        [[5056, -258], [5130, -226], [5240, -172], [5380, -112], [5470, -68], [5560, -18], [5600, 0]],
      ),
      cave([[5440, 60], [5600, 60]], [[5440, -80], [5470, -68], [5560, -18], [5600, 0]], { open: true, rough: 0 }),
      // a pedra do tigre
      block([[5870, 78], [5880, 86], [5960, 88], [5972, 80]], [[5870, 14], [5972, 14]], { kind: 'pedra' }),
      // ravina das mãos: parede de fundo, para as pinturas
      cave(
        [[6290, -34], [6420, -46], [6800, -46], [6980, -36], [7030, -28]],
        [[6290, -206], [6500, -214], [6840, -206], [6880, -186], [7030, -43, 'r']], { back: true },
      ),
      // a faixa pintada lá do alto, com o painel no pé da descida e a câmara que ele tapa: entra-se quebrando e sai-se quebrando
      block(
        [[6620, 262], [6720, 268], [6810, 290], [6860, 288], [7034, 172], [7168, 172], [7168, 243], [7220, 246], [7340, 236]],
        [[6620, 206], [6720, 202], [6830, 212], [6930, 148], [7050, 108], [7340, 108]], { kind: 'terra' },
      ),
      cave([[7106, 226], [7340, 226]], [[7106, 172], [7340, 172]], { back: true, rough: 0 }),
      plug('pintura-painel', 'roll', [[7110, 236], [7168, 243]], [[7110, 170], [7168, 170]], { kind: 'madeira' }),
      plug('pintura-parede', 'roll', [[7300, 228], [7340, 228]], [[7300, 170], [7340, 170]], { kind: 'madeira' }),
      // cova que se abre quando se encosta na mão de quatro dedos. Até lá é pedra maciça: o remendo a enche inteira e esconde o ovo
      cave([[6716, -190], [6840, -190]], [[6716, -276], [6840, -276]], { rough: 0 }),
      plug('pintura-dedo', 'event', [[6716, -208], [6840, -206]], [[6716, -276], [6840, -276]], { kind: 'terra', seal: 4 }),
      // grafismos soltos no ar
      ledge(1642, 104, 70, { skin: 'grafismo' }), ledge(1760, 150, 62, { skin: 'grafismo' }), ledge(1872, 194, 62, { skin: 'grafismo' }),
      ledge(2276, 296, 54, { skin: 'grafismo' }), ledge(2366, 356, 48, { skin: 'grafismo' }),
      ledge(7384, 164, 64, { skin: 'grafismo' }), ledge(7484, 126, 64, { skin: 'grafismo' }), ledge(7584, 82, 64, { skin: 'grafismo' }),
    ],
    pools: [
      { kind: 'water', x: 2020, width: 140, level: -208 },
      { kind: 'water', x: 3620, width: 1620, level: -196, flow: 46 },
      { kind: 'water', x: 7800, width: 890, level: -178, flow: 60 },
    ],
    vines: [],
    gaze: [{ x: 6300, width: 740, low: -60, high: 30, down: 0.2 }],
    items: [
      // --- os desenhos da galeria vêm antes de tudo: estão na parede, atrás do resto
      sleeper('veado', 1846, -84), sleeper('tatu', 2064, 84), sleeper('ema', 2180, -140), sleeper('veado', 2262, 28),
      sleeper('tatu', 2346, -30), sleeper('veado', 2428, 142), sleeper('ema', 2510, -194),

      // --- a largada e a primeira mão
      thing('decor', 292, { frames: ['pinturaPortal'], far: true, up: -34 }),
      thing('sign', 446, { text: 'ENCOSTE NA MÃO: ELA PINTA O CAMINHO' }),
      thing('pinturaMao', 520, { y: 0, id: 'pintura-mao-1', path: [[606, 4], [700, 18], [790, 6]], time: 0.63 }),
      stroke(602, 0, 190, 'pintura-mao-1', { to: 5, arc: 14, pace: 300 }),
      trail('pequi', 622, 7, { step: 25, up: 32, arc: 14, flat: true }), trail('pequi', 1098, 5, { step: 26, up: 34, arc: 26 }),
      thing('small', 1150),

      // --- o avô e a fresta
      figure('pinturaAvo', 1500, 0, { width: 406, axis: 250, line: 86, shade: true }),
      figure(['pinturaAvoCabeca1', 'pinturaAvoCabeca1', 'pinturaAvoCabeca1', 'pinturaAvoCabeca2'], 1646, -8,
        { width: 92, axis: 14, line: 44, rate: 1.6 }),
      trail('pequi', 1384, 9, { step: 28, up: 16 }), trail('worm', 1430, 3, { step: 60, on: -40, up: 4 }),
      [1677, 1791, 1903].map((x) => thing('bunch', x, { up: 10 })), trail('pequi', 1754, 4, { step: 0, rise: 32, up: 44, on: -100 }),
      thing('pinturaMao', 1948, { y: -196, tall: 60, id: 'pintura-mao-2', path: [[2012, -190], [2090, -184], [2168, -192]], time: 0.46 }),
      stroke(2008, -196, 156, 'pintura-mao-2', { to: -198, arc: 12, pace: 340, skin: 'cobra' }),
      trail('pequi', 2024, 6, { step: 24, on: -150, up: 40, flat: true }),
      beast('pinturaMorcego', 2290, 2470, { on: -150, up: 46, fly: true, wave: 10, speed: 54 }),
      trail('pequi', 2230, 5, { step: 44, on: -150 }), thing('mound', 2530, { on: -150 }), trail('pequi', 2640, 5, { step: 34, on: -60 }),

      // --- a preguiça e a crista
      figure('pinturaPreguica', 2014, 2, { width: 254, axis: 118, line: 268, shade: true }),
      trail('pequi', 1952, 5, { step: 0, rise: 42, up: 30, on: 0 }), thing('birdie', 2130), thing('large', 2236),
      thing('bigEgg', 2390, { on: 400 }),
      trail('pequi', 2540, 7, { step: 34 }), trail('pequi', 2900, 5, { step: 34, up: 190, rise: -26, flat: true }),

      // --- o campo das emas
      thing('large', 3290), back('pinturaCorredora', 3370, { to: 3540, speed: 74, rate: 8 }),
      thing('bunch', 3450, { up: 190 }), trail('pequi', 3400, 4, { step: 32, up: 120, arc: 30, flat: true }),

      // --- a manada e o rio
      // andam no mesmo passo, cada um um pouco depois do outro: em fila, e nunca de cara um com o outro
      thing('pinturaMastodonte', 3796, { y: 0, phase: 0.02, walk: 34 }), thing('pinturaMastodonte', 4098, { y: 6, phase: 0.01, walk: 34 }),
      thing('pinturaMastodonte', 4404, { y: 0, walk: 34 }),
      ...[3796, 4098, 4404].map((x) => trail('pequi', x - 52, 5, { step: 26, up: 286, arc: 10, on: -200, flat: true })),
      beast('pinturaPeixe', 3720, 3960, { on: -200, up: 14, fly: true, mood: 'manso', speed: 40, wave: 6 }),
      beast('pinturaPeixinho', 4240, 4060, { on: -200, up: 8, fly: true, mood: 'manso', speed: 52, wave: 4 }),
      beast('pinturaPeixe', 4560, 4350, { on: -200, up: 18, fly: true, mood: 'manso', speed: 34, wave: 5 }),
      trail('pequi', 3700, 8, { step: 60, on: -200, up: 64, flat: true }),
      trail('pequi', 4480, 5, { step: 36, on: -200, up: 66, arc: 34, flat: true }),
      figure('pinturaBebedor', 4845, 0, { width: 392, axis: 200, line: 20, shade: true }), thing('pinturaBoca', 4684, { y: -168 }),
      trail('pequi', 5080, 4, { step: 40, on: -130, up: 56, flat: true }), trail('pequi', 5250, 5, { step: 40, on: -110 }),
      thing('small', 5262), trail('pequi', 5450, 6, { step: 28, on: 40, up: 60, arc: 26, flat: true }),

      // --- o tigre
      thing('pinturaTigre', 5920, { on: 200, to: 5640, until: 5836 }), trail('pequi', 5700, 4, { step: 34 }),

      // --- as duas mãos: a de cima pinta a escada; a de baixo, o veado
      thing('pinturaMao', 6120, { y: 56, tall: 90, id: 'pintura-escada', path: [[6266, 66], [6600, 236]], time: 0.8 }),
      [0, 1, 2, 3].map((i) => stroke(6262 + i * 92, 56 + i * 50, 62, 'pintura-escada',
        { delay: 0.15 + i * 0.16, pace: 500, skin: 'degrau' })),
      thing('pinturaMao', 6190, { y: -12, tall: 60, id: 'pintura-veado', path: [[6262, -20], [6320, -40], [6390, 20]], time: 0.6 }),
      thing('pinturaVeado', 6262, { y: -56, to: 6950, waits: 'pintura-veado' }),
      trail('pequi', 6420, 9, { step: 62, on: 60, up: 246, flat: true }),

      // --- a faixa do alto e o painel
      trail('pequi', 6646, 4, { step: 34 }), thing('small', 6806, { on: 400 }), trail('pequi', 6890, 6, { step: 32 }),
      wall('pinturaTatuVelho', 7212, 226, 116), thing('cover', 7201, { on: 200, sprite: 'pinturaFachada', room: [-40, 190, -4, 60] }),
      [7416, 7516, 7616].map((x) => thing('bunch', x, { up: 10 })),

      // --- o salão das mãos
      wall('pinturaMaosA', 6440, -62, 270), wall('pinturaMaosB', 6780, -62, 226),
      thing('pinturaMaoRara', 6636, { y: -132, id: 'pintura-dedo', crumbles: { x: 6778, y: -214 } }),
      beast('pinturaMorcego', 6470, 6600, { on: -150, up: 52, fly: true, wave: 12, speed: 50 }),
      trail('pequi', 6340, 5, { step: 40, on: -150 }),
      beast('pinturaCalango', 6350, 6480, { on: -150, mood: 'manso', speed: 46 }),

      // --- o toxodonte e a revoada
      back('pinturaToxodonte', 7440, { on: 60, rate: 1.2, power: 640 }), thing('small', 7566, { on: 40 }),
      thing('pinturaMao', 7678, { y: -10, tall: 190, id: 'pintura-revoada', path: [[7800, 0], [8250, 50], [8690, 72]], time: 1.45 }),
      thing('pinturaRevoada', 7790, {
        line: [[7790, -10], [7900, -26], [8040, -14], [8250, 40], [8460, 74], [8620, 70], [8700, 62]], waits: 'pintura-revoada',
      }),
      // quem cai dela nada até a parede da toca, seguindo os pequis e os peixes. Na frente da parede, o tracajá o joga lá para cima,
      // e os pequis desenham esse voo
      back('pinturaTracaja', 8556, { floats: -202, rate: 2, power: 900 }),
      trail('pequi', 7900, 6, { step: 44, on: -190, up: 74, arc: 12, flat: true }),
      trail('pequi', 8290, 5, { step: 45, on: -190, up: 80, arc: 10, flat: true }),
      [[8570, 164], [8586, 212], [8604, 260], [8624, 303], [8646, 340], [8668, 365]].map(([x, up]) => thing('pequi', x, { on: -190, up })),
      beast('pinturaPeixe', 7930, 8160, { on: -200, up: 14, fly: true, mood: 'manso', speed: 40, wave: 6 }),
      beast('pinturaPeixinho', 8420, 8250, { on: -200, up: 30, fly: true, mood: 'manso', speed: 52, wave: 4 }),
      beast('pinturaPeixe', 8600, 8450, { on: -200, up: 10, fly: true, mood: 'manso', speed: 34, wave: 5 }),
      trail('pequi', 7860, 7, { step: 28, on: -100, up: 296, arc: 30, flat: true }),
      trail('pequi', 8280, 7, { step: 28, on: -100, up: 372, arc: 28, flat: true }),
    ],
    eggs: [
      {
        name: 'OVO ENGOLIDO', hint: 'QUEM BEBE ÁGUA ABRE A BOCA', x: 4880, on: -100,
        look: { shell: ['hatLeather', 'hatLeatherDark', 'ink'], mark: 'white', pattern: 'pintas' },
        hatch: { name: 'GLIPTODONTINHO', frames: ['pinturaGliptodontinho1', 'pinturaGliptodontinho2'] },
      },
      {
        name: 'OVO DA TINTA VELHA', hint: 'TINTA NOVA ESCONDE TINTA VELHA', x: 7212, on: 210,
        look: { shell: ['hatGoldLight', 'hatGold', 'hatGoldDark'], mark: 'hatLeatherDark', pattern: 'pintas' },
        hatch: { name: 'DENTINHO-DE-SABRE', frames: ['pinturaTigrinho1', 'pinturaTigrinho2'] },
      },
      {
        name: 'OVO DOS QUATRO DEDOS', hint: 'CONTE OS DEDOS NA PAREDE', x: 6778, on: -280, // embaixo do remendo
        look: { shell: ['white', 'hatStrawLight', 'hatStraw'], mark: 'hatRed', pattern: 'ondas' },
        hatch: { name: 'EMINHA PINTADA', frames: ['pinturaEminha1', 'pinturaEminha2'] },
      },
    ],
    start: { x: 400 }, exit: { x: 8860, y: 64 }, fire: { from: -900, speed: 162, maxLead: [[7500, 740], [8300, 450]] },
  };
})();
