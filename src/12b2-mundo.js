// --- O palco ----------------------------------------------------------------------------------------
// O que as funções de desenho recebem: "lens" converte do mundo para a tela, e o resto é a fase em andamento.

// Conversão do mundo para a tela neste quadro. Tudo é arredondado do mesmo jeito para nada tremer sobre o chão
const createLens = (view, { camera }, shake = { x: 0, y: 0 }) => {
  const left = camera.left - shake.x, base = view.groundY + Math.round(camera.y) + shake.y;
  return { left, base, column: (x) => Math.floor(x) - left, row: (height) => base - Math.round(height) };
};

const createStage = (view, game, shake) => {
  const { world, time } = game, { level, map } = world;
  return { view, game, world, level, map, time, biome: level.biome, dark: level.dark ?? 2, lens: createLens(view, world, shake) };
};

const frameAt = (frames, age, rate) => SPRITES[frames[Math.floor(age * rate) % frames.length]];

// Desenho espelhado, feito uma vez só
const mirrors = new WeakMap();
const mirrorOf = (sprite) => mirrors.get(sprite) ?? mirrors.set(sprite, sprite.mirrored()).get(sprite);

const standOn = (frame, sprite, x, lens, height) => frame.blit(sprite, lens.column(x), lens.row(height) + SINK - sprite.height);
const isSeen = (frame, { lens }, x, width, margin = 60) => { const column = lens.column(x); return column < frame.width + margin && column + width > -margin; };

// Labareda baixa num trecho de chão: cada coluna tem a sua altura, que dança. Serve para foguinho e para gruta em chamas
const drawBlaze = (frame, left, width, tall, time, rowOf, topOf = () => 0) => {
  for (let i = 0; i < width; i++) {
    const x = left + i;
    if (x < 0 || x >= frame.width) continue;
    const edge = Math.min(1, (Math.min(i, width - 1 - i) + 2) / Math.min(12, width / 2 + 1));
    const dance = Math.sin(i * 0.55 + time * 9) * 0.22 + Math.sin(i * 0.23 - time * 6.3) * 0.26 + Math.sin(i * 1.3 + time * 14) * 0.1;
    const floor = rowOf(i), height = Math.round(tall * edge * (0.62 + dance)), top = Math.max(0, topOf(i), floor - height);
    const last = Math.min(frame.height - 1, floor), size = Math.max(1, height); // fora do laço, que passa por cada ponto
    for (let row = top; row <= last; row++) {
      const heat = (floor - row) / size;
      frame.set(x, row, heat < 0.22 ? COLOR.fireCore : heat < 0.5 ? COLOR.fireLight : heat < 0.78 ? COLOR.fire : COLOR.fireDark);
    }
  }
};

// --- Plataformas finas e cipós --------------------------------------------------------------------------
// Cada aparência recebe (pincel, dados): a origem do pincel é a ponta esquerda, na linha em que se pisa; "drop" é quanto a
// outra ponta fica mais baixa. A folha tem 14 px de folga em cima e 26 embaixo

const LEDGE_MARGIN = deepFreeze({ top: 14, bottom: 26, side: 10 });
const LEDGE_SKINS = {
  galho: (brush, { width, drop }) => {
    brush.limb([[-6, 5], [width * 0.4, 4 + drop * 0.4], [width + 4, 4 + drop]], 7, 4, COLOR.logLight, COLOR.log);
    brush.limb([[-6, 8], [width * 0.5, 7 + drop * 0.5], [width, 6 + drop]], 2, 1, COLOR.logDark, COLOR.logDark);
    for (let x = 6; x < width; x += 12 + brush.randomInt(9)) {
      paintFoliage(brush, x, 3 + (drop * x) / width, 9, 5, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark]);
    }
  },
  tabua: (brush, { width, drop }) => {
    for (let x = 0; x < width; x++) {
      const y = Math.round((drop * x) / width);
      brush.put(x, y, COLOR.logLight); brush.put(x, y + 1, COLOR.log); brush.put(x, y + 2, COLOR.log); brush.put(x, y + 3, COLOR.logDark);
      if (x % 17 === 16) for (let k = 0; k < 4; k++) brush.put(x, y + k, COLOR.logDark);
    }
  },
  pedra: (brush, { width, drop }) => {
    for (let x = 0; x < width; x++) {
      const y = Math.round((drop * x) / width), thick = 7 + Math.round(4 * Math.sin((x / width) * Math.PI) + grain(x >> 2, 3) * 3);
      for (let k = 0; k < thick; k++) brush.put(x, y + k, k < 2 ? COLOR.rockLight : k < thick - 3 ? COLOR.rock : COLOR.rockDark);
    }
  },
  orelha: (brush, { width }) => { // orelha-de-pau: fungo em prateleira
    for (let x = 0; x < width; x++) {
      const bulge = Math.sqrt(Math.max(0, 1 - ((x - width / 2) / (width / 2)) ** 2)), thick = Math.round(3 + bulge * 8);
      for (let k = 0; k < thick; k++) brush.put(x, k, k === 0 ? COLOR.white : k < 3 ? COLOR.fungus : k < thick - 2 ? COLOR.logLight : COLOR.logDark);
    }
  },
  raiz: (brush, { width, drop }) => {
    const points = [[-6, 4], [width * 0.3, 6 + drop * 0.3], [width * 0.7, 3 + drop * 0.7], [width + 6, 4 + drop]];
    brush.limb(points, 6, 5, COLOR.logLight, COLOR.logDark);
  },
};

const ledgePictures = new Map();
const ledgePicture = ({ biome }, { x, y, width, to, skin }) => {
  const key = `${biome.id}/${skin}/${x}/${y}/${width}/${to}`;
  if (!ledgePictures.has(key)) {
    const paint = biome.ledges?.[skin] ?? LEDGE_SKINS[skin], { top, bottom, side } = LEDGE_MARGIN, drop = y - to, lift = Math.max(0, -drop);
    if (!paint) throw new Error(`Não existe a plataforma "${skin}"`);
    const raster = new Raster(width + side * 2, top + bottom + Math.abs(drop));
    const put = (left, row, color) => raster.set(Math.round(left) + side, Math.round(row) + top + lift, color);
    paint({ ...createDice(x * 13 + 7), ...createShapes(put), put }, { width, drop });
    ledgePictures.set(key, { raster, lift });
  }
  return ledgePictures.get(key);
};

