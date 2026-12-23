/* =====================================================================================================
   BIOMA DA QUEIMADA GRANDE, quarta parte: árvores, a caixa-d'água e o que ficou pelo caminho
   ===================================================================================================== */

addSprites((() => {
  const { board, beam, scorch, soot, WOOD, OLD, STONE, STRAW } = BIOMA_QUEIMADA.kit;
  const DRY = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], DARK = [COLOR.leaf, COLOR.leafDark, COLOR.charDark];

  // Casca grossa: sulcos em pé que serpenteiam, luz à direita. "halfAt" é a meia largura do tronco em cada altura
  const bark = (brush, middle, foot, tall, halfAt, leanAt = () => 0) => {
    for (let k = 0; k < tall; k++) {
      const half = halfAt(k), shift = leanAt(k);
      for (let i = -Math.round(half); i <= half; i++) {
        const across = i / half, groove = Math.sin(i * 0.62 + Math.sin(k * 0.05 + i * 0.08) * 2.4) + Math.sin(i * 0.23 + k * 0.021) * 0.6;
        const light = across * 1.05 + groove * 0.33 + (grain((i + 400) >> 1, k >> 3) - 0.5) * 0.4;
        brush.put(
          middle + shift + i, foot - k,
          light > 0.95 ? COLOR.logLight : light > 0.02 ? COLOR.log : light > -0.85 ? COLOR.logDark : COLOR.burrow,
        );
      }
    }
  };
  // Galho roliço em qualquer ângulo, que afina de uma ponta à outra
  const bough = (brush, points, from, to) => points.slice(1).forEach(([toX, toY], i) => {
    const [fromX, fromY] = points[i], steps = Math.ceil(Math.hypot(toX - fromX, toY - fromY));
    for (let step = 0; step <= steps; step++) {
      const along = step / steps, radius = lerp(from, to, (i + along) / (points.length - 1)) / 2;
      brush.oval(lerp(fromX, toX, along), lerp(fromY, toY, along), Math.max(1, radius), Math.max(1, radius), (_, across, down) => {
        const light = across * 0.6 - down * 0.8;
        return light > 0.55 ? COLOR.logLight : light > -0.35 ? COLOR.log : COLOR.logDark;
      });
    }
  });
  // Folhas em brasa espalhadas pela copa
  const singe = (brush, x, y, radiusX, radiusY, count) => {
    for (let n = 0; n < count; n++) {
      const angle = brush.random() * Math.PI * 2, reach = Math.sqrt(brush.random()) * 0.95, column = x + Math.cos(angle) * radiusX * reach;
      const row = y + Math.sin(angle) * radiusY * reach;
      if (!brush.get(column, row)) continue;
      brush.put(column, row, brush.chance(0.3) ? COLOR.fireLight : COLOR.fire); brush.put(column + 1, row, COLOR.fireDark);
      if (brush.chance(0.5)) brush.put(column, row + 1, COLOR.fireDark);
    }
  };
  // Fendas acesas na casca: o fogo anda por dentro
  const emberCracks = (brush, middle, foot, spots) => {
    for (const [across, up, long] of spots) for (let k = 0, x = middle + across; k < long; k++) {
      if (brush.chance(0.3)) x += brush.chance(0.5) ? 1 : -1;
      const hot = Math.sin((k / long) * Math.PI);
      for (const side of [-1, 1]) if (brush.get(x + side, foot - up - k)) {
        brush.put(x + side, foot - up - k, hot > 0.5 ? COLOR.fireDark : COLOR.burrow);
      }
      brush.put(x, foot - up - k, hot > 0.75 ? COLOR.fireLight : hot > 0.35 ? COLOR.fire : COLOR.fireDark);
    }
  };

  // --- Mangueira: tronco curto e copa pesada, sapecada. "boughs" são as copas em que se pisa: [distância do tronco, altura, raio]
  const paintMango = (boughs, extras = [], thick = 26) => (brush) => {
    const foot = brush.height - 2, middle = brush.width / 2, fork = clamp(Math.min(...boughs.map(([, up]) => up)) * 0.6, 24, 70);
    const crown = (across, up, radiusX, radiusY, tones = DARK) => paintFoliage(
      brush, middle + across, foot - up, radiusX, radiusY, tones, { tuft: 3.4 },
    );
    const branch = (across, up, wide) => bough(
      brush,
      [
        [middle, foot - fork + 6], [middle + across * 0.2, foot - lerp(fork, up, 0.35)],
        [middle + across * 0.65, foot - lerp(fork, up, 0.7)], [middle + across, foot - up],
      ],
      wide, 5,
    );
    extras.forEach(([across, up, radius]) => {
      branch(across, up, 9); crown(across, up + 4, radius, radius * 0.5);
      singe(brush, middle + across, foot - up - 4, radius, radius * 0.5, 8);
    });
    for (const [across, up, radius] of boughs) {
      crown(across - radius * 0.3, up + 18, radius * 0.72, 20); crown(across + radius * 0.35, up + 12, radius * 0.66, 17);
    }
    bark(brush, middle, foot, fork + 6, (k) => thick / 2 + 9 * Math.exp(-k / 9) + Math.sin(k * 0.2) * 1.2);
    boughs.forEach(([across, up]) => branch(across, up - 4, thick * 0.45));
    for (const [across, up, radius] of boughs) {
      crown(across + radius * 0.1, up + 27, radius * 0.5, 9, DRY); singe(brush, middle + across, foot - up - 16, radius, 20, 16);
      // mangas
      for (let i = 0; i < radius / 9; i++) {
        const x = middle + across + brush.jitter(radius * 1.5), y = foot - up + 6 + brush.randomInt(9);
        brush.limb([[x, y - 7], [x, y]], 1, 1, COLOR.leaf, COLOR.leaf);
        brush.oval(x, y + 3, 2, 3, (distance, sideways, down) => (sideways - down > 0.4 ? COLOR.leafLight : COLOR.buritiFruit));
      }
    }
    emberCracks(brush, middle, foot, [[-4, 8, fork * 0.6], [6, 20, fork * 0.4]]);
  };

  // --- A mangueira centenária: por fora arde, por dentro é oca -------------------------------------------
  // Desenhada uma vez só, num papel do tamanho da árvore; a casca da frente do oco é um recorte do mesmo desenho
  // o recorte: colunas e alturas a partir do pé
  const GIANT = { width: 420, height: 372, hollow: { left: 148, right: 272, low: 164, high: 270 } };
  const GIANT_CROWNS = [
    [-120, 292, 62, 28], [118, 288, 66, 30], [-40, 326, 74, 34], [58, 330, 70, 32], [-164, 238, 40, 20], [168, 234, 38, 18],
  ];
  const GIANT_LIMBS = [ // grossura no tronco, grossura na ponta e por onde passa: [distância do meio, altura]
    [15, 6, [-46, 206], [-110, 224], [-164, 234]], [15, 6, [46, 204], [108, 220], [168, 230]],
    [20, 8, [-50, 96], [-96, 106], [-142, 106]], [17, 8, [-50, 158], [-76, 172], [-98, 174]], [18, 7, [50, 84], [104, 92], [168, 93]],
  ];
  const GIANT_FORKS = [ // a forquilha, na frente do tronco
    [44, 9, [-30, 262], [-66, 278], [-98, 288], [-134, 292]], [44, 9, [30, 262], [68, 276], [100, 286], [132, 290]],
    [38, 10, [-10, 280], [-26, 308], [-48, 338]], [36, 10, [16, 280], [40, 308], [62, 342]],
  ];
  const paintGiant = (brush) => {
    const foot = GIANT.height - 2, middle = GIANT.width / 2;
    const crown = ([across, up, radiusX, radiusY], tones) => paintFoliage(
      brush, middle + across, foot - up, radiusX, radiusY, tones, { tuft: 4 },
    );
    const limb = ([from, to, ...points]) => bough(brush, points.map(([across, up]) => [middle + across, foot - up]), from, to);
    const halfAt = (k) => {
      const dome = Math.sqrt(Math.max(0, 1 - Math.max(0, (k - 264) / 38) ** 2)); // o tronco fecha em cima, por trás da forquilha
      return (57 + 46 * Math.exp(-k / 26) + Math.sin(k * 0.045) * 2.5) * dome;
    };
    for (const place of GIANT_CROWNS) { crown(place, DARK); singe(brush, middle + place[0], foot - place[1], place[2], place[3], 22); }
    GIANT_LIMBS.forEach(limb);
    bark(brush, middle, foot, 300, halfAt);
    GIANT_FORKS.forEach(limb);
    crown([-6, 292, 24, 9], DARK); crown([16, 286, 17, 7], DRY);
    for (let i = 0; i < 9; i++) { // sapopemas
      const x = -88 + i * 22;
      const points = [[middle + x * 1.16, foot], [middle + x * 0.86, foot - 12], [middle + x * 0.66, foot - 34 - (i % 3) * 8]];
      brush.limb(points, 5, 2, COLOR.logLight, COLOR.logDark);
    }
    for (const [across, up, radius] of [[26, 122, 9], [-22, 78, 7], [34, 44, 6]]) { // nós da madeira
      const ring = (distance) => (distance > 0.7 ? COLOR.logLight : distance > 0.4 ? COLOR.logDark : COLOR.log);
      brush.oval(middle + across, foot - up, radius, radius * 1.3, ring);
    }
    emberCracks(brush, middle, foot, [
      [-30, 20, 60], [8, 70, 48], [40, 110, 44], [-44, 118, 30], [20, 178, 58], [-8, 196, 60], [46, 200, 50], [-26, 240, 30], [-2, 14, 40],
    ]);
    soot(brush, middle - 30, foot - 232, 30, 34, 1.2); soot(brush, middle + 30, foot - 150, 22, 30, 0.8);
    for (const place of [[-104, 300, 40, 12], [90, 300, 44, 13], [-20, 340, 48, 13], [70, 346, 40, 10]]) crown(place, DRY);
  };
  // O rombo que o fogo abre do outro lado: quanto de casca falta, a partir da direita, nesta altura acima do piso
  const riftAt = (up) => (up < 0 || up > 42 ? 0 : 9 + Math.sqrt(1 - up / 42) * 13 + (grain(up >> 2, 3) - 0.5) * 8);
  const paintHollowBark = (isOpen) => (brush) => {
    const { left, high, low } = GIANT.hollow, foot = GIANT.height - 2, top = foot - high;
    const onto = (put) => ({
      ...createDice(77), ...createShapes(put), put, get: (x, y) => brush.get(x - left, y - top), width: GIANT.width, height: GIANT.height,
    });
    paintGiant(onto((x, y, color) => brush.put(x - left, y - top, color)));
    // a boca, à esquerda, no nível do piso do oco
    const floor = foot - low - 18 - top;
    const inMouth = (x, y) => Math.hypot(Math.max(0, x - 6) / 27, Math.max(0, floor - 20 - y) / 21) + (y > floor ? 9 : 0);
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      const far = inMouth(x, y) + (grain(x >> 1, y >> 1) - 0.5) * 0.12;
      if (far < 1) brush.put(x, y, 0); else if (far < 1.1 && brush.get(x, y)) brush.put(x, y, COLOR.burrow);
      else if (far < 1.24 && brush.get(x, y)) brush.put(x, y, COLOR.logLight);
      const rift = isOpen ? riftAt(floor - y) : 0, inside = rift ? x - (brush.width - 4 - rift) : -1;
      if (inside >= 0 && inside < rift - 1) {
        brush.put(x, y, inside < 2 ? COLOR.ember : inside < 4 ? COLOR.logLight : (x + (y >> 2)) % 5 ? COLOR.burrow : COLOR.logDark);
      }
    }
  };

  // O oco por dentro: fibra escura, frestas acesas, serragem no piso e um ninho de palha para o ovo. "eaten" vai de 0 (inteiro) a
  // 1 (aberto): a brasa rói o lado direito, de fora para dentro, e só quando ele cai se vê o clarão lá fora
  const paintHollow = (eaten) => (brush) => {
    const { width, height } = brush, floor = height - 18, roof = 24, middle = width / 2 + 3;
    paintHollowBark(false)({ ...brush, ...createDice(77) });
    for (let x = 0; x < width - 6; x++) {
      const across = (x - middle) / (width / 2 - 8), arch = roof + Math.max(0, Math.abs(across) - 0.55) ** 2 * 70 * (x < middle ? 0.2 : 1);
      for (let y = Math.round(arch); y < floor; y++) {
        const fiber = Math.sin(x * 0.5 + Math.sin(y * 0.09 + x * 0.05) * 2) + Math.sin(x * 0.19) * 0.7;
        const near = Math.max(0, 1 - Math.hypot((x - 86) / 46, (y - floor + 12) / 40));
        brush.put(
          x, y, ramp(x, y, 0.55 + fiber * 0.35 + near * 1.6 - (y < arch + 5 ? 0.8 : 0), [COLOR.burrow, COLOR.logDark, COLOR.log], 0.8),
        );
      }
      if (x < width - 8) for (let k = 0; k < 4; k++) brush.put(x, floor + k, k === 0 ? COLOR.nest : k < 2 ? COLOR.logLight : COLOR.logDark);
    }
    // frestas por onde se vê o fogo de fora
    for (const [x, from, long] of [[34, 34, 26], [58, 27, 18], [103, 40, 30]]) for (let k = 0; k < long; k++) {
      const wave = Math.round(Math.sin(k * 0.4 + x) * 1.4);
      brush.put(x + wave, from + k, COLOR.fireLight); brush.put(x + wave + 1, from + k, COLOR.fire);
      brush.put(x + wave - 1, from + k, COLOR.fireDark);
    }
    for (let i = -17; i <= 17; i++) { // o ninho
      const tall = 5 - (i / 17) ** 2 * 3 + (Math.abs(i) > 11 ? 3 : 0) + brush.randomInt(3);
      for (let k = 0; k < tall; k++) brush.put(75 + i, floor - k, STRAW[brush.randomInt(3)]);
    }
    for (let y = 0; y < floor; y++) for (let inside = 0, wide = riftAt(floor - y) * eaten; inside < wide; inside++) {
      const glow = ramp(inside, y, 3.4 - (floor - y) / 16, [COLOR.sky2, COLOR.sky3, COLOR.sky4, COLOR.sky5], 0.8);
      const coal = inside < 4 ? COLOR.fire : grain(inside >> 1, y >> 1) > 0.86 ? COLOR.ember : COLOR.charDark;
      brush.put(width - 5 - wide + inside, y, inside < 2 ? COLOR.fireLight : eaten < 1 ? coal : glow);
    }
  };

  const hollow = (paint, seed) => drawing(GIANT.hollow.right - GIANT.hollow.left, GIANT.hollow.high - GIANT.hollow.low, paint, seed);

  // --- Árvores de enfeite, atrás do caminho
  const paintGum = (seed) => (brush) => { // eucalipto em pé, de casca lisa e manchada
    const foot = brush.height - 2, middle = brush.width / 2, tall = brush.height - 40;
    const leanAt = (k) => Math.sin(k * 0.011 + seed) * 6 - Math.sin(seed) * 6;
    for (let k = 0; k < tall; k++) {
      const half = 5.5 - (k / tall) * 3;
      for (let i = -Math.round(half); i <= half; i++) {
        brush.put(
          middle + leanAt(k) + i, foot - k,
          i > half - 1.5 ? COLOR.logLight : grain(
            (i + 20) >> 1, (k + seed * 90) >> 4,
          ) > 0.62 ? COLOR.logDark : i < -half + 1.5 ? COLOR.burrow : COLOR.log,
        );
      }
    }
    for (let n = 0; n < 11; n++) {
      const k = tall * (0.52 + n * 0.045), side = n % 2 ? 1 : -1, reach = (tall - k) * 0.42 + 12, root = [middle + leanAt(k), foot - k];
      const tip = [root[0] + side * reach, root[1] - 12 - brush.randomInt(9)];
      brush.limb([root, tip], 2, 1, COLOR.log, COLOR.logDark);
      paintFoliage(brush, tip[0], tip[1], 9 + brush.randomInt(6), 5 + brush.randomInt(3), n > 7 ? DRY : DARK, { tuft: 2.2 });
    }
    paintFoliage(brush, middle + leanAt(tall), foot - tall - 4, 13, 10, DRY, { tuft: 2.4 });
    emberCracks(brush, middle + leanAt(60), foot, [[0, 40, 34], [1, 104, 26]]);
  };
  const paintSnag = (brush) => { // árvore que já queimou: carvão e pontas em brasa
    const foot = brush.height - 2, coal = [COLOR.char, COLOR.charDark];
    const grow = (x, y, angle, long, thick) => {
      const toX = x + Math.cos(angle) * long, toY = y + Math.sin(angle) * long;
      brush.limb([[x, y], [toX, toY]], thick, Math.max(1, thick - 2), ...coal);
      if (long < 10) { brush.disc(toX, toY, 0.8, COLOR.ember); return; }
      for (const turn of [-0.5, 0.42]) {
        grow(toX, toY, angle + turn + brush.jitter(0.4), long * (0.6 + brush.random() * 0.18), Math.max(1, thick - 2.4));
      }
    };
    grow(brush.width / 2, foot, -Math.PI / 2 + brush.jitter(0.16), brush.height * 0.32, 11);
    emberCracks(brush, brush.width / 2, foot, [[-2, 6, 26], [3, 18, 22]]);
  };
  const paintScarecrow = (brush) => { // espantalho com o braço em brasa
    const foot = brush.height - 2;
    board(brush, 26, foot - 58, 4, 59); beam(brush, [4, foot - 42], [52, foot - 45], 3);
    for (let k = 0; k < 24; k++) for (let i = -9 + (k >> 3); i <= 9 + (k >> 3); i++) {
      brush.put(28 + i, foot - 44 + k, k % 7 < 2 || (i + 30) % 7 < 2 ? COLOR.hatRedDark : i > 5 ? COLOR.hatRedLight : COLOR.hatRed);
    }
    for (const side of [-1, 1]) for (let i = 0; i < 15; i++) for (let k = 0; k < 7 - i * 0.15; k++) {
      brush.put(28 + side * (9 + i), foot - 45 + k, (i + k) % 7 < 2 ? COLOR.hatRedDark : COLOR.hatRed);
    }
    for (let i = 0; i < 5; i++) {
      brush.put(2 - (i >> 2), foot - 44 + i, STRAW[1]); brush.put(53 + (i % 2), foot - 46 + i, STRAW[0]);
      brush.put(20 + i * 4, foot - 19 + i % 2, STRAW[1]);
    }
    brush.oval(28, foot - 52, 6, 6, (distance, across) => (across > 0.4 ? STRAW[0] : STRAW[1])); brush.put(30, foot - 53, COLOR.ink);
    brush.put(26, foot - 53, COLOR.ink); board(brush, 26, foot - 50, 5, 1, OLD);
    brush.oval(28, foot - 57, 13, 2.4, COLOR.hatStrawDark); brush.oval(28, foot - 60, 7, 5, COLOR.hatStraw);
    board(brush, 21, foot - 59, 14, 2, [COLOR.hatStrawDark, COLOR.hatStrawDark, COLOR.hatStrawDark]);
    scorch(brush, 8, foot - 42, 8, 0.4); scorch(brush, 36, foot - 24, 6);
  };
  const paintSkeleton = (brush) => { // ossada de boi no leito seco
    const foot = brush.height - 2, bone = (points, from, to) => brush.limb(points, from, to, COLOR.white, COLOR.rock);
    bone([[18, foot - 27], [50, foot - 33], [84, foot - 24], [104, foot - 6]], 4, 2);
    for (let i = 0; i < 8; i++) {
      const x = 28 + i * 7, y = foot - 30 - Math.sin(i * 0.4) * 3;
      bone([[x, y], [x - 7, y + 12], [x - 4, foot - 5 + (i % 2)], [x + 2, foot]], 3, 1);
    }
    bone([[88, foot - 22], [92, foot - 10], [86, foot]], 4, 3); bone([[20, foot - 22], [22, foot - 10], [27, foot]], 4, 3);
    brush.stamp(
      {
        axis: 10,
        rows: [
          'l................l..', '.ll............ll...', '..dll.mllllm.lld....', '...ddllllllllld.....', '.....l#llll#lm......',
          '.....llllllllm......', '......dllllm........', '......mllllm........', '.......l#l#.........', '.......dmmd.........',
        ],
      },
      10, foot - 14, { l: COLOR.white, m: COLOR.rockLight, d: COLOR.rock, '#': COLOR.ink },
    );
  };

  // --- A água da fazenda: cavalete da calha e a caixa-d'água --------------------------------------------------
  const paintTrestle = (brush) => {
    const foot = brush.height - 2;
    for (const [from, to] of [[2, 11], [32, 22]]) beam(brush, [from, foot], [to, 6], 4);
    for (let y = 30; y < foot; y += 34) {
      const spread = (y / foot) * 9; beam(brush, [11 - spread, y], [26 + spread, y + 1], 3, OLD);
      beam(brush, [11 - spread, y + 30], [26 + spread * 0.8, y + 4], 2, OLD);
    }
    board(brush, 4, 2, 30, 5);
  };
  const paintTowerLegs = (brush) => {
    const foot = brush.height - 2;
    for (const [low, high] of [[8, 18], [48, 50], [92, 84], [110, 100]]) {
      beam(brush, [low, foot], [high, 6], 6, low === 8 || low === 110 ? WOOD : OLD);
    }
    for (const y of [24, 50]) board(brush, 12 - y * 0.05, y, 98 + y * 0.1, 4, OLD);
    beam(brush, [14, foot - 8], [98, 30], 3); beam(brush, [106, foot - 8], [22, 30], 3, OLD);
    board(brush, 6, 0, 110, 7);
  };
  // Andaime com a escada de subir na caixa-d'água, e o cano que leva a água dela até a calha
  const paintScaffold = (brush) => {
    const foot = brush.height - 2, iron = [COLOR.rockLight, COLOR.rock, COLOR.rockDark];
    beam(brush, [104, foot - 82], [4, foot - 41], 7, iron);
    for (const [x, up] of [[92, 80], [48, 62], [12, 47]]) board(brush, x, foot - up, 4, 11, iron);
    for (let k = 0; k < 6; k++) brush.put(2 + (k >> 1), foot - 37 + k, COLOR.poolLight);
    for (const x of [55, 91]) board(brush, x, foot - 90, 5, 91);
    for (let up = 12; up < 86; up += 13) board(brush, 58, foot - up, 35, 3, OLD);
    beam(brush, [57, foot - 4], [92, foot - 40], 3, OLD);
  };
  // Tanque de aduelas com cintas de ferro. "burst" é o rombo da direita, por onde a água sai
  const paintTank = (burst) => (brush) => {
    const { width, height } = brush, half = width / 2 - 3;
    for (let i = -half; i <= half; i++) for (let y = 4; y < height; y++) {
      const across = i / half, stave = Math.floor((Math.asin(clamp(across, -1, 1)) / Math.PI + 0.5) * 22);
      const joint = Math.floor((Math.asin(clamp((i - 1) / half, -1, 1)) / Math.PI + 0.5) * 22) !== stave;
      const light = across * 0.9 + (grain(stave, 3) - 0.5) * 0.5, hoop = [12, 34, 56].some((at) => y >= at && y < at + 3);
      brush.put(
        width / 2 + i, y,
        hoop ? STONE[
          across > 0.35 ? 0 : across > -0.5 ? 1 : 2
        ] : joint ? COLOR.logDark : light > 0.5 ? COLOR.logLight : light > -0.5 ? COLOR.log : COLOR.logDark,
      );
    }
    // chora pelas juntas
    for (const x of [22, 38, 61, 80]) for (let k = 0, long = 10 + brush.randomInt(26); k < long; k++) {
      brush.put(x + (k >> 4), height - 1 - k, k % 5 ? COLOR.poolMid : COLOR.poolLight);
    }
    board(brush, 0, 0, width, 5); board(brush, 4, 5, width - 8, 2, OLD);
    if (!burst) return;
    for (let y = 16; y < height; y++) for (let x = width - 46; x < width; x++) {
      const far = Math.hypot((x - width + 4) / 38, (y - 44) / 30) + (Math.abs((x % 9) - 4) - 2) * 0.05;
      if (far < 1) brush.put(x, y, far > 0.86 ? COLOR.logDark : y > 40 ? (y < 43 ? COLOR.poolShine : COLOR.poolMid) : COLOR.burrow);
    }
  };

  // Tranqueira: troncos, réguas de cerca e uma roda de carroça, empilhados no meio da estrada
  const paintBarricade = (brush) => {
    const foot = brush.height - 2;
    brush.oval(50, foot - 22, 21, 21, (distance) => (distance > 0.7 ? COLOR.logDark : distance < 0.07 ? COLOR.log : 0));
    for (let k = 0; k < 6; k++) {
      brush.limb(
        [[50, foot - 22], [50 + Math.cos(k * 1.05 + 0.3) * 18, foot - 22 + Math.sin(k * 1.05 + 0.3) * 18]], 2, 2, COLOR.log, COLOR.logDark,
      );
    }
    for (const [from, to, thick, tones] of [
      [[2, foot - 6], [52, foot - 88], 9, OLD], [[68, foot - 2], [16, foot - 80], 9, WOOD], [[0, foot - 34], [71, foot - 44], 7, WOOD],
      [[4, foot - 66], [66, foot - 56], 6, OLD], [[34, foot], [40, foot - 92], 7, WOOD], [[6, foot - 12], [70, foot - 16], 8, WOOD],
    ]) beam(brush, from, to, thick, tones);
    for (const [x, up, radius] of [[52, 88, 10], [16, 78, 9], [40, 92, 8], [70, 42, 8], [2, 34, 7], [30, 40, 7]]) {
      scorch(brush, x, foot - up, radius, 0.45);
    }
  };

  // Faixa de fumaça rasteira, pontilhada nas beiradas
  const paintSmoke = (reach) => (brush) => {
    const middle = brush.width / 2, phase = brush.random() * 9;
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      const across = (x - middle) / reach, down = (y - brush.height / 2 - Math.sin(x * 0.05 + phase) * 4) / 9;
      if ((1 - across ** 2 - down ** 2 - Math.sin(x * 0.12 + phase) * 0.22) * 9 > BAYER[(y & 3) * 4 + (x & 3)]) {
        brush.put(x, y, COLOR.smoke);
      }
    }
  };

  // Galho que a brasa partiu: a ponta quebrada, à esquerda, ainda brilha
  const paintBrokenBough = (brush) => {
    bough(brush, [[4, 14], [22, 11], [44, 6]], 7, 3);
    bough(brush, [[18, 11], [28, 3]], 3, 2); bough(brush, [[28, 10], [40, 15]], 3, 2);
    for (let k = 0; k < 8; k++) brush.put(1 + brush.randomInt(4), 10 + k, k % 2 ? COLOR.fire : COLOR.ember);
    for (const [x, y] of [[29, 4], [38, 5], [45, 6], [41, 14]]) {
      brush.oval(x, y, 4, 2.5, (far) => (far > 0.6 ? COLOR.leafDark : COLOR.leaf));
    }
  };

  return {
    queimadaGalho: drawing(52, 20, paintBrokenBough, 91),
    queimadaMangueiraA: drawing(300, 196, paintMango([[-75, 120, 56], [72, 104, 58]], [[-2, 146, 34]]), 41),
    queimadaMangueiraB: drawing(280, 164, paintMango([[-76, 91, 54], [66, 75, 56]], [[0, 118, 30]]), 42),
    queimadaMangueiraC: drawing(320, 190, paintMango([[-50, 59, 48], [92, 115, 54]], [[24, 138, 30]]), 43),
    queimadaMangueiraD: drawing(320, 180, paintMango([[-50, 113, 54], [105, 99, 58]], [[20, 134, 28]]), 44),
    queimadaMangueiraE: drawing(260, 214, paintMango([[-40, 132, 54], [72, 152, 40]], [[-4, 172, 32]], 22), 45),
    queimadaCentenaria: drawing(GIANT.width, GIANT.height, (brush) => paintGiant({ ...brush, ...createDice(77) }), 77),
    queimadaCasca: hollow(paintHollowBark(false), 77), queimadaCascaAberta: hollow(paintHollowBark(true), 77),
    queimadaOco: hollow(paintHollow(0), 78), queimadaOcoRoido1: hollow(paintHollow(0.4), 78),
    queimadaOcoRoido2: hollow(paintHollow(0.8), 78), queimadaOcoAberto: hollow(paintHollow(1), 78),
    queimadaEucaliptoA: drawing(120, 264, paintGum(1), 51), queimadaEucaliptoB: drawing(130, 306, paintGum(2.6), 52),
    queimadaSecaA: drawing(150, 150, paintSnag, 61), queimadaSecaB: drawing(170, 178, paintSnag, 64),
    queimadaEspantalho: drawing(58, 70, paintScarecrow, 65), queimadaOssada: drawing(110, 48, paintSkeleton, 66),
    queimadaFumaca1: drawing(132, 30, paintSmoke(62), 81), queimadaFumaca2: drawing(188, 30, paintSmoke(90), 82),
    queimadaFumaca3: drawing(240, 30, paintSmoke(116), 83),
    queimadaTranqueira: drawing(72, 100, paintBarricade, 75),
    queimadaCavalete: drawing(40, 214, paintTrestle, 71), queimadaTorrePes: drawing(122, 76, paintTowerLegs, 72),
    queimadaAndaime: drawing(108, 94, paintScaffold, 74), queimadaTanque: drawing(104, 74, paintTank(false), 73),
    queimadaTanqueRoto: drawing(104, 74, paintTank(true), 73),
  };
})());
