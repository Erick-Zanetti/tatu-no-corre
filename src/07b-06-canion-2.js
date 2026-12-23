/* =====================================================================================================
   ENGENHOCAS DO CÂNION: quedas d'água, a bruma que levanta a bola, toras, ponte de corda e o que mais se mexe por lá
   A ficha da fase (08c-06) põe esta tabela junto das outras engenhocas, com addGadgets. As "canion..." são só desta fase.
   ===================================================================================================== */

const ENGENHOCAS_CANION = (() => {
  const { abs, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
  const lazy = (make) => { let made; return () => (made ??= make()); }; // desenho feito só na primeira vez em que aparece

  // Números sorteados uma vez só: rnd(n, k) é sempre o mesmo para o mesmo par
  const DRAWN = (() => { const random = createRng(606); return Float32Array.from({ length: 1024 }, () => random()); })();
  const rnd = (n, k = 0) => DRAWN[(n * 5 + k * 197) & 1023];

  // --- Água caindo ------------------------------------------------------------------------------------------

  // Folha d'água que rola sem emenda: fios em pé que clareiam e escurecem aos poucos. "gaps" é a parte que fica vazia, por onde se vê o
  // que está atrás; "tones" vai do escuro ao claro
  const SHEET = { width: 64, height: 256 };
  const waterSheet = (seed, gaps, tones, contrast = 1) => lazy(() => {
    const { width, height } = SHEET, sheet = new Raster(width, height), random = createRng(seed);
    const field = (columns, rows) => { // manchas compridas, que casam em cima com embaixo
      const cells = Array.from({ length: columns * rows }, () => random()), wide = width / columns, tall = height / rows;
      return (x, y) => {
        const column = floor(x / wide), row = floor(y / tall);
        return lerp(cells[row * columns + column], cells[((row + 1) % rows) * columns + column], smoothstep(y / tall - row));
      };
    };
    const strands = field(32, 5), threads = field(64, 14), broad = field(8, 4);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const level = (strands(x, y) * 0.42 + threads(x, y) * 0.34 + broad(x, y) * 0.24 - 0.5) * contrast + 0.5;
      if (level > gaps) sheet.set(x, y, ramp(x, y, ((level - gaps) / (1 - gaps)) * tones.length, tones, 0.25));
    }
    return sheet;
  });
  const SHEETS = {
    thick: waterSheet(
      5, -1,
      [COLOR.poolDark, COLOR.poolDark, COLOR.poolDark, COLOR.poolDark, COLOR.poolMid, COLOR.poolMid, COLOR.poolLight, COLOR.poolShine], 1.9
    ),
    thin: waterSheet(8, 0.5, [COLOR.poolMid, COLOR.poolLight, COLOR.poolLight, COLOR.poolShine], 1.6),
    streaks: waterSheet(3, 0.76, [COLOR.poolShine, COLOR.white, COLOR.white], 1.5),
  };

  // Tufos de espuma, de 0 a 11 px de raio, claros em cima e azulados embaixo
  const FOAM = lazy(() => Array.from({ length: 12 }, (_, radius) => {
    const puff = new Raster(radius * 2 + 1, radius * 2 + 1);
    for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
      if (x * x + y * y <= radius * radius + 0.6) {
        puff.set(x + radius, y + radius, y - x * 0.5 > radius * 0.55 ? COLOR.poolLight : COLOR.white);
      }
    }
    return puff;
  }));
  const drawFoam = (frame, x, y, radius) => {
    const puff = FOAM()[clamp(round(radius), 0, 11)]; frame.blit(puff, x - puff.width / 2, y - puff.height / 2);
  };

  // Espuma que ferve no pé de uma queda, com gotas que saltam: mais alta quanto mais larga é a queda
  const drawBoil = (frame, left, width, foot, time) => {
    const force = clamp(width / 34, 0.4, 1);
    for (let n = 0; n < width / 6 + 1 + force * 2; n++) {
      const sway = sin(time * (2.4 + rnd(n, 3) * 2) + n * 1.9), size = (3 + rnd(n, 7) * 4 + sway * 1.2) * force;
      drawFoam(frame, left - 6 * force + n * 6 + sway * 2, foot - size * 0.35, size);
    }
    for (let n = 0; n < width / 5; n++) {
      const along = wrap(time * (0.9 + rnd(n, 2) * 0.6) + rnd(n, 11), 1), side = rnd(n, 5) * 2 - 1;
      const x = round(left + width / 2 + side * (width / 2 + 18 * along * force));
      const y = round(foot - sin(along * PI) * (12 + rnd(n, 6) * 20) * force);
      frame.set(x, y, COLOR.white); frame.set(x, y + 1, COLOR.poolLight);
    }
  };

  // Queda d'água. "lip" 1: a água vem da esquerda e se curva na beirada; -1: vem da direita; 0: de trás. "thin" deixa ver através.
  // Perto do tatu ela fica rala, para ele não sumir lá atrás
  const canionQueda = {
    create: ({ x, y, width = 40, tall = 120, thin = false, lip = 1, foot = true, far = false }) => ({
      x, width, tall, height: y, thin, lip, foot, far,
    }),
    draw: (frame, item, { lens, time, world: { hero } }) => {
      const left = lens.column(item.x), top = lens.row(item.height + item.tall), foot = lens.row(item.height) + 2;
      const sheet = SHEETS[item.thin ? 'thin' : 'thick']().pixels, streaks = SHEETS.streaks().pixels, { poolShine } = COLOR;
      const slow = lens.base + floor(time * 290), fast = lens.base + floor(time * 430), seat = round(item.x);
      const { pixels, shade, width, height } = frame, from = max(0, -left), to = min(item.width, width - left);
      const heroX = lens.column(hero.x) - left, heroY = lens.row(hero.y + 13);
      const crests = Array.from({ length: item.width }, (_, i) => { // onde a água começa em cada coluna: ela se curva na beirada
        const across = i / item.width;
        return round(top + (item.lip > 0 ? across ** 2 * 11 : item.lip < 0 ? (1 - across) ** 2 * 7 : (across * 2 - 1) ** 2 * 5));
      });
      for (let row = max(0, top), last = min(height, foot); row < last; row++) {
        const calm = ((row - slow) & 255) << 6, quick = ((row - fast) & 255) << 6, dots = (row & 3) << 2, tear = ((row - slow) >> 3) * 7;
        const down = row - heroY, near = 640 - down * down * 0.8, start = row * width + left;
        for (let i = from; i < to; i++) {
          const crest = crests[i], column = (i + seat) & 63, across = i - heroX;
          if (row < crest || ((i < 3 || i > item.width - 4) && (tear + i * 5 & 7) < 3 && row > crest + 6)) continue;
          if (across * across < near && BAYER[dots + ((left + i) & 3)] > 3) continue;
          const color = row < crest + 2 ? poolShine : streaks[quick + column] || sheet[calm + column];
          if (color) { pixels[start + i] = color; shade[start + i] = 0; }
        }
      }
      if (item.foot && foot > -30 && foot < height + 40) drawBoil(frame, left, item.width, foot, time);
    },
    front: true,
  };

  // --- Bruma ---------------------------------------------------------------------------------------------------

  // Vapor: um desenho só, que casa consigo mesmo dos quatro lados. "density" diz, de 0 a 15, quanto há em cada ponto, e "tones", a cor:
  // clara do lado do sol, que vem da direita, e azulada nas dobras
  const VAPOR = { width: 128, height: 256 };
  const vapor = lazy(() => {
    const { width, height } = VAPOR, random = createRng(41), size = width * height;
    const lumps = (columns, rows) => { // ruído macio dobrado ao meio: novelos redondos, separados por dobras finas
      const cells = Float32Array.from({ length: columns * rows }, () => random()), wide = width / columns, tall = height / rows;
      const cell = (i, j) => cells[(j % rows) * columns + (i % columns)];
      return (x, y) => {
        const i = floor(x / wide), j = floor(y / tall), tx = smoothstep(x / wide - i), ty = smoothstep(y / tall - j);
        return abs(lerp(lerp(cell(i, j), cell(i + 1, j), tx), lerp(cell(i, j + 1), cell(i + 1, j + 1), tx), ty) * 2 - 1);
      };
    };
    const body = lumps(4, 6), folds = lumps(8, 12), wisps = lumps(16, 20), lean = lumps(3, 4);
    const raw = new Float32Array(size);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const bend = x + lean(x, y) * 14; raw[y * width + x] = body(bend, y) * 0.55 + folds(bend, y) * 0.32 + wisps(bend, y) * 0.2;
    }
    const density = new Uint8Array(size), tones = new Uint8Array(size), sorted = Float32Array.from(raw).sort();
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const at = y * width + x, value = raw[at], lit = value - raw[((y + height - 3) % height) * width + ((x + 3) % width)];
      let rank = 0; for (let step = size >> 1; step; step >>= 1) if (sorted[min(size - 1, rank + step)] < value) rank += step;
      density[at] = (rank / size) * 16; // todas as forças aparecem na mesma medida
      tones[at] = lit > -0.05 ? COLOR.white : lit > -0.14 ? COLOR.cloud : COLOR.cloudDark;
    }
    return { density, tones };
  });

  // Pinta vapor num retângulo da tela. "sides" e "rows" dizem quanto há a mais ou a menos em cada coluna e em cada linha (de -16 a 16);
  // "slide" e "rise", quantos pixels o desenho já andou para o lado e para cima
  const drawVapor = (frame, left, top, sides, rows, slide, rise) => {
    const { density, tones } = vapor(), { pixels, shade, width, height } = frame;
    const from = max(0, -left), to = min(sides.length, width - left), last = min(rows.length, height - top);
    for (let j = max(0, -top); j < last; j++) {
      const line = ((j + top + rise) & 255) << 7, start = (j + top) * width + left, dots = ((j + top) & 3) << 2, amount = rows[j];
      for (let i = from; i < to; i++) {
        const at = line + ((i + slide) & 127);
        if (density[at] + sides[i] + amount > BAYER[dots + ((left + i) & 3)] + 16) { pixels[start + i] = tones[at]; shade[start + i] = 0; }
      }
    }
  };
  // Some aos poucos nas duas pontas: 0 no meio, até "most" na beirada. "soft" é a parte de cada lado em que isso acontece
  const fading = (length, soft, most) => Float32Array.from({ length }, (_, i) => {
    const near = min(i + 1, length - i) / (length * soft);
    return near < 1 ? -most * (1 - near) ** 1.4 : 0;
  });

  // A mecânica da fase. Enrolado, o tatu é leve e redondo: a bruma o levanta, girando. Aberto, ele cai como em qualquer lugar. No chão,
  // só o levanta parado ou devagar, para não tirar da linha quem vem rolando. "front" é só o véu que passa na frente dele; "drift", o
  // quanto a bruma se espalha para cada lado da coluna de vento: pouco, dentro de uma fenda
  const canionBruma = {
    create: ({ x, y, width, tall, rise = 300, front = false, drift = 18 }) => ({
      x, width, height: y, tall, rise, front, drift, sides: fading(width + 2 * drift, 0.32, 15),
      rows: fading(tall + 24, 0.2, 13).map((level) => level + (front ? 7 : 17)), // o véu da frente é bem mais ralo
    }),
    boxes: ({ front, x, width, height, tall }) => (front ? [] : [{ x, y: -height - tall, width, height: tall }]),
    touch: (hero, { rise }, { dt }) => {
      if (!isCurled(hero) || hero.wet || hero.stumble > 0 || (hero.grounded && abs(hero.vx) > 150)) return {};
      const vy = approach(max(hero.vy, -240), rise, (CONFIG.jump.gravity + 1500) * dt);
      return {
        hero: {
          ...hero, vy, grounded: false, fastFalling: false, rolling: true, rollTime: TUCK_TIME, coyote: 0, spin: hero.spin + 9 * dt,
          leapFrom: -Infinity,
        }
      };
    },
    draw: (frame, item, { lens, time }) => {
      const left = lens.column(item.x) - item.drift, foot = lens.row(item.height), seed = round(item.x);
      const speed = item.front ? 150 : 96, sway = round(sin(time * 0.7 + seed) * min(5, item.drift / 3));
      const slide = seed + (item.front ? 40 : 0), rise = floor(time * speed) - lens.base;
      drawVapor(frame, left + sway, foot - item.tall - 20, item.sides, item.rows, slide, rise);
      if (item.front) return;
      for (let n = 0; n < item.width / 9; n++) { // riscos que sobem depressa: é vento, e leva
        const along = wrap(time * (190 + rnd(n, 8) * 90) / item.tall + rnd(n, seed + 5), 1),
          x = round(left + item.drift + rnd(n, seed + 7) * item.width), y = round(foot - along * item.tall);
        for (let k = 0; k < 14; k += k > 5 ? 2 : 1) frame.set(x, y + k, COLOR.white);
      }
    },
  };

  // Névoa deitada, que passeia devagar na beira das quedas grandes. Só enfeite
  const canionNevoa = {
    create: ({ x, y, width, tall = 30, amount = 0 }) => ({
      x, width, height: y, tall, sides: fading(width, 0.4, 15),
      rows: Float32Array.from({ length: tall * 2 }, (_, j) => amount + 17 - (1 - j / (tall * 2)) * 24), // mais densa embaixo
    }),
    draw: (frame, { x, height, tall, sides, rows }, { lens, time }) => {
      const slide = round(x) - floor(time * 9), rise = floor(time * 7) - lens.base;
      drawVapor(frame, lens.column(x), lens.row(height) + 3 - tall * 2, sides, rows, slide, rise);
    },
    front: true,
  };

  // Arco-íris fraquinho na bruma: um ponto em cada quatro
  const rainbowOf = (radius) => {
    const bow = new Raster(radius * 2 + 1, radius),
      bands = [COLOR.bloom, COLOR.fungus, COLOR.canaryLight, COLOR.leafLight, COLOR.poolLight, COLOR.hatPetal];
    for (let y = 0; y < radius; y += 2) for (let x = (y >> 1) & 1; x < bow.width; x += 2) {
      bow.set(x, y, bands[floor((radius - Exact.hypot(x - radius, radius - y)) / 4)] ?? 0);
    }
    return bow;
  };
  const canionArcoIris = {
    create: ({ x, y, radius = 120 }) => ({ x: x - radius, width: radius * 2, height: y, picture: rainbowOf(radius) }),
    draw: (frame, { x, picture, height }, { lens }) => frame.blit(picture, lens.column(x), lens.row(height) - picture.height),
  };

  // --- O que ajuda a passar ---------------------------------------------------------------------------------------

  // Tora solta na correnteza: nasce boiando em "x", desce até "to" e dali é engolida ou despenca "falls" px, na queda seguinte
  const canionTora = {
    create: ({ x, to, y, width = 64, speed = 110, phase = 0, falls = 0 }) => ({
      x, width, height: y, home: y, from: x, to, speed, phase, falls, depth: 0, vx: speed, hidden: false,
    }),
    solid: ({ hidden, x, width, height, vx }) => (hidden ? null : { x, width, top: height, through: true, vx }),
    step: (item, { hero, time }, dt) => {
      const { from, to, speed, phase, home, falls } = item, span = to - from + 240, along = wrap(time * speed + phase * span, span),
        late = max(0, from + along - to) / speed;
      const depth = approach(item.depth, isStandingOn(hero, item) ? 7 : 0, 40 * dt), rising = max(0, 1 - along / 60) * 34;
      const height = home - depth - rising - 750 * late * late;
      return {
        ...item, x: min(from + along, to + late * speed * 0.6), height, depth, hidden: height < home - falls - 40 || rising > 12,
        vx: speed,
      };
    },
    draw: (frame, item, { lens, time }) => {
      if (item.hidden) return;
      const left = lens.column(item.x), top = lens.row(item.height) + round(sin(time * 2.2 + item.phase * 9) * 0.8),
        turn = floor(time * 5);
      for (let i = 0; i < item.width; i++) {
        const end = min(i, item.width - 1 - i), cut = item.width - i < 7;
        for (let k = end < 1 ? 3 : end < 2 ? 1 : 0; k < (end < 1 ? 9 : end < 2 ? 11 : 12); k++) {
          const isRim = k === 0 || k === 11 || end === 0, bark = grain(i >> 2, (k + turn) % 24) > 0.72;
          const wood = cut ? (hypot((item.width - i - 3.5) * 1.6, k - 5.5) % 3 < 1.4 ? COLOR.logLight : COLOR.log)
            : k < 2 ? COLOR.logLight : bark ? COLOR.logDark : k < 8 ? COLOR.log : COLOR.logDark;
          frame.set(left + i, top + k, isRim ? COLOR.ink : wood);
        }
        // musgo
        if (i > 8 && i < 26) {
          frame.set(left + i, top, i % 3 ? COLOR.leafLight : COLOR.leaf); frame.set(left + i, top + 1, COLOR.leaf);
          if (i % 4 === 1) frame.set(left + i, top + 2, COLOR.leafDark);
        }
      }
    },
  };

  // Tábua da ponte de corda: igual ao piso que esfarela, só que range antes e balança
  const canionTabua = {
    create: ({ x, y, width = 46, hold = 0.45, back = 3.5 }) => ({ x, width, height: y, home: y, hold, back, shaking: 0, gone: 0, vy: 0 }),
    solid: (item) => GADGETS.crumble.solid(item),
    step: (item, world, dt) => GADGETS.crumble.step(item, world, dt),
    draw: (frame, item, { lens, time }) => {
      if (item.gone > 0.9) return;
      const left = lens.column(item.x) + (item.shaking > 0 && !item.gone ? round(sin(time * 60)) : 0),
        top = lens.row(item.height), tilt = item.gone ? item.gone * 0.9 : 0;
      for (let i = 0; i < item.width; i++) {
        const drop = round((i - item.width / 2) * tilt), board = floor(i / 12), isGap = i % 12 === 11;
        for (let k = 0; k < 6; k++) {
          if (isGap && k > 0) continue;
          frame.set(
            left + i, top + k + drop,
            k === 5 ? COLOR.ink : k < 1 ? COLOR.logLight : grain((i >> 2) + board * 9, k) > 0.7 ? COLOR.logDark : COLOR.log
          );
        }
      }
    },
  };

  // Cordas de uma ponte, de um poste ao outro: corrimão, corda do piso e os tirantes. Com "loose" a ponta de lá se rompeu e fica
  // pendurada no vão; com -1, é a de cá
  const canionCorda = {
    create: ({ x, to, y, end = y, sag = 14, rail = 30, loose = 0 }) => ({ x, width: to - x, height: y, end, sag, rail, loose }),
    draw: (frame, item, { lens, time }) => {
      const { x, width, height, end, sag, rail, loose } = item, left = lens.column(x), sway = sin(time * 1.3 + x) * 1.2;
      const level = (i) => lerp(height, end, i / width) - sag * 4 * (i / width) * (1 - i / width) - sin((i / width) * PI) * sway;
      // o corrimão cai na ponta rompida
      const fray = (i) => (loose > 0 ? max(0, i / width - 0.8) * 60 : loose < 0 ? max(0, 0.2 - i / width) * 60 : 0);
      for (let i = 0; i <= width; i++) {
        const deck = lens.row(level(i)), top = lens.row(level(i) + rail - sin((i / width) * PI) * 5 - fray(i)), twist = i % 5 < 3;
        frame.set(left + i, deck + 1, twist ? COLOR.fieldLight : COLOR.logDark);
        frame.set(left + i, top, twist ? COLOR.extra1 : COLOR.logDark); frame.set(left + i, top + 1, COLOR.logDark);
        if (i % 25 === 12) for (let row = top + 2; row < deck + 1; row++) {
          frame.set(left + i, row, (row & 3) < 3 ? COLOR.logLight : COLOR.logDark);
        }
      }
      for (const [i, isLoose] of [[0, loose < 0], [width, loose > 0]]) {
        const column = left + i, foot = lens.row(level(i));
        if (isLoose) { // tábuas penduradas pela corda
          for (let k = 0; k < 46; k++) {
            const lean = round(sin(time * 1.7 + k * 0.05) * k * 0.08);
            frame.set(column + lean, foot + k, k % 5 < 3 ? COLOR.extra1 : COLOR.logDark);
            if (k % 15 > 10) for (let j = -7; j < 8; j++) {
              frame.set(column + lean + j, foot + k, k % 15 === 11 ? COLOR.logLight : k % 15 === 14 ? COLOR.ink : COLOR.log);
            }
          }
          continue;
        }
        frame.rect(column - 4, foot - rail - 7, 8, rail + 12, COLOR.ink); frame.rect(column - 3, foot - rail - 6, 6, rail + 11, COLOR.log);
        frame.rect(column + 1, foot - rail - 6, 2, rail + 11, COLOR.logLight); frame.rect(column - 4, foot - rail - 2, 8, 4, COLOR.extra1);
        frame.rect(column - 4, foot - rail + 1, 8, 1, COLOR.logDark);
      }
    },
  };

  // Escorrega: lâmina d'água numa ladeira polida. Quem pisa nela desce sentado, cada vez mais depressa
  const canionEscorrega = {
    create: ({ x, to, on, pull = 700, most = 430 }, ground) => {
      const floors = Float32Array.from({ length: to - x }, (_, i) => floorAt(ground, x + i, on)), spots = [];
      for (let at = 0; at < to - x; at += 24) {
        spots.push({ x: x + at, y: -floors[min(floors.length - 1, at + 12)] - 26, width: 24, height: 30 });
      }
      return { x, width: to - x, height: floors[0], floors, pull, most, spots };
    },
    boxes: ({ spots }) => spots,
    touch: (hero, { pull, most }, { dt }) => {
      if (!hero.grounded || hero.rolling || hero.vx >= most || hero.stumble > 0) return {};
      return { hero: { ...hero, vx: min(most, hero.vx + pull * dt) } };
    },
    draw: (frame, { x, width, floors }, { lens, time, world: { hero } }) => {
      const left = lens.column(x), run = floor(time * 260);
      for (let i = max(0, -left); i < min(width, frame.width - left); i++) {
        const row = lens.row(floors[i]);
        for (let k = -2; k < 7; k++) {
          const flow = grain((i - run) >> 3, k),
            color = k < -1 ? (flow > 0.6 ? COLOR.white : 0) : k < 1 ? (flow > 0.4 ? COLOR.white : COLOR.poolLight)
              : flow > 0.75 ? COLOR.poolLight : k < 4 ? COLOR.poolMid : flow > 0.35 ? COLOR.poolDark : 0;
          if (color) {
            frame.set(left + i, row + k, color);
            if (row + k >= 0 && row + k < frame.height) frame.shade[(row + k) * frame.width + left + i] = 0;
          }
        }
      }
      if (hero.grounded && hero.x > x && hero.x < x + width && hero.vx > 120) for (let n = 0; n < 9; n++) { // esteira de respingos
        const along = wrap(time * 2.6 + rnd(n, 1), 1);
        drawFoam(
          frame, lens.column(hero.x) - 6 - along * 34, lens.row(hero.y) - sin(along * PI) * (6 + rnd(n, 4) * 13),
          1 + (1 - along) * 2.4
        );
      }
    },
  };

  // --- Coisas do lugar -------------------------------------------------------------------------------------------------

  // Desenho grande preso ao mapa pelo canto de cima, atrás do terreno: agulha, arco de pedra
  const canionFundo = {
    create: ({ x, y, sprite, flip = false }) => ({ x, width: SPRITES[sprite].width, height: y, sprite, flip, far: true }),
    draw: (frame, { x, height, sprite, flip }, { lens }) => (
      frame.blit(flip ? mirrorOf(SPRITES[sprite]) : SPRITES[sprite], lens.column(x), lens.row(height))
    ),
  };

  // Mergulho: quem chega de mais de uns 120 px de altura levanta uma coroa d'água. Pulinho de nadador não conta
  const canionMergulho = {
    create: ({ x, y, width, power = 1 }) => ({ x, width, height: y, power, bursts: [] }),
    boxes: ({ x, width, height }) => [{ x, y: -height - 4, width, height: 26 }],
    step: (item, _, dt) => {
      if (!item.bursts.length) return item;
      return { ...item, bursts: item.bursts.map((burst) => ({ ...burst, age: burst.age + dt })).filter(({ age }) => age < 1.3) };
    },
    touch: (hero, item) => {
      if (hero.vy > -600 || item.bursts.some(({ age }) => age < 0.4)) return {};
      return {
        item: { ...item, bursts: [...item.bursts, { x: hero.x, age: 0, power: item.power * min(1, -hero.vy / 720) }] },
        events: [{ type: 'gush', at: { x: hero.x, y: item.height }, skin: 'mergulho' }],
      };
    },
    draw: (frame, { height, bursts }, { lens }) => {
      const foot = lens.row(height);
      for (const { x, age, power } of bursts) {
        const middle = lens.column(x), rise = (n) => (150 + rnd(n, 3) * 190) * power, spread = 26 + age * 60;
        for (let n = 0; n < 34; n++) { // coroa: gotas grandes que sobem em leque e caem
          const side = (n / 33) * 2 - 1, up = rise(n) * age * (1 - abs(side) * 0.35) - 330 * age * age;
          if (up > -4) {
            drawFoam(frame, middle + side * spread * (0.7 + rnd(n, 8) * 0.5), foot - up, 3.6 * (1 - age / 1.3) + rnd(n, 5) * 1.6);
          }
        }
        const plume = 118 * power * sin(min(1, age / 0.75) * PI); // coluna do meio, que vem depois
        for (let k = 0; k < plume; k += 3) {
          drawFoam(frame, middle + sin(k * 0.3 + age * 9) * 2, foot - k, 5.5 * (1 - k / (plume + 14)) + 1);
        }
        // anel de espuma
        for (let i = -round(spread * 1.5); i <= spread * 1.5; i++) {
          if ((i & 3) !== 0) frame.set(middle + i, foot - 1 + round(sin(i * 0.4 + age * 20)), COLOR.white);
        }
      }
    },
    front: true,
  };

  // Sumidouro: o rio gira em espuma e entra na pedra
  const canionSumidouro = {
    create: ({ x, y, width = 90 }) => ({ x: x - width / 2, width, height: y }),
    draw: (frame, { x, width, height }, { lens, time }) => {
      const middle = lens.column(x + width / 2), foot = lens.row(height);
      for (let n = 0; n < 40; n++) {
        const along = wrap(time * 0.42 + rnd(n, 4), 1), angle = n * 2.4 + time * 2.2 + along * 7, far = (1 - along) * (width / 2);
        const column = round(middle + cos(angle) * far),
          row = round(foot + 3 + sin(angle) * far * 0.12 + along * along * 16);
        for (let i = 0; i < 4 - along * 3; i++) frame.set(column + i, row, n % 3 ? COLOR.white : COLOR.poolLight);
      }
      for (let n = 0; n < 7; n++) drawFoam(frame, middle - width / 2 + n * (width / 6), foot + 1, 2.4 + sin(time * 3 + n * 2) * 1.2);
    },
    front: true,
  };

  // Plantas do fundo, que pendem para onde a água vai: "count" folhas espalhadas em "width"
  const canionAlga = {
    create: ({ x, width = 60, count = 7, tall = 44, on }, ground) => {
      const blades = Array.from({ length: count }, (_, n) => {
        const at = x + (rnd(n, 3) - 0.5) * width;
        return { at, foot: floorAt(ground, at, on), long: tall * (0.45 + rnd(n + round(x), 4) * 0.6), n };
      });
      return { x: x - width / 2 - 16, width: width + 32, height: blades[0].foot, blades };
    },
    draw: (frame, { blades }, { lens, time }) => {
      for (const { at, foot, long, n } of blades) for (let k = 0; k < long; k++) {
        const share = k / long, sway = sin(time * 1.1 + n * 1.3 - share * 2.6) * share * 7 + share * share * 9,
          half = round((1 - share) * 2.2), x = lens.column(at + sway), y = lens.row(foot + k);
        for (let i = -half; i <= half; i++) frame.set(x + i, y, i > 0 ? COLOR.leafLight : i < 0 ? COLOR.leafDark : COLOR.leaf);
        if (k % 9 === 4 && share < 0.8) for (let i = 1; i < 6; i++) {
          frame.set(x + half + i, y - (i >> 1), COLOR.leafLight); frame.set(x - half - i, y - (i >> 1), COLOR.leaf);
        }
      }
    },
  };

  // Luz que entra na água em faixas inclinadas e vai se apagando. "deep" é até onde ela chega
  const canionRaio = {
    create: ({ x, y, width = 300, deep = 180 }) => ({ x, width, height: y, deep }),
    draw: (frame, { x, width, height, deep }, { lens, time }) => {
      const left = lens.column(x), top = lens.row(height), { pixels, width: wide } = frame, last = min(frame.height, top + deep);
      const { poolDark: dark, poolMid: middle, poolLight: light } = COLOR;
      for (let n = 0; n < width / 46; n++) {
        const start = left + n * 46 + rnd(n, 9) * 26, beam = 7 + rnd(n, 10) * 13, force = 7 + sin(time * 0.6 + n * 2.3) * 4;
        for (let row = max(0, top + 3); row < last; row++) {
          const away = row - top, most = force * (1 - away / deep), from = round(start - away * 0.42), seat = row * wide;
          const first = max(0, from), to = min(wide, from + beam + away * 0.05), dots = (row & 3) << 2;
          for (let dot = 0; dot < 4; dot++) { // só os pontos do pontilhado que acendem nesta linha
            if (BAYER[dots + dot] >= most) continue;
            for (let at = first + ((dot - first) & 3); at < to; at += 4) {
              const tone = pixels[seat + at];
              if (tone === dark) pixels[seat + at] = middle; else if (tone === middle) pixels[seat + at] = light;
            }
          }
        }
      }
    },
    front: false,
  };

  // Bolhas que saem de um buraco na parede: andam de lado antes de subir. "toward" é o lado para onde saem
  const canionBolhas = {
    create: ({ x, y, level, toward = 1, reach = 90 }) => ({
      x: min(x, x + toward * reach), width: reach, height: y, mouth: x, level, toward, reach,
    }),
    draw: (frame, { height, mouth, level, toward, reach }, { lens, time }) => {
      for (let n = 0; n < 15; n++) {
        const along = wrap(time * 0.3 + rnd(n, 21), 1), out = min(1, along * 2.4), up = max(0, along - 0.26) / 0.74;
        const x = lens.column(mouth + toward * reach * (0.12 + 0.88 * sqrt(out)) * (0.4 + rnd(n, 2) * 0.6))
          + round(sin(time * 5 + n) * 1.4),
          y = lens.row(lerp(height + (rnd(n, 9) - 0.5) * 20, level - 4, up ** 1.4));
        const size = 1 + floor(rnd(n, 13) * 3);
        for (let i = -size; i <= size; i++) for (let j = -size; j <= size; j++) {
          const far = hypot(i, j);
          if (far <= size + 0.3 && far > size - 0.9) {
            frame.set(x + i, y + j, i + j < 0 ? COLOR.white : COLOR.poolLight); const at = (y + j) * frame.width + x + i;
            if (y + j >= 0 && y + j < frame.height && x + i >= 0 && x + i < frame.width) frame.shade[at] = 0;
          }
        }
      }
    },
    front: true,
  };

  return {
    drawVapor,
    gadgets: {
      canionQueda, canionBruma, canionNevoa, canionArcoIris, canionTora, canionTabua, canionCorda, canionEscorrega, canionFundo,
      canionMergulho, canionSumidouro, canionBolhas, canionAlga, canionRaio,
    },
  };
})();
