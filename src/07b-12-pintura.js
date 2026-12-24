/* =====================================================================================================
   BIOMA DE DENTRO DA PINTURA: o jogo inteiro vira desenho de tinta de terra sobre arenito
   Só existem a pedra e cinco tintas: vermelho-ocre, ocre amarelo, branco de tabatinga, preto de carvão e vinho. Aqui ficam as cores, o
   chão, as frestas, os enfeites e a ordem das camadas. Nos arquivos seguintes: 2, as ferramentas de tinta; 3, os gigantes; 4, a mão que
   pinta; 5, o paredão do fundo; 6, os bichos menores, os obstáculos e a toca; 7, o esquecimento, que é a ameaça, e a luz que vem de fora.
   ===================================================================================================== */

const BIOMA_PINTURA = (() => {
  const { abs, floor, min, PI, round, sin } = Math;

  // --- Cores ------------------------------------------------------------------------------------------------
  // As cores de quando ainda é dia lá fora. Em ordem: a pedra do paredão, da luz à sombra (extra1 a 8); a do maciço, embaixo do chão
  // (soil*); a parede das frestas (extra9 a 12); as pinturas desbotadas do fundo (far*, hill*, field*); e as tintas, que dão cor a tudo o
  // que é vivo
  const TINTS = {
    // pedra
    extra1: '#f8e7c8', extra2: '#efd6ae', extra3: '#e4c194', extra4: '#d5a97c', extra5: '#c18d66', extra6: '#a77053', extra7: '#865243',
    extra8: '#613a33',
    soilLight: '#dc9f76', soil: '#c98562', soilDark: '#ae6a4f', soilDeep: '#8c5042', burrow: '#5c3431',
    extra9: '#64423a', extra10: '#4a302c', extra11: '#382321', extra12: '#261716',
    // pinturas antigas, quase apagadas
    farLight: '#ecd0ac', far: '#dfb68d', farDark: '#d0a07a', hillLight: '#d99c78', hill: '#c98264', hillDark: '#b06a54',
    fieldLight: '#d9b483', field: '#c79a68', fieldDark: '#a87c56', haze: '#e9caa0', mist: '#f3dfbd',
    extra13: '#8f6152', extra14: '#b58a72', extra15: '#e9d3b2', extra16: '#7a4a3e',
    // o teto do abrigo de pedra, na sombra
    sky0: '#74483b', sky1: '#885645', sky2: '#a06a52', sky3: '#b88162', sky4: '#cc9973', sky5: '#dcb086',
    // vermelho-ocre
    grassLight: '#e4683f', grass: '#c0402a', grassDark: '#8e261c', leafLight: '#e4683f', leaf: '#b93a26', leafDark: '#86221a',
    capyLight: '#e0704a', capy: '#b23a28', capyDark: '#7e211b', moundLight: '#ea8556', mound: '#c4482f', moundDark: '#8a2a20',
    // ocre amarelo
    logLight: '#f6c652', log: '#dc9a2e', logDark: '#a4661f', glow: '#e7ad3e', glowCore: '#fff0c0',
    tamanduaLight: '#f3bd4c', tamandua: '#d58f2a', tamanduaDark: '#96591d', spark: '#f6c652',
    // branco de tabatinga
    white: '#fffaec', cloudLight: '#fffaec', cloud: '#f2e2c4', cloudDark: '#d6bb95', waterfall: '#fffaec', bloom: '#fffaec',
    bloomCore: '#f6c652',
    // carvão e vinho
    ink: '#3b1016', rockLight: '#7c6259', rock: '#4b3734', rockDark: '#2f2120', charLight: '#574340', char: '#3a2a28', charDark: '#231716',
    mouth: '#7a2230', emaLight: '#f5e8cd', ema: '#52393a', emaDark: '#33211f',
    birdLight: '#c06a4c', bird: '#6d2027', birdDark: '#47141c', birdCream: '#f5e3c2', birdFace: '#e4683f', beak: '#ecd3a6',
    // o que se apanha
    pequiRindLight: '#f0835a', pequiRind: '#c8432c', pequiRindDark: '#8a271d', pequiPulp: '#fff4d8', pequiPitLight: '#ffe07a',
    pequiPit: '#f2ab30', pequiPitDark: '#b9601d',
    canaryLight: '#fbe08c', canary: '#efb63c', canaryDark: '#b8761f', canaryHead: '#e4683f', canaryWing: '#8c4a24',
    canaryWingDark: '#5e2a1b',
    finchBeak: '#f0dcb6', ticoLight: '#e29c66', tico: '#ab5b38', ticoDark: '#6c2f24', ticoGrey: '#dcc6a4', ticoRust: '#e4683f',
    wormLight: '#f5b897', worm: '#df7d5a', wormDark: '#9c4231', wormRing: '#fbe6c6',
    eggLight: '#fff8e6', egg: '#f3dfbc', eggDark: '#c69f7c', eggSpot: '#7a2230', eggFreckle: '#c4683f', eggGlint: '#fffdf4',
    emaEggLight: '#fff8de', emaEgg: '#f1e0b4', emaEggDark: '#cbab78', emaEggDeep: '#94704c', nestLight: '#f6cf6c', nest: '#d1932f',
    nestDark: '#86521f', fungus: '#e4683f',
    // o rio de tinta vermelha
    poolShine: '#f6a884', poolLight: '#dd5a3a', poolMid: '#ad2d1f', poolDark: '#74191b',
    // o esquecimento: o branco e o pó
    fireCore: '#ffffff', fireLight: '#fdf6e8', fire: '#f9e9cb', fireDark: '#e3cda9', ember: '#fff7e6',
    smokeLight: '#f0e2c8', smoke: '#cfb896', smokeDark: '#9c8068', smokeGlow: '#e3cda9',
    // luz da mão e do abrigo
    lampCore: '#fffdf0', lampGlow: '#ffeaa6', lampNear: '#eeba62', lampMid: '#b9713e', lampFar: '#7c4234',
    sproutLight: '#f6c652', sprout: '#dc9a2e',
    // o que esta fase não usa, para nada escapar da família
    treeLight: '#d99c78', tree: '#c98264', treeDark: '#b06a54', ipeLight: '#f6c652', ipe: '#dc9a2e', ipeDark: '#a4661f',
    buritiLight: '#e4683f', buritiLeaf: '#b93a26', buritiDark: '#86221a', buritiTrunkLight: '#efd6ae', buritiTrunk: '#c18d66',
    buritiTrunkDark: '#865243', buritiFruitLight: '#f6c652', buritiFruit: '#dc9a2e', buritiFruitDark: '#a4661f',
    taboaLight: '#f6c652', taboaLeaf: '#dc9a2e', taboaDark: '#a4661f', taboaSpikeLight: '#e0704a', taboaSpike: '#b23a28',
    taboaSpikeDark: '#7e211b', taboaTip: '#fbe08c', sunCore: '#fffaec', sun: '#f6c652', moonLight: '#fffaec', moon: '#f2e2c4',
    moonDark: '#d6bb95', star: '#fffaec', starDim: '#d6bb95',
  };
  // A parede anoitece enquanto o tatu corre: a pedra vai do creme ao âmbar e dali ao vinho, e as pinturas velhas, que de dia eram manchas
  // escuras, acendem claras no escuro. O carvão vira cinza para não se perder na parede. As outras tintas não mudam com a hora
  const DUSK = {
    extra1: '#f4d29a', extra2: '#eabd7e', extra3: '#dda766', extra4: '#cb8c54', extra5: '#b47247', extra6: '#96573c', extra7: '#743f34',
    extra8: '#522b2a',
    soilLight: '#cd8760', soil: '#b76e4e', soilDark: '#9a5641', soilDeep: '#784037', burrow: '#4c2a2b',
    farLight: '#dfac74', far: '#cd905c', farDark: '#b8764c', hillLight: '#c27850', hill: '#ad6042', hillDark: '#924c39',
    fieldLight: '#ca9554', field: '#b17a41', fieldDark: '#8e5e39', haze: '#dfae72', mist: '#e9c083',
    sky0: '#5e3631', sky1: '#74443a', sky2: '#8d5643', sky3: '#a66c4e', sky4: '#bd845c', sky5: '#d09c6c',
  };
  const NIGHT = {
    extra1: '#684049', extra2: '#5c3842', extra3: '#50313b', extra4: '#442934', extra5: '#39212c', extra6: '#2e1a25', extra7: '#24141e',
    extra8: '#1b0e17',
    soilLight: '#7c4f52', soil: '#6a4148', soilDark: '#55333c', soilDeep: '#40262f', burrow: '#291721',
    extra9: '#4a2f38', extra10: '#38232c', extra11: '#2b1a22', extra12: '#1c1017',
    farLight: '#7d5c5a', far: '#b3937c', farDark: '#c9ae90', hillLight: '#8f7064', hill: '#b0947a', hillDark: '#c9b092',
    fieldLight: '#b98a4c', field: '#a3763c', fieldDark: '#85602f', haze: '#684049', mist: '#74494f',
    sky0: '#1b0e17', sky1: '#24141e', sky2: '#2e1a25', sky3: '#39212c', sky4: '#442934', sky5: '#50313b',
    rockLight: '#c4aa98', rock: '#8d7267', rockDark: '#59423f', ink: '#210a12',
    poolLight: '#cf4f38', poolMid: '#962520', poolDark: '#5e151b',
  };
  // Em que hora da paleta cai cada luz: 1 é o dia, 0 o âmbar e 3 a noite. A hora 2 fica de fora porque nela o casco do tatu azula
  const TONES = Object.fromEntries(Object.entries(TINTS).map(
    ([name, day]) => [name, [DUSK[name] ?? day, day, day, NIGHT[name] ?? day]]
  ));
  const MASS = [COLOR.soilLight, COLOR.soil, COLOR.soilDark, COLOR.soilDeep, COLOR.burrow];

  // --- O chão -------------------------------------------------------------------------------------------------
  // Pedra nua, com desenhos quase apagados, e por cima dela a faixa grossa de tinta em que se corre: borda de vinho, miolo vermelho
  // riscado de dedo, e a fileira de hachuras penduradas
  const paintSoil = (brush) => {
    const { width, height, put, pixels } = brush, { cloud, cell, glyph, stencil, worn } = TINTA_PINTURA;
    const sway = waves(width, [2, 6, 0.2], [5, 3, 0.7], [11, 1.4]);
    for (let y = GROUND_LINE; y < height; y++) for (let x = 0, grain = 0; x < width; x++) {
      const depth = y - GROUND_LINE; // o grão é sorteado coluna sim, coluna não: vale para as duas
      if (x % 2 === 0) grain = (cloud(x, y, 64, width / 64) - 0.5) * 1.3 + (cloud(x >> 1, depth + sway[x], 10, 32) - 0.5) * 0.9;
      const level = 0.7 + min(2.3, depth / 170) + grain;
      pixels[y * width + x] = ramp(x, y, level + (cell(x * 3, y * 7) > 0.975 ? 0.8 : 0), MASS, 0.32);
    }
    // desenhos que já quase sumiram, um em cada casa de uma grade torta
    const old = ['tatu', 'espiral', 'veado', 'pente', 'calango', 'rodas', 'ema', 'zigue', 'cobra', 'mandacaru', 'peixe', 'pegadas',
      'escada'];
    for (let row = 0, n = 0; row < 7; row++) for (let place = 0; place < 5; place++, n++) {
      const x = place * 128 + (row % 2) * 64 + brush.jitter(50), y = 78 + row * 94 + brush.jitter(30), size = 0.9 + brush.random() * 0.7;
      const paint = worn(row < 2 ? COLOR.soilDeep : COLOR.burrow, 0.46, n);
      if (n % 9 === 4) stencil(put, { x, y, size, lean: brush.jitter(0.8), paint, seed: n });
      else glyph(put, old[(n * 5) % old.length], { x, y, size, flip: brush.chance(0.4), lean: brush.jitter(0.3), paint });
    }
    for (let x = 0; x < width; x++) {
      const edge = 8 + round(cloud(x, 3, 10) * 3 - 1), hair = cell(x, 9) > 0.8 ? 1 : 0;
      for (let k = -hair; k < edge; k++) {
        const dry = cloud(x, k * 5 + 70, 10) * 0.7 + cell(x, k + 20) * 0.3;
        if (k > edge - 3 && cell(x, k + 40) > 0.6) continue;
        put(x, GROUND_LINE + k, k < 1 ? COLOR.ink : k < 2 ? COLOR.grassDark : dry > 0.66 ? COLOR.grassLight : COLOR.grass);
      }
    }
    for (const [from, to] of [[36, 118], [262, 304], [420, 520]]) for (let x = from; x < to; x += 6)
      for (const [i, k] of [[0, 3], [1, 3], [0, 4], [1, 4]]) {
      if (cell(x + i, k + 7) > 0.14) put(x + i, GROUND_LINE + k, COLOR.white);
    }
    for (let x = 1; x < width; x += 5) {
      const long = 7 + round(cloud(x, 90, 32) * 10);
      for (let k = 0; k < long; k++) if (cell(x, k + 60) > 0.12)
        put(x + k * 0.18, GROUND_LINE + 8 + k, k > long - 3 ? COLOR.soilDeep : COLOR.grassDark);
    }
  };

  // Material 'pedra': bloco pintado de carvão, com fileiras de pontos brancos. É liso, e nele ninguém sobe
  const paintCoal = (brush) => {
    const { width, height, put } = brush, { wash, cell } = TINTA_PINTURA,
      coal = wash([COLOR.rockLight, COLOR.rock, COLOR.rockDark], { long: 20, seed: 3 });
    for (let y = GROUND_LINE - 1; y < height; y++) for (let x = 0; x < width; x++)
      put(x, y, y < GROUND_LINE + 1 ? COLOR.ink : coal(x % 200, y));
    for (let x = 3; x < width; x += 8) for (const [i, k] of [[0, 5], [1, 5], [0, 6], [1, 6]]) if (cell(x + i, k) > 0.12)
      put(x + i, GROUND_LINE + k, COLOR.white);
  };

  // Material 'areia': o pelo comprido da preguiça, em riscos de ocre que descem. Áspero, bom de subir
  const paintFur = (brush) => {
    const { width, height, put } = brush, { cell, cloud } = TINTA_PINTURA,
      tones = [COLOR.tamanduaLight, COLOR.tamandua, COLOR.tamandua, COLOR.tamanduaDark];
    for (let y = GROUND_LINE - 2; y < height; y++) for (let x = 0; x < width; x++) {
      const bend = round(sin((y + cell(x >> 2, 5) * 40) / 17) * 2), strand = wrap(x + bend, width),
        deep = wrap(y + floor(cell(strand, 11) * 60), 46) / 46;
      put(x, y, y < GROUND_LINE ? COLOR.ink : tones[floor(clamp(deep * 2.4 + cell(strand, 23) * 1.6 + (cloud(x, y, 16, width / 16) - 0.5),
        0, 3.9))]);
    }
  };

  // Material 'madeira': o painel de tinta nova, já empolada e rachada. Nas falhas aparece a pintura velha que está embaixo
  const paintPanel = (brush) => {
    const { width, height, put } = brush, { cell, cloud, wash, glyph, worn } = TINTA_PINTURA;
    const fresh = wash([COLOR.white, COLOR.cloud, COLOR.cloudDark], { long: 12, seed: 8 }),
      under = wash([COLOR.soilLight, COLOR.soilDark, COLOR.soilDeep], { seed: 4 });
    for (let y = GROUND_LINE - 1; y < height; y++) for (let x = 0; x < width; x++) {
      const flake = cloud(x, y, 9, width / 9), edge = abs(flake - 0.36) < 0.035;
      put(x, y, edge ? COLOR.ink : flake < 0.36 ? under(x, y) : fresh(x, y));
    }
    for (let i = 0; i < 3; i++) glyph(put, 'zigue', { x: 30 + i * 44, y: 22 + (i % 2) * 26, size: 0.8, paint: worn(COLOR.grass, 0.4, i) });
  };

  // --- As frestas ----------------------------------------------------------------------------------------------
  // Parede queimada de fumaça. Os desenhos claros dela são enfeites sorteados (trims), para não se repetirem como azulejo
  const DARK = [COLOR.extra9, COLOR.extra10, COLOR.extra11, COLOR.extra12];
  const paintCrevice = (brush) => {
    const { width, height, pixels } = brush, { cloud, cell } = TINTA_PINTURA;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const level = 1.5 + (cloud(x, y, 40, width / 40) - 0.5) * 2 + (cloud(x >> 1, y * 2, 10, 24) - 0.5)
        + (cell(x, y * 3) > 0.97 ? 0.6 : 0);
      pixels[y * width + x] = ramp(x, y, level, DARK, 0.4);
    }
  };

  // --- Enfeites ----------------------------------------------------------------------------------------------------
  // Na superfície, plantinhas de um traço só; nas frestas, os desenhos claros de quem passou por lá: bichos, sinais e mãos em negativo
  const paintTuft = (pen, x, row) => {
    const count = 3 + pen.randomInt(3), tones = pen.chance(0.3) ? [COLOR.logLight, COLOR.log] : [COLOR.grassLight, COLOR.grass];
    for (let i = 0; i < count; i++) {
      const lean = (i - (count - 1) / 2) * 0.5 + pen.jitter(0.2), tall = 5 + pen.randomInt(5);
      for (let k = -1; k < tall; k++) pen.put(x + i * 2 - count + round(lean * k * (0.4 + k / 14)), row - k,
        tones[(i + (k > tall - 3 ? 0 : 1)) & 1]);
    }
  };
  const paintBlossom = (pen, x, row) => {
    const tall = 9 + pen.randomInt(8), bend = pen.jitter(5), top = row - tall, { cos } = Math;
    for (let k = 0; k <= tall; k++) for (const i of [0, 1]) pen.put(x + i + round(bend * (k / tall) ** 2), row - k, COLOR.leafDark);
    const petal = pen.chance(0.5) ? COLOR.white : COLOR.logLight, head = x + round(bend);
    for (let i = 0; i < 7; i++) pen.disc(head + cos((i * PI * 2) / 7) * 4.6, top - 2 + sin((i * PI * 2) / 7) * 4.6, 1, petal);
    pen.disc(head, top - 2, 1.4, COLOR.grass);
  };
  const paintFern = (pen, x, row) => { // broto que se enrola na ponta
    const way = pen.chance(0.5) ? 1 : -1, size = 1 + pen.random() * 0.5,
      points = [[0, 1], [0, -9], [3, -16], [9, -17], [11, -12], [7, -9], [5, -12]];
    const { stroke, curve } = TINTA_PINTURA;
    stroke(pen.put, curve(points.map(([a, b]) => [x + a * way * size, row + b * size]), false), (t) => 3 - t * 1.4,
      pen.chance(0.5) ? COLOR.log : COLOR.leaf);
  };
  const PALE = [COLOR.white, COLOR.cloud, COLOR.cloudDark, COLOR.log, COLOR.grass];
  const paintPale = (pen, x, row) => {
    const { glyph, stencil, worn } = TINTA_PINTURA, names = ['veado', 'calango', 'peixe', 'ema', 'espiral', 'rodas', 'zigue', 'pegadas',
      'tatu', 'cobra', 'passaro', 'sol'];
    const tone = PALE[pen.randomInt(PALE.length)], size = 0.7 + pen.random() * 0.6, lean = pen.jitter(0.5);
    if (pen.chance(0.38)) stencil(pen.put, { x, y: row, size: size * 1.1, lean, paint: tone, seed: x });
    else glyph(pen.put, names[pen.randomInt(names.length)], { x, y: row + 12, size, lean: lean * 0.5, flip: pen.chance(0.5),
      paint: worn(tone, 0.3, x) });
  };
  const paintDrip = (pen, x, row) => { // tinta branca que escorreu do teto e secou em pontos
    const long = 2 + pen.randomInt(5);
    for (let i = 0; i < long; i++) pen.disc(x + pen.jitter(1.4), row + 4 + i * 5, 1.5 - i * 0.18,
      i > long - 3 ? COLOR.cloudDark : COLOR.cloud);
  };
  const paintComb = (pen, x, row) => { // capim branco de fresta: um pente virado para cima
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4 + ((i * 5) % 4); k++)
      pen.put(x + i * 3, row - k, k > 3 ? COLOR.cloud : COLOR.cloudDark);
  };
  // Planta nasce no chão, nunca nas costas de um bicho: os gigantes são os blocos de pedra e de areia do relevo da fase
  const isGiant = (x) => FASE_PINTURA.relief.some(({ kind, top }) => (kind === 'pedra' || kind === 'areia') && x > top[0][0] - 12
    && x < top[top.length - 1][0] + 12);
  const onSoil = (paint) => (pen, x, row) => { if (!isGiant(x)) paint(pen, x, row); };
  // As mãos vivas, os painéis e o bicho que salta da pedra pedem a parede limpa em volta deles
  const FEATURED = /^pintura(Mao|TatuVelho|Fachada|Acorda)/;
  const isFeatured = (x) => FASE_PINTURA.items.flat().some(({ kind, x: at, width = 60, frames = [kind] }) => (
    FEATURED.test(frames[0]) && abs(x - at) < width / 2 + 34
  ));
  const onBareWall = (paint) => (pen, x, row) => { if (!isFeatured(x)) paint(pen, x, row); };
  const TRIMS = [
    { on: 'back', every: 88, odds: 0.94, room: 62, reach: 44, paint: onBareWall(paintPale) },
    { on: 'roof', every: 26, odds: 0.5, room: 44, paint: paintDrip },
    { on: 'floor', every: 64, odds: 0.6, paint: paintComb },
    { on: 'top', every: 38, odds: 0.62, paint: onSoil(paintTuft) }, { on: 'top', every: 150, odds: 0.7, paint: onSoil(paintBlossom) },
    { on: 'top', every: 190, odds: 0.7, room: 40, paint: onSoil(paintFern) },
  ];

  // Grafismo solto no ar, que serve de degrau: uma barra com pontos brancos e dentes de pente pendurados
  const paintGraphism = (brush, { width, drop }) => {
    const { put } = brush, level = (i) => round((drop * i) / width);
    for (let i = 7; i < width - 6; i += 9) {
      const long = 6 + ((i * 7) % 5);
      for (let k = 0; k <= long + 1; k++) for (let j = -1; j < 4; j++)
        put(i + j, 7 + level(i) + k, j < 0 || j > 2 || k > long ? COLOR.ink : j < 2 ? COLOR.log : COLOR.logDark);
    }
    for (let i = 0; i < width; i++) for (let k = 0; k < 8; k++) {
      const isRim = k === 0 || k === 7 || i === 0 || i === width - 1;
      put(i, k + level(i), isRim ? COLOR.ink : k < 3 ? COLOR.grassLight : k < 6 ? COLOR.grass : COLOR.grassDark);
    }
    for (let i = 5; i < width - 4; i += 6) for (const j of [0, 1]) for (const k of [3, 4]) put(i + j, k + level(i), COLOR.white);
  };

  // Os gigantes são os desenhos mais demorados de pintar. Feitos junto com o fundo, em camadas de um risco só que nunca aparecem, a
  // corrida não engasga quando o primeiro deles entra na tela
  const REHEARSAL = [
    ['pinturaMastodonte1'], ['pinturaMastodonte2'], ['pinturaMastodonte3'], ['pinturaBebedor'], ['pinturaPreguica'],
    ['pinturaAvo', 'pinturaAvoCabeca1', 'pinturaAvoCabeca2'], ['pinturaTromba1', 'pinturaTromba2', 'pinturaTromba3'],
    ['pinturaMaosA', 'pinturaMaosB', 'pinturaVazio'], ['pinturaTigreSentado', 'pinturaTigreArmado', 'pinturaTigreSalto',
      'pinturaTigreCorre1', 'pinturaTigreCorre2'],
    ['pinturaVeado1', 'pinturaVeado2', 'pinturaVeado3', 'pinturaVeado4', 'pinturaToxodonte1', 'pinturaToxodonte2', 'pinturaCorredora1',
      'pinturaCorredora2', 'pinturaTracaja1', 'pinturaTracaja2'],
  ].map((names, i) => ({ name: `ensaio${i}`, parallax: 0, width: 4, height: 1, top: 4000, seed: 1,
    paint: () => names.forEach((name) => SPRITES[name]) }));

  return deepFreeze({
    ...BIOMA_CAMPO,
    id: 'pintura',
    tones: TONES,
    heat: ['#7b5a4e', '#b08f78', '#d8bf9f', '#efdfc2', '#fbf3e2', '#fffdf8'].map(hexToRgb), // o esquecimento desbota tudo para o branco
    clouds: false, lights: false, stars: false, fireflies: false,
    layers: [
      ...REHEARSAL,
      {
        name: 'teto', parallax: 0.05, climb: 0.07, width: 1200, height: 340, top: 576, liftShare: 0.6, seed: 31,
        paint: (brush) => PAREDAO_PINTURA.paintCeiling(brush),
      },
      {
        name: 'pedra', parallax: 0.05, climb: 0.07, width: 1200, height: 340, top: 236, liftShare: 0.6, seed: 12, below: 'extra3',
        paint: (brush) => PAREDAO_PINTURA.paintStone(brush),
      },
      {
        name: 'antigas', parallax: 0.09, climb: 0.11, width: 1400, height: 260, top: 250, liftShare: 0.6, seed: 5,
        paint: (brush) => PAREDAO_PINTURA.paintOld(brush), animate: (frame, sight) => PAREDAO_PINTURA.moveOld(frame, sight),
      },
      {
        name: 'morros', parallax: 0.18, climb: 0.22, width: 1200, height: 160, top: 156, liftShare: 0.5, seed: 8, below: 'extra4',
        paint: (brush) => PAREDAO_PINTURA.paintHills(brush),
      },
      {
        name: 'mata', parallax: 0.34, climb: 0.4, width: 1320, height: 320, top: 156, liftShare: 0.2, seed: 21, below: 'extra4',
        paint: (brush) => PAREDAO_PINTURA.paintFrieze(brush), animate: (frame, sight) => PAREDAO_PINTURA.moveMother(frame, sight),
      },
    ],
    soil: { width: 640, height: 700, seed: 121, paint: paintSoil },
    stone: { width: 200, height: 260, seed: 123, paint: paintCoal },
    sand: { width: 128, height: 320, seed: 124, paint: paintFur },
    wood: { width: 144, height: 120, seed: 125, paint: paintPanel },
    wall: { width: 480, height: 320, seed: 122, paint: paintCrevice },
    edges: { floor: [COLOR.white, COLOR.cloud, COLOR.cloudDark], roof: [COLOR.cloudDark, COLOR.extra13],
      side: [COLOR.ink, COLOR.grass, COLOR.grass, COLOR.grassDark] },
    edgesOf: {
      pedra: { floor: [COLOR.ink], roof: [COLOR.ink, COLOR.rockDark], side: [COLOR.ink, COLOR.rockDark] },
      areia: { floor: [COLOR.ink], roof: [COLOR.ink, COLOR.tamanduaDark], side: [COLOR.ink, COLOR.tamanduaDark, COLOR.tamandua] },
      madeira: { floor: [COLOR.ink], roof: [COLOR.ink], side: [COLOR.ink, COLOR.cloudDark] },
    },
    shadow: 'extra12',
    trims: TRIMS,
    ledges: { grafismo: paintGraphism },
    shelter: (brush, size) => BICHOS_PINTURA.paintDen(brush, size),
    obstacles: {
      small: ['pinturaEspinhos', 'pinturaCabecaDeFrade'], large: ['pinturaMandacaru', 'pinturaMatacoes'],
      mound: [{ sprite: 'pinturaBolas', breakable: true }],
    },
    chase: (frame, sight) => ESQUECIMENTO_PINTURA.chase(frame, sight),
    farChase: (frame, sight) => ESQUECIMENTO_PINTURA.farChase(frame, sight), farReach: 270,
    behind: undefined, air: (frame, stage) => ESQUECIMENTO_PINTURA.air(frame, stage),
    paintNext: () => ESQUECIMENTO_PINTURA.paintNext(),
  });
})();
