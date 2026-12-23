/* =====================================================================================================
   MAPA DA JORNADA
   Um território só, visto de longe e pintado por código: a trilha serpenteia do campo ao refúgio, e cada fase é um marco
   (os desenhos deles estão na seção 3, em LANDMARKS). O longe fica em cima. Coordenadas em pixels do quadro pintado.
   ===================================================================================================== */

const journeyStops = () => [...LEVELS, REFUGE];

// O mapa tem cores próprias, sempre as mesmas a qualquer hora: cânion, dunas, campo à noite, basalto e cristais
const MAP_BIOME = deepFreeze({
  id: 'jornada',
  tones: {
    extra1: '#f9b98a', extra2: '#e08360', extra3: '#a84d50', // pedra rosada do cânion
    extra4: '#ffe9ac', extra5: '#f4c26a', extra6: '#cd8a4a', // areia das dunas
    extra7: '#4b9a8c', extra8: '#2b6676', extra9: '#1b445c', // campo à noite
    extra10: '#7c6684', extra11: '#4e3d56', extra12: '#2c2236', // basalto
    glow: '#7dffa0', glowCore: '#e8ffd2', // os cupinzeiros da noite do meteoro ficam sempre acesos
    extra13: '#92f6ec', extra14: '#43a9cc', extra15: '#f08ace', extra16: '#6a5a8e', // cristais e a pedra da gruta
  },
});

// --- Onde passa a trilha ---------------------------------------------------------------------------------

const MARK_ROOM = Object.freeze({ width: 78, height: 69 }); // o lugar de um marco, da ponta até a parada na trilha
const MARK_SWAY = Object.freeze([0, 5, -4, -3, 4, 6, -5, 2, 3, -4, 1]); // quanto cada parada foge do alinhamento
const swayOf = (i) => MARK_SWAY[i % MARK_SWAY.length];

// Numa tela larga, um zigue-zague da esquerda para a direita. "top" é o que o cabeçalho ocupa, "left", o recorte da tela, e
// "foot", o que fica embaixo de cada marco: os ovos
const zigzag = ({ width, height, top, left, foot }, count) => {
  const side = MARK_ROOM.width / 2 + 5, step = (width - left - side * 2) / (count - 1);
  const low = height - foot - 2, high = Math.max(top + MARK_ROOM.height, low - 100);
  return {
    height,
    isWide: true,
    stops: Array.from({ length: count }, (_, i) => ({
      x: Math.round(left + clamp(side + step * i + swayOf(i + 3), side, width - left - side)),
      y: Math.round(i % 2 ? high + Math.abs(swayOf(i)) : low - Math.abs(swayOf(i))),
    })),
  };
};

// Nas outras, fileiras que vão e voltam, de baixo para cima. Se a altura ("height") passar da área à vista, o mapa rola
const serpentine = ({ width, height, top, left, foot }, count) => {
  const room = width - left, tall = MARK_ROOM.height + foot;
  const plans = [3, 4, 5, 6].map((perRow) => ({ perRow, rows: Math.ceil(count / perRow), across: room / perRow }))
    .filter(({ across, perRow }) => across >= MARK_ROOM.width || perRow === 3)
    .map((plan) => ({ ...plan, down: Math.max(tall, (height - top) / plan.rows) }));
  const { perRow, rows, across, down } = plans.sort((a, b) => a.down * a.rows - b.down * b.rows || b.across - a.across)[0];
  const full = Math.round(top + down * rows);
  return {
    height: full,
    isWide: false,
    stops: Array.from({ length: count }, (_, i) => {
      const row = Math.floor(i / perRow), column = row % 2 ? perRow - 1 - (i % perRow) : i % perRow;
      const lift = Math.min(8, down - tall) * (Math.abs(swayOf(i + 2)) / 6);
      return { x: Math.round(left + across * (column + 0.5) + swayOf(i) * 0.5), y: Math.round(full - down * row - foot - lift) };
    }),
  };
};
const planTrail = (room, count) => {
  const isLong = ((room.width - room.left - MARK_ROOM.width) / (count - 1)) * 2 >= MARK_ROOM.width + 2;
  const isTall = room.height - room.top >= MARK_ROOM.height + room.foot + 82;
  return (isLong && isTall ? zigzag : serpentine)(room, count);
};

