/* =====================================================================================================
   REFÚGIO, PINCÉIS: as serras molhadas, a mata, o prado e a terra do vale onde chove
   Tons vão sempre da luz para a sombra. A luz entra pelo alto, à direita.
   ===================================================================================================== */

const PINCEIS_REFUGIO = (() => {
  const { createPile, scatter, paintLeaves, paintFern, paintPalmTree } = PINCEIS_MATA;
  const { round, floor, sin, cos, min, max, abs, PI } = Math;

  // Manchas macias, de 0 a 1, para cobrir uma imagem inteira: a grade é sorteada uma vez, e o canto da mancha em que se está fica à mão
  const createClouds = (cellX, cellY, seed) => {
    const knots = new Map();
    const knotAt = (i, j) => {
      const key = `${i},${j}`;
      if (!knots.has(key)) knots.set(key, grain(i + seed * 57, j));
      return knots.get(key);
    };
    let left = NaN, top = NaN, corners = [];
    return (x, y) => {
      const i = floor(x / cellX), j = floor(y / cellY), across = x / cellX - i, down = y / cellY - j;
      if (i !== left || j !== top) {
        corners = [knotAt(i, j), knotAt(i + 1, j), knotAt(i, j + 1), knotAt(i + 1, j + 1)];
        left = i; top = j;
      }
      const [a, b, c, d] = corners, ease = across * across * (3 - 2 * across), above = a + (b - a) * ease, below = c + (d - c) * ease;
      return above + (below - above) * down * down * (3 - 2 * down);
    };
  };

  // --- Ao longe: o vulcão, que ficou para trás, e os chapadões ------------------------------------------------

  // O cone tem o eixo na coluna 214; a boca fica 172 px acima do chão e a fumaça sai dali (veja AR_REFUGIO)
  const VOLCANO = deepFreeze({ x: 214, top: 174, foot: 82, mouth: 19, half: 176 });

  const coneAt = (across) => {
    const { top, foot, mouth, half } = VOLCANO, far = (abs(across) - mouth) / (half - mouth);
    if (far > 1) return -Infinity;
    return far < 0 ? top - 7 + 3 * abs(across) / mouth : foot + (top - foot) * (1 - far) ** 1.75;
  };

  const paintVolcano = (brush) => {
    const { x, foot, mouth } = VOLCANO, tones = [COLOR.farLight, COLOR.far, COLOR.farDark], scree = createClouds(7, 5, 4);
    for (let i = -VOLCANO.half; i <= VOLCANO.half; i++) {
      const crest = coneAt(i) + (abs(i) > mouth ? sin(i * 0.31) * 0.8 + sin(i * 0.13) * 1.1 : 0);
      for (let up = floor(crest); up > foot - 22; up--) {
        const reach = max(6, abs(i) + (crest - up) * 0.55), turn = i / reach; // as grotas descem da boca, em leque
        const furrow = sin(turn * 9 + 1.3) * 0.34 + sin(turn * 23 + up * 0.03) * 0.24 + (scree(i, up) - 0.5) * 0.7;
        const level = 1.25 - turn * 1.1 + furrow + max(0, foot + 6 - up) * -0.05;
        brush.put(x + i, brush.rowAt(up), ramp(x + i, brush.rowAt(up), level, tones, 0.5));
      }
    }
    // a boca, ainda morna
    for (let i = -mouth + 1; i < mouth; i++) {
      const rim = coneAt(i);
      brush.put(x + i, brush.rowAt(rim), COLOR.farDark);
      if (abs(i) < mouth - 3) {
        brush.put(x + i, brush.rowAt(rim - 1), COLOR.smokeGlow); brush.put(x + i, brush.rowAt(rim - 2), COLOR.farDark);
      }
    }
    for (const [across, long] of [[-6, 13], [4, 21], [11, 11]]) for (let k = 0; k < long; k += 1) {
      if (k % 4 < 2) brush.put(x + across + across * k * 0.03 + sin(k * 0.6), brush.rowAt(coneAt(across) - 3 - k), COLOR.smokeGlow);
    }
  };

  // Chapadão: topo reto, um degrau na encosta e grotas que descem do alto, uma mais funda que a outra. Tudo quase da mesma cor: está longe
  const MESAS = deepFreeze([
    // [esquerda, direita, altura do topo, recuo da encosta, cachoeira]
    [486, 706, 118, 40, 566], [672, 800, 106, 30, null], [764, 1010, 132, 52, 918], [968, 1110, 112, 34, null], [1110, 1250, 121, 38, 1168],
  ]);
  const paintMesa = (brush, [left, right, top, slope, fall]) => {
    const tones = [COLOR.haze, COLOR.farLight, COLOR.far, COLOR.farDark], gullies = [];
    for (let x = left + 6; x < right; x += 9 + brush.randomInt(17)) gullies.push({
      x, deep: 0.5 + brush.random() * 0.7, wide: 3 + brush.random() * 4, lean: brush.jitter(0.5)
    });
    for (let i = left; i <= right; i++) {
      const edge = min(i - left, right - i) / slope;
      const climb = edge >= 1 ? 1 : edge < 0.55 ? edge * 1.15 : 0.63 + (edge - 0.55) * 0.82;
      const crest = 76 + (top - 76) * climb + sin(i * 0.21) * 0.6, far = (i - left) / (right - left);
      for (let up = floor(crest); up > 62; up--) {
        const under = crest - up, ledge = under > 9 && under < 11 ? 0.35 : 0;
        const cut = gullies.reduce((sum, { x, deep, wide, lean }) => (
          sum + deep * max(0, 1 - abs(i - x - lean * under) / (wide * (0.5 + under / 26)))
        ), 0) * min(1, under / 9);
        const level = under < 1.5 ? 0.6 : 1.15 + (0.5 - far) * 0.7 + cut * 0.8 + ledge - max(0, 92 - up) * 0.05;
        brush.put(i, brush.rowAt(up), ramp(i, brush.rowAt(up), clamp(level, 0, 3), tones, 0.5));
      }
    }
    if (fall) for (let up = top - 1; up > 78; up--) { // um fio de água, que some na névoa
      if (up > 96 || up % 2) brush.put(fall + (up % 13 < 6 ? 0 : 1), brush.rowAt(up), COLOR.waterfall);
      if (up < 92 && up % 3 === 0) brush.put(fall - 1 + (up % 4), brush.rowAt(up), COLOR.haze);
    }
  };

  const paintLonjura = (brush) => {
    const { width, height } = brush, back = waves(width, [2, 7, 0.36], [5, 4, 0.1], [11, 1.6, 0.7]);
    for (let x = 0; x < width; x++) for (let y = brush.rowAt(100 + back[x]); y < height; y++) {
      brush.put(x, y, ramp(x, y, (y - brush.rowAt(100 + back[x])) / 20, [COLOR.farLight, COLOR.haze], 0.8));
    }
    [...MESAS].sort((a, b) => b[2] - a[2]).forEach((mesa) => paintMesa(brush, mesa));
    paintVolcano(brush);
    // a névoa da manhã no pé de tudo
    const mist = waves(width, [3, 4, 0.2], [7, 3, 0.6], [13, 1.4]);
    for (let x = 0; x < width; x++) for (let y = brush.rowAt(94 + mist[x]); y < height; y++) {
      const thick = (y - brush.rowAt(94 + mist[x])) / 20;
      if (thick * 16 > BAYER[(y & 3) * 4 + (x & 3)]) brush.put(x, y, COLOR.haze);
    }
  };

  // --- As serras de mata molhada, com névoa entre uma e outra -------------------------------------------------------

  // Morro coberto de copas: tufos em fileiras que seguem o dorso, e que clareiam no pé, onde a névoa se deita
  const paintWoodedHill = (brush, pile, [center, half, crest, foot], tones, size) => {
    const heightAt = (across) => foot + (crest - foot) * cos(min(1, abs(across)) * PI * 0.5) ** 1.25;
    for (let row = 0, up = crest; up > foot - 12; row++, up -= size * 0.82) {
      for (let x = center - half; x <= center + half; x += size * (0.95 + brush.random() * 0.7)) {
        const across = (x - center) / half, lid = heightAt(across);
        if (up > lid + size * 0.3) continue;
        const depth = (lid - up) / 40, shade = across * -0.22 + depth * 0.4;
        const y = brush.rowAt(min(up, lid) + brush.jitter(size * 0.7)), wide = size * (0.8 + brush.random() * 0.5);
        pile.puff(x, y, wide, size * (0.62 + brush.random() * 0.3), tones, { dim: shade });
      }
    }
  };

  const layMist = (brush, from, thick, color, sway) => {
    for (let x = 0; x < brush.width; x++) for (let y = brush.rowAt(from + sway[x]); y < brush.height; y++) {
      if (((y - brush.rowAt(from + sway[x])) / thick) * 16 > BAYER[(y & 3) * 4 + (x & 3)]) brush.put(x, y, color);
    }
  };

  const paintSerras = (brush) => {
    const { width } = brush, far = createPile(brush), near = createPile(brush);
    for (const hill of [[90, 190, 116, 66], [420, 210, 128, 66], [760, 170, 112, 66], [1010, 200, 122, 66]]) {
      paintWoodedHill(brush, far, hill, [COLOR.haze, COLOR.mist, COLOR.hillLight], 5);
    }
    far.flush();
    layMist(brush, 88, 26, COLOR.haze, waves(width, [3, 5], [8, 2, 0.4]));
    for (const hill of [[230, 170, 98, 50], [590, 200, 106, 50], [900, 150, 92, 50], [1090, 130, 100, 50], [-20, 120, 94, 50]]) {
      paintWoodedHill(brush, near, hill, [COLOR.mist, COLOR.hillLight, COLOR.hill], 6);
    }
    near.flush();
    layMist(brush, 66, 24, COLOR.mist, waves(width, [4, 4, 0.3], [9, 2]));
  };

  // --- As colinas: pasto molhado, capões de mata, buritis e um riacho --------------------------------------------------

  // Dorso liso de capim: claro do lado do sol, com as marcas da chuva descendo a encosta
  const paintDown = (brush, [center, half, crest, foot], tones) => {
    const folds = createClouds(17, 11, center);
    for (let i = -half; i <= half; i++) {
      const across = i / half, lid = foot + (crest - foot) * (1 - across * across) ** 1.15;
      for (let up = floor(lid); up > -12; up--) {
        const y = brush.rowAt(up), under = lid - up, fold = (folds(i + under * across * 1.6, under) - 0.5) * 0.9;
        const level = under < 1.5 ? 0 : 0.55 - across * 0.75 + under / 46 + fold;
        brush.put(center + i, y, ramp(center + i, y, level, tones, 0.55));
      }
    }
    for (let n = 0; n < half * 0.5; n++) { // tufos de capim, da cor da encosta um tom acima
      const i = brush.jitter(half * 1.7), across = i / half, lid = foot + (crest - foot) * max(0, 1 - across * across) ** 1.15;
      const up = lid - 4 - brush.random() ** 1.4 * (lid - foot + 26), x = center + i;
      brush.put(x, brush.rowAt(up), tones[0]); brush.put(x + 1, brush.rowAt(up + 1), tones[0]); brush.put(x + 1, brush.rowAt(up), tones[1]);
      brush.put(x - 1, brush.rowAt(up - 1), tones[2]);
    }
  };

  // Capão: um punhado de copas redondas num pé só, com a sombra deitada para a esquerda
  const paintGrove = (brush, x, up, count, size, tones) => {
    const pile = createPile(brush), y = brush.rowAt(up);
    brush.oval(x - size * 0.4, y + 1, count * size * 0.62 + size, size * 0.42, tones.at(-1));
    for (let i = 0; i < count; i++) {
      const across = x + (i - (count - 1) / 2) * size * 1.15 + brush.jitter(size * 0.5), tall = size * (1.1 + brush.random() * 0.8);
      brush.limb([[across, y], [across, y - tall * 0.5]], 2, 1, COLOR.logDark, COLOR.logDark);
      for (const [dx, dy] of scatter(brush, 9)) {
        pile.puff(across + dx * size * 0.62, y - tall + dy * size * 0.6, size * 0.46, size * 0.36, tones, { dim: dy * 0.16 - dx * 0.1 });
      }
    }
    pile.flush();
  };

  const paintColinas = (brush) => {
    const { width, height } = brush;
    const pale = [COLOR.mist, COLOR.hillLight, COLOR.hill], green = [COLOR.hillLight, COLOR.hill, COLOR.hillDark];
    for (const hill of [[150, 260, 78, 26], [620, 250, 86, 26], [1010, 240, 80, 26]]) paintDown(brush, hill, pale);
    for (const [x, up, count, size] of [[96, 72, 4, 9], [212, 73, 3, 8], [560, 80, 5, 9], [690, 78, 3, 10], [1000, 74, 4, 9]]) {
      paintGrove(brush, x, up, count, size, green);
    }
    for (const hill of [[-30, 250, 58, 8], [390, 260, 64, 8], [830, 280, 60, 8]]) paintDown(brush, hill, green);
    // o riacho que desce entre as colinas
    for (let k = 0; k < 74; k++) {
      const x = 604 + sin(k * 0.13) * 5 + k * 0.32, wide = 1 + k * 0.075, y = brush.rowAt(60 - k * 0.72);
      for (let i = 0; i < wide; i++) {
        brush.put(x + i, y, (k + i) % 6 === 0 ? COLOR.white : i > wide - 1.5 ? COLOR.poolLight : COLOR.poolShine);
      }
    }
    for (const [x, up, count, size] of [[60, 48, 5, 12], [300, 58, 4, 11], [460, 60, 6, 12], [742, 53, 4, 12], [905, 56, 5, 13]]) {
      paintGrove(brush, x, up, count, size, [COLOR.treeLight, COLOR.hill, COLOR.hillDark]);
    }
    for (const [x, up, trunk, size] of [
      [354, 62, 26, 'palmM'], [368, 61, 20, 'palmS'], [650, 44, 24, 'palmM'], [666, 42, 30, 'palmM'],
      [1040, 62, 24, 'palmS'], [1054, 60, 29, 'palmM'], [12, 54, 24, 'palmS'],
    ]) {
      paintPalm(brush, size, x, brush.rowAt(up), trunk, [COLOR.treeLight, COLOR.tree, COLOR.treeDark, COLOR.hillDark]);
    }
    layMist(brush, 18, 30, COLOR.hill, waves(width, [3, 4, 0.3], [7, 3]));
    for (let x = 0; x < width; x++) for (let y = brush.rowAt(-12); y < height; y++) brush.put(x, y, COLOR.hill);
  };

  // --- O bosque: copas de verdes diferentes, ipês floridos e troncos na sombra ---------------------------------------------

  const CROWNS = deepFreeze({
    verde: ['treeLight', 'tree', 'treeDark'], claro: ['fieldLight', 'treeLight', 'tree'], escuro: ['tree', 'treeDark', 'fieldDark'],
    embauba: ['mist', 'hillLight', 'tree'], ouro: ['ipeLight', 'ipe', 'ipeDark'], rosa: ['extra1', 'extra2', 'extra3'],
  });

  // Árvore do bosque: tronco fino, copa em bolas sobrepostas, do alto para baixo
  const paintBoscage = (brush, pile, x, foot, tall, size, tones) => {
    const trunk = [[x, foot + 6], [x + brush.jitter(4), foot - tall * 0.7]];
    brush.limb(trunk, max(2, size * 0.16), max(1, size * 0.09), COLOR.log, COLOR.logDark);
    for (const [across, down] of scatter(brush, 17)) {
      const wide = size * (0.3 + brush.random() * 0.14), high = size * (0.22 + brush.random() * 0.1);
      pile.puff(x + across * size, foot - tall + down * size * 0.66, wide, high, tones, { dim: down * 0.2 - across * 0.12 });
    }
  };

  const paintBosque = (brush) => {
    const { width, height } = brush, at = (up) => brush.rowAt(up);
    const back = createPile(brush), front = createPile(brush), low = createPile(brush);
    const kinds = ['verde', 'claro', 'escuro', 'verde', 'embauba', 'escuro', 'verde', 'ouro', 'verde', 'claro', 'rosa'];
    const pick = (name) => CROWNS[name].map((tone) => COLOR[tone]);
    for (let x = 0; x < width; x += 15 + brush.randomInt(13)) {
      paintBoscage(brush, back, x, at(24), 32 + brush.randomInt(24), 15 + brush.randomInt(9), pick('escuro'));
    }
    back.flush();
    for (let x = 12, n = 0; x < width; x += 26 + brush.randomInt(34), n++) {
      const kind = kinds[n % kinds.length], tall = 30 + brush.randomInt(26);
      paintBoscage(brush, front, x, at(16), tall, 17 + brush.randomInt(10), pick(kind));
    }
    front.flush();
    for (let x = 40; x < width; x += 150 + brush.randomInt(150)) {
      const tall = 54 + brush.randomInt(22);
      paintPalmTree(brush, x, at(12), tall, 26, pick('verde'), [COLOR.log, COLOR.logDark], { lean: brush.jitter(16), thick: 2 });
    }
    for (let x = 0; x < width; x += 8 + brush.randomInt(9)) { // o mato baixo, no pé das árvores
      const y = at(12 + brush.randomInt(9)), wide = 8 + brush.randomInt(8), high = 5 + brush.randomInt(5);
      low.puff(x, y, wide, high, pick(brush.chance(0.3) ? 'claro' : 'verde'));
    }
    low.flush();
    const lawn = waves(width, [3, 3, 0.2], [8, 2, 0.5]), shades = createClouds(15, 5, 9);
    for (let x = 0; x < width; x++) for (let y = round(at(13 + lawn[x])); y < height; y++) {
      const level = (y - at(13 + lawn[x])) / 34 + (shades(x, y) - 0.5) * 0.8;
      brush.put(x, y, ramp(x, y, level, [COLOR.treeLight, COLOR.tree, COLOR.treeDark, COLOR.fieldDark], 0.5));
    }
  };

  // --- O prado de perto: capim alto molhado, samambaias, moitas e flor ---------------------------------------------------

  const paintBlades = (brush, x, y, tall, tones, count = 7) => {
    for (let i = 0; i < count; i++) {
      const side = (i / (count - 1)) * 2 - 1, long = tall * (1 - abs(side) * 0.4) * (0.7 + brush.random() * 0.5);
      for (let k = 0; k < long; k++) {
        const share = k / long;
        brush.put(x + side * (1.5 + share * share * tall * 0.6), y - k, tones[share > 0.7 ? 0 : share > 0.3 ? 1 : 2]);
      }
    }
  };

  const paintPrado = (brush) => {
    const { width, height } = brush, at = (up) => brush.rowAt(up), green = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark];
    const crest = waves(width, [2, 9, 0.1], [5, 5, 0.55], [11, 2.4, 0.2]), bushes = createPile(brush);
    const shades = createClouds(21, 7, 3), grass = [...green, COLOR.leafDark];
    const shady = [COLOR.field, COLOR.fieldDark, COLOR.leafDark], dark = [COLOR.fieldDark, COLOR.leafDark, COLOR.leafDark];
    for (let n = 0, x = 30; x < width; n++, x += 90 + brush.randomInt(120)) { // moitas atrás do dorso
      const size = 16 + brush.randomInt(13), foot = at(24 + crest[round(x) % width]);
      const tones = n % 4 === 2 ? [COLOR.fieldLight, COLOR.leaf, COLOR.leafDark] : [COLOR.treeLight, COLOR.tree, COLOR.treeDark];
      paintLeaves(brush, x, foot - size * 0.2, size, size * 0.72, tones, { length: 6, width: 3, pile: bushes });
    }
    bushes.flush();
    for (let x = 0; x < width; x++) for (let y = round(at(28 + crest[x])); y < height; y++) {
      const under = y - at(28 + crest[x]), fold = (shades(x, y) - 0.5) * 1.1;
      brush.put(x, y, ramp(x, y, under < 2 ? 0 : 0.35 + under / 52 + fold, grass, 0.55));
    }
    for (let row = 0; row < 7; row++) for (let x = brush.randomInt(14); x < width; x += 9 + brush.randomInt(17)) { // capim em fileiras
      const y = at(26 + crest[x % width] - row * 11) + brush.randomInt(8), tones = row < 2 ? green : row < 5 ? shady : dark;
      paintBlades(brush, x, y, 7 + row * 1.6 + brush.randomInt(6), tones, 5 + brush.randomInt(4));
    }
    for (let x = 60; x < width; x += 130 + brush.randomInt(160)) {
      paintFern(brush, x, at(12 + crest[x % width]), 20 + brush.randomInt(10), [COLOR.fieldLight, COLOR.leaf, COLOR.leafDark]);
    }
    const petals = [[COLOR.white, COLOR.ipe], [COLOR.extra1, COLOR.extra2], [COLOR.hatWoolLight, COLOR.white]];
    for (let x = 14; x < width; x += 34 + brush.randomInt(70)) { // florzinhas soltas, sempre: o vale é bonito mesmo quieto
      const [petal, core] = petals[brush.randomInt(3)], y = at(20 + crest[x % width]) + brush.randomInt(26);
      for (const [dx, dy] of CROSS) brush.put(x + dx, y + dy, petal);
      brush.put(x, y, core); brush.put(x, y + 2, COLOR.fieldDark); brush.put(x, y + 3, COLOR.fieldDark);
    }
  };

  return { VOLCANO, createClouds, paintLonjura, paintSerras, paintColinas, paintBosque, paintPrado, paintBlades, layMist };
})();
