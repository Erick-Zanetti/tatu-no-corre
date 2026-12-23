/* =====================================================================================================
   FASE 10: O VULCÃO
   O vulcão inteiro em corte: sobe-se o flanco de noite, atravessa-se por dentro e desce-se do outro lado, para a chuva.
     por cima .... os topos das colunas de basalto, o lago da cratera e a chaminé, onde a lava sobe e leva as lajes
     por baixo ... o leito do flanco, a claraboia e o tubo de lava, até o sopro que cospe o tatu na encosta
     na descida, de novo dois: por cima da crista ou por dentro dela
   Ovos: atrás da cortina de lava, no pé da borda da cratera; no ninho do boitatá, embaixo da crosta do tubo; na parede oca da
   chaminé, a do urubu-rei.
   ===================================================================================================== */

const FASE_VULCAO = (() => {
  // Filete ou rio de lava: a vala que ele cavou no chão, da altura "left" de uma margem à "right" da outra. O leito é uma bacia, rasa nas
  // margens e com "deep" px no meio
  const BANK = [[0, 0.12], [0.14, 0.52], [0.42, 0.82], [1, 1]]; // de uma margem ao fundo: [quanto já andou, quanto já desceu]
  const trench = (x, width, left, right, level, deep) => {
    const bend = Math.min(width * 0.36, deep * 1.5), far = x + width;
    const bank = (from, way) => BANK.map(([along, down]) => [from + way * bend * along, level - deep * down, 'r']);
    return [[x, left], ...bank(x, 1), ...bank(far, -1).reverse(), [far, right]];
  };
  // Colunas de basalto do flanco: [x, altura do topo, largura]. Anda-se na frente delas e em cima delas
  const PIPES = [[1386, 250, 90], [1566, 300, 84], [1742, 352, 72], [1900, 440, 96], [2090, 478, 80], [2262, 524, 80], [2420, 562, 80],
    [2590, 590, 72], [2752, 604, 88]];
  // As colunas que seguram a crista, por trás de quem passa embaixo dela: [x, largura]
  const COLONNADE = [[7558, 36], [7668, 26], [7852, 30], [7950, 44]];
  // A lava da cratera sobe por igual em todos os poços; cada um tem o seu teto
  const well = (x, width, to, base) => ({ kind: 'lava', x, width, level: 305, base, rises: { waits: 'vulcao-sobe', to, speed: 50 } });
  const lava = (x, width, level) => ({ kind: 'lava', x, width, level });
  const slideAt = (x) => (x < 3770 ? 388 - (x - 3560) * 0.933 : 192 - (x - 3770) * 0.467); // o chão do escorregador do tubo
  // Fios de lava na parede do fundo, a luz da cratera e do salão: [x, de que altura, até qual, grossura]
  const TRICKLES = [[4585, 690, 305, 5], [4752, 560, 305, 4], [4908, 700, 305, 6],
    [5394, 104, -238, 6], [5560, 96, -238, 4], [5722, 66, -238, 5]];
  // O vulcão acorda com quem pisa na primeira laje, com quem mexe no ninho ou, no mais tardar, com quem chega ao segundo poço
  const ALARMS = [[5216, 320, 60, 112], [5056, 412, 60, 102], [5340, 430, 236, 150]]; // [x, altura, quanto sobe, largura]
  // A crosta do tubo, que desaba atrás de quem corre, com um pulo no meio: [x, largura]
  const CRUST = [[4560, 62], [4622, 62], [4684, 62], [4796, 74], [4870, 74]];
  // Quem mora aqui: a salamandra que corre no chão, o urubu-rei em roda na cratera e os morcegos do salão
  const salamander = (x, to, on) => thing('critter', x,
    { to, on, speed: 46, rate: 8, frames: ['vulcaoSalamandra1', 'vulcaoSalamandra2'], mood: 'manso' });
  const FLIGHT = ['vulcaoUrubu1', 'vulcaoUrubu2', 'vulcaoUrubu3', 'vulcaoUrubu2'];
  const vulture = (x, to, up, speed) => thing('critter', x,
    { to, on: 780, up, speed, rate: 6, frames: FLIGHT, fly: true, wave: 14, pace: 1.1, mood: 'manso' });
  const bat = (x, to, up, speed) => thing('critter', x,
    { to, on: 60, up, speed, rate: 10, frames: ['vulcaoMorcego1', 'vulcaoMorcego2'], fly: true, wave: 10, pace: 3, mood: 'manso' });
  const pumice = { y: -330, skin: 'vulcao-pomes', sinks: 14, pace: 20 };

  return {
    id: 'vulcao', name: 'O VULCÃO', short: 'VULCÃO', line: 'O CHÃO ACORDOU: PASSE POR DENTRO', biome: BIOMA_VULCAO, dark: 2, par: 52, gold: 36,
    hour: [[420, 2], [6400, 2.2], [9400, 2.72], [10300, 2.9], [10680, 3]], // a noite só termina do outro lado do vulcão
    ground: [
      // a borda queimada e o primeiro filete
      [0, 168], [70, 160], [150, 96], [150, 60], [300, 18], [420, 0], [806, 0], ...trench(806, 64, 0, 6, -8, 38), [1040, 22],
      // o êmbolo e o segundo filete
      ...trench(1250, 116, 56, 156, 38, 58), [1560, 172], [1660, 198], ...trench(1660, 70, 198, 214, 190, 38),
      // os tubos de órgão e a língua de lava
      [1830, 226], [1900, 236], [2010, 300], [2130, 316], [2250, 322], [2370, 386], [2520, 404], [2580, 406],
      ...trench(2580, 248, 406, 426, 392, 50),
      // a rampa das pedras, a claraboia e a borda da cratera
      [2940, 428], [3070, 518], [3290, 536], [3385, 600], [3450, 612], [3536, 624], [3700, 664], [3980, 690],
      // o cume e a primeira ladeira
      [4300, 684], [4700, 700], [5000, 716], [5174, 724], [5880, 724], [5920, 720], [6340, 532, 'r'], [6400, 514], [6460, 516],
      ...trench(6460, 150, 516, 456, 428, 44),
      // o rio de lava, a segunda ladeira e a crista
      [6680, 448], [7100, 260, 'r'], [7180, 242], [7240, 254], [7252, 252], [7360, 150], [7560, 100], [8020, 48],
      // a última ladeira
      [8100, 30], [8540, -150, 'r'], [8610, -168], [8680, -160], ...trench(8680, 160, -160, -214, -240, 50), [8910, -220],
      [9220, -330, 'r'], [9320, -350], [9520, -352],
      // o vale da chuva
      [9660, -340], [9800, -318], [9900, -323], [9930, -334], [9966, -354], [10010, -361], [10056, -359], [10088, -346], [10112, -328],
      [10140, -318], [10220, -310], [10400, -296], [10520, -292], [10810, -292], [11000, -280], [11220, -250],
    ],
    relief: [
      // a cratera: a praia, o leito do lago e a passagem no pé da parede do outro lado
      cave([[3980, 780], [5000, 780]], [[3980, 320], [4500, 320], [4500, 268], [4524, 244], [4580, 222], [4680, 208], [4790, 214],
        [4864, 232], [4914, 254], [4936, 276], [4936, 320], [5000, 320]], { rough: 0 }),
      cave([[3830, 392], [3984, 400]], [[3830, 320], [3984, 320]]), // o nicho atrás da cortina
      // as prateleiras por onde se desce
      ledge(4040, 572, 104, { skin: 'vulcao-degrau' }), ledge(4190, 450, 104, { skin: 'vulcao-degrau' }),
      // a chaminé: três poços em escada, cada um com a sua laje; o último é a garganta, a céu aberto
      block([[4996, 768], [5030, 780], [5051, 772], [5051, 718], [5174, 724], [5660, 724], [5760, 724]], [[4996, 200], [5760, 200]],
        { kind: 'pedra' }),
      cave([[4990, 404], [5050, 392], [5174, 386], [5174, 612], [5330, 608], [5330, 690], [5500, 686], [5500, 800], [5658, 800]],
        [[4990, 320], [5330, 320], [5330, 430], [5500, 430], [5500, 584], [5658, 584]], { rough: 2 }),
      // a parede oca: uma janela no primeiro poço dá para outra chaminé, só do urubu-rei, com o ninho no alto e o céu em cima
      cave([[5026, 680], [5051, 684], [5051, 800], [5162, 800]], [[5026, 616], [5051, 616], [5051, 412], [5162, 412]], { rough: 0 }),
      cave([[5156, 613], [5180, 612]], [[5156, 412], [5180, 412]], { rough: 0 }),
      // o tubo de lava
      cave([[3450, 690], [3536, 690]], [[3450, 460], [3536, 440]], { rough: 0 }), // a claraboia
      cave([[3426, 490], [3550, 468], [3620, 414], [3770, 262, 'r'], [4100, 104, 'r'], [4170, 82], [4180, 40], [4330, 32], [4342, 68],
        [4500, 74], [4944, 84]],
        [[3426, 412], [3490, 410], [3560, 388], [3770, 192, 'r'], [4100, 38, 'r'], [4180, 12], [4260, 4], [4400, 0], [4560, 0],
          [4560, -68], [4592, -92], [4680, -108], [4800, -112], [4888, -98], [4944, -72], [4944, 0]]),
      // o salão
      cave([[4940, 84], [5080, 116], [5500, 104], [5760, 60], [5830, -60]],
        [[4940, 0], [5000, 0], [5000, -230], [5104, -230], [5104, -290], [5342, -250], [5360, -264], [5400, -280], [5470, -290],
          [5600, -294], [5700, -288], [5760, -274], [5790, -258], [5800, -246], [5800, -200], [5830, -200]]),
      // três pilares; do baixo se pula para o último
      block([[5104, -44], [5184, -44], [5184, -156], [5262, -156], [5262, -104], [5342, -104]], [[5104, -300], [5342, -300]],
        { kind: 'pedra' }),
      cave([[4604, -160], [4674, -136], [4930, -134], [4964, -104], [5004, -98]], [[4604, -226], [5004, -230]]), // o ninho
      // a última fresta
      cave([[5826, -138], [5868, -140], [5876, -173], [6010, -173], [6018, -140], [6200, -124], [6364, -110]],
        [[5826, -200], [6180, -204], [6364, -210]]),
      cave([[6276, 640], [6360, 600]], [[6276, -124], [6360, -124]], { rough: 0 }), // a garganta do sopro
      ledge(6270, 564, 98, { to: 520, skin: 'vulcao-crosta' }),
      ...PIPES.map(([x, y, width]) => ledge(x, y, width, { skin: 'vulcao-coluna' })),
      // saliências da chaminé, para quem sobe mais depressa que a lava
      ledge(5294, 376, 36, { skin: 'vulcao-saliencia' }),
      ledge(5464, 512, 36, { skin: 'vulcao-saliencia' }), ledge(5622, 660, 36, { skin: 'vulcao-saliencia' }),
      // a crista: por cima dela ou pelo túnel. Uma bomba do vulcão a partiu ao meio e entalou embaixo do rombo: a bola passa por ela sem
      // perder a corrida, e quem chegou devagar sobe nela e sai pelo rombo
      block([[7540, 206], [7640, 216], [7714, 208], [7714, 184], [7728, 182]], [[7540, 144], [7728, 125]], { kind: 'pedra', rough: 2 }),
      block([[7832, 160], [7844, 160], [7844, 192], [7860, 190], [8020, 150]], [[7832, 115], [8020, 92]], { kind: 'pedra', rough: 2 }),
      plug('vulcao-tampa', 'roll', [[7756, 106], [7762, 114], [7772, 120], [7782, 122], [7792, 120], [7802, 114], [7808, 106]],
        [[7756, 78], [7808, 70]], { kind: 'pedra', looks: 'entalada' }),
      ledge(7360, 226, 84, { skin: 'vulcao-coluna' }),
    ],
    pools: [
      lava(806, 64, -8), lava(1250, 116, 38), lava(1660, 70, 190), lava(2580, 248, 392), // o flanco
      // a cratera, poço a poço
      well(3990, 1010, 668), well(5000, 174, 384), well(5174, 156, 596), well(5330, 170, 678), well(5500, 158, 668),
      well(5051, 111, 604, 412), well(5162, 12, 596, 412),
      // o tubo e a descida
      lava(4560, 384, -36), lava(5342, 458, -238), lava(6460, 150, 428), lava(8680, 160, -240),
      { kind: 'water', x: 9930, width: 180, level: -336, flow: 26 },
    ],
    items: [
      TRICKLES.map(([x, y, to, width]) => thing('vulcaoFio', x, { y, to, width })),
      // o flanco
      PIPES.map(([x, y, width]) => thing('vulcaoPilar', x, { y, width, far: true })),
      thing('vulcaoPilar', 7360, { y: 226, width: 84, far: true }),
      COLONNADE.map(([x, width]) => thing('vulcaoPilar', x, { y: 150, width, tall: 130, far: true })),
      thing('vulcaoPilar', 4040, { y: 572, width: 104, tall: 253 }), thing('vulcaoPilar', 4190, { y: 450, width: 104, tall: 131 }),
      trail('pequi', 560, 5, { step: 34 }), trail('pequi', 800, 4, { arc: 46, up: 26, flat: true }), thing('small', 1030),
      thing('sign', 1190, { text: 'A PEDRA BOIA NA LAVA: FIQUE EM CIMA E SUBA COM ELA' }),
      thing('lift', 1254, { y: 56, to: [1254, 246], width: 108, speed: 120, back: 1, skin: 'vulcao-embolo' }),
      trail('pequi', 1308, 4, { on: 60, up: 60, rise: 42, step: 0 }),
      PIPES.slice(0, 7).flatMap(([x, y, width], i) => trail('pequi', x + width / 2 - 26, 3, { on: y + 30, up: i % 2 ? 14 : 20 })),
      thing('bunch', 2626, { on: 620, up: 8 }), thing('bigEgg', 2796, { on: 640 }),
      thing('geyser', 1856, { on: 300, tall: 240, every: 2.6, blows: 1.7, skin: 'vulcao-vapor' }),
      thing('geyser', 2376, { on: 440, tall: 220, every: 2.6, blows: 1.7, phase: 1.3, skin: 'vulcao-vapor' }),
      thing('vulcaoBomba', 1520, { on: 200 }), thing('vulcaoBomba', 2200, { on: 400, phase: 1.4 }),
      thing('vulcaoBomba', 3720, { phase: 1 }),
      thing('vulcaoPedra', 2450, { on: 440, near: 330 }), thing('vulcaoPedra', 3392, { on: 620, near: 560 }),
      // quem pula da beirada, com pouco ou com tudo, cai em cima da laje; e de qualquer ponto dela um pulo inteiro chega ao outro lado
      thing('vulcaoLaje', 2654, { width: 140, sinks: 16 }),
      trail('pequi', 1960, 5, { on: 320, step: 36 }), trail('pequi', 2612, 3, { on: 380, up: 100, arc: 20, flat: true }),
      trail('pequi', 2776, 3, { on: 380, up: 104, arc: 20, flat: true }), trail('pequi', 3050, 5, { on: 560, step: 34 }),
      trail('pequi', 3456, 4, { on: 700, up: 30, arc: 22, flat: true }), trail('pequi', 3493, 5, { on: 440, up: 30, rise: 38, step: 0 }),
      trail('pequi', 3780, 6, { step: 34 }),
      // a cratera e a chaminé
      thing('vulcaoCortina', 3996, { y: 320, tall: 96, every: 3.4, rests: 1.6, phase: 2.9 }), trail('pequi', 4060, 3, { on: 600 }),
      trail('pequi', 4212, 3, { on: 480 }), trail('pequi', 4360, 4, { on: 360, step: 34 }),
      thing('vulcaoLaje', 4572, { width: 118, sinks: 16 }), thing('vulcaoLaje', 4758, { width: 118, sinks: 16 }),
      [4512, 4698, 4884].flatMap((x) => trail('pequi', x, 3, { on: 280, up: 170, arc: 26, flat: true })),
      trail('pequi', 5010, 4, { on: 360, step: 34 }),
      ALARMS.map(([x, y, tall, width]) => thing('sensor', x, { y, tall, width, id: 'vulcao-sobe' })),
      // entre a laje e uma quina de teto sobram 7 px: quem está na beirada dela sobe ao lado da pedra, e não por dentro
      thing('vulcaoLaje', 5181, { width: 147, rest: 328, roof: 608, lasts: 6.4 }),
      thing('vulcaoLaje', 5337, { width: 161, rest: 438, roof: 686, lasts: 6.4 }),
      thing('vulcaoLaje', 5507, { width: 149, rest: 592, cork: true }),
      // na janela boia uma pedra entre as duas lajes: o chão continua para a esquerda
      thing('vulcaoLaje', 5153, { width: 30, rest: 420, roof: 608, lasts: 9 }),
      thing('vulcaoLaje', 5058, { width: 97, rest: 420, waits: 'vulcao-sobe', push: [80, 716, 616] }),
      trail('pequi', 5318, 3, { on: 340, up: 80, rise: 32, step: 14 }), trail('pequi', 5486, 3, { on: 450, up: 92, rise: 34, step: 14 }),
      trail('pequi', 5600, 4, { on: 600, up: 50, rise: 36, step: 8 }), trail('pequi', 5210, 7, { on: 760, step: 40 }),
      thing('vulcaoErupcao', 5580, { y: 700, waits: 'vulcao-erupcao' }),
      thing('sensor', 5780, { y: 680, tall: 300, width: 24, id: 'vulcao-erupcao' }),
      thing('sensor', 6280, { y: 480, tall: 80, width: 76, id: 'vulcao-erupcao' }),
      // o tubo
      Array.from({ length: 10 }, (_, i) => thing('pequi', 3606 + i * 48, { on: slideAt(3606 + i * 48) + 40, up: 16 })),
      thing('flame', 4420, { on: 40, every: 2.2, blows: 1.1 }), thing('flame', 4500, { on: 40, every: 2.2, blows: 1.1, phase: 1.1 }),
      CRUST.map(([x, width]) => thing('crumble', x, { y: 0, width, skin: 'vulcao-placa', hold: 0.45 })),
      trail('pequi', 4590, 3, { on: 60, up: 130, step: 58, flat: true }), trail('pequi', 4746, 3, { on: 60, up: 158, arc: 16, flat: true }),
      trail('pequi', 4846, 2, { on: 60, up: 130, step: 58, flat: true }),
      thing('geyser', 5054, { on: -200, tall: 224, every: 2.4, blows: 1.4, skin: 'vulcao-vapor' }), trail('pequi', 5118, 3, { on: 0 }),
      trail('pequi', 5276, 3, { on: -60 }), trail('pequi', 5196, 2, { on: -110, step: 30 }),
      ...[0, 1 / 3, 2 / 3].map((phase) => thing('vulcaoBarca', 5380, { on: 0, to: 5780, width: 84, speed: 100, phase })),
      trail('pequi', 5420, 7, { on: -200, up: 100, step: 50, flat: true }),
      thing('vulcaoBoitata', 4690, { on: -180 }), trail('pequi', 5890, 4, { on: -190, step: 34 }),
      thing('flame', 6168, { on: -190, every: 2.4, blows: 0.9 }),
      thing('vulcaoSopro', 6276, { y: -210, width: 84, tall: 752 }), trail('pequi', 6318, 7, { on: -150, up: 90, rise: 84, step: 0 }),
      // quem mora aqui
      salamander(2946, 3050, 480), salamander(4376, 4474, 340), salamander(6070, 6150, -190),
      vulture(4330, 4900, 330, 40), vulture(4760, 4180, 396, 52),
      bat(5190, 5470, 250, 74), bat(5560, 5250, 286, 62), bat(4760, 4480, 162, 58),
      thing('vulcaoMae', 5162, { path: [[5162, 412], [5118, 450], [5092, 560], [5104, 690], [5150, 800], [5300, 880], [5560, 960]] }),
      thing('decor', 5038, { on: 630, frames: ['vulcaoNinho'] }),
      thing('decor', 3844, { on: 360, frames: ['vulcaoVidro'] }), thing('decor', 3950, { on: 360, frames: ['vulcaoVidro'], flip: true }),
      // a descida
      trail('pequi', 5960, 7, { step: 40 }), trail('pequi', 6440, 5, { step: 40, arc: 60, up: 34, flat: true }),
      trail('pequi', 6740, 8, { step: 40 }), trail('pequi', 7240, 6, { step: 44, arc: 70, up: 26, flat: true }),
      trail('pequi', 7372, 3, { on: 260 }), thing('bunch', 7650, { on: 300, up: 8 }), trail('pequi', 7876, 4, { on: 300 }),
      trail('pequi', 7706, 5, { on: 300, step: 32, arc: 42, up: 24, flat: true }), // o arco por cima do rombo da crista
      trail('pequi', 7570, 6, { on: 110, step: 30 }),
      trail('pequi', 8160, 9, { step: 40 }), trail('pequi', 8660, 5, { step: 42, arc: 60, up: 34, flat: true }),
      trail('pequi', 8960, 7, { step: 40 }),
      // o vale
      thing('ema', 9740), thing('capy', 9840), thing('tamandua', 10180), thing('mound', 10300),
      thing('float', 9952, { width: 56, ...pumice }), thing('float', 10032, { width: 50, ...pumice }),
      trail('pequi', 10436, 5, { step: 34 }),
    ],
    eggs: [
      { name: 'OVO DE OBSIDIANA', hint: 'A CORTINA DE LAVA TAMBÉM TOMA FÔLEGO', x: 3860, on: 360,
        look: { shell: ['extra1', 'extra3', 'ink'], mark: 'fireLight', pattern: 'lascas' },
        hatch: { name: 'TARTARUGA DE VIDRO', frames: BICHOS_VULCAO.hatch.turtle } },
      { name: 'OVO DO BOITATÁ', hint: 'QUEM DORME EM BRASA ODEIA BARULHO', x: 4690, on: -180,
        look: { shell: ['fireCore', 'fireLight', 'fire'], mark: 'extra5', pattern: 'ondas' },
        hatch: { name: 'BOITATAZINHO', frames: BICHOS_VULCAO.hatch.serpent } },
      { name: 'OVO DO URUBU-REI', hint: 'NA SUBIDA, NEM TUDO FICA À DIREITA', x: 5038, on: 630, up: 4,
        look: { shell: ['white', 'extra15', 'extra16'], mark: 'fire', pattern: 'anel' },
        hatch: { name: 'URUBU-REIZINHO', frames: BICHOS_VULCAO.hatch.vulture } },
    ],
    start: { x: 420 }, exit: { x: 10680, y: -292 },
    gaze: [{ x: 3890, width: 90, low: 640, high: 780, down: 0.34 }],
    // a nuvem aperta quem olha demais na subida; dentro do vulcão ela espera mais longe e anda mais devagar, porque ali é a lava que
    // aperta, e há laje e sopro para esperar. Na descida todo mundo corre mais que ela: por isso vem perto, para o vale ainda ser fuga
    fire: {
      from: -830, speed: [[2700, 166], [3200, 130], [3700, 118], [4500, 118], [4900, 172], [10680, 172]],
      maxLead: [[1500, 780], [3400, 790], [4100, 1220], [5100, 1280], [6000, 800], [7200, 600], [9400, 580], [10100, 450]],
    },
  };
})();