// O trecho da trilha entre duas paradas: sai e chega de lado, para contornar os marcos, e treme um pouco, como estrada de
// verdade. Na virada de fileira, faz a volta por fora
const trailPart = (from, to, width, seed) => {
  const across = to.x - from.x, isTurn = Math.abs(across) < 24, outward = from.x > width / 2 ? 1 : -1;
  const reach = isTurn ? 54 * outward : across * 0.72, back = isTurn ? 54 * outward : -across * 0.72;
  const at = (t) => {
    const u = 1 - t, a = u * u * u, b = 3 * u * u * t, c = 3 * u * t * t, d = t * t * t;
    const bend = Math.sin(t * Math.PI) * Math.sin(t * 9 + seed * 2.1) * 3.4;
    const x = a * from.x + b * (from.x + reach) + c * (to.x + back) + d * to.x;
    return { x: x + bend, y: (a + b) * from.y + (c + d) * to.y + bend * 0.5 };
  };
  const count = Math.ceil(Math.hypot(across, to.y - from.y) * 1.3 + (isTurn ? 40 : 0));
  return Array.from({ length: count + 1 }, (_, i) => at(i / count));
};

// --- O chão de cada região -------------------------------------------------------------------------------

// Relevo sorteado, de 0 a 1, com ondas de mais ou menos "size" px. Cada nó de uma grade aponta para um lado, e o meio é uma
// mistura mansa deles: assim não aparecem linhas retas. A conta é feita de dois em dois pixels, e os do meio saem da média
const reliefField = ({ width, height }, size, seed) => {
  const wide = (width >> 1) + 2, tall = (height >> 1) + 2, coarse = new Float32Array(wide * tall);
  const columns = Math.ceil((wide * 2) / size) + 2;
  const rng = createRng(seed), turns = Array.from({ length: columns * (Math.ceil((tall * 2) / size) + 2) }, () => rng() * Math.PI * 2);
  const xs = Float32Array.from(turns, Math.cos), ys = Float32Array.from(turns, Math.sin);
  for (let y = 0, i = 0; y < tall; y++) {
    const row = Math.floor((y * 2) / size), v = (y * 2) / size - row, down = v * v * (3 - 2 * v);
    for (let x = 0; x < wide; x++, i++) {
      const column = Math.floor((x * 2) / size), u = (x * 2) / size - column, across = u * u * (3 - 2 * u);
      const k = row * columns + column, n = k + columns;
      const a = xs[k] * u + ys[k] * v, b = xs[k + 1] * (u - 1) + ys[k + 1] * v;
      const c = xs[n] * u + ys[n] * (v - 1), d = xs[n + 1] * (u - 1) + ys[n + 1] * (v - 1);
      const upper = a + (b - a) * across, lower = c + (d - c) * across;
      coarse[i] = 0.5 + (upper + (lower - upper) * down) * 0.8;
    }
  }
  const field = new Float32Array(width * height);
  for (let y = 0, i = 0; y < height; y++) {
    const row = (y >> 1) * wide, below = y & 1 ? row + wide : row;
    for (let x = 0; x < width; x++, i++) {
      const column = x >> 1, beside = column + (x & 1);
      field[i] = (coarse[row + column] + coarse[below + beside]) * 0.5;
    }
  }
  return field;
};

// Os tons de cada região estão em LANDS, na seção 3
const colorsOf = (names) => Uint8Array.from(names, (name) => COLOR[name]);

// O mesmo pontilhado de "ramp", com as contas já feitas: aqui ele roda uma vez por pixel do mapa
const LAND_DOTS = Float32Array.from(BAYER, (order) => 0.45 + (order / 16) * 0.55);
const toneAt = (x, y, level, tones) => {
  const place = level < 0 ? 0 : level > 1.999 ? 1.999 : level, band = place | 0;
  return tones[place - band > LAND_DOTS[(y & 3) * 4 + (x & 3)] ? band + 1 : band];
};

const landPainter = ({ tones, spots, share, wet = false, bands = false, ripples = false }) => {
  const usual = colorsOf(tones), other = colorsOf(spots);
  return (x, y, light, patch, height) => {
    if (wet && patch > share) return patch < share + 0.025 ? COLOR.poolShine : toneAt(x, y, (patch - share) * 9 + 0.2, other);
    let level = 1.1 - light;
    if (bands && (height * 8) % 1 < 0.16) level += 1.2;
    if (ripples) level += Math.sin(y * 0.75 + x * 0.16 + height * 26) * 0.3;
    return toneAt(x, y, level, patch > share ? other : usual);
  };
};

