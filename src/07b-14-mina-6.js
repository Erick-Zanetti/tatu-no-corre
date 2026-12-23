/* =====================================================================================================
   BIOMA DA MINA, SEXTA PARTE: quem mora lá
   Morcegos, coruja-buraqueira, sapo, peixe-cego, aranha e tatuzinho-de-jardim; o canário da gaiola e os do respiro, a Mãe-do-Ouro e o
   brilho da casa dela, os cristais que cantam, a balança do ovo de ema e os três filhotes. A ficha da fase junta "gadgets" à tabela
   das engenhocas.
   ===================================================================================================== */

const BICHOS_MINA = (() => {
  const { abs, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math;
  const { gleam, isLit, post, plank, strut, chain, lazy, inked, FAR_WOOD } = ENGENHOCAS_MINA;
  const { paintCrystal, TEAL } = SALOES_MINA, { dither } = DESENHOS_MINA;

  // --- Desenhos em letras ----------------------------------------------------------------------------------------
  const BAT = { '#': 'ink', d: 'moundDark', m: 'mound', w: 'white', u: 'mouth' };
  const bats = {
    minaMorcego1: [
      '##................##', '#d##............##d#', '#dmd##..#..#..##dmd#', '.#dmmd##d##d##dmmd#.', '.#ddmmmdmmmmdmmmdd#.',
      '..#d#dmmwmmwmmd#d#..', '...#.#dmmmmmmd#.#...', '......#dmuumd#......', '.......#dmmd#.......', '........####........',
    ],
    minaMorcego2: [
      '....................', '........#..#........', '.#####.#d##d#.#####.', '#dmmmd##mmmm##dmmmd#', '#ddmmmmmwmmwmmmmmdd#',
      '.#d#dmmmmmmmmmmd#d#.', '..#.##dmmuummd##.#..', '......#dmmmmd#......', '.......######.......', '....................',
    ],
    minaMorcego3: [
      '....................', '........#..#........', '.......#d##d#.......', '......##mmmm##......', '....##dmwmmwmd##....',
      '..##dmmmmmmmmmmd##..', '.#dmmdd#muum#ddmmd#.', '#dmd##.#dmmd#.##dmd#', '#d#.....####.....#d#', '##................##',
    ],
    minaMorcegoDorme: [
      '...#.#...', '...d.d...', '..#dmd#..', '.#dmmmd#.', '#dmdmdmd#', '#dmdmdmd#', '#dmdmdmd#', '#dddmddd#', '.#dmmmd#.', '.#mwmwm#.',
      '..#mum#..',
      '..#d#d#..', '...#.#...',
    ],
  };
  const CANARY = {
    '#': 'ink', k: 'ink', l: 'canaryLight', m: 'canary', d: 'canaryDark', g: 'canaryWing', G: 'canaryWingDark', b: 'finchBeak', w: 'white',
  };
  const canaries = {
    minaCanario1: [
      '....####.....', '...#lmmm#....', '..#lmkmmb#...', '..#mmmmmb#...', '.#gmmmmm#....', '.#ggmmmd#....', '#gG#mmdd#....',
      '#G#.#dd#.....', '.#...#.#.....',
    ],
    minaCanario2: [
      '....####..b..', '...#lmmm#bb..', '..#lmmkmb....', '..#mmmmm#bb..', '.#gmmmmm#....', '.#ggmmm#.....', '#gG#mmd#.....',
      '#G#.#dd#.....', '.#...#.#.....',
    ],
    minaCanarioDorme: [
      '.............', '....#####....', '...#lmmmm#...', '..#lmmmkkm#..', '..#gmmmmbb#..', '.#gggmmmm#...', '#gG#mmmdd#...',
      '#G#.#ddd#....', '.#...#.#.....',
    ],
    minaCanarioVoa1: [
      '....##.........', '...#gG#........', '...#ggG#..###..', '...#gggG##lmm#.', '.##.#gggmmmkmb.', '#GG##mmmmmmmmb.', '.#GGmmmmmmmm#..',
      '..##dmmmmmd#...',
      '....#dddd#.....', '.....####......',
    ],
    minaCanarioVoa2: [
      '...............', '..........###..', '.......###lmm#.', '.##..##mmmmkmb.', '#GG##mmmmmmmmb.', '.#GGmggggmmm#..', '..##gggGmmd#...',
      '...#ggG#dd#....',
      '...#gG##.......', '....##.........',
    ],
    minaCanarinho1: [
      '.....#####.....', '....#lmmmm#....', '...#lmmmmmm#...', '...#mmmwkmm#...', '...#mmmkkmbb#..', '..#lmmmmmmb#...', '.#gglmmmmmm#...',
      '#gGgmmllmmm#...', '#GGgmllllmm#...', '.##gmmllmmd#...', '...#dmmmmd#....', '....#dddd#.....', '.....#b#b#.....', '....#bb#bb#....',
    ],
    minaCanarinho2: [
      '.....#####.....', '....#lmmmm#.b..', '...#lmmmmmmbb..', '...#mmmwkmb#...', '...#mmmkkm#bb..', '.##lmmmmmmbb...', '#gGgmmmmmm#....',
      '#gGGmmllmmm#...', '.#Ggmllllmm#...', '..#gmmllmmd#...', '...#dmmmmd#....', '....#dddd#.....', '.....#b#b#.....', '....#bb#bb#....',
    ],
  };
  const OWL = { '#': 'ink', k: 'ink', d: 'moundDark', m: 'mound', c: 'birdCream', y: 'canary', b: 'finchBeak', w: 'white' };
  const owlBody = [
    '..#dmccccmd#..', '.#dmcmcmcmmd#.', '.#dmmcmcmcmd#.', '.#ddmcmcmmdd#.', '..#dmmcmcmd#..', '...#dmmmmd#...', '....#b##b#....',
    '....#b##b#....',
  ];
  const owls = {
    minaCoruja1: [
      '...########...', '..#dmmmmmmd#..', '.#dmwwmmwwmd#.', '.#mwyywwyywm#.', '.#mwykwwykwm#.', '.#mmwwbbwwmm#.', '.#dmmwbbwmmd#.',
      ...owlBody
    ],
    minaCoruja2: [
      '...########...', '..#dmmmmmmd#..', '.#dmmmmmmmmd#.', '.#mdddmmdddm#.', '.#mwwwwwwwwm#.', '.#mmwwbbwwmm#.', '.#dmmwbbwmmd#.',
      ...owlBody
    ],
    minaCoruja3: [
      '...########...', '..#dmmmmmmd#..', '.#dmmmwwmmww#.', '.#dmmwyywwyy#.', '.#dmmwykwwyk#.', '.#dmmmwwbbww#.', '.#ddmmmwbbwm#.',
      ...owlBody
    ],
  };
  const FROG = { '#': 'ink', k: 'ink', l: 'sproutLight', m: 'sprout', d: 'grassDark', c: 'birdCream', w: 'white' };
  const frogs = {
    minaSapo1: [
      '.......####.....', '......#lwk##....', '....##mmmmmm#...', '..##mllmmmmmm#..', '.#mmlmmmmmddd#..', '#mmmmmmmmcccc#..',
      '#mm#mmmmcccc#...', '#mmd#mmccc##....',
      '.##dm##mm#......', '#mmmm#.#mm#.....', '.####...###.....',
    ],
    minaSapo2: [
      '.......####.....', '......#lmk##....', '....##mmmmmm#...', '..##mllmmmmmm#..', '.#mmlmmmmmddd#..', '#mmmmmmmmccccc#.',
      '#mm#mmmmcccccc#.', '#mmd#mmcccccc#..',
      '.##dm##mm####...', '#mmmm#.#mm#.....', '.####...###.....',
    ],
  };
  const FISH = { '#': 'ink', l: 'taboaLight', m: 'taboaLeaf', d: 'taboaDark' };
  const fishes = {
    minaPeixe1: [
      '#....#####......', '##.##lllmm##....', '#m#mlllmmmmm##..', '.#mmmmmmmmmmmm#.', '#m#mdmmmmmmmm#..', '##.##dddmm##....',
      '#....#####......'
    ],
    minaPeixe2: [
      '.#...#####......', '.#m##lllmm##....', '..#mlllmmmmm##..', '..#mmmmmmmmmmm#.', '..#mdmmmmmmmm#..', '.#m##dddmm##....',
      '.#...#####......'
    ],
  };
  const PILLBUG = { '#': 'ink', k: 'ink', l: 'rockLight', m: 'rock', d: 'rockDark', w: 'white', s: 'moundLight' };
  const bug = (legs) => [
    '......#######.......', '....##lldlldll##....', '..##llmdlmdlmdlm##..', '.#mmmmmdmmdmmdmmdm#.', '#mmmmmmdmmdmmdmmdwk#',
    '#dddddddddddddddddd#', ...legs,
  ];
  const bugs = {
    minaTatuzinho1: bug(['.#s#.#s#.#s#.#s#s#..', '..#...#...#...#.#...']),
    minaTatuzinho2: bug(['..#s#.#s#.#s#.#s##..', '...#...#...#...#....']),
    minaTatuzinhoBola: [
      '....######....', '..##llldll##..', '.#mlldlllldm#.', '.#mmdmllldmm#.', '#mddmmmmdmmld#', '#mmmddmmdmmdm#', '#dmmmmdddmdmm#',
      '#dmmmmmddddmm#', '#ddmmddmmmddd#',
      '.#dddmmmmmdd#.', '.#ddddmmmddd#.', '..##dddddd##..', '....######....',
    ],
  };
  const TORTOISE = {
    '#': 'ink', k: 'ink', w: 'white', d: 'hatLeatherDark', m: 'hatLeather', l: 'hatLeatherLight', g: 'sproutLight', G: 'sprout', u: 'mouth',
    y: 'canary', Y: 'canaryLight',
    o: 'glow', O: 'glowCore', c: 'birdCream',
  };
  const tortoises = {
    minaJabuti1: [
      '..........####......', '.........#yyyy#.....', '.........#yyYO#o....', '....####.#yyyyO#oo..', '..##mllm###gwkg#o...',
      '.#mldlmlm#ggkkg#....', '#mlddmlddm#gggg#....',
      '#dmmddmmdd#guug#....', '#dddddddddd###......', '.#cccccccc#.........', '..#Gg#..#Gg#........', '..####..####........',
    ],
    minaJabuti2: [
      '....................', '..........####......', '.........#yyyy#..o..', '....####.#yyYO#oo...', '..##mllm##yyyyO#ooo.',
      '.#mldlmlm#gwkg#oo...', '#mlddmlddm#kkg#..o..',
      '#dmmddmmdd#ggug#....', '#dddddddddd###......', '.#cccccccc#.........', '.#Gg#..#Gg#.........', '.####..####.........',
    ],
  };
  const EMBER = { '#': 'nestDark', k: 'ink', o: 'glow', y: 'nestLight', Y: 'glowCore', r: 'buritiFruitLight', u: 'buritiFruit' };
  const embers = {
    minaFilha1: [
      '.......#........', '......#o#.......', '......#oo#......', '...#.#oyo#.#....', '..#o##oyyo#o#...', '..#oo#yyyy#oo#..',
      '..#oyyyYYyyyo#..', '.#oyyYYYYYYyyo#.',
      '.#oyYYkYYkYYyo#.', '.#oyYYkYYkYYyo#.', '.#oyYrYYYYrYyo#.', '.#oyyYYuuYYyyo#.', '..#oyyYYYYyyo#..', '...#ooyyyyoo#...',
      '....##oooo##....', '......####......',
    ],
    minaFilha2: [
      '........#.......', '.......#o#......', '..#...#oo#......', '..#o#.#oyo##....', '..#oo#oyyo#o#...', '...#o#yyyy#o#...',
      '..#oyyyYYyyyo#..', '.#oyyYYYYYYyyo#.',
      '.#oyYYYYYYYYyo#.', '.#oyYYkYYkYYyo#.', '.#oyYrYYYYrYyo#.', '.#oyyYuYYuYyyo#.', '..#oyyYuuYyyo#..', '...#ooyyyyoo#...',
      '....##oooo##....', '......####......',
    ],
  };
  const drawn = [
    [BAT, bats], [CANARY, canaries], [OWL, owls], [FROG, frogs], [FISH, fishes], [PILLBUG, bugs], [TORTOISE, tortoises], [EMBER, embers]
  ];
  for (const [legend, drawings] of drawn)
    addSprites(Object.fromEntries(Object.entries(drawings).map(([name, rows]) => [name, () => sprite(legend, rows)])));

  // --- Morcegos ----------------------------------------------------------------------------------------------------------
  // Dormem pendurados no teto e saem em revoada, pelo corredor afora, quando o tatu chega perto
  const FLAP = ['minaMorcego1', 'minaMorcego2', 'minaMorcego3', 'minaMorcego2'];
  const minaMorcegos = {
    create: ({ x, on, count = 5, near = 170 }, ground) => ({
      x: x - 60, width: 120, height: roofAt(ground, x, on), near, away: 0, age: x % 3,
      flock: Array.from({ length: count }, (_, i) => {
        const at = x + (i - (count - 1) / 2) * 17 + grain(i, x) * 7;
        return {
          x: at, y: roofAt(ground, at, on), pace: 250 + grain(i, x + 1) * 210, wait: grain(i, x + 2) * 0.35,
          deep: 22 + grain(i, x + 3) * 30, beat: 5 + grain(i, x + 4) * 3
        };
      }),
    }),
    step: (item, { hero }, dt) => {
      const age = item.age + dt;
      if (item.away) return item.away > 4 ? { item: null, events: [] } : { ...item, age, away: item.away + dt };
      if (abs(hero.x - item.x - 60) > item.near || abs(hero.y - item.height) > 260) return { ...item, age };
      return {
        item: { ...item, age, away: dt },
        events: [{ type: 'signal', id: 'mina-morcegos', sound: { name: 'flutter', at: { x: item.x + 60, y: item.height } } }]
      };
    },
    draw: (frame, { flock, away, age }, { lens }) => flock.forEach(({ x, y, pace, wait, deep, beat }, i) => {
      const t = away - wait;
      if (t <= 0) {
        const art = SPRITES.minaMorcegoDorme;
        frame.blit(art, lens.column(x) - 4, lens.row(y) - 1 + (sin(age * 1.3 + i * 2) > 0.93 ? 1 : 0));
        return;
      }
      const art = frameAt(FLAP, age + i, 15), left = x + pace * t * min(1, t * 2),
        low = y - 12 - deep * min(1, t * 3) * (0.6 + 0.4 * sin(t * beat + i));
      frame.blit(art, lens.column(left) - 10, lens.row(low));
    }),
  };

  // --- O canário da mina --------------------------------------------------------------------------------------------------
  // Gaiola pendurada no teto. O passarinho cochila; perto de "hollow", onde corre ar, ele canta, e quanto mais perto, mais depressa
  const NOTE = ['.##', '.#.', '.#.', '##.', '##.'];
  const CAGE = deepFreeze({ width: 27, height: 32 });
  const drawCage = (frame, left, top, isFront) => {
    for (let i = 0; i < CAGE.width; i++) {
      const side = (i - 13) / 13, roof = round(10 - Math.sqrt(1 - side * side) * 10), isBar = i % 4 === 1;
      if (isFront !== (i % 8 === 1 || i === 0 || i === 26) && isBar)
        frame.rect(left + i, top + roof, 1, 27 - roof, isFront ? COLOR.nestLight : COLOR.nestDark);
      if (isFront) {
        frame.set(left + i, top + roof, COLOR.nest);
        frame.set(left + i, top + 13, COLOR.nestDark);
        frame.rect(left + i, top + 26, 1, 4, i > 20 ? COLOR.nestLight : COLOR.nest);
        frame.set(left + i, top + 30, COLOR.nestDark);
      }
    }
    if (isFront) { frame.rect(left + 12, top - 4, 3, 4, COLOR.nest); return; }
    frame.rect(left + 4, top + 20, 19, 1, COLOR.logLight); frame.rect(left + 4, top + 21, 19, 1, COLOR.logDark); // poleiro
  };
  const minaGaiola = {
    create: ({ x, on, long = 22, hollow = null, near = 230 }, ground) => (
      { x: x - 13, width: 27, height: roofAt(ground, x, on), long, hollow, near, age: x % 5, sings: 0, notes: 0 }
    ),
    step: (item, { hero }, dt) => {
      const age = item.age + dt, far = abs(hero.x - (item.hollow ?? Infinity)),
        isNear = far < item.near && abs(hero.y - item.height + 60) < 80;
      if (!isNear) return { ...item, age, sings: max(0, item.sings - dt) };
      const pause = 0.34 + 0.5 * (far / item.near);
      if (item.sings > 0.7 - pause + 0.001 && item.sings > 0) return { ...item, age, sings: item.sings - dt };
      return {
        item: { ...item, age, sings: 0.7, notes: item.notes + 1 },
        events: [{ type: 'signal', id: 'mina-canta', sound: { name: 'chirp', at: { x: item.x + 13, y: item.height - 40 } } }]
      };
    },
    draw: (frame, { x, height, long, hollow, age, sings, notes }, { lens }) => {
      const swing = sin(age * 1.7) * (sings > 0 ? 3 : 1.4), left = lens.column(x), top = lens.row(height), cage = round(left + swing),
        isAwake = sings > 0;
      if (hollow) gleam(frame, left + 13, top + long + 14, 62);
      chain(frame, left + 13, top - 1, cage + 13, top + long - 4);
      drawCage(frame, cage, top + long, false);
      const hop = isAwake && sings > 0.45 ? 2 : 0,
        art = SPRITES[isAwake ? (sings > 0.35 ? 'minaCanario2' : 'minaCanario1') : age % 7 < 0.3 ? 'minaCanario1' : 'minaCanarioDorme'];
      frame.blit(art, cage + 7, top + long + 11 - hop);
      drawCage(frame, cage, top + long, true);
      for (let n = 0; n < 3; n++) { // as notas sobem em bolhas
        const life = 0.7 - sings + n * 0.62;
        if (!notes || n >= notes || life > 1.7 || (!isAwake && sings <= 0)) continue;
        const noteX = cage + 24 + round(life * 13 + sin(life * 5 + n) * 4), noteY = top + long + 8 - round(life * 17),
          color = life > 1.3 ? COLOR.nest : COLOR.white;
        NOTE.forEach((row, k) => [...row].forEach((dot, i) => { if (dot === '#') { frame.set(noteX + i, noteY + k, color); } }));
      }
    },
  };

  // --- O viveiro -----------------------------------------------------------------------------------------------------------------
  // Canários que fugiram das gaiolas e moram no respiro da mina. Cada um sai do poleiro quando o tatu chega perto, dá voltas no luar, lá no
  // alto, e volta quando o sossego volta. "perches" são os poleiros, contados de (x, y), que é o canto de baixo do respiro
  const minaViveiro = {
    create: ({ x, y, width, tall, perches, behind }) => ({
      x, width, height: y, tall, behind, age: 0,
      birds: perches.map(([across, up], i) => ({ x: x + across, y: y + up, turn: i * 2.4, flight: 0, calm: 9 })),
    }),
    step: (item, { hero }, dt) => {
      const age = item.age + dt, isClose = ({ x, y }) => Exact.hypot(hero.x - x, hero.y + 14 - y) < 66;
      const startled = item.birds.filter((bird) => bird.calm > 2.5 && isClose(bird));
      const birds = item.birds.map((bird) => {
        const calm = isClose(bird) ? 0 : bird.calm + dt;
        return { ...bird, calm, flight: approach(bird.flight, calm < 2.5 ? 1 : 0, dt / 0.9) };
      });
      const events = startled.slice(0, 1).map(({ x, y }) => ({ type: 'signal', id: 'mina-canta', sound: { name: 'chirp', at: { x, y } } }));
      return { item: { ...item, age, birds }, events };
    },
    draw: (frame, item, stage) => {
      const { x, width, height, tall, age, birds } = item, { lens } = stage;
      if (!isLit(item, stage)) return;
      const left = lens.column(x), foot = lens.row(height), middle = left + width / 2;
      for (const [up, reach] of [[tall - 8, 74], [tall - 80, 84], [tall - 160, 88], [40, 84]]) shine(frame, middle, foot - up, reach);
      for (let n = 0; n < 22; n++) { // poeira e penugem que descem na luz
        const row = foot - tall + wrap(grain(n, 1) * tall + age * (7 + grain(n, 2) * 9), tall),
          column = left + 18 + grain(n, 3) * (width - 40) + sin(age * 0.7 + n) * 6;
        frame.set(round(column), round(row), n % 4 ? COLOR.capyLight : COLOR.canaryLight);
      }
      birds.forEach((bird, i) => {
        if (!bird.flight) {
          const art = SPRITES[wrap(age + i * 1.7, 5) < 0.8 ? 'minaCanario2' : 'minaCanario1'];
          frame.blit(i % 2 ? mirrorOf(art) : art, lens.column(bird.x) - 6, lens.row(bird.y) - 8);
          return;
        }
        const spin = age * (2.2 + (i % 3) * 0.3) + bird.turn, share = smoothstep(bird.flight),
          art = frameAt(['minaCanarioVoa1', 'minaCanarioVoa2'], age + i * 0.13, 13);
        const column = lerp(lens.column(bird.x), middle + sin(spin) * (width / 2 - 14), share),
          row = lerp(lens.row(bird.y), foot - tall + 44 + cos(spin * 1.3) * 22 + i * 3, share);
        frame.blit(cos(spin) < 0 ? mirrorOf(art) : art, round(column) - 7, round(row) - 6);
      });
    },
  };

  // --- A Mãe-do-Ouro --------------------------------------------------------------------------------------------------------
  // Bola de luz dourada das histórias de garimpo, que passeia onde há ouro enterrado. Dá voltas por cima do lago e mergulha sempre no mesmo
  // lugar, em (x, bed). Com o tatu perto dali, espera lá no fundo, acesa
  const LOOP = 8.5;
  const pathOf = ({ home, shore, bed, reach }, age) => {
    const t = wrap(age / LOOP, 1);
    if (t < 0.6) { // o passeio: um oito deitado, que acaba bem em cima do baú
      const turn = (t / 0.6) * PI * 2;
      return [home - sin(turn) * reach * (0.55 + 0.45 * cos(turn / 2) ** 2), shore + 66 + sin(turn * 2) * 26 + sin(age * 4) * 3, 1];
    }
    if (t < 0.74) { const k = smoothstep((t - 0.6) / 0.14); return [home + sin(k * PI * 2) * 10, lerp(shore + 66, bed + 26, k), 1]; }
    const k = smoothstep((t - 0.94) / 0.06); // sobe de novo num risco, meio apagada
    return [home + sin(k * PI) * 40, lerp(bed + 26 + sin(age * 5) * 2, shore + 66, k), 0.5 * (1 - k) + k ** 3];
  };
  const minaMaeDoOuro = {
    front: true,
    create: ({ x, shore, bed, reach = 230 }) => (
      { x: x - reach, width: reach * 2, height: shore, home: x, shore, bed, reach, age: 0, waits: false }
    ),
    step: (item, { hero }, dt) => {
      const isClose = abs(hero.x - item.home) < 90 && hero.y < item.shore - 20, before = wrap(item.age / LOOP, 1),
        hold = isClose && before > 0.74 && before < 0.8;
      const age = item.age + (hold ? 0 : isClose && before < 0.74 ? dt * 3 : dt), next = { ...item, age, waits: isClose };
      const isDiving = before < 0.67 && wrap(age / LOOP, 1) >= 0.67;
      return isDiving
        ? { item: next, events: [{ type: 'signal', id: 'mina-mae-do-ouro', sound: { name: 'glow', at: { x: item.home, y: item.shore } } }] }
        : next;
    },
    draw: (frame, item, { lens }) => {
      const [x, y, power] = pathOf(item, item.age), column = lens.column(x), row = lens.row(y), beat = 1 + sin(item.age * 7) * 0.12;
      gleam(frame, column, row, 50 + 34 * power);
      for (let n = 24; n >= 0; n--) { // chama comprida, que afina e se esgarça para trás
        const [backX, backY] = pathOf(item, item.age - n * 0.016), thin = 1 - n / 25, reach = thin ** 1.4 * 7 * (0.5 + power / 2) * beat;
        const middleX = lens.column(backX), middleY = lens.row(backY + n * 0.35 + sin(item.age * 13 + n * 0.8) * n * 0.09),
          edge = ceil(reach);
        for (let j = -edge; j <= edge; j++) for (let i = -edge; i <= edge; i++) {
          const far = hypot(i, j), at = [middleX + i, middleY + j];
          if (far > reach || (n > 9 && dither(...at) < n * 0.55 - 3)) continue;
          const head = far < reach * 0.6 ? COLOR.glowCore : far < reach * 0.84 ? COLOR.nestLight : COLOR.glow;
          frame.set(...at, n === 0 ? head : n < 9 ? COLOR.glow : COLOR.nest);
        }
      }
      for (let n = 0; n < 7; n++) {
        const t = wrap(item.age * 0.9 + grain(n, 3), 1), angle = grain(n, floor(item.age * 0.9 + grain(n, 3)) + 5) * PI * 2;
        frame.set(
          round(column + cos(angle) * (7 + t * 16)), round(row - sin(angle) * (7 + t * 12) + t * t * 14),
          t < 0.5 ? COLOR.nestLight : COLOR.nest
        );
      }
    },
  };

  // Luz de ouro que pulsa, com centelhas que sobem: a casa dela, no fundo do baú
  const minaBrilho = {
    create: ({ x, y, reach = 92, behind }) => ({ x: x - 4, width: 8, height: y, reach, behind, age: 0 }),
    step: (item, _, dt) => ({ ...item, age: item.age + dt }),
    draw: (frame, item, stage) => {
      if (!isLit(item, stage)) return;
      const { x, height, reach, age } = item, column = stage.lens.column(x + 4), row = stage.lens.row(height);
      gleam(frame, column, row, reach + sin(age * 2.2) * 5);
      for (let n = 0; n < 16; n++) {
        const life = wrap(age * (0.24 + grain(n, 3) * 0.16) + grain(n, 1), 1),
          left = column + (grain(n, 2) - 0.5) * reach * 1.1 + sin(age * 1.6 + n) * 3, top = row + 24 - life * 62;
        frame.set(round(left), round(top), life < 0.4 ? COLOR.glowCore : life < 0.75 ? COLOR.nestLight : COLOR.nest);
        if (n % 4 === 0 && life < 0.6) frame.set(round(left), round(top) - 1, COLOR.white);
      }
    },
  };

  // --- Tatuzinho-de-jardim ---------------------------------------------------------------------------------------------------
  // Parente só no nome: passeia pelo piso e, quando o tatu chega, vira bola também. Em cima da bola se quica; de lado, ela sai rolando
  const minaTatuzinho = {
    create: ({ x, to = x, on, power = 610 }, ground) => (
      {
        x: x - 10, width: 20, height: standHeight(ground, { x, on }), from: min(x, to), to: max(x, to), toward: 1, power, age: 0, curl: 0,
        vx: 0, vy: 0, spin: 0, squash: 0
      }
    ),
    boxes: ({ curl, x, height }) => (curl > 0 ? [{ x: x + 2, y: -height - 13, width: 16, height: 12 }] : []),
    step: (item, { hero, ground }, dt) => {
      const middle = item.x + 10, isNear = abs(hero.x - middle) < 120 && abs(hero.y - item.height) < 110,
        curl = isNear ? 1.4 : max(0, item.curl - dt);
      const next = { ...item, age: item.age + dt, curl, squash: max(0, item.squash - dt) };
      if (curl > 0 || abs(item.vx) > 8) {
        const vx = approach(item.vx, 0, 190 * dt),
          isStuck = vx && wallAt(ground, middle + Math.sign(vx) * 9, item.height + 8, item.height + 12);
        return {
          ...next, ...tumble(item, ground, isStuck ? 0 : vx, dt), vx: isStuck ? -vx * 0.4 : vx, spin: item.spin + (vx / 7) * dt,
          age: next.age, curl, squash: next.squash
        };
      }
      const toward = middle > item.to ? -1 : middle < item.from ? 1 : item.toward,
        x = item.x + (item.from === item.to ? 0 : toward * 22 * dt);
      return { ...next, toward, x, height: floorAt(ground, x + 10, item.height + 14) };
    },
    touch: (hero, item) => {
      if (hero.vy < 0 && hero.y > item.height + 6) {
        return {
          hero: { ...hero, ...freed, y: item.height + 13, vy: item.power, leapFrom: -Infinity }, item: { ...item, squash: 0.22 },
          tally: { bounces: 1 }, events: [{ type: 'bounce' }],
        };
      }
      return hero.grounded && abs(item.vx) < abs(hero.vx) ? { item: { ...item, vx: hero.vx * 1.3 + Math.sign(hero.vx) * 40 } } : {};
    },
    draw: (frame, { x, height, toward, age, curl, spin, squash }, { lens }) => {
      const left = lens.column(x), foot = lens.row(height) + 1;
      if (curl <= 0) {
        const art = frameAt(['minaTatuzinho1', 'minaTatuzinho2'], age, 6);
        frame.blit(toward < 0 ? mirrorOf(art) : art, left, foot - art.height);
        return;
      }
      const art = SPRITES.minaTatuzinhoBola, flat = squash > 0 ? round(sin(squash * 28) * 3) : 0, c = cos(spin), s = sin(spin);
      for (let j = 0; j < 13; j++) for (let i = 0; i < 14; i++) {
        const dx = i - 6.5, dy = j - 6, color = art.get(round(6.5 + dx * c + dy * s), round(6 + dy * c - dx * s));
        if (color && hypot(dx, dy) < 7) frame.set(left + 3 + i, foot - 13 + max(j, flat), color);
      }
    },
  };

  // --- Cristais que cantam ------------------------------------------------------------------------------------------------------
  // Quem passa por eles os faz soar, cada um na sua nota ("degree"), e uma onda de luz se abre
  const CHIMES = [0, 1, 2].map((n) => lazy(() => {
    const raster = new Raster(34, 44), put = (x, y, color) => raster.set(round(x), round(y), color);
    const shapes = [
      [[17, -1.6, 36, 11], [9, -2.05, 20, 8], [25, -1.1, 23, 8]], [[14, -1.75, 27, 10], [23, -1.25, 33, 10]],
      [[17, -1.45, 40, 9], [11, -1.9, 26, 9], [24, -1.2, 16, 7]]
    ][n];
    for (const [x, angle, length, wide] of shapes) paintCrystal({ put }, { x, y: 43, angle, length, wide, tones: TEAL });
    return inked(raster);
  }));
  const minaSino = {
    create: ({ x, on, degree = 0 }, ground) => (
      { x: x - 17, width: 34, height: standHeight(ground, { x, on }), degree, art: degree % 3, ring: 0 }
    ),
    boxes: ({ x, height, ring }) => (ring > 0.9 ? [] : [{ x: x + 8, y: -height - 36, width: 18, height: 36 }]),
    step: (item, _, dt) => (item.ring > 0 ? { ...item, ring: max(0, item.ring - dt) } : item),
    touch: (hero, item) => ({
      item: { ...item, ring: 1.5 },
      events: [
        { type: 'signal', id: 'mina-cristal', sound: { name: 'crystal', degree: item.degree, at: { x: item.x + 17, y: item.height + 20 } } }
      ],
    }),
    draw: (frame, { x, height, art, ring }, { lens }) => {
      const left = lens.column(x), foot = lens.row(height) + 1, tremble = ring > 1.1 ? round(sin(ring * 90)) : 0, picture = CHIMES[art]();
      frame.blit(picture, left + tremble, foot - 44);
      if (ring <= 0) return;
      const reach = (1.5 - ring) * 62, count = round(reach * 3.2);
      shine(frame, left + 17, foot - 20, 40 + reach);
      for (let k = 0; k < count; k++) if ((k + floor(reach)) % 3) { // a onda
        const angle = (k / count) * PI * 2;
        frame.set(
          round(left + 17 + cos(angle) * reach), round(foot - 22 + sin(angle) * reach * 0.8), ring > 0.8 ? COLOR.white : COLOR.extra6
        );
      }
    },
  };

  // --- Aranha -------------------------------------------------------------------------------------------------------------------
  // Sobe e desce no fio dela, e recolhe quando alguém passa
  const minaAranha = {
    create: ({ x, on, long = 46 }, ground) => ({ x: x - 6, width: 12, height: roofAt(ground, x, on), long, hang: long, age: x % 4 }),
    step: (item, { hero }, dt) => {
      const isNear = abs(hero.x - item.x) < 90, goal = isNear ? 9 : item.long + Exact.sin(item.age * 0.8) * 13;
      return { ...item, age: item.age + dt, hang: approach(item.hang, goal, (isNear ? 170 : 24) * dt) };
    },
    draw: (frame, { x, height, hang, age }, { lens }) => {
      const column = lens.column(x + 6), top = lens.row(height), row = top + round(hang);
      frame.rect(column, top, 1, max(0, row - top), COLOR.soilLight);
      for (let n = 0; n < 4; n++) for (const side of [-1, 1]) { // pernas
        const knee = 4 + (n & 1), bend = sin(age * 6 + n) * 0.6;
        frame.set(column + side * 3, row + n + 1, COLOR.ink);
        frame.set(column + side * knee, round(row + n * 2 - 2 + bend), COLOR.ink);
        frame.set(column + side * (knee + 1), round(row + n * 2 - 1 + bend), COLOR.ink);
      }
      for (let j = -3; j <= 4; j++) for (let i = -3; i <= 3; i++) if (i * i + j * j * 0.7 < 10)
        frame.set(column + i, row + 2 + j, i * i + j * j * 0.7 > 7 ? COLOR.ink : i - j > 1 ? COLOR.mound : COLOR.moundDark);
      frame.set(column - 1, row + 5, COLOR.buritiFruitLight); frame.set(column + 1, row + 5, COLOR.buritiFruitLight);
    },
  };

  // --- Balança de ouro ---------------------------------------------------------------------------------------------------------------
  // O prato que sobrou da balança de pesar ouro, pendurado do teto. "y" é onde se apoia o que está nele
  const minaBalanca = {
    create: ({ x, y }, ground) => ({ x: x - 17, width: 34, height: y, roof: min(roofAt(ground, x, y + 20), y + 560), age: x % 5 }),
    step: (item, _, dt) => ({ ...item, age: item.age + dt }),
    draw: (frame, { x, height, roof, age }, { lens }) => {
      const left = lens.column(x), row = lens.row(height), middle = left + 17 + round(sin(age * 1.1) * 0.6), knot = row - 40;
      chain(frame, middle, max(-4, lens.row(roof)), middle, knot);
      for (const side of [-1, 1]) for (let k = 0; k <= 40; k++)
        frame.set(round(middle + (side * 16 * k) / 40), knot + k, [COLOR.ink, COLOR.nestLight, COLOR.nest][k % 3]);
      frame.rect(middle - 2, knot - 2, 5, 4, COLOR.nestDark); frame.rect(middle - 1, knot - 2, 3, 2, COLOR.nestLight);
      for (let k = 0; k < 6; k++) { // o prato, raso, de latão
        const half = round(17 * Math.sqrt(1 - (k / 6.4) ** 2)), tone = k < 1 ? COLOR.nestLight : k > 3 ? COLOR.nestDark : COLOR.nest;
        frame.rect(middle - half - 1, row + k, half * 2 + 3, 1, COLOR.ink); frame.rect(middle - half, row + k, half * 2 + 1, 1, tone);
      }
      frame.rect(middle - 7, row + 6, 15, 1, COLOR.ink);
    },
  };

  // --- Pilares da ponte caída ------------------------------------------------------------------------------------------------------
  // As pernas do que sobrou da ponte, da sapata em (x, y) até o fundo do vale
  const minaPilar = {
    create: ({ x, y, width }, ground) => (
      { x, width, height: y, foot: floorAt({ ...ground, solids: NOTHING }, x + width / 2, y - 30, false) }
    ),
    draw: (frame, { x, width, height, foot }, { lens }) => {
      const left = lens.column(x), top = lens.row(height) + 12, bottom = lens.row(foot), wide = width - 8;
      for (let y = top; y < bottom; y += 62) {
        const spread = round((y - top) * 0.03), next = min(bottom, y + 62);
        plank(frame, left + 2 - spread, y, wide + 4 + spread * 2, 4, FAR_WOOD);
        strut(frame, left + 4 - spread, y + 4, left + wide + spread, next, 3, FAR_WOOD);
        strut(frame, left + 4 - spread, next, left + wide + spread, y + 4, 3, FAR_WOOD);
      }
      for (const side of [2, wide - 2]) post(frame, left + side, top, bottom + 2, 7, FAR_WOOD);
    },
  };

  return {
    gadgets: {
      minaMorcegos, minaGaiola, minaViveiro, minaMaeDoOuro, minaBrilho, minaTatuzinho, minaSino, minaAranha, minaBalanca, minaPilar,
    },
  };
})();
