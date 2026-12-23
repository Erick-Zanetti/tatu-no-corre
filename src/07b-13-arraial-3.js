/* =====================================================================================================
   A HISTÓRIA DO ARRAIAL: o balão grande que sobe e cai, o paiol em que o fogo nasce, o pavio do depósito e o balãozinho apagado
   A ficha da fase (08c-13) põe esta tabela junto das outras engenhocas, com addGadgets. As "arraial..." são só desta fase.
   ===================================================================================================== */

const HISTORIA_ARRAIAL = (() => {
  const { abs, cos, floor, max, min, PI, round, sin } = Math;
  const { rnd, lazy, RED, GOLD, BLUE, GREEN, CREAM, SPARKS, BURST_TIME } = ENGENHOCAS_ARRAIAL;
  const { boomAt, drawClimb, lateness, castLight, paintBalloon } = ENGENHOCAS_ARRAIAL;

  // --- O balão grande -------------------------------------------------------------------------------------------
  // Espera no largo; sobe quando o tatu chega a "wakes", vai ficando pequeno com a distância, passeia no vento até "hover" e, quando ele
  // passa de "drops", pega fogo e volta crescendo, até cair em "crash". Quem vem mais depressa vê a queda mais depressa, para ela
  // acontecer sempre na frente dos olhos dele, nunca em cima
  const GREAT = { width: 122, height: 152, rises: 2.7, falls: 2, far: 0.5, near: 0.86 }; // medidas, segundos, e o tamanho lá e na queda
  const SCALES = [1, 0.86, 0.74, 0.62, 0.5], EATEN = [0.1, 0.2, 0.3, 0.4, 0.5, 0.6]; // tamanhos dele, e quanto o fogo já comeu do papel

  const paintGreatBalloon = paintBalloon([RED, GOLD, BLUE, CREAM, GREEN, GOLD, RED, BLUE]);
  const burnt = (whole, share) => { // o papel que o fogo come, de baixo para cima
    const left = new Raster(whole.width, whole.height), random = createRng(77);
    for (let x = 0; x < whole.width; x++) {
      const edge = whole.height * (1 - share) + (sin(x * 0.21) * 9 + sin(x * 0.53) * 5) * (whole.width / 122) + random() * 4;
      for (let y = 0; y < whole.height; y++) {
        const color = whole.get(x, y), rest = edge - y;
        if (color && rest > 0) left.set(x, y, rest < 3 ? COLOR.fireLight : rest < 7 ? COLOR.logDark : rest < 11 ? COLOR.log : color);
      }
    }
    return left;
  };
  // A barra em chamas: da primeira coluna que arde em diante, a última linha de papel de cada uma. Longe da queimada não há fogo
  const NO_FIRE = -9999;
  const hemOf = (paper, burnRow) => {
    const rows = Array.from({ length: paper.width }, (_, x) => {
      let row = paper.height - 1;
      while (row >= 0 && !paper.get(x, row)) row--;
      return row > burnRow - paper.height * 0.16 ? row : NO_FIRE;
    });
    const isLit = (row) => row !== NO_FIRE, first = rows.findIndex(isLit);
    return { first, rows: rows.slice(first, rows.findLastIndex(isLit) + 1) };
  };
  const greatLooks = new Map();
  const greatLook = (scale, stage) => { // o desenho dele num tamanho, com um tanto do papel já comido, e a barra em chamas
    const key = `${scale}/${stage}`, [width, height] = [GREAT.width, GREAT.height].map((side) => round(side * SCALES[scale]));
    if (!greatLooks.has(key)) {
      const picture = stage ? burnt(greatLook(scale, 0).picture, EATEN[stage - 1]) : drawing(width, height, paintGreatBalloon)();
      greatLooks.set(key, { picture, hem: stage ? hemOf(picture, height * (1 - EATEN[stage - 1])) : null });
    }
    return greatLooks.get(key);
  };
  const nearestScale = (size) => SCALES.reduce((best, scale, i) => (abs(scale - size) < abs(SCALES[best] - size) ? i : best), 0);

  // A fieira de lanternas que ele leva pendurada, e que sai do chão uma por uma
  const drawTail = (frame, middle, foot, { height, size }, time) => [RED, GOLD, GREEN].forEach(([, main], n) => {
    if (height < 22 + n * 13) return;
    const y = foot + round((14 + n * 13) * size), x = middle + round(sin(time * 1.7 - n * 0.6) * (2 + n * 1.5));
    frame.rect(x, y - 8 * size, 1, 6 * size, COLOR.extra3); frame.rect(x - 3 * size, y - 3 * size, 7 * size, 8 * size, COLOR.ink);
    frame.rect(x - 2 * size, y - 2 * size, 5 * size, 6 * size, main); frame.rect(x, y - 1, 1, 3, COLOR.lampCore);
  });
  // O papel em chamas: as labaredas nascem da barra queimada, coluna por coluna, e as brasas e os trapos ficam para trás. "rowOf" diz em
  // que linha da tela está um ponto do desenho, que desce inclinado
  const drawPaperFire = (frame, { hem: { first, rows }, left, middle, rowOf }, { burn, size }, time) => {
    drawBlaze(frame, left + first, rows.length, (40 + burn * 34) * size, time * 1.4, (i) => rowOf(first + i, rows[i]) + 1);
    const edge = rowOf(first + (rows.length >> 1), max(...rows));
    for (let n = 0; n < 34; n++) {
      const along = wrap(time * (0.9 + rnd(n, 4)) + rnd(n, 8), 1), x = middle + ((rnd(n, 2) - 0.5) * 90 - along * 76) * size;
      const y = edge - (20 + along * 96 * rnd(n, 6)) * size;
      frame.rect(round(x), round(y), along < 0.4 ? 2 : 1, 2, along < 0.5 ? COLOR.fireLight : COLOR.fireDark);
    }
  };

  // Onde ele está na queda, de 0 a 1: primeiro escorrega no vento, depois despenca
  const fallAt = ({ from, crash }, t) => [lerp(from.x, crash[0], t), lerp(from.y, crash[1], t * t * 0.8 + t * 0.2)];
  // O rastro de fumaça que ele deixa no céu, do balão até o lugar em que pegou fogo
  const drawFallSmoke = (frame, item, { lens, time }) => {
    const now = item.clock / GREAT.falls;
    for (let n = 24; n > 0; n--) {
      const old = n * 0.03, wide = (6 + n * 0.7 + rnd(n, 5) * 5) * (0.6 + item.burn * 0.4), puff = smokeOf(round(wide));
      if (now < old) continue;
      const [x, y] = fallAt(item, now - old), column = lens.column(x) + round(sin(n * 1.7 + time) * 5) - n, row = lens.row(y + 18 + n * 3);
      frame.blit(puff, column - (puff.width >> 1), row - (puff.height >> 1));
    }
  };

  const arraialBalaoGrande = {
    create: ({ x, y, hover, crash, wakes, drops }) => ({
      x: x - GREAT.width / 2, width: GREAT.width, height: y, rest: [x, y], hover, crash, wakes, drops,
      state: 'rest', clock: 0, burn: 0, size: 1,
    }),
    step: (item, { hero }, dt) => {
      const { state, rest, hover, crash } = item, placeAt = (x, y) => ({ x: x - GREAT.width / 2, height: y });
      if (state === 'rest') {
        if (hero.x < item.wakes || hero.y < rest[1] - 30) return item;
        const sound = { name: 'glow', gain: 0.8, pitch: 0.7 };
        return { item: { ...item, state: 'rise' }, events: [{ type: 'signal', id: 'arraial-sobe', sound }] };
      }
      const clock = item.clock + dt * (state === 'fall' ? max(1, hero.vx / CONFIG.run.speed) : 1);
      if (state === 'rise') {
        const t = min(1, clock / GREAT.rises), up = smoothstep(t), bob = t < 1 ? 0 : sin((clock - GREAT.rises) * 1.4) * 5;
        const place = placeAt(lerp(rest[0], hover[0], t * t), lerp(rest[1], hover[1], up) + bob);
        const next = { ...item, ...place, clock, size: lerp(1, GREAT.far, up) };
        if (hero.x < item.drops || clock < 0.8) return next;
        const x = centerX(next), y = next.height, sound = { name: 'whistling', at: { x, y } };
        const falling = { ...next, state: 'fall', clock: 0, from: { x, y, size: next.size } };
        return { item: falling, events: [{ type: 'signal', id: 'arraial-cai', sound }] };
      }
      const t = clock / GREAT.falls;
      if (t >= 1) {
        return { item: null, events: [{ type: 'impact', at: { x: crash[0], y: crash[1] } }, { type: 'signal', id: 'arraial-queda' }] };
      }
      return { ...item, ...placeAt(...fallAt(item, t)), clock, burn: min(1, t * 1.4), size: lerp(item.from.size, GREAT.near, t) };
    },
    draw: (frame, item, stage) => {
      const { lens, time } = stage, { state, size, burn } = item, stages = EATEN.length, isResting = state === 'rest';
      const { picture, hem } = greatLook(nearestScale(size), burn > 0 ? 1 + min(stages - 1, floor(burn * stages)) : 0);
      // o papel some de baixo para cima, e o que sobra desce junto: a barra em chamas é sempre a ponta de baixo do que cai
      const middle = lens.column(centerX(item)), foot = lens.row(item.height),
        top = foot - round(picture.height * (1 - burn * EATEN[stages - 1]));
      if (burn > 0) drawFallSmoke(frame, item, stage);
      const lean = state === 'fall' ? min(0.35, item.clock * 0.3) : sin(time * 0.8) * 0.03;
      if (isResting) for (const side of [-1, 1]) for (let k = 0; k < 34; k++) { // as cordas que o seguram
        frame.set(middle + side * (12 + k), foot - 12 + round(k * 0.36), k % 3 ? COLOR.extra2 : COLOR.logDark);
      }
      castLight(frame, stage, middle, foot - picture.height * 0.3, 110 * size + burn * 60, TINT.fire, 0.3 + burn * 0.4);
      const left = round(middle - picture.width / 2), rowOf = (x, y) => top + y - round((x - picture.width / 2) * lean);
      frame.blitSheared(picture, left, top, lean);
      frame.rect(middle - 5 * size, foot - 1, 11 * size, 4, COLOR.ink); // a bucha
      frame.rect(middle - 4 * size, foot, 9 * size, 2, COLOR.log);
      drawBlaze(frame, middle - round(5 * size), round(11 * size), (isResting ? 9 : 15) * size, time * 1.3, () => foot);
      if (hem) drawPaperFire(frame, { hem, left, middle, rowOf }, item, time);
      else drawTail(frame, middle, foot, item, time);
    },
  };

  // --- O paiol --------------------------------------------------------------------------------------------------------
  // Casa de guardar palha. Quando o balão cai nele, o fogo sobe do telhado: é daqui que ele sai atrás do tatu
  const BARN = { width: 176, height: 124 }, CATCHING = 2.4; // e os segundos que o telhado leva para arder inteiro
  const WRECK = 0.4; // até este tanto do incêndio ainda se vê o resto do balão, que afunda atrás da cumeeira
  const barnRoof = (i) => 118 - abs(i - BARN.width / 2) * 0.62; // altura do telhado em cada coluna
  const paintBarn = (brush) => {
    const { width, height } = brush, middle = width / 2, straw = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark];
    for (let x = 18; x < width - 18; x++) for (let k = 0; k < 66; k++) { // tábuas
      const board = floor(x / 9), isGap = x % 9 === 8, isDoor = abs(x - middle) < 34 && k < 52;
      const plank = isGap ? COLOR.logDark : (board * 7 + (k >> 4)) % 5 === 0 ? COLOR.logLight : COLOR.log;
      brush.put(x, height - 1 - k, isDoor ? COLOR.burrow : plank);
    }
    for (let x = 18; x < width - 18; x++) for (let k = 66; k < barnRoof(x) - 20; k++) { // o respiro de ripas, embaixo da cumeeira
      brush.put(x, height - 1 - k, k % 5 < 3 ? COLOR.logDark : COLOR.burrow);
    }
    for (let n = 0; n < 420; n++) { // a palha amontoada lá dentro
      const across = brush.jitter(64), tall = 44 * (1 - (across / 34) ** 2 * 0.7) * brush.random();
      const x = middle + across, y = height - 1 - tall;
      brush.limb([[x - 4, y + brush.jitter(4)], [x + 4, y + brush.jitter(4)]], 1, 1, straw[brush.randomInt(3)], straw[1]);
    }
    for (let i = 0; i < width; i++) { // telhado de palha, em franjas
      const top = height - barnRoof(i), deep = 26 + brush.randomInt(6);
      for (let k = 0; k < deep; k++) {
        const row = (k + (i % 3)) % 9, tone = row < 2 ? 2 : i > middle ? (row < 6 ? 0 : 1) : row < 5 ? 1 : 2;
        brush.put(i, top + k, k > deep - 3 ? COLOR.fieldDark : straw[tone]);
      }
    }
    inkAround(brush);
  };
  const BARN_PICTURE = lazy(drawing(BARN.width, BARN.height, paintBarn, 12));

  const arraialPaiol = {
    create: ({ x, on }, ground) => ({
      x: x - BARN.width / 2, width: BARN.width, height: standHeight(ground, { x, on }), heat: 0, far: true,
      hum: { name: 'flames', level: 0 },
    }),
    step: (item, { signals }, dt) => {
      if (signals['arraial-queda'] === undefined || item.heat === 1) return item;
      const heat = min(1, item.heat + dt / CATCHING);
      return { ...item, heat, hum: { name: 'flames', level: heat * 0.7 } };
    },
    draw: (frame, item, stage) => {
      const { lens, time } = stage, { heat } = item, picture = BARN_PICTURE();
      const left = lens.column(item.x), foot = lens.row(item.height) + SINK;
      if (heat > 0 && heat < WRECK) {
        const rag = greatLook(nearestScale(GREAT.near), EATEN.length).picture, side = left + ((BARN.width - rag.width) >> 1);
        const row = round(foot - barnRoof(BARN.width / 2) - rag.height * 0.36 + (heat / WRECK) * 56);
        frame.blitSheared(rag, side, row, 0.35 - heat * 0.5);
        drawBlaze(frame, side + 4, rag.width - 8, 74 - heat * 60, time * 1.4, (i) => row + 30 + round(abs(i - rag.width / 2) * 0.5));
      }
      frame.blit(picture, left, foot - BARN.height);
      if (!heat) return;
      castLight(frame, stage, left + BARN.width / 2, foot - 70, 120 + heat * 130, TINT.fire, heat * 0.6);
      for (let n = 0; n < 14; n++) { // rolos de fumaça
        const along = wrap(time * 0.28 + n / 14, 1), radius = 7 + along * 20, x = left + BARN.width * (0.3 + 0.4 * rnd(n, 3)) + along * 34;
        frame.blit(smokeOf(round(radius * (0.4 + heat * 0.6))), x - radius, foot - 104 - along * 130 * heat - radius);
      }
      const spread = 0.25 + heat * 0.75, from = round(BARN.width * (0.5 - spread / 2)), wide = round(BARN.width * spread);
      drawBlaze(frame, left + from, wide, 26 + heat * 66, time, (i) => foot - round(barnRoof(from + i)) + 12);
      if (heat > 0.5) drawBlaze(frame, left + 54, 68, 50 * heat, time * 1.1 + 5, () => foot - 4);
    },
  };

  // Rolos de fumaça pontilhada, um para cada raio
  const SMOKE = lazy(() => Array.from({ length: 28 }, (_, radius) => {
    const puff = new Raster(radius * 2 + 1, radius * 2 + 1);
    for (let y = -radius; y <= radius; y++) for (let x = -radius; x <= radius; x++) {
      const near = 1 - (x * x + y * y) / (radius * radius + 1);
      if (near > 0 && near * 15 > BAYER[(y & 3) * 4 + (x & 3)]) {
        puff.set(x + radius, y + radius, y + x < -radius * 0.3 ? COLOR.smokeLight : COLOR.smoke);
      }
    }
    return puff;
  }));
  const smokeOf = (radius) => SMOKE()[clamp(radius, 0, 27)];

  // --- O pavio do depósito -------------------------------------------------------------------------------------------
  // Corre pela linha de pontos "path" quando o tatu passa de "wakes". Em cada x de "pops" ele acende uma caixa, que estoura em cores no
  // alto; na ponta, dá o aviso "id" e arromba o remendo "opens". Barulho e luz: não machuca
  const arraialPavio = {
    create: ({ path, wakes, pops = [], speed = 200, id, opens }) => {
      const x = path[0][0], spans = path.slice(1).map(([toX, toY], i) => Exact.hypot(toX - path[i][0], toY - path[i][1]));
      return {
        x, width: path.at(-1)[0] - x, height: path[0][1], path, wakes, speed, id, opens, clock: -1, flares: [],
        long: spans.reduce((sum, span) => sum + span, 0),
        pops: pops.map(([at, y, tone, size = 40, shape = 'bola']) => ({ x: at, y, tone, size, shape })),
      };
    },
    step: (item, { hero }, dt) => {
      if (item.clock < 0) return hero.x > item.wakes ? { ...item, clock: 0 } : item;
      const clock = item.clock + dt, was = item.clock * item.speed, gone = clock * item.speed;
      const lit = item.pops.find(({ x }) => pointAt(item, was)[0] < x && pointAt(item, gone)[0] >= x);
      const isDone = was < item.long && gone >= item.long, deep = item.path.at(-1)[1];
      const flares = item.pops.map((pop) => ({ ...pop, deep, age: clock - (pop.x - item.x) / item.speed }))
        .filter(({ age }) => age >= 0 && age < BURST_TIME);
      const next = { ...item, clock, flares }, events = [
        lit && boomAt(lit.x, lit.y, 0.35, 1.7), isDone && { type: 'signal', id: item.id }, isDone && { type: 'open', plug: item.opens },
      ].filter(Boolean);
      return events.length ? { item: next, events } : next;
    },
    draw: (frame, item, { lens, time }) => {
      const gone = item.clock < 0 ? -1 : item.clock * item.speed;
      for (let at = max(0, gone); at < item.long; at += 1) {
        const [x, y] = pointAt(item, at), column = lens.column(x), row = lens.row(y - abs(sin(at * 0.045)) * 5);
        if (column < 0 || column >= frame.width) continue;
        frame.set(column, row, floor(at) % 4 < 2 ? COLOR.extra1 : COLOR.extra3); frame.set(column, row + 1, COLOR.ink);
      }
      if (gone < 0 || gone > item.long) return;
      const [x, y] = pointAt(item, gone), column = lens.column(x), row = lens.row(y);
      frame.rect(column - 2, row - 2, 5, 5, COLOR.white);
      for (let n = 0; n < 16; n++) {
        const angle = n * 2.4 + time * 26, far = 3 + rnd(n, floor(time * 20)) * 13, color = n % 2 ? COLOR.fireLight : COLOR.fireCore;
        frame.rect(round(column + cos(angle) * far), round(row + sin(angle) * far), n % 3 ? 1 : 2, 1, color);
      }
    },
    front: true,
  };
  // Ponto do pavio a "far" px da ponta em que ele acende
  const pointAt = ({ path }, far) => {
    let left = far;
    for (let i = 1; i < path.length; i++) {
      const [x, y] = path[i - 1], [toX, toY] = path[i], span = Exact.hypot(toX - x, toY - y);
      if (left <= span) return [lerp(x, toX, left / span), lerp(y, toY, left / span)];
      left -= span;
    }
    return path.at(-1);
  };

  // --- Girândola ----------------------------------------------------------------------------------------------------------
  // Salva de rojões que sobe quando o tatu passa de "wakes", ou com o aviso "waits". "shots": [atraso, distância, altura, cor, tamanho,
  // desenho], um para cada rojão, que sai do chão bem embaixo de onde estoura
  const CLIMB_TIME = 0.6;
  const arraialGirandola = {
    create: ({ x, on, wakes = Infinity, waits = null, shots }, ground) => ({
      x, width: 40, height: standHeight(ground, { x, on }), wakes, waits, clock: -1, flares: [],
      shots: shots.map(([delay, across, up, tone, size = 60, shape = 'bola']) => ({
        delay, across, up, tone, size, shape, bold: true, from: floorAt(ground, x + across),
      })),
    }),
    step: (item, { hero, signals }, dt) => {
      if (item.clock < 0) return (item.waits ? heard(item, signals) : hero.x > item.wakes) ? { ...item, clock: 0 } : item;
      const clock = item.clock + dt, last = item.shots.at(-1).delay;
      if (clock > last + CLIMB_TIME + BURST_TIME) return { item: null, events: [] };
      const flares = item.shots.map(({ delay, across, up, ...look }) => ({
        x: item.x + across, y: item.height + up, age: clock - delay - CLIMB_TIME, ...look,
      })).filter(({ age }) => age > -CLIMB_TIME && age < BURST_TIME);
      const next = { ...item, clock, flares }, lit = flares.find(({ age }) => age >= 0 && age < dt);
      return lit ? { item: next, events: [boomAt(lit.x, lit.y, 0.4, 1.3)] } : next;
    },
    draw: (frame, item, stage) => {
      const { lens, time } = stage, late = lateness(stage);
      for (const { x, y, age, tone, from } of item.flares) {
        const share = 1 + (age + late) / CLIMB_TIME, foot = lens.row(from);
        if (share < 1) drawClimb(frame, lens.column(x), foot, foot - lens.row(y), share, tone, time);
      }
    },
  };

  // --- O depósito vai pelos ares ------------------------------------------------------------------------------------------
  // Com o aviso "waits", as caixas que sobraram disparam todas: cada rojão sai do telhado, passa em arco por cima do tatu e estoura no céu
  // adiante dele, sempre à vista. "shots": [atraso, quanto à frente do tatu, altura, cor, tamanho, desenho]
  const FLIGHT = 0.75, BLAST = 2.6; // segundos de voo de cada rojão, e da fumaça e das faíscas que saem do depósito
  const arraialSalva = {
    create: ({ x, y, waits, shots }) => ({
      x: x - 20, width: 40, height: y, waits, clock: -1, flares: [],
      shots: shots.map(([delay, ahead, high, tone, size = 70, shape = 'bola']) => ({
        delay, ahead, high, look: { tone, size, shape, bold: true }, goal: null,
      })),
    }),
    step: (item, { hero, signals }, dt) => {
      if (item.clock < 0) {
        const blast = { type: 'impact', at: { x: centerX(item), y: item.height } };
        return heard(item, signals) ? { item: { ...item, clock: 0 }, events: [blast] } : item;
      }
      const clock = item.clock + dt;
      if (clock > item.shots.at(-1).delay + FLIGHT + BURST_TIME) return { item: null, events: [] };
      const aim = ({ ahead, high }) => [hero.x + hero.vx * FLIGHT + ahead, high]; // onde ele vai estar; depois não muda mais de rumo
      const shots = item.shots.map((shot) => (shot.goal || clock < shot.delay ? shot : { ...shot, goal: aim(shot) }));
      const flares = shots.filter(({ goal, delay }) => goal && clock < delay + FLIGHT + BURST_TIME)
        .map(({ goal: [x, y], delay, look }) => ({ x, y, age: clock - delay - FLIGHT, ...look }));
      const next = { ...item, clock, shots, flares }, lit = flares.find(({ age }) => age >= 0 && age < dt);
      return lit ? { item: next, events: [boomAt(lit.x, lit.y, 0.4, 1.2 + lit.tone * 0.12)] } : next;
    },
    draw: (frame, item, stage) => {
      const { lens, time } = stage, clock = item.clock + lateness(stage), from = [centerX(item), item.height];
      if (item.clock < 0) return;
      const left = lens.column(from[0]), top = lens.row(from[1]);
      if (clock < BLAST) drawBlast(frame, stage, left, top, clock);
      for (const { goal, delay, look: { tone } } of item.shots) {
        const share = (clock - delay) / FLIGHT;
        if (goal && share < 1) drawFlight(frame, [left, top], [lens.column(goal[0]), lens.row(goal[1])], share, SPARKS[tone], time);
      }
    },
    front: true,
  };
  // Rojão em arco de um ponto a outro da tela, com o rastro que vai ficando fino
  const drawFlight = (frame, [x, y], [toX, toY], share, { main, dim }, time) => {
    const along = (t) => [lerp(x, toX, t), lerp(y, toY, t) - sin(t * PI) * 46];
    for (let k = 0; k < 60; k++) {
      const t = share - k * 0.006; if (t < 0) break;
      const [column, row] = along(t), sway = sin(k * 0.7 + time * 34) * k * 0.05, thick = k < 5 ? 3 : k < 24 ? 2 : 1;
      if (k > 30 && k % 2) continue;
      frame.rect(round(column), round(row + sway), thick, thick, k < 5 ? COLOR.white : k < 16 ? COLOR.fireLight : k < 40 ? main : dim);
    }
  };
  // A caixa que estoura: o clarão, as faíscas que saltam para todo lado e os rolos de fumaça que sobem
  const drawBlast = (frame, stage, x, y, clock) => {
    const fade = 1 - clock / BLAST;
    castLight(frame, stage, x, y, 260, TINT.fire, fade * 0.9);
    for (let n = 0; n < 12; n++) {
      const age = clock * 0.7 - n * 0.06; if (age < 0) continue;
      const puff = smokeOf(round(10 + age * 16 - n * 0.4)), drift = (rnd(n, 71) - 0.4) * 120 * age;
      frame.blit(puff, round(x + drift - puff.width / 2), round(y - 20 - age * (60 + rnd(n, 72) * 50) - puff.height / 2));
    }
    for (let n = 0; n < 90; n++) {
      const life = 0.7 + rnd(n, 73) * 1.6; if (clock > life) continue;
      const angle = -PI * (0.08 + rnd(n, 74) * 0.84), push = 90 + rnd(n, 75) * 230, { main } = SPARKS[n % 4];
      const far = (1 - Math.exp(-clock * 2.2)) * push, drop = clock * clock * 60;
      const column = round(x + cos(angle) * far), row = round(y + sin(angle) * far + drop);
      frame.rect(column, row, clock < life * 0.4 ? 3 : 2, clock < life * 0.4 ? 3 : 1, clock < life * 0.3 ? COLOR.fireCore : main);
    }
  };

  // --- O balãozinho que não caiu ---------------------------------------------------------------------------------------
  // Preso num galho, murcho e apagado. A faísca do foguete vizinho (o aviso "waits") acende a bucha; aí a cestinha leva para o alto quem
  // entrar nela
  const SMALL_LIT = lazy(drawing(58, 68, paintBalloon([BLUE, CREAM, RED])));
  const SMALL_DARK = lazy(drawing(50, 62, paintBalloon([BLUE, CREAM, RED], 0)));
  const arraialBalaozinho = {
    create: ({ x, y, to, waits, speed = 110, width = 40 }) => ({
      x: x - width / 2, width, height: y, home: y, to, waits, speed, along: 0, idle: 0, aboard: 0, glow: 0,
    }),
    solid: ({ x, width, height }) => ({ x, width, top: height, through: true }),
    boxes: ({ x, width, height }) => [{ x, y: -height - 14, width, height: 16 }],
    step: (item, { hero, signals }, dt) => {
      const isLoaded = isStandingOn(hero, item), idle = isLoaded ? 0 : item.idle + dt, aboard = isLoaded ? item.aboard + dt : 0;
      if (signals[item.waits] === undefined) return { ...item, idle, aboard };
      const glow = min(1, item.glow + dt * 2.2), goal = isLoaded && glow > 0.5 ? 1 : idle > 2 ? 0 : item.along;
      const along = approach(item.along, goal, (item.speed / (item.to - item.home)) * dt);
      return { ...item, idle, aboard, glow, along, height: lerp(item.home, item.to, along) };
    },
    // a borda da cestinha segura quem cai dentro dela com embalo
    touch: (hero, item) => (hero.grounded && item.aboard > 0 && item.aboard < 0.4 ? { hero: { ...hero, vx: hero.vx * 0.84 } } : {}),
    draw: (frame, item, { lens, time }) => {
      const middle = lens.column(centerX(item)), floorRow = lens.row(item.height), isLit = item.glow > 0.3;
      const picture = isLit ? SMALL_LIT() : SMALL_DARK(), sway = isLit ? sin(time * 1.3) * 2 : 0, mouth = floorRow - 44;
      frame.blitSheared(picture, middle - picture.width / 2 + sway, mouth - picture.height + (isLit ? 0 : 7), isLit ? 0 : 0.22);
      for (const side of [-1, 1]) for (let k = 0; k < 36; k++) { // cordas da cestinha
        const x = middle + side * lerp(9, item.width / 2 - 2, k / 36) + sway * (1 - k / 36);
        frame.set(round(x), mouth + k, k % 4 < 2 ? COLOR.extra2 : COLOR.logDark);
      }
      if (isLit) drawBlaze(frame, middle - 5 + round(sway), 11, 13, time * 1.2, () => mouth + 1);
      for (let i = 0; i < item.width; i++) { // a cestinha, de palha trançada: o tatu fica dentro dela
        const end = min(i, item.width - 1 - i), rise = end < 2 ? 9 : 0;
        for (let k = -rise; k < 7; k++) {
          const isRim = end === 0 || k === 6 || (rise && k === -rise);
          frame.set(middle - item.width / 2 + i, floorRow + k, isRim ? COLOR.ink : (i + k * 2) % 6 < 3 ? COLOR.fieldLight : COLOR.field);
        }
      }
    },
  };

  return { gadgets: { arraialBalaoGrande, arraialPaiol, arraialPavio, arraialGirandola, arraialSalva, arraialBalaozinho } };
})();
