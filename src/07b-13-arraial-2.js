/* =====================================================================================================
   ENGENHOCAS DO ARRAIAL: foguetes que jogam a bola para o alto, varais de bandeirinhas, bombinhas, balões presos, sino e fogueira
   A ficha da fase (08c-13) põe esta tabela junto das outras engenhocas, com addGadgets. As "arraial..." são só desta fase.
   ===================================================================================================== */

const ENGENHOCAS_ARRAIAL = (() => {
  const { abs, cos, exp, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
  const lazy = (make) => { let made; return () => (made ??= make()); }; // desenho feito só na primeira vez em que aparece

  // Números sorteados uma vez só: rnd(n, k) é sempre o mesmo para o mesmo par
  const DRAWN = (() => { const random = createRng(1306); return Float32Array.from({ length: 1024 }, () => random()); })();
  const rnd = (n, k = 0) => DRAWN[(n * 7 + k * 193) & 1023];

  // As famílias de cor da festa: [luz, meio, sombra]
  const RED = [COLOR.buritiFruitLight, COLOR.buritiFruit, COLOR.buritiFruitDark];
  const GOLD = [COLOR.nestLight, COLOR.nest, COLOR.nestDark];
  const BLUE = [COLOR.taboaSpikeLight, COLOR.taboaSpike, COLOR.taboaSpikeDark];
  const GREEN = [COLOR.taboaLight, COLOR.taboaLeaf, COLOR.taboaDark];
  const CREAM = [COLOR.extra1, COLOR.extra2, COLOR.extra3];
  const PARTY = [RED, GOLD, BLUE, CREAM, GREEN];

  // --- Fogos de artifício -------------------------------------------------------------------------------------
  // As quatro cores: a dos riscos, a de quando se apagam e o véu que o clarão joga na cena
  const SPARKS = [
    { main: COLOR.extra14, dim: COLOR.extra11, tint: TINT.glowA }, // vermelho
    { main: COLOR.extra15, dim: COLOR.extra12, tint: TINT.glowB }, // verde
    { main: COLOR.extra16, dim: COLOR.extra13, tint: TINT.glowC }, // azul
    { main: COLOR.fireLight, dim: COLOR.fireDark, tint: TINT.fire }, // dourado
  ];
  const BURST_TIME = 2, RISE_TIME = 0.5; // quanto dura um estouro, e quanto o rojão leva para subir

  // Para onde vai cada faísca de um estouro: [ângulo, fração do raio]
  const FIRE_SHAPES = {
    bola: (n) => [n * 2.39996, 0.25 + 0.75 * sqrt(rnd(n, 1))],
    anel: (n, count) => [(n / count) * PI * 2, n % 5 ? 1 : 0.4],
    estrela: (n, count) => {
      const turn = (n / count) * 5, share = abs((turn % 1) - 0.5) * 2;
      return [(n / count) * PI * 2 + PI / 10, 0.42 + share * 0.62];
    },
    chorao: (n) => [n * 2.39996, 0.3 + 0.7 * rnd(n, 2)],
  };

  // Estouro no céu, com "age" segundos: as faíscas abrem depressa, freiam no ar, caem devagar e se apagam piscando. "bold" é o dos
  // grandes, de risco grosso e rastro comprido
  const drawBurst = (frame, x, y, { age, tone, size = 62, shape = 'bola', bold = false }) => {
    if (age < 0 || age > BURST_TIME) return;
    const { main, dim } = SPARKS[tone], isWillow = shape === 'chorao', place = FIRE_SHAPES[shape];
    const count = round(size * (isWillow ? 0.7 : 0.9)), trail = (isWillow ? 9 : 5) + (bold ? 5 : 0);
    const reach = (at) => size * (1 - exp(-at * 4.2)), fall = (at) => at * at * (isWillow ? 34 : 15);
    if (age < 0.12) frame.rect(round(x) - 4, round(y) - 4, 9, 9, COLOR.white);
    for (let n = 0; n < count; n++) {
      const [angle, share] = place(n, count), life = 1.25 + rnd(n, 5) * 0.7;
      if (age > life || (age > life * 0.6 && (floor(age * 22) + n) % 3 === 0)) continue;
      for (let k = 0; k < trail; k++) {
        const at = max(0, age - k * 0.022), far = reach(at) * share;
        const column = round(x + cos(angle) * far), row = round(y + sin(angle) * far + fall(at));
        const isHot = age < 0.16 || (k === 0 && age < life * 0.55), isCold = age > life * 0.7 || k > trail * 0.6;
        frame.set(column, row, isHot ? COLOR.white : isCold ? dim : main);
        if (bold && k < 4 && age < life * 0.8) frame.rect(column, row, 2, 2, k === 0 && age < life * 0.4 ? COLOR.white : main);
        else if (k < 2 && age < life * 0.5) frame.set(column + 1, row, main);
      }
    }
  };

  // Com o tatu já no abrigo o jogo não mexe mais nas coisas: este tempo a mais termina no desenho o que tinha começado
  const lateness = ({ game }) => (game.state === STATE.ESCAPED ? game.stateTime : 0);

  // Força do clarão de um estouro: acende num instante e se apaga devagar
  const flareForce = (age) => (age < 0 || age > BURST_TIME ? 0 : min(1, age * 9) * (1 - age / BURST_TIME) ** 1.3);

  // Luzes de cor na cena, cada uma { x, y, radius, tint, force } em pontos da tela, com "force" de 0 a 1: um véu pontilhado, mais cheio no
  // meio, que também tira o escuro. Onde duas se cruzam vale a mais forte; quando a outra passa de "EVEN" da força dela, as duas dividem os
  // pontos. Vai por blocos de 4 x 4 pixels, para sair barato, e morre "SOAK" px abaixo do chão, cuja linha em cada coluna "groundOf" diz
  const DOTS = Array.from({ length: 16 }, (_, n) => { const place = BAYER.indexOf(n); return [place & 3, place >> 2]; });
  const SOAK = 44, EVEN = 0.3;
  const castLights = ({ shade, width, height }, all, groundOf) => {
    const lights = all.filter(({ force }) => force > 0.04);
    if (!lights.length) return;
    const from = (side) => max(0, floor(min(...lights.map((light) => light[side] - light.radius)) / 4) * 4);
    const to = (side, size) => min(size - 3, max(...lights.map((light) => light[side] + light.radius)));
    const left = from('x'), right = to('x', width), top = from('y'), bottom = to('y', height);
    const dots = DOTS.map(([x, y]) => y * width + x);
    for (let column = left; column < right; column += 4) {
      const ground = groundOf(column + 2), near = lights.filter(({ x, radius }) => abs(column + 2 - x) < radius);
      for (let row = top; row < min(bottom, ground + SOAK); row += 4) {
        let best = 0, tint = 0, next = 0, other = 0;
        for (const light of near) {
          const across = column + 2 - light.x, down = row + 2 - light.y, far = sqrt(across * across + down * down) / light.radius;
          const glow = far < 1 ? light.force * min(1, 1.5 - far * 1.5) : 0;
          if (glow > best) { next = best; other = tint; best = glow; tint = light.tint; }
          else if (glow > next) { next = glow; other = light.tint; }
        }
        const count = round(best * (row > ground ? 1 - (row - ground) / SOAK : 1) * 16);
        const shared = count && ((next / best - EVEN) / (1 - EVEN)) * 8; // no empate, metade dos 16 pontos para cada uma
        for (let n = 0, corner = row * width + column; n < count; n++) {
          const at = corner + dots[n], dark = shade[at] & DARK_BITS;
          shade[at] = ((n * 5) % 16 < shared ? other : tint) | (dark > 2 ? dark - 2 : 0);
        }
      }
    }
  };
  const groundRows = ({ lens, map }) => (column) => lens.row(map.surface[columnOf(map, lens.left + column)]);
  const castLight = (frame, stage, x, y, radius, tint, force) => castLights(frame, [{ x, y, radius, tint, force }], groundRows(stage));

  // Rastro do rojão subindo, com "share" de 0 a 1 do caminho andado
  const drawClimb = (frame, x, foot, tall, share, tone, time) => {
    const head = foot - tall * (1 - (1 - share) ** 1.7), { main, dim } = SPARKS[tone];
    for (let k = 0; k < 26; k++) {
      const row = round(head + k * 1.6), sway = round(sin(k * 0.6 + time * 30) * k * 0.05);
      if (row > foot) break;
      frame.set(round(x) + sway, row, k < 3 ? COLOR.white : k < 12 ? main : k % 2 ? dim : COLOR.fireLight);
    }
    frame.rect(round(x) - 1, round(head) - 3, 3, 4, COLOR.white);
  };

  // Rojões ao longe, um a cada "PACE" segundos, sempre os mesmos na mesma hora. "seat" é o lugar na largura da tela, de 0 a 1
  const PACE = 3.1, FAR_RISE = 0.9, FAR_SHAPES = ['bola', 'anel', 'bola', 'chorao', 'estrela'];
  const farFlares = (time) => {
    const turn = floor(time / PACE);
    return [turn, turn - 1].map((n) => ({
      age: time - n * PACE - FAR_RISE, share: (time - n * PACE) / FAR_RISE, seat: rnd(n, 31), high: 118 + rnd(n, 32) * 74,
      tone: floor(rnd(n, 33) * 4), size: 30 + rnd(n, 34) * 22, shape: FAR_SHAPES[floor(rnd(n, 35) * FAR_SHAPES.length)],
    })).filter(({ age }) => age < BURST_TIME);
  };

  // O aviso, com o som, de um rojão que estourou em (x, y); e o de um pavio que acabou de pegar fogo
  const boomAt = (x, y, gain, pitch, id = 'arraial-estouro') => (
    { type: 'signal', id, sound: { name: 'impact', at: { x, y }, gain, pitch } }
  );
  const LIT = { type: 'signal', id: 'arraial-pavio-aceso', sound: { name: 'ember', gain: 0.6 } };

  // Bateria de foguetes. Quem passa por cima enrolado acende o pavio: ela dispara e a bola sobe junto. De pé, nada acontece
  const arraialFoguete = {
    create: ({ x, on, power = 760, aim = null, tone = 3, reach = 220, shape = 'bola', size = 66, id }, ground) => ({
      x: x - 15, width: 30, height: standHeight(ground, { x, on }), power, aim, tone, reach, shape, size, id, clock: -1, flares: [],
    }),
    boxes: ({ x, width, height, clock }) => (
      clock >= 0 && clock < 0.7 ? [] : [{ x: x + 2, y: -height - 19, width: width - 4, height: 19 }]
    ),
    step: (item, _, dt) => {
      if (item.clock < 0) return item;
      const clock = item.clock + dt, age = clock - RISE_TIME;
      if (age > BURST_TIME) return { ...item, clock: -1, flares: [] };
      const { tone, size, shape, height, reach } = item, x = centerX(item), y = height + reach;
      const next = { ...item, clock, flares: age < 0 ? [] : [{ x, y, age, tone, size, shape }] };
      if (age < 0 || item.flares.length) return next;
      return { item: next, events: [boomAt(x, y, 0.4, 1.5, item.id)] };
    },
    touch: (hero, item) => {
      if (!isCurled(hero) || hero.wet) return {};
      return {
        hero: {
          ...hero, ...freed, y: max(hero.y, item.height + 10), vy: item.power, vx: item.aim ?? hero.vx, rolling: true, rollTime: TUCK_TIME,
          coyote: 0, leapFrom: -Infinity,
        },
        item: { ...item, clock: 0, flares: [] }, tally: { bounces: 1 },
        events: [{ type: 'bounce' }, { type: 'signal', id: 'arraial-foguete', sound: { name: 'gush', form: 'vapor' } }],
      };
    },
    draw: (frame, item, { lens, time }) => {
      const left = lens.column(item.x), foot = lens.row(item.height) + SINK, middle = left + 15, { clock, tone } = item;
      frame.rect(left, foot - 7, 30, 7, COLOR.ink); // o caixote
      frame.rect(left + 1, foot - 6, 28, 5, COLOR.log); frame.rect(left + 1, foot - 6, 28, 1, COLOR.logLight);
      for (const [at, tall, [light, main, dark]] of [[2, 12, RED], [8, 15, GOLD], [14, 17, BLUE], [20, 14, GREEN]]) {
        const top = foot - 4 - tall;
        frame.rect(left + at, top - 1, 7, tall, COLOR.ink); frame.rect(left + at + 1, top, 5, tall - 2, main);
        frame.rect(left + at + 4, top, 2, tall - 2, light); frame.rect(left + at + 1, top, 1, tall - 2, dark);
        for (let k = 2; k < tall - 3; k += 4) frame.rect(left + at + 1, top + k, 5, 1, COLOR.white);
      }
      if (clock < 0) { // o pavio espera, com uma faísca de vez em quando
        const beat = (time * 1.7 + item.x) % 1;
        for (let k = 0; k < 6; k++) frame.set(middle + 9 + k, foot - 19 - round(sin(k * 0.6) * 3), COLOR.white);
        if (beat < 0.5) for (const [dx, dy] of [[0, 0], ...CROSS]) {
          frame.set(middle + 15 + dx, foot - 20 + dy, beat < 0.25 ? COLOR.fireCore : SPARKS[tone].main);
        }
        return;
      }
      for (let n = 0; n < 44 && clock < 1; n++) { // o jato de faíscas
        const along = wrap(clock * (2.4 + rnd(n, 3)) + rnd(n, 9), 1), wide = (rnd(n, 6) - 0.5) * (8 + along * 40);
        const rise = along * 90 * min(1, clock * 6) * (1 - clock * 0.6);
        const color = along < 0.35 ? COLOR.white : n % 2 ? SPARKS[tone].main : COLOR.fireLight;
        frame.rect(round(middle + wide), round(foot - 18 - rise), n % 3 ? 1 : 2, 2, color);
      }
      if (clock < RISE_TIME) drawClimb(frame, middle, foot - 18, item.reach - 18, clock / RISE_TIME, tone, time);
    },
  };

  // --- Varal de bandeirinhas ------------------------------------------------------------------------------------
  // Corda esticada entre dois postes. Quem anda nela a afunda um pouco; quem cai de alto a leva para baixo e é jogado de volta para
  // cima, muito mais alto se vier de bola ou apertar o pulo

  const HOLD = 0.17, DIP = 20, SOFT = 230; // tempo que ela leva para devolver o tatu, quanto afunda, e a queda que ela nem sente
  const ropeShare = ({ from, end }, x) => clamp((x - from[0]) / (end[0] - from[0]), 0, 1);
  const ropeHeight = (item, x) => {
    const t = ropeShare(item, x);
    return lerp(item.from[1], item.end[1], t) - item.sag * 4 * t * (1 - t);
  };
  // O peso puxa a corda para baixo onde ele está; perto dos postes ela cede menos
  const ropePress = (item, x) => {
    const { from, end, at, press } = item, give = min(1, 0.3 + min(at - from[0], end[0] - at) / 40);
    const share = x < at ? (x - from[0]) / max(6, at - from[0]) : (end[0] - x) / max(6, end[0] - at);
    return press * give * clamp(share, 0, 1);
  };
  const ropeTop = (item, x = item.at) => ropeHeight(item, x) - ropePress({ ...item, at: x }, x);

  // Poste de bambu com a ponta enfeitada
  const drawPost = (frame, x, top, foot) => {
    for (let row = max(0, top - 6); row < min(frame.height, foot + 2); row++) {
      const isJoint = (row - top) % 17 === 9;
      frame.set(x - 2, row, COLOR.ink); frame.set(x + 2, row, COLOR.ink); frame.set(x - 1, row, COLOR.logDark);
      frame.set(x, row, isJoint ? COLOR.logDark : COLOR.log); frame.set(x + 1, row, isJoint ? COLOR.log : COLOR.logLight);
    }
    frame.rect(x - 3, top - 9, 7, 4, COLOR.ink); frame.rect(x - 2, top - 8, 5, 2, GOLD[1]);
  };

  // Bandeirinhas penduradas numa linha: "rowOf" dá a linha da tela em cada coluna
  const drawFlags = (frame, left, width, rowOf, { seed = 0, time = 0, sway = 0, size = 9 } = {}) => {
    for (let i = 5, n = 0; i < width - 8; i += 11, n++) {
      const [light, main, dark] = PARTY[(n + seed) % 5], lean = sin(time * 2.6 + i * 0.09 + seed) * 1.6 + sway;
      for (let k = 0; k < size; k++) {
        const shift = round((lean * k) / size), row = rowOf(i + 3) + 2 + k;
        for (let j = 0; j < 8; j++) {
          if (k > size - 4 && abs(j - 3.5) < k - size + 4) continue; // o corte em V na ponta
          frame.set(left + i + j + shift, row, k === 0 ? dark : j > 5 ? light : j < 1 ? dark : main);
        }
      }
    }
  };

  const arraialVaral = {
    create: ({ x, y, to, end = y, sag = 9, posts = [true, true], on, seed = 0 }, ground) => {
      const footOf = (at, high) => floorAt(ground, at, min(on ?? Infinity, high - 4));
      return {
        x, width: to - x, height: min(y, end) - sag, from: [x, y], end: [to, end], sag, seed,
        feet: [posts[0] ? footOf(x, y) : null, posts[1] ? footOf(to, end) : null],
        at: x, press: 0, speed: 0, hold: -1, fall: 0, wish: false,
      };
    },
    solid: (item) => (item.hold >= 0 ? null : { x: item.x, width: item.width, top: ropeTop(item), through: true }),
    boxes: ({ x, width, from, end, sag }) => {
      const low = min(from[1], end[1]) - sag - DIP - 12, high = max(from[1], end[1]) + 14;
      return [{ x: x - 6, y: -high, width: width + 12, height: high - low }];
    },
    step: (item, { hero }, dt) => {
      const isInside = hero.x > item.x - 6 && hero.x < item.x + item.width + 6;
      const at = isInside ? clamp(hero.x, item.x + 1, item.x + item.width - 1) : item.at;
      if (item.hold >= 0) {
        const hold = item.hold + dt;
        const press = DIP * Exact.sin(min(1, hold / HOLD) * PI * 0.62);
        return { ...item, at, hold: hold > HOLD + 0.1 ? -1 : hold, press, speed: 0, fall: 0 };
      }
      const isLoaded = isInside && hero.grounded && abs(hero.y - ropeTop(item, at)) < 6;
      const speed = item.speed + (((isLoaded ? 6 : 0) - item.press) * 300 - item.speed * 9) * dt;
      return { ...item, at, speed, press: clamp(item.press + speed * dt, -12, DIP), fall: hero.grounded || hero.wet ? 0 : hero.vy };
    },
    touch: (hero, item) => {
      const wish = item.wish || hero.buffer > 0 || isCurled(hero);
      if (item.hold < 0) {
        if (!hero.grounded || item.fall > -SOFT || abs(hero.y - ropeTop(item, hero.x)) > 5) return {};
        const held = { ...item, at: hero.x, hold: 0, wish, thrown: -item.fall * 0.7 };
        return { hero: { ...hero, grounded: false, vy: 0, coyote: 0 }, item: held };
      }
      const x = clamp(hero.x, item.x, item.x + item.width), y = ropeTop(item, x);
      if (item.hold < HOLD) return { hero: { ...hero, y, vy: 0, grounded: false, coyote: 0, fastFalling: false }, item: { ...item, wish } };
      return {
        hero: {
          ...hero, ...freed, rolling: isCurled(hero), y: y + 4, vy: wish ? 750 : item.thrown, buffer: 0, coyote: 0, leapFrom: -Infinity,
        },
        item: { ...item, hold: -1, wish: false, speed: -420 }, tally: { bounces: 1 }, events: [{ type: 'bounce' }],
      };
    },
    draw: (frame, item, { lens, time }) => {
      const { from, end, feet, seed, width } = item, left = lens.column(item.x);
      if (feet[0] !== null) drawPost(frame, lens.column(from[0]), lens.row(from[1]), lens.row(feet[0]));
      if (feet[1] !== null) drawPost(frame, lens.column(end[0]), lens.row(end[1]), lens.row(feet[1]));
      const rowOf = (i) => lens.row(ropeHeight(item, item.x + i) - ropePress(item, item.x + i));
      for (let i = 0; i <= width; i++) {
        const row = rowOf(i);
        frame.set(left + i, row, COLOR.extra2); frame.set(left + i, row + 1, COLOR.ink);
      }
      drawFlags(frame, left, width, rowOf, { seed, time, sway: clamp(item.speed * 0.01, -3, 3) });
    },
  };

  // --- Bombinhas ------------------------------------------------------------------------------------------------
  // Fieira de bombinhas no chão. O pavio pega fogo quando o tatu chega a "near" px, ou com o aviso, e queima "fuse" segundos à vista de
  // todos; depois elas estouram em sequência. Enrolado, o casco protege
  const POP_PACE = 120, POP_RATE = 11, POP_TIME = 0.22; // pixels e estouros por segundo, e quanto dura cada um
  const drawPop = (frame, x, y, age, seed) => { // o miolo redondo e as faíscas que abrem em volta
    const far = 3 + age * 40, size = age < POP_TIME / 2 ? 5 : 3;
    for (let n = 0; n < 9; n++) {
      const angle = n * 0.7 + seed, color = age < 0.08 ? COLOR.white : n % 2 ? COLOR.fireCore : COLOR.fire;
      frame.rect(round(x + cos(angle) * far), round(y + sin(angle) * far * 0.8), 2, 2, color);
    }
    for (let k = -size; k <= size; k++) {
      const half = round(sqrt(size * size - k * k)), inner = max(0, half - 2);
      frame.rect(x - half, y + k, half * 2 + 1, 1, COLOR.fireLight);
      if (abs(k) < size - 1) frame.rect(x - inner, y + k, inner * 2 + 1, 1, COLOR.white);
    }
  };
  const arraialBombinhas = {
    create: ({ x, on, width = 84, near = 330, fuse = 1.1, waits = null }, ground) => ({
      x, width, height: standHeight(ground, { x: x + width / 2, on }), near, fuse, waits, clock: -1,
      floors: Float32Array.from({ length: width }, (_, i) => floorAt(ground, x + i, on)),
    }),
    boxes: ({ x, width, height, clock, fuse }) => {
      const at = (clock - fuse) * POP_PACE;
      return clock < fuse || at > width + 20 ? [] : [{ x: x + max(0, at - 22), y: -height - 20, width: 24, height: 20 }];
    },
    step: (item, { hero, signals }, dt) => {
      if (item.clock < 0) {
        const isNear = hero.x < item.x + 10 && item.x - hero.x < item.near && abs(hero.y - item.height) < 90;
        if (!(item.waits ? heard(item, signals) : isNear)) return item;
        return { item: { ...item, clock: 0 }, events: [LIT] };
      }
      const clock = item.clock + dt, count = (at) => floor((at - item.fuse) * POP_RATE);
      if (clock > item.fuse + item.width / POP_PACE + 0.5) return { item: null, events: [] };
      const isPop = clock > item.fuse && count(clock) !== count(item.clock) && (count(clock) / POP_RATE) * POP_PACE < item.width;
      const next = { ...item, clock };
      return isPop ? { item: next, events: [{ type: 'signal', id: 'arraial-estalo', sound: { name: 'crackle', gain: 1.4 } }] } : next;
    },
    touch: (hero, item, { abilities }) => (isCurled(hero) ? {} : stumbleOver(hero, abilities, 'burn')),
    draw: (frame, item, { lens, time }) => {
      const left = lens.column(item.x), isLit = item.clock >= 0;
      const done = isLit ? (item.clock - item.fuse) * POP_PACE : -1, burnt = isLit ? min(1, item.clock / item.fuse) : 0;
      const rowAt = (i) => lens.row(item.floors[clamp(round(i), 0, item.width - 1)]) + 1, first = rowAt(0);
      for (let i = 0; i < 26; i++) if (i / 26 > burnt) frame.set(left - 26 + i, first - 3 - round(abs(sin(i * 0.25)) * 4), COLOR.extra1);
      if (isLit && burnt < 1) for (let n = 0; n < 7; n++) { // a faísca que corre pelo pavio
        const angle = n * 2.4 + time * 30, x = left - 26 + burnt * 26 + cos(angle) * (2 + rnd(n) * 4);
        frame.set(round(x), round(first - 5 + sin(angle) * 4), n % 2 ? COLOR.white : COLOR.fireLight);
      }
      for (let i = 0; i < item.width; i += 7) {
        const row = rowAt(i), top = row - 8 - ((i / 7) % 2), age = (done - i) / POP_PACE;
        if (age <= 0) {
          frame.rect(left + i, top, 5, row + 1 - top, COLOR.ink); frame.rect(left + i + 1, top + 1, 3, 7, RED[1]);
          frame.rect(left + i + 3, top + 1, 1, 7, RED[0]); frame.rect(left + i + 1, top + 3, 3, 1, GOLD[0]);
          continue;
        }
        if (age > POP_TIME) { // papel picado
          if (age < 1.5) frame.set(left + i + round(sin(i) * 6), row - round(6 * sin(min(1, age) * PI)), RED[i % 3]);
          continue;
        }
        drawPop(frame, left + i + 2, row - 6, age, i);
      }
      if (done <= 0 || done > item.width + 12) return;
      const at = min(done, item.width), floorRow = rowAt(at); // o clarão que corre com os estouros
      castLights(frame, [{ x: left + at, y: floorRow - 8, radius: 60, tint: TINT.fire, force: 0.7 }], () => floorRow);
    },
  };

  // --- Busca-pé -----------------------------------------------------------------------------------------------------
  // Canudo de pólvora que corre pelo chão feito doido, de "x" a "to" e de volta, rodopiando. Acende quando o tatu chega a "near" px.
  // Pula-se por cima dele; quem vem enrolado o chuta, e ele estoura em cores
  const FUSE = 0.8;
  // Das duas pontas saem jatos que se enrolam em volta dele, e fagulhas soltas, que caem
  const drawSpin = (frame, x, y, angle, spark, time) => {
    for (let k = 30; k >= 0; k--) for (const side of [-1, 1]) {
      if (k > 14 && (k + floor(time * 30)) % 3 === 0) continue;
      const turn = angle - k * 0.115, far = 9 + k * 0.62, wide = k < 9 ? 3 : k < 20 ? 2 : 1;
      const color = k < 6 ? COLOR.white : k < 14 ? COLOR.fireLight : k < 24 ? spark.main : spark.dim;
      frame.rect(round(x + side * cos(turn) * far), round(y + side * sin(turn) * far * 0.85), wide, wide, color);
    }
    for (let n = 0; n < 16; n++) {
      const age = wrap(time * 2.2 + rnd(n, 61), 1), way = rnd(n, 62) * PI * 2, color = n % 2 ? spark.main : COLOR.fireCore;
      frame.rect(round(x + cos(way) * age * 30), round(y + sin(way) * age * 20 + age * age * 14), age < 0.4 ? 2 : 1, 1, color);
    }
  };
  // O canudo de papel listrado, deitado no ângulo que for: primeiro o contorno, depois ele
  const drawTube = (frame, x, y, angle, [light, main, dark]) => {
    const ax = cos(angle), ay = sin(angle);
    const toneAt = (k, i) => (abs(k) > 6 ? COLOR.extra1 : (k + 20) % 6 < 2 ? CREAM[0] : i > 1 ? light : i < -1 ? dark : main);
    for (const grow of [1, 0]) for (let k = -8 - grow; k <= 8 + grow; k += 0.5) for (let i = -2 - grow; i <= 2 + grow; i += 0.5) {
      frame.set(round(x + ax * k - ay * i), round(y + ay * k + ax * i), grow ? COLOR.ink : toneAt(round(k), round(i)));
    }
  };
  const arraialBuscape = {
    create: ({ x, to, on, near = 430, speed = 120, tone = 0 }, ground) => ({
      x, width: 16, height: standHeight(ground, { x, on }), from: x, to, near, speed, tone, clock: -1, flares: [],
      hum: { name: 'jet', level: 0 },
    }),
    boxes: ({ x, width, height, clock, burst }) => (
      clock < FUSE || burst ? [] : [{ x: x + 1, y: -height - 19, width: width - 2, height: 18 }]
    ),
    step: (item, { hero, ground }, dt) => {
      if (item.burst) {
        const { x, y, age } = item.burst, burst = { ...item.burst, age: age + dt };
        if (age > BURST_TIME) return { item: null, events: [] };
        return { ...item, burst, flares: [{ x, y, age, tone: item.tone, size: 34, shape: 'bola' }] };
      }
      if (item.clock < 0) {
        if (hero.x < item.from - item.near || hero.x > item.to) return item;
        return { item: { ...item, clock: 0, hum: { name: 'jet', level: 0.4 } }, events: [LIT] };
      }
      const clock = item.clock + dt, span = item.to - item.from, run = max(0, clock - FUSE) * item.speed, turn = wrap(run, span * 2);
      const x = item.from + (turn < span ? turn : span * 2 - turn) + Exact.sin(clock * 19) * 4 * min(1, run / 20);
      const middle = x + item.width / 2;
      return { ...item, clock, x, height: floorAt(ground, middle, item.height + 24) };
    },
    touch: (hero, item, { abilities }) => {
      if (!isCurled(hero)) return stumbleOver(hero, abilities, 'burn');
      const x = centerX(item), y = item.height + 12;
      return { item: { ...item, burst: { x, y, age: 0 }, hum: null }, points: 5, events: [boomAt(x, y, 0.3, 1.9)] };
    },
    draw: (frame, item, stage) => {
      if (item.burst) return;
      const { lens, time } = stage, isLoose = item.clock > FUSE;
      const hop = isLoose ? 6 + abs(sin(item.clock * 8)) * 6 : 0, angle = isLoose ? item.clock * 13 : 0.3;
      const middle = lens.column(centerX(item)), row = lens.row(item.height + 6 + hop), spark = SPARKS[item.tone];
      if (isLoose) {
        castLight(frame, stage, middle, row, 58 + sin(time * 40) * 5, spark.tint, 0.55);
        drawSpin(frame, middle, row, angle, spark, time);
      }
      drawTube(frame, middle, row, angle, [RED, GREEN, BLUE, GOLD][item.tone]);
      if (item.clock < 0 || isLoose) return;
      for (let n = 0; n < 12; n++) { // o pavio, chiando
        const spin = n * 2.4 + time * 28, far = 2 + rnd(n, 63) * 9, color = n % 2 ? COLOR.white : spark.main;
        frame.rect(round(middle - 11 + cos(spin) * far), round(row - 4 + sin(spin) * far), n % 3 ? 1 : 2, 1, color);
      }
    },
  };

  // --- Balões -----------------------------------------------------------------------------------------------------

  // Meia largura de um balão de papel em cada altura, de 0 no alto a 1 na boca
  const balloonHalf = (width, t) => (
    (width / 2) * (t < 0.42 ? sqrt(max(0, 1 - ((0.42 - t) / 0.42) ** 2)) : 1 - 0.74 * ((t - 0.42) / 0.58) ** 1.5)
  );

  // Balão de papel de seda: gomos de duas cores, com losangos na barriga, uma barra de bandeirinhas em cima e outra embaixo. A bucha acesa
  // o clareia por dentro, de baixo para cima; com "lit" 0 ele está apagado
  const paintBalloon = (families, lit = 1) => (brush) => {
    const width = brush.width - 2, height = brush.height - 2, gores = width > 70 ? 8 : 6, middle = brush.width / 2;
    const familyAt = (gore, along, t) => {
      const own = families[gore % families.length], other = families[(gore + 1) % families.length], off = abs(along - 0.5);
      const isGem = off * 0.36 + abs(t - 0.45) < 0.15, isHem = t > 0.17 && t < 0.25 && (t - 0.17) / 0.08 > off * 2;
      if (t > 0.7 && t < 0.78) return along < 0.5 ? own : CREAM;
      return isGem || isHem ? CREAM : t < 0.17 ? other : own;
    };
    for (let y = 0; y < height; y++) {
      const t = (y + 0.5) / height, half = balloonHalf(width, t);
      for (let i = -floor(half); i <= half; i++) {
        const across = clamp(i / (half + 0.01), -1, 1), turn = (Math.asin(across) / PI + 0.5) * gores, gore = min(gores - 1, floor(turn));
        const glow = lit * (1.3 - hypot(across * 0.8, (t - 0.8) * 1.25)) + across * 0.16, isSeam = turn - gore < 0.07 * (90 / width);
        const isHot = lit && hypot(across * 1.3, (t - 0.93) * 3.4) < 0.5;
        const tone = ramp(i + 200, y, 2.35 - glow * 2.2 + (isSeam ? 1 : 0), familyAt(gore, turn - gore, t), 0.5);
        brush.put(middle + i, y + 1, isHot ? COLOR.fireCore : tone);
      }
    }
    const mouth = round(balloonHalf(width, 1));
    for (let i = -mouth; i <= mouth; i++) {
      brush.put(middle + i, height, COLOR.logDark);
      if (lit) brush.put(middle + i, height - 1, COLOR.fireCore);
    }
    inkAround(brush);
  };

  const TETHERED = [[RED, GOLD, CREAM], [BLUE, CREAM, GREEN], [GOLD, RED, BLUE], [GREEN, GOLD, CREAM]]
    .map((families) => lazy(drawing(48, 56, paintBalloon(families))));

  // Balão preso por uma corda: fofo em cima, joga para o alto quem cai nele. "y" é a altura do alto dele
  const arraialBalao = {
    create: ({ x, y, on, power = 640, look = 0 }, ground) => ({
      x: x - 24, width: 48, height: y - 54, tall: 54, foot: floorAt(ground, x, on ?? y - 60), power, look: look % 4, clock: 9,
    }),
    boxes: ({ x, width, height, tall }) => [{ x: x + 3, y: -height - tall + 2, width: width - 6, height: 18 }],
    step: (item, _, dt) => ({ ...item, clock: item.clock + dt }),
    touch: (hero, item) => {
      if (hero.vy >= 0 || hero.grounded || hero.y < item.height + item.tall - 22) return {};
      const isStrong = isCurled(hero) || hero.buffer > 0, y = item.height + item.tall - 2, vy = item.power + (isStrong ? 90 : 0);
      return {
        hero: { ...hero, ...freed, rolling: isCurled(hero), y, vy, buffer: 0, coyote: 0, leapFrom: -Infinity },
        item: { ...item, clock: 0 }, tally: { bounces: 1 }, events: [{ type: 'bounce' }],
      };
    },
    draw: (frame, item, { lens, time }) => {
      const dip = item.clock < 1.4 ? sin(item.clock * 11) * 13 * exp(-item.clock * 3) : 0, sway = sin(time * 0.9 + item.x) * 3;
      const picture = TETHERED[item.look](), middle = lens.column(centerX(item));
      const top = lens.row(item.height + item.tall - dip) - 1, foot = lens.row(item.foot), mouth = top + picture.height;
      for (let row = mouth; row < foot; row++) {
        const along = (row - mouth) / max(1, foot - mouth), x = round(middle + sway * (1 - along) + sin(along * PI) * 4);
        frame.set(x, row, row % 4 < 2 ? COLOR.extra2 : COLOR.logDark);
      }
      frame.rect(middle - 3, foot - 4, 7, 6, COLOR.ink); frame.rect(middle - 2, foot - 3, 5, 4, COLOR.log);
      frame.blit(picture, round(middle + sway - picture.width / 2), top);
    },
  };

  // --- Coisas do largo ----------------------------------------------------------------------------------------------

  // Fogueira de São João: pula-se por cima, ou passa-se enrolado
  const arraialFogueira = {
    create: ({ x, on, width = 44, tall = 40 }, ground) => ({
      x: x - width / 2, width, tall, height: standHeight(ground, { x, on }), hum: { name: 'flames', level: 0.5 },
    }),
    boxes: ({ x, width, height, tall }) => [{ x: x + 9, y: -height - tall * 0.7, width: width - 18, height: tall * 0.7 }],
    touch: (hero, item, { abilities }) => (isCurled(hero) ? {} : stumbleOver(hero, abilities, 'burn')),
    draw: (frame, item, stage) => {
      const { lens, time } = stage, left = lens.column(item.x), foot = lens.row(item.height) + SINK, { width, tall } = item;
      castLight(frame, stage, left + width / 2, foot - 22, 96 + sin(time * 11) * 5, TINT.fire, 0.55);
      drawBlaze(frame, left + 5, width - 10, tall * 1.25, time, () => foot - 10);
      for (let level = 0; level < 3; level++) { // a pilha de toras cruzadas
        const y = foot - 5 - level * 6, inset = level * 4, wide = width - inset * 2;
        frame.rect(left + inset, y, wide, 6, COLOR.ink); frame.rect(left + inset + 1, y + 1, wide - 2, 4, COLOR.logDark);
        frame.rect(left + inset + 1, y + 1, wide - 2, 1, COLOR.log);
        for (const x of [inset, width - inset - 6]) {
          frame.rect(left + x, y - 1, 6, 7, COLOR.ink); frame.rect(left + x + 1, y, 4, 5, COLOR.logLight);
        }
      }
      drawBlaze(frame, left + 10, width - 20, tall * 0.7, time * 1.2 + 3, () => foot - 3);
    },
  };

  // Sino da torre: quem cai nele quica, e ele balança e toca. "y" é a altura do alto dele
  const arraialSino = {
    create: ({ x, y, power = 640 }) => ({ x: x - 17, width: 34, height: y - 30, tall: 30, power, clock: 9 }),
    boxes: ({ x, width, height, tall }) => [{ x: x + 3, y: -height - tall, width: width - 6, height: tall }],
    step: (item, _, dt) => ({ ...item, clock: item.clock + dt }),
    touch: (hero, item) => {
      if (hero.vy >= 0 || hero.y < item.height + item.tall * 0.45) return {};
      return {
        hero: { ...hero, ...freed, rolling: isCurled(hero), y: item.height + item.tall, vy: item.power, leapFrom: -Infinity },
        item: { ...item, clock: 0 }, tally: { bounces: 1 },
        events: [{ type: 'bounce' }, { type: 'signal', id: 'arraial-sino', sound: { name: 'crystal', pitch: 0.5, stretch: 2, gain: 1.4 } }],
      };
    },
    draw: (frame, item, { lens }) => {
      const swing = item.clock < 3 ? sin(item.clock * 7) * exp(-item.clock * 1.1) * 7 : 0;
      const middle = lens.column(centerX(item)), top = lens.row(item.height + item.tall);
      for (let k = 0; k < 30; k++) {
        const half = k < 3 ? 3 + k : k < 22 ? 7 + round((k / 22) ** 2 * 5) : 12 + round((k - 22) * 0.5), lean = round((swing * k) / 30);
        for (let i = -half; i <= half; i++) {
          const isRim = abs(i) === half || k === 0 || k === 29, isShade = i < -half * 0.4 || (k > 22 && k < 25);
          frame.set(middle + i + lean, top + k, isRim ? COLOR.ink : isShade ? GOLD[2] : i > half * 0.35 ? GOLD[0] : GOLD[1]);
        }
      }
      const tongue = middle + round(swing * 1.4);
      frame.rect(tongue - 2, top + 29, 5, 5, COLOR.ink); frame.rect(tongue - 1, top + 30, 3, 3, GOLD[2]);
    },
  };

  // Pau de sebo: um mastro ensebado. Quem se agarra nele escorrega até o chão
  const arraialMastro = {
    create: ({ x, on, top }, ground) => {
      const height = standHeight(ground, { x, on });
      return { x: x - 5, width: 10, height, tall: top - height };
    },
    boxes: ({ x, width, height, tall }) => [{ x, y: -height - tall + 24, width, height: tall - 60 }],
    touch: (hero, item) => {
      if (hero.grounded || isCurled(hero) || abs(hero.vx) > 160 || hero.y > item.height + item.tall - 34) return {};
      const x = approach(hero.x, centerX(item) - hero.facing * 9, 1.2), vy = hero.vy > 0 ? hero.vy * 0.93 : max(hero.vy, -120);
      return { hero: { ...hero, x, vx: hero.vx * 0.8, vy, leapFrom: -Infinity } };
    },
    draw: (frame, item, { lens, time }) => {
      const middle = lens.column(centerX(item)), top = lens.row(item.height + item.tall), foot = lens.row(item.height) + SINK;
      for (let row = max(0, top); row < min(frame.height, foot); row++) {
        const family = ((row - top) >> 3) % 2 ? RED : CREAM, drip = wrap(row - top - floor(time * 14), 90);
        frame.set(middle - 4, row, COLOR.ink); frame.set(middle + 4, row, COLOR.ink);
        for (let i = -3; i < 4; i++) frame.set(middle + i, row, family[i > 1 ? 0 : i < -1 ? 2 : 1]);
        if (drip < 9) frame.set(middle + 1, row, COLOR.white); // o sebo brilha e escorre
      }
    },
  };

  // Enfeite num ponto certo do mapa, sem olhar o que há embaixo: (x, y) é o meio do pé dele. No resto é um "decor" comum
  const arraialEnfeite = {
    create: ({ x, y, frames, rate = 0, flip = false, front = false, far = false }) => {
      const { width, height: tall } = SPRITES[frames[0]];
      return { kind: 'decor', x: round(x - width / 2), width, tall, height: y, frames, rate, flip, front, far, age: rnd(round(x), 3) };
    },
  };

  // Roda-gigante: gira sem parar no relógio da fase, subindo pela esquerda e descendo pela direita. Cada cadeira é um item, e a ficha
  // põe todas em volta do mesmo eixo; a armação é outro, desenhado atrás delas. "share" é o lugar da cadeira na roda, de 0 a 1
  const TURN = 6.6; // segundos por volta
  const wheelSpot = ({ hub, radius, share }, time) => {
    const angle = (time / TURN + share) * PI * 2;
    return [hub[0] - Exact.cos(angle) * radius, hub[1] + Exact.sin(angle) * radius];
  };
  const arraialCadeira = {
    create: ({ x, y, radius, share, width = 38 }) => ({
      x: x - width / 2, width, height: y, hub: [x, y], radius, share, vx: 0, tone: round(share * 60) % 5,
    }),
    solid: ({ x, width, height, vx }) => ({ x, width, top: height, through: true, vx }),
    step: (item, { time }, dt) => {
      const [x, y] = wheelSpot(item, time), [before] = wheelSpot(item, time - dt);
      return { ...item, x: x - item.width / 2, height: y - 26, vx: dt > 0 ? (x - before) / dt : 0 };
    },
    draw: (frame, item, { lens }) => {
      const left = lens.column(item.x), floorRow = lens.row(item.height), { width, tone } = item, [light, main, dark] = PARTY[tone];
      for (let k = 0; k < 26; k++) { // as hastes que a penduram no aro
        const inset = round((1 - k / 26) * (width / 2 - 2));
        frame.set(left + inset, floorRow - 26 + k, COLOR.extra3); frame.set(left + width - 1 - inset, floorRow - 26 + k, COLOR.extra2);
      }
      for (let i = 0; i < width; i++) {
        const end = min(i, width - 1 - i), rise = end < 3 ? 11 : 0, deep = 9 - (end < 2 ? 3 : end < 4 ? 1 : 0);
        for (let k = -rise; k < deep; k++) {
          const isRim = k === -rise || end === 0 || k === deep - 1, stripe = floor((i + 2) / 6) % 2;
          frame.set(
            left + i, floorRow + k,
            isRim ? COLOR.ink : k < 1 ? COLOR.extra1 : stripe ? CREAM[k < 5 ? 0 : 1] : [light, main, dark][k < 3 ? 0 : k < 6 ? 1 : 2]
          );
        }
      }
    },
  };
  const arraialRoda = {
    create: ({ x, y, on, radius, seats = 6 }, ground) => (
      { x: x - radius - 20, width: radius * 2 + 40, height: y, hub: [x, y], radius, seats, foot: standHeight(ground, { x, on }), far: true }
    ),
    draw: (frame, item, { lens, time }) => {
      const { radius, seats, foot } = item, middle = lens.column(item.hub[0]), row = lens.row(item.hub[1]), base = lens.row(foot) + SINK;
      const spin = (time / TURN) * PI * 2, count = seats * 2;
      for (const side of [-1, 1]) for (let k = 0; k < base - row; k++) { // os pés
        const x = middle + round((side * k * 46) / (base - row));
        frame.rect(x - 2, row + k, 5, 1, COLOR.ink); frame.rect(x - 1, row + k, 3, 1, k % 16 < 8 ? RED[1] : CREAM[1]);
      }
      const spot = (angle, far) => [round(middle - cos(angle) * far), round(row - sin(angle) * far)];
      for (let n = 0; n < count; n++) { // raios, com uma lâmpada na ponta de cada um
        const angle = spin + (n / count) * PI * 2, isMain = n % 2 === 0;
        const isLow = abs(cos(angle)) > 0.7; // raio deitado leva a sombra embaixo; em pé, do lado
        for (let far = 6; far < radius; far += 1) {
          const [x, y] = spot(angle, far);
          frame.set(x, y, isMain ? COLOR.extra3 : COLOR.extra5); if (isMain) frame.set(x + (isLow ? 0 : 1), y + (isLow ? 1 : 0), COLOR.ink);
        }
      }
      for (const [far, color] of [[radius, COLOR.extra2], [radius - 1, COLOR.ink], [radius * 0.62, COLOR.extra5]]) {
        for (let n = 0, all = round(far * 6.4); n < all; n++) { const [x, y] = spot((n / all) * PI * 2, far); frame.set(x, y, color); }
      }
      for (let n = 0; n < count * 3; n++) { // as luzes do aro correm em volta dele
        const [x, y] = spot(spin + (n / (count * 3)) * PI * 2, radius), isOn = (n + floor(time * 7)) % 3 !== 0;
        const color = SPARKS[n % 4].main;
        frame.rect(x - 1, y - 1, 3, 3, isOn ? color : COLOR.extra9); if (isOn) frame.set(x, y, COLOR.white);
      }
      frame.rect(middle - 6, row - 6, 13, 13, COLOR.ink); frame.rect(middle - 5, row - 5, 11, 11, GOLD[1]);
      frame.rect(middle - 2, row - 2, 5, 5, RED[1]);
    },
  };

  return {
    rnd, lazy, RED, GOLD, BLUE, GREEN, CREAM, PARTY, SPARKS, BURST_TIME, boomAt, drawBurst, drawClimb, paintBalloon,
    flareForce, farFlares, lateness, castLight, castLights, groundRows,
    gadgets: {
      arraialFoguete, arraialVaral, arraialBombinhas, arraialBuscape, arraialBalao, arraialFogueira, arraialSino, arraialMastro,
      arraialCadeira, arraialRoda, arraialEnfeite,
    },
  };
})();
