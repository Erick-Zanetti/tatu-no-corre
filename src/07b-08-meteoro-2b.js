/* =====================================================================================================
   BIOMA DA NOITE DO METEORO: o estrago. O que o tombo deixou do lado de lá da cratera: árvores deitadas para longe dela, uma torre
   de cupim aberta ao meio, cacos do tamanho de um boi, fissuras que ainda ardem e o brasido no fundo das rachaduras
   ===================================================================================================== */

const METEORO_ESTRAGO = (() => {
  const { Math } = globalThis; // atalho para os laços que pintam ponto por ponto
  const { createCells, ramp, fingerAt, pointOn, crater } = METEORO_PAISAGEM;
  const COAL = [COLOR.charDark, COLOR.char, COLOR.charLight], CLAY = [COLOR.moundDark, COLOR.mound, COLOR.moundLight];
  const IRON = [COLOR.charDark, COLOR.extra13, COLOR.extra12, COLOR.extra11];
  const EMBER = [COLOR.fireDark, COLOR.fire, COLOR.fireLight];

  // Tora de grossura "from" a "to" pelos pontos dados, em qualquer direção. "colorAt" recebe o lado (de -1, embaixo, a 1, em cima) e o
  // quanto já se andou
  const paintTube = (brush, points, from, to, colorAt) => {
    let walked = 0;
    points.slice(1).forEach(([toX, toY], i) => {
      const [x, y] = points[i], length = Math.hypot(toX - x, toY - y), [stepX, stepY] = [(toX - x) / length, (toY - y) / length];
      for (let k = 0; k <= length; k += 0.5) {
        const half = lerp(from, to, (i + k / length) / (points.length - 1)) / 2;
        for (let side = -half; side <= half; side += 0.5) {
          const color = colorAt(side / half, walked + k);
          if (color) brush.put(x + stepX * k + stepY * side, y + stepY * k - stepX * side, color);
        }
      }
      walked += length;
    });
  };

  // --- Árvore deitada pelo vento da pancada: raiz no ar, para o lado da cratera, e tudo virado carvão ------------------------

  const paintFallen = ({ trunk, boughs, thick }, moment) => (brush) => {
    const dice = createDice(17), [[rootX, rootY]] = trunk;
    const charcoal = (side, along) => { // casca em quadradinhos, com a brasa acesa em uma ou outra junta
      const cell = Math.floor(along / 6), isJoint = Math.floor(along) % 6 === 0 || (side > -0.5 && side < -0.3);
      if (isJoint) return grain(cell, 5) > 0.6 && side < 0.3 ? EMBER[grain(cell, moment) > 0.5 ? 1 : 0] : COLOR.charDark;
      return side > 0.5 ? COLOR.charLight : side > -0.5 ? COLOR.char : COLOR.charDark;
    };
    for (let i = 0; i < 10; i++) { // o prato de raízes, arrancado e em pé
      const angle = 1.5 + (i / 9) * 3.1, reach = 13 + dice.randomInt(13), bend = dice.jitter(0.8);
      const tip = [rootX + Math.cos(angle) * reach * 0.7, rootY - Math.sin(angle) * reach];
      paintTube(brush, [[rootX, rootY], tip, [tip[0] + Math.cos(angle + bend) * 7, tip[1] - Math.sin(angle + bend) * 7]], 5, 1, (side) => (
        side > 0.2 ? COLOR.log : COLOR.logDark
      ));
    }
    for (let i = 0; i < 26; i++) { // a terra que veio junto
      const size = 2 + dice.randomInt(4), up = dice.jitter(20), side = dice.jitter(7) * (1 - Math.abs(up) / 30);
      paintLump(brush, rootX - 3 + side, rootY + up, size, size, [COLOR.soilLight, COLOR.soil, COLOR.soilDark]);
    }
    for (const [from, ...points] of boughs) { // galhos quebrados, uns com a ponta acesa
      const at = pointOn(trunk, from), tip = points.at(-1);
      paintTube(brush, [at, ...points.map(([x, y]) => [at[0] + x, at[1] - y])], thick * 0.45, 1.6, charcoal);
      if ((moment + tip[0]) % 3) brush.put(at[0] + tip[0], at[1] - tip[1], tip[0] % 2 ? COLOR.fireLight : COLOR.fire);
    }
    paintTube(brush, trunk, thick, thick * 0.45, charcoal);
  };
  // Deitada num chão que desce para a direita (a grande) e no plano (a pequena). Os galhos de baixo encostam na terra
  const LONG_TREE = {
    trunk: [[34, 52], [88, 60], [142, 66], [196, 78]], thick: 15,
    boughs: [
      [0.36, [8, 20], [2, 36], [12, 50]], [0.55, [14, 16], [20, 36], [36, 46]], [0.62, [6, -12], [14, -20]], [0.78, [14, 14], [32, 22]],
      [0.98, [14, 10], [34, 14]], [0.98, [14, -4], [26, -12]], [0.3, [6, -12], [16, -18]],
    ],
  };
  const SHORT_TREE = {
    trunk: [[30, 52], [66, 58], [108, 56]], thick: 13,
    boughs: [
      [0.4, [6, 18], [2, 32]], [0.66, [14, 14], [20, 32], [32, 38]], [0.6, [8, -12], [16, -20]], [0.96, [14, 8], [32, 6]],
      [0.96, [12, -8], [22, -20]],
    ],
  };

  // --- Torre de cupim aberta ao meio: o lado da cratera ficou preto, e lá dentro ainda há janela acesa ------------------------

  // Janela em arco, de 5 por "size" + 1 pontos, com o pé em (x, y)
  const paintPane = (brush, x, y, size, isLit) => {
    for (let j = -1; j <= size; j++) for (let i = -2; i <= 2; i++) {
      const isPane = j >= 0 && j < size && Math.abs(i) < (j > size - 2 ? 1 : 2);
      const light = isLit ? (i ? COLOR.glow : COLOR.glowCore) : COLOR.burrow;
      if (isPane || (Math.abs(i) < 2 && j > 0) || j < 0) brush.put(x + i, y - j, isPane ? light : COLOR.moundDark);
    }
  };
  const FINGERS = [[24, 96, 17], [98, 122, 17], [46, 128, 21], [76, 146, 22]]; // [meio, altura, meia largura] de cada torre do feixe
  const paintBrokenTower = (moment) => (brush) => {
    const { width, height } = brush, foot = height - 1, dice = createDice(23);
    const breakAt = (x) => 58 + (x / width) * 74 + Math.sin(x * 0.31) * 6 + Math.sin(x * 0.9) * 3; // até onde ela ainda está de pé
    for (const [center, tall, half] of FINGERS) {
      for (let k = 0; k < tall; k++) {
        const reach = half * fingerAt(k, tall, Math.min(tall * 0.6, half * 1.7)) * (1 + 0.16 * (1 - k / tall)), y = foot - k;
        for (let i = -Math.round(reach); i <= reach; i++) {
          const x = center + i, missing = k - breakAt(x);
          if (missing > 0) continue;
          const burnt = 1.1 - x / width - k / 420, tone = 1.05 + (i / Math.max(1, reach)) * 1.25 + Math.sin(k * 0.13 + x * 0.3) * 0.3;
          const isHollow = missing > -26 && Math.abs(i) < reach - 3 && missing < -3; // a boca do rombo: as galerias dos cupins
          const vein = Math.sin(x * 0.42 + Math.sin(k * 0.2) * 2) * Math.sin(k * 0.34 + x * 0.1);
          const inside = vein > 0.35 ? COLOR.moundDark : vein > 0.24 ? COLOR.mound : COLOR.burrow;
          const isCoal = burnt * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 5;
          brush.put(x, y, isHollow ? inside : ramp(x, y, tone, isCoal ? COAL : CLAY, 0.4));
        }
      }
      const highest = Math.min(tall - half, breakAt(center) - 32);
      for (let up = 10 + dice.randomInt(12); up < highest; up += 15 + dice.randomInt(12)) { // umas acesas, outras não, e uma ou outra pisca
        const isLit = grain(center, up + (up % 3 ? 0 : moment)) > 0.4;
        paintPane(brush, Math.round(center + dice.jitter(half * 0.55)), foot - up, 4 + dice.randomInt(3), isLit);
      }
    }
    for (let i = 0; i < 9; i++) { // o que caiu dela
      const size = 3 + dice.randomInt(6);
      paintLump(brush, 8 + i * 13 + dice.jitter(5), foot - size * 0.5, size * 1.2, size, i % 2 ? CLAY.toReversed() : COAL.toReversed());
    }
  };

  // --- Caco grande do meteoro, cravado de quina, com brasa nas juntas e a terra que ele levantou -------------------------------

  const paintShardOf = (corners, moment) => (brush) => {
    const { width, height } = brush, foot = height - 1, cellAt = createCells({ width: 128, height, random: brush.random }, 19, 16);
    const isIn = (x, y) => { // dentro do polígono?
      let inside = false;
      corners.forEach(([ax, ay], i) => {
        const [bx, by] = corners[(i + 1) % corners.length];
        if ((ay > y) !== (by > y) && x < ((bx - ax) * (y - ay)) / (by - ay) + ax) inside = !inside;
      });
      return inside;
    };
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      if (!isIn(x, y)) continue;
      const { across, down, tone, edge } = cellAt(x, y), low = y / height, side = x / width - 0.5;
      const heat = low * 1.5 + Math.sin(x * 0.3 + moment) * 0.12; // mais quente perto do chão
      const seam = heat > 1.25 ? COLOR.fireLight : heat > 0.95 ? COLOR.fire : heat > 0.6 ? COLOR.fireDark : COLOR.extra10;
      const face = 1.7 + side * 1.6 - low * 1.1 + (across - down) * 0.9 + (tone - 0.5) * 0.8;
      brush.put(x, y, edge < 1.4 ? seam : ramp(x, y, face, IRON, 0.35));
    }
    for (let i = 0; i < 12; i++) {
      const x = 5 + (i / 11) * (width - 10), size = 3 + ((i * 5) % 4);
      paintLump(brush, x, foot - size * 0.4, size * 1.3, size, i % 3 ? COAL.toReversed() : [COLOR.fire, COLOR.char, COLOR.charDark]);
    }
  };
  const TALL_SHARD = [[20, 74], [10, 40], [26, 8], [44, 2], [58, 24], [56, 56], [66, 76]];

  // Quina de laje: a crosta quebrada na beirada de uma rachadura. A parede fica em x = 22, com o vão à direita. Cada placa é
  // [linha de cima, altura, quanto sai para o vão, quanto tomba]
  const SLABS = [[0, 15, 11, 0.1], [14, 11, 4, -0.12], [23, 16, 7, 0.2], [38, 10, 1, 0], [47, 13, 4, -0.1]];
  const paintLedgeCorner = (brush) => {
    SLABS.forEach(([top, tall, out, lean], i) => {
      for (let k = 0; k < tall; k++) {
        const bite = k < 2 ? 2 - k : k > tall - 5 ? (k - tall + 5) * 1.4 : Math.sin(k * 1.7 + i * 2) * 1.2;
        const last = Math.round(22 + out - bite);
        for (let x = 2; x < last; x++) {
          const row = Math.round(top + k + (x - 22) * lean), isFaded = BAYER[(row & 3) * 4 + (x & 3)] > (x - 7) * 1.3 - i * 1.5;
          if (isFaded) continue; // para dentro da terra, ela se apaga
          const isEdge = x > last - 3 && k < tall - 4;
          brush.put(x, row, k < 2 ? COLOR.charLight : k > tall - 3 ? COLOR.charDark : isEdge ? COLOR.charLight : COLOR.char);
        }
      }
    });
    for (let x = 12; x < 24; x++) { // a junta de cima arde
      brush.put(x, 15 + Math.round(Math.sin(x * 0.9)), x > 17 ? COLOR.fireLight : COLOR.fire);
    }
  };

  const moments = (name, count, painter, [width, height], seed) => Object.fromEntries(
    Array.from({ length: count }, (_, i) => [`${name}${i + 1}`, drawing(width, height, painter(i), seed)]),
  );
  addSprites({
    ...moments('meteoroTombadaA', 3, (moment) => paintFallen(LONG_TREE, moment), [236, 98], 4),
    ...moments('meteoroTombadaB', 3, (moment) => paintFallen(SHORT_TREE, moment), [146, 78], 6),
    ...moments('meteoroTorreRota', 2, paintBrokenTower, [122, 140], 5),
    ...moments('meteoroCaco', 2, (moment) => paintShardOf(TALL_SHARD, moment), [76, 80], 8),
    meteoroQuina: drawing(36, 64, paintLedgeCorner, 9),
  });

  // --- Fissura: um raio em brasa que desce da crosta e some no fundo da terra ----------------------------------------------------

  const paintFissure = (pen, x, row) => {
    if (x < crater.x + 340) return; // dentro da cratera, daria para vê-la antes do tombo
    const deep = 46 + pen.randomInt(76);
    let column = x, lean = pen.jitter(0.6);
    for (let k = 3; k < deep; k++) {
      const share = k / deep, wide = share < 0.18 ? 2 : share < 0.6 ? 1 : 0;
      if (k % 7 === 0) lean = pen.jitter(1.5);
      column += clamp(lean, -1, 1);
      const heat = share < 0.2 ? COLOR.fireLight : share < 0.55 ? COLOR.fire : share < 0.85 ? COLOR.fireDark : COLOR.extra10;
      pen.put(column - 1, row + k, share < 0.5 ? COLOR.fireDark : COLOR.charDark); pen.put(column + wide + 1, row + k, COLOR.charDark);
      for (let i = 0; i <= wide; i++) pen.put(column + i, row + k, heat);
      if (k % 23 === 13) for (let i = 0, side = pen.chance(0.5) ? 1 : -1, reach = (deep - k) * 0.3; i < reach; i++) {
        pen.put(column + side * i, row + k + i * 0.7 + Math.sin(i * 0.9), i < reach * 0.4 ? COLOR.fire : COLOR.fireDark);
      }
    }
  };

  // Carvões acesos no fundo de uma rachadura, amontoados aqui e ali: cada um respira no seu tempo
  const COALS = [COLOR.char, COLOR.fireDark, COLOR.fire, COLOR.fireLight];
  const drawCoals = ({ pixels, width: across, height: rows }, left, floor, width, time) => {
    for (let i = 0; i * 9 < width - 8; i++) {
      const size = 2 + Math.floor(grain(i, 11) * 6), middle = left + 6 + i * 9 + Math.round((grain(i, 5) - 0.5) * 8);
      const glow = grain(i, 23) + Math.sin(time * 1.7 + i * 2.3) * 0.35;
      for (let k = 0; k < size; k++) {
        const half = Math.round(Math.sqrt(1 - (k / size) ** 2) * size * 1.3), row = floor - 1 - k;
        for (let j = Math.max(-half, -middle), last = Math.min(half, across - 1 - middle); j <= last && row >= 0 && row < rows; j++) {
          const crust = (j * 5 + k * 3 + i) % 7 < 3 ? 0.9 : 0, heat = 1.5 + glow - k * 0.4 - Math.abs(j) * 0.12 - crust;
          pixels[row * across + middle + j] = COALS[heat > 2 ? 3 : heat > 1.3 ? 2 : heat > 0.6 ? 1 : 0];
        }
      }
    }
  };

  const FAR = 96, NEAR = 10; // até onde a luz entra pela galeria e quanto ela morde a terra maciça
  const gadgets = {
    // O que o tombo derrubou: um enfeite atrás do terreno que só aparece depois de aberto o remendo "after"
    meteoroTombo: {
      create: ({ after, ...spec }, ground) => ({ ...GADGETS.decor.create({ ...spec, far: true }, ground), after }),
      step: (item, world, dt) => GADGETS.decor.step(item, world, dt),
      draw: (frame, item, stage) => { if (stage.world.opened[item.after] !== undefined) DRAW_ITEM.decor(frame, item, stage); },
    },
    // Brasido: a luz que sobe do fundo de uma rachadura, com fagulhas. Vai de "low", onde é mais forte, a "high". Até "mouth" px do fundo,
    // ela se espalha pelas galerias que começam ali: "open" diz de que lados, o de cá e o de lá
    meteoroBrasido: {
      create: ({ x, width, low, high, mouth = 66, open = [true, true] }) => ({ x, width, height: low, high, mouth, open }),
      draw: (frame, { x, width, height, high, mouth, open }, { lens, time }) => {
        const { pixels, shade } = frame, left = lens.column(x), right = left + width - 1;
        const top = lens.row(high), foot = lens.row(height), tall = foot - top, breath = 0.94 + Math.sin(time * 1.3 + x) * 0.06;
        for (let row = Math.max(0, top), last = Math.min(frame.height, foot + 8); row < last; row++) {
          const share = Math.min(1, (row - top) / tall), force = smoothstep((share - 0.08) / 0.62) * 11 * breath, line = (row & 3) * 4;
          const gloom = share < 0.5 ? smoothstep(share / 0.24) * 26 : 0; // no alto do vão, o escuro de um buraco fundo chega aos poucos
          const isMouth = foot - row < mouth, before = isMouth && open[0] ? FAR : NEAR, after = isMouth && open[1] ? FAR : NEAR;
          for (let column = Math.max(0, left - before), end = Math.min(frame.width, right + after); column < end; column++) {
            const out = column < left ? (left - column) / before : column > right ? (column - right) / after : 0;
            const at = row * frame.width + column, dark = shade[at] & DARK_BITS, dot = BAYER[line + (column & 3)];
            if (dot < force * (1 - out)) shade[at] = Math.max(0, dark - (share > 0.35 ? 2 : 1)) | TINT.fire;
            else if (!out && dark < 3) shade[at] += dot < gloom - 16 ? 2 : dot < gloom ? 1 : 0;
          }
        }
        drawCoals(frame, left, foot, width, time);
        for (let i = 0; i < 9; i++) {
          const along = (time * (0.16 + grain(i, x) * 0.2) + grain(x, i)) % 1, sway = Math.sin(time * 2 + i) * 4;
          const column = left + Math.round(grain(i, 6) * width + sway), row = foot - Math.round(along * tall * 1.1);
          if (column < 0 || column >= frame.width || row < 0 || row >= frame.height || along > 0.94) continue;
          pixels[row * frame.width + column] = along < 0.5 ? COLOR.fireLight : COLOR.fire;
        }
      },
    },
  };

  return { gadgets, paintFissure };
})();
