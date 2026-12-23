/* =====================================================================================================
   BIOMA DA MATA DOS CIPÓS: mata fechada de galeria, de dia, com a luz verde furando as copas em raios
   ===================================================================================================== */

const BIOMA_MATA = (() => {
  const { cloudy, scatter, createPile, paintLeaves, paintLeafCrown, paintBlade, paintFrond, paintFern, paintPalmTree, paintTrunk,
    paintLiana, paintRays, paintBromeliad } = PINCEIS_MATA;

  // --- Cores ------------------------------------------------------------------------------------------
  // Do fundo para a frente: verde-água lavado de névoa, azul-petróleo, e só no plano do tatu os verdes vivos e a madeira quente

  const TONES = {
    sky0: '#3c9cba', sky1: '#5fb6c2', sky2: '#8fd0c6', sky3: '#bfe5c8', sky4: '#e3f2c9', sky5: '#fbf6cd',
    cloudLight: '#fffdf0', cloud: '#eaf6e2', cloudDark: '#c8e6d6',
    haze: '#d9efc6', farLight: '#bfe2bc', far: '#9fd0b2', farDark: '#84bfa8',
    mist: '#b3dcac', hillLight: '#97cda2', hill: '#77b797', hillDark: '#5ca38c',
    treeLight: '#74b58c', tree: '#4f967d', treeDark: '#397d70',
    fieldLight: '#4b8d6b', field: '#336f5e', fieldDark: '#235650',
    extra5: '#4f9e4c', extra6: '#2c6f49', extra7: '#1b4d40', extra8: '#123634',
    extra9: '#a58d6a', extra10: '#7a6753', extra11: '#564745', extra12: '#382d38',
    rockLight: '#dcd8b4', rock: '#aeb091', rockDark: '#717f70', // casca lisa e clara da emergente e da samaúma
    moundLight: '#c99c80', mound: '#9c705e', moundDark: '#6b4a49', // casca do gigante
    glow: '#2c4f4a', glowCore: '#3b7a5e', // a terra na luz dos cogumelos
    extra13: '#d9f27a', extra14: '#7fc98a',
    extra1: '#2f6b4b', extra2: '#1f5143', extra3: '#163e3b', extra4: '#102d30',
    grassLight: '#cdf05e', grass: '#7fc544', grassDark: '#3f8d40',
    soilLight: '#b5734f', soil: '#87503f', soilDark: '#633837', soilDeep: '#472832', burrow: '#2d1a28',
    leafLight: '#bdf05c', leaf: '#55b54c', leafDark: '#1f7049',
    logLight: '#d09a6c', log: '#8f5f45', logDark: '#553634',
    extra15: '#6fd2ff', extra16: '#2f76e6', // asa da borboleta-azul
    spark: '#f4ffc0',
    poolShine: '#eef9cf', poolLight: '#a5dfb8', poolMid: '#54a88f', poolDark: '#2a6f70', // água de igarapé, verde de tanta folha
  };

  // --- Camadas ------------------------------------------------------------------------------------------

  // Copa: tufos em escamas, do alto para baixo, cada um claro em cima e escuro embaixo
  const heapCrown = (pile, brush, x, middle, radiusX, radiusY, tones, size, dim = 0.1) => {
    const y = Math.max(middle, radiusY + size); // nenhuma copa sai cortada no alto da imagem
    pile.puff(x, y, radiusX * 0.8, radiusY * 0.72, tones.slice(-1));
    for (const [across, down] of scatter(brush, Math.ceil((radiusX * radiusY * 2.1) / (size * size)))) {
      pile.puff(x + across * radiusX, y + down * radiusY, size * (0.8 + brush.random() * 0.5), size * (0.6 + brush.random() * 0.3), tones,
        { dim: down * dim - across * 0.06 });
    }
  };

  // Plano mais distante: duas serras e o mar de copas, que se vê inteiro do alto da emergente
  const paintHorizonte = (brush) => {
    const { width, height } = brush, back = waves(width, [2, 6, 0.1], [5, 3.4, 0.6], [11, 1.2, 0.3]),
      front = waves(width, [3, 5, 0.55], [7, 2.6, 0.2], [17, 1, 0.8]);
    for (let x = 0; x < width; x++) for (let y = 0; y < 62; y++) { // dali para baixo os tufos cobrem tudo
      if (y > 12 + back[x]) brush.put(x, y, ramp(x, y, (y - 12 - back[x]) / 26, [COLOR.farLight, COLOR.haze], 0.8));
      if (y > 27 + front[x]) brush.put(x, y, ramp(x, y, (y - 27 - front[x]) / 20, [COLOR.far, COLOR.farLight, COLOR.haze], 0.7));
    }
    const pile = createPile(brush);
    for (let row = 0, y = 45; y < height + 8; row++, y += 5 + row * 1.5) {
      const size = 4 + row * 1.6, tones = row < 2 ? [COLOR.haze, COLOR.farLight] : row < 5
        ? [COLOR.haze, COLOR.farLight, COLOR.far] : [COLOR.farLight, COLOR.far, COLOR.farDark];
      for (let x = brush.randomInt(9); x < width; x += size * (1.1 + brush.random() * 0.8)) {
        const isTall = brush.chance(0.05), lift = isTall ? size * 1.5 : 0;
        if (isTall) pile.puff(x, y - lift * 0.4, 1, lift * 0.6, tones.slice(-1));
        pile.puff(x, y + brush.jitter(5) - lift, size * (0.9 + brush.random() * 0.5), size * (0.55 + brush.random() * 0.25), tones);
      }
    }
    pile.flush();
  };

  // Troncos de um plano: finos ou grossos, um pouco tortos, abertos no pé
  const paintStand = (brush, { every, wide, top, foot, tones, plate = 6, deep = 0.6, flare = 60 }) => {
    for (let x = brush.randomInt(every * 0.5); x < brush.width - every * 0.3; x += every * (0.55 + brush.random() * 0.9)) {
      const size = wide * (0.5 + brush.random()), tilt = brush.jitter(wide * 1.4), bend = brush.jitter(5), seed = brush.randomInt(90);
      paintTrunk(brush, {
        top, foot, seed, tones, plate, deep,
        center: (y) => x + tilt * (1 - y / foot) + Math.sin(y / 46 + seed) * bend,
        half: (y) => size / 2 + Math.max(0, y - foot + 46) ** 1.8 / flare,
      });
    }
  };

  // Segundo plano: a mata já quase da cor da névoa
  const paintLonge = (brush) => {
    const { width, height } = brush, tones = [COLOR.mist, COLOR.hillLight, COLOR.hill], pile = createPile(brush);
    paintStand(brush, { every: 46, wide: 9, top: 40, foot: 262, tones: [COLOR.hillLight, COLOR.hill, COLOR.hill], plate: 5, deep: 0.3,
      flare: 90 });
    for (let x = 0; x < width; x += 22 + brush.randomInt(26)) heapCrown(pile, brush, x, 38 + brush.jitter(34), 26 + brush.randomInt(18),
      19 + brush.randomInt(12), tones, 7);
    for (let x = 0; x < width; x += 12 + brush.randomInt(16)) heapCrown(pile, brush, x, 74 + brush.jitter(26), 15 + brush.randomInt(12),
      9 + brush.randomInt(8), [COLOR.hillLight, COLOR.hill, COLOR.hill], 6);
    for (let x = 0; x < width; x += 9 + brush.randomInt(12)) heapCrown(pile, brush, x, 236 + brush.jitter(20), 14 + brush.randomInt(12),
      11 + brush.randomInt(12), tones, 6);
    pile.flush();
    for (let x = 0; x < width; x++) for (let y = 246; y < height; y++) brush.put(x, y,
      ramp(x, y, (y - 246) / 30, [COLOR.hillLight, COLOR.hill, COLOR.hillDark], 0.8));
  };

  const paintNevoa = (brush) => {
    const { width, height } = brush, tones = [COLOR.hillLight, COLOR.treeLight, COLOR.tree, COLOR.treeDark];
    paintStand(brush, { every: 104, wide: 17, top: 60, foot: 286, tones: [COLOR.hill, COLOR.treeLight, COLOR.tree, COLOR.treeDark],
      plate: 6, deep: 0.5 });
    const crowns = createPile(brush), bushes = createPile(brush);
    for (let x = 0; x < width; x += 44 + brush.randomInt(40)) heapCrown(crowns, brush, x, 40 + brush.jitter(44), 34 + brush.randomInt(26),
      24 + brush.randomInt(14), tones, 9);
    for (let x = 10; x < width; x += 70 + brush.randomInt(70)) heapCrown(crowns, brush, x, 92 + brush.jitter(30), 22 + brush.randomInt(18),
      12 + brush.randomInt(8), tones.slice(1), 8);
    crowns.flush();
    for (let x = 0; x < width; x += 190 + brush.randomInt(120)) paintPalmTree(brush, x, 292, 90 + brush.randomInt(60), 34, tones.slice(1),
      [COLOR.treeLight, COLOR.tree], { lean: brush.jitter(26), thick: 3 });
    for (let x = 0; x < width; x += 13 + brush.randomInt(18)) heapCrown(bushes, brush, x, 276 + brush.jitter(18), 16 + brush.randomInt(12),
      12 + brush.randomInt(10), tones.slice(1), 6);
    bushes.flush();
    for (let x = 0; x < width; x++) for (let y = 284; y < height; y++) brush.put(x, y,
      ramp(x, y, (y - 284) / 26, [COLOR.tree, COLOR.treeDark], 0.8));
    const lighter = { [COLOR.treeDark]: COLOR.tree, [COLOR.tree]: COLOR.treeLight, [COLOR.treeLight]: COLOR.hillLight,
      [COLOR.hill]: COLOR.hillLight, [COLOR.hillLight]: COLOR.mist };
    paintRays(brush, [[260, 34, 20, 300], [318, 12, 20, 280], [660, 46, 20, 310], [734, 16, 30, 290], [1080, 28, 20, 300]], lighter);
  };

  // Fileira de copas de um plano: [x, y, raio horizontal, raio vertical]. Os cipós de enfeite pendem de uma copa para a outra
  const crownRow = (brush, { every, y, sway, wide, tall }) => {
    const crowns = [];
    for (let x = brush.randomInt(every * 0.4); x < brush.width - every * 0.35; x += every * (0.7 + brush.random() * 0.6)) {
      const middle = y + brush.jitter(sway), across = wide * (0.75 + brush.random() * 0.5), down = tall * (0.8 + brush.random() * 0.4);
      crowns.push([x, Math.max(middle, down + 9), across, down]);
    }
    return crowns;
  };
  const hangLianas = (brush, crowns, tones, { odds = 0.7, sag = 60, ...look }) => crowns.forEach(([x, y, , tall], i) => {
    if (!brush.chance(odds)) return;
    const [nextX, nextY, , nextTall] = crowns[(i + 1) % crowns.length], toX = nextX < x ? nextX + brush.width : nextX;
    paintLiana(brush, [x + 6, y + tall * 0.4], [toX - 8, nextY + nextTall * 0.4], sag * (0.5 + brush.random() * 0.8), tones, look);
  });

  const paintMeio = (brush) => {
    const { width, height } = brush, tones = [COLOR.treeLight, COLOR.fieldLight, COLOR.field, COLOR.fieldDark],
      crowns = crownRow(brush, { every: 104, y: 46, sway: 34, wide: 64, tall: 31 });
    paintStand(brush, { every: 196, wide: 30, top: 60, foot: 312, tones: [COLOR.tree, COLOR.fieldLight, COLOR.field, COLOR.fieldDark],
      plate: 7, deep: 0.7 });
    hangLianas(brush, crowns, [COLOR.field, COLOR.fieldDark], { sag: 70, thick: 2 });
    for (const [x, y, wide, tall] of crowns) paintLeafCrown(brush, x, y, wide, tall, tones, { cluster: 14, length: 6, width: 4 });
    for (const [x, y, wide, tall] of crownRow(brush, { every: 210, y: 104, sway: 30, wide: 34, tall: 13 })) paintLeafCrown(brush, x, y,
      wide, tall, tones.slice(1), { cluster: 12, length: 6, width: 4 });
    for (let x = 60; x < width; x += 230 + brush.randomInt(160)) paintPalmTree(brush, x, 318, 116 + brush.randomInt(70), 46, tones.slice(1),
      [COLOR.fieldLight, COLOR.fieldDark], { lean: brush.jitter(34), thick: 4 });
    for (let x = 0; x < width; x += 20 + brush.randomInt(26)) paintFern(brush, x, 318, 26 + brush.randomInt(18), tones.slice(1),
      { count: 7 });
    for (let x = 0; x < width; x++) for (let y = 312; y < height; y++) brush.put(x, y, COLOR.fieldDark);
    const lighter = { [COLOR.fieldDark]: COLOR.field, [COLOR.field]: COLOR.fieldLight, [COLOR.fieldLight]: COLOR.tree,
      [COLOR.tree]: COLOR.treeLight, [COLOR.treeLight]: COLOR.hillLight };
    paintRays(brush, [[420, 40, 20, 320], [486, 14, 20, 300], [980, 30, 20, 320], [1034, 52, 20, 330]], lighter);
  };

  const paintPerto = (brush) => {
    const { width } = brush, tones = [COLOR.fieldLight, COLOR.extra1, COLOR.extra2, COLOR.extra3],
      crowns = crownRow(brush, { every: 172, y: 44, sway: 30, wide: 74, tall: 32 });
    paintStand(brush, { every: 330, wide: 46, top: 56, foot: 330, tones: [COLOR.extra1, COLOR.extra2, COLOR.extra3, COLOR.extra4], plate: 9,
      deep: 0.8, flare: 46 });
    hangLianas(brush, crowns, [COLOR.extra2, COLOR.extra4], { odds: 0.85, sag: 84, thick: 3, leaf: [COLOR.extra1, COLOR.extra2],
      every: 12 });
    for (const [x, y, wide, tall] of crowns) paintLeafCrown(brush, x, y, wide, tall, tones, { cluster: 20, length: 9, width: 5 });
    for (let x = 0; x < width; x += 26 + brush.randomInt(40)) {
      if (brush.chance(0.6)) paintFern(brush, x, 338, 34 + brush.randomInt(26), tones.slice(1), { count: 7 });
      else for (let i = 0; i < 5; i++) paintBlade(brush, x + i * 2, 338, { side: i % 2 ? 1 : -1, rise: 1.5 - i * 0.18, droop: 1.1,
        length: 40 + brush.randomInt(26), width: 11, torn: 0.12 }, tones.slice(1), COLOR.extra1);
    }
  };

  // --- Terreno ------------------------------------------------------------------------------------------

  // Raiz grossa que corre deitada debaixo da terra, com o lombo claro, e solta radículas para baixo
  const paintRunner = (brush, x, depth, length, thick, slope = 0) => {
    const swing = brush.random() * 6;
    for (let k = 0; k < length; k++) {
      const size = Math.max(1, Math.round(thick * Math.min(1, (length - k) / (length * 0.5)) * Math.min(1, 0.4 + k / 30))),
        y = GROUND_LINE + depth + slope * k + 5 * Math.sin(k / 24 + swing) + 2 * Math.sin(k / 9);
      for (let i = 0; i < size; i++) brush.put(x + k, y + i, i === 0 ? COLOR.logLight : i > size - 2 ? COLOR.logDark : COLOR.log);
      if (k > 12 && k < length - 8 && brush.chance(0.045)) paintRoot(brush, { x: x + k, depth: depth + slope * k + size + 2,
        length: 14 + brush.randomInt(34), width: 2, lean: brush.jitter(1) });
    }
  };

  // Sauveiro, no corte da terra: a boca num monte de terra solta e, embaixo, panelas redondas ligadas por galerias, cada uma com a horta
  // de fungo clara no fundo e formigas com pedaços de folha. A boca fica sempre na coluna 30, e o chão, na linha 12
  const paintNest = (rooms) => (brush) => {
    const x = 30, y = 12, [first] = rooms, dig = (...path) => brush.limb(path, 4, 4, COLOR.burrow, COLOR.burrow);
    dig([x, y - 4], [x + (first[0] - x) * 0.2, y + (first[1] - y) * 0.6], first);
    rooms.slice(1).forEach(([i, j]) => dig(first, [lerp(first[0], i, 0.5), lerp(first[1], j, 0.7) + 4], [i, j]));
    for (const [i, j, wide, tall] of rooms) {
      brush.oval(i, j, wide + 1, tall + 1, COLOR.soilDeep);
      brush.oval(i, j, wide, tall, COLOR.burrow);
      for (let k = -wide + 5; k < wide - 4; k += 4) {
        const tuft = 2 + brush.randomInt(3), row = j + tall * 0.55 - tuft * 0.5;
        brush.disc(i + k, row, tuft, COLOR.farDark);
        brush.disc(i + k + 1, row - 1, tuft - 1, COLOR.farLight);
      }
      for (let n = 0; n < 3; n++) {
        const at = i + brush.jitter(wide * 1.2), row = j + tall - 4 - n;
        brush.put(at, row, COLOR.fungus); brush.put(at + 1, row, COLOR.fungus); brush.put(at + 1, row - 1, COLOR.leafLight);
      }
    }
    for (let i = -17; i <= 17; i++) {
      const high = Math.round(8 * Math.sqrt(Math.max(0, 1 - (i / 17) ** 2)) + brush.jitter(1.4)), isMouth = Math.abs(i) < 3;
      for (let k = -2; k < high; k++) brush.put(x + i, y - k, isMouth && k < high - 1 ? COLOR.burrow : k > high - 2 ? COLOR.soilLight
        : brush.chance(0.2) ? COLOR.soilLight : i > 6 ? COLOR.soilDark : COLOR.soil);
    }
  };
  // Cada panela é [x, y, meia largura, meia altura]; a primeira é a que liga a boca às outras
  addSprites({
    mataSauveiro1: drawing(150, 118, paintNest([
      [48, 60, 15, 9], [92, 72, 19, 11], [42, 96, 17, 10], [128, 60, 12, 8], [88, 104, 13, 8],
    ]), 91),
    mataSauveiro2: drawing(150, 112, paintNest([
      [52, 54, 14, 8], [96, 46, 11, 7], [84, 78, 18, 10], [42, 88, 12, 8], [128, 70, 13, 8],
    ]), 92),
    mataSauveiro3: drawing(150, 170, paintNest([
      [34, 76, 13, 8], [70, 92, 16, 9], [32, 118, 18, 11], [78, 134, 13, 8], [116, 112, 17, 10], [106, 152, 14, 9],
    ]), 93),
  });

  // Musgo da borda: lombo claro, almofadas que escorrem sobre a terra em gomos, folhas secas caídas e florzinhas
  const paintMoss = (brush, { litter = true } = {}) => {
    const { width } = brush, hang = new Array(width).fill(0);
    for (let x = 0; x < width;) {
      const wide = 5 + brush.randomInt(8), deep = brush.chance(0.22) ? 9 + brush.randomInt(3) : 4 + brush.randomInt(4);
      for (let i = 0; i < wide && x + i < width; i++) hang[x + i] = 3 + (deep - 3) * Math.sqrt(
        Math.max(0, 1 - ((i - wide / 2 + 0.5) / (wide / 2)) ** 2));
      x += wide;
    }
    for (let x = 0; x < width; x++) {
      const deep = Math.round(hang[x]), isEdge = hang[(x + 1) % width] < hang[x] - 1.2;
      for (let k = 0; k <= deep; k++) brush.put(x, GROUND_LINE + k, k < 2 ? COLOR.grassLight : k > deep - 2 || isEdge
        ? COLOR.grassDark : COLOR.grass);
      brush.put(x, GROUND_LINE + deep + 1, COLOR.soilDark);
    }
    for (let x = 3; x < width; x += 4 + brush.randomInt(15)) { // hastes finas e brotos em cima do lombo
      const tall = 1 + brush.randomInt(3);
      for (let k = 1; k <= tall; k++) brush.put(x, GROUND_LINE - k, k === tall ? COLOR.grassLight : COLOR.grass);
      if (tall > 2) { brush.put(x - 1, GROUND_LINE - 2, COLOR.grassLight); brush.put(x + 1, GROUND_LINE - 3, COLOR.grassLight); }
    }
    if (!litter) return;
    const dry = [[COLOR.fungus, COLOR.ticoRust], [COLOR.ipe, COLOR.ipeDark], [COLOR.logLight, COLOR.log]];
    for (let x = 10; x < width - 6; x += 9 + brush.randomInt(38)) {
      const [light, dark] = dry[brush.randomInt(3)], y = GROUND_LINE + brush.randomInt(4);
      brush.put(x, y, light);
      brush.put(x + 1, y - 1, light);
      brush.put(x + 2, y - 1, light);
      brush.put(x + 1, y, dark);
      brush.put(x + 2, y, dark);
      brush.put(x + 3, y, dark);
    }
  };

  // Terra de mata: húmus, barro e o fundo escuro, cheia de raízes que correm em todas as direções
  const paintHumus = (brush) => {
    const { width } = brush, shallow = waves(width, [6, 3, 0.2], [17, 2, 0.5], [41, 1]),
      deep = waves(width, [3, 10, 0.3], [8, 6, 0.1], [29, 1.5]);
    paintStrata(brush, shallow, deep);
    paintClods(brush);
    for (let x = 0; x < width; x += 24 + brush.randomInt(46)) paintRoot(brush, { x, depth: 6, length: 20 + brush.randomInt(76),
      width: 2 + brush.randomInt(4), lean: brush.jitter(0.8) });
    for (const [x, depth, length, thick, slope] of [[40, 22, 210, 6, 0.1], [330, 34, 170, 5, -0.04], [520, 18, 250, 7, 0.16],
      [840, 40, 190, 5, 0.02], [1010, 20, 230, 6, 0.12], [150, 92, 160, 4, 0.05], [690, 112, 170, 4, -0.06]]) paintRunner(brush, x, depth,
      length, thick, slope);
    paintMoss(brush);
  };

  // Casca de árvore viva, para tudo o que é madeira no terreno; por cima, o mesmo musgo do chão
  const paintBark = (brush) => {
    const { width, height } = brush;
    paintTrunk(brush, { top: GROUND_LINE, foot: height, center: () => width / 2, half: () => width / 2,
      tones: [COLOR.log, COLOR.log, COLOR.logDark], plate: 8, deep: 1.1, lit: 0 });
    paintMoss(brush, { litter: false });
  };

  // Leito do igarapé e das poças: barro molhado que escurece para baixo, com ondinhas, seixos lisos e folhas afundadas
  const paintBed = (brush) => {
    const { width, height } = brush, tones = [COLOR.extra9, COLOR.extra10, COLOR.soil, COLOR.soilDark],
      ripple = waves(width, [5, 2, 0.2], [13, 1, 0.6]);
    for (let x = 0; x < width; x++) for (let k = 0; k < height - GROUND_LINE; k++) brush.put(x, GROUND_LINE + k,
      k === 0 ? COLOR.extra9 : ramp(x, k, (k + ripple[x]) / 26, tones, 0.7));
    for (let i = 0; i < 60; i++) {
      const x = brush.randomInt(width), y = GROUND_LINE + 3 + brush.randomInt(12), long = 4 + brush.randomInt(9);
      for (let k = 0; k < long; k++) brush.put(x + k, y + Math.round(Math.sin((k / long) * Math.PI)), COLOR.extra11);
    }
    for (let i = 0; i < 34; i++) paintLump(brush, brush.randomInt(width), GROUND_LINE + brush.randomInt(9), 2 + brush.randomInt(3),
      1 + brush.randomInt(2),
      brush.chance(0.5) ? [COLOR.rock, COLOR.rockDark, COLOR.extra11] : [COLOR.logLight, COLOR.log, COLOR.logDark]);
    for (let i = 0; i < 16; i++) {
      const x = brush.randomInt(width), light = brush.chance(0.5) ? COLOR.ticoRust : COLOR.fungus;
      for (let k = 0; k < 5; k++) brush.put(x + k, GROUND_LINE - (k > 0 && k < 4 ? 1 : 0), k < 3 ? light : COLOR.logDark);
    }
  };

  // Fundo dos túneis: terra escura riscada de raízes e fios brancos de fungo
  const paintRootWall = (brush) => {
    const { width, height } = brush;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) brush.put(x, y, COLOR.burrow);
    for (let i = 0; i < 90; i++) paintLump(brush, brush.randomInt(width), 6 + brush.randomInt(height - 12), 3 + brush.randomInt(5),
      2 + brush.randomInt(3), [COLOR.soilDeep, 0, 0]);
    for (let i = 0; i < 16; i++) {
      let x = brush.randomInt(width), y = brush.randomInt(height), turn = brush.random() * 6;
      for (let k = 0, thick = 1 + brush.randomInt(3); k < 60 + brush.randomInt(60); k++) {
        turn += brush.jitter(0.35); x += Math.cos(turn) * 0.7; y = wrap(y + 0.75, height);
        for (let n = 0; n < thick; n++) brush.put(x + n, y, n === thick - 1 ? COLOR.soilDark : COLOR.soilDeep);
      }
    }
  };

  // --- Enfeites que nascem sozinhos -----------------------------------------------------------------------

  const FERN = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], DEEP_FERN = [COLOR.leaf, COLOR.leafDark, COLOR.extra2];
  const paintShroom = (pen, x, row, tall, wide, [light, middle, dark], stem = COLOR.eggLight) => {
    for (let k = 0; k < tall; k++) { pen.put(x, row - k, stem); if (wide > 5) pen.put(x + 1, row - k, COLOR.eggDark); }
    for (let i = -Math.floor(wide / 2); i <= wide / 2; i++) {
      const high = Math.max(1, Math.round(Math.sqrt(Math.max(0, 1 - (i / (wide / 2 + 0.5)) ** 2)) * wide * 0.5));
      for (let k = 0; k < high; k++) pen.put(x + i, row - tall - k + 1, k === high - 1 ? light : i > wide * 0.2 ? light : i < -wide * 0.25
        ? dark : middle);
    }
  };
  // Helicônia: folhas em pé e um cacho de brácteas vermelhas com a ponta amarela
  const paintHeliconia = (pen, x, row, size) => {
    for (const [side, rise, length] of [[-1, 1.35, 1], [1, 1.3, 1.05], [-1, 0.95, 0.8], [1, 0.9, 0.85]]) paintBlade(pen, x, row,
      { side, rise, droop: 0.9, length: size * length, width: size * 0.28, torn: 0.1, stem: 0.3 }, FERN);
    const top = row - size * 0.72;
    for (let k = 0; k < size * 0.5; k++) pen.put(x + 1 + k * 0.12, top + k, COLOR.leafDark);
    for (let n = 0; n < 5; n++) for (let k = 0; k < 6 - n * 0.6; k++) {
      const side = n % 2 ? 1 : -1, px = x + 1 + side * k, py = top + n * 4 - k * 0.7;
      pen.put(px, py, k > 3 ? COLOR.bloomCore : COLOR.hatRedLight); pen.put(px, py + 1, k > 3 ? COLOR.ipeDark : COLOR.hatRed);
    }
  };
  const hangRoot = (pen, x, row) => {
    const length = 12 + pen.randomInt(30), sway = pen.random() * 6, thick = pen.chance(0.35) ? 2 : 1;
    for (let k = 0; k < length; k++) {
      const column = x + Math.sin(k / 6 + sway) * (1 + k / 12);
      for (let n = 0; n < (k < length * 0.5 ? thick : 1); n++) pen.put(column + n, row + k,
        n ? COLOR.logLight : k < length * 0.3 ? COLOR.log : COLOR.logDark);
    }
  };
  const GLOWING = [COLOR.lampCore, COLOR.extra13, COLOR.extra14];

  // Cada enfeite tem "count" versões, pintadas uma vez só na primeira vez em que aparecem e depois carimbadas: um pedaço de terreno fica
  // pronto depressa mesmo cheio de folhas
  const variants = (count, paint) => {
    const known = [];
    const record = (own) => {
      const dots = new Map(), put = (x, y, color) => {
        const i = Math.round(x), j = Math.round(y);
        if (color) dots.set(i * 4096 + j, [i, j, color]);
      }, dice = createDice(own * 613 + count);
      paint({ ...dice, ...createShapes(put), put }, 0, 0);
      return Int16Array.from([...dots.values()].flat());
    };
    return (pen, x, row) => {
      const own = pen.randomInt(count), dots = (known[own] ??= record(own));
      for (let n = 0; n < dots.length; n += 3) pen.put(x + dots[n], row + dots[n + 1], dots[n + 2]);
    };
  };

  // Dentro do gigante oco e da tora só nasce o que é baixo; debaixo d'água, só o que é de lá; e onde a cobra-coral passeia, nada a esconde
  const CREEK = [3612, 4166], HOLLOWS = [[2690, 2894], [2004, 2146], [3600, 4186], [4384, 4486], [8004, 8122], [7892, 8004]];
  const outdoors = (paint) => (pen, x, row) => { if (!HOLLOWS.some(([from, to]) => x > from && x < to)) paint(pen, x, row); };
  // Capim-d'água: fitas compridas deitadas pela correnteza, com a ponta clara
  const paintWaterweed = (pen, x, row) => {
    for (let n = 0; n < 4 + pen.randomInt(3); n++) {
      const tall = 12 + pen.randomInt(22), lean = 0.2 + pen.random() * 0.5, turn = pen.random() * 6;
      for (let k = 0; k < tall; k++) {
        const column = x + n * 3 - 7 + lean * k * (k / tall) + Math.sin(k / 5 + turn) * 1.2,
          tone = k > tall - 5 ? COLOR.poolMid : k > tall * 0.4 ? COLOR.extra5 : COLOR.extra6;
        pen.put(column, row - k, tone);
        if (k < tall * 0.7) pen.put(column + 1, row - k, COLOR.extra7);
      }
    }
  };
  const underwater = (paint) => (pen, x, row) => { if (x > CREEK[0] && x < CREEK[1]) paint(pen, x, row); };
  const RED_CAPS = [COLOR.hatRedLight, COLOR.hatRed, COLOR.hatRedDark], ORANGE_CAPS = [COLOR.fungus, COLOR.ticoRust, COLOR.tico];

  const paintToadstools = (pen, x, row) => {
    const tones = pen.chance(0.5) ? RED_CAPS : ORANGE_CAPS;
    for (const [i, tall, wide] of [[-5, 4, 5], [0, 7, 7], [6, 3, 5]]) paintShroom(pen, x + i, row, tall, wide, tones);
  };
  const paintBroadleaf = (pen, x, row) => {
    for (let i = 0; i < 6; i++) paintBlade(pen, x + (i - 2.5) * 2, row, { side: i % 2 ? 1 : -1, rise: 1.4 - (i >> 1) * 0.36, droop: 1,
      length: 24 + pen.randomInt(8), width: 11, stem: 0.32, torn: 0.16 }, i > 3 ? DEEP_FERN : FERN);
  };
  const paintGlowing = (pen, x, row) => {
    for (const [i, tall, wide] of [[-4, 3, 4], [1, 6, 6], [6, 4, 5]]) if (pen.chance(0.8)) paintShroom(pen, x + i, row, tall, wide, GLOWING,
      COLOR.extra14);
  };

  const TRIMS = [
    { on: 'top', every: 52, odds: 0.66, reach: 22, paint: outdoors(variants(14,
      (pen, x, row) => paintFern(pen, x, row, 11 + pen.randomInt(11), pen.chance(0.6) ? FERN : DEEP_FERN,
      { count: 5 + pen.randomInt(3) }))) },
    { on: 'top', every: 124, odds: 0.6, reach: 12, paint: outdoors(variants(4, paintToadstools)) },
    { on: 'top', every: 236, odds: 0.62, reach: 44, paint: outdoors(variants(5,
      (pen, x, row) => paintHeliconia(pen, x, row, 38 + pen.randomInt(12)))) },
    { on: 'top', every: 310, odds: 0.6, reach: 40, paint: outdoors(variants(4, paintBroadleaf)) },
    { on: 'top', every: 46, odds: 0.62, reach: 30, paint: underwater(variants(6, paintWaterweed)) },
    { on: 'roof', every: 25, odds: 0.75, reach: 10, room: 34, paint: variants(12, hangRoot) },
    { on: 'floor', every: 58, odds: 0.6, reach: 12, paint: variants(5, paintGlowing) },
    { on: 'floor', every: 71, odds: 0.5, reach: 18, paint: variants(6, (pen, x, row) =>
      paintFern(pen, x, row, 8 + pen.randomInt(6), DEEP_FERN, { count: 5 })) },
  ];

  return deepFreeze({
    id: 'mata',
    tones: TONES,
    layers: [
      { name: 'mata-horizonte', parallax: 0.06, climb: 0.06, width: 960, height: 210, top: 98, liftShare: 0.6, seed: 21,
        paint: paintHorizonte },
      { name: 'mata-longe', parallax: 0.15, climb: 0.15, width: 1120, height: 320, top: 132, liftShare: 0.7, seed: 22, paint: paintLonge },
      { name: 'mata-nevoa', parallax: 0.28, climb: 0.28, width: 1200, height: 340, top: 180, liftShare: 0.8, seed: 23, paint: paintNevoa,
        animate: AR_MATA.stirMist },
      { name: 'mata-meio', parallax: 0.44, climb: 0.44, width: 1280, height: 340, top: 230, liftShare: 0.9, seed: 24, paint: paintMeio },
      { name: 'mata-perto', parallax: 0.62, climb: 0.62, width: 1400, height: 340, top: 285, liftShare: 1, seed: 25, paint: paintPerto,
        below: 'extra4' },
    ],
    soil: { width: 1280, height: 274, seed: 31, paint: paintHumus },
    sand: { width: 512, height: 48, seed: 34, paint: paintBed },
    wood: { width: 256, height: 220, seed: 32, paint: paintBark },
    wall: { width: 256, height: 256, seed: 33, paint: paintRootWall },
    edges: { floor: [COLOR.soilLight, COLOR.soilLight, COLOR.soil], roof: [COLOR.soilDeep, COLOR.soilDark],
      side: [COLOR.soilLight, COLOR.soil] },
    edgesOf: { madeira: { floor: [COLOR.grassLight, COLOR.grass, COLOR.grassDark], roof: [COLOR.logDark, COLOR.logDark],
      side: [COLOR.logLight, COLOR.log] } },
    trims: TRIMS,
    ledges: ARVORES_MATA.ledges,
    shelter: ARVORES_MATA.paintShelterRoot,
    skins: BICHOS_MATA.skins,
    obstacles: { small: ['mataToco', { sprite: 'mataCogumelos', soft: true }], large: ['mataNo'],
      mound: [{ sprite: 'mataPodre', breakable: true }] },
    paintNext: () => PINCEIS_MATA.paintWaiting(BIG_DRAWING),
    behind: AR_MATA.behind,
    air: AR_MATA.air,
  });
})();
