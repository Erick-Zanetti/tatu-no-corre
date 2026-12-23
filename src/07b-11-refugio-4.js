/* =====================================================================================================
   REFÚGIO, CANTOS: em que se apoia o ninho de cada fase, e de que ele é feito
   Cada canto lembra o lugar de onde os ovos vieram: a touceira dourada do campo, o toco com samambaia da mata, o aguapé da vereda...
   ===================================================================================================== */

const CANTOS_REFUGIO = (() => {
  const { paintLeaves, paintFern, paintLeaf } = PINCEIS_MATA, { paintBlades } = PINCEIS_REFUGIO, { paintMoss, LEAVES } = TERRA_REFUGIO;
  const { round, floor, sin, cos, min, max, abs, hypot, PI } = Math;
  const pick = (...names) => names.map((name) => COLOR[name]);

  // --- Peças comuns ------------------------------------------------------------------------------------------------

  // Pedra de poucas facetas: "profile" é o contorno, em pontos [x, altura], e "seeds", o centro de cada face
  const paintRock = (brush, x, foot, profile, seeds, [light, middle, dark, crack]) => {
    for (let i = profile[0][0]; i <= profile.at(-1)[0]; i++) for (let up = floor(heightOn(profile, i)); up >= -4; up--) {
      const [near, next] = seeds.map(([a, b, tone]) => (
        { far: hypot(i - a, (up - b) * 1.1), tone, lean: (i - a) * 0.5 + (up - b) * 0.8 }
      )).sort((a, b) => a.far - b.far);
      const isRim = heightOn(profile, i) - up < 1.5, isCrack = next.far - near.far < 1;
      const level = near.tone - near.lean * 0.09 + (grain(i + 90, up + 40) - 0.5) * 0.3;
      brush.put(x + i, foot - up, isRim ? light : isCrack ? crack : ramp(x + i, foot - up, level, [light, middle, dark], 0.4));
    }
  };
  // Haste fina com uma flor redonda na ponta
  const paintPompom = (brush, x, foot, [shift, tall], stem, [light, middle, dark], size = 2.4) => {
    for (let k = 0; k < tall; k++) brush.put(x + shift * (0.45 + 0.55 * (k / tall) ** 1.6), foot - k, stem);
    brush.oval(
      x + shift, foot - tall, size, size, (distance, across, down) => (across - down > 0.5 ? light : across - down < -0.7 ? dark : middle)
    );
  };
  // Cristal em pé: a face clara à direita e a escura à esquerda, com a ponta lascada
  const paintCrystal = (brush, x, foot, tall, wide, lean, [shine, light, middle, dark]) => {
    for (let k = 0; k <= tall; k++) {
      const half = k > tall - wide * 1.4 ? (tall - k) / 1.4 / 2 : wide / 2, middleX = x + lean * k;
      for (let i = -round(half); i <= half; i++) brush.put(
        middleX + i, foot - k, i === -round(half) ? dark : i < half * 0.1 ? middle : i > half - 1.2 ? shine : light
      );
    }
  };

  // --- Os dez apoios --------------------------------------------------------------------------------------------------
  // "lift" é a altura em que o ninho pousa. Todos passam dos lados dele, e nenhum passa da altura do tatu

  const STANDS = {
    // Touceira de capim-dourado, com as flores em bolinha lá no alto
    campo: { lift: 16, paint: (brush, x, foot) => {
      const gold = pick('canaryLight', 'nestLight', 'nest', 'nestDark');
      for (const [shift, tall] of [[-21, 33], [-14, 40], [15, 38], [22, 30], [-25, 24], [26, 22]]) paintPompom(
        brush, x, foot, [shift, tall], COLOR.nest, pick('white', 'birdCream', 'emaLight')
      );
      for (const [count, spread, tall, shade] of [[21, 17, 24, 2], [19, 14, 20, 1], [13, 9, 15, 0]]) for (let i = 0; i < count; i++) {
        const side = (i / (count - 1)) * 2 - 1, long = tall * (1 - side * side * 0.3) * (0.8 + brush.random() * 0.35);
        for (let k = 0; k < long; k++) {
          const t = k / long;
          brush.put(x + side * (6 + t ** 1.5 * spread), foot + 2 - k + t ** 3 * abs(side) * 8, gold[min(3, shade + (t > 0.62 ? 0 : 1))]);
        }
      }
    } },
    // Toco velho, com musgo, samambaia e orelha-de-pau
    mata: { lift: 16, paint: (brush, x, foot) => {
      paintFern(brush, x - 17, foot, 21, LEAVES, { count: 7 }); paintFern(brush, x + 18, foot, 19, LEAVES, { count: 7 });
      for (let i = -19; i <= 19; i++) for (let up = 17; up >= -3; up--) {
        const half = 13 + max(0, 6 - up) ** 1.5 * 0.42;
        if (abs(i) > half) continue;
        const bark = i / half + sin(i * 1.1 + up * 0.08) * 0.35;
        brush.put(x + i, foot - up, bark > 0.75 ? COLOR.logLight : bark > -0.3 ? COLOR.log : COLOR.logDark);
      }
      for (let i = -14; i <= 14; i++) paintMoss(brush, x + i, foot - 17, 11, 47);
      for (const [i, up, size] of [[-13, 9, 5], [-14, 5, 4], [12, 7, 5]]) brush.oval(
        x + i, foot - up, size, 1.6, (distance, across, down) => (down < 0 ? COLOR.fungus : COLOR.moundDark)
      );
    } },
    // Aguapé florido: folhas gordas em volta e as flores lilases
    vereda: { lift: 13, paint: (brush, x, foot) => {
      for (const [i, up, size] of [[-20, 9, 8], [20, 9, 8], [-12, 14, 8], [13, 14, 8], [-24, 4, 7], [25, 4, 7], [0, 8, 9]]) {
        for (let k = 0; k < up; k++) brush.put(x + i * (0.5 + 0.5 * (k / up)), foot - k, COLOR.leafDark);
        brush.oval(
          x + i, foot - up, size, size * 0.62,
          (distance, across, down) => (distance > 0.8 && down > 0 ? COLOR.leafDark : across - down > 0.35 ? COLOR.leafLight : COLOR.leaf)
        );
      }
      for (const [i, up] of [[-19, 22], [20, 20]]) for (const [a, b] of [[0, 0], [-3, 3], [3, 3], [0, 6], [-2, 8], [2, 9], [0, 12]]) {
        for (const [dx, dy] of CROSS) brush.put(x + i + a + dx, foot - up - b + 6 + dy, b > 6 ? COLOR.extra1 : COLOR.extra12);
        brush.put(x + i + a, foot - up - b + 6, b % 3 ? COLOR.white : COLOR.ipeLight);
      }
    } },
    // Pedras chatas empilhadas, com a mão pintada, e sempre-vivas
    serra: { lift: 17, paint: (brush, x, foot) => {
      for (const [shift, tall] of [[-21, 26], [-26, 18], [21, 28], [26, 20], [17, 19]]) paintPompom(
        brush, x, foot, [shift, tall], COLOR.grassDark, pick('white', 'white', 'cloud'), 2
      );
      const quartz = pick('emaLight', 'extra14', 'ema', 'emaDark');
      paintRock(
        brush, x, foot, [[-19, 0], [-18, 6], [-14, 9], [13, 9], [18, 6], [19, 0]], [[-11, 3, 1.4], [1, 5, 0.9], [13, 3, 1]], quartz
      );
      paintRock(brush, x, foot - 8, [[-15, 0], [-14, 7], [-9, 10], [10, 10], [15, 6], [16, 0]], [[-8, 4, 1.2], [7, 5, 0.6]], quartz);
      ['.#.#.#', '.#.#.#', '#.####', '.####.', '..##..'].forEach((line, j) => [...line].forEach((dot, i) => {
        if (dot === '#') brush.put(x - 3 + i, foot - 15 + j, COLOR.hatRedDark);
      }));
    } },
    // Um canteiro de cristais acesos
    gruta: { lift: 14, paint: (brush, x, foot) => {
      const ice = pick('white', 'extra5', 'extra6', 'extra7'), violet = pick('white', 'extra12', 'extra7', 'extra8');
      for (const [i, tall, wide, lean, tones] of [
        [-20, 22, 6, -0.28, ice], [20, 25, 7, 0.24, violet], [-13, 28, 7, -0.12, violet], [14, 20, 6, 0.1, ice], [-25, 13, 5, -0.4, violet],
        [26, 14, 5, 0.42, ice]
      ]) {
        paintCrystal(brush, x + i, foot + 1, tall, wide, lean, tones);
      }
      paintRock(
        brush, x, foot, [[-17, 0], [-15, 9], [-8, 14], [9, 14], [16, 8], [18, 0]], [[-9, 5, 1.2], [3, 9, 0.7], [10, 4, 1.5]],
        pick('extra9', 'extra10', 'extra11', 'extra11')
      );
      for (const [i, tall] of [[-6, 9], [6, 7], [0, 5]]) paintCrystal(brush, x + i, foot + 1, tall, 4, i * 0.02, ice);
    } },
    // Laje molhada, com dois fios de água que escorrem
    canion: { lift: 13, paint: (brush, x, foot) => {
      paintRock(
        brush, x, foot, [[-22, 0], [-20, 8], [-13, 12], [12, 13], [19, 9], [23, 0]],
        [[-14, 4, 1.5], [-3, 8, 0.8], [9, 4, 1.1], [18, 3, 0.7]], pick('rockLight', 'rock', 'rockDark', 'extra10')
      );
      for (let i = -19; i <= 19; i++) if (abs(i + 7) > 3 || i % 2) paintMoss(
        brush, x + i, foot - round(heightOn([[-22, 2], [-20, 8], [-13, 12], [12, 13], [19, 9], [23, 2]], i)), 6, 61
      );
      // claros e escuros, eles se abrem embaixo
      for (const [from, wide] of [[-11, 5], [6, 3]]) for (let k = 0; k <= 12; k++) for (let i = 0; i < wide + (k > 8 ? 1 : 0); i++) {
        const thread = grain(i * 3 + from, (k + i * 5) >> 2);
        brush.put(x + from + i, foot - 12 + k, thread > 0.62 ? COLOR.white : thread > 0.3 ? COLOR.poolLight : COLOR.poolMid);
      }
      for (let i = -15; i < 13; i++) if (abs(i + 1) > 5 && grain(i, 3) > 0.25) brush.put(
        x + i, foot + (i & 1), i % 3 ? COLOR.white : COLOR.poolLight
      );
      paintFern(brush, x + 20, foot - 6, 12, LEAVES, { count: 5 });
    } },
    // Duna pequena, com capim, concha e a marca do vento
    dunas: { lift: 13, paint: (brush, x, foot) => {
      for (let i = -27; i <= 27; i++) {
        const crest = 14 * cos(min(1, abs(i + 2) / 27) * PI * 0.5) ** 0.8;
        for (let up = floor(crest); up >= -4; up--) {
          const level = 0.9 - (i / 27) * 0.8 + sin(i * 0.5 + up * 1.3) * 0.35 + (crest - up < 1.5 ? -1 : (crest - up) * 0.05);
          brush.put(x + i, foot - up, ramp(x + i, foot - up, clamp(level, 0, 2.99), pick('extra13', 'extra14', 'extra15'), 0.5));
        }
      }
      for (const [i, tall] of [[-22, 17], [21, 20], [25, 13]]) paintBlades(
        brush, x + i, foot, tall, pick('nestLight', 'nest', 'nestDark'), 6
      );
      brush.oval(x + 12, foot - 2, 4, 3, (distance, across) => (abs(sin(across * 6)) > 0.6 ? COLOR.extra2 : COLOR.white));
      brush.put(x + 12, foot + 1, COLOR.extra2);
    } },
    // Um pedaço do meteoro: ferro escuro, com ouro nas rachaduras
    meteoro: { lift: 15, paint: (brush, x, foot) => {
      for (const [i, tall, lean] of [[-21, 15, -0.35], [22, 18, 0.3], [-25, 8, -0.5], [27, 9, 0.5]]) paintCrystal(
        brush, x + i, foot + 1, tall, 5, lean, pick('white', 'hatGoldLight', 'hatGold', 'hatGoldDark')
      );
      paintRock(
        brush, x, foot, [[-20, 0], [-19, 7], [-12, 14], [10, 15], [18, 9], [20, 0]],
        [[-13, 4, 1.7], [-4, 11, 0.9], [5, 4, 1.4], [13, 9, 0.8]], pick('hatGoldLight', 'charLight', 'char', 'hatGold')
      );
    } },
    // Toco que o fogo queimou, e que rebrotou
    queimada: { lift: 16, paint: (brush, x, foot) => {
      for (let i = -18; i <= 18; i++) for (let up = 17; up >= -3; up--) {
        const half = 12 + max(0, 6 - up) ** 1.5 * 0.42, jag = 16 + (grain(i >> 1, 5) - 0.5) * 5;
        if (abs(i) > half || up > jag) continue;
        // carvão se abre em lascas
        const crack = sin(i * 1.3 + sin(up * 0.5) * 1.4) > 0.82 || (grain(i >> 2, up >> 1) > 0.86 && up % 5 === 0);
        brush.put(
          x + i, foot - up,
          crack ? COLOR.ink : i > half * 0.5 ? (grain(i, up >> 1) > 0.5 ? COLOR.rockDark : COLOR.charLight)
            : i < -half * 0.4 ? COLOR.soilDeep : COLOR.char
        );
      }
      for (const [i, up, turn] of [
        [-14, 6, -2.5], [-15, 11, -2.2], [-12, 15, -1.9], [13, 5, -0.6], [15, 10, -0.8], [12, 15, -1.2], [-18, 1, -2.8], [18, 1, -0.3]
      ]) {
        for (let k = 0; k < 6; k++) brush.put(x + i + cos(turn) * k, foot - up + sin(turn) * k, COLOR.sprout);
        for (const bend of [-0.55, 0, 0.55]) paintLeaf(
          brush, x + i + cos(turn) * 6, foot - up + sin(turn) * 6, turn + bend, 7, 3, bend > 0 === i > 0 ? COLOR.sproutLight : COLOR.sprout
        );
      }
    } },
    // Vidro de vulcão, preto e roxo, que o musgo já começou a cobrir
    vulcao: { lift: 15, paint: (brush, x, foot) => {
      paintRock(
        brush, x, foot, [[-24, 0], [-21, 9], [-15, 5], [-12, 15], [9, 16], [13, 9], [19, 20], [25, 0]],
        [[-20, 3, 1.6], [-8, 6, 1.9], [0, 12, 1.1], [6, 3, 1.6], [17, 10, 0.9], [21, 4, 1.8]], pick('extra9', 'extra10', 'extra11', 'ink')
      );
      for (const [i, up, long] of [[-3, 9, 5], [18, 15, 6], [-18, 6, 3], [9, 5, 4]]) for (let k = 0; k < long; k++) brush.put(
        x + i + k * 0.5, foot - up + k, k < 2 ? COLOR.white : COLOR.extra12
      );
      for (let i = -13; i <= 11; i++) paintMoss(brush, x + i, foot - 15, 7, 71);
      for (const [i, tall] of [[-23, 8], [-10, 6], [6, 7], [22, 9]]) paintBlades(
        brush, x + i, foot + 1, tall, pick('grassLight', 'grass', 'grassDark'), 6
      );
    } },
  };

  // --- O ninho ------------------------------------------------------------------------------------------------------------

  // De que é feito: palha de três tons e um capricho nas pontas
  const STRAWS = {
    campo: ['nestLight', 'nest', 'nestDark'], mata: ['logLight', 'log', 'logDark'], vereda: ['taboaTip', 'taboaLeaf', 'taboaDark'],
    serra: ['nestLight', 'extra15', 'extra16'], gruta: ['extra5', 'extra6', 'extra7'], canion: ['mist', 'hill', 'hillDark'],
    dunas: ['extra13', 'nest', 'nestDark'], meteoro: ['hatGoldLight', 'hatGold', 'hatGoldDark'],
    queimada: ['logLight', 'charLight', 'char'], vulcao: ['rockLight', 'extra9', 'extra10'],
  };
  const NEST = deepFreeze({ width: 40, height: 20, foot: 17, lip: 9 }); // "foot": a linha do pé; "lip": quanto a beirada da frente sobe

  const paintNest = (look) => {
    const { width, height, foot, lip } = NEST, [light, middle, dark] = pick(...STRAWS[look]), axis = width >> 1;
    const back = new Raster(width, height), front = new Raster(width, height);
    for (let x = -15; x <= 15; x++) {
      const belly = 1 - (x / 15.5) ** 2, bottom = round(-0.5 - (1 - belly) * 4.5);
      const rim = round(-lip + 1.6 * belly ** 0.5), rear = round(-lip - 3.4 * belly ** 0.5);
      for (let y = rear - 1; y < rim; y++) back.set(axis + x, foot + y, y < rear ? COLOR.ink : y < rear + 2 ? middle : COLOR.nestDark);
      for (let y = rim; y <= bottom; y++) { // palha trançada: riscos inclinados de três tons
        const strand = wrap(x * 2 + y * 3 + (y >> 1), 9), isRim = y < rim + 2;
        front.set(axis + x, foot + y, isRim ? (strand < 6 ? light : middle) : strand < 2 ? light : strand < 6 ? middle : dark);
      }
      front.set(axis + x, foot + bottom + 1, COLOR.ink);
    }
    for (const side of [-1, 1]) {
      for (let y = -lip; y < -4; y++) front.set(axis + side * 16, foot + y, COLOR.ink);
      front.set(axis + side * 15, foot - 4, COLOR.ink); front.set(axis + side * 14, foot - 3, COLOR.ink);
      // pontas soltas
      for (const [i, y, long] of [[13, -9, 5], [15, -7, 4], [10, -3, 3]]) for (let k = 0; k < long; k++) front.set(
        axis + side * (i + k), foot + y - round(k * 0.6), k === long - 1 ? light : middle
      );
    }
    return { back, front };
  };

  // --- Desenhos prontos -------------------------------------------------------------------------------------------------------

  const AXIS = 40, FOOT = 50, SIZE = [80, 56]; // onde fica o pé do apoio na imagem dele
  const stands = new Map(), nests = new Map(), keep = (known, key, make) => known.get(key) ?? known.set(key, make()).get(key);
  const standOf = (look) => keep(stands, look, drawing(...SIZE, (brush) => STANDS[look].paint(brush, AXIS, FOOT), 40 + look.length * 7));
  const nestOf = (look) => keep(nests, look, () => paintNest(look));

  // O apoio com o ninho em cima. "between" desenha quem está dentro dele: fica atrás da beirada da frente
  const drawNest = (frame, look, x, foot, { between = () => {}, isFlipped = false } = {}) => {
    const { back, front } = nestOf(look), top = foot - STANDS[look].lift - NEST.foot, stand = standOf(look);
    frame.blit(isFlipped ? mirrorOf(stand) : stand, x - AXIS, foot - FOOT);
    frame.blit(back, x - (NEST.width >> 1), top); between(); frame.blit(front, x - (NEST.width >> 1), top);
  };

  // --- O que se vê atrás dos ninhos ----------------------------------------------------------------------------------------------
  // Uma peça grande por canto, que diz de longe de que fase ele é. O pé fica enterrado, atrás do terreno. "glints" são os pontos que piscam

  const HEART = { width: 180, height: 150, axis: 90, foot: 138 };
  const BACKDROPS = {
    // Lascas de obsidiana, mais altas que o tatu
    vulcao: { glints: [[-31, 66], [-6, 88], [24, 56], [44, 34], [-48, 30]], paint: (brush, x, foot) => {
      const glass = pick('extra9', 'extra10', 'extra11', 'ink');
      for (const [shift, points, seeds] of [
        [-30, [[-16, 0], [-12, 34], [-4, 62], [2, 70], [9, 38], [15, 0]], [[-9, 20, 1.6], [4, 44, 0.8], [6, 12, 1.4], [-3, 52, 1.2]]],
        [32, [[-15, 0], [-9, 30], [-3, 50], [3, 60], [10, 26], [16, 0]], [[-7, 16, 1.7], [4, 34, 0.7], [8, 10, 1.3]]],
        [0, [[-22, 0], [-17, 46], [-9, 78], [-4, 92], [5, 84], [13, 44], [22, 0]],
          [[-13, 26, 1.7], [-8, 64, 1.3], [4, 56, 0.6], [2, 22, 1.2], [14, 18, 0.9]]],
      ]) paintRock(brush, x + shift, foot, points, seeds, glass);
      for (const [i, up, long] of [[-32, 58, 16], [-3, 82, 24], [3, 60, 14], [31, 48, 15]]) for (let k = 0; k < long; k++) {
        if (k % 5) brush.put(x + i + k * 0.4, foot - up + k, k < long * 0.4 ? COLOR.white : COLOR.extra12);
      }
      for (let i = -48; i <= 48; i++) if (brush.get(x + i, foot - 12)) paintMoss(brush, x + i, foot - 13 - round(sin(i * 0.4) * 3), 12, 77);
    } },
    // Árvore que o fogo matou só por fora: do tronco preto saem tufos de folha nova
    queimada: { glints: [], paint: (brush, x, foot) => {
      for (const [from, to, points] of [ // o tronco e os galhos: a grossura no começo e no fim, e por onde passam
        [15, 5, [[-2, 0], [0, 40], [-3, 70], [-14, 104]]], [7, 3, [[-1, 58], [16, 82], [22, 112]]],
        [5, 2, [[-5, 74], [-28, 92], [-38, 94]]], [4, 2, [[14, 80], [32, 88], [38, 100]]],
      ]) {
        const spots = points.map(([i, up]) => [x + i, foot - up]);
        brush.limb(spots, from + 2, to + 2, COLOR.ink, COLOR.ink);
        brush.limb(spots, from, to, COLOR.charLight, COLOR.char);
      }
      for (let k = 0; k < 64; k += 5) brush.put(x - 5 + (k * 7) % 11, foot - k, COLOR.rockDark);
      for (const [i, up, size] of [
        [-8, 30, 7], [9, 44, 8], [-7, 60, 7], [-15, 104, 11], [23, 112, 11], [-37, 96, 9], [38, 101, 9], [8, 22, 6], [-22, 88, 6],
        [27, 88, 6], [-7, 82, 6]
      ]) {
        paintLeaves(
          brush, x + i, foot - up, size, size * 0.72, pick('sproutLight', 'sprout', 'leafDark'),
          { length: 6, width: 3, shine: 0.35, thick: 0.2 }
        );
      }
    } },
    // Ipê novo, amarelo, e um cupinzeiro
    campo: { glints: [], paint: (brush, x, foot) => {
      brush.limb([[x + 26, foot], [x + 24, foot - 30], [x + 31, foot - 58]], 8, 4, COLOR.logLight, COLOR.logDark);
      brush.limb([[x + 24, foot - 32], [x + 8, foot - 60]], 5, 2, COLOR.logLight, COLOR.logDark);
      for (const [i, up, wide, tall] of [[30, 92, 36, 22], [4, 74, 24, 15], [54, 76, 24, 16], [28, 68, 26, 13]]) {
        paintLeaves(
          brush, x + i, foot - up, wide, tall, pick('ipeLight', 'ipe', 'ipeDark'),
          { length: 5, width: 4, shine: 0.25, thick: 0.12, droop: 0.3 }
        );
      }
      paintRock(
        brush, x - 50, foot, [[-20, 0], [-17, 18], [-9, 36], [-2, 44], [6, 38], [14, 20], [20, 0]],
        [[-11, 10, 1.5], [-5, 30, 0.9], [6, 20, 0.7], [12, 6, 1.2], [0, 4, 1.4]], pick('moundLight', 'mound', 'moundDark', 'moundDark')
      );
      for (const [i, up] of [[-52, 24], [-43, 14], [-58, 10]]) brush.oval(x + i, foot - up, 2, 2.4, COLOR.moundDark);
    } },
    // Dois buritis novos
    dunas: { glints: [], paint: (brush, x, foot) => {
      paintPalm(brush, 'palmM', x - 34, foot, 62, pick('leafLight', 'leaf', 'leafDark', 'nestDark'));
      paintPalm(brush, 'palmS', x + 22, foot, 40, pick('leafLight', 'leaf', 'leafDark', 'nestDark'));
      for (const [i, tall] of [[-52, 18], [-16, 22], [6, 16], [40, 20], [58, 15]]) paintBlades(
        brush, x + i, foot - 4, tall, pick('nestLight', 'nest', 'nestDark'), 7
      );
    } },
    // O pedaço maior do meteoro, meio enterrado, com o ouro vivo nas rachaduras
    meteoro: { glints: [[-22, 40], [4, 58], [24, 34], [-8, 26], [36, 50], [-34, 60]], paint: (brush, x, foot) => {
      for (const [i, tall, wide, lean] of [
        [-40, 40, 8, -0.3], [-32, 62, 10, -0.14], [38, 54, 9, 0.18], [46, 34, 7, 0.36]
      ]) paintCrystal(brush, x + i, foot, tall, wide, lean, pick('white', 'hatGoldLight', 'hatGold', 'hatGoldDark'));
      paintRock(
        brush, x, foot, [[-36, 0], [-34, 26], [-24, 48], [-8, 62], [10, 64], [26, 50], [35, 24], [37, 0]],
        [[-26, 16, 1.8], [-18, 42, 1.3], [0, 52, 0.8], [-4, 26, 1.4], [16, 38, 0.6], [24, 14, 1.2], [6, 8, 1.6]],
        pick('rockDark', 'charLight', 'char', 'hatGold')
      );
    } },
  };
  const backdrops = new Map();
  const drawSparkle = (frame, x, y, age) => { // brilho em cruz, que abre e fecha
    const size = age < 0.12 ? 0 : age < 0.24 ? 1 : age < 0.36 ? 2 : age < 0.48 ? 1 : age < 0.6 ? 0 : -1;
    if (size < 0) return;
    for (let k = -size; k <= size; k++) { frame.set(x + k, y, COLOR.white); frame.set(x, y + k, COLOR.white); }
  };
  const refugioCanto = {
    create: ({ x, y, on, look }, ground) => ({
      x: x - HEART.axis, width: HEART.width, height: y ?? standHeight(ground, { x, on }), look, far: true
    }),
    draw: (frame, { x, height, look }, { lens, time }) => {
      const left = lens.column(x), foot = lens.row(height) + SINK + 4, { paint, glints } = BACKDROPS[look];
      const make = drawing(HEART.width, HEART.height, (brush) => paint(brush, HEART.axis, HEART.foot), 60 + look.length);
      frame.blit(keep(backdrops, look, make), left, foot - HEART.foot);
      glints.forEach(([i, up], n) => drawSparkle(frame, left + HEART.axis + i, foot - up, wrap(time + n * 1.37, 3.1 + n * 0.4)));
    },
  };

  return {
    LOOKS: Object.keys(STANDS), liftOf: (look) => STANDS[look].lift, NEST, drawNest, paintCrystal, paintPompom, drawSparkle,
    gadgets: { refugioCanto }
  };
})();
