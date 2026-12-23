/* =====================================================================================================
   OS BICHOS PEQUENOS, OS OBSTÁCULOS, OS FILHOTES E A TOCA
   E o tigre-dente-de-sabre, o único que derruba. A ficha (08c-12) põe esta tabela junto das outras engenhocas.
   ===================================================================================================== */

const BICHOS_PINTURA = (() => {
  const { abs, floor, max, min, PI, round, sin, cos } = Math;
  const { curve, fill, stroke, along, wash, worn, figure, glyph, stencil } = TINTA_PINTURA;
  const RED = [COLOR.capyLight, COLOR.capy, COLOR.capyDark], OCHRE = [COLOR.logLight, COLOR.log, COLOR.logDark];
  const COAL = [COLOR.rockLight, COLOR.rock, COLOR.rockDark], CHALK = [COLOR.white, COLOR.cloud, COLOR.cloudDark];

  // Ferramentas com a origem no meio dos pés: x para a direita, y para baixo
  const easel = ({ put, disc, get }, axis, foot) => {
    const move = (points) => points.map(([x, y]) => [x + axis, y + foot]),
      ink = (tones, options) => (Array.isArray(tones) ? wash(tones, options) : tones);
    return {
      shape: (points, tones, options) => fill(put, curve(move(points)), ink(tones, options)),
      trace: (points, wide, tones, options) => stroke(put, curve(move(points), false), wide, ink(tones, options)),
      dots: (points, radius, color) => move(points).forEach(([x, y]) => disc(x, y, radius, color)),
      over: (x, y, color) => { if (get(x + axis, y + foot)) put(x + axis, y + foot, color); },
      dot: (x, y, color) => put(x + axis, y + foot, color),
    };
  };

  // --- Tigre-dente-de-sabre ------------------------------------------------------------------------------------
  const CAT = { width: 190, height: 104, axis: 86, foot: 98 };
  // Cada pose: corpo, barriga, pernas de trás e da frente (a primeira de cada par é a de lá), rabo, cabeça [x, y] e boca aberta (0 a 1)
  const CAT_POSES = {
    Sentado: {
      body: [[-34, -30], [-27, -45], [-6, -50], [16, -57], [30, -54], [33, -36], [26, -24], [4, -19], [-22, -14]],
      belly: [[-14, -17], [6, -21], [24, -28]],
      back: [[[-18, -20], [-6, -12], [-2, 0]], [[-25, -24], [-12, -14], [-14, 0]]],
      front: [[[18, -30], [21, -14], [19, 0]], [[27, -32], [31, -14], [29, 0]]],
      tail: [[-32, -26], [-50, -14], [-64, -20], [-60, -34]], head: [42, -64], jaw: 0,
    },
    Armado: {
      body: [[-46, -28], [-36, -44], [-16, -40], [8, -31], [28, -31], [38, -20], [30, -10], [0, -9], [-28, -9], [-46, -15]],
      belly: [[-20, -10], [6, -11], [28, -12]],
      back: [[[-28, -16], [-44, -10], [-32, 0]], [[-37, -20], [-54, -10], [-42, 0]]],
      front: [[[20, -14], [32, -6], [44, 0]], [[27, -16], [42, -5], [60, 0]]],
      tail: [[-44, -30], [-62, -38], [-74, -54], [-66, -64]], head: [50, -34], jaw: 1,
    },
    Salto: {
      body: [[-48, -28], [-32, -40], [0, -45], [28, -54], [44, -54], [45, -40], [20, -30], [-10, -23], [-40, -17]],
      belly: [[-24, -21], [0, -27], [34, -38]],
      back: [[[-32, -24], [-50, -10], [-66, -2]], [[-40, -26], [-62, -16], [-80, -12]]],
      front: [[[26, -36], [46, -20], [68, -16]], [[35, -40], [60, -28], [86, -28]]],
      tail: [[-46, -30], [-64, -40], [-80, -36]], head: [58, -66], jaw: 1,
    },
    Corre1: {
      body: [[-46, -36], [-32, -45], [0, -43], [26, -47], [41, -44], [41, -30], [22, -22], [-10, -23], [-40, -22]],
      belly: [[-24, -24], [0, -25], [32, -28]],
      back: [[[-32, -28], [-48, -12], [-64, -6]], [[-40, -30], [-58, -20], [-76, -16]]],
      front: [[[26, -28], [44, -12], [64, -6]], [[34, -30], [58, -18], [82, -18]]],
      tail: [[-44, -36], [-62, -45], [-80, -41]], head: [54, -57], jaw: 0.6,
    },
    Corre2: {
      body: [[-37, -36], [-25, -48], [0, -50], [22, -48], [37, -44], [37, -30], [20, -22], [-8, -22], [-33, -22]],
      belly: [[-20, -24], [4, -25], [30, -28]],
      back: [[[-24, -26], [-12, -12], [6, -10]], [[-31, -26], [-24, -10], [-8, 0]]],
      front: [[[20, -26], [10, -12], [-4, -12]], [[29, -28], [26, -12], [12, 0]]],
      tail: [[-35, -38], [-54, -54], [-70, -54]], head: [50, -57], jaw: 0.6,
    },
  };
  const paintCat = ({ body, belly, back, front, tail, head: [hx, hy], jaw }) => (brush) => {
    const { shape, trace, dots, over } = easel(brush, CAT.axis, CAT.foot),
      at = (points) => points.map(([x, y]) => [x * 0.92 + hx, y * 0.92 + hy]);
    const far = [COLOR.logDark, COLOR.logDark, COLOR.rock];
    const spot = (x, y) => {
      for (let j = -1; j <= 2; j++) for (let i = -1; i <= 2; i++) if ((i + 1) % 3 || (j + 1) % 3)
        over(round(x) + i, round(y) + j, COLOR.rockDark);
    };
    trace(tail, (t) => 8 - t * 3, OCHRE); trace(tail.slice(-2), 6, COAL);
    trace(back[0], (t) => 11 - t * 4, far); trace(front[0], (t) => 9 - t * 2.4, far);
    shape(body, OCHRE, { lean: 0.2, seed: 4 }); trace(belly, 5, CHALK);
    trace(back[1], (t) => 14 - t * 7, OCHRE, { lean: 1 }); trace(front[1], (t) => 10 - t * 3, OCHRE, { lean: 1 });
    const left = min(...body.map(([x]) => x)) + 9, right = max(...body.map(([x]) => x)) - 4, lines = curve(body),
      ridge = (x) => min(...lines.filter(([a]) => abs(a - x) < 5).map(([, y]) => y));
    for (let x = left, n = 0; x < right; x += 9, n++) for (const deep of [6, 14, 22]) if (deep < 20 || n < 4)
      spot(x + ((deep >> 3) % 2) * 4, ridge(x) + deep + (n % 2) * 2);
    for (const points of [back[1], front[1]]) spot(lerp(points[0][0], points[1][0], 0.7), lerp(points[0][1], points[1][1], 0.7));
    trace([[right - 6, ridge(right - 6) + 13], [hx - 7, hy + 1]], 22, OCHRE, { seed: 6 }); // pescoço
    // cabeça baixa, de testa reta, com os dois sabres
    shape(at([[-3, -12], [-3, -25], [5, -22], [8, -14]]), COAL);
    shape(at([[-20, -4], [-15, -14], [-2, -18], [10, -15], [22, -7], [28, 0], [25, 7], [10, 9], [-6, 12], [-20, 9]]), OCHRE, { seed: 6 });
    shape(at([[-15, -11], [-17, -24], [-8, -22], [-5, -14]]), OCHRE);
    if (jaw) shape(at([[0, 7], [23, 7], [20, 9 + jaw * 13], [8, 11 + jaw * 14], [-2, 8 + jaw * 8]]),
      [COLOR.mouth, COLOR.mouth, COLOR.birdDark]);
    trace(at([[-4, 9 + jaw * 9], [7, 11 + jaw * 13], [20, 10 + jaw * 12]]), 4.4, CHALK); // queixo
    trace(at([[8, 4], [18, 6], [26, 5]]), 4, CHALK); // beiço
    trace(at([[20, 6], [21, 16], [16, 29]]), (t) => 5.6 - t * 3.6, COLOR.white);
    trace(at([[12, 7], [12, 16], [8, 26]]), (t) => 4.6 - t * 3, COLOR.cloud);
    trace(at([[3, -9], [14, -5]]), 2.6, COLOR.ink); dots(at([[10, -3]]), 1.8, COLOR.white); dots(at([[11, -3]]), 0.6, COLOR.grass);
    dots(at([[27, -1]]), 2, COLOR.ink);
    for (const [x, y] of [[-10, -4], [-6, 2], [-13, 3]]) spot(...at([[x, y]])[0]);
  };

  // Marca de garras no lugar em que ele vai cair
  const paintMark = (brush) => {
    for (let i = 0; i < 3; i++) stroke(brush.put, [[10 + i * 11, 2], [5 + i * 11, 12], [3 + i * 11, 19]], (t) => 5 - t * 3, COLOR.grass);
  };

  // Vê o tatu de longe, abaixa e avisa por "warn" segundos, salta por cima dele até "to" e depois corre atrás um pouco, até "until"
  const pinturaTigre = {
    create: ({ x, on, to, until, near = 560, warn = 1.15, air = 0.8, speed = 205 }, ground) => {
      const height = standHeight(ground, { x, on });
      return { x: x - 34, width: 68, height, start: [x, height], to, until, near, warn, air, speed, skin: 'tigre', foot: 0,
        state: 'idle', clock: 0, toward: -1, stride: 0 };
    },
    boxes: ({ state, x, height, toward }) => (
      state === 'leap' || state === 'run' ? [{ x: x + (toward < 0 ? 4 : 22), y: -height - 40, width: 42, height: 30 }] : []
    ),
    step: (item, { hero, ground }, dt) => {
      const clock = item.clock + dt, gap = centerX(item) - hero.x;
      if (item.state === 'idle') {
        if (gap < 60 || gap > item.near || hero.y < -80 || hero.y > item.height + 170) return { ...item, clock };
        return {
          item: { ...item, state: 'warn', clock: 0, foot: floorAt(ground, item.to, item.height + 40) },
          events: [{ type: 'signal', id: 'pintura-rosnado' }], // quem rosna é o ouvido do jogo, que o vê no estado "warn"
        };
      }
      if (item.state === 'warn') {
        if (clock < item.warn) return { ...item, clock };
        return { item: { ...item, state: 'leap', clock: 0 }, events: [{ type: 'signal', id: 'pintura-salto', sound: 'whistle' }] };
      }
      if (item.state === 'leap') {
        const share = clock / item.air, x = lerp(item.start[0], item.to, share);
        if (share >= 1) return { ...item, state: 'land', clock: 0, x: item.to - 34, height: item.foot };
        return { ...item, clock, x: x - 34, height: lerp(item.start[1], item.foot, share) + 96 * Exact.sin(share * PI) };
      }
      if (item.state === 'land') return clock > 0.45 ? { ...item, state: 'run', clock: 0, toward: 1 } : { ...item, clock };
      if (item.state === 'run') {
        const x = min(item.until - 34, item.x + item.speed * dt);
        if (x >= item.until - 34) return { ...item, x, state: 'rest', clock: 0 };
        return { ...item, clock, x, height: floorAt(ground, x + 34, item.height + 14), stride: item.stride + dt };
      }
      return { ...item, clock };
    },
    touch: (hero, item, { abilities }) => (isCurled(hero) ? {} : stumbleOver(hero, abilities)),
    draw: (frame, item, stage) => {
      const { lens } = stage, { state, clock, stride, toward } = item, beat = floor(clock * 6);
      const name = {
        idle: 'Sentado', rest: 'Sentado', land: 'Armado', warn: 'Armado', leap: 'Salto', run: floor(stride * 8) % 2 ? 'Corre1' : 'Corre2',
      }[state];
      if ((state === 'warn' || state === 'leap') && beat % 2) {
        const mark = SPRITES.pinturaGarra; frame.blit(mark, lens.column(item.to) - (mark.width >> 1), lens.row(item.foot) - 9);
      }
      if (state === 'leap') dropShadow(frame, stage, centerX(item), item.height, 60);
      const pose = SPRITES[`pinturaTigre${name}`], shake = state === 'warn' && clock > item.warn * 0.5 ? beat % 2 : 0;
      frame.blit(toward < 0 ? mirrorOf(pose) : pose, lens.column(centerX(item)) - (toward < 0 ? CAT.width - CAT.axis : CAT.axis) + shake,
        lens.row(item.height) + SINK - CAT.foot);
    },
  };

  // --- Bichos do caminho ----------------------------------------------------------------------------------------
  // Bicho manso de lombo largo: quem cai nas costas dele quica, e quem vem pelo chão passa na frente sem bater.
  // Com "floats", ele boia parado nessa altura, em vez de pisar no chão
  const pinturaLombo = {
    create: ({ x, to = x, on, floats, frames, rate = 7, speed = 60, power = 620 }, ground) => {
      const { width, height: tall } = SPRITES[frames[0]], height = floats ?? standHeight(ground, { x, on });
      const path = { from: min(x, to), to: max(x, to), toward: to >= x ? 1 : -1, speed };
      return { ...path, x: x - width / 2, width, tall, height, isAfloat: floats !== undefined, frames, rate, power, age: 0, sunk: 0 };
    },
    boxes: ({ x, width, height, tall }) => [{ x: x + width * 0.12, y: -height - tall, width: width * 0.76, height: tall * 0.55 }],
    step: (item, { ground }, dt) => {
      const { from, to, width } = item, age = item.age + dt, sunk = max(0, item.sunk - dt * 5), middle = centerX(item);
      if (from === to) return { ...item, age, sunk };
      const toward = middle > to ? -1 : middle < from ? 1 : item.toward, x = item.x + toward * item.speed * dt;
      return { ...item, age, sunk, toward, x, height: floorAt(ground, x + width / 2, item.height + 14) };
    },
    touch: (hero, item) => {
      if (hero.grounded || hero.vy >= 0 || hero.y < item.height + item.tall * 0.45) return {};
      const flung = { ...hero, ...freed, y: item.height + item.tall, vy: item.power, leapFrom: -Infinity };
      return { hero: flung, item: { ...item, sunk: 1 }, tally: { bounces: 1 }, events: [{ type: 'bounce' }] };
    },
    draw: (frame, item, stage) => {
      const { x, height, width, tall, toward, frames, rate, age, sunk, isAfloat } = item, { lens } = stage;
      if (!isSeen(frame, stage, x, width, 20)) return;
      const picture = frameAt(frames, age, rate), dip = round(sunk * (isAfloat ? 12 : 5) + (isAfloat ? sin(age * 2.2) * 1.4 : 0));
      if (!isAfloat) dropShadow(frame, stage, x + width / 2, height, width * 0.7);
      frame.blit(toward < 0 ? mirrorOf(picture) : picture, lens.column(x), lens.row(height + tall) + SINK + dip);
    },
  };

  // A mão de quatro dedos: enquanto o tatu está nela, o dedo que faltava vai sendo soprado em vermelho. Quem só passa correndo o vê
  // piscar e sumir; quem fica ali "HOLD" segundos, num pulo parado, vê o dedo inteiro, e ela dá o aviso "id", que abre o chão
  const HOLD = 0.3, FORGETS = 0.35; // e quanto do sopro se apaga por segundo, longe dela
  const pinturaMaoRara = {
    create: ({ x, y, id, crumbles }) => ({ x: x - 35, width: 70, height: y - 38, y, id, crumbles, held: 0, clock: 0 }),
    step: (item, { hero }, dt) => {
      if (item.clock > 0) return { ...item, clock: item.clock + dt };
      const isTouching = abs(hero.x - centerX(item)) < 24 && hero.y < item.y + 22 && hero.y > item.y - 48;
      const held = isTouching ? item.held + dt : max(0, item.held - dt * FORGETS), next = { ...item, held };
      if (held >= HOLD) {
        return {
          item: { ...next, clock: dt },
          events: [
            { type: 'signal', id: item.id, sound: 'glow' }, { type: 'crash', at: item.crumbles, sound: 'crumble' },
          ],
        };
      }
      const isNew = isTouching && item.held === 0, sound = { name: 'ember', gain: 0.5, pitch: 1.4 };
      return isNew ? { item: next, events: [{ type: 'signal', id: 'pintura-dedo-pisca', sound }] } : next;
    },
    draw: (frame, { x, y, clock, held }, stage) => {
      const left = stage.lens.column(x), row = stage.lens.row(y) - 38;
      const shown = clock > 0 ? min(3, 2 + floor(clock * 6)) : held > HOLD * 0.55 ? 2 : held > 0 ? 1 : 0;
      frame.blit(SPRITES.pinturaMaoRara, left, row);
      if (shown) frame.blit(SPRITES[`pinturaDedo${shown}`], left, row);
    },
  };

  // Ema que corre de pescoço esticado: quem cai nela quica
  const paintRunner = (phase) => (brush) => {
    const { shape, trace, dots } = easel(brush, 34, 45);
    const legs = [[[[-6, -16], [-20, -8], [-30, -12]], [[2, -16], [16, -9], [26, 0]]],
      [[[-6, -16], [-10, -8], [-16, 0]], [[2, -16], [8, -9], [2, 0]]]][phase];
    legs.forEach((points, i) => trace(points, 3.4, i ? COLOR.log : COLOR.logDark));
    trace([[14, -26], [26, -36], [40, -38], [50, -35]], (t) => 7 - t * 3, COAL); trace([[50, -35], [60, -32]], 2.6, COLOR.log);
    shape([[-31, -28], [-20, -38], [-4, -41], [12, -38], [22, -29], [14, -19], [-6, -15], [-22, -18]], COAL, { lean: 0.3 });
    for (let i = 0; i < 5; i++) trace([[-22 + i * 8, -34], [-28 + i * 8, -26], [-31 + i * 7, -21 + (i % 2) * 2]], 2, COLOR.cloud);
    dots(along([[-20, -36], [-4, -39], [14, -34]], 7), 1.3, COLOR.white); dots([[48, -37]], 1.6, COLOR.white);
    dots([[49, -37]], 0.6, COLOR.ink);
  };
  // Tracajá que boia no último rio, com o casco listrado como o de todo bicho em que se quica. As listras se abrem em leque
  const paintTurtle = (beat) => (brush) => {
    const { shape, trace, dots } = easel(brush, 54, 44), sway = beat ? 5 : -4;
    trace([[-26, -8], [-42, -2 + sway], [-51, 3 + sway]], (t) => 10 - t * 5, COAL);
    trace([[22, -8], [34, 1 - sway], [46, 4 - sway]], (t) => 11 - t * 6, COAL);
    trace([[28, -14], [40, -24], [48, -27]], 9, COAL);
    shape([[40, -20], [42, -32], [53, -36], [63, -29], [65, -23], [53, -18]], COAL, { seed: 2 });
    dots([[45, -31], [50, -21], [60, -22]], 1.7, COLOR.logLight);
    dots([[56, -29]], 2, COLOR.white); dots([[57, -29]], 0.8, COLOR.ink);
    shape([[-42, -7], [-40, -20], [-26, -34], [-4, -40], [18, -35], [33, -21], [36, -7]], OCHRE, { lean: 0.2, seed: 5 });
    for (let i = 0; i < 7; i++) {
      const angle = PI * (0.1 + i * 0.133), tip = [-3 + cos(angle) * 35, -8 - sin(angle) * 28];
      trace([[-3 + cos(angle) * 9, -9 - sin(angle) * 5], tip], (t) => 1.6 + t * 2.4, i % 2 ? COLOR.cloud : COLOR.rockDark);
    }
    trace([[-45, -7], [-3, -4], [39, -7]], 4, CHALK);
    dots(along([[-41, -20], [-26, -35], [-4, -41], [18, -36], [34, -22]], 7), 1.4, COLOR.white);
  };
  // Morcego que voa nas frestas. É vermelho, com o contorno de tabatinga: atrás dele há sempre desenho branco, e ele machuca.
  // Cada asa vai do ombro ao cotovelo e à ponta, e volta pelas duas dobras da pele
  const BAT_WINGS = [
    [[2, -3], [11, -14], [23, -9], [20, 1], [14, -1], [9, 6], [3, 5]], [[2, -4], [12, -7], [22, 1], [22, 13], [15, 7], [9, 11], [3, 6]],
  ];
  const paintBat = (beat) => (brush) => {
    const { shape, trace, dots } = easel(brush, 24, 16);
    for (const way of [-1, 1]) {
      const [shoulder, elbow, tip, foldA, , foldB] = BAT_WINGS[beat].map(([x, y]) => [x * way, y]);
      shape(BAT_WINGS[beat].map(([x, y]) => [x * way, y]), RED);
      for (const bone of [[shoulder, elbow, tip], [elbow, foldA], [elbow, foldB]]) trace(bone, 1.3, COLOR.logLight);
    }
    shape([[-5, -5], [0, -8], [5, -5], [5, 5], [0, 10], [-5, 5]], COLOR.capyDark);
    for (const x of [-4, 4]) trace([[x, -6], [x * 1.3, -12]], (t) => 4 - t * 2, COLOR.capyDark);
    dots([[-2, -3], [3, -3]], 1.4, COLOR.white);
  };
  const living = (name, size, tones, wave) => [0, 1].map((phase) => figure(...size, (brush) => (
    glyph(brush.put, name, { x: size[0] / 2 + (name === 'calango' ? 8 : 2), y: size[1] / 2, size: wave, lean: phase ? 0.12 : -0.12,
      paint: wash(tones, { seed: phase }) })
  ), { seed: 3, wear: 0.06 }));
  const [lizardA, lizardB] = living('calango', [66, 34], OCHRE, 0.8), [fishA, fishB] = living('peixe', [48, 26], CHALK, 0.95),
    [redFishA, redFishB] = living('peixe', [40, 22], OCHRE, 0.8);

  // --- Obstáculos --------------------------------------------------------------------------------------------------
  const spine = ({ trace }, x, y, angle, long) => trace([[x, y], [x + cos(angle) * long, y + sin(angle) * long]], 1.2, COLOR.white);
  // Moita de espinho: riscos de carvão que saem todos do mesmo ponto, de ponta branca
  const paintThorns = (brush) => {
    const { trace } = easel(brush, 14, 20);
    for (let i = 0; i < 9; i++) {
      const angle = PI + (i + 0.5) * (PI / 9), long = 11 + (i % 2) * 5 - abs(i - 4) * 0.3, tip = [cos(angle) * long, sin(angle) * long - 1];
      trace([[cos(angle) * 2, -1], [tip[0] * 0.6, tip[1] * 0.62], tip], (t) => 4.2 - t * 3,
        i % 2 ? COAL : [COLOR.rock, COLOR.rockDark, COLOR.rockDark]);
      trace([[tip[0] * 0.8, tip[1] * 0.8], tip], 1, COLOR.white);
    }
    trace([[-7, -1], [7, -1]], 3.4, COLOR.rockDark);
  };
  // Cabeça-de-frade: bola listrada com um gorro vermelho
  const paintMelon = (brush) => {
    const tools = easel(brush, 13, 22), { shape, dots, trace } = tools;
    shape([[-9, 0], [-11, -8], [-7, -14], [0, -16], [7, -14], [11, -8], [9, 0]], COAL, { seed: 4 });
    for (let i = -2; i <= 2; i++) trace([[i * 4, -14 + abs(i) * 1.6], [i * 5, -7], [i * 4, 0]], 1.2, COLOR.rockDark);
    for (let i = -1; i <= 1; i++) for (const y of [-11, -6, -2]) spine(tools, i * 6 + 1, y + abs(i), -0.8 - i * 0.2, 3);
    shape([[-5, -14], [-3, -19], [3, -19], [5, -14]], RED); dots([[-1, -18], [2, -17]], 0.8, COLOR.white);
  };
  const paintColumn = (brush) => {
    const tools = easel(brush, 17, 42), { trace } = tools;
    trace([[-1, 0], [0, -18], [0, -36]], 10, COAL, { seed: 5 });
    trace([[-2, -12], [-11, -15], [-12, -27]], 7, COAL, { seed: 6 }); trace([[2, -16], [11, -19], [12, -32]], 7, COAL, { seed: 7 });
    for (let y = -5; y > -38; y -= 7) { spine(tools, 4, y, -0.5, 4); spine(tools, -4, y - 3, -2.6, 4); }
    for (const [x, y] of [[-11, -18], [-13, -24], [12, -24], [11, -30]]) spine(tools, x + (x > 0 ? 3 : -3), y, x > 0 ? -0.5 : -2.6, 3);
    for (const [x, y] of [[0, -38], [-12, -29], [12, -34]]) trace([[x - 2, y], [x + 2, y - 1]], 3.6, COLOR.grassLight);
  };
  const paintBoulders = (brush) => {
    const { shape, dots, trace } = easel(brush, 18, 25), pale = [COLOR.rock, COLOR.rockDark, COLOR.rockDark];
    shape([[-15, 0], [-16, -10], [-8, -18], [2, -17], [6, -9], [5, 0]], COAL, { seed: 2 });
    shape([[2, 0], [2, -9], [8, -14], [15, -11], [16, 0]], pale, { seed: 3 });
    trace([[-11, -7], [-6, -13], [0, -12]], 1.6, COLOR.cloud); dots([[-8, -4], [-3, -6], [1, -4], [8, -7], [12, -5]], 1.1, COLOR.cloud);
  };
  // Monte de bolas de barro pintado, que a bola espalha
  const paintHeap = (brush) => {
    const { dots } = easel(brush, 16, 40);
    [[-9, -6], [1, -6], [10, -6], [-5, -14], [5, -14], [-1, -22], [6, -21], [0, -30]].forEach(([x, y], i) => {
      dots([[x, y]], 7, COLOR.ink); dots([[x, y]], 6, i % 3 ? COLOR.log : COLOR.grass);
      dots([[x + 1, y - 2]], 2, i % 3 ? COLOR.logLight : COLOR.grassLight);
      dots([[x - 2, y + 2]], 1.2, COLOR.white);
    });
  };

  // --- Desenhos que fazem parte da história ----------------------------------------------------------------------------
  // Por onde ele entrou: a espiral grande, com pegadas de tatu saindo dela
  const paintGate = (brush) => {
    const ring = (radius) => curve(Array.from({ length: 20 },
      (_, i) => [78 + cos((i * PI) / 10) * radius, 78 + sin((i * PI) / 10) * radius]));
    for (const [radius, tone] of [[74, COLOR.grass], [62, COLOR.log]])
      stroke(brush.put, [...ring(radius), ring(radius)[0]], 5, worn(tone, 0.24, radius));
    glyph(brush.put, 'espiral', { x: 78, y: 78, size: 2.7, paint: worn(COLOR.grassDark, 0.2, 3) });
    for (let i = 0; i < 28; i++) brush.disc(78 + cos((i * PI) / 14) * 68, 78 + sin((i * PI) / 14) * 68, 1.7, COLOR.white);
  };
  // Painel de mãos em negativo, uma por pessoa que passou por ali: [x, y, tamanho, inclinação, cor]. "missing" é o dedo que falta
  const paintHands = (list, missing) => (brush) => list.forEach(([x, y, size, lean, tone], i) => (
    stencil(brush.put, { x, y, size, lean, missing, paint: worn(COLOR[tone], 0.16, x + i), seed: x + i * 3 })
  ));
  const CROWD_A = [
    [34, 44, 1.2, -0.3, 'white'], [92, 34, 1, 0.1, 'grass'], [142, 52, 1.25, 0.25, 'cloud'], [66, 96, 1.05, 0.15, 'log'],
    [118, 108, 1.1, -0.2, 'cloudDark'],
    [190, 32, 0.95, -0.1, 'white'], [178, 100, 1.2, 0.3, 'grass'], [236, 66, 1.15, 0, 'cloud'], [22, 116, 0.8, 0.4, 'cloudDark'],
    [232, 122, 0.85, -0.4, 'log'],
  ];
  const CROWD_B = [
    [30, 56, 1.15, 0.2, 'cloud'], [84, 38, 1.2, -0.15, 'white'], [82, 104, 1, 0.3, 'grass'], [140, 84, 1.25, 0.05, 'white'],
    [138, 26, 0.85, -0.3, 'log'],
    [194, 48, 1.1, 0.25, 'grass'], [190, 100, 0.95, -0.25, 'cloudDark'], [36, 118, 0.9, -0.1, 'cloudDark'],
  ];

  // O dedo que faltava, pintado do toco até a ponta em três vezes
  const paintFinger = (share) => (brush) => {
    const path = [[39, 33], [41, 24], [44, 15]], tip = share * 2, reached = path.filter((_, i) => i <= tip);
    if (tip > 1 && tip < 2) reached.push([lerp(path[1][0], path[2][0], tip - 1), lerp(path[1][1], path[2][1], tip - 1)]);
    stroke(brush.put, reached, 6.4, COLOR.ink); stroke(brush.put, reached, 4.4, COLOR.grass);
    if (share === 1) for (let i = 0; i < 9; i++) brush.disc(44 + brush.jitter(24), 12 + brush.jitter(18), 0.8 + brush.random(),
      i % 3 ? COLOR.grass : COLOR.log);
  };

  // --- O painel do segundo ovo ------------------------------------------------------------------------------------------------
  // A fachada é a pintura nova, de tinta branca e veados vermelhos, já empolada; atrás dela, na câmara, o tatu velho que ela tapou
  const FACADE = { width: 200, height: 62 };
  const paintFacade = (brush) => {
    const { put } = brush, coat = wash(CHALK, { long: 12, seed: 8 });
    for (let y = 0; y < FACADE.height; y++) for (let x = 0; x < FACADE.width; x++) {
      const flake = TINTA_PINTURA.cloud(x + 60, y, 9), hole = flake < 0.24, rim = flake < 0.28;
      put(x, y, hole ? COLOR.soilDark : rim ? COLOR.ink : coat(x, y));
    }
    for (const [x, size, flip] of [[74, 0.72, false], [122, 0.62, false], [166, 0.72, false]])
      glyph(put, 'veado', { x, y: 55, size, flip, paint: worn(COLOR.grass, 0.14, x) });
    for (let x = 4; x < FACADE.width; x += 7) brush.disc(x, 4, 1.4, COLOR.log);
  };
  const paintElderTatu = (brush) => {
    glyph(brush.put, 'tatu', { x: 58, y: 50, size: 1.7, paint: worn(COLOR.grass, 0.3, 4) });
    for (let i = 0; i < 9; i++) brush.disc(38 + i * 5, 26 + abs(i - 4) * 1.6, 1.3, COLOR.white);
  };

  // --- Filhotes ------------------------------------------------------------------------------------------------------------
  // Vão morar no refúgio, que tem outras cores: por isso são pintados só com as que nenhuma fase troca (as dos chapéus)
  const BABY = {
    '#': 'ink', w: 'white', d: 'hatLeatherDark', m: 'hatLeather', l: 'hatLeatherLight', s: 'hatStrawLight', t: 'hatStraw',
    T: 'hatStrawDark', r: 'hatRed', R: 'hatRedDark', g: 'hatGold', G: 'hatGoldDark',
  };
  const babyGlyptodont = (blink) => [
    '......######..........', '....##llmmmm##...##...', '...#lwmmwmmwmm#.#ts#..', '..#lmmmmmmmmmmm##tsss#', '..#mwmmwmmwmmwm#rssss#',
    '.#mmmmmmmmmmmmmdrss#ss', blink ? '.#mwmmwmmwmmwmmdrssss#' : '.#mwmmwmmwmmwmmdrs#ss#', '.#dmmmmmmmmmmmddrsssss',
    '##wdwdwdwdwdwdwdRtssT#', '#ts####tss###tss#####.', '.##...#tss#.#tss#.....', '......####..####......',
  ];
  const babyEma = (step) => [
    '..........####....', '.........#sssm#...', '.........#mw#mgg#.', '.........#mmmm##..', '..........#mm#....', '..........#sm#....',
    '...####...#mm#....',
    '.##slmm##.#sm#....', '#ssmlmmmm##mm#....', '#msslmlmmmmmm#....', '#mmsslmlmmmmm#....', '.#mmsslmmmmm#.....', '..##mmmmmm##......',
    ...(step ? ['....######........', '...#g#..#g#.......', '..#g#...#g#.......', '..#gg#...#gg#.....', '...##.....##......'] : [
      '....######........', '....#g#.#g#.......', '....#g#.#g#.......', '....#gg##gg#......', '.....##..##.......',
    ]),
  ];
  const babyCat = (tail) => [
    ...(tail ? ['..............##..##..', '.##..........#Gt##tG#.', '#dd#.........#tttttt#.']
      : ['..............##..##..', '.............#Gt##tG#.', '.##..........#tttttt#.']),
    tail ? '#gt#.........#t#tt#t#.' : '#dd#.........#t#tt#t#.', '#gt#..#######gtttttt##', '.#gt##gdggdgggtwwddw#.',
    '..#gggggggggggtwRRw#..', '..#gdggdggdgg#twwww#..',
    '..#ggggggggggg#w##w#..', '..#gg#gggg#ggg#w#w#...', '..#gt##ggt##gt##.#....', '..#gt#.#gt#.#gt#......', '...##...##...##.......',
  ];
  const pair = (name, frames) => Object.fromEntries(frames.map((rows, i) => [`${name}${i + 1}`, () => sprite(BABY, rows)]));

  // --- A toca ------------------------------------------------------------------------------------------------------------------
  // Um sol nascendo: leque de arcos em volta da boca, com raios, e a família de tatus passeando por cima da porta. A origem é o meio da
  // boca, no chão, e para cima é negativo
  const paintDen = (brush, { mouth, tall }) => {
    const { put } = brush, red = wash(RED, { long: 16, seed: 4 }), wide = 78, high = 100;
    const ray = (angle, from, to) => [[cos(angle) * wide * from, -sin(angle) * high * from],
      [cos(angle) * wide * to, -sin(angle) * high * to]];
    for (let i = 0; i <= 14; i++) {
      const angle = 0.1 + (i * (PI - 0.2)) / 14;
      stroke(put, ray(angle, 1.06, i % 2 ? 1.15 : 1.21), 7, COLOR.ink);
      stroke(put, ray(angle, 1.07, i % 2 ? 1.14 : 1.2), 4.6, i % 2 ? COLOR.grass : COLOR.log);
    }
    for (let y = 0; y <= high; y++) for (let x = -wide; x <= wide; x++) {
      const away = Math.hypot(x / wide, y / high), turn = (Math.atan2(y / high, x / wide) * 30) % 1;
      if (away > 1) continue;
      const tone = away > 0.975 ? COLOR.ink : away > 0.93 ? COLOR.white : away > 0.905 ? COLOR.ink : away > 0.62 ? red(x + 200, y)
        : away > 0.6 ? COLOR.ink
        : away > 0.53 ? (turn < 0.5 ? COLOR.log : COLOR.logDark) : away > 0.51 ? COLOR.ink : COLOR.rockDark;
      put(x, -y, tone);
    }
    // a boca, com a luz de dentro
    for (let y = 0; y < tall; y++) {
      const half = round(mouth * Math.sqrt(1 - (y / tall) ** 2.6) + sin(y * 0.7));
      for (let i = -half; i <= half; i++) {
        const glow = Math.hypot(i - 4, (y - 22) * 1.1) / 32, edge = half - abs(i);
        put(i, -y, edge < 1 ? COLOR.ink : edge < 3 ? COLOR.cloud : edge < 4 ? COLOR.ink
          : ramp(i + 100, y, glow * 3.2, [COLOR.lampGlow, COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow], 0.6));
      }
    }
    // a família na faixa de cima: quem carrega o lenço vai na frente, os dois filhotes atrás
    for (const [angle, size] of [[0.86, 0.74], [1.5, 0.52], [2.04, 0.46]]) {
      const lean = PI / 2 - angle, x = cos(angle) * wide * 0.7, y = -sin(angle) * high * 0.7;
      glyph(put, 'tatu', { x, y, size, lean, paint: COLOR.white });
      if (size > 0.5) stroke(put, [[x + 13, y - 5], [x + 9, y - 13]], 3, COLOR.grass);
    }
    for (const way of [-1, 1]) glyph(put, 'mao', { x: way * 62, y: -20, size: 0.72, lean: way * 0.2, flip: way > 0, paint: COLOR.cloud });
  };

  addSprites({
    ...Object.fromEntries(Object.entries(CAT_POSES).map(([name, pose]) =>
      [`pinturaTigre${name}`, figure(CAT.width, CAT.height, paintCat(pose), { seed: 14, wear: 0.06 })])),
    pinturaGarra: figure(40, 22, paintMark, { wear: 0 }),
    pinturaCorredora1: figure(98, 48, paintRunner(0), { seed: 15, wear: 0.06 }),
    pinturaCorredora2: figure(98, 48, paintRunner(1), { seed: 15, wear: 0.06 }),
    pinturaTracaja1: figure(124, 58, paintTurtle(0), { seed: 16, wear: 0.06 }),
    pinturaTracaja2: figure(124, 58, paintTurtle(1), { seed: 16, wear: 0.06 }),
    pinturaMorcego1: figure(48, 32, paintBat(0), { seed: 3, wear: 0, ink: 'white' }),
    pinturaMorcego2: figure(48, 32, paintBat(1), { seed: 3, wear: 0, ink: 'white' }),
    pinturaCalango1: lizardA, pinturaCalango2: lizardB, pinturaPeixe1: fishA, pinturaPeixe2: fishB, pinturaPeixinho1: redFishA,
    pinturaPeixinho2: redFishB,
    pinturaEspinhos: figure(29, 22, paintThorns, { wear: 0 }), pinturaCabecaDeFrade: figure(27, 24, paintMelon, { wear: 0.04 }),
    pinturaMandacaru: figure(34, 44, paintColumn, { wear: 0.04 }), pinturaMatacoes: figure(36, 27, paintBoulders, { wear: 0.04 }),
    pinturaBolas: figure(34, 42, paintHeap, { wear: 0 }),
    pinturaPortal: drawing(158, 158, paintGate, 4),
    pinturaMaosA: drawing(270, 150, paintHands(CROWD_A, -1)), pinturaMaosB: drawing(226, 150, paintHands(CROWD_B, -1)),
    pinturaMaoRara: drawing(70, 72, paintHands([[34, 38, 1.2, 0.05, 'white']], 3)),
    pinturaDedo1: drawing(70, 72, paintFinger(0.5), 3), pinturaDedo2: drawing(70, 72, paintFinger(0.8), 3),
    pinturaDedo3: drawing(70, 72, paintFinger(1), 3),
    pinturaFachada: drawing(FACADE.width, FACADE.height, paintFacade), pinturaTatuVelho: drawing(116, 56, paintElderTatu),
    ...pair('pinturaGliptodontinho', [babyGlyptodont(false), babyGlyptodont(true)]),
    ...pair('pinturaEminha', [babyEma(false), babyEma(true)]),
    ...pair('pinturaTigrinho', [babyCat(false), babyCat(true)]),
  });

  return { gadgets: { pinturaTigre, pinturaLombo, pinturaMaoRara }, paintDen };
})();
