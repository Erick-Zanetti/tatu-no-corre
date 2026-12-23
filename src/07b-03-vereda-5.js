/* =====================================================================================================
   A ÁGUA DA VEREDA ALAGADA: o fundo que se vê através dela, os fachos de sol, a tona e a correnteza
   O bioma a entrega ao motor em "water": "body" vai por trás do terreno e "veil", por cima de quem está dentro.
   ===================================================================================================== */

const AGUA_VEREDA = (() => {
  // --- Debaixo d'água --------------------------------------------------------------------------------------

  const DEPTHS = [
    COLOR.extra1, COLOR.extra2, COLOR.extra3, COLOR.extra3, COLOR.extra4, COLOR.extra4, COLOR.extra5, COLOR.extra5, COLOR.extra6,
  ];
  // O fundo do fundo: a luz morre para baixo, e o mato submerso aparece em duas sombras. Fica fora da tela, nas camadas, só para
  // ser pintado junto com elas: quem o mostra é a água
  const paintDepths = (brush) => {
    const { width, height } = brush, roll = waves(width, [3, 6, 0.2], [7, 3, 0.6]);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      brush.put(x, y, ramp(x, y, ((y + roll[x] * (y / height)) / 270) ** 0.62 * 8, DEPTHS, 0.7));
    }
    const strand = (x, foot, tall, color, wide) => {
      const lean = brush.random() * 6;
      for (let k = 0; k < tall; k++) {
        const column = x + Math.sin(k / 13 + lean) * (2 + k * 0.03), half = wide * (1 - (k / tall) ** 3) * (0.7 + 0.3 * Math.sin(k * 0.9));
        for (let i = -Math.round(half); i <= half; i++) brush.put(column + i, foot - k, color);
      }
    };
    for (const [color, count, low, tall, wide] of [[COLOR.extra7, 46, 0, 150, 2], [COLOR.extra8, 34, 30, 110, 3]]) {
      for (let i = 0; i < count; i++) {
        const x = brush.randomInt(width);
        for (let k = 0; k < 4; k++) {
          strand(x + brush.jitter(34), height - brush.randomInt(60) + low, tall * (0.5 + brush.random() * 0.9), color, wide);
        }
      }
    }
  };

  // --- Água: por trás do terreno e por cima do que está dentro ------------------------------------------------

  const LEVEL = 0; // a tona, no mapa inteiro
  const [DRY_CELL, WET_CELL, SOLID_CELL] = [0, 1, 2];
  const seas = new WeakMap();

  // Mapa do que é ar, água e chão, da altura 0 para baixo: um ponto por pixel, a partir da coluna "from"
  const chartOf = (map, from, width, height) => {
    const cells = new Uint8Array(width * height);
    const fill = (i, high, low, value) => {
      for (let row = Math.max(0, Math.round(-high)); row < Math.min(height, Math.round(-low)); row++) cells[row * width + i] = value;
    };
    map.pools.forEach(({ x, width: wide, level, base }) => {
      for (let i = x - from; i < x - from + wide; i++) fill(i, level, base, WET_CELL);
    });
    for (let i = 0; i < width; i++) for (let k = map.start[from + i]; k < map.start[from + i + 1]; k++) {
      fill(i, map.tops[k], map.bases[k], SOLID_CELL);
    }
    return cells;
  };

  // Começo e fim de cada trecho molhado de uma linha, um atrás do outro
  const wetRuns = (cells, width, row) => {
    const ends = [];
    for (let i = 0, wasWet = false; i <= width; i++) {
      const isWet = i < width && cells[row * width + i] === WET_CELL;
      if (isWet !== wasWet) ends.push(i);
      wasWet = isWet;
    }
    return Int32Array.from(ends);
  };

  // Tudo o que a água precisa saber de um mapa. "runs" são os trechos molhados, linha a linha; "tops", as tonas, cada uma com as
  // colunas em que ela encosta no ar; "beds", a fundura do primeiro leito, e "flows", a correnteza da tona, coluna a coluna
  const measureSea = (map) => {
    const from = Math.min(...map.pools.map(({ x }) => x)), to = Math.max(...map.pools.map(({ x, width }) => x + width));
    const width = to - from, height = -Math.floor(map.bottom), cells = chartOf(map, from, width, height);
    const flows = new Int16Array(width), beds = Int16Array.from({ length: width }, (_, i) => {
      for (let row = 0; row < height; row++) if (cells[row * width + i] === SOLID_CELL) return row;
      return height;
    });
    [...map.pools].reverse().filter(({ level }) => level === LEVEL).forEach(
      ({ x, width: wide, flow = 0 }) => flows.fill(flow, x - from, x - from + wide)
    );
    const tops = [...new Set(map.pools.map(({ level }) => level))].map((level) => {
      const row = -level, isOpen = (i) => cells[row * width + i] === WET_CELL && (row === 0 || cells[(row - 1) * width + i] === DRY_CELL);
      return { level, open: Uint8Array.from({ length: width }, (_, i) => (isOpen(i) ? 1 : 0)) };
    });
    return { from, to, runs: Array.from({ length: height }, (_, row) => wetRuns(cells, width, row)), tops, beds, flows };
  };
  const seaOf = (map) => {
    if (!seas.has(map)) seas.set(map, measureSea(map));
    return seas.get(map);
  };

  // A mesma água, dois tons mais clara: é dela que se copiam os fachos de sol
  const sunny = new WeakMap();
  const sunnyOf = (picture) => {
    if (!sunny.has(picture)) {
      const lighter = Uint8Array.from({ length: 256 }, (_, color) => color);
      DEPTHS.forEach((color, i) => { lighter[color] = DEPTHS[Math.max(0, i - 2)]; });
      sunny.set(picture, picture.pixels.map((color) => lighter[color]));
    }
    return sunny.get(picture);
  };

  // Fachos de sol que entram pela tona, inclinados, e respiram
  const SHAFTS = deepFreeze({ every: 170, reach: 176, slant: 0.55, soft: 7 }); // "soft": pontos de beirada esmaecida
  const DOTS = Uint8Array.from(BAYER);
  const paintShafts = (frame, { lens, time }, picture, top, first) => {
    const { every, reach, slant, soft } = SHAFTS, { pixels, width, height } = frame, light = sunnyOf(picture), across = picture.width;
    for (let n = Math.floor(lens.left / every) - 1; n * every < lens.left + width + reach; n++) {
      const wide = Math.round(14 + grain(n, 4) * 34), x = n * every + grain(n, 1) * 120 - lens.left;
      const power = 8 + Math.sin(time * 0.6 + n * 2.1) * 4;
      for (let row = Math.max(0, top + 2); row < Math.min(height, top + reach); row++) {
        const depth = row - top, most = power * (1 - depth / reach), left = Math.round(x - depth * slant), dots = (row & 3) * 4;
        const from = Math.max(0, -left), to = Math.min(wide, width - left), end = (depth + 1) * across;
        for (let i = from, at = row * width + left + from, source = depth * across + wrap(first + left + from, across); i < to; i++, at++) {
          const near = i < soft ? i + 1 : wide - i < soft ? wide - i : soft;
          if (DOTS[dots + ((left + i) & 3)] * soft < most * near) pixels[at] = light[source];
          if (++source === end) source -= across;
        }
      }
    }
  };

  const drawSea = (frame, stage) => {
    const { map, lens, biome } = stage, { from, to } = seaOf(map), picture = pictureOf(biome, 'submerso'), top = lens.row(LEVEL);
    const left = Math.max(0, from - lens.left), right = Math.min(frame.width, to - lens.left);
    if (!picture || right <= left || top >= frame.height) return;
    const first = Math.floor(lens.left * 0.5); // o mato do fundo anda à metade da velocidade
    for (let row = Math.max(0, top); row < frame.height; row++) {
      const line = Math.min(picture.height - 1, row - top) * picture.width;
      for (let x = left, column = wrap(first + left, picture.width); x < right;) {
        const run = Math.min(right - x, picture.width - column);
        frame.pixels.set(picture.pixels.subarray(line + column, line + column + run), row * frame.width + x);
        x += run; column = 0;
      }
    }
    paintShafts(frame, stage, picture, top, first);
  };

  const rippleAt = (x, time) => Math.sin(x * 0.09 + time * 2.2) * 0.8 + Math.sin(x * 0.037 - time * 1.4) * 0.8;

  // Uma tona: o fio de luz que ondula e, onde há correnteza, riscos de espuma que andam com ela
  const drawSurface = (frame, { lens, time }, { from, beds, flows }, { level, open }, left, right) => {
    const { pixels, shade, width, height } = frame, top = lens.row(level);
    for (let x = left; x < right; x++) {
      const world = x + lens.left, i = world - from;
      if (!open[i]) continue;
      const rise = Math.max(0, Math.round(rippleAt(world, time) + 0.7));
      for (let row = Math.max(0, top - rise); row < Math.min(height, top + 2); row++) {
        const at = row * width + x, isCrest = row === top - rise, isFoam = flows[i] && wrap(world - flows[i] * time, 58) < 9;
        pixels[at] = isCrest ? ((world * 7 + Math.floor(time * 9)) % 23 < 16 ? COLOR.poolShine : COLOR.white) : isFoam ? COLOR.white
          : COLOR.poolLight;
        shade[at] &= DARK_BITS;
      }
      const bed = top + beds[i], isGlint = Math.sin(world * 0.13 + time) + Math.sin(world * 0.051 - time * 0.8) > 1.1;
      // luz que dança no raso
      if (level === LEVEL && beds[i] < 130 && bed < height && bed >= 0 && isGlint) pixels[bed * width + x] = COLOR.poolShine;
    }
  };

  // Molha o que está na tela entre dois pontos. Vai de quatro em quatro, que a água cobre quase a tela toda
  const FOUR = 0x01010101;
  const wideOf = new WeakMap();
  const soak = (shade, from, to) => {
    if (!wideOf.has(shade.buffer)) wideOf.set(shade.buffer, new Uint32Array(shade.buffer, 0, shade.length >> 2));
    const wide = wideOf.get(shade.buffer), start = Math.min(to, (from + 3) & ~3), end = Math.max(start, to & ~3);
    for (let at = from; at < start; at++) shade[at] = (shade[at] & DARK_BITS) | TINT.water;
    for (let at = start >> 2; at < end >> 2; at++) wide[at] = (wide[at] & (DARK_BITS * FOUR)) | (TINT.water * FOUR);
    for (let at = end; at < to; at++) shade[at] = (shade[at] & DARK_BITS) | TINT.water;
  };
  // O que se come fica da cor certa debaixo d'água: molhado, o pequi vira pedrinha no leito
  const rinseTreats = ({ shade, width, height }, { lens, world }) => {
    for (const item of world.items) {
      const left = lens.column(item.x);
      if (item.kind !== 'treat' || item.height > LEVEL || left < -30 || left > width) continue;
      const sprite = frameAt(item.frames, item.age, 2.5), floats = FLOATS.has(item.treat) ? Math.sin(item.age * 4 + item.x) * 1.6 : 0;
      const top = lens.row(item.height + floats) + SINK - sprite.height;
      for (let row = Math.max(0, -top); row < Math.min(sprite.height, height - top); row++) {
        for (let i = Math.max(0, -left); i < Math.min(sprite.width, width - left); i++) {
          if (sprite.pixels[row * sprite.width + i]) shade[(top + row) * width + left + i] &= DARK_BITS;
        }
      }
    }
  };
  const drawVeil = (frame, stage) => {
    const { map, lens } = stage, sea = seaOf(map), { from, to, runs, tops } = sea, top = lens.row(LEVEL), shift = from - lens.left;
    const left = Math.max(0, shift), right = Math.min(frame.width, to - lens.left);
    if (right <= left) return;
    for (let row = Math.max(0, top); row < Math.min(frame.height, top + runs.length); row++) {
      const ends = runs[row - top], line = row * frame.width;
      for (let i = 0; i < ends.length && ends[i] + shift < right; i += 2) {
        if (ends[i + 1] + shift > left) {
          soak(frame.shade, line + Math.max(left, ends[i] + shift), line + Math.min(right, ends[i + 1] + shift));
        }
      }
    }
    rinseTreats(frame, stage);
    tops.forEach((surface) => drawSurface(frame, stage, sea, surface, left, right));
  };

  return Object.freeze({ paintDepths, drawSea, drawVeil });
})();
