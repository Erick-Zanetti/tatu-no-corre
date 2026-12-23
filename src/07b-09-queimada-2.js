/* =====================================================================================================
   BIOMA DA QUEIMADA GRANDE, segunda parte: os desenhos pequenos (obstáculos, bichos em fuga e filhotes)
   ===================================================================================================== */

addSprites((() => {
  const { board, beam, WOOD, OLD, STONE, STRAW } = BIOMA_QUEIMADA.kit;
  const COAL = [COLOR.char, COLOR.charDark, COLOR.burrow];

  // --- Obstáculos: todos com contorno escuro, como tudo que se toca ----------------------------------------
  const paintStump = (brush) => { // toco que ainda arde por dentro
    const foot = brush.height - 1;
    for (let k = 0; k < 17; k++) {
      const half = 8 + Math.max(0, 4 - k) * 1.1;
      for (let i = -Math.round(half); i <= half; i++) {
        brush.put(
          14 + i, foot - k,
          i > half - 3 ? COLOR.charLight : (i + 30 + (k >> 2)) % 5 === 0 ? COLOR.burrow : i < -half + 4 ? COLOR.charDark : COLOR.char,
        );
      }
    }
    brush.oval(14, foot - 17, 8, 3, (distance) => (distance > 0.62 ? COLOR.charLight : distance > 0.3 ? COLOR.fire : COLOR.fireLight));
    for (const [x, long] of [[9, 7], [17, 10]]) for (let k = 0; k < long; k++) {
      brush.put(x + (k >> 2), foot - 13 + k, k < long * 0.4 ? COLOR.fireLight : COLOR.fire);
    }
    inkAround(brush);
  };
  const paintMilkCan = (brush) => { // latão de leite, amassado e sujo de fuligem
    const foot = brush.height - 1, half = (k) => (k < 16 ? 7 : k < 19 ? 7 - (k - 16) * 1.3 : k < 22 ? 3.6 : 5.4);
    for (let k = 0; k < 25; k++) for (let i = -Math.round(half(k)); i <= half(k); i++) {
      const across = i / half(k), light = across * 0.9 + (k === 3 || k === 14 ? 0.5 : 0);
      brush.put(
        10 + i, foot - k,
        k === 24 ? COLOR.white : light > 0.75 ? COLOR.white : light > 0.2 ? STONE[0] : light > -0.45 ? STONE[1] : STONE[2],
      );
    }
    for (const [x, y] of [[6, 8], [7, 9], [6, 9], [7, 10], [8, 9], [12, 5], [13, 5]]) brush.put(x, foot - y, COLOR.charDark);
    board(brush, 3, foot - 19, 2, 5, STONE); board(brush, 16, foot - 19, 2, 5, STONE);
    inkAround(brush);
  };
  const paintTub = (brush) => { // tina de lavar roupa
    const foot = brush.height - 1;
    for (let k = 0; k < 14; k++) {
      const half = 11 + k * 0.22;
      for (let i = -Math.round(half); i <= half; i++) {
        brush.put(
          15 + i, foot - k,
          k === 4 || k === 10 ? STONE[i > 5 ? 0 : 1] : (i + 20) % 5 === 0 ? COLOR.logDark : i > half - 4 ? COLOR.logLight
            : i < -half + 4 ? COLOR.logDark : COLOR.log,
        );
      }
    }
    // sobrou um dedo d'água
    brush.oval(15, foot - 14, 13, 3, (distance) => (distance > 0.7 ? COLOR.logLight : COLOR.poolMid));
    brush.line(9, 17, foot - 15, COLOR.poolShine);
    inkAround(brush);
  };
  const paintPanel = (brush) => { // pedaço de cerca de tábua, com o topo em brasa
    const foot = brush.height - 1;
    [31, 35, 29, 33].forEach((tall, i) => {
      board(brush, 2 + i * 8, foot - tall, 8, tall + 1, WOOD);
      for (let k = 0; k < 8; k++) for (let j = 0; j < 6 - (k % 3); j++) {
        brush.put(
          2 + i * 8 + k, foot - tall + j, j === 0 && k % 2 ? COLOR.fireLight : j < 2 ? COLOR.fire : j < 3 ? COLOR.fireDark : COLOR.charDark,
        );
      }
    });
    for (const y of [22, 8]) board(brush, 1, foot - y, 34, 4);
    inkAround(brush);
  };
  const paintBurntLog = (brush) => { // tora de carvão com o cerne aceso
    const foot = brush.height - 1;
    for (let i = 0; i < 50; i++) for (let k = 0; k < 19; k++) {
      const row = Math.floor((k + Math.sin(i * 0.4) * 1.4) / 5), along = i + Math.round(Math.sin(row * 9.1) * 6 + Math.sin(k * 0.9) * 1.2);
      const plate = Math.floor(along / 11);
      // a casca racha em placas, com brasa por baixo
      const crack = wrap(along, 11) === 0 || (Math.floor((k + 1 + Math.sin(i * 0.4) * 1.4) / 5) !== row && grain(plate, row) > 0.3);
      brush.put(
        2 + i, foot - k,
        crack ? (grain(plate, row + 7) > 0.5 ? COLOR.fire : COLOR.burrow) : k > 15 ? COLOR.charLight : k < 5 ? COLOR.charDark : COLOR.char,
      );
    }
    brush.oval(
      51, foot - 9, 6, 9.4,
      (distance) => (distance > 0.66 ? COLOR.charLight : distance > 0.4 ? COLOR.fireDark : distance > 0.16 ? COLOR.fire : COLOR.fireLight),
    );
    beam(brush, [16, foot - 19], [12, foot - 25], 4, COAL);
    inkAround(brush);
  };
  const paintTrough = (brush) => { // cocho de pedra, tombado
    const foot = brush.height - 1;
    for (let k = 0; k < 20; k++) for (let i = 2 + (k < 6 ? 5 - (k >> 1) : 0); i < 44 - (k < 6 ? 5 - (k >> 1) : 0); i++) {
      brush.put(
        i, foot - k, k > 17 ? COLOR.white : i > 38 ? STONE[0] : grain(i >> 2, k >> 1) > 0.72 ? STONE[2] : k < 4 ? STONE[2] : STONE[1],
      );
    }
    for (let k = 0; k < 11; k++) brush.put(18 + (k >> 1) + (k % 3 === 0 ? 1 : 0), foot - 18 + k, COLOR.burrow);
    hayTuft(brush, 23, foot - 19, 15);
    inkAround(brush);
  };
  const hayTuft = (brush, x, y, half) => {
    for (let i = -half; i <= half; i++) for (let k = 0, top = 5 * Math.sqrt(1 - (i / half) ** 2) + brush.randomInt(3); k < top; k++) {
      brush.put(x + i, y - k, STRAW[brush.randomInt(3)]);
    }
  };
  const paintBale = (brush) => { // fardo de feno, amarrado: a bola arrebenta
    const foot = brush.height - 1;
    for (let k = 0; k < 25; k++) for (let i = 0; i < 34; i++) {
      const isCorner = (k < 2 || k > 22) && (i < 2 || i > 31), stalk = grain((i + k) >> 2, k);
      if (!isCorner) {
        brush.put(2 + i, foot - k, k > 21 || i > 30 ? STRAW[0] : stalk > 0.72 ? STRAW[0] : stalk < 0.26 || k < 3 ? STRAW[2] : STRAW[1]);
      }
    }
    for (const x of [11, 25]) for (let k = 0; k < 25; k++) brush.put(x, foot - k, k % 3 ? COLOR.logDark : COLOR.log);
    for (let i = 0; i < 9; i++) {
      const x = 4 + brush.randomInt(30); brush.put(x, foot - 25, STRAW[0]); if (i % 3 === 0) brush.put(x, foot - 26, STRAW[1]);
    }
    inkAround(brush);
  };
  // Rolo de feno em chamas, numa de oito posições: a espiral e os pedaços acesos giram com ele, a luz fica parada
  const paintRoll = (turn) => (brush) => {
    const middle = (brush.width - 1) / 2, radius = middle - 2;
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      const across = x - middle, down = y - middle, far = Math.hypot(across, down);
      if (far > radius) continue;
      const angle = Math.atan2(down, across) - (turn * Math.PI) / 4, isLit = Math.sin(angle * 3 + 1) + Math.sin(angle * 5) * 0.6 > 0.35;
      const coil = wrap(far / 4.2 - angle / (Math.PI * 2), 1);
      const light = (across - down) / radius + (grain(Math.round(angle * 9), far >> 1) - 0.5) * 0.7;
      const straw = coil < 0.22 ? COLOR.logDark : STRAW[light > 0.55 ? 0 : light > -0.5 ? 1 : 2];
      brush.put(x, y, isLit && far > radius - 4 ? (far > radius - 2 ? COLOR.fireLight : COLOR.fire) : straw);
    }
    inkAround(brush);
  };
  const paintCrate = (brush) => { // caixote de feira, com laranjas
    const foot = brush.height - 1;
    board(brush, 2, foot - 21, 28, 22, OLD); for (const y of [21, 14, 7]) board(brush, 2, foot - y, 28, 6);
    for (const x of [2, 26]) board(brush, x, foot - 22, 4, 23);
    for (const [x, y] of [[8, 24], [15, 25], [22, 24]]) {
      brush.oval(
        x, foot - y, 3.6, 3.6,
        (distance, across, down) => (
          across - down > 0.5 ? COLOR.pequiPitLight : across - down > -0.7 ? COLOR.pequiPit : COLOR.pequiPitDark
        ),
      );
    }
    inkAround(brush);
  };

  // --- Bichos que fogem junto. Correm em quatro tempos: junta as patas, empurra, voa esticado e pousa
  const GALLOP = [ // para onde vai cada pata (dianteiras e traseiras), a partir do quadril, e quanto o corpo sobe
    { fore: [[-5, 13], [1, 15]], hind: [[9, 13], [4, 15]], lift: 0 }, { fore: [[8, 10], [12, 7]], hind: [[-6, 15], [-2, 15]], lift: 1 },
    { fore: [[14, 8], [17, 5]], hind: [[-14, 9], [-17, 6]], lift: 3 }, { fore: [[6, 14], [10, 12]], hind: [[-7, 9], [-3, 7]], lift: 1 },
  ];
  const DEER = [COLOR.capyLight, COLOR.capy, COLOR.capyDark];
  const paintDeerLeg = (brush, hipX, back, [toX, toY], tones) => {
    const foot = brush.height - 2, scale = (foot - back - 1) / 15, hoof = [hipX + toX, Math.min(foot, back + toY * scale)];
    brush.limb([[hipX, back], [hipX + toX * 0.45 + (toX > 0 ? 2 : -1), back + toY * 0.5 * scale], hoof], 4, 2, ...tones);
    brush.put(...hoof, COLOR.ink);
  };
  const paintDeerHead = (brush, back) => {
    brush.limb([[36, back - 1], [42, back - 9], [45, back - 14]], 8, 5, DEER[0], DEER[1]); // pescoço
    brush.limb([[38, back + 3], [44, back - 6]], 2, 2, COLOR.white, COLOR.white);
    brush.oval(47, back - 16, 5, 3.6, (distance, across, down) => (across - down > 0.4 ? DEER[0] : DEER[1]));
    brush.limb([[50, back - 15], [54, back - 13]], 4, 3, DEER[0], DEER[1]); // focinho
    for (const up of [13, 14]) brush.put(55, back - up, COLOR.ink);
    brush.limb([[43, back - 18], [39, back - 21]], 3, 1, DEER[0], DEER[2]); // orelha
    brush.put(48, back - 17, COLOR.ink); brush.put(48, back - 18, COLOR.white);
    const antlers = [[[45, 19], [42, 25], [44, 30]], [[48, 19], [48, 26], [51, 31]], [[43, 24], [40, 28]], [[48, 24], [52, 27]]];
    for (const points of antlers) brush.limb(points.map(([x, up]) => [x, back - up]), 2, 1, COLOR.nestLight, COLOR.nest);
  };
  const paintDeer = (step) => (brush) => { // veado-campeiro
    const { fore, hind, lift } = GALLOP[step], back = brush.height - 18 - lift;
    paintDeerLeg(brush, 36, back, fore[1], [DEER[1], DEER[2]]); paintDeerLeg(brush, 17, back, hind[1], [DEER[1], DEER[2]]);
    brush.oval(26, back - 2, 14, 6.4, (distance, across, down) => {
      if (down > 0.45) return COLOR.white;
      return across * 0.5 - down > 0.35 ? DEER[0] : down > 0.1 && across < 0 ? DEER[2] : DEER[1];
    });
    brush.oval(16, back - 3, 6.5, 6, (distance, across, down) => (across * 0.4 - down > 0.4 ? DEER[0] : DEER[1])); // garupa
    brush.oval(10, back - 6, 3, 2.4, COLOR.white); // rabo erguido
    paintDeerLeg(brush, 38, back, fore[0], [DEER[0], DEER[1]]); paintDeerLeg(brush, 15, back, hind[0], [DEER[0], DEER[1]]);
    paintDeerHead(brush, back);
    inkAround(brush);
  };
  // O filhote do tamanduá, agarrado nas costas da mãe: [x, y, cor] de cada ponto, para o contorno sair em volta dele
  const FUR = [COLOR.tamanduaLight, COLOR.tamandua, COLOR.tamanduaDark];
  const cubAt = (x, y) => {
    const dots = [];
    for (const [cx, cy, rx, ry] of [[x, y, 8, 4], [x - 8, y - 1, 5, 3]]) for (let j = -ry; j <= ry; j++) for (let i = -rx; i <= rx; i++) {
      if ((i / rx) ** 2 + (j / ry) ** 2 <= 1) dots.push([cx + i, cy + j, i * 0.4 - j > 2 ? FUR[0] : j > 1 ? FUR[2] : FUR[1]]);
    }
    // focinho
    for (let i = 0; i < 9; i++) for (let k = 0; k < (i < 4 ? 4 : 2); k++) dots.push([x + 7 + i, y - 2 + k + (i >> 2), k ? FUR[1] : FUR[0]]);
    for (let i = 0; i < 9; i++) dots.push([x - 2 + i, y - 1 + (i >> 1), i % 2 ? COLOR.birdCream : FUR[2]]); // a faixa do peito
    return dots;
  };
  const paintMotherAnteater = (step) => (brush) => { // tamanduá-bandeira com o filhote nas costas
    const mother = SPRITES[`tamandua${step + 1}`], top = brush.height - mother.height;
    for (let y = 0; y < mother.height; y++) for (let x = 0; x < mother.width; x++) if (mother.get(x, y)) {
      brush.put(x, top + y, mother.get(x, y));
    }
    const x = Math.round(mother.width * 0.42), y = top + 5 + (step % 2), cub = cubAt(x, y);
    const isCub = (px, py) => cub.some(([ax, ay]) => ax === px && ay === py);
    for (const [px, py] of cub) for (const [dx, dy] of CROSS) if (!isCub(px + dx, py + dy)) brush.put(px + dx, py + dy, COLOR.ink);
    for (const [px, py, color] of cub) brush.put(px, py, color);
    brush.put(x + 9, y - 1, COLOR.ink); brush.limb([[x + 5, y - 5], [x + 6, y - 4]], 2, 2, FUR[1], FUR[2]);
  };
  const paintToucan = (wing) => (brush) => { // tucano: o bico é quase metade dele
    const y = 13, black = [COLOR.birdLight, COLOR.birdDark, COLOR.ink];
    brush.limb([[1, y + 3], [9, y + 1]], 5, 6, black[1], COLOR.ink);
    brush.oval(14, y, 8, 4.6, (distance, across, down) => (across * 0.4 - down > 0.5 ? black[0] : black[1]));
    brush.oval(23, y - 3, 5, 5, (distance, across, down) => (down > 0 && across > -0.3 ? COLOR.white : black[1]));
    brush.oval(23, y + 1, 3.6, 2.4, COLOR.canaryLight);
    for (let i = 0; i < 14; i++) for (let k = 0, thick = 6 - (i > 8 ? (i - 8) * 0.8 : 0); k < thick; k++) {
      brush.put(
        27 + i, y - 6 + k + (i > 9 ? (i - 9) >> 1 : 0),
        i > 11 ? COLOR.ink : k < 2 ? COLOR.pequiPitLight : k < 4 ? COLOR.pequiPit : COLOR.pequiPitDark,
      );
    }
    brush.oval(24, y - 4, 1.6, 1.6, COLOR.poolLight); brush.put(24, y - 4, COLOR.ink);
    const reach = [-12, -2, 10][wing];
    for (let t = 0; t <= 1; t += 0.05) {
      brush.limb(
        [[10 + t * 9, y - 2], [4 + t * 9, y - 2 + reach * 0.7], [2 + t * 7, y - 2 + reach * (1 - t * 0.3)]], 2, 2,
        t > 0.7 ? black[0] : black[1], COLOR.ink,
      );
    }
    inkAround(brush);
  };
  const paintHen = (step) => (brush) => { // galinha em pânico, de asa aberta
    const foot = brush.height - 2, up = step % 2 ? 2 : 0, y = foot - 9 - up;
    for (const [from, to] of [[[9, foot - 5 - up], [step < 2 ? 5 : 8, foot]], [[12, foot - 5 - up], [step < 2 ? 15 : 13, foot]]]) {
      brush.limb([from, to], 1, 1, COLOR.pequiPit, COLOR.pequiPit);
    }
    brush.oval(
      10, y, 7, 5, (distance, across, down) => (across * 0.5 - down > 0.2 ? COLOR.white : down > 0.4 ? COLOR.rock : COLOR.rockLight),
    );
    brush.limb([[4, y - 1], [1, y - 6]], 5, 3, COLOR.white, COLOR.rockLight);
    brush.oval(16, y - 6, 3, 3.4, (distance, across) => (across > 0 ? COLOR.white : COLOR.rockLight));
    brush.limb([[14, y - 2], [16, y - 5]], 5, 4, COLOR.white, COLOR.rockLight);
    // crista e barbela
    for (const [dx, dy] of [[-2, -10], [0, -11], [2, -10], [-1, -9], [1, -9], [3, -3]]) brush.put(16 + dx, y + dy, COLOR.hatRed);
    for (const [x, up] of [[20, 6], [21, 5], [20, 5]]) brush.put(x, y - up, COLOR.pequiPit); // bico
    brush.put(17, y - 7, COLOR.ink);
    if (step % 2) brush.limb([[11, y - 2], [6, y - 8], [2, y - 10]], 6, 2, COLOR.white, COLOR.rockLight);
    else brush.oval(9, y, 4, 2.6, COLOR.rock);
    inkAround(brush);
  };

  // --- Miúdos em matriz: o joão-de-barro do forno e os três filhotes --------------------------------------------
  const CLAY_BIRD = { '#': 'ink', w: 'white', r: 'ticoRust', l: 'ticoLight', m: 'tico', d: 'ticoDark', c: 'birdCream', b: 'finchBeak' };
  const potter = (head) => sprite(
    CLAY_BIRD,
    [...head, '.#mllcccc#...', '#mrrlcccc#...', '#dmrrlcc#....', '.#ddmmm#.....', '##rr####.....', '#r##.#.#.....', '###..d.d.....'],
  );
  const GUINEA = {
    '#': 'ink', w: 'white', c: 'birdCream', d: 'emaDark', m: 'ema', l: 'emaLight', r: 'hatRed', o: 'pequiPit', b: 'hatRedDark',
  };
  const TORTOISE = {
    '#': 'ink', w: 'white', d: 'capyDark', m: 'capy', y: 'pequiPitLight', o: 'pequiPit', c: 'nest', s: 'emaDark', t: 'ema',
    r: 'hatRedLight',
  };
  const guineaBody = [
    '...####..#rwwr##..', '.##dmmd##dmmd#....', '#dwddwdddmwmd#....', '#dddwdddwdddm#....', '#wddddwddddwd#....', '#ddwddddwddddd#...',
    '.#dddwddddwdd#....', '..##dddddddd#.....', '....###dd###......',
  ];
  const tortoiseShell = [
    '.....######...........', '...##dyydmm##.........', '..#ddyyyddmmy#........', '.#yydyyydydmyy#..###..', '.#yyyddddyydyyd##ttt#.',
    '#dyyyddyyyyddddm#t#wr#', '#ddyddyyyyydddyy#ttrt#',
  ];
  return {
    queimadaToco: drawing(29, 23, paintStump, 1), queimadaLatao: drawing(21, 27, paintMilkCan, 1),
    queimadaTina: drawing(31, 20, paintTub, 1), queimadaTabuado: drawing(37, 39, paintPanel, 2),
    queimadaTora: drawing(60, 28, paintBurntLog, 3), queimadaCocho: drawing(46, 28, paintTrough, 4),
    ...Object.fromEntries(Array.from({ length: 8 }, (_, i) => [`queimadaRolo${i + 1}`, drawing(38, 38, paintRoll(i))])),
    queimadaFardo: drawing(38, 29, paintBale, 5), queimadaCaixote: drawing(32, 31, paintCrate, 6),
    ...Object.fromEntries([0, 1, 2, 3].flatMap((i) => [
      [`queimadaVeado${i + 1}`, drawing(60, 54, paintDeer(i), 1)], [`queimadaGalinha${i + 1}`, drawing(24, 25, paintHen(i), 1)],
      [
        `queimadaMamae${i + 1}`,
        () => { const { width, height } = SPRITES[`tamandua${i + 1}`]; return drawing(width, height + 8, paintMotherAnteater(i), 1)(); },
      ],
    ])),
    ...Object.fromEntries([0, 1, 2].map((i) => [`queimadaTucano${i + 1}`, drawing(44, 32, paintToucan(i), 1)])),
    queimadaJoao1: () => potter(['...####......', '..#rrrm#.....', '.#rrw#rb#....', '.#mmccccbb#..', '.#mlcccc##...']),
    queimadaJoao2: () => potter(['....####.....', '...#rrrm#....', '..#rrr#rb#...', '..#mmcccbb#..', '.#mmlccc##...']),
    // galinha-d'angola: toda pintadinha, cara branca e barbela vermelha
    queimadaAngolinha1: () => sprite(
      GUINEA,
      [
        '..........####....', '.........#bbdd#...', '........#wwwwww#..', '........#wwww#w#..', '........#wwwwwoo#.', ...guineaBody,
        '.....#oo##oo#.....', '......###.###.....',
      ],
    ),
    queimadaAngolinha2: () => sprite(
      GUINEA,
      [
        '..................', '..........####....', '.........#bbdd#...', '........#wwwwww#..', '........#wwww#wo#.', ...guineaBody,
        '....#oo#..#oo#....', '.....##....##.....',
      ],
    ),
    // jabuti: casco alto, com as placas amarelas
    queimadaJabuti1: () => sprite(
      TORTOISE,
      [
        ...tortoiseShell, '#ddddddddddddddd#tt#..', '.#ccccccccccccc##t#...', '..#trt#####trt##.#....', '..#ttr#...#rtt#.......',
        '...###.....###........',
      ],
    ),
    queimadaJabuti2: () => sprite(
      TORTOISE,
      [
        ...tortoiseShell, '#ddddddddddddddd#tt#..', '.#ccccccccccccc##t#...', '...#trt####trt##.#....', '...#rtt#.#ttr#........',
        '....###...###.........',
      ],
    ),
    // joão-de-barro ainda sem rabo, de bico aberto pedindo comida
    queimadaJoaozinho1: () => sprite(
      CLAY_BIRD,
      [
        '....#..#......', '...#r##r#.....', '..#rrrrrr#....', '.#rrrrr#wr#...', '.#rrrrr##rbb#.', '.#mrrcccccb#..', '.#mllccccc#...',
        '#mmlcccccc#...', '#dmmlcccccl#..', '#dmmmlcccl#...', '.#ddmmlll#....', '..##dmm##.....', '...#b##b#.....', '...bb.bb......',
      ],
    ),
    queimadaJoaozinho2: () => sprite(
      CLAY_BIRD,
      [
        '..............', '....#..#......', '...#r##r#.....', '..#rrrrrr#bb..', '.#rrrrr#wrb#..', '.#rrrrr##r##..', '.#mrrccccbb#..',
        '#mllcccccc#...', '#dmmlcccccl#..', '#dmmmlcccl#...', '.#ddmmlll#....', '..##dmm##.....', '...#b##b#.....', '...bb.bb......',
      ],
    ),
  };
})());