// De quem é cada pixel: da parada mais próxima, com a divisa torta e pontilhada. A distância é medida de dois em dois pixels; o
// pontilhado, em cada um
const divideLand = (size, stops) => {
  const { width, height } = size, regions = new Uint8Array(width * height), soft = 11, count = stops.length;
  const xs = Float64Array.from(stops, ({ x }) => x), ys = Float64Array.from(stops, ({ y }) => y - 24);
  const [bendX, bendY, frayed] = [[34, 11], [34, 12], [10, 13]].map(([wave, seed]) => reliefField(size, wave, seed));
  for (let y = 0; y < height; y += 2) for (let x = 0; x < width; x += 2) {
    const i = y * width + x, wx = x + (bendX[i] - 0.5) * 62 + (frayed[i] - 0.5) * 12, wy = y + (bendY[i] - 0.5) * 62;
    let first = 0, second = 0, near = 1e12, next = 1e12;
    for (let k = 0; k < count; k++) {
      const dx = wx - xs[k], dy = wy - ys[k], distance = dx * dx + dy * dy * 1.32;
      if (distance < near) { next = near; second = first; near = distance; first = k; }
      else if (distance < next) { next = distance; second = k; }
    }
    const mix = (1 - (Math.sqrt(next) - Math.sqrt(near)) / soft) * 8;
    for (let down = 0; down < 2 && y + down < height; down++) for (let across = 0; across < 2 && x + across < width; across++) {
      regions[i + down * width + across] = mix > BAYER[((y + down) & 3) * 4 + ((x + across) & 3)] ? second : first;
    }
  }
  return regions;
};

const paintLand = (raster, stops, regions) => {
  const { width, height, pixels } = raster, painters = stops.map(({ level: { id } }) => landPainter(LANDS[id] ?? LANDS.campo));
  const [hills, bumps, patches, crumbs] = [[42, 21], [15, 22], [30, 23], [9, 24]].map(([wave, seed]) => reliefField(raster, wave, seed));
  for (let i = 0; i < hills.length; i++) {
    hills[i] = hills[i] * 0.66 + bumps[i] * 0.34;
    patches[i] = patches[i] * 0.78 + crumbs[i] * 0.22;
  }
  for (let y = 0, i = 0; y < height; y++) {
    const up = Math.max(0, y - 2) * width, down = Math.min(height - 1, y + 2) * width;
    for (let x = 0; x < width; x++, i++) {
      const light = (hills[down + Math.max(0, x - 2)] - hills[up + Math.min(width - 1, x + 2)]) * 6; // a luz vem do alto e da direita
      pixels[i] = painters[regions[i]](x, y, light, patches[i], hills[i]);
    }
  }
};

// Espalha os enfeites miúdos (MAP_FLORA, na seção 3) em fileiras, do longe para o perto. "isFree" diz onde não atrapalham
const scatterProps = (brush, stops, regions, isFree) => {
  const { width, height } = brush;
  for (let y = 5; y < height + 5; y += 6) for (let x = brush.randomInt(9); x < width; x += 9) {
    const region = regions[Math.min(height - 1, y) * width + x], { spread, kinds } = MAP_FLORA[stops[region].level.id] ?? MAP_FLORA.campo;
    if (!brush.chance((9 * 6) / (spread * spread * 0.72))) continue;
    const at = Math.round(x + brush.jitter(6)), foot = Math.round(y + brush.jitter(4));
    if (isFree(at, foot)) kinds[brush.randomInt(kinds.length)](brush, at, foot);
  }
};

// Céu e serras ao longe, no alto do mapa. Na tela larga, a fumaça da queimada vem da esquerda, de onde o fogo parte. As nuvens
// saem de um relevo três vezes mais alto que o céu, que achatado dá faixas deitadas, e se inclinam com o vento
const paintHorizon = (raster, skyline, isWide) => {
  const { width } = raster, sheet = width + skyline + 9;
  const clouds = reliefField({ width: sheet, height: skyline * 3 + 9 }, 44, 41);
  const far = waves(width, [3, 3, 0.1], [7, 2.4, 0.4], [19, 1.2]), near = waves(width, [4, 2.4, 0.6], [11, 1.8, 0.2], [29, 0.8]);
  const smoky = colorsOf(['smokeDark', 'smokeDark', 'smoke', 'smokeGlow', 'ember']), clear = colorsOf(['sky1', 'sky2', 'sky3', 'sky4']);
  for (let x = 0; x < width; x++) {
    const last = Math.round(skyline + near[x]), ridge = skyline - 7 + far[x], burning = isWide ? 0.66 - (x / width) * 2 : -9;
    const whiteFrom = 0.17 + Math.max(0, burning + 0.75) * 0.7; // perto da fumaça não há nuvem branca
    for (let y = 0; y < last; y++) {
      const cloud = clouds[Math.min(skyline * 3, y * 3) * sheet + x + y] - 0.5, dot = BAYER[(y & 3) * 4 + (x & 3)] / 16;
      const smoke = burning + cloud * 1.3 + (1 - y / skyline) * 0.16, isSmoky = smoke > dot * 0.07;
      const level = isSmoky ? (y / skyline) * 4.2 - 0.3 - smoke * 0.9 : (y / skyline) * 3.3 + cloud * 0.8;
      if (y > ridge) raster.set(x, y, y - ridge < 1 ? COLOR.farLight : burning > 0.13 + dot * 0.14 ? COLOR.farDark : COLOR.far);
      else if (!isSmoky && cloud > whiteFrom + dot * 0.05) {
        raster.set(x, y, cloud > whiteFrom + 0.07 + dot * 0.05 ? COLOR.cloudLight : COLOR.cloud);
      }
      else raster.set(x, y, ramp(x, y, level, isSmoky ? smoky : clear, 0.6));
    }
    for (let k = 0; k < 9; k++) if (k * 1.8 < BAYER[(k & 3) * 4 + (x & 3)]) raster.set(x, last + k, COLOR.mist); // a névoa do longe
  }
};