const drawLedges = (frame, stage) => {
  for (const ledge of stage.map.ledges) {
    if (!isSeen(frame, stage, ledge.x, ledge.width)) continue;
    const { raster, lift } = ledgePicture(stage, ledge);
    frame.blit(raster, ledge.x - LEDGE_MARGIN.side - stage.lens.left, stage.lens.row(ledge.y) - LEDGE_MARGIN.top - lift);
  }
};

// Cipó: duas cores trançadas, folhas dos lados, e balança com o tatu agarrado
const drawVines = (frame, stage) => {
  const { lens, time, world: { hero, ground } } = stage;
  for (const { x, top, bottom, lean = 0 } of ground.vines) {
    if (!isSeen(frame, stage, x, 1, 60 + Math.abs(lean))) continue;
    const first = lens.row(top), last = lens.row(bottom), held = hero.vine?.x === x ? 2.4 : 1;
    for (let row = Math.max(0, first); row < Math.min(frame.height, last); row++) {
      const down = row - first, along = down / Math.max(1, last - first), sway = Math.sin(time * 1.6 + along * 3 + x) * along * 2.2 * held;
      const column = Math.round(lens.column(x) + lean * along + sway), twist = down % 6 < 3;
      frame.set(column, row, twist ? COLOR.leaf : COLOR.leafLight);
      frame.set(column + 1, row, twist ? COLOR.leafDark : COLOR.leaf);
      if (down % 13 !== 6) continue;
      const isRight = (down / 13) & 1; // uma folha para cada lado, alternadas
      for (let i = 1; i < 5; i++) frame.set(column + (isRight ? 1 + i : -i), row - (i >> 1), i < 3 ? COLOR.leafLight : COLOR.leaf);
    }
  }
};

// --- Aparência das engenhocas ------------------------------------------------------------------------------
// Uma função por aparência ("skin"), que recebe (tela, item, palco). O bioma pode trazer as suas em "skins"

// Laje, folha, tora: tudo que é plataforma tem a mesma medida, "width" de largura e o topo em "height"
const eachColumn = (frame, item, { lens }, paint) => {
  const left = lens.column(item.x), top = lens.row(item.height);
  for (let i = 0; i < item.width; i++) if (left + i >= 0 && left + i < frame.width) paint(left + i, top, i, item.width);
};

// A cor da tora na coluna "i" e na linha "k": a ponta serrada mostra os anéis; a casca é clara em cima, com veios, e escura embaixo
const logTone = (i, k, width) => {
  if (i > width - 6) return k % 4 === 1 ? COLOR.logDark : COLOR.logLight;
  if (k < 2) return COLOR.logLight;
  return k >= 8 || grain(i >> 3, k) > 0.75 ? COLOR.logDark : COLOR.log;
};
const drawLog = (frame, item, stage) => eachColumn(frame, item, stage, (x, top, i, width) => {
  const bob = Math.round(Math.sin(stage.time * 2 + item.x * 0.1) * 0.6), end = Math.min(i, width - 1 - i), thick = end < 2 ? 9 : 11;
  for (let k = end < 2 ? 1 : 0; k < thick; k++) frame.set(x, top + k + bob, logTone(i, k, width));
});

