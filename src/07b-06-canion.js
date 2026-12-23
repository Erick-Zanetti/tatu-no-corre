/* =====================================================================================================
   BIOMA DO CÂNION DAS CACHOEIRAS: paredões de pedra rosada em bancadas, água turquesa e verde-esmeralda nas gretas
   Aqui ficam as cores, o fundo, a rocha, os enfeites e o abrigo. Nos arquivos seguintes: 2, engenhocas; 3, bichos e plantas; 4, as
   pedras grandes e os obstáculos.
   ===================================================================================================== */

const BIOMA_CANION = (() => {
  // --- Cores ------------------------------------------------------------------------------------------
  // Quem usa cada família: far* mesas do horizonte | hill* e haze o paredão do outro lado | field* os contrafortes | extra13 a 16 as
  // agulhas | tree* e mist o mato de longe | taboa* a mata do fundo | extra1 a 8 as camadas da rocha, do creme à berinjela |
  // extra9 a 12 a parede das grutas | rock* a pedra lisa e molhada
  const TONES = {
    sky0: ['#3c86c8', '#3d2c72', '#070b22', '#3a4d8c'], sky1: ['#5aa6d8', '#6f3b88', '#0a1636', '#6a66a6'],
    sky2: ['#8ccae2', '#ae4f8d', '#10254c', '#9a82b4'], sky3: ['#bce3e6', '#e46d80', '#183560', '#d29db0'],
    sky4: ['#e8efdc', '#fc9866', '#214a74', '#f5baa0'], sky5: ['#ffe9c6', '#ffd584', '#30648a', '#ffe2a6'],
    cloudLight: ['#fffdf6', '#ffd2ac', '#3b5e88', '#ffe8d6'], cloud: ['#f4ece8', '#f09a90', '#28486e', '#ecc2be'],
    cloudDark: ['#d8d4e2', '#b36694', '#1b3656', '#b899ba'],
    farLight: ['#d3e2e8', '#d9809a', '#224266', '#c6a6ba'], far: ['#bcd2e0', '#b86a94', '#1b3859', '#ab90b2'],
    farDark: ['#a6bfd4', '#975a8e', '#152d4d', '#9180a8'],
    haze: ['#f6e8dc', '#ffc199', '#2c5578', '#f0cdbc'], waterfall: ['#ffffff', '#fff0dc', '#8fb8d0', '#fff4ea'],
    hillLight: ['#f7dccb', '#ffb58e', '#2f5272', '#efc3b0'], hill: ['#e9c0b4', '#ea9185', '#264566', '#d3a3a2'],
    hillDark: ['#d09fa6', '#be6c86', '#1d3757', '#ad8296'],
    mist: ['#bccfa4', '#c99a78', '#2a5a68', '#b9b194'],
    fieldLight: ['#f5bf9f', '#ff9f74', '#38557a', '#e8ad95'], field: ['#dc9384', '#dd7570', '#2c4367', '#c08482'],
    fieldDark: ['#b26d79', '#a24d74', '#203355', '#93627a'],
    treeLight: ['#a2cd86', '#c0a062', '#2f6d68', '#a9b48c'], tree: ['#62a57c', '#80795f', '#205359', '#7a9282'],
    treeDark: ['#3d7d70', '#57586a', '#163f4d', '#55727a'],
    extra13: ['#f6b592', '#ff9669', '#405a82', '#e6a288'], extra14: ['#d98479', '#d96a68', '#31466d', '#b97678'],
    extra15: ['#ab5f70', '#9a456c', '#233558', '#8a566e'], extra16: ['#7d4663', '#6d3362', '#1a2846', '#643f5c'],
    taboaLight: ['#8fdc88', '#c9b45c', '#3f9080', '#a5c088'], taboaLeaf: ['#3a9d72', '#6d8058', '#226565', '#5f8f78'],
    taboaDark: ['#1f6a62', '#41525c', '#164653', '#3f6569'],
    extra1: ['#fde0bd', '#ffd2a2', '#7187ab', '#f3ceb2'], extra2: ['#f7b893', '#ffa677', '#5b719b', '#eaaa8f'],
    extra3: ['#f09a88', '#f5866c', '#485b88', '#d98e80'], extra4: ['#de7d7b', '#dc6865', '#394a76', '#c27474'],
    extra5: ['#be5f70', '#b54d64', '#2c3a64', '#a25a69'], extra6: ['#904662', '#873860', '#212d53', '#7a445e'],
    extra7: ['#5e2f4c', '#58274f', '#182142', '#50304c'], extra8: ['#3d2140', '#381a41', '#101732', '#352340'],
    soilLight: ['#f7b08c', '#ff9c70', '#556a95', '#e8a289'], soil: ['#dd7b6d', '#df685f', '#3d4e7b', '#c27370'],
    soilDark: ['#ab5260', '#a4455c', '#2a3761', '#925061'], soilDeep: ['#74384f', '#6d2e52', '#1c2649', '#633850'],
    burrow: ['#432440', '#3c1c42', '#111833', '#3a2640'],
    extra9: ['#75405a', '#6f3559', '#232e55', '#653f5a'], extra10: ['#5d3350', '#572a51', '#1a2445', '#50334f'],
    extra11: ['#472843', '#412045', '#131b38', '#3d2943'], extra12: ['#331d36', '#2d1639', '#0d132a', '#2c1e37'],
    grassLight: ['#aaf07c', '#dcd764', '#4c9c80', '#c4dc80'], grass: ['#41b870', '#79a457', '#2b7369', '#6aa872'],
    grassDark: ['#1c7a63', '#3f6b5b', '#1a5055', '#3d7268'],
    leafLight: ['#92eca2', '#cfcf6c', '#66c0a0', '#b0d892'], leaf: ['#2fa877', '#66935e', '#2c7f78', '#54997a'],
    leafDark: ['#14675f', '#33585a', '#174a58', '#2f635f'],
    rockLight: ['#d6ecee', '#f2cdbb', '#86a3c6', '#e2d2d2'], rock: ['#84a5b8', '#9c86a4', '#54709a', '#9294ac'],
    rockDark: ['#4c678a', '#57507e', '#344a76', '#545a82'],
    poolShine: ['#f4fff6', '#fff0cc', '#7fc0cc', '#fff4e0'], poolLight: ['#a4f5e4', '#a5e4d0', '#3f8fa8', '#b4ead8'],
    poolMid: ['#38c8c6', '#36a5ae', '#1c5e80', '#52b2b4'], poolDark: ['#1290ae', '#286497', '#123f66', '#2f7a9c'],
  };

  // --- O fundo ------------------------------------------------------------------------------------------

  // O mesmo que ramp, sem chamar nada: rocha são milhões de pixels, pintados direto na imagem
  const { round, sin } = Math, FAR_GREEN = [COLOR.treeLight, COLOR.tree, COLOR.treeDark],
    REEDS = [COLOR.taboaLight, COLOR.taboaLeaf, COLOR.taboaDark];
  const shadeOf = (x, y, level, tones, soft) => {
    const last = tones.length - 0.001, place = level < 0 ? 0 : level > last ? last : level, band = place | 0;
    return tones[band + 1 < tones.length && ((place - band - 1 + soft) / soft) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? band + 1 : band];
  };

  // Bancadas de um paredão visto de longe, de cima para baixo: rocha a pique e, entre uma e outra, um talude com mato
  const bedsOf = (brush, total, [least, most], slope) => {
    const beds = [];
    for (let from = 0; from < total;) {
      const tall = beds.length % 2 ? slope + brush.randomInt(slope) : least + brush.randomInt(most - least);
      const seams = Array.from({ length: tall }, () => brush.chance(0.09)); // riscos deitados dentro da bancada
      beds.push({ from, tall, seams, isSlope: beds.length % 2 === 1, shift: brush.randomInt(500) });
      from += tall;
    }
    return beds;
  };

  // Pinta blocos de paredão. Cada um de "parts" diz, em cada linha, de onde a onde vai ("span") e quanto a pedra está virada para a luz
  // ("facing", de -1 a 1), e, em cada coluna, onde começa ("crown"). "tones" vai da luz à sombra; "fog(y)", de 0 a 1, é quanto a névoa
  // cobre; "crisp", o contraste das caneluras
  const paintCliffs = (brush, { beds, tones, green, parts, flute, fog = () => 0, sway, crisp = 1 }) => {
    const { width, height, pixels } = brush, bedAt = [], lags = sway.map(round);
    beds.forEach((bed) => { for (let k = 0; k < bed.tall; k++) bedAt.push(bed); });
    for (const { span, facing, crown } of parts) {
      const tops = new Float32Array(width * 3).fill(NaN); // onde começa cada coluna, calculado uma vez
      for (let y = 0; y < height; y++) {
        const cover = fog(y) * 16, [from, to] = span(y), lit = facing(y);
        for (let at = from; at < to; at++) {
          let x = at % width, top = tops[at + width];
          if (x < 0) x += width;
          if (top !== top) top = tops[at + width] = crown(at);
          if (y < top) continue;
          const deep = y + lags[x], depth = deep < 0 ? 0 : deep, bed = bedAt[depth], into = depth - bed.from;
          let tone;
          if (cover > BAYER[(y & 3) * 4 + (x & 3)]) tone = COLOR.haze;
          else if (bed.isSlope) tone = into < 2 && (x * 7 + bed.from) % 11 < 7 ? green
            : shadeOf(x, y, 0.75 - lit(at) * 0.7 + (into / bed.tall) * 0.8, tones, 0.3);
          else if (into < 1) tone = tones[0];
          else if (bed.tall - into < 3) tone = tones[2];
          else tone = shadeOf(
            x, y, 1.3 - lit(at) * 0.8 - flute[(x + bed.shift) % width] * crisp + (bed.seams[into] ? 0.55 : 0), tones, 0.35
          );
          pixels[y * width + x] = tone;
        }
      }
    }
  };

  // Caneluras: quanto cada coluna do paredão está virada para a direita, de onde vem o sol. O relevo é feito de pilares de larguras
  // sorteadas, uns mais saltados do que outros
  const flutesOf = (brush, [least, most]) => {
    const { width } = brush, face = new Float32Array(width);
    for (let x = 0; x < width;) {
      const wide = Math.min(width - x, least + brush.randomInt(most - least)), strength = 0.35 + brush.random() * 0.75,
        lean = brush.jitter(0.5);
      for (let i = 0; i < wide; i++) {
        const across = i / wide; face[x + i] = ((across - 0.5) * 1.7 + lean * 0.4) * strength - (i === 0 ? 0.6 : 0);
      }
      x += wide;
    }
    return face;
  };

  // Mesas do horizonte: silhuetas de topo reto, quase da cor do céu
  const paintMesas = (brush) => {
    const { width, height } = brush;
    const tables = [[150, 130, 22, 1], [520, 170, 12, 1], [860, 90, 28, 1], [330, 90, 40, 0], [700, 130, 34, 0], [30, 80, 44, 0]];
    for (const [center, half, top, isNear] of tables) {
      for (let i = -half - 60; i <= half + 60; i++) {
        const away = Math.max(0, Math.abs(i) - half),
          edge = top + (away < 6 ? away * 2.4 : 12 + (away - 6) * 0.9) + Math.round(Math.sin(i * 0.4 + center) * 0.8);
        for (let y = Math.round(edge); y < height; y++) {
          const isLit = i > half * 0.35 + Math.sin(y * 0.5) * 3, band = (y - top) % 13 < 2;
          const tone = isNear ? (isLit ? COLOR.far : COLOR.farDark) : band ? COLOR.farDark : isLit ? COLOR.farLight : COLOR.far;
          brush.put(center + i, y, y === Math.round(edge) ? COLOR.farLight : tone);
        }
      }
    }
  };

  // Quedas de longe, para pintar e para animar: [x, linha em que nasce, largura, comprimento]
  const FAR_FALLS = [[118, 7, 3, 190], [402, 9, 5, 220], [431, 9, 2, 120], [690, 6, 3, 160], [958, 8, 6, 230], [1180, 7, 2, 140]];
  const NEAR_FALLS = [[214, 66, 8, 210], [806, 40, 6, 180]];

  // Cada uma se desfaz em pontos perto do pé; "edge" é a cor da beirada esquerda
  const paintFalls = (brush, falls, strength, edge) => {
    for (const [x, top, wide, long] of falls) for (let y = top; y < top + long; y++) for (let i = 0; i < wide; i++) {
      if ((y - top) / long * 16 < BAYER[(y & 3) * 4 + ((x + i) & 3)] + strength) brush.put(x + i, y, i ? COLOR.waterfall : edge);
    }
  };

  // O paredão do outro lado: topo quase reto, com as gretas por onde as quedas descem, e a névoa no pé
  const paintFarWall = (brush) => {
    const { width } = brush, rim = waves(width, [2, 2.4, 0.1], [5, 1.6, 0.4], [23, 0.8]), big = flutesOf(brush, [70, 170]);
    const notch = new Float32Array(width);
    for (const [x, , wide] of FAR_FALLS) for (let i = -9; i <= wide + 9; i++) {
      notch[wrap(x + i, width)] = i < 0 || i >= wide ? Math.max(0, 5 - Math.max(-i, i - wide) * 0.6) : 7;
    }
    paintCliffs(brush, {
      beds: bedsOf(brush, 420, [26, 62], 8), tones: [COLOR.hillLight, COLOR.hill, COLOR.hillDark, COLOR.hillDark], green: COLOR.mist,
      flute: flutesOf(brush, [7, 30]), sway: waves(width, [3, 3, 0.3], [8, 1.6]), crisp: 0.55,
      parts: [{ span: () => [0, width], facing: () => (x) => big[x] * 0.9, crown: (x) => 6 + rim[x] + notch[x] }],
      fog: (y) => clamp((y - 130) / 210, 0, 0.94),
    });
    for (let x = 0; x < width; x += 2 + brush.randomInt(6)) { // capim na beirada
      if (notch[x]) continue;
      for (let k = 0, tall = 1 + brush.randomInt(4), y = 6 + rim[x]; k < tall; k++) {
        brush.put(x, y - k, k > 1 ? COLOR.mist : COLOR.tree); brush.put(x + 1, y - k + 1, COLOR.mist);
      }
    }
    paintFalls(brush, FAR_FALLS, 7, COLOR.waterfall);
    paintRainbow(brush, 1010, 300, 118);
  };

  // Arco-íris fraquinho na névoa do pé das quedas: só um ponto em cada quatro
  const paintRainbow = (brush, centerX, centerY, radius) => {
    const bands = [COLOR.bloom, COLOR.fungus, COLOR.canaryLight, COLOR.grassLight, COLOR.poolLight, COLOR.hatPetal];
    for (let angle = 0.06; angle < Math.PI - 0.06; angle += 0.002) bands.forEach((color, i) => {
      for (let k = 0; k < 3; k++) {
        const x = Math.round(centerX + Math.cos(angle) * (radius - i * 3 - k)),
          y = Math.round(centerY - Math.sin(angle) * (radius - i * 3 - k));
        if ((x & 1) === 0 && (y & 1) === 0 && brush.get(x, y)) brush.put(x, y, color);
      }
    });
  };

  // Contrafortes: blocos de paredão mais perto, que alargam em degraus para baixo. [centro, meia largura no topo, topo]
  const BUTTRESSES = [[190, 74, 26], [512, 48, 74], [790, 92, 8], [1086, 40, 58]];
  const paintButtresses = (brush) => {
    const { width, height } = brush, beds = bedsOf(brush, 420, [30, 58], 9),
      edge = waves(width * 2, [31, 2, 0.2], [67, 1.4], [15, 2.4, 0.5]);
    const spread = []; // quanto cada linha já alargou
    for (let y = 0, wide = 0; y < height; y++) {
      const bed = beds.findLast(({ from }) => from <= y); wide += bed.isSlope ? 1.25 : 0.06; spread.push(wide);
    }
    const parts = BUTTRESSES.map(([center, half, top]) => {
      const reach = (y) => Math.round(half + spread[y] - spread[top] + edge[wrap(y * 3 + center, width * 2)] * 0.8);
      return {
        span: (y) => (y < top ? [0, 0] : [center - reach(y), center + reach(y)]), facing: (y) => {
          const half = reach(y); return (x) => ((x - center) / half) * 1.1 - 0.15;
        },
        crown: (x) => top + Math.abs(edge[wrap(x, width)]) * 0.8 + (Math.abs(x - center) > half * 0.72 ? 7 : 0),
      };
    });
    paintCliffs(brush, {
      beds, tones: [COLOR.fieldLight, COLOR.field, COLOR.fieldDark, COLOR.fieldDark], green: COLOR.tree, parts,
      flute: flutesOf(brush, [6, 26]), sway: waves(width, [2, 3], [9, 1.4, 0.3]), crisp: 0.8, fog: (y) => clamp((y - 200) / 150, 0, 0.8),
    });
    for (const [center, half, top] of BUTTRESSES) {
      for (let x = -half; x <= half; x += 5 + brush.randomInt(8)) {
        paintFoliage(
          brush, center + x, top + (Math.abs(x) > half * 0.72 ? 7 : 0), 4 + brush.randomInt(5), 3 + brush.randomInt(3), FAR_GREEN,
          { tuft: 1.3 }
        );
      }
      for (let i = 0; i < half / 3; i++) { // mato nas gretas
        const x = center + brush.jitter(half * 2.2), y = top + 20 + brush.randomInt(190);
        if (brush.get(x, y)) paintFoliage(brush, x, y, 3 + brush.randomInt(4), 2 + brush.randomInt(2), FAR_GREEN, { tuft: 1.2 });
      }
    }
    paintFalls(brush, NEAR_FALLS, 8, COLOR.cloud);
  };

  // Agulhas: colunas de pedra com chapéu, soltas do paredão. [x, topo, meia largura]
  const NEEDLES = [[96, 40, 15], [150, 118, 11], [402, 8, 19], [452, 92, 12], [690, 66, 16], [905, 26, 21], [962, 128, 13], [1118, 82, 14]];
  const paintNeedles = (brush) => {
    const { height } = brush, tones = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark, COLOR.fieldDark]; // apagadas: nestas não se pisa
    for (const [center, top, half] of NEEDLES) {
      const bends = [brush.random() * 9, brush.random() * 9];
      for (let y = top; y < height; y++) {
        const down = y - top,
          cap = down < 13 ? 1.16 - Math.max(0, 3 - down) * 0.12
            : 0.78 + Math.min(1.5, down / 210) + Math.sin(down * 0.11 + bends[0]) * 0.07 + Math.sin(down * 0.31 + bends[1]) * 0.05;
        const reach = half * cap + (grain(y >> 1, center) - 0.5) * 1.6, band = (down + Math.round(Math.sin(center + down * 0.05) * 2)) % 24;
        for (let i = -Math.round(reach); i <= reach; i++) {
          const across = i / reach,
            level = 1.4 - across * 1.3 + (grain((center + i) >> 1, y >> 3) - 0.5) * 0.8 + (band < 2 ? 0.7 : 0)
              + (down === 13 || down === 14 ? 1.2 : 0);
          brush.put(center + i, y, down < 1 ? tones[0] : ramp(center + i, y, level, tones, 0.3));
        }
      }
      for (let x = -half; x <= half; x += 4 + brush.randomInt(4)) {
        paintFoliage(brush, center + x, top - 1, 4 + brush.randomInt(3), 3 + brush.randomInt(2), FAR_GREEN, { tuft: 1.4 });
      }
      for (let i = 0; i < 5; i++) {
        const x = center + brush.jitter(half * 1.8), y = top + 34 + brush.randomInt(150);
        paintFoliage(brush, x, y, 3 + brush.randomInt(3), 2 + brush.randomInt(2), FAR_GREEN, { tuft: 1.3 });
      }
    }
  };

  // Fundo do cânion: a mata na beira do rio, lá embaixo
  const FOREST_FOOT = 96;
  const paintForest = (brush) => {
    const { width, height } = brush, crown = waves(width, [3, 9, 0.2], [7, 6, 0.6], [17, 3]);
    for (let x = 0; x < width; x += 18 + brush.randomInt(12)) {
      paintFoliage(brush, x, 46 + crown[x], 15 + brush.randomInt(8), 11 + brush.randomInt(6), FAR_GREEN, { tuft: 2.4 });
    }
    for (let x = 0; x < width; x += 19 + brush.randomInt(12)) {
      paintFoliage(
        brush, x, 68 + crown[wrap(x + 200, width)] * 0.7, 16 + brush.randomInt(9), 12 + brush.randomInt(6), REEDS, { tuft: 2.6 }
      );
    }
    for (let x = 0; x < width; x++) for (let y = 74; y < height; y++) {
      if (y < FOREST_FOOT + Math.sin(x * 0.05) * 1.5) { if (!brush.get(x, y) || y > 84) brush.put(x, y, COLOR.taboaDark); continue; }
      brush.put(
        x, y,
        ramp(
          x, y, (y - FOREST_FOOT) / 60 + Math.sin(x * 0.03 + y * 0.4) * 0.2,
          [COLOR.poolLight, COLOR.poolMid, COLOR.poolDark, COLOR.poolDark], 0.7
        )
      );
    }
  };

  // Água caindo ao longe: riscos claros e escuros que descem dentro de cada queda
  const animateFalls = (falls, width, top, dim) => (frame, { rowAt, scroll, time }) => {
    for (const [x, start, wide, long] of falls) {
      for (let left = x - wrap(scroll, width); left < frame.width; left += width) {
        if (left + wide < 0) continue;
        const first = rowAt(top - start);
        for (let i = 0; i < wide; i++) for (let n = 0; n < long / 26; n++) {
          const y = Math.floor(wrap(n * 26 + time * (52 + grain(i, x) * 22) + grain(i, n) * 26, long * 0.75));
          for (let k = 0; k < 7; k++) if (frame.get(left + i, first + y + k) === COLOR.waterfall) frame.set(left + i, first + y + k, dim);
        }
      }
    }
  };

  const glintRiver = (frame, { rowAt, scroll, time }) => {
    const first = rowAt(-FOREST_FOOT - 290);
    for (let n = 0; n < 46; n++) {
      const x = wrap(grain(n, 4) * 1200 - scroll, 1200), y = first + 4 + Math.floor(grain(n, 8) * 60);
      if (x < frame.width && Math.sin(time * 1.6 + n * 2.1) > 0.2) for (let i = 0; i < 4 + (n % 5); i++) {
        if (frame.get(x + i, y) === COLOR.poolMid || frame.get(x + i, y) === COLOR.poolLight) frame.set(x + i, y, COLOR.poolShine);
      }
    }
  };

  // --- A rocha ------------------------------------------------------------------------------------------
  // As camadas são deitadas e iguais no mapa todo (veja "bedded" na ficha): quem desce o cânion vê passar a mesma sequência, do arenito
  // claro do alto ao vinho escuro do fundo

  const BANDS = [COLOR.extra1, COLOR.extra2, COLOR.extra3, COLOR.extra4, COLOR.extra5, COLOR.extra6, COLOR.extra7, COLOR.extra8];
  const CAVES = [COLOR.extra9, COLOR.extra10, COLOR.extra10, COLOR.extra11, COLOR.extra11, COLOR.extra12, COLOR.extra12, COLOR.extra12];

  // Sequência de bancadas até "total": laje grossa, pacote de lâminas finas, veio claro e fileira de nódulos
  const strataOf = (brush, total) => {
    const order = ['slab', 'thin', 'slab', 'vein', 'slab', 'lumps', 'thin', 'slab', 'vein', 'thin'],
      thick = { slab: [20, 26], thin: [10, 12], vein: [4, 4], lumps: [13, 5] };
    const list = [];
    for (let from = 0, i = 0; from < total; i++) {
      const kind = order[i % order.length], [least, more] = thick[kind], tall = least + brush.randomInt(more);
      list.push({ from, tall, kind, shift: brush.random() * 90, tilt: brush.jitter(0.5), tone: brush.jitter(0.7) });
      from += tall;
    }
    return list;
  };

  // Quanto cada ponto de uma bancada foge do tom dela, a tantas linhas do topo dela: negativo clareia
  const GRAIN_OF_BED = {
    slab: ({ shift, tilt, tall }, x) => { // estratos cruzados
      const begin = x * 0.045 + shift, step = 0.34 + tilt * 0.3;
      return (into) => (into < 1 ? -1.3 : into < 2 ? -0.6 : into > tall - 3 ? 1.1 : (begin + into * step) % 6.283 < 1 ? 0.5 : 0);
    },
    thin: ({ shift }, x) => { const wave = round(sin(x * 0.03 + shift)); return (into) => ((into + wave) % 4 < 2 ? 0.55 : -0.35); },
    vein: ({ tall }) => (into) => (into === tall - 1 ? 0.8 : -1.5),
    lumps: () => (into) => (into < 1 ? -0.6 : 0.45),
  };

  const paintLayers = (brush, tones, { from: start = GROUND_LINE, base, contrast = 1 }) => {
    const { width, height, pixels } = brush, list = strataOf(brush, height + 20),
      sway = waves(width, [2, 3.4, 0.1], [5, 2, 0.4], [13, 1]);
    const broad = waves(width, [3, 0.3, 0.2], [7, 0.22, 0.6]), joints = [],
      middles = Float64Array.from({ length: height }, (_, y) => base(y));
    for (let x = 0; x < width; x++) {
      const first = start - round(sway[x]); // linha em que começa a primeira bancada
      for (const bed of list) {
        const grainAt = GRAIN_OF_BED[bed.kind](bed, x), tone = bed.tone + broad[x], from = first + bed.from, to = from + bed.tall;
        for (let y = bed.from && from > start ? from : start; y < to && y < height; y++) {
          pixels[y * width + x] = shadeOf(x, y, middles[y] + tone + grainAt(y < from ? 0 : y - from) * contrast, tones, 0.35);
        }
      }
    }
    for (const { from, tall, kind, tone } of list) {
      const middle = base(from) + tone, pickTone = (level) => tones[clamp(Math.round(level), 0, tones.length - 1)];
      if (kind === 'slab') for (let x = brush.randomInt(60); x < width; x += 26 + brush.randomInt(90)) joints.push([x, from, tall, middle]);
      if (kind === 'lumps') for (let x = brush.randomInt(20); x < width; x += 12 + brush.randomInt(22)) {
        paintLump(brush, x, start + from + 7 - sway[x], 4 + brush.randomInt(4), 3 + brush.randomInt(2), [
          pickTone(middle - 1.2), pickTone(middle), pickTone(middle + 1.4),
        ]);
      }
    }
    for (const [at, from, tall, middle] of joints) for (let k = 1, x = at; k < tall; k++) { // fendas em pé, com a quina da direita clara
      if (brush.chance(0.22)) x += brush.chance(0.5) ? 1 : -1;
      const y = Math.round(start + from + k - sway[wrap(x, width)]);
      if (y < start) continue;
      brush.put(x, y, tones[clamp(Math.round(middle + 1.7 * contrast), 0, tones.length - 1)]);
      brush.put(x + 1, y, tones[clamp(Math.round(middle - 0.7 * contrast), 0, tones.length - 1)]);
    }
    return sway;
  };

  // Borda de cima: capim esmeralda ralo sobre uma capa de terra, com a pedra aparecendo entre uma moita e outra
  const paintRim = (brush) => {
    const tips = grassHeights(brush, ['0000', '0121', '01320', '00', '0231', '03421', '000000', '12']),
      fringe = grassHeights(brush, ['3343', '454', '5654', '34', '6765', '2223']);
    const bare = waves(brush.width, [4, 1, 0.2], [9, 0.8, 0.5], [23, 0.4]);
    for (let x = 0; x < brush.width; x++) {
      const isBare = bare[x] > 1.15, tip = isBare ? 0 : tips[x], hang = isBare ? 1 : fringe[x];
      for (let k = -tip; k < 13; k++) {
        const isGrass = k < hang;
        const tone = isGrass ? (isBare ? COLOR.soilLight : k < 2 ? COLOR.grassLight : k < hang - 1 ? COLOR.grass : COLOR.grassDark)
          : k < hang + 1 ? COLOR.soilDark : k > 10 + (x % 5 === 0 ? 1 : 0) ? COLOR.soilDark : k < hang + 3 ? COLOR.soil
            : grain(x >> 1, k >> 1) > 0.78 ? COLOR.soilLight : COLOR.soil;
        brush.put(x, GROUND_LINE + k, tone);
      }
    }
    // florzinhas
    for (let x = 14, i = 0; x < brush.width - 8; x += brush.chance(0.5) ? 6 + brush.randomInt(9) : 70 + brush.randomInt(110), i++) {
      if (bare[x] > 1.1) continue;
      brush.disc(x, GROUND_LINE - 2, 1, i % 3 ? COLOR.canaryLight : COLOR.white);
      brush.put(x, GROUND_LINE - 2, i % 3 ? COLOR.canaryHead : COLOR.canary);
    }
  };

  const paintBedrock = (brush) => {
    const sway = paintLayers(brush, BANDS, { base: (y) => 1.8 + (y / 1100) * 3.9 });
    for (let i = 0; i < 186; i++) { // musgo pendurado nas fendas
      const x = brush.randomInt(brush.width), y = 60 + brush.randomInt(brush.height - 90), tall = 2 + brush.randomInt(5);
      for (let n = -3 - brush.randomInt(4); n < 5; n++) for (let k = 0; k < tall - Math.abs(n) * 0.6; k++) {
        brush.put(x + n, y + k - sway[x], k < 1 ? COLOR.grass : COLOR.grassDark);
      }
    }
    paintRim(brush);
  };

  // Areia rosada das praias e do fundo dos poços, com seixos
  const paintSand = (brush) => {
    const { width, height } = brush, dune = waves(width, [5, 1.4, 0.2], [13, 0.8]);
    for (let x = 0; x < width; x++) for (let y = GROUND_LINE; y < height; y++) {
      const k = y - GROUND_LINE;
      brush.put(
        x, y,
        k < 1 ? COLOR.white : k > 10 ? COLOR.extra4 : ramp(x, y, 0.4 + (k + dune[x]) / 5.5, [COLOR.extra1, COLOR.extra2, COLOR.extra3], 0.6)
      );
    }
    const pebbles = [
      [COLOR.white, COLOR.rockLight, COLOR.rock], [COLOR.extra2, COLOR.extra4, COLOR.extra5], [COLOR.rockLight, COLOR.rock, COLOR.rockDark],
    ];
    for (let x = 4, i = 0; x < width - 4; x += 5 + brush.randomInt(26), i++) {
      paintLump(
        brush, x, GROUND_LINE + (i % 3 ? 4 + brush.randomInt(6) : 0), 1 + brush.randomInt(4), 1 + brush.randomInt(2),
        pebbles[brush.randomInt(3)]
      );
    }
  };

  // Pedra lisa, polida pela queda: escorridos em pé, brilho molhado e limo na beira. As unhas não entram
  const paintSlick = (brush) => {
    const { width, height } = brush, tones = [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.extra7, COLOR.extra8],
      fold = waves(width, [7, 0.7, 0.1], [17, 0.6, 0.4], [41, 0.4]);
    const { pixels } = brush;
    for (let x = 0; x < width; x++) {
      const level = 2.35 + fold[x] + (grain(x >> 1, 5) > 0.7 ? 0.5 : 0);
      for (let y = GROUND_LINE; y < height; y++) {
        const wet = sin(y * 0.05 + x * 0.3) > 0.7 ? -0.45 : 0;
        pixels[y * width + x] = y < GROUND_LINE + 1 ? COLOR.white : y < GROUND_LINE + 3 ? COLOR.rockLight
          : shadeOf(x, y, level + wet, tones, 0.4);
      }
    }
    for (let x = 0; x < width; x += 3 + brush.randomInt(8)) for (let k = 0, tall = 2 + brush.randomInt(9); k < tall; k++) {
      brush.put(x, GROUND_LINE + 1 + k, k > tall - 3 ? COLOR.grassDark : COLOR.grass);
    }
    for (let i = 0; i < width / 6; i++) {
      const x = brush.randomInt(width), y = 20 + brush.randomInt(height - 50);
      for (let k = 0; k < 6 + brush.randomInt(16); k++) brush.put(x, y + k, COLOR.rockLight);
    }
  };

  // Parede do fundo das grutas: as mesmas camadas, apagadas, com brilhos de umidade
  const paintCaveWall = (brush) => {
    paintLayers(brush, CAVES, { from: 0, base: () => 2.4, contrast: 1.1 });
    for (let i = 0; i < 60; i++) {
      const x = brush.randomInt(brush.width), y = brush.randomInt(brush.height - 8);
      for (let k = 0; k < 2 + brush.randomInt(4); k++) brush.put(x, y + k, i % 4 ? COLOR.extra9 : COLOR.poolDark);
    }
  };

  // --- Enfeites que nascem sozinhos -----------------------------------------------------------------------
  const FERN = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], MOSS = [COLOR.grassLight, COLOR.grass, COLOR.grassDark];

  // Samambaia: folhas em arco que saem do mesmo pé, com os folíolos dos dois lados. "down" -1 abre para cima, 1 pende
  const paintFern = (pen, x, row, tall, down = -1) => {
    const fronds = 4 + pen.randomInt(3);
    for (let n = 0; n < fronds; n++) {
      const side = (n / (fronds - 1)) * 2 - 1, reach = tall * (0.8 + pen.random() * 0.4);
      for (let k = 0; k < reach; k++) {
        const share = k / reach, across = x + side * reach * 0.85 * share,
          along = row + down * (Math.sin(share * 2.1) * tall * (0.95 - Math.abs(side) * 0.35)), leaf = Math.round((1 - share) * 2.4);
        for (let i = -leaf; i <= leaf; i++) if ((k + i) & 1) pen.put(across, along + i, i * down > 0 ? FERN[0] : FERN[1]);
        pen.put(across, along, FERN[2]);
      }
    }
  };

  // Capim baixo da borda
  const paintBlades = (pen, x, row, tall) => {
    for (let n = 0, count = 5 + pen.randomInt(6); n < count; n++) {
      const side = (n / (count - 1)) * 2 - 1, high = tall * (1 - Math.abs(side) * 0.4) * (0.7 + pen.random() * 0.4);
      for (let k = 0; k < high; k++) {
        pen.put(x + side * (2 + (k / high) ** 2 * tall * 0.6), row - k, MOSS[k > high * 0.7 ? 0 : k > high * 0.3 ? 1 : 2]);
      }
    }
  };

  // Bromélia de pedra: roseta de folhas duras com a flor vermelha no meio
  const paintBromeliad = (pen, x, row) => {
    for (let angle = -1.25; angle <= 1.26; angle += 0.42) {
      const reach = 8 + pen.randomInt(4);
      pen.limb(
        [
          [x, row], [x + Math.sin(angle) * reach * 0.6, row - Math.cos(angle) * reach * 0.8],
          [x + Math.sin(angle) * reach * 1.2, row - Math.cos(angle) * reach * 0.8],
        ],
        3, 1, FERN[0], FERN[1]
      );
    }
    for (let k = 0; k < 9; k++) for (let i = -1; i <= 1; i++) {
      if (k > 3 || i === 0) pen.put(x + i, row - 6 - k, k > 6 ? COLOR.canaryLight : i > 0 ? COLOR.bloom : COLOR.hatRed);
    }
  };

  // Lascas caídas da parede
  const paintRubble = (pen, x, row) => {
    for (let i = 0; i < 4; i++) {
      paintLump(
        pen, x + i * 6 - 9, row - 1 - pen.randomInt(2), 2 + pen.randomInt(4), 1 + pen.randomInt(2),
        pen.chance(0.3) ? [COLOR.extra1, COLOR.extra2, COLOR.extra3] : [COLOR.extra2, COLOR.extra4, COLOR.extra5]
      );
    }
  };

  // Gota que se junta no teto, com o escorrido na pedra
  const paintDrip = (pen, x, row) => {
    const long = 4 + pen.randomInt(9);
    for (let k = 0; k < long; k++) for (let i = 0; i < 3 - (k / long) * 2; i++) pen.put(x + i, row + k, i ? COLOR.extra3 : COLOR.extra5);
    pen.put(x, row + long, COLOR.poolLight); pen.put(x, row + long + 1, COLOR.white);
  };

  // Greta na parede do fundo, com musgo e um fio d'água
  const paintSeep = (pen, x, row) => {
    for (let k = -10; k < 34; k++) {
      const lean = Math.sin(k * 0.21 + x) * 3; pen.put(x + lean, row + k, COLOR.extra12);
      pen.put(x + 1 + lean, row + k, k % 5 ? COLOR.extra9 : COLOR.poolMid);
    }
    for (let i = 0; i < 5; i++) pen.disc(x + pen.jitter(12), row + pen.jitter(20), 1.5, i % 2 ? COLOR.leafDark : COLOR.leaf);
  };

  const TRIMS = [
    { on: 'top', every: 44, odds: 0.62, reach: 16, paint: (pen, x, row) => paintBlades(pen, x, row, 6 + pen.randomInt(7)) },
    { on: 'top', every: 118, odds: 0.6, reach: 22, paint: (pen, x, row) => paintFern(pen, x, row, 11 + pen.randomInt(8)) },
    { on: 'top', every: 236, odds: 0.55, reach: 20, paint: paintBromeliad },
    {
      on: 'top', every: 310, odds: 0.6, reach: 36, paint: (pen, x, row) => {
        for (const [shift, radius] of [[-10, 6], [9, 7], [0, 9]]) paintFoliage(pen, x + shift, row - radius + 2, radius + 4, radius, FERN);
      }
    },
    { on: 'floor', every: 58, odds: 0.6, reach: 16, paint: paintRubble },
    { on: 'floor', every: 150, odds: 0.5, reach: 18, paint: (pen, x, row) => paintFern(pen, x, row, 9 + pen.randomInt(5)) },
    { on: 'roof', every: 34, odds: 0.62, reach: 8, room: 34, paint: paintDrip },
    { on: 'roof', every: 92, odds: 0.6, reach: 24, room: 40, paint: (pen, x, row) => paintFern(pen, x, row, 10 + pen.randomInt(9), 1) },
    { on: 'back', every: 130, odds: 0.7, reach: 14, room: 54, paint: paintSeep },
  ];

  // --- Plataformas --------------------------------------------------------------------------------------------
  // O alto das agulhas se pisa; o corpo delas fica atrás, mais claro e apagado, e se passa pela frente

  // Topo de agulha: capa de capim e uma laje grossa, com a luz à direita
  const paintSummit = (brush, { width }) => {
    for (let x = -5; x < width + 5; x++) {
      const edge = Math.min(x + 5, width + 4 - x),
        thick = Math.min(22, 8 + edge * 1.5) + Math.round(Math.sin(x * 0.21) * 1.6 + Math.sin(x * 0.07) * 2),
        tip = [0, 1, 0, 2, 3, 1, 0, 0, 2, 1][wrap(x * 7 + 3, 10)];
      const lit = clamp((x / width - 0.5) * 1.5, -0.7, 0.8);
      for (let k = edge < 3 ? 1 : -tip; k < thick; k++) {
        const tone = k < 0 ? COLOR.grassLight : k < 2 ? COLOR.grassLight : k < 4 + (x * 5) % 3 ? COLOR.grass
          : k < 5 + (x * 5) % 3 ? COLOR.grassDark
          : k > thick - 3 ? COLOR.extra6 : k === 11 || k === 12 ? COLOR.extra2
            : ramp(x + 40, k, 3 - lit * 1.3 + (k > 15 ? 0.8 : 0), BANDS, 0.4);
        brush.put(x, k, tone);
      }
    }
    // capim pendurado
    for (let x = 6; x < width - 4; x += 14 + brush.randomInt(20)) for (let k = 0, tall = 5 + brush.randomInt(6); k < tall; k++) {
      brush.put(x, 5 + k, k > tall - 3 ? COLOR.grassDark : COLOR.grass);
    }
  };

  // Árvore que cresce deitada, com a raiz presa na pedra
  const paintLeaning = (brush, { width, drop }) => {
    brush.limb([[-10, 14], [2, 5], [width * 0.4, 4 + drop * 0.4], [width + 5, 3 + drop]], 9, 4, COLOR.logLight, COLOR.log);
    brush.limb([[-10, 19], [6, 9], [width * 0.5, 8 + drop * 0.5], [width, 6 + drop]], 2, 1, COLOR.logDark, COLOR.logDark);
    for (let x = 12; x < width + 2; x += 9 + brush.randomInt(8)) {
      paintFoliage(brush, x, 3 + (drop * x) / width + brush.randomInt(4), 10, 5 + brush.randomInt(2), FERN, { tuft: 1.7 });
    }
    for (let x = 16; x < width; x += 11 + brush.randomInt(12)) {
      const y = 1 + brush.randomInt(8); brush.disc(x, y, 1.4, COLOR.canary); brush.put(x + 1, y - 1, COLOR.canaryLight);
    }
    for (let x = 20; x < width; x += 17 + brush.randomInt(14)) for (let k = 0, tall = 7 + brush.randomInt(10); k < tall; k++) {
      brush.put(x + Math.sin(k * 0.6), 9 + k, k % 3 ? COLOR.leaf : COLOR.leafLight);
    }
  };

  // --- Luz das grutas ------------------------------------------------------------------------------------------------
  // Flores de gruta que brilham: a luz das passagens. As "canionLumeTeto" pendem do teto, 30 px acima do ponto da ficha
  const paintGlowFlowers = (sense) => (frame, item, { lens }) => {
    const middle = lens.column(centerX(item)), foot = lens.row(item.height + (sense < 0 ? 30 : 0)), pulse = Math.sin(item.age * 2.2) > 0;
    for (const [shift, tall, lean] of [[-6, 9, -0.35], [-1, 15, 0.1], [5, 11, 0.4]]) {
      for (let k = 0; k < tall; k++) {
        frame.set(Math.round(middle + shift + lean * k), foot - k * sense, k % 4 ? COLOR.leaf : COLOR.leafLight);
      }
      const x = Math.round(middle + shift + lean * tall), y = foot - tall * sense;
      for (let i = -2; i <= 2; i++) for (let j = -2; j <= 2; j++) {
        if (Math.abs(i) + Math.abs(j) < 4) {
          frame.set(
            x + i, y + j,
            Math.abs(i) + Math.abs(j) > 2 ? COLOR.lampNear : Math.abs(i) + Math.abs(j) > (pulse ? 1 : 0) ? COLOR.lampGlow : COLOR.lampCore
          );
        }
      }
    }
  };

  // --- Ar ----------------------------------------------------------------------------------------------------------------
  // Bruma parada no fundo do cânion, entre a paisagem e a rocha: rala em cima e mais densa no pé da tela
  const LOW_MIST = Float32Array.from({ length: 96 }, (_, row) => (row / 96) ** 1.5 * 20 - 4);
  const driftMist = (frame, { lens, time }) => {
    const across = new Float32Array(frame.width), slide = Math.floor(lens.left * 0.6 + time * 5);
    ENGENHOCAS_CANION.drawVapor(frame, 0, frame.height - LOW_MIST.length, across, LOW_MIST, slide, 0);
  };
  // Gotículas no ar, que sobem e piscam na luz
  const driftDrops = (frame, { lens, time }) => {
    const { width, height, shade } = frame;
    for (let n = 0; n < 30; n++) {
      const x = Math.floor(wrap(grain(n, 5) * width + Math.sin(time * 0.7 + n) * 9 - lens.left * (0.8 + grain(n, 6) * 0.4), width)),
        y = Math.floor(wrap(grain(n, 7) * height - time * (9 + grain(n, 8) * 14) + lens.base * 0.9, height));
      if (Math.sin(time * 2 + n * 1.7) > -0.1 && (shade[y * width + x] & 7) < 2) frame.set(x, y, n % 3 ? COLOR.poolShine : COLOR.poolLight);
    }
  };

  // --- Abrigo ------------------------------------------------------------------------------------------------------
  // Lapa no pé do último paredão, que é um desenho à parte, posto atrás pela ficha, como o véu d'água da frente. Aqui, só a boca: a
  // moldura de pedra gasta, da mesma cor do paredão, a gruta acesa e os matacões caídos dos lados
  const CLIFF = [COLOR.extra13, COLOR.extra14, COLOR.extra15, COLOR.extra16];
  const paintBoulder = (brush, x, y, wide, tall) => {
    brush.oval(x, y, wide, tall, (distance, across, down) => {
      const line = wrap(Math.round(down * tall + across * wide * 0.2) + 30, 8), bed = line === 0 ? 0.9 : line === 1 ? -0.6 : 0;
      const shade = 1.6 - across * 1.1 + down * 1.2 + bed;
      return distance > 0.9 ? COLOR.extra7 : ramp(x + Math.round(across * wide), y + Math.round(down * tall), shade, CLIFF, 0.4);
    });
    for (let i = -wide * 0.7; i < wide * 0.7; i++) for (let k = 0; k < 2 + ((Math.round(i) * 5) & 1); k++) { // musgo em cima
      brush.put(x + i, y - tall * Math.sqrt(1 - (i / wide) ** 2) + k, k ? COLOR.grass : COLOR.grassLight);
    }
  };
  const paintLapa = (brush, { mouth, tall }) => {
    // meia largura da boca na altura "y"; "spare" é a grossura da moldura em volta
    const halfAt = (y, spare = 0) => (
      (mouth + spare) * Math.sqrt(Math.max(0, 1 - (y / (tall + spare * 1.2)) ** 3)) + Math.sin(y * 0.5) * 1.6
    );
    for (let y = 0; y < tall + 22; y++) {
      const rim = halfAt(y, 15 + grain(y >> 2, 7) * 5), half = Math.round(halfAt(y));
      for (let i = -Math.round(rim); i <= rim; i++) {
        const glow = Math.hypot(i - 6, (y - 24) * 1.1) / 36, edge = y < tall ? half - Math.abs(i) : -1;
        const bed = (y + Math.round(i * 0.1) + 90) % 17 < 2 ? 1 : 0;
        const stone = ramp(i + 99, y, 1.5 - (i / rim) * 0.9 + (y > tall * 0.8 ? -0.5 : 0) + bed, CLIFF, 0.35);
        brush.put(
          i, -y,
          edge < 0 ? stone : edge < 2 ? COLOR.extra7
            : ramp(i + 99, y, glow * 3, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.extra12, COLOR.extra12], 0.6)
        );
      }
    }
    // cama de palha
    for (let i = -26; i <= 26; i++) for (let k = 0; k < 4 - Math.abs(i) / 9; k++) {
      brush.put(i, -k, (i * 3 + k * 5) % 7 < 3 ? COLOR.nestLight : COLOR.nest);
    }
    for (let k = 0; k < 9; k++) brush.put(6, -tall + 7 + k, COLOR.logDark);
    brush.disc(6, -tall + 20, 4, COLOR.lampGlow); brush.disc(6, -tall + 20, 2, COLOR.lampCore);
    for (const [x, y, wide, tall] of [[-72, -8, 15, 12], [-50, -7, 12, 11], [-60, -22, 11, 9], [54, -9, 14, 13], [74, -5, 10, 8]]) {
      paintBoulder(brush, x, y, wide, tall);
    }
    for (const [x, size] of [[-86, 9], [-62, 7], [-40, 6], [84, 9], [64, 8]]) paintFern(brush, x, 0, size + 6);
    for (const x of [-34, -17, 20, 37]) paintFern(brush, x, -tall - 5, 11, 1);
  };

  return deepFreeze({
    ...BIOMA_CAMPO,
    id: 'canion',
    tones: TONES,
    layers: [
      { name: 'mesas', parallax: 0.04, climb: 0.09, width: 1000, height: 110, top: 120, liftShare: 0.6, below: 'haze', paint: paintMesas },
      {
        name: 'paredao', parallax: 0.09, climb: 0.13, width: 1280, height: 340, top: 88, liftShare: 0.6, seed: 606, below: 'haze',
        paint: paintFarWall, animate: animateFalls(FAR_FALLS, 1280, 88, COLOR.cloud)
      },
      {
        name: 'contrafortes', parallax: 0.18, climb: 0.22, width: 1240, height: 340, top: 48, liftShare: 0.5, seed: 77,
        paint: paintButtresses, animate: animateFalls(NEAR_FALLS, 1240, 48, COLOR.cloudDark)
      },
      { name: 'agulhas', parallax: 0.3, climb: 0.34, width: 1200, height: 340, top: -52, liftShare: 0.3, seed: 31, paint: paintNeedles },
      {
        name: 'mata', parallax: 0.45, climb: 0.5, width: 1200, height: 168, top: -290, liftShare: 0, seed: 9, below: 'poolDark',
        paint: paintForest, animate: glintRiver
      },
    ],
    soil: { width: 640, height: 1260, seed: 660, paint: paintBedrock },
    sand: { width: 480, height: 40, seed: 14, paint: paintSand },
    stone: { width: 320, height: 520, seed: 52, paint: paintSlick },
    wall: { width: 480, height: 320, seed: 91, paint: paintCaveWall },
    edges: { floor: [COLOR.extra2, COLOR.extra3, COLOR.extra4], roof: [COLOR.extra6, COLOR.extra5], side: [COLOR.extra2, COLOR.extra3] },
    edgesOf: {
      pedra: { floor: [COLOR.rockLight, COLOR.rock], roof: [COLOR.rockDark], side: [COLOR.white, COLOR.rockLight, COLOR.rock] },
      areia: { floor: [COLOR.extra1, COLOR.extra2], roof: [COLOR.extra5], side: [COLOR.extra1, COLOR.extra2] },
    },
    shadow: 'extra12',
    trims: TRIMS,
    ledges: { cume: paintSummit, arvore: paintLeaning },
    skins: { canionLume: paintGlowFlowers(1), canionLumeTeto: paintGlowFlowers(-1) },
    behind: driftMist,
    air: driftDrops,
    obstacles: {
      small: ['canionCoroa'], large: ['canionMatacoes', 'canionMandacaru'], mound: [{ sprite: 'canionPilha', breakable: true }],
    },
    shelter: paintLapa,
  });
})();