// --- Os marcos prontos ------------------------------------------------------------------------------------

// Contorno de um desenho: os vazios encostados nele. "times" engrossa
const ringOf = (sprite, times = 1) => {
  const { width, height } = sprite, ring = new Raster(width, height), body = sprite.pixels.slice();
  for (let turn = 0; turn < times; turn++) {
    const found = [];
    for (let i = 0; i < body.length; i++) {
      const x = i % width; // fora da folha não há nada: a leitura dá "undefined"
      if (!body[i] && ((x > 0 && body[i - 1]) || (x < width - 1 && body[i + 1]) || body[i - width] || body[i + width])) found.push(i);
    }
    found.forEach((i) => { ring.pixels[i] = body[i] = 1; });
  }
  return ring;
};

// A beirada de cima e da direita, onde a luz bate: é o que se vê da silhueta de um marco trancado
const rimOf = (sprite) => {
  const rim = new Raster(sprite.width, sprite.height);
  for (let y = 0; y < sprite.height; y++) for (let x = 0; x < sprite.width; x++) {
    if (sprite.get(x, y) && (!sprite.get(x, y - 1) || !sprite.get(x + 1, y))) rim.set(x, y, 1);
  }
  return rim;
};

// Cada marco é pintado uma vez só, com um contorno escuro que o separa do chão: { picture, halo, rim }, em que "halo" é o anel
// que acende na fase escolhida. A folha tem folga dos lados e em cima. Fase sem desenho próprio aparece com o do campo
const MARK_MARGIN = 3;
const landmarks = new Map();
const landmarkOf = (id) => {
  if (!landmarks.has(id)) {
    const { width, height } = LANDMARK_SIZE, picture = new Raster(width + MARK_MARGIN * 2, height + MARK_MARGIN);
    picture.blit(drawing(width, height, LANDMARKS[id] ?? LANDMARKS.campo, 5)(), MARK_MARGIN, MARK_MARGIN);
    picture.blit(ringOf(picture), 0, 0, COLOR.ink);
    landmarks.set(id, { picture, halo: ringOf(picture, 2), rim: rimOf(picture) });
  }
  return landmarks.get(id);
};
const markLeft = ({ x }) => x - LANDMARK_SIZE.width / 2 - MARK_MARGIN, markTop = ({ y }) => y - MARK_ROOM.height - MARK_MARGIN;
// O anel em volta da fase escolhida alterna dois tons; se ela está trancada, fica cor de pedra
const haloTone = (isLocked, clock) => {
  if (isLocked) return COLOR.uiStone;
  return clock % 0.9 < 0.6 ? COLOR.uiMid : COLOR.uiLight;
};

// --- O território pronto ----------------------------------------------------------------------------------

const shapesOn = (raster) => {
  const put = (x, y, color) => raster.set(Math.round(x), Math.round(y), color);
  return { ...createShapes(put), put };
};

// Onde um enfeite pode nascer: fora da trilha, do pé dos marcos e do lugar dos ovos
const freeSpots = ({ width, height }, { stops, nooks, parts, skyline }) => {
  const taken = new Raster(width, height), { disc, oval } = shapesOn(taken);
  parts.flat().forEach(({ x, y }, i) => { if (i % 3 === 0) disc(x, y + 1, 5, 1); });
  stops.forEach(({ x, y }) => { oval(x, y + 9, 24, 13, 1); taken.rect(x - 37, y - 40, 74, 42, 1); oval(x, y - 40, 34, 22, 1); });
  nooks.forEach(({ x, y }) => oval(x, y, 16, 15, 1));
  return (x, y) => y > skyline + 9 && y < height + 5 && !taken.get(x, Math.min(height - 1, y));
};