const SKINS = {
  pedra: (frame, item, stage) => {
    const tremble = item.shaking > 0 && !item.gone ? Math.round(Math.sin(stage.time * 70)) : 0;
    eachColumn(frame, item, stage, (x, top, i, width) => {
      const thick = 8 + Math.round(Math.sin((i / width) * Math.PI) * 4 + grain(i >> 2, 9) * 3);
      for (let k = 0; k < thick; k++) {
        const isDark = (i * 3 + k * 5) % 19 < 2 || k >= thick - 3; // as manchas e a sombra de baixo
        frame.set(x + tremble, top + k, k < 2 ? COLOR.rockLight : isDark ? COLOR.rockDark : COLOR.rock);
      }
    });
  },
  folha: (frame, item, stage) => eachColumn(frame, item, stage, (x, top, i, width) => { // vitória-régia: borda virada para cima
    const isRim = i < 3 || i > width - 4, lit = isRim ? 0 : 1; // "lit": até que linha bate a luz
    for (let k = isRim ? -4 : 0; k < 4; k++) frame.set(x, top + k, k < lit ? COLOR.leafLight : isRim || k < 3 ? COLOR.leaf : COLOR.leafDark);
    if (i % 9 === 4) frame.set(x, top, COLOR.leaf);
  }),
  tora: drawLog,
  estalactite: (frame, item, stage) => {
    const { lens } = stage, tremble = item.state === 'warn' ? Math.round(Math.sin(stage.time * 64) * 1.4) : 0, middle = lens.column(centerX(item));
    for (let k = 0; k < item.tall; k++) {
      const half = (item.width / 2) * (1 - k / item.tall) ** 0.8, row = lens.row(item.height) - item.tall + k;
      for (let i = -Math.floor(half); i <= half; i++) {
        frame.set(middle + i + tremble, row, i > half * 0.4 ? COLOR.rockLight : i > -half * 0.4 ? COLOR.rock : COLOR.rockDark);
      }
    }
  },
  tronco: (frame, item, stage) => drawLog(frame, { ...item, height: item.height + (item.state === 'landed' ? item.tall : 12) }, stage),
  // Árvore seca que tomba: o tronco gira em volta do pé, com dois galhos e um resto de copa na ponta
  arvore: (frame, item, { lens }) => {
    const angle = (item.lean * Math.PI) / 2, along = [Math.sin(angle) * item.toward, Math.cos(angle)], across = [along[1], -along[0]];
    const footX = lens.column(item.foot), footY = lens.row(item.height) - item.lean;
    const put = (far, side, color) => frame.set(
      Math.round(footX + along[0] * far + across[0] * side), Math.round(footY - along[1] * far - across[1] * side), color,
    );
    const half = (far) => 6.5 - (far / item.tall) * 2.5;
    for (let far = 0; far < item.tall; far += 0.5) for (let side = -half(far); side <= half(far); side += 0.5) {
      const light = side * (item.toward > 0 ? -1 : 1) * (item.lean > 0.5 ? 1 : -1);
      const isDark = light < -half(far) + 2 || grain(far >> 2, side >> 1) > 0.8; // a sombra e os veios da casca
      put(far, side, light > half(far) - 1.6 ? COLOR.logLight : isDark ? COLOR.logDark : COLOR.log);
    }
    for (const [start, reach, side] of [[0.55, 26, 1], [0.72, 20, -1], [0.9, 14, 1]]) for (let k = 0; k < reach; k++) { // os galhos
      const far = item.tall * start + k * 0.8, out = side * (4 + k * 0.7);
      put(far, out, COLOR.logDark);
      put(far, out + 1, COLOR.logLight);
    }
  },
  matacao: (frame, item, { lens }) => { // pedra redonda, com manchas que giram
    const radius = item.size / 2, centerX = lens.column(item.x + radius), centerY = lens.row(item.height + radius);
    for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
      const far = Math.hypot(i, j);
      if (far > radius) continue;
      const angle = Math.atan2(j, i) - item.spin, spot = Math.sin(angle * 3) * far > radius * 0.55;
      const isDark = spot || j - i > radius * 0.7;
      const tone = far > radius - 1.2 ? COLOR.ink : i - j > radius * 0.75 ? COLOR.rockLight : isDark ? COLOR.rockDark : COLOR.rock;
      frame.set(Math.round(centerX + i), Math.round(centerY + j), tone);
    }
  },
  agua: (frame, item, stage) => { // jato
    const { lens, time } = stage, left = lens.column(item.x), floor = lens.row(item.height);
    const warning = !item.blowing && item.every - (item.moment ?? 0) < 0.6;
    const tall = item.blowing ? item.tall * Math.min(1, (item.moment ?? 1) * 5) : warning ? 14 : 5;
    for (let k = 0; k < tall; k++) {
      const spread = item.blowing ? 0.62 + (k / item.tall) * 0.38 : 0.5, half = (item.width / 2) * spread;
      for (let i = -Math.floor(half); i <= half; i++) {
        const flow = Math.sin(i * 0.7 + Math.floor(time * 24 - k * 0.4) * 0.9) + Math.sin(k * 0.22 - time * 30 + i);
        if (flow < (k > tall - 9 ? 0.6 : -0.7)) continue;
        frame.set(left + Math.round(item.width / 2) + i, floor - k, flow > 1 ? COLOR.white : Math.abs(i) > half - 3 ? COLOR.poolMid : COLOR.poolLight);
      }
    }
  },
  vento: (frame, item, { lens, time }) => {
    if (!item.blowing) return;
    const left = lens.column(item.x), floor = lens.row(item.height), isUp = Math.abs(item.lift) > Math.abs(item.push);
    for (let n = 0; n < (item.width * item.tall) / 1400; n++) {
      const seat = grain(n, 77), pace = 0.5 + grain(n, 5), along = wrap(time * pace * (isUp ? Math.sign(item.lift) : Math.sign(item.push)) + grain(n, 31), 1);
      for (let i = 0; i < 9; i++) {
        const x = isUp ? seat * item.width : along * item.width + i, y = isUp ? along * item.tall + i : seat * item.tall;
        frame.set(Math.round(left + x), Math.round(floor - y), COLOR.cloudLight);
      }
    }
  },
  cogumelo: (frame, item, { lens }) => {
    const squash = item.squash > 0 ? Math.round(Math.sin(item.squash * 25) * 3) : 0, middle = lens.column(centerX(item)), floor = lens.row(item.height);
    const tall = item.tall - squash;
    frame.rect(middle - 5, floor - tall + 5, 10, tall - 4, COLOR.egg);
    frame.rect(middle + 2, floor - tall + 5, 3, tall - 4, COLOR.eggLight);
    for (let i = -Math.floor(item.width / 2); i <= item.width / 2; i++) {
      const high = Math.round(Math.sqrt(1 - (i / (item.width / 2 + 0.5)) ** 2) * 11);
      for (let k = 0; k < high; k++) {
        const red = k > high - 3 ? COLOR.hatRedLight : i < -item.width / 5 ? COLOR.hatRedDark : COLOR.hatRed;
        frame.set(middle + i, floor - tall + 8 - k, (i * 5 + k * 3) % 17 < 3 ? COLOR.white : red);
      }
    }
  },
  fogo: (frame, item, { lens }) => {
    const left = lens.column(item.x), floor = lens.row(item.height), tall = item.tall * 1.25 * item.heat;
    if (tall < 2) return;
    shine(frame, left + item.width / 2, floor - tall * 0.4, 28 + tall);
    drawBlaze(frame, left, item.width, tall, item.age, () => floor + 1);
  },
  tabua: (frame, item, stage) => eachColumn(frame, item, stage, (x, top, i, width) => { // prancha de elevador, com as cordas nas pontas
    for (let k = 0; k < 6; k++) frame.set(x, top + k, i % 14 === 13 ? COLOR.logDark : k < 1 ? COLOR.logLight : k < 5 ? COLOR.log : COLOR.logDark);
    if (i === 3 || i === width - 4) for (let k = 1; k < 40; k++) frame.set(x + (i === 3 ? k >> 1 : -(k >> 1)), top - k, k % 3 ? COLOR.fieldDark : COLOR.field);
  }),
  cristal: (frame, item, { lens }) => {
    const middle = lens.column(centerX(item)), floor = lens.row(item.height);
    for (const [shift, tall, lean] of [[-6, 11, -0.25], [0, 18, 0.05], [6, 12, 0.3]]) {
      for (let k = 0; k < tall; k++) {
        const half = k > tall - 4 ? (tall - k) * 0.7 : 2.6;
        for (let i = -Math.floor(half); i <= half; i++) {
          frame.set(Math.round(middle + shift + lean * k + i), floor - k, i > 0 ? COLOR.white : i === 0 ? COLOR.glowCore : COLOR.glow);
        }
      }
    }
  },
  meteoro: (frame, item, { lens }) => {
    if (!item.clock) return;
    const x = lens.column(item.x), y = lens.row(item.height), dx = item.start[0] - item.end[0], dy = item.start[1] - item.end[1], length = Math.hypot(dx, dy);
    for (let n = 60; n >= 0; n--) {
      const radius = Math.max(1, 13 * (1 - n / 62)), wave = Math.sin(n * 0.7 + item.clock * 30) * n * 0.05;
      const left = x + (dx / length) * n * 3 + wave, top = y - (dy / length) * n * 3 + wave;
      const tone = n < 3 ? COLOR.white : n < 9 ? COLOR.fireCore : n < 22 ? COLOR.fireLight : n < 40 ? COLOR.fire : COLOR.fireDark;
      for (let j = -Math.floor(radius); j <= radius; j++) for (let i = -Math.floor(radius); i <= radius; i++) {
        if (i * i + j * j > radius * radius || (n > 24 && (i + j + n) & 1)) continue;
        frame.set(Math.round(left + i), Math.round(top + j), tone);
      }
    }
    shine(frame, x, y, 200);
  },
  placa: (frame, item, { lens }) => {
    const left = lens.column(item.x), floor = lens.row(item.height);
    frame.rect(left + 11, floor - 14, 4, 15, COLOR.logDark);
    frame.rect(left, floor - 28, 26, 15, COLOR.ink);
    frame.rect(left + 1, floor - 27, 24, 13, COLOR.log);
    frame.rect(left + 1, floor - 27, 24, 2, COLOR.logLight);
    [[4, 14], [4, 10], [4, 16]].forEach(([start, length], i) => frame.rect(left + start, floor - 23 + i * 3, length, 1, COLOR.logDark));
  },
  // Cortina d'água na frente do que ela esconde
  cascata: (frame, item, { lens, time }) => {
    const left = lens.column(item.x), top = lens.row(item.height + item.tall), floor = lens.row(item.height);
    for (let i = 0; i < item.width; i++) {
      const x = left + i, own = grain(i + item.x, 3), edge = Math.min(i, item.width - 1 - i);
      if (x < 0 || x >= frame.width) continue;
      for (let row = Math.max(0, top); row < Math.min(frame.height, floor); row++) {
        const fall = Math.floor(row * 0.5 - time * (62 + own * 34)), strand = grain(i >> 1, fall >> 3), at = row * frame.width + x;
        if (edge < 3 && strand < 0.5) continue;
        frame.pixels[at] = strand > 0.82 ? COLOR.white : strand > 0.5 ? COLOR.poolLight : strand > 0.2 ? COLOR.poolMid : COLOR.poolDark;
        frame.shade[at] &= 1;
      }
      if (floor < 0 || floor >= frame.height + 8) continue;
      for (let k = 0; k < 6 + own * 8; k++) if (Math.sin(i * 1.7 + k + time * 11) > 0.1) frame.set(x, floor - k, COLOR.white); // espuma no pé
    }
  },
};

