/* =====================================================================================================
   REFÚGIO, FESTA: o que o vale ganha a cada seis ovos salvos (flores, borboletas, pássaros, vaga-lumes) e o que só existe com os trinta:
   os bichos grandes das fases reunidos embaixo da árvore, a chuva de pétalas e a ciranda dos filhotes em volta do tatu.
   Também moram aqui os segredinhos: o banco do mirante e o sabiá do galho mais alto.
   ===================================================================================================== */

const FESTA_REFUGIO = (() => {
  const { round, floor, sin, cos, min, max, abs, hypot, PI } = Math;
  const { atHome } = MORADORES_REFUGIO;
  const pick = (...names) => names.map((name) => COLOR[name]);
  const jumpAt = (time, beat = CHEER.beat, height = 8) => { // o pulinho da festa, no compasso do tatu
    const air = min(1, wrap(time, beat) / CHEER.air);
    return 4 * height * air * (1 - air);
  };

  // --- Seis ovos: flores --------------------------------------------------------------------------------------------------
  // Nascem no chão de terra do vale inteiro, cada vez mais perto umas das outras. As da frente são baixas, para não tapar o tatu

  const FLOWER = deepFreeze({ width: 15, height: 26, axis: 7 });
  const HEADS = {
    bola: (brush, x, y) => brush.oval(
      x, y, 2.6, 2.6,
      (distance, across, down) => (across - down > 0.4 ? COLOR.white : across - down < -0.7 ? COLOR.cloudDark : COLOR.birdCream)
    ),
    malmequer: (brush, x, y) => {
      for (const [i, j] of [
        [-3, 0], [3, 0], [0, -3], [0, 3], [-2, -2], [2, -2], [-2, 2], [2, 2], [-2, 0], [2, 0], [0, -2], [0, 2]
      ]) brush.put(x + i, y + j, j > 1 ? COLOR.cloudDark : COLOR.white);
      brush.oval(x, y, 1.4, 1.4, COLOR.ipe);
    },
    caliandra: (brush, x, y) => {
      for (let n = 0; n < 11; n++) {
        const turn = -PI + (n / 10) * PI;
        for (let k = 1; k < 5; k++) brush.put(
          x + cos(turn) * k, y + sin(turn) * k + 1, k > 3 ? COLOR.extra1 : k > 1 ? COLOR.bloom : COLOR.extra3
        );
      }
      brush.put(x, y + 1, COLOR.leafDark);
    },
    ipezinho: (brush, x, y) => {
      for (const [i, j] of [[-2, 0], [2, 0], [0, -2], [-1, -1], [1, -1], [-1, 1], [1, 1], [0, 1]]) brush.put(
        x + i, y + j, j < 0 ? COLOR.ipeLight : COLOR.ipe
      );
      brush.put(x, y, COLOR.ipeDark);
    },
    canela: (brush, x, y) => {
      for (let k = 0; k < 9; k++) for (let i = -1 - (k > 2 && k < 6 ? 1 : 0); i <= 1; i++) if (grain(i + 9, k) > 0.22) brush.put(
        x + i, y + 4 - k, i > 0 ? COLOR.white : k % 3 ? COLOR.extra12 : COLOR.extra1
      );
    },
  };
  const KINDS = Object.keys(HEADS), STEMS = [17, 11, 14, 9, 19];
  const paintFlower = (brush, kind, tall, bend) => { // "bend": para que lado o vento a leva
    const { axis } = FLOWER, foot = FLOWER.height - 1;
    for (let k = 0; k < tall; k++) brush.put(axis + bend * (k / tall) ** 1.6 * 1.6, foot - k, k < tall * 0.5 ? COLOR.leafDark : COLOR.leaf);
    for (const side of [-1, 1]) for (let k = 1; k < 5; k++) {
      brush.put(axis + side * k, foot - 2 - k - (side > 0 ? 2 : 0), k > 2 ? COLOR.leafLight : COLOR.leaf);
    }
    HEADS[kind](brush, axis + bend * 1.6, foot - tall);
  };
  addSprites(Object.fromEntries(KINDS.flatMap((kind, n) => [1, 2, 3].map((pose) => [
    `refugioFlor-${kind}${pose}`, drawing(FLOWER.width, FLOWER.height, (brush) => paintFlower(brush, kind, STEMS[n], pose - 2)),
  ]))));

  const isBare = ({ map }, x) => MATERIALS[map.kinds[map.start[x]]]?.name !== 'terra'; // só na terra: nem pedra, nem areia
  const bedsOf = (ground, share, seed) => { // os lugares das flores: moitinhas de três a seis, com respiros entre uma e outra
    const spots = [];
    for (let x = 330, n = seed; x < 3180; n++, x += 15 + grain(n, seed) * 96) {
      if (grain(n, seed + 3) > share) continue;
      const kind = floor(grain(n, seed + 5) * KINDS.length), count = 3 + floor(grain(n, seed + 7) * 4);
      for (let i = 0; i < count; i++) {
        const at = round(x + i * 7 + grain(n, i) * 6), wet = ground.pools.some((pool) => covers(pool, at));
        if (at < 3190 && !wet && !isBare(ground, at)) spots.push({
          x: at, y: floorAt(ground, at, Infinity), kind: KINDS[grain(at, 2) > 0.82 ? (kind + 1) % KINDS.length : kind],
          sink: 1 + floor(grain(at, 4) * 4)
        });
      }
    }
    return spots;
  };
  const refugioFlores = {
    create: ({ saved, front = false }, ground) => ({
      x: 0, width: ground.map.length, height: 0, front,
      spots: bedsOf(ground, front ? 0.12 + saved * 0.012 : 0.4 + saved * 0.02, front ? 41 : 11)
    }),
    draw: (frame, { spots, front }, { lens, time }) => spots.forEach(({ x, y, kind, sink }) => {
      const column = lens.column(x);
      if (column < -10 || column > frame.width + 10) return;
      const art = SPRITES[`refugioFlor-${kind}${2 + round(sin(time * 1.6 + x * 0.045) * 1.2)}`];
      frame.blit(art, column - FLOWER.axis, lens.row(y) + SINK - FLOWER.height + sink + (front ? 7 : 0));
    }),
  };

  // --- Doze: borboletas ------------------------------------------------------------------------------------------------------

  const WINGS = {
    azul: pick('extra5', 'extra6', 'extra7'), ouro: pick('canaryLight', 'ipe', 'ipeDark'), rosa: pick('white', 'extra1', 'bloom')
  };
  const drawButterfly = (frame, x, y, beat, [light, middle, dark], facing) => { // asas abertas, a meio e fechadas
    const span = [4, 3, 1][beat];
    for (let i = 1; i <= span; i++) for (let j = -3 + (i > 3 ? 1 : 0); j <= 2 - (i > 2 ? 1 : 0); j++) {
      const isRim = i === span || j === -3 || (j === 2 && i < 3);
      frame.set(x - i, y + j - (beat ? 1 : 0), isRim ? dark : j < 0 ? light : middle);
      frame.set(x + i, y + j - (beat ? 1 : 0), isRim ? dark : j < 0 ? light : middle);
    }
    for (let j = -2; j <= 2; j++) frame.set(x, y + j, COLOR.ink);
    frame.set(x + facing, y - 3, COLOR.ink);
  };
  const FLAPS = [0, 0, 1, 2, 2, 1];
  const FALL = { from: 860, to: 950 }; // o pé da cachoeira: quem passeasse ali entraria na pedra
  const within = (far, limit) => clamp((limit - far) / 50, 0, 1);
  // Com o tatu parado, as que estão perto e na mesma altura vêm rodar em volta dele. Nenhuma entra na terra
  const refugioBorboletas = {
    create: ({ count }, ground) => ({
      x: 0, width: ground.map.length, height: 0, front: true, calm: 0, waits: true, // mexem-se em qualquer parte do vale
      flock: Array.from({ length: count }, (_, i) => {
        const spot = 380 + ((i * 0.618) % 1) * 2700, x = spot > FALL.from && spot < FALL.to ? spot + FALL.to - FALL.from : spot;
        return {
          x, y: max(0, floorAt(ground, x, Infinity)) + 24 + grain(i, 3) * 34, tone: Object.keys(WINGS)[i % 3], beat: grain(i, 5) * 9
        };
      }),
    }),
    step: (item, { hero }, dt) => ({
      ...item, calm: abs(hero.vx) < 5 && hero.grounded ? min(1, item.calm + dt * 0.4) : max(0, item.calm - dt * 1.5)
    }),
    draw: (frame, { flock, calm }, { lens, time, world: { hero, ground } }) => flock.forEach(({ x, y, tone, beat }, i) => {
      const t = time + beat, near = smoothstep(calm) * within(abs(x - hero.x), 290) * within(abs(y - hero.y - 34), 120);
      const roamX = x + sin(t * 0.37) * 60 + sin(t * 1.1) * 16, roamY = y + sin(t * 0.83) * 14 + sin(t * 2.7) * 4;
      const ringX = hero.x + cos(t * 1.1 + i) * (26 + (i % 3) * 8), ringY = hero.y + 34 + sin(t * 1.9 + i * 2) * 12;
      const across = lerp(roamX, ringX, near), up = lerp(roamY, ringY, near), column = lens.column(across);
      if (column < -8 || column > frame.width + 8) return;
      const row = lens.row(max(up, floorAt(ground, across, up, false) + 8));
      drawButterfly(frame, column, row, FLAPS[floor(t * 11) % 6], WINGS[tone], cos(t * 0.37) > 0 ? 1 : -1);
    }),
  };

  // --- Dezoito: pássaros --------------------------------------------------------------------------------------------------------

  // Pousado, ele olha em volta e cisca. Com o tatu perto demais, dá uma volta no ar e pousa de novo no mesmo lugar
  const refugioPassaro = {
    create: ({ x, y, on, bird = 'A' }, ground) => ({
      x: x - 8, width: 16, height: y ?? standHeight(ground, { x, on }), bird, air: 0, facing: grain(x, 2) > 0.5 ? 1 : -1,
      age: grain(x, 4) * 9
    }),
    step: (item, { hero }, dt) => {
      const age = item.age + dt, isScared = !item.air && hypot(hero.x - item.x - 8, hero.y - item.height) < 44;
      if (isScared) return {
        item: { ...item, age, air: dt, facing: hero.x > item.x ? -1 : 1 },
        events: [{ type: 'signal', id: 'refugio-revoada', sound: { name: 'flutter', at: { x: item.x, y: item.height } } }]
      };
      const isBack = item.air > 5 && hypot(hero.x - item.x - 8, hero.y - item.height) > 60;
      return { ...item, age, air: item.air ? (isBack ? 0 : min(item.air + dt, item.air > 5 ? 5.01 : 9)) : 0 };
    },
    draw: (frame, { x, height, bird, air, facing, age }, { lens }) => {
      const t = min(1, air / 5), away = sin(t * PI), dx = facing * (away * 120 + sin(t * PI * 2) * 40), up = away * 90;
      const art = SPRITES[air ? `fly${bird}${1 + (floor(age * 14) % 3)}` : `bird${bird}${age % 2.3 < 0.4 ? 2 : 1}`];
      const ahead = air && t > 0.5 ? -facing : facing;
      frame.blit(ahead < 0 ? mirrorOf(art) : art, lens.column(x + 8 + dx) - (art.width >> 1), lens.row(height + up) + SINK - art.height);
    },
  };
  // Bando de garças, longe, em V
  const drawFlock = (frame, { time, view, world: { camera } }) => {
    const x = wrap(time * 17, frame.width + 260) - 130;
    const y = view.groundY - 190 - liftFor(view.groundY) + camera.y * 0.05 + sin(time * 0.4) * 5;
    for (let i = 0; i < 9; i++) {
      const rank = (i + 1) >> 1, side = i % 2 ? 1 : -1, beat = sin(time * 7 + i * 0.7);
      const column = round(x - rank * 11), row = round(y + side * rank * 5 + sin(time * 2 + i));
      for (let k = 1; k < 5; k++) {
        frame.set(column - k, row - round(beat * k * 0.6), COLOR.white);
        frame.set(column + k, row - round(beat * k * 0.6), k > 3 ? COLOR.cloudDark : COLOR.white);
      }
      frame.set(column, row, COLOR.cloudDark); frame.set(column + 1, row, COLOR.white);
    }
  };

  // --- Vinte e quatro: vaga-lumes na gruta ----------------------------------------------------------------------------------------

  const refugioVagalumes = {
    create: () => ({ x: 650, width: 210, height: 10, front: true }),
    draw: (frame, item, { lens, time }) => {
      for (let i = 0; i < 16; i++) {
        const t = time * 0.5 + i * 2.1, glow = sin(time * 1.9 + i * 1.7);
        if (glow < -0.35) continue;
        const column = lens.column(666 + grain(i, 1) * 176 + sin(t) * 12 + sin(t * 2.3) * 5);
        const row = lens.row(22 + grain(i, 2) * 38 + sin(t * 1.4) * 7);
        lightDot(frame, column, row, glow > 0.3 ? 9 : 5);
        frame.set(column, row, glow > 0.3 ? COLOR.white : COLOR.glow);
        if (glow > 0.3) for (const [i2, j2] of CROSS) frame.set(column + i2, row + j2, COLOR.glowCore);
      }
    },
  };
  const lightDot = (frame, x, y, size) => { // clareia o escuro em volta de um ponto
    for (let j = -size; j <= size; j++) for (let i = -size; i <= size; i++) {
      const column = x + i, row = y + j, near = 1 - (i * i + j * j) / (size * size);
      if (near <= 0 || column < 0 || row < 0 || column >= frame.width || row >= frame.height) continue;
      const at = row * frame.width + column, dark = frame.shade[at] & DARK_BITS;
      const lit = max(0, dark - floor(near * 3 + BAYER[(row & 3) * 4 + (column & 3)] / 16));
      if (dark) frame.shade[at] = (frame.shade[at] & TINT_BITS) | lit;
    }
  };

  // --- Trinta: a ciranda --------------------------------------------------------------------------------------------------------------
  // Com todos em casa, é só parar embaixo da árvore grande: os trinta filhotes vêm de todo lado, dão a volta no tatu e dançam com ele,
  // e a ema, a capivara e o tamanduá pulam no mesmo compasso. Quando ele vai embora, cada um volta para o seu ninho

  const ROUND = deepFreeze({
    x: 1716, reach: 190,       // o meio da roda, e quanto ela vai para cada lado
    near: 96, wait: 0.7,       // a que distância do meio e por quanto tempo o tatu precisa parar
    lap: 15,                   // em quantos segundos ela dá uma volta
    rows: [-11, 6],            // a altura da fileira da frente e a da de trás
    bend: 10, turn: 0.07,      // a meia-volta nas pontas: a largura dela e que parte do caminho ela ocupa
  });
  const isAtRound = (hero) => abs(hero.x - ROUND.x) < ROUND.near && hero.grounded && hero.y < 60;
  // A roda só chama quem está nos ninhos depois que o tatu para: quem passa correndo não tira ninguém de casa
  const isCalling = (items) => items.some(({ kids, stay }) => kids && stay > ROUND.wait);
  const stepRound = (item, { hero }, dt) => {
    const isStill = isAtRound(hero) && abs(hero.vx) < 60, isClose = abs(hero.x - ROUND.x) < ROUND.reach + 60;
    const stay = isStill ? item.stay + dt : isClose && item.joined > 0.5 ? item.stay : 0; // ele pode dançar junto
    const joined = clamp(item.joined + (stay > ROUND.wait ? dt / 2.6 : -dt / 1.8), 0, 1);
    const isStart = joined > 0 && !item.joined && !item.front, tune = joined > 0.3 && !item.front ? 'ciranda' : null;
    const next = { ...item, stay, joined, tune, turn: item.turn + (dt / ROUND.lap) * joined };
    return isStart ? { item: next, events: [{ type: 'signal', id: 'refugio-ciranda', sound: 'hatch' }] } : next;
  };
  // O caminho da roda, de 0 a 1: na frente ela vai para a esquerda, atrás volta para a direita, e em cada ponta dá meia-volta. Cada um
  // ocupa um pedaço igual dele, e ninguém se amontoa nas pontas. "depth" vai de -1, na frente, a 1, atrás
  const placeInRound = (part) => {
    const isAhead = wrap(part, 1) < 0.5, side = isAhead ? 1 : -1, walked = wrap(part, 0.5) * 2 / (1 - ROUND.turn);
    if (walked < 1) return { x: side * lerp(ROUND.reach, -ROUND.reach, walked), depth: -side };
    const bend = ((walked - 1) * (1 - ROUND.turn) * PI) / ROUND.turn;
    return { x: -side * (ROUND.reach + sin(bend) * ROUND.bend), depth: -side * cos(bend) };
  };
  // Cada um vem do seu lado até o lugar dele na roda. Quem ainda não chegou ao ninho (veja FILA_REFUGIO) vem depois
  const drawDancer = (frame, { kid, i, x: across, depth }, { joined, front }, { lens, time, world: { ground, items } }) => {
    const since = FILA_REFUGIO.sinceHome(items, kid.egg), side = across < 0 ? -1 : 1;
    if (since < 0) return;
    const arrive = smoothstep(min(joined * 1.7 - (i % 8) * 0.09, since / 1.5));
    const x = ROUND.x + lerp(side * (430 + (i % 5) * 26), across, arrive);
    const y = floorAt(ground, x, 70) + lerp(...ROUND.rows, (depth + 1) / 2) + (1 - arrive) * (i % 3 ? 0 : 60);
    const art = atHome(kid.frames[floor(time * 5 + i * 0.5) % 2], kid.biome), isLeft = arrive < 1 ? side > 0 : front;
    const hop = jumpAt(time + (i % 2) * CHEER.beat * 0.5);
    frame.blit(isLeft ? mirrorOf(art) : art, lens.column(x) - (art.width >> 1), lens.row(y + hop) + SINK - art.height);
  };
  const refugioCiranda = {
    create: ({ kids, front = false }) => ({
      x: ROUND.x - ROUND.reach, width: ROUND.reach * 2, height: 20, kids, front, stay: 0, joined: 0, turn: 0
    }),
    step: stepRound,
    draw: (frame, item, stage) => { // de trás para a frente
      if (!item.joined) return;
      const dancers = item.kids.map((kid, i) => ({ kid, i, ...placeInRound(i / item.kids.length + item.turn) }));
      const row = dancers.filter(({ depth }) => (depth < 0) === item.front).sort((one, other) => other.depth - one.depth);
      row.forEach((dancer) => drawDancer(frame, dancer, item, stage));
    },
  };

  // Um bicho grande que veio de outra fase e ficou. Come, olha o tatu e, na ciranda, pula com todo mundo
  const refugioBicho = {
    create: ({ x, on, frames, rate = 1.2, aside = 0 }, ground) => { // "aside": quanto se afasta, no celular, da plaquinha do lado
      const { width } = SPRITES[frames[0]], height = standHeight(ground, { x, on });
      return { x: x - width / 2, width, height, frames, rate, aside, facing: 1, stay: 0, joined: 0, turn: 0, front: false };
    },
    step: (item, world, dt) => {
      const { hero } = world, next = stepRound({ ...item, front: true }, world, dt), far = hero.x - item.x - item.width / 2;
      return { ...next, front: false, facing: abs(far) > 24 ? Math.sign(far) : item.facing };
    },
    draw: (frame, { x, width, height, frames, rate, aside, facing, joined }, { lens, time, view: { zoom } }) => {
      const isDancing = joined > 0.6, beat = time + x * 0.01, hop = isDancing ? jumpAt(beat, CHEER.beat, 6) : 0;
      const art = SPRITES[frames[isDancing ? floor(time * 6) % frames.length : floor(beat * rate) % 5 ? 0 : 1]];
      const left = lens.column(x + width / 2) - (art.width >> 1) + (zoom > 1 ? aside : 0);
      frame.blit(facing < 0 ? mirrorOf(art) : art, left, lens.row(height + hop) + SINK - art.height);
    },
  };

  // As flores da árvore se soltam e cobrem o vale, devagar
  const drawPetals = (frame, { lens, time, map }) => {
    const wide = frame.width + 40, tall = frame.height + 40, tones = pick('extra1', 'extra2', 'white', 'extra2', 'extra3');
    const count = round((frame.width * frame.height) / (REDUCED_MOTION ? 14000 : 4200));
    for (let i = 0; i < count; i++) {
      const fall = time * (17 + grain(i, 51) * 13) + grain(i, 52) * tall * 7 + lens.base, turn = floor(fall / tall);
      const down = fall - turn * tall, y = round(down) - 20, sway = time * 1.3 + i;
      const x = round(wrap(grain(i * 5 + turn * 11, 53) * wide - lens.left + sin(sway) * 11 - down * 0.25, wide)) - 20;
      if (y > lens.row(max(0, map.surface[clamp(x + lens.left, 0, map.length - 1)]))) continue;
      const tone = tones[i % 5], isFlat = sin(sway * 1.7) > 0;
      frame.set(x, y, tone); frame.set(x + 1, y, tone);
      if (isFlat) frame.set(x + 2, y, tones[(i + 1) % 5]); else frame.set(x + 1, y + 1, tones[(i + 1) % 5]);
    }
  };

  // --- Segredinhos -------------------------------------------------------------------------------------------------------------------

  // Banco do mirante: parado ali um instante, o tatu senta, e a câmera anda para mostrar o vale ("vista", veja stepCamera)
  const BENCH = deepFreeze({ width: 58, height: 27, seat: 11, wait: 1.3 });
  const SEATED = deepFreeze({ up: BENCH.seat, facing: -1 }); // de frente para o vale
  addSprites({ refugioBanco: drawing(BENCH.width, BENCH.height, (brush) => {
    const foot = BENCH.height - 1;
    const plank = (y, tall) => {
      for (let x = 2; x < BENCH.width - 2; x++) for (let k = 0; k < tall; k++) {
        const isDark = k === tall - 1 || (k > 0 && grain(x >> 2, y + k) > 0.7);
        brush.put(x, y + k, isDark ? COLOR.logDark : k ? COLOR.log : COLOR.logLight);
      }
      for (let x = 1; x < BENCH.width - 1; x++) { brush.put(x, y - 1, COLOR.ink); brush.put(x, y + tall, COLOR.ink); }
      for (let k = 0; k < tall; k++) { brush.put(1, y + k, COLOR.ink); brush.put(BENCH.width - 2, y + k, COLOR.ink); }
    };
    for (const x of [8, BENCH.width - 13]) for (let k = 0; k < 25; k++) for (let i = 0; i < 6; i++) {
      brush.put(x + i, foot - k, i === 0 || i === 5 ? COLOR.ink : i < 3 ? COLOR.logDark : COLOR.log);
    }
    plank(2, 4); plank(9, 3); plank(foot - BENCH.seat, 5);
    for (let x = 4; x < BENCH.width - 4; x++) if (grain(x >> 1, 5) > 0.6) brush.put(x, 1, COLOR.grass); // musgo no encosto
  }) });
  const refugioBanco = {
    create: ({ x, vista }, ground) => ({
      x: x - BENCH.width / 2, width: BENCH.width, height: standHeight(ground, { x }), tells: 'DAQUI SE VÊ O VALE INTEIRO', shows: vista,
      still: 0, seat: null, vista: null
    }),
    step: (item, { hero }, dt) => {
      const isStill = hero.grounded && !hero.rolling && abs(hero.vx) < 5;
      const isHere = isStill && abs(hero.x - centerX(item)) < 26 && abs(hero.y - item.height) < 12;
      const still = isHere ? item.still + dt : 0, isSeated = still > BENCH.wait;
      return { ...item, still, seat: isSeated ? SEATED : null, vista: isSeated ? item.shows : null };
    },
    draw: (frame, { x, height }, { lens }) => frame.blit(SPRITES.refugioBanco, lens.column(x), lens.row(height) + SINK - BENCH.height),
  };

  // Sabiá-laranjeira: canta quando chega visita, e as notas sobem
  const THRUSH = { '#': 'ink', b: 'log', d: 'logDark', l: 'logLight', o: 'fungus', c: 'birdCream', y: 'ipe', w: 'white' };
  const SINGER = [
    '.....####.....',
    '....#bbbb#....',
    '...#bbw#b##...',
    '...#bb##bbyy#.',
    '..#bbllllo##..',
    '.#dbbloooo#...',
    '#ddbbooooo#...',
    '#dddbooooo#...',
    '.##ddooooo#...',
    '...##ooo##....',
    '....#y#y#.....',
    '....#####.....',
  ];
  const SINGING = { 2: '...#bbw#byy#..', 3: '...#bb##b###..', 4: '..#bblllloyy#.', 5: '.#dbbloooo##..' };
  addSprites({
    refugioSabia1: sprite(THRUSH, SINGER),
    refugioSabia2: sprite(THRUSH, SINGER.map((row, i) => SINGING[i] ?? row)),
  });
  const VERSE = 1.6; // de quanto em quanto tempo ele repete o canto
  const drawNotes = (frame, left, top, song) => { // três notas que sobem, uma atrás da outra
    for (let i = 0; i < 3 && song; i++) {
      const age = song - i * 0.53, t = wrap(age, VERSE) / VERSE;
      if (age < 0 || t > 0.95) continue;
      const column = round(left - 2 - t * 22 + sin(t * 9 + i) * 4), row = round(top - 2 - t * 30);
      const tone = t < 0.6 ? COLOR.white : COLOR.ipeLight;
      for (let k = 0; k < 6; k++) frame.set(column + 2, row - k, tone);
      frame.rect(column, row - 1, 3, 2, tone); frame.set(column + 3, row - 5, tone); frame.set(column + 4, row - 4, tone);
    }
  };
  const refugioSabia = {
    create: ({ x, y }) => ({ x: x - 7, width: 14, height: y, tells: 'AQUI TAMBÉM CANTA O SABIÁ', song: 0 }),
    step: (item, { hero }, dt) => {
      const isHeard = hypot(hero.x - item.x, hero.y - item.height) < 110, song = isHeard ? item.song + dt : 0;
      const isNewVerse = isHeard && (!item.song || floor(song / VERSE) > floor(item.song / VERSE)), next = { ...item, song };
      const chirp = { type: 'signal', id: 'refugio-sabia', sound: { name: 'chirp', at: { x: item.x, y: item.height } } };
      return isNewVerse ? { item: next, events: [chirp] } : next;
    },
    draw: (frame, { x, height, song }, { lens }) => {
      const isSinging = song > 0 && wrap(song, VERSE) < VERSE / 2, isOpen = isSinging && floor(song * 9) % 2;
      const art = SPRITES[isOpen ? 'refugioSabia2' : 'refugioSabia1'], left = lens.column(x), top = lens.row(height) + SINK - art.height;
      frame.blit(mirrorOf(art), left, top);
      drawNotes(frame, left, top, song);
    },
  };

  // Cristais que se acendem quando o tatu passa: a luz da gruta
  const drawCrystals = (frame, item, { lens, time }) => {
    const x = lens.column(centerX(item)), foot = lens.row(item.height) + 1, isDull = item.lit < 0.3;
    const glint = item.lit > 0.5 && sin(time * 2 + item.x) > 0.4 ? COLOR.white : COLOR.extra5;
    for (const [shift, tall, wide, lean, side] of [
      [-9, 13, 5, -0.3, COLOR.extra6], [9, 16, 5, 0.26, COLOR.extra12], [0, 24, 7, 0.02, COLOR.extra6],
    ]) for (let k = 0; k <= tall; k++) {
      const half = k > tall - wide ? (tall - k) / 2 : wide / 2;
      for (let i = -round(half); i <= half; i++) {
        const bright = i > half - 1.2 ? COLOR.white : i > -half * 0.3 ? glint : side;
        frame.set(round(x + shift + lean * k + i), foot - k, isDull ? (i > 0 ? COLOR.extra7 : COLOR.extra8) : bright);
      }
    }
  };

  return {
    isCalling, jumpAt, drawNotes, drawFlock, drawPetals, skins: { refugioCristal: drawCrystals },
    gadgets: {
      refugioFlores, refugioBorboletas, refugioPassaro, refugioVagalumes, refugioCiranda, refugioBicho, refugioBanco, refugioSabia
    },
  };
})();
