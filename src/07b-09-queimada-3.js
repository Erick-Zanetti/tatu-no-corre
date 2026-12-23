/* =====================================================================================================
   BIOMA DA QUEIMADA GRANDE, terceira parte: as construções da fazenda (porteira, curral, casa, forno, poço, porão)
   ===================================================================================================== */

addSprites((() => {
  const { board, beam, scorch, soot, WOOD, OLD, CLAY, TILES, STONE, DIM, STRAW } = BIOMA_QUEIMADA.kit;

  // Pilha de feno
  const hay = (brush, x, foot, half, tall) => {
    for (let i = -half; i <= half; i++) for (let k = 0, top = tall * Math.sqrt(1 - (i / half) ** 2) + brush.jitter(3); k < top; k++) {
      const light = i / half * 0.5 + k / tall + (grain((x + i) >> 1, k >> 1) - 0.5) * 0.9;
      brush.put(x + i, foot - k, STRAW[light > 0.95 ? 0 : light > 0.3 ? 1 : 2]);
    }
  };

  // --- A porteira da fazenda: dois esteios, a travessa com a caveira de boi e a folha do portão arrebentada
  const paintEntrance = (brush) => {
    const foot = brush.height - 2;
    for (const [x, y, long] of [[30, 58, 62], [34, 42, 54], [30, 26, 60], [32, 11, 40]]) {
      beam(brush, [x, foot - y], [x + long, foot - y + 9], 5, OLD);
    }
    beam(brush, [34, foot - 8], [84, foot - 48], 5, OLD);
    board(brush, 16, foot - 96, 14, 97); board(brush, 122, foot - 100, 14, 101);
    beam(brush, [2, foot - 94], [150, foot - 100], 11); beam(brush, [0, foot - 107], [152, foot - 114], 6, OLD);
    for (const x of [58, 94]) for (let k = 0; k < 13; k++) brush.put(x + (k >> 1) % 2, foot - 86 + k, COLOR.rock);
    board(brush, 50, foot - 74, 52, 17); board(brush, 52, foot - 72, 48, 1, OLD);
    for (const [x, long] of [[57, 12], [72, 7], [82, 12]]) for (const y of [68, 64]) board(brush, x, foot - y, long, 2, OLD);
    const bone = { l: COLOR.white, m: COLOR.rockLight, d: COLOR.rock, '#': COLOR.ink };
    brush.stamp({ axis: 11, rows: [
      'l....................l.', 'ml..................lm.', '.mll....#llll#....llm..', '..dmllllllllllllllmd...', '....ddmllllllllmdd.....',
      '......#llllllll#.......',
      '......l##llll##l.......', '......l##llll##l.......', '.......lmllllml........', '........mllllm.........', '........mllllm.........',
      '........dl##ld.........', '........#dlld#.........',
    ] }, 78, foot - 97, bone);
    scorch(brush, 152, foot - 104, 15, 0.7); scorch(brush, 17, foot - 40, 9, 0.25); scorch(brush, 88, foot - 30, 13);
    scorch(brush, 101, foot - 60, 8);
  };

  // --- Telheiro do curral: esteios, mão-francesa, fundo de tábua até a metade e o que se guarda nele
  const paintShed = (rise, load) => (brush) => {
    const { width, height } = brush, foot = height - 2, topAt = (x) => (rise > 0 ? 6 + rise * (1 - x / width) : 6 - rise * (x / width));
    for (let x = 8; x < width - 8; x += 11) if (grain(x, 5) > 0.16) board(brush, x, foot - 46 - brush.randomInt(9), 10, 48, DIM);
    beam(brush, [6, foot - 40], [width - 8, foot - 40], 4, DIM); beam(brush, [6, foot - 14], [width - 8, foot - 14], 4, DIM);
    load(brush, foot);
    for (const x of [6, width - 14]) {
      board(brush, x, topAt(x), 8, foot - topAt(x) + 2);
      const side = x < 20 ? 1 : -1; beam(brush, [x + 4, topAt(x) + 30], [x + 4 + side * 24, topAt(x + side * 24) + 4], 4, OLD);
    }
    beam(brush, [0, topAt(0)], [width, topAt(width)], 5, OLD);
    for (let x = 14; x < width; x += 18) board(brush, x, topAt(x) - 3, 5, 5, OLD);
  };
  const loads = {
    hay: (brush, foot) => { hay(brush, 62, foot, 44, 40); hay(brush, 118, foot, 34, 26); hay(brush, 90, foot, 30, 18); },
    trough: (brush, foot) => {
      board(brush, 42, foot - 22, 66, 4); board(brush, 46, foot - 18, 58, 12, OLD);
      for (const x of [50, 94]) board(brush, x, foot - 8, 5, 9); hay(brush, 74, foot - 22, 24, 7);
    },
    tools: (brush, foot) => {
      // enxada, ancinho e forcado
      for (const [x, tall] of [[52, 52], [66, 58], [80, 48]]) beam(brush, [x, foot], [x + 9, foot - tall], 2, WOOD);
      board(brush, 57, foot - 55, 13, 4, STONE); board(brush, 70, foot - 60, 11, 3, STONE);
      for (const x of [84, 88, 92]) board(brush, x, foot - 56, 2, 9, STONE);
      // roda velha pendurada
      brush.oval(132, foot - 34, 15, 15, (distance) => (distance > 0.62 ? COLOR.log : distance < 0.08 ? COLOR.logLight : 0));
      for (let k = 0; k < 6; k++) {
        brush.limb(
          [[132, foot - 34], [132 + Math.cos(k * 1.05) * 12, foot - 34 + Math.sin(k * 1.05) * 12]], 2, 1, COLOR.logLight, COLOR.log,
        );
      }
    },
  };

  // --- Embarcadouro: a rampa de tábua por onde o gado subia no caminhão. A rampa em si é uma plataforma da ficha
  const paintChute = (brush) => {
    const foot = brush.height - 2, rampAt = (x) => clamp(((x - 5) / 140) * 66, 0, 66);
    for (const x of [28, 62, 98, 134]) {
      board(brush, x, foot - rampAt(x) - 27, 6, rampAt(x) + 28); board(brush, x + 10, foot - rampAt(x + 10), 4, rampAt(x + 10) + 1, OLD);
    }
    beam(brush, [38, foot - 1], [96, foot - 42], 4, OLD); beam(brush, [136, foot - 2], [78, foot - 34], 4, OLD);
    for (const up of [24, 13]) beam(brush, [12, foot - 3 - up], [146, foot - 66 - up], 4);
    scorch(brush, 146, foot - 88, 11, 0.6); scorch(brush, 64, foot - 50, 8, 0.3);
  };

  // --- Pinguela do córrego: corda e tábua, cortada no meio pelo fogo. As duas metades em que se pisa são plataformas da ficha
  const paintFootbridge = (brush) => {
    const foot = brush.height - 2, ROPE = [COLOR.nestLight, COLOR.nestDark], place = ([x, up]) => [x, foot - up];
    const rope = (...points) => brush.limb(points.map(place), 2, 2, ...ROPE);
    board(brush, 3, foot - 98, 7, 42); board(brush, 223, foot - 60, 7, 42);
    rope([6, 95], [42, 82], [80, 75], [94, 70], [97, 40]); // corrimão da esquerda, com a ponta solta
    rope([226, 57], [190, 46], [162, 42], [153, 34], [150, 8]);
    const POSTS = [[20, 90, 58], [36, 84, 56], [52, 80, 53], [68, 77, 50], [84, 74, 47], [172, 43, 28], [188, 46, 26], [204, 50, 25]];
    for (const [x, high, low] of POSTS) rope([x, high], [x, low]);
    rope([87, 46], [92, 26], [90, 4]); rope([160, 26], [164, 6]);
    // tábuas penduradas
    for (const [x, up, lean] of [[82, 36, 5], [84, 25, -3], [81, 13, 6], [155, 17, -4], [157, 7, 3]]) {
      beam(brush, place([x, up]), place([x + 16, up + lean]), 4);
    }
    for (const [x, up] of [[97, 40], [90, 4], [150, 8], [164, 6]]) for (const [dx, dy] of CROSS) {
      brush.put(x + dx, foot - up + dy, COLOR.ember);
    }
    scorch(brush, 5, foot - 94, 7, 0.3); scorch(brush, 228, foot - 58, 7, 0.4);
  };

  // --- Carro de boi: o tampo é onde se pisa; as rodas maciças e a canga ficam na frente dele
  const paintCart = (brush) => {
    const foot = brush.height - 2;
    board(brush, 12, foot - 35, 88, 5); board(brush, 14, foot - 30, 84, 7, OLD);
    for (const x of [18, 38, 74, 92]) board(brush, x, foot - 47, 3, 13); // fueiros
    beam(brush, [98, foot - 30], [140, foot - 7], 5); beam(brush, [128, foot - 14], [142, foot - 24], 5, OLD);
    for (const x of [34, 78]) brush.oval(x, foot - 16, 17, 17, (distance, across, down) => {
      if (distance > 0.86) return COLOR.rockDark;
      if (distance > 0.74) return across - down > 0.3 ? COLOR.logLight : COLOR.logDark;
      if (distance < 0.05) return COLOR.logLight;
      return Math.abs(across) < 0.09 || Math.abs(Math.abs(across) - 0.5) < 0.05 ? COLOR.logDark : across - down > 0.55 ? COLOR.logLight
        : COLOR.log;
    });
    scorch(brush, 103, foot - 34, 10); scorch(brush, 16, foot - 40, 9);
  };

  // --- Cata-vento de puxar água: a torre com o leme e, à parte, a roda, que se solta dela
  const paintWindTower = (brush) => {
    const foot = brush.height - 2, steel = [COLOR.rock, COLOR.rockDark, COLOR.soilDeep];
    for (const [from, to] of [[18, 40], [68, 47]]) beam(brush, [from, foot], [to, 50], 3, steel);
    for (let k = 0; k < 7; k++) {
      const low = 1 - k / 7, high = 1 - (k + 1) / 7, left = (t) => lerp(41, 19, t), right = (t) => lerp(47, 68, t);
      const y = (t) => lerp(52, foot, t);
      beam(brush, [left(low), y(low)], [right(high), y(high)], 1, steel);
      beam(brush, [right(low), y(low)], [left(high), y(high)], 1, steel); beam(brush, [left(low), y(low)], [right(low), y(low)], 2, steel);
    }
    // o leme
    beam(brush, [44, 41], [82, 36], 2, steel);
    for (let i = 0; i < 15; i++) {
      brush.limb([[72 + i, 30 - i * 0.3], [72 + i, 43 + i * 0.2]], 1, 1, i === 14 ? COLOR.rockLight : COLOR.rock);
    }
    brush.disc(44, 42, 3, COLOR.rockDark);
  };
  // A ponta das pás está em brasa, e um aro fino as prende. "turn" é o giro, contado em pás
  const paintWindWheel = (turn) => (brush) => {
    const hub = [brush.width >> 1, brush.height >> 1];
    for (let angle = 0; angle < Math.PI * 2; angle += 0.03) {
      brush.put(hub[0] + Math.cos(angle) * 24, hub[1] + Math.sin(angle) * 24, COLOR.rockDark);
    }
    for (let blade = 0; blade < 10; blade++) {
      if (blade % 5 === 3) continue; // duas pás já caíram, uma de cada lado: em meia volta o desenho se repete
      const angle = ((blade + turn) / 10) * Math.PI * 2;
      for (let far = 8; far < 38; far += 0.6) for (let side = -1; side <= 1; side += 0.16) {
        const wide = 0.05 + far * 0.0038, at = angle + side * wide * 1.5, x = hub[0] + Math.cos(at) * far, y = hub[1] + Math.sin(at) * far;
        brush.put(x, y, far > 34.5 ? COLOR.ember : side > 0.6 ? COLOR.rockLight : side < -0.6 ? COLOR.rockDark : COLOR.rock);
      }
    }
    brush.disc(...hub, 4, COLOR.rockDark); brush.disc(hub[0] + 1, hub[1] - 1, 2, COLOR.rockLight);
  };

  // --- A casa de pau a pique ----------------------------------------------------------------------------
  // Vista em corte: o fundo dos cômodos fica atrás do tatu, e a fachada, na frente, some quando ele entra.
  // "roofAt" é a altura do telhado acima do piso; as medidas batem com as plataformas do telhado na ficha
  const HOUSE = { left: 62, right: 676 }; // paredes, a partir da esquerda do desenho
  const ROOF = [[0, 80], [40, 86], [362, 144], [492, 122], [562, 110], [702, 84], [720, 82]];
  const roofAt = (x) => {
    const i = Math.max(1, ROOF.findIndex(([at]) => at >= x)), [fromX, from] = ROOF[i - 1], [toX, to] = ROOF[i];
    return lerp(from, to, (x - fromX) / (toX - fromX));
  };
  // o rombo do telhado comeu a parede
  const wallTop = (x) => (x > 488 && x < 566 ? Math.min(roofAt(x), 88 + Math.abs(x - 527) * 0.35 + grain(x >> 2, 8) * 9) : roofAt(x));
  const opening = (brush, foot, x, y, width, height, paint) => {
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) brush.put(x + i, foot - y - height + j, paint(i, j));
  };

  const charRim = (brush, foot, gap) => { // beirada do rombo, em brasa
    for (let x = 489; x < 566; x++) for (let k = 0; k < 9; k++) if (brush.get(x, foot - Math.floor(wallTop(x)) + gap + 1 + k)) {
      brush.put(
        x, foot - Math.floor(wallTop(x)) + gap + 1 + k,
        k < 1 ? COLOR.ember : k < 2 ? COLOR.fireDark : k < 5 ? COLOR.burrow : COLOR.charDark,
      );
    }
  };
  const paintPorch = (brush, foot) => { // o alpendre, onde a rede fica pendurada
    board(brush, 2, foot - 78, 6, 79);
    beam(brush, [0, foot - 80], [64, foot - 90], 5); beam(brush, [6, foot - 62], [22, foot - 82], 3, OLD);
  };
  const paintInnerWall = (brush, foot) => {
    const wall = [COLOR.burrow, COLOR.soilDeep, COLOR.soilDark, COLOR.soil];
    for (let x = HOUSE.left; x < HOUSE.right; x++) for (let k = 1; k < wallTop(x) - 5; k++) {
      const table = Math.max(0, 1 - Math.hypot((x - 360) / 150, k / 60));
      const stove = Math.max(0, 1 - Math.hypot((x - 548) / 80, (k - 20) / 50)) * 0.7;
      const isCrack = k > 74 && Math.abs(((x + (k >> 3) * 9) % 18) - 9) > 8; // acima da viga, o telhado por dentro
      brush.put(
        x, foot - k, isCrack ? COLOR.burrow : ramp(x, k, (k > 76 ? 0.25 : k > 30 ? 0.95 : 1.35) + (table + stove) * 1.7, wall, 0.75),
      );
    }
    for (let x = HOUSE.left; x < HOUSE.right; x += 153) { // esteios
      const tall = Math.min(roofAt(x), roofAt(x + 8));
      board(brush, x, foot - tall + 5, 8, tall - 4, OLD);
    }
    beam(brush, [HOUSE.left, foot - 77], [HOUSE.right, foot - 77], 6, OLD);
    for (let x = HOUSE.left + 20; x < HOUSE.right - 20; x += 46) beam(brush, [x, foot - roofAt(x) + 8], [x + 10, foot - 77], 3, OLD);
    for (const x of [134, 440]) { // janelas do fundo: por elas se vê o incêndio lá fora
      opening(brush, foot, x - 4, 32, 44, 38, (i, j) => (i < 4 || i > 39 || j < 4 || j > 33 ? COLOR.log : 0));
      board(brush, x + 17, foot - 68, 3, 34); board(brush, x, foot - 52, 36, 2); board(brush, x - 7, foot - 32, 50, 3);
    }
  };
  const paintParlor = (brush, foot) => { // a sala
    board(brush, 196, foot - 27, 66, 4); for (const x of [202, 252]) board(brush, x, foot - 23, 5, 24); // mesa com toalha
    for (let i = 0; i < 40; i++) for (let k = 0, long = 9 + Math.sin(i * 0.7) * 2; k < long; k++) {
      brush.put(206 + i, foot - 27 + k, ((i >> 2) + (k >> 2)) & 1 ? COLOR.hatRedDark : COLOR.rock);
    }
    brush.disc(232, foot - 31, 4, COLOR.mound); board(brush, 229, foot - 38, 7, 4, CLAY); // moringa
    // vela acesa
    board(brush, 246, foot - 34, 4, 7, [COLOR.white, COLOR.rockLight, COLOR.rock]); brush.put(247, foot - 36, COLOR.fireLight);
    // banco tombado
    beam(brush, [270, foot - 5], [296, foot - 2], 4); for (const x of [274, 290]) beam(brush, [x, foot - 5], [x + 4, foot - 17], 3);
    for (const [x, y, width, height] of [[188, 46, 18, 22], [290, 44, 15, 24]]) { // molduras do retrato e do relógio
      opening(
        brush, foot, x, y, width, height, (i, j) => (i < 2 || j < 2 || i > width - 3 || j > height - 3 ? COLOR.nest : COLOR.soilDeep),
      );
    }
    brush.disc(197, foot - 58, 3, COLOR.moundLight); brush.oval(197, foot - 50, 6, 4, COLOR.rockDark);
    brush.disc(297, foot - 60, 4, COLOR.white); board(brush, 296, foot - 54, 2, 8, STRAW);
    for (const [x, up] of [[297, 60], [297, 62], [298, 60]]) brush.put(x, foot - up, COLOR.ink);
    // chapéu no prego
    brush.oval(94, foot - 56, 11, 3, COLOR.nest); brush.oval(94, foot - 59, 6, 4, COLOR.nestLight); board(brush, 89, foot - 57, 11, 1, OLD);
  };
  const paintStove = (brush, foot) => { // fogão a lenha
    // a chaminé caiu e levou um pedaço do telhado
    for (let i = 0; i < 20; i++) for (let k = 26, top = 74 + grain(i >> 2, 21) * 16; k < top; k++) {
      const row = Math.floor(k / 8), isJoint = k % 8 === 0 || (i + (row & 1) * 6) % 12 === 0;
      brush.put(505 + i, foot - k, isJoint ? CLAY[2] : i > 16 ? CLAY[0] : CLAY[1]);
    }
    // tijolos soltos em cima dele
    for (const [x, up] of [[530, 40], [536, 39], [541, 41], [499, 41]]) board(brush, x, foot - up, 6, 4, CLAY);
    board(brush, 484, foot - 32, 78, 6, CLAY);
    for (let i = 0; i < 72; i++) for (let k = 0; k < 26; k++) {
      const isJoint = k % 8 === 0 || (i + (k >> 3) * 7) % 15 === 0;
      brush.put(487 + i, foot - k, i > 70 ? CLAY[0] : isJoint ? CLAY[2] : CLAY[1]);
    }
    opening(brush, foot, 512, 5, 24, 14, (i, j) => { // a boca acesa
      if (j < 3 - Math.min(3, i, 23 - i)) return CLAY[2];
      return j > 9 ? COLOR.fireLight : j > 5 ? COLOR.fire : COLOR.burrow;
    });
    for (const [x, half, tall] of [[494, 8, 10], [548, 10, 8]]) { // panelas
      board(brush, x - half, foot - 32 - tall, half * 2, tall, [COLOR.rockLight, COLOR.rockDark, COLOR.ink]);
      board(brush, x - half - 3, foot - 30 - tall, half * 2 + 6, 2, STONE);
    }
  };
  const paintKitchen = (brush, foot) => {
    paintStove(brush, foot);
    for (const up of [48, 62]) board(brush, 582, foot - up, 70, 3); // prateleiras, com pratos e canecas
    for (let i = 0; i < 6; i++) brush.oval(589 + i * 11, foot - 53, 4, 4, i === 2 ? 0 : i % 2 ? COLOR.white : COLOR.rockLight);
    for (let i = 0; i < 4; i++) board(brush, 586 + i * 16, foot - 68, 7, 6, i % 2 ? TILES : CLAY);
    board(brush, 604, foot - 12, 26, 3); for (const x of [607, 624]) board(brush, x, foot - 9, 3, 10); // filtro de barro no banquinho
    board(brush, 608, foot - 30, 18, 18, TILES); board(brush, 610, foot - 40, 14, 10, TILES);
    board(brush, 608, foot - 31, 18, 2, CLAY); board(brush, 613, foot - 43, 8, 3, CLAY); board(brush, 626, foot - 18, 4, 2, STONE);
    for (const [x, long] of [[404, 14], [418, 9], [432, 16]]) { // frigideiras penduradas na viga
      brush.limb([[x, foot - 71], [x, foot - 71 + long]], 1, 1, COLOR.rock, COLOR.rock);
      brush.oval(x, foot - 67 + long, 5, 4, COLOR.rockDark); brush.put(x + 3, foot - 69 + long, COLOR.rockLight);
    }
  };
  const paintRooms = (brush) => {
    const foot = brush.height - 2;
    for (const paint of [paintPorch, paintInnerWall, paintParlor, paintKitchen]) paint(brush, foot);
    charRim(brush, foot, 5); scorch(brush, 376, foot - 128, 22, 0.6);
  };

  // Fachada caiada, com o reboco caindo e a trama de vara e barro à mostra
  const paintLime = (brush, foot) => {
    const patches = Array.from({ length: 13 }, (_, i) => (
      [HOUSE.left + 22 + i * 48 + brush.jitter(26), 26 + brush.randomInt(56), 12 + brush.randomInt(20), 8 + brush.randomInt(12)]
    ));
    for (let x = HOUSE.left; x < HOUSE.right; x++) for (let k = 1; k < wallTop(x) - 9; k++) {
      const rough = (grain(x >> 2, k >> 2) - 0.5) * 0.5;
      const isBare = patches.some(([at, high, reachX, reachY]) => Math.hypot((x - at) / reachX, (k - high) / reachY) + rough < 1);
      const lath = x % 9 < 2 ? COLOR.log : k % 7 < 2 ? COLOR.logLight : grain(x >> 1, k >> 1) > 0.6 ? COLOR.soilDark : COLOR.soil;
      // sombra do beiral
      const eaves = Math.max(0, (30 - roofAt(x) + k) / 13), lime = ramp(x, k, 0.35 + Math.sin(x * 0.021) * 0.35 + eaves, STONE, 0.8);
      brush.put(x, foot - k, isBare ? lath : k < 15 ? TILES[k > 13 ? 0 : grain(x >> 3, k >> 2) > 0.7 ? 2 : 1] : lime);
    }
    for (const x of [HOUSE.left, 214, 366, 518, HOUSE.right - 8]) {
      const tall = Math.min(roofAt(x), roofAt(x + 8));
      board(brush, x, foot - tall + 9, 8, tall - 8);
    }
    beam(brush, [HOUSE.left, foot - 78], [HOUSE.right, foot - 78], 6);
  };
  const blazeAt = (i, j) => { // o fogo que se vê pela janela
    const heat = j + Math.sin(i * 0.8) * 4 + Math.sin(i * 0.37 + 2) * 5;
    return heat > 26 ? COLOR.fireLight : heat > 17 ? COLOR.fire : heat > 9 ? COLOR.fireDark : COLOR.smokeDark;
  };
  const paintShutters = (brush, foot) => {
    for (const x of [126, 430, 588]) {
      opening(brush, foot, x - 4, 30, 42, 42, (i, j) => (i < 4 || i > 37 || j < 4 || j > 37 ? COLOR.log : blazeAt(i, j)));
      for (const side of [x - 21, x + 38]) {
        board(brush, side, foot - 71, 17, 40);
        for (const up of [64, 42]) board(brush, side + 2, foot - up, 13, 3, OLD);
      }
      board(brush, x - 7, foot - 31, 48, 4); soot(brush, x + 17, foot - 84, 26, 26, 1.1);
    }
  };
  const paintFacade = (brush) => {
    const foot = brush.height - 2;
    paintLime(brush, foot); paintShutters(brush, foot);
    board(brush, 292, foot - 66, 44, 67, OLD); for (const x of [296, 307, 318]) board(brush, x, foot - 62, 10, 63); // a porta
    for (const up of [48, 18]) board(brush, 294, foot - up, 38, 4, OLD);
    brush.disc(326, foot - 30, 1, COLOR.nestLight);
    soot(brush, 314, foot - 78, 30, 20); scorch(brush, 330, foot - 10, 12); scorch(brush, 402, foot - 62, 11, 0.35);
    charRim(brush, foot, 9);
  };

  // --- O quintal ----------------------------------------------------------------------------------------
  // Forno de barro: a abóbada lisa e inteira, sem uma chama, e a boquinha escura à esquerda
  const paintOven = (brush) => {
    const foot = brush.height - 2;
    for (let k = 0; k < 24; k++) for (let i = 0; i < 138; i++) { // base de adobe
      const row = k >> 3, joint = k % 8 === 7 || (i + (row & 1) * 9) % 18 === 0;
      brush.put(
        5 + i, foot - k,
        k > 22 ? CLAY[0] : joint ? CLAY[2] : i > 134 ? CLAY[0] : grain((i + row * 9) >> 3, row + 40) > 0.6 ? COLOR.soilLight : CLAY[1],
      );
    }
    brush.oval(90, foot - 24, 51, 46, (distance, across, down) => {
      if (down > 0) return 0;
      const light = across * 0.75 - down * 0.8 + (grain(Math.round(across * 24), Math.round(down * 20)) - 0.5) * 0.22;
      return distance > 0.955 ? COLOR.ink : light > 0.95 ? COLOR.white : light > 0.68 ? CLAY[0] : light > 0.05 ? CLAY[1] : CLAY[2];
    });
    // trincas do barro
    for (const [x, y, long] of [[98, 52, 14], [118, 40, 10], [74, 58, 8]]) for (let k = 0, at = x; k < long; k++) {
      at += brush.jitter(1.6); brush.put(at, foot - y + k, CLAY[2]);
    }
    // aro da boca
    brush.oval(
      51, foot - 23, 17, 31,
      (distance, across, down) => (
        down > 0 ? 0 : distance > 0.6 ? (grain(Math.round(across * 7), Math.round(down * 9)) > 0.45 ? CLAY[2] : CLAY[1]) : COLOR.charDark
      ),
    );
    brush.oval(49, foot - 23, 12, 24, (distance, across, down) => (down > 0 ? 0 : COLOR.ink));
    brush.oval(
      48, foot - 23, 11, 22,
      (distance, across, down) => { if (down <= 0) brush.put(48 + across * 11, foot - 23 + down * 22, 0); return 0; },
    );
    // entrada livre pela esquerda
    for (let x = 30; x < 50; x++) for (let k = 0; k < 22; k++) if (brush.get(x, foot - 24 - k) && x < 42) brush.put(x, foot - 24 - k, 0);
    board(brush, 24, foot - 25, 34, 3, STONE); // soleira de pedra
  };
  // Poço: travessa, roldana, corda e o balde que ainda pinga. "drop" é quanto a gota já caiu
  const paintWell = (drop) => (brush) => {
    const foot = brush.height - 2;
    for (const x of [3, 65]) board(brush, x, foot - 62, 6, 63);
    beam(brush, [0, foot - 62], [74, foot - 64], 6); beam(brush, [6, foot - 48], [16, foot - 58], 3, OLD);
    beam(brush, [66, foot - 48], [56, foot - 58], 3, OLD);
    brush.oval(37, foot - 52, 6, 6, (distance) => (distance > 0.55 ? COLOR.rockLight : distance < 0.12 ? COLOR.ink : COLOR.rockDark));
    for (let y = foot - 50; y < foot - 22; y++) brush.put(43, y, y % 3 ? COLOR.nestLight : COLOR.nestDark);
    for (let y = foot - 52; y < foot - 8; y++) brush.put(31, y, y % 3 ? COLOR.nest : COLOR.nestDark);
    for (let k = 0; k < 11; k++) for (let i = -6 + (k > 7 ? 1 : 0); i <= 6 - (k > 7 ? 1 : 0); i++) {
      brush.put(
        43 + i, foot - 18 + k,
        k === 0 ? COLOR.poolShine : k === 3 || k === 8 ? COLOR.rockDark : i > 3 ? COLOR.logLight : i < -4 ? COLOR.logDark : COLOR.log,
      );
    }
    brush.limb([[37, foot - 18], [40, foot - 23], [46, foot - 23], [49, foot - 18]], 1, 1, COLOR.rockLight, COLOR.rockLight);
    for (const [x, long] of [[40, 3], [46, 5]]) for (let k = 0; k < long; k++) brush.put(x, foot - 7 + k, COLOR.poolLight);
    if (drop !== null) for (let k = 0; k < 3; k++) brush.put(43, foot - 6 + drop + k, k === 2 ? COLOR.poolShine : COLOR.poolLight);
  };
  // Galinheiro de tábua e tela, com a escadinha e a porta escancarada
  const paintCoop = (brush) => {
    const foot = brush.height - 2;
    for (const x of [6, 88]) board(brush, x, foot - 20, 6, 21);
    board(brush, 2, foot - 24, 98, 5); for (let x = 5; x < 96; x += 9) board(brush, x, foot - 56, 9, 33, x % 2 ? WOOD : OLD);
    opening(brush, foot, 36, 26, 20, 24, (i, j) => (i < 2 || i > 17 || j < 2 ? COLOR.logLight : COLOR.burrow));
    board(brush, 58, foot - 50, 9, 24, OLD);
    for (let x = 72; x < 92; x++) for (let y = 30; y < 48; y++) {
      brush.put(x, foot - y, (x + y) % 5 === 0 || (x - y + 90) % 5 === 0 ? COLOR.rock : COLOR.burrow);
    }
    beam(brush, [44, foot - 22], [20, foot], 4); for (let k = 0; k < 5; k++) board(brush, 21 + k * 5, foot - 3 - k * 4, 5, 2, OLD);
    scorch(brush, 10, foot - 40, 9, 0.4); scorch(brush, 84, foot - 24, 9);
  };
  // Bananeiras com as folhas rasgadas e secas pelo calor
  const paintBanana = (brush) => {
    const foot = brush.height - 2, leaf = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark];
    for (const [x, tall, lean] of [[34, 62, -4], [62, 78, 5], [82, 52, 8]]) {
      brush.limb([[x, foot], [x + lean * 0.4, foot - tall * 0.6], [x + lean, foot - tall]], 9, 5, COLOR.leafLight, COLOR.leafDark);
      for (
        const [reach, drop, up] of [[-28, 14, 14], [30, 18, 12], [-18, -2, 24], [20, 0, 26], [6, -10, 26]]
      ) for (let t = 0; t <= 1; t += 0.02) {
        const at = [x + lean + reach * t, foot - tall - up * Math.sin(t * Math.PI * 0.7) + drop * t * t];
        const wide = 5.5 * Math.sin(Math.min(1, t * 1.1 + 0.08) * Math.PI) ** 0.7;
        for (let k = -wide; k <= wide; k++) if (Math.round(t * 50 + k) % 6) {
          brush.put(at[0] + k * 0.25, at[1] + k, leaf[Math.abs(k) < 0.8 ? 0 : k < 0 ? 1 : 2]);
        }
      }
    }
  };

  // --- O porão ------------------------------------------------------------------------------------------
  const barrel = (brush, x, y, radius) => brush.oval(x, y, radius, radius, (distance, across, down) => {
    if (distance > 0.84) return COLOR.rockDark;
    return Math.abs(down) < 0.07 || Math.abs(Math.abs(down) - 0.5) < 0.05 ? COLOR.logDark : across - down > 0.7 ? COLOR.logLight
      : across * down < 0 && distance > 0.7 ? COLOR.logDark : COLOR.log;
  });
  const paintBarrels = (brush) => {
    const foot = brush.height - 2;
    for (const x of [16, 49, 82]) { barrel(brush, x, foot - 15, 15.5); brush.disc(x, foot - 8, 1, COLOR.nestLight); }
    // tábua por cima e calços no chão
    board(brush, 0, foot - 34, 98, 4); for (const x of [32, 65]) board(brush, x - 1, foot - 6, 3, 7, OLD);
  };
  const paintPantry = (brush) => { // prateleiras de compota
    const foot = brush.height - 2;
    for (const x of [2, 74]) board(brush, x, foot - 60, 5, 61);
    [4, 24, 44].forEach((y, row) => {
      board(brush, 2, foot - y, 77, 3);
      for (let x = 10; x < 70; x += 11) if (grain(x, row) > 0.2) {
        const fruit = [TILES, STRAW, [COLOR.hatRedLight, COLOR.hatRed, COLOR.hatRedDark]][(x + row) % 3];
        board(brush, x, foot - y - 11, 8, 11, fruit); board(brush, x, foot - y - 13, 8, 2, STONE);
        brush.put(x + 6, foot - y - 8, COLOR.white);
      }
    });
  };
  const paintStill = (brush) => { // alambique de cobre
    const foot = brush.height - 2;
    for (let i = 0; i < 46; i++) for (let k = 0; k < 16; k++) {
      brush.put(4 + i, foot - k, k % 6 === 5 || (i + (k / 6 | 0) * 7) % 14 === 0 ? COLOR.rockDark : COLOR.rock);
    }
    brush.oval(
      27, foot - 30, 22, 18,
      (distance, across, down) => (
        across * 0.8 - down * 0.7 > 0.72 ? COLOR.white : across * 0.8 - down * 0.7 > 0.3 ? TILES[0] : across - down > -0.5 ? TILES[1]
          : TILES[2]
      ),
    );
    board(brush, 21, foot - 58, 12, 14, TILES);
    brush.oval(27, foot - 59, 10, 6, (distance, across, down) => TILES[across - down > 0.5 ? 0 : 1]);
    brush.limb([[33, foot - 62], [54, foot - 58], [64, foot - 44]], 5, 4, TILES[0], TILES[2]); board(brush, 56, foot - 44, 22, 45);
    for (const y of [38, 14]) board(brush, 56, foot - y, 22, 3, STONE);
    board(brush, 77, foot - 10, 6, 2, TILES);
  };
  // escora
  const paintProp = (brush) => {
    const foot = brush.height - 2; board(brush, 11, 0, 9, foot + 2); beam(brush, [14, 22], [0, 4], 4, OLD);
    beam(brush, [16, 22], [28, 4], 4, OLD); board(brush, 0, 0, 31, 5);
  };
  // mourão do varal
  const paintClothesPole = (brush) => {
    board(brush, 8, 0, 7, brush.height); beam(brush, [0, 6], [22, 4], 4); beam(brush, [2, 17], [9, 8], 2, OLD);
    beam(brush, [20, 16], [13, 8], 2, OLD);
  };

  return {
    queimadaEntrada: drawing(156, 128, paintEntrance, 11),
    queimadaTelheiroA: drawing(200, 116, paintShed(20, loads.hay), 21),
    queimadaTelheiroB: drawing(152, 164, paintShed(0, loads.trough), 22),
    queimadaTelheiroC: drawing(190, 130, paintShed(-20, loads.tools), 23),
    queimadaEmbarcadouro: drawing(152, 98, paintChute, 24), queimadaPinguela: drawing(232, 104, paintFootbridge, 26),
    queimadaCarroDeBoi: drawing(146, 56, paintCart, 4),
    queimadaCataVento: drawing(92, 226, paintWindTower, 5),
    ...Object.fromEntries(Array.from({ length: 10 }, (_, i) => [`queimadaRoda${i + 1}`, drawing(79, 79, paintWindWheel(i / 2), 5)])),
    queimadaCasaDentro: drawing(704, 178, paintRooms, 31), queimadaCasaFora: drawing(704, 178, paintFacade, 32),
    queimadaForno: drawing(148, 76, paintOven, 6),
    ...Object.fromEntries([null, 0, 5, 14, 27].map((drop, i) => [`queimadaPoco${i + 1}`, drawing(76, 96, paintWell(drop), 7)])),
    queimadaGalinheiro: drawing(104, 60, paintCoop, 8), queimadaBananeira: drawing(118, 112, paintBanana, 9),
    queimadaBarris: drawing(98, 37, paintBarrels, 10), queimadaCompotas: drawing(82, 64, paintPantry, 12),
    queimadaAlambique: drawing(86, 70, paintStill, 13), queimadaEscora: drawing(32, 92, paintProp, 14),
    queimadaMourao: drawing(24, 112, paintClothesPole, 15),
  };
})());