const drawSkin = (fallback) => (frame, item, stage) => {
  const paint = stage.biome.skins?.[item.skin] ?? SKINS[item.skin] ?? SKINS[fallback];
  paint(frame, item, stage);
};

// --- O que está no caminho ---------------------------------------------------------------------------

const FLYING_BIRDIES = { birdA1: ['flyA1', 'flyA2', 'flyA3'], birdB1: ['flyB1', 'flyB2', 'flyB3'] };
const FLOATS = new Set(['pequi', 'bunch', 'egg']); // coletáveis que flutuam de leve

// Se um ponto está no miolo de um remendo sem emenda ("seal", na ficha) ainda fechado, ou seja, dentro da pedra
const isWalled = ({ map, opened }, { x, y }) => map.plugs.some(({ id, seal, x: left, width, tops, bases }) => {
  const i = Math.floor(x) - left;
  return seal > 0 && i >= 0 && i < width && y + 8 < tops[i] && y + 8 > bases[i] && opened[id] === undefined;
});

const DRAW_ITEM = {
  obstacle: (frame, item, { lens }) => standOn(frame, SPRITES[item.sprite], item.x, lens, item.height),
  animal: (frame, item, { lens }) => {
    const { frames, rate } = ANIMALS[item.species];
    standOn(frame, item.awake ? frameAt(frames, item.age, rate) : SPRITES[frames[1]], item.x, lens, item.height);
  },
  treat: (frame, item, { lens }) => {
    if (item.fleeing) {
      const sprite = frameAt(FLYING_BIRDIES[item.frames[0]], item.age, 14);
      standOn(frame, item.toward < 0 ? mirrorOf(sprite) : sprite, item.x, lens, item.height);
      return;
    }
    const floats = FLOATS.has(item.treat) ? Math.sin(item.age * 4 + item.x) * 1.6 : 0;
    standOn(frame, frameAt(item.frames, item.age, item.treat === 'worm' ? 5 : 2.5), item.x, lens, item.height + floats);
  },
  carcara: (frame, item, stage) => {
    if (item.awake) dropShadow(frame, stage, item.x + item.width / 2, item.height, 24);
    frame.blit(frameAt(CARCARA.frames, item.awake ? item.age : 0, 9), stage.lens.column(item.x), stage.lens.row(item.height) - BIRD_BOTTOM);
  },
  // Ovo secreto: brilha no escuro e solta uma faísca de vez em quando. Atrás de uma fachada fechada, ou dentro de um remendo sem emenda,
  // não: a luz vazaria na rocha
  secret: (frame, item, { lens, level, world }) => {
    const spot = { x: item.x + item.width / 2, y: item.height };
    if (enteredBy(world, spot).length || isWalled(world, spot)) return;
    const sprite = eggSprite(level.eggs[item.secret]), x = lens.column(item.x), floor = lens.row(item.height);
    shine(frame, x + 10, floor - 11, 44);
    frame.blit(sprite, x + 10 - sprite.width / 2, floor + 1 - sprite.height + Math.round(Math.sin(item.age * 2.4) * 0.7));
    const moment = (item.age * 0.8) % 1, angle = Math.floor(item.age * 0.8) * 2.4;
    if (moment >= 0.6) return;
    const sparkX = x + 10 + Math.cos(angle) * 11, sparkY = floor - 11 - Math.sin(angle) * 11 - moment * 6;
    for (const [dx, dy] of [[0, 0], ...CROSS]) frame.set(Math.round(sparkX + dx), Math.round(sparkY + dy), COLOR.white);
  },
  crumble: (frame, item, stage) => { if (!item.gone || item.gone < 0.6) drawSkin('pedra')(frame, item, stage); },
  float: drawSkin('folha'),
  mover: drawSkin('tora'),
  faller: (frame, item, stage) => { if (item.state !== 'gone') drawSkin('estalactite')(frame, item, stage); },
  topple: drawSkin('arvore'),
  critter: (frame, item, { lens }) => {
    const sprite = frameAt(item.frames, item.age, item.rate);
    standOn(frame, item.toward < 0 ? mirrorOf(sprite) : sprite, item.x, lens, item.height);
  },
  lift: drawSkin('tabua'),
  cover: (frame, item, { lens }) => {
    const sprite = SPRITES[item.sprite], left = lens.column(item.x), top = lens.row(item.height) + SINK - sprite.height, gone = item.clear * 15;
    if (!gone) { frame.blit(sprite, left, top); return; }
    const right = Math.min(sprite.width, frame.width - left), bottom = Math.min(sprite.height, frame.height - top);
    for (let y = Math.max(0, -top); y < bottom; y++) for (let x = Math.max(0, -left); x < right; x++) {
      const color = sprite.pixels[y * sprite.width + x];
      if (color && BAYER[(y & 3) * 4 + (x & 3)] >= gone) frame.set(left + x, top + y, color);
    }
  },
  boulder: drawSkin('matacao'),
  geyser: drawSkin('agua'),
  gust: drawSkin('vento'),
  bouncer: drawSkin('cogumelo'),
  flame: drawSkin('fogo'),
  lamp: (frame, item, stage) => {
    const { lens } = stage, reach = item.radius * item.lit * (1 + Math.sin(item.age * 2) * 0.03);
    if (item.lit > 0) shine(frame, lens.column(centerX(item)), lens.row(item.height + 10), reach);
    drawSkin('cristal')(frame, item, stage);
  },
  comet: drawSkin('meteoro'),
  curtain: drawSkin('cascata'),
  sign: drawSkin('placa'),
  sensor: () => {},
  decor: (frame, item, { lens }) => {
    const sprite = frameAt(item.frames, item.age, item.rate || 1);
    standOn(frame, item.flip ? mirrorOf(sprite) : sprite, item.x, lens, item.height);
  },
};
// Em que demão cada coisa entra: 'far' atrás do terreno, 'set' logo na frente dele, 'main' junto do tatu e 'front' na frente de tudo
const IN_FRONT = new Set(['curtain', 'gust', 'cover']);
const coatOf = (item) => {
  if (item.far) return 'far';
  if (item.front || IN_FRONT.has(item.kind) || GADGETS[item.kind]?.front) return 'front';
  return item.kind === 'decor' ? 'set' : 'main';
};

