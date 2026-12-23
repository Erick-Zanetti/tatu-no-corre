/* =====================================================================================================
   ENGENHOCAS DA GRUTA DOS CRISTAIS: tudo o que acende
   Cristal dorme e acorda quando o tatu chega perto; aceso, clareia em volta e pinta a pedra com a cor dele. Alguns crescem e
   viram plataforma. A ficha da fase (08c-05) põe estas engenhocas no jogo.
   ===================================================================================================== */

const ENGENHOCAS_GRUTA = (() => {
  const { HUES, WALL, ROCK, CALCITE, HONEY } = BIOMA_GRUTA.kit;

  // --- Luz colorida -----------------------------------------------------------------------------------

  // Que cor cada pedra tem sob cada luz: a sombra vira o tom mais escuro do cristal, e a parte clara, o mais claro
  const lightTable = (tones) => {
    const table = new Uint8Array(256), pour = (colors, levels) => colors.forEach((color, i) => { table[color] = tones[levels[i]]; });
    pour(ROCK, [0, 0, 1, 2, 3]); pour(CALCITE.slice(1), [2, 3, 4]); pour(HONEY, [0, 1, 2, 4]); pour(WALL, [0, 0, 1, 1, 2, 3]);
    pour(['hillDark', 'hill', 'hillLight', 'farDark', 'far', 'farLight'].map((name) => COLOR[name]), [0, 0, 1, 1, 2, 3]);
    pour(['sky0', 'sky1', 'sky2', 'sky3', 'sky4', 'sky5'].map((name) => COLOR[name]), [0, 0, 0, 0, 1, 1]);
    return table;
  };
  // Sob o sol, cada pedra fica um ou dois tons mais clara
  const sunTable = (() => {
    const table = new Uint8Array(256), scale = [...WALL.slice(0, 5), ROCK[4], CALCITE[2], CALCITE[3], COLOR.starDim],
      brighten = (colors, step) => colors.forEach((color, i) => { table[color] = colors[Math.min(colors.length - 1, i + step)]; });
    brighten(scale, 2); brighten([ROCK[0], ROCK[1], ROCK[2], ROCK[3], ROCK[4], CALCITE[2], CALCITE[3]], 1);
    brighten([...HONEY, COLOR.starDim], 1);
    return table;
  })();
  // Tons que, no miolo do raio, já estouram em luz do dia
  const NOON = new Uint8Array(256); [...WALL.slice(3), CALCITE[2], CALCITE[3], ROCK[4], HONEY[3]].forEach((color) => { NOON[color] = 1; });
  const LIGHTS = Object.fromEntries(Object.entries(HUES).map(([hue, tones]) => [hue, lightTable(tones)]));

  // Clarão de cada raio: em cada ponto, o máximo de escuro que ele deixa (0 a 4) e, somado a 8, se ali a pedra pega a cor
  const halos = new Map();
  const haloOf = (radius) => {
    if (!halos.has(radius)) {
      const size = radius * 2, cells = new Uint8Array(size * size).fill(4), square = (share) => (Math.max(0, share) * radius) ** 2;
      // para cada ponto do pontilhado, o quadrado das distâncias em que o escuro sobe um grau e, no fim, até onde a pedra pega a cor
      const limits = Array.from(BAYER, (dots) => [1, 2, 3, 4].map((level) => square(0.32 + (level - dots / 16) / 6)));
      const tinted = Array.from(BAYER, (dots) => square(0.86 - (dots / 16 + 0.04) / 2.1));
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const far = (x - radius + 0.5) ** 2 + (y - radius + 0.5) ** 2, order = (y & 3) * 4 + (x & 3), steps = limits[order];
        if (far > radius * radius) continue;
        const level = far < steps[0] ? 0 : far < steps[1] ? 1 : far < steps[2] ? 2 : far < steps[3] ? 3 : 4;
        cells[y * size + x] = far < tinted[order] ? level + 8 : level;
      }
      const spans = Int16Array.from({ length: size }, (_, y) => Math.ceil(Math.sqrt(radius * radius - (y - radius + 0.5) ** 2)));
      halos.set(radius, { size, cells, spans });
    }
    return halos.get(radius);
  };

  const glow = (frame, x, y, wanted, hue) => {
    const radius = Math.round(wanted / 4) * 4;
    if (radius < 8 || x + radius < 0 || x - radius > frame.width || y + radius < 0 || y - radius > frame.height) return;
    const { size, cells, spans } = haloOf(radius), left = Math.round(x) - radius, top = Math.round(y) - radius, table = LIGHTS[hue],
      { pixels, shade, width, height } = frame, { max, min } = Math, low = min(size, height - top);
    for (let row = max(0, -top); row < low; row++) {
      const first = max(0, -left, radius - spans[row]), end = min(size, width - left, radius + spans[row]);
      for (let i = first, cell = row * size + first, at = (top + row) * width + left + first; i < end; i++, cell++, at++) {
        const most = cells[cell] & DARK_BITS, now = shade[at];
        if ((now & DARK_BITS) > most) shade[at] = (now & TINT_BITS) | most;
        if (cells[cell] & 8) pixels[at] = table[pixels[at]] || pixels[at];
      }
    }
  };

  // Seno de tabela, para o que se calcula ponto a ponto na tela
  const SINES = Float32Array.from({ length: 1024 }, (_, i) => Math.sin((i / 1024) * Math.PI * 2));
  const wave = (angle) => SINES[(angle * 162.975 + 1048576) & 1023];

  // --- Cristais -----------------------------------------------------------------------------------------

  // Um prisma com o pé em (x, y), inclinado "lean" radianos, de três faces e ponta chanfrada. "tones" vai do escuro ao claro
  const paintPrism = (put, { x: footX, y: footY, lean, long, half, tones }) => {
    const sin = Math.sin(lean), cos = Math.cos(lean), tip = half * 1.9, last = tones.length - 1, spare = half * 1.5;
    const left = Math.floor(Math.min(0, long * sin) - spare), right = Math.max(0, long * sin) + spare; // a caixa em que ele cabe
    for (let dy = Math.floor(Math.min(0, -long * cos) - spare); dy <= half; dy++) for (let dx = left; dx <= right; dx++) {
      const along = dx * sin - dy * cos, aside = dx * cos + dy * sin,
        wide = along > long - tip ? (half * (long - along)) / tip : half * (0.8 + (0.2 * along) / long);
      if (along < -half * 0.4 || along > long || Math.abs(aside) > wide) continue;
      const place = aside / Math.max(0.6, half), isTip = along > long - tip,
        base = along < long * 0.3 && BAYER[(wrap(dy, 4)) * 4 + wrap(dx, 4)] / 16 > along / (long * 0.3) ? 1 : 0;
      const face = place < -0.34 ? 1 : place < 0.3 ? 2 : 3, edge = Math.abs(place - 0.3) < 0.55 / half && !isTip ? 1 : 0;
      put(footX + dx, footY + dy, tones[clamp(face + (isTip ? 1 : 0) + edge - base, 0, last)]);
    }
  };

  // Moita de cristais: os do meio mais altos, pintados de trás para a frente. Adormecida, só tem os tons escuros
  const SIZES = [{ count: 5, long: 21, half: 3 }, { count: 7, long: 38, half: 4.6 }, { count: 9, long: 66, half: 7 }];
  const pictures = new Map();
  const pictureFor = (key, make) => { if (!pictures.has(key)) pictures.set(key, make()); return pictures.get(key); };
  const clusterPicture = (hue, size, variant, isLit) => pictureFor(`${hue}/${size}/${variant}/${isLit}`, () => {
    const { count, long, half } = SIZES[size - 1],
      tones = isLit ? HUES[hue] : [COLOR.burrow, HUES[hue][0], HUES[hue][0], HUES[hue][1], HUES[hue][1]];
    const width = long * 2 + 12, height = long + 14, dice = createDice(size * 71 + variant * 13);
    const shards = Array.from({ length: count }, (_, i) => {
      const side = count > 1 ? (i / (count - 1)) * 2 - 1 : 0;
      return { side, lean: side * 0.95 + dice.jitter(0.24), long: long * (1 - Math.abs(side) * 0.5) * (0.78 + dice.random() * 0.34),
        half: half * (0.75 + dice.random() * 0.4) };
    });
    return drawing(width, height, (brush) => {
      const foot = height - 3;
      [...shards].sort((a, b) => Math.abs(b.side) - Math.abs(a.side))
        .forEach((shard) => paintPrism(brush.put, { ...shard, x: width / 2 + shard.side * half * 1.5, y: foot, tones }));
    }, size)();
  });
  const flipped = new WeakMap();
  const upsideDown = (picture) => {
    if (!flipped.has(picture)) {
      const { width, height } = picture, turned = new Raster(width, height);
      for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) turned.set(x, height - 1 - y, picture.get(x, y));
      flipped.set(picture, turned);
    }
    return flipped.get(picture);
  };

  // --- Acordar ------------------------------------------------------------------------------------------

  // Dorme até o tatu chegar a "near" px de "from" (o lugar do cristal, se a ficha não disser outro); a luz vem "delay" segundos
  // depois. É assim que se faz uma fila que acende em cadeia: o mesmo "from" para todos e um "delay" cada vez maior.
  // Atrás de uma fachada fechada nenhum acorda: a luz entregaria o esconderijo
  const isHidden = (world, x, y) => enteredBy(world, { x, y }).length > 0;
  const isStirred = ({ clock, from, near, reach, x, width, height }, world) => {
    const { hero } = world;
    return clock > 0 || (hero.x > from - near && hero.x < from + near + 160 && Math.abs(hero.y - height) < reach
      && !isHidden(world, x + width / 2, height - 14));
  };
  const wakeUp = (item, world, dt) => {
    if (!isStirred(item, world)) return item;
    const next = { ...item, clock: item.clock + dt }, isWaking = item.clock <= item.delay && next.clock > item.delay;
    if (!isWaking) return next;
    const at = { x: item.x + item.width / 2, y: item.height + 12 }, colors = [HUES[item.hue][3], HUES[item.hue][4]];
    return { item: next, events: [{ type: 'chime', at, skin: 'cristal', tone: item.tone, colors }] };
  };
  const sinceLit = ({ clock, delay }) => (clock > delay ? clock - delay : 0);
  // Força da luz: estoura ao acordar, assenta em 1 e respira
  const lightOf = (item, time) => {
    const since = sinceLit(item);
    return since <= 0 ? 0 : Math.min(1, since * 9) * (1 + 0.38 * Math.exp(-since * 5)) * (1 + Math.sin(time * 1.7 + item.x) * 0.025);
  };

  const GLOW_RADIUS = [58, 84, 124];

  // --- Veio -----------------------------------------------------------------------------------------------
  // Cristal que encheu as frestas da rocha. Dorme apagado; quando acorda, a luz sai do pé dele e corre pela pedra mais depressa que o
  // tatu, com uma faísca na frente, e depois assenta, baixa. Só enfeita, e acaba onde a rocha acaba

  const PACE = 430, SPARK = 26, MARGIN = 10; // px/s da luz; comprimento da faísca; quanto de rocha sobra em volta do veio
  // Devolve os pontos do veio, em grupos de quatro: x e altura a partir do pé, caminho andado pela luz até ali e tom (0 a 4). E os
  // bolsões, de onde a rocha em volta pega cor: [x, altura, caminho]
  const VEINS = new Map();
  const growVein = ({ x: rootX, y: rootY, away, turn, long }, isRock) => {
    const dice = createDice(rootX * 3 + long), cells = new Map(), pockets = [], degree = Math.PI / 180;
    const keep = (x, y, order, tone, isOnTop = false) => {
      const key = x * 4096 + y; if (isOnTop || !cells.has(key)) cells.set(key, [x, y, order, tone]);
    };
    const paintShard = ([x, y], way, length, wide, passed) => { // o recheio de uma fresta: fino nas pontas, claro no meio
      const cos = Math.cos(way), sin = Math.sin(way);
      for (let k = 0; k <= length; k += 0.5) {
        const swell = wide * Math.sin((Math.PI * (k + 1)) / (length + 2)) ** 0.6;
        for (let i = -swell; i <= swell; i += 0.5)
          keep(Math.round(x + cos * k - sin * i), Math.round(y + sin * k + cos * i), Math.round(passed + k),
            i > swell * 0.35 ? 3 : i > -swell * 0.4 ? 4 : i > -swell * 0.8 ? 2 : 1);
      }
    };
    const paintPocket = ([x, y], way, order, size) => { // um bolsão, em que os cristais tiveram espaço para crescer
      for (const spread of [-1.05, 1, -0.5, 0.55, 0.04])
        paintPrism((column, row, tone) => keep(Math.round(column), -Math.round(row), order, tone, true), {
          x, y: -y, lean: -way + spread + dice.jitter(0.16), long: size * (1.75 - Math.abs(spread) * 0.8) * (0.85 + dice.random() * 0.3),
          half: size * 0.25, tones: [0, 1, 2, 3, 4],
        });
      pockets.push([Math.round(x), Math.round(y), order]);
    };
    const grow = (from, headingAt, length, passed, wide, isTwig) => {
      let at = from, side = dice.chance(0.5) ? 1 : -1, sinceTwig = 0;
      for (let done = 0; done < length;) {
        const step = 16 + dice.randomInt(26), way = headingAt(done) + side * (0.1 + dice.random() * 0.36), order = passed + done,
          next = [at[0] + Math.cos(way) * step, at[1] + Math.sin(way) * step];
        if (order > 24 && !isRock(rootX + next[0], rootY + next[1])) break;
        paintShard(at, way, step, Math.max(0.7, wide * (1 - (done / length) * 0.6)), order);
        at = next; done += step; sinceTwig += step; side = -side;
        if (isTwig || sinceTwig < 60 || length - done < 40) continue;
        sinceTwig = 0;
        if (dice.chance(0.45)) paintPocket(at, way + (side > 0 ? 0 : Math.PI), passed + done, 7 + dice.random() * 3);
        else grow(at, () => way - side * (0.45 + dice.random() * 0.3), 34 + dice.random() * 60, passed + done, wide * 0.5, true);
      }
      paintPocket(at, headingAt(length) - Math.PI / 2, passed + length, isTwig ? 4.4 : 6);
    };
    grow([0, 0], (done) => lerp(away, turn, smoothstep(clamp(done / 100, 0, 1))) * degree, long, 0, 2.3, false);
    return { cells: Int16Array.from([...cells.values()].flat()), pockets };
  };

  const drawVein = (frame, item, { lens, time }) => {
    const { width, height, pixels, shade } = frame, { cells, pockets, hue } = item, tones = HUES[hue], left = lens.column(item.rootX),
      foot = lens.row(item.height), front = sinceLit(item) * PACE;
    for (const [x, y, order] of pockets) {
      const age = (front - order) / PACE;
      if (age > 0) glow(frame, left + x, foot - y, 26 * Math.min(1, age * 6) * (1 + 0.8 * Math.exp(-age * 2.5)), hue);
    }
    for (let i = 0; i < cells.length; i += 4) {
      const column = left + cells[i], row = foot - cells[i + 1], passed = front - cells[i + 2], tone = cells[i + 3];
      if (column < 0 || column >= width || row < 0 || row >= height) continue;
      const at = row * width + column;
      if (passed <= 0) { pixels[at] = tones[tone >> 1]; continue; }
      const beat = passed < PACE * 0.7 || wave(cells[i + 2] * 0.02 - time * 2.4) > 0.93 ? 0 : 1; // acabou de acordar, ou passa um pulso
      pixels[at] = passed < SPARK ? COLOR.white : tones[Math.max(0, tone - beat)];
      shade[at] = (shade[at] & TINT_BITS) | (passed < SPARK || tone - beat > 2 ? 0 : 1);
    }
  };

  // --- Cristal que vira ponte -----------------------------------------------------------------------------

  // Um cristal deitado, com ponta dos dois lados e pingentes embaixo. Adormecido, só se vê o contorno pontilhado e a semente dele
  const BAR = 11;
  const bridgePicture = (hue, width) => pictureFor(`ponte/${hue}/${width}`, () => drawing(width + 4, 40, (brush) => {
    const tones = HUES[hue], middle = width / 2 + 2, count = Math.round(width / 9);
    for (let i = 0; i < count; i++) {
      const side = ((i + 0.5) / count) * 2 - 1, long = 9 + 19 * (1 - Math.abs(side) ** 1.6) * (0.55 + brush.random() * 0.45);
      paintPrism((x, y, color) => brush.put(x, 18 - y, color),
        { x: middle + side * (width / 2 - 9), y: 10, lean: side * 0.42, long, half: 2.4 + brush.random() * 1.8, tones });
    }
    for (let x = 0; x < width; x++) {
      const inside = Math.min(x, width - 1 - x), tall = Math.min(BAR, Math.round(2 + inside * 0.8)),
        facet = (x + 40 - Math.round(middle)) % 24;
      for (let k = 0; k < tall; k++) {
        const share = k / BAR, tone = k === 0 ? 4 : share < 0.36 ? 3 : share < 0.7 ? 2 : 1, cut = facet - k * 0.7;
        brush.put(x + 2, 1 + k, k === tall - 1 ? tones[0]
          : tones[clamp(tone + (cut > 0 && cut < 3 ? 1 : cut > 12 && cut < 15 ? -1 : 0), 0, 4)]);
      }
    }
  }, width)());

  const drawBridge = (frame, item, { lens, time }) => {
    const { hue, width } = item, tones = HUES[hue], since = sinceLit(item), grown = Math.min(1, since / GROWTH) ** 0.6,
      left = lens.column(item.x), top = lens.row(item.height), middle = left + width / 2;
    if (!grown) {
      for (let x = 0; x < width; x += 5) if (Math.sin(time * 2 + x * 0.4) > 0.1) {
        frame.set(left + x, top, tones[1]); frame.set(left + x + 2, top + BAR - 3, tones[0]);
      }
      return;
    }
    glow(frame, middle, top + 4, (46 + width * 0.32) * lightOf(item, time), hue);
    const picture = bridgePicture(hue, width), half = Math.round((width / 2 + 2) * grown), from = Math.max(0, Math.round(middle) - half),
      to = Math.min(frame.width, Math.round(middle) + half);
    for (let row = 0; row < picture.height; row++) for (let x = from; x < to; x++) {
      const color = picture.pixels[row * picture.width + x - left + 2];
      if (color) frame.set(x, top - 1 + row, since < 0.1 || (grown < 1 && (x - from < 4 || to - x < 4)) ? COLOR.white : color);
    }
  };
  const GROWTH = 0.3; // segundos até a ponte chegar às duas pontas

  // --- Cristal-mãe -----------------------------------------------------------------------------------------

  const MOTHER = [ // [inclinação, comprimento, meia largura, luz], de trás para a frente
    [-1.2, 52, 7, 'violeta'], [1.24, 50, 7, 'ciano'], [-0.86, 80, 9, 'ciano'], [0.88, 76, 9, 'ambar'], [-0.46, 112, 12, 'violeta'],
    [0.5, 106, 12, 'magenta'], [0.03, 146, 16, 'ciano'],
    [-0.26, 58, 8, 'magenta'], [0.3, 50, 8, 'violeta'], [-0.66, 38, 6, 'ambar'], [0.74, 34, 6, 'ciano'],
  ];
  const motherPicture = (isLit) => pictureFor(`mae/${isLit}`, () => drawing(230, 158, (brush) => {
    for (const [lean, long, half, hue] of MOTHER) {
      const tones = isLit ? HUES[hue] : [COLOR.burrow, HUES[hue][0], HUES[hue][0], HUES[hue][1], HUES[hue][1]];
      paintPrism(brush.put, { x: 115 + lean * 34, y: 150, lean, long, half, tones });
    }
  })());

  // Onda de luz do cristal-mãe: clareia o que ela já alcançou no salão, linha por linha, e leva na frente um anel da cor dele. "hall" são
  // as colunas da tela em que o salão começa e acaba: dali para fora a luz morre aos poucos, em SPILL px
  const RING = 26, SPILL = 90;
  const spreadLight = (frame, x, y, radius, hall) => {
    const { width, height, pixels, shade } = frame, table = LIGHTS.ciano, { max, min, round, floor, ceil, sqrt } = Math;
    const outside = Float32Array.from({ length: width }, (_, column) => (max(0, hall[0] - column, column - hall[1]) / SPILL) * 4);
    const left = max(0, ceil(hall[0] - SPILL)), right = min(width, floor(hall[1] + SPILL));
    for (let row = 0; row < height; row++) {
      const chord = radius * radius - (row - y) ** 2, start = row * width, order = (row & 3) * 4;
      if (chord <= 0) continue;
      const reach = sqrt(chord), inner = radius > RING ? sqrt(max(0, (radius - RING) ** 2 - (row - y) ** 2)) : 0;
      const first = max(left, round(x - reach)), end = min(right, ceil(x + reach));
      for (let column = first, at = start + first; column < end; column++, at++) {
        // "most" é o escuro que sobra ali
        const dots = BAYER[order + (column & 3)], most = floor(outside[column] + dots / 16) + (dots < 5 ? 1 : 0), now = shade[at];
        if ((now & DARK_BITS) > most) shade[at] = (now & TINT_BITS) | most;
      }
      const tint = (from, to) => { for (let at = start + from; at < start + to; at++) pixels[at] = table[pixels[at]] || pixels[at]; };
      tint(first, min(end, ceil(x - inner))); tint(max(first, floor(x + inner) + 1), end); // só o anel ganha cor
    }
  };

  // --- Água, pedra solta e raio de sol ---------------------------------------------------------------------------

  // Gêiser: borbulha antes de subir, e o jato brilha por dentro
  const drawJet = (frame, item, { lens, time }) => {
    const x = Math.round(lens.column(item.x + item.width / 2)), floor = lens.row(item.height), moment = item.moment ?? 0,
      wait = item.every - moment;
    for (let i = -20; i <= 20; i++) { // boca de calcita
      const tall = Math.round(6 * Math.sqrt(Math.max(0, 1 - (i / 20) ** 2))) - (Math.abs(i) < 9 ? 3 : 0);
      for (let k = 0; k < tall + 2; k++)
        frame.set(x + i, floor + 1 - k, k > tall - 1 ? COLOR.rockLight : i > 4 ? COLOR.rock : COLOR.rockDark);
    }
    if (!item.blowing) {
      const eager = clamp(1 - wait / 0.9, 0, 1);
      glow(frame, x, floor - 6, 26 + eager * 26, 'ciano');
      for (let i = 0; i < 5 + eager * 16; i++) {
        const age = (time * (1.1 + eager) + i * 0.37) % 1, rise = age * (12 + eager * 26);
        frame.set(Math.round(x + Math.sin(i * 2.4 + age * 5) * (5 + eager * 7)), Math.round(floor - 3 - rise), age > 0.7 ? COLOR.poolMid
          : i % 3 ? COLOR.poolLight : COLOR.white);
      }
      return;
    }
    const tall = Math.round(item.tall * Math.min(1, moment * 6)), ending = clamp((item.blows - moment) / 0.16, 0.25, 1);
    for (let k = 20; k < tall; k += 74) glow(frame, x, floor - k, 62, 'ciano');
    for (let k = 0; k < tall; k++) {
      const row = floor - k, share = k / item.tall, half = (9 + share * 7 + wave(k * 0.13 - time * 22) * 2) * ending,
        isHead = k > tall - 16, step = Math.floor(time * 30 - k * 0.32) * 0.8, climb = k * 0.21 - time * 34;
      if (row < 0 || row >= frame.height) continue;
      for (let i = -Math.floor(half); i <= half; i++) {
        const flow = wave(i * 0.75 + step) + wave(climb + i * 0.5), rim = Math.abs(i) / half;
        if (rim > 0.72 && flow < 0) continue;
        frame.set(x + i, row, flow > 0.95 || (isHead && flow > -0.5) ? COLOR.white : rim > 0.62 ? HUES.ciano[2]
          : flow > -0.4 ? COLOR.poolLight : HUES.ciano[3]);
      }
    }
    for (let i = 0; i < 22; i++) { // gotas que caem em volta
      const age = (time * 1.6 + i * 0.29) % 1, side = i % 2 ? 1 : -1, row = floor - tall + 8 + age * age * 90 - Math.sin(age * 3) * 16;
      frame.set(Math.round(x + side * (8 + age * (14 + (i % 5) * 6))), Math.round(row), i % 3 ? COLOR.poolLight : COLOR.white);
    }
  };

  // Raio de sol que entra por um furo: clareia a pedra por onde passa e mostra a poeira. Desce de "y" até "to", abrindo um pouco;
  // "bright" é a força a mais que ele tem lá em cima, na boca do furo
  const drawSunbeam = (frame, item, { lens, time }) => {
    const { width, height, pixels, shade } = frame, first = lens.row(item.y), last = lens.row(item.to),
      axis = lens.column(item.x + item.width / 2), start = lens.column(item.x), floors = item.floors.map((floor) => lens.row(floor) + 5);
    const rays = Float32Array.from({ length: 65 }, (_, i) => { // força do raio de uma borda (0) à outra (64)
      const place = i / 32 - 1;
      return (1.25 - Math.abs(place)) * (0.62 + Math.sin(place * 9 + item.x) * 0.24 + Math.sin(place * 21 + time * 0.4) * 0.2) * 2.2;
    });
    const noon = COLOR.starDim, lowest = Math.min(height, last, Math.max(...floors) + 1);
    for (let row = Math.max(0, first); row < lowest; row++) {
      const along = (row - first) / (last - first), middle = axis + item.slant * along * (last - first),
        half = (item.mouth / 2) * (1 + along * item.spread), step = 32 / half, order = (row & 3) * 4,
        fade = (1 - along * 0.3) * (1 + item.bright * (1 - along) * (1 - along));
      for (let x = Math.max(0, Math.round(middle - half)), end = Math.min(width, middle + half), at = row * width + x; x < end; x++, at++) {
        if (row > floors[x - start]) continue; // o chão segura a luz
        const light = rays[((x - middle) * step + 32.5) | 0] * fade, dots = BAYER[order + (x & 3)] / 16, now = shade[at];
        const most = light > dots + 0.5 ? 0 : light > dots ? 1 : 2;
        if ((now & DARK_BITS) > most) shade[at] = (now & TINT_BITS) | most;
        if (light <= 0.55 + dots * 0.8) continue;
        const lit = sunTable[pixels[at]]; if (lit) pixels[at] = NOON[lit] && light > 1.15 + dots ? noon : lit;
      }
    }
    for (let i = 0; i < 26; i++) {
      const drift = (time * (0.03 + (i % 5) * 0.012) + i * 0.137) % 1, row = Math.round(lerp(first, last, drift)),
        along = (row - first) / (last - first);
      const x = axis + item.slant * (row - first) + Math.sin(time * 0.6 + i * 2.1) * (item.mouth / 2) * (1 + along * item.spread) * 0.85;
      if (Math.sin(time * 2.2 + i * 1.7) > -0.3) frame.set(Math.round(x), row, i % 3 ? COLOR.starDim : COLOR.white);
    }
  };

  // Fios de vaga-lume de teto: pendem com contas de luz e balançam de leve. São a luz de quem vai pelo rio
  const drawThreads = (frame, item, { lens, time }) => {
    const roof = lens.row(item.height), left = lens.column(item.x);
    glow(frame, left + item.width / 2, roof + 12, item.radius * (1 + Math.sin(time * 1.3 + item.x) * 0.05), 'ciano');
    for (let i = 0; i * 5 < item.width; i++) {
      const long = 8 + Math.floor(grain(item.x + i, 5) * item.long), sway = Math.sin(time * 1.1 + i * 0.9 + item.x) * 1.6;
      for (let k = -2; k < long; k++) {
        const x = Math.round(left + 2 + i * 5 + (sway * k) / long), isBead = k % 4 === 0 && Math.sin(time * 1.9 + k * 0.7 + i * 1.3) > -0.6;
        if (k === long - 1 || isBead) frame.set(x, roof + k, k === long - 1 ? COLOR.star : COLOR.spark);
        else if (k % 2) frame.set(x, roof + k, HUES.ciano[1]);
      }
    }
  };

  // Jangada de calcita: placa fina que se forma na água parada e boia
  const drawRaft = (frame, item, { lens, time }) => {
    const left = lens.column(item.x), top = lens.row(item.height);
    for (let i = -3; i < item.width + 3; i++) {
      const inside = Math.min(i + 3, item.width + 2 - i), tall = Math.min(8, 1 + Math.round(inside * 0.7 + grain(item.width + i, 4) * 2));
      for (let k = 0; k < tall; k++)
        frame.set(left + i, top + k, k === 0 ? COLOR.rockLight : k < 3 ? (grain(i >> 2, k) > 0.75 ? COLOR.rockLight : COLOR.rock)
          : k === tall - 1 ? COLOR.soilDark : COLOR.rockDark);
      if (Math.sin(i * 0.5 + time * 3) > 0.4) frame.set(left + i, top + 3, COLOR.poolLight);
    }
  };

  // Casca fina, quente e rachada: a cor de tudo o que não aguenta peso
  const drawCrust = (frame, item, { lens }) => {
    const left = lens.column(item.x), top = lens.row(item.height), isLoose = item.shaking > 0 || item.gone > 0,
      shake = item.shaking > 0 && !item.gone ? Math.round(Math.sin(item.shaking * 70) * 1.3) : 0,
      open = item.gone > 0 ? Math.min(14, item.gone * 30) : isLoose ? 1 : 0;
    for (let i = 0; i < item.width; i++) {
      const piece = Math.floor((i + 3) / 14), tall = 6 + Math.round(grain(piece, 2) * 3 + Math.sin(i * 0.8) * 1.2),
        x = left + i + shake + Math.round((piece - item.width / 28) * open * 0.5), y = top + Math.round(open * grain(piece, 9));
      if ((i + 3) % 14 === 0) { frame.set(x, y + 1, COLOR.ipeDark); if (isLoose) continue; }
      for (let k = 0; k < tall; k++)
        frame.set(x, y + k, k < 2 ? COLOR.fieldLight : (i + 3 + (k >> 1)) % 14 < 1 || k === tall - 1 ? COLOR.ipeDark : k < 5 ? COLOR.field
          : COLOR.fieldDark);
    }
    if (isLoose && !item.gone) for (let i = 0; i < 6; i++)
      frame.set(left + Math.round(grain(i, Math.floor(item.shaking * 14)) * item.width),
        top + 9 + Math.round(((item.shaking * 90 + i * 13) % 26)), COLOR.field);
  };

  // Estalactite solta: a ponta âmbar brilha, e ela treme e larga pó antes de cair
  const drawFang = (frame, item, { lens, time }) => {
    const isWarning = item.state === 'warn',
      axis = lens.column(item.x + item.width / 2) + (isWarning ? Math.round(Math.sin(time * 64) * 1.5) : 0),
      top = lens.row(item.height) - item.tall, tones = [COLOR.rockDark, COLOR.rock, COLOR.rockLight];
    glow(frame, axis, top + item.tall - 6, isWarning ? 44 + Math.sin(time * 30) * 6 : 24, 'ambar');
    for (let k = 0; k < item.tall; k++) {
      const wide = (item.width / 2) * (1 - k / item.tall) ** 0.8 + (k % 9 < 2 ? 0.8 : 0), isTip = k > item.tall * 0.66;
      for (let i = -Math.round(wide); i <= wide; i++) {
        const place = wide < 1 ? 0.3 : i / wide;
        frame.set(axis + i, top + k, isTip ? HUES.ambar[place > 0.2 ? 4 : place > -0.4 ? 3 : 2]
          : tones[place > 0.45 ? 2 : place > -0.3 ? 1 : 0]);
      }
    }
    if (isWarning) for (let i = 0; i < 9; i++) {
      const age = (item.clock * 1.6 + i * 0.21) % 1;
      frame.set(axis - 12 + ((i * 7) % 25), Math.round(top + age * age * 70), i % 2 ? COLOR.rock : COLOR.rockLight);
    }
  };

  // Queda d'água dentro da gruta: fios brancos que correm sobre a água escura, com espuma no pé
  const drawFall = (frame, item, { lens, time }) => {
    const left = lens.column(item.x), foot = lens.row(item.height);
    for (let i = 0; i < item.width; i++) {
      const x = left + i, isThin = i < 2 || i > item.width - 3;
      for (let k = 0; k < item.tall; k++) {
        const run = wave(i * 1.9 + Math.floor(k * 0.16 - time * 13) * 1.1) + wave(i * 0.7 - time * 5 + k * 0.05),
          row = foot - item.tall + k;
        if (isThin && run < 0) continue;
        frame.set(x, row, run > 1.05 ? COLOR.white : run > 0.2 ? COLOR.poolLight : run > -0.9 ? HUES.ciano[2] : COLOR.poolMid);
      }
    }
    for (let i = 0; i < 24; i++) {
      const age = (time * 1.4 + i * 0.31) % 1;
      frame.set(Math.round(left + item.width / 2 + Math.sin(i * 3.1) * (item.width * 0.4 + age * 16)),
        Math.round(foot - Math.sin(age * 3.1) * (4 + (i % 4) * 3)), i % 2 ? COLOR.white : COLOR.poolLight);
    }
  };

  // --- Abrigo ------------------------------------------------------------------------------------------------------
  // Um geodo do tamanho de uma casa, aberto ao meio: casca de rocha, um anel de calcita e as pontas viradas para dentro. O eixo
  // é o meio da boca, o pé fica na linha 0 e para cima é negativo
  const paintShelter = (brush, { mouth, tall }) => {
    const { put, oval } = brush, shell = [ROCK[1], ROCK[2], ROCK[3], ROCK[4], CALCITE[2], CALCITE[3]];
    // lascas da casca, cada uma com a sua face
    const chips = Array.from({ length: 74 }, () => ({ x: brush.jitter(96), y: -brush.random() * 124, tone: brush.jitter(0.7) }));
    const chipX = Float64Array.from(chips, ({ x }) => x), chipY = Float64Array.from(chips, ({ y }) => y);
    for (let y = 0; y < 122; y++) for (let x = -95; x < 95; x++) {
      const angle = Math.atan2(y - 26, x), bump = 1 + Math.sin(angle * 5 + 0.7) * 0.035 + Math.sin(angle * 9 + 2) * 0.03,
        far = Math.hypot(x / 86, (y - 26) / 90) / bump, skirt = y < 26 && Math.abs(x) < 92 - y * 0.25;
      if ((far > 1 && !skirt) || (y > 0 && Math.hypot(x / 58, (y - 26) / 72) < 1)) continue; // fora da casca, ou onde vem o oco
      let which = 0, near = Infinity, next = Infinity; // a lasca mais perto, e a distância da que divide a beirada com ela
      for (let i = 0; i < chips.length; i++) {
        const gap = (x - chipX[i]) ** 2 + ((y + chipY[i]) * 1.25) ** 2;
        if (gap < near) { next = near; near = gap; which = i; } else if (gap < next) next = gap;
      }
      const chip = chips[which];
      const light = x * 0.011 + y * 0.012 - 0.55 + chip.tone * 0.55 + (x - chip.x + (y + chip.y) * 0.8) * 0.018;
      put(x, -y, Math.sqrt(next) - Math.sqrt(near) < 1.1 ? shell[0] : shell[clamp(Math.floor(light * 2.4 + 3), 0, 5)]);
    }
    // da casca para dentro
    const rings = [[60, 74, CALCITE[1]], [58, 72, CALCITE[3]], [54, 68, CALCITE[2]], [51, 65, HUES.violeta[1]], [48, 62, HUES.violeta[0]]];
    for (const [radiusX, radiusY, color] of rings)
      oval(0, -26, radiusX, radiusY, (far, across, down) => (-26 + down * radiusY > 0 ? 0 : color));
    for (let y = 0; y < tall; y++) { // o oco, com o clarão do cristal do fundo
      const half = Math.round(mouth * Math.sqrt(1 - (y / tall) ** 2.6));
      for (let i = -half; i <= half; i++)
        put(i, -y, ramp(i, y, Math.hypot(i - 6, (y - 20) * 1.1) / 11,
          [HUES.ambar[4], HUES.ambar[3], HUES.ambar[2], HUES.ambar[1], HUES.ambar[0], COLOR.burrow], 0.8));
    }
    // pontas viradas para dentro: as compridas e escuras atrás, as curtas e claras na frente
    for (const { count, longest, deep, half, tones } of [
      { count: 24, longest: 31, deep: 1, half: 3.4, tones: [HUES.violeta[0], ...HUES.violeta.slice(0, 4)] },
      { count: 31, longest: 18, deep: 0.98, half: 3.2, tones: HUES.violeta },
    ]) for (let i = 0; i <= count; i++) {
      const angle = Math.PI * (1.07 - (i / count) * 1.14), x = Math.cos(angle) * 54 * deep,
        y = Math.min(-1, -26 - Math.sin(angle) * 68 * deep);
      paintPrism(put, { x, y, lean: Math.atan2(-x, 30 + y) + brush.jitter(0.3), long: longest * (0.6 + brush.random() * 0.4),
        half: half * (0.8 + brush.random() * 0.5), tones: i % 11 === 5 ? HUES.magenta : tones });
    }
    // a luz da casa
    for (const [x, lean, long, half] of [[-2, -0.5, 14, 3], [14, 0.5, 15, 3], [6, 0.03, 25, 5]])
      paintPrism(put, { x, y: 0, lean, long, half, tones: HUES.ambar });
    for (const [x, lean, long] of [[-90, -0.4, 12], [-82, 0.2, 20], [83, -0.3, 17], [91, 0.4, 12]])
      paintPrism(put, { x, y: 0, lean, long, half: 3, tones: HUES.violeta });
    for (const [x, size] of [[-72, 9], [-60, 6], [74, 8], [62, 5]])
      paintFoliage(brush, x, -size + 1, size * 1.3, size, [COLOR.extra4, COLOR.extra5, COLOR.extra6]);
  };

  // --- Colunas e peixes ---------------------------------------------------------------------------------------------
  // Coluna que segura as ilhas de pedra: escorrido que juntou o teto e o chão. Fica atrás do terreno, na penumbra do salão. A pele
  // é um azulejo só, esticado na largura de cada coluna
  const BARK = { width: 96, height: 240 };
  const barkPicture = () => pictureFor('coluna', () => drawing(BARK.width, BARK.height, (brush) => {
    const tones = [ROCK[0], ROCK[1], ROCK[2], WALL[4], ROCK[4], CALCITE[2]], turn = (Math.PI * 2) / BARK.height;
    for (let y = 0; y < BARK.height; y++) {
      const wide = Math.sin(y * turn * 2) * 0.8, thin = Math.sin(y * turn * 3 + 1) * 1.1; // o vaivém das pregas, linha a linha
      for (let x = 0; x < BARK.width; x++) {
        const across = (x / (BARK.width - 1)) * 2 - 1, fold = wave(across * 11 + wide) * 0.75 + wave(across * 23 + thin) * 0.4,
          ring = wrap(y + Math.round(across * across * 5), 24);
        brush.put(x, y, ramp(x, y, 2.3 + across * 1.5 + fold + (ring < 2 ? 0.8 : ring < 4 ? -0.9 : 0), tones, 0.4));
      }
    }
  }, 8)());
  const columnPicture = ({ x, width, top, height, half }) => pictureFor(`coluna/${x}`, () => {
    const { pixels } = barkPicture(), tall = Math.round(top) - Math.round(height), picture = new Raster(width, tall);
    for (let k = 0; k < tall; k++) {
      const end = Math.min(k, tall - k), line = wrap(k + x, BARK.height) * BARK.width;
      const wide = Math.round(half * (0.74 + 0.7 * Math.exp(-end / 24) + Math.sin(k * 0.045 + x) * 0.07) + (k % 24 < 3 ? 1.5 : 0));
      for (let i = -wide; i <= wide; i++) picture.set(width / 2 + i, k, pixels[line + (((i + wide) * (BARK.width - 1)) / (wide * 2) | 0)]);
    }
    return picture;
  });
  const drawColumn = (frame, item, { lens }) => frame.blit(columnPicture(item), lens.column(item.x), lens.row(item.top));

  // Cortina de pedra: folha fina que escorreu pelo teto, listrada como madeira, com a barra em ondas. Acompanha o desenho do teto
  const VEILS = { mel: [COLOR.ipeDark, ...HONEY.slice(1)], calcita: CALCITE };
  const paintSheet = ({ tone, width, tall }) => drawing(width, tall, (brush) => {
    const tones = VEILS[tone], turn = brush.random() * 6, folds = 0.2 + brush.random() * 0.05;
    for (let x = 0; x < width; x++) {
      const share = x / (width - 1), fold = Math.sin(x * folds + turn) + Math.sin(x * folds * 0.43 + turn * 2) * 0.6,
        rim = Math.min(1, Math.min(share, 1 - share) * 7) ** 0.6;
      const drop = tall * rim * (0.72 + 0.2 * Math.sin(share * 5 + turn)) + fold * 4;
      for (let y = 0; y < Math.min(tall, drop); y++) {
        const stripe = wrap(Math.round(y - fold * 5 + share * 26), 19),
          light = 1.55 + fold * 0.72 + (stripe < 3 ? -1.1 : stripe > 10 && stripe < 13 ? 0.7 : 0) - (y / tall) * 0.3;
        brush.put(x, y, y > drop - 2 ? tones[3] : ramp(x, y, clamp(light, 0, 3.9), tones, 0.35));
      }
    }
  }, width + tall)();
  const hungVeil = (item) => pictureFor(`cortina/${item.x}`, () => { // a folha pendurada: cada coluna desce do seu ponto do teto
    const sheet = paintSheet(item), picture = new Raster(item.width, item.tall + item.top - Math.min(...item.tops));
    for (let y = 0; y < item.tall; y++) for (let i = 0; i < item.width; i++) picture.set(i, item.top - item.tops[i] + y, sheet.get(i, y));
    return picture;
  });
  const drawVeil = (frame, item, { lens }) => frame.blit(hungVeil(item), lens.column(item.x), lens.row(item.top) - 3);

  // Cardume de peixes-cegos: rodeiam o vão embaixo da margem, entram nele e voltam. Cada ponto é [x, altura] a partir do lugar
  // dado, e a volta é fechada
  const LAP = [[-120, 90], [-84, 40], [-40, -6], [30, -26], [110, -24], [150, -34], [100, -46], [20, -46], [-60, -36], [-118, -14],
    [-146, 40]];
  const placeOnLap = (share) => {
    const at = wrap(share, 1) * LAP.length, i = Math.floor(at), t = at - i,
      [before, from, to, after] = [-1, 0, 1, 2].map((step) => LAP[wrap(i + step, LAP.length)]);
    return [0, 1].map((axis) => {
      const a = before[axis], b = from[axis], c = to[axis], d = after[axis];
      return 0.5 * (2 * b + (c - a) * t + (2 * a - 5 * b + 4 * c - d) * t * t + (3 * b - a - 3 * c + d) * t ** 3);
    });
  };
  const drawShoal = (frame, item, { lens, time, world }) => {
    for (let i = 0; i < item.count; i++) {
      const share = time * 0.075 + i / item.count + Math.sin(i * 7) * 0.02, [x, up] = placeOnLap(share), [nextX] = placeOnLap(share + 0.01),
        sprite = SPRITES[wrap(Math.floor(time * 5 + i), 2) ? 'grutaBagre1' : 'grutaBagre2'];
      if (isHidden(world, item.x + item.width / 2 + x, item.height + up - 14)) continue; // some na pedra, e volta: é a pista
      const column = lens.column(item.x + item.width / 2 + x), row = lens.row(item.height + up + Math.sin(time * 1.6 + i * 2) * 4);
      glow(frame, column, row, 22, 'magenta');
      frame.blit(nextX < x ? mirrorOf(sprite) : sprite, column - (sprite.width >> 1), row - (sprite.height >> 1));
    }
  };

  const skins = { grutaJato: drawJet, grutaJangada: drawRaft, grutaCasca: drawCrust, grutaAgulha: drawFang, grutaQueda: drawFall };

  const gadgets = {
    // Moita de cristal no piso ou, com "hangs", no teto
    grutaCristal: {
      create: ({ x, y, on, up = 0, hue = 'ciano', size = 1, hangs = false, near = 180, from = x, delay = 0, reach = 240,
        tone = Math.floor(grain(x, size) * 8), radius = GLOW_RADIUS[size - 1] }, ground) => ({
        x: x - 40, width: 80, height: y ?? (hangs ? roofAt(ground, x, on) : standHeight(ground, { x, on, up })), hue, size, hangs, near,
        from, delay, reach, tone, radius, clock: 0,
      }),
      step: wakeUp,
      draw: (frame, item, { lens, time }) => {
        const x = lens.column(item.x + 40), y = lens.row(item.height), way = item.hangs ? 1 : -1, light = lightOf(item, time),
          since = sinceLit(item);
        const picture = clusterPicture(item.hue, item.size, x + lens.left & 1, light > 0),
          shown = item.hangs ? upsideDown(picture) : picture;
        if (light > 0) glow(frame, x, y + way * SIZES[item.size - 1].long * 0.5, item.radius * light, item.hue);
        frame.blit(shown, x - picture.width / 2, item.hangs ? y - 3 : y + 3 - picture.height, since > 0 && since < 0.09 ? COLOR.white : 0);
      },
    },

    // Veio que nasce no teto ou, com "down", no piso, e segue no rumo "turn" (em graus) por "long" px
    grutaVeio: {
      create: ({ x, on, turn, long, down = false, hue = 'ciano', near = 130, from = x, delay = 0.15, reach = 300 }, ground) => {
        const y = down ? floorAt(ground, x, on, false) : roofAt(ground, x, on);
        const isRock = (column, row) => [-MARGIN, 0, MARGIN].every((aside) => {
          const wall = wallAt(ground, column + aside, row, row); return wall && wall.top > row + MARGIN && wall.base < row - MARGIN;
        });
        const key = `${x}/${y}/${turn}/${long}`, vein = VEINS.get(key) ?? growVein({ x, y, away: down ? -78 : 78, turn, long }, isRock);
        VEINS.set(key, vein); // a mesma fresta, sempre com o mesmo desenho: quem tenta de novo não espera ela crescer
        return { x: x - 60, width: long + 60, height: y, rootX: x, hue, near, from, delay, reach, clock: 0, ...vein };
      },
      step: (item, world, dt) => (isStirred(item, world) ? { ...item, clock: item.clock + dt } : item),
      draw: drawVein,
    },

    // Cristal que cresce no ar e vira ponte. Dura para sempre: quem volta ainda a encontra
    grutaPonte: {
      create: ({ x, y, width = 74, hue = 'ciano', near = 190, from = x + width / 2, delay = 0, reach = 260,
        tone = Math.floor(grain(x, 3) * 8) }) => (
        { x, width, height: y, hue, near, from, delay, reach, tone, clock: 0 }
      ),
      solid: (item) => (sinceLit(item) > GROWTH * 0.5 ? { x: item.x, width: item.width, top: item.height, through: true } : null),
      step: wakeUp,
      draw: drawBridge,
    },

    // O maior de todos: quando acorda, a luz dele corre o salão inteiro. "radius" é até onde ela já chegou
    grutaMae: {
      create: ({ x, on, near = 150, reach = 700 }, ground) => ({
        x: x - 115, width: 230, height: standHeight(ground, { x, on }), hue: 'ciano', near, from: x, delay: 0.25, reach, tone: 0,
        clock: 0, radius: 0,
      }),
      step: (item, world, dt) => {
        const woken = wakeUp(item, world, dt), next = woken.item ?? woken;
        return { item: { ...next, radius: Math.min(1700, sinceLit(next) * 880) }, events: woken.events ?? NOTHING };
      },
      draw: (frame, item, { lens, time }) => {
        const x = lens.column(item.from), y = lens.row(item.height), picture = motherPicture(item.radius > 0), since = sinceLit(item);
        glow(frame, x, y - 60, since ? 116 * lightOf(item, time) : 40 + Math.sin(time * 2) * 4, 'ciano');
        frame.blit(picture, x - 115, y + 6 - picture.height, since > 0 && since < 0.12 ? COLOR.white : 0);
      },
    },
    // O salão que ele acende, de "x" a "to". É coisa à parte para a luz continuar quando o cristal já saiu da tela
    grutaSalao: {
      create: ({ x, to }) => ({ x: x - SPILL, width: to - x + SPILL * 2, height: 0, hall: [x, to] }),
      draw: (frame, { hall }, { lens, world: { items } }) => {
        const { from, height, radius } = items.find(({ kind }) => kind === 'grutaMae');
        if (radius > 0) spreadLight(frame, lens.column(from), lens.row(height) - 60, radius, hall.map((edge) => lens.column(edge)));
      },
    },

    grutaColuna: {
      create: ({ x, top, bottom, half = 26 }) => ({ x: x - half * 2, width: half * 4, height: bottom, top, half, far: true }),
      draw: drawColumn,
    },
    grutaCortina: {
      create: ({ x, on, width = 104, tall = 64, tone = 'mel', front = false }, ground) => {
        const left = Math.round(x - width / 2), tops = Array.from({ length: width }, (_, i) => Math.round(roofAt(ground, left + i, on)));
        return { x: left, width, tall, tone, front, height: on, tops, top: Math.max(...tops) };
      },
      draw: drawVeil,
    },
    grutaCardume: {
      create: ({ x, y, count = 7 }) => ({ x: x - 160, width: 320, height: y, count }),
      draw: drawShoal,
    },
    grutaRaio: {
      create: ({ x, y, to, mouth = 40, slant = 0, spread = 0.5, bright = 0 }, ground) => ({
        x: x - 120, width: 240, height: to, y, to, mouth, slant, spread, bright,
        floors: Array.from({ length: 240 }, (_, i) => floorAt(ground, x - 120 + i, to + 90)),
      }),
      draw: drawSunbeam,
    },
    grutaFios: {
      create: ({ x, y, on, width = 40, long = 26, radius = 60 }, ground) => (
        { x: x - width / 2, width, height: y ?? roofAt(ground, x, on), long, radius }
      ),
      draw: drawThreads,
    },
  };

  // --- Ensaio -------------------------------------------------------------------------------------------------------
  // Pinta de antemão os desenhos que a fase vai pedir no caminho, um por quadro, enquanto o tatu ainda está lá fora: assim nenhum
  // deles nasce no meio de um salto
  const PICTURES_OF = {
    grutaCristal: ({ x, hue, size }) => [false, true].map((isLit) => () => clusterPicture(hue, size, Math.floor(x + 40) & 1, isLit)),
    grutaPonte: ({ hue, width }) => [() => bridgePicture(hue, width)],
    grutaMae: () => [() => motherPicture(false), () => motherPicture(true)],
    grutaColuna: (item) => [() => columnPicture(item)],
    grutaCortina: (item) => [() => hungVeil(item)],
  };
  let waiting = null;
  const rehearse = ({ biome, world: { items } }) => {
    waiting ??= [...items.flatMap((item) => PICTURES_OF[item.kind]?.(item) ?? []), () => shelterOf(biome)];
    for (const known = pictures.size; waiting.length && pictures.size === known;) waiting.shift()();
  };

  return { gadgets, skins, paintShelter, rehearse };
})();
