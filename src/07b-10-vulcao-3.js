/* =====================================================================================================
   BIOMA DO VULCÃO, terceira parte: a aparência das engenhocas
   Cada função recebe (tela, item, palco). O que elas fazem está em ENGENHOCAS_VULCAO
   ===================================================================================================== */

const COISAS_VULCAO = (() => {
  const { SWING, softDisc } = FUNDO_VULCAO, { paintColumn, splitColumns, paintBundle, SIDE } = TERRA_VULCAO;
  const swing = (n) => SWING[Math.floor(n) & 15]; // seno de tabela: uma volta a cada 16
  // e o fino, a cada 256
  const SINE = Float32Array.from({ length: 256 }, (_, i) => Math.sin((i / 128) * Math.PI)), wave = (n) => SINE[n & 255];

  // Ruído pronto, 64 x 64: o que escorre lê a mesma tabela em linhas que descem
  const NOISE = (() => { const random = createRng(404); return Uint8Array.from({ length: 4096 }, () => random() * 256); })();
  const noise = (a, b) => NOISE[((a & 63) << 6) | (b & 63)];

  // Clarão de uma coisa acesa. Perto da nuvem ele não aparece: ali tudo já está alaranjado, e um clarão pareceria um furo escuro
  const glow = (frame, { lens, world: { fire } }, column, row, radius) => {
    if (!fire || column > lens.column(fire.x) + 150) shine(frame, column, row, radius);
  };

  const cached = (make) => { const known = new Map(); return (key) => known.get(key) ?? known.set(key, make(key)).get(key); };

  // --- Lajes -------------------------------------------------------------------------------------------
  // Pedaço de basalto: colunas curtas lado a lado, com a barriga avermelhada pela lava
  const SLAB_TALL = 13;
  const slabPicture = cached((width) => drawing(width, SLAB_TALL, (brush) => {
    const columns = splitColumns(brush.random, width, 11, 18);
    for (const column of columns) {
      const tall = SLAB_TALL - Math.floor(column.shift * 3);
      paintColumn(brush.put, brush.random, column, 0, tall, { cap: 2 });
      for (let i = 1; i < column.width; i++) {
        brush.put(column.left + i, 0, COLOR.extra15); // a cinza clara em cima diz onde se pisa, mesmo com o clarão da lava
        if (i % 5) brush.put(column.left + i, 1, COLOR.extra15);
        brush.put(column.left + i, tall - 1, COLOR.fireDark);
        if (i % 3) brush.put(column.left + i, tall - 2, COLOR.extra9);
      }
    }
    for (let row = 0; row < SLAB_TALL; row++) { brush.put(0, row, row ? COLOR.ink : 0); brush.put(width - 1, row, row ? COLOR.ink : 0); }
  }, width * 3 + 1)());

  // Rachaduras que acendem conforme a laje cede: cada uma é [coluna, linha, em que ponto do estrago aparece]
  const cracksOf = cached((width) => {
    const random = createRng(width + 90), marks = [];
    for (let n = 0; n < width / 11; n++) for (let k = 0, x = random() * width, y = 1, from = 0.12 + random() * 0.6; k < 13; k++) {
      marks.push([Math.floor(x), Math.floor(y), from + k * 0.02]);
      x += (random() - 0.5) * 3.4;
      y += 0.85;
    }
    return marks;
  });

  const drawSlab = (frame, item, stage) => {
    if (item.shot) { drawShot(frame, item, stage); return; }
    const { lens, time } = stage, left = lens.column(item.x), top = lens.row(item.height);
    const damage = Number.isFinite(item.lasts) ? item.load / item.lasts : item.fuse > 0 ? 1 : 0;
    const tremble = damage > 0.55 ? Math.round(swing(time * 90) * (item.fuse > 0 ? 1.6 : 0.8)) : 0;
    if (item.lift > 6) for (let n = 1; n < 6; n += 2) drawJet(frame, left + (item.width * n) / 6, top + Math.round(item.lift) + 9, // o gás
      { tall: Math.max(4, item.lift - 9), width: 21, time: time + n * 3, pace: 1.2, count: Math.ceil(item.lift / 9) });
    frame.blit(slabPicture(item.width), left + tremble, top);
    if (damage > 0.1) for (const [x, y, at] of cracksOf(item.width)) if (at < damage)
      frame.set(left + tremble + x, top + y, damage > 0.75 ? COLOR.fireCore : COLOR.fireLight);
    if (item.fuse > 0) for (let n = 0; n < 12; n++) { // a rolha chia pelas beiradas antes de sair
      const side = n & 1 ? item.width : 0, age = (time * 2.6 + n * 0.29) % 1;
      softDisc(frame, left + side + Math.round((n & 1 ? 1 : -1) * age * 12), top - Math.round(age * 44), 2 + age * 6,
        n % 3 ? COLOR.smokeLight : COLOR.fireLight, 1 - age);
    }
  };

  const SHARDS = ['vulcaoCaco1', 'vulcaoCaco2', 'vulcaoCaco3', 'vulcaoCaco4'],
    CHIP = { '#': 'ink', l: 'rockLight', m: 'rock', d: 'rockDark', o: 'fire', y: 'fireLight' };
  addSprites({
    vulcaoCaco1: () => sprite(CHIP, ['..#####...', '.#lllll##.', '#lmmmmmmd#', '#mmmmmddd#', '.#yoddoo#.', '..######..']),
    vulcaoCaco2: () => sprite(CHIP, ['....###...', '...#llm#..', '..#lmmmd#.', '.#lmmmdo#.', '#lmmmdo#..', '#mmdoy#...', '.####.....']),
    vulcaoCaco3: () => sprite(CHIP, ['...###....', '..#llm#...', '.#lmmmd#..', '.#lmmdo#..', '.#mmmdo#..', '.#mmdy#...', '..####....']),
    vulcaoCaco4: () => sprite(CHIP, ['...####...', '..#lllm##.', '.#lmmmmmd#', '.#mmmmddo#', '..#odddy#.', '...#####..']),
  });

  // O disparo: um jato de lava sobe com o tatu, e a laje vira estilhaço
  const drawShot = (frame, item, stage) => {
    const { lens } = stage, t = item.shot, middle = lens.column(item.x + item.width / 2), base = lens.row(item.height);
    if (t > 2.6) return;
    const tall = Math.max(0, t < 0.55 ? 860 * t - 750 * t * t : 246 - (t - 0.55) * 190);
    drawFountain(frame, middle, base + 8, tall, 21, t * 60, false);
    glow(frame, stage, middle, base + 8 - tall * 0.5, 60 + tall * 0.5);
    for (let n = 0; n < 15; n++) { // os cacos da laje, rodando
      const vx = (n - 7) * 34 + noise(n, 3) * 0.2, vy = 380 + noise(n, 9) * 1.7, shard = SPRITES[SHARDS[Math.floor(t * 9 + n) % 4]];
      frame.blit(n % 3 ? shard : mirrorOf(shard), Math.round(middle + vx * t) - 5, Math.round(base - vy * t + 520 * t * t) - 4);
    }
  };

  // Repuxo de lava: sobe em golfadas, abre no alto como uma copa e chove em gotas dos dois lados
  const drawFountain = (frame, middle, base, tall, half, beat, isNear = true) => {
    const { fireCore, fireLight, fire, fireDark } = COLOR, { width, height, pixels, shade } = frame;
    for (let k = Math.max(0, Math.floor(base) - height + 1); k < tall; k++) {
      const up = k / tall, row = Math.round(base - k), gulp = wave(k * 5 - beat * 9) * 0.13 + wave(k * 2 - beat * 5) * 0.1,
        wide = half * (0.62 + gulp + up * up * 0.5) + 1, sway = wave(k * 1.6 - beat * 3) * half * 0.1;
      if (row < 0) break;
      for (let i = -Math.floor(wide); i <= wide; i++) {
        const x = Math.round(middle + sway + i), near = (i < 0 ? -i : i) / wide, speck = noise((i + 32) >> 1, (k >> 2) - beat) / 256;
        if (x < 0 || x >= width || (near > 0.7 && speck < near * 0.7) || (up > 0.68 && speck < (up - 0.68) * 2.9)) continue;
        const heat = near + (noise((i + 40) >> 1, (k >> 3) - (beat >> 1)) / 256 - 0.5) * 0.62 + up * 0.16;
        pixels[row * width + x] = heat < 0.14 ? fireCore : heat < 0.46 ? fireLight : heat < 0.86 ? fire : fireDark;
        shade[row * width + x] = 0;
      }
    }
    if (tall > 30) for (let n = 0; n < 34; n++) { // gotas em arco
      const age = (beat * 0.013 + n * 0.37) % 1, side = n & 1 ? 1 : -1, far = side * (half * 0.4 + age * half * (1.1 + (n % 5) * 0.55)),
        high = tall * (0.62 + (n % 7) * 0.07) * (1 + age * 0.62 - age * age * 1.75), size = n % 4 ? 2 : 3;
      if (high > 0) {
        frame.rect(middle + far, base - high, size, size + 1, n % 3 ? fireLight : fire);
        if (size > 2) frame.rect(middle + far - side, base - high - 3, 2, 2, fireDark);
      }
    }
    if (isNear) shine(frame, middle, base - tall * 0.5, 60 + tall * 0.5);
  };

  // O êmbolo: a lava incha por baixo da laje e a empurra
  const drawPiston = (frame, item, stage) => {
    const { lens, time, world: { ground } } = stage, left = lens.column(item.x), top = lens.row(item.height),
      { fireCore, fireLight, fire, fireDark } = COLOR;
    const pool = ground.pools.find(({ kind, x, width }) => kind === 'lava' && item.x + 40 >= x && item.x + 40 < x + width),
      base = lens.row(pool ? pool.level : item.height - 20), rise = Math.floor(time * 44);
    for (let row = Math.max(0, top + 8); row <= Math.min(frame.height - 1, base + 2); row++) {
      const squeeze = 5 + swing((row + time * 40) * 0.35) * 1.6 + 4 * Math.max(0, 1 - (row - top) / 40);
      for (let i = Math.ceil(squeeze); i < item.width - squeeze; i++) {
        const edge = Math.min(i - squeeze, item.width - 1 - i - squeeze), bend = wave(row * 5 + rise * 3) * 9,
          heat = wave((i + bend) * 6 + row + rise) + 0.7 * wave((i - bend) * 11 - row * 3 - rise * 4) + 0.5 * wave(row * 7 + rise * 7)
          + Math.min(1, edge / 20) - 0.6;
        frame.set(left + i, row, edge < 2 ? fireDark : heat > 1.25 ? fireCore : heat > 0.25 ? fireLight : fire);
      }
    }
    frame.blit(slabPicture(item.width), left, top);
    if (base - top > 30) for (let n = 0; n < 8; n++) { // pingos que escapam da beirada
      const age = (time * 1.5 + n * 0.31) % 1, side = n & 1 ? item.width - 3 : 1;
      frame.rect(left + side + (n & 1 ? 1 : -1) * age * 9, top + 9 + age * age * 60, 2, 3, n % 3 ? fire : fireLight);
    }
  };

  // Crosta fina em cima da lava do tubo: treme, acende e cai
  const drawPlate = (frame, item, stage) => {
    const { time } = stage, isLoose = item.shaking > 0, tremble = isLoose && !item.gone ? Math.round(swing(time * 90)) : 0,
      { fireLight, fireCore, fire, glow, soilLight, soil, soilDark, grassLight, ink } = COLOR;
    eachColumn(frame, item, stage, (x, top, i, width) => {
      const end = Math.min(i, width - 1 - i), thick = 8 + (noise(i >> 2, item.width) & 3) - (end < 4 ? 4 - end : 0),
        crack = noise(i >> 1, 17) > 218;
      for (let k = 0; k < thick; k++)
        frame.set(x + tremble, top + k,
          k > thick - 2 ? fire : crack && k > 1 ? (isLoose ? fireCore : glow) : k < 2 ? grassLight : k < 4 ? soilLight
          : k < thick - 3 ? soil : end < 1 ? ink : soilDark);
      if (isLoose && crack) frame.set(x + tremble, top, fireLight);
    });
  };

  const pumicePicture = cached((width) => drawing(width, 16, (brush) => {
    const half = width / 2, isStone = (x, y) => {
      const side = Math.abs(x + 0.5 - half) / half, round = Math.sqrt(Math.max(0, 1 - side ** 3));
      return side < 1 && y >= Math.round((1 - round) * 5) && y < 5 + Math.round(round * 10); // chata em cima e barriguda embaixo
    };
    for (let y = 0; y < 16; y++) for (let x = 0; x < width; x++) {
      if (!isStone(x, y)) continue;
      const isRim = !isStone(x, y - 1) || !isStone(x - 1, y) || !isStone(x + 1, y) || !isStone(x, y + 1);
      const depth = y / 11 + (x / width - 0.5) * 0.5 + (BAYER[(y & 3) * 4 + (x & 3)] - 8) / 40; // a luz vem de cima, da esquerda
      const body = depth < 0.42 ? COLOR.extra15 : depth < 0.86 ? COLOR.extra16 : COLOR.smoke;
      brush.put(x, y, isRim ? COLOR.ink : !isStone(x, y - 2) ? COLOR.white : body);
    }
    for (let x = 6 + brush.randomInt(4), i = 0; x < width - 8; x += 4 + brush.randomInt(5), i++) { // os furos: escuros, com a beirada clara
      const y = 3 + (i % 3) * 3 + brush.randomInt(2), wide = 1 + brush.randomInt(3);
      if (!isStone(x - 1, y + 2) || !isStone(x + wide, y + 2)) continue;
      for (let k = 0; k < wide; k++) { brush.put(x + k, y, COLOR.smoke); brush.put(x + k, y + 1, COLOR.white); }
    }
  }, width)());
  const drawPumice = (frame, item, { lens }) => frame.blit(pumicePicture(item.width), lens.column(item.x), lens.row(item.height));

  // --- Lava que cai --------------------------------------------------------------------------------------------
  const spoutPicture = cached((width) => drawing(width + 26, 22, (brush) => {
    for (const column of splitColumns(brush.random, width + 26, 9, 14))
      paintColumn(brush.put, brush.random, column, brush.randomInt(4), 11 + brush.randomInt(11), { cap: 2 });
    for (let x = 13; x < width + 13; x++) for (let k = 0; k < 7; k++)
      brush.put(x, k, k < 2 ? COLOR.fireCore : k < 4 ? COLOR.fireLight : COLOR.fire);
  }, width)());

  const drawVeil = (frame, item, stage) => {
    const { lens, time } = stage, { fireCore, fireLight, fire, fireDark } = COLOR,
      left = lens.column(item.x), top = lens.row(item.height + item.tall),
      floor = lens.row(item.height), { width, flow } = item, limit = flow * 256;
    const beat = Math.floor(time * 46), narrow = (1 - Math.min(1, flow * 1.15)) * width * 0.32;
    if (flow > 0.02) for (let i = 0; i < width; i++) {
      const x = left + i, edge = Math.min(i, width - 1 - i) - narrow, own = noise(i, 11) >> 3;
      if (x < 0 || x >= frame.width || edge < 0) continue;
      for (let row = Math.max(0, top); row < Math.min(frame.height, floor); row++) {
        const strand = noise(i >> 1, (row + own - beat) >> 3);
        if ((edge < 2 && strand < 120) || (flow < 0.9 && noise(i >> 2, (row - beat) >> 2) > limit)) continue;
        const at = row * frame.width + x;
        frame.pixels[at] = edge < 3 ? (strand > 170 ? fire : fireDark) : strand > 205 ? fireCore : strand > 110 ? fireLight
          : strand > 40 ? fire : fireDark;
        frame.shade[at] = 0;
      }
      // respingo no pé
      if (flow > 0.3) for (let k = 0; k < 5 + (own >> 1); k++) if (swing(i * 2.7 + k + time * 34) > 0.2)
        frame.set(x, floor - k, k > 6 ? fireLight : fireCore);
    }
    // poça no chão, que esfria quando ela falha
    for (let i = -7; i < width + 7; i++) for (let k = 0; k < 3; k++) if (noise(i + 9, k) < 90 + flow * 140)
      frame.set(left + i, floor + k, k ? fire : flow > 0.3 ? fireLight : fireDark);
    frame.blit(spoutPicture(width), left - 13, top - 4);
    if (flow > 0.05) glow(frame, stage, left + width / 2, floor - item.tall * 0.4, 40 + 76 * flow);
  };

  // Fio de lava na parede do fundo: desce aos degraus, de saliência em saliência, e solta respingos que morrem no caminho.
  // É estreito e apagado, para não se confundir com a cortina, que queima, nem com um cipó
  const threads = new Map();
  const threadOf = ({ x, tall }) => {
    if (threads.has(x)) return threads.get(x);
    const random = createRng(Math.round(x) * 31 + 7), runs = [];
    for (let down = 0, at = 0; down < tall;) {
      const drop = 14 + Math.floor(random() * 34), side = at > 7 ? -1 : at < -7 ? 1 : random() < 0.5 ? -1 : 1,
        next = at + side * (3 + Math.floor(random() * 9));
      runs.push({ from: down, to: Math.min(tall, down + drop), at, next, twig: random() < 0.45 ? 12 + Math.floor(random() * 30) : 0 });
      down += drop; at = next;
    }
    threads.set(x, runs);
    return runs;
  };
  const drawThread = (frame, item, stage) => {
    const { fire, fireDark, fireLight, extra9 } = COLOR, { pixels, shade, width, height } = frame, { lens, time } = stage,
      middle = lens.column(item.x + item.width / 2), top = lens.row(item.height + item.tall), beat = Math.floor(time * 26),
      half = item.width / 2;
    const dab = (x, row, tone, dark) => {
      if (x >= 0 && x < width && row >= 0 && row < height) { pixels[row * width + x] = tone; shade[row * width + x] = dark; }
    };
    if (middle < -40 || middle > width + 40) return;
    for (const { from, to, at, next, twig } of threadOf(item)) {
      if (top + to + twig < 0 || top + from > height) continue;
      const x = middle + at, foot = top + to, left = Math.min(at, next), long = Math.abs(next - at);
      for (let down = from; down < to; down++) { // a queda
        const wide = half * (0.55 + noise(down >> 2, at + 20) / 420), pulse = noise(at + 30, (down - beat) >> 2);
        for (let i = -Math.ceil(wide); i <= wide; i++)
          dab(x + i, top + down, Math.abs(i) > wide - 0.8 ? extra9 : pulse > 214 ? fireLight : pulse > 120 ? fire : fireDark,
            Math.abs(i) > wide - 0.8 ? 2 : 1);
      }
      // o degrau
      if (to < item.tall) for (let i = -2; i <= long + 2; i++) {
        dab(middle + left + i, foot, noise(i + 9, beat >> 2) > 190 ? fireLight : fire, 1);
        dab(middle + left + i, foot + 1, i < 0 || i > long ? extra9 : fireDark, 1);
        dab(middle + left + i, foot + 2, extra9, 2);
      }
      // o que escapa do degrau e esfria
      for (let k = 0; k < twig; k++) if (k < twig * 0.6 || (k & 1))
        dab(x - Math.sign(next - at), foot + 2 + k, k < twig * 0.5 ? fireDark : extra9, 1 + (k > twig * 0.5));
      glow(frame, stage, middle + (at + next) / 2, foot, 24);
    }
    glow(frame, stage, middle, lens.row(item.height), 44);
  };

  // --- Vapor e sopro ---------------------------------------------------------------------------------------------
  // O gás das bocas de enxofre e o que empurra a laje do urubu-rei: da cor da cinza, e claro mesmo no fundo das galerias
  const drawJet = createSteam([COLOR.smoke, COLOR.extra16, COLOR.extra15, COLOR.white], true);

  const drawSteam = (frame, item, { lens, time }) => {
    const middle = lens.column(item.x + item.width / 2), floor = lens.row(item.height), moment = item.moment ?? 0,
      left = item.every - moment;
    const isWarning = !item.blowing && left < 0.6, strength = item.blowing ? Math.min(1, moment * 4, (item.blows - moment) * 5 + 0.35) : 0;
    // boca de enxofre
    for (let i = -11; i <= 11; i++) for (let k = 0; k < 5 - Math.abs(i) * 0.36; k++)
      frame.set(middle + i, floor - k, Math.abs(i) < 4 && k > 1 ? COLOR.ink : (i * 7 + k) % 5 ? COLOR.extra13 : COLOR.extra14);
    drawJet(frame, middle, floor - 6, {
      tall: item.blowing ? item.tall * strength : isWarning ? 34 * (1 - left / 0.6) + 14 : 15, time, pace: item.blowing ? 1.5 : 0.8,
      width: item.blowing ? item.width : isWarning ? 22 : 12, count: item.blowing ? Math.ceil(item.tall / 8) : 6,
    });
    if (item.blowing) for (let n = 0; n < 9; n++) {
      const age = (time * 1.9 + n * 0.23) % 1, x = middle + swing(n * 7) * 9 + swing(n * 5) * age * 12;
      frame.rect(x, floor - age * item.tall * strength, 1, 4 - Math.floor(age * 3), n % 3 ? COLOR.white : COLOR.extra13);
    }
  };

  // A garganta: brasas sempre sobem por ela, de leve; quando sopra, é um rio de ar quente que passa em riscos
  const drawGale = ({ pixels, shade, width, height }, left, top, floor, wide, beat, power) => {
    const { smokeLight, cloudLight, ember } = COLOR;
    for (let i = 0; i < wide; i++) {
      const x = left + i, own = beat + (noise(i >> 1, 5) >> 1), side = Math.min(i, wide - 1 - i);
      if (x < 0 || x >= width || side < 2) continue;
      for (let row = Math.max(0, top); row < Math.min(height, floor); row++) {
        const gust = noise(i >> 1, (row + own) >> 4) + (noise(i >> 3, (row + beat) >> 5) >> 1);
        if (gust < 236 || ((gust - 226) >> 3) * power < BAYER[(row & 3) * 4 + (x & 3)]) continue;
        const at = row * width + x;
        pixels[at] = gust > 344 ? ember : gust > 300 ? cloudLight : smokeLight; if (shade[at] & 7) shade[at]--;
      }
    }
  };

  const drawBreath = (frame, item, stage) => {
    const { lens, time } = stage, left = lens.column(item.x), floor = lens.row(item.height),
      isBlowing = item.state === 'blow', isWarning = item.state === 'warn',
      { fireLight, ember, fireCore, fireDark, soilLight } = COLOR;
    const count = isBlowing ? 70 : isWarning ? 44 : 20, pace = isBlowing ? 1.3 : isWarning ? 0.5 : 0.16,
      tones = [fireLight, ember, fireCore, fireLight];
    if (isBlowing || isWarning)
      drawGale(frame, left + 2, floor - (isBlowing ? Math.min(item.tall, item.clock * 1500) : 60 + item.clock * 120), floor, item.width - 4,
        Math.floor(time * (isBlowing ? 660 : 200)), isBlowing ? 0.9 : 0.5);
    for (let n = 0; n < count; n++) {
      const seat = noise(n, 21) / 256, along = (time * pace * (0.7 + (noise(n, 22) / 256) * 0.6) + noise(n, 23) / 256) % 1,
        x = Math.round(left + 6 + seat * (item.width - 12) + swing(n + along * 40) * 3), y = Math.round(floor - along * item.tall);
      for (let k = 0, length = isBlowing ? 9 + (n & 7) : 1 + (n & 1); k < length; k++)
        frame.set(x, y + k, k > length * 0.6 ? fireDark : tones[n & 3]);
    }
    // pedrinha que cai do alto
    if (isWarning) for (let n = 0; n < 9; n++)
      frame.set(left + (noise(n, 31) % item.width), Math.round(floor - 60 + ((time * 190 + n * 31) % 60)), soilLight);
    glow(frame, stage, left + item.width / 2, floor - 10, isBlowing ? 90 : isWarning ? 60 + swing(time * 50) * 8 : 40);
    if (isBlowing) for (let k = 60; k < item.tall; k += 90) glow(frame, stage, left + item.width / 2, floor - k, 70);
  };

  // Pedra em brasa no ar, com o rastro aceso. "lean" é para que lado fica o rastro
  const drawStone = (frame, x, y, size, lean) => {
    const { fireDark, fire, fireLight, fireCore, ink, rock, rockLight } = COLOR, length = size > 3 ? 30 : 11;
    for (let n = length; n >= 1; n--) { // cauda: cheia perto da pedra, rasgada na ponta
      const up = n / length, flick = swing(n * 5 + y * 0.7) * up * 2.4;
      softDisc(frame, Math.round(x + n * lean * size * 0.3 + flick), Math.round(y - n * size * 0.75), Math.max(1, size * (1.14 - up)),
        up < 0.16 ? fireCore : up < 0.42 ? fireLight : up < 0.74 ? fire : fireDark, up < 0.6 ? 1 : 0.6);
    }
    for (let j = -size; j <= size; j++) for (let i = -size; i <= size; i++) {
      const far = i * i + j * j;
      if (far <= size * size)
        frame.set(x + i, y + j, far > (size - 1) ** 2 ? ink : i - j > size * 0.7 ? rockLight : j > size * 0.4 ? fire : rock);
    }
    if (size > 3) shine(frame, x, y, 40);
  };

  // O estouro dela no chão: fogo, fumaça e lascas. "since" é o tempo desde a batida
  const drawBlast = (frame, left, rowAt, since) => {
    if (since < 0 || since > 1.1) return;
    const { fireCore, fireLight, fire, fireDark, smoke, smokeLight, rockLight } = COLOR, floor = rowAt(0),
      burst = Math.min(1, since / 0.12), fade = 1 - since / 1.1;
    if (since < 0.34) for (let i = -21; i <= 21; i++) {
      const high = (42 - Math.abs(i) * 1.5 + swing(i * 3 + since * 200) * 6) * burst * (1 - since * 1.6), foot = rowAt(i);
      for (let k = 0; k < high; k++)
        frame.set(left + i, foot - k, k < high * 0.3 ? fireCore : k < high * 0.6 ? fireLight : k < high * 0.85 ? fire : fireDark);
    }
    for (let n = 0; n < 9; n++)
      softDisc(frame, Math.round(left + (n - 4) * (4 + since * 7)), Math.round(floor - 8 - since * (22 + (n % 3) * 16)), 4 + since * 8,
        n % 2 ? smoke : smokeLight, fade * 0.8);
    for (let n = 0; n < 8; n++)
      frame.rect(left + (n - 3.5) * 40 * since, floor - (90 + (n % 3) * 50) * since + 260 * since * since, 2, 2,
        n & 1 ? fireLight : rockLight);
    if (since < 0.5) shine(frame, left, floor - 12, 74);
  };

  // --- Bombas em ritmo ------------------------------------------------------------------------------------------------
  // A cratera queimada está sempre lá. No aviso ela acende em volta de uma sombra que cresce, e um fio de fagulhas mostra por
  // onde a pedra vem: do alto, da direita
  const PATH = [130, 330]; // de onde ela entra, contando do ponto da batida
  const drawBomb = (frame, item, stage) => {
    const { lens, world: { ground }, time } = stage, middle = item.x + item.width / 2, { moment, warn } = item,
      { fireDark, fire, fireLight, fireCore, ink, char, charLight, glow } = COLOR;
    const rowAt = (i) => lens.row(floorAt(ground, middle + i, item.height + 24)), left = lens.column(middle),
      warning = moment < warn ? moment / warn : 0, pulse = warning > 0 && swing(time * (18 + warning * 34)) > -0.3;
    for (let i = -26; i <= 26; i++) {
      const row = rowAt(i), far = Math.abs(i), rim = far > 18 ? Math.round(5.4 - Math.abs(far - 21.5) * 1.1 + (noise(i + 30, 3) & 1)) : 0;
      for (let k = -rim; k < (rim ? 3 : 4); k++)
        frame.set(left + i, row + k,
          rim ? (k === -rim ? charLight : noise((i + 30) >> 1, k + 9) > 205 ? glow : char) : k > 2 ? fireDark
          : (i * 5 + k * 3) % 9 === 0 ? glow : char);
      if (!warning || rim) continue;
      const isShade = far < 3 + warning * 15;
      for (let k = 0; k < 3; k++) frame.set(left + i, row + k, isShade ? ink : pulse ? (k ? fire : fireLight) : fireDark);
      if (pulse && far > 14) frame.set(left + i, row - 1, fireLight);
    }
    const floor = rowAt(0), toGo = warn - moment;
    if (warning > 0.08 && toGo > 0.3) for (let n = 0; n < 13; n++) {
      const along = (time * 1.6 + n / 13) % 1;
      if (noise(n, 71) < 90 + warning * 200)
        frame.rect(left + (1 - along) * PATH[0] + swing(n * 5) * 3, floor - (1 - along) * PATH[1], n & 1 ? 1 : 2, 3,
          n % 3 ? fire : fireLight);
    }
    if (warning) shine(frame, left, floor - 6, 30 + 26 * warning);
    if (toGo > 0 && toGo < 0.62)
      drawStone(frame, Math.round(left + (toGo / 0.62) * PATH[0]), Math.round(floor - 8 - (toGo / 0.62) * PATH[1]), 7, 1.3);
    if (toGo <= 0) drawBlast(frame, left, rowAt, -toGo);
    if (toGo <= 0 && toGo > -1.6) for (let n = 0; n < 7; n++)
      frame.set(left - 14 + n * 5, rowAt(-14 + n * 5) + (n & 1), toGo > -0.8 ? fireCore : fireLight);
  };

  // --- Pedra em brasa que rola ------------------------------------------------------------------------------------------
  // A cor de um ponto dela, contado do meio, com o giro [cosseno, seno]; 0 fora dela. O contorno é torto, para o giro aparecer
  const emberTone = (i, j, radius, [turnX, turnY]) => {
    const { ink, rockLight, rock, rockDark, extra3, fireLight, fireCore, fire, fireDark } = COLOR, far = i * i + j * j;
    const own = i * turnX + j * turnY, other = j * turnX - i * turnY, bump = radius + swing(own * 0.55 + 3) * swing(other * 0.5) * 1.6;
    if (far > bump * bump) return 0;
    const edge = bump - 1.5, u = own + swing(other * 0.7) * 1.7, v = other + swing(own * 0.6 + 4) * 1.7,
      seam = Math.min(Math.abs(u - 5), Math.abs(u + 6), Math.abs(v - 4), Math.abs(v + 6)),
      light = i * 0.7 - j * 0.8 + (noise((own + 40) >> 1, (other + 40) >> 1) - 128) / 34;
    if (far > edge * edge) return ink;
    if (seam < 1.7 && noise((own + 64) >> 2, (other + 64) >> 2) > 88)
      return seam < 0.4 && far < 90 ? fireCore : seam < 0.75 ? fireLight : j > 3 ? fire : fireDark;
    return light > 8 ? rockLight : light > -3 ? rock : light > -10 ? rockDark : extra3;
  };
  const drawEmber = (frame, item, stage) => {
    const { lens, time } = stage, radius = item.size / 2, middleX = Math.round(lens.column(item.x + radius)),
      middleY = Math.round(lens.row(item.height + radius)), { ink, rockLight, rock } = COLOR;
    const turn = [Math.cos(item.spin), Math.sin(item.spin)];
    for (let j = -radius - 1; j <= radius + 1; j++) for (let i = -radius - 1; i <= radius + 1; i++) {
      const tone = emberTone(i, j, radius, turn);
      if (tone) frame.set(middleX + i, middleY + j, tone);
    }
    if (item.awake) for (let n = 0; n < 6; n++) { // cascalho que pula na frente e poeira atrás
      const age = (time * 2.2 + n * 0.41) % 1, ahead = 22 + n * 12 + age * 12, x = middleX - ahead,
        floor = lens.row(floorAt(stage.world.ground, item.x + radius - ahead, item.height + 40)), size = 3 - (n & 1);
      frame.rect(x, floor - 2 - Math.round(Math.abs(swing(age * 8)) * (8 - n)), size, size, ink);
      frame.rect(x, floor - 3 - Math.round(Math.abs(swing(age * 8)) * (8 - n)), size, 2, n & 1 ? rock : rockLight);
      softDisc(frame, middleX + 16 + n * 7, middleY + radius - 5 - Math.round(age * 9), 3 + age * 4, COLOR.smokeLight, 0.6 * (1 - age));
    }
    shine(frame, middleX, middleY, 46);
  };

  // A que partiu a crista e entalou embaixo do rombo: a mesma pedra, maior, calçada pelo entulho. É o remendo que a bola quebra
  const paintStuck = ({ raster }, dice) => {
    const { width, height } = raster, radius = width / 2 - 1, scale = 16 / radius, middleY = GROUND_LINE + (height - GROUND_LINE) * 0.47;
    const shapes = createShapes((x, y, color) => raster.set(Math.round(x), Math.round(y), color));
    const tones = [[COLOR.soilLight, COLOR.soil, COLOR.soilDark], [COLOR.rockLight, COLOR.rock, COLOR.rockDark]];
    raster.pixels.fill(0);
    for (let n = 0; n < 34; n++) { // o entulho, mais alto nos cantos: cacos de coluna e terra
      const side = dice.random() * 2 - 1, x = width / 2 + side * (width / 2 - 2), size = 2 + dice.random() * 3;
      const y = middleY + radius * (0.5 + (1 - Math.abs(side)) * 0.42 + dice.random() * 0.4);
      paintLump(shapes, x, y, size * 1.2, size, tones[n % 3 ? 1 : 0]);
    }
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const tone = emberTone((x + 0.5 - width / 2) * scale, (y - middleY) * scale, 16, [0.83, 0.56]);
      if (tone) raster.set(x, y, tone);
    }
  };

  // --- Pilares --------------------------------------------------------------------------------------------------------------
  // Feixe de colunas embaixo de uma plataforma. Ao ar livre ele é um plano atrás, um tom mais escuro; dentro da cratera, encosta no chão
  const DARKER = Uint8Array.from({ length: 256 }, (_, color) => color);
  for (const [from, to] of [['rockLight', 'rock'], ['rock', 'rockDark'], ['rockDark', 'extra3']]) DARKER[COLOR[from]] = COLOR[to];
  const paintPillar = ({ width, tall, far }) => {
    const picture = drawing(width + SIDE * 2, tall, paintBundle(width), width)(), { pixels } = picture;
    if (far) for (let i = 4 * picture.width; i < pixels.length; i++) pixels[i] = DARKER[pixels[i]];
    return picture;
  };
  // São grandes: os de uma fase esperam a vez, um por quadro, antes de ela abrir. No meio da corrida cada um daria um tranco
  const pillars = new Map(), awaited = new Map(), pillarKey = ({ width, tall, far }) => `${width}/${tall}/${far ? 1 : 0}`;
  const pillarPicture = (item) => {
    const key = pillarKey(item);
    if (!pillars.has(key)) pillars.set(key, paintPillar(item));
    return pillars.get(key);
  };
  const expectPillar = (item) => { if (!pillars.has(pillarKey(item))) awaited.set(pillarKey(item), item); };
  const paintNextPillar = () => {
    const [next] = awaited;
    if (!next) return false;
    awaited.delete(next[0]);
    pillarPicture(next[1]);
    return true;
  };
  const drawPillar = (frame, item, { lens }) => frame.blit(pillarPicture(item), lens.column(item.x) - SIDE, lens.row(item.height));

  return {
    swing, wave, noise, glow, drawFountain, drawStone, drawBlast, expectPillar, paintNextPillar, plugs: { entalada: paintStuck },
    skins: {
      'vulcao-laje': drawSlab, 'vulcao-embolo': drawPiston, 'vulcao-placa': drawPlate, 'vulcao-pomes': drawPumice,
      'vulcao-cortina': drawVeil, 'vulcao-fio': drawThread,
      'vulcao-vapor': drawSteam, 'vulcao-sopro': drawBreath, 'vulcao-bomba': drawBomb, 'vulcao-pedra': drawEmber,
      'vulcao-pilar': drawPillar,
    },
  };
})();
