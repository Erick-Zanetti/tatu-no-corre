/* =====================================================================================================
   O PAREDÃO: o fundo da fase
   Camadas pintadas na mesma pedra, cada uma mais velha e mais apagada que a da frente: a pedra lisa, o teto com o céu de estrelas (só
   aparece em tela alta), as pinturas antigas com o sol e a revoada, os morros de arcos e a mata em cima das faixas de sinais. E os
   desenhos da parede que despertam: os que correm com o tatu na galeria escura e a grande ema de pontos, que a noite acende no voo do fim.
   ===================================================================================================== */

const PAREDAO_PINTURA = (() => {
  const { abs, cos, floor, hypot, max, min, PI, round, sin } = Math;
  const { cell, cloud, curve, fill, stroke, along, worn, glyph, stencil } = TINTA_PINTURA;
  const STONE = [COLOR.extra1, COLOR.extra2, COLOR.extra3, COLOR.extra4, COLOR.extra5, COLOR.extra6, COLOR.extra7, COLOR.extra8];

  // --- Pedra lisa, ao longe ----------------------------------------------------------------------------------
  // Manchas largas, linhas deitadas de arenito, escorridos de umidade que descem do teto e a sombra dele no alto
  const paintStone = (brush) => {
    const { width, height, pixels } = brush;
    const sway = waves(width, [2, 5, 0.1], [5, 2.4, 0.4]), lip = waves(width, [3, 5, 0.3], [7, 3, 0.1], [17, 1.5]),
      drips = new Float32Array(width);
    for (let n = 0; n < 16; n++) {
      const x = brush.randomInt(width), wide = 3 + brush.randomInt(16), strength = 0.3 + brush.random() * 0.6;
      for (let i = -wide; i <= wide; i++) drips[wrap(x + i, width)] += strength * (1 - abs(i) / (wide + 1));
    }
    for (let y = 0; y < height; y++) for (let x = 0, grain = 0; x < width; x++) {
      if (x % 2 === 0) { // o grão é sorteado coluna sim, coluna não: vale para as duas
        const lift = y + sway[x], bed = cloud(x >> 1, lift, 11) * 0.5 + cloud(x, lift * 3, 40, width / 40) * 0.5;
        grain = (cloud(x, y, 80, width / 80) - 0.5) * 1.9 + (bed - 0.5) * 1.1;
      }
      const under = y - 15 - lip[x], shade = under < 0 ? 5.6 : max(0, 1 - under / 62) * 3.2; // a beirada do teto e a sombra embaixo dela
      const wet = drips[x] * max(0, 1 - y / (150 + drips[x] * 90)) * 1.5, speck = cell(x * 3, y * 5) > 0.985 ? 0.9 : 0;
      pixels[y * width + x] = ramp(x, y, 0.8 + grain + shade + (under < 0 ? 0 : wet) + speck, STONE, 0.5);
    }
  };

  // --- O teto da lapa --------------------------------------------------------------------------------------------------
  // Emenda em cima da pedra lisa e só aparece em tela alta: um céu de noite pintado no teto, com estrelas, lua e um caminho de pontos.
  // A beira de baixo tem o mesmo tom da beirada do teto que a pedra lisa já traz
  const paintCeiling = (brush) => {
    const { width, height, put, pixels } = brush, chalk = worn(COLOR.extra2, 0.34, 3), ochre = worn(COLOR.field, 0.3, 7);
    for (let y = 0; y < height; y++) for (let x = 0, grain = 0; x < width; x++) {
      if (x % 2 === 0) grain = (cloud(x, y, 60, width / 60) - 0.5) * 1.7 + (cloud(x, y * 3, 40, width / 40) - 0.5) * 1.2;
      const near = max(0, 1 - (height - y) / 60), speck = cell(x * 3, y * 7) > 0.988 ? 1 : 0;
      pixels[y * width + x] = ramp(x, y, 5.1 + grain + near * 0.9 + speck, STONE, 0.5);
    }
    const star = (x, y, size, paint) => {
      for (let i = 0; i < 4; i++) {
        const angle = (i * PI) / 4 + 0.2, long = i % 2 ? size * 0.6 : size, across = cos(angle) * long, down = sin(angle) * long;
        stroke(put, [[x - across, y - down], [x + across, y + down]], 1.8, paint);
      }
    };
    for (let i = 0; i < 74; i++) {
      const x = brush.randomInt(width), y = 14 + brush.randomInt(height - 60), paint = i % 4 ? chalk : ochre;
      if (i % 3) brush.disc(x, y, 1.2 + brush.random() * 1.2, i % 4 ? COLOR.extra3 : COLOR.field);
      else star(x, y, 4 + brush.random() * 5, paint);
    }
    const river = curve([[0, 230], [180, 196], [400, 236], [640, 178], [880, 214], [1060, 246], [1200, 230]], false);
    for (const side of [-9, 0, 9]) along(river, 11).forEach(([x, y], i) =>
      brush.disc(x + side * 0.4, y + side, side ? 1.3 : 1.9, i % 3 ? COLOR.extra3 : COLOR.field));
    const moon = (x, y) => fill(put, curve([[x - 8, y - 30], [x + 16, y - 24], [x + 30, y], [x + 16, y + 24], [x - 8, y + 30],
      [x + 8, y + 14], [x + 13, y], [x + 8, y - 14]]), chalk);
    moon(330, 120); moon(930, 96);
    glyph(put, 'cobra', { x: 610, y: 120, size: 1.6, paint: ochre }); glyph(put, 'espiral', { x: 1090, y: 150, size: 1.5, paint: ochre });
    glyph(put, 'rodas', { x: 130, y: 110, size: 1.5, paint: ochre });
  };

  // --- Pinturas antigas ------------------------------------------------------------------------------------------
  const paintOld = (brush) => {
    const { put, rowAt } = brush, faint = [COLOR.far, COLOR.farDark, COLOR.fieldLight, COLOR.farDark];
    const old = (name, x, altitude, size, tone = 1, options = {}) => (
      glyph(put, name, { x, y: rowAt(altitude), size, paint: worn(faint[tone], 0.34, x), ...options })
    );
    for (const [x, altitude, size] of [[430, 128, 1.1], [512, 140, 1.25], [604, 130, 1.1], [676, 146, 0.8]])
      old('veado', x, altitude, size);
    old('arvore', 800, 104, 2.4, 2); old('passaro', 760, 226, 0.9, 1); old('passaro', 850, 236, 0.7, 1); old('passaro', 896, 216, 0.8, 1);
    old('espiral', 984, 196, 1.5); old('rodas', 1050, 158, 1.1, 2); old('zigue', 1002, 138, 1.4, 1);
    old('ema', 1130, 118, 1.6, 1); old('ema', 1204, 112, 1.2, 2);
    for (const [x, altitude, size, lean] of [[1290, 190, 1.2, -0.3], [1340, 212, 1.1, 0.1], [1384, 176, 1.25, 0.4],
      [1322, 148, 0.9, -0.1]]) {
      stencil(put, { x, y: rowAt(altitude), size, lean, paint: worn(COLOR.farDark, 0.3, x), seed: x });
    }
    // chuva: uma nuvem de arcos e os tracinhos que caem dela
    for (let ring = 0; ring < 3; ring++) stroke(put, curve([[52, rowAt(196)], [84, rowAt(222 - ring * 7)], [124, rowAt(230 - ring * 8)],
      [170, rowAt(222 - ring * 7)], [206, rowAt(196)]], false), 2.6, worn(COLOR.farDark, 0.34, ring));
    for (let i = 0; i < 36; i++) {
      const x = 60 + (i % 9) * 17, y = rowAt(186 - floor(i / 9) * 20) + (i % 2) * 9;
      stroke(put, [[x, y], [x - 2, y + 9]], 2, worn(COLOR.farDark, 0.3, i));
    }
    along([[250, rowAt(150)], [300, rowAt(176)], [352, rowAt(150)]], 9).forEach(([x, y]) => brush.disc(x, y, 1.6, COLOR.farDark));
    along([[262, rowAt(136)], [300, rowAt(158)], [340, rowAt(136)]], 9).forEach(([x, y]) => brush.disc(x, y, 1.6, COLOR.fieldLight));
  };

  // O sol pintado, com os raios que andam aos saltos, e uma revoada que bate asa
  const moveOld = (frame, { view, rowAt, scroll, time }) => {
    const column = (x, span) => {
      const at = wrap(x - scroll + 100, span) - 100; return at < frame.width ? at : null;
    }, beat = floor(time * 6);
    const sun = column(300, 1400), pose = SPRITES[`pinturaSol${1 + (floor(time * 2) % 3)}`];
    if (sun !== null) frame.blit(pose, sun - (pose.width >> 1), rowAt(192) - (pose.height >> 1));
    for (let i = 0; i < 5; i++) {
      const at = column(floor(beat * 1.4) + i * 26 + 900, 1700), bird = SPRITES[`pinturaPassarinho${1 + ((beat + i) >> 1) % 2}`];
      if (at !== null) frame.blit(bird, at, rowAt(196 + ((i * 37) % 23) + round(sin(beat * 0.3 + i) * 2)));
    }
  };

  // --- Morros de arcos -------------------------------------------------------------------------------------------
  // Cada morro é um leque de arcos, um dentro do outro: cheio, tracejado, de pontos. Tapa o que está atrás com a cor da pedra
  const paintHill = (brush, { x: middle, foot, radius, tall, ink, tones, seed }) => {
    const { put } = brush, gap = 11;
    for (let j = 0; j <= tall; j++) for (let i = -radius; i <= radius; i++) {
      const away = hypot(i / radius, j / tall);
      if (away > 1) continue;
      const deep = (1 - away) * min(radius, tall), band = floor(deep / gap), inside = deep % gap,
        turn = (Math.atan2(j / tall, i / radius) * radius) / 9;
      const x = middle + i, y = foot - j, stone = ramp(wrap(x, brush.width), y,
        0.4 + (cloud(x + seed * 40, y, 30) - 0.5) * 1.6 + (1 - away) * 0.7, tones, 0.5);
      const isDash = inside < 3.4 && turn % 1 < 0.42, isDot = inside < 3 && turn % 0.5 < 0.3; // arco cheio, tracejado, fino, de pontos
      const isInk = band === 0 ? inside < 4 : [isDot, isDash, inside < 2.6][band % 3];
      put(x, y, (isInk && worn(ink, 0.33, seed)(x, y)) || stone);
    }
  };
  const paintHills = (brush) => {
    const { rowAt, width, height, pixels } = brush;
    const far = [COLOR.extra1, COLOR.extra2, COLOR.extra3], near = [COLOR.extra2, COLOR.extra3, COLOR.extra4];
    const rows = [
      { count: 7, foot: 48, ink: COLOR.fieldLight, tones: far, wide: [92, 130], high: [62, 104] },
      { count: 9, foot: 30, ink: COLOR.hillLight, tones: near, wide: [70, 104], high: [34, 66] },
    ];
    rows.forEach(({ count, foot, ink, tones, wide, high }, row) => {
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5 + brush.jitter(0.4)) * width) / count, size = brush.random();
        paintHill(brush, { x: round(x), foot: rowAt(foot), radius: round(lerp(...wide, size)), tall: round(lerp(...high, brush.random())),
          ink, tones, seed: i + row * 10 });
      }
      // o chão em que esta fileira pisa: uma linha torta de tinta e, dali para baixo, pedra
      const sway = waves(width, [3, 2.4, 0.2], [8, 1.6, 0.5]), line = worn(ink, 0.33, row);
      for (let x = 0; x < width; x++) for (let y = rowAt(foot + 3) + round(sway[x]), deep = 0; y < height; y++, deep++) {
        const level = 0.6 + deep / 15 + (cloud(x, y, 30, width / 30) - 0.5) * 1.4; // no pé, o mesmo tom de "below"
        pixels[y * width + x] = (deep < 4 && line(x, y)) || ramp(x, y, level, tones, 0.5);
      }
    });
  };

  // --- Mata e faixas de sinais ----------------------------------------------------------------------------------
  // A linha em que as árvores pintadas pisam e, dali para baixo, faixas de sinais em fileira, uma embaixo da outra
  const paintFrieze = (brush) => {
    const { put, rowAt, width, height, pixels } = brush, base = rowAt(44);
    const sway = waves(width, [2, 6, 0.1], [5, 3, 0.6], [9, 1.5]);
    const line = (x) => base + round(sway[wrap(round(x), width)]);
    const plants = ['mandacaru', 'arvore', 'palmeira', 'arvore', 'mandacaru', 'palmeira', 'arvore'];
    for (let x = 20, i = 0; x < width - 20; x += 64 + brush.randomInt(66), i++) {
      const name = plants[i % plants.length], tone = [COLOR.hill, COLOR.field, COLOR.hillLight][i % 3];
      glyph(put, name, { x, y: line(x) + 2, size: 1.05 + brush.random() * 0.6, flip: brush.chance(0.5), paint: worn(tone, 0.3, i) });
    }
    const tones = STONE.slice(1, 5), earth = worn(COLOR.hill, 0.3);
    const grain = new Float32Array(height); // o grão da pedra, sorteado coluna sim, coluna não: vale para as duas
    for (let x = 0; x < width; x++) {
      const top = line(x);
      if (x % 2 === 0) for (let y = max(0, top - 4); y < height; y++)
        grain[y] = (cloud(x, y, 60, 22) - 0.5) * 1.5 + (cloud(x >> 1, y, 9) - 0.5) * 0.7;
      for (let y = top; y < height; y++) {
        const deep = y - top;
        pixels[y * width + x] = deep < 5 ? earth(x, y) || COLOR.extra3 : ramp(x, y, 1.3 + deep / 90 + grain[y], tones, 0.5);
      }
    }
    // faixas: [altura embaixo da linha, passo, desenho, tamanho, cor]
    const bands = [
      [14, 8, 'ponto', 1.5, COLOR.hillLight], [29, 48, 'zigue', 1, COLOR.field], [52, 38, 'pente', 1, COLOR.hill],
      [66, 8, 'ponto', 1.5, COLOR.hillLight],
      [92, 76, 'veado', 0.5, COLOR.hill], [106, 8, 'ponto', 1.5, COLOR.field], [124, 48, 'zigue', 1, COLOR.hill],
      [156, 54, 'tatu', 0.9, COLOR.field],
      [172, 8, 'ponto', 1.5, COLOR.hill], [196, 38, 'pente', 1, COLOR.field], [214, 48, 'zigue', 1, COLOR.hill],
    ];
    bands.forEach(([deep, step, name, size, tone], n) => {
      const count = round(width / step), paint = worn(tone, 0.4, n * 3 + 1);
      for (let i = 0; i < count; i++) {
        const x = ((i + 0.5) * width) / count, y = line(x) + deep;
        if (name === 'ponto') { if (paint(round(x), y)) brush.disc(x, y, size, tone); } else glyph(put, name, { x, y, size, paint });
      }
    });
  };

  // --- Desenhos soltos do fundo -----------------------------------------------------------------------------------
  const sun = (turn) => () => drawing(132, 132, (brush) => {
    const paint = worn(COLOR.fieldLight, 0.24, 4),
      circle = (radius) => curve(Array.from({ length: 16 }, (_, i) => [66 + cos((i * PI) / 8) * radius, 66 + sin((i * PI) / 8) * radius]));
    for (const radius of [13, 23]) stroke(brush.put, [...circle(radius), circle(radius)[0]], 4, paint);
    brush.disc(66, 66, 5, COLOR.fieldLight);
    for (let i = 0; i < 16; i++) {
      const angle = ((i + turn / 3) * PI) / 8, far = i % 2 ? 60 : 48;
      stroke(brush.put, [[66 + cos(angle) * 32, 66 + sin(angle) * 32], [66 + cos(angle) * far, 66 + sin(angle) * far]], (t) => 5 - t * 2.4,
        paint);
    }
  })();
  const bird = (up) => () => drawing(26, 24, ({ put }) => {
    const paint = worn(COLOR.hillLight, 0.2, 2);
    fill(put, curve([[4, 13], [11, 10], [20, 11], [23, 13], [17, 15], [9, 15]]), paint);
    stroke(put, curve(up ? [[11, 11], [8, 5], [3, 2]] : [[11, 13], [7, 18], [3, 20]], false), 2.4, paint);
    stroke(put, curve(up ? [[14, 11], [16, 5], [21, 2]] : [[14, 13], [16, 19], [20, 21]], false), 2.4, paint);
  })();

  // --- Os que acordam ------------------------------------------------------------------------------------------------
  // Desenho claro na parede da galeria. Dorme apagado até o tatu passar na frente; aí acende e corre com ele, cada um no seu lugar da
  // fila ("lead", em px à frente do tatu), até o fim de "line", onde a luz de fora o desfaz. É só tinta: ninguém encosta nele
  const AWAKE = { width: 58, height: 60, foot: 54, near: 44, fade: 120, top: 390 };
  const sketch = (name, size, tone, wear) => drawing(AWAKE.width, AWAKE.height, ({ put }) => (
    glyph(put, name, { x: AWAKE.width / 2 - 2, y: AWAKE.foot, size, paint: worn(COLOR[tone], wear, 5) })
  ));
  const SLEEPERS = { veado: [0.72, 'white'], ema: [0.8, 'logLight'], tatu: [0.8, 'white'] };
  const pinturaAcorda = {
    create: ({ x, name, lead, line }) => (
      { x: x - AWAKE.width / 2, width: AWAKE.width, height: heightOn(line, x), name, lead, line, vx: 0, age: 0, stride: 0, awake: false,
        hum: { name: 'gallop', level: 0 } }
    ),
    step: (item, { hero }, dt) => {
      const { line, lead, awake } = item, middle = centerX(item), end = line[line.length - 1][0];
      if (!awake) {
        if (abs(hero.x - middle) > AWAKE.near || hero.y > item.height + 30) return item;
        return { item: { ...item, awake: true }, events: [{ type: 'signal', id: 'pintura-acordou', sound: 'glow' }] };
      }
      const goal = min(end, hero.x + lead), vx = approach(item.vx, clamp((goal - middle) * 4, 0, AWAKE.top), 1300 * dt);
      const x = item.x + vx * dt, now = x + AWAKE.width / 2;
      return { ...item, x, vx, height: heightOn(line, now), stride: item.stride + vx * dt, age: item.age + dt,
        hum: { name: 'gallop', level: now < end - AWAKE.fade && vx > 90 ? 0.5 : 0 } };
    },
    draw: (frame, { x, width, height, name, awake, age, vx, stride, line }, { lens }) => {
      const gone = clamp((x + width / 2 - line[line.length - 1][0] + AWAKE.fade) / (AWAKE.fade - 14), 0, 1) * 16, left = lens.column(x);
      if (gone >= 16) return;
      const isRunning = vx > 40, isFresh = awake && age < 0.24, step = floor(stride / 26), pose = isRunning ? `Corre${1 + (step % 2)}` : '';
      const picture = SPRITES[`pintura${awake ? 'Vivo' : 'Dorme'}${name}${pose}`], hop = isRunning ? step % 2 : 0,
        row = lens.row(height) - AWAKE.foot - hop;
      if (awake) shine(frame, left + (width >> 1), row + AWAKE.foot - 18, isFresh ? 72 : 44);
      for (let j = 0; j < picture.height; j++) for (let i = 0; i < picture.width; i++) { // na luz, some em pontilhado
        const color = picture.get(i, j);
        if (color && BAYER[(j & 3) * 4 + (i & 3)] >= gone) frame.set(left + i, row + j, isFresh ? COLOR.white : color);
      }
      if (isRunning) for (let i = 1; i < 6; i++) { // respingos que ficam para trás
        const size = i < 3 ? 2 : 1;
        frame.rect(left + 4 - i * 9, row + AWAKE.foot - 3 - round(cell(i, step) * 16), size, size, i % 2 ? COLOR.cloud : COLOR.log);
      }
    },
  };

  // --- A grande ema ---------------------------------------------------------------------------------------------------
  // No voo do fim a noite acende no paredão, da cauda para o bico, a mãe da revoada, que corre junto com as filhas: um vulto escuro,
  // que tapa as pinturas velhas, cercado de pontos de tabatinga. "from" e "to": de onde até onde da corrida ela vai aparecendo; "at",
  // onde ela passa pelo meio da tela; "drift", o quanto ela fica para trás; "foot", a altura dos pés
  const MOTHER = {
    from: 7770, to: 8290, at: 8420, drift: 0.13, foot: 6, pace: 7, parallax: 0.34, size: 2.6, width: 204, height: 206, axis: 86, back: 108,
  };
  const MOTHER_LEGS = [
    [[[-2, 16], [-14, 26], [-27, 24], [-31, 28]], [[4, 16], [17, 24], [25, 34], [32, 34]]],
    [[[-2, 16], [-4, 27], [-14, 33], [-19, 31]], [[4, 16], [11, 25], [6, 35], [13, 35]]],
    [[[-2, 16], [9, 24], [16, 33], [23, 32]], [[4, 16], [-7, 25], [-19, 27], [-23, 32]]],
  ];
  const paintMother = (legs) => (brush) => {
    const { put } = brush, place = (points) => points.map(([x, y]) => [x * MOTHER.size + MOTHER.axis, y * MOTHER.size + MOTHER.back]);
    const body = place(MAO_PINTURA.emaBody), dark = COLOR.extra7; // a silhueta é a mesma das filhas
    const dotted = (points, gap, radius, tone) => along(points, gap).forEach(([x, y]) => brush.disc(x, y, radius, COLOR[tone]));
    fill(put, curve(body), dark);
    stroke(put, curve(place([[14, 8], [21, -8], [19, -23], [28, -34]]), false), (t) => 24 - t * 10, dark);
    stroke(put, curve(place([[27, -34], [33, -32]]), false), 17, dark);
    legs.forEach((points) => stroke(put, curve(place(points), false), 11, dark));
    legs.forEach((points, i) => dotted(place(points), 9, i ? 2.2 : 1.6, i ? 'white' : 'log'));
    dotted([...body, body[0]], 9, 2.2, 'white');
    dotted(place([[18, 2], [25, -8], [23, -22], [28, -30]]), 9, 2.2, 'white'); dotted(place([[28, -30], [34, -29]]), 8, 2.2, 'white');
    dotted(place([[12, 0], [17, -9], [15, -23], [21, -34], [28, -38]]), 9, 2.2, 'white');
    stroke(put, place([[35, -33], [44, -29]]), (t) => 7 - t * 4, COLOR.log);
    for (let i = 0; i < 5; i++) dotted(place([[-20 + i * 8, 4], [-25 + i * 8, 10], [-28 + i * 7, 15]]), 7, 1.4, i % 2 ? 'log' : 'cloud');
    const [[eyeX, eyeY]] = place([[29, -34]]); brush.disc(eyeX, eyeY, 2.6, COLOR.grassLight);
  };
  const moveMother = (frame, { rowAt, scroll, time }) => {
    const camera = scroll / MOTHER.parallax, share = clamp((camera + frame.width * 0.35 - MOTHER.from) / (MOTHER.to - MOTHER.from), 0, 1);
    if (!share) return;
    const beat = [0, 1, 2, 1][floor(time * MOTHER.pace) % 4], picture = SPRITES[`pinturaMae${beat + 1}`];
    const front = share * (picture.width + 60), top = rowAt(MOTHER.foot) - picture.height - (beat === 1 ? 2 : 0),
      left = round(frame.width * 0.56 + (MOTHER.at - camera - frame.width * 0.5) * MOTHER.drift) - MOTHER.axis;
    for (let j = 0; j < picture.height; j++) for (let i = 0; i < min(picture.width, front); i++) {
      const color = picture.get(i, j), fresh = (front - i) / 60; // o que acabou de acender ainda é só um chuvisco de pontos
      if (!color || (fresh < 1 && cell(i, j) > fresh * fresh)) continue;
      frame.set(left + i, top + j, fresh < 0.7 && cell(j, i) < 0.3 ? COLOR.white : color);
    }
  };

  addSprites({
    pinturaSol1: sun(0), pinturaSol2: sun(1), pinturaSol3: sun(2), pinturaPassarinho1: bird(true), pinturaPassarinho2: bird(false),
    ...Object.fromEntries(MOTHER_LEGS.map((legs, i) => [`pinturaMae${i + 1}`, drawing(MOTHER.width, MOTHER.height, paintMother(legs))])),
    ...Object.fromEntries(Object.entries(SLEEPERS).flatMap(([name, [size, tone]]) => ['', 'Corre1', 'Corre2'].flatMap((pose) => [
      [`pinturaVivo${name}${pose}`, sketch(name + pose, size, tone, 0.1)],
      [`pinturaDorme${name}${pose}`, sketch(name + pose, size, 'cloudDark', 0.36)],
    ]))),
  });

  return { paintCeiling, paintStone, paintOld, moveOld, paintHills, paintFrieze, moveMother, gadgets: { pinturaAcorda } };
})();