// Os passos da pintura, na ordem: cada um completa o território. Em separado, para o mapa ir ficando pronto na tela inicial
// sem travar um quadro
const TERRITORY_STEPS = [
  (land) => {
    const { room } = land, plan = planTrail(room, journeyStops().length);
    const stops = plan.stops.map((stop, index) => ({ ...stop, index, level: levelAt(index) }));
    const parts = stops.slice(1).map((stop, i) => trailPart(stops[i], stop, room.width, i));
    return {
      ...land, stops, parts, nooks: placeNooks({ ...plan, stops }, room.foot), isWide: plan.isWide, skyline: room.top + 16,
      ground: new Raster(room.width, plan.height),
    };
  },
  (land) => ({ ...land, regions: divideLand(land.ground, land.stops) }),
  (land) => { paintLand(land.ground, land.stops, land.regions); return land; },
  (land) => {
    const { ground, stops, regions, skyline, isWide } = land, { width, height } = ground;
    const isFree = freeSpots(ground, land);
    paintHorizon(ground, skyline, isWide);
    scatterProps({ ...createDice(8), ...shapesOn(ground), width, height }, stops, regions, isFree);
    return { ...land, isFree };
  },
  ...LANDMARK_IDS.map((id) => (land) => { landmarkOf(id); return land; }),
];

let territory = null; // o último pintado: { key, step, ... }
const isPainted = (room) => territory?.key === Object.values(room).join() && territory.step === TERRITORY_STEPS.length;
const territoryStep = (room) => {
  if (isPainted(room)) return false;
  const key = Object.values(room).join();
  if (territory?.key !== key) territory = { key, room, step: 0 };
  territory = { ...TERRITORY_STEPS[territory.step](territory), step: territory.step + 1 };
  return true;
};
const territoryFor = (room) => {
  while (territoryStep(room));
  return territory;
};

// --- O território como está para este jogador -----------------------------------------------------------------

// Trancada: escura, só a silhueta. Aberta: em cores. Feita: o fogo já passou, e o chão está queimado. Com os três ovos salvos,
// a vida volta: o verde rebrota na cinza
const stateOf = (profile, index) => {
  if (!canEnter(profile, index)) return 'locked';
  if (index >= LEVELS.length) return 'open';
  const { done, eggs } = levelRecord(profile, LEVELS[index].id);
  return !done ? 'open' : countEggs(eggs) === EGGS_PER_LEVEL ? 'reborn' : 'burnt';
};
const isScorched = (state) => state === 'burnt' || state === 'reborn';

// Cada cor do chão em versão queimada, de brilho parecido. Água e brasa ficam como são
const SINGED = (() => {
  const kept = /^(pool|fire|ember|glow|ui|mist|far|sky|cloud|smoke)/;
  const tones = [[70, 'charDark'], [118, 'char'], [178, 'charLight'], [256, 'smoke']];
  return Uint8Array.from([0, ...COLOR_NAMES.map((name, i) => {
    const day = MAP_BIOME.tones[name] ? hexToRgb(MAP_BIOME.tones[name]) : PALETTE_RGB[i][0], light = brightnessOf(day);
    return kept.test(name) ? i + 1 : COLOR[tones.find(([most]) => light < most)[1]];
  })]);
})();

const LOCKED_SHADE = 3; // o escuro das regiões trancadas, de 0 a 4
const WATERS = new Set(colorsOf(['poolShine', 'poolLight', 'poolMid', 'poolDark']));

// Estrada de terra batida, com a beirada escura e a largura irregular. Em cima d'água, vira ponte de tábuas
const paintTrail = (map, { parts, stops, ground }) => {
  const { disc, oval, put } = shapesOn(map), dice = createDice(4);
  const points = parts.flat().map(({ x, y }, i) => ({
    x, y, i, half: 1.5 + Math.sin(i * 0.23) * 0.3 + dice.jitter(0.4), isWet: WATERS.has(ground.get(Math.round(x), Math.round(y))),
  }));
  points.forEach(({ x, y, half }) => disc(x, y + 0.8, half + 1.1, COLOR.soilDeep));
  stops.forEach(({ x, y }) => {
    oval(x, y + 1, 11, 5, COLOR.soilDeep);
    oval(x, y, 10, 4, COLOR.moundLight);
    oval(x, y - 0.5, 8.5, 3, COLOR.fieldLight);
  });
  points.forEach(({ x, y, half, isWet }) => { if (!isWet) disc(x, y, half + 0.2, COLOR.moundLight); });
  points.forEach(({ x, y, half, isWet }) => { if (!isWet) disc(x, y - 0.5, half - 0.6, COLOR.fieldLight); });
  points.forEach(({ x, y, i, isWet }) => {
    if (isWet) for (let k = -2; k <= 2; k++) put(x, y + k, k === 2 ? COLOR.logDark : i % 3 ? COLOR.logLight : COLOR.log);
  });
};

