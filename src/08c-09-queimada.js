/* =====================================================================================================
   FASE 9: A QUEIMADA GRANDE
   A fazenda no meio do incêndio, da porteira ao galpão de pedra.
     por cima .... telheiros do curral, telhado da casa, varal, eucaliptos que tombam, copas do pomar e a calha: o que é de palha, de
                   corda ou de telha cede atrás de quem corre, e quem cai volta ao chão
     pelo chão ... estrada, curral, a casa por dentro, o quintal e a ladeira do morro: chamas em ritmo e rolos de feno em brasa
     por baixo ... bueiro, porão, túnel do quintal, leito seco do córrego, galeria do pomar e o respiro de vapor: escuro e apertado
   No fim, a caixa-d'água arrebenta e a enxurrada abre caminho no fogo.
   Ovos: dentro do forno de barro; na mina do fundo do poço; no oco da mangueira que arde.
   ===================================================================================================== */

const FASE_QUEIMADA = (() => {
  const CORRIDOR = [7880, 7970, 8060, 8150, 8240, 8330, 8420, 8510, 8600]; // onde arde a ladeira do fim

  // O fogo de trás vem em ondas: encosta onde é só correr e fica para trás onde é preciso pular ou subir
  const FAST = 196, EASY = 116;
  const pace = [
    // a estrada e o curral, a casa
    [-780, FAST], [1100, FAST], [1200, EASY], [1340, EASY], [1440, FAST], [2600, FAST], [2700, EASY], [3400, EASY], [3500, FAST],
    // o quintal, as pontes, o pomar, o morro, a ladeira
    [4400, FAST], [4500, EASY], [5700, EASY], [5800, FAST], [6600, FAST], [6700, EASY], [7450, EASY], [7550, FAST], [9640, FAST],
  ];

  const ground = [
    [0, 104], [170, 92], [300, 40], [420, 0], [580, 0], [980, -96], [1160, -100], // a porteira e a ladeira das chamas
    [1160, -232], [1345, -232], [1345, -114], // o primeiro barranco
    [1480, -110], [1720, -104], [1868, -126], [1890, -150], [1972, -150], [1994, -126], [2160, -104], [2490, -100], // o curral e o barreiro
    [2490, -168], [2606, -168], [2606, -96], [2630, -96], [2742, -30], [3420, -30], // a vala, a escada e a casa
    [3560, -40], [3760, -44], [3960, -86], [4480, -92], // o quintal, em dois terraços
    [4480, -272], [4700, -268], [5000, -278], [5300, -268], [5700, -272], // o leito seco
    [5700, -104], [5900, -92], [6140, -56], [6420, -60], [6570, -76], [6570, -150], [6680, -150], [6680, -66], // o pomar e a grota
    // o morro da caixa-d'água e a ladeira da enxurrada
    [6900, -30], [7000, 0], [7480, 196], [7740, 196], [8620, -56], [8700, -60], [9640, -60],
  ];

  const relief = [
    // por baixo do curral, da casa e do quintal
    cave( // o bueiro
      [[1343, -170], [1500, -176], [1760, -204], [2000, -212], [2240, -190], [2492, -114]],
      [[1343, -232], [1500, -240], [1760, -270], [2000, -278], [2240, -252], [2492, -168]],
    ),
    cave([[1636, -96], [1702, -96]], [[1636, -200], [1702, -200]]), // o ralo
    // o porão, com o respiradouro no fim
    cave([[2604, -112], [2640, -110], [2730, -76], [3348, -76], [3348, -141], [3420, -141]], [[2604, -168], [3420, -168]]),
    cave([[3060, -24], [3130, -24]], [[3060, -90], [3130, -90]]), // o assoalho que cede
    cave( // o túnel do quintal
      [[3418, -108], [3600, -116], [3900, -144], [4060, -146], [4482, -144]],
      [[3418, -168], [3600, -178], [3900, -206], [4060, -210], [4482, -206]],
    ),
    // o poço e a mina
    cave([[4098, -50], [4146, -50]], [[4098, -346], [4146, -346]]),
    cave(
      [[4146, -278], [4200, -274], [4250, -240], [4400, -232], [4482, -226]],
      [[4146, -346], [4206, -346], [4262, -304], [4300, -286], [4420, -280], [4482, -272]],
    ),
    ...[[4086, 4098], [4146, 4158]].flatMap(([from, to], side) => [
      block([[from, -60], [to, -60]], [[from, -140], [to, -140]], { kind: 'pedra' }),
      block([[from, -214], [to, -214]], [[from, side ? -276 : -352], [to, side ? -276 : -352]], { kind: 'pedra' }),
    ]),
    plug('queimada-mina', 'enter', [[4256, -230], [4400, -224], [4482, -218]], [[4256, -308], [4300, -290], [4420, -284], [4482, -276]]),
    // o forno de barro
    block([[3596, -20], [3734, -20]], [[3596, -60], [3734, -60]], { kind: 'areia' }),
    block([[3632, 0], [3642, 16], [3663, 24], [3698, 24], [3720, 16], [3730, -2]], [[3632, -20], [3730, -20]], { kind: 'areia' }),
    cave([[3628, 4], [3712, 4]], [[3628, -20], [3712, -20]]),
    // as três ilhas do barranco, vazadas embaixo: a de terra comida pela água, a de pedras empilhadas e a que está caindo para um lado
    block([[4702, -92], [4814, -92]], [[4702, -146], [4740, -158], [4780, -154], [4814, -142]]),
    block([[4718, -130], [4798, -130]], [[4718, -280], [4798, -280]]),
    cave([[4717, -212], [4758, -197], [4799, -211]], [[4717, -268], [4799, -271]], { back: true }),
    block([[5026, -72], [5042, -62], [5122, -62], [5138, -70]], [[5026, -128], [5138, -124]], { kind: 'pedra' }),
    block([[5036, -118], [5130, -118]], [[5036, -178], [5130, -178]], { kind: 'pedra' }),
    block([[5024, -168], [5142, -166]], [[5024, -290], [5142, -290]], { kind: 'pedra' }),
    cave([[5023, -217], [5082, -204], [5143, -215]], [[5023, -277], [5143, -274]], { back: true }),
    block([[5350, -110], [5372, -104], [5462, -100]], [[5350, -148], [5400, -166], [5462, -156]]),
    block([[5364, -140], [5446, -140]], [[5364, -280], [5446, -280]]),
    cave([[5363, -210], [5405, -196], [5447, -208]], [[5363, -269], [5447, -269]], { back: true }),
    // e as pedras do leito
    block([[4866, -246], [4880, -240], [4926, -242], [4940, -250]], [[4866, -290], [4940, -290]], { kind: 'pedra' }),
    block([[5590, -248], [5604, -238], [5640, -240], [5652, -250]], [[5590, -290], [5652, -290]], { kind: 'pedra' }),
    // a galeria do pomar, a saída pelas raízes e o respiro de vapor
    cave(
      [[5698, -208], [5900, -212], [6150, -180], [6400, -130], [6572, -90]],
      [[5698, -272], [5900, -276], [6150, -246], [6400, -194], [6572, -150]],
    ),
    cave([[6084, -40], [6136, -40]], [[6084, -200], [6136, -190]]),
    cave([[6678, -90], [6860, -104], [7060, -94], [7240, -90]], [[6678, -150], [6860, -166], [7060, -156], [7240, -150]]),
    cave([[7236, 160], [7294, 160]], [[7236, -150], [7294, -150]]),
    // o oco da mangueira
    block([[6262, 204], [6372, 204]], [[6262, 108], [6372, 108]], { kind: 'madeira' }),
    cave([[6260, 184], [6364, 184]], [[6260, 122], [6364, 122]], { rough: 0 }),
    cave([[6362, 162], [6374, 162]], [[6362, 122], [6374, 122]], { rough: 0 }), // a saída, que o fogo abre
    // carro de boi e caixotes do porão
    block([[2176, -70], [2262, -70]], [[2176, -112], [2262, -112]], { kind: 'madeira' }),
    block([[2980, -134], [3030, -134]], [[2980, -172], [3030, -172]], { kind: 'madeira' }),
    // por cima do curral: o embarcadouro, os três telheiros, o mata-burro, o cata-vento e a primeira mangueira
    ledge(1632, -106, 74, { skin: 'tabua' }), ledge(2484, -100, 128, { skin: 'toras' }), ledge(1400, -110, 140, { to: -44, skin: 'tabua' }),
    ledge(1580, -16, 200, { to: 4, skin: 'zinco' }), ledge(2140, 22, 190, { to: 2, skin: 'telha' }),
    ledge(2420, 14, 100, { skin: 'tabua' }), ledge(2560, 40, 100, { skin: 'galho' }), ledge(2692, 60, 60, { skin: 'galho' }),
    // o telhado até a cumeeira, o varal e as mangueiras do quintal, até o telhado do galinheiro
    ledge(2776, 56, 322, { to: 114, skin: 'telha' }),
    ledge(3476, 56, 126, { to: 52, skin: 'varal' }),
    ledge(3820, 36, 100, { skin: 'galho' }), ledge(3962, 20, 110, { skin: 'galho' }), ledge(4110, 2, 100, { skin: 'galho' }),
    ledge(4252, -14, 100, { skin: 'galho' }),
    ledge(4356, -34, 98, { skin: 'zinco' }),
    // o tampo dos barris no porão e o tronco caído no leito
    ledge(2716, -134, 98, { skin: 'tabua' }), ledge(3190, -122, 80, { skin: 'tabua' }),
    ledge(5166, -226, 160, { to: -232, skin: 'tronco' }),
    // a pinguela, que o fogo cortou no meio
    ledge(5136, -70, 80, { to: -84, skin: 'tabua' }), ledge(5286, -102, 66, { to: -109, skin: 'tabua' }),
    // as copas do pomar, a tampa de raízes e a calha
    ledge(6078, -61, 64, { skin: 'raiz' }), ledge(5850, -26, 96, { skin: 'galho' }), ledge(5990, 30, 100, { skin: 'galho' }),
    ledge(6130, 52, 90, { skin: 'galho' }),
    ledge(6260, 44, 130, { skin: 'tabua' }), ledge(6186, 120, 78, { skin: 'galho' }), ledge(6440, 40, 100, { skin: 'galho' }),
    ledge(6590, 26, 110, { skin: 'galho' }),
    ledge(6740, 36, 220, { to: 84, skin: 'calha' }), ledge(7020, 96, 200, { to: 158, skin: 'calha' }),
    ledge(7270, 176, 190, { to: 236, skin: 'calha' }),
    ledge(7510, 288, 44, { skin: 'tabua' }), ledge(7566, 342, 96, { skin: 'tabua' }), // a escada e o tampo da caixa-d'água
  ];

  // --- Atalhos para o que se repete --------------------------------------------------------------------------
  const burns = (x, options = {}) => thing('flame', x, { every: 2.6, blows: 1.3, tall: 32, ...options }); // chama que acende e apaga
  // já está deitada quando ele chega correndo
  const bridge = (x, options) => thing('topple', x, { near: 520, skin: 'queimada-eucalipto', ...options });
  const beyond = (sprite, x, options) => thing('decor', x, { frames: [sprite], far: true, ...options }); // com o pé atrás do chão
  const beside = (sprite, x, options) => thing('decor', x, { frames: [sprite], ...options }); // na frente da parede, atrás do tatu
  const blaze = (x, on, width, tall, options = {}) => thing('queimadaLavareda', x, { on, width, tall, ...options }); // fogo que só enfeita
  const beast = (species, x, options) => thing('queimadaBicho', x, { species, ...options });
  const lantern = (x, on) => thing('lamp', x, { on, radius: 74, skin: 'queimada-lampiao' });
  const embers = (x, on) => thing('lamp', x, { on, radius: 62, skin: 'queimada-brasa' });
  // "level" é a altura da calha em cima dele
  const trestle = (x, level) => beyond('queimadaCavalete', x, { on: level - 20, up: level - 221 - Math.round(heightOn(ground, x)) });

  // --- Ao longe, por toda a fase, eucaliptos do pasto tombam em chamas quando o tatu se aproxima -----------------------
  const horizon = [[760, 1], [1330, -1], [2350, 1], [3120, 1], [4700, -1], [5300, 1], [6120, -1], [7040, 1], [7900, -1], [8420, 1]]
    .map(([x, toward]) => thing('queimadaAoLonge', x, { toward }));

  // --- As paredes dos túneis: o bueiro de pedra, as raízes que queimam por dentro, as saúvas e o encanamento -----------------
  const roots = (x, on, long, thick, lit = false) => thing('queimadaRaizes', x, { on, long, thick, lit });
  const tunnels = [
    [[1424, -200], [1580, -210], [1756, -225], [1910, -230], [2064, -230], [2214, -215], [2352, -180]].map(([x, on]) => (
      thing('queimadaArco', x, { on })
    )),
    roots(3516, -130, 30, 3), roots(3912, -165, 46, 6, true), roots(3988, -165, 34, 4, true), roots(4206, -170, 40, 5, true),
    roots(4290, -170, 30, 4), roots(5800, -230, 30, 3), roots(5950, -230, 48, 6, true),
    roots(6236, -190, 64, 9), roots(6300, -175, 64, 12, true), roots(6362, -160, 64, 10), roots(6436, -150, 50, 6, true),
    thing('queimadaSauvas', 5720, { to: 6070, on: -230 }), thing('queimadaCano', 6694, { to: 7240, on: -120 }),
  ];

  // --- A porteira e a ladeira das chamas ------------------------------------------------------------------------
  const gate = [
    beyond('queimadaSecaB', 96), beyond('queimadaEucaliptoB', 250), blaze(258, 60, 26, 40, { far: true, up: 262 }),
    beside('queimadaEntrada', 505),
    thing('sign', 592, { text: 'ENROLADO, CRUZE AS CHAMAS!', keys: '↓' }), burns(700), burns(900, { phase: 1.3 }),
    thing('queimadaCerca', 640, { to: 1144 }), beyond('queimadaEucaliptoA', 822), beyond('queimadaSecaA', 1010),
    beast('veado', 150, { from: 470 }), beast('veado', 60, { from: 500 }), beast('galinha', 800), beast('galinha', 846),
    beast('galinha', 1000),
    trail('pequi', 466, 3, { step: 34 }), trail('pequi', 762, 3), trail('pequi', 948, 3),
    thing('sign', 1050, { text: 'RANGEU? VAI VIRAR PONTE!' }), bridge(1150, { tall: 210 }),
    trail('pequi', 1200, 3, { on: -80, flat: true, step: 50, up: 24 }),
    beside('queimadaOssada', 1236, { on: -150 }), trail('pequi', 1318, 3, { on: -180, step: 32 }),
  ];

  // --- O curral, e o bueiro que passa por baixo dele ----------------------------------------------------------------
  const corral = [
    thing('queimadaCerca', 1500, { to: 2470, tall: 36 }), beyond('queimadaTelheiroA', 1680, { on: -20 }),
    beyond('queimadaTelheiroB', 1975, { on: 0 }),
    // o sapé já queimou por dentro: cada metade cede logo depois de pisada
    thing('crumble', 1900, { y: 8, width: 75, skin: 'queimada-sape', hold: 0.45 }),
    thing('crumble', 1975, { y: 8, width: 75, skin: 'queimada-sape', hold: 0.45 }),
    beyond('queimadaTelheiroC', 2235, { on: 0, up: -34 }), beside('queimadaCarroDeBoi', 2237, { on: 0, up: -34 }),
    beside('queimadaEmbarcadouro', 1470, { on: -60 }),
    thing('queimadaCataVento', 2470, { on: 0, to: 2660 }), thing('queimadaGalho', 1796, { y: -12 }),
    beyond('queimadaMangueiraE', 2650, { on: 0, up: -4 }),
    thing('large', 1560), thing('mound', 2080), thing('small', 2390), beast('ema', 1500, { on: -60 }), beast('ema', 1610, { on: -60 }),
    beast('capy', 1790, { on: -60 }), beast('capy', 2030, { on: -60 }), beast('tamandua', 2300, { on: -60 }),
    beast('mamae', 1850, { on: -60 }), beast('galinha', 2110, { on: -60 }), beast('galinha', 2140, { on: -60 }),
    beast('veado', 2440, { on: -60 }),
    trail('pequi', 1424, 3, { on: 0, step: 44 }), trail('pequi', 1624, 4, { on: 40, step: 40 }),
    thing('bunch', 1975, { on: -140, up: 166 }),
    trail('pequi', 2176, 3, { on: 60, step: 44 }), thing('birdie', 2300, { on: 60 }),
    thing('bunch', 2470, { on: 40, up: 8 }), trail('pequi', 2584, 3, { on: 60 }),
    trail('pequi', 1884, 4, { on: -100, step: 30, arc: 44, flat: true }), trail('pequi', 2510, 3, { on: -60, step: 32 }),
    burns(1560, { on: -200 }), burns(2120, { on: -230, phase: 0.8 }), embers(1450, -200), embers(1730, -220), embers(1960, -230),
    embers(2280, -210),
    trail('pequi', 1606, 3, { on: -200, step: 32 }), trail('pequi', 1826, 3, { on: -220, step: 30 }),
    trail('pequi', 2216, 3, { on: -200, step: 36 }), thing('worm', 1690, { on: -210 }), thing('worm', 2030, { on: -230 }),
  ];

  // --- A casa por dentro, o telhado e o porão ------------------------------------------------------------------------
  const house = [
    beside('queimadaCasaDentro', 3088, { on: 0, up: 138 }),
    thing('cover', 3088, { on: 0, up: 138, sprite: 'queimadaCasaFora', room: [-46, 676, -50, 78] }),
    thing('bouncer', 2766, { on: 0, width: 56, power: 640, skin: 'queimada-rede' }), burns(2960, { on: 0 }),
    burns(3270, { on: 0, phase: 1 }), burns(2996, { on: 130, up: 4, phase: 0.5 }), // a do telhado queima entre as telhas
    thing('crumble', 3060, { y: -30, width: 70, skin: 'queimada-assoalho', hold: 0.35 }),
    blaze(2850, 90, 26, 30, { far: true }), blaze(3180, 0, 26, 34, { far: true, up: 130 }),
    blaze(3263, 0, 58, 66, { far: true, up: 84 }), blaze(3400, 0, 30, 36, { far: true, up: 91 }),
    // da cumeeira em diante o telhado cai aos pedaços: [x, altura, altura na outra ponta, largura]
    [[3098, 114, 106, 50], [3148, 106, 99, 40], [3188, 99, 92, 40], [3298, 80, 71, 50], [3348, 71, 62, 50], [3398, 62, 54, 40]].map(
      ([x, y, to, width]) => thing('queimadaTelha', x, { y, to, width, behind: 3470 + (3398 - x) * 0.6 })
    ),
    trail('pequi', 2820, 4, { on: 130, step: 40 }), thing('birdie', 3050, { on: 130 }),
    trail('pequi', 3124, 3, { on: 0, step: 32, up: 154, rise: -5 }), trail('pequi', 3326, 3, { on: 0, step: 32, up: 120, rise: -6 }),
    trail('pequi', 2834, 3, { on: 0 }), trail('pequi', 3146, 3, { on: 0 }), thing('bunch', 3350, { on: 0, up: 8 }),
    beside('queimadaBarris', 2765, { on: -140 }), beside('queimadaCompotas', 2915, { on: -120 }),
    beside('queimadaAlambique', 3230, { on: -130 }),
    [2676, 2840, 3164, 3334].map((x) => beside('queimadaEscora', x, { on: -140 })), lantern(2700, -140), lantern(3006, -120),
    lantern(3300, -140),
    thing('mound', 2880, { on: -120 }), thing('mound', 3150, { on: -120 }), thing('bunch', 2765, { on: -120, up: 8 }),
    thing('worm', 2636, { on: -120 }), trail('pequi', 3214, 3, { on: -130, step: 28 }), trail('pequi', 3360, 3, { on: -145, up: 4 }),
  ];

  // --- O quintal, o poço e o túnel ------------------------------------------------------------------------------------
  const yard = [
    thing('queimadaCerca', 3450, { to: 4462 }),
    [[3468, -15], [3621, -28], [3782, -3]].map(([x, up]) => beyond('queimadaMourao', x, { on: 0, up })),
    thing('crumble', 3640, { y: 54, width: 130, skin: 'queimada-varal', hold: 0.8 }), // a corda já está no último fio
    burns(3500, { on: 0 }), thing('cover', 3665, { on: 0, up: -24, sprite: 'queimadaForno', room: [32, 125, 24, 50] }),
    thing(
      'decor', 3681, { on: 40, up: 1, frames: ['queimadaJoao1', 'queimadaJoao1', 'queimadaJoao1', 'queimadaJoao2'], rate: 3, front: true },
    ),
    beyond('queimadaMangueiraA', 3945, { on: 0 }), beyond('queimadaMangueiraB', 4236, { on: -40, up: 1 }),
    beside('queimadaGalinheiro', 4405, { on: -60 }), beyond('queimadaBananeira', 4330, { on: -60 }),
    thing(
      'decor', 4122,
      { on: 0, up: 286, frames: ['queimadaPoco1', 'queimadaPoco2', 'queimadaPoco3', 'queimadaPoco4', 'queimadaPoco5'], rate: 7 },
    ),
    beside('queimadaEspantalho', 3850, { on: -20 }), thing('queimadaGalho', 3884, { y: 22 }),
    blaze(3870, 60, 34, 40, { far: true, up: 34 }), blaze(4030, 40, 34, 36, { far: true, up: 34 }),
    blaze(4310, 0, 30, 38, { far: true, up: 36 }), blaze(4376, -20, 20, 24, { far: true }), blaze(4438, -20, 26, 30, { far: true }),
    thing('large', 4000, { on: -60 }), burns(4300, { on: -60 }), beast('galinha', 4220, { on: -60 }), beast('galinha', 4260, { on: -60 }),
    beast('galinha', 3900, { on: -40 }), beast('mamae', 4050, { on: -60 }),
    trail('pequi', 3500, 3, { on: 80 }), trail('pequi', 3676, 3, { on: 80 }), trail('pequi', 3840, 2, { on: 60, step: 36 }),
    thing('egg', 4016, { on: 40 }), thing('bunch', 4160, { on: 20, up: 8 }), trail('pequi', 4280, 2, { on: 0, step: 36 }),
    trail('pequi', 4382, 2, { on: -20, step: 36 }),
    trail('pequi', 3786, 3, { on: -20 }), trail('pequi', 4176, 3, { on: -60 }),
    burns(3700, { on: -130, phase: 0.6 }), burns(3960, { on: -160, phase: 1.6 }), embers(3580, -130), embers(3830, -150),
    embers(4240, -160), trail('pequi', 3470, 3, { on: -130, step: 32 }), thing('worm', 3770, { on: -140 }),
    trail('pequi', 4030, 3, { on: -160, step: 32 }), trail('pequi', 4190, 3, { on: -160, step: 32 }),
    lantern(4218, -280), lantern(4320, -250), trail('pequi', 4236, 3, { on: -250 }),
  ];

  // --- O barranco das pontes e o leito seco -----------------------------------------------------------------------------
  const gorge = [
    bridge(4468, { on: -60, tall: 248 }), bridge(4802, { on: -60, tall: 230 }), bridge(5450, { on: -60, tall: 262 }),
    beside('queimadaPinguela', 5244, { on: -240, up: 137 }), beast('tucano', 5086, { on: 0 }),
    beyond('queimadaSecaA', 4740, { on: 0 }), beyond('queimadaSecaB', 5404, { on: 0 }),
    // ao longo de cada ponte
    [[4530, 4, 200], [4866, 3, 202], [5510, 4, 199]].flatMap(
      ([x, count, up]) => trail('pequi', x, count, { on: -60, flat: true, step: 40, up })
    ),
    trail('pequi', 5160, 2, { on: 0 }), trail('pequi', 5226, 3, { on: -240, flat: true, up: 192, arc: 18 }),
    trail('pequi', 5296, 2, { on: 0 }),
    burns(4772, { on: -60, phase: 0.7 }), burns(5414, { on: -60, phase: 1.6 }), burns(4640, { on: -240 }),
    burns(5000, { on: -240, phase: 1 }), burns(5246, { on: -240, phase: 0.4 }),
    burns(5530, { on: -240, phase: 1.8 }),
    beside('queimadaOssada', 4560, { on: -240 }), embers(4758, -240), embers(5082, -240), embers(5406, -240),
    beast('ema', 4760, { on: -60 }), beast('capy', 5300, { on: -240 }),
    trail('pequi', 4712, 3, { on: -220, step: 32 }), trail('pequi', 4872, 3, { on: -200 }), thing('worm', 5050, { on: -230 }),
    trail('pequi', 5194, 3, { on: -200, step: 40 }), trail('pequi', 5400, 3, { on: -220, step: 32 }),
    thing('bunch', 5622, { on: -200, up: 8 }),
  ];

  // --- O pomar, a mangueira centenária e a galeria --------------------------------------------------------------------------
  const orchard = [
    thing('queimadaCerca', 5720, { to: 6560 }), beyond('queimadaMangueiraC', 5948, { on: -40 }),
    beyond('queimadaCentenaria', 6317, { on: 0 }), beyond('queimadaMangueiraD', 6540, { on: -40 }),
    thing('queimadaOco', 6317, { on: 150, up: -16, waits: 'queimada-racha' }),
    thing('queimadaCasca', 6317, { on: 150, up: -16, waits: 'queimada-racha', room: [4, 118, 14, 80] }),
    thing('sensor', 6322, { y: 120, tall: 60, id: 'queimada-racha' }),
    thing('flame', 6276, { on: 150, every: 3, blows: 2.1, width: 26, tall: 32 }),
    blaze(6290, 0, 26, 40, { every: 3.4, blows: 2.2 }), blaze(6346, 0, 30, 54, { every: 4.1, blows: 2.9, phase: 1 }),
    blaze(6236, 300, 36, 40, { far: true, up: 140 }), blaze(6420, 300, 44, 50, { far: true, up: 240 }),
    thing('large', 5930, { on: -60 }), thing('queimadaGalho', 6050, { y: 14 }), burns(6200, { on: -40, phase: 0.9 }),
    burns(6446, { on: -20, tall: 28 }),
    beast('tamandua', 5760, { on: -60 }),
    beast('veado', 6150, { on: -40 }), beast('tucano', 5916, { on: 0 }), beast('tucano', 6500, { on: 60 }),
    beast('tucano', 6070, { on: 60 }),
    trail('pequi', 5870, 3, { on: 0 }), thing('birdie', 6046, { on: 60 }), trail('pequi', 6156, 2, { on: 80, step: 36 }),
    thing('egg', 6496, { on: 60 }), trail('pequi', 6620, 2, { on: 60, step: 36 }),
    trail('pequi', 5986, 3, { on: -60 }), trail('pequi', 6180, 3, { on: -40, step: 22, arc: 40 }),
    burns(5860, { on: -230 }), burns(6330, { on: -160, phase: 1.2 }), embers(5760, -230), embers(6020, -210), embers(6240, -180),
    embers(6460, -140), trail('pequi', 5940, 3, { on: -220, step: 32 }), trail('pequi', 6400, 3, { on: -150, step: 32 }),
    trail('pequi', 6110, 4, { on: -200, step: 0, rise: 30, flat: true, up: 30 }),
  ];

  // --- O morro da caixa-d'água, a calha e o respiro ----------------------------------------------------------------------------
  const hill = [
    [[6770, 43], [6930, 77], [7046, 104], [7194, 150], [7296, 184], [7434, 228]].map(([x, level]) => trestle(x, level)),
    beyond('queimadaEucaliptoA', 6980), beyond('queimadaSecaB', 7120), beyond('queimadaEucaliptoB', 7380),
    beside('queimadaAndaime', 7510, { on: 250 }),
    thing('queimadaRolo', 6985, { on: 20, to: 6730 }), thing('queimadaRolo', 7206, { on: 120, to: 6790 }),
    beast('ema', 6820, { on: 0 }), beast('galinha', 6790, { on: 0 }),
    trail('pequi', 6780, 3, { on: 120, step: 48 }), trail('pequi', 7050, 3, { on: 190, step: 48 }),
    thing('birdie', 7330, { on: 260 }), trail('pequi', 7380, 3, { on: 260, step: 32 }), thing('bigEgg', 7614, { on: 400 }),
    trail('pequi', 7160, 3, { on: 120, step: 44 }),
    burns(6900, { on: -120 }), embers(6760, -110), embers(6980, -120), embers(7170, -110), trail('pequi', 6960, 3, { on: -110, step: 36 }),
    trail('pequi', 7265, 5, { on: -100, step: 0, rise: 44, flat: true, up: 40 }),
    thing('geyser', 7265, { on: -100, width: 44, tall: 285, every: 2.2, blows: 1.5, skin: 'queimada-vapor' }),
  ];

  // --- O fim: o sensor acorda a caixa-d'água, a enxurrada apaga as chamas uma a uma e desfaz a tranqueira -------------------------
  const finale = [
    thing('sensor', 7200, { y: -330, tall: 900, id: 'queimada-range' }),
    thing('queimadaTorre', 7610, { on: 250, waits: 'queimada-range', id: 'queimada-arrebenta' }),
    thing('queimadaCerca', 7770, { to: 8680 }), beyond('queimadaEucaliptoA', 7860), beyond('queimadaSecaB', 8050),
    beyond('queimadaEucaliptoB', 8290), beyond('queimadaSecaA', 8480),
    CORRIDOR.map((x, i) => thing('flame', x, { width: 40, tall: 46, out: `queimada-apaga-${i}` })), beast('veado', 7700),
    beast('veado', 7730),
    thing(
      'queimadaEnxurrada', 7690,
      {
        to: 8960, waits: 'queimada-arrebenta', marks: [...CORRIDOR.map((x, i) => [x - 60, `queimada-apaga-${i}`]), [8730, 'queimada-abre']],
      },
    ),
    thing('queimadaPorteira', 8760, { waits: 'queimada-abre' }), trail('pequi', 8840, 3, { step: 44 }),
    beyond('queimadaEucaliptoA', 9330), beyond('queimadaEucaliptoB', 9010),
    thing('decor', 9290, { frames: ['capy2'], flip: true }), thing('decor', 9360, { frames: ['ema2'], flip: true }),
    thing('decor', 9440, { frames: ['queimadaVeado1'], flip: true }), thing('decor', 9520, { frames: ['queimadaMamae1'], flip: true }),
  ];

  return {
    id: 'queimada', name: 'A QUEIMADA GRANDE', line: 'O FOGO JÁ ESTÁ EM TODA PARTE', biome: BIOMA_QUEIMADA, hour: [1.1, 1.9], dark: 2,
    par: 50, gold: 33,
    ground, relief, items: [horizon, tunnels, gate, corral, house, yard, gorge, orchard, hill, finale].flat(),
    pools: [
      { kind: 'mud', x: 1884, width: 94, level: -132 }, { kind: 'mud', x: 1800, width: 110, level: -264 },
      { kind: 'water', x: 4098, width: 168, level: -296 },
      { kind: 'mud', x: 4950, width: 66, level: -270 }, { kind: 'mud', x: 7000, width: 100, level: -152 },
    ],
    vines: [{ x: 6110, top: -66, bottom: -206 }],
    gaze: [{ x: 1060, width: 330, low: -130, high: 20, down: 0.14 }, { x: 4430, width: 1300, low: -130, high: 40, down: 0.18 }],
    eggs: [
      {
        name: 'OVO DO FORNO', hint: 'NO QUINTAL, O BARRO ZOMBA DO FOGO', x: 3694, on: 0,
        look: { shell: ['capyLight', 'capy', 'capyDark'], mark: 'capyDark', pattern: 'rede' }, // barro cozido, todo trincado
        hatch: { name: 'JOÃO-DE-BARRO', frames: ['queimadaJoaozinho1', 'queimadaJoaozinho2'] },
      },
      {
        name: 'OVO DO POÇO', hint: 'O BALDE AINDA PINGA ÁGUA FRESCA', x: 4370, on: -250,
        look: { shell: ['poolLight', 'poolMid', 'poolDark'], mark: 'white', pattern: 'anel' },
        hatch: { name: 'JABUTIZINHO', frames: ['queimadaJabuti1', 'queimadaJabuti2'] },
      },
      {
        name: 'OVO DO OCO', hint: 'QUANDO A CHAMA PISCA, O TRONCO SOME', x: 6330, on: 150,
        look: { shell: ['rockLight', 'rock', 'rockDark'], mark: 'white', pattern: 'pintas' }, // a plumagem da galinha-d'angola
        hatch: { name: 'ANGOLINHA', frames: ['queimadaAngolinha1', 'queimadaAngolinha2'] },
      },
    ],
    start: { x: 420 }, exit: { x: 9120, y: -60 },
    fire: { from: -780, speed: pace, maxLead: [[7700, 765], [8500, 450]] }, // encosta na reta final, para se entrar no abrigo vendo o fogo
  };
})();
