/* =====================================================================================================
   ENGENHOCAS DA QUEIMADA GRANDE: as que só esta fase tem. Vem depois da tabela de engenhocas, a que elas se juntam
   ===================================================================================================== */

addGadgets((() => {
  const { PASTURE_CREST, puffOf, drawFarFlame, drawSteam, WOOD, TILES, DIM } = BIOMA_QUEIMADA.kit;
  const floorNear = (map, x) => map.surface[clamp(Math.floor(x), 0, map.length - 1)];
  const painted = new Map(); // desenhos das peças, cada um feito uma vez só
  const pictureOnce = (key, width, height, paint) => {
    if (!painted.has(key)) painted.set(key, drawing(width, height, paint, width * 31 + height)());
    return painted.get(key);
  };

  // --- Fogo que só enfeita: escuro, sem miolo claro, e não queima ninguém -------------------------------------
  // Com "every" e "blows", some de tempos em tempos e mostra o que há atrás dele
  const queimadaLavareda = {
    create: ({ x, on, up = 0, width = 30, tall = 26, every = 1, blows = 1, phase = 0, far = false }, ground) => (
      { x: x - width / 2, width, tall, every, blows, phase, far, height: standHeight(ground, { x, on, up }), heat: 1 }
    ),
    step: (item, { time }, dt) => {
      const isLit = item.blows >= item.every || (time + item.phase) % item.every < item.blows;
      return { ...item, heat: approach(item.heat, isLit ? 1 : 0, dt * 6) };
    },
    draw: (frame, item, { lens, time }) => {
      if (item.heat > 0.05) {
        drawFarFlame(frame, lens.column(centerX(item)), lens.row(item.height) + 2, item.width / 2, item.tall * item.heat, time + item.x);
      }
    },
  };

  // --- Cerca de tábua que acompanha o relevo, de "x" até "to". Uns vãos já caíram e uns mourões têm a ponta em brasa -----------
  const RAIL_SPAN = 36, POST = { left: 3, head: 44 }; // largura do vão; onde fica o mourão no desenho dele
  // Um vão: o mourão da esquerda e as duas réguas até o próximo, que está "drop" px mais baixo. É pintado uma vez só
  const paintSpan = ({ x, tall, isLast }, n, drop, dice) => {
    const raster = new Raster(RAIL_SPAN + POST.left, POST.head + 6 + Math.abs(drop)), foot = POST.head + Math.max(0, -drop);
    const wood = (across, down, isLit, isDark) => WOOD[isLit ? 0 : isDark || grain(across, down) > 0.84 ? 2 : 1];
    if (!isLast) for (const up of [tall - 5, tall * 0.42]) {
      const loose = dice > 0.8 ? up - 3 : dice < 0.1 ? up * 0.6 : 0; // a régua solta encosta a ponta no chão
      for (let i = 0; i < RAIL_SPAN; i++) for (let k = 0; k < 4; k++) {
        raster.set(
          POST.left + i, Math.round(foot + (drop + loose) * (i / RAIL_SPAN) - up) + k, wood((x + i) >> 3, k + n, k === 0, k === 3),
        );
      }
    }
    const high = dice > 0.88 ? tall * 0.5 : tall + Math.round(dice * 4), isBurnt = dice > 0.62;
    for (let i = 0; i < 6; i++) for (let k = -4; k < high; k++) {
      const tip = isBurnt && k > high - 5 ? (k > high - 2 ? COLOR.ember : COLOR.burrow) : 0;
      raster.set(i, foot - k, tip || wood(i + n * 7, k >> 3, i === 5, i === 0));
    }
    return { raster, foot, torch: isBurnt && dice < 0.86 ? high : 0 };
  };
  const spans = new Map();
  const queimadaCerca = {
    create: ({ x, to, tall = 27 }) => ({ x, width: to - x, height: 0, tall, far: true }),
    draw: (frame, item, { lens, map, time }) => {
      for (let n = 0; n * RAIL_SPAN <= item.width; n++) {
        const x = item.x + n * RAIL_SPAN, column = lens.column(x), key = `${item.x}:${n}`, height = floorNear(map, x);
        if (column < -RAIL_SPAN - 8 || column > frame.width + 8) continue;
        if (!spans.has(key)) {
          const isLast = (n + 1) * RAIL_SPAN > item.width, drop = Math.round(height - floorNear(map, x + RAIL_SPAN));
          spans.set(key, paintSpan({ x, tall: item.tall, isLast }, n, drop, grain(n + 3, Math.round(item.x))));
        }
        const { raster, foot, torch } = spans.get(key);
        frame.blit(raster, column - POST.left, lens.row(height) - foot);
        if (torch) drawFarFlame(frame, column, lens.row(height) - torch + 2, 4, 12, time + n * 3);
      }
    },
  };

  // --- Telhado que desmorona atrás de quem corre ------------------------------------------------------------------
  // Um pedaço de telhado, de (x, y) até a altura "to" na outra ponta. Pisado, range e solta poeira por "hold" segundos e então despenca
  // para dentro da casa, com quem ficou nele; pelo buraco sai fogo. Os que ninguém pisou caem quando o tatu passa de "behind"
  const TILE = { side: 8, top: 6, bottom: 14, cuts: 3 }; // o que o desenho passa da plataforma, e em quantas partes ele se quebra
  const CAVE_IN = 620, FLARE = 0.25; // com que aceleração eles caem, e quando o fogo aparece no buraco
  const tiles = new Map();
  const tilesOf = ({ width, drop }) => {
    const key = `${width}:${drop}`, wide = Math.round((width + TILE.side * 2) / TILE.cuts);
    const cutOut = (cut) => drawing(wide, TILE.top + TILE.bottom + drop, (brush) => {
      const put = (x, y, color) => brush.put(x + TILE.side - cut * wide, y + TILE.top, color);
      BIOMA_QUEIMADA.ledges.telha({ ...brush, ...createShapes(put), put }, { width, drop });
    }, width + drop)();
    if (!tiles.has(key)) tiles.set(key, Array.from({ length: TILE.cuts }, (_, cut) => cutOut(cut)));
    return tiles.get(key);
  };
  // O que sai do buraco: um clarão que salta e depois baixa, fumaça, e cacos de telha voando
  const drawCaveIn = (frame, { x, width, gone }, left, floor, time) => {
    const middle = left + (width >> 1), lit = gone - FLARE, tall = lit < 0.35 ? lit * 230 : Math.max(38, 92 - lit * 40);
    for (let n = 0; n < 4; n++) {
      const life = wrap(time * 0.6 + n / 4 + x * 0.01, 1), radius = Math.round(Math.min(1, lit * 2) * (4 + life * 9));
      const puff = puffOf(Math.max(1, radius), 4 + Math.round(life * 7)), sway = Math.sin(life * 5 + n * 2) * 5 + life * 16;
      if (lit > 0) frame.blit(puff, Math.round(middle + sway) - puff.width / 2, Math.round(floor - 8 - life * 74) - puff.height / 2);
    }
    if (lit > 0) drawFarFlame(frame, middle, floor + 12, width * 0.62, tall, time + x);
    if (gone < 0.9) for (let n = 0; n < 11; n++) {
      const speed = (grain(n, x) - 0.5) * 120, up = 90 + grain(n, x + 1) * 130, size = n % 3 ? 2 : 3;
      const at = [left + grain(n, x + 2) * width + speed * gone, floor - up * gone + 420 * gone * gone];
      frame.rect(Math.round(at[0]), Math.round(at[1]), size, 2, TILES[n % 3]);
    }
  };
  const queimadaTelha = {
    create: ({ x, y, to, width = 40, hold = 0.42, behind = Infinity }) => (
      { x, width, height: (y + to) / 2, high: y, drop: y - to, hold, behind, shaking: 0, gone: 0 }
    ),
    solid: ({ gone, x, width, height }) => (gone > 0 ? null : { x, width, top: height, through: true }),
    step: (item, { hero }, dt) => {
      if (item.gone > 0) return { ...item, gone: item.gone + dt, far: item.gone > 0.9 }; // o fogo fica atrás da parede
      const isLeft = hero.x > item.behind && hero.y > item.height - 200;
      const shaking = item.shaking > 0 || isLeft || isStandingOn(hero, item) ? item.shaking + dt : 0;
      if (shaking < item.hold) return { ...item, shaking };
      return { item: { ...item, gone: dt }, events: [{ type: 'crash', at: { x: centerX(item), y: item.height }, skin: 'pedra' }] };
    },
    draw: (frame, item, { lens, time }) => {
      const { x, width, high, drop, height, shaking, gone } = item, left = lens.column(x), top = lens.row(high) - TILE.top;
      if (gone) drawCaveIn(frame, item, left, lens.row(height), time);
      if (gone < 0.7) tilesOf(item).forEach((part, cut) => {
        const jolt = gone ? gone * gone * CAVE_IN * (0.7 + grain(cut, x) * 0.6) : shaking ? Math.sin(time * 58 + cut * 2) * 1.3 : 0;
        frame.blit(part, left - TILE.side + cut * part.width, Math.round(top + jolt));
      });
      if (shaking && !gone) for (let n = 0; n < 9; n++) { // poeira e fagulhas que escapam das telhas
        const life = wrap(time * 1.7 + n * 0.31, 1), isSpark = n % 3 === 0, rise = isSpark ? life * 26 : -10 - life * 22;
        frame.set(Math.round(left + grain(n, x) * width), Math.round(lens.row(height) - rise), isSpark ? COLOR.fireLight : COLOR.rockLight);
      }
    },
  };

  // --- Galho em brasa ---------------------------------------------------------------------------------------------
  // Estala com o tatu ainda a "near" px, derrama fagulhas no lugar da queda por "warn" segundos e despenca. Quando ele chega, já é uma
  // fogueira baixa no chão, de pular ou de cruzar enrolado. Enquanto cai não machuca, e nunca cai em cima de quem corre
  const queimadaGalho = {
    create: ({ x, y, near = 520, warn = 0.9 }, ground) => {
      const floor = standHeight(ground, { x, on: y - 16 });
      return { x: x - 15, width: 30, height: y, tall: 27, floor, near, warn, state: 'up', clock: 0, heat: 0 };
    },
    boxes: (item) => (item.state === 'down' ? GADGETS.flame.boxes(item) : []),
    step: (item, { hero }, dt) => {
      const clock = item.clock + dt;
      if (item.state === 'up') return hero.x > centerX(item) - item.near ? { ...item, state: 'warn', clock: 0 } : { ...item, clock };
      if (item.state === 'warn') return clock < item.warn ? { ...item, clock } : { ...item, state: 'fall', clock: 0 };
      if (item.state === 'down') return { ...item, clock, heat: approach(item.heat, 1, dt * 3) };
      const height = item.height - 950 * clock * dt;
      if (height > item.floor) return { ...item, clock, height };
      const at = { x: centerX(item), y: item.floor };
      return { item: { ...item, height: item.floor, state: 'down', clock: 0 }, events: [{ type: 'crash', at, skin: 'madeira' }] };
    },
    touch: (hero, item, world) => GADGETS.flame.touch(hero, { fierce: false }, world),
    draw: (frame, item, stage) => {
      const { state, clock, heat, floor, height } = item, { lens, time } = stage, middle = lens.column(centerX(item));
      const isDown = state === 'down', isUp = state === 'up';
      const sway = state === 'warn' ? Math.sin(clock * 50) * 1.4 : isUp ? Math.sin(time * 1.4 + item.x) : 0;
      if (isDown) stage.biome.skins.fogo(frame, { ...item, height: height + 4, heat, age: time + item.x }, stage);
      standOn(frame, SPRITES.queimadaGalho, item.x - 11, lens, height + (isDown ? -4 : Math.round(sway)));
      if (isDown) return;
      drawFarFlame(frame, middle - 14, lens.row(height) - 8, 6, 18, time + item.x);
      if (!isUp) for (let n = 0; n < 12; n++) { // a chuva de fagulhas marca onde ele vai cair
        const life = wrap(clock * 1.6 + n / 12, 1), row = lerp(lens.row(height), lens.row(floor), life * life), size = n % 3 ? 1 : 2;
        const column = Math.round(middle + (grain(n, 3) - 0.5) * 30);
        frame.rect(column, Math.round(row), size, size, life < 0.7 ? COLOR.fireLight : COLOR.fire);
      }
    },
  };

  // --- Cata-vento que perde a roda ----------------------------------------------------------------------------------
  // Com o tatu a "near" px, a roda em brasa range e se solta, cai e sai rolando na frente dele, até se desmanchar em "to". Só enfeita
  const HUB = 182, RIM = 37; // altura do eixo e raio da roda
  const rollWheel = (item, ground, dt) => { // a roda no ar e no chão
    const { wheel } = item, vy = wheel.vy - 1100 * dt, x = wheel.x + wheel.vx * dt, y = wheel.y + vy * dt;
    const floor = floorAt(ground, x, wheel.y + 12);
    if (y > floor) return { item: { ...item, wheel: { ...wheel, x, y, vy, turn: wheel.turn + dt * 5 } }, events: [] };
    const isHard = vy < -240, next = { ...wheel, x, y: floor, vx: 310, vy: isHard ? -vy * 0.38 : 0, turn: wheel.turn + dt * 13 };
    return { item: { ...item, wheel: next }, events: isHard ? [{ type: 'crash', at: { x, y: floor }, skin: 'madeira' }] : [] };
  };
  const queimadaCataVento = {
    create: ({ x, on, to, near = 440, warn = 0.8 }, ground) => {
      const height = standHeight(ground, { x, on }), wheel = { x: x - 2, y: height + HUB - RIM, vx: 90, vy: 0, turn: 0 };
      return { x: x - 46, width: to - x + 92, height, to, near, warn, foot: x, state: 'spin', clock: 0, wheel, far: true };
    },
    step: (item, { hero, ground }, dt) => {
      const { state, wheel } = item, clock = item.clock + dt, slow = state === 'spin' ? 5.5 : 5.5 * Math.max(0, 1 - clock / item.warn);
      if (state === 'gone') return { ...item, clock };
      if (state === 'loose') {
        if (wheel.x < item.to) return rollWheel(item, ground, dt);
        const crash = { type: 'crash', at: { x: wheel.x, y: wheel.y + RIM }, skin: 'madeira' };
        return { item: { ...item, state: 'gone', clock: 0 }, events: [crash] };
      }
      const next = { ...item, clock, wheel: { ...wheel, turn: wheel.turn + slow * dt } };
      if (state === 'spin') return hero.x > item.foot - item.near ? { ...next, state: 'creak', clock: 0 } : next;
      return clock < item.warn ? next : { ...next, state: 'loose' };
    },
    draw: (frame, { x, height, state, clock, wheel }, { lens, time }) => {
      standOn(frame, SPRITES.queimadaCataVento, x, lens, height);
      const column = lens.column(wheel.x), row = lens.row(wheel.y + RIM);
      if (state === 'gone') {
        if (clock < ABLAZE) drawImpact(frame, column - 40, row + RIM, 1, clock);
        return;
      }
      const jolt = state === 'creak' ? Math.round(Math.sin(clock * 46) * 1.6) : 0, pose = wrap(Math.round(wheel.turn * 2), 10) + 1;
      if (state === 'loose') drawFarFlame(frame, column, row + 26, 30, 74, time);
      frame.blit(SPRITES[`queimadaRoda${pose}`], column - 39 + jolt, row - 39);
    },
  };

  // --- Eucalipto que tomba ao longe ----------------------------------------------------------------------------
  // Está no pasto, atrás do caminho, e anda com ele na paralaxe. Com o tatu a "near" px, estala por "warn" segundos e cai numa
  // nuvem de brasa, para o lado "toward". É só o incêndio trabalhando: não encosta em ninguém e nada muda no caminho
  const FAR = { tall: 124, steps: 16, reach: 136, parallax: 0.5, climb: 0.25 }; // os dois últimos são os da camada do pasto
  // a copa: [a que altura do tronco, a que distância dele]
  const FAR_TUFTS = [[0.42, 13], [0.5, -15], [0.58, 12], [0.66, -14], [0.74, 11], [0.82, -10], [0.9, 8], [0.97, -5], [1.02, 3]];
  // Ponto da árvore a "far" px do pé e "side" px do eixo, com ela em cada passo da queda: de 0, em pé, a 16, deitada
  const farPlace = (step, far, side) => {
    const turn = (step / FAR.steps) ** 2 * (Math.PI / 2), sine = Math.sin(turn), cosine = Math.cos(turn);
    return [sine * far + cosine * side, Math.max(1, cosine * far - sine * side)];
  };
  const farGumOf = (step, toward) => pictureOnce(`eucalipto${step},${toward}`, FAR.reach * 2, FAR.reach + 14, (brush) => {
    const at = (far, side) => { const [x, up] = farPlace(step, far, side); return [FAR.reach + x * toward, FAR.reach + 8 - up]; };
    for (let far = 0; far < FAR.tall; far += 0.6) {
      const wide = 2.7 - (far / FAR.tall) * 1.6, sway = Math.sin(far * 0.05) * 1.4;
      for (let side = -wide; side <= wide; side += 0.6) brush.put(...at(far, sway + side), side > wide - 1 ? COLOR.tree : COLOR.treeDark);
    }
    FAR_TUFTS.forEach(([part, side], n) => {
      const far = FAR.tall * part, tip = at(far + 7, side), root = at(far, 0);
      brush.limb([root, tip], 1, 1, COLOR.treeDark, COLOR.treeDark);
      brush.oval(...tip, 8 - n * 0.4, 4, (distance, across, down) => (across - down > 0.7 ? COLOR.tree : COLOR.treeDark));
      brush.oval(tip[0] + 3, tip[1] + 3, 5, 2.4, COLOR.treeDark);
    });
  });
  const SPARKS = 34, ABLAZE = 1.8; // fagulhas da batida, e quanto elas duram
  const drawImpact = (frame, x, row, toward, clock) => { // o tronco bate e levanta brasa e poeira ao longo dele
    const life = clock / ABLAZE;
    for (let n = 0; n < SPARKS; n++) {
      const pace = 0.5 + grain(n, 71) * 0.7, age = life * pace * 1.6, far = grain(n, 72) * FAR.tall;
      if (age > 1) continue;
      const drift = (grain(n, 73) - 0.4) * 46 * age, rise = Math.sin(Math.min(1, age * 1.1) * Math.PI * 0.62) * (22 + grain(n, 74) * 58);
      frame.rect(
        Math.round(x + toward * far + drift + Math.sin(age * 9 + n) * 2), Math.round(row - rise), n % 5 ? 1 : 2, n % 5 ? 1 : 2,
        age < 0.45 ? COLOR.fireLight : age < 0.75 ? COLOR.fire : COLOR.fireDark,
      );
    }
  };
  // Onde ela aparece na tela: o x do mundo visto pela paralaxe, e o pé na crista do pasto
  const farSpot = (frame, x, { lens, view, world }) => {
    const half = frame.width / 2, lift = Math.round(world.camera.y), shake = lens.base - view.groundY - lift;
    const crest = PASTURE_CREST[wrap(Math.round((x + half) * FAR.parallax), PASTURE_CREST.length)];
    const row = view.groundY + shake + Math.round(lift * FAR.climb) - Math.round(crest) + 2;
    return [Math.round(half + (x - lens.left - half) * FAR.parallax), row];
  };
  const leanOf = ({ state, clock, time }) => { // de 0, em pé, a 1, deitada; ao estalar, só estremece
    if (state === 'warn') return 0.012 + Math.sin(clock * 34) * 0.008;
    if (state === 'fall') return (clock / time) ** 2.6;
    return state === 'down' ? 1 : 0;
  };
  const queimadaAoLonge = {
    create: ({ x, near = 470, toward = 1, warn = 0.8, time = 1.05 }) => ( // largo, para estar à vista enquanto a paralaxe o mostrar
      { x: x - 500, width: 1000, height: 0, near, toward, warn, time, state: 'up', clock: 0, far: true }
    ),
    step: (item, { hero }, dt) => {
      if (item.state === 'up') return hero.x > centerX(item) - item.near ? { ...item, state: 'warn', clock: 0 } : item;
      const clock = item.clock + dt;
      if (item.state === 'warn') return clock < item.warn ? { ...item, clock } : { ...item, state: 'fall', clock: 0 };
      if (item.state === 'down' || clock < item.time) return { ...item, clock };
      const sound = { name: 'crash', at: { x: centerX(item), y: hero.y }, form: 'madeira' };
      return { item: { ...item, state: 'down', clock: 0 }, events: [{ type: 'signal', id: 'queimada-tombo', sound }] };
    },
    draw: (frame, item, stage) => {
      const { state, clock, toward } = item, [middle, row] = farSpot(frame, centerX(item), stage);
      const step = Math.round(Math.sqrt(leanOf(item)) * FAR.steps);
      if (middle < -FAR.reach || middle > frame.width + FAR.reach) return;
      frame.blit(farGumOf(step, toward), middle - FAR.reach, row - FAR.reach - 8);
      const heat = state === 'down' ? clamp(1.15 - clock * 0.2, 0.35, 1) : 1; // deitada, o fogo dela baixa
      FAR_TUFTS.forEach(([part, side], n) => {
        const [x, up] = farPlace(step, FAR.tall * part + 9, side), tall = (13 + (n % 3) * 4) * heat;
        drawFarFlame(frame, Math.round(middle + x * toward), row - up, 6 - n * 0.2, tall, stage.time * 1.1 + n * 7);
      });
      if (state === 'down' && clock < ABLAZE) drawImpact(frame, middle, row, toward, clock);
    },
  };

  // --- O que se prende às paredes dos túneis -------------------------------------------------------------------------
  // Cada coisa se mede pelo vão do lugar: "on" é uma altura dentro do túnel, e dali se acham o piso e o teto
  const shaftAt = (ground, x, on) => {
    const floor = Math.round(floorAt(ground, x, on, false));
    return { floor, tall: Math.round(roofAt(ground, x, floor + 8)) - floor };
  };

  // Costela de pedra do bueiro: um pilar encostado na parede, de onde o arco nasce para os dois lados
  const RIB = { reach: 44, rise: 30 };
  const paintRib = (brush, tall) => {
    const middle = RIB.reach, tone = (isLit, x, y) => DIM[isLit ? 0 : grain(x >> 2, y >> 2) > 0.7 ? 2 : 1];
    for (const side of [-1, 1]) for (let turn = 0; turn < 90; turn += 0.8) for (let k = 0; k < 8; k++) {
      const angle = (turn * Math.PI) / 180, isSeam = k === 7 || turn % 15 < 1.7;
      const x = middle + side * (RIB.reach - Math.cos(angle) * (RIB.reach - 9 + k)), y = 4 + RIB.rise - Math.sin(angle) * (RIB.rise - k);
      brush.put(x, y, isSeam ? COLOR.burrow : tone(k < 2, x, y));
    }
    for (let y = 0; y < tall; y++) {
      const isCap = Math.abs(y - RIB.rise - 4) < 3, isFoot = y > tall - 7, half = isCap || isFoot ? 11 : 8, row = Math.floor(y / 8);
      for (let x = -half; x <= half; x++) {
        const isSeam = y % 8 === 7 || (!isCap && wrap(x + (row % 2) * 7, 14) === 0);
        brush.put(middle + x, y + 4, isSeam ? COLOR.burrow : tone(x > half - 3 || y % 8 === 0, x + row * 5, y));
      }
    }
  };
  const queimadaArco = {
    create: ({ x, on }, ground) => {
      const { floor, tall } = shaftAt(ground, x, on);
      return { x: x - RIB.reach, width: RIB.reach * 2, height: floor, tall };
    },
    draw: (frame, { x, height, tall }, { lens }) => {
      const picture = pictureOnce(`arco${tall}`, RIB.reach * 2 + 1, tall + 6, (brush) => paintRib(brush, tall));
      frame.blit(picture, lens.column(x), lens.row(height + tall) - 4);
    },
  };

  // Raízes que descem do teto; "thick" é a grossura da maior. Com "lit", o incêndio de cima veio por dentro delas: as pontas ardem e
  // pingam. São enfeite: não têm o miolo claro do fogo que queima
  const ROOTS = 46; // quanto elas se espalham para cada lado
  const paintRoots = (brush, { long, thick, lit }) => {
    const grow = (startX, startY, startTurn, length, wide) => {
      let x = startX, y = startY, turn = startTurn;
      for (let k = 0; k < length; k++) {
        turn = clamp(turn + brush.jitter(0.2) - turn * 0.03, -1.2, 1.2); x += Math.sin(turn); y += Math.cos(turn);
        const part = k / length, half = Math.max(0.5, (wide * (1 - part * 0.8)) / 2);
        const heat = lit ? (part - 0.62) * 3.2 + brush.jitter(0.3) : 0;
        for (let i = -half; i <= half; i++) {
          const wood = i > half - 1.2 ? COLOR.soilLight : i < -half * 0.4 ? COLOR.soilDark : COLOR.soil;
          brush.put(x + i, y, heat > 0.75 ? COLOR.fire : heat > 0.45 ? COLOR.ember : heat > 0.2 ? COLOR.fireDark : wood);
        }
        if (wide > 1.7 && brush.chance(0.06)) {
          grow(x, y, turn + (brush.chance(0.5) ? 0.8 : -0.8), (length - k) * (0.5 + brush.random() * 0.4), wide * 0.58);
        }
      }
    };
    for (const [part, size] of [[0, 1], [-0.34, 0.62], [0.36, 0.7], [0.7, 0.35], [-0.72, 0.4]]) {
      grow(ROOTS + part * ROOTS * 0.8, 0, part * 0.5, long * (0.62 + size * 0.38) * (0.8 + brush.random() * 0.2), thick * size);
    }
  };
  const queimadaRaizes = {
    create: ({ x, on, long = 44, thick = 5, lit = false }, ground) => {
      const { floor, tall } = shaftAt(ground, x, on);
      return { x: x - ROOTS, width: ROOTS * 2, height: floor + tall, long: Math.min(long, tall), thick, lit };
    },
    draw: (frame, item, { lens, time }) => {
      const { x, height, long, lit, thick } = item, left = lens.column(x), top = lens.row(height) - 2;
      const key = `raizes${x}`, picture = pictureOnce(key, ROOTS * 2 + 1, long + 3, (brush) => paintRoots(brush, item));
      frame.blit(picture, left, top);
      if (lit) for (let n = 0; n < 5; n++) { // fagulhas que pingam das pontas
        const life = wrap(time * 0.8 + n * 0.23, 1), side = Math.round((grain(n, x) - 0.5) * 60);
        frame.set(left + ROOTS + side, Math.round(top + long * 0.8 + life * life * (24 + thick)), life < 0.6 ? COLOR.fire : COLOR.fireDark);
      }
    },
  };

  // Saúvas em retirada: uma fila pela parede, cada uma com um ovo do formigueiro nas costas
  const queimadaSauvas = {
    create: ({ x, to, on, up = 22 }, ground) => ({ x, width: to - x, height: shaftAt(ground, x, on).floor, on, up }),
    draw: (frame, { x, width, on, up }, { lens, time, world: { ground } }) => {
      for (let n = 0, count = width / 11; n < count; n++) {
        const along = wrap(n * 11 + grain(n, 8) * 6 + time * 26, width), column = lens.column(x + along);
        if (column < -4 || column > frame.width + 4) continue;
        const wave = Math.round(Math.sin(along * 0.045) * 5 + Math.sin(along * 0.12) * 2);
        const row = lens.row(floorAt(ground, x + along, on, false)) - up - wave;
        frame.rect(column, row, 4, 1, COLOR.ticoRust); // o corpo; as pernas trocam a cada passo
        frame.set(column + (Math.floor(time * 14 + n) % 2 ? 0 : 1), row + 1, COLOR.ticoDark);
        frame.set(column + (Math.floor(time * 14 + n) % 2 ? 3 : 2), row + 1, COLOR.ticoDark);
        if (n % 4) frame.rect(column + 1, row - 2, 2, 2, n % 3 ? COLOR.birdCream : COLOR.rockLight);
        else frame.rect(column, row - 3, 3, 3, COLOR.pequiRind); // e algumas não largam o pedaço de folha
      }
    },
  };

  // Encanamento da caixa-d'água: tubos de ferro presos à parede, que pingam nas juntas e fervem onde a terra está em brasa
  const SPAN = 58; // de uma junta à outra
  const queimadaCano = {
    create: ({ x, to, on, up = 34 }, ground) => {
      const count = Math.floor((to - x) / SPAN) + 1;
      return { x, width: to - x, height: 0, joints: Array.from({ length: count }, (_, n) => shaftAt(ground, x + n * SPAN, on).floor + up) };
    },
    draw: (frame, { x, joints }, { lens, time }) => {
      joints.forEach((height, n) => {
        const left = lens.column(x + n * SPAN), row = lens.row(height), next = joints[n + 1];
        if (left < -SPAN || left > frame.width + 8) return;
        if (next !== undefined) for (let i = 0; i < SPAN; i++) for (let k = 0; k < 7; k++) {
          const rust = grain((x + n * SPAN + i) >> 3, (k + n) >> 1) > 0.62;
          const iron = rust ? COLOR.buritiFruitDark : COLOR.rockDark, tone = k === 1 ? COLOR.rockLight : k > 4 ? COLOR.soilDeep : iron;
          frame.set(left + i, Math.round(row - ((next - height) * i) / SPAN) + k - 3, k ? tone : COLOR.rock);
        }
        for (let k = 0; k < 13; k++) for (let i = -3; i < 3; i++) { // o flange, com os parafusos
          frame.set(left + i, row - 6 + k, k % 4 === 2 || i === -3 ? COLOR.soilDeep : i === 2 ? COLOR.rockLight : COLOR.rock);
        }
        if (n % 3 === 1) drawSteam(frame, left, row - 4, { tall: 30, width: 11, time: time + n, pace: 0.7, count: 8 });
        else for (let drop = 0; drop < 2; drop++) {
          const life = wrap(time * 1.1 + n * 0.37 + drop * 0.5, 1);
          frame.rect(left - 1, Math.round(row + 7 + life * life * 26), 1, 3, life < 0.9 ? COLOR.poolLight : COLOR.poolShine);
        }
      });
    },
  };

  // --- Bichos em disparada, todos para a direita ------------------------------------------------------------------
  // Fogem junto com o tatu e nunca atrapalham: não há trombada. "back" é a altura das costas, para quem quica nelas subir (os que
  // não têm só passam); "leap", a força do salto nos vãos; "flaps", a queda mais rápida de quem desce batendo asa.
  // "from" os faz vir de trás, quando o tatu passa dali
  const four = (name) => [1, 2, 3, 4].map((i) => name + i);
  const SPECIES = {
    veado: { frames: four('queimadaVeado'), rate: 12, speed: 380, leap: 360, back: 26 },
    mamae: { frames: four('queimadaMamae'), rate: 9, speed: 165, leap: 260, back: 32 },
    galinha: { frames: four('queimadaGalinha'), rate: 13, speed: 175, leap: 300, flaps: 110 },
    // empoleirado até alguém chegar perto
    tucano: { frames: [1, 2, 3, 2].map((i) => `queimadaTucano${i}`), rate: 9, speed: 290, climbs: 46 },
    ema: { frames: four('ema'), rate: 13, speed: 225, leap: 320, back: 35 },
    capy: { frames: four('capy'), rate: 11, speed: 160, leap: 240, back: 20 },
    tamandua: { frames: four('tamandua'), rate: 9, speed: 175, leap: 260, back: 25 },
  };
  // Força do salto: a que passa por cima do que barra o caminho, ou a que alcança a outra beirada do vão, se ela estiver perto. Com
  // um vão logo depois do que barra, como na boca do poço, vale a mais forte das duas.
  // Paredão ninguém pula: o bicho espera ali até um jato de vapor o levar para cima
  const HIGHEST = 80, REACH = 170, FALL = 550; // o maior degrau, o maior vão e metade da gravidade das engenhocas
  const leapOver = ({ height, species }, { ground, items }, middle, block) => {
    const { speed, leap } = SPECIES[species], isCliff = block && block.top - height > HIGHEST;
    if (isCliff && !items.some((item) => item.kind === 'geyser' && item.blowing && covers(item, middle))) return 0;
    const riseAt = (far) => floorAt(ground, middle + far, height + 70) - height, up = block ? block.top - height : 0;
    const hop = block ? Math.sqrt(4 * FALL * Math.max(30, up + 16)) : 0;
    const landing = ((hop + Math.sqrt(Math.max(0, hop * hop - 4 * FALL * up))) / (2 * FALL)) * speed; // onde volta à altura do que pulou
    if (block && (isCliff || riseAt(landing) > -60)) return hop;
    for (let far = Math.max(30, landing); far < REACH; far += 10) {
      const rise = riseAt(far), time = (far + 10) / speed;
      if (rise > -60) return clamp((rise + 14) / time + FALL * time, Math.max(leap, hop), 520);
    }
    return Math.max(leap, hop);
  };
  const queimadaBicho = {
    create: ({ x, on, up = 0, species, near = 340, from = null }, ground) => {
      const { width, height: tall } = SPRITES[SPECIES[species].frames[0]];
      return {
        x: x - width / 2, width, tall, height: standHeight(ground, { x, on, up }), vy: 0, grounded: true, species, near, from,
        isAwake: false, age: random(0, 1),
      };
    },
    boxes: ({ species, x, width, height }) => {
      const { back } = SPECIES[species];
      return back ? [{ x: x + width * 0.16, y: -height - back, width: width * 0.62, height: back - 6 }] : [];
    },
    step: (item, world, dt) => {
      const { hero, ground, fire } = world, { speed, climbs, flaps = Infinity } = SPECIES[item.species], age = item.age + dt;
      const middle = centerX(item);
      const isCalled = item.from === null ? Math.abs(hero.x - middle) < item.near : hero.x > item.from;
      if (!item.isAwake && !isCalled && !(fire && item.x - fire.x < 260)) return { ...item, age };
      if (climbs) {
        return { ...item, isAwake: true, age, x: item.x + speed * dt, height: item.height + (climbs + Exact.cos(age * 5) * 50) * dt };
      }
      // salta o que barra a passagem e o vão que aparece na frente dele
      const nose = item.x + item.width * 0.8, head = Math.min(40, item.tall - 2);
      const block = wallAt(ground, nose + 8, item.height + 13, item.height + head);
      const isAtGap = floorAt(ground, middle + 22, item.height + 14) < item.height - 60;
      const vy = item.grounded && (block || isAtGap) ? leapOver(item, world, middle, block) : 0;
      const leaping = vy ? { ...item, vy, height: item.height + 1 } : item, isWaiting = item.grounded && block && !vy;
      const isInWall = !item.grounded && wallAt(ground, nose + 2, item.height + 6, item.height + Math.min(26, head));
      const next = tumble(leaping, ground, isInWall || isWaiting ? 0 : speed, dt);
      return { ...next, vy: Math.max(next.vy, -flaps), isAwake: true, isWaiting, age };
    },
    touch: (hero, item) => {
      const top = item.height + SPECIES[item.species].back;
      if (hero.grounded || hero.vy >= 0 || hero.y < top - 18) return {};
      return {
        hero: { ...hero, ...freed, y: top + 1, vy: 520, vx: hero.vx + 15, stumble: 0, leapFrom: -Infinity },
        points: CONFIG.score.bounce, tally: { bounces: 1 }, events: [{ type: 'bounce', points: CONFIG.score.bounce, skin: item.species }],
      };
    },
    draw: (frame, item, { lens }) => {
      const { frames, rate, climbs, flaps } = SPECIES[item.species], isLeaping = !item.grounded && !climbs;
      const inAir = flaps ? frameAt([frames[1], frames[0]], item.age, 14) : SPRITES[frames[2]];
      const running = item.isAwake && !item.isWaiting ? frameAt(frames, item.age, rate) : SPRITES[frames[0]];
      standOn(frame, isLeaping ? inAir : running, item.x, lens, item.height);
    },
  };

  // --- Rolo de feno em chamas ------------------------------------------------------------------------------------
  // Fica parado na ladeira. Com o tatu a "near" px, balança por "warn" segundos, desce rolando e, em "to", desmancha-se. Dá para
  // pular por cima, quicar nele ou, enrolado e veloz, arrebentá-lo, como qualquer fardo
  const ROLL = 34, EIGHTH = Math.PI / 4;
  const queimadaRolo = {
    create: ({ x, on, to, near = 330, warn = 0.6, speed = 150 }, ground) => (
      { ...GADGETS.boulder.create({ x, on, size: ROLL, near, speed }, ground), to, warn, clock: 0 }
    ),
    boxes: GADGETS.boulder.boxes,
    step: (item, world, dt) => {
      if (!item.clock && Math.abs(world.hero.x - centerX(item)) > item.near) return item;
      const clock = item.clock + dt;
      if (clock < item.warn) return { ...item, clock, spin: Exact.sin(clock * 24) * 0.5 };
      const next = GADGETS.boulder.step({ ...item, clock, awake: true }, world, dt);
      if (next.x > item.to) return next;
      return { item: null, events: [{ type: 'crash', at: { x: centerX(item), y: item.height + 12 }, skin: 'palha' }] };
    },
    touch: (hero, item, world) => {
      const isSmashed = isCurled(hero) && Exact.hypot(hero.vx, Math.min(0, hero.vy)) >= world.abilities.smashSpeed;
      if (!isSmashed) return GADGETS.boulder.touch(hero, item, world);
      return {
        hero: { ...hero, vx: hero.vx * 0.95 }, item: null, points: CONFIG.score.smash, tally: { smashes: 1 },
        events: [{ type: 'smash', at: { x: centerX(item), y: item.height + ROLL / 2 } }],
      };
    },
    draw: (frame, item, stage) => {
      const blaze = { x: item.x + 3, width: ROLL - 6, tall: 31, height: item.height + ROLL - 8, heat: 1, age: stage.time + item.x };
      stage.biome.skins.fogo(frame, blaze, stage);
      standOn(frame, SPRITES[`queimadaRolo${wrap(Math.round(item.spin / EIGHTH), 8) + 1}`], item.x - 2, stage.lens, item.height);
    },
  };

  // --- A mangueira oca ------------------------------------------------------------------------------------------
  // Depois do aviso "waits", a brasa rói o lado direito do tronco por "GNAW" segundos, à vista, e ele cai: é a saída
  const GNAW = 0.7;
  const gnawOf = ({ waits }, { signals, time }) => (time - (signals[waits] ?? Infinity)) / GNAW; // cai quando passa de 1
  const hasFallen = (item, world) => gnawOf(item, world) > 1;
  const hollowLook = (isOpen, gnaw) => { // como a parede está: é o fim do nome do desenho
    if (isOpen) return 'Aberto';
    if (gnaw > 0.5) return 'Roido2';
    return gnaw > 0 ? 'Roido1' : '';
  };
  const queimadaOco = { // o lado de dentro, com a parede que cai
    create: ({ x, on, up, waits }, ground) => {
      const { width } = SPRITES.queimadaOco;
      return { x: x - width / 2, width, height: standHeight(ground, { x, on, up }), waits, isOpen: false };
    },
    solid: ({ isOpen, x, width, height }) => (isOpen ? null : { x: x + width - 16, width: 10, base: height + 14, top: height + 60 }),
    step: (item, world) => {
      if (item.isOpen || !hasFallen(item, world)) return item;
      const at = { x: item.x + item.width - 10, y: item.height + 38 };
      return { item: { ...item, isOpen: true }, events: [{ type: 'crash', at, skin: 'madeira' }] };
    },
    draw: (frame, item, { lens, world }) => {
      const look = hollowLook(item.isOpen, gnawOf(item, world));
      standOn(frame, SPRITES[`queimadaOco${look}`], item.x, lens, item.height);
    },
  };
  const queimadaCasca = { // e o de fora: uma fachada, que ganha o mesmo rombo
    front: true,
    create: ({ waits, ...options }, ground) => ({ ...GADGETS.cover.create({ ...options, sprite: 'queimadaCasca' }, ground), waits }),
    step: GADGETS.cover.step,
    draw: (frame, item, stage) => (
      DRAW_ITEM.cover(frame, hasFallen(item, stage.world) ? { ...item, sprite: 'queimadaCascaAberta' } : item, stage)
    ),
  };

  // --- A caixa-d'água ------------------------------------------------------------------------------------------
  // Com o aviso "waits", range e vaza por "warn" segundos; depois arrebenta e dá o aviso "id". O tampo é uma plataforma da ficha
  const LEGS = 74, TANK = 74; // altura das pernas e do tanque
  const drawLeaks = (frame, left, top, clock) => { // esguichos nas juntas, cada vez mais fortes
    for (const [x, y, side] of [[2, 30, -1], [102, 24, 1], [103, 52, 1], [1, 58, -1]]) for (let k = 0; k < 14 + clock * 26; k++) {
      frame.set(
        Math.round(left + x + side * k * 0.8), Math.round(top + y + k * k * 0.035),
        (k + Math.floor(clock * 40)) % 5 ? COLOR.poolLight : COLOR.white,
      );
    }
  };
  const drawSpout = (frame, left, top, clock, time) => { // a água que cai pelo rombo: um turbilhão, depois um fio
    const thick = clock < 2.4 ? 20 : Math.max(3, 20 - (clock - 2.4) * 9), fall = LEGS + TANK - 44;
    for (let k = 0; k < fall; k++) {
      const t = k / fall, middle = left + 100 + Math.sqrt(t) * 34, half = thick * (0.5 + t * 0.35);
      for (let i = -half; i <= half; i++) {
        const flow = Math.sin(i * 0.9 + k * 0.05) + Math.sin(k * 0.16 - time * 26 + i * 0.7);
        frame.set(
          Math.round(middle + i), top + 44 + k,
          flow > 1.1 ? COLOR.white : flow > 0.2 ? COLOR.poolShine : flow > -0.9 ? COLOR.poolLight : COLOR.poolMid,
        );
      }
    }
  };
  const queimadaTorre = {
    create: ({ x, on, warn = 1.2, waits, id }, ground) => (
      { x: x - 61, width: 122, height: standHeight(ground, { x, on }), warn, waits, id, skin: 'madeira', state: 'cheia', clock: 0 }
    ),
    step: (item, { signals }, dt) => {
      const clock = item.clock + dt, at = { x: item.x + item.width - 10, y: item.height + 100 };
      if (item.state === 'cheia') return heard(item, signals) ? { ...item, state: 'warn', clock: 0 } : { ...item, clock };
      if (item.state === 'vazia' || clock < item.warn) return { ...item, clock };
      const events = [{ type: 'signal', id: item.id }, { type: 'crash', at, skin: 'madeira' }, { type: 'gush', at, skin: 'agua' }];
      return { item: { ...item, state: 'vazia', clock: 0 }, events };
    },
    draw: (frame, item, stage) => {
      const { lens, time } = stage, isGroaning = item.state === 'warn', shake = isGroaning ? Math.round(Math.sin(item.clock * 60)) : 0;
      const left = lens.column(item.x) + 9 + shake, top = lens.row(item.height + LEGS + TANK) + 1;
      standOn(frame, SPRITES.queimadaTorrePes, item.x, lens, item.height);
      frame.blit(SPRITES[item.state === 'vazia' ? 'queimadaTanqueRoto' : 'queimadaTanque'], left, top);
      if (isGroaning) drawLeaks(frame, left, top, item.clock);
      if (item.state === 'vazia') drawSpout(frame, left, top, item.clock, time);
      else drawFarFlame(frame, lens.column(item.x) + 12, lens.row(item.height) + 2, 13, 30, time);
    },
  };

  // --- A enxurrada ---------------------------------------------------------------------------------------------
  // Parte com o aviso, desce o morro sempre um pouco na frente do tatu e dá um aviso em cada marca [x, id]. Quem está nela é levado
  const WAVE = 34, STEAM_TIME = 1.7; // altura da crista, e quanto dura o vapor de cada chama apagada
  const drawWave = (frame, item, { lens, map, time }) => {
    const first = Math.max(Math.floor(item.x), lens.left), last = Math.min(Math.floor(item.front), lens.left + frame.width);
    for (let x = first; x < last; x++) {
      const crest = Math.max(0, 1 - (item.front - x) / 130) * Math.min(1, item.vx / 200), column = x - lens.left;
      const row = lens.row(map.surface[x]);
      const swell = Math.sin(x * 0.11 - time * 17) * (1 + crest * 4) + Math.sin(x * 0.043 + time * 9) * crest * 5;
      const tall = 4 + crest ** 1.4 * WAVE + swell;
      const foam = 1.5 + crest * 5 * grain(x >> 1, Math.floor(time * 12)) + (item.front - x < 9 ? 9 : 0);
      for (let k = -1; k < tall; k++) {
        const streak = Math.sin(x * 0.17 - time * 21 + k * 0.6) > 0.86;
        frame.set(
          column, row - k,
          k > tall - foam || streak ? COLOR.white : k > tall * 0.62 ? COLOR.poolLight : k > tall * 0.25 ? COLOR.poolMid : COLOR.poolDark,
        );
      }
    }
    if (item.vx < 40) return;
    for (let n = 0; n < 26; n++) { // respingos que saltam na frente da crista
      const life = wrap(time * 2.6 + n * 0.137, 1), x = item.front - 26 + n * 1.7 + life * 34;
      const y = Math.sin(life * Math.PI) * (18 + grain(n, 6) * 26);
      frame.rect(lens.column(x), lens.row(floorNear(map, x)) - 8 - y, n % 3 ? 1 : 2, n % 3 ? 1 : 2, n % 2 ? COLOR.white : COLOR.poolShine);
    }
  };
  const queimadaEnxurrada = {
    create: ({ x, to, waits, marks }) => (
      { x, width: to - x, height: 0, to, waits, marks, front: x, floor: 0, vx: 0, clock: 0, passed: 0, steams: [] }
    ),
    boxes: ({ front, floor, vx }) => (vx > 0 ? [{ x: front - 110, y: -floor - 60, width: 120, height: 90 }] : []),
    step: (item, { hero, signals, ground }, dt) => {
      if (!heard(item, signals)) return item;
      const pace = lerp(620, 340, clamp((item.front - hero.x - 140) / 200, 0, 1)), clock = item.clock + dt; // perto do tatu, corre mais
      const vx = approach(item.vx, item.front < item.to ? pace : 0, 1400 * dt), front = Math.min(item.to, item.front + vx * dt);
      const due = item.marks.slice(item.passed).filter(([x]) => front >= x), fresh = due.map(([x]) => ({ x: x + 60, born: clock }));
      const steams = [...item.steams.filter(({ born }) => clock - born < STEAM_TIME), ...fresh];
      const next = { ...item, clock, vx, front, steams, floor: floorAt(ground, front, item.floor + 400), passed: item.passed + due.length };
      return due.length ? { item: next, events: due.map(([, id]) => ({ type: 'signal', id })) } : next;
    },
    touch: (hero, { vx }, { dt }) => ({ hero: { ...hero, vx: Math.max(hero.vx, Math.min(vx, hero.vx + 520 * dt)) } }),
    draw: (frame, item, stage) => {
      if (!item.clock) return;
      drawWave(frame, item, stage);
      for (const { x, born } of item.steams) {
        const life = (item.clock - born) / STEAM_TIME, count = Math.ceil(5 * (1 - life));
        drawSteam(
          frame, stage.lens.column(x), stage.lens.row(floorNear(stage.map, x)) - life * 46,
          { tall: 36 + life * 50, width: 34, time: stage.time, pace: 0.8, count },
        );
      }
    },
  };

  // --- A tranqueira em chamas: tábuas e troncos que fecham a estrada até o aviso "waits" -----------------------------
  const OPENING = 0.7; // quanto leva para desmoronar
  const queimadaPorteira = {
    create: ({ x, on, waits, tall = 92 }, ground) => (
      { x: x - 24, width: 48, tall, height: standHeight(ground, { x, on }), waits, clock: 0 }
    ),
    solid: ({ clock, x, width, height, tall }) => (clock > 0 ? null : { x, width, top: height + tall, base: height - 6 }),
    step: (item, { signals }, dt) => {
      if (!heard(item, signals)) return item;
      const events = item.clock ? [] : [{ type: 'crash', at: { x: centerX(item), y: item.height + 30 }, skin: 'madeira' }];
      return { item: { ...item, clock: item.clock + dt }, events };
    },
    draw: (frame, item, { lens, time }) => {
      const gone = item.clock / OPENING, sprite = SPRITES.queimadaTranqueira, left = lens.column(centerX(item)) - (sprite.width >> 1);
      const floor = lens.row(item.height);
      if (gone < 1) {
        const top = floor + 2 - sprite.height + Math.round(gone * gone * 60); // afunda e se desfaz em pontilhado
        for (let y = 0; y < sprite.height && top + y <= floor + 1; y++) for (let x = 0; x < sprite.width; x++) {
          const color = sprite.get(x, y);
          if (color && BAYER[(y & 3) * 4 + (x & 3)] >= gone * 16) frame.set(left + x, top + y, color);
        }
        for (const [x, up, half, tall] of [[14, 58, 10, 34], [36, 80, 13, 44], [58, 62, 11, 36], [30, 24, 12, 26], [52, 18, 9, 22]]) {
          drawFarFlame(frame, left + x, floor - up, half, tall * (1 - gone), time * 1.1 + x);
        }
      }
      if (item.clock > 0 && item.clock < 2) {
        drawSteam(
          frame, left + 36, floor - item.clock * 30, { tall: 80, width: 70, time, pace: 0.8, count: Math.ceil(9 * (1 - item.clock / 2)) },
        );
      }
    },
  };

  return {
    queimadaLavareda, queimadaCerca, queimadaTelha, queimadaGalho, queimadaCataVento, queimadaAoLonge, queimadaBicho,
    queimadaRolo, queimadaOco, queimadaCasca, queimadaTorre, queimadaEnxurrada, queimadaPorteira,
    queimadaArco, queimadaRaizes, queimadaSauvas, queimadaCano,
  };
})());
