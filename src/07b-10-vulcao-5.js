/* =====================================================================================================
   BIOMA DO VULCÃO, quinta parte: a nuvem ardente e a erupção
   Quem persegue não é a queimada: é a onda de cinza e brasa que desce das encostas. Ela enche o que houver de vazio, do
   chão ao céu lá fora e do chão ao teto nas galerias
   ===================================================================================================== */

const AMEACA_VULCAO = (() => {
  const { swing, wave, noise, drawFountain, drawStone, drawBlast } = COISAS_VULCAO, { CONE } = FUNDO_VULCAO;

  // --- Rolos de fumaça, pintados uma vez -------------------------------------------------------------------
  // Cada um é uma couve-flor de bolas menores, clara em cima e escura (ou em brasa) por baixo
  const TONES = {
    cold: () => [COLOR.smokeLight, COLOR.smoke, COLOR.smokeDark, COLOR.charDark],
    hot: () => [COLOR.smokeLight, COLOR.smoke, COLOR.smokeDark, COLOR.smokeGlow],
    flash: () => [COLOR.white, COLOR.extra1, COLOR.smokeLight, COLOR.smoke], // com um raio por dentro
    far: () => [COLOR.haze, COLOR.mist, COLOR.cloud, COLOR.cloudDark],
  };
  const SIZES = [10, 14, 19, 25, 32], known = new Map();
  const paintRoll = (radius, tone) => (brush) => {
    const middle = radius + 1, tones = TONES[tone](), lumps = [[0, 0, 0.8]];
    for (let n = 0; n < 7; n++) {
      const angle = (n / 7) * Math.PI * 2 + brush.jitter(0.6), size = 0.3 + brush.random() * 0.16;
      lumps.push([Math.cos(angle) * (0.96 - size), Math.sin(angle) * (0.96 - size), size]);
    }
    for (let n = 0; n < 5; n++) lumps.push([0.42 - brush.random() * 0.7, -0.4 + brush.random() * 0.6, 0.24 + brush.random() * 0.14]);
    for (const [x, y, size] of lumps)
      brush.oval(middle + x * radius, middle + y * radius, size * radius, size * radius, (distance, across, down) => {
      const light = across * 0.5 - down * 0.85 - (y + 0.2) * 0.45 + (brush.random() - 0.5) * 0.16;
      return ramp(Math.round(middle + (x + across * size) * radius), Math.round(middle + (y + down * size) * radius),
        1.55 - light * 1.75 + (distance > 0.86 && light < 0.1 ? 0.5 : 0), tones, 0.35);
    });
  };
  const rollOf = (size, kind, tone) => {
    const key = `${size}/${kind & 3}/${tone}`, radius = SIZES[size];
    return known.get(key) ?? known.set(key,
      drawing(radius * 2 + 3, radius * 2 + 3, paintRoll(radius, tone), size * 7 + (kind & 3))()).get(key);
  };

  // O miolo da nuvem: um azulejo de rolos que casa nas quatro pontas e escorre para cima e para trás. Cada rolo é um cacho de
  // bolas pequenas; quanto mais fundo no cacho, mais escuro
  const makeTile = (names) => {
    let tile = null;
    return () => {
      if (tile) return tile;
      const random = createRng(90), next = new Uint8Array(65536), tones = names.map((name) => COLOR[name]);
      const { oval } = createShapes((x, y, color) => { next[((y & 255) << 8) | (x & 255)] = color; });
      next.fill(tones[3]);
      for (let n = 0; n < 54; n++) {
        const x = Math.floor(random() * 256), y = Math.floor(random() * 256), radius = 17 + random() * 15;
        for (let k = 0; k < 12; k++) {
          const turn = random() * 6.3, far = k < 5 ? 0.62 : 0.3, size = Math.round(radius * (0.3 + random() * 0.18)),
            midX = Math.round(x + Math.cos(turn) * radius * far), midY = Math.round(y + Math.sin(turn) * radius * far * 0.9),
            sunk = (midY - y) / radius;
          oval(midX, midY, size, size,
            (distance, across, down) => ramp((midX + Math.round(across * size)) & 3, (midY + Math.round(down * size)) & 3,
              1.75 - (across * 0.45 - down * 0.8) * 1.25 + sunk * 1.1 + (distance > 0.8 ? 0.35 : 0), tones, 0.4));
        }
      }
      tile = next;
      return tile;
    };
  };
  // Copia para uma linha da tela um trecho de uma linha do azulejo, que se repete a cada 256
  const pasteRow = (pixels, to, count, tile, line, from) => {
    const start = (line & 255) << 8;
    for (let at = to, left = count, u = from & 255; left > 0; u = 0) {
      const run = Math.min(left, 256 - u);
      pixels.set(tile.subarray(start + u, start + u + run), at);
      at += run; left -= run;
    }
  };
  const coreTile = makeTile(['smoke', 'smokeDark', 'smokeDark', 'charDark']),
    farTile = makeTile(['mist', 'cloud', 'cloudDark', 'cloudDark']);

  // --- O feitio da frente --------------------------------------------------------------------------------------
  // O pé vai adiante e o alto fica para trás: quanto cada altura recua, e a conta ao contrário
  const LEAN = Float32Array.from({ length: 900 }, (_, high) => 112 * Math.min(1, high / 300) ** 1.25 + 5 * Math.sin(high * 0.045));
  const TALL = Int16Array.from({ length: 400 }, (_, behind) => {
    let high = 0;
    while (high < 899 && LEAN[high] + 15 < behind) high++;
    return high >= 899 ? 4000 : high;
  });

  // e quanto se tem de recuar para a nuvem chegar a cada altura
  const NEED = Int16Array.from({ length: 1200 }, (_, high) => {
    const behind = TALL.findIndex((tall) => tall >= high);
    return behind < 0 ? 399 : behind;
  });

  // Os vazios de cada coluna, em linhas da tela: [teto, chão] até quatro por coluna. Lava e água contam como chão
  const GAPS = 4, roofs = new Int16Array(2048 * GAPS), floors = new Int16Array(2048 * GAPS), counts = new Uint8Array(2048);
  const measureGaps = (frame, { map, lens, world: { ground } }, last) => {
    const wet = ground.pools.filter(({ x, width }) => x < lens.left + last && x + width > lens.left);
    for (let x = 0; x < last; x++) {
      const column = columnOf(map, lens.left + x);
      let count = 0;
      for (let k = map.start[column]; k < map.start[column + 1] && count < GAPS; k++) {
        const roof = k > map.start[column] ? lens.row(map.bases[k - 1]) : -9999;
        let floor = lens.row(map.tops[k]);
        for (const pool of wet) if (column >= pool.x && column < pool.x + pool.width && pool.level > map.tops[k]
          && lens.row(pool.level) > roof) floor = Math.min(floor, lens.row(pool.level));
        if (floor < 0 || roof >= frame.height) continue;
        roofs[x * GAPS + count] = Math.max(roof, 0); floors[x * GAPS + count] = floor; count++;
      }
      counts[x] = count;
    }
  };

  // Pinta um rolo só onde há vazio
  const stampRoll = ({ pixels, shade, width, height }, roll, left, top, last) => {
    for (let i = Math.max(0, -left); i < roll.width && left + i < last; i++) {
      const x = left + i;
      for (let n = 0, at = x * GAPS; n < counts[x]; n++, at++) {
        const until = Math.min(height, floors[at] + 1, top + roll.height);
        for (let row = Math.max(roofs[at], top); row < until; row++) {
          const color = roll.pixels[(row - top) * roll.width + i];
          if (color) { pixels[row * width + x] = color; shade[row * width + x] = 0; }
        }
      }
    }
  };

  const fillCore = ({ pixels, shade, width, height }, { edge, time, last }) => {
    const tile = coreTile(), rise = Math.floor(time * 34), slide = Math.floor(time * 15);
    for (let x = 0; x < Math.min(last, edge); x++) {
      const behind = edge - x, tall = TALL[Math.min(399, behind)], u = (behind + slide) & 255;
      for (let n = 0, at = x * GAPS; n < counts[x]; n++, at++) {
        const until = Math.min(height, floors[at] + 1);
        for (let row = Math.max(roofs[at], floors[at] - tall), to = row * width + x; row < until; row++, to += width) {
          pixels[to] = tile[(((row + rise) & 255) << 8) | u];
          shade[to] = 0;
        }
      }
    }
  };

  // Rolos da beirada: nascem no pé e sobem pela frente, os maiores atrás. Sobe um rolo novo a cada "STEP" px
  const STEP = 15;
  const drawFront = (frame, { edge, time, last, lit }) => {
    const seat = clamp(edge - 10, 0, last - 1), travel = time * 36, first = Math.floor(travel / STEP);
    for (let n = 0; n < counts[seat]; n++) {
      const floor = floors[seat * GAPS + n], roof = Math.max(roofs[seat * GAPS + n], -20),
        rolls = Math.ceil((Math.min(floor, frame.height + 60) - roof) / STEP) + 3,
        skip = Math.max(0, Math.floor((floor - frame.height - 40) / STEP));
      for (const isBack of [true, false]) for (let i = skip + rolls; i >= skip; i--) {
        const own = first - i, high = i * STEP + (travel % STEP) - STEP, dice = noise(own, isBack ? 13 : 29);
        const size = isBack ? 3 + (dice & 1) : (high < 12 ? 0 : 1) + (dice % 3), radius = SIZES[size],
          isLit = lit > 0 && noise(own, 77) < lit;
        const x = edge - LEAN[clamp(Math.round(high), 0, 899)] - radius - (isBack ? 14 : 0) + 3 - (dice >> 3) * 0.6
          + swing(time * 5 + own * 3) * 1.5;
        stampRoll(frame, rollOf(size, dice >> 2, isLit ? 'flash' : high < 74 ? 'hot' : 'cold'), Math.round(x - radius),
          Math.round(floor - high - radius), last);
      }
    }
  };

  // O pé da nuvem é brasa pura: línguas de fogo rentes ao chão, e o clarão delas no chão à frente
  const drawFoot = (frame, { edge, time, last }) => {
    const { fireCore, fireLight, fire, fireDark, ember } = COLOR, { width, height } = frame;
    for (let x = Math.max(0, edge - 420); x < Math.min(last, edge + 54); x++) {
      const behind = edge - x, isAhead = behind < 0, near = isAhead ? 0 : Math.max(0.42, 1 - behind / 150) * Math.min(1, 0.3 + behind / 14),
        dance = 0.66 + 0.2 * wave(x * 9 + time * 330) + 0.24 * wave(x * 4 - time * 230) + 0.1 * wave(x * 23 + time * 510),
        tall = 40 * near * dance;
      for (let n = 0, at = x * GAPS; n < counts[x]; n++, at++) {
        const floor = floors[at];
        if (isAhead) {
          const glow = 13 * (1 + behind / 54);
          for (let k = 0; k < 4; k++) if (glow - k * 2.4 > BAYER[((floor + k) & 3) * 4 + (x & 3)] && floor + k < height)
            frame.set(x, floor + k, k < 1 ? fireLight : k < 3 ? ember : fire);
          continue;
        }
        for (let row = Math.min(height - 1, floor + 2), high = floor - row; row > Math.max(roofs[at] - 1, floor - tall); row--, high++) {
          const heat = high / tall, to = row * width + x;
          if (heat > 0.8 && BAYER[(row & 3) * 4 + (x & 3)] < (heat - 0.8) * 70) continue;
          frame.pixels[to] = heat < 0.16 ? fireCore : heat < 0.42 ? fireLight : heat < 0.72 ? fire : fireDark; frame.shade[to] = 0;
        }
      }
    }
  };

  // Raio por dentro da nuvem
  const drawBolt = (frame, { edge, turn, last }) => {
    const { white, extra1 } = COLOR, top = 0, floor = floors[clamp(edge - 60, 0, last - 1) * GAPS] - 40;
    let x = edge - 96 - (noise(turn, 3) >> 2);
    for (let row = top; row < Math.min(floor, frame.height); row++) {
      if (row % 7 === 0) x += (noise(turn * 5, row) - 122) / 17;
      else if (noise(turn + 9, row) > 170) x += noise(turn, row) & 1 ? 1 : -1;
      if (x >= last) continue;
      frame.set(Math.round(x), row, white);
      frame.set(Math.round(x) + 1, row, white);
      frame.set(Math.round(x) - 1, row, extra1);
      frame.set(Math.round(x) + 2, row, extra1);
      if (row % 41 === 20) for (let k = 0, side = noise(turn, row) & 1 ? 1 : -1; k < 26; k++)
        frame.set(Math.round(x + side * (k + (noise(row, k) & 1))), row + Math.round(k * 0.8), k < 14 ? white : extra1);
    }
  };

  // Brasas e pedras que ela atira para a frente
  const throwEmbers = (frame, { edge, time, floor }) => {
    const { fireCore, fireLight, fire, fireDark } = COLOR, cooling = [fireCore, fireLight, fire, fireDark];
    for (let n = 0; n < 30; n++) {
      const life = 1 + noise(n, 31) / 300, turn = time / life + noise(n, 32) / 256, cycle = Math.floor(turn), age = turn - cycle,
        dice = n * 7 + cycle * 3, t = age * life;
      const speed = 70 + noise(dice, 34) * 0.6, startX = edge - noise(dice, 33) * 0.3, startY = floor - 14 - noise(dice, 35) * 0.75,
        tone = Math.min(3, Math.floor(age * 4));
      for (let k = 0; k < (n % 4 === 0 ? 5 : 2); k++)
        frame.set(Math.round(startX + speed * t - k * 1.4 + swing(t * 14 + n) * 3), Math.round(startY - 44 * t + 46 * t * t + k * 0.5),
          cooling[Math.min(3, tone + (k >> 1))]);
    }
  };

  // Para a nuvem não engasgar o jogo quando entrar na tela, os dois miolos são pintados antes de a fase abrir, e os rolos, que são
  // pequenos, um por quadro desde a largada
  const tiles = [coreTile, farTile];
  const rolls = SIZES.flatMap((_, size) => Object.keys(TONES).flatMap((tone) => [0, 1, 2, 3].map((kind) => () => rollOf(size, kind, tone))));
  const paintNextTile = () => Boolean(tiles.shift()?.());
  const warmUp = () => rolls.shift()?.();

  const drawCloud = (frame, { time, edge, groundAt, stage }) => {
    const last = clamp(edge + 60, 0, frame.width), beat = time / 1.9, turn = Math.floor(beat), flash = (beat - turn) * 1.9,
      isOn = !REDUCED_MOTION && noise(turn, 5) > 70 && (flash < 0.09 || (flash > 0.15 && flash < 0.26));
    if (last <= 0) return;
    measureGaps(frame, stage, last);
    fillCore(frame, { edge, time, last });
    if (isOn) drawBolt(frame, { edge, turn, last });
    drawFront(frame, { edge, time, last, lit: isOn ? 90 : 0 });
    drawFoot(frame, { edge, time, last });
    throwEmbers(frame, { edge, time, floor: clamp(groundAt(clamp(edge, 0, frame.width - 1)), 0, frame.height) });
  };

  // Ao longe, atrás do terreno, a mesma nuvem nas cores do céu
  const drawFarCloud = (frame, { time, edge, baseY }) => {
    const tile = farTile(), rise = Math.floor(time * 12), { pixels, width, height } = frame;
    for (let row = Math.max(0, baseY - 1199); row < Math.min(height, baseY); row++)
      pasteRow(pixels, row * width, Math.min(width, edge - NEED[baseY - row] + 1), tile, row + rise, -edge - (rise >> 1));
    for (let i = 24; i >= 0; i--) {
      const travel = time * 15, high = i * 14 + (travel % 14), dice = noise(Math.floor(travel / 14) - i, 57), size = 2 + (dice & 1),
        radius = SIZES[size];
      frame.blit(rollOf(size, dice >> 2, 'far'), Math.round(edge - LEAN[Math.min(899, Math.round(high))] - radius * 2 - (dice >> 5)),
        Math.round(baseY - high - radius));
    }
  };

  // Depois da erupção, ela desce o vulcão atrás do tatu e aparece no fundo, à esquerda, mesmo quando ainda está longe: quanto
  // menor a distância, mais ela avança. A chuva do vale a desmancha
  const RAIN_FROM = 8700, RAIN_FULL = 9500;
  const loom = (frame, { view, time, level, world: { hero, fire, camera, signals, time: now } }) => {
    const since = now - signals['vulcao-erupcao'],
      grow = smoothstep((since - 1) / 3.5) * (1 - smoothstep((hero.x - RAIN_FROM) / (RAIN_FULL - RAIN_FROM)));
    if (!(since > 1) || !fire || grow <= 0) return;
    const lead = clamp((hero.x - fire.x) / maxLeadAt(level, hero.x), 0, 1), edge = Math.round(frame.width * (0.37 - 0.16 * lead) * grow);
    drawFarCloud(frame, { time, edge, baseY: view.groundY + Math.round(camera.y * 0.12) + 10 });
  };

  // --- A erupção -------------------------------------------------------------------------------------------------
  // Na boca da chaminé: repuxo de lava em golpes, coluna de cinza e as pedras que caem para trás do tatu
  const BOOMS = [0, 1.7, 3.6, 6.1, 9.2];
  const surge = (clock) => BOOMS.reduce((sum,
    at) => (clock < at ? sum : sum + (1 - Math.exp((at - clock) * 11)) * Math.exp((at - clock) * 1.5)), 0);

  const drawPlume = (frame, { x, foot, reach, time, tone, sizes, count }) => {
    for (let n = count - 1; n >= 0; n--) {
      const travel = time * 1.6 + n, own = Math.floor(travel / count), age = (travel % count) / count, dice = noise(n + own * 5, 47),
        roll = rollOf(Math.min(4, sizes + Math.floor(age * 2.6)), dice >> 2, age < 0.22 && tone === 'cold' ? 'hot' : tone);
      frame.blit(roll, Math.round(x - age * age * reach * 0.42 + swing(dice + time * 2) * (3 + age * 9) - roll.width / 2),
        Math.round(foot - age * reach - roll.height / 2));
    }
  };

  const drawEruption = (frame, item, { lens, time, world: { ground } }) => {
    if (item.clock < 0) return;
    const x = lens.column(item.x), foot = lens.row(item.height), force = surge(item.clock), tall = 74 + 230 * Math.min(1.1, force);
    // o repuxo nasce na tona
    const lava = ground.pools.find((pool) => pool.kind === 'lava' && covers(pool, item.x) && pool.rises),
      deep = Math.max(26, item.height - (lava?.level ?? item.height));
    if (x > -240 && x < frame.width + 200 && foot > -40) {
      drawPlume(frame, { x, foot: foot - tall * 0.55, reach: 330, time, tone: 'cold', sizes: 1, count: 20 });
      drawFountain(frame, x, foot + deep, tall + deep, 26 + force * 9, time * 60);
      for (let n = 0; n < 22; n++) { // estilhaços de cada golpe
        const t = item.clock - BOOMS[n % BOOMS.length] - (n % 3) * 0.05, side = (noise(n, 91) - 128) * 1.7;
        if (t > 0 && t < 1.8)
          drawStone(frame, Math.round(x + side * t), Math.round(foot - (330 + noise(n, 92) * 0.9) * t + 380 * t * t), 2 + (n & 1),
            -side * 0.03);
      }
    }
    for (const { x: at, y, born } of item.hail) {
      const left = lens.column(at), floor = lens.row(y), t = item.clock - born, toGo = 1 - t / 0.75;
      if (left < -90 || left > frame.width + 90) continue;
      if (toGo > 0) drawStone(frame, Math.round(left - toGo * 120), Math.round(floor - 6 - toGo * 330), 5, -1);
      else drawBlast(frame, left, () => floor, t - 0.75);
    }
  };

  // E no cone do fundo, quando ele fica para trás: a mesma erupção, pequena, contra o céu
  const eruptFar = (frame, { view, lens, time, game, world: { signals, camera, time: now } }) => {
    const since = now - signals['vulcao-erupcao'] - 2.6, x = wrap(CONE.x - Math.floor(lens.left * 0.055), 1400),
      night = nightness(game.sky.phase);
    if (!(since >= 0) || x > frame.width + 90) return;
    const foot = view.groundY - Math.round(liftFor(view.groundY) * 0.6) + Math.round(camera.y * CONE.climb) - CONE.tall + 4,
      grow = Math.min(1, since / 5), force = 0.5 + 0.3 * wave(now * 80) + 0.2 * wave(now * 190);
    drawPlume(frame, { x, foot: foot - 10, reach: 60 + 130 * grow, time: time * 0.5, tone: 'far', sizes: 0, count: 14 });
    if (night > 0.25) drawFountain(frame, x, foot + 3, (16 + 46 * force) * Math.min(1, night * 1.6), 6, time * 30, false);
    const beat = time / 2.3, turn = Math.floor(beat), flash = (beat - turn) * 2.3; // raio seco na coluna de cinza
    if (!REDUCED_MOTION && night > 0.4 && grow > 0.6 && flash < 0.14) for (let k = 0, at = x - 8 - (noise(turn, 8) & 15); k < 70; k++) {
      if (k % 5 === 0) at += (noise(turn, k) - 128) / 26;
      frame.set(Math.round(at), foot - 34 - k, COLOR.white);
      frame.set(Math.round(at) + 1, foot - 34 - k, COLOR.extra1);
    }
  };

  // --- O que se vê de longe ----------------------------------------------------------------------------------------
  // Tudo aqui fica atrás das serras: pinta-se por cima delas, e o que não era céu volta para a frente (em "paintAfar")
  const SKY = Uint8Array.from({ length: 256 }, (_, color) => +['sky0', 'sky1', 'sky2', 'sky3', 'sky4', 'sky5', 'sky6', 'sky7', 'cloudDark',
    'cloud', 'mist', 'haze', 'cloudLight', 'smokeGlow'].some((name) => COLOR[name] === color));
  let backdrop = new Uint8Array(0);
  const ridgeAt = ({ width, height }, x) => { // a linha em que a serra corta o céu naquela coluna
    if (x < 0 || x >= width) return null;
    let row = height >> 2;
    while (row < height - 6 && (SKY[backdrop[row * width + x]] || SKY[backdrop[(row + 5) * width + x]])) row++; // uma estrela não é serra
    return row;
  };

  // Antes: a cratera fumega no alto da encosta, e a coluna dela cresce para quem sobe, com o clarão da lava no pé e raios por dentro
  const VENT = { x: 4480, altitude: 716, parallax: 0.25, climb: 0.25, tall: 620, step: 20 };
  // Meia largura a cada altura. O alto dela é redondo, para quem a vê crescer
  const CROWN = 90;
  const girthAt = (up, time, tall) => (30 + up * 0.2 + 7 * swing(up * 0.09 - time * 1.1) + 4 * swing(up * 0.23 - time * 2.3))
    * Math.sqrt(Math.max(0, 1 - Math.max(0, (up - tall + CROWN) / CROWN) ** 2));
  const driftAt = (up) => -up * up * 0.0005; // quanto o vento já a levou
  const seatOf = ({ x, altitude, parallax, climb }, { view, lens, world: { camera } }, half) => ({ // onde o pé dela cai na tela
    x: Math.round(half + (x - lens.left - half) * parallax), foot: view.groundY + Math.round((camera.y - altitude) * climb) + 14,
  });
  const drawVent = (frame, { x, foot, time, tall = VENT.tall }) => {
    const tile = farTile(), { pixels, width, height } = frame, rise = Math.floor(time * 26);
    for (let row = Math.max(0, foot - tall); row < Math.min(foot + 12, height); row++) { // o miolo
      const up = foot - row, half = girthAt(up, time, tall) - 6, middle = x + driftAt(up), left = Math.max(0, Math.round(middle - half));
      pasteRow(pixels, row * width + left, Math.min(width, Math.round(middle + half)) - left, tile, row + rise, left - x);
    }
    const travel = time * 26, first = Math.floor(travel / VENT.step), highest = Math.min(tall, foot + 40);
    for (let i = Math.ceil(highest / VENT.step); i >= 0; i--) { // e os rolos, de uma beirada à outra; os do meio ficam na frente
      const up = i * VENT.step + (travel % VENT.step) - 12, own = first - i;
      const girth = girthAt(up, time, tall), lanes = Math.ceil(girth / 34);
      for (let n = lanes * 2; n >= 0; n--) {
        const lane = ((n & 1 ? -1 : 1) * ((n + 1) >> 1)) / lanes, dice = noise(own, 57 + n * 5);
        const size = up < 60 ? 1 + (dice & 1) : 2 + (dice & 1) + (up > 240 ? 1 : 0), roll = rollOf(size, dice >> 2, 'far');
        const radius = roll.width / 2, middle = x + driftAt(up) + lane * (girth - radius * 0.7) + ((dice >> 3) & 7) - 3;
        frame.blit(roll, Math.round(middle - radius), Math.round(foot - up - radius - ((dice >> 1) & 7)));
      }
    }
  };
  const drawBoltAt = (frame, x, foot, turn, tall) => {
    for (let k = 0, at = x; k < tall; k++) {
      if (k % 6 === 0) at += (noise(turn, k) - 128) / 18;
      frame.set(Math.round(at), foot - k, COLOR.white); frame.set(Math.round(at) + 1, foot - k, COLOR.extra1);
      if (k % 34 === 20) for (let i = 0, side = noise(turn, k) & 1 ? 1 : -1; i < 16; i++) // um galho
        frame.set(Math.round(at) + side * i, foot - k + Math.round(i * 0.7), COLOR.extra1);
    }
  };
  // O clarão da lava, no pé dela e no céu em volta. ROOT é a raiz pronta: são muitos pontos por quadro
  const ROOT = Float32Array.from({ length: 258 }, (_, n) => 1 - Math.sqrt(n / 256));
  const drawBlaze = ({ pixels, width, height }, x, middle, wide, tall, power) => {
    const { fire, smokeGlow, haze } = COLOR;
    for (let row = Math.max(0, middle - tall), last = Math.min(height, middle + Math.round(tall * 0.6)); row < last; row++) {
      const high = ((middle - row) / tall) ** 2, reach = Math.floor(wide * Math.sqrt(1 - high)), line = (row & 3) * 4;
      for (let to = Math.max(0, x - reach), end = Math.min(width, x + reach); to < end; to++) {
        const side = (to - x) / wide, heat = ROOT[((side * side + high) * 256) | 0] * power - BAYER[line + (to & 3)];
        if (heat > 1) pixels[row * width + to] = heat > 17 ? fire : heat > 9 ? smokeGlow : haze;
      }
    }
  };
  const fume = (frame, stage) => {
    const { time } = stage, { x, foot } = seatOf(VENT, stage, frame.width / 2);
    if (x > frame.width + 170 || x < -170) return;
    drawVent(frame, { x, foot, time });
    drawBlaze(frame, x, foot - 18, 180, 78, 26 + swing(time * 5) * 0.8);
    for (let n = 0; n < 16; n++) { // fagulhas que ela cospe
      const age = wrap(time * 0.42 + noise(n, 15) / 256, 1), side = (noise(n, 16) - 128) * 0.5;
      frame.set(Math.round(x + side * (0.4 + age) + swing(age * 20 + n) * 3), Math.round(foot - 20 - age * (60 + noise(n, 17) * 0.5)),
        age < 0.5 ? COLOR.fireLight : COLOR.fire);
    }
    const beat = time / 2.7, turn = Math.floor(beat), flash = (beat - turn) * 2.7;
    if (!REDUCED_MOTION && flash < 0.16 && noise(turn, 12) > 60) drawBoltAt(frame, x - 20 + (noise(turn, 8) & 31), foot - 50, turn, 150);
  };

  // Depois: a coluna que explode atrás de quem saiu da chaminé. Toma o céu em um segundo e vai ficando para trás na descida
  const BURST = { x: 5580, altitude: 724, parallax: 0.25, climb: 0.06, sunk: 52 };
  const burst = (frame, stage) => {
    const { time, world: { signals, time: now } } = stage, since = now - signals['vulcao-erupcao'];
    const { x, foot } = seatOf(BURST, stage, frame.width / 2);
    if (!(since >= 0) || x < -190) return;
    const force = surge(since), tall = Math.round(700 * (1 - Math.exp(-since * 1.9))), up = Math.round(Math.min(60, since * 120));
    drawVent(frame, { x, foot: foot - up, time: time * 2, tall }); // em linhas inteiras: a tela é uma fila só, e meia linha é meia tela
    drawBlaze(frame, x, foot - 20, 150 + Math.round(90 * Math.min(1, force)), 110 + Math.round(70 * Math.min(1, force)), 25 + 6 * force);
    drawFountain(frame, x, foot + BURST.sunk, 90 + BURST.sunk + 120 * Math.min(1.2, force), 20 + force * 8, time * 60, false);
  };

  // A cada golpe o céu inteiro acende por baixo, e pedras em brasa riscam o fundo por cima de quem desce, da coluna até atrás da
  // serra. São do fundo: as que caem no caminho são outras, sempre atrás do tatu. "fades" é onde a manhã as apaga
  const SALVO = { stones: 15, fades: [7600, 8700] };
  const LIT = [
    ['sky0', 'sky1'], ['sky1', 'sky2'], ['sky2', 'sky3'], ['sky3', 'sky4'], ['sky4', 'sky5'], ['cloudDark', 'cloud'], ['cloud', 'mist'],
    ['mist', 'haze'], ['haze', 'cloudLight'], ['farDark', 'far'], ['far', 'farLight'],
  ];
  const brighter = Uint8Array.from({ length: 256 }, (_, color) => color);
  LIT.forEach(([dark, light]) => { brighter[COLOR[dark]] = COLOR[light]; });
  const flareSky = ({ pixels, width, height }, power) => {
    for (let row = 0, at = 0; row < height; row++) for (let x = 0, line = (row & 3) * 4; x < width; x++, at++)
      if (BAYER[line + (x & 3)] < power) pixels[at] = brighter[pixels[at]];
  };
  const COOLING = [COLOR.fireCore, COLOR.fireLight, COLOR.fire, COLOR.fireDark, COLOR.smokeGlow, COLOR.smokeDark];
  const drawStreak = (frame, place, t, isOdd) => { // a pedra e o rastro dela, que esfria e se desfaz
    for (let k = 17; k >= 0; k--) {
      const [x, y] = place(Math.max(0, t - k * 0.011)), size = k < 2 ? 3 : k < 7 ? 2 : 1;
      if (k < 9 || (k & 1) === isOdd) frame.rect(x - (size >> 1), y - (size >> 1), size, size, COOLING[Math.min(5, k >> 1)]);
    }
  };
  const flashAt = (frame, x, ridge, { fire, smokeGlow, haze } = COLOR) => { // o clarão atrás da serra onde a pedra caiu
    for (let j = -10; j < 20; j++) for (let i = -44; i <= 44; i++) {
      const heat = (1 - Math.abs(i) / 44 - (j * j) / 400) * 15, row = ridge - j;
      if (heat > BAYER[(row & 3) * 4 + ((x + i) & 3)]) frame.set(x + i, row, heat > 11.5 ? fire : heat > 7 ? smokeGlow : haze);
    }
  };
  const strengthAt = ({ world: { hero } }, [from, to] = SALVO.fades) => 1 - smoothstep((hero.x - from) / (to - from));
  const flare = (frame, stage) => {
    const { signals, time: now } = stage.world, since = now - signals['vulcao-erupcao'], power = strengthAt(stage);
    const glow = since >= 0 ? 1 - (since - BOOMS.findLast((at) => since >= at)) / 0.55 : 0;
    if (!REDUCED_MOTION && glow > 0 && power > 0) flareSky(frame, 17 * glow * power);
  };
  const bombard = (frame, stage) => {
    const { view, world: { signals, time: now } } = stage, since = now - signals['vulcao-erupcao'], strength = strengthAt(stage);
    if (!(since >= 0) || strength <= 0) return;
    const source = Math.max(-50, seatOf(BURST, stage, frame.width / 2).x), floor = view.groundY - 26;
    for (let n = 0; n < SALVO.stones * strength; n++) {
      const turn = since / (1.5 + noise(n, 101) / 200) + 0.1 - noise(n, 102) / 280, cycle = Math.floor(turn), dice = n * 11 + cycle * 7;
      if (cycle < 0) continue;
      const span = frame.width * (0.3 + noise(dice, 103) / 230), peak = view.groundY * (0.42 + noise(dice, 104) / 420);
      const place = (at) => [Math.round(source + span * at), Math.round(floor - peak * 4 * at * (1 - at))], t = (turn - cycle) * 1.12;
      if (t <= 1) drawStreak(frame, place, t, n & 1);
      else flashAt(frame, place(1)[0], ridgeAt(frame, place(1)[0]) ?? -99);
    }
  };

  const paintAfar = (frame, stage) => {
    const { pixels } = frame, { view, lens, world: { camera, signals } } = stage;
    const isIdle = signals['vulcao-erupcao'] === undefined, isBuried = camera.y + view.groundY < 600; // no tubo não se vê o céu
    if (lens.left < 1500 || (isIdle && (isBuried || lens.left > VENT.x + 1900))) return;
    if (backdrop.length !== pixels.length) backdrop = new Uint8Array(pixels.length);
    flare(frame, stage);
    backdrop.set(pixels);
    fume(frame, stage); burst(frame, stage); bombard(frame, stage);
    for (let at = 0; at < pixels.length; at++) if (!SKY[backdrop[at]]) pixels[at] = backdrop[at];
  };

  return { warmUp, paintNextTile, paintAfar, chase: drawCloud, farChase: drawFarCloud, loom, eruptFar, skins: { 'vulcao-erupcao': drawEruption } };
})();
