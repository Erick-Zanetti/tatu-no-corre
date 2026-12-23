/* =====================================================================================================
   BICHOS DA VEREDA ALAGADA: aves, jacaré, capivara a nado, piranha, cágado, sapo, peixes e os três filhotes
   ===================================================================================================== */

const BICHOS_VEREDA = (() => {
  // Fecha com um contorno escuro tudo o que já está pintado
  const outline = (raster) => {
    const { width, height } = raster, closed = new Raster(width, height);
    closed.pixels.set(raster.pixels);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (!raster.get(x, y) && CROSS.some(([dx, dy]) => raster.get(x + dx, y + dy))) closed.set(x, y, COLOR.ink);
    }
    return closed;
  };
  const outlined = (width, height, paint, seed) => Object.assign(() => outline(drawing(width, height, paint, seed)()), { width, height });

  // --- Aves ----------------------------------------------------------------------------------------------

  // Garça (28x40): w branco, l e d as sombras, y bico e k pernas. A cabeça e o pescoço são uma parte e o corpo, outra
  const EGRET = { '#': 'ink', w: 'white', l: 'cloudLight', d: 'cloud', y: 'bloomCore', o: 'canaryHead', k: 'birdDark' };
  const EGRET_HEAD = [
    '...................####.....',
    '..................#wwww##...',
    '.................#www#wyy##.',
    '.................#wwwwwyyoo#',
    '.................#lwwwwyo##.',
    '................#lwww###....',
    '................#lww#.......',
    '................#lwww#......',
    '.................#lwww#.....',
    '..................#lwww#....',
    '...................#lww#....',
    '...................#lww#....',
    '...................#lww#....',
    '..................#lwww#....',
  ];
  const EGRET_BODY = [
    '.......#######...#lwww#.....',
    '.....##wwwwwww###lwwww#.....',
    '...##wwwwwwwwwwwwwwwww#.....',
    '..#wwwwwwwwwwwwwwwwwww#.....',
    '.#wwwwwwllwwwwwwwwwwww#.....',
    '.#wwwllwwwwwwwwwwwwww#......',
    '#wwllwwwwllwwwwwwwwww#......',
    '#wllwwllwwwwwllwwwww#.......',
    '#ddllwwwwllwwwwwwww#........',
    '.##dddllwwwwwwwwll#.........',
    '...###ddddlllllld#..........',
    '......####dddddd#...........',
    '..........#kkkk#............',
    '...........k..k.............',
    '...........k..k.............',
    '...........k..k.............',
    '...........k..k.............',
    '...........kk.kk............',
    '............k..k............',
    '...........k..k.............',
    '...........k..k.............',
    '...........k..k.............',
    '...........k..k.............',
    '...........k..k.............',
    '...........k..k.............',
    '..........kkk.kkk...........',
  ];

  // Garça zangada (52x46): as asas para o alto e, no outro quadro, abertas. O corpo é o mesmo, 12 px para dentro
  const PLUMES = {
    up: { far: [0.5, 1.15, 21], near: [1.75, 2.75, 27] }, // rumo da primeira e da última pena, e o comprimento
    open: { far: [-0.35, 0.35, 22], near: [2.75, 3.6, 25] },
  };
  const EGRET_TRUNK = EGRET_BODY.slice(0, 12), EGRET_LEGS = EGRET_BODY.slice(12);
  const angryEgret = ({ far, near }) => () => {
    const bird = outlined(52, 46, (brush) => {
      const wing = ([from, to, length], x, y, tones) => {
        for (let n = 0; n < 11; n++) {
          const angle = lerp(from, to, n / 10), reach = length * (0.72 + 0.28 * Math.sin((n / 10) * Math.PI));
          const tip = [x + Math.cos(angle) * reach, y - Math.sin(angle) * reach];
          brush.limb([[x + (n - 5) * 0.8, y], tip], 4, 2, n % 3 ? tones[0] : tones[1], tones[1]);
        }
      };
      const tones = Object.fromEntries(Object.entries(EGRET).map(([letter, name]) => [letter, COLOR[name]]));
      wing(far, 30, 27, [COLOR.cloudLight, COLOR.cloud]);
      brush.stamp({ axis: 0, rows: EGRET_TRUNK }, 12, 31, tones);
      brush.stamp({ axis: 0, rows: EGRET_HEAD }, 12, 19, tones);
      wing(near, 25, 27, [COLOR.white, COLOR.cloudLight]);
    })();
    bird.blit(sprite(EGRET, EGRET_LEGS), 12, 32); // as pernas, finas, não levam contorno
    return bird;
  };

  // Tuiuiú (38x48): o maior de todos. Pescoço e cabeça pretos, papo vermelho e um bico do tamanho de um facão
  const STORK = { '#': 'ink', w: 'white', l: 'cloudLight', d: 'cloud', k: 'birdDark', K: 'bird', r: 'hatRed', R: 'hatRedDark', e: 'white' };
  const STORK_LEVEL = [
    '.................#####................',
    '...............##KKKKK##..............',
    '..............#KKkkkkkkk#.............',
    '..............#Kkkkekkkkk#########....',
    '..............#kkkkkkkkkkkKKKKKKKK###.',
    '..............#kkkkkkkkkkkkkkkkkkkkkk#',
    '...............#kkkkkkkk#########kk##.',
    '...............#Kkkkkk##.........##...',
    '...............#Kkkkk#................',
    '...............#Kkkkk#................',
    '...............#Kkkkk#................',
    '..............#Kkkkkk#................',
    '..............#Kkkkkk#................',
    '..............#kkkkkk#................',
  ];
  const STORK_DOWN = [
    '......................................',
    '......................................',
    '......................................',
    '................######................',
    '..............##KKKKKK##..............',
    '.............#KKkkkkkkkk#.............',
    '.............#Kkkkkekkkkk#............',
    '.............#Kkkkkkkkkkkk##..........',
    '.............#Kkkkk#kkkkkkKK#.........',
    '.............#Kkkkk.##kkkkkKK#........',
    '..............#kkkk#..#kkkkkKK#.......',
    '..............#kkkkk#..#kkkkkKK#......',
    '..............#Kkkkk#...##kkkkk#......',
    '..............#kkkkkk#....##kkkk#.....',
  ];
  const STORK_BODY = [
    '..............#rrrrrr#................',
    '..............#rrRrrr#................',
    '.............#rrrrrrr#................',
    '........######rRrrrrR#................',
    '.....###wwwwwwRRRRRRw#................',
    '...##wwwwwwwwwwwwwwww##...............',
    '..#wwwwwwwwwwwwwwwwwwww#..............',
    '.#wwwwwwwwwwwwwwwwwwwww#..............',
    '.#wwwwlllwwwwwwwwwwwwww#..............',
    '#wwwllwwwwwwllwwwwwwwww#..............',
    '#wwllwwwwlllwwwwwwwwwww#..............',
    '#wllwwwllwwwwwwwwwwwww#...............',
    '#ldlwwwwwwwllwwwwwwwww#...............',
    '.#ddllllwwwwwwwwwwwww#................',
    '..##dddllllwwwwwwwll#.................',
    '....###dddddllllldd#..................',
    '.......####ddddddd#...................',
    '...........#kk#kk#....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '...........KKK.KKK....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '............kk.kk.....................',
    '...........kkkkkkkk...................',
  ];

  // Martim-pescador (18x16), de vigia na ponta do mastro
  const KINGFISHER = {
    '#': 'ink', b: 'hatWool', B: 'hatWoolLight', D: 'hatWoolDark', w: 'white', o: 'canaryHead', k: 'birdDark', y: 'beak',
  };
  const FISHER = [
    '....#.##.#........',
    '...#B#BB#B##......',
    '...#BBbbbbbb#.....',
    '..#Bbbbbbb#b####..',
    '..#bbbbbbwwyyyyy#.',
    '..#bbbbbwwwykkk#..',
    '...#wwwwwww###....',
    '..#BbbbooowwW#....',
    '.#BbbbbbooooW#....',
    '.#bbbbbbbooow#....',
    '.#DbbbbbbwwW#.....',
    '#DDDbbbbwwW#......',
    '#D#DDDbwWW#.......',
    '.#.#DD###.........',
    '....##kk..........',
    '......kk..........',
  ].map((row) => row.replaceAll('W', 'w'));

  // --- Bichos da água ----------------------------------------------------------------------------------------

  const CAPY = {
    '#': 'ink', w: 'white', d: 'capyDark', m: 'capy', l: 'capyLight', y: 'canary', Y: 'canaryLight', g: 'canaryWing', b: 'finchBeak',
  };
  // Capivara a nado (48x21), com um suiriri de carona
  const SWIMMER = [
    '..........###...................................',
    '.........#YYY#..................................',
    '.........#Y#yb#...................##............',
    '........#gyyy#...................#lm###.........',
    '.......#ggyyy#..................##ml#ll###......',
    '.......##gyy#..................#llllllllll##....',
    '.........#b#..................#llllllllllllm#...',
    '......#########..............#llll##llllllmmm#..',
    '...###lllllllll####.........#lllllw#lllllmmmd#..',
    '.##mllllllllllllllll###...##lllllllllllllmmm#d#.',
    '#mmmmllllllmmlllllllllmm##mmllllllllllmmmmmmmd#.',
    '#dmmmmmmmmmmmmmmmllmmmmmmmmmmmmmmmmmmmmmmmddd#..',
    '#ddmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdd#######...',
    '.#ddmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmdd#...........',
    '..##dddmmmmmmmmmmmmmmmmmmmmmmmdddd##............',
    '....##dddddddddddddddddddddddd###...............',
    '......#dmmd#####dmmd######dmmd#.................',
  ];
  const PADDLE = [
    '......#dmmd#...#dmmd#....#dmmd#.................',
    '......#dmd#.....#dmd#.....#dmd#.................',
    '......#dd#.......#dd#......#dd#.................',
    '.......##.........##........##..................',
  ];
  const PADDLE_BACK = [
    '.....#dmmd#....#dmmd#...#dmmd#..................',
    '....#dmd#.....#dmd#....#dmd#....................',
    '....#dd#......#dd#.....#dd#.....................',
    '.....##........##.......##......................',
  ];

  const PIRANHA = { '#': 'ink', w: 'white', m: 'rock', l: 'rockLight', d: 'rockDark', r: 'canaryHead', R: 'hatRed' };
  const BITE = [
    '.........#####..........',
    '.......##ddddd##........',
    '#....##ddmmmmmdd##......',
    '##..#dmmmmmmmmmmmd##....',
    '#d##mmlmmmlmmmmmmmmd#...',
    '#dmmmmmmlmmmlmmm##mmd#..',
    '.#mmlmmmmmlmmmm#ww#mmd#.',
    '.#mmmmlmmmmmmmm#w##mmm#.',
    '.#mmmmmmmlmmmmmm##mm###.',
    '#mmmrrmmmmmmmmmmmmm#w#..',
    '#m##rrrrrmrrrmrrrr#w#w..',
    '##..#rrrrrrrrrrrrrr####.',
    '#....#RrrrrrrrrrrrrR#...',
    '......##RrrrrrrrrR##....',
    '........##RRRRR##.......',
    '..........##RR#.........',
    '............##..........',
  ];
  const BITE_SHUT = [
    '.........#####..........',
    '.......##ddddd##........',
    '.....##ddmmmmmdd##......',
    '....#dmmmmmmmmmmmd##....',
    '##.#mmlmmmlmmmmmmmmd#...',
    '#d#mmmmmlmmmlmmm##mmd#..',
    '#dmmlmmmmmlmmmm#ww#mmd#.',
    '#dmmmmlmmmmmmmm#w##mmm#.',
    '#mmmmmmmmlmmmmmm##mmmm#.',
    '#mmmrrmmmmmmmmmmmm#w#w#.',
    '#m#rrrrrrmrrrmrrrr####..',
    '##.#rrrrrrrrrrrrrrrr#...',
    '....#RrrrrrrrrrrrrR#....',
    '.....##RrrrrrrrrR##.....',
    '.......##RRRRRR##.......',
    '.........##RR##.........',
    '...........##...........',
  ];

  // Tracajá tomando o último sol (24x13) e sapo de folha (18x13), que de vez em quando infla o papo
  const TURTLE = {
    '#': 'ink', d: 'grassDark', m: 'grass', l: 'grassLight', s: 'extra10', S: 'extra9', y: 'bloomCore', w: 'white', c: 'extra12',
  };
  const BASKER = [
    '.......######...........',
    '.....##llllll##.........',
    '....#lldlllldll#..###...',
    '...#mldmmllmdmll##SSS#..',
    '..#mmdmmmmmmdmml#SSw##..',
    '..#mdmmmmmmmmdmm#SSSyy#.',
    '.#mddddddddddddm#sSSS#..',
    '.#ddmmmddmmmddmdsSs##...',
    '.#cccccccccccccccc#.....',
    '..#################.....',
    '..#SsS#.....#SsS#.......',
    '...###.......###........',
  ];
  const FROG = { '#': 'ink', d: 'leafDark', m: 'leaf', l: 'leafLight', w: 'white', c: 'eggLight', C: 'egg', o: 'canaryHead' };
  const CROAK = [
    '...........###....',
    '..........#ww#....',
    '....#####.#w##....',
    '..##lllll##ll##...',
    '.#lllmmllllllll#..',
    '.#mlmmmmmllllll##.',
    '#mmmmdmmmmcccccc#.',
    '#mmdmmdmmccccccC#.',
    '#dmmdmmdmcccccC#..',
    '.#dmmdd#dmccCC#...',
    '.#ddmm#.#dm##.....',
    '.#oo####oo#.......',
    '..###..###........',
  ];
  const CROAK_WIDE = [
    '...........###....',
    '..........#ww#....',
    '....#####.#w##....',
    '..##lllll##ll##...',
    '.#lllmmllllllll#..',
    '.#mlmmmmmllllll##.',
    '#mmmmdmmmmcccccc#.',
    '#mmdmmdmmcccccccc#',
    '#dmmdmmdmccccccCC#',
    '.#dmmdd#dccccccC#.',
    '.#ddmm#.#cccCCC#..',
    '.#oo####oo#####...',
    '..###..###........',
  ];

  // --- Jacaré --------------------------------------------------------------------------------------------
  // Pisa-se na linha 9 do desenho, do 26 ao 110. À esquerda fica a cauda e, à direita, o focinho, que passam da plataforma

  const CAIMAN = deepFreeze({
    width: 138, height: 38, back: 9, tail: 26,
    top: [[0, 17], [8, 14], [26, 9], [58, 8], [92, 9], [98, 11], [103, 9], [112, 10], [121, 14], [130, 15], [137, 18]],
    base: [[0, 18], [10, 20], [26, 23], [44, 27], [72, 28], [90, 25], [98, 23], [108, 24], [124, 23], [133, 22], [137, 19]],
  });

  const caimanSkin = (x, y, depth) => {
    if (depth > 0.7) return (x + y) % 6 === 0 ? COLOR.extra9 : COLOR.extra12;
    if (y < 2) return COLOR.extra9;
    const band = Math.sin(x * 0.4 - y * 0.35) + Math.sin(x * 0.13) * 0.4;
    return band > 0.75 && depth < 0.58 ? COLOR.extra11 : depth < 0.3 && (x * 3 + y * 5) % 7 === 0 ? COLOR.extra9 : COLOR.extra10;
  };

  // Cabeça: olho em cima do crânio, narina na ponta e a linha da boca, que sobe num sorriso, com os dentes de fora
  const paintCaimanHead = (brush, low, isShut) => {
    brush.oval(105, 7 + low, 5, 4, (distance, across, down) => (down < -0.2 ? COLOR.extra9 : COLOR.extra10));
    if (isShut) brush.line(102, 107, 7 + low, COLOR.ink);
    else {
      brush.disc(106, 7 + low, 2, COLOR.bloomCore); brush.put(107, 7 + low, COLOR.ink); brush.put(107, 6 + low, COLOR.ink);
      brush.put(105, 5 + low, COLOR.white);
    }
    brush.oval(131, 14 + low, 3, 2, COLOR.extra10); brush.put(132, 13 + low, COLOR.ink);
    brush.limb([[136, 19 + low], [122, 19 + low], [110, 20 + low], [102, 18 + low], [100, 16 + low]], 1, 1, COLOR.ink);
    for (let x = 107; x < 134; x += 5) { brush.put(x, 20 + low, COLOR.white); brush.put(x, 21 + low, COLOR.white); }
  };

  // "beat" vai de 0 a 3 e balança a cauda e as patas; "isShut" é o aviso: ele fecha o olho e abaixa a cabeça
  const caiman = (beat, isShut) => outlined(CAIMAN.width, CAIMAN.height, (brush) => {
    const swing = [0, 1, 0, -1][beat], low = isShut ? 3 : 0;
    for (const [x, side] of [[42, 1], [86, -1]]) {
      brush.limb([[x, 23], [x - 2 + swing * side * 2, 30], [x + 3 + swing * side * 3, 34]], 7, 4, COLOR.extra10, COLOR.extra11);
    }
    for (let x = 0; x < CAIMAN.width; x++) {
      const sway = Math.round(swing * 2 * Math.max(0, 1 - x / 34) ** 1.4 + low * smoothstep((x - 90) / 14));
      const top = Math.round(heightOn(CAIMAN.top, x)) + sway, base = Math.round(heightOn(CAIMAN.base, x)) + sway;
      for (let y = top; y <= base; y++) brush.put(x, y, caimanSkin(x, y - top, (y - top) / (base - top + 1)));
      // cristas das costas
      if (x > 2 && x < 94) for (let k = 0; k < [1, 3, 2, 0, 0, 0][x % 6]; k++) brush.put(x, top - 1 - k, k ? COLOR.extra9 : COLOR.extra11);
    }
    paintCaimanHead(brush, low, isShut);
  });

  // --- Sucuri ----------------------------------------------------------------------------------------------
  // Do tamanho das que se contam em roda de pescador. O corpo é um tubo só: cada volta dele é um desenho, que emenda no da volta seguinte
  // embaixo d'água. As alturas são medidas da tona, para cima

  const SNAKE = deepFreeze({
    step: 104,           // de uma volta à outra
    flat: 54,            // o pedaço das costas em que se pisa
    low: -24, high: 46,  // altura das costas no fundo e no alto da onda
    trough: -50,         // de onde as voltas sobem
    girth: 23, bend: 12, // grossura do corpo, e o raio da curva que liga uma volta à outra
  });

  // Escama: "along" corre pelo comprimento, a partir do meio do desenho; "across" vai da barriga (-1) às costas (1), e "light" diz quanto
  // aquele lado do tubo olha para o sol
  const snakeSkin = (along, across, light) => {
    const spot = wrap(along + 15, 30) - 15, ring = wrap(along, 30) - 15; // manchas das costas e, entre elas, as pintas do flanco
    if ((spot / 9) ** 2 + ((across - 0.42) / 0.46) ** 2 < 1) return light > 0.62 && spot > 3 ? COLOR.extra11 : COLOR.burrow;
    if (across < -0.62) return Math.abs(wrap(along, 5) - 2) < 0.6 ? COLOR.extra9 : COLOR.extra12;
    const eye = (ring / 5) ** 2 + ((across + 0.24) / 0.3) ** 2;
    if (eye < 1) return eye < 0.4 ? COLOR.hatGold : COLOR.burrow;
    return light > 0.42 ? COLOR.extra9 : light > -0.3 ? COLOR.extra10 : COLOR.extra11;
  };

  // Corpo roliço ao longo de um traçado; as costas ficam à esquerda de quem vai por ele. "girthAt" dá a grossura em cada parte do
  // caminho, de 0 a 1, e "twistAt", quanto o bicho está torcido ali: 1 é de costas para cima e -1, de barriga
  const paintBody = (brush, path, girthAt, twistAt = () => 1) => {
    const reach = path.reduce((sum, [x, y], i) => sum + (i ? Math.hypot(x - path[i - 1][0], y - path[i - 1][1]) : 0), 0);
    let along = -reach / 2;
    path.slice(1).forEach(([x, y], i) => {
      const [fromX, fromY] = path[i], length = Math.hypot(x - fromX, y - fromY), share = along / reach + 0.5, twist = twistAt(share);
      const upX = (y - fromY) / length, upY = -(x - fromX) / length, half = girthAt(share) / 2;
      for (let step = 0; step < length; step += 0.5) for (let side = -half; side <= half; side += 0.5) {
        const across = side / half, light = across * (upX * 0.55 - upY * 0.75);
        brush.put(
          lerp(fromX, x, step / length) + upX * side, lerp(fromY, y, step / length) + upY * side,
          snakeSkin(along + step, across * twist, light),
        );
      }
      along += length;
    });
  };
  // Traçado curvo que passa por todos os pontos dados
  const curveThrough = (points) => points.slice(1).flatMap((to, i) => {
    const from = points[i], before = points[i - 1] ?? from, after = points[i + 2] ?? to;
    return Array.from({ length: 8 }, (_, k) => {
      const t = (k + (i ? 1 : 0)) / (i ? 8 : 7);
      return [0, 1].map((axis) => 0.5 * (
        2 * from[axis] + (to[axis] - before[axis]) * t + (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * t ** 2
        + (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * t ** 3
      ));
    });
  });

  // Uma volta, com as costas a "height" da tona: sobe a prumo, corre deitada e desce. A folha tem a largura exata do passo, e as pontas
  // do corpo passam dela
  const COIL_SHEET = deepFreeze({ width: SNAKE.step, height: 128, tide: 52 }); // "tide": no desenho, a linha da tona
  const coilAt = (height) => outlined(COIL_SHEET.width, COIL_SHEET.height, (brush) => {
    const { step, trough, girth, bend } = SNAKE, middle = step / 2, half = middle - bend, base = COIL_SHEET.tide - trough;
    const tall = height - girth / 2 - trough;
    const arch = Array.from({ length: 61 }, (_, i) => {
      const turn = ((i - 30) / 30) * (Math.PI / 2);
      return [middle + Math.sign(turn) * Math.abs(Math.sin(turn)) ** 0.5 * half, base - tall * Math.cos(turn) ** 0.5];
    });
    const foot = (side) => Array.from({ length: 9 }, (_, i) => {
      const turn = (i / 8) * (Math.PI / 2);
      return [middle + side * (half + bend * (1 - Math.cos(turn)) + (i > 7 ? 4 : 0)), base + bend * Math.sin(turn)];
    });
    paintBody(brush, [...foot(-1).reverse(), ...arch.slice(1, -1), ...foot(1)], () => girth);
  })();

  // O rabo, embaixo d'água: sai da primeira volta, torce-se na curva e se enrola num pau afogado, 182 px adiante. A folha começa 30 px
  // antes da emenda
  const TAIL_TREE = 212;
  const paintSnakeTail = (brush) => {
    const wood = [COLOR.extra15, COLOR.extra16], stump = (...points) => points.map(([aside, y]) => [TAIL_TREE + aside, y]);
    for (const [aside, y, wide] of [[30, 12, 6], [-26, 26, 5], [36, 112, 5]]) {
      brush.limb(stump([0, y + 34], [aside * 0.5, y + 16], [aside, y]), wide, 2, ...wood);
    }
    brush.limb(stump([2, 220], [0, 120], [-3, 60], [2, 22]), 17, 7, ...wood);
    const ring = (y, half) => curveThrough([[4 - half, y - 2], [-half, y + 6], [0, y + 9], [half, y + 14], [half - 3, y + 22]].map(
      ([aside, row]) => [TAIL_TREE + aside, row],
    ));
    paintBody(
      brush, curveThrough([[196, 134], [214, 142], [232, 150], [240, 166], [230, 178], [216, 176]]), (along) => lerp(12, 2, along),
    );
    [[108, 17, 14], [86, 19, 17], [62, 21, 20]].forEach(([y, half, girth]) => (
      paintBody(brush, ring(y, half), (along) => girth * (0.5 + 0.5 * Math.sin(Math.min(1, along * 3, (1 - along) * 3) * Math.PI / 2)))
    ));
    paintBody(
      brush, curveThrough([[34, 12], [22, 13], [11, 24], [13, 40], [30, 52], [80, 62], [136, 66], [196, 68]]), () => SNAKE.girth,
      (along) => clamp(along * 9 - 1, -1, 1),
    );
  };

  // Pescoço e cabeça, saindo da última volta e virados para a direita. Pisa-se na linha "crown", em volta da coluna "middle"
  const SNAKE_HEAD = deepFreeze({ width: 96, height: 128, crown: 9, middle: 48 });
  const paintSnakeHead = (brush, { hasTongue = false, isShut = false }) => {
    const low = isShut ? 5 : 0, face = { top: [[0, 5], [8, 0], [24, 0], [36, 5], [43, 10]], base: [[0, 16], [12, 21], [32, 19], [43, 13]] };
    if (hasTongue) for (const fork of [-3, 3]) {
      brush.limb([[70, 22], [80, 22], [86, 22 + fork]], 2, 1, COLOR.hatRedLight, COLOR.hatRed);
    }
    paintBody(
      brush, curveThrough([[-6, 112], [6, 111], [18, 100], [22, 82], [19, 62], [16, 44 + low], [22, 28 + low], [36, 20 + low]]),
      (along) => lerp(SNAKE.girth, 15, along),
    );
    for (let x = 0; x <= 43; x++) {
      const top = Math.round(heightOn(face.top, x)), base = Math.round(heightOn(face.base, x)), mouth = 15 - Math.round(x * 0.05);
      for (let y = top; y <= base; y++) {
        const isStripe = Math.abs(y - 9 - (24 - x) * 0.12) < 2 && x < 27, isGold = Math.abs(y - 6 - (24 - x) * 0.1) < 1.2 && x < 24;
        brush.put(
          27 + x, 9 + low + y,
          y === mouth && x > 9 ? COLOR.ink : y > mouth ? COLOR.extra12 : isStripe ? COLOR.burrow : isGold ? COLOR.hatGold
            : y - top < 3 ? COLOR.extra9 : COLOR.extra10,
        );
      }
    }
    brush.put(66, 17 + low, COLOR.ink); brush.put(65, 17 + low, COLOR.ink); // a venta
    if (isShut) brush.line(49, 55, 17 + low, COLOR.ink);
    else {
      brush.disc(53, 16 + low, 3.4, COLOR.ink); brush.disc(53, 16 + low, 2.4, COLOR.bloomCore);
      for (let k = -2; k <= 2; k++) brush.put(53, 16 + k, COLOR.ink);
      brush.put(54, 15, COLOR.white);
    }
  };

  // --- Peixes ----------------------------------------------------------------------------------------------

  // Jaú: um bagre enorme que dorme na fossa. É só um vulto, com o olho e os bigodes
  const CATFISH = deepFreeze({
    top: [[14, 21], [30, 16], [58, 11], [66, 3], [76, 10], [100, 9], [126, 13], [138, 20]],
    base: [[14, 23], [30, 27], [58, 32], [98, 35], [126, 31], [138, 23]],
  });
  const paintCatfish = (brush) => {
    for (const rise of [-12, -6, 7, 13]) brush.limb([[17, 22], [8, 22 + rise * 0.6], [1, 22 + rise]], 4, 2, COLOR.extra4, COLOR.extra6);
    for (let x = 14; x < 138; x++) {
      const top = Math.round(heightOn(CATFISH.top, x)), base = Math.round(heightOn(CATFISH.base, x));
      for (let y = top; y <= base; y++) {
        brush.put(x, y, y - top < 2 ? COLOR.extra3 : y - top < 7 || (x * 5 + y * 7) % 23 < 2 ? COLOR.extra4 : COLOR.extra6);
      }
    }
    brush.limb([[92, 30], [80, 38], [74, 39]], 5, 2, COLOR.extra4, COLOR.extra6);
    for (const [reach, fall] of [[152, 6], [148, 14], [138, 17]]) {
      brush.limb([[134, 22], [(134 + reach) / 2 + 3, 22 + fall * 0.3], [reach, 22 + fall]], 1, 1, COLOR.extra4);
    }
    brush.limb([[137, 24], [126, 25], [120, 23]], 1, 1, COLOR.extra5); brush.disc(122, 16, 1.4, COLOR.bloomCore);
    brush.put(123, 16, COLOR.ink);
  };

  // Peixinhos de cardume: piaba, de rabo vermelho, e mato-grosso, todo vermelho com uma pinta preta
  const MINNOW = { w: 'white', l: 'rockLight', r: 'hatRed', R: 'hatRedLight', k: 'ink' };
  const PIABA = ['r..www..', 'rrwwwwkw', '.rrlllw.', 'r..ll...'];
  const TETRA = ['....k...', 'r..RRR..', 'rrRRkRRk', 'rrRRRRRR', 'r..RRR..', '....k...'];

  // --- Filhotes ----------------------------------------------------------------------------------------------

  const BABY_CAIMAN = { '#': 'ink', d: 'extra11', m: 'extra10', l: 'extra9', c: 'extra12', w: 'white', y: 'bloomCore', p: 'bloom' };
  const CAIMAN_BODY = [
    '............####......',
    '...........#wyyl#.....',
    '...........#wy#ll###..',
    '..#.#.#.#.##lyylllll#.',
    '.#d#d#d#d#mlllllllldl#',
    '#mmdmmdmmdmmpllllllll#',
    '.#mmmmmmmmmmmm#w#w##..',
    '..#mlcccccccmmccccc#..',
    '...##ccccccccccc###...',
  ];
  const BABY_TURTLE = {
    '#': 'ink', d: 'leafDark', m: 'leaf', l: 'leafLight', s: 'extra10', S: 'extra9', w: 'white', c: 'extra12', p: 'bloom',
  };
  const TURTLE_BODY = [
    '....#####.........',
    '..##lllll##..###..',
    '.#llmllllml##SSS#.',
    '.#mlmmllmmlm#SSSS#',
    '#mmdmmmmdmmm#Sw#S#',
    '#mdddmmdddmm#Sw#S#',
    '#mmdmmmmdmmmsSSSp#',
    '.#ccccccccccssSS#.',
    '..#############...',
  ];
  const BABY_STORK = { '#': 'ink', w: 'white', l: 'cloudLight', d: 'cloud', k: 'birdDark', K: 'bird', r: 'hatRed', p: 'bloom' };
  const STORK_CHICK = [
    '...#####.........',
    '..#KKkkk#........',
    '.#Kkkw#kk#####...',
    '.#kkkw#kkkkkkk#..',
    '.#kkkkkkk#####...',
    '..#krrrk#........',
    '..#wrrrw##.......',
    '.#wwwwwwww##.....',
    '#lwwwwwwwwww#....',
    '#llwwllwwwwd#....',
    '#dllwwwwwwwd#....',
    '.#dddwwwwdd#.....',
    '..#########......',
  ];

  const HATCHLINGS = {
    veredaFilhoteA1: () => sprite(BABY_CAIMAN, [...CAIMAN_BODY, '...#mm##...#mm##......', '...####....####.......']),
    veredaFilhoteA2: () => sprite(BABY_CAIMAN, [...CAIMAN_BODY, '....#mm##.#mm##.......', '....####..####........']),
    veredaFilhoteB1: () => sprite(BABY_TURTLE, ['.'.repeat(18), ...TURTLE_BODY, '..#SS#...#SS#.....', '...##.....##......']),
    veredaFilhoteB2: () => sprite(
      BABY_TURTLE, [...TURTLE_BODY.map((row) => row), '...#SS#.#SS#......', '...#SS#.#SS#......', '....##...##.......'],
    ),
    veredaFilhoteC1: () => sprite(BABY_STORK, [...STORK_CHICK, '....#kk#kk#......', '.....#k##k#......', '....#kk#kk#......']),
    veredaFilhoteC2: () => sprite(BABY_STORK, ['.'.repeat(17), ...STORK_CHICK.slice(0, 13), '....#kk#kk#......', '....#kk#kk#......']),
  };

  addSprites({
    veredaGarca1: () => sprite(EGRET, compose(28, 40, [[EGRET_BODY, 0, 14], [EGRET_HEAD, 0, 0]])),
    veredaGarca2: () => sprite(EGRET, compose(28, 40, [[EGRET_HEAD, 0, 1], [EGRET_BODY, 0, 14]])),
    veredaTuiuiu1: () => sprite(STORK, compose(38, 48, [[STORK_LEVEL, 0, 0], [STORK_BODY, 0, 14]])),
    veredaTuiuiu2: () => sprite(STORK, compose(38, 48, [[STORK_DOWN, 0, 0], [STORK_BODY, 0, 14]])),
    veredaGarcaVoa1: angryEgret(PLUMES.up), veredaGarcaVoa2: angryEgret(PLUMES.open),
    veredaPiaba: () => sprite(MINNOW, PIABA), veredaMatoGrosso: () => sprite(MINNOW, TETRA),
    veredaMartim: () => sprite(KINGFISHER, FISHER),
    veredaCapivara1: () => sprite(CAPY, [...SWIMMER, ...PADDLE]), veredaCapivara2: () => sprite(CAPY, [...SWIMMER, ...PADDLE_BACK]),
    veredaPiranha1: () => sprite(PIRANHA, BITE), veredaPiranha2: () => sprite(PIRANHA, BITE_SHUT),
    veredaTracaja: () => sprite(TURTLE, BASKER), veredaSapo1: () => sprite(FROG, CROAK), veredaSapo2: () => sprite(FROG, CROAK_WIDE),
    veredaJacare1: caiman(0), veredaJacare2: caiman(1), veredaJacare3: caiman(2), veredaJacare4: caiman(3),
    veredaJacareAviso1: caiman(0, true), veredaJacareAviso2: caiman(2, true),
    veredaJau: drawing(156, 42, paintCatfish), veredaSucuriRabo: outlined(260, 222, paintSnakeTail),
    veredaSucuri1: outlined(SNAKE_HEAD.width, SNAKE_HEAD.height, (brush) => paintSnakeHead(brush, {})),
    veredaSucuri2: outlined(SNAKE_HEAD.width, SNAKE_HEAD.height, (brush) => paintSnakeHead(brush, { hasTongue: true })),
    veredaSucuri3: outlined(SNAKE_HEAD.width, SNAKE_HEAD.height, (brush) => paintSnakeHead(brush, { isShut: true })),
    ...HATCHLINGS,
  });

  return deepFreeze({ CAIMAN, SNAKE, COIL_SHEET, SNAKE_HEAD, outlined, coilAt });
})();
