/* =====================================================================================================
   DESENHOS DO CÂNION: o corpo das agulhas e o arco de pedra, que ficam atrás de quem corre; e os obstáculos, cada um com contorno
   ===================================================================================================== */

(() => {
  const { round, sin, abs, sqrt, PI } = Math;
  const PILLAR = [COLOR.extra13, COLOR.extra14, COLOR.extra15, COLOR.extra16];
  const BED = [COLOR.extra2, COLOR.extra3, COLOR.extra4, COLOR.extra5, COLOR.extra6];
  const FERN = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], REEDS = [COLOR.taboaLight, COLOR.taboaLeaf, COLOR.taboaDark];

  // Sorteio fixo, para a mesma pedra sair igual toda vez
  const cells = (() => { const random = createRng(77); return Float32Array.from({ length: 512 }, () => random()); })();
  const rough = (n, seed) => cells[(n * 3 + round(seed * 71)) & 511];

  // Um ponto de coluna de pedra: "across" vai de -1 a 1, da sombra para a luz. As camadas dão a volta nela, e sulcos descem
  const pillarTone = (x, y, across, seed) => {
    const bed = (y + round(sin(x * 0.05 + seed) * 2) + 37) % 37;
    const layer = bed < 1 ? -1.2 : bed > 34 ? 1.1 : bed > 18 && bed < 22 ? -0.35 : 0;
    const groove = sin(across * 9 + seed * 2.3 + sin(y * 0.027 + seed) * 0.9) > 0.93 ? 0.8 : 0,
      grit = (rough(round(x) >> 2, seed) - 0.5) * 0.9;
    return ramp(round(x), y, 1.45 - across * 1.35 + groove + layer + grit, PILLAR, 0.3);
  };

  // Mato nas gretas
  const paintTufts = (brush, count) => {
    for (let i = 0; i < count; i++) {
      const y = 36 + brush.randomInt(brush.height - 60), x = brush.randomInt(brush.width);
      if (brush.get(x, y)) paintFoliage(brush, x, y, 5 + brush.randomInt(6), 3 + brush.randomInt(3), REEDS, { tuft: 1.5 });
    }
  };

  // Corpo de agulha, do chapéu para baixo. Com "crown", acaba em cúpula, com mato em cima
  const paintPillar = (seed, crown = false) => (brush) => {
    const { width, height } = brush, middle = width / 2, start = crown ? 8 : 0;
    for (let y = start; y < height; y++) {
      const waist = 0.86 - 0.22 * sin(Math.min(1, y / 260) * PI) + Math.max(0, y - 260) * 0.0006;
      const dome = crown ? sqrt(1 - Math.max(0, 1 - (y - start) / 24) ** 2.4) : 1;
      const wear = sin(y * 0.09 + seed) * 0.03 + (rough(y >> 2, seed) - 0.5) * 0.05;
      const reach = middle * dome * Math.min(1, waist + wear);
      for (let i = -round(reach); i < reach; i++) brush.put(middle + i, y, pillarTone(middle + i, y, i / reach, seed));
    }
    paintTufts(brush, round(height / 40));
    if (!crown) return;
    for (let x = middle - width * 0.34; x < middle + width * 0.34; x += 7) paintFoliage(brush, x, 9 + abs(x - middle) * 0.12, 7, 5, FERN);
  };

  // Arco de pedra: duas pernas de "leg" px e o vão redondo, que no meio fica "crown" px abaixo do topo e, junto das pernas, "drop" a mais
  const paintArch = ({ leg, crown, drop, tufts }) => (brush) => {
    const { width, height } = brush, middle = width / 2;
    for (let x = 0; x < width; x++) {
      const across = (x - middle) / (middle - leg), isLeg = abs(across) >= 0.985;
      // até onde a pedra desce nesta coluna
      const hollow = isLeg ? height : crown + (1 - sqrt(1 - across * across)) * drop + sin(x * 0.08) * 3;
      const side = Math.min(x, width - 1 - x), place = ((x < middle ? x : x - (width - leg)) / leg) * 2 - 1;
      for (let y = 0; y < hollow; y++) {
        // a beirada de fora, comida pelo vento
        const worn = 9 + sin(y * 0.06) * 3 + (rough(y >> 2, 3) - 0.5) * 4 - (y > 300 ? 6 : y * 0.02);
        if (side < 14 && side < worn) continue;
        brush.put(x, y, pillarTone(x, y, isLeg ? place : clamp((hollow - y) / 60 - 0.45, -1, 1), 2));
      }
    }
    paintTufts(brush, tufts);
  };

  // O último paredão: colunas de pedra juntas, umas na frente das outras, com mato no alto e nas gretas. [meio, meia largura, topo]
  const LAST_WALL = [
    [300, 58, 6], [214, 50, 22], [398, 60, 0], [476, 52, 16], [132, 46, 44], [344, 36, 58], [440, 34, 72], [252, 34, 74], [72, 38, 92],
    [182, 40, 62], [34, 26, 158], [516, 30, 60], [106, 26, 128], [300, 30, 140], [8, 20, 214],
  ];
  const paintLastWall = (brush) => {
    const { width, height } = brush;
    LAST_WALL.forEach(([middle, half, top], n) => {
      for (let y = top; y < height; y++) {
        const cap = y - top < 9 ? 0.7 + (y - top) * 0.035 : 1; // o alto é arredondado
        const reach = half * cap * (1 + sin(y * 0.05 + n) * 0.03) + (rough(y >> 2, n + 1) - 0.5) * 3;
        for (let i = -round(reach); i < reach; i++) if (middle + i >= 0 && middle + i < width) {
          brush.put(middle + i, y, pillarTone(middle + i, y, (i / reach) * 0.94, n));
        }
      }
      for (let x = -half * 0.8; x < half * 0.8; x += 6 + brush.randomInt(4)) {
        paintFoliage(brush, middle + x, top + 1 + abs(x) * 0.05, 7 + brush.randomInt(4), 4 + brush.randomInt(3), FERN, { tuft: 1.6 });
      }
    });
    paintTufts(brush, 34);
  };

  // --- Obstáculos ---

  // Pinta e depois cerca de contorno tudo o que foi pintado
  const inked = (width, height, paint, seed) => () => {
    const inner = drawing(width, height, paint, seed)(), raster = new Raster(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      raster.set(x, y, inner.get(x, y) || (CROSS.some(([dx, dy]) => inner.get(x + dx, y + dy)) ? COLOR.ink : 0));
    }
    return raster;
  };

  // Coroa-de-frade: cacto redondo, em gomos, com o gorro vermelho de flor
  const paintCrownCactus = (brush) => {
    brush.oval(12, 14, 10, 8, (distance, across, down) => {
      const rib = sin(across * 11) * 0.7 + across * 0.6 - down * 0.7;
      return rib > 0.55 ? COLOR.leafLight : rib > -0.45 ? COLOR.leaf : COLOR.leafDark;
    });
    for (let i = 0; i < 9; i++) brush.put(4 + i * 2, 11 + (i % 3) * 3, COLOR.white);
    brush.oval(12, 5, 5, 3.4, (distance, across, down) => {
      const lit = across - down;
      return lit > 0.4 ? COLOR.hatRedLight : lit > -0.7 ? COLOR.hatRed : COLOR.hatRedDark;
    });
    for (const [x, y] of [[9, 3], [12, 2], [15, 4]]) { brush.put(x, y, COLOR.bloom); brush.put(x, y - 1, COLOR.white); }
  };

  // Mandacaru: três colunas em gomos, com flor na ponta
  const paintColumnCactus = (brush) => {
    const arm = (points, wide) => brush.limb(points, wide, wide, COLOR.leafLight, COLOR.leaf);
    arm([[16, 41], [16, 6]], 8); arm([[15, 26], [7, 25], [6, 12]], 6); arm([[17, 30], [27, 28], [28, 17]], 6);
    // os gomos e os espinhos
    for (const [x, from, to] of [[13, 6, 41], [16, 5, 41], [4, 12, 24], [6, 12, 25], [26, 17, 27], [28, 17, 27]]) {
      for (let y = from; y < to; y++) if (brush.get(x, y)) brush.put(x, y, y % 5 === 2 ? COLOR.white : COLOR.leafDark);
    }
    for (const [x, y] of [[16, 4], [6, 10], [28, 15]]) { brush.disc(x, y, 1.6, COLOR.white); brush.put(x, y, COLOR.canary); }
  };

  // Matacões caídos do paredão, com as mesmas camadas da rocha, uma trinca e musgo em cima
  const paintBoulders = (brush) => {
    for (const [x, y, wide, tall, tilt] of [[10, 18, 9, 8, 0.25], [23, 14, 11, 12, -0.2]]) {
      brush.oval(x, y, wide, tall, (distance, across, down) => {
        const line = wrap(round(down * tall + across * wide * tilt) + 30, 7), layer = line === 0 ? 1.4 : line === 1 ? -0.8 : 0;
        const light = across * 0.8 - down * 0.8 - (distance > 0.7 && down > 0 ? 0.5 : 0);
        return BED[clamp(round(1.6 - light * 1.7 + layer), 0, 4)];
      });
    }
    const crack = [[25, 6], [24, 7], [24, 8], [25, 9], [25, 10], [24, 11], [23, 12], [9, 14], [10, 15], [10, 16]];
    crack.forEach(([x, y]) => brush.put(x, y, COLOR.extra6));
    for (const [x, y, reach] of [[22, 3, 7], [9, 11, 5]]) for (let i = -reach; i <= reach; i++) {
      for (let k = 0; k < 2 + ((i * 5) & 1); k++) brush.put(x + i, y + (i * i) / (reach * 3) + k - 1, k ? COLOR.grass : COLOR.grassLight);
    }
  };

  // Pilha de pedras chatas, uma em cima da outra: a bola espalha tudo
  const paintCairn = (brush) => {
    const stones = [[13, 33, 11, 4.2], [12, 26, 9, 3.6], [14, 20, 8, 3.4], [12, 14.5, 6, 2.8], [13, 9.5, 5, 2.4], [13, 5, 3, 2]];
    const kinds = [
      [COLOR.extra2, COLOR.extra3, COLOR.extra5], [COLOR.white, COLOR.rockLight, COLOR.rock], [COLOR.extra1, COLOR.extra2, COLOR.extra4],
    ];
    stones.forEach(([x, y, wide, tall], i) => brush.oval(x, y, wide, tall, (distance, across, down) => {
      const lit = across * 0.6 - down;
      return distance > 0.82 && down > 0 ? COLOR.ink : kinds[i % 3][lit > 0.35 ? 0 : lit > -0.5 ? 1 : 2];
    }));
  };

  addSprites({
    canionAgulhaA: drawing(116, 470, paintPillar(1), 5), canionAgulhaB: drawing(104, 470, paintPillar(4), 8),
    canionAgulhaC: drawing(70, 300, paintPillar(7), 12), canionToco: drawing(96, 420, paintPillar(3, true), 15),
    canionArco: drawing(440, 640, paintArch({ leg: 46, crown: 48, drop: 150, tufts: 40 }), 21),
    canionUltimo: drawing(540, 268, paintLastWall, 33),
    canionPortal: drawing(130, 130, paintArch({ leg: 34, crown: 16, drop: 62, tufts: 5 }), 27),
    canionCoroa: inked(25, 24, paintCrownCactus), canionMandacaru: inked(34, 43, paintColumnCactus),
    canionMatacoes: inked(35, 27, paintBoulders), canionPilha: inked(27, 39, paintCairn),
  });
})();
