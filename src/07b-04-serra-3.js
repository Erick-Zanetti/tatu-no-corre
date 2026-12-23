/* =====================================================================================================
   ENFEITES E ENGENHOCAS DA SERRA DAS DUAS TRILHAS: o que nasce no chão, as plataformas, o vento, a casa do tropeiro
   ===================================================================================================== */

(() => {
  const { floor, round, sin, cos, min, max, abs, sqrt, PI, hypot, sign, atan2 } = Math; // nomes curtos: boa parte disto roda a cada quadro
  const { paintRosette, paintCanela, paintSempreViva, drawBanks } = BIOMA_SERRA.brushes;

  // --- Enfeites que nascem sozinhos -----------------------------------------------------------------------

  const rockTones = () => [COLOR.rockLight, COLOR.rock, COLOR.rockDark];
  // Ponta de pedra pendurada ou em pé: "way" é 1 para baixo e -1 para cima
  const paintSpike = (pen, x, row, tall, half, way) => {
    for (let k = 0; k < tall; k++) {
      const wide = half * (1 - k / tall) ** 0.8;
      for (let i = -floor(wide); i <= wide; i++)
        pen.put(x + i, row + way * k, i > wide * 0.4 ? COLOR.rockLight : i > -wide * 0.4 ? COLOR.rock : COLOR.rockDark);
    }
  };

  // Quatro sulcos juntos, cada um do tamanho do tatu: fundos, com a quebra da direita acesa e a da esquerda na sombra
  const paintClawMarks = (pen, x, row) => {
    const way = pen.chance(0.5) ? 1 : -1, long = 36 + pen.randomInt(16), lean = 0.3 + pen.random() * 0.5;
    for (let claw = 0; claw < 4; claw++) for (let k = 0, reach = long - abs(claw - 1.4) * 7; k < reach; k++) {
      const t = k / reach, wide = 4.6 * sin(PI * min(1, t * 1.05 + 0.12)), left = x + way * (k * lean + t * t * 9 - 14) + claw * 10 - 18,
        down = row - 20 + k * 0.9 + abs(claw - 1.5) * 2;
      for (let i = 0; i < wide; i++) pen.put(left + i, down, COLOR.burrow);
      if (wide < 1.6) continue;
      pen.put(left + wide, down, COLOR.rock); pen.put(left + wide + 1, down, COLOR.extra3); pen.put(left - 1, down, COLOR.burrow);
    }
  };

  // Raízes finas que furaram o teto de terra
  const paintRootlets = (pen, x, row) => {
    for (let n = 0, count = 1 + pen.randomInt(3); n < count; n++) {
      const long = 5 + pen.randomInt(14), bend = pen.jitter(7), from = x + n * 4 - 4;
      pen.limb([[from, row - 2], [from + bend * 0.3, row + long * 0.5], [from + bend, row + long]], 2, 1,
        n % 2 ? COLOR.soilLight : COLOR.logLight, n % 2 ? COLOR.soilDark : COLOR.log);
    }
  };

  // Debaixo d'água não nasce flor nem árvore, só capim
  const isFlooded = (x, row) => FASE_SERRA.pools.some((pool) => x >= pool.x && x < pool.x + pool.width && -row < pool.level);

  const TRIMS = [
    { on: 'top', every: 30, odds: 0.62, reach: 18,
      paint: (pen, x, row) =>
        paintTuft(pen, x, row,
          pen.chance(0.3) ? [COLOR.leafLight, COLOR.leaf, COLOR.leafDark] : [COLOR.grassLight, COLOR.grass, COLOR.grassDark],
          6 + pen.randomInt(9)) },
    {
      on: 'top', every: 74, odds: 0.5, reach: 14, paint: (pen, x, row) => {
        for (let i = 0, count = 1 + pen.randomInt(3); i < count; i++)
          paintLump(pen, x + i * 9 - count * 4, row, 3 + pen.randomInt(4), 2 + pen.randomInt(2), rockTones());
      }
    },
    {
      on: 'top', every: 132, odds: 0.55, reach: 22, paint: (pen, x, row) => {
        for (let i = 0, count = isFlooded(x, row) ? 0 : 1 + pen.randomInt(3); i < count; i++)
          paintSempreViva(pen, x + i * 14 - count * 6, row, 4 + pen.randomInt(4), 11 + pen.randomInt(8));
      }
    },
    { on: 'top', every: 236, odds: 0.6, reach: 44, room: 70, paint: (pen, x, row) => {
      const tall = 14 + pen.randomInt(16), side = pen.chance(0.5) ? 1 : -1;
      if (isFlooded(x, row)) return;
      paintCanela(pen, x, row,
        [[[side * 2, -tall * 0.5], [side * -4, -tall]], ...(tall > 20 ? [[[side * 4, -tall * 0.4], [side * 14, -tall * 0.75]]] : [])],
        11 + pen.randomInt(4), { wide: 4, bloom: 0.55 });
    } },
    { on: 'roof', kind: 'pedra', every: 21, odds: 0.72, reach: 8, room: 40,
      paint: (pen, x, row) => paintSpike(pen, x, row, 4 + pen.randomInt(9) + (pen.chance(0.2) ? 12 : 0), 2 + pen.random() * 2.4, 1) },
    {
      on: 'floor', kind: 'pedra', every: 46, odds: 0.6, reach: 12, paint: (pen, x, row) => {
        for (let i = 0; i < 3; i++) paintLump(pen, x + i * 6 - 6, row, 2 + pen.randomInt(3), 1 + pen.randomInt(2), rockTones());
      }
    },
    { on: 'back', kind: 'pedra', every: 88, odds: 0.55, reach: 26, room: 60, paint: (pen, x, row) => { // veio de quartzo na parede
      const lean = pen.jitter(1.4);
      for (let k = -14; k < 14; k++) {
        const wide = 2.4 * (1 - abs(k) / 15);
        for (let i = 0; i < wide; i++) if (pen.chance(0.8))
          pen.put(x + k * lean + i + sin(k * 0.6), row + k, i < 1 ? COLOR.rockLight : COLOR.rock);
      }
    } },
    { on: 'back', kind: 'pedra', every: 310, odds: 0.4, reach: 12, room: 60, paint: (pen, x, row) => { // mão carimbada
      pen.oval(x, row, 3, 3.4, COLOR.taboaSpike);
      for (const [dx, dy, long] of [[-3, -3, 4], [-1, -4, 6], [1, -4, 6], [3, -3, 5], [5, 1, 2]]) for (let k = 0; k < long; k++)
        pen.put(x + dx + (dx > 3 ? k : dx * k * 0.12), row + dy - (dx > 3 ? k * 0.4 : k), COLOR.taboaSpike);
    } },
    // na toca do gigante: as marcas das unhas dele na parede, raízes no teto e, no piso, torrões e lascas de osso
    { on: 'back', kind: 'areia', every: 62, odds: 0.85, reach: 44, room: 46, paint: paintClawMarks },
    { on: 'roof', kind: 'areia', every: 17, odds: 0.7, reach: 14, room: 40, paint: paintRootlets },
    { on: 'floor', kind: 'areia', every: 38, odds: 0.6, reach: 12, paint: (pen, x, row) => {
      for (let i = 0; i < 3; i++)
        paintLump(pen, x + i * 6 - 6, row, 2 + pen.randomInt(3), 1 + pen.randomInt(2), [COLOR.soilLight, COLOR.soil, COLOR.soilDark]);
      if (pen.chance(0.3)) pen.limb([[x + 9, row], [x + 14, row - 3], [x + 19, row - 1]], 2, 2, COLOR.waterfall, COLOR.rockLight);
    } },
  ];

  // --- Plataformas e engenhocas ---------------------------------------------------------------------------

  const paintShelf = (brush, { width }, isOutside) => {
    const [light, middle, dark] = rockTones();
    for (let x = -4; x < width + 4; x++) {
      const edge = min(x + 4, width + 3 - x),
        thick = round(min(edge * 1.4, 6 + 4 * sin(((x + 4) / (width + 8)) * PI) + grain(x >> 3, 5) * 5));
      for (let k = 0; k < thick; k++) {
        const tone = k < 1 ? light : k === thick - 1 ? COLOR.extra1 : grain(x >> 4, k >> 2) > 0.72 ? light : k > thick * 0.6 || edge < 4
          ? dark : middle;
        brush.put(x, k, tone);
      }
      if (isOutside && grain(x, 9) > 0.6 && edge > 2) for (let k = 1; k < 2 + grain(x, 4) * 4; k++)
        brush.put(x, -k, k > 2 ? COLOR.grassLight : COLOR.grass);
    }
  };

  const LEDGES = {
    // galho de canela-de-ema: grosso, de casca em fibras, com rosetas pelo caminho
    canela: (brush, { width, drop }) => {
      for (let x = -7; x < width + 5; x++) {
        const t = (x + 7) / (width + 12), top = round((drop * clamp(x, 0, width)) / width + sin(x * 0.11) * 0.8),
          thick = round(6 + sin(x * 0.23) * 0.8 - min(0, min(x + 7, width + 4 - x) - 4));
        for (let k = 0; k < thick; k++) {
          const isRing = (x + (k >> 1)) % 5 === 0 && k > 0;
          brush.put(x, top + k, k === 0 ? COLOR.buritiTrunkLight : k === thick - 1 || isRing ? COLOR.buritiTrunkDark : COLOR.buritiTrunk);
        }
        if (grain(x, 7) > 0.8) brush.put(x, top + thick, COLOR.buritiTrunkDark);
      }
      for (let x = 10; x < width; x += 24 + brush.randomInt(8)) {
        paintRosette(brush, x, (drop * x) / width + 3, 8 + brush.randomInt(3), [COLOR.leafLight, COLOR.leaf, COLOR.leafDark],
          brush.chance(0.4));
      }
    },
    lasca: (brush, spec) => paintShelf(brush, spec, true), // lasca de pedra que sobrou da parede, a céu aberto
    laje: (brush, spec) => paintShelf(brush, spec, false), // e dentro da gruta, sem capim
    // raízes e folhas secas trançadas em cima de um buraco
    raiz: (brush, { width }) => {
      for (const [phase, base, tone, light] of [[2, 5, COLOR.soilDeep, COLOR.soilDark], [4.4, 3, COLOR.logDark, COLOR.log],
        [0.6, 1, COLOR.log, COLOR.logLight]]) {
        for (let x = -8; x < width + 8; x++) {
          const y = round(base + sin(x * 0.17 + phase) * 2.4);
          for (let k = 0; k < 3; k++) brush.put(x, y + k, k ? tone : light);
        }
      }
      for (let x = 1; x < width; x += 4 + brush.randomInt(4)) {
        const long = 6 + brush.randomInt(12), bend = brush.jitter(8);
        brush.limb([[x, 6], [x + bend, 6 + long]], 1, 1, brush.chance(0.5) ? COLOR.log : COLOR.soilLight, COLOR.log);
      }
      for (let i = 0; i < width * 0.7; i++) { // folhas secas
        const x = brush.randomInt(width), tone = [COLOR.ipeDark, COLOR.fieldDark, COLOR.leafDark, COLOR.ipe][brush.randomInt(4)];
        brush.line(x, x + 2, brush.randomInt(4) - 1, tone);
      }
    },
    // alto da agulha: o desenho da pedra já está lá, falta só o capim
    mesa: (brush, { width }) => {
      for (let x = 1; x < width; x += 2 + brush.randomInt(5)) for (let k = 0, tall = 2 + brush.randomInt(5); k < tall; k++)
        brush.put(x, -k, k > tall - 2 ? COLOR.grassLight : COLOR.grass);
    },
  };

  const SKINS_SERRA = {
    // laje solta: rachada, treme e solta poeira antes de cair
    laje: (frame, item, stage) => {
      const [light, middle, dark] = rockTones(), left = stage.lens.column(item.x), top = stage.lens.row(item.height),
        isShaking = item.shaking > 0 && !item.gone, tremble = isShaking ? round(sin(stage.time * 70)) : 0;
      for (let i = 0; i < item.width; i++) {
        const edge = min(i, item.width - 1 - i), thick = round(min(4 + edge, 8 + grain(i >> 3, 2) * 4)), isCrack = (i + 7) % 19 === 0;
        for (let k = edge < 1 ? 1 : 0; k < thick; k++)
          frame.set(left + i + tremble, top + k,
            isCrack && k > 1 ? COLOR.extra1 : k < 2 ? light : k === thick - 1 ? COLOR.extra1 : k > thick - 4 || (i + 7) % 19 === 1 ? dark
              : middle);
      }
      if (isShaking) for (let n = 0; n < 7; n++) {
        const fall = (stage.time * 1.7 + n * 0.37) % 1;
        frame.set(left + round(grain(n, 12) * item.width), top + 10 + round(fall * fall * 34), n % 2 ? light : dark);
      }
    },
    // quartzo: prismas claros que guardam luz, cada moita com o seu tamanho e o seu lado
    quartzo: (frame, item, { lens }) => {
      const middle = lens.column(centerX(item)), foot = lens.row(item.height), glint = floor(item.age * 1.6) % 5,
        own = grain(round(item.x), 5), way = own > 0.5 ? 1 : -1, size = 0.7 + own * 0.45;
      for (const [n, [shift, tall, lean, half]] of [[-10, 9, -0.55, 2], [8, 12, 0.45, 2.4], [-3, 16, -0.14, 3],
        [3, 21, 0.12, 3.2]].entries()) {
        const high = round(tall * size);
        for (let k = -1; k < high; k++) {
          const wide = k > high - 5 ? (high - k) * 0.6 : half;
          for (let i = -floor(wide); i <= wide; i++) {
            const tone = i > wide * 0.3 ? COLOR.white : i > -wide * 0.5 ? COLOR.taboaLight : COLOR.taboaLeaf;
            frame.set(round(middle + (shift * size + lean * k) * way + i), foot - k, tone);
          }
          if (n === glint && k === high - 6) for (const [dx, dy] of [[0, 0], ...CROSS])
            frame.set(round(middle + (shift * size + lean * k) * way + dx), foot - k + dy, COLOR.white);
        }
      }
    },
  };

  // Larvas que brilham no teto da toca, cada uma com o seu fio de baba: o item fica na altura do teto, e elas pendem dele
  SKINS_SERRA.larvas = (frame, item, { lens, map }) => {
    const middle = lens.column(centerX(item));
    for (let n = 0; n < 11; n++) {
      const x = item.x + 10 + (n - 5) * 7 + grain(n, item.x) * 5, column = middle + round(x - centerX(item)),
        roof = lens.row(roofAt({ map, shut: NOTHING, solids: NOTHING }, x, item.height - 40)),
        long = 3 + grain(item.x, n) * 13, pulse = sin(item.age * 1.7 + n * 1.9);
      for (let k = 0; k < long; k++) if (k % 3) frame.set(column, roof + k, COLOR.rockDark);
      const tip = roof + round(long);
      frame.set(column, tip, COLOR.glow); frame.set(column, tip + 1, pulse > -0.4 ? COLOR.glow : COLOR.leafLight);
      if (pulse > 0.3) for (const [dx, dy] of CROSS) frame.set(column + dx, tip + dy, COLOR.leafLight);
    }
  };

  // --- Abrigo: casa de tropeiro, de pedra seca e telhado de sapé -------------------------------------------

  const paintHouse = (brush, { mouth, tall }) => {
    const tones = [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.extra1], wall = 62, side = 80;
    for (let row = 0, y = 0; y < wall; row++) { // fiadas de pedra
      const deep = min(wall - y, 7 + brush.randomInt(5));
      for (let x = -side + brush.randomInt(6); x < side;) {
        const wide = 9 + brush.randomInt(15);
        for (let i = 0; i < wide; i++) for (let k = 0; k < deep; k++) {
          if (x + i > side) continue;
          const isSeam = k === deep - 1 || i === wide - 1 || (i + k < 2);
          brush.put(x + i, -y - deep + k + 1,
            isSeam ? tones[3] : k === 0 || i === wide - 2 ? tones[0] : (row * 7 + x) % 5 === 0 && k > 2 ? tones[2]
              : ramp(x + i, k + y, 0.9 + (k / deep) * 0.9 - (x / side) * 0.35, tones.slice(0, 3), 0.4));
        }
        x += wide;
      }
      y += deep;
    }
    for (const x of [-side - 1, side + 1]) for (let y = 0; y < wall; y++) brush.put(x, -y, COLOR.ink);
    for (let y = 0; y < tall; y++) { // porta, com a luz do lampião lá dentro
      const half = round(mouth * (y < tall - 20 ? 1 : sqrt(1 - ((y - tall + 20) / 20) ** 2)));
      for (let i = -half - 4; i <= half + 4; i++) {
        const inside = half - abs(i), glow = hypot(i - 6, (y - 30) * 1.1) / 34;
        brush.put(i, -y,
          inside < -3 ? COLOR.ink : inside < 0 ? (inside === -1 ? COLOR.logDark : i > 0 ? COLOR.logLight : COLOR.log)
            : ramp(i, y, glow * 3, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow, COLOR.burrow], 0.6));
      }
    }
    for (const [x, wide, high] of [[-21, 9, 13], [21, 8, 11]]) { // bruacas de couro, as malas do tropeiro
      for (let y = 0; y < high; y++) for (let i = -wide; i <= wide; i++) {
        const isRim = abs(i) === wide || y === high - 1 || y === 0, isStrap = abs(abs(i) - 4) < 1;
        brush.put(x + i, -y,
          isRim ? COLOR.ink : isStrap ? COLOR.ipe : y > high - 4 ? COLOR.logLight : i > wide - 3 ? COLOR.logLight : COLOR.log);
      }
    }
    for (let k = 0; k < 9; k++) brush.put(6, -tall + 5 + k, COLOR.logDark);
    brush.disc(6, -tall + 17, 4, COLOR.lampGlow); brush.disc(6, -tall + 17, 2, COLOR.lampCore);
    for (let y = -14; y <= 14; y++) for (let x = -9; x <= 9; x++) { // janela acesa
      const isFrame = abs(x) > 7 || abs(y) > 8;
      if (abs(y) < 11)
        brush.put(59 + x, -34 + y,
          isFrame ? (x > 6 || y < -8 ? COLOR.logLight : COLOR.log) : x === 0 || y === 0 ? COLOR.logDark : x + y > 3 ? COLOR.lampNear
            : COLOR.lampGlow);
    }
    for (let y = 0; y < 50; y++) { // telhado de sapé, em camadas
      const half = 94 - max(0, y - 6) * 0.86, layer = y % 11;
      for (let x = -round(half); x <= half; x++) {
        const strand = grain(x, floor(y / 11) * 5 + 3), edge = half - abs(x);
        if (y < 3 && strand > 0.3 + y * 0.25) continue; // beirada desfiada
        const level = 1.1 - (x / half) * 0.8 + (strand - 0.5) * 1.1 + (layer < 2 ? 0.8 : layer > 8 ? -0.4 : 0);
        brush.put(x, -wall + 8 - y,
          edge < 1.2 || y > 48 ? COLOR.ink : ramp(x, y, clamp(level, 0, 2), [COLOR.fieldLight, COLOR.field, COLOR.fieldDark], 0.3));
      }
    }
    // cumeeira amarrada
    for (let x = -54; x <= 54; x += 1) for (let k = 0; k < 4; k++)
      brush.put(x, -wall - 41 - k + round(sin(x * 0.4)),
        k === 0 ? COLOR.logDark : x % 9 === 0 ? COLOR.logDark : k === 3 ? COLOR.logLight : COLOR.log);
    paintSempreViva(brush, -66, 0, 6, 15); paintSempreViva(brush, 74, 0, 7, 17);
    paintLump(brush, -88, -3, 6, 4, tones); paintLump(brush, 89, -3, 5, 4, tones);
  };

  // --- Vento --------------------------------------------------------------------------------------------------

  // O sopro de agora, de 0 a 1: "force" é a rajada e "eve", a véspera dela, que cresce durante o último segundo de calma
  const windAt = ({ every, blows, phase }, time) => {
    if (blows >= every) return { force: 1, eve: 0 };
    const moment = wrap(time + phase, every);
    return moment < blows
      ? { force: min(1, moment * 6, (blows - moment) * 4), eve: 0 }
      : { force: 0, eve: clamp(1 - (every - moment), 0, 1) };
  };

  // O assobio usa o som do jato d'água, que solta gotas onde nasce. Num pico seco elas não têm lugar: nascem fora da tela, e quem mostra a
  // véspera da rajada é o capim
  const OFFSTAGE = { x: 0, y: -9999 };

  // Fio de vento: um traço comprido que ondula e, em alguns, se enrola na ponta. "across" e "up" dão o rumo dele, em px por px de fio
  const drawStreak = (frame, x, y, long, across, up, hasCurl) => {
    const put = (along, side) => {
      const column = round(x + across * along - up * side), row = round(y - up * along - abs(across) * side);
      frame.set(column + (across ? 0 : 1), row + (across ? 1 : 0), COLOR.cloudDark); // sombra, para o fio aparecer também sobre as nuvens
      frame.set(column, row, COLOR.cloudLight);
    };
    const sway = (k) => sin(k * 0.09 + long) * 2;
    for (let k = 0; k < long; k++) if (k > long * 0.5 || k % 3) put(k, sway(k));
    if (!hasCurl) return;
    for (let turn = 0; turn < 5; turn += 0.24) {
      const radius = 5.4 - turn * 0.85;
      put(long + sin(turn) * radius, sway(long) + 5.4 - cos(turn) * radius);
    }
  };

  // Tufo comprido, que mostra o vento: "lean" vai de -1 a 1, deitado para a esquerda ou para a direita
  const drawFlagGrass = (frame, x, row, seed, lean) => {
    for (let blade = 0; blade < 6; blade++) {
      const tall = 8 + grain(seed, blade) * 8, own = (blade - 2.5) * 0.12 + lean * (0.9 + grain(blade, seed) * 0.4);
      for (let k = 0; k < tall; k++) {
        const bend = own * (k / tall) ** 0.7, tone = k > tall * 0.62 ? COLOR.grassLight : k > 2 ? COLOR.grass : COLOR.grassDark;
        frame.set(round(x + blade - 2.5 + sin(bend) * k), round(row - cos(bend) * k), tone);
      }
    }
  };

  // Bandeirola: pende do mastro na calma, treme na véspera e se estica na rajada, para o lado em que ela vai
  const drawFlag = (frame, x, row, way, strong, time) => {
    for (let k = 0; k < 38; k++) { frame.set(x, row - k, COLOR.logDark); frame.set(x + 1, row - k, COLOR.logLight); }
    let along = x + (way > 0 ? 2 : -1), down = row - 37;
    for (let i = 0; i < 21; i++) {
      const beat = time * (5 + strong * 13) - i * 0.4, angle = lerp(1.42, 0.02, strong) + sin(beat) * (0.1 + strong * 0.22),
        deep = 10 - i * 0.18;
      along += cos(angle) * way; down += sin(angle);
      for (let w = 0; w < deep; w++) {
        const isRim = w === 0 || i === 20 || w > deep - 1.2,
          tone = isRim ? COLOR.taboaSpikeDark : cos(beat) > 0.3 ? COLOR.taboaSpikeLight : COLOR.taboaSpike;
        frame.set(round(along - sin(angle) * w * way), round(down + cos(angle) * w), tone);
      }
    }
  };

  // Vento que só levanta sobe reto; o que levanta e empurra passa de lado, subindo aos poucos
  const drawWind = (frame, item, { lens, time }) => {
    const { force, eve } = windAt(item, item.age), rises = !item.push, way = sign(item.push || item.lift);
    const left = lens.column(item.x), foot = lens.row(item.height), span = rises ? item.tall : item.width,
      climb = item.push && item.lift ? 0.3 : 0;
    item.tufts.forEach(([x, height], n) => {
      const tremble = sin(time * (7 + force * 13) + n * 1.7) * (0.1 + force * 0.1 + eve * 0.12);
      drawFlagGrass(frame, lens.column(x), lens.row(height) - 1, n + item.x, (rises ? 0 : way * (force * 1.05 + eve * 0.4)) + tremble);
    });
    const pull = max(force, eve * 0.3 + sin(eve * 30) * 0.12);
    item.flags.forEach(([x, height]) => drawFlag(frame, lens.column(x), lens.row(height), way, pull, time));
    const count = min(30, 4 + (item.width * item.tall) / 2800) * max(force, eve * 0.35);
    for (let n = 0; n < count; n++) {
      const long = 14 + grain(n, 9) * 34, gone = time * (rises ? 230 : 330) * (0.7 + grain(n, 5) * 0.7) + grain(n, 31) * span * 7,
        lap = span + long * 2;
      const along = (gone % lap) - long, seat = grain(n + floor(gone / lap) * 13, 77);
      if (along < 0 || along + long > span) continue;
      if (rises) drawStreak(frame, left + seat * item.width, foot - along, long * 0.8, 0, way, n % 4 === 1);
      else drawStreak(frame, way > 0 ? left + along : left + item.width - along, foot - seat * item.tall, long, way, climb, n % 4 === 1);
    }
    for (let n = 0; n < count * 0.5; n++) { // folhas e pétalas que vão junto
      const along = (time * (120 + grain(n, 3) * 110) + grain(n, 8) * span * 5) % span, flutter = sin(time * 5 + n * 2) * 7,
        seat = grain(n, 41), isFlat = sin(time * 9 + n) > 0;
      const x = round(rises ? left + seat * item.width + flutter : way > 0 ? left + along : left + item.width - along);
      const y = round(rises ? foot - along : foot - seat * item.tall * 0.8 + flutter - along * climb),
        tone = [COLOR.ipe, COLOR.fieldLight, COLOR.leaf, COLOR.taboaLeaf][n % 4];
      frame.set(x, y, tone); frame.set(x + 1, y - (isFlat ? 0 : 1), tone);
      if (isFlat) frame.set(x + 2, y, tone);
    }
  };

  // --- Pedra que rola, luz que entra e nuvem no abismo -----------------------------------------------------------

  // Matacão torto: o contorno, as rachaduras e o líquen giram com ele, e a luz fica parada
  const drawBoulder = (frame, item, { lens, time }) => {
    const shiver = item.called > 0 && item.called < item.creak ? round(sin(time * 55) * 1.4) : 0;
    const radius = item.size / 2, middle = lens.column(item.x + radius) + shiver, center = lens.row(item.height + radius),
      turnX = cos(item.spin), turnY = sin(item.spin);
    shine(frame, middle, center, radius + 36);
    for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
      const far = hypot(i, j), angle = atan2(j, i) - item.spin, rim = radius * (0.93 + 0.045 * sin(angle * 3 + 1) + 0.025 * sin(angle * 7));
      if (far > rim) continue;
      const a = i * turnX + j * turnY, b = j * turnX - i * turnY, light = (i - j) / radius;
      const isCrack = (abs(b + 4 + sin(a * 0.45) * 2) < 0.8 && a < radius * 0.6) || (abs(a - 5 + sin(b * 0.5) * 1.6) < 0.8 && b > -4);
      const isLichen = hypot(a + 8, b - 7) < 3.4 || hypot(a - 11, b + 8) < 2.6;
      const tone = far > rim - 1.4 ? COLOR.ink : isCrack ? COLOR.extra1 : isLichen ? COLOR.ipe : light > 0.6 ? COLOR.rockLight
        : light < -0.7 ? COLOR.rockDark : COLOR.rock;
      frame.set(round(middle + i), round(center + j), tone);
    }
    if (abs(item.vx) > 20) for (let n = 0; n < 9; n++) { // poeira
      const t = (time * 1.9 + n * 0.23) % 1, back = -sign(item.vx) * (radius * 0.5 + t * 34),
        row = lens.row(item.height) - round(grain(n, 6) * 5 + t * 12);
      for (let k = 0; k < 3 - t * 2; k++) frame.set(round(middle + back + k), row, n % 2 ? COLOR.rockLight : COLOR.rock);
    }
  };

  // O que está atrás de uma fachada fica apagado até ela se abrir, e aí acende em meio segundo. Vai de 0 a 1
  const glowBehind = ({ world }, facade) => {
    if (!facade) return 1;
    return world.opened[facade] === undefined ? 0 : min(1, (world.time - world.opened[facade]) * 2);
  };

  // Feixe de sol: clareia o ar por onde passa e o chão em que bate. Os raios dele são faixas que mudam devagar
  const drawBeam = (frame, { from, height, long, wide, lean, behind }, stage) => {
    const { lens, time } = stage, glow = glowBehind(stage, behind);
    if (!glow) return;
    const top = lens.row(height), left = lens.column(from), foot = left + lean * long, reach = round(wide * 0.68);
    if (top > frame.height || top + long < 0 || max(left, foot) + reach < 0 || min(left, foot) - reach > frame.width) return;
    for (let k = long; k > 0; k -= 110) if (top + k > -80 && top + k < frame.height + 80)
      shine(frame, left + lean * k, top + k, ((k === long ? 56 : 44) + wide * 0.5) * glow);
    const rays = Float32Array.from({ length: reach * 2 + 1 }, (_, i) => 0.62 + 0.38 * sin((i - reach) * 0.5 + sin(time * 0.4) * 2));
    for (let k = max(0, -top); k < min(long, frame.height - top); k++) {
      const row = top + k, half = (wide / 2) * (0.7 + (k / long) * 0.6), middle = round(left + lean * k),
        fade = min(1, k / 26) * (1 - (k / long) * 0.5) * 9.5 * glow;
      for (let i = max(-floor(half), -middle); i <= half && middle + i < frame.width; i++) {
        const at = row * frame.width + middle + i, edge = 1 - abs(i) / half;
        if (BAYER[(row & 3) * 4 + ((middle + i) & 3)] < edge * rays[i + reach] * fade) {
          frame.pixels[at] = edge > 0.45 ? COLOR.sky5 : COLOR.fieldLight;
          frame.shade[at] &= TINT_BITS;
        } else if ((frame.shade[at] & DARK_BITS) > 1) frame.shade[at] = (frame.shade[at] & TINT_BITS) | 1;
      }
    }
    for (let n = 0; n < 4 + wide / 7; n++) { // ciscos de poeira na luz
      const t = (time * 0.07 + grain(n, 2)) % 1, x = round(left + lean * long * t + sin(time * 0.6 + n * 2.1) * wide * 0.4),
        row = round(top + long * t);
      frame.set(x, row, COLOR.white);
      if (x >= 0 && x < frame.width && row >= 0 && row < frame.height) frame.shade[row * frame.width + x] &= TINT_BITS;
    }
  };

  // Coisa presa na rocha maciça. O escuro dela não passa de "dim", e por isso ela aparece mais que a pedra em volta
  const drawStuck = (frame, item, { lens }) => {
    const { pixels, width, height } = SPRITES[item.sprite], left = lens.column(item.x), top = lens.row(item.height) - height;
    const last = min(height, frame.height - top), right = min(width, frame.width - left);
    for (let j = max(0, -top); j < last; j++) for (let i = max(0, -left); i < right; i++) {
      const color = pixels[j * width + i], at = (top + j) * frame.width + left + i;
      if (!color) continue;
      frame.pixels[at] = color;
      if ((frame.shade[at] & DARK_BITS) > item.dim) frame.shade[at] = (frame.shade[at] & TINT_BITS) | item.dim;
    }
    const turn = floor(item.age * 1.3) * 2.1, size = 1 - abs((item.age * 1.3) % 1 - 0.5) * 2; // um brilho que passeia pelas pontas
    if (item.glints) for (const [dx, dy] of [[0, 0], ...CROSS]) for (let k = 1; k <= 1 + size * 2; k++) {
      const x = round(left + width / 2 + cos(turn) * width * 0.29) + dx * k,
        y = round(top + height / 2 + sin(turn) * height * 0.29) + dy * k;
      if (x < 0 || x >= frame.width || y < 0 || y >= frame.height) continue;
      frame.pixels[y * frame.width + x] = COLOR.white;
      frame.shade[y * frame.width + x] &= TINT_BITS;
    }
  };

  // Nuvem no fundo do abismo: três bancos do mesmo mar do horizonte, vistos de cima e de perto, que passam devagar entre os paredões
  const drawAbyss = (frame, { x, width, height, tall }, { biome, lens, time }) => {
    const from = max(0, lens.column(x)), to = min(frame.width, lens.column(x + width));
    if (from >= to || !pictureOf(biome, 'mar')) return;
    const banks = [[0, 0.62, 9, 100], [34, 0.78, 15, 520], [74, 0.92, 24, 860]].map(([down, pace, drift, shift]) =>
      ({ top: lens.row(height + tall) + down - 34, start: floor(lens.left * pace + time * drift) + shift + from }));
    drawBanks(frame, banks, { end: lens.row(height), from, to });
  };

  // --- O retrato vivo ---------------------------------------------------------------------------------------------

  // Um tatu pintado que acena, no meio de uma roda de pontos. Ela gira devagar; conforme puxa alguém, gira mais, aperta e clareia
  const drawPortrait = (frame, { x, width, height, up, pull, age }, { lens }) => {
    const middle = lens.column(x + width / 2), row = lens.row(height + up + 20), count = 15, tight = 1 - pull * 0.45;
    shine(frame, middle, row, 40 + pull * 34 + sin(age * 2) * 2);
    for (let i = 0; i < count; i++) {
      const turn = (i / count) * PI * 2 + age * 0.35, wave = 1 + sin(age * 1.6 + i * 2.1) * 0.05,
        px = round(middle + cos(turn) * 27 * tight * wave), py = round(row + sin(turn) * 20 * tight * wave),
        color = pull > 0.55 || (i + floor(age * 3)) % 5 === 0 ? COLOR.white : i % 2 ? COLOR.taboaTip : COLOR.taboaSpikeLight;
      frame.rect(px - 1, py - 1, 2, 2, color);
    }
    const beat = age % 4.2, pose = beat < 2.4 ? 1 : beat < 3.9 ? 2 + (floor(beat * 5) % 2) : 4, art = SPRITES[`serraRetrato${pose}`];
    frame.blit(art, middle - floor(art.width / 2), row - 16);
  };

  // --- Engenhocas só desta fase --------------------------------------------------------------------------------
  // É uma função porque, quando este arquivo é lido, a tabela das engenhocas ainda não existe: quem as registra é a ficha

  const gadgets = () => ({
    // Vento num pedaço do mapa: "push" empurra para o lado e "lift", para cima (px/s²), até a velocidade "cap". Com "every" e
    // "blows" vem em rajadas, e um segundo antes de cada uma o capim começa a deitar. Enrolado no chão, o tatu nem sente
    'serra-vento': {
      create: ({ x, y, width, tall, push = 0, lift = 0, every = 1, blows = 1, phase = 0, cap = 330, grass = 34, flags = [] }, ground) => ({
        x, width, height: y, tall, push, lift, every, blows, phase, cap, blowing: blows >= every, warned: false, age: 0,
        tufts: Array.from({ length: floor(width / grass) }, (_, n) => round(x + (n + 0.2 + grain(n, x) * 0.6) * grass))
          .map((at) => [at, floorAt(ground, at, y + 50)]).filter(([, height]) => height > y - 70),
        flags: flags.map((at) => [at, floorAt(ground, at, y + 50)]),
      }),
      boxes: ({ blowing, x, width, height, tall }) => (blowing ? [{ x, y: -height - tall, width, height: tall }] : []),
      step: (item, { hero, time }) => {
        const { force, eve } = windAt(item, time), next = { ...item, age: time, blowing: force > 0, warned: eve > 0 };
        const isHeard = next.warned && !item.warned && hero.x > item.x - 260 && hero.x < item.x + item.width + 260;
        return isHeard ? { item: next, events: [{ type: 'gush', at: OFFSTAGE, skin: 'vento' }] } : next;
      },
      touch: (hero, { push, lift, cap }, { dt }) => {
        const along = hero.vx * sign(push);
        if (hero.grounded) {
          if (isCurled(hero) || !push || along > cap || (along < 0 && along > -140)) return {};
          return { hero: { ...hero, vx: hero.vx + push * (along < 0 ? 1.4 : 0.8) * dt } };
        }
        return { hero: { ...hero, vx: hero.vx + (along < cap ? push * dt : 0), vy: lift ? min(330, hero.vy + lift * dt) : hero.vy } };
      },
      front: true,
      draw: drawWind,
    },

    // Mocó de sentinela na pedra: quando o tatu chega perto, corre até "to" e se enfia numa fresta
    'serra-moco': {
      create: ({ x, on, to, near = 190 }, ground) =>
        ({ x: x - 12, width: 25, height: standHeight(ground, { x, on }), to, near, vy: 0, runs: false, age: random(0, 4) }),
      step: (item, { hero, ground }, dt) => {
        const age = item.age + dt, runs = item.runs || (abs(hero.x - item.x) < item.near && abs(hero.y - item.height) < 120),
          toward = sign(item.to - item.x);
        if (!runs) return { ...item, age };
        if (abs(item.to - item.x) < 6) return { item: null, events: [] };
        return { ...tumble(item, ground, toward * 290, dt), runs, age, toward };
      },
      draw: (frame, item, { lens }) => {
        const pose = item.runs ? `serraMoco${3 + (floor(item.age * 13) % 2)}` : item.age % 5 < 3.4 ? 'serraMoco1' : 'serraMoco2',
          sprite = SPRITES[pose];
        standOn(frame, item.runs && item.toward < 0 ? mirrorOf(sprite) : sprite, item.x, lens, item.height);
      },
    },

    // Gavião que levanta voo quando chegam perto demais. A fêmea choca ("nest"): tapa o ovo com o corpo, e o ninho fica. O macho vigia
    // do marco e, quando foge, voa baixo na direção dela
    'serra-gaviao': {
      create: ({ x, on, up, near = 110, nest = false }, ground) => {
        const width = nest ? 44 : 18;
        return { x: x - width / 2, width, height: standHeight(ground, { x, on, up }), near, nest, flies: 0, age: random(0, 3) };
      },
      step: (item, { hero }, dt) => {
        const isScared = Exact.hypot(hero.x - centerX(item), hero.y - item.height) < item.near;
        return { ...item, age: item.age + dt, flies: item.flies || isScared ? item.flies + dt : 0 };
      },
      front: true, // na frente do ovo
      draw: (frame, { x, height, nest, flies, age }, { lens }) => {
        const away = 30 * flies * flies, left = x + (nest ? 5 : 0), rise = nest ? 70 * flies + away : 14 * flies;
        const pose = flies ? `serraVoo${1 + (floor(age * 9) % 3)}` : `serra${nest ? 'Choca' : 'Gaviao'}${age % 4 < 3.2 ? 1 : 2}`;
        if (flies < 5) standOn(frame, SPRITES[pose], left + 90 * flies + away, lens, height + (nest || flies ? 8 : 0) + rise);
        if (nest) standOn(frame, SPRITES.serraNinho, x, lens, height);
      },
    },

    // Pedra que rola atrás do tatu. Chamada, ela estala e treme por "creak" segundos antes de sair do lugar: dá tempo de ver e correr.
    // Em "ends" ela bate no batente da porta e se desfaz: não persegue ninguém para dentro do lago
    'serra-pedra': {
      ...GADGETS.boulder,
      create: (options, ground) => ({ ...GADGETS.boulder.create(options, ground), creak: 0.8, called: 0, ends: options.ends }),
      step: (item, scene, dt) => {
        if (!item.called && scene.signals[item.waits] === undefined) return item;
        const called = item.called + dt, crash = { type: 'crash', skin: 'pedra', at: { x: item.x + item.size / 2, y: item.height } };
        if (!item.called) return { item: { ...item, called }, events: [crash] };
        if (called < item.creak) return { ...item, called };
        const next = GADGETS.boulder.step({ ...item, called, vx: item.awake ? item.vx : item.toward * 80 }, scene, dt);
        return next.x + item.size > item.ends ? { item: null, events: [crash] } : next;
      },
      draw: drawBoulder,
    },

    // Fresta de luz: um feixe que cai inclinado de uma rachadura do teto, em (x, y). "long" é o quanto ele desce, e "behind", a
    // fachada que o esconde
    'serra-fresta': {
      create: ({ x, y, long = 110, wide = 20, lean = -0.4, behind }) =>
        ({ x: x - long * 0.5, width: long, height: y, from: x, long, wide, lean, behind }),
      front: true,
      draw: drawBeam,
    },

    // Moita de cristais escondida atrás da fachada "behind": sem isso, a luz dela vazaria para a rocha em volta e entregaria a passagem
    'serra-cristal': {
      ...GADGETS.lamp,
      create: ({ behind, ...options }, ground) => ({ ...GADGETS.lamp.create(options, ground), behind }),
      draw: (frame, item, stage) => {
        const glow = glowBehind(stage, item.behind), { lens } = stage;
        if (!glow) return;
        shine(frame, lens.column(centerX(item)), lens.row(item.height + 10), item.radius * glow * (1 + sin(item.age * 2) * 0.03));
        SKINS_SERRA.quartzo(frame, item, stage);
      },
    },

    // Retrato que se mexe: a porta escondida para a fase "to". Quem para diante dele é puxado aos poucos para dentro da pedra ("pull", de
    // 0 a 1), e quem se afasta escapa
    'serra-retrato': {
      create: ({ x, on, up = 6, to }, ground) =>
        ({ x: x - 28, width: 56, height: standHeight(ground, { x, on }), up, to, pull: 0, age: 0 }),
      step: (item, { hero }, dt) => {
        const isClose = abs(hero.x - centerX(item)) < 20 && abs(hero.y - item.height) < 26,
          pull = clamp(item.pull + (isClose ? dt / 0.8 : -dt * 2), 0, 1), next = { ...item, age: item.age + dt * (1 + pull * 5), pull };
        if (pull === 1 && item.pull < 1) return { item: next, events: [{ type: 'door', to: item.to }] };
        return isClose && !item.pull ? { item: next, events: [{ type: 'signal', id: 'serra-retrato', sound: 'hush' }] } : next;
      },
      draw: drawPortrait,
    },

    // Osso ou geodo preso na rocha. "dim" vai de 0, aceso, a 7, tão escuro quanto a rocha; "glints" põe um brilho nas pontas dele
    'serra-preso': {
      create: ({ x, on, up = 0, sprite, dim = 3, glints = false }, ground) => {
        const { width } = SPRITES[sprite];
        return { x: round(x - width / 2), width, height: standHeight(ground, { x, on, up }), sprite, dim, glints, age: random(0, 5) };
      },
      step: (item, _, dt) => (item.glints ? { ...item, age: item.age + dt } : item),
      draw: drawStuck,
    },

    // Nuvem que enche um abismo, do fundo, em "y", até "tall" px acima. Fica atrás do terreno
    'serra-abismo': { create: ({ x, y, width, tall }) => ({ x, width, height: y, tall, far: true }), draw: drawAbyss },
  });

  // --- Ar ------------------------------------------------------------------------------------------------------

  // Fiapos de nuvem que passam na frente de tudo, cada vez mais juntos conforme se sobe
  const WISPS = [[0.1, 0.16, 190, 9, 34], [0.55, 0.34, 240, 12, 46], [0.85, 0.08, 160, 8, 28], [0.3, 0.58, 210, 10, 58],
    [0.7, 0.8, 260, 13, 40]];
  const drawAir = (frame, { time, world: { camera } }) => {
    const share = clamp((camera.y - 330) / 260, 0, 1);
    if (!share) return;
    WISPS.forEach(([x, y, wide, tall, pace], n) => {
      const span = frame.width + wide * 2, left = round(wrap(x * span + time * pace - camera.left * 1.25, span) - wide),
        top = round(y * frame.height + camera.y * 0.12 - 60);
      for (let j = -tall; j <= tall; j++) {
        const row = top + j;
        if (row < 0 || row >= frame.height) continue;
        for (let i = max(0, left); i < min(frame.width, left + wide); i++) {
          const across = (i - left) / wide * 2 - 1, body = 1 - across * across - abs(j / tall + sin(across * 4 + n) * 0.35) * 1.25;
          if (body > 0 && BAYER[(row & 3) * 4 + (i & 3)] < body * 9 * share) frame.pixels[row * frame.width + i] = COLOR.cloudLight;
        }
      }
    });
  };

  deepFreeze(Object.assign(BIOMA_SERRA, {
    gadgets,
    trims: TRIMS,
    ledges: LEDGES,
    skins: SKINS_SERRA,
    shelter: paintHouse,
    obstacles: { small: ['serraPedras', 'serraFrade'], large: ['serraFacheiro', 'serraTotem'],
      mound: [{ sprite: 'serraMurundu', breakable: true }] },
    air: drawAir,
  }));
})();
