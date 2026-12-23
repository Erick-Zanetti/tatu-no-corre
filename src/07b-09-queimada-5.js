/* =====================================================================================================
   BIOMA DA QUEIMADA GRANDE, quinta parte: onde se pisa, a cara das engenhocas, o que nasce sozinho no chão e o abrigo
   ===================================================================================================== */

Object.assign(BIOMA_QUEIMADA, deepFreeze((() => {
  const { drawFarFlame, drawWisp, drawSteam, board, OLD, TILES, STONE, STRAW } = BIOMA_QUEIMADA.kit;

  // --- Plataformas ----------------------------------------------------------------------------------------
  // A beirada de cima é sempre clara, coberta de cinza: nada do fundo tem essa cor
  const slant = ({ width, drop }, x) => Math.round((drop * clamp(x, 0, width)) / width);

  // Tábua chamuscada, com pregos e a ponta em brasa
  const paintPlank = (brush, size) => {
    const burnt = [COLOR.rockLight, COLOR.ember, COLOR.fireDark, COLOR.burrow, COLOR.burrow];
    const whole = [COLOR.rockLight, COLOR.logLight, COLOR.log, COLOR.log, COLOR.logDark];
    for (let x = 0; x < size.width; x++) {
      const y = slant(size, x), tones = x < 3 || x > size.width - 4 ? burnt : whole;
      tones.forEach((tone, k) => brush.put(x, y + k, k && x % 23 === 22 ? COLOR.logDark : tone));
      if (x % 23 === 4 || x % 23 === 18) brush.put(x, y + 2, COLOR.charDark);
      if (brush.chance(0.05)) for (let k = 5; k < 6 + brush.randomInt(4); k++) brush.put(x, y + k, COLOR.logDark); // farpa
    }
  };
  // Telhas de barro em duas fieiras, sobre o caibro
  const paintTiles = (brush, size) => {
    for (let x = -7; x < size.width + 7; x++) {
      const y = slant(size, x), upper = wrap(x, 10), lower = wrap(x + 5, 10);
      const bump = upper < 8 ? Math.round(Math.sin(((upper + 0.5) / 8) * Math.PI) * 2) : 0;
      for (let k = 9; k < 13; k++) brush.put(x, y + k, OLD[k < 10 ? 0 : k < 12 ? 1 : 2]);
      for (let k = 3; k < 9; k++) brush.put(x, y + k, lower > 7 ? COLOR.burrow : TILES[k > 7 || lower < 2 ? 2 : lower > 5 ? 0 : 1]);
      for (let k = 1 - bump; k < 5; k++) {
        brush.put(x, y + k, upper > 7 ? TILES[2] : k === 1 - bump ? COLOR.rockLight : TILES[upper > 5 ? 0 : upper < 2 && k > 2 ? 2 : 1]);
      }
    }
    for (let n = 0; n < size.width / 60; n++) { // telha que caiu: pelo buraco se vê o caibro em brasa
      const x = 14 + brush.randomInt(size.width - 28), y = slant(size, x);
      for (let i = 0; i < 9; i++) {
        [COLOR.ember, COLOR.fireDark, COLOR.burrow, COLOR.burrow, COLOR.burrow].forEach((tone, k) => brush.put(x + i, y + 4 + k, tone));
      }
    }
  };
  // Folha de zinco ondulada, com ferrugem
  const paintZinc = (brush, size) => {
    for (let x = -5; x < size.width + 5; x++) {
      const y = slant(size, x), wave = wrap(x, 6), isRusty = Math.sin(x * 0.07 + size.width) + Math.sin(x * 0.19) > 1.05;
      const body = isRusty ? TILES[wave < 2 ? 2 : 1] : STONE[wave < 2 ? 2 : wave > 3 ? 0 : 1];
      for (let k = 0; k < 7; k++) {
        brush.put(x, y + k, k === 0 ? COLOR.white : k > 5 ? COLOR.rockDark : k < 2 ? STONE[wave < 2 ? 1 : 0] : body);
      }
      for (let k = 7; k < 10; k++) brush.put(x, y + k, OLD[k === 7 ? 0 : 2]);
    }
  };
  // Sapé: feixes de palha amarrados na ripa, com a ponta sapecada
  const paintThatch = (brush, size) => {
    for (let x = -8; x < size.width + 8; x++) {
      const y = slant(size, x), sheaf = wrap(x, 15), long = 12 + Math.round(Math.sin((sheaf / 15) * Math.PI) * 5 + grain(x, 5) * 3);
      for (let k = -2 + (sheaf < 2 ? 1 : 0); k < long; k++) {
        const stalk = grain(x, 9 + (k >> 3)), isTip = k > long - 3;
        const tone = k < 1 ? COLOR.white : isTip ? (grain(x, 2) > 0.8 ? COLOR.ember : COLOR.charDark) : k === 5 ? COLOR.logDark : STRAW[
          sheaf < 2 || stalk < 0.3 ? 2 : stalk > 0.7 ? 0 : 1
        ];
        brush.put(x, y + k, tone);
      }
    }
  };
  // Mata-burro: toras deitadas lado a lado, vistas de topo
  const paintCattleGuard = (brush, { width }) => {
    for (let x = 4; x < width; x += 10) {
      brush.oval(x, 6, 5, 5.4, (distance, across, down) => (
        distance > 0.72 ? (
          across - down > 0.2 ? COLOR.logLight : COLOR.logDark
        ) : distance < 0.1 || (distance > 0.3 && distance < 0.42) ? COLOR.logDark : COLOR.log
      ));
    }
    for (let x = -2; x < width + 2; x++) { brush.put(x, 0, COLOR.rockLight); brush.put(x, 1, COLOR.logLight); }
  };
  const paintBough = (brush, size) => {
    for (let x = -8; x < size.width + 6; x++) { // galho roliço, claro em cima
      const y = slant(size, x) + 2 + Math.round(Math.sin(x * 0.06) * 0.8), thick = 6 - (x > size.width * 0.7 ? 2 : 0);
      for (let k = 0; k < thick; k++) brush.put(x, y + k, k === 0 ? COLOR.logLight : k < thick - 2 ? COLOR.log : COLOR.logDark);
    }
    for (let x = 1; x < size.width; x += 8 + brush.randomInt(6)) {
      paintFoliage(brush, x, 5 + slant(size, x), 10, 5, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], { shine: 0.12 });
    }
    for (let x = 0; x < size.width; x++) { // a cinza assentou nas folhas, e umas ainda queimam
      const y = slant(size, x);
      if (brush.chance(0.76)) brush.put(x, y - (brush.chance(0.3) ? 1 : 0), COLOR.rockLight);
      if (brush.chance(0.09)) {
        brush.put(x, y + 5 + brush.randomInt(7), COLOR.fireLight); brush.put(x + 1, y + 6 + brush.randomInt(7), COLOR.fire);
      }
    }
  };
  // Raízes emaranhadas em cima de um buraco
  const paintRoots = (brush, size) => {
    for (let n = 0; n < 5; n++) for (let x = -6; x < size.width + 6; x++) {
      const y = slant(size, x) + 1 + n * 1.5 + Math.sin(x * (0.12 + n * 0.03) + n * 2.1) * (1.5 + n * 0.7);
      [n ? COLOR.logLight : COLOR.rockLight, COLOR.log, COLOR.logDark].forEach((tone, k) => brush.put(x, y + k, tone));
    }
    for (let x = 4; x < size.width; x += 7 + brush.randomInt(8)) {
      brush.limb([[x, 6], [x + brush.jitter(6), 14 + brush.randomInt(9)]], 2, 1, COLOR.log, COLOR.logDark);
    }
  };
  // Calha de madeira: um dedo d'água corre por cima e pinga nas emendas
  const paintFlume = (brush, size) => {
    for (let x = -4; x < size.width + 4; x++) {
      const y = slant(size, x), isStrap = wrap(x, 34) < 4, water = [COLOR.poolShine, COLOR.poolLight, COLOR.poolMid];
      for (let k = 0; k < 11; k++) {
        const tone = k < 3 ? (
          isStrap && k ? COLOR.logLight : water[k]
        ) : k === 3 ? COLOR.logLight : k > 9 ? (isStrap ? COLOR.rockDark : COLOR.logDark)
          : isStrap ? COLOR.rock : grain(x >> 3, k) > 0.8 ? COLOR.logDark : COLOR.log;
        brush.put(x, y + k, tone);
      }
      if (wrap(x, 34) !== 19) continue;
      for (let k = 0, long = 5 + brush.randomInt(9); k < long; k++) {
        brush.put(x, y + 11 + k, k > long - 3 ? COLOR.poolShine : COLOR.poolLight);
      }
    }
  };
  const paintFallenLog = (brush, size) => {
    for (let x = -3; x < size.width + 3; x++) for (let k = 0; k < 12; k++) {
      const isEnd = x > size.width - 4, ring = k > 1 && k < 10 && k % 4 === 1 ? COLOR.log : COLOR.logLight;
      const bark = k === 0 ? COLOR.rockLight : k < 3 ? COLOR.logLight : k > 9 || grain(x >> 3, k >> 1) > 0.78 ? COLOR.logDark : COLOR.log;
      brush.put(x, slant(size, x) + k, isEnd ? ring : bark);
    }
  };
  // Varal: corda grossa e a roupa que ficou, com a barra pegando fogo. Cada peça é [largura, comprimento, cores, desenho do pano]
  const CLOTHES = [
    [30, 22, ['white', 'rockLight', 'rock'], (i, k) => k % 7 === 0],
    [15, 19, ['hatRedLight', 'hatRed', 'hatRedDark'], (i, k) => (i + k) % 6 === 0],
    [17, 23, ['leafLight', 'leaf', 'leafDark'], (i, k) => k > 6 && (i === 8 || i === 9)],
    [20, 20, ['nestLight', 'nest', 'nestDark'], (i, k) => i % 5 === 2 && k % 5 === 2],
  ];
  const paintClothesline = (brush, size) => {
    for (let n = 0, at = 5; at < size.width - 12; n++) {
      const [wide, long, names, isMark] = CLOTHES[(n + size.width) % CLOTHES.length], tones = names.map((name) => COLOR[name]);
      for (let i = 0; i < Math.min(wide, size.width - at - 3); i++) {
        const end = long - Math.abs(Math.sin(i * 0.9 + n) * 5) - (i % 4 === 0 ? 2 : 0), fold = Math.sin(i * 0.55 + n * 2);
        for (let k = 2; k < end; k++) {
          const cloth = tones[isMark(i, k) || fold < -0.6 ? 2 : fold > 0.4 ? 0 : 1], hem = end - k;
          brush.put(
            at + i, slant(size, at + i) + k, hem < 1.5 ? COLOR.ember : hem < 2.5 ? COLOR.fireDark : hem < 5 ? COLOR.charDark : cloth,
          );
        }
      }
      for (const x of [at + 1, at + wide - 3]) for (let k = -2; k < 4; k++) brush.put(x, slant(size, x) + k, COLOR.logLight); // pregador
      at += wide + 6 + brush.randomInt(4);
    }
    for (let x = -8; x < size.width + 8; x++) {
      brush.put(x, slant(size, x), COLOR.white); brush.put(x, slant(size, x) + 1, x % 4 < 2 ? COLOR.nestLight : COLOR.nestDark);
    }
  };

  // --- Engenhocas ----------------------------------------------------------------------------------------
  const { abs, round, sin } = Math; // à mão, porque são usadas em cada ponto do fogo e do tronco
  // Luz alaranjada em volta de (x, y), mais rala longe dali: "strength" vai de 0 a 1. Em cada tamanho e força, o que ela faz com
  // cada ponto é decidido uma vez só: 0 fora do círculo, 1 dentro dele, 2 pintado
  const halos = new Map();
  const haloOf = (radius, level) => {
    const key = radius * 16 + level;
    if (!halos.has(key)) {
      const size = radius * 2, cells = new Uint8Array(size * size);
      for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
        const near = 1 - Math.hypot(x - radius, y - radius) / radius;
        if (near > 0) cells[y * size + x] = BAYER[(y & 3) * 4 + (x & 3)] < near * level * 2 ? 2 : 1;
      }
      halos.set(key, cells);
    }
    return halos.get(key);
  };
  const GLARE = 90; // até onde vai o clarão na frente do fogo grande, debaixo da terra
  const warm = (frame, { lens, map, world: { fire } }, item, x, y, radius, strength) => {
    const { shade, width, height } = frame, size = radius * 2, cells = haloOf(radius, Math.round(strength * 8)), tint = TINT.fire;
    const left = Math.max(0, x - radius), right = Math.min(width, x + radius), last = Math.min(height, y + radius);
    // debaixo da terra, perto do fogo grande, tudo fica da cor dele: a luz não pode abrir um furo nisso
    const isBuried = map.surface[columnOf(map, centerX(item))] > item.height + 30;
    const edge = fire && isBuried ? lens.column(fire.x) + GLARE : left;
    for (let row = Math.max(0, y - radius); row < last; row++) {
      const shift = (row - y + radius) * size + radius - x, start = row * width;
      for (let column = left; column < right; column++) {
        const at = start + column, cell = cells[shift + column];
        if (!cell || shade[at] > DARK_BITS) continue; // fora do círculo, ou já com um véu por cima
        const isChased = column < edge && shade[at] === 0 && BAYER[(row & 3) * 4 + (column & 3)] < ((edge - column) / GLARE) * 16;
        if (cell > 1 || isChased) shade[at] |= tint;
      }
    }
  };
  // Há escuro em volta de (x, y)? A céu aberto não há o que clarear
  const isGloomy = ({ shade, width, height }, x, y) => [[0, 0], [-36, 0], [36, 0], [0, -36], [0, 30]].some(([dx, dy]) => (
    shade[clamp(y + dy, 0, height - 1) * width + clamp(x + dx, 0, width - 1)] & DARK_BITS
  ));
  // Onde a chama se apoia, coluna por coluna: ela acompanha a ladeira. Em cima do que rola ("isLoose"), a base é reta
  const footOf = ({ x, width, height }, { lens, world }) => {
    const under = floorAt(world.ground, x + width / 2, height + 2), lift = height - under, isLoose = lift > 8;
    const rows = Array.from({ length: Math.round(width) }, (_, i) => {
      const floor = isLoose ? under : floorAt(world.ground, x + i, height + 12);
      return lens.row(Math.abs(floor - under) < 14 ? floor + lift : height);
    });
    return { rows, isLoose };
  };
  // O monte de brasa fica sempre à vista, para se saber de onde o fogo sai
  const drawCoals = (frame, { x, heat }, left, rows, time) => {
    const { fireLight, fire, charDark } = COLOR, last = rows.length - 1, spark = 1.3 - heat * 0.6;
    rows.forEach((row, i) => {
      const heap = Math.round(Math.min(3.4, 1 + Math.min(i, last - i) * 0.4) + Math.sin(i * 1.7 + x) * 0.8);
      for (let k = -1; k < heap; k++) {
        const glow = sin(i * 1.9 + k * 2.6 + time * 3.1) + sin(i * 0.7 - k - time * 2.3);
        frame.set(left + i, row - k, glow > spark ? fireLight : glow > -0.7 ? fire : charDark);
      }
    });
  };
  // Galhos cruzados em cima da brasa: é o que separa o monte que acende da brasa que só ilumina. Cada um vai do pé à ponta,
  // [de, até, altura], em partes da largura
  const TWIGS = deepFreeze([[0.04, 0.8, 12], [0.98, 0.26, 11], [0.36, 0.6, 16]]);
  const TWIG_COAT = deepFreeze(
    [[-1, -1, 'ink'], [2, 0, 'ink'], [0, -2, 'ink'], [0, 2, 'ink'], [0, 1, 'logDark'], [1, 0, 'log'], [0, 0, 'log'], [0, -1, 'logLight']]
  );
  // Os pontos de cada galho, já sem os que ficam cobertos: a conta é feita uma vez só para cada largura de chama
  const twigs = new Map();
  const twigsOf = (width) => {
    if (!twigs.has(width)) twigs.set(width, TWIGS.map(([from, to, tall], n) => {
      const foot = Math.round(from * (width - 1)), across = (to - from) * width, dots = new Map();
      const steps = Math.round(Math.max(Math.abs(across), tall));
      for (const [dx, dy, tone] of TWIG_COAT) for (let step = 0; step <= steps; step++) {
        const x = Math.round(foot + (across * step) / steps) + dx, y = dy - Math.round((tall * step) / steps);
        const lit = tone === 'ink' ? 0 : dy < 0 ? COLOR.fireLight : COLOR.fire;
        dots.set(`${x} ${y}`, { x, y, color: COLOR[tone], lit, isTip: step / steps > 0.84, beat: step * 1.3 + n * 2 });
      }
      return { foot, dots: [...dots.values()] };
    }));
    return twigs.get(width);
  };
  const drawTwigs = (frame, left, rows, time) => twigsOf(rows.length).forEach(({ foot, dots }) => {
    for (const { x, y, color, lit, isTip, beat } of dots) {
      frame.set(left + x, rows[foot] + y, lit && (isTip || sin(beat + time * 2) > 0.94) ? lit : color);
    }
  });
  // Chama que queima de verdade: miolo claro e pontas que se soltam. É a única coisa amarela no caminho. Apagada, solta um fiapo
  // de fumaça
  const drawFlame = (frame, item, stage) => {
    const { lens, time } = stage, left = lens.column(item.x), middle = left + Math.round(item.width / 2);
    const { rows, isLoose } = footOf(item, stage), floor = rows[rows.length >> 1], tall = item.tall * 1.25 * item.heat;
    const heart = Math.round(floor - tall * 0.4);
    if (isGloomy(frame, middle, heart)) shine(frame, middle, heart, 20 + (tall + 14) * item.heat);
    if (item.heat > 0.1) warm(frame, stage, item, middle, heart, 56, 0.5 * item.heat);
    if (item.heat < 0.2) drawWisp(frame, middle, floor - 14, 34, time + item.x);
    if (!isLoose) drawTwigs(frame, left, rows, time);
    if (tall >= 2) {
      drawBlaze(frame, left, rows.length, tall, item.age, (i) => rows[i]);
      for (let n = 0; n < 5; n++) {
        const life = wrap(item.age * 1.3 + n * 0.21, 1), x = left + item.width * (0.2 + 0.15 * n) + Math.sin(life * 7 + n) * 4;
        frame.set(Math.round(x), Math.round(floor - tall * 0.6 - life * 34), life < 0.5 ? COLOR.fireLight : COLOR.fire);
      }
    }
    drawCoals(frame, item, left, rows, time);
  };

  // Tufo de folhas de eucalipto, que pendem em pontas: cada tamanho é pintado uma vez só
  const tufts = new Map();
  const tuftOf = (radius) => {
    if (!tufts.has(radius)) {
      const raster = new Raster(radius * 2 + 1, radius * 2 + 2);
      for (let i = -radius; i <= radius; i++) {
        const curve = Math.sqrt(1 - (i / radius) ** 2), top = -curve * radius * 0.7 - grain(i, radius) * 2.4;
        const tip = curve * radius * 0.4 + grain(i, radius + 7) ** 2 * radius * 0.8 * (0.4 + curve);
        const leaf = (grain(i, 3) - 0.5) * radius * 0.9; // cada fio de folhas pega a luz de um jeito
        for (let j = Math.round(top); j <= tip; j++) {
          const light = i * 0.3 - j * 1.15 + leaf;
          raster.set(radius + i, radius + j, light > radius * 0.55 ? COLOR.leafLight : light > -radius * 0.2 ? COLOR.leaf : COLOR.leafDark);
        }
      }
      tufts.set(radius, raster);
    }
    return tufts.get(radius);
  };
  // A casca lisa do eucalipto, esticada: a coluna é a distância do pé e a linha, o lado (de 0, no claro, a 18, na sombra). Solta em
  // placas compridas e, no pé, está lascada e em brasa. "along" é quanto dela o tronco usa em cada ponto
  const BARK = { from: -6, half: 9 };
  const barks = new Map();
  const barkOf = (tall) => {
    if (barks.has(tall)) return barks.get(tall);
    const raster = new Raster(tall - BARK.from, BARK.half * 2 + 1);
    for (let far = BARK.from; far < tall; far++) for (let side = -BARK.half; side <= BARK.half; side++) {
      const drift = Math.sin(far * 0.031 + side * 0.24) * 2.1 + side * 0.3;
      const plate = Math.sin(far * 0.085 + drift) + Math.sin(far * 0.21 - side * 0.5) * 0.4;
      const knot = Math.hypot((wrap(far + side, 61) - 30) / 4, (side + 1) / 2.2), isTorn = far < 1 + grain(side, 5) * 7 - 4;
      const bark = plate > 0.75 ? 0 : plate > 0.5 ? (far + side) & 1 : plate < -1.05 ? 2 : 1; // 0, placa escura; 1, lisa; 2, clara
      const tone = knot < 1 ? COLOR.logDark : knot < 1.6 ? COLOR.log : [COLOR.log, COLOR.logLight, COLOR.rockLight][bark];
      if (!isTorn) raster.set(far - BARK.from, side + BARK.half, far < 4 && grain(far, side) > 0.55 ? COLOR.ember : tone);
    }
    barks.set(tall, raster);
    return raster;
  };
  // onde, para que lado, tamanho
  const GUM_TUFTS = [[0.7, -13, 7], [0.76, 14, 8], [0.84, -15, 9], [0.9, 12, 9], [0.97, -8, 10], [1, 4, 11]];
  const drawGumTrunk = (frame, { lean, tall, toward }, { footX, footY, sine, cosine, isDown }) => {
    // só enquanto cai é preciso passo fino, para não abrir furo
    const step = lean < 0.02 || lean === 1 ? 1 : 0.5, light = isDown ? 1 : -1, down = abs(sine), bark = barkOf(tall);
    for (let far = BARK.from; far < tall; far += step) {
      const x = footX + sine * far, y = footY - cosine * far, column = Math.floor(far) - BARK.from;
      const half = round(6.4 - (far > 0 ? far / tall : 0) * 1.6 + (far < 9 ? (9 - Math.max(0, far)) * 0.3 : 0));
      if (x < -30 || x > frame.width + 30) continue;
      for (let side = -half; side <= half; side += step) {
        const lit = side * light, patch = bark.get(column, BARK.half - Math.round(lit));
        const shaded = patch === COLOR.logLight ? COLOR.log : patch;
        const tone = lit > half - 1.3 ? COLOR.white : lit > half - 2.4 ? COLOR.rockLight : lit < -half + 2 ? COLOR.logDark : 0;
        if (patch) frame.set(round(x - cosine * side * toward), round(y - down * side), tone || (lit < -half + 4 ? shaded : patch));
      }
    }
  };
  // Eucalipto que tomba: em pé, arde na copa; ao ranger, solta lasca do pé; deitado, é ponte com a casca clara para cima
  const drawGum = (frame, item, { lens, time }) => {
    const angle = (item.lean * Math.PI) / 2, sine = Math.sin(angle) * item.toward, cosine = Math.cos(angle), isDown = item.lean > 0.5;
    const footX = lens.column(item.foot), footY = lens.row(item.height), isInSight = (x) => x > -30 && x < frame.width + 30;
    const place = (far, side) => [footX + sine * far - cosine * side * item.toward, footY - cosine * far - Math.sin(angle) * side];
    const isFlat = item.lean > 0.97; // deitado: nenhum tufo passa da linha em que se pisa, e o galho clareia para se ver no vão
    for (const [far, side, radius] of GUM_TUFTS) {
      const [x, y] = place(item.tall * far, isFlat ? side * 0.7 : side), [rootX, rootY] = place(item.tall * (far - 0.05), 0);
      const row = isFlat ? Math.max(y, footY - 6 + radius * 0.4) : y;
      if (!isInSight(x)) continue;
      for (let t = 0; t < 1; t += 0.08) {
        frame.rect(Math.round(lerp(rootX, x, t)), Math.round(lerp(rootY, row, t)), 2, 2, isFlat ? COLOR.log : COLOR.logDark);
      }
      frame.blit(tuftOf(radius), Math.round(x) - radius, Math.round(row) - radius);
      if (!isFlat) drawFarFlame(frame, Math.round(x), Math.round(y - radius * 0.3), radius * 0.8, radius * 2, time + far * 9);
      else drawWisp(frame, x, row - radius, 22, time + far * 7);
    }
    drawGumTrunk(frame, item, { footX, footY, sine, cosine, isDown });
    if (item.state !== 'warn') return;
    for (let n = 0; n < 9; n++) {
      const life = wrap(item.clock * 2.4 + n / 9, 1), x = footX + Math.round((n - 4) * 3 * (1 + life));
      frame.set(x, footY - Math.round(Math.sin(life * Math.PI) * 13), n % 2 ? COLOR.logLight : COLOR.rockLight);
    }
  };
  // Assoalho podre: as fendas brilham; pisado, treme e cede tábua por tábua
  const drawRottenFloor = (frame, item, { lens, time }) => {
    const left = lens.column(item.x), top = lens.row(item.height), isShaking = item.shaking > 0 && !item.gone;
    for (let i = 0; i < item.width; i++) {
      const plank = Math.floor(i / 12);
      const jolt = isShaking ? Math.round(Math.sin(time * 60 + plank * 2)) : item.gone ? Math.round(grain(plank, 4) * item.gone * 60) : 0;
      for (let k = 0; k < 7; k++) {
        const wood = k === 0 ? COLOR.logLight : k > 5 ? COLOR.burrow : grain((item.x + i) >> 2, k) > 0.7 ? COLOR.charDark : COLOR.log;
        frame.set(left + i, top + k + jolt, i % 12 === 11 ? (k % 3 ? COLOR.fire : COLOR.fireLight) : wood);
      }
    }
  };
  // O sapé que o fogo já comeu: furos com a beira em brasa
  const paintBurntThatch = (brush, size) => {
    paintThatch(brush, size);
    for (let x = 4; x < size.width; x += 11 + brush.randomInt(10)) {
      const wide = 3 + brush.randomInt(4), down = 5 + brush.randomInt(5);
      for (let i = -wide; i <= wide; i++) for (let k = -4; k <= 5; k++) {
        const far = Math.hypot(i / wide, k / 5) + (grain(x + i, k) - 0.5) * 0.3;
        if (far < 1) brush.put(x + i, down + k, far < 0.66 ? 0 : grain(i + 9, k + x) > 0.5 ? COLOR.fireLight : COLOR.ember);
      }
    }
  };
  // O que cede com o peso: pintado uma vez só, solta fagulhas, treme e despenca inteiro
  const SLACK = 12; // o que o desenho passa da plataforma
  const drawLoose = (paint) => {
    const pieces = new Map();
    const pieceOf = (width) => {
      const onto = (brush) => {
        const put = (x, y, color) => brush.put(x + SLACK, y + SLACK, color);
        paint({ ...brush, ...createShapes(put), put }, { width, drop: 0 });
      };
      if (!pieces.has(width)) pieces.set(width, drawing(width + SLACK * 2, SLACK + 44, onto, width)());
      return pieces.get(width);
    };
    return (frame, item, { lens, time }) => {
      const left = lens.column(item.x), top = lens.row(item.height), isShaking = item.shaking > 0 && !item.gone;
      frame.blit(pieceOf(item.width), left - SLACK, top - SLACK + (isShaking ? Math.round(Math.sin(time * 60) * 1.4) : 0));
      for (let n = 0; n < (isShaking ? 10 : 4); n++) {
        const life = wrap(time * 1.4 + n * 0.29, 1), x = left + grain(n, 8) * item.width;
        frame.set(Math.round(x + Math.sin(life * 6 + n) * 3), Math.round(top - life * 20), life < 0.5 ? COLOR.fireLight : COLOR.ember);
      }
    };
  };
  // Rede de varanda: afunda com quem cai nela e joga para cima
  const drawHammock = (frame, item, { lens }) => {
    const left = lens.column(item.x), floor = lens.row(item.height), dip = item.squash > 0 ? Math.sin(item.squash * 25) * 7 : 0;
    const half = item.width / 2;
    for (let i = -9; i <= item.width + 9; i++) {
      const across = clamp((i - half) / half, -1.35, 1.35), row = Math.round(floor - item.tall - 14 + (1 - across * across) * (15 + dip));
      if (Math.abs(across) >= 1) { frame.set(left + i, row, COLOR.nestLight); continue; }
      const stripe = [COLOR.hatRed, COLOR.nestLight, COLOR.nest][(i >> 2) % 3];
      for (let k = 0; k < 6; k++) frame.set(left + i, row + k, k ? stripe : COLOR.white);
      if (i % 4 === 1) for (let k = 6; k < 10; k++) frame.set(left + i, row + k, COLOR.nest); // franja
    }
  };
  // Respiro de vapor: a água do cano encontra a terra quente e sobe em rolos; fraco enquanto espera, engrossa antes de soprar
  const drawVent = (frame, item, { lens, time }) => {
    const isWarning = !item.blowing && item.every - (item.moment ?? 0) < 0.6;
    const tall = item.blowing ? item.tall * Math.min(1, (item.moment ?? 1) * 4 + 0.2) : isWarning ? 44 : 16;
    drawSteam(
      frame, Math.round(lens.column(centerX(item))), lens.row(item.height),
      { tall, width: item.width, time, pace: item.blowing ? 1.5 : 0.5 },
    );
  };
  const drawLantern = (frame, item, stage) => { // lampião de querosene
    const { lens, time } = stage, middle = lens.column(centerX(item)), floor = lens.row(item.height);
    const flame = Math.sin(time * 11) > 0 ? 1 : 0;
    warm(frame, stage, item, middle, floor - 10, item.radius, 0.3);
    const parts = [
      [-4, 3, 9, 4, 'rockDark'], [-3, 12, 7, 9, 'lampGlow'], [-4, 14, 9, 2, 'rock'], [-2, 16, 5, 2, 'rockLight'], [-5, 13, 1, 11, 'rock'],
      [5, 13, 1, 11, 'rock'],
    ];
    for (const [x, up, width, height, tone] of parts) frame.rect(middle + x, floor - up, width, height, COLOR[tone]);
    frame.rect(middle - 1, floor - 9 - flame, 3, 5 + flame, COLOR.fireCore);
  };
  const drawEmbers = (frame, item, stage) => { // monte de brasa: ilumina, não queima
    const { lens, time } = stage, middle = lens.column(centerX(item)), floor = lens.row(item.height);
    warm(frame, stage, item, middle, floor - 10, item.radius, 0.6);
    for (let i = -12; i <= 12; i++) for (let k = -1, top = 5 * (1 - (i / 12.5) ** 2) + grain(i, 3) * 2; k < top; k++) {
      const glow = Math.sin(i * 1.3 + k * 2.1 + time * 2.2) + grain(i + 40, k + 9);
      frame.set(middle + i, floor - k, glow > 1.3 ? COLOR.ember : glow > 0.6 ? COLOR.fire : glow > 0 ? COLOR.fireDark : COLOR.charDark);
    }
  };

  // --- Miudezas que nascem sozinhas ------------------------------------------------------------------------
  const paintTuft = (pen, x, row) => { // moita de capim queimado
    for (let i = 0, count = 4 + pen.randomInt(6); i < count; i++) {
      const lean = pen.jitter(1.1), tall = 4 + pen.randomInt(9), root = x - 6 + pen.randomInt(13), isLit = pen.chance(0.16);
      for (let k = 0; k < tall; k++) {
        pen.put(
          root + lean * k * 0.5, row - k,
          k === tall - 1 && isLit ? COLOR.ember : k > tall * 0.6 ? COLOR.charLight : k > 2 ? COLOR.char : COLOR.charDark,
        );
      }
    }
  };
  const paintTwigs = (pen, x, row) => { // arbusto só de graveto
    for (let i = 0; i < 7; i++) {
      const angle = -Math.PI / 2 + (i - 3) * 0.3 + pen.jitter(0.2), long = 10 + pen.randomInt(12);
      const tip = [x + Math.cos(angle) * long, row + Math.sin(angle) * long];
      pen.limb([[x, row], tip], 2, 1, COLOR.char, COLOR.charDark);
      if (pen.chance(0.6)) pen.limb([tip, [tip[0] + pen.jitter(9), tip[1] - 5]], 1, 1, COLOR.char, COLOR.char);
      if (pen.chance(0.3)) pen.put(...tip, COLOR.ember);
    }
  };
  const paintAsh = (pen, x, row) => { // monte de cinza, com brasa embaixo
    const half = 9 + pen.randomInt(9);
    for (let i = -half; i <= half; i++) for (let k = 0, top = 5 * (1 - (i / half) ** 2); k < top; k++) {
      pen.put(x + i, row - k, k > top - 1.6 ? COLOR.rockLight : k < 1 && pen.chance(0.3) ? COLOR.fire : COLOR.charLight);
    }
  };
  const paintStone = (pen, x, row) => paintLump(pen, x, row - 3, 6 + pen.randomInt(4), 4, STONE);
  const paintPebbles = (pen, x, row) => {
    for (let i = 0; i < 3; i++) {
      paintLump(pen, x - 6 + i * 6 + pen.jitter(3), row - 1, 1.5 + pen.random() * 2.4, 1.6, [COLOR.rock, COLOR.rockDark, COLOR.soilDeep]);
    }
  };
  const paintBrand = (pen, x, row) => { // tição que rolou para dentro
    pen.limb([[x - 8, row - 1], [x + 8, row - 4]], 3, 2, COLOR.char, COLOR.charDark);
    for (let i = 0; i < 6; i++) pen.put(x - 4 + i * 2, row - 2 - (i >> 1), i % 2 ? COLOR.fireLight : COLOR.fire);
  };
  const paintRootlets = (pen, x, row) => { // raiz fina que atravessa o teto
    const long = 5 + pen.randomInt(17);
    for (let k = 0, at = x; k < long; k++) {
      at += pen.jitter(1.2); pen.put(at, row + k, k < long * 0.5 ? COLOR.logLight : COLOR.log);
      if (k < long * 0.4) pen.put(at - 1, row + k, COLOR.logDark);
      if (k === long - 1 && pen.chance(0.2)) pen.put(at, row + long, COLOR.ember);
    }
  };
  const paintWallRoot = (pen, x, row) => { // raiz grossa na parede do fundo
    pen.limb([[x - 30, row + 14], [x - 8, row + 2], [x + 12, row - 6], [x + 34, row - 20]], 4, 2, COLOR.soil, COLOR.soilDark);
    pen.limb([[x - 4, row], [x + 4, row + 12], [x + 2, row + 26]], 2, 1, COLOR.soil, COLOR.soilDark);
  };
  const outdoors = { on: 'top', kind: 'terra' };

  // --- O abrigo: um galpão de pedra, o único telhado inteiro da fazenda. Lá dentro, os bichos que chegaram antes --------------
  const hayHeap = (brush, x, high, half) => {
    for (let i = -half; i <= half; i++) for (let k = 0, top = high * (1 - (i / half) ** 2); k < top; k++) {
      brush.put(x + i, -k - 1, STRAW[k > top - 3 ? 1 : 2]);
    }
  };
  const paintBarnWall = (brush, half, tall) => { // pedra seca, em fiadas desencontradas
    for (let i = -half; i <= half; i++) for (let k = 0; k < tall; k++) {
      const row = Math.floor(k / 9), across = i + ((row * 13) % 22), stone = Math.floor(across / 20), edge = wrap(across, 20);
      const face = (edge > 16 || k % 9 === 8) && grain(stone, row) > 0.3 ? 0 : grain(stone, row + 50) > 0.7 ? 2 : 1;
      brush.put(i, -k, Math.abs(i) > half - 1 ? COLOR.ink : edge === 0 || k % 9 === 0 ? COLOR.rockDark : STONE[face]);
    }
  };
  const paintBarnRoof = (brush, wall) => {
    for (let i = -93; i <= 93; i++) for (let k = 0; k < 34; k++) {
      const row = Math.floor(k / 6), step = wrap(i + row * 5, 10);
      if (Math.abs(i) < 93 - k * 0.55) {
        brush.put(i, -wall - k + 3, k === 33 ? COLOR.rockLight : TILES[step > 8 || k % 6 === 0 ? 2 : step > 5 || k % 6 === 5 ? 0 : 1]);
      }
    }
    board(brush, -76, -wall - 34, 152, 4, TILES); board(brush, -90, -wall + 3, 180, 4, OLD);
  };
  const paintBarnDoor = (brush, mouth, tall) => { // porta em arco, com luz de lampião lá dentro
    for (let k = 0; k < tall; k++) {
      const reach = Math.round(mouth * (k < 34 ? 1 : Math.sqrt(Math.max(0, 1 - ((k - 34) / (tall - 34)) ** 2))));
      for (let i = -reach - 5; i <= reach + 5; i++) {
        const far = Math.hypot(i - 4, (k - 34) * 1.05) / 32;
        const inside = ramp(i, k, far * 2.6, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow, COLOR.burrow], 0.7);
        brush.put(i, -k, Math.abs(i) <= reach ? inside : Math.floor(k / 8) % 2 ? COLOR.rockLight : COLOR.white);
      }
    }
    for (let i = -Math.round(mouth * 0.7); i <= mouth * 0.7; i++) for (let k = 0; k < 5; k++) {
      brush.put(i, -tall - k, k > 3 ? COLOR.white : COLOR.rockLight);
    }
    hayHeap(brush, -22, 20, 11); hayHeap(brush, 21, 15, 13);
    // olhinhos no escuro
    for (const [x, up] of [[-23, 26], [-13, 23], [19, 21], [27, 19]]) for (const side of [0, 4]) brush.put(x + side, -up, COLOR.white);
    for (let k = 0; k < 7; k++) brush.put(4, -tall + 3 + k, COLOR.logDark);
    brush.disc(4, -tall + 14, 4, COLOR.lampGlow); brush.disc(4, -tall + 14, 2, COLOR.lampCore);
  };
  const paintBarn = (brush, { mouth, tall }) => {
    paintBarnWall(brush, 86, 80); paintBarnRoof(brush, 80); paintBarnDoor(brush, mouth, tall);
    for (const x of [-62, 62]) { // óculos na parede, com grade
      brush.oval(x, -52, 9, 11, (distance) => (distance > 0.7 ? COLOR.rockLight : COLOR.burrow));
      board(brush, x - 1, -62, 2, 21); board(brush, x - 8, -52, 17, 2);
    }
    board(brush, 50, -17, 34, 5, STONE); board(brush, 53, -12, 28, 13, STONE); // cocho cheio, que transborda e molha o chão
    for (let i = 0; i < 28; i++) brush.put(53 + i, -18, i % 5 ? COLOR.poolLight : COLOR.poolShine);
    for (let k = 0; k < 15; k++) brush.put(80, -16 + k, COLOR.poolLight);
    for (let i = -90; i <= 90; i++) if (Math.sin(i * 0.31) + Math.sin(i * 0.13 + 1) > -0.4) {
      brush.put(i, 0, (i + 90) % 7 ? COLOR.poolLight : COLOR.poolShine);
    }
  };

  return {
    ledges: {
      tabua: paintPlank, telha: paintTiles, zinco: paintZinc, toras: paintCattleGuard, galho: paintBough,
      raiz: paintRoots,
      calha: paintFlume, tronco: paintFallenLog, varal: paintClothesline,
    },
    skins: {
      fogo: drawFlame, 'queimada-eucalipto': drawGum, 'queimada-assoalho': drawRottenFloor, 'queimada-rede': drawHammock,
      'queimada-vapor': drawVent, 'queimada-lampiao': drawLantern, 'queimada-brasa': drawEmbers,
      'queimada-sape': drawLoose(paintBurntThatch), 'queimada-varal': drawLoose(paintClothesline),
    },
    trims: [
      { ...outdoors, every: 17, odds: 0.62, reach: 12, paint: paintTuft },
      { ...outdoors, every: 96, odds: 0.55, reach: 26, paint: paintTwigs },
      { ...outdoors, every: 131, odds: 0.6, reach: 22, paint: paintAsh },
      { ...outdoors, every: 173, odds: 0.6, reach: 16, paint: paintStone },
      { on: 'floor', every: 34, odds: 0.6, reach: 12, paint: paintPebbles },
      { on: 'floor', every: 118, odds: 0.5, reach: 14, paint: paintBrand },
      { on: 'roof', every: 19, odds: 0.66, reach: 12, room: 40, paint: paintRootlets },
      { on: 'back', every: 74, odds: 0.7, reach: 40, room: 52, paint: paintWallRoot },
    ],
    obstacles: {
      small: ['queimadaToco', 'queimadaLatao', 'queimadaTina'], large: ['queimadaTabuado', 'queimadaTora', 'queimadaCocho'],
      mound: [{ sprite: 'queimadaFardo', breakable: true }, { sprite: 'queimadaCaixote', breakable: true }],
    },
    shelter: paintBarn,
  };
})()));