// Tira do escuro os pixels que um desenho cobre
const clearShade = ({ shade, width, height }, picture, left, top) => {
  const firstX = Math.max(0, -left), lastX = Math.min(picture.width, width - left), lastY = Math.min(picture.height, height - top);
  for (let y = Math.max(0, -top); y < lastY; y++) for (let x = firstX; x < lastX; x++) {
    if (picture.pixels[y * picture.width + x]) shade[(top + y) * width + left + x] = 0;
  }
};

// A linha de fogo: labaredas onde uma região queimada encosta na próxima fase por fazer
const findFront = ({ regions, ground, isFree, skyline }, states) => {
  const { width, height } = ground;
  const dice = createDice(9), isBurning = (x, y) => isScorched(states[regions[y * width + x]]), spots = [];
  const isBorder = (x, y) => [[5, 0], [-5, 0], [0, 5], [0, -5]].some(([dx, dy]) => (
    y + dy < height && x + dx < width && x + dx >= 0 && states[regions[(y + dy) * width + x + dx]] === 'open'
  ));
  for (let y = skyline + 16; y < height - 1; y += 4) for (let x = 4 + dice.randomInt(5); x < width - 4; x += 5) {
    if (!isBurning(x, y) || !isFree(x, y) || WATERS.has(ground.get(x, y)) || !isBorder(x, y)) continue;
    if (spots.every((spot) => Math.abs(spot.x - x) > 6 || Math.abs(spot.y - y) > 7)) spots.push({ x, y, beat: dice.random() * 6 });
  }
  return spots;
};

// Brotos na cinza das regiões que renasceram, brasas nas outras. Devolve de onde sai fumaça
const scatterLife = (map, { regions, isFree }, states, isSinged) => {
  const { width, height } = map, { put } = shapesOn(map), dice = createDice(6), smokes = [];
  const sprouts = colorsOf(['leafLight', 'grassLight', 'leaf']);
  for (let tries = 0; tries < (width * height) / 60; tries++) {
    const x = dice.randomInt(width), y = dice.randomInt(height), state = states[regions[y * width + x]];
    if (!isScorched(state) || !isFree(x, y) || !isSinged(y * width + x)) continue;
    if (state === 'reborn') {
      put(x, y, COLOR.leaf);
      put(x - 1, y - 1, sprouts[tries % 3]);
      put(x + 1, y - 1, sprouts[(tries + 1) % 3]);
    } else if (tries % 5 === 0) put(x, y, tries % 2 ? COLOR.ember : COLOR.fireDark);
    if (state === 'burnt' && tries % 40 === 0) smokes.push({ x, y, beat: dice.random() * 9 });
  }
  return smokes;
};

const SINGE_FROM = { burnt: 0.36, reborn: 0.6 }; // acima deste ponto do relevo, o chão está queimado
const dressTerritory = (land, states) => {
  const { stops, ground, regions, skyline } = land, { width, height } = ground, firstLand = (skyline - 3) * width;
  const map = new Raster(width, height), burns = reliefField(ground, 12, 31), { pixels } = map;
  const reach = Float32Array.from(states, (state) => SINGE_FROM[state] ?? 9), isLocked = states.map((state) => state === 'locked');
  map.shade = new Uint8Array(width * height);
  for (let i = 0; i < pixels.length; i++) {
    const region = regions[i], isLand = i >= firstLand;
    pixels[i] = isLand && burns[i] > reach[region] ? SINGED[ground.pixels[i]] : ground.pixels[i];
    if (isLand && isLocked[region]) map.shade[i] = LOCKED_SHADE;
  }
  const smokes = scatterLife(map, land, states, (i) => burns[i] >= reach[regions[i]]);
  paintTrail(map, land);
  [...stops].sort((a, b) => a.y - b.y).forEach((stop) => {
    const { picture, rim } = landmarkOf(stop.level.id), left = markLeft(stop), top = markTop(stop);
    map.blit(picture, left, top, isLocked[stop.index] ? COLOR.extra12 : 0);
    if (isLocked[stop.index]) map.blit(rim, left, top, COLOR.extra11);
    clearShade(map, picture, left, top);
  });
  return { map, front: states.slice(0, -1).includes('open') ? findFront(land, states) : [], smokes };
};

