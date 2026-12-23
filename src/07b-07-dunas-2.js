/* =====================================================================================================
   BIOMA DE DUNAS E FERVEDOUROS, segunda parte: as rochas, as plantas, os bichos, os obstáculos e o abrigo
   ===================================================================================================== */

const DUNAS_MORADORES = (() => {
  const { noiseOn, paintGolden, sandstoneAt } = DUNAS_PAISAGEM;
  const GOLDEN = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark], LEAF = [COLOR.buritiLight, COLOR.buritiLeaf, COLOR.buritiDark];
  const GREEN = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];

  // --- Rocha que passa por trás do caminho -------------------------------------------------------------
  // As mesas e a janela da Pedra Furada são só a fatia em que se pisa. O resto da rocha fica atrás, um tom mais escuro e com as mesmas
  // camadas deitadas: os pés das mesas, que o vento afinou, e os pilares da pedra. Medidas no mundo: (left, top) é o canto de cima

  const STEPPED = [COLOR.rockLight, COLOR.extra8, COLOR.rock, COLOR.rockDark, COLOR.extra9];
  const inShade = new Map(STEPPED.map((color, i) => [color, STEPPED[Math.min(i + 1, STEPPED.length - 1)]]));

  // Pé de mesa: largo em cima, onde segura a laje, fino no meio e aberto outra vez no chão
  const stemShape = ({ width, height, waist, bend = 0 }) => (x, y, rough) => {
    const t = y / height;
    const half = t < 0.6 ? lerp(width / 2 - 6, waist / 2, smoothstep(t / 0.6)) : lerp(waist / 2, width * 0.36, ((t - 0.6) / 0.4) ** 1.8);
    return Math.abs(x - width / 2 - bend * Math.sin(t * Math.PI) - rough * 5) < half + rough * 7;
  };
  // Pedra Furada: um corpo só, com o vão embaixo e a janela no meio
  const pierced = (x, y, rough) => {
    const altitude = 262 - y;
    const isIn = (centerX, centerY, radiusX, radiusY) => (
      ((x - centerX) / radiusX) ** 2 + ((altitude - centerY) / radiusY) ** 2 < 1 + rough * 0.12
    );
    const flare = altitude < 36 ? (36 - altitude) * 0.14 : 0, left = 37 + 6 * Math.sin(altitude / 23) - flare + rough * 6;
    const right = 462 + 6 * Math.sin(altitude / 19 + 2) + flare + rough * 6;
    return x > left && x < right && !isIn(252, 190, 150, 88) && !isIn(250, -104, 130, 128);
  };
  const ROCKS = {
    dunasTalo1: { left: 3080, top: 22, width: 170, height: 140, shape: stemShape({ width: 170, height: 140, waist: 74, bend: -7 }) },
    dunasTalo2: { left: 3952, top: 50, width: 160, height: 160, shape: stemShape({ width: 160, height: 160, waist: 62, bend: 8 }) },
    dunasTalo3: { left: 4468, top: 90, width: 196, height: 220, shape: stemShape({ width: 196, height: 220, waist: 84, bend: -10 }) },
    dunasPedraFundo: { left: 4985, top: 262, width: 500, height: 392, shape: pierced },
  };
  const paintRockBehind = ({ left, top, width, height, shape }) => (brush) => {
    const rough = noiseOn(width, Math.round(width / 11), 61), isRock = (x, y) => shape(x, y, rough(x, y / 9) - 0.5);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      if (!isRock(x, y)) continue;
      const color = inShade.get(sandstoneAt(left + x, y - top));
      const toEdge = !isRock(x + 1, y) ? 1 : !isRock(x + 3, y) ? 2 : !isRock(x - 3, y) || !isRock(x, y + 2) ? 3 : 0;
      brush.put(x, y, toEdge === 1 ? COLOR.rockLight : toEdge === 2 ? COLOR.extra8 : toEdge === 3 ? COLOR.extra9 : color);
    }
  };

  // --- Buriti ------------------------------------------------------------------------------------------------

  // Folha: um pecíolo e, na ponta dele, um leque de tiras que se abrem e pendem. A luz vem do alto e da direita
  const paintFan = (pen, x, y, angle, reach, size, [light, middle, dark]) => {
    const tipX = x + Math.cos(angle) * reach, tipY = y - Math.sin(angle) * reach;
    if (reach > 2) pen.limb([[x, y], [lerp(x, tipX, 0.5), lerp(y, tipY, 0.5) - reach * 0.07], [tipX, tipY]], 2, 1, middle, dark);
    for (let i = -6; i <= 6; i++) {
      const turn = angle + i * 0.29, far = size * (1 - Math.abs(i) * 0.04), facing = Math.sin(turn) * 0.62 + Math.cos(turn) * 0.6;
      const color = facing > 0.42 ? light : facing > -0.3 ? middle : dark;
      for (let k = 0; k < far; k += 0.7) {
        pen.put(tipX + Math.cos(turn) * k, tipY - Math.sin(turn) * k + (k / far) ** 2 * size * 0.36, color);
      }
    }
  };

  // Tronco anelado, com a saia de folhas secas e os cachos de fruto. Devolve onde nasce a copa
  const paintStem = (brush, trunk, sway = 0) => {
    const foot = brush.height - 1, at = (up) => brush.width / 2 + sway * (up / trunk) ** 2;
    for (let up = 0; up < trunk; up++) {
      const half = up < 6 ? 5 - up * 0.25 : 3, x = Math.round(at(up)), isRing = up % 9 === 0;
      for (let i = -Math.round(half); i <= half; i++) {
        const isDark = isRing || i < -half + 1.8;
        brush.put(x + i, foot - up, isDark ? COLOR.buritiTrunkDark : i > half - 1.6 ? COLOR.buritiTrunkLight : COLOR.buritiTrunk);
      }
    }
    const x = at(trunk), y = foot - trunk;
    for (let i = 0; i < 16; i++) {
      brush.limb([[x + i - 8, y], [x + (i - 7.5) * 1.5, y + 9 + brush.randomInt(9)]], 1, 1, i > 9 ? COLOR.fieldLight : COLOR.field,
        COLOR.fieldDark);
    }
    for (const side of [-1, 1]) for (let k = 0; k < 3; k++) for (let n = 0; n < 7 + k; n++) {
      brush.disc(x + side * (4 + k * 3 + n * 0.7) + brush.jitter(3), y + 5 + n * 2, 1, n % 3 ? COLOR.buritiFruit : COLOR.buritiFruitLight);
    }
    return [x, y];
  };

  // Buriti inteiro: o tronco e a copa em leques, os de trás na sombra
  const paintBuriti = ({ trunk, reach, fan }) => (brush) => {
    const [x, y] = paintStem(brush, trunk, brush.jitter(8));
    const shaded = [LEAF[1], LEAF[2], LEAF[2]];
    brush.oval(x, y - 3, 8, 6, LEAF[2]);
    for (const angle of [-0.5, Math.PI + 0.5, -0.08, Math.PI + 0.08]) paintFan(brush, x, y, angle, reach * 0.86, fan * 0.92, shaded);
    for (const angle of [2.9, 2.3, 1.57, 0.84, 0.24]) paintFan(brush, x, y - 2, angle, reach * 0.42, fan, shaded); // miolo da copa
    for (const angle of [2.72, 0.42, 2.2, 0.94, 1.57]) paintFan(brush, x, y - 2, angle, reach * (0.8 + brush.random() * 0.26), fan, LEAF);
    for (const angle of [2.5, 0.62, 1.9, 1.2]) paintFan(brush, x + 2, y - 3, angle, reach * 0.34, fan * 0.8, LEAF);
  };

  // Copa rente ao chão, a única parte da palmeira enterrada que ainda se vê
  const paintLooseCrown = (brush) => {
    const x = brush.width / 2, y = brush.height + 2, shaded = [LEAF[1], LEAF[2], LEAF[2]];
    for (const angle of [3.02, 0.12, 2.62, 0.52, 2.2, 0.94, 1.8, 1.34]) paintFan(brush, x, y, angle, 24, 17, shaded);
    for (const side of [-1, 1]) for (let n = 0; n < 15; n++) {
      brush.disc(x + side * (3 + n * 0.9) + brush.jitter(4), y - 4 - (n % 5), 1, n % 3 ? COLOR.buritiFruit : COLOR.buritiFruitLight);
    }
    for (const angle of [2.86, 0.28, 2.4, 0.74, 1.98, 1.16, 1.57]) paintFan(brush, x, y, angle, 25 + brush.randomInt(5), 16, LEAF);
    for (const angle of [2.7, 0.44, 1.9, 1.25]) paintFan(brush, x, y, angle, 12, 13, LEAF);
  };
  // A linha em que se pisa nela: só umas folhas deitadas
  const paintFlatLedge = (brush, { width, drop }) => {
    for (let x = 1; x < width - 1; x++) if ((x * 7) % 11 < 8) {
      brush.put(x, (drop / width) * x + (x % 5 === 0 ? 1 : 0), x % 4 ? COLOR.buritiLeaf : COLOR.buritiDark);
    }
  };

  // Copa em que se pisa: leques deitados de uma ponta à outra. Serve aos buritis do oásis e à palmeira enterrada
  const paintCrownLedge = (brush, { width, drop }) => {
    const slope = drop / width, count = Math.max(3, Math.round(width / 15));
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count) * width;
      paintFan(brush, x, 8 + slope * x, i < count / 2 ? Math.PI + 0.3 : -0.3, 5, 13, [LEAF[1], LEAF[2], LEAF[2]]);
    }
    for (let i = 0; i < count; i++) {
      const x = ((i + 0.5) / count) * width, side = (i + 0.5) / count - 0.5;
      paintFan(brush, x, 6 + slope * x, Math.PI / 2 - side * 2.5, 3, 11 + brush.randomInt(3), LEAF);
    }
    // a linha em que se pisa
    for (let x = 1; x < width - 1; x++) if ((x * 7) % 11 < 8) {
      brush.put(x, slope * x + (x % 5 === 0 ? 1 : 0), x % 4 ? COLOR.buritiLight : COLOR.buritiLeaf);
    }
  };

  // --- Enfeites que nascem sozinhos ----------------------------------------------------------------------------

  // Galho seco, prateado de sol, meio enterrado
  const paintDryBranch = (pen, x, row) => {
    const side = pen.chance(0.5) ? 1 : -1, tall = 12 + pen.randomInt(10);
    pen.limb([[x, row + 2], [x + side * 5, row - tall * 0.45], [x + side * 3, row - tall * 0.75], [x + side * 8, row - tall]], 3, 1,
      COLOR.logLight, COLOR.log);
    pen.limb([[x + side * 4, row - tall * 0.4], [x + side * 12, row - tall * 0.62], [x + side * 15, row - tall * 0.95]], 2, 1,
      COLOR.logLight, COLOR.log);
    pen.limb([[x + side * 4, row - tall * 0.6], [x - side * 3, row - tall * 0.9]], 1, 1, COLOR.logLight, COLOR.log);
  };
  // Lascas de arenito com a areia que o vento encostou nelas
  const paintChips = (pen, x, row) => {
    for (let i = 0, count = 2 + pen.randomInt(3); i < count; i++) {
      paintLump(pen, x + i * 7 - count * 3 + pen.randomInt(3), row, 2 + pen.randomInt(3), 1.5 + pen.random() * 1.6,
        [COLOR.rockLight, COLOR.extra8, COLOR.rockDark]);
    }
    for (let i = 0; i < 9; i++) pen.put(x - 14 + i, row + 1 - Math.round(i / 4), COLOR.extra1);
  };
  // Caliandra: moita baixa com flores em pompom vermelho
  const paintCaliandra = (pen, x, row) => {
    paintFoliage(pen, x, row - 4, 9, 5, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], { tuft: 1.6 });
    for (let i = 0, count = 1 + pen.randomInt(3); i < count; i++) {
      const centerX = x + (i - (count - 1) / 2) * 11, centerY = row - 7 - pen.randomInt(5);
      for (let angle = 0.1; angle < Math.PI; angle += 0.5) {
        pen.limb([[centerX, centerY], [centerX + Math.cos(angle) * 4.6, centerY - Math.sin(angle) * 4.6]], 1, 1,
          COLOR.hatRed, COLOR.hatRed);
      }
      for (let angle = 0.1; angle < Math.PI; angle += 0.5) {
        pen.put(centerX + Math.cos(angle) * 5, centerY - Math.sin(angle) * 5, COLOR.hatRedLight);
      }
    }
  };
  // Muda de buriti: três leques que saem do chão
  const paintSeedling = (pen, x, row) => {
    for (const angle of [2.5, 0.64, 1.57]) {
      paintFan(pen, x, row, angle, 7 + pen.randomInt(5), 8, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark]);
    }
  };
  // Fio de areia que escapa do teto, com a raiz que abriu a passagem
  const paintLeak = (pen, x, row) => {
    if (pen.chance(0.5)) paintRootlet(pen, x + 2, row, 8 + pen.randomInt(16));
    for (let k = 0, length = 8 + pen.randomInt(26); k < length; k++) if (pen.random() > k / length - 0.15) {
      pen.put(x + (k % 7 === 3 ? 1 : 0), row + k, k < length * 0.4 ? COLOR.extra2 : COLOR.soilLight);
    }
  };
  const paintRootlet = (pen, x, row, length) => {
    for (let k = 0; k < length; k++) pen.put(x + Math.sin(k / 5 + x) * (1 + k / 10), row + k, k < length / 2 ? COLOR.log : COLOR.logDark);
  };
  // Montinho de areia que caiu do teto
  const paintPile = (pen, x, row) => {
    const tall = 3 + pen.randomInt(5), half = tall * 2.4;
    for (let i = -half; i <= half; i++) for (let k = 0, high = tall * (1 - Math.abs(i) / half) ** 1.2; k < high; k++) {
      pen.put(x + i, row - k, k > high - 1.2 ? COLOR.extra2 : i > 0 ? COLOR.soilLight : COLOR.soil);
    }
  };
  // Toca de calango na parede do fundo, com dois olhos lá dentro
  const paintPeepers = (pen, x, row) => {
    pen.oval(x, row, 7, 5, (distance, across, down) => (distance > 0.72 ? (down < 0 ? COLOR.soilDeep : COLOR.soilDark) : COLOR.ink));
    if (pen.chance(0.6)) for (const shift of [-2, 2]) {
      pen.put(x + shift, row, COLOR.glowCore);
      pen.put(x + shift, row - 1, COLOR.glowCore);
    }
  };
  // Osso antigo, sobra de quando ali era fundo de lagoa
  const paintFossil = (pen, x, row) => {
    for (let k = 0; k < 9; k++) pen.put(x + k * 3 - 13, row + Math.sin(k * 0.6) * 3, COLOR.extra5);
    for (let k = 0; k < 9; k++) for (let i = 1; i < 6 - Math.abs(k - 4) * 0.7; i++) {
      pen.put(x + k * 3 - 13 - i * 0.4, row + Math.sin(k * 0.6) * 3 + i, i < 3 ? COLOR.extra5 : COLOR.soilDeep);
    }
  };

  const paintClump = (pen, x, row) => {
    for (let i = 0, count = 1 + pen.randomInt(3); i < count; i++) {
      paintGolden(pen, x + i * 9 - count * 4, row + 2, 11 + pen.randomInt(9), 5 + pen.randomInt(4), GOLDEN, -2);
    }
  };

  const trims = [
    { on: 'top', kind: 'areia', every: 96, odds: 0.5, reach: 26, room: 40, paint: paintClump },
    { on: 'top', kind: 'areia', every: 430, odds: 0.6, reach: 26, room: 40, paint: paintDryBranch },
    { on: 'top', kind: 'areia', every: 210, odds: 0.45, reach: 20, paint: paintChips },
    { on: 'top', kind: 'terra', every: 15, odds: 0.85, reach: 16,
      paint: (pen, x, row) => paintTuft(pen, x, row + 1, pen.chance(0.2) ? GOLDEN : GREEN, 7 + pen.randomInt(11)) },
    { on: 'top', kind: 'terra', every: 170, odds: 0.6, reach: 26, paint: paintCaliandra },
    { on: 'top', kind: 'terra', every: 236, odds: 0.6, reach: 26, room: 50, paint: paintSeedling },
    { on: 'top', kind: 'pedra', every: 66, odds: 0.6, reach: 14,
      paint: (pen, x, row) => paintTuft(pen, x, row + 1, GOLDEN, 6 + pen.randomInt(6)) },
    { on: 'roof', kind: 'areia', every: 34, odds: 0.7, reach: 10, room: 40, paint: paintLeak },
    { on: 'roof', kind: 'terra', every: 30, odds: 0.7, reach: 10, room: 40, paint: paintLeak },
    { on: 'roof', kind: 'pedra', every: 44, odds: 0.6, reach: 10, room: 40,
      paint: (pen, x, row) => paintRootlet(pen, x, row, 6 + pen.randomInt(12)) },
    { on: 'floor', every: 88, odds: 0.7, reach: 22, paint: paintPile },
    { on: 'floor', every: 150, odds: 0.5, reach: 16, paint: paintChips },
    { on: 'back', every: 190, odds: 0.6, reach: 12, paint: paintPeepers },
    { on: 'back', every: 330, odds: 0.6, reach: 20, paint: paintFossil },
  ];

  // --- Bichos ----------------------------------------------------------------------------------------------------

  // Contorno escuro em volta do que já foi pintado: é o que separa um bicho do cenário
  const outline = (brush) => {
    const edge = [], isFilled = (x, y) => { const color = brush.get(x, y); return color && color !== COLOR.ink; };
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) if (!brush.get(x, y)
        && (isFilled(x - 1, y) || isFilled(x + 1, y) || isFilled(x, y - 1) || isFilled(x, y + 1))) {
      edge.push([x, y]);
    }
    edge.forEach(([x, y]) => brush.put(x, y, COLOR.ink));
  };
  const cycle = (count, paint) => Array.from({ length: count }, (_, i) => paint((i / count) * Math.PI * 2, i));

  // Seriema: canela comprida e vermelha, topete na testa e o rabo de faixa escura. Corre com o pescoço esticado para a frente
  const paintSeriema = (turn, isStill = false) => (brush) => {
    const foot = brush.height - 2, bob = isStill ? 0 : Math.round(Math.sin(turn * 2) * 1.2), hipX = 17, hipY = 21 + bob;
    const lean = isStill ? 0 : 3;
    const leg = (phase, light, dark) => {
      const swing = isStill ? (phase ? 2 : -2) : Math.sin(turn + phase) * 10, lift = isStill ? 0 : Math.max(0, Math.cos(turn + phase)) * 8;
      const toeX = hipX + swing, toeY = foot - lift;
      brush.limb([[hipX, hipY], [hipX + swing * 0.45 - 3, lerp(hipY, toeY, 0.5)], [toeX, toeY]], 2, 1, light, dark);
      brush.limb([[toeX, toeY], [toeX + 3, toeY]], 1, 1, light, light);
    };
    leg(Math.PI, COLOR.hatRed, COLOR.hatRedDark);
    brush.limb([[9, 16 + bob], [2, 12 + bob], [-1, 11 + bob]], 5, 3, COLOR.ema, COLOR.emaDark); // rabo
    brush.limb([[3, 11 + bob], [3, 16 + bob]], 2, 2, COLOR.birdDark, COLOR.birdDark);
    brush.oval(16, 17 + bob, 10, 6, (distance, across, down) => {
      const light = across * 0.6 - down;
      if (light > 0.35 || light <= -0.55) return COLOR.emaLight;
      return (across * 10 + down * 6 + 40) % 4 < 1 ? COLOR.emaDark : COLOR.ema;
    });
    leg(0, COLOR.hatRedLight, COLOR.hatRed);
    brush.limb([[23, 15 + bob], [26 + lean * 0.5, 9 + bob], [27 + lean, 4 + bob]], 5, 4, COLOR.emaLight, COLOR.ema); // pescoço
    brush.oval(28 + lean, 5 + bob, 3.4, 2.8, (distance, across, down) => (down > 0.3 ? COLOR.ema : COLOR.emaLight));
    brush.limb([[31 + lean, 5 + bob], [35 + lean, 6 + bob]], 2, 1, COLOR.hatRedLight, COLOR.hatRed); // bico
    // topete
    for (const [dx, dy] of [[3, -4], [5, -3], [1, -4]]) {
      brush.limb([[30 + lean, 3 + bob], [30 + lean + dx, 3 + bob + dy]], 1, 1, COLOR.emaDark, COLOR.emaDark);
    }
    outline(brush);
    brush.put(29 + lean, 4 + bob, COLOR.ink); brush.put(29 + lean, 5 + bob, COLOR.ink); brush.put(28 + lean, 4 + bob, COLOR.white);
  };

  // Arara-azul: azul de verdade, com o amarelo em volta do olho e do bico, e a cauda mais comprida que o corpo
  const paintMacaw = (flap) => (brush) => {
    const y = 15, blues = [COLOR.hatWoolLight, COLOR.hatWool, COLOR.hatWoolDark], wing = (shift, colors) => {
      const tipX = 20 - shift - Math.abs(flap) * 2, tipY = y - flap * 13;
      for (let i = 0; i < 9; i++) {
        brush.limb([[27 - i * 1.3 - shift, y - 1], [24 - i * 1.5 - shift, y - 1 - flap * 7],
          [tipX - i * 1.7, tipY + i * (flap > 0 ? 1.1 : -0.8)]], 2, 1, colors[i < 3 ? 0 : 1], colors[1]);
      }
    };
    wing(-3, [blues[1], blues[2]]);
    brush.limb([[14, y + 1], [6, y + 2], [-1, y + 4]], 4, 1, blues[1], blues[2]);
    brush.oval(22, y, 10, 4, (distance, across, down) => (down < -0.3 ? blues[0] : down > 0.45 ? blues[2] : blues[1]));
    brush.oval(32, y - 2, 4.4, 4, (distance, across, down) => (down < -0.2 ? blues[0] : blues[1]));
    wing(0, [blues[0], blues[1]]);
    brush.limb([[36, y - 3], [39, y - 1], [38, y + 2]], 3, 2, COLOR.birdDark, COLOR.birdDark); // bico
    brush.limb([[35, y - 1], [35, y + 1]], 1, 1, COLOR.canary, COLOR.canary);
    outline(brush);
    brush.put(33, y - 3, COLOR.canary); brush.put(34, y - 3, COLOR.ink); brush.put(33, y - 4, COLOR.canary);
  };

  // Calango: corpo rente ao chão, risca clara nas costas; parado, ele balança a cabeça
  const paintLizard = (turn, isStill = false) => (brush) => {
    const y = 7, nod = isStill ? (turn > 1 ? -1 : 0) : 0, wave = (k) => Math.sin(turn + k * 0.8) * (isStill ? 0.6 : 1.6);
    for (const [x, phase] of [[10, 0], [19, Math.PI]]) for (const side of [0, Math.PI]) {
      const swing = isStill ? 0 : Math.sin(turn + phase + side) * 3;
      brush.limb([[x, y + 1], [x + swing + (side ? 2 : -1), y + 4]], 1, 1, side ? COLOR.leafDark : COLOR.leaf, COLOR.leafDark);
    }
    brush.limb(Array.from({ length: 6 }, (_, k) => [9 - k * 2, y + wave(k) * (k / 5)]), 3, 1, COLOR.leaf, COLOR.leafDark);
    brush.limb([[9, y], [14, y], [21, y - 1 + nod * 0.5]], 4, 4, COLOR.leafLight, COLOR.leaf);
    for (let x = 8; x < 20; x++) { brush.put(x, y - 1, COLOR.leafLight); brush.put(x, y, COLOR.leaf); brush.put(x, y + 1, COLOR.leafDark); }
    brush.oval(24, y - 2 + nod, 3.6, 2.2, (distance, across, down) => (down > 0.3 ? COLOR.canaryLight : COLOR.leafLight));
    outline(brush);
    brush.put(25, y - 3 + nod, COLOR.ink);
  };

  // Arara pousada: cabeça grande, bico de gancho e a cauda que pende. No segundo quadro ela espia para baixo
  const paintPerched = (nod) => (brush) => {
    const [light, middle, dark] = [COLOR.hatWoolLight, COLOR.hatWool, COLOR.hatWoolDark];
    brush.limb([[9, 20], [7, 29], [5, 36]], 4, 1, middle, dark);
    brush.oval(11, 15, 6, 9, (distance, across, down) => (across > 0.3 ? light : down > 0.5 ? dark : middle));
    brush.oval(8, 16, 3.6, 8, (distance, across) => (across > 0.4 ? middle : dark));
    brush.oval(12, 6 + nod, 5, 4.6, (distance, across, down) => (down < -0.2 ? light : middle));
    brush.limb([[17, 4 + nod], [20, 6 + nod], [18, 9 + nod]], 3, 2, COLOR.birdDark, COLOR.birdDark);
    brush.limb([[9, 24], [14, 24]], 1, 1, COLOR.birdDark, COLOR.birdDark);
    outline(brush);
    brush.put(15, 8 + nod, COLOR.canary); brush.put(16, 8 + nod, COLOR.canary);
    brush.put(13, 5 + nod, COLOR.canary); brush.put(14, 5 + nod, COLOR.ink); brush.put(13, 6 + nod, COLOR.canary);
  };

  // Pato-mergulhão boiando: cabeça verde-escura de topete comprido, bico fino e o espelho branco na asa
  const paintDuck = (bob) => (brush) => {
    const water = 15, y = 11 + bob;
    brush.oval(13, y, 12, 5, (distance, across, down) => (down < -0.3 ? COLOR.emaDark : across > 0.5 ? COLOR.emaLight : COLOR.ema));
    brush.limb([[2, y - 1], [-1, y - 4]], 3, 1, COLOR.emaDark, COLOR.emaDark);
    brush.limb([[22, y - 1], [24, y - 5]], 4, 4, COLOR.treeDark, COLOR.leafDark);
    brush.oval(25, y - 6, 4, 3.4, (distance, across, down) => (down < -0.3 ? COLOR.leaf : COLOR.leafDark));
    for (const [dx, dy] of [[-8, -2], [-8, 1], [-7, 3]]) {
      brush.limb([[22, y - 7], [22 + dx, y - 7 + dy]], 1, 1, COLOR.leafDark, COLOR.leafDark);
    }
    brush.limb([[29, y - 6], [35, y - 5]], 1, 1, COLOR.birdDark, COLOR.birdDark);
    outline(brush);
    brush.put(26, y - 7, COLOR.white);
    for (let x = 9; x < 15; x++) brush.put(x, y + 1, COLOR.white);
    for (let row = water; row < brush.height; row++) for (let x = 0; x < brush.width; x++) brush.put(x, row, 0);
    for (let x = 1; x < 27; x++) brush.put(x, water, (x + bob * 3) % 7 < 5 ? COLOR.poolShine : COLOR.poolLight);
  };

  // Ninho de gravetos com penas azuis presas nele
  const paintNest = (brush) => {
    const foot = brush.height - 1, { width } = brush, middle = width / 2;
    brush.oval(middle, foot - 9, middle - 6, 9, (distance, across, down) => (down < 0 ? 0 : down > 0.6 ? COLOR.logDark : COLOR.log));
    for (let i = 0; i < 70; i++) {
      const x = 7 + brush.random() * (width - 14), low = 9 * (1 - ((x - middle) / (middle - 4)) ** 2);
      const y = foot - 10 + brush.random() * low, lean = brush.jitter(17);
      const tone = [COLOR.logLight, COLOR.log, COLOR.fieldDark, COLOR.logDark][i % 4];
      brush.limb([[x - lean / 2, y + brush.jitter(5)], [x + lean / 2, y - brush.jitter(5)]], 1, 1, tone, tone);
    }
    // palha macia na borda
    for (let x = 9; x < width - 9; x++) if (x % 5) brush.put(x, foot - 10 - (x % 3 === 0 ? 1 : 0), COLOR.fieldLight);
    for (const [x, lean] of [[8, -4], [width - 11, 5], [middle + 6, 3]]) {
      brush.limb([[x, foot - 8], [x + lean, foot - 17]], 2, 1, COLOR.hatWoolLight, COLOR.hatWool);
    }
  };

  // Gliptodonte: o tatu gigante que viveu aqui, meio solto da parede da galeria. A carapaça é uma cúpula de rosetas, e a cauda, em anéis,
  // acaba numa clava. A luz da fresta bate no alto dela. Dá para subir no casco: veja "dunasCasco", na ficha do mapa
  const GIANT = deepFreeze({ width: 276, height: 88, middle: 154, wide: 80, tall: 62, leg: 22 });
  const BONE = [COLOR.extra3, COLOR.extra4, COLOR.extra5, COLOR.extra6, COLOR.extra7];
  const paintGiantFossil = (brush) => {
    const { middle, wide, tall, leg } = GIANT, foot = brush.height - 2, base = foot - leg, [, light, half, dark] = BONE;
    const inRound = (distance, across, down) => (across - down > 0.5 ? light : across - down > -0.7 ? half : dark);
    // cauda, da ponta para o corpo
    brush.oval(18, foot - 7, 12, 7, inRound);
    for (let i = 0; i < 5; i++) brush.oval(9 + i * 5, foot - 13 - (i % 2), 2, 3, light);
    for (let i = 13; i >= 0; i--) brush.oval(middle - wide + 4 - i * 3.7, base - 4 + i * 1.15, 5 - i * 0.12, 9.6 - i * 0.42, inRound);
    for (const x of [middle - 46, middle + 32]) {
      brush.limb([[x + 17, base], [x + 14, foot - 4]], 7, 6, half, dark);
      brush.limb([[x, base], [x - 2, foot - 4]], 9, 8, light, half);
      for (const toe of [-8, -3, 2, 7]) brush.oval(x + toe + 2, foot - 1, 3, 2, light);
      for (const [endX, endY] of [[x, base + 1], [x - 2, foot - 5]]) brush.oval(endX, endY, 6, 4, inRound);
    }
    for (let up = 0; up <= tall; up++) for (let i = -wide; i <= wide; i++) {
      const reach = (i / wide) ** 2 + (up / tall) ** 2, line = Math.floor(up / 9), shift = line % 2 ? 5.5 : 0;
      if (reach > 1) continue;
      const cell = Math.floor((i + shift) / 11), ring = Math.hypot(wrap(i + shift, 11) - 5.5, ((up % 9) - 4.5) * 1.12);
      const isGone = grain(cell, line + 7) > 0.9 && ring < 4.6; // algumas rosetas já caíram
      const depth = clamp(2.4 - (up / tall) * 2.2 - (i / wide) * 0.5, 0, 1.9);
      const level = Math.floor(depth + (BAYER[(up & 3) * 4 + (i & 3)] - 7.5) / 22);
      const [near, far, seam] = BONE.slice(clamp(level, 0, 2));
      const bone = reach > 0.94 || ring < 1.7 ? near : ring < 3.5 ? far : ring < 4.7 ? seam : COLOR.extra7;
      brush.put(middle + i, base - up, isGone ? COLOR.burrow : bone);
    }
    for (let i = -wide; i <= wide; i += 8) brush.oval(middle + i, base + 1, 4.4, 3.6, inRound); // a franja da carapaça
    for (let k = 0; k < 4; k++) brush.oval(middle + wide + 2 + k * 4, base - 13, 3.4, 6, inRound); // pescoço
    // crânio curto e alto, com a queixada funda e a fileira de dentes
    const face = middle + wide + 22;
    brush.oval(face, base - 17, 16, 13, inRound);
    brush.limb([[face - 9, base - 8], [face - 7, base + 6]], 8, 8, half, dark);
    brush.limb([[face - 9, base + 7], [face + 15, base + 4]], 7, 5, light, half);
    for (let x = face + 1; x < face + 16; x += 4) for (let k = 0; k < 5; k++) {
      brush.put(x, base - 4 + k, light); brush.put(x + 1, base - 4 + k, half);
    }
    brush.oval(face + 3, base - 19, 5, 4.4, COLOR.burrow); brush.oval(face + 13, base - 11, 2.6, 2.4, COLOR.burrow);
  };

  // Raízes do buriti da veredinha, que furaram o teto da galeria atrás de água: fios grossos com cabeleira, e uma gota que cresce e cai.
  // "drip" vai de 0 a 1 na queda da gota
  const paintRoots = (drip) => (brush) => {
    const { width, height } = brush, dice = createDice(29), count = 13;
    for (let i = 0; i < count; i++) {
      const isThick = i % 4 === 1, from = 8 + (i / (count - 1)) * (width - 16), bulge = Math.sin(((i + 0.5) / count) * Math.PI);
      const long = height * (isThick ? 0.94 : 0.3 + 0.45 * bulge * (0.5 + dice.random() * 0.5)), drift = (from - width / 2) * 0.03;
      const points = Array.from({ length: 6 }, (_, k) => [from + drift * k + dice.jitter(isThick ? 9 : 5) * (k > 0), (k / 5) * long]);
      brush.limb(points, isThick ? 6 : 2, 1, isThick ? COLOR.logLight : COLOR.log, COLOR.logDark);
      points.slice(1, isThick ? 6 : 3).forEach(([x, y], k) => {
        const side = k % 2 ? 1 : -1;
        brush.limb([[x, y - 3], [x + side * (3 + dice.randomInt(4)), y + 4 + dice.randomInt(4)]], 1, 1, COLOR.logDark, COLOR.logDark);
      });
    }
    for (const [x, late] of [[width * 0.4, 0], [width * 0.72, 0.5]]) {
      const fall = wrap(drip + late, 1), y = height * 0.72 + fall ** 2 * height * 0.26;
      brush.put(x, y, COLOR.poolShine); brush.put(x, y - 1, COLOR.poolLight); if (fall > 0.3) brush.put(x, y - 2, COLOR.poolMid);
    }
  };
  // Avencas: o verde que a água das raízes faz nascer no escuro. Folhas em arco, que saem do mesmo pé
  const paintFerns = (brush) => {
    const foot = brush.height - 1, middle = brush.width / 2;
    for (const [turn, long] of [[2.9, 17], [0.24, 18], [2.5, 21], [0.62, 20], [2.05, 19], [1.12, 21], [1.6, 17]]) {
      for (let k = 0; k < long; k++) {
        const t = k / long, x = middle + Math.cos(turn) * k * 1.15, y = foot - Math.sin(turn) * k + t * t * 9, leaf = 4.5 * (1 - t) + 1;
        if (k % 3 === 0) for (const side of [-1, 1]) for (let n = 1; n <= leaf; n++) {
          brush.put(x + side * n * 0.7, y - n * 0.55 * side * Math.cos(turn) + n * 0.4, side > 0 ? COLOR.leafLight : COLOR.leaf);
        }
        brush.put(x, y, t > 0.6 ? COLOR.leaf : COLOR.leafDark);
      }
    }
  };

  const BUTTERFLY = [
    ['.##.....##.', '#ycy#.#ycy#', '#yccy#yccy#', '.#yyc#cyy#.', '..##c#c##..', '..#yy#yy#..', '...##.##...'],
    ['....##.....', '...#yc#....', '...#ycy#...', '....#cy#...', '....#cc#...', '....#yy#...', '.....##....'],
  ];
  const DRAGONFLY = [
    ['..ww....ww.....', '...ww..ww......', '....wwww....##.', '#bbbbbbbbbb#mm#', '....llll....##.', '...............'],
    ['...............', '....llll....##.', '#bbbbbbbbbb#mm#', '....wwww....##.', '...ww..ww......', '..ww....ww.....'],
  ];

  // --- Filhotes --------------------------------------------------------------------------------------------------
  // Moram no refúgio, onde a paleta é outra: só usam cores que nenhum bioma troca muito

  const LIZARD_CUB = { '#': 'ink', g: 'leaf', G: 'leafLight', y: 'canaryLight', p: 'bloom', w: 'white', k: 'ink' };
  const MACAW_CUB = {
    '#': 'ink', d: 'hatWoolDark', b: 'hatWool', l: 'hatWoolLight', y: 'canary', w: 'white', k: 'ink', n: 'birdDark', p: 'bloom',
  };
  const DUCK_CUB = { '#': 'ink', d: 'emaDark', m: 'ema', w: 'white', c: 'eggLight', k: 'ink', o: 'hatRed', p: 'bloom' };
  const HATCHLINGS = {
    dunasCalanguinho1: () => sprite(LIZARD_CUB, [
      '...........######...', '..........#gGGGGG#..', '.........#gGGkwGGG#.', '.........#gGGkkGGG#.', '..##.....#ggGGGGGG#.',
      '.#gG#....#gggGppG#..', '.#gG#...##ggGGGG#...',
      '..#gG#.#gGGGyyy#....', '...#gG#gGGGyyyy#....', '...#ggGGGGGyyyy#....', '....#ggGGGGyyG##....', '.....##gG#ggG#GG#...',
      '......#GG##GG###....', '......####.###......',
    ]),
    dunasCalanguinho2: () => sprite(LIZARD_CUB, [
      '....................', '...........######...', '..........#gGGGGG#..', '.##......#gGGGGGGG#.', '#gG#.....#gGkkkGGG#.',
      '#gG#.....#ggGGGGGG#.', '.#gG#...##gggGppG#..',
      '.#gG#..#gGGGGGGG#...', '..#gG##gGGGyyyy#....', '...#gGGGGGGyyyy#....', '....#ggGGGGyyG##....', '.....##gG#ggG#GG#...',
      '......#GG##GG###....', '......####.###......',
    ]),
    dunasAraraAzul1: () => sprite(MACAW_CUB, [
      '.....#####.......', '....#blllb#......', '...#blllllb#.....', '...#bbykwyb##....', '...#bbykkynnn#...', '...#bbbyyynnnn#..',
      '...#bbbbpynn#n#..', '..#dbbbbbbb#.#...', '..#dbbbblbb#.....',
      '.#ddbbbllbb#.....', '.#ddbbbblbb#.....', '.#dddbbbbbb#.....', '.##ddbbbbb#......', '#dd#dbbbb#.......', '#d#.#y##y#.......',
      '.#..##.##........',
    ]),
    dunasAraraAzul2: () => sprite(MACAW_CUB, [
      '.................', '.....#####.......', '....#blllb#......', '...#blllllb#.....', '...#bbbbbbb##....', '...#bbykkynnn#...',
      '##.#bbbyyynnnn#..', '#d##bbbbpynn#n#..', '.#ddbbbbbbb#.#...',
      '.#dddbbllbb#.....', '..#ddbbblbb#.....', '..#ddbbbbbb#.....', '..#dddbbbb#......', '.#d#dbbbb#.......', '.##.#y##y#.......',
      '....##.##........',
    ]),
    dunasMergulhao1: () => sprite(DUCK_CUB, [
      '...........####....', '.##.......#dddd#...', '.#d##....#dddddd#..', '..#ddd###ddddkwd#..', '...##dddddddwkkw##.',
      '.....###dddwwwwwoo#', '.......#ddcwwpww##.', '##....##ddccwww#...', '#d####dddddcccc#...',
      '#ddddddwwdddccc#...', '.#dddwwwwddcccc#...', '.#ddddddddddcc#....', '..##ddddddcc##.....', '....########.......',
      '....#oo##oo#.......', '....####.###.......',
    ]),
    dunasMergulhao2: () => sprite(DUCK_CUB, [
      '...................', '...........####....', '..#.......#dddd#...', '.#d###...#dddddd#..', '..#dddd##ddddddd#..',
      '...##dddddddkkkw##.', '.....###dddwwwwwoo#', '##.....#ddcwwpww##.', '#d#...##ddccwww#...',
      '#dd###dddddcccc#...', '.#ddddwwdddcccc#...', '.#dddwwwwddccc#....', '..##ddddddcc##.....', '....########.......',
      '...#oo#..#oo#......', '...####..####......',
    ]),
  };

  // --- Obstáculos ------------------------------------------------------------------------------------------------

  // Coroa-de-frade: cacto redondo de gomos, com o gorro vermelho
  const CROWN_CACTUS = [
    '.......####.......', '......#RrRr#......', '.....#RRrRrr#.....', '.....#RRRrRr#.....', '....##########....', '...#dmwmdmlwlm#...',
    '..#dmdmmdmlmdll#..', '.#dwmdmwdmlmdwll#.', '.#ddmdmmdwlmdmll#.',
    '#ddmmdmmdmlwdmlll#', '#dwmmdwmdmlmdmlwl#', '#ddmmdmmdwlmdwlll#', '#ddmmdmmdmlmdmlll#', '.#dwmdwmdmlwdmll#.', '.#ddmddmdmmmdmlm#.',
    '..#dddmddmmddmm#..', '...###dddddd###...', '.....########.....',
  ];
  // Caveira de boi, branca de sol
  const OX_SKULL = [
    '##..................##', '#w#................#w#', '#cw#..............#wc#', '.#cw##..######..##wc#.', '..#dccw#wwwwww#wccd#..',
    '...###dcwwwwwwwd###...', '......#cwwwwwww#......', '......#c##ww##w#......', '......#c##ww##w#......',
    '......#dcwwwwwc#......', '.......#cwwwww#.......', '.......#dcwwww#.......', '........#cwww#........', '........#c##w#........',
    '........#dcwc#........', '.........####.........',
  ];
  // Toco seco, com as raízes que a areia largou de fora
  const DRY_STUMP = [
    '...##.......##....', '..#ml#.....#ml#...', '..#dml#...#dml#...', '...#dml#..#dml#...', '...#dmml##dml#....', '....#dmmlmmml#....',
    '....#ddmmmmll#....', '....#ddmdmmll#....', '....#ddmdmdml#....',
    '...#dddmdmdmll#...', '...#ddmmdmmmml#...', '..#ddmmddmmmmll#..', '.#ddmd##dmmd#mml#.', '#ddd##.#dmm#.##mm#', '.###...####....##.',
  ];

  // Tronco retorcido que o vento lixou
  const paintTwistedTrunk = (brush) => {
    const foot = brush.height - 2;
    const bough = (points, start, end) => brush.limb(points.map(([x, up]) => [x, foot - up]), start, end, COLOR.logLight, COLOR.log);
    bough([[4, 0], [12, 5], [18, 9]], 3, 6); bough([[31, 0], [26, 5], [20, 9]], 4, 6);
    bough([[18, 0], [16, 9], [21, 17], [15, 25], [18, 33]], 10, 4);
    bough([[19, 16], [27, 21], [29, 29]], 5, 2);
    bough([[17, 23], [9, 27], [7, 34]], 4, 1);
    bough([[28, 23], [34, 25]], 2, 1);
    for (let up = 2; up < 30; up += 3) for (let k = 0; k < 3; k++) {
      brush.put(16 + Math.sin(up * 0.36) * 3 + k * 0.4, foot - up - k, COLOR.logDark);
    }
    outline(brush);
  };
  // Pedra que o vento lixou por baixo: chapéu largo num pescoço fino
  const paintWindRock = (brush) => {
    const foot = brush.height - 2, middle = brush.width / 2, tall = foot - 1;
    for (let up = 0; up <= tall; up++) {
      const t = up / tall;
      const neck = t < 0.42 ? lerp(10, 5, Math.sin((t / 0.42) * Math.PI * 0.5)) : lerp(5, 14, smoothstep((t - 0.42) / 0.18));
      const half = (t < 0.6 ? neck : 14 * Math.sqrt(Math.max(0, 1 - ((t - 0.6) / 0.4) ** 2.6))) + Math.sin(up * 1.3) * 0.7;
      for (let i = -Math.round(half); i <= half; i++) {
        const light = up % 7 === 0 ? -1 : i / 13 + (t - 0.6) * 0.7; // de tempos em tempos, uma camada escura
        brush.put(middle + i, foot - up,
          light > 0.45 ? COLOR.rockLight : light > 0 ? COLOR.extra8 : light > -0.6 ? COLOR.rock : COLOR.rockDark);
      }
    }
    outline(brush);
  };
  // Torre de areia dura, já rachada: é a que a bola quebra
  const paintSandTower = (towers) => (brush) => {
    const foot = brush.height - 2;
    for (const [center, wide, tall] of towers) for (let up = 0; up < tall; up++) {
      const half = wide * (1 - (up / tall) ** 3) * (0.86 + 0.14 * Math.cos(up * 0.9)) + (up < 3 ? 2 - up * 0.6 : 0);
      for (let i = -Math.round(half); i <= half; i++) {
        const light = up % 6 === 5 ? -1 : i / Math.max(1, half) + (grain(up >> 1, i + center) - 0.5) * 0.5;
        brush.put(center + i, foot - up, light > 0.4 ? COLOR.moundLight : light > -0.35 ? COLOR.mound : COLOR.moundDark);
      }
    }
    const [center, , tall] = towers[towers.length - 1];
    for (let up = tall - 4, x = center + 1; up > 3; up--) {
      x += [0, 1, -1, 0, -1, 1, 0][up % 7];
      brush.put(x, foot - up, COLOR.ink);
      if (up % 5 === 0) for (let k = 1; k < 4; k++) brush.put(x + (up % 2 ? k : -k), foot - up + k, COLOR.ink);
    }
    outline(brush);
  };

  // --- Rancho de palha: o abrigo ------------------------------------------------------------------------------------
  // Telhado de palha de buriti, paredes de esteira, uma rede esticada lá dentro e as mandalas de capim-dourado na parede

  const paintRancho = (brush, { mouth, tall }) => {
    const straw = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark], fibre = noiseOn(200, 90, 91);
    // buriti atrás da casa
    for (let y = 4; y < 92; y++) for (let i = -2; i < 3; i++) {
      brush.put(71 + i + Math.sin(y / 40) * 3, -y, i > 0 ? COLOR.buritiTrunkLight : i > -2 ? COLOR.buritiTrunk : COLOR.buritiTrunkDark);
    }
    for (const angle of [-0.3, Math.PI + 0.3, 2.6, 0.5, 2.1, 1, 1.57]) paintFan(brush, 72, -93, angle, 11, 14, LEAF);
    // fundo escuro, com a luz do lampião
    for (let y = 0; y < 72; y++) for (let x = -64; x <= 64; x++) {
      const glow = Math.hypot(x - 2, (y - 40) * 1.05) / 30;
      brush.put(x, -y, ramp(x, y, glow * 2.6, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow, COLOR.burrow], 0.6));
    }
    // rede: pano listrado que pende entre os esteios, com a varanda de franja
    for (let x = -mouth + 2; x <= mouth - 2; x++) {
      const sag = -43 + 15 * Math.cos((x / (mouth - 2)) * Math.PI * 0.5), thick = 4 + 5 * Math.cos((x / (mouth - 2)) * Math.PI * 0.5);
      for (let k = 0; k < thick; k++) {
        brush.put(x, sag - thick + k, [COLOR.hatRed, COLOR.white, COLOR.hatWool, COLOR.white, COLOR.canary][Math.floor((x + 60) / 4) % 5]);
      }
      if (x % 2 === 0) for (let k = 0; k < 4; k++) brush.put(x, sag + k, COLOR.eggLight);
    }
    for (let k = 0; k < 9; k++) brush.put(2, -71 + k, COLOR.logDark);
    brush.disc(2, -59, 3.4, COLOR.lampGlow); brush.disc(2, -59, 1.6, COLOR.lampCore);
    // paredes de esteira trançada
    for (const [from, to] of [[-66, -mouth - 3], [mouth + 3, 64]]) for (let x = from; x <= to; x++) for (let y = 0; y < 66; y++) {
      const isOver = (Math.floor(x / 4) + Math.floor(y / 4)) % 2, edge = isOver ? wrap(y, 4) : wrap(x, 4);
      brush.put(x, -y, edge === 0 ? straw[2] : isOver ? straw[1] : x > 0 ? straw[0] : straw[1]);
    }
    // mandalas
    for (const [x, y, radius] of [[50, -46, 8], [47, -26, 5], [-51, -40, 7]]) {
      brush.oval(x, y, radius, radius, (distance) => (
        distance > 0.86 || Math.floor(Math.sqrt(distance) * radius) % 3 === 0 ? COLOR.ipeDark : COLOR.canaryLight
      ));
    }
    // esteios de buriti
    for (const x of [-67, -mouth - 3, mouth + 2, 65]) for (let y = 0; y < 72; y++) for (let i = -2; i < 3; i++) {
      brush.put(x + i, -y, i > 0 ? COLOR.logLight : i > -2 ? COLOR.log : COLOR.logDark);
    }
    for (let x = -mouth; x <= mouth; x++) for (let k = 0; k < 4; k++) {
      brush.put(x, -tall - 4 - k, k > 2 ? COLOR.logLight : k ? COLOR.log : COLOR.logDark);
    }
    // telhado: fiadas de palha, cada uma com a franja por cima da de baixo
    for (let band = 5; band >= 0; band--) {
      const top = -118 + band * 10, bottom = top + 14;
      for (let y = top; y < bottom + 4; y++) {
        const down = (y + 118) / 60, half = lerp(30, 88, down ** 0.85);
        for (let x = Math.round(-half); x <= half - 6; x++) {
          const fringe = fibre(x + 100, band * 3) * 7, isTip = y > bottom - 5 + fringe;
          if (y > bottom - 1 + fringe) continue;
          const light = x / half + (fibre(x + 100 + y * 0.2, band * 5 + 1) - 0.5) * 1.5 - (y - top) * 0.02;
          brush.put(x, y, isTip ? straw[2] : light > 0.3 ? straw[0] : light > -0.55 ? straw[1] : straw[2]);
        }
      }
    }
    for (let x = -32; x < 28; x += 6) brush.limb([[x, -118], [x + 5, -122], [x + 9, -117]], 2, 1, straw[0], straw[2]); // cumeeira amarrada
    // pote d'água, banquinho e a areia que o vento encostou na parede
    brush.oval(-81, -7, 8, 8, (distance, across) => (
      distance > 0.84 ? COLOR.ink : across > 0.3 ? COLOR.moundLight : across > -0.4 ? COLOR.mound : COLOR.moundDark
    ));
    for (let x = -84; x < -77; x++) for (let k = 14; k < 18; k++) brush.put(x, -k, x > -80 ? COLOR.moundLight : COLOR.mound);
    for (let x = 74; x < 90; x++) { brush.put(x, -11, COLOR.logLight); brush.put(x, -10, COLOR.log); }
    for (const x of [76, 87]) for (let k = 0; k < 10; k++) { brush.put(x, -k, COLOR.logDark); brush.put(x + 1, -k, COLOR.log); }
    for (let x = -94; x < -36; x++) for (let k = 0, high = 7 * Math.max(0, 1 - Math.abs(x + 62) / 26) ** 0.8; k < high; k++) {
      brush.put(x, -k, k > high - 1.5 ? COLOR.extra1 : COLOR.extra2);
    }
  };

  // Veio d'água na areia funda, em volta do Grande Fervedouro: fios que saem do poço e se repartem
  const paintVein = (threads) => (brush) => {
    const thread = (x, y, slope, reach, order) => {
      for (let at = x, row = y, lean = slope, last = x; at < reach; at++) {
        lean = clamp(lean + brush.jitter(0.36), slope - 0.45, slope + 0.45); row += lean;
        brush.put(at, row, order || at > reach * 0.6 ? COLOR.poolDark : COLOR.poolMid);
        if (!order && at < reach * 0.4) brush.put(at, row + 1, COLOR.poolDark);
        if (order < 2 && at - last > 16 && brush.chance(0.07)) {
          last = at;
          thread(at, row, slope + (brush.chance(0.5) ? 0.55 : -0.55), at + (reach - at) * (0.4 + brush.random() * 0.3), order + 1);
        }
      }
    };
    threads.forEach(([share, slope, reach]) => thread(0, brush.height * share, slope, brush.width * reach, 0));
  };

  // Concha em espiral, presa na areia que já foi fundo de mar: a cada volta o tubo tem metade da largura
  const paintShell = (brush) => {
    const middle = brush.width / 2, tones = [COLOR.rockLight, COLOR.extra8, COLOR.rock, COLOR.rockDark];
    for (let row = 0; row < brush.height; row++) for (let column = 0; column < brush.width; column++) {
      const across = column + 0.5 - middle, down = row + 0.5 - middle, far = Math.hypot(across, down);
      const turn = wrap(Math.atan2(down, across) / 6.2832 + 0.12, 1);
      const coils = Math.log2((middle - 1) / far) - turn, outer = (middle - 1) * 2 ** -(Math.floor(coils) + turn);
      const inside = (outer - far) / (outer / 2);
      if (coils < 0 || far < 0.8) continue;
      const facing = ((across * 0.6 - down * 0.8) / far) * (1 - inside * 1.7), isRib = far > 5 && wrap(turn * 15 + inside * 0.5, 1) < 0.24;
      brush.put(column, row, outer - far < 1 ? COLOR.extra9 : tones[clamp(Math.round(1.5 - facing * 1.8) + (isRib ? 1 : 0), 0, 3)]);
    }
  };

  const frames = (name, colors, drawings) => Object.fromEntries(drawings.map((rows, i) => [`${name}${i + 1}`, () => sprite(colors, rows)]));

  addSprites({
    ...Object.fromEntries(Object.entries(ROCKS).map(([name, rock]) => [name, drawing(rock.width, rock.height, paintRockBehind(rock), 7)])),
    dunasBuritiA: drawing(104, 176, paintBuriti({ trunk: 128, reach: 22, fan: 17 }), 3),
    dunasBuritiB: drawing(104, 208, paintBuriti({ trunk: 160, reach: 23, fan: 18 }), 8),
    dunasBuritiC: drawing(88, 120, paintBuriti({ trunk: 78, reach: 18, fan: 14 }), 5),
    dunasEstipe: drawing(40, 316, (brush) => paintStem(brush, 306), 9),
    dunasCopaSolta: drawing(124, 48, paintLooseCrown, 6),
    dunasFossil: drawing(GIANT.width, GIANT.height, paintGiantFossil),
    ...Object.fromEntries(cycle(6, (turn, i) => [`dunasRaizes${i + 1}`, drawing(150, 74, paintRoots(i / 6))])),
    dunasAvenca: drawing(48, 28, paintFerns),
    dunasNinho: drawing(56, 22, paintNest, 4),
    dunasVeio: drawing(180, 120, paintVein([[0.22, -0.02, 0.95], [0.5, 0.06, 0.6], [0.72, 0.1, 0.8]]), 12),
    dunasVeio2: drawing(150, 90, paintVein([[0.35, 0.04, 0.9], [0.66, 0.12, 0.6]]), 31), dunasConcha: drawing(36, 36, paintShell),
    dunasPousada1: drawing(24, 38, paintPerched(0)), dunasPousada2: drawing(24, 38, paintPerched(1)),
    dunasPato1: drawing(38, 17, paintDuck(0)), dunasPato2: drawing(38, 17, paintDuck(1)),
    ...frames('dunasBorboleta', { '#': 'ink', y: 'canary', c: 'canaryLight' }, BUTTERFLY),
    ...frames('dunasLibelula', { '#': 'ink', b: 'poolMid', m: 'poolDark', w: 'poolShine', l: 'poolLight' }, DRAGONFLY),
    ...HATCHLINGS,
    ...Object.fromEntries(cycle(6, (turn, i) => [`dunasSeriema${i + 1}`, drawing(42, 42, paintSeriema(turn))])),
    dunasSeriema: drawing(42, 42, paintSeriema(0, true)),
    ...Object.fromEntries([1, 0.35, -0.6, 0.35].map((flap, i) => [`dunasArara${i + 1}`, drawing(42, 32, paintMacaw(flap))])),
    ...Object.fromEntries(cycle(4, (turn, i) => [`dunasCalango${i + 1}`, drawing(30, 13, paintLizard(turn))])),
    dunasCalangoA: drawing(30, 13, paintLizard(0, true)), dunasCalangoB: drawing(30, 13, paintLizard(2, true)),
    dunasCacto: () => (
      sprite({ '#': 'ink', R: 'hatRedDark', r: 'hatRed', d: 'leafDark', m: 'leaf', l: 'leafLight', w: 'white' }, CROWN_CACTUS)
    ),
    dunasCaveira: () => sprite({ '#': 'ink', w: 'eggLight', c: 'egg', d: 'eggDark' }, OX_SKULL),
    dunasToco: () => sprite('log', DRY_STUMP),
    dunasTronco: drawing(40, 38, paintTwistedTrunk), dunasPedraVento: drawing(34, 32, paintWindRock),
    dunasTorreA: drawing(24, 30, paintSandTower([[6, 5, 14], [13, 8, 27]])),
    dunasTorreB: drawing(32, 38, paintSandTower([[24, 6, 20], [6, 5, 15], [15, 10, 35]])),
  });

  return {
    ROCKS, trims, ledges: { dunasCopa: paintCrownLedge, dunasRente: paintFlatLedge, dunasCasco: () => {} }, shelter: paintRancho,
    obstacles: {
      small: ['dunasCacto', 'dunasCaveira', 'dunasToco'], large: ['dunasTronco', 'dunasPedraVento'],
      mound: [{ sprite: 'dunasTorreA', breakable: true }, { sprite: 'dunasTorreB', breakable: true }],
    },
  };
})();

