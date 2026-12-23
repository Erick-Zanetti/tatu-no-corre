/* =====================================================================================================
   BIOMA DO VULCÃO, quarta parte: o boitatá, os bichos, os filhotes, os obstáculos e o abrigo
   ===================================================================================================== */

const BICHOS_VULCAO = (() => {
  const { swing, noise, glow } = COISAS_VULCAO, { softDisc } = FUNDO_VULCAO, { paintColumn, splitColumns } = TERRA_VULCAO;

  // --- O boitatá -------------------------------------------------------------------------------------------
  // Cobra de fogo azul enrolada em volta do ovo. Pela lenda, o corpo dela é cheio dos olhos que comeu: eles se abrem um a um
  // conforme ela vai acordando
  const NEST = { width: 132, height: 84, middle: 66 };
  const COILS = [{ y: 11, wide: 46, tall: 8, thick: 7.4 }, { y: 24, wide: 36, tall: 7, thick: 6.6 },
    { y: 35, wide: 24, tall: 5, thick: 5.8 }];
  // de fora para dentro: cor, engrossa quanto, sobe quanto
  const HUES = [['ink', 1.4, 0], ['extra6', 0, 0], ['extra5', -1.6, 1], ['extra4', -4, 2.4]];

  const paintRing = (brush, { y, wide, tall, thick }, foot, isFront) => {
    for (const [name, grow, up] of HUES) for (let step = 0; step <= 64; step++) {
      const angle = (step / 64) * Math.PI + (isFront ? 0 : Math.PI), x = NEST.middle + Math.cos(angle) * wide,
        row = foot - y + Math.sin(angle) * tall;
      if (thick + grow < 0.8 || (name === 'extra4' && step % 6 > 3)) continue; // a luz falha de escama em escama
      brush.oval(x, row - up, thick + grow, (thick + grow) * 0.86, COLOR[name]);
    }
  };
  // Cabeça, virada para a direita. "gape" abre a boca
  const paintSerpentHead = (brush, x, y, gape) => {
    for (const [name, grow] of [['ink', 1.4], ['extra6', 0], ['extra5', -2]]) {
      brush.oval(x, y - (grow < 0 ? 1.5 : 0), 13 + grow, 8 + grow, COLOR[name]);
      brush.oval(x + 11, y + 2 - gape * 0.4, 9 + grow, 5.2 + grow, COLOR[name]);
      if (gape) brush.oval(x + 9, y + 5 + gape * 0.7, 8 + grow, 3.4 + grow, COLOR[name]);
    }
    if (gape) {
      brush.oval(x + 13, y + 3 + gape * 0.3, 7, gape * 0.5, COLOR.mouth);
      brush.put(x + 17, y + 3, COLOR.white);
      brush.put(x + 17, y + 4, COLOR.white);
      brush.put(x + 13, y + 4, COLOR.white);
    }
    else for (let i = 0; i < 12; i++) brush.put(x + 6 + i, y + 4 + (i > 9 ? -1 : 0), COLOR.ink);
    brush.put(x + 18, y, COLOR.ink);
    // crista de chama
    for (const [side, tall] of [[-7, 9], [-2, 12], [3, 7]]) for (let k = 0; k < tall; k++)
      brush.put(x + side - k * 0.5 + Math.sin(k * 0.8) * 0.9, y - 7 - k,
        k < tall * 0.4 ? COLOR.extra5 : k < tall * 0.75 ? COLOR.extra4 : COLOR.white);
  };
  const paintSerpent = (breath, isAwake) => (brush) => {
    const foot = brush.height - 2, coils = COILS.map((coil, i) => ({ ...coil, y: coil.y + breath * i * 0.8 }));
    coils.forEach((coil) => { paintRing(brush, coil, foot, false); paintRing(brush, coil, foot, true); });
    if (!isAwake) {
      paintSerpentHead(brush, NEST.middle + 34, foot - 23 - breath, 0);
      for (let i = 0; i < 6; i++) brush.put(NEST.middle + 33 + i, foot - 25 - breath + (i === 0 || i === 5 ? -1 : 0), COLOR.ink);
      return;
    }
    for (const [name, grow] of HUES)
      brush.limb([[NEST.middle - 14, foot - 36], [NEST.middle - 20, foot - 52], [NEST.middle - 6, foot - 64]], 13 + grow * 2, 11 + grow * 2,
        COLOR[name], COLOR[name]);
    paintSerpentHead(brush, NEST.middle + 2, foot - 65, 6);
    brush.disc(NEST.middle + 4, foot - 68, 3, COLOR.fireCore); brush.disc(NEST.middle + 5, foot - 68, 1, COLOR.ink);
  };

  // Onde ficam os olhos do corpo, na ordem em que se abrem: [volta, ângulo em graus]
  const EYES = [[0, 62], [1, 118], [0, 128], [2, 80], [1, 48], [0, 96], [1, 84], [0, 28], [2, 130], [0, 155]].map(([n, angle]) => {
    const { y, wide, tall } = COILS[n], turn = (angle / 180) * Math.PI;
    return [Math.round(Math.cos(turn) * wide), Math.round(y - Math.sin(turn) * tall)];
  });

  const drawBoitata = (frame, item, stage) => {
    const { lens, time } = stage, middle = lens.column(item.x + item.width / 2), foot = lens.row(item.height), isAwake = item.awake > 0,
      { ink, white, fireCore, fireLight, extra4, extra5, extra6 } = COLOR, breath = Math.sin(time * 1.7);
    glow(frame, stage, middle, foot - 26, 96 + breath * 5 + item.noise * 24);
    const sprite = SPRITES[isAwake ? 'vulcaoBoitata3' : breath > 0 ? 'vulcaoBoitata2' : 'vulcaoBoitata1'];
    frame.blit(sprite, middle - NEST.middle, foot + 2 - sprite.height);
    for (let n = 0; n < 15; n++) { // línguas de fogo que lambem o corpo
      const beat = time * (isAwake ? 2.2 : 0.9) + n * 0.37, age = beat % 1, ring = COILS[n % 3],
        turn = (noise(n + Math.floor(beat) * 3, 19) / 256) * Math.PI, tall = Math.round((isAwake ? 15 : 9) * Math.sin(age * Math.PI));
      const x = middle + Math.cos(turn) * ring.wide, y = foot - ring.y - Math.sin(turn) * ring.tall * 0.3 - ring.thick * 0.7;
      for (let k = 0; k < tall; k++) {
        const half = (1 - k / tall) * 2.2;
        for (let i = -Math.floor(half); i <= half; i++)
          frame.set(Math.round(x + i + swing(k * 1.4 - time * 14 + n) * k * 0.13), Math.round(y - k),
            k < tall * 0.35 ? extra4 : k < tall * 0.75 ? extra5 : extra6);
      }
    }
    const open = isAwake ? EYES.length : Math.floor(item.noise * (EYES.length + 0.9));
    EYES.forEach(([x, up], n) => {
      const left = middle + x, row = foot - up;
      if (n < open) {
        for (let j = -2; j <= 2; j++) for (let i = -2; i <= 2; i++) if (i * i + j * j < 6)
          frame.set(left + i, row + j, i * i + j * j > 3 ? ink : fireCore);
        frame.set(left + 1, row, ink);
        frame.set(left + 1, row - 1, white);
      }
      else for (let i = -2; i <= 2; i++) frame.set(left + i, row + (Math.abs(i) === 2 ? -1 : 0), ink);
    });
    if (isAwake) return;
    // um olho aberto: ela ouviu
    if (item.noise > 0.45) { frame.rect(middle + 34, foot - 28, 4, 3, fireCore); frame.rect(middle + 36, foot - 28, 1, 3, ink); return; }
    for (let n = 0; n < 3; n++) { // o ronco
      const age = (time * 0.42 + n / 3) % 1, size = 3 + Math.round(age * 3), x = Math.round(middle + 58 + age * 20 + swing(age * 20) * 2),
        y = Math.round(foot - 30 - age * 34);
      if (age > 0.05) for (let i = 0; i < size; i++) {
        const tone = age > 0.7 ? extra5 : extra4;
        frame.set(x + i, y, tone);
        frame.set(x + i, y + size - 1, tone);
        frame.set(x + size - 1 - i, y + i, tone);
      }
    }
  };

  // Fogos-fátuos: chamas azuis que vão do ninho até a boca do buraco, e somem se ele acorda. São a pista de quem passa por cima
  const WISPS = [[116, 24], [170, 36], [226, 26], [284, 44], [328, 128], [318, 194]]; // [quanto à direita, quanto acima] do ninho
  const drawWisps = (frame, item, stage) => {
    if (item.awake > 0) return;
    const { lens, time } = stage, { extra4, extra5, extra6, white } = COLOR,
      middle = lens.column(item.x + item.width / 2), foot = lens.row(item.height);
    for (let n = 0; n < WISPS.length; n++) {
      const x = Math.round(middle + WISPS[n][0] + Math.sin(time * 0.7 + n * 2) * 7),
        y = Math.round(foot - WISPS[n][1] + Math.sin(time * 1.3 + n * 1.7) * 5);
      if (x < -20 || x > frame.width + 20) continue;
      for (let k = -3; k < 13; k++) {
        const half = k < 5 ? 4.2 - Math.abs(k - 1) * 0.7 : 2.6 - (k - 5) * 0.34,
          sway = Math.round(swing(time * 9 + n * 5 + k) * Math.max(0, k) * 0.17);
        for (let i = -Math.floor(half); i <= half; i++)
          frame.set(x + i + sway, y - k,
            Math.abs(i) > half - 1 || k > 9 ? extra6 : Math.abs(i) > half - 2.2 || k > 5 ? extra5 : k < 3 ? white : extra4);
      }
      glow(frame, stage, x, y, 40);
    }
  };

  // A mãe: pousada, espia o tatu; no ar, bate asas
  const drawMother = (frame, item, stage) => {
    const { lens } = stage, sprite = item.awake ? frameAt(['vulcaoUrubu1', 'vulcaoUrubu2', 'vulcaoUrubu3', 'vulcaoUrubu2'], item.age, 9)
      : SPRITES.vulcaoUrubuPousado;
    frame.blit(item.toward < 0 ? mirrorOf(sprite) : sprite, lens.column(item.x), lens.row(item.height) + SINK - sprite.height);
    // penas que ela solta
    if (item.awake) for (let n = 0; n < 5; n++) {
      const age = item.along * 0.9 - n * 0.12, [x, y] = item.path[0];
      if (age > 0 && age < 2.4) {
        const at = lens.column(x) + swing(age * 9 + n * 5) * 7 + n * 7 - 10, row = lens.row(y + 14 - age * 34 - n * 3);
        frame.rect(at, row, 4, 1, COLOR.white);
        frame.rect(at + 1, row + 1, 2, 1, COLOR.cloudLight);
      }
    }
  };

  // --- Bichos pequenos, letra por letra ------------------------------------------------------------------------------
  const SALAMANDER = { '#': 'ink', d: 'fireDark', m: 'fire', l: 'fireLight', k: 'charDark', w: 'white' };
  const salamander = (legs) => () => sprite(SALAMANDER, [
    '................####..',
    '..............##mmll#.',
    '.###.....######kmmlw#.',
    '#mmm#####mmkkmmkmmm##.',
    '.###mmkkmmmkkmmmmm#...',
    '...###mmmmmmmmm###....',
    ...legs,
  ]);
  const VULTURE = { '#': 'ink', v: 'extra2', w: 'white', c: 'cloudLight', m: 'extra15', d: 'extra16', k: 'charDark', o: 'fire',
    y: 'fireLight', p: 'bloom' };
  const vultures = [[
    '.kk.....................kk....',
    '.kkkk.................kkkk....',
    '..kkkkk.............kkkkk.....',
    '..kkkkwww.........wwwkkk......',
    '...kkkwwwww.....wwwwwkk.......',
    '....kkwwwwwww.wwwwwwwk..###...',
    '......#wwwwwwwwwwwwww..#oop#..',
    '..###..#wwwwwwwwwwwwww#yopp#y.',
    '.#kkk###wwwwwwwwwwwwwwwkoo#y..',
    '..####cccccwwwwwwwwwcc#.##....',
    '......#####cccccccc##.........',
    '...........########...........',
    '..............................',
  ], [
    '..............................',
    '..............................',
    '..............................',
    '......wwwww.......wwwww.......',
    '...wwwwwwwwwww.wwwwwwwwww.###.',
    'kkkkkkwwwwwwwwwwwwwwwwkkk#oop#',
    'kkkkkk##wwwwwwwwwwwwww##yopp#y',
    '..##...#wwwwwwwwwwwwwwwkkoo#y.',
    '.#kkk###wwwwwwwwwwwwwwwk.##...',
    '..####cccccwwwwwwwwwcc#.......',
    '......#####cccccccc##.........',
    '...........########...........',
    '..............................',
  ], [
    '..............................',
    '..............................',
    '..............................',
    '..............................',
    '........................###...',
    '......................##oop#..',
    '..###..######wwwwww##.yopp#y..',
    '.#kkk###wwwwwwwwwwwwwwwkoo#y..',
    '..####ccwwwwwwwwwwwwwc#.##....',
    '....kkwwwwwwwcccwwwwwwk.......',
    '...kkkwwwww..##..wwwwkkk......',
    '..kkkkww...........wwkkkk.....',
    '.kkkk.................kkkk....',
  ]];

  const PERCHED = [
    '.......####.......',
    '......#oopp#......',
    '......#pp#pp#y....',
    '......#ppppoyy#...',
    '.....#vvppp##y....',
    '....#wwvvvv#......',
    '...#wwwwwwww#.....',
    '..#kwwwwwwwww#....',
    '.#kkkwwwwwwww#....',
    '.#kkkkwwwwwww#....',
    '.#kkkkkwwwwwc#....',
    '.#kkkkkkwwwc#.....',
    '#kkkkkkkccc#......',
    '#kkkk######.......',
    '#kk#..#y#y#.......',
    '.##..#yy#yy#......',
  ];
  const BAT = { '#': 'ink', k: 'charDark', m: 'char', o: 'fireLight' };
  const bats = [['##........##', '#k##....##k#', '#kmk####kmk#', '.#kmmkkmmk#.', '..##okko##..', '....#kk#....', '.....##.....'],
    ['............', '....#..#....', '..###kk###..', '.#kmokkomk#.', '#kmkkkkkkmk#', '#k##.##.##k#', '##........##']];

  // --- Filhotes ----------------------------------------------------------------------------------------------------------
  const TURTLE = { '#': 'ink', d: 'extra3', m: 'extra2', l: 'extra1', w: 'white', f: 'fireLight', o: 'fire', s: 'extra15', t: 'extra16' };
  const turtle = (feet) => () => sprite(TURTLE, [
    '......#####..........',
    '....##mmmll##........',
    '...#mmommmllw#.......',
    '..#dmoffommmll#.###..',
    '.#dmmmoommmmmm##sss#.',
    '.#dmmmmmmoommm#ssw#s#',
    '#ddmoommoffomm#ss##s#',
    '#dddmmmmmoommm#sssss#',
    '#dddddmmmddmmm#ssst#.',
    '.################tt#.',
    ...feet,
  ]);
  const HATCHLING = { '#': 'ink', d: 'extra6', m: 'extra5', l: 'extra4', w: 'white', y: 'fireCore', o: 'fireLight', r: 'bloom' };
  const babySerpent = (flame, tail) => () => sprite(HATCHLING, [
    ...flame,
    '.....#mmmmm#......',
    '....#mlllllm#.....',
    '....#lwwlwwl##....',
    '....#lw#lw#lmm#...',
    '....#ylllllylm#...',
    '....#mllrrllm#....',
    '..###dmmmmmd#.....',
    '.#mm##dllld######.',
    '#mlymm#dlld#mmylm#',
    '#dmmmlymmmmmlymmd#',
    '.#ddmmmmylymmmdd#.',
    ...tail,
  ]);
  const CHICK = { '#': 'ink', w: 'white', c: 'cloudLight', d: 'cloud', p: 'bloom', o: 'fire', y: 'fireLight', v: 'extra2', k: 'charDark' };
  const babyVulture = (wing, feet) => () => sprite(CHICK, [
    '......####......',
    '.....#yoop#.....',
    '....#yopppp#....',
    '....#ow#pw#p###.',
    '....#ow#pw#poyy#',
    '....#ppppppooy#.',
    '.....#vvvvv###..',
    '...##wwwwwwww#..',
    '..#wwwwwwwwwww#.',
    ...wing,
    '.#cwwwwwwwwwwc#.',
    '..#ccwwwwwwcc#..',
    '...##cccccc##...',
    ...feet,
  ]);

  // --- Obstáculos -----------------------------------------------------------------------------------------------------------
  const paintStub = (brush) => { // três colunas quebradas
    const tops = [7, 1, 5], columns = splitColumns(brush.random, brush.width - 2, 6, 7).slice(0, 3);
    columns.forEach((column, i) => paintColumn(brush.put, brush.random, { ...column, left: column.left + 1 }, tops[i], brush.height,
      { cap: 2 }));
    inkAround(brush);
    for (let x = 0; x < brush.width; x++) for (let k = 0; k < 2 + (noise(x >> 1, 5) & 1); k++) if (brush.get(x, brush.height - 1 - k))
      brush.put(x, brush.height - 1 - k, k ? COLOR.grass : COLOR.grassDark);
  };
  const paintShards = (brush) => { // obsidiana: lascas de vidro preto
    const foot = brush.height - 1;
    for (const [x, tall, lean] of [[5, 13, -0.28], [18, 15, 0.3], [11, 22, 0.02]]) for (let k = 0; k < tall; k++) {
      const half = Math.min(3.6, (tall - k) * 0.55), middle = x + lean * k;
      for (let i = -Math.round(half); i <= half; i++)
        brush.put(middle + i, foot - k, i > half - 1.4 ? COLOR.extra1 : i > -half * 0.2 ? COLOR.extra2 : COLOR.extra3);
      if (k % 5 === 2) brush.put(middle + 1, foot - k, COLOR.white);
    }
    inkAround(brush);
  };
  const paintNest = (brush) => { // ninho do urubu-rei: gravetos queimados e três penas
    const { width, height } = brush, middle = (width - 1) / 2;
    for (let k = 0; k < 26; k++) {
      const x = (k * 7) % width, lean = (noise(k, 71) - 128) / 40, row = height - 1 - (k % 5) - Math.round(Math.abs(x - middle) * 0.16);
      for (let i = -3; i <= 3; i++) if (Math.abs(x + i - middle) < middle)
        brush.put(x + i, row + i * lean * 0.3, k % 4 === 0 ? COLOR.logLight : k % 3 ? COLOR.log : COLOR.logDark);
    }
    for (const [x, side] of [[2, -1], [width - 4, 1], [width - 8, 1]]) for (let i = 0; i < 5; i++)
      brush.put(x + side * i * 0.4, height - 5 - i, i > 3 ? COLOR.charDark : COLOR.white);
    inkAround(brush);
  };
  const paintHornito = (brush) => { // chaminezinha de respingos de lava, que a bola quebra
    const { width, height } = brush, middle = width / 2 - 0.5;
    for (let k = 0; k < height - 1; k++) {
      const half = 4.4 + (1 - k / height) ** 1.5 * (width / 2 - 6) + swing(k * 2.2) * 1.1;
      for (let i = -Math.round(half); i <= half; i++) {
        const light = i / half + (noise(i + 20, k) - 128) / 420;
        brush.put(middle + i, height - 1 - k, light > 0.55 ? COLOR.moundLight : light > -0.35 ? COLOR.mound : COLOR.moundDark);
      }
    }
    for (let k = 0; k < 15; k++) {
      brush.put(middle + swing(k * 1.6) * 1.4, 1 + k, k < 6 ? COLOR.fireCore : COLOR.fireLight);
      brush.put(middle + 1 + swing(k * 1.6) * 1.4, 1 + k, COLOR.fire);
    }
    for (let i = -2; i <= 3; i++) brush.put(middle + i, 1, COLOR.fireLight);
    inkAround(brush);
  };

  // --- Abrigo: a porta de pedra que a chuva cobriu de musgo ------------------------------------------------------------------------
  const paintDoor = (brush, { mouth, tall }) => {
    const random = createRng(88), lintel = tall + 17;
    for (const [left, width, high, seed] of [[-84, 34, 60, 1], [50, 36, 74, 2], [-58, 26, 88, 3], [30, 24, 96, 4]]) { // colunas dos lados
      for (const column of splitColumns(createRng(seed), width, 9, 13))
        paintColumn(brush.put, random, { ...column, left: left + column.left }, -high + Math.round(column.shift * 16), 1, { cap: 3 });
    }
    for (let x = -44; x <= 44; x++) for (let k = 0; k < lintel; k++)
      brush.put(x, -k, noise(x >> 3, k >> 2) > 190 ? COLOR.rock : COLOR.rockDark);
    for (let x = -62; x <= 62; x++) for (let k = 0; k < 24; k++) { // verga: uma laje só, deitada em cima
      const sag = Math.round(Math.cos(x * 0.05) * 2), edge = Math.min(x + 62, 62 - x);
      if (k > 3 + edge * 1.4) continue;
      brush.put(x, -lintel - 22 + k + sag,
        k < 2 ? COLOR.rockLight : k > 21 || edge < 1 ? COLOR.ink : noise(x >> 2, k >> 1) > 214 ? COLOR.rockLight
        : noise(x >> 2, k >> 1) < 60 ? COLOR.rockDark : COLOR.rock);
    }
    for (let y = 0; y < tall + 14; y++) { // vão, com a luz da toca lá dentro
      const half = y < tall ? mouth : mouth - (y - tall) * 1.6;
      for (let i = -Math.round(half); i <= half; i++) {
        const glow = Math.hypot(i - 4, (y - 28) * 1.05) / 36, edge = half - Math.abs(i);
        brush.put(i, -y, edge < 2 ? COLOR.ink
          : ramp(i, y, glow * 3, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow, COLOR.burrow], 0.6));
      }
    }
    // espirais gravadas na pedra
    for (const [x, y] of [[-14, 0], [0, -4], [14, 1]]) {
      brush.disc(x, -tall - 24 + y, 5, COLOR.rockDark);
      for (let k = 0; k < 9; k++) {
        const turn = k * 0.7, far = k * 0.5;
        brush.put(x + Math.cos(turn) * far, -tall - 24 + y + Math.sin(turn) * far, COLOR.extra13);
      }
    }
    paintMoss(brush, lintel, mouth);
    for (let k = 0; k < 7; k++) brush.put(4, -tall + 2 + k, COLOR.logDark);
    brush.disc(4, -tall + 13, 4, COLOR.lampGlow); brush.disc(4, -tall + 13, 2, COLOR.lampCore);
  };
  // Musgo que escorre da laje, samambaias no pé e um fio de chuva na beirada
  const paintMoss = (brush, lintel, mouth) => {
    const greens = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];
    for (let x = -64; x <= 64; x++) {
      const drape = 3 + (noise(x >> 1, 7) & 7) + (Math.abs(x) > 44 ? 5 : 0);
      for (let k = 0; k < drape; k++)
        brush.put(x, -lintel - 23 + Math.round(Math.cos(x * 0.05) * 2) + k, greens[k < 2 ? 0 : k < drape - 2 ? 1 : 2]);
    }
    for (const x of [-79, -66, -49, 44, 60, 77]) for (let k = 0; k < 8; k++) {
      const side = k - 3.5, tall = 15 + brush.randomInt(10);
      brush.limb([[x + side * 0.6, 0], [x + side * 2.2, -tall * 0.7], [x + side * 4, -tall + Math.abs(side) * 2.4]], 1, 1,
        k % 2 ? COLOR.leafLight : COLOR.leaf);
    }
    // cipós
    for (const [x, drop] of [[-mouth - 6, 38], [mouth + 9, 52], [-mouth + 12, 14]])
      brush.limb([[x, -lintel + 1], [x - 1, -lintel + drop * 0.5], [x + 1, -lintel + drop]], 2, 1, COLOR.leafLight, COLOR.leaf);
    for (const [x, y] of [[-72, -20], [52, -30], [66, -13], [-46, -9]]) {
      brush.disc(x, y, 1.6, COLOR.bloom);
      brush.put(x, y, COLOR.bloomCore);
    }
  };

  addSprites({
    vulcaoBoitata1: drawing(NEST.width, NEST.height, paintSerpent(0, false), 3),
    vulcaoBoitata2: drawing(NEST.width, NEST.height, paintSerpent(1, false), 3),
    vulcaoBoitata3: drawing(NEST.width, NEST.height, paintSerpent(1, true), 3),
    vulcaoSalamandra1: salamander(['..#mm#......#mm#......', '..###........###......']),
    vulcaoSalamandra2: salamander(['....#mm#..#mm#........', '....###....###........']),
    vulcaoUrubu1: () => sprite(VULTURE, vultures[0]), vulcaoUrubu2: () => sprite(VULTURE, vultures[1]),
    vulcaoUrubu3: () => sprite(VULTURE, vultures[2]), vulcaoUrubuPousado: () => sprite(VULTURE, PERCHED),
    vulcaoMorcego1: () => sprite(BAT, bats[0]), vulcaoMorcego2: () => sprite(BAT, bats[1]),
    vulcaoPena: () => sprite(VULTURE, ['......ww', '...wwwc.', '.wwwcc..', 'wwcc....', 'k.......']),
    vulcaoFilhoteA1: turtle(['..#tss#...#tss###....', '..#####...#####......']),
    vulcaoFilhoteA2: turtle(['...#tss#.#tss####....', '...#####.#####.......']),
    vulcaoFilhoteB1: babySerpent(['.......l..........', '......lml.l.......', '.......mml........'], ['..##############..']),
    vulcaoFilhoteB2: babySerpent(['.........l........', '......l.lm........', '.......mmll.......'], ['..##############..']),
    vulcaoFilhoteC1: babyVulture(['.#dwwwwwwwwwwd#.', '.#ddwwwwwwwwdd#.'], ['....#y#..#y#....', '...#yy#.#yy#....']),
    vulcaoFilhoteC2: babyVulture(['##dwwwwwwwwwwd##', '#kddwwwwwwwwddk#'], ['....#y#..#y#....', '....#yy#.#yy#...']),
    vulcaoToco: drawing(22, 20, paintStub, 6), vulcaoVidro: drawing(25, 25, paintShards, 2),
    vulcaoHornito: drawing(28, 31, paintHornito, 4), vulcaoNinho: drawing(26, 13, paintNest, 5),
  });

  return {
    skins: { 'vulcao-boitata': (...all) => { drawWisps(...all); drawBoitata(...all); }, 'vulcao-mae': drawMother }, shelter: paintDoor,
    obstacles: { small: ['vulcaoToco', 'vulcaoVidro'], large: ['vulcaoToco'], mound: [{ sprite: 'vulcaoHornito', breakable: true }] },
    hatch: {
      turtle: ['vulcaoFilhoteA1', 'vulcaoFilhoteA2'],
      serpent: ['vulcaoFilhoteB1', 'vulcaoFilhoteB2'],
      vulture: ['vulcaoFilhoteC1', 'vulcaoFilhoteC2'],
    },
  };
})();
