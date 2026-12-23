/* =====================================================================================================
   BIOMA DA MINA, SEGUNDA PARTE: os trilhos, os vagonetes, as escoras e os lampiões
   A tabela "gadgets" é registrada pela ficha da fase, que vem depois do motor das engenhocas
   ===================================================================================================== */

const ENGENHOCAS_MINA = (() => {
  const { abs, atan, cos, floor, hypot, max, min, PI, round, sin } = Math;
  const lazy = (make) => { let made; return () => (made ??= make()); }; // desenho feito só na primeira vez em que aparece

  // --- Luz de lampião ----------------------------------------------------------------------------------------
  // Em volta de um lampião a rocha e a parede trocam as cores frias pelas quentes: em cada tabela, a cor à luz dele, longe e perto
  const warmth = (pairs) => Uint8Array.from({ length: 256 }, (_, color) => COLOR[pairs[COLOR_NAMES[color - 1]]] ?? color);
  const GLEAMS = lazy(() => [null, warmth({
    soilLight: 'extra10', soil: 'extra11', soilDark: 'extra12', soilDeep: 'field', burrow: 'fieldDark',
    extra13: 'extra12', extra14: 'field', extra15: 'field', extra16: 'fieldDark',
  }), warmth({
    soilLight: 'extra9', soil: 'extra10', soilDark: 'extra11', soilDeep: 'extra12', burrow: 'field',
    extra13: 'extra11', extra14: 'extra12', extra15: 'field', extra16: 'fieldDark',
    extra10: 'extra9', extra11: 'extra10', extra12: 'extra11', field: 'extra12', fieldDark: 'field',
  })]);
  const halos = new Map(); // de cada raio, que tabela vale em cada ponto: 0 nenhuma, 1 a de longe, 2 a de perto
  const haloOf = (radius) => {
    if (!halos.has(radius)) halos.set(radius, Uint8Array.from({ length: radius * radius * 4 }, (_, i) => {
      const x = i % (radius * 2), y = floor(i / (radius * 2)), far = hypot(x - radius + 0.5, y - radius + 0.5) / radius;
      return clamp(floor((1 - far) * 2.7 + (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16), 0, 2);
    }));
    return halos.get(radius);
  };
  // Acende em volta de (x, y) na tela
  const gleam = (frame, x, y, reach) => {
    const radius = max(4, round(reach / 4) * 4), size = radius * 2, cells = haloOf(radius), tables = GLEAMS(),
      { pixels, width, height } = frame;
    const left = round(x) - radius, top = round(y) - radius, start = max(0, -left), end = min(size, width - left);
    for (let row = max(0, -top); row < min(size, height - top); row++) {
      for (let from = row * size + start, stop = row * size + end, at = (top + row) * width + left + start; from < stop; from++, at++) {
        if (cells[from]) pixels[at] = tables[cells[from]][pixels[at]];
      }
    }
    shine(frame, x, y, reach * 1.2);
  };

  // --- Madeira ---------------------------------------------------------------------------------------------------
  const WOOD = [COLOR.logLight, COLOR.log, COLOR.logDark], FAR_WOOD = [COLOR.buritiTrunkLight, COLOR.buritiTrunk, COLOR.buritiTrunkDark];
  // Poste de "top" a "foot", com a luz à direita e nós na madeira
  const post = (frame, left, top, foot, wide, [light, middle, dark] = WOOD) => {
    const { pixels, width, height } = frame, start = max(0, -left), stop = min(wide, width - left), last = min(height, foot);
    const tones = Array.from(
      { length: wide }, (_, i) => (i < 1 + (wide > 5) ? dark : i > wide - 1 - (wide > 3) - (wide > 7) ? light : middle)
    );
    for (let y = max(0, top); y < last; y++) for (let i = start, at = y * width + left + start; i < stop; i++, at++) pixels[at] = tones[i];
    if (wide > 5) for (let k = 9 + (wrap(left, 7) * 3); k < foot - top - 6; k += 31) {
      frame.rect(left + 3, top + k, 2, 4, dark); frame.set(left + 4, top + k + 4, light);
    }
  };
  // Viga deitada, com o veio da madeira
  const plank = (frame, left, top, long, thick, [light, middle, dark] = WOOD) => {
    frame.rect(left, top, long, thick, middle);
    frame.rect(left, top, long, 1 + (thick > 6), light);
    frame.rect(left, top + thick - 1 - (thick > 6), long, 1 + (thick > 6), dark);
    for (let i = 5; i < long - 8; i += 23) frame.rect(left + i, top + (thick >> 1), 7, 1, dark);
  };
  // Risco inclinado, de "thick" px de altura: mão-francesa e contraventamento
  const strut = (frame, fromX, fromY, toX, toY, thick, [light, middle, dark] = WOOD) => {
    const steps = max(1, abs(toX - fromX));
    for (let i = 0; i <= steps; i++) {
      const x = round(lerp(fromX, toX, i / steps)), y = round(lerp(fromY, toY, i / steps));
      for (let k = 0; k < thick; k++) frame.set(x, y + k, k < 1 ? light : k < thick - 1 ? middle : dark);
    }
  };

  // --- Trilhos --------------------------------------------------------------------------------------------
  // Um trilho é a altura dele em cada coluna, de "from" a "to". Nas falhas ("gaps", cada uma [de, até]) a linha é o voo do
  // vagonete por cima do vão, como se ele o cruzasse a FLIGHT px/s
  const FLIGHT = 470;
  const layTrack = (points, { gaps = [] } = {}) => {
    const from = points[0][0], to = points.at(-1)[0], line = (x) => heightOn(points, x);
    const heights = Float32Array.from({ length: to - from + 1 }, (_, i) => {
      const x = from + i, gap = gaps.find(([start, end]) => x > start && x < end);
      if (!gap) return line(x);
      const [start, end] = gap, t = (x - start) / (end - start), arc = (CONFIG.jump.gravity * ((end - start) / FLIGHT) ** 2) / 8;
      return lerp(line(start), line(end), t) + arc * 4 * t * (1 - t);
    });
    return { from, to, gaps, heights };
  };
  const railAt = ({ from, heights }, x) => {
    const at = clamp(x - from, 0, heights.length - 1), left = floor(at);
    return lerp(heights[left], heights[min(left + 1, heights.length - 1)], at - left);
  };
  const isBroken = ({ gaps }, x) => gaps.some(([start, end]) => x > start && x < end);

  // --- O que anda nos trilhos -----------------------------------------------------------------------------------
  // Quem segura o tatu lá dentro é o "touch", que o recoloca no lugar a cada passo: assim nenhuma ladeira o arranca, e ↓ o abaixa em vez
  // de o derrubar. No pulo ele leva a velocidade do vagonete, que segue embaixo dele: caindo, cai dentro. Virar para trás o solta
  const AXLE = 13, WIDE = 50; // meia distância entre as rodas e largura
  const STUNNED = 190; // px/s com o tatu tonto lá dentro
  const FAR_OFF = 540; // sem ninguém, e a esta distância do tatu, outro vagonete toma o lugar dele no começo da linha

  // O vagonete apoiado no trilho em "s": altura entre as rodas, ladeira e para onde aponta o alto dele
  const settle = (item, s) => {
    const back = railAt(item.track, s - AXLE), front = railAt(item.track, s + AXLE), slope = (front - back) / (AXLE * 2),
      long = Exact.hypot(1, slope);
    return { ...item, s, x: s - WIDE / 2, height: (back + front) / 2, slope, up: [-slope / long, 1 / long] };
  };
  // Onde ficam os pés de quem está dentro. O balde pende do cabo, sempre a prumo
  const seatOf = ({ s, height, slope, up: [aside, above], hangs }) => (
    hangs ? { x: s, y: height - hangs } : { x: s + aside * 14, y: height + 8 * above + slope * 6 * aside }
  );
  const isFlying = ({ track, s }) => isBroken(track, s);
  // Quanto ele anda para o lado, por segundo, numa ladeira "grade". No voo por cima de uma falha a ladeira não conta
  const paceOf = (item, v, grade) => item.toward * (isFlying(item) ? max(v, FLIGHT - 20) : v / Exact.hypot(1, grade));

  const poseIn = (item) => {
    const climb = item.slope * item.toward;
    if (item.v < 150) return 'idle1';
    return climb < -0.24 || isFlying(item) ? 'joy2' : climb > 0.24 ? 'skid' : 'fall';
  };
  // A força do pulo se soma ao movimento do vagonete, para o salto ter sempre o mesmo tamanho visto de lá de dentro
  const leapOf = ({ slope, pace }, { jump }) => CONFIG.jump.speed * jump + pace * slope * 0.85;
  // Uma rampa íngreme que acaba no ar arremessa o tatu, tenha ele pulado ou não: "flung" é o tempo que ainda há para isso
  const STEEP = 0.66, THROW = 980; // px/s para cima
  const flungBy = (hero, item, { jump }) => ({ ...hero, vx: item.pace, vy: max(hero.vy, THROW * jump), leapFrom: -Infinity });
  const seated = (hero, item) => {
    const { x, y } = seatOf(item);
    return {
      ...hero, ...freed, x, y, vx: 0, vy: item.pace * item.slope, grounded: true, coyote: CONFIG.jump.coyote, drop: 0, lock: 0, stride: 0,
      facing: item.toward, rolling: hero.stumble <= 0 && isCurled(hero), rollTime: hero.rollTime, leapFrom: -Infinity,
      rollHold: hero.drop > 0.19 ? CONFIG.roll.shortest : hero.rollHold, ride: { pose: poseIn(item), toward: item.toward, on: item.id },
    };
  };
  // No ar, logo acima do vagonete: anda junto com ele. Se há rocha no caminho, ela o abaixa em vez de o parar
  const carried = (hero, item, ground) => {
    const seat = seatOf(item), x = lerp(hero.x, seat.x, 0.4), tall = isCurled(hero) ? BODY.curled : BODY.tall;
    const isBlocked = [x - BODY.half, x + BODY.half].some((at) => wallAt(ground, at, hero.y + 2, hero.y + tall));
    const roof = isBlocked ? min(...[x - BODY.half, x, x + BODY.half].map((at) => roofAt(ground, at, seat.y + 12))) - tall - 1 : Infinity;
    return {
      ...hero, x, y: max(seat.y, min(hero.y, roof)), vx: item.pace, vy: hero.y > roof ? min(hero.vy, 0) : hero.vy,
      ride: { pose: hero.vy > 30 ? 'jump' : 'fall', toward: item.toward, on: item.id },
    };
  };

  // Anda até "s": passa pelas emendas do trilho, pousa depois das falhas e, no fim da linha, para no batente
  const advance = (item, s, v, dt) => {
    const { toward, end } = item, moved = settle({ ...item, v, pace: (s - item.s) / dt, state: 'go', clock: item.clock + dt }, s);
    const isLaunched = !isFlying(item) && isFlying(moved) && moved.slope * toward > STEEP;
    const next = {
      ...moved, spark: max(0, item.spark - dt), flung: isLaunched ? 0.1 : max(0, item.flung - dt), roll: item.roll + v * dt * toward,
      hum: { name: 'roll', level: (v / 520) ** 1.5 },
    };
    if ((s - end) * toward >= 0) {
      const events = [{ type: 'crash', at: { x: end, y: next.height + 12 }, skin: 'minaMadeira' }];
      return { item: { ...settle(next, end), state: 'end', v: 0, pace: 0, clock: 0, spark: 0.3, hum: { name: 'roll', level: 0 } }, events };
    }
    if (isFlying(item) && !isFlying(next)) return { item: { ...next, spark: 0.35 }, events: item.rides ? [{ type: 'thud' }] : [] };
    const isJoint = !item.hangs && !isFlying(next) && floor(next.roll / 56) !== floor(item.roll / 56);
    return isJoint
      ? { item: next, events: [{ type: 'signal', id: 'mina-junta', sound: { name: 'step', form: 'pedra', at: { x: s, y: next.height } } }] }
      : next;
  };
  const itemIn = (step) => (step.events ? step.item : step);
  // Quem pula por cima de um vagonete parado e segue a pé pelo trilho o solta: ele desce atrás e o recolhe
  const isPassedBy = ({ track, s, toward, shuttle, hangs }, hero) => {
    const ahead = (hero.x - s) * toward;
    return !shuttle && !hangs && hero.grounded && ahead > 24 && ahead < 240 && abs(hero.y - railAt(track, hero.x)) < 14;
  };

  // "x" é onde ele espera; "depot", de onde vem o próximo; "end", onde a linha acaba; "throws", a velocidade com que o tatu sai no batente.
  // "limits" são a menor e a maior velocidade. Com "twin", ele anda ao lado do vagonete desse "id", os dois sempre no mesmo x. Com
  // "shuttle", ele não volta sozinho: quem entra de novo no fim da linha é levado de volta, e sai com a velocidade de "returns"
  const minaVagonete = {
    front: true,
    create: ({
      x, track, id = `linha-${x}`, twin = null, depot = x, end = track.to - AXLE, toward = 1, cruise = 420, limits = [330, 520],
      throws = [300, 330],
      returns = throws, shuttle = false, hangs = 0, skin = 'minaVagonete',
    }) => settle({
      id, twin, track, home: x, depot, end, toward, cruise, limits, throws, returns, shuttle, hangs, skin, width: WIDE,
      v: 0, pace: 0, state: 'idle', rides: false, mine: false, clock: 0, spark: 0, flung: 0, roll: 0, hum: { name: 'roll', level: 0 },
    }, x),
    boxes: ({ x, height }) => [{ x: x - 12, y: -height - 340, width: WIDE + 24, height: 420 }],
    step: (item, world, dt) => {
      const { hero, items } = world, { state, toward } = item, lead = item.twin && items.find(({ id }) => id === item.twin);
      if (lead) {
        if (lead.state === 'idle' || lead.state === 'back')
          return { ...settle(item, itemIn(minaVagonete.step(lead, world, dt)).s), state: lead.state, v: 0, pace: 0, mine: false };
        if (state === 'end') return { ...item, clock: item.clock + dt, spark: max(0, item.spark - dt) };
        const { s, v } = itemIn(minaVagonete.step(lead, world, dt)); // é o que o outro vai fazer neste mesmo passo
        return advance(item, s, v, dt);
      }
      const twins = items.filter(({ twin }) => twin && twin === item.id), isAlone = !item.rides && !twins.some(({ rides }) => rides);
      if (state === 'idle') {
        return isAlone && ![item, ...twins].some((car) => isPassedBy(car, hero)) ? item : { ...item, state: 'go', v: 200, clock: 0 };
      }
      if (state === 'back') {
        const s = approach(item.s, item.home, 150 * dt), isHome = s === item.home;
        return {
          ...settle(item, s), roll: item.roll + 150 * dt * toward, state: isHome ? 'idle' : 'back',
          hum: { name: 'roll', level: isHome ? 0 : 0.2 }
        };
      }
      if (isAlone && !item.shuttle && abs(hero.x - item.s) > FAR_OFF)
        return { ...settle(item, item.depot), state: 'back', mine: false, v: 0, pace: 0, clock: 0, hum: { name: 'roll', level: 0 } };
      if (state === 'end') return { ...item, clock: item.clock + dt, spark: max(0, item.spark - dt) };
      const grade = twins.reduce((sum, { slope }) => sum + slope, item.slope) / (twins.length + 1); // a dois, vale a ladeira do meio
      const isStunned = !isAlone && hero.stumble > 0,
        goal = isStunned ? STUNNED : clamp(item.cruise - grade * toward * 190, ...item.limits);
      const v = approach(item.v, goal, (isStunned ? 1700 : item.v < goal ? 480 : 170) * dt);
      return advance(item, item.s + paceOf(item, v, grade) * dt, v, dt);
    },
    touch: (hero, item, { ground, abilities }) => {
      const seat = seatOf(item);
      if (item.rides) {
        if (item.state === 'end') { // o batente o arremessa. Se o par dele segue viagem, é lá dentro que ele cai
          const [vx, vy] = item.throws, ride = item.twin ? { pose: 'jump', toward: item.toward, on: item.twin } : null;
          return {
            hero: { ...hero, ...freed, x: seat.x, y: seat.y + 4, vx: vx * item.toward, vy, stumble: 0, leapFrom: -Infinity, ride },
            item: { ...item, rides: false, mine: false }
          };
        }
        if (item.flung > 0) return { hero: flungBy(hero, item, abilities), item: { ...item, rides: false, mine: true, flung: 0 } };
        if (!Number.isFinite(hero.leapFrom)) return { hero: seated(hero, item) };
        return { hero: { ...hero, vx: item.pace, vy: leapOf(item, abilities) }, item: { ...item, rides: false, mine: true } };
      }
      const isElsewhere = hero.grounded && hero.ride && hero.ride.on !== item.id,
        mine = item.mine || (!hero.grounded && hero.ride?.on === item.id);
      const isIn = !isElsewhere && (item.state !== 'end' || (item.shuttle && item.clock > 0.5)) && (mine || hero.stumble <= 0) && !hero.wet
        && abs(hero.x - seat.x) < 17 && (hero.grounded || hero.vy <= 0) && hero.y < seat.y + (item.hangs ? 20 : 7) && hero.y > seat.y - 15;
      if (isIn) {
        const turned = item.state === 'end'
          ? { toward: -item.toward, end: item.home, home: item.end, throws: item.returns, returns: item.throws } : {};
        const boarded = { ...item, ...turned, rides: true, mine: true, state: 'go', clock: 0, v: max(item.v, 120) };
        return {
          hero: seated(hero, boarded), item: boarded,
          events: [{ type: 'signal', id: 'mina-embarque', sound: { name: 'land', form: 'madeira' } }]
        };
      }
      if (!mine) return {};
      const isGone = hero.grounded || hero.climbing || hero.vine || hero.wet || hero.facing !== item.toward || item.state !== 'go';
      const isFlung = item.flung > 0 && hero.y < seat.y + 60;
      if (!isGone)
        return {
          hero: carried(isFlung ? flungBy(hero, item, abilities) : hero, item, ground),
          item: { ...item, mine, flung: isFlung ? 0 : item.flung }
        };
      return { hero: hero.ride?.on === item.id ? { ...hero, ride: null } : hero, item: { ...item, mine: false } };
    },
    draw: (frame, item, stage) => CARS[item.skin](frame, item, stage),
  };

  // --- Desenho do vagonete ---------------------------------------------------------------------------------------
  // Um por inclinação: a caçamba é pintada já girada, para nunca borrar. "u" anda ao longo do trilho e "w" sobe dele
  const TILT = 6, TILTS = 8;
  const inked = (raster) => {
    const outlined = new Raster(raster.width, raster.height);
    for (let y = 0; y < raster.height; y++) for (let x = 0; x < raster.width; x++) {
      const own = raster.get(x, y);
      if (own) outlined.set(x, y, own);
      else if (CROSS.some(([dx, dy]) => raster.get(x + dx, y + dy))) outlined.set(x, y, COLOR.ink);
    }
    return outlined;
  };
  // Caçamba de ferro pintada, que se abre para cima: chassi de madeira, faixa clara, rebites e a borda gasta. "lamp", o lampião da frente
  const tubTone = ([light, middle, dark, band, rim], { lamp, torn }) => (u, w) => {
    const half = 16.5 + (w - 7) * 0.34, side = abs(u);
    if (lamp && u > half - 5 && w >= 26 && w < 34 && u < half + 3)
      return w > 31 || w < 27 ? COLOR.rockDark : u > half + 1 || u < half - 3 ? COLOR.rockDark : COLOR.glowCore;
    if (w < 3 || w > 25 || side > half) return 0;
    if (w < 6) return side < 17 ? (w < 4 ? COLOR.logDark : COLOR.log) : 0;
    if (w < 7) return COLOR.rockDark;
    if (torn && grain(round(u) >> 2, round(w) >> 2) > 0.86) return w < 12 ? COLOR.burrow : dark;
    if (w > 22.6) return u > -4 ? rim : COLOR.rock;
    if (side > half - 2.4) return u > 0 ? light : dark;
    if (abs(side - 8) < 0.9) return round(w) % 5 === 0 ? rim : dark;
    if (w > 13 && w < 18) return band;
    return w > 20.4 || (u > 9 && w > 9) ? light : w < 9.5 || u < -10 ? dark : middle;
  };
  const paintCart = (tone, flip, turn) => {
    const angle = (turn * TILT * PI) / 180, raster = new Raster(76, 72), c = cos(angle), s = sin(angle);
    for (let y = 0; y < 72; y++) for (let x = 0; x < 76; x++) {
      const dx = x - 38 + 0.5, dy = 58 - y - 0.5;
      raster.set(x, y, tone(flip * (dx * c + dy * s), dy * c - dx * s));
    }
    return inked(raster);
  };
  // Cada inclinação só é pintada quando aparece: todas de uma vez travariam a corrida
  const cartOf = (tone, flip) => {
    const painted = new Map();
    return (turn) => painted.get(turn) ?? painted.set(turn, paintCart(tone, flip, turn)).get(turn);
  };
  const RED = [COLOR.buritiFruitLight, COLOR.buritiFruit, COLOR.buritiFruitDark, COLOR.moundLight, COLOR.rockLight];
  const RUST = [COLOR.extra11, COLOR.nestDark, COLOR.moundDark, COLOR.extra12, COLOR.rock];
  const ART = {
    minaVagonete: { 1: cartOf(tubTone(RED, { lamp: true }), 1), '-1': cartOf(tubTone(RED, { lamp: true }), -1) },
    minaVelho: { 1: cartOf(tubTone(RUST, { torn: true }), 1), '-1': cartOf(tubTone(RUST, { torn: true }), -1) },
  };
  const WHEELS = lazy(() => [0, 1, 2, 3].map((turn) => {
    const raster = new Raster(13, 13), angle = (turn * PI) / 8;
    for (let y = 0; y < 13; y++) for (let x = 0; x < 13; x++) {
      const dx = x - 6, dy = y - 6, far = hypot(dx, dy);
      if (far > 5.4) continue;
      const spoke = abs(dx * sin(angle) - dy * cos(angle)) < 0.8 || abs(dx * cos(angle) + dy * sin(angle)) < 0.8;
      raster.set(
        x, y, far > 4.2 ? (dx - dy > 3 ? COLOR.rockLight : COLOR.rock) : far < 1.5 ? COLOR.rockLight : spoke ? COLOR.rock : COLOR.ink
      );
    }
    return inked(raster);
  }));

  const drawTub = (frame, item, { lens, time }) => {
    const turn = clamp(round((atan(item.slope) * 180) / PI / TILT), -TILTS, TILTS), art = ART[item.skin][item.toward](turn);
    const column = lens.column(item.s), row = lens.row(item.height),
      shake = item.v > 200 && !isFlying(item) ? round(sin(time * 61) * 0.6) : 0;
    if (item.skin === 'minaVagonete') gleam(frame, column + item.toward * 40, row - 18, 78);
    const long = hypot(1, item.slope), spin = floor(item.roll / 5) & 3;
    frame.blit(art, column - art.width / 2, row - art.height + 14 + shake);
    for (const side of [-1, 1]) {
      const x = column + round((side * AXLE) / long - (item.slope / long) * 5),
        y = row - round((side * AXLE * item.slope) / long + 5 / long);
      frame.blit(WHEELS()[spin], x - 6, y - 6);
    }
    if (item.spark > 0) for (let i = 0; i < 9; i++) {
      const t = 0.35 - item.spark, side = i & 1 ? 1 : -1, far = (20 + i * 9) * t * 3;
      frame.rect(
        column + side * AXLE - item.toward * round(far), row - round(far * (0.5 + (i % 3) * 0.3) - 420 * t * t), 2, 1,
        i % 3 ? COLOR.fireLight : COLOR.fireCore
      );
    }
  };
  // Balde de aduelas com aros de ferro, pendurado por duas correntes numa roldana que corre no cabo
  const BUCKET = lazy(() => {
    const raster = new Raster(48, 30);
    for (let y = 2; y < 28; y++) for (let x = 0; x < 48; x++) {
      const w = 27 - y, half = 15.5 + w * 0.2, u = x - 23.5;
      if (abs(u) > half) continue;
      const hoop = u > 5 ? COLOR.rockLight : u < -9 ? COLOR.rockDark : COLOR.rock;
      const stave = wrap(x, 7) < 1 || u < -10 ? COLOR.logDark : u > 9 ? COLOR.logLight : COLOR.log;
      raster.set(x, y, w > 21 || (w > 5 && w < 9) ? hoop : stave);
    }
    return inked(raster);
  });
  const chain = (frame, fromX, fromY, toX, toY) => {
    const steps = max(abs(toX - fromX), abs(toY - fromY), 1);
    for (let i = 0; i <= steps; i++) {
      const x = round(lerp(fromX, toX, i / steps)), y = round(lerp(fromY, toY, i / steps)), link = i % 5;
      if (link < 3) { frame.set(x - 1, y, COLOR.leafDark); frame.set(x + 1, y, COLOR.leafLight); } else frame.set(x, y, COLOR.leaf);
    }
  };
  const drawBucket = (frame, item, { lens }) => {
    const column = lens.column(item.s), row = lens.row(item.height), foot = lens.row(item.height - item.hangs),
      spin = floor(item.roll / 5) & 3;
    gleam(frame, column, foot - 30, 64);
    for (const side of [-1, 1]) chain(frame, column + side * 2, row + 4, column + side * 19, foot - 19);
    frame.blit(WHEELS()[spin], column - 6, row - 10);
    frame.blit(BUCKET(), column - 24, foot - 23);
  };
  const CARS = { minaVagonete: drawTub, minaVelho: drawTub, minaBalde: drawBucket };

  // --- O trilho, desenhado -----------------------------------------------------------------------------------------
  // Dormentes e trilho. Com "legs", os cavaletes que o seguram até o chão: um poste a cada BAY px, com mãos-francesas no alto e travessas
  // de STOREY em STOREY px. O que está longe do trilho se apaga, para não disputar com quem anda lá embaixo. "far" é o trilho de trás
  const BAY = 88, STOREY = 96;
  // Onde ficam os postes, um a cada "BAY" px, do trilho ao chão. Com o chão a menos de 34 px o trilho se apoia nele, sem poste
  const baysOf = ({ x, to, track, far }, ground) => {
    const bare = { ...ground, solids: NOTHING }, first = Math.ceil((x + 8) / BAY), count = max(0, floor((to - 8) / BAY) - first + 1);
    return Array.from({ length: count }, (_, i) => (first + i) * BAY + (far ? BAY / 2 : 0)).filter((at) => at < to).map((at) => {
      const rail = railAt(track, at);
      return { at, rail, foot: floorAt(bare, at, rail - 6, false), isBroken: isBroken(track, at) || isBroken(track, at + BAY / 2) };
    });
  };
  const drawTrestle = (frame, { track, far, bays }, { lens }) => {
    const wide = far ? 4 : 6, tons = far ? FAR_WOOD : WOOD;
    bays.forEach(({ at, rail, foot, isBroken: isLoose }, i) => {
      if (at < lens.left - BAY || at > lens.left + frame.width + BAY || isBroken(track, at)) return;
      const next = bays[i + 1], column = lens.column(at), top = lens.row(rail) + 5, bottom = lens.row(foot), depth = rail - foot;
      if (next && !far && !isLoose && !isBroken(track, next.at) && depth > 70 && next.rail - next.foot > 70) {
        const under = lens.row(min(rail, next.rail) - 46), slant = lens.row(next.rail) + 8;
        plank(frame, column, under, BAY, 4, FAR_WOOD);
        for (let level = floor((min(rail, next.rail) - 90) / STOREY) * STOREY; level > max(foot, next.foot) + 30; level -= STOREY) {
          plank(frame, column, lens.row(level), BAY, 3, FAR_WOOD);
        }
        const [from, to] = (at / BAY) % 2 ? [under, slant] : [top + 4, under];
        strut(frame, column + 3, from, column + BAY, to, 3, FAR_WOOD);
      }
      if (depth < 34) return;
      post(frame, column - 3, top + 40, bottom + 2, wide, FAR_WOOD);
      post(frame, column - 3, top, min(bottom + 2, top + 40), wide, tons);
      if (depth > 60) for (const side of [-1, 1])
        strut(frame, column, top + 22, column + side * 20, lens.row(railAt(track, at + side * 20)) + 5, 3, tons);
      frame.rect(column - 5, bottom, 10, 3, far ? COLOR.buritiTrunkDark : COLOR.logDark);
    });
  };
  const minaTrilho = {
    create: ({ track, x = track.from, to = track.to, legs = false, far = false, cable = false }, ground) => (
      { x, width: to - x, height: 0, track, legs, far, cable, bays: legs ? baysOf({ x, to, track, far }, ground) : [] }
    ),
    draw: (frame, item, stage) => {
      const { x, width, track, legs, far, cable } = item, { lens } = stage, first = max(0, lens.column(x)),
        last = min(frame.width, lens.column(x + width));
      const [light, middle, dark] = far ? FAR_WOOD : WOOD;
      if (legs) drawTrestle(frame, item, stage);
      if (cable) { // o poste que segura o começo do cabo, com o braço dele
        const pole = lens.column(x + 54), top = lens.row(railAt(track, x + 54));
        post(frame, pole - 3, top - 6, top + 52, 6);
        plank(frame, pole - 34, top - 6, 40, 4);
        strut(frame, pole - 22, top - 2, pole - 2, top + 18, 3);
      }
      for (let column = first; column < last; column++) {
        const at = column + lens.left, tie = at % 14;
        if (isBroken(track, at)) continue;
        const row = lens.row(railAt(track, at));
        if (cable) {
          frame.set(column, row, at % 5 < 3 ? COLOR.rockLight : COLOR.rock); frame.set(column, row + 1, COLOR.rockDark); continue;
        }
        if (tie < 7) {
          frame.set(column, row + 2, light);
          frame.set(column, row + 3, middle);
          frame.set(column, row + 4, tie < 1 ? dark : middle);
          frame.set(column, row + 5, dark);
        } else if (legs) { frame.set(column, row + 3, dark); frame.set(column, row + 4, dark); }
        frame.set(column, row, far ? COLOR.rock : COLOR.rockLight);
        frame.set(column, row + 1, at % 56 < 3 ? COLOR.rockLight : COLOR.rockDark);
      }
    },
  };

  // --- Portais de escora e lampiões ----------------------------------------------------------------------------------
  // Dois postes e uma travessa que seguram o teto da galeria. "on" é uma altura dentro dela
  const minaPortal = {
    create: ({ x, on, wide = 58 }, ground) => {
      const sides = [x - wide / 2, x + wide / 2], roof = min(...[...sides, x].map((at) => roofAt(ground, at, on)));
      return { x: x - wide / 2 - 4, width: wide + 8, height: roof, feet: sides.map((at) => floorAt(ground, at, on)) };
    },
    draw: (frame, { x, width, height, feet: [left, right] }, { lens }) => {
      const column = lens.column(x), top = lens.row(height) + 1;
      for (let i = 4; i < width - 8; i += 11) frame.rect(column + i, top - 5, 7, 5, COLOR.logDark); // cunhas entre a travessa e a rocha
      strut(frame, column + 6, top + 24, column + 24, top + 8, 4);
      strut(frame, column + width - 25, top + 8, column + width - 7, top + 24, 4);
      post(frame, column, top + 4, lens.row(left) + 1, 9); post(frame, column + width - 9, top + 4, lens.row(right) + 1, 9);
      plank(frame, column - 6, top, width + 12, 9);
    },
  };

  // Lampião pendurado no teto por uma corrente de "long" px. Balança com o vento de quem passa correndo
  const LANTERN = lazy(() => sprite({ k: 'ink', m: 'rock', l: 'rockLight', g: 'glow', w: 'glowCore' }, [
    '....k....', '...k.k...', '..kkkkk..', '.kmmmllk.', 'kkkkkkkkk', '.kgggggk.', '.kgwwwgk.', '.kgwwwgk.', '.kgwwwgk.', '.kgggggk.',
    'kmmmmmllk', '.kkkkkkk.',
  ]));
  // Aceso atrás de uma fachada ("behind"), só clareia depois que ela se abre
  const isLit = ({ behind }, { world }) => !behind || world.opened[behind] !== undefined;
  const minaLampiao = {
    create: ({ x, on, long = 18, radius = 108, behind }, ground) => (
      { x: x - 5, width: 10, height: roofAt(ground, x, on), long, radius, behind, sway: 0.05, age: x % 7 }
    ),
    step: (item, { hero }, dt) => {
      const pace = abs(hero.ride ? 400 : hero.vx), isNear = abs(hero.x - item.x) < 34 && abs(hero.y - item.height + 60) < 130;
      return {
        ...item, age: item.age + dt, sway: isNear && pace > 200 ? min(0.62, item.sway + dt * 5) : max(0.05, item.sway * (1 - dt * 0.7))
      };
    },
    draw: (frame, item, stage) => {
      const { x, width, height, long, radius, sway, age } = item, { lens } = stage;
      if (!isLit(item, stage)) return;
      const angle = sin(age * 3.4) * sway, top = lens.row(height), column = lens.column(x + width / 2), tipX = column + sin(angle) * long,
        tipY = top + cos(angle) * long;
      gleam(frame, tipX, tipY + 8, radius - (grain(floor(age * 9), x) > 0.82 ? 4 : 0));
      chain(frame, column, top - 2, tipX, tipY);
      frame.blit(LANTERN(), tipX - 4 + sin(angle) * 6, tipY);
    },
  };

  // --- O que pede para abaixar --------------------------------------------------------------------------------------------
  // Escora baixa atravessada no caminho: de pé no vagonete, bate a cabeça; enrolado, passa. Só pega quem vem nele: a pé, passa-se por
  // baixo, e um pulo não esbarra nela. "x" e "y" são do trilho
  const LOW = 34;
  const stripes = (frame, left, top, long, thick, shift) => {
    for (let i = 0; i < long; i++) for (let k = 0; k < thick; k++) {
      const isRed = wrap(i + k + shift, 14) < 7;
      const [light, middle, dark] = isRed ? RED : [COLOR.white, COLOR.moundLight, COLOR.mound];
      frame.set(left + i, top + k, k > thick - 3 ? dark : k < 2 ? light : middle);
    }
  };
  const minaEscora = {
    create: ({ x, y, low = LOW }, ground) => ({ x: x - 7, width: 14, height: y, low, roof: roofAt(ground, x, y + low + 16) }),
    boxes: ({ x, height, low }) => [{ x: x + 3, y: -height - low - 14, width: 8, height: 14 }],
    touch: (hero, item, { abilities }) => (hero.ride && !isCurled(hero) ? stumbleOver(hero, abilities) : {}),
    draw: (frame, { x, height, low, roof }, { lens, time }) => {
      const column = lens.column(x) + round(sin(time * 1.3 + x) * 0.8), row = lens.row(height + low),
        top = lens.row(min(roof, height + low + 330));
      for (const side of [-13, 26]) chain(frame, column + side, top - 2, column + side, row - 14);
      frame.rect(column - 22, row - 15, 58, 16, COLOR.ink); stripes(frame, column - 21, row - 14, 56, 14, 0);
    },
  };
  // Aviso de escora baixa, bem antes dela: tábua listrada, luz vermelha que pisca e um sino que toca quando o tatu passa
  const minaAviso = {
    create: ({ x, y }) => ({ x: x - 12, width: 24, height: y, rang: 0 }),
    boxes: ({ x, height, rang }) => (rang ? [] : [{ x, y: -height - 120, width: 24, height: 130 }]),
    step: (item, _, dt) => (item.rang ? { ...item, rang: max(0, item.rang - dt) } : item),
    touch: (hero, item) => (
      { item: { ...item, rang: 2.4 }, events: [{ type: 'signal', id: 'mina-sino', sound: { name: 'crystal', gain: 1.4 } }] }
    ),
    draw: (frame, { x, height, rang }, { lens, time }) => {
      const column = lens.column(x), row = lens.row(height), isLit = rang ? (rang * 9) & 1 : time % 1.1 < 0.6,
        swing = rang ? round(sin(rang * 30) * 3 * min(1, rang)) : 0;
      post(frame, column + 9, row - 62, row + 4, 5);
      frame.rect(column - 1, row - 60, 26, 13, COLOR.ink); stripes(frame, column, row - 59, 24, 11, 3);
      frame.rect(column + 8, row - 72, 8, 9, COLOR.ink);
      frame.rect(column + 9, row - 71, 6, 7, isLit ? COLOR.buritiFruitLight : COLOR.buritiFruitDark);
      if (isLit) { frame.rect(column + 11, row - 70, 3, 3, COLOR.glowCore); shine(frame, column + 12, row - 67, 34); }
      frame.rect(column + 16 + swing, row - 45, 7, 6, COLOR.ink);
      frame.rect(column + 17 + swing, row - 44, 5, 4, COLOR.nest);
      frame.set(column + 21 + swing, row - 44, COLOR.nestLight);
      frame.rect(column + 15 + swing, row - 39, 9, 1, COLOR.nestDark);
    },
  };

  return {
    layTrack, railAt, gleam, isLit, post, plank, strut, chain, inked, lazy, WOOD, FAR_WOOD,
    gadgets: { minaVagonete, minaTrilho, minaPortal, minaLampiao, minaEscora, minaAviso }
  };
})();
