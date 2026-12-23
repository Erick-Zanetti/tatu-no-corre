/* =====================================================================================================
   BIOMA DA SERRA DAS DUAS TRILHAS: pedra violeta deitada em camadas, capim de altitude e um mar de nuvens que fica lá embaixo
   ===================================================================================================== */

const BIOMA_SERRA = (() => {
  // Os laços daqui passam por centenas de milhares de pontos: nomes curtos e contas sem chamada de função dentro deles
  const { floor, round, ceil, sin, cos, min, max, abs, sqrt, PI, hypot } = Math;
  const limit = (value, low, high) => (value < low ? low : value > high ? high : value);
  // O mesmo resultado de "ramp"
  const pickTone = (x, y, level, tones, soft) => {
    const last = tones.length - 1, place = level < 0 ? 0 : level >= last ? last : level, band = floor(place);
    return tones[band < last && ((place - band - 1 + soft) / soft) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? band + 1 : band];
  };

  // --- Cores --------------------------------------------------------------------------------------------
  // A fase vai do amanhecer ao começo do dia; as outras duas horas saem por mistura dessas

  const blend = (from, to, share) =>
    `#${hexToRgb(from).map((v, i) => round(lerp(v, hexToRgb(to)[i], share)).toString(16).padStart(2, '0')).join('')}`;
  const tone = (day, dawn) => [day, blend(dawn, '#a8325e', 0.32), blend(day, '#0a1646', 0.74), dawn];
  const toneAll = (list) => Object.fromEntries(Object.entries(list).map(([name, [day, dawn]]) => [name, tone(day, dawn)]));

  const TONES = toneAll({
    sky0: ['#2a78c2', '#3a4e90'], sky1: ['#479bd8', '#6270b2'], sky2: ['#76bce4', '#9787c2'],
    sky3: ['#a9d9ec', '#d39cbc'], sky4: ['#d6ecee', '#f6b8a2'], sky5: ['#fbf3d4', '#ffe0a2'],
    cloudLight: ['#ffffff', '#ffe9d2'], cloud: ['#e4f0f6', '#eebfc0'], cloudDark: ['#bcd6e8', '#b795bd'],
    // serras ao longe: sombra, luz e a névoa em que elas somem
    farDark: ['#86aacb', '#8a83b6'], far: ['#a4c1d8', '#ae93bb'], farLight: ['#cbdde2', '#e2aeb2'], haze: ['#dcebec', '#f3bfaa'],
    mist: ['#cfe2ea', '#e3b2b4'],
    // picos: extra10 a extra13
    extra10: ['#5f7fae', '#625a96'], extra11: ['#86a3c4', '#8a78ac'], extra12: ['#c9cfd0', '#dca0a2'], extra13: ['#f3ead6', '#ffd2a6'],
    // mar de nuvens
    extra6: ['#ffffff', '#fff1df'], extra7: ['#e3eef6', '#f6d3c8'], extra8: ['#c2d8ea', '#d8b0c6'], extra9: ['#a2c0de', '#b093be'],
    // contraforte, mais perto: pedra e mato
    hillDark: ['#4c5f8c', '#48427a'], hill: ['#7183a4', '#716293'], hillLight: ['#beb9b2', '#c2929a'], waterfall: ['#f5efdc', '#fbc9a0'],
    treeDark: ['#3f6a72', '#3f4870'], tree: ['#6b9478', '#666a80'], treeLight: ['#a9bd7c', '#a69788'],
    extra4: ['#a29d9f', '#a87c92'], // a pedra do contraforte quando o sol pega de lado
    // encosta de capim dourado
    fieldLight: ['#f3e09a', '#f0c795'], field: ['#d4bb70', '#c39a82'], fieldDark: ['#94915c', '#837078'], spark: ['#fbf6e6', '#ffe9d6'],
    // pedra da serra, capim da beira e barranco de terra
    rockLight: ['#ece2d8', '#eac8c6'], rock: ['#a79fba', '#9587ab'], rockDark: ['#71679a', '#62558a'], extra1: ['#463b6e', '#3c3365'],
    grassLight: ['#ecd67e', '#f0c98c'], grass: ['#b5ab58', '#b29a74'], grassDark: ['#6f7c4e', '#6c6c68'],
    soilLight: ['#e0a86c', '#d69e7e'], soil: ['#b97b4e', '#a87060'], soilDark: ['#875444', '#784c4d'], soilDeep: ['#5a3a45', '#50354e'],
    burrow: ['#2b2247', '#292146'],
    extra2: ['#3b3161', '#372d5c'], extra3: ['#53487e', '#4d4176'],
    // cupinzeiro cinzento e cactos
    moundLight: ['#cfc0c4', '#ceacb4'], mound: ['#948496', '#8e7492'], moundDark: ['#5e5070', '#59486a'],
    buritiLight: ['#b2dca4', '#b9cca4'], buritiLeaf: ['#559e80', '#5f8e80'], buritiDark: ['#2c605c', '#35545e'],
    // na serra não há taboa: as cores dela pintam a flor roxa da canela-de-ema e o vermelho das pinturas
    taboaLight: ['#e8c6ff', '#ecc2f0'], taboaLeaf: ['#aa6cd8', '#a86ac0'], taboaDark: ['#6c3e9a', '#6a3e8a'],
    taboaSpikeLight: ['#ee7a54', '#e8785c'], taboaSpike: ['#c4422e', '#bc4038'], taboaSpikeDark: ['#822c2c', '#7a2c36'],
    taboaTip: ['#f0bc58', '#ecb068'],
  });

  // --- Pincéis da fase ----------------------------------------------------------------------------------

  // Pedra empilhada pelo vento: lajes de grossuras variadas, cada uma um pouco para um lado, com o sol à direita.
  // "half" dá a meia largura em cada fração da altura, de 0 no alto a 1 no pé
  const paintStack = (pen, { x, foot, tall, half, lean = 0, beds = [5, 13], loose = 2, tones: [light, middle, dark, crack] }) => {
    for (let k = 0; k < tall;) {
      const deep = min(tall - k, beds[0] + pen.randomInt(beds[1] - beds[0] + 1)), shift = pen.jitter(loose * 2),
        left = 1 + pen.jitter(loose * 0.12), right = 1 + pen.jitter(loose * 0.12), joint = pen.random() * 1.6 - 0.8;
      for (let j = 0; j < deep; j++) {
        const t = (k + j) / tall, wide = half(t), middleX = x + lean * (1 - t) + shift, from = round(middleX - wide * left),
          to = round(middleX + wide * right), inset = j === 0 || j === deep - 1 ? 1 : 0;
        for (let column = from + inset; column <= to - inset; column++) {
          const across = (column - middleX) / max(1, wide), row = foot - tall + k + j,
            isJoint = abs(across - joint - sin(j) * 0.04) * wide < 0.6;
          const level = 1.35 - across * 1.05 + (j / deep) * 0.5;
          pen.put(column, row,
            j === deep - 1 ? crack : isJoint ? dark : j === 0 ? (across > -0.7 ? light : middle) : column > to - inset - 1 ? light
              : ramp(column, row, clamp(level, 0, 2), [light, middle, dark], 0.4));
        }
      }
      k += deep;
    }
  };

  // Roseta de folhas compridas, que saem do mesmo ponto e vergam na ponta. "flower" põe uma flor roxa em cima
  const paintRosette = (pen, x, y, size, [light, middle, dark], flower = false) => {
    for (let n = 0; n < 15; n++) {
      const angle = (n / 14) * 3.9 - 1.95, reach = size * (0.72 + pen.random() * 0.35),
        tint = abs(angle) > 1.35 ? dark : n % 3 === 0 ? light : middle;
      for (let k = 0; k < reach; k++)
        pen.put(x + sin(angle) * k, y - cos(angle) * k + (k * k * abs(sin(angle)) * 0.45) / size,
          k > reach * 0.6 && tint !== dark ? light : tint);
    }
    if (!flower) return;
    const top = y - size * 0.9;
    for (const [dx, dy] of [[-2, 0], [2, 0], [-1, -2], [1, -2], [-1, 1], [1, 1], [0, -3]]) {
      pen.put(x + dx, top + dy, COLOR.taboaLeaf); pen.put(x + dx + 1, top + dy, dx > 0 ? COLOR.taboaLight : COLOR.taboaLeaf);
    }
    pen.put(x, top - 1, COLOR.bloomCore); pen.put(x + 1, top - 1, COLOR.bloomCore); pen.put(x, top, COLOR.taboaDark);
  };

  // Canela-de-ema: tronco de fibras que se bifurca, com uma roseta em cada ponta. "arms" são os galhos: [x, y] a partir do pé
  const paintCanela = (pen, x, foot, arms, size, { wide = 5, bloom = 0.6 } = {}) => {
    for (const path of arms) {
      pen.limb([[0, 0], ...path].map(([dx, dy]) => [x + dx, foot + dy]), wide, max(2, wide * 0.5), COLOR.buritiTrunkLight,
        COLOR.buritiTrunk);
      pen.limb([[-1, 0], ...path].map(([dx, dy]) => [x + dx - wide * 0.4, foot + dy]), 1, 1, COLOR.buritiTrunkDark, COLOR.buritiTrunkDark);
      [[0, 0], ...path].slice(1).forEach(([toX, toY], i) => { // fibras soltas, em anéis
        const [fromX, fromY] = i ? path[i - 1] : [0, 0], long = hypot(toX - fromX, toY - fromY);
        for (let k = 3; k < long; k += 3 + pen.randomInt(3)) for (let w = -floor(wide * 0.3); w < wide * 0.4; w++) if (pen.chance(0.7))
          pen.put(x + lerp(fromX, toX, k / long) + w, foot + lerp(fromY, toY, k / long) + abs(w) * 0.6,
            w > wide * 0.15 ? COLOR.buritiTrunk : COLOR.buritiTrunkDark);
      });
    }
    for (const path of arms) {
      const [dx, dy] = path.at(-1);
      paintRosette(pen, x + dx, foot + dy, size, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], pen.chance(bloom));
    }
  };

  // Sempre-viva: hastes finas e retas, cada uma com um botão de palha branca
  const paintSempreViva = (pen, x, row, count = 6, tall = 15) => {
    for (let i = 0; i < count; i++) {
      const lean = (i - (count - 1) / 2) * 1.9 + pen.jitter(2), high = tall * (0.65 + pen.random() * 0.4);
      for (let k = 0; k < high; k++) pen.put(x + (lean * k) / high * 1.6, row - k, k < 3 ? COLOR.grassDark : COLOR.grass);
      const tipX = x + lean * 1.6, tip = row - high;
      for (const [dx, dy, color] of [[-1, 0, COLOR.cloudDark], [0, 0, COLOR.white], [1, 0, COLOR.white], [0, -1, COLOR.white],
        [1, -1, COLOR.white], [0, 1, COLOR.ipe]])
        pen.put(tipX + dx, tip + dy, color);
    }
  };

  // --- Serras ao fundo ----------------------------------------------------------------------------------

  // Ruído suave que casa nas duas pontas: uma grade de sorteios, com "cells" casas na largura do desenho, lida com mistura
  const createNoise = (brush, cells, lines) => {
    const table = Float32Array.from({ length: cells * (lines + 2) }, () => brush.random()), size = brush.width / cells;
    return (x, z) => {
      const across = x / size, down = z / size, column = floor(across), line = floor(down), s = across - column, t = down - line;
      const left = column % cells, right = (column + 1) % cells, here = (line < lines ? line : lines) * cells,
        next = (line < lines ? line + 1 : lines + 1) * cells;
      const tx = s * s * (3 - 2 * s), tz = t * t * (3 - 2 * t), above = table[here + left] * (1 - tx) + table[here + right] * tx;
      return above * (1 - tz) + (table[next + left] * (1 - tx) + table[next + right] * tx) * tz;
    };
  };

  // Maciço de pedra: a linha da crista e, para baixo dela, as faces. Cada trecho que desce para a direita pega o sol, e o que sobe
  // fica na sombra; as arestas descem tortas, e as faces miúdas se estreitam até sumir nas grandes
  //   line ........ crista, ponto a ponto: [x, altura]; o último ponto repete o primeiro, para emendar
  //   jag ......... quanto ela é quebrada
  //   foot ........ altura em que tudo já é névoa
  //   clear ....... fração da descida que a névoa não alcança
  //   lit, shade .. cores da luz e da sombra, da mais forte até a névoa
  //   folds ....... quantas dobras a mais
  //   bed ......... altura das bancadas
  //   merge ....... com que pressa as faces estreitas fecham
  const paintMassif = (brush, { line, foot, jag = 5, clear = 0.4, lit, shade, folds = 20, bed = 18, merge = 0.1 }) => {
    const { width, height } = brush, rows = new Int16Array(width), face = new Int8Array(width), start = new Int16Array(width),
      end = new Int16Array(width), glow = new Float32Array(width).fill(1);
    const small = createNoise(brush, round(width / 7), 1), broad = createNoise(brush, round(width / 26), 1),
      sway = createNoise(brush, round(width / 34), ceil(height / 34) + 1);
    for (let x = 0; x < width; x++)
      rows[x] = round(brush.rowAt(heightOn(line, x) + (small(x, 0) - 0.5) * jag + (broad(x, 0) - 0.5) * jag * 2.4));
    const last = brush.rowAt(foot), spans = Float32Array.from(rows, (row) => max(12, last - row) * (1 - clear));
    const tint = (x, y, side, level) => { // a névoa puxa a cor para o fim da lista: um tanto pela descida, outro perto do pé
      const tones = side > 0 ? lit : shade, base = limit(level, 0, 2);
      const fade = limit((y - rows[x]) / spans[x] - clear / (1 - clear), 0, 1) * 0.5 + limit((y - last + 34) / 34, 0, 1) * 0.5;
      brush.put(x, y, pickTone(x, y, base + fade * (tones.length - 1 - base), tones, 0.45));
    };
    const sides = new Int8Array(width * height); // de que lado é cada ponto, para as dobras e as bancadas
    for (let y = max(0, min(...rows)); y < height; y++) {
      for (let x = 0; x < width; x++) if (!face[x] && rows[x] <= y)
        face[x] = rows[(x + 3) % width] >= rows[(x + width - 3) % width] ? 1 : -1;
      for (let x = 0; x < width; x++) { // cada aresta anda um pouco para um lado
        const before = (x + width - 1) % width, side = face[x];
        if (!side || !face[before] || side === face[before]) continue;
        const move = sway(x, y) + (brush.random() - 0.5) * 0.5 + (side > 0 ? -0.06 : 0.04);
        if (move > 0.68) face[x] = face[before]; else if (move < 0.32) face[before] = side;
      }
      for (let x = 1, from = 0; x <= width; x++) { // faces estreitas demais para a fundura em que estão vão fechando
        if (x < width && face[x] === face[from]) continue;
        if (face[from] && x - from < 3 + (y - rows[(from + x - 1) >> 1]) * merge && from > 0 && x < width && face[from - 1] && face[x]
          && brush.chance(0.85)) {
          if (brush.chance(0.5)) face[from] = face[from - 1]; else face[x - 1] = face[x];
        }
        start.fill(from, from, x); end.fill(x, from, x);
        from = x;
      }
      for (let x = 0; x < width; x++) {
        const side = face[x], depth = y - rows[x];
        if (!side) continue;
        sides[y * width + x] = side;
        // devagar, para não riscar
        glow[x] += ((side > 0 ? 0.55 + min(1, (x - start[x]) / 60) : 1.5 - min(1.3, (end[x] - x) / 34)) - glow[x]) * (depth < 2 ? 1 : 0.12);
        tint(x, y, side, side > 0 ? (x - start[x] < 2 || depth < 1 ? 0 : glow[x]) : depth < 1 ? 2 : glow[x]);
      }
    }
    const sideAt = (x, y) => (y >= 0 && y < height ? sides[round(y) * width + wrap(round(x), width)] : 0);
    for (let n = 0; n < folds; n++) { // dobras: na luz, um sulco de sombra que alarga para baixo; na sombra, uma aresta que apanha sol
      const x = brush.randomInt(width), y = rows[x] + 8 + brush.random() * (last - rows[x]) * 0.6,
        tall = 18 + brush.random() * (last - rows[x]) * 0.6, wide = 4 + brush.random() * tall * 0.3, side = sideAt(x, y),
        lean = side * (0.1 + brush.random() * 0.45);
      for (let k = 0; side && k < tall; k++) {
        const t = k / tall, half = wide * min(1, t * 1.5) * min(1, (1 - t) * 2.4), from = x + lean * k + (sway(x + k * 0.6, k) - 0.5) * 9;
        for (let i = 0; i <= half + 1; i++) {
          const column = wrap(round(from + i), width), row = round(y + k), isRim = i > half;
          if (sideAt(column, row) === side) tint(column, row, isRim ? 1 : -side, isRim ? 0 : side > 0 ? 0.3 + i / half : 1);
        }
      }
    }
    for (let n = 0; n < (width / 26) * (height / bed) * 0.7; n++) { // bancadas: um fio de luz em cima e um palmo de sombra embaixo
      const x = brush.randomInt(width), y = rows[x] + 7 + brush.randomInt(max(8, last - rows[x])), wide = 5 + brush.randomInt(22),
        side = sideAt(x, y), slope = 0.1 + brush.random() * 0.1;
      for (let i = 0; side && i < wide; i++) {
        const row = round(y - i * slope);
        if (sideAt(x + i, row) !== side || sideAt(x + i, row + 2) !== side) break;
        const column = (x + i) % width;
        tint(column, row, side, side > 0 ? 0 : 1.8);
        for (let k = 1; k < 3 - (i < 2 || i > wide - 3 ? 1 : 0); k++) tint(column, row + k, side, side > 0 ? 1.9 : 0);
      }
    }
  };

  const RANGE_FAR = [[0, 76], [60, 92], [118, 118], [150, 100], [205, 84], [262, 106], [300, 90], [372, 70], [430, 96], [488, 128],
    [512, 122], [560, 88], [640, 74], [700, 102], [742, 92], [800, 80], [872, 112], [930, 138], [960, 118], [1010, 90], [1080, 72],
    [1150, 96], [1200, 90], [1280, 76]];
  const RANGE_NEAR = [[0, 48], [90, 70], [140, 62], [220, 44], [320, 76], [352, 72], [430, 46], [540, 58], [600, 84], [650, 60], [760, 44],
    [850, 66], [900, 58], [1000, 40], [1090, 72], [1130, 62], [1210, 42], [1280, 48]];
  const paintCordilheira = (brush) => {
    const { farDark, far, farLight, haze, mist } = COLOR;
    paintMassif(brush,
      { line: RANGE_FAR, foot: 40, jag: 4, clear: 0.05, bed: 30, folds: 14, lit: [haze, farLight, farLight, haze],
        shade: [far, far, mist, haze] });
    paintMassif(brush,
      { line: RANGE_NEAR, foot: 8, jag: 4, clear: 0.2, bed: 26, folds: 14, lit: [haze, farLight, farLight, haze],
        shade: [farDark, farDark, far, mist, haze] });
  };

  const PEAKS = [[0, 74], [70, 96], [130, 132], [176, 158], [196, 150], [226, 108], [300, 74], [360, 92], [420, 126], [474, 160],
    [540, 204], [556, 210], [576, 188], [604, 142], [660, 104], [720, 84], [790, 112], [826, 126], [850, 104], [920, 78], [980, 104],
    [1040, 146], [1078, 178], [1096, 170], [1130, 120], [1200, 86], [1270, 104], [1300, 98], [1360, 74]];
  const paintPicos = (brush) => {
    const { extra10, extra11, extra12, extra13, haze, mist } = COLOR;
    paintMassif(brush,
      { line: PEAKS, foot: 20, jag: 7, clear: 0.3, folds: 46, lit: [extra13, extra12, extra12, haze, haze],
        shade: [extra10, extra10, extra11, mist, haze] });
  };

  // --- Mar de nuvens ------------------------------------------------------------------------------------

  // Banco de nuvens: fileiras de montes fofos, as de trás mais altas. Cada coluna sabe a que monte pertence, e por isso de que
  // lado dele está: à direita pega o sol, à esquerda fica na sombra
  const SEA_TOP = 40; // da primeira linha do desenho até a altura média das cristas
  const paintSea = (brush) => {
    const { width, height } = brush, tones = [COLOR.extra6, COLOR.extra7, COLOR.extra8, COLOR.extra9];
    [{ line: 0, size: 15, gap: 13 }, { line: 17, size: 24, gap: 20 },
      { line: 42, size: 38, gap: 31 }].forEach(({ line, size, gap }, row) => {
      const swell = waves(width, [2, 7, row * 0.3], [5, 4, row * 0.2 + 0.1], [11, 1.5, row * 0.6]);
      const edge = new Float32Array(width).fill(height), side = new Float32Array(width);
      for (let x = 0; x < width; x += gap * (0.5 + brush.random() * 0.9)) {
        const radius = size * (0.45 + brush.random() * brush.random() * 1.3), tall = radius * (0.5 + brush.random() * 0.25),
          foot = SEA_TOP + line - swell[floor(x)] + tall * 0.35;
        for (let i = -floor(radius); i <= radius; i++) {
          const at = wrap(round(x + i), width), y = foot - tall * sqrt(1 - (i / radius) ** 2);
          if (y < edge[at]) { edge[at] = y; side[at] = i / radius; }
        }
      }
      for (let x = 0; x < width; x++) for (let y = max(0, round(edge[x])); y < height; y++) {
        const depth = y - edge[x], turn = side[x] * max(0, 1 - depth / (size * 0.7));
        brush.put(x, y, pickTone(x, y, 0.55 + depth / (size * 0.72) - turn * 0.8 - (depth < 1.5 ? 0.7 : 0), tones, 0.6));
      }
    });
  };
  // Um banco de nuvens na tela: da linha "top" à "end" e da coluna "from" à "to", onde cai a coluna "start" do desenho. Da linha
  // "closed" para baixo a nuvem não tem buraco: ela esconde o que está atrás, e a linha inteira é copiada de uma vez
  let closed = null;
  const closedFrom = ({ pixels, width, height }) => {
    let row = height;
    while (row > 0 && !pixels.subarray((row - 1) * width, row * width).includes(0)) row -= 1;
    return row;
  };
  const drawBank = (frame, { top, end, start, from = 0, to = frame.width }) => {
    const { pixels, width, height } = pictureOf(BIOMA_SERRA, 'mar'), last = min(end, frame.height), begin = wrap(start, width);
    closed ??= closedFrom({ pixels, width, height });
    for (let row = max(0, top); row < last; row++) {
      const line = min(row - top, height - 1), first = line * width, target = row * frame.width;
      if (line >= closed) {
        const head = min(to - from, width - begin);
        frame.pixels.set(pixels.subarray(first + begin, first + begin + head), target + from);
        if (head < to - from) frame.pixels.set(pixels.subarray(first, first + to - from - head), target + from + head);
        continue;
      }
      for (let column = from, source = begin; column < to; column++) {
        const color = pixels[first + source];
        if (color) frame.pixels[target + column] = color;
        source = source + 1 === width ? 0 : source + 1;
      }
    }
  };
  // Vários bancos, do de trás para o da frente. Cada um vai só até onde o seguinte o esconde, e o último, até "end"
  const drawBanks = (frame, banks, { end, ...columns }) => banks.forEach(({ top, start }, n) =>
    drawBank(frame, { ...columns, top, start, end: n + 1 < banks.length ? min(end, banks[n + 1].top + (closed ?? Infinity)) : end }));

  // A cada quadro, mais três bancos na frente do primeiro, cada um no seu passo: é o vento levando o mar
  const driftSea = (frame, { rowAt, scroll, time }) => {
    const first = rowAt(SEA_LAYER.top);
    const banks = [[34, 1.2, 4, 380], [72, 1.45, 7.5, 130], [116, 1.8, 12, 610]].map(([down, pace, wind, shift]) =>
      ({ top: first + down, start: floor(scroll * pace + time * wind) + shift }));
    drawBanks(frame, banks, { end: first + 116 + SEA_LAYER.height });
  };
  const SEA_LAYER = { name: 'mar', parallax: 0.16, climb: 0.16, width: 1200, height: 150, top: 150 + SEA_TOP, liftShare: 0.5, seed: 77,
    paint: paintSea, animate: driftSea, below: 'extra9' };

  // --- Contraforte e encosta ----------------------------------------------------------------------------

  const SPURS = [[0, 60], [90, 84], [170, 112], [236, 138], [262, 128], [320, 84], [390, 66], [470, 96], [560, 136], [640, 166], [672, 160],
    [720, 108], [800, 72], [880, 100], [930, 118], [960, 96], [1030, 70], [1110, 108], [1190, 146], [1220, 140], [1262, 92], [1320, 60]];
  const paintContraforte = (brush) => {
    const { hillDark, hill, hillLight, waterfall, treeDark, tree, treeLight } = COLOR;
    paintMassif(brush,
      { line: SPURS, foot: -70, jag: 8, clear: 0.9, bed: 13, folds: 90, merge: 0.07, lit: [waterfall, hillLight, COLOR.extra4, treeLight],
        shade: [hillDark, hillDark, hill, tree] });
    for (let i = 0; i < 230; i++) { // mato nas fendas, mais junto embaixo
      const x = brush.randomInt(brush.width), y = 34 + brush.randomInt(brush.height - 34), under = brush.get(x, y),
        isShade = under === hillDark || under === hill;
      if (under && brush.chance((y + 10) / 200))
        paintFoliage(brush, x, y, 3 + brush.randomInt(6), 2 + brush.randomInt(3),
          isShade ? [tree, treeDark, treeDark] : [treeLight, tree, treeDark], { tuft: 1.2 });
    }
  };

  // Encosta de capim: cada morro é uma linha de alto, e o capim desce dela em fileiras que se cobrem
  const SLOPES = [
    [[0, 58], [150, 74], [330, 50], [470, 44], [640, 82], [800, 60], [930, 46], [1080, 70], [1280, 58]],
    [[0, 34], [190, 26], [360, 52], [560, 36], [720, 22], [900, 48], [1060, 30], [1280, 34]],
    [[0, 4], [160, 18], [400, 2], [620, 20], [840, 0], [1080, 16], [1280, 4]],
  ];
  // O que há em cada morro: lajedos [morro, x, distância da crista, meia largura, altura] e canelas-de-ema [morro, x, distância, altura]
  const CRAGS = [[0, 96, 16, 26, 17], [0, 134, 21, 15, 9], [0, 610, 13, 34, 23], [0, 664, 20, 18, 11], [0, 1120, 15, 20, 13],
    [1, 318, 26, 30, 18], [1, 366, 33, 15, 8], [1, 846, 22, 40, 26], [1, 900, 31, 20, 12], [1, 1216, 20, 24, 15], [2, 150, 40, 28, 15],
    [2, 520, 34, 22, 12], [2, 1010, 44, 34, 19]];
  const SHRUBS = [[0, 212, 12, 13], [0, 716, 18, 15], [0, 742, 24, 11], [0, 1068, 14, 12], [1, 268, 22, 16], [1, 452, 14, 13],
    [1, 792, 24, 17], [1, 956, 26, 13], [2, 84, 30, 18], [2, 586, 28, 20], [2, 940, 36, 16]];
  // Lajedo: lajes inclinadas, todas para o mesmo lado, que furam o capim. A quina da direita pega o sol, e as camadas correm
  // paralelas ao alto de cada uma
  const paintCrags = (brush, x, foot, half, tall) => {
    for (let i = -round(half * 1.7); i < half * 0.7; i++) for (let k = -2; k < 4; k++) {
      const share = 1 - hypot((i + half * 0.5) / (half * 1.2), (k - 1) / 3.4);
      if (share * 20 > BAYER[((foot + k) & 3) * 4 + ((x + i) & 3)]) brush.put(x + i, foot + k, COLOR.fieldDark);
    }
    const count = 2 + round(half / 20), main = brush.randomInt(count); // uma delas manda, as outras ficam mais baixas
    for (let n = count - 1; n >= 0; n--) {
      const isMain = n === main, wide = (half / count) * (isMain ? 1.7 : 1 + brush.random() * 0.8),
        middle = x - half + ((n + 0.5) * half * 2) / count + brush.jitter(4), edge = wide - 1.5 - tall * 0.07, turn = brush.randomInt(5);
      const high = tall * (isMain ? 1.1 : 0.3 + brush.random() * 0.42);
      for (let i = -floor(wide); i <= wide; i++) {
        const along = (i + wide) / (wide * 2),
          top = round(foot - high * (0.3 + 0.7 * along ** 0.7) + grain(round(middle + i) >> 1, foot) * 1.6);
        for (let y = top; y < foot + 3; y++) {
          const depth = y - top, isSeam = (depth + turn) % 5 === 4 && grain(round(middle + i) >> 2, y >> 2) > 0.3;
          brush.put(middle + i + (foot - y) * 0.42, y,
            depth < 1 ? COLOR.waterfall : i > edge ? (isSeam ? COLOR.hillLight : COLOR.waterfall) : isSeam || i < 2 - wide ? COLOR.hillDark
              : along + depth / high * 0.4 < 0.55 ? COLOR.hill : depth < 3 ? COLOR.hillLight : COLOR.extra4);
        }
      }
    }
    // capim no pé
    for (let i = -half - 5; i <= half + 5; i++) for (let k = 0, blade = grain(x + i, foot) * 7 - 1; k < blade; k++)
      brush.put(x + i, foot + 4 - k, k > blade - 2 ? COLOR.fieldLight : COLOR.field);
  };
  const paintShrub = (brush, x, foot, tall) => {
    const side = brush.chance(0.5) ? 1 : -1, tones = [COLOR.treeLight, COLOR.tree, COLOR.treeDark];
    [[side * tall * 0.3, tall * 0.62], [-side * tall * 0.34, tall * 0.9]].forEach(([lean, high]) => {
      for (let k = 0; k < high; k++) for (let i = 0; i < 2; i++)
        brush.put(x + (lean * k) / high + i, foot - k, i ? COLOR.hill : COLOR.hillDark);
      paintRosette(brush, x + lean, foot - high, tall * 0.42, tones);
    });
  };
  // Os mesmos resultados de "grassHeights" e "waves", sem montar textos nem listas: a encosta pede os dois a cada fileira
  const BLADES = TUFTS.map((piece) => Uint8Array.from(piece, Number)), LONGEST = max(...BLADES.map(({ length }) => length));
  const growBlades = (brush) => {
    const { width } = brush, heights = new Uint8Array(width + LONGEST);
    for (let at = 0; at < width;) {
      const piece = BLADES[brush.randomInt(BLADES.length)];
      heights.set(piece, at);
      at += piece.length;
    }
    return heights;
  };
  const ripple = (width, [cycles, amplitude, phase], [others, height, shift]) => {
    const line = new Float64Array(width);
    for (let x = 0; x < width; x++)
      line[x] = amplitude * sin(PI * 2 * ((x * cycles) / width + phase)) + height * sin(PI * 2 * ((x * others) / width + shift));
    return line;
  };
  const BEND = Uint8Array.from({ length: 10 }, (_, tall) => round(tall * tall * 0.05)); // quanto a ponta do capim verga
  const paintEncosta = (brush) => {
    const { width, height } = brush, tones = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark];
    const lines = SLOPES.map((line) => Float32Array.from({ length: width }, (_, x) => heightOn(line, x)));
    const coat = new Uint8Array(width * height); // cada morro é pintado aqui, fileira sobre fileira, e passa para o desenho de uma vez
    lines.forEach((heights, n) => {
      coat.fill(0);
      for (let row = 0, down = 0, gap = 4; brush.rowAt(82) + down < height; row++, down += gap, gap += 0.9) {
        const blades = growBlades(brush), wind = ripple(width, [4, 0.6, row * 0.17 + n * 0.3], [9, 0.4, row * 0.29]);
        for (let x = 0; x < width; x++) {
          const root = round(brush.rowAt(heights[x]) + down);
          if (root > height + 11 || (lines[n + 1] && root > brush.rowAt(lines[n + 1][x]) + 12)) continue; // escondido pelo morro da frente
          const slope = heights[(x + 6) % width] - heights[(x + width - 6) % width], share = (0.5 + row * 0.07) * (1 + wind[x] * 0.35);
          // a dobra entre dois morros fica na sombra
          const valley = lines[n + 1] ? limit(1 - (brush.rowAt(lines[n + 1][x]) - root) / 26, 0, 1) : 0;
          const base = slope * 0.16 + down / 90 - wind[x] * 0.3 + valley * 0.9;
          for (let y = max(0, root - 9); y < min(height, root + gap + 2); y++) {
            const tall = root - y, blade = blades[(x + (tall > 0 ? BEND[tall] : 0)) % width], depth = blade * share - tall;
            if (depth >= 0) coat[y * width + x] = pickTone(x, y, limit(base + depth / (gap * 1.15) - (blade % 3) * 0.2, 0, 2), tones, 0.3);
          }
        }
      }
      for (let y = 0, at = 0; y < height; y++) for (let x = 0; x < width; x++, at++) if (coat[at]) brush.put(x, y, coat[at]);
      const rowOf = (x, down) => round(brush.rowAt(heights[x]) + down);
      CRAGS.filter(([hill]) => hill === n).forEach(([, x, down, half, tall]) => paintCrags(brush, x, rowOf(x, down), half, tall));
      SHRUBS.filter(([hill]) => hill === n).forEach(([, x, down, tall]) => paintShrub(brush, x, rowOf(x, down), tall));
    });
  };

  // --- Terra, pedra e parede das grutas -------------------------------------------------------------------

  // Capim de altitude na borda: tufos dourados e curtos, com falhas em que a pedra aparece. "bare" é a fração sem capim
  const paintCap = (brush, bare, under) => {
    const { width } = brush, tips = grassHeights(brush, ['0000', '0130', '02410', '0021', '0310200', '0', '014200', '00']),
      fringe = grassHeights(brush, ['4354', '3543', '5654', '32', '4565', '343']);
    const cover = createNoise(brush, round(width / 22), 1);
    for (let x = 0; x < width; x++) {
      const lush = clamp((cover(x, 0) - bare) * 5, 0, 1), deep = round(fringe[x] * lush);
      if (deep < 2) { brush.put(x, GROUND_LINE, under[0]); if (grain(x, 3) > 0.4) brush.put(x, GROUND_LINE + 1, under[0]); continue; }
      for (let y = -round(tips[x] * lush); y < deep; y++)
        brush.put(x, GROUND_LINE + y,
          y < 0 ? (y === -tips[x] ? COLOR.grassLight : COLOR.grass) : y < 2 ? COLOR.grassLight : y < deep - 1 ? COLOR.grass
            : COLOR.grassDark);
      brush.put(x, GROUND_LINE + deep, under[1]);
    }
  };

  // Pedra em camadas. Cada camada é um rosário de blocos que avançam mais ou menos para cá ("out", de 0 a 3), e só há risco onde
  // um vizinho avança mais que o outro: fio de luz na quina que olha para o sol, sombra embaixo de quem sobressai. Casa dos
  // quatro lados. "beds" é [mínimo, máximo] da altura das camadas e "blocks", da largura dos blocos
  const paintBedrock = (brush, first, tones, { beds = [5, 30], blocks = [22, 170], sway = 9, contrast = 1 } = {}) => {
    const [light, middle, , crack] = tones, { width, height } = brush, tall = height - first,
      bend = waves(width, [1, sway, 0.2], [2, sway * 0.5, 0.7], [5, sway * 0.16, 0.1]);
    const swells = [[2, 3, 0.1], [5, 2, 0.6], [3, 7, 0.35]].map(([across, down, phase]) => [ // manchas largas, mais claras e mais escuras
      Float32Array.from({ length: width }, (_, x) => sin(((x * across) / width + phase) * PI * 2) * 0.24),
      Float32Array.from({ length: tall }, (_, y) => sin(((y * down) / tall + phase * 3) * PI * 2)),
    ]);
    const layers = [];
    for (let top = 0; top < tall;) {
      const left = tall - top, deep = left < beds[1] * 1.5 ? left : round(beds[0] + (beds[1] - beds[0]) * brush.random() ** 1.6);
      // o quanto cada bloco avança, e o tom
      const out = new Int8Array(width), hue = new Float32Array(width), own = brush.jitter(0.8), turn = brush.randomInt(width);
      for (let x = 0, level = 1 + brush.randomInt(3); x < width;) {
        const wide = min(width - x, round(blocks[0] + (blocks[1] - blocks[0]) * brush.random() ** 1.5 * min(1, deep / 12 + 0.3)));
        const next = width - x - wide < blocks[0] ? width : x + wide;
        out.fill(level, x, next);
        hue.fill(own + brush.jitter(0.7), x, next);
        x = next;
        level = clamp(level + (brush.chance(0.5) ? 1 : -1) * (brush.chance(0.75) ? 1 : 2), 0, 3);
      }
      // cada camada começa num ponto
      layers.push({ top, deep, out: out.map((_, x) => out[(x + turn) % width]), hue: hue.map((_, x) => hue[(x + turn) % width]) });
      top += deep;
    }
    layers.forEach(({ top, deep, out, hue }, n) => {
      const over = layers[(n + layers.length - 1) % layers.length].out, under = layers[(n + 1) % layers.length].out;
      let ragged = 0, nudge = 0, isWorn = false; // sorteios que valem para 4 ou 8 pontos seguidos
      for (let k = 0; k < deep; k++) for (let x = 0; x < width; x++) {
        const y = top + k;
        if (!(x & 3)) ragged = grain(x >> 2, y >> 1) > 0.62 ? 1 : 0;
        if (!(x & 7)) {
          nudge = grain((x >> 3) + 90, y >> 2) > 0.6 ? 1 : 0;
          isWorn = grain((x >> 3) + n, (y + n * 3) >> 3) > 0.5; // a quina gasta some em alguns trechos, e a parede não fica parecendo muro
        }
        const at = (x + nudge) % width, own = out[at];
        const right = out[(at + 1) % width], left = out[(at + width - 1) % width], farRight = out[(at + 3) % width];
        const hang = over[at] - own, sit = own - under[at];
        const swell = swells[0][0][x] * swells[0][1][y] + swells[1][0][x] * swells[1][1][y] + swells[2][0][x] * swells[2][1][y];
        let level = 1.15 + (1.5 - own) * 0.2 * contrast + (swell + hue[at]) * contrast + (k / deep - 0.5) * 0.3;
        if (left < own) level = left < own - 1 || !isWorn ? 3 : level + 0.6; // quina que dá as costas para o sol
        else if (right < own) level = isWorn ? level - 0.6 : 0;
        else if (farRight > own && !isWorn) level = 2; // sombra de quem sobressai à direita
        if (hang > 0 && k < hang + 1 + ragged) level = k === 0 ? 3 : 2;
        else if (hang <= 0 && k <= (hang < -1 ? ragged : 0)) level = hang < 0 ? 0 : grain(x >> 2, y + 30) > 0.45 ? 2 : level;
        else if (sit > 0 && k >= deep - 1 - ragged && level < 2) level = 2;
        const row = round(y - bend[x]);
        brush.put(x, first + (row < 0 ? row + tall : row >= tall ? row - tall : row), pickTone(x, y, limit(level, 0, 3), tones, 0.4));
      }
    });
    for (let n = 0; n < (width * tall) / 16000; n++) { // fendas que cortam várias camadas
      let x = brush.randomInt(width), y = brush.randomInt(tall);
      const lean = brush.jitter(0.9), long = 24 + brush.randomInt(60);
      for (let k = 0; k < long; k++, y++) {
        x += lean + brush.jitter(1.6);
        const column = wrap(round(x), width), row = first + wrap(round(y - bend[column]), tall);
        brush.put(column, row, crack);
        if (k % 5) brush.put(column + 1, row, k < long * 0.6 ? light : middle);
      }
    }
  };

  const paintStone = (brush) => {
    paintBedrock(brush, GROUND_LINE + 13, [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.extra1]);
    paintCap(brush, 0.36, [COLOR.rockLight, COLOR.rockDark]);
  };

  const paintSoil = (brush) => {
    const shallow = waves(brush.width, [6, 2.5, 0.2], [17, 1.8, 0.5]), deep = waves(brush.width, [3, 9, 0.3], [8, 5, 0.1]);
    paintStrata(brush, shallow, deep);
    paintClods(brush);
    paintStones(brush, deep);
    for (const [x, length, width] of [[80, 70, 3], [210, 40, 2], [372, 110, 4], [520, 50, 2], [640, 80, 3], [790, 46, 2], [900, 90, 3]])
      paintRoot(brush, { x, depth: 5, length, width });
    paintCap(brush, 0.02, [COLOR.soilLight, COLOR.soilDark]);
  };

  // Terra fofa do salão das pinturas: clara, com torrões, para se destacar no meio da pedra
  const paintLoose = (brush) => {
    const { width, height } = brush, lumps = createNoise(brush, 9, 9), fine = createNoise(brush, 25, 25);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      brush.put(x, y,
        pickTone(x, y, limit(lumps(x, y) * 1.7 + fine(x, y) * 1.5 - 0.4, 0, 3),
          [COLOR.soilLight, COLOR.soilLight, COLOR.soil, COLOR.soilDark], 0.5));
    }
    for (let n = 0; n < 26; n++) {
      const x = brush.randomInt(width), y = brush.randomInt(height), size = 1 + brush.randomInt(3), isStone = brush.chance(0.3);
      for (let i = 0; i <= size; i++) {
        brush.put(wrap(x + i, width), y, isStone ? COLOR.rockLight : COLOR.soilLight);
        brush.put(wrap(x + i, width), y + 1, isStone ? COLOR.rockDark : COLOR.soilDark);
      }
    }
  };
  const paintWall = (brush) =>
    paintBedrock(brush, 0, [COLOR.extra3, COLOR.extra2, COLOR.burrow, COLOR.burrow], { beds: [10, 44], blocks: [22, 110], sway: 6 });

  // --- A montanha por dentro -----------------------------------------------------------------------------
  // O desenho da pedra se repete a cada 640 px. "relight" passa por cima dele o que a serra só tem uma vez: camadas claras e escuras
  // que atravessam a montanha dobradas e falhadas, e veios de quartzo. No miolo, longe de qualquer vão, a rocha escurece e se aquieta

  const STONE = [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.extra1, COLOR.extra2];
  const STONE_RANK = new Map(STONE.map((color, i) => [color, i]));
  const GRID = 8; // lado da célula em que se mede a distância até o vão
  // Quantas células separam cada ponto da rocha do vão mais perto. O que uma fachada esconde conta como rocha: um claro em volta
  // dela a entregaria
  const measureCore = (map) => {
    const columns = ceil(map.length / GRID) + 1, rows = ceil((map.top - map.bottom) / GRID) + 1, far = new Float32Array(columns * rows);
    const fill = (column, high, low) => {
      for (let row = max(0, ceil((map.top - high) / GRID)); row < rows && map.top - row * GRID > low; row++)
        far[row * columns + column] = 99;
    };
    for (let column = 0; column < columns; column++) {
      const x = min(map.length - 1, column * GRID);
      for (let i = map.start[x]; i < map.start[x + 1]; i++) fill(column, map.tops[i], map.bases[i]);
      for (const { x: left, width, tops, bases } of map.plugs)
        if (x >= left && x < left + width) fill(column, tops[x - left], bases[x - left]);
    }
    const relax = (at, other, cost) => { if (far[other] + cost < far[at]) far[at] = far[other] + cost; };
    for (let at = columns + 1; at < far.length - 1; at++) {
      relax(at, at - 1, 1); relax(at, at - columns, 1); relax(at, at - columns - 1, 1.4); relax(at, at - columns + 1, 1.4);
    }
    for (let at = far.length - columns - 2; at > 0; at--) {
      relax(at, at + 1, 1); relax(at, at + columns, 1); relax(at, at + columns + 1, 1.4); relax(at, at + columns - 1, 1.4);
    }
    return { far, columns, rows, top: map.top };
  };
  const cores = new WeakMap();
  const coreAt = (map, x, row) => { // em px
    if (!cores.has(map)) cores.set(map, measureCore(map));
    const { far, columns, rows, top } = cores.get(map), across = x / GRID, down = limit((row + top) / GRID, 0, rows - 2),
      column = min(columns - 2, floor(across)), line = floor(down), tx = across - column, ty = down - line, at = line * columns + column;
    return GRID * lerp(lerp(far[at], far[at + 1], tx), lerp(far[at + columns], far[at + columns + 1], tx), ty);
  };

  // Falhas: a montanha escorregou por elas, e as camadas de um lado não casam mais com as do outro. O quartzo encheu a fresta, aos
  // trancos de camada em camada. [x na altura 0, quanto deita, degrau]
  const FAULTS = [[2210, 0.5, 34], [3560, -0.42, -46], [4390, 0.36, 40], [5215, -0.3, -34], [5790, 0.44, 52], [6620, -0.5, -40],
    [7650, 0.4, 30]];
  const BED_COUNT = 1500; // px de camadas, do alto do céu ao fundo do mapa
  const BEDS = (() => { // o tom de cada uma: negativo clareia, positivo escurece
    const dice = createDice(77), list = [];
    while (list.length < BED_COUNT) {
      const deep = 12 + dice.randomInt(58), tone = [-0.75, -0.35, 0.1, 0.5, 0.95][dice.randomInt(5)];
      for (let k = 0; k < deep; k++) list.push(tone);
    }
    return Float32Array.from(list);
  })();
  const bendOf = (x) => 24 * sin(x / 420 + 0.6) + 9 * sin(x / 131);
  const relight = (color, { map, kind, x, row }) => {
    const rank = MATERIALS[kind].name === 'pedra' ? STONE_RANK.get(color) : undefined;
    if (rank === undefined) return color;
    const core = coreAt(map, x, row), inside = limit((core - 5) / 14, 0, 1);
    if (!inside) return color;
    const folded = row + bendOf(x), jolt = floor(folded / 13);
    let bed = folded + 800;
    for (const [at, lean, slip] of FAULTS) {
      const away = x - at - row * lean; // longe da falha só interessa o lado: o recorte dela não passa de 20 px
      if (abs(away) > 20) { if (away > 0) bed += slip; continue; }
      const side = away + 7 * sin(row / 53 + at) + (grain(jolt, at) - 0.5) * 13, wide = grain(jolt >> 1, at + 7) * 3.4 - 0.4;
      if (side > 0) bed += slip;
      if (abs(side) < wide) return side < wide - 1.4 ? COLOR.rockLight : COLOR.waterfall;
      if (side < 0 && side > -wide - 1.6) return COLOR.extra1; // a sombra da fresta
    }
    const level = rank + (BEDS[limit(floor(bed), 0, BED_COUNT - 1)] + limit((core - 26) / 90, 0, 1) * 1.15) * inside;
    return pickTone(x, row, limit(level, 0, STONE.length - 1), STONE, 0.8);
  };

  // Falta a outra metade: enfeites, plataformas, engenhocas, abrigo e ar entram no terceiro arquivo da fase
  return {
    ...BIOMA_CAMPO,
    brushes: { paintStack, paintRosette, paintCanela, paintSempreViva, drawBanks },
    id: 'serra',
    tones: TONES,
    soil: { width: 960, height: 274, seed: 8, paint: paintSoil },
    stone: { width: 640, height: 640 + GROUND_LINE + 13, seed: 4, paint: paintStone, fixed: true },
    sand: { width: 128, height: 128 + GROUND_LINE + 13, seed: 3, paint: paintLoose, fixed: true },
    wall: { width: 256, height: 256, seed: 6, paint: paintWall },
    edges: { floor: [COLOR.soilLight, COLOR.soilLight, COLOR.soil], roof: [COLOR.soilDeep, COLOR.soilDark],
      side: [COLOR.soilLight, COLOR.soil] },
    edgesOf: { pedra: { floor: [COLOR.rockLight, COLOR.rockLight, COLOR.rock], roof: [COLOR.extra1, COLOR.rockDark],
      side: [COLOR.rockLight, COLOR.rock] } },
    relight,
    fireflies: false,
    layers: [
      { name: 'cordilheira', parallax: 0.03, climb: 0.04, width: 1280, height: 160, top: 146, liftShare: 0.6, seed: 12,
        paint: paintCordilheira, below: 'haze' },
      { name: 'picos', parallax: 0.09, climb: 0.12, width: 1360, height: 230, top: 220, liftShare: 0.6, seed: 31, paint: paintPicos,
        below: 'haze' },
      SEA_LAYER,
      { name: 'contraforte', parallax: 0.3, climb: 0.36, width: 1320, height: 260, top: 176, liftShare: 0.4, seed: 5,
        paint: paintContraforte, below: 'tree' },
      { name: 'encosta', parallax: 0.52, climb: 0.54, width: 1280, height: 240, top: 100, liftShare: 0, seed: 9, paint: paintEncosta,
        below: 'fieldDark' },
    ],
  };
})();
