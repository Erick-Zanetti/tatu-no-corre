/* =====================================================================================================
   TINTA E PEDRA: as ferramentas de pintura desta fase
   O ruído da pedra, o contorno macio que vira figura, o traço de dedo com a borda falhada, o desgaste, e o caderno de grafismos: os
   bichos e os sinais pequenos que se repetem no paredão, no chão e nas frestas. São todos inventados para esta parede.
   ===================================================================================================== */

const TINTA_PINTURA = (() => {
  const { ceil, floor, hypot, max, min, PI, round, sin, cos } = Math;

  // --- Ruído ------------------------------------------------------------------------------------------------
  // Números sorteados uma vez só, numa grade de 64 x 64 que se repete
  const CELLS = (() => { const random = createRng(1212); return Float32Array.from({ length: 4096 }, () => random()); })();
  const cell = (x, y) => CELLS[((y & 63) << 6) + (x & 63)];

  // Manchas macias, de 0 a 1, com "size" px de tamanho. Com "loop", casam na emenda de um desenho de loop * size px de largura.
  // É chamada para cada pixel do cenário, por isso as contas estão todas abertas aqui
  const cloud = (x, y, size, loop = 64) => {
    const u = x / size, v = y / size, i = floor(u), j = floor(v), s = u - i, t = v - j, a = s * s * (3 - 2 * s), b = t * t * (3 - 2 * t);
    const left = ((i % loop) + loop) % loop, right = left + 1 === loop ? 0 : left + 1, up = (j & 63) << 6, down = ((j + 1) & 63) << 6;
    const top = CELLS[up + left], low = CELLS[down + left], over = top + (CELLS[up + right] - top) * a;
    return over + (low + (CELLS[down + right] - low) * a - over) * b;
  };

  // --- Figuras ----------------------------------------------------------------------------------------------
  // Curva macia que passa por todos os pontos; um ponto repetido faz quina. Fechada, volta ao começo
  const curve = (points, closed = true, detail = 7) => {
    const count = points.length, at = (i) => (closed ? points[wrap(i, count)] : points[clamp(i, 0, count - 1)]), list = [];
    for (let i = 0; i < (closed ? count : count - 1); i++) {
      const a = at(i - 1), b = at(i), c = at(i + 1), d = at(i + 2);
      for (let k = 0; k < detail; k++) {
        const t = k / detail;
        list.push([0, 1].map((n) => 0.5 * (
          2 * b[n] + (c[n] - a[n]) * t + (2 * a[n] - 5 * b[n] + 4 * c[n] - d[n]) * t * t + (3 * b[n] - a[n] - 3 * c[n] + d[n]) * t ** 3
        )));
      }
    }
    return closed ? list : [...list, points.at(-1)];
  };

  // Pinta o lado de dentro de um contorno fechado. "paint" é uma cor, ou (x, y) > cor (0 deixa sem pintar)
  const fill = (put, outline, paint) => {
    const rows = outline.map(([, y]) => y), count = outline.length;
    for (let y = ceil(min(...rows)); y <= max(...rows); y++) {
      const cuts = [];
      for (let i = 0; i < count; i++) {
        const [x0, y0] = outline[i], [x1, y1] = outline[(i + 1) % count];
        if ((y0 <= y) !== (y1 <= y)) cuts.push(x0 + ((y - y0) / (y1 - y0)) * (x1 - x0));
      }
      cuts.sort((a, b) => a - b);
      for (let i = 0; i + 1 < cuts.length; i += 2) for (let x = round(cuts[i]); x <= cuts[i + 1]; x++) {
        const color = typeof paint === 'function' ? paint(x, y) : paint;
        if (color) put(x, y, color);
      }
    }
  };

  // Traço de dedo por vários pontos. "wide" é a grossura, ou (de 0 a 1 ao longo dele) > grossura
  const stroke = (put, points, wide, paint) => {
    const lengths = points.slice(1).map(([x, y], i) => hypot(x - points[i][0], y - points[i][1]));
    const total = max(1, lengths.reduce((sum, long) => sum + long, 0));
    let far = 0;
    lengths.forEach((long, i) => {
      const [x0, y0] = points[i], [x1, y1] = points[i + 1];
      for (let k = 0; k <= long; k += 0.7) {
        const share = (far + k) / total, reach = (typeof wide === 'function' ? wide(share) : wide) / 2;
        const x = lerp(x0, x1, k / max(1, long)), y = lerp(y0, y1, k / max(1, long)), edge = ceil(reach - 0.5);
        for (let b = -edge; b <= edge; b++) for (let a = -edge; a <= edge; a++) {
          if (a * a + b * b > reach * reach + 0.3) continue;
          const px = round(x + a), py = round(y + b), color = typeof paint === 'function' ? paint(px, py, share) : paint;
          if (color) put(px, py, color);
        }
      }
      far += long;
    });
  };

  // Pontos com a mesma distância um do outro ao longo de uma linha macia
  const along = (points, gap) => {
    const line = curve(points, false, 12), list = [];
    let left = 0;
    line.slice(1).forEach(([x, y], i) => {
      const [px, py] = line[i], long = hypot(x - px, y - py);
      for (; left < long; left += gap) list.push([lerp(px, x, left / long), lerp(py, y, left / long)]);
      left -= long;
    });
    return list;
  };

  // --- Tinta --------------------------------------------------------------------------------------------------

  // Tinta passada com o dedo: o tom do meio, com riscos secos mais claros e empastados mais escuros. "lean" inclina os riscos
  const wash = ([light, middle, dark], { lean = 0, long = 14, seed = 0 } = {}) => (x, y) => {
    const dry = cloud(x + y * lean + seed * 31, (y - x * lean * 0.4) * 3.2 + seed * 17, long) * 0.72 + cell(x + seed, y) * 0.28;
    return dry > 0.69 ? light : dry < 0.29 ? dark : middle;
  };

  // Tinta gasta: de cada 1, "amount" já caiu, em manchas. Serve para pintar direto na pedra
  const worn = (color, amount, seed = 0) => (x, y) => (
    cloud(x + seed * 13, y + seed * 7, 7) * 0.62 + cell(x + seed, y) * 0.38 > amount ? color : 0
  );

  // Fura um desenho pronto do mesmo jeito. A cor "spare" não se gasta
  const weather = (raster, amount, seed = 0, spare = 0) => {
    const aged = new Raster(raster.width, raster.height);
    for (let y = 0; y < raster.height; y++) for (let x = 0; x < raster.width; x++) {
      const color = raster.get(x, y);
      if (color && (color === spare || worn(color, amount, seed)(x, y))) aged.set(x, y, color);
    }
    return aged;
  };

  // Cerca de contorno tudo o que está pintado
  const outlined = (raster, color) => {
    const inked = new Raster(raster.width, raster.height);
    for (let y = 0; y < raster.height; y++) for (let x = 0; x < raster.width; x++) {
      inked.set(x, y, raster.get(x, y) || (CROSS.some(([dx, dy]) => raster.get(x + dx, y + dy)) ? color : 0));
    }
    return inked;
  };

  // Desenho de uma figura viva: pinta, gasta e contorna. Com "ink" nulo, fica sem contorno (cenário)
  const figure = (width, height, paint, { seed = 1, wear = 0.12, ink = 'ink' } = {}) => () => {
    const aged = weather(drawing(width, height, paint, seed)(), wear, seed);
    return ink ? outlined(aged, COLOR[ink]) : aged;
  };

  // --- Caderno de grafismos -----------------------------------------------------------------------------------
  // Cada um tem a origem no meio dos pés (ou no centro, nos sinais), olha para a direita e cresce para cima em y negativo.
  // "body": contornos cheios; "lines": traços [pontos, grossura]; "dots": [x, y, raio]
  const ring = (radius, turns = 1) => Array.from({ length: 12 * turns + 1 }, (_, i) => { // com mais de uma volta, vira espiral
    const angle = (i * PI) / 6, reach = turns > 1 ? (radius * (i + 2)) / (12 * turns + 2) : radius;
    return [cos(angle) * reach, sin(angle) * reach];
  });
  const FINGERS = [
    [[-5, -3], [-10, -9], [-13, -14]], [[-3, -5], [-6, -13], [-7, -20]], [[0, -6], [0, -14], [0, -22]], [[4, -5], [6, -12], [8, -19]],
    [[5, 2], [11, -2], [15, -7]],
  ];
  // Mão aberta, com a origem no meio da palma. "missing" é o dedo que falta: dele só fica o toco
  const hand = (missing = -1) => ({
    body: [[[-6, -5], [0, -7], [6, -5], [7, 2], [5, 8], [4, 15], [-4, 15], [-5, 8], [-7, 2]]],
    lines: FINGERS.map((points, i) => (
      [i === missing ? [points[0], points[0].map((from, n) => lerp(from, points[1][n], 0.25))] : points, i === 4 ? 4.2 : 3.4]
    )),
  });
  const GLYPHS_PINTADOS = {
    veado: {
      body: [[[-24, -25], [-10, -30], [8, -29], [18, -34], [24, -44], [29, -49], [38, -46], [37, -42], [30, -40], [27, -30], [18, -20],
        [2, -19], [-12, -18], [-23, -19]]],
      lines: [
        [[[-20, -22], [-25, -11], [-23, 0]], 3], [[[-15, -20], [-13, -10], [-15, 0]], 3], [[[13, -21], [18, -11], [15, 0]], 3],
        [[[19, -23], [26, -13], [26, -2]], 3],
        [[[29, -48], [27, -56], [20, -63]], 2], [[[27, -56], [31, -62], [30, -67]], 2], [[[24, -59], [22, -66]], 1.6],
        [[[-24, -25], [-29, -29]], 2.4],
      ],
    },
    ema: {
      body: [[[-22, -30], [-12, -38], [2, -40], [14, -34], [17, -26], [8, -20], [-6, -19], [-18, -22], [-28, -20]]],
      lines: [
        [[[13, -32], [19, -42], [18, -54], [23, -61]], 3], [[[22, -61], [30, -58]], 3],
        [[[-2, -21], [-8, -12], [-3, -9], [-8, 0], [-3, 0]], 2.2],
        [[[4, -21], [10, -13], [7, -9], [13, -1], [18, -1]], 2.2],
      ],
    },
    tatu: {
      body: [[[-19, -7], [-17, -16], [-6, -22], [7, -20], [15, -13], [18, -7]]],
      lines: [
        [[[15, -11], [22, -9], [27, -4]], 5], [[[18, -14], [20, -20]], 2.4], [[[-18, -7], [-27, -5], [-33, -1]], 2.4],
        [[[-11, -7], [-12, 0]], 3], [[[-5, -7], [-4, 0]], 3],
        [[[7, -7], [8, 0]], 3], [[[13, -7], [14, 0]], 3],
      ],
    },
    calango: {
      body: [[[-10, -4], [2, -5], [12, -4], [20, 0], [12, 4], [2, 5], [-10, 4]]],
      lines: [
        [[[-9, 0], [-20, 2], [-30, -3], [-40, 1]], 3], [[[8, -4], [12, -11], [18, -12]], 2.2], [[[8, 4], [13, 11], [19, 11]], 2.2],
        [[[-7, -4], [-12, -11], [-7, -14]], 2.2],
        [[[-7, 4], [-11, 11], [-6, 14]], 2.2],
      ],
    },
    peixe: {
      body: [[[-14, 0], [-6, -7], [6, -8], [16, -2], [16, 2], [6, 8], [-6, 7]], [[-12, 0], [-22, -8], [-20, 0], [-22, 8]]],
      lines: [],
    },
    passaro: {
      body: [[[-9, 0], [-1, -4], [9, -3], [13, 0], [6, 3], [-3, 3]]],
      lines: [[[[-1, -2], [-6, -12], [-13, -16]], 3], [[[2, -2], [4, -12], [11, -17]], 3], [[[-9, 0], [-16, 3]], 3],
        [[[12, -1], [18, -2]], 1.6]],
    },
    cobra: { body: [], lines: [[[[-34, 2], [-26, -6], [-16, 6], [-6, -6], [4, 6], [14, -6], [24, 4], [32, -2]], 3.4],
      [[[32, -2], [38, -4]], 4.6]] },
    mandacaru: {
      body: [],
      lines: [[[[0, 0], [0, -40]], 6], [[[0, -12], [-13, -14], [-14, -30]], 5], [[[0, -18], [12, -20], [13, -36]], 5]],
      dots: [[-14, -33, 2], [13, -39, 2], [0, -43, 2]],
    },
    arvore: {
      body: [],
      lines: [
        [[[0, 0], [-1, -14], [1, -26]], 5], [[[0, -14], [-13, -25], [-15, -36]], 3], [[[1, -24], [-6, -36], [-5, -46]], 3],
        [[[1, -22], [12, -31], [16, -42]], 3], [[[8, -29], [20, -29], [27, -35]], 2.4],
        [[[-10, -23], [-22, -25], [-27, -32]], 2.4],
      ],
      dots: [[-15, -39, 3], [-5, -49, 3], [16, -45, 3], [28, -38, 3], [-28, -35, 3], [5, -41, 2], [-21, -31, 2], [22, -35, 2],
        [-10, -43, 2]],
    },
    palmeira: {
      body: [],
      lines: [
        [[[-2, 0], [1, -24], [0, -44]], 3.6], ...[-1.35, -0.85, -0.35, 0.35, 0.85, 1.35].map((lean) => (
          [[[0, -44], [sin(lean) * 13, -45 - cos(lean) * 13], [sin(lean) * 23, -41 - cos(lean) * 15]], 2.6]
        )),
      ],
      dots: [[-3, -41, 1.6], [3, -41, 1.6]],
    },
    sol: {
      body: [], dots: [[0, 0, 3]],
      lines: [[ring(9), 3], ...Array.from({ length: 12 }, (_, i) =>
        [[[cos((i * PI) / 6) * 14, sin((i * PI) / 6) * 14], [cos((i * PI) / 6) * 21, sin((i * PI) / 6) * 21]], 2.6])],
    },
    espiral: { body: [], lines: [[ring(19, 2.5), 2.6]] },
    rodas: { body: [], lines: [[ring(16), 2.6], [ring(9.5), 2.6]], dots: [[0, 0, 3]] },
    pente: { body: [], lines: [[[[-16, -14], [16, -14]], 3], ...[-15, -9, -3, 3, 9, 15].map((x) => [[[x, -14], [x, 0]], 2.4])] },
    escada: { body: [], lines: [[[[-6, 0], [-5, -34]], 2.6], [[[6, 0], [7, -34]], 2.6],
      ...[-6, -13, -20, -27].map((y) => [[[-6, y], [6, y]], 2.4])] },
    zigue: { body: [], lines: [[[[-24, 4], [-18, -6], [-12, 4], [-6, -6], [0, 4], [6, -6], [12, 4], [18, -6], [24, 4]], 2.8]] },
    pegadas: { body: [], lines: [], dots: [0, 1, 2, 3].flatMap((i) =>
      [[i * 16 - 24, (i % 2) * 7, 2.4], [i * 16 - 20, (i % 2) * 7 - 4, 1.2], [i * 16 - 18, (i % 2) * 7, 1.2],
        [i * 16 - 20, (i % 2) * 7 + 4, 1.2]]) },
    mao: hand(), maoSemDedo: hand(3),
  };

  // Os que sabem correr: em que traço começam as pernas, e como elas ficam nas duas passadas. O corpo é o mesmo de quando estão parados
  const STRIDES_PINTADOS = {
    veado: [0, [
      [[[-20, -22], [-32, -15], [-40, -6]], [[-15, -20], [-24, -11], [-34, -1]], [[13, -21], [25, -14], [36, -7]],
        [[19, -23], [32, -17], [43, -13]]],
      [[[-20, -22], [-12, -13], [-3, -8]], [[-15, -20], [-8, -10], [2, -3]], [[13, -21], [8, -11], [0, -6]],
        [[19, -23], [17, -12], [8, -2]]],
    ]],
    ema: [2, [
      [[[-2, -21], [-12, -14], [-22, -4], [-28, -6]], [[4, -21], [15, -15], [22, -4], [28, -4]]],
      [[[-2, -21], [5, -12], [-4, -4], [-9, -6]], [[4, -21], [0, -11], [8, 0], [14, 0]]],
    ]],
    tatu: [3, [
      [[[-11, -7], [-18, -1]], [[-5, -7], [-10, 0]], [[7, -7], [13, 0]], [[13, -7], [21, -2]]],
      [[[-11, -7], [-6, 0]], [[-5, -7], [1, -1]], [[7, -7], [3, 0]], [[13, -7], [9, -1]]],
    ]],
  };
  Object.entries(STRIDES_PINTADOS).forEach(([name, [first, strides]]) => strides.forEach((legs, i) => {
    const { lines, ...still } = GLYPHS_PINTADOS[name];
    GLYPHS_PINTADOS[`${name}Corre${i + 1}`] = {
      ...still, lines: lines.map((line, n) => (legs[n - first] ? [legs[n - first], line[1]] : line)),
    };
  }));

  // Pinta um grafismo. "paint" é uma cor ou (x, y) > cor; "size" escala o desenho e "flip" o vira para a esquerda
  const glyph = (put, name, { x, y, size = 1, flip = false, lean = 0, paint }) => {
    const { body, lines, dots = [] } = GLYPHS_PINTADOS[name], way = flip ? -1 : 1, c = cos(lean), s = sin(lean);
    const place = ([a, b]) => [x + (a * way * c - b * s) * size, y + (a * way * s + b * c) * size];
    body.forEach((outline) => fill(put, curve(outline).map(place), paint));
    lines.forEach(([points, wide]) => stroke(put, curve(points, false).map(place), max(1, wide * size), paint));
    dots.forEach(([a, b, radius]) => { const spot = place([a, b]); stroke(put, [spot, spot], max(1.4, radius * 2 * size), paint); });
  };

  // Mão em negativo: a tinta soprada em volta da mão encostada na pedra. "missing" é o dedo que falta (-1, nenhum)
  const stencil = (put, { x, y, size = 1, lean = 0, missing = -1, reach = 25, paint, seed = 1 }) => {
    const covered = new Set(), key = (px, py) => px * 4096 + py;
    glyph((px, py) => covered.add(key(round(px), round(py))), missing < 0 ? 'mao' : 'maoSemDedo', { x, y, size, lean, paint: 1 });
    const spread = round(reach * size), centerY = y - 3 * size;
    for (let py = round(centerY) - spread; py <= centerY + spread; py++) for (let px = round(x) - spread; px <= x + spread; px++) {
      const far = hypot(px - x, py - centerY) / spread + (cloud(px + seed * 9, py + seed * 5, 6) - 0.5) * 0.5;
      if (covered.has(key(px, py)) || cell(px * 3 + seed, py * 5) < (far - 0.62) * 2.6) continue;
      const color = typeof paint === 'function' ? paint(px, py) : paint;
      if (color) put(px, py, color);
    }
  };

  return { cell, cloud, curve, fill, stroke, along, wash, worn, weather, outlined, figure, glyph, stencil,
    names: Object.keys(GLYPHS_PINTADOS) };
})();
