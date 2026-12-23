/* =====================================================================================================
   BIOMA DO VULCÃO, segunda parte: o chão, o basalto, a parede das galerias, os enfeites e as plataformas
   ===================================================================================================== */

const TERRA_VULCAO = (() => {
  // --- Escória: a encosta, coberta de cinza ------------------------------------------------------------------
  // De noite a crosta é cinza; de manhã as mesmas cores são musgo. As rachaduras em brasa somem na terra ao amanhecer
  const ASH_TIPS = ['0000000000', '00000', '010', '01210', '0120', '000', '0131020', '00000000'];

  const paintEmberCrack = (brush, startX, startDepth, length, isFork = false) => {
    for (let k = 0, x = startX, y = GROUND_LINE + startDepth, drift = brush.jitter(1.2); k < length; k++) {
      if (k % 4 === 0) drift = clamp(drift + brush.jitter(1.6), -1.1, 1.1);
      x += drift; y += isFork ? 0.55 : 0.85;
      brush.put(x - 1, y, COLOR.soilDeep); brush.put(x + 1, y, COLOR.soilDeep);
      brush.put(x, y, k < length * 0.45 ? COLOR.glowCore : COLOR.glow);
      if (!isFork && k > 6 && brush.chance(0.12)) paintEmberCrack(brush, x, y - GROUND_LINE, length * 0.45, true);
    }
  };

  const paintAshCrust = (brush) => {
    const tips = grassHeights(brush, ASH_TIPS), thick = waves(brush.width, [9, 1.4, 0.2], [23, 1.1, 0.7], [57, 0.7]);
    for (let x = 0; x < brush.width; x++) {
      const deep = 5 + thick[x] + brush.random() * 1.6;
      for (let depth = -tips[x]; depth < deep; depth++) {
        brush.put(x, GROUND_LINE + depth, depth < 2 ? COLOR.grassLight : depth < deep - 2.4 ? COLOR.grass : COLOR.grassDark);
      }
      // cinza que escorre
      if (brush.chance(0.16)) for (let k = 0; k < 2 + brush.randomInt(4); k++) brush.put(x, GROUND_LINE + deep + k, COLOR.grassDark);
    }
  };

  // Lá no fundo a rocha está quase derretida: placas escuras com as emendas em brasa, que só aparecem embaixo das galerias.
  // Este pedaço casa com ele mesmo em pé e deitado, e se repete para baixo sem fim
  const HOT = GROUND_LINE + 196, LOOP = 240, CELL_WIDE = 32, CELL_TALL = 24;
  const paintHotRock = (brush) => {
    const { width, put } = brush, { sqrt, sin, PI } = Math, { glowCore, glow, soilDeep, burrow, extra9 } = COLOR;
    const columns = width / CELL_WIDE, lines = LOOP / CELL_TALL, across = (PI * 2) / width, down = (PI * 2) / LOOP;
    const seeds = Array.from({ length: columns * lines }, () => [brush.random() * CELL_WIDE, brush.random() * CELL_TALL]);
    // os centros das placas vizinhas
    const around = (column, line) => Float64Array.from([-1, 0, 1].flatMap((j) => [-1, 0, 1].flatMap((i) => {
      const [x, y] = seeds[wrap(line + j, lines) * columns + wrap(column + i, columns)];
      return [(column + i) * CELL_WIDE + x, (line + j) * CELL_TALL + y];
    })));
    const paintCell = (left, top, near) => {
      for (let y = top; y < top + CELL_TALL; y++) for (let x = left; x < left + CELL_WIDE; x++) {
        let closest = 1e9, second = 1e9;
        for (let i = 0; i < 18; i += 2) {
          const dx = near[i] - x, dy = (near[i + 1] - y) * 1.2, far = dx * dx + dy * dy;
          if (far < closest) { second = closest; closest = far; } else if (far < second) second = far;
        }
        const seam = sqrt(second) - sqrt(closest);
        if (seam > 3.4) { put(x, HOT + y, seam > 11 && (x + y) & 1 ? soilDeep : burrow); continue; }
        const heat = sin(x * across * 2 + y * down) + sin(y * down - x * across * 3 + 1.3);
        put(x, HOT + y, seam > 1.5 ? (heat > 0.6 ? extra9 : burrow) : heat > 0.95 ? glowCore : heat > 0.35 ? glow : soilDeep);
      }
    };
    for (let line = 0; line < lines; line++) for (let column = 0; column < columns; column++)
      paintCell(column * CELL_WIDE, line * CELL_TALL, around(column, line));
  };

  const scoriaTones = (depth) => (depth < 32 ? [COLOR.soilLight, COLOR.soil, COLOR.soilDark]
    : depth < 108 ? [COLOR.soil, COLOR.soilDark, COLOR.soilDeep] : [COLOR.soilDark, COLOR.soilDeep, COLOR.burrow]);
  const paintScoria = (brush) => {
    const { width } = brush;
    paintHotRock(brush);
    paintStrata({ ...brush, height: HOT }, waves(width, [2, 6, 0.2], [6, 3, 0.6], [15, 1.4]), waves(width, [2, 10, 0.5], [4, 6, 0.1]));
    for (let i = 0; i < width * 0.62; i++) { // pedras porosas, cada vez mais raras no fundo
      const x = brush.randomInt(width), depth = 9 + brush.random() ** 1.7 * 170, size = 1.4 + brush.random() * (depth < 60 ? 4.6 : 3),
        [light, middle, dark] = scoriaTones(depth);
      paintLump(brush, x, GROUND_LINE + depth, size * 1.25, size, [light, brush.chance(0.55) ? middle : 0, dark]);
      if (size > 3.4) for (let k = 0; k < 4; k++)
        brush.put(x + brush.jitter(size * 1.6), GROUND_LINE + depth + brush.jitter(size * 1.2), dark);
    }
    for (let x = 20; x < width; x += 90 + brush.randomInt(110)) { // lascas de basalto
      const top = GROUND_LINE + 44 + brush.randomInt(100);
      for (let c = 0, left = x; c < 3 + brush.randomInt(3); c++) {
        const wide = 4 + brush.randomInt(3), rise = brush.randomInt(8), tall = 12 + brush.randomInt(18);
        for (let i = 0; i < wide; i++) for (let k = 0; k < tall; k++)
          brush.put(left + i, top - rise + k, k < 1 ? COLOR.rock : i === wide - 1 ? COLOR.rock : i ? COLOR.rockDark : COLOR.burrow);
        left += wide;
      }
    }
    for (let x = 30; x < width; x += 90 + brush.randomInt(90))
      paintEmberCrack(brush, x, 11 + brush.randomInt(26), 16 + brush.randomInt(34));
    paintAshCrust(brush);
  };

  // --- Basalto: colunas de pé, como tubos de órgão ----------------------------------------------------------------
  // A mesma divisão serve ao desenho do material, às colunas do flanco e às pedras soltas: [largura, clareza de 0 a 1] de cada uma
  const splitColumns = (random, width, narrow = 9, wide = 17) => {
    const columns = [];
    for (let left = 0; left < width;) {
      const size = Math.round(narrow + random() * (wide - narrow)), rest = width - left - size, own = rest < narrow ? width - left : size;
      columns.push({ left, width: own, light: random(), shift: random() });
      left += own;
    }
    return columns;
  };

  // Uma coluna: quina clara à direita, sombra à esquerda, tampa clara e juntas curvas a cada palmo. Perto das linhas em "calm"
  // não há junta, para o desenho poder se repetir dali para baixo
  const paintColumn = (put, random, { left, width, light }, top, bottom, { cap = 3, calm = [] } = {}) => {
    for (let row = top, joint = top + 12 + random() * 22; row < bottom; row++) {
      if (row > joint + 3) joint += 15 + random() * 32;
      while (calm.some((line) => Math.abs(joint - line) < 7)) joint += 6;
      for (let i = 0; i < width; i++) {
        const bend = Math.round(((i - width / 2) / (width / 2)) ** 2 * 2), isJoint = row === Math.round(joint) - bend,
          isLip = row === Math.round(joint) - bend + 1;
        const face = i === 0 ? COLOR.ink : i < 3 ? COLOR.rockDark : i === width - 1 ? (random() < 0.86 ? COLOR.rockLight : COLOR.rock)
          : light < 0.3 && i < width * 0.55 ? COLOR.rockDark : COLOR.rock;
        put(left + i, row, row - top < cap ? (i === 0 ? COLOR.rockDark : COLOR.rockLight) : isJoint ? COLOR.ink : isLip
          && i > 1 ? COLOR.rockLight : random() < 0.012 ? COLOR.rockDark : face);
      }
    }
  };

  const BASALT_LOOP = 236; // as últimas linhas, que se repetem no fundo dos blocos altos
  const paintBasalt = (brush) => {
    for (const column of splitColumns(brush.random, brush.width))
      paintColumn(brush.put, brush.random, column, GROUND_LINE, brush.height,
        { cap: 2 + Math.round(column.shift * 2), calm: [brush.height - BASALT_LOOP, brush.height] });
    // cinza, ou musgo, nas tampas
    for (let x = 0; x < brush.width; x += 7 + brush.randomInt(20))
      paintLump(brush, x, GROUND_LINE, 2 + brush.randomInt(2), 1, [COLOR.grassLight, COLOR.grass, COLOR.grassDark]);
  };

  // --- Parede do fundo das galerias --------------------------------------------------------------------------------
  // As marcas que a lava deixou ao passar, uma embaixo da outra, com pingos endurecidos. Casa com ela mesma para todos os lados
  const paintGallery = (brush) => {
    const { width, height } = brush, turn = Math.PI * 2, grooves = 8;
    const swing = waves(width, [1, 0.022, 0.1], [3, 0.013, 0.6], [7, 0.006, 0.3], [13, 0.004]);
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const place = wrap((y / height) * grooves + swing[x] * grooves + Math.sin((y / height) * turn * 3) * 0.22, 1);
      const speck = grain(x >> 1, y >> 1),
        tone = place < 0.05 ? COLOR.extra10 : place < 0.32 ? (speck > 0.9 ? COLOR.extra10 : COLOR.extra11) : place > 0.9 ? COLOR.burrow
        : speck > 0.94 ? COLOR.extra11 : COLOR.extra12;
      brush.put(x, y, tone);
    }
    for (let i = 0; i < 74; i++) { // pingos que endureceram na quina de cada marca
      const x = brush.randomInt(width), groove = brush.randomInt(grooves), y = ((groove + 1 - swing[x] * grooves) / grooves) * height,
        length = 3 + brush.randomInt(9);
      for (let k = 0; k < length; k++) {
        const row = wrap(Math.round(y + k), height);
        brush.put(x, row, k < length - 2 ? COLOR.extra11 : COLOR.extra10);
        if (k < length / 2) brush.put(x + 1, row, COLOR.extra12);
      }
    }
    // bolhas de gás
    for (let i = 0; i < 60; i++) {
      const x = brush.randomInt(width), y = brush.randomInt(height), size = 1 + brush.randomInt(2);
      brush.oval(x, y, size + 1, size, (distance, across, down) => (down > 0.3 ? COLOR.extra10 : COLOR.burrow));
    }
  };

  // --- Enfeites espalhados -----------------------------------------------------------------------------------------------
  const isGreen = (x) => x > 8200; // do fim da descida em diante, a chuva já trouxe o verde de volta
  const trims = [
    { on: 'top', every: 26, odds: 0.72, reach: 12, paint: (pen, x, row, dice) => { // tufo: cinza e queimado de noite, samambaia de manhã
      const blades = 4 + dice.randomInt(4), tall = 4 + dice.randomInt(isGreen(x) ? 11 : 6);
      for (let k = 0; k < blades; k++) {
        const side = k - (blades - 1) / 2, tipX = x + side * 2.6, tipY = row - tall + Math.abs(side) * 1.4;
        pen.limb([[x + side * 0.5, row], [x + side * 1.5, row - tall * 0.7], [tipX, tipY]], 1, 1, k % 2 ? COLOR.leafLight : COLOR.leaf);
        if (!isGreen(x) && dice.chance(0.2)) pen.put(tipX, tipY, COLOR.glow);
      }
    } },
    // pedra que já caiu e esfriou, quase toda coberta de cinza
    { on: 'top', every: 210, odds: 0.62, reach: 26, paint: (pen, x, row, dice) => {
      const size = 4 + dice.randomInt(4);
      for (let i = -size - 7; i <= size + 7; i++) if (Math.abs(i) > size - 2) pen.put(x + i, row - dice.randomInt(2), COLOR.grassDark);
      paintLump(pen, x, row - size * 0.25, size * 1.2, size * 0.8, [COLOR.grass, COLOR.grassDark, COLOR.soilDeep]);
      if (isGreen(x))
        pen.oval(x, row - size * 0.8, size * 0.8, size * 0.5, (distance, across, down) => (down < 0 ? COLOR.grassLight : COLOR.grass));
      else for (let k = 0; k < 3; k++) pen.put(x - 1 + k, row - size * 0.3 + (k & 1), COLOR.glow);
    } },
    { on: 'top', every: 330, odds: 0.6, room: 100, reach: 44,
      paint: (pen, x, row, dice) => FUNDO_VULCAO.paintSnag(pen, x, row + 2, 46 + dice.randomInt(38),
        [COLOR.logLight, COLOR.log, COLOR.leafLight]) },
    { on: 'top', every: 170, odds: 0.55, reach: 14, paint: (pen, x, row, dice) => {
      if (isGreen(x)) { // flores
        for (let k = 0; k < 4; k++) {
          const side = -9 + k * 6 + dice.randomInt(3), tall = 5 + dice.randomInt(5);
          pen.limb([[x + side, row], [x + side, row - tall]], 1, 1, COLOR.leaf);
          pen.disc(x + side, row - tall - 1, 1, COLOR.bloom);
          pen.put(x + side, row - tall - 1, COLOR.bloomCore);
        }
        return;
      }
      // boca de enxofre
      for (let i = -8; i <= 8; i++) {
        const high = 4 - Math.abs(i) * 0.42 + dice.random();
        for (let k = 0; k < high; k++)
          pen.put(x + i, row - k, Math.abs(i) < 2 && k > 1 ? COLOR.ink : dice.chance(0.6) ? COLOR.extra13 : COLOR.extra14);
      }
    } },
    { on: 'floor', every: 38, odds: 0.6, room: 24, reach: 10, paint: (pen, x, row, dice) => { // lascas de obsidiana
      for (let k = 0; k < 2 + dice.randomInt(3); k++) {
        const tall = 3 + dice.randomInt(6), foot = x - 5 + k * 4, lean = dice.jitter(0.7);
        for (let up = 0; up < tall; up++) {
          const half = (1 - up / tall) * 1.8;
          for (let i = -Math.floor(half); i <= half; i++)
            pen.put(foot + lean * up + i, row - up, i > 0 || up > tall - 2 ? COLOR.extra1 : i ? COLOR.extra3 : COLOR.extra2);
        }
      }
    } },
    { on: 'roof', every: 17, odds: 0.72, room: 40, reach: 8, paint: (pen, x, row, dice) => { // pingos de lava endurecidos no teto
      const length = 4 + dice.randomInt(8) + (dice.chance(0.2) ? 12 : 0), wide = 1.4 + dice.random() * 1.6;
      for (let k = 0; k < length; k++) {
        const half = wide * (1 - k / length) ** 0.7;
        for (let i = -Math.floor(half); i <= half; i++) pen.put(x + i, row + k, i > half * 0.3 ? COLOR.extra10 : COLOR.soilDeep);
      }
      if (length > 12) { pen.put(x, row + length, COLOR.glow); pen.put(x, row + length - 1, COLOR.glowCore); }
    } },
    { on: 'back', every: 96, odds: 0.55, room: 60, reach: 40, paint: (pen, x, row, dice) => { // fenda acesa na parede do fundo
      for (const side of [-1, 1]) for (let k = 0, i = x, j = row; k < 9 + dice.randomInt(22); k++) {
        i += side * (0.6 + dice.random() * 0.8); j += dice.jitter(2.6);
        pen.put(i, j - 1, COLOR.extra10); pen.put(i, j + 1, COLOR.extra10);
        pen.put(i, j, k < 6 ? COLOR.glowCore : COLOR.glow);
      }
    } },
  ];

  // --- Plataformas ---------------------------------------------------------------------------------------------------------
  // Topo de coluna: as tampas de um feixe. O resto do feixe, até o chão, é um enfeite à parte (veja PILARES)
  const bundleOf = (width) => splitColumns(createRng(width * 7 + 3), width, 10, 16);
  const ledges = {
    'vulcao-coluna': (brush, { width }) => {
      const random = createRng(width);
      for (const column of bundleOf(width)) paintColumn(brush.put, random, column, 0, 26, { cap: 3 });
    },
    'vulcao-saliencia': (brush, { width }) => {
      for (let x = 0; x < width; x++) {
        const thick = 5 + Math.round(7 * Math.sin((Math.PI * (x + 4)) / (width + 8)) + grain(x >> 2, width) * 3);
        for (let k = 0; k < thick; k++)
          brush.put(x, k, k < 2 ? COLOR.rockLight : k > thick - 3 ? COLOR.fireDark : (x * 3 + k * 5) % 17 < 2 ? COLOR.ink : COLOR.rock);
      }
    },
    'vulcao-crosta': (brush, { width, drop }) => {
      for (let x = 0; x < width; x++) {
        const y = Math.round((drop * x) / width), crack = grain(x >> 1, 5) > 0.72;
        for (let k = 0; k < 7; k++)
          brush.put(x, y + k, k < 2 ? COLOR.grassLight : k < 4 ? (crack ? COLOR.glow : COLOR.soilLight) : k < 6 ? COLOR.soil
            : crack ? COLOR.glowCore : COLOR.soilDark);
      }
    },
  };

  // Feixe de colunas do topo ao chão, com colunas mais baixas encostadas dos lados. O pé fica enterrado
  const SIDE = 20;
  const paintBundle = (width) => (brush) => {
    const random = createRng(width), side = splitColumns(brush.random, SIDE, 8, 12);
    side.forEach((column) => paintColumn(brush.put, brush.random, column, 26 + brush.randomInt(60), brush.height));
    side.forEach((column) => paintColumn(brush.put, brush.random, { ...column, left: SIDE + width + column.left }, 20 + brush.randomInt(70),
      brush.height));
    for (const column of bundleOf(width))
      paintColumn(brush.put, random, { ...column, left: SIDE + column.left }, 0, brush.height, { cap: 3 });
  };

  // Debaixo da lava nada cresce: no leito dela, a relva que cobre o chão dá lugar à escória
  const SCORCHED = new Map([[COLOR.grassLight, COLOR.soilLight], [COLOR.grass, COLOR.soil], [COLOR.grassDark, COLOR.soilDark]]);
  const relight = (color, { map, x, row }) => {
    if (!SCORCHED.has(color)) return color;
    const isInLava = map.pools.some((pool) => pool.kind === 'lava' && x >= pool.x - 1 && x <= pool.x + pool.width && -row < pool.level);
    return isInLava ? SCORCHED.get(color) : color;
  };

  return {
    soil: { width: 512, height: HOT + LOOP, loop: LOOP, seed: 1010, paint: paintScoria }, relight,
    stone: { width: 448, height: 340, loop: BASALT_LOOP, seed: 21, paint: paintBasalt },
    wall: { width: 256, height: 256, seed: 9, paint: paintGallery },
    edges: { floor: [COLOR.soilLight, COLOR.soilLight, COLOR.soil], roof: [COLOR.extra10, COLOR.soilDeep],
      side: [COLOR.soilLight, COLOR.soil] },
    edgesOf: { pedra: { floor: [COLOR.rockLight, COLOR.rockLight, COLOR.rock], roof: [COLOR.rockDark, COLOR.rock],
      side: [COLOR.rockLight, COLOR.rock] } },
    trims, ledges, paintBundle, paintColumn, splitColumns, SIDE,
  };
})();
