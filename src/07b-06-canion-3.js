/* =====================================================================================================
   BICHOS E PLANTAS DO CÂNION: os desenhos e o jeito de cada um se mexer
   Andorinhões-de-coleira (que dormem atrás das cachoeiras), casal de araras, lontra, borboletas na areia molhada, peixes, tartaruga e
   garça; os três filhotes; e o que cresce ali: canela-de-ema, samambaiaçu, palmeira e trepadeira. A ficha (08c-06) junta esta tabela à
   das engenhocas.
   ===================================================================================================== */

const BICHOS_CANION = (() => {
  const { abs, ceil, cos, floor, hypot, max, min, PI, round, sign, sin, sqrt } = Math;
  // --- Desenhos em letras ------------------------------------------------------------------------------------
  const SWIFT = { k: 'birdDark', m: 'tamanduaDark', l: 'tamandua', w: 'white', '#': 'ink', o: 'canaryHead', u: 'mouth', s: 'wormDark' };
  const OTTER = { '#': 'ink', d: 'capyDark', m: 'capy', l: 'capyLight', c: 'birdCream', w: 'white' };
  const TURTLE = {
    '#': 'ink', d: 'hatLeatherDark', m: 'hatLeather', l: 'hatLeatherLight', y: 'ticoLight', g: 'sprout', G: 'sproutLight', w: 'white',
    u: 'mouth',
  };
  const CHICK = {
    '#': 'ink', R: 'hatRedDark', r: 'hatRed', L: 'hatRedLight', w: 'white', b: 'finchBeak', B: 'birdDark', g: 'leaf', a: 'hatWool',
    A: 'hatWoolLight', s: 'wormDark',
  };
  const FISH = { '#': 'ink', o: 'canaryHead', d: 'canaryDark', m: 'canary', l: 'canaryLight', w: 'white' };
  const HERON = { '#': 'ink', w: 'white', c: 'cloudDark', b: 'canaryDark', y: 'canary' };
  const YELLOW = { y: 'canaryDark', Y: 'canary', L: 'canaryLight', k: 'ink' };

  const flight = [
    [
      '...k..........k.....',
      '...kk........kk.....',
      '....kk......kkm.....',
      '....kkk....kkm......',
      '.....kkk..kkm.......',
      '.....kkkmmkkm.......',
      '.kkkkkmmmmmmwwkk....',
      'kk..kkmmmmmwwkkkb...'.replace('b', 'k'),
      '.k....kllllwwkk.....',
      '........lll.........',
      '....................',
      '....................',
    ], [
      '....................',
      '....................',
      'kkk.................',
      '..kkkk..............',
      '....kkkkk...........',
      '......kkkkmm........',
      '.kkk..kmmmmmwwkk....',
      'kk.kkkmmmmmwwkkkk...',
      '.k....kllllwwkk.....',
      '........lll.........',
      '....................',
      '....................',
    ], [
      '....................',
      '....................',
      '....................',
      '....................',
      '....................',
      '........mmm.........',
      '.kkkkkmmmmmmwwkk....',
      'kk.kkkmmmmmwwkkkk...',
      '.k..kkkklllkkwkk....',
      '...kkkm....kkm......',
      '..kkm.......kkm.....',
      '.kk..........km.....',
    ],
  ];

  const swim = (tail) => [
    '..........................#####...',
    '.........................#mmll##..',
    '...........#######......#mmmm#w##.',
    '......#####mmmllmm###..#mmmmm##mm#',
    '...###mmmmmmlllllmmmm##mmmmmmcccc#',
    ...tail,
    '....##dddddddmmmmmmmmmmmmmcc##....',
    '......###ddddddddddddddd###.......',
    '.........#dd##.....##dd#..........',
    '..........##.........##...........',
  ];

  const stand = (turned) => [
    '....#####......', '...#mmmll##....',
    ...(turned ? ['..#mm#wmml#....', '.##m##mmmd#....', '.#cmmmmmdd#....'] : ['..#dmmm#wm#....', '..#dmmm##m##...', '..#ddmmmmmc#...']),
    '..##dmmccc#....', '...#dmmcc#.....', '...#dmmccl#....', '..#ddmmccm#....', '..#dmmmccmm#...', '.#ddmmcccmml#..', '.#dmmmcccm#m#..',
    '.#dmmmcccmm#...',
    '#ddmmmcccmm#...', '#dmmmmcccmm#...', '#dmmmmcccmm#...', '#dmmmmccmmm#...', '#ddmmmmmmm#....', '##ddmmmmmm##...', '#d#dmm##mmm#...',
    '#dd#ddm##ddm##.', '.#ddddddd#dddd#', '..#############',
  ];

  const turtle = (step) => [
    '.......#######..........',
    '.....##mlldmll##........',
    '....#mlldmlldmlm#..###..',
    '...#mdmllddmlldmd##GGG#.',
    '..#dmldmmdldmmdldd#gG#w##',
    '..#dddddddddddddd#gg##g#',
    '.###yyyyyyyyyyyy#ggggg#.',
    '#gg#############ggg##...',
    ...(step ? ['.#gg##......#gg#........', '..#g#........#g#........', '...#..........#.........'] : [
      '..#gg#.....#gg#.........', '.#g##.......#gg#........', '..#..........##.........',
    ]),
  ].map((row) => row.slice(0, 24).padEnd(24, '.'));

  const heron = (reach) => {
    const head = ['....####.......', '...#wwww##.....', '..#www#wwbb....', '..#wwwwwybbbbb.', '...#www###.....'];
    const neck = ['...#ww#........', '...#ww#........', '..#ww#.........', '..#ww#.........', '..#www#........', '...#www#.......'];
    const body = [
      '.###wwwww#.....', '#wwwwwwwww#....', '#cwwwwwwwww#...', '#ccwwwwwwww#...', '.#ccwwwwww#....', '..#cccwww#.....', '...##ccc#......',
      '.....###.......',
    ];
    const legs = ['.....#.#.......', '.....#.#.......', '.....#.#.......', '.....#.#.......', '.....#.#.......', '....##.##......'];
    return reach ? ['...............', ...head, ...neck.slice(1), ...body, ...legs] : [...head, ...neck, ...body, ...legs];
  };

  const butterfly = [
    ['.yy...yy.', 'yYYy.yYYy', 'yYLYkYLYy', '.yYYkYYy.', '..yYkYy..', '.yYYkYYy.', '..yy.yy..'],
    ['.........', '..yy.yy..', '..yYkYy..', '..yYkYy..', '..yYkYy..', '..yYkYy..', '...y.y...'],
    ['.........', '....yyy..', '...yYYy..', '..yYLYk..', '..yYYYk..', '...yYk...', '....yk...'],
  ];

  const fish = (bent) => [
    bent ? '.#...####.....' : '#....####.....', bent ? '#o###mlll##...' : 'o#.##mlll##...', '#oo#mmmlllw##.', '.#oommmmll##m#',
    '#oo#ddmmmmmm#.', bent ? '#o###dddm##...' : 'o#.##dddm##...', bent ? '.#...####.....' : '#....####.....',
  ].map((row) => row.replace('o#.', 'o#.'));

  // Filhotes: a ararinha bate a asa, a tartaruguinha estica o pescoço e o andorinhão abre o bico
  const macawChick = (flap) => [
    '.....######......', '...##rrrrLL##....', '..#rrrrrrrLLL#...', '..#rrrrwwwwLL#...', '.#rrrrww#wwwb##..', '.#rrrrww#wwbbb#..',
    '.#RrrrwwwwwbBb#..', '.#RrrrrwwwwBB#...', '..#RrrrrrrrB#....',
    ...(flap ? ['.#######rrrL#....', '#AaagggrrrrL#....', '#aaaaggrrrrr#....', '.##aaarrrrr#.....'] : [
      '..#RrgggrrrL#....', '..#Raaggrrrr#....', '..#RAaagrrrr#....', '..#RraarrrR#.....',
    ]),
    '..#RR#RRRR#......', '...#.#s##s#......', '.....#####.......',
  ];
  const babyTurtle = (reach) => [
    ...(reach ? ['.............####...', '....#####...#GGG#...', '..##mlldm##.#G#w#...', '.#mlldmlldm##g##g#..'] : [
      '....................', '....#####....####...', '..##mlldm##.#GGG#...', '.#mlldmlldm##G#w#...',
    ]),
    reach ? '.#dmmdldmmd#gggg#...' : '.#dmmdldmmd#gg##g#..', reach ? '#dmldmlldmdd#gg#....' : '#dmldmlldmdd#gggg#..',
    reach ? '#dddddddddd#ggg#....' : '#dddddddddd#gguu#...',
    reach ? '.#yyyyyyyyy#gg#.....' : '.#yyyyyyyyy#gg##....', '#gg#########gg#.....', '#gg#......#gg#......', '.##........##.......',
  ];
  const swiftChick = (open) => [
    '....#####.......', '..##kkkmm##.....', '.#kkkkkmmmm#....',
    ...(open ? ['.#kkkw#mmmo##...', '.#kkk##mmoooo#..', '.#kkkkkmmouu#...', '.#kwwwwmmoooo#..'] : [
      '.#kkkw#mmmm##...', '.#kkk##mmmooo#..', '.#kkkkkmmmoo#...', '.#kwwwwwmm##....',
    ]),
    '#kwwwwwwwwm#....', '#kkmmmwwwwm#....', '#kkkmmmmmmm#....', '##kkkmmmmmm#....', '.##kkkmmmm#.....', '#k##kkkmm#......',
    '.##.#s##s#......', '....######......',
  ];

  const pair = (name, legend, frames) => Object.fromEntries(frames.map((rows, i) => [`${name}${i + 1}`, () => sprite(legend, rows)]));

  // --- Desenhos por código ---------------------------------------------------------------------------------------
  const LEAVES = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark];

  // Pinta e depois cerca de contorno tudo o que foi pintado
  const inked = (width, height, paint, seed) => () => {
    const inner = drawing(width, height, paint, seed)(), raster = new Raster(width, height), near = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      raster.set(x, y, inner.get(x, y) || (near.some(([dx, dy]) => inner.get(x + dx, y + dy)) ? COLOR.ink : 0));
    }
    return raster;
  };

  // Asa de arara, larga: cada pena sai de um ponto do ombro e vai até a ponta da asa. Vermelha perto do corpo, verde no meio, azul no fim
  const macawWing = (brush, x, y, lift, isFar) => {
    const inks = isFar ? [COLOR.hatRedDark, COLOR.leafDark, COLOR.hatWoolDark] : [COLOR.hatRed, COLOR.leaf, COLOR.hatWool],
      flat = 1 - abs(lift);
    for (let share = 0; share <= 1; share += 0.03) {
      const root = [x + 3 - share * 10, y + share * 1.5],
        tip = [lerp(x - 6 - flat * 7, x - 15, share), lerp(y - lift * 16, y - lift * 5 + 2, share ** 1.4)],
        reach = hypot(tip[0] - root[0], tip[1] - root[1]);
      for (let k = 0; k <= reach; k += 0.6) {
        const t = k / reach, feather = floor(share * 8) % 2, tone = t < 0.4 ? inks[0] : t < 0.56 ? inks[1] : inks[2];
        brush.put(
          lerp(root[0], tip[0], t), lerp(root[1], tip[1], t),
          !isFar && t > 0.62 && feather ? COLOR.hatWoolLight : !isFar && t < 0.4 && share < 0.12 ? COLOR.hatRedLight : tone
        );
      }
    }
  };
  const paintMacaw = (lift) => (brush) => {
    macawWing(brush, 25, 16, lift * 0.8, true);
    // cauda comprida
    for (const [shift, color] of [[0, COLOR.hatRed], [1, COLOR.hatRedDark], [2, COLOR.hatWool]]) {
      brush.limb([[17, 18 + shift], [2, 22 + shift]], 1, 1, color, color);
    }
    brush.oval(
      21, 18, 8, 4.4,
      (distance, across, down) => (down > 0.45 ? COLOR.hatRedDark : down < -0.3 && across > -0.2 ? COLOR.hatRedLight : COLOR.hatRed)
    );
    brush.oval(
      29, 15, 4.6, 4.2,
      (distance, across, down) => (across > 0 && down > -0.5 ? COLOR.white : down < -0.5 ? COLOR.hatRedLight : COLOR.hatRed)
    );
    brush.put(31, 14, COLOR.ink); brush.put(32, 17, COLOR.hatRed);
    for (const [i, j] of [[34, 14], [35, 14], [34, 15], [35, 15], [36, 15], [35, 16]]) brush.put(i, j, COLOR.finchBeak);
    for (const [i, j] of [[36, 16], [34, 17], [36, 17]]) brush.put(i, j, COLOR.birdDark);
    macawWing(brush, 24, 16, lift, false);
  };
  // Pousada, com a cauda pendurada; "bow" abaixa a cabeça para a companheira
  const paintPerched = (bow) => (brush) => {
    for (const [i, color] of [[0, COLOR.hatRedDark], [1, COLOR.hatRed], [2, COLOR.hatWool]]) {
      brush.limb([[7 + i, 24], [4 + i, 39]], 1, 1, color, color);
    }
    brush.oval(
      10, 18, 5.4, 9,
      (distance, across, down) => (across < -0.3 ? COLOR.hatRedDark : across > 0.35 && down < 0.2 ? COLOR.hatRedLight : COLOR.hatRed)
    );
    for (let k = 0; k < 15; k++) for (let i = 0; i < 4 - abs(k - 6) * 0.3; i++) {
      brush.put(6 + i - k * 0.12, 14 + k, k < 5 ? COLOR.hatRed : k < 8 ? COLOR.leaf : i === 3 ? COLOR.hatWoolLight : COLOR.hatWool);
    }
    const x = 12 + bow, y = 7 + bow * 2;
    brush.oval(
      x, y, 4.8, 4.6, (distance, across, down) => (across > 0 && down > -0.4 ? COLOR.white : down < -0.4 ? COLOR.hatRedLight : COLOR.hatRed)
    );
    brush.put(x + 2, y - 1, COLOR.ink);
    for (const [i, j] of [[5, -1], [5, 0], [6, 0], [6, 1]]) brush.put(x + i, y + j, COLOR.finchBeak);
    for (const [i, j] of [[6, 2], [5, 2], [4, 2]]) brush.put(x + i, y + j, COLOR.birdDark);
    brush.put(9, 27, COLOR.tamandua); brush.put(12, 27, COLOR.tamandua);
  };

  // Traíra: peixe roliço e malhado, de boca rasgada cheia de dentes, que ronda no meio da água. "bend" balança o rabo
  const paintTraira = (bend) => (brush) => {
    const spine = (x) => 11 + sin(x * 0.16 + bend) * (1 - x / 44) * 2.6;
    for (let k = -5; k <= 5; k++) for (let i = 0; i < 7 - abs(abs(k) - 3); i++) { // rabo em leque
      brush.put(1 + i + (abs(k) > 3 ? 0 : 1), spine(3) + k * (1.1 - i * 0.09), i % 2 ? COLOR.tamanduaDark : COLOR.tamandua);
    }
    for (let i = 0; i < 9; i++) for (let k = 0; k < 5 - abs(i - 3); k++) { // nadadeiras das costas e da barriga
      brush.put(19 + i, spine(19 + i) - 5 - k, k % 2 ? COLOR.tamandua : COLOR.tamanduaDark);
      if (i < 6) brush.put(14 + i, spine(14 + i) + 4 + k * 0.7, COLOR.fungus);
    }
    for (let x = 6; x < 38; x++) {
      const half = 1.8 + sin(min(1, (x - 4) / 27) * PI * 0.56) * 4.2 - max(0, x - 33) * 0.6;
      for (let k = -round(half); k <= half; k++) {
        const down = k / half, isBlotch = sin(x * 0.75 + k * 0.5) > 0.5;
        const tone = down > 0.45 ? COLOR.birdCream : down < -0.5 ? COLOR.birdDark : isBlotch ? COLOR.tamanduaDark : COLOR.tamandua;
        brush.put(x, spine(x) + k, down > 0.2 && down <= 0.45 ? COLOR.tamanduaLight : tone);
      }
    }
    for (let i = 0; i < 9; i++) { // a boca aberta, com os dentes de cima e de baixo
      brush.put(30 + i, 12 + i * 0.1, COLOR.mouth); brush.put(31 + i, 13 + i * 0.12, i % 2 ? COLOR.white : COLOR.mouth);
      brush.put(30 + i, 14 + i * 0.1, COLOR.birdCream); if (i % 2) brush.put(30 + i, 12, COLOR.white);
    }
    brush.disc(31, 8.5, 1.6, COLOR.canaryLight); brush.put(32, 8, COLOR.ink); brush.put(32, 9, COLOR.ink);
  };

  // Arraia-de-fogo vista de cima e de lado: um disco com anéis alaranjados, que ondula rente à areia. "wave" move a beirada
  const paintRay = (wave) => (brush) => {
    for (let k = 0; k < 15; k++) { // o rabo, com o ferrão claro
      const y = 12 + sin(k * 0.24 + wave) * 1.8, tone = k > 7 && k < 11 ? COLOR.white : COLOR.hatLeatherDark;
      brush.put(14 - k, y, tone); if (k < 5) brush.put(14 - k, y + 1, tone);
    }
    for (let i = -17; i <= 17; i++) for (let j = -8; j <= 9; j++) {
      const angle = Math.atan2(j, i), far = hypot(i / 16, j / 7.4) / (1 + 0.1 * sin(angle * 4 + wave)), lit = i / 16 - j / 9;
      if (far > 1) continue;
      const isRim = far > 0.84;
      brush.put(29 + i, 11 + j, isRim && j > 1 ? COLOR.birdCream : isRim || lit > 0.55 ? COLOR.hatLeatherLight : COLOR.hatLeather);
    }
    for (const [x, y] of [[18, 11], [22, 7], [23, 14], [28, 10], [30, 15], [31, 6]]) { // os anéis
      for (const [i, j] of [[-1, 0], [1, 0], [0, -1], [0, 1], [2, 0], [-1, 1], [1, 1]]) brush.put(x + i, y + j, COLOR.fungus);
      brush.put(x, y, COLOR.hatLeatherDark); brush.put(x + 1, y, COLOR.hatLeatherDark);
    }
    for (const [x, y] of [[37, 7], [39, 12]]) { // os olhos, saltados
      brush.disc(x, y, 1.7, COLOR.hatLeatherDark); brush.put(x, y - 1, COLOR.canaryLight); brush.put(x + 1, y - 1, COLOR.canaryLight);
      brush.put(x + 1, y, COLOR.ink);
    }
  };

  // Canela-de-ema: o tronco peludo dos campos de pedra, com tufos de folhas em ponta e flores roxas
  const paintVellozia = (brush) => {
    const { width, height } = brush, foot = height - 1, tips = [[10, 22], [width * 0.45, 9], [width - 12, 18]];
    for (const [x, y] of tips) {
      brush.limb([[width / 2, foot], [width / 2 + (x - width / 2) * 0.35, foot - 13], [x, y + 6]], 6, 4, COLOR.logLight, COLOR.log);
      for (let k = 0; k < 22; k++) brush.put(lerp(width / 2, x, k / 26) + brush.jitter(5), lerp(foot, y + 8, k / 22), COLOR.logDark);
    }
    for (const [x, y] of tips) for (let angle = -1.5; angle <= 1.51; angle += 0.3) {
      const reach = 9 + brush.randomInt(4);
      for (let k = 0; k < reach; k++) {
        brush.put(
          x + sin(angle) * k, y + 5 - cos(angle) * k * 0.95 + (k / reach) ** 2 * abs(angle) * 3,
          k > reach * 0.6 ? LEAVES[0] : angle < -0.4 ? LEAVES[2] : LEAVES[1]
        );
      }
    }
    for (const [x, y] of [tips[0], tips[1]]) {
      brush.disc(x + 1, y - 6, 2.4, COLOR.hatPetal);
      for (const [i, j] of [[-3, 1], [4, 0], [1, -4], [0, 3]]) brush.put(x + 1 + i, y - 6 + j, COLOR.hatPetal);
      brush.disc(x + 1, y - 6, 0.8, COLOR.canary);
    }
  };

  // Samambaiaçu: tronco escuro e felpudo, com folhas enormes em arco
  const paintTreeFern = (brush) => {
    const { width, height } = brush, x = width / 2, top = 32;
    for (let y = top; y < height; y++) for (let i = -3; i <= 3; i++) {
      brush.put(x + i + sin(y * 0.05) * 3, y, i > 1 ? COLOR.log : (y + i * 3) % 7 < 2 ? COLOR.log : COLOR.logDark);
    }
    for (const n of [1, 3, 5, 7, 0, 8, 2, 6]) {
      const angle = PI * (1.02 - n * 0.13), reach = 47 - abs(n - 4) * 1.5, isBack = n % 2 === 1;
      for (let k = 0; k < reach; k++) {
        const t = k / reach, px = x + 3 + cos(angle) * k * 1.08, py = top - sin(angle) * k * 0.72 + t * t * 27,
          leaf = sin(min(1, t * 1.05 + 0.1) * PI) * 8;
        if (k % 3) for (let i = 0; i < leaf; i++) {
          brush.put(
            px + cos(angle) * i * 0.35, py + i, isBack ? LEAVES[2] : i < 1 ? LEAVES[0] : i < leaf * 0.6 ? LEAVES[1] : LEAVES[2]
          );
        }
        brush.put(px, py - 1, isBack ? LEAVES[2] : LEAVES[0]);
      }
    }
  };

  // Palmeira do remanso: tronco fino e curvo, com cachos
  const paintSlimPalm = (brush) => {
    const { width, height } = brush, crown = [width / 2 + 8, 34];
    const trunkAt = (y) => crown[0] - ((y - crown[1]) / (height - crown[1])) ** 1.6 * 16;
    for (let y = crown[1]; y < height; y++) for (let i = -2; i <= 2; i++) {
      brush.put(trunkAt(y) + i, y, i > 0 ? COLOR.buritiTrunkLight : y % 7 < 2 ? COLOR.buritiTrunkDark : COLOR.buritiTrunk);
    }
    for (let n = 0; n < 11; n++) {
      const angle = (n / 10) * PI * 1.3 - 0.47, reach = 34 + brush.randomInt(8), isBack = n % 3 === 1;
      for (let k = 0; k < reach; k++) {
        const t = k / reach, px = crown[0] + cos(angle) * k, py = crown[1] - sin(angle) * k * 0.85 + t * t * 22,
          leaf = 5 * sin(min(1, t + 0.12) * PI);
        for (let i = 0; i < leaf; i++) {
          brush.put(
            px - sign(cos(angle)) * i * 0.3, py + i,
            isBack ? COLOR.buritiDark : i < 1 ? COLOR.buritiLight : i < 3 ? COLOR.buritiLeaf : COLOR.buritiDark
          );
        }
      }
    }
    for (let i = 0; i < 16; i++) {
      brush.disc(
        crown[0] - 5 + brush.jitter(9), crown[1] + 6 + brush.randomInt(9), 1.3, i % 3 ? COLOR.buritiFruit : COLOR.buritiFruitLight
      );
    }
  };

  // Trepadeira que cobre o paredão que dá para escalar
  const paintCreeper = (brush) => {
    for (let n = 0; n < 7; n++) {
      const x = 4 + n * 3.6, long = brush.height * (0.55 + brush.random() * 0.45);
      for (let y = 0; y < long; y++) {
        const px = x + sin(y * 0.09 + n) * 2.4;
        brush.put(px, y, LEAVES[2]);
        if (y % 5 === n % 5) {
          const side = y % 2 ? 1 : -1; brush.put(px + side, y, LEAVES[1]); brush.put(px + side * 2, y - 1, LEAVES[0]);
          brush.put(px + side * 2, y, LEAVES[1]); brush.put(px + side, y + 1, LEAVES[1]);
        }
      }
    }
    for (let i = 0; i < 6; i++) {
      const x = 5 + brush.randomInt(22), y = 8 + brush.randomInt(brush.height - 40); brush.disc(x, y, 1.4, COLOR.bloom);
      brush.put(x, y, COLOR.white);
    }
  };

  // Marcas de bicho antigo na pedra, em baixo-relevo: a sombra de um lado e a luz do outro
  const carve = (brush, x, y) => { brush.put(x + 1, y + 1, COLOR.extra2); brush.put(x, y, COLOR.extra6); };
  const paintShell = (brush) => {
    for (let a = 0; a < 21; a += 0.05) {
      const reach = 1.4 + a * 0.6; carve(brush, 15 + cos(a) * reach, 15 + sin(a) * reach);
      if (round(a * 20) % 9 === 0 && a > 6) for (let k = 0; k < 3; k++) {
        carve(brush, 15 + cos(a) * (reach - k), 15 + sin(a) * (reach - k));
      }
    }
  };
  const paintBones = (brush) => {
    for (let x = 12; x < 44; x++) carve(brush, x, 11 + sin(x * 0.12));
    for (let x = 15; x < 40; x += 3) for (let k = 1; k < 7 - abs(x - 24) * 0.25; k++) {
      carve(brush, x - k * 0.5, 11 - k); carve(brush, x - k * 0.5, 12 + k);
    }
    for (let a = 0; a < 6.3; a += 0.12) carve(brush, 7 + cos(a) * 5.5, 11 + sin(a) * 4.5);
    carve(brush, 6, 9); for (let k = 0; k < 7; k++) { carve(brush, 44 + k * 0.8, 11 - k); carve(brush, 44 + k * 0.8, 12 + k); }
  };
  const paintFrond = (brush) => {
    for (let y = 2; y < 44; y++) {
      const x = 13 + sin(y * 0.07) * 4; carve(brush, x, y);
      if (y % 4 === 0) for (let k = 1; k < 11 - abs(y - 30) * 0.24; k++) {
        carve(brush, x + k, y - k * 0.6); carve(brush, x - k, y - k * 0.6);
      }
    }
  };

  // Ninho de barro e musgo colado na pedra
  const paintNest = (brush) => {
    brush.oval(11, 7, 10, 7, (distance, across, down) => (down < -0.1 ? 0 : across * 0.6 - down > -0.35 ? COLOR.mound : COLOR.moundDark));
    for (let x = 1; x < 22; x++) { brush.put(x, 6 + (x % 3 === 0 ? 1 : 0), COLOR.grass); brush.put(x, 5, x % 2 ? COLOR.grassLight : 0); }
    for (let i = 0; i < 7; i++) brush.put(4 + i * 2 + brush.randomInt(2), 9 + brush.randomInt(4), COLOR.moundLight);
  };

  addSprites({
    ...pair('canionAndorinha', SWIFT, flight),
    ...pair('canionLontraNada', OTTER, [swim(['##dddddmmmmmmmmmmmmmmmmmmmmmccc##.']), swim(['###ddddmmmmmmmmmmmmmmmmmmmmmccc##.'])]),
    ...pair('canionLontra', OTTER, [stand(false), stand(false), stand(false), stand(true)]),
    ...pair('canionTartaruga', TURTLE, [turtle(false), turtle(true)]), ...pair('canionGarca', HERON, [heron(false), heron(true)]),
    ...pair('canionBorboleta', YELLOW, butterfly), ...pair('canionPeixe', FISH, [fish(false), fish(true)]),
    ...pair('canionArarinha', CHICK, [macawChick(false), macawChick(true)]),
    ...pair('canionTartaruguinha', TURTLE, [babyTurtle(false), babyTurtle(true)]),
    ...pair('canionAndorinhinha', SWIFT, [swiftChick(false), swiftChick(true)]),
    canionArara1: inked(40, 36, paintMacaw(1)), canionArara2: inked(40, 36, paintMacaw(0.35)),
    canionArara3: inked(40, 36, paintMacaw(-0.7)), canionArara4: inked(40, 36, paintMacaw(0.1)),
    canionPousada1: inked(24, 42, paintPerched(0)), canionPousada2: inked(24, 42, paintPerched(1)),
    ...Object.fromEntries([0, 1.6, 3.1, 4.7].map((turn, i) => [`canionArraia${i + 1}`, inked(48, 23, paintRay(turn))])),
    ...Object.fromEntries([0, 1.6, 3.1, 4.7].map((turn, i) => [`canionTraira${i + 1}`, inked(42, 21, paintTraira(turn))])),
    canionCanela: drawing(48, 46, paintVellozia, 4), canionCanelaB: drawing(40, 36, paintVellozia, 9),
    canionSamambaiacu: drawing(112, 92, paintTreeFern, 6), canionPalmeira: drawing(96, 150, paintSlimPalm, 3),
    canionTrepadeira: drawing(32, 118, paintCreeper, 14), canionConcha: drawing(32, 32, paintShell),
    canionEspinha: drawing(54, 24, paintBones), canionFolhaPedra: drawing(30, 46, paintFrond), canionNinho: drawing(23, 16, paintNest, 2),
  });

  // --- Jeito de cada um ----------------------------------------------------------------------------------------------
  const DRAWN = (() => { const random = createRng(909); return Float32Array.from({ length: 512 }, () => random()); })();
  const rnd = (n, k = 0) => DRAWN[(n * 7 + k * 101) & 511];
  const facing = (name, isLeft) => (isLeft ? mirrorOf(SPRITES[name]) : SPRITES[name]);
  const put = (frame, sprite, column, row) => frame.blit(sprite, column - sprite.width / 2, row - sprite.height / 2);

  // Curva macia e fechada por vários pontos: "t" de 0 a 1 dá a volta
  const around = (points, t) => {
    const at = wrap(t, 1) * points.length, i = floor(at), f = at - i, p = (k) => points[(i + k + points.length) % points.length];
    return [0, 1].map((axis) => {
      const [a, b, c, d] = [p(-1)[axis], p(0)[axis], p(1)[axis], p(2)[axis]];
      return 0.5 * (2 * b + (c - a) * f + (2 * a - 5 * b + 4 * c - d) * f * f + (3 * b - a - 3 * c + d) * f ** 3);
    });
  };

  // Andorinhões dando voltas num caminho fechado, cada um no seu lugar da fila. "loop" são pontos em volta de (x, y); "pace", segundos por
  // volta
  const canionBando = {
    create: ({ x, y, loop, count = 6, pace = 9 }) => {
      const xs = loop.map(([dx]) => dx), left = min(...xs) - 30;
      return { x: x + left, width: max(...xs) + 30 - left, height: y, middle: x, loop, count, pace };
    },
    draw: (frame, { middle, height, loop, count, pace }, { lens, time }) => {
      for (let n = 0; n < count; n++) {
        const t = time / pace + n / count + rnd(n, 1) * 0.07, [dx, dy] = around(loop, t), [ax] = around(loop, t + 0.012),
          beat = sin(time * 2.3 + n * 2) > -0.2;
        const name = `canionAndorinha${beat ? 1 + (floor(time * 15 + n) % 3) : 2}`;
        put(
          frame, facing(name, ax < dx), lens.column(middle + dx + (rnd(n, 2) - 0.5) * 26), lens.row(height + dy + (rnd(n, 3) - 0.5) * 24)
        );
      }
    },
  };

  // Casal de araras pousado: levanta voo quando o tatu chega perto e cruza o cânion lado a lado, para "toward"
  const canionCasal = {
    create: ({ x, on, up = 0, near = 190, toward = 1 }, ground) => ({
      x: x - 24, width: 48, height: floorAt(ground, x, on ?? Infinity) + up, near, toward, away: -1, age: rnd(3) * 9,
    }),
    step: (item, { hero }, dt) => {
      const age = item.age + dt;
      if (item.away < 0) {
        const isScared = abs(hero.x - centerX(item)) < item.near && abs(hero.y - item.height) < 170;
        return isScared ? { item: { ...item, age, away: 0 }, events: [{ type: 'signal', id: 'canion-araras', sound: 'flutter' }] } : { ...item, age };
      }
      const away = item.away + dt;
      if (away > 5) return null;
      return {
        ...item, age, away, x: item.x + item.toward * min(215, 60 + away * 190) * dt,
        height: item.height + (away < 1.4 ? 80 : 30 + away * 22) * dt,
      };
    },
    draw: (frame, item, { lens, time }) => {
      const left = lens.column(item.x), foot = lens.row(item.height), isLeft = item.toward < 0;
      if (item.away < 0) {
        const nuzzle = sin(item.age * 0.9) > 0.45 ? 2 : 1;
        frame.blit(facing(`canionPousada${nuzzle}`, false), left + 1, foot - 28);
        frame.blit(facing(`canionPousada${nuzzle}`, true), left + 24, foot - 28);
        return;
      }
      for (const [dx, dy, beat] of [[0, 0, 0], [-34 * item.toward, -16, 2]]) {
        const name = `canionArara${[1, 2, 3, 4][floor(time * 9 + beat) % 4]}`;
        put(frame, facing(name, isLeft), left + 24 + dx, foot - 18 + dy + sin(time * 3 + beat) * 3);
      }
    },
  };

  // Panapaná: borboletas amarelas bebendo na areia molhada. Quando o tatu passa, todas sobem de uma vez
  const canionPanapana = {
    create: ({ x, on, width = 90, count = 16 }, ground) => {
      const flock = Array.from({ length: count }, (_, n) => {
        const at = x + (rnd(n, 4) - 0.5) * width; return { at, height: floorAt(ground, at, on), n };
      });
      return { x: x - width / 2 - 40, width: width + 80, height: flock[0].height, middle: x, flock, away: -1 };
    },
    step: (item, { hero }, dt) => {
      if (item.away >= 0) return item.away > 8 ? null : { ...item, away: item.away + dt };
      return abs(hero.x - item.middle) < item.width * 0.42 && abs(hero.y - item.height) < 80 ? { ...item, away: 0 } : item;
    },
    draw: (frame, { flock, away }, { lens, time }) => {
      for (const { at, height, n } of flock) {
        const t = away - rnd(n, 6) * 0.35, isUp = away >= 0 && t > 0;
        if (!isUp) {
          frame.blit(SPRITES[`canionBorboleta${sin(time * 1.6 + n * 1.7) > 0.55 ? 2 : 3}`], lens.column(at) - 4, lens.row(height) - 6);
          continue;
        }
        const x = at + sin(t * (1.4 + rnd(n, 7)) + n) * (18 + t * 16) + t * (rnd(n, 8) - 0.3) * 46,
          y = height + t * (34 + rnd(n, 9) * 44) + sin(t * 6 + n) * 5;
        frame.blit(SPRITES[`canionBorboleta${1 + (floor(time * 13 + n) % 2)}`], lens.column(x) - 4, lens.row(y) - 6);
      }
    },
  };

  // Cardume: vai e volta junto entre "x" e "to" e abre passagem para o tatu
  const canionCardume = {
    create: ({ x, to, y, count = 7, tall = 26, speed = 34 }) => ({ x, width: to - x, height: y, count, tall, speed }),
    draw: (frame, { x, width, height, count, tall, speed }, { lens, time, world: { hero } }) => {
      const span = width - 60, trip = wrap(time * speed + x, span * 2), isLeft = trip > span,
        lead = x + 30 + (isLeft ? span * 2 - trip : trip);
      for (let n = 0; n < count; n++) {
        const px = lead + (rnd(n, 1) - 0.5) * 62 + sin(time * 0.9 + n * 2) * 7,
          py = height + (rnd(n, 2) - 0.5) * tall + sin(time * 1.7 + n) * 2;
        const dx = px - hero.x, dy = py - (hero.y + 14), far = hypot(dx, dy) || 1, push = max(0, 54 - far);
        put(
          frame, facing(`canionPeixe${1 + (floor(time * 5 + n) & 1)}`, isLeft), lens.column(px + (dx / far) * push),
          lens.row(min(py + (dy / far) * push, height + tall))
        );
      }
    },
  };

  // Piracema: peixes que saltam contra a queda, um depois do outro
  const canionPiracema = {
    create: ({ x, y, width = 60, count = 3, toward = -1, leap = 58 }) => ({
      x: x - width, width: width * 2, height: y, middle: x, reach: width, count, toward, leap,
    }),
    draw: (frame, { middle, height, reach, count, toward, leap }, { lens, time }) => {
      for (let n = 0; n < count; n++) {
        const clock = time * 0.42 + n / count + rnd(n, 5) * 0.2, t = wrap(clock, 1) / 0.42, turn = floor(clock);
        if (t > 1.25) continue;
        const from = middle - toward * reach * (0.5 + rnd(n + turn, 2) * 0.4), high = leap * (0.75 + rnd(n + turn, 3) * 0.4);
        if (t < 1) {
          put(
            frame, tilted('canionPeixe1', toward < 0, t < 0.36 ? 1 : t > 0.64 ? -1 : 0), lens.column(from + toward * reach * t * 0.9),
            lens.row(height + sin(t * PI) * high)
          );
        }
        // respingo na saída e na volta
        const splashes = [[0, from], [1, from + toward * reach * 0.9]];
        for (const [when, at] of splashes) if (t > when && t < when + 0.25) for (let k = -3; k <= 3; k++) {
          const age = (t - when) * 4;
          frame.set(lens.column(at) + k * (1 + age * 2), lens.row(height + (3 - abs(k)) * 4 * sin(age * PI)), COLOR.white);
        }
      }
    },
  };
  // O mesmo desenho inclinado 45° para cima ("up" 1) ou para baixo (-1), guardado depois da primeira vez
  const slants = new Map();
  const tilted = (name, isLeft, up) => {
    const base = facing(name, isLeft), key = `${name} ${isLeft} ${up}`;
    if (!up) return base;
    if (!slants.has(key)) {
      const size = ceil(hypot(base.width, base.height)), sheet = new Raster(size, size),
        angle = (PI / 4) * up * (isLeft ? -1 : 1), [along, across] = [cos(angle), sin(angle)];
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const dx = x - size / 2 + 0.5, dy = y - size / 2 + 0.5;
        sheet.set(x, y, base.get(floor(dx * along - dy * across + base.width / 2), floor(dx * across + dy * along + base.height / 2)));
      }
      slants.set(key, sheet);
    }
    return slants.get(key);
  };

  // Tira o véu azul da água de cima de um desenho: o que derruba e o que se cata precisa saltar aos olhos lá no fundo
  const rinse = ({ shade, width, height }, { pixels, width: wide, height: tall }, left, top) => {
    for (let row = max(0, -top); row < min(tall, height - top); row++) for (let i = max(0, -left); i < min(wide, width - left); i++) {
      if (pixels[row * wide + i]) shade[(top + row) * width + left + i] &= DARK_BITS;
    }
  };

  // Peixe que derruba: anda como os outros bichos ("critter"), mas é pintado por cima do véu da água
  const canionCacador = {
    create: (spec, ground) => GADGETS.critter.create(spec, ground), boxes: (item) => GADGETS.critter.boxes(item),
    step: (item, world, dt) => GADGETS.critter.step(item, world, dt),
    touch: (hero, item, world) => GADGETS.critter.touch(hero, item, world),
    draw: (frame, item, { lens }) => {
      const picture = facing(item.frames[floor(item.age * item.rate) % item.frames.length], item.toward < 0);
      const left = lens.column(item.x), top = lens.row(item.height) - picture.height;
      frame.blit(picture, left, top); rinse(frame, picture, left, top);
    },
    front: true,
  };

  // Os pequis debaixo d'água, num trecho do rio, sem o véu por cima
  const canionLimpido = {
    create: ({ x, to, y }) => ({ x, width: to - x, height: y }),
    draw: (frame, { x, width, height }, { lens, world }) => {
      for (const item of world.items) {
        if (item.kind !== 'treat' || item.height > height || item.x < x || item.x > x + width) continue;
        const picture = frameAt(item.frames, item.age, 2.5), floats = FLOATS.has(item.treat) ? sin(item.age * 4 + item.x) * 1.6 : 0;
        rinse(frame, picture, lens.column(item.x), lens.row(item.height + floats) + SINK - picture.height);
      }
    },
    front: true,
  };

  return { canionBando, canionCasal, canionPanapana, canionCardume, canionPiracema, canionCacador, canionLimpido };
})();
