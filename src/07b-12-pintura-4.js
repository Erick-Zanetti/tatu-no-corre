/* =====================================================================================================
   A MÃO QUE PINTA: a mão de luz, os traços que ela deixa, o veado em que se monta e a revoada de emas
   A ficha (08c-12) põe esta tabela junto das outras engenhocas.
   ===================================================================================================== */

const MAO_PINTURA = (() => {
  const { abs, floor, max, min, PI, round, sin, cos } = Math;
  const { cell, curve, fill, stroke, along, wash, figure, glyph, outlined } = TINTA_PINTURA;
  const BEAT = 6; // tudo se mexe aos saltos, a 6 desenhos por segundo
  const RED = [COLOR.capyLight, COLOR.capy, COLOR.capyDark];

  // --- Desenhos ------------------------------------------------------------------------------------------------

  // Mão de luz, de duas demãos: um halo de ocre e, por cima, o branco. Na palma, a espiral de quem pintou esta parede
  const HAND = { width: 72, height: 84, x: 34, y: 48 };
  const bright = (paint) => () => {
    const raster = drawing(HAND.width, HAND.height, (brush) => {
      const halo = outlined(outlined(drawing(HAND.width, HAND.height, ({ put }) => paint(put, COLOR.white))(), COLOR.lampGlow), COLOR.log);
      for (let y = 0; y < HAND.height; y++) for (let x = 0; x < HAND.width; x++) if (halo.get(x, y)) brush.put(x, y, halo.get(x, y));
      glyph(brush.put, 'espiral', { x: HAND.x, y: HAND.y + 3, size: 0.42, paint: COLOR.grass });
    })();
    return outlined(raster, COLOR.ink);
  };
  const openHand = (lean) => bright((put, tone) => glyph(put, 'mao', { x: HAND.x, y: HAND.y, size: 1.65, lean, paint: tone }));
  // Dedo indicador esticado para baixo e para a frente, os outros dobrados
  const pointing = (reach) => bright((put, tone) => {
    const place = (points) => points.map(([x, y]) => [x + HAND.x, y + HAND.y]);
    fill(put, curve(place([[-13, -9], [-2, -14], [10, -12], [15, -3], [13, 8], [3, 13], [-9, 11], [-15, 1]])), tone);
    stroke(put, curve(place([[8, 4], [16, 12], [22 + reach, 24 + reach]]), false), (t) => 9 - t * 3, tone);
    stroke(put, curve(place([[-4, 8], [0, 17], [7, 19]]), false), 8, tone);
    stroke(put, curve(place([[12, -8], [21, -6], [24, 2]]), false), 7, tone);
    stroke(put, curve(place([[-6, -8], [-16, -22], [-21, -38]]), false), (t) => 17 - t * 6, tone);
  });

  // Veado a galope: "phase" é o desenho das pernas. O lombo fica 46 px acima dos cascos
  const DEER = { width: 142, height: 112, axis: 63, foot: 107 };
  const GALLOP = [
    [[[-32, -34], [-46, -20], [-58, -10]], [[-26, -32], [-36, -16], [-50, -4]], [[28, -34], [44, -26], [58, -18]],
      [[34, -36], [52, -32], [64, -28]]],
    [[[-32, -34], [-36, -18], [-46, -6]], [[-24, -32], [-22, -16], [-32, -4]], [[26, -34], [34, -18], [30, -4]],
      [[33, -36], [44, -22], [42, -8]]],
    [[[-32, -34], [-22, -20], [-10, -12]], [[-24, -32], [-10, -22], [2, -18]], [[26, -34], [18, -20], [4, -14]],
      [[33, -36], [30, -20], [16, -12]]],
    [[[-32, -34], [-36, -18], [-33, 0]], [[-24, -32], [-22, -16], [-25, 0]], [[26, -34], [30, -18], [27, 0]],
      [[33, -36], [39, -20], [36, 0]]],
  ];
  const paintDeer = (phase) => (brush) => {
    const place = (points) => points.map(([x, y]) => [x + DEER.axis, y + DEER.foot]), put = brush.put, red = wash(RED, { seed: 4 });
    GALLOP[phase].forEach((points, i) => stroke(put, curve(place(points), false), (t) => 8 - t * 4, i % 2 ? red : COLOR.birdDark));
    fill(put, curve(place([
      [-40, -36], [-34, -45], [-10, -46], [16, -45], [32, -50], [42, -64], [47, -74], [56, -80], [70, -74], [72, -68], [60, -65], [54, -56],
      [46, -38],
      [28, -28], [2, -26], [-20, -27], [-36, -28],
    ])), red);
    stroke(put, curve(place([[-38, -40], [-48, -48], [-52, -44]]), false), 4, COLOR.white);
    for (const points of [[[52, -78], [46, -90], [34, -98]], [[47, -89], [52, -97], [50, -103]], [[56, -79], [57, -91], [50, -99]],
      [[57, -89], [66, -98]]]) {
      stroke(put, curve(place(points), false), 2.6, COLOR.log);
    }
    stroke(put, curve(place([[51, -76], [42, -82]]), false), 4, RED[2]);
    const upper = along(place([[-32, -40], [-10, -41], [14, -40], [32, -44]]), 9);
    const lower = along(place([[-26, -33], [-6, -34], [16, -33]]), 11);
    [...upper, ...lower].forEach(([x, y]) => brush.disc(x, y, 1.6, COLOR.white));
    const [eye] = place([[60, -73]]); brush.disc(eye[0], eye[1], 2.4, COLOR.white); put(eye[0] + 1, eye[1], COLOR.ink);
    put(eye[0], eye[1], COLOR.ink);
  };

  // Ema que corre no ar. O lombo, em que se pisa, fica 34 px acima dos pés; o pescoço sobe dali
  const EMA = {
    width: 78, height: 80, axis: 35, back: 37,
    body: [[-29, 10], [-22, 2], [-8, 0], [8, 0], [20, 3], [23, 10], [14, 18], [-4, 20], [-20, 17]],
  };
  const STRIDE = [
    [[[-2, 16], [-14, 26], [-26, 22]], [[4, 16], [16, 24], [26, 32]]], [[[-2, 16], [-8, 26], [-14, 34]], [[4, 16], [8, 26], [2, 34]]],
    [[[-2, 16], [8, 24], [20, 30]], [[4, 16], [-6, 26], [-20, 26]]],
  ];
  // O pescoço erguido, a meia altura e encolhido: abaixa quem está perto do tatu, para ele aparecer. [pescoço, cabeça, bico, olho]
  const NECKS = [
    [[[14, 8], [22, -8], [21, -24], [28, -32]], [[27, -33], [32, -31]], [[33, -31], [41, -28]], [29, -33]],
    [[[14, 8], [24, -3], [25, -13], [31, -18]], [[30, -19], [35, -17]], [[36, -17], [44, -14]], [32, -19]],
    [[[14, 8], [21, 2], [25, -2], [30, -3]], [[29, -3], [34, -1]], [[35, -1], [42, 3]], [31, -3]],
  ];
  const paintEma = (phase, tones, mark, bow) => (brush) => {
    const top = EMA.height - EMA.back, place = (points) => points.map(([x, y]) => [x + EMA.axis, y + top]), { put } = brush,
      coat = wash(tones, { lean: 0.3, seed: 3 }), [neck, head, beak, look] = NECKS[bow];
    STRIDE[phase].forEach((points, i) => stroke(put, curve(place(points), false), 3.4, i ? COLOR.log : COLOR.logDark));
    stroke(put, curve(place(neck), false), (t) => 7 - t * 3, coat);
    stroke(put, curve(place(head), false), 7, coat);
    stroke(put, curve(place(beak), false), 2.6, COLOR.log);
    fill(put, curve(place(EMA.body)), coat);
    for (let i = 0; i < 5; i++) stroke(put, curve(place([[-22 + i * 8, 5], [-28 + i * 8, 12], [-32 + i * 7, 15 + (i % 2) * 3]]), false), 2,
      mark);
    along(place([[-20, 4], [0, 3], [18, 5]]), 7).forEach(([x, y]) => brush.disc(x, y, 1.3, COLOR.white));
    const [eye] = place([look]); brush.disc(eye[0], eye[1], 1.6, COLOR.white); put(eye[0] + 1, eye[1], COLOR.ink);
  };
  const COATS = [
    [[COLOR.rockLight, COLOR.rock, COLOR.rockDark], COLOR.cloud], [RED, COLOR.birdDark],
    [[COLOR.logLight, COLOR.log, COLOR.logDark], COLOR.birdDark],
    [[COLOR.bird, COLOR.birdDark, COLOR.birdDark], COLOR.log],
  ];

  addSprites({
    pinturaMao1: openHand(-0.08), pinturaMao2: openHand(0.08), pinturaMao3: pointing(0), pinturaMao4: pointing(4),
    ...Object.fromEntries(GALLOP.map((_, i) => [`pinturaVeado${i + 1}`,
      figure(DEER.width, DEER.height, paintDeer(i), { seed: 11, wear: 0.1 })])),
    ...Object.fromEntries(COATS.flatMap(([tones, mark], n) => STRIDE.flatMap((_, i) => NECKS.map((__, bow) => (
      [`pinturaEma${n + 1}${'abc'[i]}${bow}`, figure(EMA.width, EMA.height, paintEma(i, tones, mark, bow), { seed: 12 + n, wear: 0.08 })]
    ))))),
  });

  // --- A mão -----------------------------------------------------------------------------------------------------

  // Há quanto tempo o aviso foi dado; negativo enquanto não foi
  const sinceCall = ({ waits, delay = 0 }, signals, time) => (waits ? time - (signals[waits] ?? Infinity) - delay : Infinity);

  // A mão espera parada no ar. Quem passa por ela a acorda: ela dá o aviso "id" e percorre "path", pintando, em "time" segundos.
  // "hover" é a altura em que ela fica acima do chão enquanto espera
  const pinturaMao = {
    create: ({ x, y, tall = 80, width = 34, id, path, time = 0.8, hover = 62 }) => (
      { x: x - width / 2, width, tall, height: y, id, waits: id, path, time, hover, used: -1, age: 0 }
    ),
    boxes: ({ used, x, width, height, tall }) => (used < 0 ? [{ x, y: -height - tall, width, height: tall }] : []),
    step: (item, { signals, time }, dt) => (
      { ...item, age: item.age + dt, used: signals[item.id] === undefined ? -1 : time - signals[item.id] }
    ),
    touch: (hero, { id }) => ({ events: [{ type: 'signal', id, sound: 'glow' }] }),
    draw: (frame, item, { lens }) => {
      const { used, age, path, time, x, width, height, hover } = item, beat = floor(age * BEAT);
      if (used > time + 0.5) return;
      const isPainting = used >= 0, share = clamp(used / time, 0, 1) * (path.length - 1), leg = min(path.length - 2, floor(share));
      const at = isPainting ? path[leg].map((from, n) => lerp(from, path[leg + 1][n], share - leg))
        : [x + width / 2, height + hover + round(sin(beat * 0.5) * 3)];
      const left = lens.column(at[0]), row = lens.row(at[1]) - (isPainting ? round(max(0, used - time) * 90) : 0);
      const pose = SPRITES[isPainting ? `pinturaMao${3 + (beat % 2)}` : `pinturaMao${1 + ((beat >> 2) % 2)}`];
      const [dx, dy] = isPainting ? [HAND.x + 24, HAND.y + 26] : [HAND.x, HAND.y];
      const isFading = used > time + 0.2 && beat % 2;
      shine(frame, left, row, 60);
      if (!isFading) frame.blit(pose, left - dx, row - dy);
      for (let i = 0; i < 9; i++) { // pontos de tinta girando em volta; pintando, respingam
        const angle = (i * PI * 2) / 9 + beat * (isPainting ? 2.1 : 0.24), reach = isPainting ? 10 + cell(i, beat) * 22 : 37 + (i % 2) * 5;
        const a = round(left + cos(angle) * reach), b = round(row + sin(angle) * reach), tone = i % 3 ? COLOR.grass : COLOR.log;
        frame.rect(a - 1, b - 1, 3, 3, COLOR.ink); frame.rect(a, b - 1, 2, 2, isPainting && i % 2 ? COLOR.white : tone);
      }
    },
  };

  // --- Os traços ---------------------------------------------------------------------------------------------------

  // Altura do traço a "i" px da ponta esquerda
  const lineAt = ({ height, to, arc, width }, i) => {
    const share = clamp(i / width, 0, 1);
    return lerp(height, to, share) + arc * Exact.sin(share * PI);
  };
  // A cor de cada linha do traço, de cima para baixo: na ponta, tinta fresca, que ainda brilha
  const STROKES = {
    pontos: { fresh: COLOR.white, rows: [COLOR.ink, COLOR.grassLight, COLOR.grass, COLOR.grass, COLOR.grass, COLOR.grassDark, COLOR.ink],
      bead: COLOR.white, fringe: 'contas' },
    degrau: { fresh: COLOR.white, rows: [COLOR.ink, COLOR.logLight, COLOR.log, COLOR.log, COLOR.logDark, COLOR.ink], bead: COLOR.grass,
      fringe: 'pente' },
    cobra: { fresh: COLOR.fireCore, rows: [COLOR.ink, COLOR.white, COLOR.white, COLOR.cloud, COLOR.cloud, COLOR.cloudDark, COLOR.ink],
      bead: COLOR.grass, fringe: null },
  };

  // Traço: plataforma fina que cresce da esquerda para a direita depois do aviso, a "pace" px/s, e dura até o fim
  const pinturaTraco = {
    create: ({ x, y, width = 60, to = y, arc = 0, waits = null, delay = 0, pace = 320, skin = 'pontos' }) => (
      { x, width, height: y, to, arc, waits, delay, pace, skin, drawn: 0, stand: y }
    ),
    solid: ({ x, drawn, stand }) => (drawn < 8 ? null : { x, width: drawn, top: stand, through: true }),
    step: (item, { hero, signals, time }) => (
      { ...item, drawn: clamp(sinceCall(item, signals, time) * item.pace, 0, item.width), stand: lineAt(item, hero.x - item.x) }
    ),
    draw: (frame, item, { lens }) => {
      const { rows, bead, fringe, fresh } = STROKES[item.skin], left = lens.column(item.x), isWet = item.drawn < item.width;
      for (let i = 0; i < item.drawn; i++) {
        const row = lens.row(lineAt(item, i)), wet = isWet ? item.drawn - i : Infinity, thin = i < 3 || i > item.width - 4 ? 1 : 0;
        for (let k = thin; k < rows.length - thin; k++) {
          const isEdge = k === thin || k === rows.length - 1 - thin, isFresh = wet < 26 && cell(i, k) > wet / 26;
          const paint = isFresh ? fresh : cell(i + 9, k * 3) > 0.94 ? COLOR.soilDark : rows[k]; // aqui e ali a pedra aparece
          frame.set(left + i, row + k, isEdge ? COLOR.ink : paint);
        }
        const isBead = i % 8 > 2 && i % 8 < 5, isTooth = i % 6 > 1 && i % 6 < 4;
        if (isBead && !thin) for (const k of [2, 3]) frame.set(left + i, row + k, bead);
        if (thin || wet < 14) continue;
        if (fringe === 'contas' && isBead) {
          for (const k of [9, 10]) frame.set(left + i, row + k, COLOR.grass);
          if (i % 8 === 3) frame.set(left + i, row + 13, COLOR.log);
        }
        if (fringe === 'pente' && isTooth) for (let k = 0; k < 5 + (floor(i / 6) % 2) * 3; k++)
          frame.set(left + i, row + rows.length + k, COLOR.logDark);
      }
    },
  };

  // Desenha só as colunas da tela entre "from" e "to": é assim que uma figura vai aparecendo enquanto é pintada
  const blitBetween = (frame, sprite, left, top, from, to) => {
    if (left >= from && left + sprite.width <= to) { frame.blit(sprite, left, top); return; }
    for (let i = max(0, from - left); i < min(sprite.width, to - left); i++) for (let j = 0; j < sprite.height; j++) {
      const color = sprite.get(i, j);
      if (color) frame.set(left + i, top + j, color);
    }
  };

  // --- O veado -------------------------------------------------------------------------------------------------------

  // O lombo do veado pintado fica na altura da beirada: quem corre até ela já cai montado, e é levado a galope até "to", por cima do
  // vazio. Dá para pular lá de cima. Sozinho, ele volta para o começo e espera de novo
  const SEAT = { back: 46, left: 22, right: 92 };
  const pinturaVeado = {
    create: ({ x, y, to, speed = 340, waits, delay = 0.3 }) => (
      { x, width: 112, height: y, home: x, to, speed, waits, delay, state: 'hidden', idle: 0, stride: 0, vx: 0, mounted: false, shift: 0,
        shown: 0 }
    ),
    boxes: ({ state, x, height }) => (
      state === 'hidden' ? [] : [{ x: x + SEAT.left, y: -height - SEAT.back - 26, width: SEAT.right - SEAT.left, height: 40 }]
    ),
    solid: ({ state, x, height, vx }) => (
      state === 'hidden' ? null : { x: x + SEAT.left, width: SEAT.right - SEAT.left, top: height + SEAT.back, through: true, vx }
    ),
    step: (item, { signals, time }, dt) => {
      const shown = min(1, item.shown + (sinceCall(item, signals, time) > -item.delay ? dt / 0.45 : 0));
      if (item.state === 'hidden') return { ...item, shown, state: sinceCall(item, signals, time) < 0 ? 'hidden' : 'ready' };
      if (item.state === 'ready') return { ...item, shown, idle: item.idle + dt };
      if (item.state === 'back') {
        const x = approach(item.x, item.home, item.speed * dt);
        return x === item.home ? { ...item, x, state: 'ready', vx: 0, idle: 0 } : { ...item, x, stride: item.stride + dt, vx: -item.speed };
      }
      if (item.state === 'rest') return item.idle > 1.6 ? { ...item, state: 'back', idle: 0 } : { ...item, idle: item.idle + dt, vx: 0 };
      const vx = min(item.speed, item.vx + 900 * dt), x = min(item.to, item.x + vx * dt);
      if (x < item.to) return { ...item, shown, x, vx, stride: item.stride + dt };
      return { ...item, x, vx: 0, state: 'rest', idle: 0, mounted: false, thrown: item.mounted };
    },
    touch: (hero, item) => {
      const back = item.height + SEAT.back, seat = item.x + (SEAT.left + SEAT.right) / 2;
      if (item.thrown) return { hero: { ...hero, vx: item.speed * 0.9 }, item: { ...item, thrown: false } };
      if (hero.vy > 100) return item.mounted ? { hero: { ...hero, vx: item.vx }, item: { ...item, mounted: false } } : {};
      if (abs(hero.y - back) > 7 || (item.state !== 'ready' && item.state !== 'run')) return {};
      const shift = approach(item.mounted ? item.shift : hero.x - seat, 0, 1.6); // de onde caiu, ele escorrega até o meio do lombo
      return {
        hero: { ...hero, x: seat + shift, y: back, vx: 0, vy: 0, grounded: true, coyote: CONFIG.jump.coyote },
        item: { ...item, state: 'run', mounted: true, shift },
      };
    },
    draw: (frame, item, { lens }) => {
      if (!item.shown) return;
      const isMoving = item.state === 'run' || item.state === 'back', isLeft = item.state === 'back';
      const pose = SPRITES[`pinturaVeado${isMoving ? [1, 2, 3, 2][floor(item.stride * 11) % 4] : 4}`], left = lens.column(item.x + 56),
        row = lens.row(item.height);
      // rastro de pegadas de tinta, que fica no ar
      if (isMoving) for (let i = 1; i < 7; i++) {
        frame.rect(left - (isLeft ? -1 : 1) * (40 + i * 17), row - 4 + (i % 2) * 5, 4 - (i >> 1), 2, i < 4 ? COLOR.capy : COLOR.capyLight);
      }
      const edge = left - (isLeft ? DEER.width - DEER.axis : DEER.axis);
      blitBetween(frame, isLeft ? mirrorOf(pose) : pose, edge, row - DEER.foot, -DEER.width,
        item.shown < 1 ? edge + round(item.shown * DEER.width) : frame.width + DEER.width);
    },
  };

  // --- A revoada ------------------------------------------------------------------------------------------------------

  // Emas pintadas que correm no ar para a direita, uma encostada na outra. "line" é o traçado do voo: nas pontas elas saem da pedra e
  // entram nela. O lombo de todas forma um chão que anda a "speed" px/s
  const GAP = 46;
  const BOW = { neck: 22, low: 48, half: 94 }; // onde fica o pescoço de cada uma, e a que distância do tatu ele se encolhe e se abaixa
  const pinturaRevoada = {
    create: ({ line, waits, pace = 620, speed = 150 }) => (
      { x: line[0][0], width: line.at(-1)[0] - line[0][0], height: line[0][1], line, waits, pace, speed, drawn: 0, stand: line[0][1],
        age: 0, hum: { name: 'rumble', level: 0 } }
    ),
    solid: ({ x, drawn, stand, speed }) => (drawn < 20 ? null : { x, width: drawn, top: stand, through: true, vx: speed }),
    step: (item, { hero, signals, time }) => {
      const age = sinceCall(item, signals, time);
      return { ...item, age, drawn: clamp(age * item.pace, 0, item.width), hum: { name: 'rumble', level: age > 0 ? 0.6 : 0 },
        stand: heightOn(item.line, clamp(hero.x, item.x, item.x + item.width)) };
    },
    draw: (frame, item, { lens, world: { hero } }) => {
      if (item.drawn < 4) return;
      const from = max(0, lens.column(item.x)), to = min(frame.width, lens.column(item.x + item.drawn)), run = item.age * item.speed,
        first = floor(run / GAP);
      for (let n = -1; n * GAP < item.drawn + GAP; n++) {
        const own = n - first, x = item.x + n * GAP + (run % GAP), left = lens.column(x);
        if (left > frame.width + 40 || left < -60) continue;
        const beat = wrap(floor(item.age * 9) + own, 4), hop = [0, 1, 2, 1][beat], near = abs(x + BOW.neck - hero.x),
          sprite = SPRITES[`pinturaEma${wrap(own * 3, 4) + 1}${'abcb'[beat]}${near < BOW.low ? 2 : near < BOW.half ? 1 : 0}`];
        blitBetween(frame, sprite, left - EMA.axis, lens.row(heightOn(item.line, clamp(x, item.x, item.x + item.width))) - EMA.height
          + EMA.back - (hop > 1 ? 1 : 0), from, to);
      }
    },
  };

  return { gadgets: { pinturaMao, pinturaTraco, pinturaVeado, pinturaRevoada }, emaBody: EMA.body };
})();