const drawItems = (frame, stage, coat) => {
  for (const item of stage.world.items) {
    if (coatOf(item) !== coat || !isSeen(frame, stage, item.x, item.width, 160)) continue;
    (GADGETS[item.kind]?.draw ?? DRAW_ITEM[item.kind])(frame, item, stage);
  }
};

// --- Ovos secretos -------------------------------------------------------------------------------------
// Cada um é uma casca com desenho próprio: "shell" são as três cores (luz, meio, sombra), "mark" a cor do desenho e
// "pattern", qual desenho

const EGG_PATTERNS = {
  pintas: (x, y) => Math.hypot(((x + (Math.floor(y / 5) % 2) * 3) % 6) - 2.5, (y % 5) - 2) < 1.5,
  listras: (x, y) => y % 5 < 2,
  ondas: (x, y) => (y + Math.round(Math.abs(((x + 2) % 8) - 4))) % 6 < 2,
  rede: (x, y) => (x + y) % 6 === 0 || (x - y + 60) % 6 === 0,
  lascas: (x, y) => grain(x >> 1, y >> 1) > 0.72,
  anel: (x, y) => Math.abs(y - 12) < 3,
  estrela: (x, y) => Math.abs(x - 9.5) + Math.abs(y - 12) < 5 && (Math.abs(x - 9.5) < 1.6 || Math.abs(y - 12) < 1.6),
};

const eggSprites = new Map();
const eggSprite = ({ name, look = {} }) => {
  if (!eggSprites.has(name)) {
    const { shell = ['eggLight', 'egg', 'eggDark'], mark = 'eggSpot', pattern = 'pintas' } = look, sprite = new Raster(20, 24);
    const isInside = (x, y) => { // a metade de cima é mais alta e mais fina
      const [tall, plump] = y < 13 ? [11.5, 0.94] : [9.5, 1];
      return Math.abs(x - 9.5) <= 8.6 * Math.sqrt(Math.max(0, 1 - ((y - 13) / tall) ** 2)) * plump;
    };
    for (let y = 0; y < 24; y++) for (let x = 0; x < 20; x++) {
      if (!isInside(x, y)) {
        if (CROSS.some(([dx, dy]) => isInside(x + dx, y + dy))) sprite.set(x, y, COLOR.ink);
        continue;
      }
      const light = (x - 9.5) / 9 - (y - 12) / 11, tone = light > 0.62 ? 0 : light > -0.62 ? 1 : 2;
      sprite.set(x, y, COLOR[EGG_PATTERNS[pattern](x, y) && tone < 2 ? mark : shell[tone]]);
    }
    for (const [x, y] of [[13, 6], [14, 7], [14, 8]]) sprite.set(x, y, COLOR.white);
    eggSprites.set(name, sprite);
  }
  return eggSprites.get(name);
};

// --- Tatu -------------------------------------------------------------------------------------------

const VINE_REACH = 9; // do meio do corpo às patas que seguram o cipó

// Correndo (run1 a run4) e enrolado (roll1 a roll4), os quatro desenhos se repetem; parado, ele respira e às vezes pisca
const cyclePose = (name, step, count = 4) => `${name}${wrap(Math.floor(step), count) + 1}`;
const idlePose = (time) => {
  if (time % 3.6 < 0.14) return 'blink';
  return Math.floor(time * 2.2) % 2 ? 'idle2' : 'idle1';
};

// Há quanto tempo ele está parado no mesmo lugar. Só o desenho quer saber: por isso a conta mora aqui, e não no tatu
let rest = { x: NaN, since: 0 };
const stillFor = ({ time, world: { hero } }) => {
  if (hero.x !== rest.x || !hero.grounded || time < rest.since) rest = { x: hero.x, since: time };
  return time - rest.since;
};

// Festa: três pulinhos e um descanso. No abrigo, assim que ele para de andar; no refúgio, depois de um bom tempo parado
const CHEER = { hops: 3, beat: 0.5, air: 0.34, height: 9, pause: 1.6, patience: 5 };
// Altura do pulinho de agora, em pixels; null fora da festa
const cheerHop = (game) => {
  const isHome = game.state === STATE.ESCAPED, isRefuge = game.world.level.id === REFUGE.id;
  if (!isHome && !isRefuge) return null;
  const time = stillFor(game) - (isHome ? 0 : CHEER.patience), dance = CHEER.hops * CHEER.beat, turn = time % (dance + CHEER.pause);
  if (time < 0 || turn >= dance) return null;
  const air = Math.min(1, (turn % CHEER.beat) / CHEER.air);
  return 4 * CHEER.height * air * (1 - air);
};

// Num banco, depois de um instante parado, ele se senta: enquanto isso o banco tem um "seat", { up, facing }, que diz a que altura e
// virado para onde
const seatOf = ({ items }) => items.find(({ seat }) => seat)?.seat;
const SIT = { breath: 5.2, shut: 1.7 }; // de quantos em quantos segundos ele fecha os olhos e respira fundo, e por quanto tempo
const sitPose = (time) => (time % SIT.breath < SIT.shut ? 'sit2' : 'sit1');

