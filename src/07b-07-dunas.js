/* =====================================================================================================
   BIOMA DE DUNAS E FERVEDOUROS, primeira parte: as cores, a paisagem ao longe e a areia
   Fim de tarde no Jalapão. O sol baixo vem da direita: a encosta que desce está acesa, em ouro, e a que sobe fica na sombra, em lilás.
   É a cara do lugar e é um aviso para quem corre: no ouro se rola, no lilás se pula
   ===================================================================================================== */

const DUNAS_PAISAGEM = (() => {
  const { abs, floor, max, min, round, sin } = Math; // nos laços que passam por todos os pixels, um nome local é bem mais rápido

  // A fase vai da tarde ao pôr do sol: cada cor tem o tom do dia e o do entardecer
  const from = (afternoon, sunset) => [afternoon, sunset, sunset, afternoon];
  const tones = {
    // céu de fim de tarde: azul-petróleo no alto, creme no meio e ouro no horizonte
    sky0: from('#3b98c6', '#2b5a92'), sky1: from('#5fb4cd', '#4283a2'), sky2: from('#92cfca', '#83b2a8'),
    sky3: from('#c8e2bd', '#dccd96'), sky4: from('#f2e8ae', '#fdc06c'), sky5: from('#ffdf98', '#ff9a4a'),
    cloudLight: from('#fffbe6', '#ffe3a8'), cloud: from('#fbe3c4', '#ffb27c'), cloudDark: from('#e3c3bc', '#cf8482'),
    // serra de topo reto e dunas de longe, lavadas pela poeira
    farLight: from('#e8c9ac', '#f0a67c'), far: from('#c0a6b0', '#bd7c86'), farDark: from('#a08fa8', '#8f6284'),
    haze: from('#fbe6bc', '#ffc484'), mist: from('#f3d2a4', '#f4ac78'),
    hillLight: from('#ffe6b4', '#ffd193'), hill: from('#efc79c', '#eca47c'), hillDark: from('#cda2a4', '#b87a8c'),
    // vereda: o verde dos buritis no meio de tanto ouro
    treeLight: from('#a9c46a', '#b9ab52'), tree: from('#64995f', '#6f8056'), treeDark: from('#416c5e', '#46565a'),
    // capim-dourado
    fieldLight: from('#fff0a0', '#ffd976'), field: from('#e6b654', '#d9954a'), fieldDark: from('#a9774e', '#8a5450'),
    // capim da beira d'água
    grassLight: from('#dcea6e', '#e9d45c'), grass: from('#8fc04e', '#a3a34a'), grassDark: from('#4d8a50', '#5c6e4a'),
    leafLight: from('#b4dc6c', '#d2c458'), leaf: from('#55a05c', '#728a4e'), leafDark: from('#2f6b56', '#44564e'),
    // areia, da luz ao fundo
    soilLight: from('#fbbf62', '#f9a24a'), soil: from('#ea9a4c', '#df7a42'), soilDark: from('#b8654c', '#98494a'),
    soilDeep: from('#854657', '#66314e'), burrow: from('#432646', '#2d1838'),
    extra1: from('#fff6cc', '#ffebae'), extra2: from('#ffdb8a', '#ffc466'), // a beirada e a encosta acesas
    extra3: from('#f3b79c', '#e59478'), extra4: from('#cf95a0', '#b27086'), // a sombra lilás, da beirada para dentro
    extra5: from('#a9769a', '#8a527e'), extra6: from('#7d5486', '#5f376c'),
    extra7: from('#5e3652', '#462246'),                                     // areia funda, já quase pedra
    // arenito: vinho, com faixas creme
    rockLight: from('#f8c8a2', '#f5a87e'), rock: from('#c0705e', '#a85252'), rockDark: from('#824a5a', '#683650'),
    extra8: from('#e39f7e', '#d17f66'), extra9: from('#5c344c', '#472340'),
    // dunas do meio, ainda com um pouco de poeira na frente
    extra10: from('#ffdc9c', '#ffc27a'), extra11: from('#edb083', '#e08e6c'), extra12: from('#c08c98', '#a06684'),
    extra13: from('#9a7294', '#794e7c'),
    // dunas de perto, na sombra: é contra elas que a areia da frente se recorta
    extra14: from('#a583a4', '#835a88'), extra15: from('#866a92', '#644474'), extra16: from('#68527e', '#493260'),
    // fervedouro: o azul que não existe em mais nada na fase
    poolShine: from('#f4fff2', '#fff4d4'), poolLight: from('#9ef4e8', '#8deedd'), poolMid: from('#36c6da', '#25aeca'),
    poolDark: from('#1580ba', '#14689f'),
    // cupinzeiro e torrão de areia dura
    moundLight: from('#ffe3a6', '#ffce86'), mound: from('#dda066', '#cd8052'), moundDark: from('#9a5e54', '#7c4450'),
    // tronco seco, prateado de sol
    logLight: from('#e8cdb0', '#eaae88'), log: from('#a07a6c', '#955f5e'), logDark: from('#5f4450', '#58344c'),
  };

  // --- Ferramentas ----------------------------------------------------------------------------------

  // Ruído suave que casa nas duas pontas: "cells" malhas na largura, de 0 a 1. Os sorteios ficam numa tabela, porque ele roda a cada pixel
  const noiseOn = (width, cells, seed) => {
    const row = cells + 2;
    const table = Float32Array.from({ length: row * 256 }, (_, i) => grain(((i % row) % cells) + seed * 97, floor(i / row) + seed));
    return (x, y) => {
      const place = (x / width) * cells, across = place >= 0 && place < cells ? place : wrap(place, cells), column = floor(across);
      const line = floor(y), tx = across - column, ty = y - line;
      const u = tx * tx * (3 - 2 * tx), here = (line & 255) * row + column, below = ((line + 1) & 255) * row + column;
      return lerp(lerp(table[here], table[here + 1], u), lerp(table[below], table[below + 1], u), ty * ty * (3 - 2 * ty));
    };
  };

  // O mesmo que "ramp", para quem enche a imagem inteira: sem chamar nada de fora
  const shade = (x, y, level, tones, soft) => {
    const last = tones.length - 1, place = level > 0 ? level : 0, band = floor(place);
    return band >= last ? tones[last] : tones[((place - band - 1 + soft) / soft) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? band + 1 : band];
  };

  // Poeira: diz se este ponto já se perdeu na cor do fundo, com "share" indo de 0 (inteiro) a 1 (perdido)
  const isLost = (x, y, share) => ((share - 0.05) / 0.95) * 16 > BAYER[(y & 3) * 4 + (x & 3)];

  // Encosta de duna: 1 na crista, 0 no pé, com a quina da crista viva e o pé que se deita na areia
  const flank = (t) => 0.55 * (1 - t) ** 1.7 + 0.45 * (0.5 + 0.5 * Math.cos(Math.PI * t));
  const duneRow = (brush, { x: crest, top, left, right, foot = 0 }, x) => (
    round(brush.rowAt(foot + (top - foot) * flank(min(1, abs(x - crest) / (x < crest ? left : right)))))
  );

  // Fileira de dunas. Cada uma tem a crista em (x, top) e uma quina que desce serpenteando até nós: à direita da quina é luz, à esquerda é
  // sombra. Pinta da mais perto (a última da lista) para a mais longe, cada coluna só até onde outra já cobriu, que é o que "cover" guarda
  //   left, right  quanto as encostas se estendem     foot  altura do pé       lean, curl  para onde a quina desce e quanto serpenteia
  //   shades       [luz, meio, sombra, sombra funda]  sink  em quantos px de fundura ela se apaga em "fade"
  const paintDunes = (brush, dunes, shades, cover, { fade = null, sink = 90, ripple = 0 } = {}) => dunes.toReversed().forEach((dune) => {
    const { x: crest, top, left, right, lean = 0.5, curl = 9 } = dune, { width, pixels } = brush, peak = brush.rowAt(top);
    // apaga escurecendo tom a tom, se "fade" é o último deles
    const gusts = ripple ? noiseOn(width, 40, crest) : null, darkens = fade === shades.at(-1);
    for (let x = crest - left; x < crest + right; x++) {
      const surface = duneRow(brush, dune, x), first = max(0, surface), at = wrap(x, width), end = cover[at];
      const lost = fade ? peak + sink : Infinity, bend = sin(x * 0.06 + crest) * 2.2;
      for (let y = first, i = first * width + at; y < end; y++, i += width) {
        if (y >= lost) { pixels[i] = fade; continue; }
        const fall = y - peak, depth = y - surface;
        const across = x - crest - lean * fall - curl * (fall < 26 ? fall / 26 : 1) * sin(fall / 15 + crest);
        const wave = ripple && depth > 3 ? sin(depth * 0.8 + bend + depth * depth * 0.004) : 0;
        const line = wave > 0.72 && gusts(x, depth / 7) > 0.46 ? ripple : 0;
        const level = across > 0 ? min(across / (right * 1.15), 0.95) + depth / 110
          : 2.35 - min(-across / (left * 0.75), 1.05) + depth / 190;
        const sunk = fade ? (fall - sink * 0.35) / (sink * 0.65) : 0;
        const own = depth < 1 && sunk < 0.2 ? shades[across > 0 ? 0 : 1]
          : shade(x, y, level + line + (darkens && sunk > 0 ? sunk * 3 : 0), shades, 0.5);
        pixels[i] = !darkens && isLost(x, y, sunk) ? fade : own;
      }
      cover[at] = min(end, first);
    }
  });
  // Completa as colunas, de uma linha até onde as dunas já cobriram
  const fillUnder = ({ width, pixels }, cover, top, color) => cover.forEach((end, x) => {
    for (let y = top; y < end; y++) pixels[y * width + x] = color;
  });
  const openCover = (brush) => new Int16Array(brush.width).fill(brush.height);

  // --- Céu: nuvens em carneirinho, acesas por baixo ----------------------------------------------------

  const paintClouds = (brush) => {
    const { width, height, pixels } = brush, broad = noiseOn(width, 7, 3), rows = noiseOn(width, 46, 5), fine = noiseOn(width, 130, 9);
    const puffs = [COLOR.cloudLight, COLOR.cloud, COLOR.cloudDark];
    // as fileiras se achatam perto do horizonte, como no céu de verdade
    const thickness = (x, y) => {
      const near = 1 - y / height, line = 34 / (1.5 + (y / height) * 4.6);
      const patch = broad(x + y * 1.4, y / 30), puff = rows(x + y * 0.8, 34 / line + near * 2 + y / (9 - (y / height) * 5));
      return patch * 1.05 + puff * 0.5 + fine(x, y / 3) * 0.22 - 1.02 - abs(y / height - 0.42) * 0.42;
    };
    const field = Float32Array.from({ length: width * (height + 3) }, (_, i) => thickness(i % width, floor(i / width)));
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const here = field[y * width + x];
      if (here < 0) continue;
      const lit = here - field[(y + 3) * width + ((x + 3) % width)]; // a borda virada para o sol, embaixo e à direita
      const level = 1.25 - lit * 9 - (here < 0.05 ? 0.35 : 0) + here * 1.6;
      pixels[y * width + x] = shade(x, y, level, puffs, 0.6);
    }
  };

  // --- Serra: mesas de topo reto -----------------------------------------------------------------------

  // [começo do topo, fim do topo, altura do topo, paredão, quanto o talude se abre, longe?]
  const MESAS = deepFreeze([
    [60, 250, 108, 9, 60, true], [590, 742, 113, 8, 52, true], [980, 1090, 104, 7, 44, true], [812, 850, 102, 8, 30, true],
    [250, 470, 126, 17, 66, false], [500, 536, 114, 15, 34, false], [1120, 1236, 119, 16, 56, false], [728, 792, 121, 17, 48, false],
  ]);
  const SERRA_FOOT = 66;

  const paintMesas = (brush) => {
    const { width, height, pixels } = brush, chips = noiseOn(width, 210, 4), gullies = noiseOn(width, 118, 8), { haze } = COLOR;
    for (const [left, right, top, cliff, spread, isAway] of MESAS) {
      const shades = isAway ? [haze, COLOR.farLight, COLOR.far] : [COLOR.farLight, COLOR.far, COLOR.farDark], [light] = shades;
      for (let x = left - spread; x < right + spread; x++) {
        const outside = max(left - x, x - right + 1, 0), slope = outside / spread, wall = top - cliff;
        const crest = outside ? lerp(wall, SERRA_FOOT - 6, 1 - (1 - slope) ** 1.5) : top - round(chips(x, 1) * 2.4);
        const first = round(brush.rowAt(crest));
        const column = wrap(x, width), wallFoot = wall - chips(x, 3) * 4, hasBed = chips(x, 9) > 0.3;
        const spreadOut = x < (left + right) / 2 ? -0.5 : 0.5;
        for (let y = first; y < brush.rowAt(SERRA_FOOT - 4); y++) {
          const altitude = brush.rowAt(0) - y, isLit = x > right - (right - left) * 0.24 + (top - altitude) * 0.7;
          const isWall = !outside && altitude > wallFoot;
          const gully = isWall ? 0 : gullies(x + (top - altitude) * spreadOut, 1);
          const bed = isWall && hasBed && top - altitude === round(cliff * 0.55);
          const level = (isLit ? 0.35 : 1.5) + (isWall ? 0.25 : gully * 0.9 - 0.2) + (bed ? 0.7 : 0);
          pixels[y * width + column] = isWall && y === first ? light : isLost(x, y, (SERRA_FOOT + 22 - altitude) / 24) ? haze
            : shade(x, y, level, shades, 0.45);
        }
      }
    }
    pixels.fill(haze, brush.rowAt(SERRA_FOOT - 4) * width, width * height);
  };

  // --- Dunas de longe -------------------------------------------------------------------------------------

  const FAR_DUNES = deepFreeze([
    { x: 120, top: 84, left: 210, right: 120, lean: 0.9 }, { x: 420, top: 92, left: 220, right: 150, lean: 0.7 },
    { x: 760, top: 88, left: 240, right: 130, lean: 0.8 },
    { x: 1080, top: 94, left: 230, right: 150, lean: 0.8 }, { x: 1230, top: 82, left: 130, right: 110, lean: 0.9 },
    { x: 270, top: 78, left: 160, right: 120, lean: 1 },
    { x: 590, top: 80, left: 190, right: 140, lean: 0.9 }, { x: 930, top: 77, left: 170, right: 140, lean: 1 },
  ]);

  const paintFarDunes = (brush) => {
    const shades = [COLOR.hillLight, COLOR.hill, COLOR.hillDark, COLOR.hillDark];
    const cover = openCover(brush);
    paintDunes(brush, FAR_DUNES.map((dune) => ({ foot: 58, curl: 5, ...dune })), shades, cover, { fade: COLOR.mist, sink: 34 });
    fillUnder(brush, cover, brush.rowAt(60), COLOR.mist);
  };

  // --- Vereda: buritis em volta dos fervedouros ------------------------------------------------------------

  const SHORE = 60; // altura do pé dos buritis acima do chão
  // Grupos de buritis: [x do meio, largura, quantos, tamanho]
  const GROVES = deepFreeze([[86, 74, 9, 'palmM'], [330, 40, 5, 'palmS'], [560, 96, 12, 'palmM'], [790, 30, 4, 'palmS'],
    [1010, 84, 10, 'palmM'], [1210, 36, 5, 'palmS']]);
  const WELLS = deepFreeze([[128, 24], [508, 17], [618, 26], [962, 20], [1064, 24], [1238, 14]]); // [x, meia largura] de cada fervedouro

  const paintVereda = (brush) => {
    const { width, height, pixels } = brush, shore = brush.rowAt(SHORE), leaf = [COLOR.treeLight, COLOR.tree, COLOR.treeDark];
    const shades = [COLOR.hillLight, COLOR.hill, COLOR.hillDark], lay = waves(brush.width, [3, 2.4, 0.2], [8, 1.3, 0.6], [21, 0.7]);
    const patches = noiseOn(brush.width, 64, 6);
    // areia clara com manchas de capim, mais verde perto da água
    for (let x = 0; x < width; x++) for (let y = round(shore - 3 - lay[x]); y < height; y++) {
      const depth = y - shore + 3 + lay[x], green = patches(x, y / 6) - depth / 46;
      pixels[y * width + x] = green > 0.42 ? leaf[green > 0.52 && depth >= 2 ? 1 : 0] : shade(x, y, depth / 26, shades, 0.6);
    }
    for (const [middle, wide, count, size] of GROVES) {
      for (let i = 0; i < count; i++) {
        paintFoliage(brush, middle + (i / (count - 1) - 0.5) * wide * 1.3, shore - 2 + brush.jitter(2), 6 + brush.randomInt(4),
          3 + brush.randomInt(2), leaf, { tuft: 1.6 });
      }
      for (let i = 0; i < count; i++) {
        const isTall = i % 3 === 1, trunk = (size === 'palmM' ? 17 : 11) + brush.randomInt(9) + (isTall ? 7 : 0);
        const across = (i / (count - 1) - 0.5) * wide + brush.jitter(7);
        paintPalm(brush, isTall && size === 'palmM' ? 'palmL' : size, middle + across, shore + brush.randomInt(3), trunk,
          [...leaf, COLOR.fieldDark]);
      }
    }
    // fervedouros: anel de capim, água acesa e o olho mais fundo no meio
    for (const [x, half] of WELLS) {
      brush.oval(x, shore + 8, half + 3, 4.6, (distance, across, down) => (down > 0.1 ? COLOR.tree : COLOR.treeLight));
      brush.oval(x, shore + 8, half, 3.4, (distance, across, down) => (
        distance < 0.2 ? COLOR.poolDark : down < -0.45 ? COLOR.poolShine : distance < 0.62 ? COLOR.poolMid : COLOR.poolLight
      ));
    }
  };

  // A cada quadro: faíscas de sol na água dos fervedouros
  const glintWells = (frame, { rowAt, scroll, time }) => {
    for (const [x, half] of WELLS) for (let i = 0; i < 4; i++) {
      const beat = time * 1.7 + i * 0.29 + x;
      const column = wrap(x - scroll + 100, 1280) - 100 + round((grain(floor(beat), i + x) - 0.5) * half * 1.5);
      if (beat % 1 < 0.55) for (let k = 0; k < 3; k++) frame.set(column + k, rowAt(SHORE) + 6 + i, COLOR.poolShine);
    }
  };

  // --- Dunas do meio ----------------------------------------------------------------------------------------

  const MID_DUNES = deepFreeze([
    { x: 250, top: 88, left: 350, right: 225, lean: 0.55, curl: 14 }, { x: 890, top: 96, left: 360, right: 230, lean: 0.4, curl: 16 },
    { x: 560, top: 58, left: 330, right: 240, lean: 0.8, curl: 10 }, { x: 1190, top: 66, left: 330, right: 240, lean: 0.7, curl: 11 },
    { x: 60, top: 40, left: 300, right: 250, lean: 0.9, curl: 8 }, { x: 730, top: 36, left: 290, right: 240, lean: 1, curl: 7 },
  ]);

  const paintMidDunes = (brush) => {
    const shades = [COLOR.extra10, COLOR.extra11, COLOR.extra12, COLOR.extra13];
    const cover = openCover(brush);
    paintDunes(brush, MID_DUNES.map((dune) => ({ foot: dune.top - 92, ...dune })), shades, cover,
      { ripple: 0.55, fade: COLOR.extra13, sink: 100 });
    fillUnder(brush, cover, brush.rowAt(4), COLOR.extra13);
  };

  // A cada quadro: areia soprada das cristas, em véus que se desmancham para a direita
  const blowCrests = (frame, { rowAt, scroll, time }) => {
    MID_DUNES.slice(0, 4).forEach(({ x, top }, n) => {
      const crest = wrap(x - scroll + 160, 1280) - 160, breath = 0.55 + 0.45 * sin(time * 0.7 + n * 1.9);
      if (crest > frame.width) return;
      for (let i = 0; i < 46; i++) {
        const own = grain(i, n + 60), along = wrap(own + time * (0.34 + grain(i, 7) * 0.4), 1), far = along * (52 + 40 * breath);
        if (grain(i, 91) < along * 0.85) continue;
        const rise = sin(along * 4 + own * 9 + time * 2) * (2 + along * 5) + along * 7 * grain(i, 13) - far * 0.12;
        const row = round(rowAt(top) - 1 - rise), column = round(crest + far - 8);
        for (let k = 0; k < 3 - along * 2; k++) frame.set(column + k, row, along < 0.4 ? COLOR.cloudLight : COLOR.extra10);
      }
    });
  };

  // --- Dunas de perto, na sombra, com capim-dourado na crista -------------------------------------------------

  // As primeiras fazem o horizonte de perto; as outras só aparecem para quem está no alto de uma mesa ou de uma crista
  const NEAR_DUNES = deepFreeze([
    { x: 330, top: 54, left: 420, right: 260, lean: 0.6, curl: 16 }, { x: 960, top: 60, left: 430, right: 280, lean: 0.5, curl: 18 },
    { x: 40, top: 34, left: 260, right: 210, lean: 0.8, curl: 12 }, { x: 650, top: 30, left: 260, right: 220, lean: 0.9, curl: 12 },
    { x: 210, top: -22, left: 330, right: 240, lean: 0.9, curl: 14, isLow: true },
    { x: 820, top: -12, left: 360, right: 250, lean: 0.8, curl: 16, isLow: true },
    { x: 520, top: -58, left: 340, right: 270, lean: 1, curl: 14, isLow: true },
    { x: 1120, top: -66, left: 330, right: 260, lean: 1, curl: 13, isLow: true },
  ]);

  // Touceira de capim-dourado: hastes finas que se abrem do mesmo pé, cada uma com uma florzinha em estrela na ponta
  const paintGolden = (pen, x, row, tall, count, [light, middle, dark], sway = 0) => {
    for (let i = 0; i < count; i++) {
      const side = count > 1 ? (i / (count - 1)) * 2 - 1 : 0, height = tall * (0.72 + pen.random() * 0.4) * (1 - abs(side) * 0.2);
      const bend = side * tall * 0.42 + sway;
      for (let k = 0; k < height; k++) {
        const share = k / height;
        pen.put(x + side * 1.6 + bend * share * share, row - k, share > 0.6 ? light : k > 1 || i % 3 ? middle : dark);
      }
      const tipX = round(x + side * 1.6 + bend), tipY = round(row - height);
      for (const [dx, dy] of CROSS) pen.put(tipX + dx, tipY + dy, middle);
      pen.put(tipX, tipY, light);
    }
  };

  const paintNearDunes = (brush) => {
    const { width } = brush, shades = [COLOR.extra12, COLOR.extra14, COLOR.extra15, COLOR.extra16];
    const golden = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark], cover = openCover(brush);
    const dunes = NEAR_DUNES.map((dune) => ({ foot: dune.top - 92, ...dune }));
    const low = dunes.filter(({ isLow }) => isLow), high = dunes.filter(({ isLow }) => !isLow);
    const rowsAt = (dune, x) => [x - width, x, x + width]
      .filter((at) => at >= dune.x - dune.left && at < dune.x + dune.right).map((at) => duneRow(brush, dune, at));
    const crests = Array.from({ length: width }, (_, x) => min(brush.rowAt(-28), ...high.flatMap((dune) => rowsAt(dune, x))));
    paintDunes(brush, low, [COLOR.extra14, COLOR.extra15, COLOR.extra16, COLOR.extra16], cover,
      { ripple: 0.5, fade: COLOR.extra16, sink: 96 });
    paintDunes(brush, high, shades, cover, { ripple: 0.5, fade: COLOR.extra16, sink: 96 });
    fillUnder(brush, cover, brush.rowAt(-28), COLOR.extra16);
    // o sol ainda pega o capim que passa da crista
    for (let x = 0; x < width;) {
      const count = 4 + brush.randomInt(9), isDense = brush.chance(0.6);
      for (let i = 0; i < count; i++) {
        const at = x + i * 7 + brush.jitter(5);
        paintGolden(brush, at, crests[wrap(round(at), width)] + 3 + brush.randomInt(4), 11 + brush.randomInt(isDense ? 12 : 7),
          4 + brush.randomInt(4), golden, -2);
      }
      x += count * 7 + 20 + brush.randomInt(110);
    }
  };

  // --- Areia: o chão das dunas ---------------------------------------------------------------------------------

  // A textura é pintada acesa; quem põe a sombra das subidas é "relight", que conhece o relevo. As linhas do vento correm junto com a
  // superfície e, no fundo, as lâminas inclinadas contam as dunas que já houve ali
  const paintSand = (brush) => {
    const { width, height, pixels } = brush, lay = waves(width, [5, 2.6, 0.2], [13, 1.6, 0.5], [37, 0.8]);
    const deepLay = waves(width, [3, 9, 0.3], [7, 5, 0.1], [19, 1.8]);
    const gusts = noiseOn(width, 34, 21);
    const body = [COLOR.extra2, COLOR.soilLight, COLOR.soil, COLOR.soilDark, COLOR.soilDeep, COLOR.extra7, COLOR.burrow];
    const stops = [0, 8, 24, 58, 104, 168, 250]; // a fundura em que cada tom começa
    const levels = Float32Array.from({ length: (height + 40) * 8 }, (_, n) => {
      const i = stops.findLastIndex((stop) => stop <= n / 8);
      return i + (stops[i + 1] ? (n / 8 - stops[i]) / (stops[i + 1] - stops[i]) : 0);
    });
    const swayOf = (depth) => [min(1, depth / 12), clamp((depth - 40) / 40, 0, 1)]; // quanto as divisas ondulam nesta fundura
    const levelAt = (x, depth, [upper, lower] = swayOf(depth)) => levels[max(0, floor((depth + lay[x] * upper + deepLay[x] * lower) * 8))];
    for (let y = GROUND_LINE; y < height; y++) {
      const depth = y - GROUND_LINE, sway = swayOf(depth);
      for (let x = 0; x < width; x++) pixels[y * width + x] = depth < 2 ? COLOR.extra1 : shade(x, y, levelAt(x, depth, sway), body, 0.3);
    }
    // riscos do vento: um tom mais escuro, com a luz logo embaixo
    [5, 10, 16, 23, 31, 40, 51, 63].forEach((depth, n) => {
      const sway = waves(width, [4 + n, 1.3, n * 0.3], [11 + n * 2, 0.9, n * 0.17]);
      for (let x = 0; x < width; x++) {
        if (gusts(x, n * 3.7) < 0.44 + n * 0.012) continue;
        const at = depth + round(sway[x]), tone = min(5, floor(levelAt(x, at)) + 1);
        brush.put(x, GROUND_LINE + at, body[tone]);
        if (n < 5) brush.put(x, GROUND_LINE + at + 1, body[max(0, tone - 2)]);
      }
    });
    // lâminas de duna antiga: pacotes que se cortam, cada um inclinado para o lado em que o vento soprava
    const packs = [];
    for (let y = 72, n = 0; y < height; n++) {
      const tall = 22 + brush.randomInt(22);
      packs.push({ from: y, tall, lean: (n % 2 ? 1 : -1) * (1.6 + brush.random()), gap: 6 + brush.randomInt(3) });
      y += tall;
    }
    for (const { from: start, tall, lean, gap } of packs) {
      const cycles = max(1, round(width / (gap * abs(lean) * 2.2))), side = Math.sign(lean);
      for (let k = 0; k < tall; k++) {
        const slant = (k / (gap * 2.2)) * side + (k / tall) ** 2 * 0.5 * side;
        for (let x = 0; x < width; x++) {
          const place = (x / width) * cycles + slant;
          if (k > 0 && place - floor(place) > 0.16) continue;
          const y = GROUND_LINE + start + k + round(deepLay[x] * 0.8), tone = floor(levelAt(x, y - GROUND_LINE));
          brush.put(x, y, body[clamp(k === 0 ? tone + 1 : tone + (y & 1 ? 1 : 0), 0, 6)]);
        }
      }
    }
    // grãos soltos e pedrinhas
    for (let i = 0; i < 240; i++) {
      const x = brush.randomInt(width), depth = 6 + brush.randomInt(110), tone = floor(levelAt(x, depth));
      brush.put(x, GROUND_LINE + depth, body[max(0, tone - 1)]);
    }
  };

  // --- Terra úmida do oásis: capim verde em cima, areia escura embaixo, com veios de água ------------------------

  const paintOasis = (brush) => {
    const { width, height, pixels } = brush, shallow = waves(width, [6, 2.5, 0.2], [17, 1.8, 0.5], [41, 1]);
    const deep = waves(width, [3, 9, 0.3], [8, 5, 0.1], [29, 1.5]);
    const tonesOf = [COLOR.soil, COLOR.soilDark, COLOR.soilDeep, COLOR.extra7, COLOR.burrow], veins = noiseOn(width, 24, 31);
    for (let y = GROUND_LINE; y < height; y++) for (let x = 0; x < width; x++) {
      const depth = y - GROUND_LINE, level = depth < 26 ? (depth + shallow[x]) / 26 : 1 + (depth + deep[x] - 26) / 62;
      pixels[y * width + x] = shade(x, y, level, tonesOf, 0.3);
    }
    paintClods(brush);
    for (let x = 40; x < width - 20; x += 90 + brush.randomInt(120)) {
      paintRoot(brush, { x, depth: 5, length: 26 + brush.randomInt(60), width: 2 + brush.randomInt(2) });
    }
    // lençol d'água: riscos azuis que brilham entre os grãos
    for (let x = 0; x < width; x++) for (const at of [78, 128, 186]) {
      const y = GROUND_LINE + at + round(deep[x]), wet = veins(x, at);
      if (wet > 0.56) { brush.put(x, y, wet > 0.7 ? COLOR.poolMid : COLOR.poolDark); if (wet > 0.66) brush.put(x, y + 1, COLOR.poolDark); }
    }
    paintTurf(brush);
  };

  // --- Arenito: a Pedra Furada e as mesas --------------------------------------------------------------------------

  // Camadas deitadas de grossuras diferentes: vinho, rosa e creme, roídas pelo vento, com alvéolos nas mais moles
  const paintSandstone = (brush) => {
    const { width, height } = brush, sway = waves(width, [2, 2.4, 0.1], [5, 1.4, 0.6], [11, 0.7]), pits = noiseOn(width, 40, 41);
    const facets = noiseOn(width, 11, 43), beds = [];
    for (let y = 0, n = 0; y < height; n++) {
      const tall = [7, 15, 5, 11, 19, 6, 9, 13][n % 8] + brush.randomInt(4);
      beds.push({ from: y, tall, kind: [1, 0, 2, 1, 0, 2, 0, 1][n % 8] });
      y += tall;
    }
    // comum, creme e mole
    const strata = [[COLOR.extra8, COLOR.rock, COLOR.rockDark], [COLOR.rockLight, COLOR.extra8, COLOR.rock],
      [COLOR.rock, COLOR.rockDark, COLOR.extra9]];
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const level = wrap(y + round(sway[x]), height), bed = beds.findLast(({ from: start }) => start <= level), depth = level - bed.from;
      const [light, middle, dark] = strata[bed.kind];
      const facet = facets(x + depth * 0.4, bed.from);
      const tone = depth === 0 ? light : depth >= bed.tall - 1 ? dark : facet > 0.62 ? light : facet < 0.3 ? dark : middle;
      const isSoftened = tone !== middle && depth > 0 && depth < bed.tall - 1
        && BAYER[(y & 3) * 4 + (x & 3)] > (facet > 0.62 ? (facet - 0.62) * 60 : (0.3 - facet) * 60);
      brush.put(x, y, isSoftened ? middle : tone);
    }
    for (let i = 0; i < 90; i++) { // alvéolos, em cachos
      const x = brush.randomInt(width), y = brush.randomInt(height);
      if (pits(x, y / 16) < 0.55) continue;
      const radius = 1 + brush.random() * 2.6;
      brush.oval(x, y, radius * 1.4 + 0.5, radius + 0.5, (distance, across, down) => (down > 0.45 ? COLOR.extra8 : COLOR.extra9));
    }
    for (let i = 0; i < 16; i++) { // fendas em pé
      let x = brush.randomInt(width);
      for (let k = 0, y = brush.randomInt(height), tall = 12 + brush.randomInt(34); k < tall; k++) {
        if (brush.chance(0.24)) x += brush.chance(0.5) ? 1 : -1;
        brush.put(x, (y + k) % height, COLOR.extra9);
        brush.put(x + 1, (y + k) % height, COLOR.extra8);
      }
    }
  };

  // Parede do fundo das galerias: as dunas de um tempo muito antigo, uma por cima da outra. Cada uma guarda as lâminas do vento que a fez
  // e uma beirada mais clara; as mais grossas são um tom acima, para a parede ter relevo mesmo no escuro
  // Cada duna velha da parede: [começo, grossura, lado do vento]
  const WALL_DUNES = [[0, 44, 1], [44, 26, -1], [70, 58, 1], [128, 30, -1], [158, 62, 1], [220, 36, -1]];
  const paintGalleryWall = ({ width, height, pixels }) => {
    const sway = waves(width, [1, 7, 0.2], [3, 3, 0.6], [7, 1.4]).map(round), stains = noiseOn(width, 14, 51);
    const { extra6: rim, extra7: vein, burrow } = COLOR, laps = width / 15;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const level = wrap(y + sway[x], height), [start, tall, side] = WALL_DUNES.findLast(([top]) => top <= level), k = level - start;
      const t = k / tall, place = ((x + side * (k * 1.5 + t * t * 18)) / width) * laps, dots = BAYER[(y & 3) * 4 + (x & 3)];
      const glow = (side > 0 ? 9 : 3) * (1 - t) + stains(x, y / 30) * 9 - 5;
      const isLine = place - floor(place) < 0.12 && (x + y) % 3;
      pixels[y * width + x] = k === 0 && stains(x, 7) > 0.32 ? rim : k < 2 || isLine || glow > dots ? vein : burrow;
    }
  };

  // --- A luz do sol baixo sobre o relevo -----------------------------------------------------------------------------

  // O tom de sombra de cada tom aceso; o que não está aqui já é fundo demais para mudar
  const SHADED = new Map([
    [COLOR.extra1, COLOR.extra2], [COLOR.extra2, COLOR.extra3], [COLOR.soilLight, COLOR.extra4], [COLOR.soil, COLOR.extra5],
    [COLOR.soilDark, COLOR.extra6],
  ]);

  // Quanto uma encosta está virada para o sol: positivo na descida e no plano, negativo na subida
  const sunlight = (slope) => (abs(slope) > 3 ? 0.4 : clamp(0.4 - slope * 3.4, -1, 1));
  // A linha do chão, sem os poços estreitos: a areia da fachada que esconde um deles recebe a mesma luz da que está em volta
  const WELL_WIDTH = 130;
  const outlineOf = (map) => {
    const line = Float32Array.from(map.surface);
    for (let x = 1; x < map.length; x++) {
      const rim = line[x - 1];
      if (rim - line[x] < 60) continue;
      let end = x;
      while (end < map.length - 1 && end < x + WELL_WIDTH && rim - line[end] > 40) end++;
      if (abs(rim - line[end]) < 40) for (let i = x; i < end; i++) line[i] = lerp(rim, line[end], (i - x + 1) / (end - x + 1));
    }
    return line;
  };
  // Luz de cada coluna do chão. Numa crista vale o lado em que a coluna está, para a quina sair viva
  const suns = new WeakMap();
  const sunOf = (map) => {
    if (!suns.has(map)) {
      const line = outlineOf(map), { length } = map, at = (x) => line[clamp(x, 0, length - 1)], reach = 12;
      const light = Float32Array.from({ length }, (_, x) => {
        const here = (at(x + 2) - at(x - 2)) / 4, left = (at(x) - at(x - reach)) / reach, right = (at(x + reach) - at(x)) / reach;
        return sunlight(abs(left - here) < abs(right - here) ? left : right);
      });
      suns.set(map, { line, light });
    }
    return suns.get(map);
  };

  // O mesmo para um pedaço solto, como a areia em cima das mesas: compara o topo dele com o das colunas vizinhas
  const topNear = (map, x, height) => {
    const column = clamp(x, 0, map.length - 1);
    let best = null;
    for (let i = map.start[column]; i < map.start[column + 1]; i++) {
      const gap = abs(map.tops[i] - height);
      if (gap < 12 && (best === null || gap < abs(best - height))) best = map.tops[i];
    }
    return best ?? height;
  };

  // Cor do arenito em qualquer ponto do mundo: as camadas são deitadas, passe a pedra como passar
  let strata = null;
  const sandstoneAt = (x, row) => {
    strata ??= paintPicture({ width: 512, height: 170, seed: 83, paint: paintSandstone });
    return strata.pixels[wrap(row, strata.height) * strata.width + wrap(x, strata.width)];
  };
  // Para o motor a pedra é lisa, com a beirada de cima clara de sol; "relight" põe as camadas no lugar da cor lisa
  const paintPlainStone = (brush) => {
    const bleached = [COLOR.rockLight, COLOR.rockLight, COLOR.extra8];
    for (let x = 0; x < brush.width; x++) for (let y = GROUND_LINE; y < brush.height; y++) {
      brush.put(x, y, bleached[y - GROUND_LINE] ?? COLOR.rock);
    }
  };

  // Fundo da areia: pacotes que o tempo assentou, com as divisas onduladas e, dentro de cada um, as lâminas da duna que ele já foi
  const PACK = 52;
  const deepAt = (x, row) => {
    const bent = row + 10 * sin(x / 170) + 4 * sin(x / 53 + 2), pack = floor(bent / PACK), k = bent - pack * PACK;
    const side = wrap(pack, 2) ? 1 : -1;
    const place = x * 0.045 + side * (k * 0.09 + (k / PACK) ** 2 * 0.8), isPale = wrap(pack, 3) === 0;
    if (k < 1.4) return COLOR.soilDeep;
    return place - floor(place) < 0.09 && (x + row) % 3 ? (isPale ? COLOR.soilDeep : COLOR.extra7) : isPale ? COLOR.extra7 : COLOR.burrow;
  };

  // A luz do dia entra no poço que uma fachada esconde e acenderia a areia dela e a de volta, denunciando o segredo.
  // "veiled" devolve a cor que essa areia teria se fosse maciça: a luz que sobra vira tons mais fundos
  const DEEPER = new Map([
    [COLOR.extra2, COLOR.soilLight], [COLOR.soilLight, COLOR.soil], [COLOR.soil, COLOR.soilDark], [COLOR.soilDark, COLOR.soilDeep],
    [COLOR.soilDeep, COLOR.extra7], [COLOR.extra7, COLOR.burrow], [COLOR.extra4, COLOR.extra5], [COLOR.extra5, COLOR.extra6],
    [COLOR.extra6, COLOR.extra7],
  ]);
  const shareOfDay = (light) => clamp(light / (DAYLIGHT * 0.72), 0, 1);
  const veiled = (color, { map, x, row, depth }) => {
    const isNear = map.plugs.some(({ opens, x: left, width }) => opens === 'enter' && x > left - 60 && x < left + width + 60);
    if (!isNear || depth < 8) return color;
    const extra = shareOfDay(daylightAt(daylightOf(map), x, row)) - shareOfDay(DAYLIGHT - depth * 0.33);
    return extra * 16 > BAYER[(row & 3) * 4 + (x & 3)] + 0.5 ? DEEPER.get(color) ?? color : color;
  };

  // O alto de uma fachada de pedra no meio da rocha: ali não bate sol, e a beirada clara a denunciaria
  const isInnerTop = ({ map, x, row, depth }) => depth < 3 && map.plugs.some(({ opens, x: left, width, tops }) => (
    opens === 'enter' && x >= left && x < left + width && abs(tops[x - left] + row) < 4
  ));

  const relight = (color, spot) => veiled(relightSand(color, spot), spot);
  // Cada quina de duna desce para dentro da areia inclinada para a direita e serpenteando: um lado aceso, o outro na sombra
  const relightSand = (color, spot) => {
    const { map, kind, x, row, depth } = spot;
    if (kind === 1) return color === COLOR.rock || isInnerTop(spot) ? sandstoneAt(x, row) : color;
    if (color === COLOR.burrow) return deepAt(x, row);
    const shaded = kind === 2 ? SHADED.get(color) : undefined;
    if (!shaded) return color;
    const { line, light } = sunOf(map), height = depth - row, isGround = abs(line[x] - height) < 1.6;
    const lean = depth < 3 ? 0 : depth * 0.62 + 7 * sin(depth / 15 + x / 400) * min(1, depth / 20);
    const sun = isGround ? light[clamp(round(x - lean), 0, map.length - 1)]
      : sunlight((topNear(map, x + 5, height) - topNear(map, x - 5, height)) / 10);
    return sun * 16 + 7.5 > BAYER[(row & 3) * 4 + (x & 3)] ? color : shaded;
  };

  return {
    tones, relight, noiseOn, paintGolden, sandstoneAt,
    layers: [
      { name: 'nuvens', parallax: 0.02, climb: 0.02, width: 1280, height: 136, top: 228, liftShare: 1, seed: 71, paint: paintClouds },
      { name: 'serra', parallax: 0.04, width: 1280, height: 90, top: 130, liftShare: 0.6, seed: 72, paint: paintMesas },
      { name: 'dunas-longe', parallax: 0.09, width: 1280, height: 74, top: 98, liftShare: 0.55, seed: 73, paint: paintFarDunes },
      { name: 'vereda', parallax: 0.17, width: 1280, height: 106, top: 108, below: 'hillDark', liftShare: 0.5, seed: 74, paint: paintVereda,
        animate: glintWells },
      { name: 'dunas-meio', parallax: 0.3, width: 1280, height: 190, top: 104, liftShare: 0.3, seed: 75, paint: paintMidDunes,
        animate: blowCrests },
      { name: 'dunas-perto', parallax: 0.52, width: 1200, height: 300, top: 84, liftShare: 0, seed: 76, paint: paintNearDunes,
        below: 'extra16' },
    ],
    sand: { width: 1024, height: 300, seed: 81, paint: paintSand },
    soil: { width: 1024, height: 274, seed: 82, paint: paintOasis },
    stone: { width: 64, height: 24, paint: paintPlainStone },
    wall: { width: 480, height: 256, seed: 84, paint: paintGalleryWall },
    edges: {
      floor: [COLOR.extra2, COLOR.soilLight, COLOR.soil], roof: [COLOR.extra7, COLOR.soilDeep], side: [COLOR.soilLight, COLOR.soil],
    },
    edgesOf: {
      pedra: { floor: [COLOR.rockLight, COLOR.extra8], roof: [COLOR.extra9, COLOR.rockDark], side: [COLOR.rockLight, COLOR.extra8] },
    },
  };
})();