// As versões prontas: a de agora e, quando o fogo acaba de avançar, a de antes
const dressed = new Map();
const dressedFor = (land, profile) => {
  const states = land.stops.map(({ index }) => stateOf(profile, index)), key = `${land.key}/${states.join()}`;
  if (!dressed.has(key)) {
    if (dressed.size > 1) dressed.delete(dressed.keys().next().value);
    dressed.set(key, dressTerritory(land, states));
  }
  return dressed.get(key);
};

// Fora da fuga, com o cenário já pronto, vai adiantando a pintura do mapa, um passo por quadro: assim ele abre na hora
const isSceneryReady = ({ level: { biome } }) => picturesOf(biome).every(([name]) => pictureOf(biome, name));
const readyJourney = (view, { profile, world }) => {
  const { room } = planMap(view);
  if (isPainted(room)) dressedFor(territory, profile);
  else if (isSceneryReady(world)) territoryStep(room);
};

// --- O mapa vivo ------------------------------------------------------------------------------------------

const pointAt = ({ stops, parts }, place) => {
  const index = Math.min(Math.floor(place), parts.length - 1), part = parts[index];
  return index < 0 ? stops[0] : part[Math.round((place - index) * (part.length - 1))];
};

// O tatuzinho vai aonde se olha, mas não entra em fase trancada: espera na última que está aberta
const lastOpen = (profile) => Math.max(...journeyStops().map((_, index) => (canEnter(profile, index) ? index : 0)));

const scrollOf = (land, area, y) => clamp(Math.round(y - 20 - area.height / 2), 0, Math.max(0, land.ground.height - area.height));

// Copia para o quadro as linhas do território que estão à vista
const showLand = (frame, map, area, scroll, leftOf = () => 0, rightOf = () => area.width) => {
  for (let y = 0; y < area.height; y++) {
    const left = clamp(leftOf(y), 0, area.width), right = clamp(rightOf(y), 0, area.width);
    const start = (y + scroll) * map.width, into = y * frame.width;
    if (right <= left) continue;
    frame.pixels.set(map.pixels.subarray(start + left, start + right), into + left);
    frame.shade.set(map.shade.subarray(start + left, start + right), into + left);
  }
};

const scattered = (seed) => { const value = Math.sin(seed * 127.1) * 43758.5453; return value - Math.floor(value); };

// Pontos que nascem, andam e somem (LANDMARK_LIFE)
const drawMotes = (frame, { at: [x, y, width, height], go: [goX, goY], life, count, colors, puff = 0 }, left, top, time) => {
  for (let i = 0; i < count; i++) {
    const beat = time / life + i / count, turn = Math.floor(beat), age = beat - turn, seed = i * 7.3 + turn * 3.1;
    const column = left + x + scattered(seed) * width + goX * age * life, row = top + y + scattered(seed + 0.5) * height + goY * age * life;
    const color = COLOR[colors[i % colors.length]];
    if (!puff) { frame.set(Math.round(column), Math.round(row), color); continue; }
    const radius = 1 + puff * Math.sin(Math.min(1, age * 1.4) * Math.PI * 0.5);
    for (let dy = -Math.ceil(radius); dy <= radius; dy++) for (let dx = -Math.ceil(radius); dx <= radius; dx++) {
      const px = Math.round(column) + dx, py = Math.round(row) + dy;
      if (dx * dx + dy * dy <= radius * radius && (age < 0.5 || (px + py) % 2 === 0)) frame.set(px, py, color); // no fim ela rareia
    }
  }
};

// A linha de fogo no chão, entre o que já queimou e o que ainda está de pé
const drawFront = (frame, front, scroll, height, time) => {
  for (const { x, y, beat } of front) {
    const step = Math.floor(time * 7 + beat * 3), sprite = step % 2 ? SPRITES.flameSmall : mirrorOf(SPRITES.flameSmall), row = y - scroll;
    if (row > 0 && row < height + 9) frame.blit(sprite, x - 3, row - sprite.height + (step % 3 === 0 ? 1 : 0));
  }
};
const WISP = deepFreeze({ at: [-1, -2, 2, 1], go: [4, -9], life: 2.8, count: 3, colors: ['smoke', 'smokeDark'], puff: 2.2 });
const drawSmokes = (frame, smokes, scroll, time) => smokes.forEach(({ x, y, beat }) => (
  drawMotes(frame, WISP, x, y - scroll, time + beat)
));