const isLiquid = ({ kind }) => kind === 'water' || kind === 'lava';
// Na areia movediça e na lama ele não nada: atola
const isMired = ({ hero, ground }) => ground.pools.some((pool) => !isLiquid(pool) && isUnder(pool, hero));
// Embaixo d'água: de cabeça para baixo enquanto afunda, nivelado no leito e na subida
const wetPose = (world) => (isMired(world) ? 'mire' : !world.hero.diving ? 'swim' : world.hero.vy < -40 ? 'dive' : 'glide');

// Qual desenho usar agora
const heroPose = (game) => {
  const { state, screen, stateTime, time, world } = game, { hero } = world;
  if (state === STATE.MENU && screen === 'title') return idlePose(time);
  if (state === STATE.GAME_OVER) return stateTime < 0.3 ? cyclePose('roll', stateTime * 16) : null; // enterrou-se
  if (hero.stumble > 0) return hero.stumble > CONFIG.stumble.time * 0.62 ? 'hit' : cyclePose('roll', hero.spin);
  if (hero.climbing || hero.vine) return cyclePose('climb', hero.stride, 2);
  if (hero.wet) return cyclePose(wetPose(world), hero.stride, 2);
  if (hero.digging > 0) return cyclePose('dig', hero.stride, 2);
  if (hero.rolling && hero.rollTime < TUCK_TIME) return 'tuck';
  if (isCurled(hero)) return cyclePose('roll', hero.spin);
  if (hero.ride) return hero.ride.pose;
  if (!hero.grounded) return hero.vy > 30 ? 'jump' : 'fall';
  if (hero.vx * hero.facing < -40) return 'skid';
  if (Math.abs(hero.vx) >= 12) return cyclePose('run', hero.stride);
  const acted = game.scene && ARRIVAL.poseOf(game);
  if (acted) return acted;
  if (seatOf(world)) return sitPose(time);
  const hop = cheerHop(game);
  return hop === null ? idlePose(time) : hop > 0 ? 'joy2' : 'joy1';
};

// O pedaço do desenho que está fora da terra, sem as últimas "buried" linhas
const aboveGround = (sprite, buried) => {
  const visible = new Raster(sprite.width, Math.max(1, sprite.height - buried));
  visible.blit(sprite, 0, 0);
  return visible;
};

// Quanto o desenho se inclina: no chão acompanha a ladeira; no ar e subindo na água, a direção do movimento
const leanOf = ({ hero, ground }, pose) => {
  if (/^(roll|tuck|climb|swim|dive|dig|mire)/.test(pose)) return 0;
  if (hero.wet) return clamp(hero.vy / 400, 0, 0.2) * hero.facing;
  if (hero.grounded) return clamp(slopeAt(ground, hero.x, hero.y), -0.5, 0.5);
  return clamp((hero.vy / Math.max(220, Math.abs(hero.vx))) * 0.4, -0.3, 0.3) * hero.facing;
};

const drawHero = (frame, game, { lens }) => {
  const { hero } = game.world, pose = heroPose(game);
  if (!pose || (hero.immune > 0 && hero.stumble <= 0 && Math.floor(game.time * 14) % 2)) return; // pisca enquanto não pode tropeçar
  // Freando, ele ainda está virado para onde escorrega, embora já queira ir para o outro lado
  const seat = /^sit/.test(pose) ? seatOf(game.world) : null, facing = pose === 'skid' ? Math.sign(hero.vx) : seat?.facing ?? hero.facing;
  const drawing = dressedHero(game.profile.wearing)[pose], sprite = facing < 0 ? mirrorOf(drawing) : drawing;
  // O meio da folha é o ponto entre os pés. No cipó o corpo fica de lado, para as patas alcançarem
  const column = lens.column(hero.x) - sprite.width / 2 - (hero.vine ? VINE_REACH * facing : 0);
  const sinking = game.state === STATE.GAME_OVER ? Math.round(game.stateTime * 70) : 0;
  const lift = pose === 'joy2' ? Math.round(cheerHop(game)) : seat?.up ?? 0;
  const top = lens.row(hero.y) + SINK - sprite.height + sinking - lift;
  const lean = leanOf(game.world, pose);
  if (sinking) frame.blit(aboveGround(sprite, sinking), column, top);
  else if (lean) frame.blitSheared(sprite, column, top, lean);
  else frame.blit(sprite, column, top);
  // riscos de velocidade
  if (hero.fastFalling) for (const [offset, length] of [[15, 9], [22, 15], [29, 7]]) frame.rect(column + offset, top - length - 1, 1, length, COLOR.white);
};

// O ovo secreto que o faro alcança, se houver
const eggDistance = (hero, egg) => Math.hypot(egg.x - hero.x, egg.height - hero.y);
const eggInReach = ({ hero, items, abilities: { sniff } }) => (
  sniff ? items.find((item) => item.kind === 'secret' && eggDistance(hero, item) < sniff) : null
);

// O faro acusa um ovo secreto por perto: um risquinho em volta do focinho, do lado em que ele está
const drawSniff = (frame, { lens, time, world }) => {
  const { hero } = world, egg = eggInReach(world);
  if (!egg || time % 0.9 > 0.5) return;
  const angle = Math.atan2(egg.height - hero.y, egg.x - hero.x), step = Math.floor((time % 0.9) * 10);
  for (let i = 0; i < 3; i++) {
    const far = 26 + i * 6 + step;
    frame.rect(lens.column(hero.x + Math.cos(angle) * far), lens.row(hero.y + 18 + Math.sin(angle) * far), 2, 2, i === step % 3 ? COLOR.white : COLOR.glow);
  }
};

// Depois que o fogo passa, o tatu espia para fora da toca
const drawPeek = (frame, game, { lens }) => {
  if (game.state !== STATE.GAME_OVER || game.stateTime < 1.5) return;
  const { hero: { x, y }, ground } = game.world;
  const buried = Math.round((1 - smoothstep((game.stateTime - 1.5) / 0.35)) * 16); // vai de 16 a 0 enquanto ele sobe
  const sprite = peekOut(game.profile.wearing)[game.time % 2.6 < 0.16 ? 'peek2' : 'peek1'];
  const top = lens.row(floorAt(ground, x, y + 6)) + 5 - sprite.height + buried;
  frame.blitSheared(aboveGround(sprite, buried), lens.column(x) - sprite.width / 2, top, slopeAt(ground, x, y));
};

const drawParticles = (frame, { particles }, lens) => {
  for (const { x, y, size, age, life, color } of particles) {
    const pixels = age > life * 0.6 ? Math.max(1, size - 1) : size;
    frame.rect(lens.column(x), lens.row(y) - pixels + 1, pixels, pixels, color);
  }
};

