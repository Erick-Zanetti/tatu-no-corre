/* =====================================================================================================
   REFÚGIO, LUGARES: a árvore enorme, que floresce a cada ovo salvo, a porta de pedra do vulcão e a pedra pintada
   Cada desenho daqui diz em que ponto do mundo fica: "left" é o x da coluna 0 e "top", a altura da linha 0.
   ===================================================================================================== */

const LUGARES_REFUGIO = (() => {
  const { paintLeaves, paintLeafCrown, paintTrunk, paintFern, paintLiana, paintBromeliad, scatter } = PINCEIS_MATA;
  const { paintFacets, paintMoss, LEAVES } = TERRA_REFUGIO, { paintBlades, createClouds } = PINCEIS_REFUGIO;
  const { round, floor, sin, min, max, abs, hypot } = Math;
  const MOSS = [COLOR.grass, COLOR.leaf, COLOR.leafDark];

  // --- A árvore enorme ------------------------------------------------------------------------------------------
  // O tronco sai do chão em x 1700. Os galhos em que se pisa estão na ficha; aqui vai a madeira que os segura

  const TREE = deepFreeze({ left: 1344, top: 548, width: 664, height: 548 });
  const BARK = [COLOR.logLight, COLOR.log, COLOR.logDark, COLOR.soilDeep];
  const CANOPY = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark, COLOR.pequiRindDark];
  const BLOSSOM = [COLOR.extra1, COLOR.extra2, COLOR.extra3, COLOR.extra4];
  // Copas: [x, altura, raio para o lado, raio para o alto]. As de trás ficam atrás da madeira; as da frente fecham as pontas
  const BACK_CROWNS = [
    [1700, 344, 118, 44], [1472, 258, 94, 38], [1902, 280, 88, 38], [1574, 380, 112, 50], [1836, 384, 114, 50], [1702, 442, 156, 72],
  ];
  const FRONT_CROWNS = [
    [1412, 232, 54, 24], [1938, 254, 54, 23], [1512, 414, 56, 25], [1896, 410, 58, 25], [1610, 446, 74, 34], [1800, 450, 78, 34],
    [1704, 494, 98, 36],
  ];
  // Madeira: [pontos, grossura no começo, no fim]. Cada braço corre logo abaixo do galho em que se pisa
  const BOUGHS = [
    [[[1688, 40], [1650, 72], [1616, 83], [1570, 84]], 26, 9],
    [[[1712, 86], [1748, 124], [1790, 139], [1842, 140]], 26, 9],
    [[[1690, 132], [1660, 176], [1610, 190], [1510, 184], [1396, 177]], 34, 9],
    [[[1712, 206], [1742, 240], [1780, 252], [1828, 254]], 24, 8],
    [[[1696, 262], [1672, 298], [1640, 311], [1594, 312]], 22, 8],
    [[[1706, 318], [1722, 350], [1756, 364]], 20, 8],
    [[[1704, 318], [1692, 350], [1664, 366]], 18, 8],
    [[[1700, 340], [1650, 392], [1590, 424]], 18, 5],
    [[[1710, 340], [1762, 396], [1822, 428]], 18, 5],
    [[[1706, 350], [1708, 430], [1700, 486]], 17, 5],
    [[[1650, 182], [1560, 216], [1480, 244]], 13, 4],
    [[[1790, 252], [1850, 262], [1916, 270]], 11, 4],
  ];

  // Galho grosso, roliço: a luz pega em cima, à direita. Passa por vários pontos, sem quina
  const paintBough = (brush, points, start, end, [light, middle, dark, deep]) => {
    const last = points.length - 1;
    const at = (t) => {
      const i = min(last - 1, floor(t * last)), s = t * last - i;
      const [a, b, c, d] = [points[max(0, i - 1)], points[i], points[i + 1], points[min(last, i + 2)]];
      return [0, 1].map((k) => {
        const bend = 2 * a[k] - 5 * b[k] + 4 * c[k] - d[k], twist = 3 * b[k] - a[k] - 3 * c[k] + d[k];
        return 0.5 * (2 * b[k] + (c[k] - a[k]) * s + bend * s * s + twist * s ** 3);
      });
    };
    const steps = round(points.slice(1).reduce((sum, [x, y], i) => sum + hypot(x - points[i][0], y - points[i][1]), 0) * 2.6);
    for (let n = 0; n <= steps; n++) {
      const t = n / steps, [x, y] = at(t), [nextX, nextY] = at(min(1, t + 0.01)), size = hypot(nextX - x, nextY - y) || 1;
      const across = -(nextY - y) / size, down = (nextX - x) / size, half = lerp(start, end, t ** 0.7) / 2;
      for (let s = -half; s <= half; s += 0.5) {
        const lit = (across * 0.55 - down * 0.85) * (s / half) + (grain(n >> 3, round(s) + 40) - 0.5) * 0.5;
        brush.put(x + across * s, y + down * s, lit > 0.6 ? light : lit > -0.12 ? middle : lit > -0.66 ? dark : deep);
      }
    }
  };

  // Raiz em tábua: desce do tronco em curva e entra na terra longe dele
  const paintButtress = (brush, x, foot, [from, reach, up]) => {
    const side = Math.sign(reach - from), length = abs(reach - from);
    for (let i = 0; i <= length; i++) {
      const crest = foot - up * (1 - i / length) ** 2.1 - 4 * (1 - i / length) + sin(i * 0.23) * 0.8;
      for (let y = round(crest), down = 0; y <= foot + 12; y++, down++) {
        const isVein = down > 3 && (down + i * 0.3) % 9 < 1.2 && grain(i >> 2, floor(down / 9) + from) > 0.35;
        const isShaded = side < 0 && down > 1 && down < 8, tone = down < 2 ? 0 : down < 8 ? 1 : down < 26 ? 2 : 3;
        brush.put(x + from + side * i, y, BARK[min(3, tone + (isVein ? 1 : 0) + (isShaded ? 1 : 0))]);
      }
    }
  };

  const crownAt = (brush, [x, up, wide, tall], tones, cluster) => (
    paintLeafCrown(brush, x - TREE.left, TREE.top - up, wide, tall, tones, { cluster, length: 8, width: 4, fill: 1.7, inside: true })
  );

  // Cachos de flor, na ordem em que abrem: espalhados pelas copas, do centro para fora
  const clusterSpots = (brush) => [...BACK_CROWNS, ...FRONT_CROWNS].flatMap(([x, up, wide, tall]) => (
    scatter(brush, max(5, round((wide * tall) / 420))).map(([across, down]) => [
      x - TREE.left + across * wide * 0.92, TREE.top - up + down * tall * 0.86, brush.random()
    ])
  )).sort((a, b) => a[2] - b[2]);

  const inTree = ([x, up]) => [x - TREE.left, TREE.top - up];
  const paintArms = (brush, arms) => arms.forEach(([points, start, end]) => paintBough(brush, points.map(inTree), start, end, BARK));

  // Tronco, raízes e braços. Os cinco primeiros braços passam na frente do tronco; os outros nascem atrás dele
  const paintWood = (brush) => {
    const middle = 1701 - TREE.left, foot = TREE.top - 24, crown = TREE.top - 372; // "crown": onde o tronco some na copa
    for (const root of [[-30, -132, 74], [30, 138, 66], [-14, -84, 98], [16, 92, 90]]) paintButtress(brush, middle, foot, root);
    paintArms(brush, BOUGHS.slice(5));
    paintTrunk(brush, {
      top: crown, foot: foot + 8, seed: 19, tones: BARK, plate: 11, deep: 0.85, base: 0.06, round: 0.62, flutes: [3.4, 0.14],
      moss: { tones: MOSS, from: 0.69 }, center: (y) => middle + 7 * sin(y / 92 + 1.1),
      half: (y) => 9 + 11 * min(1, (y - crown) / 46) + ((y - crown) / 372) ** 1.5 * 30 + max(0, (y - foot + 70) / 70) ** 2 * 14,
    });
    paintArms(brush, BOUGHS.slice(0, 5));
    for (const root of [[-22, -52, 60], [20, 58, 66], [0, 24, 40]]) paintButtress(brush, middle, foot, root);
    brush.oval(middle + 12, TREE.top - 122, 9, 13, COLOR.soilDeep); brush.oval(middle + 13, TREE.top - 121, 7, 11, COLOR.burrow); // oco
  };

  // O que mora na madeira: cipós, bromélias e samambaias
  const paintGuests = (brush) => {
    const rope = [COLOR.leafDark, COLOR.pequiRindDark], leafed = { thick: 2, leaf: [COLOR.leaf, COLOR.leafDark], every: 8 };
    for (const [x, up, long] of [[1628, 180, 58], [1546, 176, 74], [1766, 136, 44], [1812, 250, 66], [1650, 306, 60], [1480, 178, 40]]) {
      paintLiana(brush, inTree([x, up]), inTree([x + brush.jitter(10), up - long]), 0, rope, leafed);
    }
    for (const [x, up, size] of [[1664, 214, 17], [1736, 176, 16], [1728, 286, 14]]) {
      paintBromeliad(brush, ...inTree([x, up]), size, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
    }
    for (const [x, up, size] of [[1672, 112, 16], [1734, 62, 18], [1690, 330, 13]]) {
      paintFern(brush, ...inTree([x, up]), size, LEAVES, { count: 6 });
    }
  };

  // A árvore com "bloom" ovos salvos, de 0 a 30: com 30, quase não se vê folha
  const paintGreatTree = (bloom) => (brush) => {
    const isFull = bloom >= 30, bunch = { length: 5, width: 4, shine: 0.25, thick: 0.16, droop: 0.2 };
    const flowery = [COLOR.extra2, COLOR.extra3, COLOR.extra4, COLOR.leafDark], leafy = CANOPY.slice(1).concat(CANOPY[3]);
    BACK_CROWNS.forEach((crown) => crownAt(brush, crown, isFull && crown[1] > 350 ? flowery : leafy, 16));
    paintWood(brush);
    paintGuests(brush);
    FRONT_CROWNS.forEach((crown) => crownAt(brush, crown, isFull ? BLOSSOM : CANOPY, 14));
    const spots = clusterSpots(brush), open = isFull ? spots.length : round((spots.length * bloom) / 46);
    for (const [x, y] of spots.slice(0, open)) {
      paintLeaves(brush, clamp(x, 16, TREE.width - 16), max(14, y), 12, 7, BLOSSOM, bunch);
    }
  };

  // --- A porta do vulcão ------------------------------------------------------------------------------------------
  // Um arco de pedra lavrada no paredão, com um tatu-bola no fecho. Do lado de cá, o musgo tomou conta

  const GATE = deepFreeze({ left: 0, top: 466, width: 396, height: 306, mouth: 246, half: 29, floor: 172, tall: 66 });
  const BASALT = [COLOR.rock, COLOR.rockDark, COLOR.extra9, COLOR.extra11];
  const WALL_TOP = [ // perfil do paredão, do alto dele até o capim
    [0, 448], [44, 442], [92, 420], [140, 408], [176, 394], [214, 366], [262, 340], [300, 300, 's'], [322, 238], [346, 204, 's'],
    [366, 176], [396, 150],
  ];
  const ledgeOf = (x) => heightOn(WALL_TOP, x) + sin(x * 0.41) * 2.4 + sin(x * 0.17) * 3;
  const lawnOf = (x) => heightOn([[0, 170], [200, 170], [330, 173], [396, 176]], x); // o chão do terraço, igual ao da ficha
  // Um paredão, da beirada até o capim, com musgo em cima. A pedra é a mesma do terreno, no mesmo ponto do mundo, para não haver emenda
  const paintCliff = (brush, { left, top }, crestAt, grassAt, tones = {}) => {
    const stone = pictureOf(BIOMA_REFUGIO, 'stone') ?? paintPicture(BIOMA_REFUGIO.stone);
    const first = GROUND_LINE + TOPSOIL, deep = stone.height - first;
    for (let i = 0; i < brush.width; i++) {
      const crest = round(top - crestAt(left + i)), foot = round(top - grassAt(left + i)), column = wrap(left + i, stone.width);
      for (let y = crest; y < foot; y++) {
        const color = stone.pixels[(first + wrap(y - top, deep)) * stone.width + column];
        brush.put(i, y, tones[color] ?? color);
      }
      if (crest < foot) paintMoss(brush, i, crest, foot - crest, 5);
    }
  };
  const TO_BASALT = Object.fromEntries(['rockLight', 'rock', 'rockDark', 'extra10'].map((name, i) => [COLOR[name], BASALT[i]]));

  // Cipó fino que cai do paredão
  const paintVine = (brush, from, to, every = 6) => (
    paintLiana(brush, from, to, 0, [COLOR.leaf, COLOR.leafDark], { thick: 1, leaf: [COLOR.leafLight, COLOR.leaf], every })
  );

  // Bloco de pedra lavrada, com a quina viva
  const paintBlock = (brush, x, y, wide, tall, [light, middle, dark], seed) => {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
      const rough = grain((x + i) >> 1, ((y + j) >> 1) + seed), isRim = i === 0 || j === tall - 1, isLit = j < 2 || i > wide - 3;
      const isShaded = !isLit && (rough > 0.84 || i < wide * 0.24 || j > tall - 5);
      brush.put(x + i, y + j, isRim ? COLOR.extra10 : isLit && rough > 0.22 ? light : isShaded ? dark : middle);
    }
  };

  // O tatu-bola da pedra do fecho: as cintas em arco e a cabeça encaixada nelas
  const BALL = deepFreeze([
    '.......#######.......',
    '.....##.#..#..##.....',
    '....#..#..#..#..#....',
    '...#..#..#...#...#...',
    '..#..#..#...#..#..#..',
    '.#..#..#...#...#...#.',
    '.#.#..#...#...#....#.',
    '#..#..#...#...#..#..#',
    '#.#..#...#...#..#...#',
    '#.#..#...#..#..####.#',
    '#.#..#...#..#.#ooo###',
    '#.#..#...#..#.#o#oo.#',
    '#.#...#...#..#.oooo##',
    '#..#..#...##..#####.#',
    '.#.#...#....##...#.#.',
    '.#..#...##....###..#.',
    '..#..##...####....#..',
    '...#...###.......#...',
    '....##.........##....',
    '......##.....##......',
    '........#####........',
  ]);
  const paintMedal = (brush, x, y) => {
    brush.disc(x, y, 17, COLOR.extra10); brush.disc(x, y, 15.6, COLOR.rock); brush.disc(x + 0.6, y - 0.6, 13.6, COLOR.rockLight);
    BALL.forEach((line, j) => [...line].forEach((dot, i) => {
      if (dot === '.' && !line.slice(0, i).includes('#')) return;
      if (dot === '.' && !line.slice(i).includes('#')) return;
      const isLit = dot === 'o' || i - j > 4, tone = isLit ? COLOR.rockLight : i - j < -6 ? COLOR.rockDark : COLOR.rock;
      brush.put(x - 10 + i, y - 10 + j, dot === '#' ? COLOR.extra10 : tone);
    }));
  };

  // O vão, que escurece para dentro, entre dois pilares de três pedras. "x" e "y" são o meio da soleira
  const paintDoorway = (brush, x, y) => {
    const { half, tall } = GATE, stone = [COLOR.rockLight, COLOR.rock, COLOR.rockDark];
    const gloom = [COLOR.soilDeep, COLOR.burrow, COLOR.extra11];
    for (let up = -2; up <= tall + 2; up++) {
      const wide = half + 2 - (up > tall - 20 ? (1 - Math.sqrt(max(0, 1 - ((up - tall + 20) / 22) ** 2))) * half : 0);
      for (let i = -round(wide); i <= wide; i++) {
        const inside = abs(i) > wide - 3 ? COLOR.extra11 : ramp(x + i, y - up, up / 26 + abs(i) / 22, gloom, 0.7);
        brush.put(x + i, y - up, up < 0 ? COLOR.extra9 : inside);
      }
    }
    [-1, 1].forEach((side) => [[24, 23], [22, 20], [23, 18]].reduce((up, [wide, high], n) => {
      const left = x + (side < 0 ? -half - wide + 1 : half - 1);
      paintBlock(brush, left, y - up - high + 1, wide + (n === 0 ? 2 : 0), high, stone, n * 7 + side);
      return up + high;
    }, 0));
  };

  // A verga, um pouco arqueada, com um zigue-zague entalhado de cada lado do fecho
  const paintLintel = (brush, x, y) => {
    for (let i = -58; i <= 58; i++) {
      const top = y - 62 - 25 - round(5 * (1 - (i / 58) ** 2)), isJoint = [-58, -34, -14, 14, 34].includes(i);
      for (let k = 0; k < 25 + (abs(i) < 12 ? 3 : 0); k++) {
        const rough = grain((x + i) >> 1, (top + k) >> 1), isLit = k < 2 || (k < 5 && rough > 0.5 && rough <= 0.86);
        const tone = isLit ? COLOR.rockLight : rough > 0.86 || k > 20 ? COLOR.rockDark : COLOR.rock;
        brush.put(x + i, top + k, k === 24 || isJoint ? COLOR.extra10 : tone);
      }
    }
    for (const side of [-1, 1]) for (let k = 0; k < 9; k++) {
      const i = side * (20 + k * 1.6), notch = k % 4 < 2 ? k % 4 : 4 - (k % 4);
      brush.put(x + i, y - 78 - notch, COLOR.extra10); brush.put(x + i, y - 77 - notch, COLOR.rockDark);
    }
    paintMedal(brush, x, y - 79);
    for (let i = -60; i <= 60; i++) paintMoss(brush, x + i, y - 88 - round(5 * (1 - (i / 60) ** 2)), abs(i) < 17 ? 2 : 14, 33);
  };

  // Pedra que rolou do paredão, com musgo em cima
  const boulderTone = (distance, across, down) => {
    const lean = across - down;
    if (down > 0.66) return 0;
    return distance > 0.9 ? COLOR.extra10 : down < -0.5 ? COLOR.grass : BASALT[lean > 0.55 ? 0 : lean < -0.5 ? 2 : 1];
  };

  const paintGate = (brush) => {
    const x = GATE.mouth - GATE.left, y = GATE.top - GATE.floor, tufts = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];
    paintCliff(brush, GATE, ledgeOf, lawnOf, TO_BASALT);
    paintDoorway(brush, x, y);
    paintLintel(brush, x, y);
    for (const [i, up, long] of [[-50, 60, 34], [-40, 60, 18], [47, 60, 40], [38, 62, 22], [54, 62, 26]]) {
      paintVine(brush, [x + i, y - up], [x + i + brush.jitter(5), y - up + long]);
    }
    for (const [i, up, size] of [[-62, -3, 18], [66, -3, 20], [-76, 92, 15], [30, 132, 13], [84, 40, 14], [-108, 70, 16]]) {
      paintFern(brush, x + i, y - up, size, LEAVES);
    }
    for (const [i, wide, high] of [[92, 17, 15], [112, 13, 10], [-74, 15, 12]]) {
      brush.oval(x + i, y - high * 0.4, wide, high, boulderTone);
    }
    for (let i = 196 - GATE.left; i < brush.width; i += 5) if (abs(i - x) > GATE.half + 24) {
      paintBlades(brush, i, GATE.top - lawnOf(GATE.left + i) + 1, 5 + brush.randomInt(7), tufts, 5);
    }
  };

  // --- A pedra pintada ---------------------------------------------------------------------------------------------
  // Quartzito claro, com o teto avançado; embaixo dele, a tinta vermelha de quem passou há milhares de anos

  const PAINTED = deepFreeze({ left: 2404, top: 262, width: 304, height: 244 });
  const QUARTZ = [COLOR.emaLight, COLOR.extra14, COLOR.ema, COLOR.emaDark];
  const WALL = [COLOR.birdCream, COLOR.emaLight, COLOR.extra14, COLOR.ema];
  // Figuras em matriz: a última linha é o pé. Cada letra vale um quadrado de 2 px, como quem pinta com o dedo
  const FIGURES = deepFreeze({
    tatu: [
      '.....####......',
      '...##.#.###....',
      '..#.#.#.#.##.#.',
      '.##.#.#.#.#.##.',
      '#.#.#.#.#.#####',
      '...#...#...#...',
      '..##..##..##...',
    ],
    ema: [
      '...##.....',
      '..#.#.....',
      '....#.....',
      '....#..##.',
      '...#.####.',
      '...######.',
      '....####..',
      '....#.#...',
      '....#.#...',
      '...##.##..',
    ],
    capivara: [
      '..........##.',
      '..##########.',
      '.############',
      '.###########.',
      '.##.##.##.#..',
      '.#..#...#.#..',
    ],
    gente: [
      '..#..',
      '#.#.#',
      '.###.',
      '..#..',
      '..#..',
      '.#.#.',
      '#...#',
    ],
    mao: [
      '.#.#.#.',
      '.#.#.#.',
      '.#.#.##',
      '#.####.',
      '######.',
      '.####..',
      '..##...',
    ],
    sol: [
      '..#..#..#.',
      '...#####..',
      '.##.....##',
      '..#.###.#.',
      '#.#.#.#.##',
      '..#.###.#.',
      '.##.....##',
      '...#####..',
      '..#..#..#.',
    ],
  });
  const CREST = [[2404, 40], [2420, 92], [2442, 160], [2476, 206], [2534, 232], [2606, 226], [2652, 188], [2684, 112], [2708, 36]];
  const crestOf = (x) => heightOn(CREST, x) + sin(x * 0.31) * 2 + sin(x * 0.13) * 3.4;

  const paintFigure = (brush, name, x, y, color, size = 2) => FIGURES[name].forEach((line, j) => [...line].forEach((dot, i) => {
    if (dot !== '#') return;
    for (let k = 0; k < size * size; k++) { // a tinta falhou aqui e ali
      const px = x + i * size + (k % size), py = y - (FIGURES[name].length - 1 - j) * size + floor(k / size);
      if (grain(px, py) > 0.12) brush.put(px, py, color);
    }
  }));

  // O abrigo: a parede lisa embaixo da aba. A aba desce nas pontas
  const roofOf = (i) => 170 + sin(i / 26) * 6 + sin(i / 9) * 2.4 - max(0, abs(i - 146) - 78) * 0.55;
  const leftOf = (up) => 42 + sin(up / 13) * 5 + sin(up / 5) * 2, rightOf = (up) => 250 + sin(up / 11 + 2) * 6 + sin(up / 4) * 2;
  const paintShelter = (brush) => {
    const { width, height } = brush, row = (up) => PAINTED.top - up, rock = new Raster(width, height);
    const sheet = { width, height, put: (x, y, color) => rock.set(x, y, color) };
    paintFacets(sheet, 0, QUARTZ, { across: 36, down: 24, seed: 47, contrast: 0.9 });
    const streaks = createClouds(9, 26, 6), specks = createClouds(4, 3, 9);
    for (let i = 0; i < width; i++) for (let y = round(row(crestOf(PAINTED.left + i))); y < height; y++) {
      const up = PAINTED.top - y, under = roofOf(i) - up, side = min(i - leftOf(up), rightOf(up) - i);
      if (under < 0 || side < 0) { brush.put(i, y, rock.get(i, y)); continue; }
      const stain = (streaks(i, y) - 0.5) * 1.6 + (specks(i, y) - 0.5) * 0.6; // o tempo escorreu pela parede
      const tone = under < 5 ? 3.4 : under < 13 ? 2.7 : 0.85 + stain + max(0, 14 - side) * 0.13 + max(0, 60 - up) * 0.012;
      brush.put(i, y, ramp(i, y, tone, WALL, 0.5));
    }
    for (let i = 0; i < width; i++) paintMoss(brush, i, round(row(crestOf(PAINTED.left + i))), 14, 15);
  };

  const paintPaintedRock = (brush) => {
    const row = (up) => PAINTED.top - up, red = COLOR.hatRedDark, rust = COLOR.moundDark;
    paintShelter(brush);
    for (const [name, x, up, tone] of [
      ['sol', 58, 128, rust], ['tatu', 96, 132, red], ['gente', 136, 128, red], ['gente', 149, 131, red], ['gente', 162, 128, red],
      ['ema', 186, 118, rust], ['capivara', 212, 132, rust], ['mao', 60, 86, red], ['ema', 82, 78, red], ['capivara', 178, 90, red],
      ['mao', 214, 84, rust], ['mao', 230, 90, red],
    ]) paintFigure(brush, name, x, row(up), tone);
    for (const lift of [104, 99]) for (let i = 0; i < 70; i++) for (let k = 0; k < 2; k++) { // o rio, em ondas
      if (grain(i, k + lift) > 0.1) brush.put(104 + i, row(lift + sin(i * 0.42) * 2.6) + k, rust);
    }
    for (const [i, up, size] of [[22, 88, 16], [286, 74, 15], [64, 206, 14], [228, 220, 15]]) paintFern(brush, i, row(up), size, LEAVES);
    for (const [i, long] of [[82, 26], [106, 15], [170, 20], [236, 30]]) {
      paintVine(brush, [i, row(roofOf(i) + 2)], [i + brush.jitter(4), row(roofOf(i) + 2) + long]);
    }
  };

  // --- O mirante ------------------------------------------------------------------------------------------------------
  // Onde o vale acaba: uma encosta de pedra que sobe em degraus atrás do banco, tomada de samambaia e bromélia

  const LOOKOUT = deepFreeze({ left: 3122, top: 520, width: 138, height: 368 });
  const STEPS = [
    [3122, 150], [3132, 176, 's'], [3146, 204], [3156, 210, 's'], [3164, 246], [3176, 292], [3190, 304, 's'], [3200, 352], [3214, 404],
    [3232, 418, 's'], [3242, 462], [3260, 486],
  ];
  const slopeTop = (x) => heightOn(STEPS, x) + sin(x * 0.6) * 1.6 + sin(x * 0.23) * 2.6;
  const paintLookout = (brush) => {
    const at = ([x, up]) => [x - LOOKOUT.left, LOOKOUT.top - up], tufts = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];
    paintCliff(brush, LOOKOUT, slopeTop, (x) => heightOn([[3070, 162], [3180, 164], [3260, 168]], x));
    for (const [x, up, size] of [
      [3142, 166, 17], [3158, 212, 15], [3186, 304, 14], [3228, 416, 15], [3214, 166, 18], [3206, 236, 15], [3246, 300, 16],
    ]) paintFern(brush, ...at([x, up]), size, LEAVES);
    for (const [x, up, size] of [[3174, 172, 18], [3196, 306, 14], [3238, 206, 15]]) {
      paintBromeliad(brush, ...at([x, up]), size, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
    }
    for (const [x, up, long] of [[3186, 290, 58], [3222, 396, 74], [3244, 410, 52], [3166, 238, 30]]) {
      paintVine(brush, at([x, up]), at([x + brush.jitter(6), up - long]), 7);
    }
    for (let x = 3128; x < 3260; x += 5) paintBlades(brush, ...at([x, 163]), 5 + brush.randomInt(8), tufts, 5);
  };

  // --- Quem pinta, e quando ----------------------------------------------------------------------------------------
  // São desenhos grandes: cada um espera a vez, um por quadro, antes de a fase se abrir (veja paintNextPicture). A árvore muda com os ovos:
  // ela só é pintada depois que o vale é montado, e só a última fica guardada

  const PLACES = {
    porta: { ...GATE, paint: paintGate, seed: 91 },
    pedra: { ...PAINTED, paint: paintPaintedRock, seed: 92 },
    arvore: { ...TREE, seed: 93 },
    mirante: { ...LOOKOUT, paint: paintLookout, seed: 94 },
  };
  const ready = new Map();
  let wanted = null; // os ovos que a árvore mostra
  const keyOf = (name, bloom) => (name === 'arvore' ? `arvore/${bloom}` : name);
  const pictureFor = (name, bloom = 0) => {
    const key = keyOf(name, bloom), { width, height, paint = paintGreatTree(bloom), seed } = PLACES[name];
    if (!ready.has(key)) {
      for (const old of ready.keys()) if (name === 'arvore' && old.startsWith('arvore/')) ready.delete(old);
      ready.set(key, drawing(width, height, paint, seed)());
    }
    return ready.get(key);
  };
  const paintNext = () => {
    const next = Object.keys(PLACES).find((name) => !ready.has(keyOf(name, wanted)) && (name !== 'arvore' || wanted !== null));
    if (next) pictureFor(next, wanted);
    return Boolean(next);
  };

  // Um lugar do vale: o pé dele fica enterrado, atrás do terreno. Os paredões das pontas, ao contrário, ficam na frente da pedra que
  // segura o tatu
  const refugioLugar = {
    create: ({ name, bloom = 0 }) => {
      const { left, top, width, height } = PLACES[name], far = name === 'arvore' || name === 'pedra';
      if (name === 'arvore') wanted = bloom;
      return { x: left, width, height: top - height, name, bloom, far };
    },
    draw: (frame, { name, bloom }, { lens }) => {
      const picture = ready.get(keyOf(name, bloom));
      if (picture) frame.blit(picture, lens.column(PLACES[name].left), lens.row(PLACES[name].top));
    },
  };

  return { GATE, TREE, paintNext, pictureFor, paintBough, gadgets: { refugioLugar } };
})();
