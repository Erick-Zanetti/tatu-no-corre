/* =====================================================================================================
   BIOMA DA NOITE DO METEORO, segunda parte: árvores, galhos, luzes, bichos, obstáculos e o abrigo
   ===================================================================================================== */

const METEORO_VIDA = (() => {
  const { Math } = globalThis; // atalho para os laços que pintam ponto por ponto
  const { cloudAt, ramp, fingerAt } = METEORO_PAISAGEM;
  const LEAF = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], CLAY = [COLOR.moundDark, COLOR.mound, COLOR.moundLight];

  // --- Pequizeiro de noite ----------------------------------------------------------------------------------
  // A flor dele é branca, grande, e só abre no escuro, para os morcegos

  const paintNightFlower = (brush, x, y) => {
    for (let i = 0; i < 9; i++) {
      const angle = (i / 9) * Math.PI * 2, reach = i % 2 ? 3 : 2.2;
      brush.put(x + Math.cos(angle) * reach, y + Math.sin(angle) * reach, i % 2 ? COLOR.white : COLOR.leafLight);
    }
    brush.put(x, y, COLOR.bloomCore); brush.put(x + 1, y, COLOR.white); brush.put(x, y - 1, COLOR.white);
  };

  // "boughs" são as copas em que há galho de verdade para pisar: [distância do tronco, altura, meia largura]
  const paintNightTree = (boughs) => (brush) => {
    const { width, height } = brush, foot = height - 1, middle = width / 2, fork = Math.min(58, ...boughs.map(([, up]) => up * 0.6));
    const crown = (across, up, radiusX, radiusY, tones = LEAF) => {
      paintFoliage(brush, middle + across, foot - up, radiusX, radiusY, tones, { tuft: 3.2 });
    };
    const limb = (points, thick, tip) => (
      brush.limb(points.map(([across, up]) => [middle + across, foot - up]), thick, tip, COLOR.logLight, COLOR.log)
    );
    const shadow = [COLOR.leaf, COLOR.leafDark, COLOR.leafDark];
    for (const [across, up, half] of boughs) { // de trás: folhas no escuro
      crown(across - half * 0.5, up + 20, half * 0.62, 13, shadow); crown(across + half * 0.45, up + 26, half * 0.6, 14, shadow);
    }
    for (const [across, up] of boughs) {
      limb([[0, fork - 6], [across * 0.3, lerp(fork, up, 0.18)], [across * 0.52, lerp(fork, up, 0.66)], [across, up - 2]], 10, 4);
    }
    limb([[5, 0], [-5, fork * 0.4], [4, fork * 0.75], [0, fork + 6]], 20, 12);
    for (let y = 3; y < fork; y += 3 + brush.randomInt(4)) { // casca de cortiça, em placas
      const x = middle - 7 + brush.randomInt(12);
      brush.limb([[x, foot - y], [x + 1 + brush.randomInt(3), foot - y - 5]], 1, 1, COLOR.logDark);
    }
    for (let k = -2; k < 4; k++) brush.limb([[middle + k * 6, foot], [middle + k * 2.6, foot - 9]], 3, 1, COLOR.logLight, COLOR.logDark);
    for (const [across, up, half] of boughs) {
      crown(across + half * 0.1, up + 38, half * 0.55, 11); crown(across - half * 0.62, up + 12, half * 0.42, 8);
      crown(across + half * 0.68, up + 14, half * 0.4, 8);
      for (let i = 0; i < half / 6; i++) {
        paintNightFlower(brush, middle + across + brush.jitter(half * 1.8), foot - up - 12 - brush.randomInt(32));
      }
    }
  };

  // --- Plataformas finas ----------------------------------------------------------------------------------------

  const ledges = {
    // Galho do pequizeiro: uma esteira de folhas com o topo claro, para se ver que dá pé, e flores penduradas
    pequi: (brush, { width, drop }) => {
      const yAt = (x) => (drop * x) / width;
      brush.limb([[-6, 6], [width * 0.45, 5 + yAt(width * 0.45)], [width + 3, 6 + drop]], 5, 4, COLOR.logLight, COLOR.log);
      for (let x = 0; x <= width; x += 8 + brush.randomInt(5)) paintFoliage(brush, x, 6 + yAt(x), 9, 5, LEAF, { tuft: 2.2 });
      for (let x = -2; x < width + 2; x++) {
        brush.put(x, yAt(x), COLOR.grassLight); brush.put(x, yAt(x) + 1, (x * 7) % 5 < 3 ? COLOR.leafLight : COLOR.leaf);
      }
      for (let x = 7; x < width - 4; x += 17 + brush.randomInt(12)) paintNightFlower(brush, x, 12 + yAt(x));
    },
    // Duas raízes trançadas, com musgo claro por cima
    raiz: (brush, { width, drop }) => {
      for (const [from, sway, light] of [[7, 3, COLOR.log], [4, -2.4, COLOR.logLight]]) {
        const bendAt = (i) => [-6 + ((width + 12) * i) / 8, from + Math.sin(i * 1.4) * sway * 0.6 + (drop * i) / 8];
        brush.limb(Array.from({ length: 9 }, (_, i) => bendAt(i)), 4, 4, light, COLOR.logDark);
      }
      for (let x = -2; x < width + 2; x++) brush.put(x, (drop * x) / width, x % 6 < 4 ? COLOR.leafLight : COLOR.logLight);
      for (let x = 6; x < width - 3; x += 9 + brush.randomInt(12)) { // barbas de raiz, com gotas de luz
        const tall = 5 + brush.randomInt(11);
        for (let k = 0; k < tall; k++) brush.put(x + Math.sin(k * 0.5) * 1.2, 8 + k, COLOR.log);
        brush.put(x + Math.sin(tall * 0.5) * 1.2, 8 + tall, COLOR.glow);
      }
    },
    // Orelha-de-pau acesa: um fungo em prateleira, preso na parede da torre
    orelha: (brush, { width }) => {
      for (let x = 0; x < width; x++) {
        const thick = Math.round(4 + Math.sqrt(x / width) * 12), pore = x % 4 < 2 ? COLOR.glow : COLOR.glowCore;
        for (let k = 0; k < thick; k++) {
          const flesh = k % 4 === 1 ? COLOR.leaf : COLOR.extra16;
          brush.put(x, k, k < 1 ? COLOR.white : k < 3 ? COLOR.leafLight : k < thick - 2 ? flesh : pore);
        }
      }
    },
    // Altar do ovo, dentro do meteoro
    ouro: (brush, { width }) => {
      for (let x = 0; x < width; x++) {
        const thick = 7 + Math.round((1 - Math.abs(x / width - 0.5) * 2) * 13 - (x % 9) * 0.5);
        for (let k = 0; k < thick; k++) {
          const facet = (x + k * 2) % 9 < 4 ? COLOR.extra7 : k < thick - 3 ? COLOR.extra8 : COLOR.extra9;
          brush.put(x, k, k < 2 ? COLOR.white : k < 4 ? COLOR.extra6 : facet);
        }
      }
    },
  };

  // --- Bichos ----------------------------------------------------------------------------------------------------

  // Tamanduá-mirim em pé, de braços abertos: a pose dele para parecer grande. "lift" é o quanto os braços sobem; com "tongue", põe a língua
  const paintAnteater = (lift, tongue) => (brush) => {
    const foot = brush.height - 2, cream = COLOR.birdCream, shade = COLOR.tamanduaLight, vest = COLOR.tamanduaDark;
    brush.limb([[13, foot - 9], [6, foot - 4], [2, foot - 1], [0, foot]], 6, 2, shade, COLOR.tamandua); // rabo, a terceira perna
    brush.limb([[14, foot - 16], [7, foot - 21 - lift], [4, foot - 26 - lift * 2]], 4, 3, shade, COLOR.tamandua); // braço de trás
    brush.limb([[13, foot - 7], [12, foot]], 7, 6, shade, COLOR.tamandua); brush.limb([[20, foot - 7], [22, foot]], 7, 6, cream, shade);
    // o colete preto: alça no ombro, cava embaixo do braço e barra redonda
    brush.oval(17, foot - 14, 8.4, 11.4, (distance, across, down) => {
      const isVest = down > -0.62 + across * 0.5 && down < 0.5 - across * 0.35 && across < 0.42 - Math.max(0, -down) * 0.3;
      return isVest ? (across > 0.02 && down > -0.1 ? COLOR.tamandua : vest) : across > -0.1 ? cream : shade;
    });
    brush.limb([[19, foot - 23], [25, foot - 28], [35, foot - 30]], 11, 3, cream, shade); // cabeça comprida
    brush.oval(21, foot - 31, 2.4, 3, shade); brush.put(21, foot - 31, vest); brush.put(21, foot - 32, vest);
    brush.put(25, foot - 27, COLOR.ink); brush.put(25, foot - 28, COLOR.ink); brush.put(26, foot - 28, COLOR.white);
    brush.put(35, foot - 30, vest);
    brush.limb([[20, foot - 18], [27, foot - 19 - lift], [31, foot - 23 - lift * 2]], 5, 4, cream, shade); // braço da frente
    for (const [x, y] of [[31, 25], [33, 24], [2, 28], [4, 29]]) {
      brush.put(x, foot - y - lift * 2, COLOR.white); brush.put(x, foot - y - 1 - lift * 2, COLOR.white);
    }
    inkAround(brush);
    if (tongue) for (let x = 37; x < 43; x++) brush.put(x, foot - 30 - (x > 40 ? 1 : 0), COLOR.bloom);
  };

  // Tatu-canastra, o gigante do Cerrado: casco escuro com a beirada clara e uma foice em cada mão. "dig" é o quanto a mão da frente puxa
  const paintGiant = (dig) => (brush) => {
    const foot = brush.height - 2, hide = COLOR.rockLight, dark = COLOR.rock, pale = COLOR.birdCream;
    brush.limb([[12, foot - 7], [5, foot - 3], [0, foot - 1]], 5, 2, hide, dark);
    for (const [x, reach] of [[16, 0], [22, 1]]) brush.limb([[x, foot - 7], [x + reach, foot]], 7, 6, hide, dark);
    brush.limb([[36, foot - 12], [44, foot - 9], [50, foot - 5]], 9, 4, pale, hide);
    brush.limb([[37, foot - 17], [35, foot - 20]], 4, 2, hide, dark);
    brush.oval(24, foot - 11, 16.4, 12.4, (distance, across, down) => (
      down > 0.5 ? (down > 0.72 ? 0 : pale) : Math.round((across + 1) * 16) % 4 === 0 ? COLOR.rockDark : across - down > 0.65 ? hide : dark
    ));
    brush.limb([[34, foot - 8], [38 - dig * 0.7, foot - 4], [42 - dig, foot - 1]], 6, 5, hide, dark);
    for (let k = 0; k < 7; k++) for (let i = 0; i < 2; i++) {
      brush.put(43 - dig + k, foot - 3 + i + k * k * 0.09, i ? COLOR.ticoLight : COLOR.white);
    }
    brush.put(43, foot - 8, COLOR.ink); brush.put(43, foot - 9, COLOR.ink); brush.put(44, foot - 9, COLOR.white);
    brush.put(51, foot - 5, COLOR.charDark);
    inkAround(brush);
  };

  // Coruja-buraqueira, de pernas compridas e sobrancelha brava. O rosto está virado para a direita
  const OWL = { '#': 'ink', d: 'ticoDark', m: 'tico', l: 'ticoLight', w: 'white', y: 'canary', k: 'ink', b: 'finchBeak' };
  const OWL_BODY = [
    '...#dmmmwbbw#..', '..#dmlmmmwwm#..', '.#dmmmlmmlmmm#.', '.#dmlmmmwlwwm#.', '.#dmmlmwwwlww#.', '.#ddmmmwlwwlw#.', '..#dmlmwwwlw#..',
    '..#ddmmmwwwm#..', '...#ddmmmmm#...', '....#######....', '.....ll.ll.....', '.....ll.ll.....', '.....l..l......', '....ll.ll......',
  ];
  const owl = (eyes) => () => sprite(OWL, ['....#######....', '...#dmmmmmm#...', '..#dmmwwwwww#..', ...eyes, ...OWL_BODY]);

  const BAT = { m: 'birdDark', l: 'bird' };
  const BATS = [ // asas em cima, asas embaixo
    [
      'm.................m.', 'mm...............mm.', 'mmm....m.m.....mmm..', '.mmmm..mmm...mmmm...', '..mmmmmmlmmmmmmm....',
      '...mm.mmmmmm.mm.....', '......mmmmm.........', '.......m.m..........',
    ],
    [
      '....................', '.......m.m..........', '...mmmmmmmmmmm......', '..mmmmmmlmmmmmmm....', '.mmm..mmmmm..mmm....',
      '.mm...mmmmm...mm....', 'mm.....m.m.....mm...', 'm...............m...',
    ],
  ];

  // --- Obstáculos ------------------------------------------------------------------------------------------------

  // Cupinzeiro de dedos grudados, com janelas acesas. A bola o quebra. "fingers": [centro, altura, meia largura]
  const paintMoundOf = (fingers) => (brush) => {
    const foot = brush.height - 1;
    for (const [center, tall, half] of fingers) for (let k = 0; k < tall; k++) {
      const reach = half * fingerAt(k, tall, Math.min(tall * 0.6, half * 1.7)) * (1 + 0.14 * (1 - k / tall)), y = foot - k;
      for (let i = -Math.round(reach); i <= reach; i++) {
        brush.put(center + i, y, ramp(center + i, y, 1.1 + (i / Math.max(1, reach)) * 1.3 + Math.sin(k * 0.6 + i) * 0.2, CLAY, 0.3));
      }
      if (k > 5 && k < tall - half && k % 8 < 3) {
        brush.put(center, y, k % 8 === 2 ? COLOR.glow : COLOR.glowCore); brush.put(center + 1, y, COLOR.glow);
      }
    }
    inkAround(brush);
  };

  // Canela-de-ema: troncos peludos, um tufo de folhas em cada ponta e flor lilás
  const LILY = { axis: 3, rows: ['b.b.b..', 'bbwbbb.', '.bbyb..', '..by...', '...b...'] };
  const paintVellozia = (brush) => {
    const foot = brush.height - 1;
    for (const [from, to, tall] of [[13, 8, 22], [22, 29, 19], [18, 18, 28]]) {
      brush.limb([[from, foot], [from + (to - from) * 0.3, foot - tall * 0.5], [to, foot - tall]], 8, 6, COLOR.logLight, COLOR.log);
      for (let k = 1; k < tall; k += 2) brush.put(lerp(from, to, k / tall) - 3 + ((k * 5) % 6), foot - k, COLOR.logDark);
      for (let i = -3; i <= 3; i++) {
        brush.limb([[to, foot - tall + 1], [to + i * 2, foot - tall - 5 + Math.abs(i)]], 2, 1, COLOR.leafLight, COLOR.leaf);
      }
      brush.stamp(LILY, to, foot - tall - 4, { b: COLOR.bloom, w: COLOR.white, y: COLOR.bloomCore });
    }
    inkAround(brush);
  };

  // Pedra lisa com musgo que brilha, e caco de meteoro ainda em brasa
  const paintRockOf = (tones, crack) => (brush) => {
    const { width, height } = brush, foot = height - 1;
    for (let x = 1; x < width - 1; x++) {
      const share = (x - width / 2) / (width / 2 - 1);
      const tall = (height - 2) * (1 - Math.abs(share) ** 2.6) ** 0.6 * (0.94 + 0.06 * Math.sin(x * 0.9));
      for (let k = 0; k < tall; k++) {
        const light = share * 0.8 + (k / tall) * 1.4 - 0.5, seam = Math.abs(((x * 0.8 + k * 1.3 + Math.sin(k * 0.7) * 2) % 12) - 6);
        brush.put(x, foot - k, crack && seam < 0.9 ? crack[k > tall * 0.6 ? 0 : 1] : tones[light > 0.75 ? 0 : light > 0.1 ? 1 : 2]);
      }
      if (!crack) for (let k = 0; k < 2 + (x % 3); k++) if (tall > 6) brush.put(x, foot - tall + 1 + k, k < 1 ? COLOR.glow : COLOR.leaf);
    }
    inkAround(brush);
  };
  const EMBER_ROCK = [COLOR.extra11, COLOR.extra12, COLOR.extra13];

  // Monte de terra solta, com penas de coruja
  const paintDirtPile = (brush) => {
    const foot = brush.height - 1;
    for (let x = 0; x < brush.width; x++) {
      const tall = 8 * Math.sin(((x + 0.5) / brush.width) * Math.PI) ** 0.8 + (x % 3) * 0.6;
      for (let k = 0; k < tall; k++) {
        const clod = (x * 3 + k * 5) % 7 < 3 ? COLOR.soilLight : COLOR.mound;
        brush.put(x, foot - k, k > tall - 2 ? COLOR.moundLight : clod);
      }
    }
    for (const [x, lean] of [[9, -1], [24, 1]]) for (let k = 0; k < 6; k++) {
      brush.put(x + lean * k * 0.5, foot - 6 - k, k % 2 ? COLOR.white : COLOR.ticoLight);
    }
  };

  // --- Filhotes ------------------------------------------------------------------------------------------------------

  const GOLD = { '#': 'ink', Y: 'fireCore', y: 'fireLight', o: 'ember', w: 'white', k: 'ink', r: 'fire' };
  const OURINHO = [
    [
      '........#.........', '.......#Y#..#.....', '...#...#YY##Y#....', '..#Y#.#YyyYYY#....', '..#YY#YyyyyyY#....', '...#YyyyyyyyyY#...',
      '..#YyyyyyyyyyyY#..', '..#yywwyyyywwyy#..', '..#yywkyyyywkyy#..', '.#yyywkyyyywkyy#..', '.#oyrryykkyyrry#..', '.#ooyyyyyyyyyyo#..',
      '..#ooyyyyyyyyo#...', '...##oooooooo#....', '.....#o#..#o#.....', '.....##...##......',
    ],
    [
      '..................', '........#...#.....', '..#....#Y#.#Y#....', '.#Y#..#YY##YY#....', '.#YY##YyyYYyY#....', '..#YYyyyyyyyY#....',
      '..#YyyyyyyyyyyY#..', '..#yywwyyyywwyy#..', '..#yywkyyyywkyy#..', '.#yyywkyyyywkyy#..', '.#oyrryykkyyrry#..', '.#ooyyyyyyyyyyo#..',
      '..#ooyyyyyyyyo#...', '...##oooooooo#....', '....#o#....#o#....', '....##......##....',
    ],
  ];
  const BURAQUEIRINHA = [
    [
      '..##......##....', '.#mm######mm#...', '.#mmmmmmmmmm#...', '#mwwwmmmmwwwm#..', '#mwyywmmwyyww#..', '#wykkywwykkyw#..',
      '#wykkywwykkyw#..', '#mwyywbbwyywm#..', '.#mwwmbbmwwm#...', '.#dmmwwwwmmd#...', '.#dmwwmmwwmd#...', '.#ddmwwwwmdd#...',
      '..#dmmwwmmd#....', '...########.....', '....ll..ll......', '....ll..ll......', '...lll.lll......',
    ],
    [
      '................', '..##......##....', '.#mm######mm#...', '.#mmmmmmmmmm#...', '#mwwwmmmmwwwm#..', '#mwyywmmwyyww#..',
      '#wykkywwykkyw#..', '#mwyywbbwyywm#..', '.#mwwmbbmwwm#...', '#ddmmwwwwmmdd#..', '#d#mwwmmwwm#d#..', '#.#dmwwwwmd#.#..',
      '..#dmmwwmmd#....', '...########.....', '....ll..ll......', '...ll....ll.....', '..lll...lll.....',
    ],
  ];
  const FLICKER = { '#': 'ink', k: 'birdDark', y: 'canary', Y: 'canaryLight', w: 'white', d: 'ticoDark', b: 'emaDark', l: 'logLight' };
  const PICAPAUZINHO = [
    [
      '....#####..........', '...#kkkkk#.........', '..#kkkkkkk#........', '..#kkyyyyy####.....', '..#kyyywky#bbb##...',
      '..#kyyykky#bbbbb#..', '..#yyyyyyy####.....', '..#yYYYyyy#........', '.#kwyYYyyy#........', '.#wkwkyywk#........',
      '#kwkwkwkww#........', '#wkwkwkwkw#........', '#kkwkwkww#.........', '#kk##kww#..........', '##..#ll#l#.........',
      '....#l##l#.........',
    ],
    [
      '...................', '....#####..........', '...#kkkkk#.........', '..#kkkkkkk#........', '..#kkyyyyy#........',
      '..#kyyywky####.....', '..#kyyykky#bbb##...', '..#yyyyyyy#bbbbb#..', '..#yYYYyyy####.....', '.#kwkYYywk#........',
      '#kwkwkwkww#........', '#wkwkwkwkw#........', '#kkwkwkww#.........', '#kk##kww#..........', '##..#ll#l#.........',
      '....#l##l#.........',
    ],
  ];

  // Fachada da torre-lanterna: barro fino, com janelas em arco por onde a luz vaza. Some quando o tatu entra
  const paintLantern = (brush) => {
    const { width, height } = brush;
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const pane = (x + 8) % 36, across = Math.abs(pane - 18), arch = 12 + (1 - Math.sqrt(Math.max(0, 1 - (across / 12) ** 2))) * 11;
      const isPane = across < 11 && y > arch && y < height - 8;
      const rough = Math.sin(x * 0.23 + Math.sin(y * 0.1) * 2) * 0.4 + (grain(x >> 1, y >> 1) - 0.5) * 0.5;
      const light = COLOR[across < 4 ? 'white' : across < 8 ? 'glowCore' : 'glow'], bars = pane === 18 || (y - 26) % 14 === 0;
      const isRim = across < 13 && y > arch - 3 && y < height - 6, wall = ramp(x, y, 1.3 + rough + (x / width - 0.5) * 1.2, CLAY, 0.4);
      brush.put(x, y, isPane ? (bars ? COLOR.leaf : light) : isRim ? COLOR.leafLight : wall);
    }
  };

  const pair = (name, legend, frames) => Object.fromEntries(frames.map((rows, i) => [`${name}${i + 1}`, () => sprite(legend, rows)]));
  addSprites({
    meteoroPequiA: drawing(304, 196, paintNightTree([[-84, 140, 46], [82, 100, 42], [-25, 54, 35]]), 12),
    meteoroPequiB: drawing(300, 172, paintNightTree([[-75, 114, 45], [92, 90, 42]]), 31),
    meteoroPequiC: drawing(368, 156, paintNightTree([[-37, 98, 45], [130, 58, 42]]), 5),
    meteoroPequiD: drawing(296, 268, paintNightTree([[-94, 192, 42], [70, 214, 40]]), 19),
    meteoroMirim1: drawing(44, 36, paintAnteater(0, false), 2), meteoroMirim2: drawing(44, 36, paintAnteater(1, true), 2),
    meteoroCanastra1: drawing(54, 30, paintGiant(0), 2), meteoroCanastra2: drawing(54, 30, paintGiant(4), 2),
    meteoroCoruja1: owl(['..#dmwyywyyw#..', '..#mmwykwyyk#..', '..#mmmwwbbww#..']),
    meteoroCoruja2: owl(['..#dmwwwwwww#..', '..#mmwkkwkkk#..', '..#mmmwwbbww#..']),
    meteoroCupinA: drawing(28, 26, paintMoundOf([[7, 14, 5], [20, 17, 6], [14, 24, 6]]), 3),
    meteoroCupinB: drawing(34, 42, paintMoundOf([[8, 24, 6], [26, 29, 6], [17, 40, 8]]), 6),
    meteoroCupinC: drawing(26, 34, paintMoundOf([[18, 21, 6], [10, 32, 7]]), 8), meteoroCanela: drawing(38, 40, paintVellozia, 2),
    meteoroSeixo: drawing(30, 19, paintRockOf([COLOR.rockLight, COLOR.rock, COLOR.rockDark], null), 7),
    meteoroMonte: drawing(36, 14, paintDirtPile, 1),
    meteoroBrasa1: drawing(28, 22, paintRockOf(EMBER_ROCK, [COLOR.fireLight, COLOR.fire]), 7),
    meteoroBrasa2: drawing(38, 30, paintRockOf(EMBER_ROCK, [COLOR.fireLight, COLOR.fire]), 9),
    meteoroLanterna: drawing(146, 52, paintLantern, 3),
    ...pair('meteoroMorcego', BAT, BATS), ...pair('meteoroOurinho', GOLD, OURINHO),
    ...pair('meteoroBuraqueirinha', OWL, BURAQUEIRINHA), ...pair('meteoroPicapauzinho', FLICKER, PICAPAUZINHO),
  });

  // --- Abrigo: a toca do tatu-canastra, debaixo do maior cupinzeiro aceso do campo --------------------------------------

  const paintDen = (brush, { mouth, tall }) => {
    const finger = (center, high, half, seed) => {
      for (let k = 0; k < high; k++) {
        const round = fingerAt(k, high, Math.min(high * 0.6, half * 1.6)), flare = 1 + 0.2 * (1 - k / high) ** 2;
        const reach = half * round * flare + Math.sin(k * 0.15 + seed) * 1.4;
        for (let i = -Math.round(reach); i <= reach; i++) {
          const across = i / Math.max(1, reach), rough = grain((center + i) >> 1, k >> 2) - 0.5;
          const clay = ramp(center + i, k, 1.1 + across * 1.3 + rough * 0.5 + Math.sin(i * 0.5 + seed) * 0.25, CLAY, 0.4);
          brush.put(center + i, -k, Math.abs(across) > 0.98 ? COLOR.ink : clay);
        }
      }
      for (let y = tall + 8 + (seed % 7); y < high - half * 0.7; y += 13) for (let k = 0; k < 5; k++) for (let i = 0; i < 3; i++) {
        const isCorner = k === 4 && i !== 1, light = k < 1 || i === 1 ? COLOR.glowCore : COLOR.glow; // janela de alto redondo
        if (!isCorner) brush.put(center - 1 + i + Math.sin(y + seed) * half * 0.4, -y - k, light);
      }
    };
    finger(-70, 52, 17, 1); finger(72, 60, 18, 2); finger(-46, 84, 22, 3);
    finger(48, 94, 22, 4); finger(-14, 108, 24, 5); finger(20, 120, 24, 6);
    const depths = [COLOR.lampGlow, COLOR.extra16, COLOR.extra15, COLOR.extra14, COLOR.burrow];
    for (let y = 0; y < tall; y++) {
      const half = Math.round(mouth * Math.sqrt(1 - (y / tall) ** 2.8) + Math.sin(y * 0.8) * 1.2);
      for (let i = -half; i <= half; i++) {
        const glow = Math.hypot(i - 6, (y - 22) * 1.15) / 30, edge = half - Math.abs(i);
        brush.put(i, -y, edge < 2 ? COLOR.ink : ramp(i, y, glow * 2.6, depths, 0.7));
      }
    }
    for (const [x, high] of [[-27, 11], [-21, 7], [26, 9]]) { // flores-de-coco na soleira
      for (let k = 0; k < high; k++) brush.put(x, -k, COLOR.leafLight);
      for (let i = -4; i <= 4; i++) for (let k = 0; k < 4 - Math.abs(i) * 0.7; k++) {
        brush.put(x + i, -high - k, k ? COLOR.glowCore : COLOR.glow);
      }
    }
    for (const [x, size] of [[-86, 8], [88, 9]]) paintFoliage(brush, x, -size + 1, size, size, LEAF);
  };

  // Luz de cor em volta de (x, y): de 4 em 4 pontos, tinge até a parte "most" deles com "tint", menos as cores em que "skips" diz que não
  const glowAround = (frame, x, y, reach, tint, most, skips = null) => {
    const { width, height, pixels, shade } = frame, first = (at) => Math.max(0, (at - reach) & ~3);
    for (let top = first(y), bottom = Math.min(height, y + reach); top < bottom; top += 4) {
      for (let left = first(x), end = Math.min(width, x + reach); left < end; left += 4) {
        const share = (most - Math.hypot(left + 2 - x, top + 2 - y) / reach) * 16;
        if (share > 0) for (let i = 0; i < 16; i++) {
          const row = top + (i >> 2), column = left + (i & 3), at = row * width + column;
          if (BAYER[i] >= share || row >= height || column >= width || (skips && skips[pixels[at]])) continue;
          shade[at] = (shade[at] & DARK_BITS) | tint;
        }
      }
    }
  };

  // Coluna de vapor ou de fumaça: sobe "tall" px (dos quais só aparece a parte "shown"), engorda de "from" a "to", verga "lean" px e se
  // desfaz em pontilhado. "flow" é a pressa, "thin", o quanto rareia, e "tones", as cores da luz, do meio, da sombra e do pé
  const drawPlume = (frame, { x, floor, tall, shown, from, to, lean, flow, thin, tones }, time) => {
    const { width, height, pixels } = frame, peak = floor - tall * shown;
    const drift = time * flow * (lean / tall) * 0.8; // o vento leva os rolos para o lado para onde a coluna verga
    for (let row = Math.max(0, Math.ceil(peak)); row < Math.min(height, floor); row++) {
      const along = (floor - row) / tall, girth = lerp(from, to, along), head = 1 - Math.min(1, (row - peak) / girth);
      const half = Math.max(1, girth * Math.sqrt(1 - head * head)); // de cabeça redonda
      const middle = x + along * along * lean + Math.sin(time * 0.7 - along * 7) * (3 + along * 10) * Math.min(1, tall / 200);
      for (let column = Math.max(0, Math.round(middle - half)), last = Math.min(width, middle + half); column < last; column++) {
        const across = (column - middle) / half, seat = (column - x) * (1 - along * 0.35) + 40 - drift, line = row * 0.9 + time * flow;
        const puff = cloudAt(seat, line);
        if (puff * 2.1 - across * across * 0.9 - along * thin < BAYER[(row & 3) * 4 + (column & 3)] * 0.05 + 0.1) continue;
        const light = puff - cloudAt(seat - 4, line - 4);
        const tone = along < 0.2 && light < -0.07 ? 3 : light > 0.05 ? 0 : light > -0.06 ? 1 : 2;
        pixels[row * width + column] = tones[tone];
      }
    }
  };

  // Escuro da terra maciça a tantos px do chão: é o que o motor daria a ela se não houvesse ali um vão, aberto ou tapado
  const gloomAt = (depth, dark, dot) => Math.min(4, Math.floor(dark * 0.7 * clamp(1 - (15 - (2.6 * depth) / 8) / 10.8, 0, 1) + dot / 16));

  // --- Engenhocas de cenário: não mexem com ninguém, só dão vida e luz -----------------------------------------------------

  const near = (x, y, { hero }, reach) => clamp(1 - Math.hypot(hero.x - x, hero.y - y) / reach, 0, 1);
  const drawGlowworms = (frame, x, height, ember, { lens, time, world }) => {
    const lit = 0.35 + 0.65 * smoothstep(near(x, height, world, 260) * 1.6), beat = 1 + Math.sin(time * 1.9 + x) * 0.07;
    const left = lens.column(x), row = lens.row(height);
    shine(frame, left, row, 96 * (0.72 + lit * 0.5) * beat);
    glowAround(frame, left, row, 96 * (0.62 + lit * 0.3), ember ? TINT.fire : TINT.water, 0.5);
    for (let i = 0; i < 11; i++) {
      const column = left + Math.round((grain(i, x) - 0.5) * 34), line = row + Math.round((grain(x, i) - 0.5) * 24);
      const isUp = Math.sin(time * 2.3 + i * 1.7) > -0.3;
      if (isUp && i % 3 === 0) for (const [dx, dy] of CROSS) frame.set(column + dx, line + dy, ember ? COLOR.fireDark : COLOR.extra16);
      frame.set(column, line, ember ? (isUp ? COLOR.fireLight : COLOR.fire) : isUp ? COLOR.glowCore : COLOR.glow);
    }
  };
  const PANE_LIGHTS = [[COLOR.extra15, COLOR.extra15], [COLOR.glow, COLOR.extra16], [COLOR.glowCore, COLOR.glow]]; // [miolo, beirada]
  const gadgets = {
    // Janelas de uma torre de cupim: brasas verdes que acendem quando o tatu passa. De "low" a "high", em "count" lugares
    meteoroJanelas: {
      create: ({ x, width, low, high, count }) => ({
        x, width, height: (low + high) / 2,
        panes: Array.from({ length: count }, (_, i) => [
          Math.round(width * (0.2 + 0.6 * grain(x + i * 7, 5))), Math.round(lerp(low, high, (i + 0.3 + grain(x, i) * 0.4) / count)),
          4 + Math.floor(grain(i, x) * 3), i,
        ]),
      }),
      draw: (frame, item, { lens, time, world }) => {
        const { x, width, height, panes } = item, lit = smoothstep(near(x + width / 2, height, world, 330) * 1.8);
        shine(frame, lens.column(x + width / 2), lens.row(height), 34 + lit * 44);
        for (const [across, y, tall, i] of panes) {
          const left = lens.column(x + across), foot = lens.row(y), glow = lit * 1.3 - i * 0.05 + Math.sin(time * 1.8 + i * 2.1) * 0.18;
          const level = glow > 0.75 ? 2 : glow > 0.25 ? 1 : 0; // apagada, morna ou acesa
          for (let k = -1; k <= tall; k++) for (let j = -2; j <= 2; j++) {
            const isTip = k > tall - 2, isPane = k >= 0 && k < tall && Math.abs(j) < (isTip ? 1 : 2);
            const light = PANE_LIGHTS[level][j || (isTip && level > 1) ? 1 : 0], sill = k < 0 || j > 1 ? COLOR.moundLight : COLOR.moundDark;
            if (isPane || Math.abs(j) < 2 || k < tall - 1) frame.set(left + j, foot - k, isPane ? light : sill);
          }
        }
      },
    },
    // Luzes das galerias: punhados de larvas na parede ou, com "ember", rachaduras em brasa, um em cada lugar de "spots" ([x, on, up]).
    // Clareiam mais quando ele chega perto
    meteoroLume: {
      create: ({ x, spots, ember = false }, ground) => ({
        x: x - 90, width: spots.at(-1)[0] - x + 180, height: standHeight(ground, { x, on: spots[0][1], up: 34 }), ember,
        spots: spots.map(([at, on, up = 34]) => [at, standHeight(ground, { x: at, on, up })]),
      }),
      draw: (frame, { spots, ember }, stage) => {
        for (const [x, height] of spots) if (isSeen(frame, stage, x - 90, 180)) drawGlowworms(frame, x, height, ember, stage);
      },
    },
    // Terra que esconde uma câmara: some quando o tatu está lá dentro. Vai de "low" a "high"
    meteoroTampa: {
      front: true,
      create: ({ x, width, low, high }) => ({ x, width, height: low, high, clear: 0 }),
      step: (item, { hero }, dt) => {
        const isInside = hero.x > item.x - 4 && hero.x < item.x + item.width + 4 && hero.y > item.height - 12 && hero.y < item.high + 4;
        return { ...item, clear: approach(item.clear, isInside ? 1 : 0, dt * 4) };
      },
      draw: (frame, { x, width, height, high, clear }, { lens, dark, level }) => {
        const left = lens.column(x), { pixels, shade } = frame, gone = clear * 17, earth = [COLOR.soilDark, COLOR.soilDeep, COLOR.burrow];
        for (let column = Math.max(0, left), end = Math.min(frame.width, left + width); column < end; column++) {
          const top = lens.base - Math.round(heightOn(level.ground, column + lens.left));
          for (let row = Math.max(0, lens.row(high)), last = Math.min(frame.height, lens.row(height)); row < last; row++) {
            const dot = BAYER[(row & 3) * 4 + (column & 3)], at = row * frame.width + column, depth = row - top;
            const wave = cloudAt((column - left) * 0.4, depth * 0.5) * 11;
            if (dot < gone) continue;
            pixels[at] = wave % 1 < 0.12 ? COLOR.soil : ramp(column, row, (depth - 34) / 84, earth, 0.2);
            shade[at] = gloomAt(depth, dark, dot);
          }
        }
      },
    },
    // Coruja que não liga para ninguém: olha para "looks", pisca e balança a cabeça. Quando alguém cava ali, ela pula de alegria
    meteoroCoruja: {
      create: ({ x, on, looks }, ground) => (
        { x: x - 7, width: 15, height: standHeight(ground, { x, on }), isLeft: looks < x, beat: grain(x, 4) * 5 }
      ),
      draw: (frame, { x, height, isLeft, beat }, { lens, time, world: { signals } }) => {
        const moment = (time + beat) % 4.2, pose = SPRITES[moment < 0.16 ? 'meteoroCoruja2' : 'meteoroCoruja1'];
        const sprite = isLeft ? mirrorOf(pose) : pose;
        const hop = signals['meteoro-cava1'] === undefined ? 0 : Math.round(Math.abs(Math.sin(time * 7 + beat)) * 6);
        frame.blit(sprite, lens.column(x), lens.row(height) + 2 - sprite.height - hop + (!hop && moment > 2.6 && moment < 3.3 ? 1 : 0));
      },
    },
    // O montinho para onde elas olham: afunda à medida que o tatu cava, e some com o remendo "until"
    meteoroMonte: {
      create: ({ x, on, until }, ground) => ({ x: x - 18, width: 36, height: standHeight(ground, { x, on }), until, dug: 0 }),
      step: (item, { hero }) => {
        const isDug = item.dug < 2 && hero.digging > [0.16, 0.34][item.dug] && Math.abs(hero.x - item.x - 18) < 40, dug = item.dug + 1;
        return isDug ? { item: { ...item, dug }, events: [{ type: 'signal', id: `meteoro-cava${dug}` }] } : item;
      },
      draw: (frame, { x, height, until, dug }, { lens, world: { opened } }) => {
        if (opened[until] !== undefined) return;
        const pile = SPRITES.meteoroMonte, left = lens.column(x), top = lens.row(height) + 2 - pile.height, sunk = dug * 5;
        for (let row = sunk; row < pile.height; row++) for (let column = 0; column < pile.width; column++) {
          const color = pile.pixels[(row - sunk) * pile.width + column];
          if (color) frame.set(left + column, top + row, color);
        }
      },
    },
  };

  // Facho da torre-lanterna: gira devagar, como o de um farol, e só aparece contra o céu. Sem o ovo "egg" no lugar, a parede em x = "wall"
  // racha e, menos de um segundo depois, abre: é a saída, para o lado das copas
  gadgets.meteoroFacho = {
    create: ({ x, y, wall, plug, egg }) => ({ x: x - 360, width: 720, height: y, far: true, wall, plug, egg, since: 0 }),
    step: (item, { eggs, opened }, dt) => {
      if (!eggs.includes(item.egg) || opened[item.plug] !== undefined) return item;
      const since = item.since + dt, at = { x: item.wall, y: item.height };
      if (since < 0.8) return { ...item, since };
      return { item, events: [{ type: 'open', plug: item.plug, quiet: true }, { type: 'crash', at, skin: 'barro' }] };
    },
    draw: (frame, { x, height }, { lens, time }) => {
      const middle = lens.column(x + 360), row = lens.row(height), turn = Math.cos(time * 0.55), side = Math.sign(turn);
      const reach = 60 + 290 * Math.abs(turn), { width, height: tall, pixels } = frame;
      for (let n = 60; n < reach; n++) {
        const column = middle + side * n, half = Math.round(9 + n * 0.13), axis = row + Math.round(n * 0.1); // o facho desce um pouco
        const most = (0.46 * (1 - n / reach) + 0.12) * 16;
        if (column < 0 || column >= width) continue;
        for (let y = Math.max(axis - half, 0), last = Math.min(axis + half, tall - 1); y <= last; y++) {
          const isLit = BAYER[(y & 3) * 4 + (column & 3)] < most - (Math.abs(y - axis) / half) * 3.2;
          if (isLit) pixels[y * width + column] = COLOR.extra16;
        }
      }
      shine(frame, middle, row, 120);
    },
  };

  // As rachaduras na parede da lanterna, que se espalham até ela abrir. Na frente de tudo, para se ver de dentro
  gadgets.meteoroRacha = {
    front: true,
    create: ({ x, y }) => ({ x: x - 10, width: 20, height: y }),
    draw: (frame, { x, height }, { lens, world: { items } }) => {
      const since = items.find(({ kind }) => kind === 'meteoroFacho')?.since ?? 0, middle = lens.column(x + 10), row = lens.row(height);
      for (let i = 0; since && i < 5; i++) for (let k = 0; k < since * 44; k++) {
        const angle = -2.6 + i * 1.3 + Math.sin(k * 0.5 + i) * 0.5, across = Math.round(Math.cos(angle) * k * 0.28);
        frame.set(middle + across, row + Math.round(Math.sin(angle) * k * 0.8), k % 4 ? COLOR.glow : COLOR.glowCore);
      }
    },
  };

  const STEAM = [COLOR.white, COLOR.extra5, COLOR.extra4, COLOR.fireLight];
  const skins = {
    // Bafo morno que sobe pela chaminé da torre: grãos de luz e fiapos claros
    sopro: (frame, item, { lens, time }) => {
      const left = lens.column(item.x), foot = lens.row(item.height);
      if (METEORO_PAISAGEM.isBurnt(item.x)) { // na terra queimada, o que sobe é vapor
        const { width, tall } = item, x = left + width / 2, shape = { from: width * 0.4, to: width * 0.62, lean: 0 };
        drawPlume(frame, { x, floor: foot + 2, tall, shown: 1, ...shape, flow: 210, thin: 0.75, tones: STEAM }, time);
        shine(frame, x, foot - 20, 60);
        return;
      }
      for (let i = 0; i < item.tall / 7; i++) {
        const along = (time * (0.55 + grain(i, 3) * 0.5) + grain(i, 8)) % 1;
        const column = left + Math.round(grain(i, 5) * (item.width - 4) + 2 + Math.sin(along * 14 + i) * 3);
        const row = foot - Math.round(along * item.tall), long = i % 3 ? 1 : 7, mote = i % 2 ? COLOR.glow : COLOR.glowCore;
        for (let k = 0; k < long; k++) if (k % 3 < 2) frame.set(column, row + k, long > 1 ? COLOR.extra16 : mote);
      }
    },
    // Flor-de-coco gigante: chapéu aceso, que afunda e solta esporos quando alguém quica
    cogumelo: (frame, item, { lens, time }) => {
      const squash = item.squash > 0 ? Math.round(Math.sin(item.squash * 25) * 4) : 0, middle = lens.column(item.x + item.width / 2);
      const floor = lens.row(item.height), top = floor - item.tall + squash, half = item.width / 2 + 3;
      shine(frame, middle, top + 6, 74 + Math.sin(time * 1.6 + item.x) * 5);
      for (let row = top + 6; row <= floor; row++) for (let i = -4; i <= 4; i++) {
        const wide = 3 + ((row - top) / item.tall) * 1.6;
        if (Math.abs(i) <= wide) frame.set(middle + i, row, i > wide - 2 ? COLOR.glowCore : i < -wide + 2 ? COLOR.leaf : COLOR.leafLight);
      }
      for (let i = -Math.floor(half); i <= half; i++) {
        const high = Math.round(Math.sqrt(1 - (i / (half + 0.5)) ** 2) * (15 - squash)), spot = grain((i + 40) >> 2, 7) > 0.7;
        const gill = i % 3 ? COLOR.glow : COLOR.glowCore;
        const cap = i > half * 0.35 ? COLOR.leafLight : i > -half * 0.5 ? COLOR.extra16 : COLOR.leaf;
        for (let k = -2; k < high; k++) {
          const isSpot = spot && k > 3 && k < high - 4;
          frame.set(middle + i, top + 9 - k, k < 0 ? gill : k > high - 3 ? COLOR.glowCore : isSpot ? COLOR.white : cap);
        }
      }
      for (let n = 0; n < (squash ? 14 : 5); n++) { // esporos
        const along = (time * (0.25 + grain(n, 2) * 0.3) + grain(n, item.x)) % 1;
        const across = Math.round((grain(n, 9) - 0.5) * item.width * 1.3);
        frame.set(middle + across, top - Math.round(along * 40), along < 0.6 ? COLOR.glow : COLOR.extra16);
      }
    },
    // Vapor que sobe das fendas. Antes de soprar, a boca borbulha por quase um segundo
    vapor: (frame, item, { lens, time }) => {
      const x = lens.column(item.x + item.width / 2), floor = lens.row(item.height) + 2, isNear = item.every - (item.moment ?? 0) < 0.8;
      const plume = item.blowing
        ? { tall: item.tall + 20, shown: Math.min(1, (item.moment ?? 1) * 5), to: 26, flow: 260, thin: 0.5 }
        : { tall: isNear ? 34 : 14, shown: 1, to: 14, flow: 60, thin: 0.9 };
      drawPlume(frame, { x, floor, from: 9, lean: 6, tones: STEAM, ...plume }, time);
      shine(frame, x, floor - 10, 44);
    },
  };

  return {
    drawPlume, glowAround, gloomAt, ledges, skins, gadgets, shelter: paintDen,
    obstacles: {
      small: [{ sprite: 'meteoroCupinA', breakable: true }, 'meteoroSeixo'],
      large: ['meteoroCanela', { sprite: 'meteoroCupinC', breakable: true }],
      mound: ['A', 'B', 'C'].map((size) => ({ sprite: `meteoroCupin${size}`, breakable: true })),
    },
  };
})();