const outlineBox = (frame, { x, y, width, height }, color) => {
  frame.rect(x, y, width, 1, color);
  frame.rect(x, y + height - 1, width, 1, color);
  frame.rect(x, y, 1, height, color);
  frame.rect(x + width - 1, y, 1, height, color);
};

const drawHitboxes = (frame, { hero, items }, lens) => {
  const onScreen = (box) => ({ ...box, x: Math.round(box.x) - lens.left, y: Math.round(box.y) + lens.base });
  heroBoxes(hero).forEach((box) => outlineBox(frame, onScreen(box), COLOR.uiLight));
  items.flatMap(itemBoxes).forEach((box) => outlineBox(frame, onScreen(box), COLOR.uiMid));
};

// --- Fogo no mapa ----------------------------------------------------------------------------------------

// Linha da tela em que está a superfície, coluna a coluna: é por ela que a frente do fogo vem. Na água a céu aberto ela é a
// da tona: queimam as folhas e o capim que boiam
const surfaceRows = (frame, { map, lens, world: { ground } }) => {
  const rows = new Int16Array(frame.width), bare = { map, shut: NOTHING, solids: NOTHING };
  for (let x = 0; x < frame.width; x++) rows[x] = lens.row(floorAt(bare, lens.left + x, map.surface[columnOf(map, lens.left + x)] + 3, false));
  for (const { kind, x, width, level } of ground.pools) {
    if (kind !== 'water') continue;
    for (let column = Math.max(0, x - lens.left); column < Math.min(frame.width, x + width - lens.left); column++) {
      rows[column] = Math.min(rows[column], lens.row(level));
    }
  }
  return rows;
};

// Este chão está coberto de água ou de lava? Ali embaixo o fogo não arde
const liquidOver = ({ pools }, x, y) => pools.some((pool) => isLiquid(pool) && x >= pool.x && x < pool.x + pool.width && pool.level > y + 4);

// O clarão entra nas grutas antes do fogo: quanto cada coluna clareia e se avermelha, nas quatro linhas da trama, e depois a tela, de
// linha em linha
const lightCaves = ({ width, height, shade }, edge) => {
  const from = Math.max(0, Math.round(edge - 460)), span = Math.max(0, Math.min(width, Math.round(edge + 150)) - from);
  const lifts = new Uint8Array(span * 4), tints = new Uint8Array(span * 4);
  for (let i = 0; i < span; i++) {
    const x = from + i, lift = clamp((edge + 150 - x) / 36, 0, 4), glow = clamp((edge + 90 - x) / 90, 0, 1) * 16;
    for (let line = 0; line < 4; line++) {
      const dots = BAYER[line * 4 + (x & 3)];
      lifts[line * span + i] = Math.floor(lift + (dots + 0.5) / 16);
      tints[line * span + i] = dots < glow ? TINT.fire : 0;
    }
  }
  for (let row = 0; row < height; row++) for (let i = 0, at = row * width + from, own = (row & 3) * span; i < span; i++, at++, own++) {
    const dark = shade[at] & DARK_BITS;
    if (dark) shade[at] = (dark > lifts[own] ? dark - lifts[own] : 0) | tints[own];
  }
};

// Atrás da frente, tudo queima: pisos de gruta, ilhas e galhos também
const drawInnerFire = (frame, stage, edge, surface) => {
  const { map, lens, time, world: { ground } } = stage, { width, height } = frame;
  lightCaves(frame, edge);
  for (let x = Math.max(0, Math.round(edge - 330)); x < Math.min(width, edge); x++) {
    const i = lens.left + x, column = columnOf(map, i);
    const near = clamp((edge - x) / 26, 0.15, 1), fade = clamp((x - edge + 330) / 90, 0.25, 1);
    const paintFlame = (floor, roof) => {
      const dance = Math.sin(i * 0.31 + time * 8.5) * 0.2 + Math.sin(i * 0.13 - time * 5.7) * 0.26 + Math.sin(i * 0.77 + time * 13) * 0.1;
      const tall = Math.round(74 * near * fade * (0.66 + dance)), top = Math.max(0, roof, floor - tall);
      for (let row = top; row < Math.min(height, floor + 1); row++) {
        const heat = (floor - row) / Math.max(1, tall);
        frame.pixels[row * width + x] = heat < 0.18 ? COLOR.fireCore : heat < 0.46 ? COLOR.fireLight : heat < 0.76 ? COLOR.fire : COLOR.fireDark;
      }
    };
    for (let k = map.start[column]; k < map.start[column + 1]; k++) {
      const floor = lens.row(map.tops[k]), roof = k > map.start[column] ? lens.row(map.bases[k - 1]) : -height;
      if (Math.abs(floor - surface[x]) > 2 && !liquidOver(ground, i, map.tops[k])) paintFlame(floor, roof);
    }
    for (let k = map.ledgeStart[column]; k < map.ledgeStart[column + 1]; k++) paintFlame(lens.row(map.ledgeTops[k]), -height);
  }
};

// --- A cena inteira, do fundo para a frente ----------------------------------------------------------

const drawBackdrop = (frame, { view, scenery, game, shake, camera }) => {
  const { phase } = game.sky, night = nightness(phase), { biome } = scenery, { time } = game;
  frame.pixels.set(scenery.sky.pixels);
  frame.shade.fill(0);
  if (biome.stars !== false) { drawStars(frame, scenery.stars, night, time); drawShootingStar(frame, view, night, time); }
  if (biome.lights !== false) drawSunAndMoon(frame, view, scenery.skyline, phase);
  if (biome.clouds !== false) drawClouds(frame, view, game);
  drawLayers(frame, view, scenery, { camera, shakeY: shake.y, phase, time });
};

// O tatu enxerga em volta dele, tanto mais longe quanto mais escuro é o lugar: a céu aberto não aparece clarão nenhum
const lightUp = (frame, { lens, map, dark, level, world: { hero } }) => {
  const gloom = 1 - clamp((daylightAt(daylightOf(map), hero.x, -hero.y - 16) - 3) / (DAYLIGHT * 0.6), 0, 1);
  if (dark && gloom > 0.1) shine(frame, lens.column(hero.x) + hero.facing * 14, lens.row(hero.y + 16), (level.sight ?? 104) * gloom);
};

