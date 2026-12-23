/* =====================================================================================================
   REFÚGIO, AR: a chuva fina, o arco-íris que cresce com os ovos, a fumaça do vulcão, a queda d'água, a bruma e o vapor da porta
   ===================================================================================================== */

const AR_REFUGIO = (() => {
  const { round, floor, sin, cos, min, max, abs, hypot, sqrt, PI } = Math;
  const { VOLCANO } = PINCEIS_REFUGIO, { GATE } = LUGARES_REFUGIO, { savedIn } = MORADORES_REFUGIO;
  const CALM = REDUCED_MOTION ? 0.35 : 1; // quem pede menos movimento vê uma chuva rala

  // Clareia um ponto, como água entre ele e quem olha. No escuro ela brilha
  const veil = (frame, x, y) => {
    if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) return;
    const at = y * frame.width + x;
    frame.shade[at] = max(0, (frame.shade[at] & DARK_BITS) - 1) | TINT.foam;
  };
  // Tufo de névoa: denso no meio e ralo na borda
  const puff = (frame, x, y, wide, tall, thick) => {
    const left = round(x), top = round(y);
    for (let j = -tall; j <= tall; j++) for (let i = -wide; i <= wide; i++) {
      const near = 1 - (i / wide) ** 2 - (j / tall) ** 2;
      if (near > 0 && near * thick * 16 > BAYER[((top + j) & 3) * 4 + ((left + i) & 3)] + 0.5) veil(frame, left + i, top + j);
    }
  };

  // --- Chuva ---------------------------------------------------------------------------------------------------------
  // Riscos inclinados e translúcidos. Cada gota cai numa raia do mundo, e não da tela, e acaba no chão ou na água, onde respinga

  const landingOf = ({ map, world: { ground } }, x) => {
    const at = clamp(round(x), 0, map.length - 1), pool = ground.pools.find((one) => covers(one, at));
    return max(map.surface[at], pool?.level ?? -Infinity);
  };
  const drawSplash = (frame, column, row, age) => { // três pontos que se abrem
    const open = age < 0.08 ? 1 : 2;
    veil(frame, column - open, row - open); veil(frame, column + open, row - open);
    if (open === 1) veil(frame, column, row - 1);
  };
  const drawRain = (frame, stage, { count, speed, long: usual, seed, force = 1 }) => { // "force": 1 é a chuva fina de sempre
    const { lens, time } = stage, wide = frame.width + 60, tall = frame.height + 70, long = round(usual * max(1, 0.5 + force * 0.5));
    const amount = round((count * frame.width * frame.height * CALM * force) / 200000);
    for (let i = 0; i < amount; i++) {
      const fall = time * speed * (0.88 + grain(i, seed) * 0.24) + grain(i, seed + 1) * tall * 9 + lens.base, turn = floor(fall / tall);
      const along = fall - turn * tall, x = wrap(grain(i * 7 + turn * 13, seed + 2) * wide - lens.left - along * 0.14, wide) - 30;
      const y = round(along) - 35, end = lens.row(landingOf(stage, x + lens.left)), past = (y - end) / speed;
      if (past > 0.16) continue;
      if (past > 0) drawSplash(frame, round(x), end, past);
      else for (let k = 0; k < long; k++) veil(frame, round(x + k * 0.14), y - k);
    }
  };

  // --- Arco-íris -------------------------------------------------------------------------------------------------------
  // Só aparece onde há céu ou serra distante. Com nenhum ovo é o pé dele, à esquerda; cada ovo salvo o estica um pouco mais para o outro
  // lado; com os trinta ele fecha, brilha e ganha outro por cima, de cores trocadas

  const SKIES = ['sky0', 'sky1', 'sky2', 'sky3', 'sky4', 'sky5', 'cloudLight', 'cloud', 'cloudDark'];
  const HILLS = ['farLight', 'far', 'farDark', 'haze', 'waterfall'], isFar = new Uint8Array(256);
  for (const name of [...SKIES, ...HILLS]) isFar[COLOR[name]] = 1;
  const BANDS = ['bloom', 'ipeDark', 'ipeLight', 'leafLight', 'extra5', 'extra6', 'extra12'].map((name) => COLOR[name]), BAND = 3;

  // Um arco pronto: lista de [coluna, linha, cor] em volta do centro dele. Só é refeito quando muda o tamanho ou o número de ovos
  const bows = new Map();
  const bowOf = (radius, share, isTwin) => {
    const key = `${radius}/${share}/${isTwin}`;
    if (bows.has(key)) return bows.get(key);
    const thick = isTwin ? 0.3 : share >= 1 ? 0.72 : 0.5, bands = isTwin ? [...BANDS].reverse() : BANDS, points = [];
    const inner = radius - BAND * bands.length, end = PI * (1 - share), endX = cos(end), endY = sin(end);
    for (let up = 1; up <= radius; up++) {
      const reach = sqrt(radius ** 2 - up ** 2), hole = up < inner ? sqrt(inner ** 2 - up ** 2) : 0;
      for (const side of [-1, 1]) for (let i = max(floor(hole), side > 0 ? 0 : 1); i <= reach; i++) {
        const across = side * i, far = hypot(across, up), order = floor((radius - far) / BAND);
        const grown = share >= 1 ? 1 : clamp((up * endX - across * endY) / far / 0.3, 0, 1); // a ponta se desfaz no ar
        if (order < 0 || order >= bands.length || grown * thick * 16 <= BAYER[(up & 3) * 4 + (across & 3)] + 0.5) continue;
        points.push(across, -up, bands[order]);
      }
    }
    if (bows.size > 5) bows.clear();
    bows.set(key, Int16Array.from(points));
    return bows.get(key);
  };
  const drawBow = ({ pixels, width, height }, points, x, y, limit) => {
    for (let n = 0; n < points.length; n += 3) {
      const column = x + points[n], row = y + points[n + 1], at = row * width + column;
      if (column >= 0 && column < limit && row >= 0 && row < height && isFar[pixels[at]]) pixels[at] = points[n + 2];
    }
  };
  const drawRainbow = (frame, { view, game }, limit) => {
    const saved = savedIn(game.profile), isFull = saved >= 30, radius = round(clamp(view.width * 0.42, 128, 176));
    const x = round(view.width * 0.52), y = round(view.groundY - 62 - liftFor(view.groundY) + game.world.camera.y * 0.05);
    if (isFull) drawBow(frame, bowOf(round(radius * 1.26), 1, true), x, y, limit);
    drawBow(frame, bowOf(radius, isFull ? 1 : 0.2 + (saved / 30) * 0.68, false), x, y, limit);
  };

  // --- Fumaça do vulcão --------------------------------------------------------------------------------------------------
  // Pintada logo depois da camada dele, para as serras ficarem na frente

  const PLUME = deepFreeze({ puffs: 13, tall: 84, drift: 120, life: 26 });
  const drawPlume = (frame, { rowAt, scroll, time }) => {
    const mouth = rowAt(VOLCANO.top - 6), home = wrap(VOLCANO.x - scroll, 1280);
    for (const left of [home, home - 1280]) {
      if (left < -PLUME.drift - 40 || left > frame.width + 40) continue;
      for (let i = 0; i < PLUME.puffs; i++) {
        const age = wrap(1 - i / PLUME.puffs + time / PLUME.life, 1), size = 4 + age * 17;
        const x = round(left + age ** 1.6 * PLUME.drift + sin(i * 2.3) * 4);
        const y = round(mouth - 2 - age ** 0.8 * PLUME.tall + sin(i * 1.7) * 3);
        for (let j = -floor(size * 0.8); j <= size * 0.8; j++) for (let k = -floor(size); k <= size; k++) {
          const across = k / size, down = j / (size * 0.8), near = 1 - across ** 2 - down ** 2, light = across * 0.5 - down;
          if (near < 0 || (1.15 - age) * min(1, near * 3) * 16 < BAYER[((y + j) & 3) * 4 + ((x + k) & 3)] + 0.5) continue;
          frame.set(x + k, y + j, light > 0.45 ? COLOR.cloudLight : light > -0.35 ? COLOR.cloud : COLOR.cloudDark);
        }
      }
    }
  };

  // --- A queda d'água -------------------------------------------------------------------------------------------------------
  // Cai da nascente do terraço até a lagoa, em cortina: por trás dela se adivinha a boca da gruta

  const FALL = deepFreeze({ x: 862, width: 44, top: 167, level: 0, speed: 190, lanes: 13 });
  // Sorteio de tabela: o mesmo de "grain", numa folha de 64 por 64 que se repete
  let sheet = null;
  const chanceAt = (x, y) => {
    sheet ??= Float32Array.from({ length: 4096 }, (_, n) => grain(n & 63, n >> 6));
    return sheet[((y & 63) << 6) | (x & 63)];
  };
  // Cada fio desce no seu passo. Nesta linha, quanta água ele leva e em que pedaço da corrida está
  const flows = new Float32Array(FALL.lanes + 2), turns = new Int32Array(FALL.lanes + 2);
  const measureStreams = (k, time) => {
    for (let lane = 0; lane < flows.length; lane++) {
      const run = k - time * FALL.speed * (0.9 + chanceAt(lane, 4) * 0.22), part = run / 23 + chanceAt(lane, 8), step = floor(part);
      flows[lane] = lerp(chanceAt(lane, step), chanceAt(lane, step + 1), part - step);
      turns[lane] = floor(run / 5);
    }
  };
  // Os fios d'água saem juntos da beirada, se abrem em leque na curva e descem a prumo. Entre um fio branco e outro se vê através dela
  const drawStreams = (frame, left, lip, tall, time) => {
    for (let k = max(0, -lip); k < min(tall, frame.height - lip); k++) {
      const row = lip + k, curve = min(1, sqrt(k / 40)), start = round(-14 * (1 - curve) ** 2);
      const reach = round(FALL.width * (0.16 + curve * 0.84) + k * 0.03);
      measureStreams(k, time);
      for (let i = start; i < reach; i++) {
        const place = 1 + ((i - start) / (reach - start)) * FALL.lanes + sin(k * 0.05 + i) * 0.12, lane = floor(place);
        const ripple = chanceAt(i + lane, turns[lane]), flow = flows[lane] + (ripple - 0.5) * 0.3 - abs(place - lane - 0.4) * 0.3;
        if (min(i - start, reach - 1 - i) < 2 && ripple < 0.45 && k > 4) continue;
        if (flow > 0.6) frame.set(left + i, row, COLOR.white);
        else if (flow > 0.46) frame.set(left + i, row, COLOR.poolShine);
        else if (flow > 0.28) frame.set(left + i, row, COLOR.poolLight);
        else if (flow > 0.16 || k < 6) veil(frame, left + i, row);
        else frame.set(left + i, row, COLOR.poolMid);
      }
    }
  };
  const drawFoam = (frame, left, foot, time) => {
    for (let i = 0; i < 34; i++) { // a espuma, que ferve no pé
      const age = wrap(time * 1.2 + i * 0.37, 1), swell = sin(age * PI), size = swell * (1.6 + (i % 3) * 0.9);
      const x = round(left + grain(i, 6) * (FALL.width + 10) - 3 + (grain(i, 8) - 0.4) * age * 24);
      const y = foot + 1 - round(swell * (1 + (i % 4) * 1.6)), last = min(size, foot + 2 - y);
      for (let j = -floor(size); j <= last; j++) for (let k = -floor(size); k <= size; k++) {
        if (k * k + j * j <= size * size + 0.6) frame.set(x + k, y + j, k - j > -1 ? COLOR.white : COLOR.poolShine);
      }
    }
    for (let i = 0; i < 6; i++) { // e o borrifo, que sobe devagar
      const age = wrap(time * 0.22 + i / 6, 1);
      puff(frame, left + 8 + grain(i, 12) * 46 + age * 20, foot - 4 - age * 46, round(9 + age * 13), round(6 + age * 9), 0.62 * (1 - age));
    }
    for (let i = -22; i < FALL.width + 60; i++) { // ondas que se afastam
      const far = abs(i - FALL.width / 2) - FALL.width / 2, isCrest = far > 0 && wrap(far - time * 26, 13) < 4;
      if (isCrest && grain(floor(i / 3), floor(time * 3)) > 0.3) frame.set(left + i, foot + 1 + (i & 1), COLOR.poolShine);
    }
  };
  // A gruta atrás dela tem duas tampas, uma de pedra e uma de terra: quando uma se abre, a outra vai junto. Enquanto não se abrem, a luz
  // azul dos cristais escapa pelas fendas da pedra e vai e volta devagar, para quem repara
  const LIDS = ['refugio-gruta-boca', 'refugio-gruta'], SEEP = deepFreeze({ x: 848, y: 38, wide: 34, tall: 44 });
  const drawSeep = ({ pixels, width, height }, { lens, time, world: { opened } }) => {
    const middle = lens.column(SEEP.x), center = lens.row(SEEP.y), right = min(width, lens.column(FALL.x + 4));
    if (opened[LIDS[0]] !== undefined || right <= 0 || middle - SEEP.wide >= width) return;
    const swell = 0.75 + sin(time * 1.5) * 0.65;
    for (let row = max(0, center - SEEP.tall); row < min(height, center + SEEP.tall); row++) {
      for (let x = max(0, middle - SEEP.wide), at = row * width + x; x < right; x++, at++) {
        if (pixels[at] !== COLOR.extra10) continue; // só as fendas
        const glow = swell - hypot((x - middle) / SEEP.wide, (row - center) / SEEP.tall);
        if (glow > 0) pixels[at] = glow > 0.7 ? COLOR.extra5 : glow > 0.3 ? COLOR.extra6 : COLOR.extra7;
      }
    }
  };
  const refugioQueda = {
    create: () => ({ x: FALL.x, width: FALL.width, height: FALL.level, tall: FALL.top, front: true, hum: { name: 'falls', level: 0.7 } }),
    step: (item, { opened }) => {
      const shut = LIDS.filter((id) => opened[id] === undefined);
      return shut.length === 1 ? { item, events: [{ type: 'open', plug: shut[0], quiet: true }] } : item;
    },
    draw: (frame, item, { lens, time }) => {
      const left = lens.column(FALL.x), lip = lens.row(FALL.top), foot = lens.row(FALL.level);
      drawStreams(frame, left, lip, foot - lip, time);
      drawFoam(frame, left, foot, time);
    },
  };

  // --- Vapor na porta e bruma nas agulhas --------------------------------------------------------------------------------------

  const VENTS = [ // por onde ele sai: a boca da porta e as frestas da pedra quente. [lado, altura, largura, tamanho, força, passo]
    [-6, 56, 15, 11, 0.62, 0.16], [9, 58, 13, 10, 0.55, 0.13], [-46, 92, 9, 8, 0.5, 0.17], [50, 90, 9, 8, 0.5, 0.15],
    [2, 104, 11, 8, 0.4, 0.12],
  ];
  const refugioVapor = {
    create: () => ({ x: GATE.mouth - 60, width: 120, height: GATE.floor }),
    draw: (frame, item, stage) => {
      const { lens, time, game: { scene } } = stage, middle = lens.column(GATE.mouth), sill = lens.row(GATE.floor);
      if (scene) ARRIVAL.drawEmber(frame, stage);
      VENTS.forEach(([shift, up, wide, tall, thick, pace], n) => {
        for (let i = 0; i < 4; i++) {
          const age = wrap(time * pace + i / 4 + n * 0.17, 1), grown = 0.35 + age * 0.75;
          const x = middle + shift + sin(age * 5 + n) * 4 + age * 12;
          puff(frame, x, sill - up - age * 58, round(wide * grown), round(tall * grown), thick * min(1, age * 5) * (1 - age));
        }
      });
    },
  };
  const MISTS = [[934, 18, 60, 15], [1010, 34, 52, 12], [1092, 14, 66, 14], [1150, 40, 48, 11], [980, 66, 44, 10], [1046, 8, 60, 13]];
  const refugioBruma = { // passa devagar na frente das agulhas
    create: () => ({ x: 900, width: 280, height: 0, front: true }),
    draw: (frame, item, { lens, time }) => MISTS.forEach(([x, up, wide, tall], i) => {
      const sway = sin(time * 0.16 + i * 1.9);
      puff(frame, lens.column(x + sway * 34), lens.row(up + sin(time * 0.21 + i) * 5), wide, tall, 0.34 + sway * 0.1);
    }),
  };

  // --- O que o bioma chama a cada quadro ----------------------------------------------------------------------------------------

  // Na cena da chegada (veja ARRIVAL) o céu começa tapado de fumaça, o arco-íris só aparece onde já limpou, e a chuva engrossa e amansa
  const behind = (frame, stage) => {
    const { profile, scene } = stage.game, saved = savedIn(profile), force = scene ? ARRIVAL.rainOf(scene) : 1;
    drawRainbow(frame, stage, scene ? min(frame.width, ARRIVAL.frontOf(scene, frame.width)) : frame.width);
    if (saved >= 18) FESTA_REFUGIO.drawFlock(frame, stage);
    if (scene) ARRIVAL.drawSmoke(frame, stage);
    drawRain(frame, stage, { count: 46, speed: 300, long: 4, seed: 3, force });
  };
  const air = (frame, stage) => {
    const { profile, scene } = stage.game, force = scene ? ARRIVAL.rainOf(scene) : 1;
    drawSeep(frame, stage);
    if (savedIn(profile) >= 30) FESTA_REFUGIO.drawPetals(frame, stage);
    if (scene) ARRIVAL.drawGloom(frame, stage);
    drawRain(frame, stage, { count: 64, speed: 470, long: 8, seed: 17, force });
  };

  return { behind, air, drawPlume, drawRain, puff, veil, gadgets: { refugioQueda, refugioVapor, refugioBruma } };
})();
