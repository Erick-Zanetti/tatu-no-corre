/* =====================================================================================================
   FASE 5: GRUTA DOS CRISTAIS
   Debaixo da terra, no escuro: só se vê perto do tatu e onde um cristal acordou.
     por cima .... passarelas de calcita, cortinas, as pontes da catedral e a galeria dos geodos
     por baixo ... o rio cego, as corredeiras, o lago e o rio que some debaixo da pedra
   Trocam de lado no poço, no salão dos gêiseres, na catedral e na última chaminé. A luz de cada trecho corre na frente do tatu pelos
   veios da rocha.
   Ovos: na câmara do sino, em cima do gêiser mais forte; embaixo da margem do lago; atrás da parede que pisca de volta. Os três têm saída
   para a frente.
   ===================================================================================================== */

addGadgets(ENGENHOCAS_GRUTA.gadgets);

const FASE_GRUTA = (() => {
  // Cristais de um trecho, todos da mesma cor: [x, altura de onde se procura o chão, tamanho, opções]
  const crystals = (hue, ...places) =>
    places.map(([x, on, size = 1, options = {}]) => thing('grutaCristal', x, { on, hue, size, ...options }));
  // Veios na rocha em volta das galerias: [x, altura de onde se procura o piso ou o teto, rumo em graus, comprimento, opções]
  const veins = (hue, ...places) =>
    places.map(([x, on, turn, long, options = {}]) => thing('grutaVeio', x, { on, turn, long, hue, ...options }));
  // Fila que acende em cadeia: a luz sai de "from" e corre a "pace" px/s, passando de um cristal para o outro
  const chain = ({ from, near, pace = 880, wait = 0.25 }, hue, ...places) => crystals(hue, ...places)
    .map((item) => ({ near, reach: 800, ...item, from, delay: wait + Math.abs(item.x - from) / pace }));
  const bridge = (x, y, hue, options = {}) => thing('grutaPonte', x, { y, hue, ...options });
  const jet = (x, on, tall, options = {}) => thing('geyser', x, { on, tall, every: 2.6, blows: 1, skin: 'grutaJato', ...options });
  const raft = (x, y) => thing('float', x, { y, width: 64, skin: 'grutaJangada' });
  const crust = (x, y) => thing('crumble', x, { y, width: 56, skin: 'grutaCasca' });
  const bat = (x, to, on, up, options = {}) => thing('critter', x, {
    to, on, up, frames: ['grutaMorcegoup', 'grutaMorcegoflat', 'grutaMorcegodown', 'grutaMorcegoflat'], rate: 11,
    speed: 70, fly: true, wave: 14, pace: 2.6, mood: 'manso', ...options,
  });
  const stake = (x, on, size) => thing('obstacle', x, { on, sprite: `grutaEstaca${size}` }); // dura: só pulando
  const puff = (x, on, size) => thing('obstacle', x, { on, sprite: `grutaGomo${size}`, traits: { breakable: true } }); // oca: a bola quebra
  const cricket = (x, on, power) =>
    thing('critter', x, { to: x + 26, on, frames: ['grutaGrilo1', 'grutaGrilo2'], rate: 2, speed: 12, mood: 'mola', power });
  const blindFish = (x, to, on, up, speed = 34) => thing('critter', x, {
    to, on, up, frames: ['grutaBagre1', 'grutaBagre2'], rate: 5, speed, fly: true, wave: 5, pace: 1.4, mood: 'manso',
  });
  // Pequis numa ladeira: a altura de onde se procura o chão desce junto
  const downhill = (x, count, from, to, step = 28) =>
    Array.from({ length: count }, (_, i) => thing('pequi', x + i * step, { on: lerp(from, to, i / (count - 1)), up: 14 }));
  const decor = (name, x, on, up, options = {}) => thing('decor', x, { on, up, frames: [name], ...options });
  const water = (x, width, level, flow = 0) => ({ kind: 'water', x, width, level, flow });
  // Passagem alagada até o teto, "sunk" px abaixo da tona de fora
  const flooded = (x, width, level, sunk, flow = 0) => ({ ...water(x, width, level, flow), sunk });
  const MOTHER = 5695, HALL = { from: MOTHER, near: 150 }; // o cristal-mãe, no meio da catedral: a luz do salão sai dele

  return {
    id: 'gruta', name: 'GRUTA DOS CRISTAIS', line: 'NO ESCURO, A PEDRA ACENDE', biome: BIOMA_GRUTA, hour: 0, dark: 4, sight: 130, par: 48, gold: 34,
    ground: [
      [0, 84], [90, 70], [230, 6], [330, 0], [520, 0], [640, -30], [794, -30], [794, 148], [830, 176], [900, 206], [1100, 216], [2200, 190],
      [3400, 200], [4100, 196],
      [5600, 170], [7000, 190], [8400, 150], [8900, 120], [8900, -560], [9180, -560], [9300, -552], [9560, -530],
    ],
    relief: [
      // a claraboia
      cave([[540, -196], [600, -140], [640, -104], [794, -98], [900, -140], [1064, -204]],
        [[540, -262], [610, -258], [716, -232], [820, -266], [1064, -306]]),
      cave([[638, 0], [794, 0]], [[638, -150], [794, -150]]),
      // beira do buraco, quebrada
      cave([[638, 0], [794, 0]], [[638, -34], [664, -50], [690, -38], [716, -58], [742, -46], [770, -74], [794, -104]], { deep: true }),
      block([[794, 148], [830, 176], [900, 206], [936, 209]], [[794, -118], [850, -132], [880, -20], [912, 120], [936, 206]],
        { kind: 'pedra' }),
      // os primeiros cristais e o poço
      cave(
        [[1040, -214], [1200, -196], [1400, -220], [1620, -196], [1780, -240], [1990, -236], [2062, -214], [2114, -166]],
        [
          [1040, -300], [1200, -318], [1330, -322], [1330, -384], [1480, -384], [1480, -318], [1560, -306], [1760, -352], [1850, -352],
          [1850, -640], [1962, -640], [1962, -344], [2114, -344],
        ],
      ),
      block([[1962, -344], [2044, -345]], [[1962, -520], [1986, -516], [2044, -352]], { kind: 'pedra' }),
      // Salão das passarelas, com o rio cego embaixo. Onde um salão aberto encontra um corredor, a parede do fundo acaba num arco
      // quebrado: o corredor entra um pouco no salão, e o contorno do salão desenha a quebra
      cave(
        [[2062, -326], [2068, -294], [2080, -280], [2085, -246], [2098, -230], [2103, -192], [2116, -164], [2130, -150], [2320, -84],
          [2700, -60], [3000, -88], [3240, -150]],
        [[2062, -530], [2070, -558], [2084, -566], [2092, -590], [2108, -602], [2116, -628], [2132, -642], [2300, -646], [2600, -640],
          [3000, -650], [3240, -640]], { deep: true },
      ),
      cave([[1940, -524], [2062, -520], [2140, -530]], [[1940, -640], [2140, -642]]),
      ledge(2118, -330, 112, { skin: 'grutaCalcita', to: -326 }), ledge(3096, -238, 64, { skin: 'grutaCalcita' }),
      block([[2560, -264], [2600, -260], [2700, -262]], [[2560, -304], [2610, -400], [2650, -430], [2700, -306]],
        { kind: 'areia', rough: 2 }),
      block(
        [[2384, -486], [2420, -472], [2800, -470], [2856, -488]],
        [[2384, -510], [2430, -532], [2562, -534], [2562, -600], [2678, -600], [2678, -528], [2800, -530], [2856, -508]],
        { kind: 'pedra', rough: 2 },
      ),
      // salão dos gêiseres, com o piso em terraços
      cave(
        [[3240, -150], [3330, -90], [3500, -52], [3800, -46], [4080, -60], [4146, -86], [4172, -128], [4192, -138], [4204, -176],
          [4224, -188], [4232, -222], [4252, -236], [4260, -262]],
        [
          [3240, -640], [3330, -640], [3400, -556], [3470, -552], [3470, -544, 'd'], [3530, -544], [3530, -536, 'd'], [3590, -536],
          [3590, -528, 'd'], [3680, -528], [3680, -520, 'd'],
          [3790, -520], [3790, -528, 'd'], [3860, -528], [3860, -536, 'd'], [3930, -536], [3930, -544, 'd'], [4010, -544],
          [4010, -552, 'd'], [4190, -556], [4196, -632], [4204, -634], [4212, -606], [4229, -594], [4236, -566], [4252, -554], [4260, -520],
        ], { deep: true },
      ),
      block([[3180, -236], [3400, -238]], [[3180, -330], [3230, -516], [3300, -516], [3360, -330], [3400, -280]],
        { kind: 'areia', rough: 3 }),
      block([[3476, -424], [3640, -420]], [[3476, -452], [3560, -474], [3640, -452]], { kind: 'pedra', rough: 2 }),
      block([[3664, -250], [3920, -246]], [[3664, -282], [3780, -336], [3920, -278]], { kind: 'pedra', rough: 2 }),
      block([[4000, -250], [4240, -250], [4320, -251]], [[4000, -300], [4060, -420], [4120, -500], [4226, -522], [4320, -256]],
        { kind: 'areia', rough: 2 }),
      ledge(3486, -236, 100, { skin: 'grutaCalcita' }),
      // a câmara do sino: a chaminé no meio, o ovo de um lado, o escorregador do outro e um furo para o céu
      cave([[3566, 42], [3576, 74], [3604, 96], [3670, 113], [3750, 124], [3850, 126], [3930, 112], [4010, 90], [4070, 80], [4190, -60]],
        [[3566, 40], [3620, 36], [3752, 34], [3752, -60], [3846, -60], [3846, 34], [4030, 30], [4070, 14], [4190, -160]]),
      cave([[3786, 230], [3814, 230]], [[3786, 100], [3814, 100]]),
      block([[3772, 196], [3786, 196]], [[3772, 104], [3786, 108]], { kind: 'pedra' }),
      block([[3814, 196], [3828, 196]], [[3814, 112], [3828, 114]], { kind: 'pedra' }),
      // as cortinas, por cima
      cave(
        [[4140, -83], [4200, -119], [4260, -150], [4350, -158], [4416, -58], [4560, -36], [4700, -60], [4900, -180], [5060, -204],
          [5240, -206], [5324, -158]],
        [[4140, -244], [4238, -244], [4244, -250], [4430, -250], [4430, -140], [4660, -136], [4720, -150], [4980, -330],
          [5260, -384], [5324, -384]],
      ),
      cave([[4428, -224], [4560, -232], [4700, -244], [4880, -230]], [[4428, -250], [4560, -258], [4700, -270], [4900, -284]]),
      // as corredeiras, por baixo
      cave(
        [[4180, -520], [4300, -530], [4480, -540], [4500, -560], [4760, -590], [4780, -610], [5000, -640], [5080, -620]],
        [
          [4196, -632], [4320, -634], [4460, -592], [4484, -588], [4484, -672], [4600, -674], [4740, -634], [4764, -630],
          [4764, -712], [4880, -714], [5016, -674], [5040, -670], [5040, -880], [5080, -880],
        ],
      ),
      // a catedral
      cave(
        [[5040, -640], [5062, -600], [5240, -560], [5240, -372], [5247, -344], [5262, -332], [5268, -292], [5284, -278], [5291, -238],
          [5310, -222], [5317, -178], [5340, -150], [5560, -110], [5900, -70], [6300, -50], [6600, -170], [6654, -194], [6674, -238],
          [6692, -248], [6702, -286], [6722, -298], [6731, -334], [6750, -344], [6760, -353]],
        [[5040, -880], [5400, -884], [5900, -876], [6478, -880], [6486, -864], [6500, -858], [6503, -838], [6516, -831], [6519, -810],
          [6529, -799], [6531, -774], [6542, -765], [6545, -742], [6552, -734], [6552, -640], [6600, -636], [6600, -352], [6760, -352]],
        { deep: true },
      ),
      block([[5160, -366], [5240, -383], [5380, -386]], [[5160, -372], [5238, -600], [5290, -560], [5380, -420]],
        { kind: 'areia', rough: 2 }),
      ledge(5444, -372, 84, { skin: 'grutaCalcita' }),
      block([[5590, -352], [5800, -352]], [[5590, -392], [5700, -450], [5800, -392]], { kind: 'pedra', rough: 2 }),
      // ilhas: morros que sobem do fundo do lago
      block([[5430, -882], [5480, -836], [5520, -780], [5570, -696], [5600, -690], [5756, -692], [5772, -750], [5786, -790], [5808, -876]],
        [[5430, -884], [5808, -878]], { kind: 'pedra', rough: 2 }),
      block([[5950, -876], [6000, -826], [6036, -776], [6086, -696], [6130, -690], [6242, -692], [6256, -770], [6272, -800], [6292, -878]],
        [[5950, -878], [6292, -880]], { kind: 'pedra', rough: 2 }),
      block([[6590, -352], [6740, -353], [6830, -362]], [[6590, -640], [6720, -640], [6830, -368]], { kind: 'areia' }),
      ledge(6264, -262, 52, { skin: 'grutaCalcita' }), ledge(6176, -198, 52, { skin: 'grutaCalcita' }),
      block([[6256, -138], [6346, -138]], [[6256, -164], [6300, -186], [6346, -160]], { kind: 'pedra', rough: 2 }),
      // a galeria dos geodos, por cima
      cave(
        [[6650, -191], [6700, -228], [6760, -246], [6920, -250], [7060, -300], [7170, -190], [7300, -170], [7420, -200],
          [7480, -300], [7620, -310], [7780, -300]],
        [[6650, -350], [6738, -350], [6742, -352], [6920, -376], [7060, -400], [7150, -400], [7150, -280], [7390, -276],
          [7390, -404], [7560, -404], [7780, -404]],
      ),
      cave([[7146, -342], [7200, -332], [7310, -340]], [[7146, -400], [7240, -404], [7310, -408]]), // atrás da parede
      cave([[7262, -396], [7310, -396]], [[7262, -490], [7310, -490]]),
      // o geodo
      cave([[7016, -548], [7052, -498], [7140, -462], [7240, -470], [7320, -454], [7400, -456], [7462, -482], [7500, -544]],
        [[7016, -556], [7050, -586], [7140, -594], [7380, -596], [7500, -592]]),
      cave([[7490, -544], [7560, -546]], [[7490, -592], [7560, -592]]),
      // esconde o corredor inteiro
      plug('gruta-parede', 'enter', [[7148, -290], [7322, -290]],
        [[7148, -402], [7156, -411], [7252, -411], [7254, -496, 'd'], [7318, -496], [7320, -411, 'd'], [7322, -411]]),
      // e o geodo, que de fora é rocha maciça: abre-se aos olhos de quem desce pelo furo
      plug('gruta-ametista', 'enter',
        [[7010, -538], [7052, -484], [7140, -448], [7240, -456], [7320, -440], [7400, -442], [7462, -468], [7519, -530]],
        [[7010, -562], [7050, -594], [7140, -602], [7380, -604], [7519, -602]]),
      // o rio que some, por baixo
      cave(
        [[6522, -734], [6840, -736], [6850, -676], [6910, -680], [6916, -738], [7156, -738], [7162, -672], [7230, -674], [7236, -738],
          [7430, -736], [7440, -640], [7660, -650]],
        [[6522, -800], [6900, -806], [7404, -800], [7502, -690], [7660, -688]],
      ),
      // embaixo da margem: entra-se pelo fundo do lago e sai-se para cima, por uma tampa de calcita no piso do rio
      cave([[6470, -836], [6540, -826], [6600, -820], [6720, -822], [6750, -827]], [[6470, -880], [6720, -880], [6750, -872]]),
      cave([[6704, -790], [6748, -790]], [[6704, -850], [6748, -850]]), ledge(6702, -803, 48, { skin: 'grutaCalcita' }),
      plug('gruta-margem', 'enter', [[6512, -818], [6600, -809], [6690, -813], [6756, -817]],
        [[6512, -888], [6756, -886]]),
      cave([[7556, -400], [7636, -400]], [[7556, -660], [7636, -660]]), // a última chaminé
      plug('gruta-geodo', 'roll', [[7520, -540], [7556, -540]], [[7520, -594], [7556, -594]], { kind: 'pedra' }),
      // a descida das luzes e o salto
      cave(
        [[7760, -300], [7900, -320], [8300, -470], [8440, -510], [8520, -470], [8700, -460], [8900, -450], [8906, -450]],
        [[7760, -404], [7860, -412], [8420, -604], [8450, -606], [8520, -574], [8520, -760], [8700, -760], [8700, -580], [8800, -566],
          [8906, -560]],
      ),
      // boca da gruta, aberta para o dia
      cave([[8826, -500], [8862, -470], [8906, -450]], [[8826, -508], [8846, -540], [8872, -562], [8906, -560]], { deep: true }),
      block([[8690, 126], [8906, 120]], [[8690, 90], [8790, -160], [8846, -444], [8906, -446]], { kind: 'pedra' }),
      block([[8740, -590], [8906, -574], [9020, -578]], [[8740, -592], [8820, -650], [8906, -800], [8960, -660], [9020, -580]],
        { kind: 'pedra' }),
    ],
    pools: [
      water(1330, 150, -350), water(1850, 712, -560, 90), flooded(2562, 116, -604, 44, 90), water(2678, 700, -560, 90),
      water(4196, 288, -582, 130), water(4484, 280, -624, 150), water(4764, 276, -664, 170), water(5040, 1512, -704, 30),
      flooded(6550, 300, -740, 36, 150), water(6850, 62, -704, 180), flooded(6912, 248, -742, 38, 190), water(7160, 72, -704, 190),
      flooded(7232, 204, -742, 38, 190), water(7436, 64, -704, 60),
      flooded(6516, 234, -832, 128), water(8520, 180, -704),
    ],
    items: [
      // --- luz: primeiro os cristais, para tudo o que vem depois ficar na frente do clarão deles. O que fica ao lado de um
      // obstáculo tem "near" maior: acorda mais de 1 s antes de o tatu chegar lá correndo
      thing('grutaRaio', 716, { y: 40, to: -262, mouth: 128, slant: 0.08, bright: 0.7 }),
      thing('grutaRaio', 3800, { y: 230, to: -250, mouth: 26, spread: 1, bright: 1.5 }),
      veins('ciano', [1010, -240, 14, 420], [1424, -230, 24, 420], [1640, -260, -20, 220, { down: true }]),
      veins('ambar', [4610, -100, -12, 480], [4540, -240, -24, 420, { down: true }], [4990, -260, 10, 260]),
      veins('ciano', [4330, -560, 12, 420], [4600, -590, -14, 380, { down: true }], [6800, -760, -3, 260, { down: true }],
        [7090, -760, 4, 420, { down: true }]),
      veins('violeta', [6800, -300, 10, 420], [7220, -230, -6, 420], [6872, -300, -72, 220, { down: true }], [7560, -330, -14, 420]),
      veins('ambar', [7930, -360, -8, 460], [8330, -500, 12, 420], [7900, -370, -34, 420, { down: true }],
        [8260, -470, -20, 300, { down: true }]),
      crystals('ciano', [872, -230, 2], [1010, -240], [1188, -260], [1296, -260, 2], [1424, -230, 2, { hangs: true }],
        [1536, -260, 1, { near: 300 }], [1640, -260, 2]),
      crystals('magenta', [1780, -260], [1996, -260, 2], [2204, -300], [2584, -240, 2], [2684, -240], [3130, -200], [3230, -200, 3],
        [3360, -200]),
      crystals('ciano', [2050, -540, 1, { hangs: true }], [2300, -560, 2], [2450, -440, 2], [2640, -440], [2836, -440], [2960, -600, 2],
        [3160, -600, 2], [3372, -500, 2]),
      crystals('ciano', [3540, -500], [3640, -400], [3730, -480, 3, { near: 300 }], [3884, -200, 2], [3960, -500, 2, { near: 330 }],
        [4082, -500], [4110, -200, 2], [4150, -500]),
      crystals('ambar', [3602, 80, 2], [3704, 80], [3900, 80], [3996, 70, 2], [4070, 60]), // a câmara do sino
      crystals('ambar', [4230, -200], [4330, -200, 2], [4412, -200], [4540, -240], [4760, -250]),
      crystals('ambar', [4510, -110, 2], [4610, -100, 3], [4730, -110], [4880, -230, 2], [5000, -260, 1, { near: 280 }],
        [5120, -300, 2]),
      crystals('ciano', [4330, -560, 2, { hangs: true }], [4600, -590, 2, { hangs: true }], [4720, -600, 1, { hangs: true }],
        [4880, -640, 2, { hangs: true }], [5010, -650, 1, { hangs: true }]),
      crystals('violeta', [6800, -300, 2, { near: 260 }], [6900, -300, 1, { near: 310 }], [6980, -300, 2],
        [7060, -320, 1], [7128, -330, 2], [7220, -230, 3], [7340, -230, 2], [7440, -330, 2], [7540, -330], [7680, -330, 2]),
      crystals('violeta', [7204, -350], [7052, -560, 2], [7150, -540, 3], [7216, -560], [7396, -560, 2], [7462, -560]),
      crystals('magenta', [7110, -490, 2, { hangs: true }], [7350, -480, 2, { hangs: true }]),
      crystals('ciano', [6586, -760, 1], [6656, -760, 2], [6858, -760, 1, { near: 320 }], [6980, -760, 2],
        [7172, -760, 1, { near: 320 }], [7300, -760, 2], [7470, -660], [7650, -660, 2]),
      // a catedral acende inteira, de dentro para fora, quando o cristal-mãe acorda
      thing('grutaSalao', 5040, { to: 6460 }), thing('grutaMae', MOTHER, { on: -300 }),
      chain(HALL, 'ciano', [5310, -340, 2], [5480, -340], [5900, -700, 3], [6000, -160, 3, { hangs: true }],
        [6620, -300, 3], [5330, -600, 2], [6584, -600, 3, { radius: 172 }]), // o último, ao lado da pintura dos peixes
      chain(HALL, 'magenta', [5420, -160, 3, { hangs: true }], [5600, -640, 2], [6130, -640, 2],
        [6500, -160, 3, { hangs: true }]),
      chain(HALL, 'violeta', [5820, -130, 2, { hangs: true }], [6200, -640, 3], [6720, -300, 2], [5440, -800, 3]),
      chain(HALL, 'ambar', [5730, -640, 2], [6330, -100, 2], [6240, -860, 3], [6700, -230, 2, { hangs: true }]),
      // A descida das luzes: elas correm na frente dele até a saída. As duas primeiras já acordam quando ele chega à altura do
      // corredor, a tempo de mostrar o que há logo depois da chaminé
      chain({ from: 7830, near: 220, pace: 640, wait: 0.05 }, 'ambar', [7830, -340, 1, { near: 300, reach: 240 }],
        [7930, -360, 2, { near: 300, reach: 240 }], [8030, -400], [8130, -430, 2], [8230, -470], [8330, -500, 2], [8430, -540],
        [8508, -530, 2], [8712, -540, 2], [8790, -520]),
      thing('grutaFios', 1906, { on: -300, width: 60, long: 40 }), thing('grutaFios', 2000, { on: -560, width: 30 }),
      thing('grutaFios', 2500, { on: -560, width: 60, long: 14 }),
      thing('grutaFios', 2736, { on: -560, width: 50, long: 14 }), thing('grutaFios', 6880, { on: -700, width: 50 }),
      thing('grutaFios', 7196, { on: -700, width: 60 }), thing('grutaFios', 7596, { on: -500, width: 70, long: 40 }),

      // --- o que segura as ilhas de pedra
      ...[[2174, -90, -640, 26], [2389, -60, -480, 36], [2630, -40, -470, 40], [3128, -90, -640, 22], [3280, -480, -640, 46],
        [3552, -40, -545, 28], [3790, -30, -530, 42], [5486, -100, -880, 26], [5690, -400, -700, 48], [6226, -30, -700, 38],
        [6302, -40, -150, 24]]
        .map(([x, top, bottom, half]) => thing('grutaColuna', x, { top, bottom, half })),

      // --- cortinas de pedra
      ...[[1240, -270, 96, 40, 'calcita'], [4300, -210, 118, 60, 'mel'], [4470, -100, 74, 52, 'calcita'], [4540, -110, 120, 58, 'mel'],
        [4668, -110, 108, 50, 'calcita'], [4862, -200, 98, 56, 'mel'], [4950, -250, 116, 74, 'calcita'],
        [5090, -260, 132, 84, 'mel'], [5190, -260, 84, 60, 'calcita'], [7010, -330, 110, 46, 'calcita'], [7600, -350, 150, 36, 'mel'],
        [7980, -380, 120, 60, 'mel'], [8240, -480, 128, 56, 'calcita'], [8620, -500, 140, 50, 'mel']]
        .map(([x, on, width, tall, tone]) => thing('grutaCortina', x, { on, width, tall, tone })),

      // --- plataformas, jatos e o que despenca
      bridge(1345, -326, 'ciano', { width: 120 }), bridge(2790, -250, 'magenta'), bridge(2950, -240, 'magenta'),
      crust(2300, -308), crust(2422, -286),
      thing('faller', 2174, { y: -172, skin: 'grutaAgulha' }), thing('faller', 2642, { y: -100, skin: 'grutaAgulha' }),
      jet(3446, -500, 150), jet(3612, -400, 190, { phase: 1.2 }), jet(3800, -200, 340, { every: 3, blows: 1.05, phase: 0.6 }),
      jet(7596, -640, 330, { blows: 1.2 }),
      raft(4240, -580), raft(4360, -580), raft(4530, -622), raft(4650, -622), raft(4810, -662), raft(4930, -662),
      [5130, 5250, 5370, 5470, 5830, 5950, 6320, 6430].map((x) => raft(x, -702)),
      [[4488, -626], [4768, -666], [5044, -706]].map(([x, y]) => thing('curtain', x, { y, width: 24, tall: 44, skin: 'grutaQueda' })),
      [[5880, -340, 'ciano'], [6030, -322, 'violeta'], [6180, -330, 'magenta'], [6330, -340, 'ambar'], [6470, -350, 'ciano']]
        .map(([x, y, hue], i) => bridge(x, y, hue, { from: MOTHER, near: 150, reach: 700, delay: 0.5 + i * 0.16 })),
      bridge(8540, -574, 'ambar', { width: 140, near: 260 }),

      // --- obstáculos e bichos
      stake(1600, -260, 1), puff(5040, -300, 2), stake(6930, -300, 3),
      stake(6890, -760, 3), stake(7206, -760, 4), // no rio que some, embaixo dos respiros: ali há altura para passar por cima
      puff(3740, -480, 2), stake(3904, -500, 2), puff(7880, -370, 1), puff(8132, -470, 2),
      bat(1230, 1520, -260, 82), bat(1560, 1240, -260, 96, { speed: 55 }), bat(2500, 3000, -240, 110),
      bat(2960, 2560, -240, 140, { speed: 90 }), bat(4500, 4680, -100, 56, { mood: 'bravo', wave: 10 }),
      bat(5300, 6100, -300, 160, { speed: 110 }), bat(6400, 5700, -300, 190, { speed: 95 }), bat(6560, 5900, -300, 120, { speed: 80 }),
      bat(7300, 7120, -240, 70, { speed: 50 }),
      cricket(2744, -440, 830), cricket(6120, -640, 1060),
      blindFish(2120, 2360, -600, 22), blindFish(2980, 3220, -600, 30), blindFish(5120, 5420, -800, 60),
      blindFish(5800, 6040, -800, 90, 42), blindFish(6640, 6830, -760, 24), blindFish(7000, 7140, -760, 20),
      thing('grutaCardume', 6510, { y: -820 }),
      decor('grutaPinturaFuga', 1108, -260, 44), decor('grutaGliptodonte', 1690, -260, 30), decor('grutaPinturaJato', 3786, -200, -72),
      decor('grutaPinturaLago', 6680, -300, -250),
      thing('sign', 968, { on: -240, text: 'OS CRISTAIS ACORDAM COM VOCÊ. SIGA A LUZ!' }),
      thing('sign', 3398, { on: -500, text: 'A ÁGUA BORBULHOU? O GÊISER VAI TE LEVANTAR!' }),

      // --- coletáveis: as setas do caminho
      trail('pequi', 500, 4, { step: 34 }), trail('pequi', 716, 4, { step: 0, on: -200, up: 60, rise: 34 }),
      thing('bunch', 580, { on: -240, up: 8 }),
      trail('pequi', 1050, 8, { on: -240, step: 30 }), trail('pequi', 1318, 7, { on: -260, flat: true, up: 26, arc: 40, step: 28 }),
      trail('pequi', 1600, 7, { on: -260, step: 28 }),
      trail('pequi', 1840, 6, { on: -260, flat: true, up: 24, arc: 52 }), trail('pequi', 1906, 5, { step: 0, on: -400, up: 130, rise: 34 }),
      trail('pequi', 2130, 4, { on: -300, step: 28 }), trail('pequi', 2310, 2, { on: -340, flat: true, up: 354, step: 30 }),
      trail('pequi', 2570, 5, { on: -240 }), thing('bunch', 3280, { on: -200, up: 10 }),
      trail('pequi', 2090, 7, { on: -600, flat: true, up: 88, step: 40 }), thing('egg', 2470, { on: -440 }),
      thing('worm', 2790, { on: -440 }), trail('pequi', 2900, 8, { on: -600, flat: true, up: 92, step: 40 }),
      trail('pequi', 3500, 4, { on: -200, step: 24 }), trail('pequi', 3800, 4, { step: 0, on: -200, up: 60, rise: 36 }),
      trail('pequi', 3446, 3, { step: 0, on: -500, up: 50, rise: 34 }), trail('pequi', 3612, 4, { step: 0, on: -400, up: 40, rise: 34 }),
      trail('pequi', 3560, 6, { on: -480, step: 30 }), trail('pequi', 3860, 6, { on: -480, step: 30 }),
      thing('bunch', 3890, { on: 80, up: 8 }), downhill(4040, 5, 50, -80),
      trail('pequi', 4080, 6, { on: -200, step: 30 }), trail('pequi', 4450, 10, { on: -240, step: 30, up: 8 }),
      thing('bunch', 4650, { on: -100, up: 10 }), downhill(4740, 9, -125, -270),
      trail('pequi', 4250, 8, { on: -600, flat: true, up: 70, step: 30 }),
      trail('pequi', 4540, 8, { on: -640, flat: true, up: 70, step: 28 }),
      trail('pequi', 4800, 5, { on: -680, flat: true, up: 70, step: 28 }),
      trail('pequi', 5260, 4, { on: -330 }), trail('pequi', 5460, 3, { on: -340 }),
      trail('pequi', 5890, 25, { on: -330, flat: true, up: 556, step: 28 }), thing('bigEgg', 6306, { on: -110 }),
      trail('pequi', 5140, 12, { on: -800, flat: true, up: 204, step: 32 }),
      trail('pequi', 5840, 7, { on: -800, flat: true, up: 200, step: 32 }),
      trail('pequi', 6320, 7, { on: -800, flat: true, up: 200, step: 32 }),
      trail('pequi', 6790, 10, { on: -330, step: 32 }), trail('pequi', 7190, 7, { on: -230, step: 28 }),
      trail('pequi', 7420, 9, { on: -330, step: 30 }), trail('pequi', 7596, 6, { step: 0, on: -640, up: 60, rise: 38 }),
      trail('pequi', 6726, 2, { step: 0, on: -850, up: 18, rise: 24 }), // a saída da câmara do peixe-cego
      trail('pequi', 6620, 7, { on: -760, up: 26, step: 34 }), trail('pequi', 6940, 7, { on: -760, up: 26, step: 34 }),
      trail('pequi', 7250, 6, { on: -760, up: 26, step: 34 }),
      downhill(7860, 20, -370, -555), trail('pequi', 8516, 7, { on: -540, flat: true, up: 26, arc: 40, step: 28 }),
      thing('bunch', 8770, { on: -500, up: 10 }), trail('pequi', 8900, 4, { on: -500, step: 30 }),
    ],
    eggs: [
      {
        name: 'OVO DO SINO', hint: 'O JATO MAIS ALTO SOBE ATÉ ONDE HÁ SOL', x: 3648, on: 80,
        look: { shell: ['fieldLight', 'field', 'fieldDark'], mark: 'capyLight', pattern: 'anel' },
        hatch: { name: 'SUINDARA', frames: ['grutaSuindara1', 'grutaSuindara2'] },
      },
      {
        name: 'OVO DO PEIXE-CEGO', hint: 'QUEM NÃO ENXERGA RODEIA O FUNDO DO LAGO', x: 6700, on: -850,
        look: { shell: ['buritiFruit', 'buritiLeaf', 'emaLight'], mark: 'white', pattern: 'ondas' },
        hatch: { name: 'SALAMANDRA', frames: ['grutaSalamandra1', 'grutaSalamandra2'] },
      },
      {
        name: 'OVO DE AMETISTA', hint: 'UMA PAREDE PISCA DE VOLTA PARA VOCÊ', x: 7096, on: -560,
        look: { shell: ['taboaSpikeLight', 'taboaLight', 'taboaLeaf'], mark: 'taboaTip', pattern: 'lascas' },
        hatch: { name: 'TEINIAGUÁ', frames: ['grutaTeiniagua1', 'grutaTeiniagua2'] },
      },
    ],
    start: { x: 420 }, exit: { x: 9060, y: -560 },
    fire: { // encosta depois da última chaminé, que faz esperar o jato: quem corre bem entra no abrigo vendo o fogo
      from: -880, speed: [[300, 126], [2600, 144], [5000, 156], [7600, 166]], maxLead: [[8000, 900], [8700, 450]],
    },
  };
})();
