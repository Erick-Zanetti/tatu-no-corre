/* =====================================================================================================
   DESENHOS DA GRUTA DOS CRISTAIS: bichos, obstáculos, fósseis, pinturas na pedra e filhotes
   ===================================================================================================== */

(() => {
  const { HUES, WALL, CALCITE, HONEY } = BIOMA_GRUTA.kit;
  // Metade esquerda e a coluna do meio; a direita é o espelho dela
  const mirrored = (rows) => rows.map((row) => row + [...row.slice(0, -1)].reverse().join(''));
  // Todos os quadros de um bicho com a mesma altura, com o pé na última linha
  const swap = (rows, changes) => rows.map((row, y) => changes[y] ?? row);

  // --- Bichos -------------------------------------------------------------------------------------------

  const BAT = { '#': 'ink', d: 'birdDark', m: 'bird', l: 'birdLight', e: 'buritiDark', w: 'white' };
  const bat = {
    up: mirrored([
      '##............', '#m##.....#....', '#mmm##..#l#...', '#dmmmm###ml###', '.#dmmmmm#mmmmm', '.#ddmmmm#meemm', '..#ddmmmd#mmmm',
      '..#d#dmmdd#mwm', '...#.#dd#.#mmm', '......##...#mm', '............##', '..............',
    ]),
    flat: mirrored([
      '..............', '.........#....', '........#l#...', '..#######ml###', '.#mmmmmm#mmmmm', '#mmmmmmm#meemm', '#ddmmmmmd#mmmm',
      '#d##dd#dd#mmwm', '.#..##.##.#mmm', '...........#mm', '............##', '..............',
    ]),
    down: mirrored([
      '..............', '.........#....', '........#l#...', '.....####ml###', '...##mmm#mmmmm', '..#mmmmm#meemm', '.#mmmmmmd#mmmm',
      '.#dmmmddd#mmwm', '#dmm#d#dd.#mmm', '#dm#.#.##..#mm', '#d#.........##', '##............',
    ]),
  };

  const CRICKET = { '#': 'ink', d: 'fieldDark', m: 'field', l: 'fieldLight', e: 'ink', w: 'white' };
  const cricket = [
    '.....##.......................', '....#ml#....................#.', '....#mll#.....####.........#..', '...#d#ml#...##llll##......#...',
    '...#d##ml#.#lllmlllm##...#....',
    '..#d#.#mll#llmllmllmll###.....', '..#d#..#mllmmlmmlmmlmmlml#....', '.#d#...#dmmmmmmmmmmmmmmewm#...', '.#d#....#dmmdmmmdmmmdmmmmm#...',
    '#d#......#ddmddmddmddm###m#...',
    '#d#.......##########m#..##....', '#d#........#m#..#m#.#m#.......', '#d#.......#m#...#m#..#m#......', '#d#......#m#.....#m#..#m#.....',
    '.#d#....#m##.....#m##.#m##....', '..##.....##.......##...##.....',
  ];
  const cricketUp = swap(cricket, {
    0: '.....##..................#....', 1: '....#ml#................#.....', 2: '....#mll#.....####......#.....',
    3: '...#d#ml#...##llll##...#......', 4: '...#d##ml#.#lllmlllm##.#......',
  });

  const CATFISH = { '#': 'ink', w: 'eggLight', p: 'wormLight', P: 'worm' };
  const catfish = [
    ['..........###.........', '##.....###www###......', '#w#..##wwwwwwwww##....', '#ww##wwwwwwwwwwwww#...', '.#wwwwwwwwwwwwwwwwww#.',
      '#ww#pwwwwpppwwwwwwww##', '#w#.##pppppppppwww##.#', '##....####..####.#.#..', '..........##......#...'],
    ['..........###.........', '.......###www###......', '.##..##wwwwwwwww##....', '#ww##wwwwwwwwwwwww#...', '.#wwwwwwwwwwwwwwwwww#.',
      '.#w#pwwwwpppwwwwwwww#.', '#w#.##pppppppppwww##.#', '##....####..####..#..#', '.........##........#..'],
  ];

  // --- Obstáculos ----------------------------------------------------------------------------------------
  // Estaca de calcita clara e fria: dura. Gomo de calcita quente e oca: a bola quebra

  const ring = (brush) => { // contorno escuro em volta de tudo o que já foi pintado
    const { width, height, get, put } = brush, rim = [];
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (!get(x, y) && CROSS.some(([dx, dy]) => get(x + dx, y + dy)))
      rim.push([x, y]);
    rim.forEach(([x, y]) => put(x, y, COLOR.ink));
  };
  const paintStake = (brush, center, foot, tall, half, tones = CALCITE.slice(1)) => {
    for (let k = 0; k < tall; k++) {
      const wide = half * (1 - (k / tall) ** 1.5) ** 0.8 + (k % 7 < 2 ? 0.9 : 0);
      for (let i = -Math.round(wide); i <= wide; i++) {
        const place = i / Math.max(1, wide);
        brush.put(center + i, foot - k, k > tall - 3 ? tones[2] : tones[place > 0.35 ? 2 : place > -0.4 ? 1 : 0]);
      }
    }
  };
  const stakes = (list) => (brush) => {
    list.forEach(([x, tall, half]) => paintStake(brush, x, brush.height - 1, tall, half)); ring(brush);
  };
  const paintPuff = (brush) => { // gomos empilhados, cada um menor que o de baixo, com a casca trincada
    const { width, height } = brush, middle = (width - 1) / 2, lobes = [1, 0.84, 0.62, 0.36], tall = (height - 3) / 3.1;
    lobes.forEach((size, i) => brush.oval(middle + (i % 2 ? 1 : 0), height - 1 - tall * (0.5 + i * 0.78), (middle - 1) * size, tall * 0.68,
      (far, across, down) => {
      const light = across * 0.75 - down * 0.8;
      return HONEY[down > 0.72 ? 0 : light > 0.5 ? 3 : light > -0.25 ? 2 : 1];
    }));
    for (const from of [0.3, 0.66]) {
      let x = width * from;
      for (let y = Math.round(height * 0.3); y < height - 1; y++) {
        x += brush.jitter(2.4); if (brush.get(x, y) && brush.get(x + 1, y)) brush.put(x, y, COLOR.ipeDark);
      }
    }
    ring(brush);
  };

  // --- Na parede: fósseis e pinturas -----------------------------------------------------------------------------

  // Gliptodonte: o tatu gigante de dez mil anos atrás, com a couraça de rosetas, preso na rocha
  const paintGlyptodon = (brush) => {
    const { width, height } = brush, [deep, , dark, middle, light, bright] = WALL, foot = height - 3,
      bone = [COLOR.rockDark, COLOR.rock, COLOR.rockLight];
    brush.oval(width * 0.5, foot - 22, width * 0.48, 29, (far) => (far > 0.93 ? middle : far > 0.86 ? dark : deep));
    brush.oval(62, foot - 20, 35, 26, (far, across, down) => {
      if (down > 0.62) return 0;
      const x = Math.round(across * 35), y = Math.round(down * 26), row = Math.floor(y / 6),
        cell = Math.hypot(((x + (row & 1) * 4 + 80) % 8) - 3.5, ((y + 60) % 6) - 2.5);
      const tone = across * 0.7 - down * 0.8 + 0.25;
      return far > 0.9 ? bone[2] : cell > 3 ? COLOR.soilDeep : bone[tone > 0.62 ? 2 : tone > 0 ? 1 : 0];
    });
    for (const x of [40, 54, 72, 86]) {
      brush.limb([[x, foot - 7], [x + 1, foot]], 5, 4, bone[2], bone[1]);
      brush.limb([[x - 3, foot + 1], [x + 5, foot + 1]], 2, 2, bone[1], bone[0]);
    }
    brush.limb([[29, foot - 14], [18, foot - 9], [8, foot - 5]], 7, 4, bone[1], bone[0]);
    for (const [x, y] of [[24, 13], [17, 10], [10, 7]]) brush.limb([[x, foot - y - 3], [x - 1, foot - y + 3]], 1, 1, bone[2], bone[2]);
    brush.oval(6, foot - 5, 4, 4, (_, across, down) => bone[across - down > 0.2 ? 2 : 1]);
    brush.oval(101, foot - 15, 8, 7, (_, across, down) => bone[across - down > 0.3 ? 2 : across - down > -0.6 ? 1 : 0]);
    brush.oval(102, foot - 17, 2, 2, deep); brush.limb([[103, foot - 9], [110, foot - 9]], 3, 2, bone[2], bone[1]);
    for (let i = 0; i < 9; i++) brush.put(4 + brush.randomInt(width - 8), 2 + brush.randomInt(height - 6), i % 2 ? light : bright);
  };

  // Pinturas de dez mil anos: figuras chapadas de barro vermelho, gastas pelo tempo. O amarelo é só do que brilha: fogo, sol e ovo
  const clay = (brush, colors = ['ipeLight', 'ipe']) => {
    const [light, dark] = colors.map((name) => COLOR[name]),
      put = (x, y) => {
        if (grain(Math.round(x), Math.round(y)) < 0.9) brush.put(x, y, grain(Math.round(x) >> 2, Math.round(y) >> 1) > 0.5 ? light : dark);
      };
    const path = (...points) => points.slice(1).forEach((to, i) => createShapes(put).limb([points[i], to], 2, 2, light, dark));
    return { put, ...createShapes(put), path };
  };
  const paintRunner = ({ oval, limb }, x, foot, size) => { // tatu correndo para a direita
    const at = (dx, dy) => [x + dx * size, foot - dy * size];
    oval(x, foot - 7 * size, 11 * size, 7 * size, (far, across, down) => (down < 0.35 ? 1 : 0));
    limb([at(8, 6), at(14, 6), at(19, 3.5)], 5 * size, 2 * size, 1, 1); limb([at(11, 8), at(10, 12)], 2 * size, 1, 1, 1);
    limb([at(-10, 5), at(-16, 6), at(-21, 9)], 2 * size, 1, 1, 1);
    for (const [from, to] of [[-7, -11], [-4, -3], [5, 3], [8, 12]]) limb([at(from, 4), at(to, 0)], 2.4 * size, 1.6, 1, 1);
  };
  const paintFish = ({ oval, limb }, x, y, way) => {
    oval(x, y, 6, 3, 1); limb([[x - way * 5, y], [x - way * 10, y - 3]], 2, 1, 1, 1);
    limb([[x - way * 5, y], [x - way * 10, y + 3]], 2, 1, 1, 1);
  };
  const paintSun = ({ disc, limb }, x, y, radius, rays) => {
    disc(x, y, radius, 1);
    for (let i = 0; i < rays; i++) {
      const turn = (i / rays) * Math.PI * 2;
      limb([[x + Math.cos(turn) * (radius + 3), y + Math.sin(turn) * (radius + 3)],
        [x + Math.cos(turn) * (radius + 6), y + Math.sin(turn) * (radius + 6)]], 1, 1, 1, 1);
    }
  };
  const paintings = {
    grutaPinturaFuga: drawing(140, 50, (brush) => { // a família foge do fogo
      const red = clay(brush), gold = clay(brush, ['capyLight', 'capy']);
      for (const [x, tall, lean] of [[8, 26, 3], [17, 40, -2], [27, 33, 4], [36, 20, 2]]) {
        red.limb([[x, 48], [x + lean, 48 - tall * 0.6], [x + lean * 2, 48 - tall]], 9, 1, 1, 1);
        gold.limb([[x, 48], [x + lean * 0.6, 48 - tall * 0.5]], 4, 1, 1, 1);
      }
      paintRunner(red, 66, 47, 1); paintRunner(red, 98, 47, 0.68); paintRunner(red, 122, 47, 0.5);
      for (const [x, y] of [[46, 14], [54, 22], [50, 6], [62, 12]]) gold.disc(x, y, 1, 1);
    }, 1),
    grutaPinturaJato: drawing(112, 64, (brush) => { // o jato sobe até o sino de pedra: de um lado o ovo, do outro a descida
      const red = clay(brush), gold = clay(brush, ['capyLight', 'capy']);
      red.path([28, 62], [52, 62]); red.path([64, 62], [88, 62]);
      for (const x of [54, 58, 62]) red.path([x, 61], [x + 1, 54], [x - 1, 47], [x + 1, 41]);
      paintRunner(red, 58, 39, 0.62);
      red.path([44, 38], [12, 38], [9, 30], [15, 20], [30, 14], [48, 12]);
      red.path([68, 12], [84, 15], [96, 23], [104, 36], [110, 50]); red.path([72, 38], [86, 38], [98, 52]);
      paintSun(gold, 58, 8, 3, 7); gold.oval(26, 30, 4, 5, 1);
    }, 1),
    grutaPinturaLago: drawing(116, 66, (brush) => { // os peixes rodeiam e entram debaixo da margem
      const red = clay(brush), gold = clay(brush, ['capyLight', 'capy']);
      for (let x = 2; x < 66; x++) red.put(x, 8 + Math.sin(x * 0.4) * 2);
      red.path([68, 2], [68, 38], [110, 38]); red.path([4, 63], [112, 63]);
      for (const [x, y, way] of [[46, 20, -1], [22, 24, -1], [12, 40, 1], [34, 52, 1], [62, 53, 1], [40, 36, 1]]) paintFish(red, x, y, way);
      gold.oval(94, 52, 5, 7, 1);
    }, 1),
  };

  // --- Filhotes --------------------------------------------------------------------------------------------

  // Teiniaguá, a lagartixa encantada das lendas do Sul, com uma pedra de luz na testa
  const TEINIAGUA = { '#': 'ink', d: 'taboaLeaf', m: 'taboaLight', l: 'taboaSpikeLight', c: 'taboaTip', w: 'white', g: 'capyLight',
    G: 'buritiDark', h: 'buritiFruitDark' };
  const teiniagua = [
    '..............###.....', '.............#gGh#....', '.............#gGG###..', '............###gglll#.', '...........#llllllll##',
    '..........#mlllll#wl#.', '.##......#mmllllm##l#.', '#lm#..####mmmlllllllc#',
    '#dm#.#lllmmmmmlllccc#.', '#dm##mmmlmmmlmmcc###..', '.#dmmmddmmmdmmc#......', '..#dddd#dm##dm#.......', '...####.#m#.#m#.......',
    '.........##..##.......',
  ];
  // Suindara: a coruja de cara de coração, ainda penugem
  const SUINDARA = { '#': 'ink', d: 'fieldDark', m: 'field', l: 'fieldLight', w: 'white', c: 'eggLight', b: 'finchBeak', e: 'ink' };
  const suindara = [
    '....#######.....', '..##lllllll##...', '.#lmmmlllmmml#..', '.#mwwwwmwwwwm#..', '#mwwwwwwwwwwwm#.', '#mwwewwwwwewwm#.',
    '#mwweewwweewwm#.', '#mwwwwwbwwwwwm#.', '.#mwwwwbwwwwm#..', '.##mwwwbwwwm##..',
    '#lm##mmmmm##ml#.', '#lmmccccccccml#.', '#dmccwcccwccmd#.', '#dmcccccccccmd#.', '.#dmccwccwcmd#..', '..#dcccccccd#...',
    '...##b###b##....', '....##...##.....',
  ];
  // Salamandra pálida, de guelras cor-de-rosa
  const SALAMANDRA = { '#': 'ink', d: 'wormDark', m: 'wormLight', l: 'wormRing', p: 'worm', w: 'white', e: 'ink' };
  const salamandra = [
    '...........#.#.#......', '..........#p#p#p##....', '..........#dpdplll##..', '...........#llllllll#.', '.##.......#lllllewll##',
    '#lm#.....#mllllleelll#', '#mm#..####mmllllllppl#', '.#mm##mlllmmmllllllm#.', '..#mmmmmlllmmmmlmmm#..',
    '...##dmmmmdmm#####....', '.....#dm###dm#........', '.....#l#..#l#.........', '......#....#..........',
  ];

  addSprites({
    ...Object.fromEntries(Object.entries(bat).map(([pose, rows]) => [`grutaMorcego${pose}`, () => sprite(BAT, rows)])),
    grutaGrilo1: () => sprite(CRICKET, cricket), grutaGrilo2: () => sprite(CRICKET, cricketUp),
    grutaBagre1: () => sprite(CATFISH, catfish[0]), grutaBagre2: () => sprite(CATFISH, catfish[1]),
    grutaEstaca1: drawing(20, 21, stakes([[6, 12, 4], [12, 19, 5]])),
    grutaEstaca2: drawing(24, 24, stakes([[5, 13, 4], [18, 11, 4], [12, 22, 6]])),
    grutaEstaca3: drawing(28, 36, stakes([[7, 19, 5], [21, 24, 5], [14, 34, 7]])),
    grutaEstaca4: drawing(34, 31, stakes([[6, 16, 5], [27, 21, 5], [13, 29, 6], [20, 25, 6]])),
    grutaGomo1: drawing(22, 22, paintPuff, 4), grutaGomo2: drawing(29, 32, paintPuff, 9),
    grutaGliptodonte: drawing(114, 58, paintGlyptodon, 5),
    ...paintings,
    grutaTeiniagua1: () => sprite(TEINIAGUA, teiniagua),
    grutaTeiniagua2: () => sprite(TEINIAGUA, swap(teiniagua, {
      1: '.............#GhG#....', 2: '.............#gGh###..', 6: '#l#......#mmllllm##l#.', 7: '#lm#..####mmmlllllllc#',
      12: '..####..#m#..#m#......', 13: '.........##...##......',
    })),
    grutaSuindara1: () => sprite(SUINDARA, suindara),
    grutaSuindara2: () => sprite(SUINDARA, swap(suindara, {
      5: '#mwwwwwwwwwwwm#.', 6: '#mwweewwweewwm#.', 10: '#lm##mmmmm##ml##', 11: '#lmmccccccccmll#', 12: '#dmccwcccwccmdd#',
    })),
    grutaSalamandra1: () => sprite(SALAMANDRA, salamandra),
    grutaSalamandra2: () => sprite(SALAMANDRA, swap(salamandra, {
      0: '..........#.#.#.......', 1: '.........#p#p#p###....', 5: '#lm#.....#mllllllllll#', 4: '.##.......#lllllewll##',
      10: '....#dm####dm#........', 11: '....#l#....#l#........', 12: '.....#......#.........',
    })),
  });
})();