// O avanço do fogo: a versão nova do mapa toma a antiga num círculo que cresce a partir da fase completada. As labaredas só
// aparecem na região dela; dali em diante é a fase seguinte que clareia
const SPREAD_TIME = 1.7;
const drawSpread = (frame, { area, scroll, before, now, land }, stop, spent) => {
  const { width } = land.ground, radius = Math.max(0, spent - 0.15) * 135, centerY = stop.y - 24;
  const edge = (y) => {
    const down = y + scroll - centerY;
    return Math.abs(down) < radius ? Math.sqrt(radius * radius - down * down) + Math.sin(y * 0.7) * 2.5 : -1;
  };
  showLand(frame, before.map, area, scroll);
  showLand(frame, now.map, area, scroll, (y) => Math.round(stop.x - edge(y)), (y) => Math.round(stop.x + edge(y)));
  const count = Math.round(radius * 0.8), ring = Array.from({ length: count }, (_, i) => {
    const angle = (i / count) * Math.PI * 2;
    return { x: Math.round(stop.x + Math.cos(angle) * radius), y: Math.round(centerY + Math.sin(angle) * radius), beat: i * 1.7 };
  });
  const isInside = ({ x, y }) => x > 0 && x < width && y > land.skyline && land.regions[y * width + x] === stop.index;
  drawFront(frame, ring.filter(isInside), scroll, area.height, spent);
};

const MINI_STEPS = Object.freeze(['miniStep1', 'miniStand', 'miniStep2', 'miniStand']);
const drawWalker = (frame, land, game, spot, scroll) => {
  const { profile, ui, time } = game, last = lastOpen(profile), canGo = spot.place <= last && (spot.nook === null || canEnter(profile, spot.nook));
  const isWalking = canGo && time > ui.gazeAt && !isThere(game, spot);
  const { x, y } = spotPoint(land, canGo ? spot : { place: Math.min(spot.place, last), nook: null, out: 0 });
  const isLeftward = isWalking && spotPoint(land, walkerAt({ ui, time: time + 0.05 })).x < x;
  const step = Math.floor(time * 11) % 4, pose = isWalking ? MINI_STEPS[step] : time % 3.4 < 0.14 ? 'miniBlink' : 'miniStand';
  const sprite = isLeftward ? mirrorOf(SPRITES[pose]) : SPRITES[pose];
  const left = Math.round(x) - 10, top = Math.round(y) - 8 - (isWalking && step % 2 ? 1 : 0) - scroll;
  for (const [dx, dy] of CROSS) frame.blit(sprite, left + dx, top + dy, COLOR.uiLight); // o fio claro o destaca do chão
  frame.blit(sprite, left, top);
  clearShade(frame, sprite, left, top);
  // os marcos que estão mais para cá passam na frente dele
  land.stops.filter((stop) => stop.index <= last && stop.y - 7 > y + 1 && Math.abs(stop.x - x) < 52 && stop.y - y < 80)
    .forEach((stop) => frame.blit(landmarkOf(stop.level.id).picture, markLeft(stop), markTop(stop) - scroll));
};

// O território na tela: o chão, o fogo, o que se mexe em cada marco, o destaque da fase escolhida e o tatuzinho
const drawJourney = (frame, view, game, clock) => {
  const { area, room } = planMap(view), land = territoryFor(room), now = dressedFor(land, game.profile), { profile, ui } = game;
  const spot = walkerAt(game), scroll = scrollOf(land, area, spotPoint(land, spot).y), time = REDUCED_MOTION ? 0 : clock;
  const spent = game.time - ui.openedAt, isSpreading = ui.before && spent < SPREAD_TIME && !REDUCED_MOTION;
  frame.pixels.fill(COLOR.uiInk);
  frame.shade.fill(0);
  // o fogo sai da fase recém-completada, esteja o tatuzinho onde estiver
  if (isSpreading) drawSpread(frame, { area, scroll, before: dressedFor(land, ui.before), now, land }, land.stops[game.index], spent);
  else {
    showLand(frame, now.map, area, scroll);
    drawFront(frame, now.front, scroll, area.height, time);
    drawSmokes(frame, now.smokes, scroll, time);
  }
  land.stops.forEach((stop) => {
    const isLocked = !canEnter(profile, stop.index), left = markLeft(stop), top = markTop(stop) - scroll;
    if (top > area.height || top < -80) return;
    if (stop.index === ui.level) {
      const { halo } = landmarkOf(stop.level.id);
      frame.blit(halo, left, top, haloTone(isLocked, clock));
      clearShade(frame, halo, left, top);
    }
    if (isLocked || isSpreading) return;
    (LANDMARK_LIFE[stop.level.id] ?? []).forEach((motes) => drawMotes(frame, motes, left + MARK_MARGIN, top + MARK_MARGIN, time));
  });
  drawNooks(frame, land, game, scroll, time);
  drawWalker(frame, land, game, spot, scroll);
};
