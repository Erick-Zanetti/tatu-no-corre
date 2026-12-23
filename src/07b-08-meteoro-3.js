/* =====================================================================================================
   BIOMA DA NOITE DO METEORO, terceira parte: o que cai do céu (as estrelas, o meteoro e o que há dentro dele) e a ficha do bioma
   ===================================================================================================== */

const BIOMA_METEORO = (() => {
  const { Math } = globalThis; // atalho para os laços que pintam ponto por ponto
  const { crater: { x: C }, createCells, createNoise, cloudAt, ramp } = METEORO_PAISAGEM;
  const { drawPlume, glowAround, gloomAt } = METEORO_VIDA;
  const DOTS = Float32Array.from(BAYER, (dot) => dot / 16), dither = (x, y) => DOTS[(y & 3) * 4 + (x & 3)];
  const isInside = (points, x) => x >= points[0][0] && x < points.at(-1)[0];

  // --- O meteoro ------------------------------------------------------------------------------------------
  // Medidas no mundo. "top" é o lombo, onde se pisa; "roof", o teto do oco, que à direita baixa até virar a fresta
  const METEOR = {
    top: [[C - 112, 10], [C - 84, 46], [C - 56, 70], [C - 20, 86], [C + 24, 86], [C + 64, 84], [C + 96, 78], [C + 106, 70], [C + 112, 58]],
    roof: [[C - 72, -30], [C - 50, 10], [C - 20, 34], [C + 20, 34], [C + 44, 10], [C + 58, -54], [C + 113, -54]],
    floor: -80, plug: 'meteoro-teto', crater: 'meteoro-cratera',
  };
  const SHEET = { left: C - 122, top: 96, width: 246, height: 220 }; // o retângulo do mundo que os dois desenhos do meteoro ocupam
  // A rachadura aberta, como se vê: mais larga no alto, de beirada quebrada
  const inVent = (x, y) => {
    const off = Math.abs(x - C + 1), rough = Math.sin(y * 0.83) * 1.6 + Math.sin(y * 0.31 + (x > C ? 2 : 0)) * 2.2;
    return y > 21 + off * 0.45 + (Math.floor(x / 4) % 3) * 3 && off < 16 + rough + clamp((y - 70) * 0.25, 0, 4);
  };
  const inHollow = (x, y, floor = METEOR.floor) => y > floor && isInside(METEOR.roof, x) && y < heightOn(METEOR.roof, x);

  const veins = []; // [coluna, linha, distância da rachadura] de cada ponto dos veios que pulsam, no desenho da casca

  // Casca: ferro escuro, amassado como barro por dedos gigantes. Embaixo, atrás, a barriga fica na sombra, e é ali que está a fresta
  const paintShell = (brush) => {
    const cellAt = createCells(brush, 27, 23);
    const [noise, wander] = [[32, 16], [64, 32]].map((sizes) => createNoise({ ...brush, width: 256, height: SHEET.height }, sizes));
    const iron = [COLOR.charDark, COLOR.extra13, COLOR.extra12, COLOR.extra11, COLOR.rockLight];
    const crests = Array.from({ length: SHEET.width }, (_, column) => { // a altura do lombo em cada coluna
      const x = SHEET.left + column;
      return x < C + 112 ? heightOn(METEOR.top, Math.max(C - 112, x)) : 58 - (x - C - 112) * 5;
    });
    for (let row = 0; row < SHEET.height; row++) {
      const y = SHEET.top - row, isBelly = y < METEOR.floor, up = (y - 2) / 88;
      const belly = isBelly ? 112 * Math.sqrt(Math.max(0, 1 - ((METEOR.floor - y) / 38) ** 2)) : 200; // o que se enterrou, arredondado
      const bulge = 5 * Math.sqrt(Math.max(0, 1 - ((y - 4) / 58) ** 2));
      const buried = C - 110 + 22 * clamp((14 - y) / 90, 0, 1) ** 1.3 + noise(20, row) * 7; // à esquerda, a terra que ele empurrou
      const first = Math.ceil(Math.max(C - 112, buried, C - belly * 0.8 + 0.001));
      const last = Math.floor(Math.min(C + 112 + bulge, C + belly - 0.001));
      for (let x = first; x <= last; x++) {
        const column = x - SHEET.left, crest = crests[column];
        if (y > crest) continue;
        const { across, down, tone, edge } = cellAt(column, row), side = (x - C - 4) / 116;
        const round = 1.5 + side * 0.55 + up * 1.25 - Math.max(0, side - 0.5) * Math.max(0, -up) * 3.4 - (isBelly ? 0.8 : 0);
        const dent = (down * 1.5 - across * 1.2) * 0.85 + (tone - 0.5) * 0.4;
        const level = round + dent + (edge < 1.6 ? 0.5 : 0) + (noise(column, row) - 0.36) * 0.9 + (y > crest - 2 ? 1 : 0);
        const far = Math.hypot(x - C, (y - 84) * 1.15); // o ouro aparece nas juntas, e mais perto do alto
        const isVein = far < 20 + wander(column, row) * 170 && wander(row, column % SHEET.height) > 0.22;
        if (isVein && edge < 1.5) veins.push([column, row, far]);
        brush.put(column, row, isVein && edge < 3.4 ? COLOR.extra10 : ramp(column, row, level, iron, 0.35));
      }
    }
    const foot = SHEET.top - METEOR.floor - 1;
    for (let i = 0; i < 21; i++) { // a fresta: um canto de sombra rente ao chão, com um fio de luz no fundo
      const tall = 24 * (1 - (i / 22) ** 1.7), x = C + 112 - i - SHEET.left;
      for (let k = 0; k < Math.max(tall, (i - 7) * 0.5); k++) {
        const isLit = k < (i - 7) * 0.5 && dither(x, k) < 0.75 - k * 0.12;
        if (isLit || k < tall) brush.put(x, foot - k, isLit ? (k < 2 ? COLOR.extra8 : COLOR.extra10) : COLOR.ink);
      }
    }
  };

  // Mãe-do-Ouro, a dona da casa: a bola de fogo que esconde ouro onde cai. Dorme nas facetas, com o cabelo escorrendo pelas paredes.
  // k traço, d sombra, l luz, r boca. Nos olhos abertos, w é o branco e o, a íris
  const FACE = { axis: 12, rows: [
    '............l............', '...........lll...........', '............l............', '....ddddd.......ddddd....',
    '..ddd...dd.....dd...ddd..', '.........................', '.........................', '..k.......k...k.......k..',
    '..kk.....kk...kk.....kk..', '...kkkkkkk..d..kkkkkkk...', '....k.k.k...d...k.k.k....', '............d............',
    '...........dl............', '..........dll.d..........', '..........ddddd..........', '.........................',
    '.........................', '..........kk.kk..........', '........kkrrkrrkk........', '.........krrlrrk.........',
    '...........kkk...........',
  ] };
  const AWAKE = { axis: 12, rows: [
    '.........................', '...kkkkkkk.....kkkkkkk...', '..kwwwwwwwk...kwwwwwwwk..', '..kwwwwwwwk...kwwwwwwwk..',
    '...kwwwwwk.....kwwwwwk...', '....kkkkk.......kkkkk....',
  ] };

  const GOLD = [COLOR.extra6, COLOR.extra7, COLOR.extra8, COLOR.extra9, COLOR.extra10], FACE_Y = 5; // altura do meio do rosto
  const HAIR = [COLOR.extra9, COLOR.extra7, COLOR.extra8, COLOR.extra6];
  const paintFace = (brush, middle, row) => {
    for (let side = -1; side <= 1; side += 2) for (let strand = 0; strand < 15; strand++) { // cabelo
      let x = middle + side * (1 + strand * 0.5), y = row - 25 + strand * 0.5;
      for (let k = 0; k < 74 + strand * 2; k++) {
        const fall = clamp(k / 26, 0, 1); // nasce para o lado e depois escorre
        x += side * (0.35 + strand * 0.045) * (1 - fall * 0.55) + Math.sin(k * 0.17 + strand * 0.7) * 0.32; y += 0.35 + fall * 0.55;
        if (brush.get(x, y)) brush.put(x, y, HAIR[(strand + (k > 40 ? 1 : 0)) % 4]);
      }
    }
    for (let dy = -21; dy <= 21; dy++) for (let dx = -15; dx <= 15; dx++) {
      const wide = 15 - Math.max(0, dy) ** 1.5 * 0.075, far = (dx / wide) ** 2 + (dy / 21.5) ** 2;
      const skin = ramp(middle + dx, row + dy, 0.35 + dx * 0.035 + dy * 0.018 + far * 0.95, GOLD.slice(0, 3), 0.5);
      if (far <= 1) brush.put(middle + dx, row + dy, far > 0.88 ? COLOR.extra9 : skin);
    }
    brush.stamp(FACE, middle, row + 14, { k: COLOR.extra10, d: COLOR.extra8, l: COLOR.white, r: COLOR.extra9 });
  };

  // Lasca de cristal: uma face clara, outra escura, da parede para o meio
  const paintShard = (brush, x, y, angle, length, half) => {
    for (let k = 0; k < length; k++) {
      const wide = half * (k < length * 0.62 ? 1 : (1 - k / length) / 0.38);
      for (let i = -wide; i <= wide; i += 0.5) {
        const column = Math.round(x + Math.cos(angle) * k - Math.sin(angle) * i);
        const row = Math.round(y + Math.sin(angle) * k + Math.cos(angle) * i);
        const light = k > length * 0.6 ? COLOR.white : COLOR.extra6, dull = i < wide * 0.4 ? COLOR.extra7 : COLOR.extra9;
        const isEdge = Math.abs(i) > wide - 0.6;
        if (brush.get(column, row)) brush.put(column, row, isEdge ? COLOR.extra10 : i < -wide * 0.2 ? light : dull);
      }
    }
  };

  // Cristais em volta do oco: [distância do meio, altura, ângulo, comprimento, meia largura]
  const SHARDS = [
    [-73, -62, -0.25, 26, 4], [-73, -44, 0.2, 20, 3], [-64, -14, 0.5, 22, 4], [-60, -80, -1.1, 30, 5], [-46, -80, -1.35, 20, 4],
    [-70, -80, -0.8, 24, 4], [-56, 0, 0.75, 16, 3], [56, -30, 2.7, 24, 4], [52, -10, 2.4, 20, 4], [46, 6, 2.2, 15, 3],
    [44, -80, -1.9, 26, 5], [57, -80, -2.2, 24, 4], [34, -80, -1.7, 17, 3], [59, -52, 2.9, 20, 3],
  ];

  // Oco: facetas douradas, claras em volta do ovo e escuras nos cantos, como um geodo, com o altar no meio
  const paintGold = (brush) => {
    const cellAt = createCells(brush, 17, 13), column = (x) => x - SHEET.left, line = (y) => SHEET.top - y, middle = column(C - 1);
    for (let x = METEOR.roof[0][0]; x < METEOR.roof.at(-1)[0]; x++) {
      const roof = heightOn(METEOR.roof, x), crest = heightOn(METEOR.top, x), i = column(x);
      for (let y = Math.floor(crest); y > METEOR.floor - 5; y--) {
        const row = line(y);
        if (y >= roof && !inVent(x, y)) continue;
        if (y <= METEOR.floor) { brush.put(i, row, GOLD[METEOR.floor - y] ?? COLOR.extra10); continue; } // o chão
        const { across, down, tone, edge } = cellAt(i, row), far = Math.hypot((x - C) / 70, (y + 22) / 62);
        const bevel = edge < 1.1 ? (across > down ? 0.9 : -0.7) : 0;
        brush.put(i, row, ramp(i, row, 0.7 + far * 2.5 + (tone - 0.5) * 1.5 - (across - down) * 0.6 - bevel, GOLD, 0.16));
      }
    }
    for (const [x, y, ...shape] of SHARDS) paintShard(brush, column(C + x), line(y), ...shape);
    paintFace(brush, middle, line(FACE_Y));
    for (let k = 0; k < 34; k++) for (let i = -22; i <= 22; i++) { // o altar
      const half = k < 4 ? 22 : 13 + Math.abs(k - 18) ** 1.4 * 0.13, share = i / half;
      if (Math.abs(share) > 1) continue;
      const facet = GOLD[clamp((Math.floor((share + 1) * 2.5) % 3) + (share > 0.2 ? 1 : 0) + (k > 26 ? 1 : 0), 0, 3)];
      const isEdge = Math.abs(share) > 0.93 || k === 4;
      brush.put(middle + i, line(-46) + k, k < 2 ? COLOR.white : isEdge ? COLOR.extra10 : k < 4 ? COLOR.extra6 : facet);
    }
  };

  addSprites({
    meteoroCasca: drawing(SHEET.width, SHEET.height, paintShell, 71), meteoroOuro: drawing(SHEET.width, SHEET.height, paintGold, 9),
  });

  // Copia um dos dois desenhos para o lugar dele no mundo, sem escuro por cima, só nos pontos em que "shows" deixa
  const drawSheet = (frame, name, { lens }, shows) => {
    const sprite = SPRITES[name], left = SHEET.left - lens.left, top = lens.row(SHEET.top);
    const lastRow = Math.min(sprite.height, frame.height - top), lastColumn = Math.min(sprite.width, frame.width - left);
    for (let row = Math.max(0, -top); row < lastRow; row++) for (let column = Math.max(0, -left); column < lastColumn; column++) {
      const color = sprite.pixels[row * sprite.width + column], at = (top + row) * frame.width + left + column;
      if (color && shows(column, row)) { frame.pixels[at] = color; frame.shade[at] = 0; }
    }
    return { left, top };
  };

  // Rachaduras do teto, de baixo para cima: a cada linha, a distância do meio
  const ROOF_CRACKS = [[-13, 27, 3], [-2, 52, 11], [10, 38, 6]].map(([from, length, seed]) => {
    const dice = createDice(seed);
    let x = from, lean = 0;
    return Array.from({ length }, (_, k) => { if (k % 4 === 0) lean = dice.jitter(2.6); x = clamp(x + lean, -18, 16); return x; });
  });
  // Encostado do lado de fora ainda não vale
  const isHeroInside = ({ x, y }) => x > C - 78 && x < C + 106 && y < 24 && y > METEOR.floor - 8;

  // Grãos de luz que sobem devagar de um canto, à velocidade "pace"
  const riseMotes = (frame, { lens, time }, { x, y, width, tall, count, pace = 0.16 }) => {
    for (let i = 0; i < count; i++) {
      const along = (time * pace * (0.7 + grain(i, 3) * 0.6) + grain(i, 8)) % 1;
      const column = lens.column(x + grain(i, 21) * width + Math.sin(time * 0.9 + i * 2) * 5);
      if (Math.sin(along * Math.PI) > 0.25) frame.set(column, lens.row(y + along * tall), i % 3 ? COLOR.extra7 : COLOR.extra6);
    }
  };

  // O teto racha de baixo para cima, por "since" segundos, e a luz passa
  const drawRoofCracks = (frame, { lens }, since) => {
    for (const crack of ROOF_CRACKS) crack.slice(0, since * 80).forEach((off, k) => {
      const x = lens.column(C - 1 + off), y = lens.row(34 + k), wide = k < 14 ? 2 : 1;
      for (let i = -1; i <= wide; i++) frame.set(x + i, y, i < 0 || i === wide ? COLOR.extra9 : k < 24 ? COLOR.white : COLOR.extra6);
    });
  };

  // O fiapo de luz que escapa da fresta
  const drawSlitGlow = (frame, stage) => {
    const { lens, time } = stage, mouth = lens.column(C + 112), floor = lens.row(METEOR.floor), breath = Math.sin(time * 1.7) * 0.08;
    for (let i = 0; i < 46; i++) for (let k = 0; k < 2 + i * 0.13; k++) {
      const isLit = dither(mouth + i, floor - k) < 0.5 - i / 100 - k * 0.05 + breath;
      if (isLit) frame.set(mouth + i, floor - k, i < 12 ? COLOR.extra7 : COLOR.extra8);
    }
    riseMotes(frame, stage, { x: C + 116, y: METEOR.floor + 4, width: 44, tall: 190, count: 9 });
  };

  // Com o teto quebrado, um facho dourado sobe para o céu
  const drawBeam = (frame, { lens, time }) => {
    const beam = lens.column(C - 1), rim = lens.row(86);
    for (let k = Math.max(0, rim - frame.height + 1); k < Math.min(rim, 230); k++) {
      const half = 17 + k * 0.12;
      for (let i = Math.max(-Math.floor(half), -beam), last = Math.min(half, frame.width - 1 - beam); i <= last; i++) {
        const light = 0.62 - k / 300 - Math.abs(i / half) ** 2 * 0.35 + Math.sin(time * 1.3 + i * 0.4) * 0.07;
        if (dither(beam + i, rim - k) < light - 0.12) frame.set(beam + i, rim - k, k < 70 ? COLOR.extra7 : COLOR.extra8);
      }
    }
  };

  // A casca, com os veios que pulsam: o calor corre por eles, do alto para as pontas
  const VEIN_TONES = [COLOR.extra6, COLOR.extra7, COLOR.extra8, COLOR.extra9];
  const drawShell = (frame, { clear }, stage) => {
    const { world: { opened, items }, time } = stage, isOpen = opened[METEOR.plug] !== undefined, gone = clear * 1.05;
    const isShown = (column, row) => {
      const x = SHEET.left + column, y = SHEET.top - row;
      return !(isOpen && inVent(x, y)) && !(gone > dither(column, row) && inHollow(x, y, METEOR.floor - 5));
    };
    const { left, top } = drawSheet(frame, 'meteoroCasca', stage, isShown);
    for (const [column, row, along] of veins) {
      if (!isShown(column, row)) continue;
      const beat = Math.sin(time * 2.1 - along * 0.13) * 0.5 + 0.5;
      frame.set(left + column, top + row, VEIN_TONES[clamp(Math.floor(along / 34 + (1 - beat) * 2.4), 0, 3)]);
    }
    if (!isOpen) drawRoofCracks(frame, stage, items.find(({ kind }) => kind === 'meteoroTeto')?.since ?? 0);
    drawSlitGlow(frame, stage);
    if (isOpen) drawBeam(frame, stage);
  };

  // Quando alguém leva o ovo, a dona da casa abre os olhos e o acompanha com eles. De vez em quando, pisca
  const EYES = { k: COLOR.extra10, w: COLOR.white, o: COLOR.ember }, IRIS = ['oko', 'oko', '.o.'];
  const drawEyes = (frame, { lens, world: { hero } }, awake) => {
    if (awake < 0.4 || awake % 2.8 > 2.66) return;
    const left = lens.column(C - 1) - AWAKE.axis, top = lens.row(FACE_Y) - 1, look = clamp(Math.round((hero.x - C) / 24), -1, 1);
    const stampAt = (rows, x, y) => rows.forEach((line, j) => [...line].forEach((letter, i) => {
      if (letter !== '.') frame.set(x + i, y + j, EYES[letter]);
    }));
    stampAt(AWAKE.rows, left, top);
    for (const eye of [5, 17]) stampAt(IRIS, left + eye + look, top + 2);
  };

  // Uma estrela descendo, com o rabo que ela risca no céu, e o lugar onde vai bater, que pisca no chão
  const drawFallingStar = (frame, { x, height, start, end, clock }, { lens }) => {
    const headX = lens.column(x), headY = lens.row(height), backX = start[0] - end[0], backY = start[1] - end[1];
    const stretch = 1.3 / Math.hypot(backX, backY);
    for (let n = 64; n >= 0; n--) {
      const left = Math.round(headX + backX * stretch * n), top = Math.round(headY - backY * stretch * n);
      const half = n < 8 ? 3 : n < 26 ? 2 : n < 46 ? 1 : 0;
      const color = n < 9 ? COLOR.white : n < 26 ? COLOR.star : n < 44 ? COLOR.starDim : COLOR.extra3;
      for (let j = -half; j <= half; j++) for (let i = -half; i <= half; i++) {
        if (Math.abs(i) + Math.abs(j) <= half + 1 && dither(left + i, top + j) > n / 70) frame.set(left + i, top + j, color);
      }
    }
    shine(frame, headX, headY, 96);
    const spot = lens.column(end[0]), floor = lens.row(end[1]), pulse = Math.floor(clock * 9) % 2;
    for (let i = -9; i <= 9; i += 3) frame.set(spot + i, floor - 2 - pulse, COLOR.star);
  };

  const gadgets = {
    // A casca do meteoro. Quem a pinta é o "air", para ficar na frente até dos remendos. Some só em cima do oco, e só com o tatu lá dentro
    meteoroCasca: {
      create: () => ({ x: C - 112, width: 224, height: 60, clear: 0 }),
      step: (item, { hero, opened }, dt) => {
        const isAway = opened[METEOR.crater] === undefined || !isHeroInside(hero);
        return { ...item, clear: approach(item.clear, isAway ? 0 : 1, dt * 4.5) };
      },
      draw: () => {},
    },
    // O lado de dentro: ouro vivo, que some junto com a volta da casca
    meteoroOuro: {
      create: () => ({ x: C - 76, width: 190, height: -40, awake: 0 }),
      step: (item, { eggs, hero }, dt) => (eggs.includes(0) && isHeroInside(hero) ? { ...item, awake: item.awake + dt } : item),
      draw: (frame, { awake }, stage) => {
        const { world: { opened, items }, time } = stage, isOpen = opened[METEOR.plug] !== undefined;
        if (opened[METEOR.crater] === undefined || (!isOpen && !items.find(({ kind }) => kind === 'meteoroCasca').clear)) return;
        const isShown = (column, row) => isOpen || SHEET.top - row < 34 || !inVent(SHEET.left + column, SHEET.top - row);
        const { left, top } = drawSheet(frame, 'meteoroOuro', stage, isShown);
        const glint = Math.floor(time * 1.6) * 37; // uma faceta ou outra pisca
        for (let i = 0; i < 5; i++) {
          const column = 50 + ((glint + i * 61) % 120), row = 70 + ((glint * 3 + i * 43) % 96);
          if (!inHollow(SHEET.left + column, SHEET.top - row)) continue;
          for (const [dx, dy] of [[0, 0], ...CROSS]) frame.set(left + column + dx, top + row + dy, COLOR.extra6);
        }
        drawEyes(frame, stage, awake);
        riseMotes(frame, stage, { x: C - 60, y: METEOR.floor + 6, width: 110, tall: 96, count: 12, pace: 0.1 });
      },
    },
    // Estrela que cai: "time" s depois do aviso bate em (x, y) e abre os remendos de "opens". Com "width", fica cravada e vira degrau.
    // Não machuca ninguém
    meteoroEstrela: {
      create: ({ x, y, width = 0, tall = 34, from = [-420, 420], time = 1.5, waits, opens = [] }) => ({
        x: x + from[0], width: 12, height: y + from[1], end: [x, y], start: [x + from[0], y + from[1]],
        wide: width, tall, time, waits, opens, clock: 0, down: false,
      }),
      solid: ({ down, wide, x, width, height }) => (down && wide ? { x, width, top: height, through: true } : null),
      boxes: ({ down, clock, wide, x, width, height, tall }) => (
        down && wide && clock < 0.1 ? [{ x, y: -height, width, height: tall }] : []
      ),
      step: (item, { signals }, dt) => {
        if (item.down) return item.clock < 9 ? { ...item, clock: item.clock + dt } : item;
        if (!heard(item, signals)) return item;
        const clock = item.clock + dt, along = clock / item.time, { start, end } = item;
        if (along < 1) return { ...item, clock, x: lerp(start[0], end[0], along), height: lerp(start[1], end[1], along) };
        const landed = { ...item, down: true, clock: 0, x: end[0] - item.wide / 2, width: item.wide || 12, height: end[1] };
        const crash = { type: 'crash', at: { x: end[0], y: end[1] }, skin: 'estrela' };
        return { item: landed, events: [crash, ...item.opens.map((plug) => ({ type: 'open', plug, quiet: true }))] };
      },
      touch: (hero, { height }) => (hero.y < height ? { hero: { ...hero, y: height, vy: Math.max(0, hero.vy), grounded: false } } : {}),
      draw: (frame, item, stage) => {
        if (!item.down && item.clock) drawFallingStar(frame, item, stage);
        if (!item.down || !item.wide) return;
        const { lens, time } = stage, x = lens.column(item.x), y = lens.row(item.height);
        frame.blit(SPRITES.meteoroDegrau, x - 3, y - 2);
        const beat = item.clock < 1.4 ? 0 : Math.floor(time * 2 + item.x) % 3; // o caco de céu cintila
        for (let i = 9; i < item.width - 8; i += 9) if ((i + beat) % 3 !== 1) frame.set(x + i, y + 11 + (i % 7), COLOR.star);
      },
    },
    // Teto do oco. Sem o ovo "egg" no lugar, racha; daí em diante, a cabeça do tatu, num pulo, abre o remendo "plug". O sopro que sai do
    // oco o joga para fora, naquela hora e sempre que ele pular ali de novo. Fechado, segura quem passa por cima, na altura "crest"
    meteoroTeto: {
      create: ({ x, y, width, plug, egg, crest }) => ({ x: x - width / 2, width, height: y, plug, egg, crest, since: 0 }),
      solid: ({ open, x, width, height, crest }) => (open ? null : { x, width, top: crest, base: height }),
      step: (item, { eggs }, dt) => (eggs.includes(item.egg) && item.since < 9 ? { ...item, since: item.since + dt } : item),
      boxes: ({ x, width, height, since }) => (since > 0.6 ? [{ x, y: -height, width, height: 12 }] : []),
      touch: (hero, item) => {
        if (hero.vy < 60) return {};
        const { plug, x, width, height, open } = item, at = { x: x + width / 2, y: height + 20 };
        const events = open ? [] : [{ type: 'open', plug, quiet: true }, { type: 'crash', at, skin: 'ouro' }];
        return { hero: { ...hero, vy: Math.max(hero.vy, 660) }, item: { ...item, open: true }, events };
      },
      draw: () => {},
    },
  };

  // Degrau de estrela: um caco de céu, de topo liso, cravado na ponta da agulha de pedra
  const paintStep = (brush) => {
    const { width, height } = brush, cellAt = createCells(brush, 14, 12), glass = [COLOR.extra2, COLOR.extra3, COLOR.extra4, COLOR.extra5];
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const half = 27 - Math.max(0, y - 8) * 0.24, side = x - width / 2 + 0.5;
      if (Math.abs(side) > half) continue;
      const { across, down, tone, edge } = cellAt(x, y);
      const face = ramp(x, y, 1.5 + across - down + (tone - 0.5) - y / 40 + side / 60, glass, 0.3);
      brush.put(x, y, y < 2 ? COLOR.star : y < 4 ? COLOR.extra5 : edge < 1 ? COLOR.extra1 : face);
    }
    for (let x = 6; x < width - 6; x++) { // os cacos em volta do pé
      const tall = 11 - Math.abs(x - width / 2) * 0.32 + (x % 5);
      for (let k = 0; k < tall; k++) {
        brush.put(x, height - 2 - k, k > tall - 2 ? COLOR.charLight : (x + k * 2) % 7 < 2 ? COLOR.charDark : COLOR.char);
      }
    }
    inkAround(brush);
  };
  addSprites({ meteoroDegrau: drawing(56, 56, paintStep, 4) });

  // --- O céu ----------------------------------------------------------------------------------------------------

  const slopeX = 0.976, slopeY = 0.217, SLOPE = slopeY / slopeX; // por onde tudo cai nesta noite: para a direita e um pouco para baixo
  const isSky = new Uint8Array(256);
  Object.entries(COLOR).forEach(([name, color]) => { if (/^(sky|star|extra[1-5]$)/.test(name)) isSky[color] = 1; });
  const HEAT = [COLOR.extra9, COLOR.ember, COLOR.extra8, COLOR.extra7, COLOR.extra6, COLOR.white]; // do rabo para o miolo

  // Depois do tombo, o horizonte fica em brasa enquanto dura a terra queimada
  const warmHorizon = (frame, { view, world: { hero, opened } }) => {
    if (opened[METEOR.crater] === undefined) return;
    const share = clamp((hero.x - C + 260) / 500, 0, 1) * clamp((8900 - hero.x) / 600, 0, 1), middle = view.groundY - 62;
    if (share) for (let row = Math.max(0, middle - 100), last = Math.min(frame.height, middle + 100); row < last; row++) {
      const most = share * 7.5 * (1 - Math.abs((row & ~3) + 2 - middle) / 100);
      for (let i = 0; i < 4; i++) if (BAYER[(row & 3) * 4 + i] < most) {
        for (let at = row * frame.width + i, end = (row + 1) * frame.width; at < end; at += 4) frame.shade[at] = TINT.fire;
      }
    }
  };

  // Riscos no céu, só por trás de tudo: finos na largada, cada vez maiores e mais dourados até o grande cair
  const drawStreaks = (frame, { time, world: { hero, opened } }) => {
    const isOver = opened[METEOR.crater] !== undefined, grown = isOver ? 0.6 : clamp(hero.x / (C - 820), 0, 1);
    const pace = lerp(2.4, 1.15, grown);
    const cold = grown > 0.7 ? [COLOR.extra7, COLOR.extra9] : [COLOR.star, COLOR.starDim];
    const [near, far] = isOver ? [COLOR.fireLight, COLOR.fireDark] : cold;
    for (let lane = 0; lane < (grown > 0.55 ? 2 : 1); lane++) {
      const turn = time / pace + lane * 0.47, number = Math.floor(turn) + lane * 50, along = (turn % 1) * 1.7;
      if (along > 1) continue;
      const length = Math.round(26 + grown * grown * 120), half = Math.floor(grown * grown * 3.4), reach = 90 + length * 1.5;
      const headX = (grain(number, 1) * 1.1 - 0.15) * frame.width + along * reach;
      const headY = 14 + grain(number, 2) * frame.height * 0.3 + along * reach * SLOPE;
      for (let n = 0; n < length; n++) {
        const wide = n < half ? Math.round(Math.sqrt(half * half - (half - n) ** 2)) : Math.round(half * (1 - n / length));
        const fade = n / length + Math.abs(along - 0.5) * 0.7;
        for (let k = -wide; k <= wide; k++) {
          const x = Math.round(headX - n), y = Math.round(headY - n * SLOPE) + k, at = y * frame.width + x;
          if (x < 0 || y < 0 || x >= frame.width || y >= frame.height || !isSky[frame.pixels[at]] || dither(x, y) < fade - 0.1) continue;
          const isCore = n < 3 + half * 3 && Math.abs(k) < Math.max(1, half);
          frame.pixels[at] = isCore ? COLOR.white : n < length * 0.4 ? near : far;
        }
      }
    }
  };

  const isHot = new Uint8Array(256); // o que já é fogo, e o clarão não tinge
  HEAT.forEach((color) => { isHot[color] = 1; });

  // O meteoro vindo cresce enquanto chega. Onde ele está na tela, o tamanho dele e o do rabo
  const cometAt = ({ x, height, clock, time }, lens) => {
    const near = clock / time;
    return { x: lens.column(x), y: lens.row(height), near, size: 13 + near ** 2.4 * 84, tail: 230 + near * 330 };
  };

  // O rabo de fogo, que atravessa a tela e passa por trás do tatu
  const drawTail = (frame, item, { lens, time }) => {
    if (!item.clock) return;
    const { x, y, size, tail } = cometAt(item, lens), { width, height, pixels, shade } = frame, flow = time * 420;
    for (let n = Math.max(Math.round(size * 0.2), x - width + 1), last = Math.min(tail, x); n <= last; n++) {
      const share = n / tail, half = size * Math.min(1.05, 0.84 + (n / size) * 0.22) * (1.06 - share) ** 0.75, column = x - n;
      const middle = Math.round(y - n * SLOPE);
      for (let k = -Math.ceil(half), row = middle + k; k <= half; k++, row++) {
        if (row < 0 || row >= height) continue;
        const heat = 4.4 - share * 5 - (Math.abs(k) / half) ** 2.4 * 5.4 + (cloudAt(n * 0.45 - flow, k * 1.7 + 64) - 0.44) * 6.5;
        const at = row * width + column;
        if (heat > dither(column, row)) { pixels[at] = ramp(column, row, heat - 0.5, HEAT, 0.7); shade[at] = 0; }
      }
    }
    for (let i = 0; i < 22; i++) { // fagulhas que se soltam
      const along = (time * 1.6 + grain(i, 5)) % 1, n = along * tail * 0.8, bit = along < 0.5 ? 2 : 1;
      const row = Math.round(y - n * SLOPE + (grain(i, 9) - 0.5) * size * 3 + along * along * 46);
      frame.rect(Math.round(x - n), row, bit, bit, i % 2 ? COLOR.extra6 : COLOR.ember);
    }
  };

  // A cabeça, na frente de tudo: é a mesma pedra que depois fica encalhada, com o ouro aceso nas juntas e a frente em brasa branca
  const drawHead = (frame, item, { lens }) => {
    const { x, y, near, size } = cometAt(item, lens), rock = SPRITES.meteoroCasca, reach = Math.ceil(size * 1.16), zoom = 98 / size;
    glowAround(frame, x, y, 150 + near * 260, TINT.fire, 0.8, isHot); // o clarão corre pelo campo embaixo dele
    shine(frame, x, y, 230);
    for (let k = -reach; k <= reach; k++) for (let i = -reach; i <= reach; i++) {
      const column = x + i, row = y + k, at = row * frame.width + column;
      if (column < 0 || row < 0 || column >= frame.width || row >= frame.height) continue;
      const front = (i * slopeX + k * slopeY) / size, bump = (cloudAt(i * 0.42 + 9, k * 0.42 + 90) - 0.44) * 0.5;
      const far = Math.hypot(i, k) / size + bump, glow = front * 3.4 + far * 1.2 + bump * 6;
      if (far > 1 && !(far < 1.12 && front > 0.3 && dither(column, row) < front - 0.3)) continue; // na frente, o ar em brasa
      const color = rock.pixels[Math.round(SHEET.top + k * zoom * 0.86) * rock.width + Math.round(C - SHEET.left + i * zoom)];
      const isSeam = color === COLOR.extra10, stone = glow > 1.9 ? ramp(i + 256, k + 256, glow + 0.6, HEAT, 0.7) : color || COLOR.extra13;
      frame.pixels[at] = far > 1 ? COLOR.white : isSeam ? COLOR.extra6 : stone; frame.shade[at] = 0;
    }
  };

  // A pancada: um anel de luz que se abre e torrões que voam em arco, por um segundo e pouco
  const drawBlast = (frame, age, { lens }) => {
    const x = lens.column(C), y = lens.row(30), ring = age * 860, thick = 7 + 12 * (1 - age / 0.7);
    if (age < 0.7) for (let row = 0; row < frame.height; row++) {
      const reachAt = (radius) => Math.sqrt(Math.max(0, radius * radius - (row - y) ** 2)), outer = reachAt(ring + thick);
      for (let i = Math.floor(reachAt(ring)); i < outer; i++) for (const column of [x - i, x + i]) {
        if (dither(column, row) < 1.5 - age * 1.6 - cloudAt(i * 0.6, row * 0.6) * 1.1) frame.set(column, row, COLOR.extra6);
      }
    }
    for (let i = 0; i < 40; i++) {
      const force = 170 + grain(i, 3) * 330, angle = 0.35 + (i / 40) * 2.44, bit = 2 + Math.floor(grain(i, 7) * 4);
      for (let n = 3; n >= 0; n--) { // o torrão e o rastro em brasa dele
        const t = Math.max(0, age - n * 0.035), size = n ? 2 : bit, trail = n > 1 ? COLOR.extra9 : COLOR.fireLight;
        const column = lens.column(C + Math.cos(angle) * (40 + force * t));
        const row = lens.row(70 + Math.sin(angle) * force * t * 1.2 - 330 * t * t);
        frame.rect(column, row, size, size, n ? trail : i % 3 ? COLOR.char : COLOR.extra8);
      }
    }
  };

  const SMOKE = [COLOR.charLight, COLOR.char, COLOR.charDark, COLOR.extra10];
  gadgets.meteoroFumaca = { // a coluna que sobe da cratera, por trás do terreno
    create: () => ({ x: C - 90, width: 320, height: 60, far: true }),
    draw: (frame, item, { lens, time, world }) => {
      if (world.opened[METEOR.crater] === undefined) return;
      const grown = Math.min(1, (world.time - world.opened[METEOR.crater]) / 3);
      const shape = { tall: 330, shown: grown, from: 20, to: 82, lean: 150, flow: 46, thin: 0.9 };
      drawPlume(frame, { x: lens.column(C - 6), floor: lens.row(60), ...shape, tones: SMOKE }, time);
    },
  };

  // O que fica na frente de tudo: o meteoro chegando, a pancada, a casca e, daí em diante, brasas miúdas no ar
  const drawAir = (frame, stage) => {
    const { lens, time, level, world } = stage, { opened, hero, items } = world;
    shadeClosed(frame, lens, level, opened);
    if (opened[METEOR.crater] === undefined) {
      const comet = items.find(({ kind }) => kind === 'comet');
      if (comet?.clock) drawHead(frame, comet, stage);
      return;
    }
    const age = world.time - opened[METEOR.crater];
    if (isSeen(frame, stage, SHEET.left, SHEET.width + 60)) drawShell(frame, items.find(({ kind }) => kind === 'meteoroCasca'), stage);
    if (age < 1.4) drawBlast(frame, age, stage);
    if (hero.x < C - 700 || hero.x > 8700) return;
    for (let i = 0; i < 34; i++) {
      const deep = 0.7 + grain(i, 4) * 0.6;
      const x = wrap(grain(i, 1) * 900 - lens.left * deep + time * 16 * deep + Math.sin(time + i) * 9, frame.width);
      const along = (time * 0.09 * deep + grain(i, 2)) % 1, y = frame.height * (1.05 - along * 1.1), size = deep > 1.1 ? 2 : 1;
      const isLit = Math.sin(time * 5 + i * 2.3) > -0.4;
      if (isLit) frame.rect(Math.round(x), Math.round(y), size, size, i % 3 ? COLOR.ember : COLOR.fireLight);
    }
  };

  // O motor pinta mais claro o remendo que tapa um vão. Enquanto ele está fechado, isto o deixa no escuro da terra em volta
  const HIDDEN = ['meteoro-boca', 'meteoro-claraboia', 'meteoro-montinho', METEOR.crater], gloomy = new Uint8Array(512 * 16);
  const shadeClosed = (frame, { left, base }, { dark, relief, ground }, opened) => {
    if (!gloomy[511 * 16]) for (let i = 0; i < gloomy.length; i++) gloomy[i] = gloomAt(i >> 4, dark, BAYER[i & 15]);
    for (const { id, top: tops, base: bases } of relief) {
      if (!HIDDEN.includes(id) || opened[id] !== undefined) continue;
      const { shade, width, height } = frame, [from, high] = tops[0];
      const isCliff = heightOn(ground, from - 1) < high - 8; // no barranco, a claridade do céu também entra de lado
      for (let column = Math.max(0, from - left), last = Math.min(width, tops.at(-1)[0] - left); column < last; column++) {
        const x = column + left, rowOf = (points) => base - Math.round(heightOn(points, x)), surface = rowOf(ground);
        const inward = isCliff ? x - from + 4 : 511;
        for (let row = Math.max(0, surface + 10, rowOf(tops)), end = Math.min(height, rowOf(bases)); row < end; row++) {
          const depth = Math.min(511, row - surface, inward), gloom = gloomy[(depth << 4) | ((row & 3) << 2) | (column & 3)];
          const at = row * width + column;
          shade[at] = (shade[at] & TINT_BITS) | gloom;
        }
      }
    }
  };

  // Os dois desenhos do meteoro são grandes: ficam prontos na largada, junto com outra pintura, para a tela não engasgar na hora do tombo
  const alongside = (picture, name) => ({ ...picture, paint: (brush) => { picture.paint(brush); return SPRITES[name]; } });
  const { skins, gadgets: life, ledges, shelter, obstacles } = METEORO_VIDA, { stone, wall } = METEORO_PAISAGEM;
  return deepFreeze({
    ...METEORO_PAISAGEM, id: 'meteoro',
    trims: [...METEORO_PAISAGEM.trims, { on: 'top', kind: 'areia', every: 96, odds: 0.62, reach: 34, paint: METEORO_ESTRAGO.paintFissure }],
    ledges, shelter, obstacles, lights: false, clouds: false, meteor: METEOR,
    stone: alongside(stone, 'meteoroOuro'), wall: alongside(wall, 'meteoroCasca'),
    gadgets: { ...life, ...METEORO_ESTRAGO.gadgets, ...METEORO_SUBSOLO.gadgets, ...gadgets }, skins: { ...skins, meteoro: drawTail },
    behind: (frame, stage) => { drawStreaks(frame, stage); warmHorizon(frame, stage); }, air: drawAir,
  });
})();