const drawWorld = (frame, { view, scenery, game, clock }) => {
  const { phase } = game.sky, night = nightness(phase), { world, effects, time } = game, { hero, fire, level } = world;
  const force = shakeOf(game);
  const shake = { x: Math.round(Math.sin(clock * 91) * force), y: Math.round(Math.cos(clock * 73) * force * 0.7) };
  const stage = createStage(view, game, shake), { lens } = stage, camera = { x: lens.left, y: world.camera.y };
  const isRunning = game.state !== STATE.MENU && fire !== null, edge = isRunning ? lens.column(fire.x) : -9999;

  drawBackdrop(frame, { view, scenery, game, shake, camera });
  const farEdge = Math.min(edge, Math.round(edge * 0.55 + frame.width * 0.04)); // ao longe o fogo parece mais lento
  // "farReach": até onde, à frente da beirada, vai o desenho do que persegue o tatu ao longe
  const { chase = drawFire, farChase = drawFarFire, farReach = 40, behind, air, fireflies } = level.biome;
  if (isRunning && farEdge > -farReach) farChase(frame, { time, edge: farEdge, baseY: view.groundY + shake.y + Math.round(world.camera.y * 0.25) - 26, C: COLOR });
  if (fireflies !== false) drawFireflies(frame, view, game, night);
  behind?.(frame, stage);

  drawWaterBodies(frame, stage);
  drawItems(frame, stage, 'far');
  drawTerrain(frame, stage);
  drawItems(frame, stage, 'set');
  drawLedges(frame, stage);
  drawVines(frame, stage);
  drawExit(frame, stage);
  if (game.state !== STATE.GAME_OVER && !hero.wet) dropShadow(frame, stage, hero.x, hero.y, 28);
  drawGhost(frame, view, game, stage);
  drawItems(frame, stage, 'main');
  drawHero(frame, game, stage);
  drawPools(frame, stage);
  drawItems(frame, stage, 'front');
  drawPlugs(frame, stage);
  air?.(frame, stage);
  lightUp(frame, stage);
  drawSniff(frame, stage);
  drawParticles(frame, effects, lens);
  if (edge > -130) {
    const surface = surfaceRows(frame, stage);
    drawInnerFire(frame, stage, edge, surface);
    chase(frame, { time, edge, scroll: lens.left, groundAt: (x) => surface[clamp(Math.round(x), 0, frame.width - 1)], C: COLOR, stage });
  }
  drawPeek(frame, game, stage);
  if (CONFIG.debug.hitboxes) drawHitboxes(frame, world, lens);
  drawGap(frame, view, game, stage);
  effects.labels.forEach(({ text, x, y }) => drawText(frame, text, lens.column(x), lens.row(y), { align: 'center', color: COLOR.uiMid, zoom: view.zoom }));
  paintAhead(frame, stage);
};

// Quanto a cena está em brasa: na fuga depende da distância do fogo; no fim, ele passa e o céu clareia aos poucos
const sceneDanger = ({ state, stateTime, world }) => {
  if (state === STATE.PLAYING) return dangerAt(leadOf(world)) * 0.9;
  return state === STATE.GAME_OVER ? lerp(0.95, 0.35, smoothstep((stateTime - 0.8) / 2.2)) : 0;
};

// --- Abrigo: a chegada de cada fase -----------------------------------------------------------------------
// Uma lapa de pedra com um lampião de vaga-lumes no fundo. O bioma pode trazer a sua em "shelter", com a mesma medida e o
// mesmo vão: (pincel, medidas) pinta com o eixo no meio da boca e o pé na linha 0, para cima negativo

const SHELTER = deepFreeze({ width: 190, height: 124, mouth: 34, tall: 62 }); // tamanho do desenho; meia largura e altura do vão

const paintShelter = (brush, { mouth, tall }) => {
  const rock = [COLOR.rockLight, COLOR.rock, COLOR.rockDark];
  for (const [x, y, radiusX, radiusY] of [[-52, -26, 34, 34], [54, -24, 36, 32], [-22, -66, 44, 38], [30, -62, 48, 40], [4, -84, 34, 24]]) {
    brush.oval(x, y, radiusX, radiusY, (distance, across, down) => {
      const light = across * 0.7 - down * 0.9 + (grain(Math.round(across * radiusX) >> 2, Math.round(down * radiusY) >> 1) - 0.5) * 0.5;
      return distance > 0.93 ? COLOR.ink : light > 0.45 ? rock[0] : light > -0.35 ? rock[1] : rock[2];
    });
  }
  for (let y = 0; y < tall; y++) {
    const half = Math.round(mouth * Math.sqrt(1 - (y / tall) ** 2.6) + Math.sin(y * 0.7) * 1.2);
    for (let i = -half; i <= half; i++) {
      const glow = Math.hypot(i - 8, (y - 30) * 1.1) / 34, edge = half - Math.abs(i);
      brush.put(i, -y, edge < 2 ? COLOR.ink : ramp(i, y, glow * 3, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow, COLOR.burrow], 0.6));
    }
  }
  for (let k = 0; k < 8; k++) brush.put(8, -tall + 6 + k, COLOR.logDark);
  brush.disc(8, -tall + 18, 4, COLOR.lampGlow); brush.disc(8, -tall + 18, 2, COLOR.lampCore);
  for (const [x, size] of [[-74, 9], [-62, 6], [78, 10], [64, 6]]) paintFoliage(brush, x, -size + 1, size, size, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark]);
};

const shelters = new Map();
const shelterOf = (biome) => {
  if (!shelters.has(biome.id)) {
    const { width, height } = SHELTER, raster = new Raster(width, height + 4);
    const put = (x, y, color) => raster.set(Math.round(x) + width / 2, Math.round(y) + height - 1, color);
    (biome.shelter ?? paintShelter)({ ...createDice(17), ...createShapes(put), put }, SHELTER);
    shelters.set(biome.id, raster);
  }
  return shelters.get(biome.id);
};

// Com o cenário de uma fase já pintado, faltam as peças grandes do caminho, que no meio da corrida dariam um tranco: o abrigo do fim e
// os remendos. Pinta a próxima que falta, com pressa um remendo inteiro e sem ela uma fatia dele, e devolve se ainda faltava alguma
const paintNextPiece = (level, { isHurried = false } = {}) => {
  const { biome, dark } = level, map = mapOf(level), plug = map.plugs.find((one) => !isPlugReady(one));
  if (level.exit && !shelters.has(biome.id)) shelterOf(biome);
  else if (plug) (isHurried ? plugPicture : paintPlugSlice)({ map, biome, dark }, plug);
  else return false;
  return true;
};

const drawExit = (frame, stage) => {
  const { level: { exit }, lens } = stage;
  if (!exit || !isSeen(frame, stage, exit.x - 60, SHELTER.width + 60)) return;
  const x = lens.column(exit.x + 44), row = lens.row(exit.y);
  frame.blit(shelterOf(stage.biome), x - SHELTER.width / 2, row - SHELTER.height + 1);
  shine(frame, x, row - 26, 84);
};

