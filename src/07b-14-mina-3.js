/* =====================================================================================================
   BIOMA DA MINA, TERCEIRA PARTE: o fundo dos salões
   Por dentro o morro tem quatro salões grandes, abertos, e cada um tem a sua paisagem em paralaxe: a roda dos baldes, as galerias
   antigas do outro lado, o lago aceso por baixo, os cristais. Elas só aparecem entre as paredes de cada salão; as galerias fechadas
   têm a parede da rocha, que o terreno pinta.
   ===================================================================================================== */

const SALOES_MINA = (() => {
  const { abs, atan2, ceil, cos, floor, hypot, max, min, PI, round, sin } = Math;
  const lazy = (make) => { let made; return () => (made ??= make()); };
  // Pontilhado: "cover" vai de 0 (nada) a 1 (tudo)
  const isCovered = (x, y, cover) => cover * 16 > BAYER[(y & 3) * 4 + (x & 3)];
  const toneAt = (x, y, level, tones, soft = 0.4) => {
    const last = tones.length - 0.001, place = level < 0 ? 0 : level > last ? last : level, band = place | 0;
    return tones[band + 1 < tones.length && isCovered(x, y, (place - band - 1 + soft) / soft) ? band + 1 : band];
  };

  // --- As galerias do outro lado ---------------------------------------------------------------------------
  // A parede de longe, cortada em bancadas: em cada uma, bocas de galeria com luz lá dentro, trilhos no beiral, escadas e pontes de
  // madeira por cima das fendas
  const FAR_ROCK = [COLOR.hillLight, COLOR.hill, COLOR.hillDark, COLOR.extra2];
  const FAR_WOOD = [COLOR.buritiTrunkLight, COLOR.buritiTrunk, COLOR.buritiTrunkDark];
  const BENCHES = deepFreeze([58, 124, 190, 254, 312]), CHASMS = deepFreeze([[214, 60], [664, 84], [1010, 46]]); // fendas: [x, largura]
  let benches = null; // os beirais já pintados: é por um deles que anda o trenzinho

  // Beiral de uma bancada: trechos retos, com rampas curtas entre eles
  const benchLine = (brush, y) => {
    const line = [], { width } = brush;
    let level = 0;
    while (line.length < width) {
      const long = 50 + brush.randomInt(110), isLast = line.length + long + 60 > width;
      const next = isLast ? 0 : brush.randomInt(4) * 7 - 10, ramp = abs(next - level) * 1.6;
      for (let i = 0; i < long; i++) line.push(y + level);
      for (let i = 0; i < ramp; i++) line.push(y + round(lerp(level, next, i / ramp)));
      level = next;
    }
    return line.slice(0, width);
  };
  const chasmAt = (x, y) => CHASMS.some(([left, wide]) => (
    x > left + sin(y * 0.05) * 5 + (y >> 4) % 3 && x < left + wide + sin(y * 0.043 + 2) * 6
  ));

  const paintMouth = (brush, x, foot, wide, tall, isLit) => {
    if (isLit) for (let j = -26; j <= 18; j++) for (let i = -24; i <= 24; i++) { // clarão na rocha em volta
      const row = round(foot - tall * 0.5) + j, far = hypot(i, j * 1.15) / 25;
      if (brush.get(x + i, row) && isCovered(wrap(x + i, brush.width), row, 0.82 - far)) brush.put(x + i, row, COLOR.ipeDark);
    }
    for (let k = 0; k < tall; k++) for (let i = -wide / 2; i < wide / 2; i++) {
      const glow = hypot(i + 1, (k - tall * 0.5) * 0.8) / tall, isArch = k > tall - 4 && abs(i) > wide / 2 - (k - tall + 5);
      const light = glow < 0.13 ? COLOR.glowCore : glow < 0.24 ? COLOR.glow : glow < 0.42 ? COLOR.ipe : COLOR.treeDark;
      if (!isArch) brush.put(x + i, foot - k, isLit ? light : COLOR.extra1);
    }
    for (let k = 0; k <= tall; k++) for (const side of [-1, 1]) {
      brush.put(x + side * (wide / 2 + 0.5), foot - k, FAR_WOOD[side > 0 ? 0 : 1]);
    }
    for (let i = -wide / 2 - 3; i < wide / 2 + 3; i++) {
      brush.put(x + i, foot - tall, FAR_WOOD[0]); brush.put(x + i, foot - tall + 1, FAR_WOOD[2]);
    }
  };
  // Ponte de tábuas, com pernas, escoras e corrimão
  const paintBridge = (brush, left, wide, y) => {
    for (let x = left - 8; x < left + wide + 10; x++) {
      const brace = wrap(x - left, 16);
      brush.put(x, y, FAR_WOOD[0]); brush.put(x, y + 1, FAR_WOOD[1]);
      if (brace < 2) for (let k = 2; k < 30; k++) brush.put(x, y + k, FAR_WOOD[k < 14 ? 1 : 2]);
      brush.put(x, y + 3 + brace * 0.8, FAR_WOOD[2]);
      if (x % 8 === 0) for (let k = 1; k < 6; k++) brush.put(x, y - k, FAR_WOOD[1]);
      brush.put(x, y - 6, FAR_WOOD[1]);
    }
  };
  // A rocha das bancadas, coluna estriada de picareta, com a névoa que sobe do fundo
  const paintBenches = (brush, lines) => {
    const { width, height } = brush;
    const groove = Array.from({ length: width }, (_, x) => grain(x >> 1, 7) * 0.5 + grain(x >> 3, 5) * 0.7 - 0.6);
    for (let y = 0; y < height; y++) {
      const fade = clamp((y - 10) / 60, 0, 1), fog = clamp((y - 190) / 170, 0, 0.85);
      for (let x = 0; x < width; x++) {
        if (!isCovered(x, y, fade)) continue;
        if (isCovered(x, y + 2, fog)) { brush.put(x, y, COLOR.extra4); continue; }
        if (chasmAt(x, y)) { brush.put(x, y, isCovered(x, y, fog + 0.15) ? COLOR.extra2 : COLOR.extra1); continue; }
        let i = 0;
        while (i < lines.length && lines[i][x] <= y) i++;
        const top = i ? lines[i - 1][x] : -30, into = y - top, tall = (i < lines.length ? lines[i][x] : height + 30) - top;
        const seam = (y + i * 9 + (x >> 5)) % 19 === 0 ? 0.6 : 0, corner = x > 1 && i && lines[i - 1][x - 1] !== top ? -0.5 : 0;
        const level = 1.15 + (into / tall) * 0.9 + groove[wrap(x + i * 131, width)] + seam + corner;
        brush.put(x, y, i && into < 2 ? COLOR.hillLight : i && into < 5 ? COLOR.hill : toneAt(x, y, level, FAR_ROCK));
      }
    }
  };
  const paintFarWorks = (brush) => {
    const { width } = brush, lines = BENCHES.map((y) => benchLine(brush, y)), at = (i, x) => lines[i][wrap(round(x), width)];
    benches = lines;
    paintBenches(brush, lines);
    for (const [left, wide] of CHASMS) for (const i of [0, 2, 3]) paintBridge(brush, left, wide, at(i, left - 6));
    for (const i of [1, 3]) for (let x = 0; x < width; x++) { // trilhos
      if (chasmAt(x, at(i, x))) continue;
      brush.put(x, at(i, x) - 2, COLOR.capyLight);
      if (x % 6 < 3) brush.put(x, at(i, x) - 1, FAR_WOOD[1]);
    }
    for (let i = 0; i < 4; i++) {
      for (let x = 40 + i * 43; x < width - 20; x += 74 + brush.randomInt(110)) {
        const wide = 10 + brush.randomInt(5), tall = 15 + brush.randomInt(6), isLit = brush.chance(0.66);
        if (!chasmAt(x - 14, at(i, x)) && !chasmAt(x + 14, at(i, x))) paintMouth(brush, x, at(i, x) - 1, wide, tall, isLit);
      }
      for (let x = 92 + i * 90; x < width - 20; x += 190 + brush.randomInt(160)) { // escadas de mão de uma bancada à outra
        const foot = at(i + 1, x), top = at(i, x);
        if (chasmAt(x, foot) || chasmAt(x + 6, top)) continue;
        for (let y = top - 4; y < foot; y++) {
          brush.put(x, y, FAR_WOOD[1]); brush.put(x + 4, y, FAR_WOOD[0]);
          if (y % 4 === 0) for (let k = 1; k < 4; k++) brush.put(x + k, y, FAR_WOOD[1]);
        }
      }
    }
  };

  // --- Os pilares ----------------------------------------------------------------------------------------------
  // Rocha que ficou para segurar o teto, com andaimes em volta e cordas entre um e outro
  const NEAR_ROCK = [COLOR.hillLight, COLOR.treeLight, COLOR.tree, COLOR.treeDark];
  const PILLARS = deepFreeze([[150, 88], [470, 56], [820, 112]]);

  // Um ponto de rocha talhada em blocos tombados: "across" vai de 0, na sombra, a 1, do lado da luz
  const hewnTone = (x, y, across, seed) => {
    const tilt = y + x * 0.4 + seed * 40, bed = wrap(tilt, 27), block = grain(floor(tilt / 27), (x + 200) >> 4);
    return across > 0.93 ? 0.2 : 2.9 - across * 1.9 + (block - 0.5) * 0.9 + (bed < 1.2 ? -0.8 : bed > 25.6 ? 1 : 0);
  };
  // Veio que desce torto, ora fino, ora com um bolsão
  const paintLode = (brush, x, y, long) => {
    let column = x, turn = 0;
    for (let k = 0; k < long; k++) {
      turn = clamp(turn * 0.9 + brush.jitter(0.5), -0.9, 0.9); column += turn;
      const reach = max(0, sin(k * 0.13 + x)) * 1.8 + 0.5;
      brush.oval(column, y + k, reach + 0.8, 1, COLOR.nestDark);
      if (reach > 0.8) brush.oval(column + 0.5, y + k, reach, 1, k % 9 < 2 ? COLOR.nestLight : COLOR.nest);
    }
  };
  const paintPillar = (brush, [center, wide], n) => {
    const { width, height } = brush, rough = waves(width, [7, 3], [17, 2, 0.4], [41, 1.4, 0.7]);
    for (let y = 0; y < height; y++) {
      const half = wide * (0.36 + ((y - 150) / 170) ** 2 * 0.3), fade = clamp((y - 6) / 60, 0, 1), fog = clamp((y - 236) / 104, 0, 1);
      const left = -half + rough[wrap(y * 3 + n * 97, width)], right = half + rough[wrap(y * 3 + n * 211 + 400, width)];
      for (let x = ceil(left); x < right; x++) {
        if (!isCovered(x, y, fade) || isCovered(x, y + 1, fog)) continue;
        brush.put(center + x, y, toneAt(x + 200, y, hewnTone(x, y, (x - left) / (right - left), n), NEAR_ROCK, 0.5));
      }
    }
    paintLode(brush, center + wide * 0.12, 84 + n * 34, 70); paintLode(brush, center - wide * 0.16, 190 - n * 22, 44);
  };
  // Andaime encostado no pilar: tábuas, pernas, contraventos e um lampião no alto
  const paintScaffold = (brush, x, first, floors) => {
    const { height } = brush, step = 48;
    for (let i = 0; i <= floors; i++) for (let k = 0; k < 62; k++)
      FAR_WOOD.forEach((tone, j) => brush.put(x + k, first + i * step + j, tone));
    for (const side of [2, 31, 58]) for (let y = first - 12; y < height; y++) {
      if (!isCovered(x, y, clamp((height - y) / 60, 0, 1))) continue;
      brush.put(x + side, y, FAR_WOOD[2]); brush.put(x + side + 1, y, FAR_WOOD[1]);
    }
    for (let i = 0; i < floors; i++) for (let k = 0; k < 29; k++) for (const turn of [0, 1]) {
      brush.put(x + 3 + turn * 29 + k, first + i * step + 3 + ((i + turn) % 2 ? k : 28 - k) * 1.55, FAR_WOOD[2]);
    }
    brush.disc(x + 14, first - 7, 3.4, COLOR.ipeDark);
    brush.disc(x + 14, first - 7, 1.8, COLOR.glow);
    brush.put(x + 14, first - 7, COLOR.glowCore);
  };
  const paintPillars = (brush) => {
    PILLARS.forEach((pillar, n) => paintPillar(brush, pillar, n));
    for (const [x, first, floors] of [[214, 132, 3], [508, 168, 2], [700, 150, 3]]) paintScaffold(brush, x, first, floors);
    // cordas de um pilar ao outro, que fazem barriga, com ganchos pendurados
    for (const [from, to, y, sag] of [[190, 452, 92, 26], [492, 782, 118, 34], [862, 1238, 84, 30]]) for (let x = from; x < to; x++) {
      const t = (x - from) / (to - from), row = y + 4 * sag * t * (1 - t);
      brush.put(x, row, COLOR.treeDark);
      if (x % 47 === 0) for (let k = 1; k < 16; k++) brush.put(x, row + k, k > 9 ? FAR_WOOD[1] : COLOR.treeDark);
    }
  };

  // Pilar da divisa entre dois salões, que esconde a emenda das duas paisagens: rocha talhada dos dois lados e, com "crib", a pilha de
  // toras que segura o teto no meio. A imagem se repete para baixo. "light" escurece ou clareia a rocha
  const UMBRAL = deepFreeze({ width: 124, height: 324 });
  const paintUmbral = ({ crib, light }) => (brush) => {
    const { width, height } = brush, ways = [[4, 5, 0.2], [9, 2.5, 0.6], [21, 1.2]], left = waves(height, ...ways),
      right = waves(height, ...ways.toReversed());
    for (let y = 0; y < height; y++) for (let x = ceil(12 + left[y]); x < width - 12 + right[y]; x++) {
      const across = (x - 12 - left[y]) / (width - 24 + right[y] - left[y]);
      brush.put(x, y, toneAt(x, y, hewnTone(x, y, across, 1) + light, NEAR_ROCK, 0.5));
    }
    if (crib) for (let y = 0; y < height; y++) for (let x = 40; x < 86; x++) {
      const k = y % 12, isEnd = floor(y / 12) % 2 === 1, end = hypot(((x - 40) % 23) - 11, (k - 5.5) * 1.8);
      const side = k < 1 ? COLOR.treeDark : k < 3 ? FAR_WOOD[0] : k < 8 ? FAR_WOOD[1] : FAR_WOOD[2];
      brush.put(x, y, !isEnd ? side : end > 10 ? COLOR.treeDark : end > 8 ? FAR_WOOD[2] : end % 4 < 1.2 ? FAR_WOOD[2] : FAR_WOOD[1]);
    }
  };

  // --- Cristais ----------------------------------------------------------------------------------------------------
  // Um cristal: prisma de quatro faces, do pé (x, y) na direção "angle", com a ponta talhada. Dourado onde bate a luz e verde-água na
  // sombra; perto do pé ele se perde no escuro. "fog", de 0 a 1, é quanto a névoa cobre o pé dos de longe
  const FACES = deepFreeze([[-0.58, 3.4], [0.02, 2.15], [0.6, 0.9], [0.86, 0.1], [9, 1.5]]); // até onde vai cada face, e o tom dela
  const paintCrystal = (brush, { x, y, angle, length, wide, tones, fog = 0 }) => {
    // a luz vem da direita e do alto
    const c = cos(angle), s = sin(angle), reach = wide / 2, seed = round(x * 3 + y), side = s > 0 ? -1 : 1;
    const corners = [[0, -reach], [0, reach], [length, -reach], [length, reach]].map(([u, v]) => [x + u * c - v * s, y + u * s + v * c]);
    const across = corners.map(([at]) => at), down = corners.map(([, at]) => at);
    const [left, top] = [across, down].map((sides) => floor(min(...sides))), right = max(...across), bottom = max(...down);
    for (let row = top; row <= bottom; row++) for (let column = left; column <= right; column++) {
      const dx = column + 0.5 - x, dy = row + 0.5 - y, u = dx * c + dy * s, v = (-dx * s + dy * c) * side, place = v / reach;
      if (u < 0 || u > length || abs(place) > 1) continue;
      const tip = (length - u) / (wide * 0.7);
      if (tip < abs(place - 0.18) * 0.85) continue;
      const [edge, face] = FACES.find(([until]) => place < until), isTip = tip < abs(place + 0.3) * 1.25;
      const near = (edge - place) * reach, lane = floor(v * 0.6 + 60),
        hasStreak = grain(lane, seed) > 0.82 && grain(floor(u / 34), seed + lane) > 0.35;
      const streak = hasStreak ? (face > 1 ? -0.7 : 0.6) : 0, flaw = abs(((u * 0.45 + v + seed) % 97) - 3) < 0.6 ? -1 : 0;
      const ridge = near < 1.1 && face > 0.2 ? -0.9 : 0, foot = max(0, 1 - u / (length * 0.6)) * 2.1;
      const haze = fog * max(0, 1 - u / (length * 0.8));
      brush.put(column, row, isCovered(column + 1, row, haze) ? tones.at(-2) : toneAt(
        column, row, face - (isTip ? 1 : 0) + streak + flaw + ridge + foot, tones, 0.26
      ));
    }
  };
  const GOLDEN = [COLOR.extra5, COLOR.extra6, COLOR.extra7, COLOR.capyLight, COLOR.capy, COLOR.capyDark];
  // Os cristais em que se toca ou se pisa são da cor da água, para não se confundirem com os do fundo do salão
  const TEAL = [COLOR.white, COLOR.taboaLight, COLOR.taboaLeaf, COLOR.taboaDark, COLOR.taboaSpikeLight, COLOR.taboaSpike];
  const PALE = [COLOR.ipeLight, COLOR.ipe, COLOR.capyLight, COLOR.capy, COLOR.capyDark];
  // O alto do salão se perde no escuro, e o que pende do teto aparece aos poucos
  const sinkTop = (brush, tall) => {
    for (let y = 0; y < tall; y++) for (let x = 0; x < brush.width; x++) if (!isCovered(x, y, (y / tall) ** 1.3)) brush.put(x, y, 0);
  };
  const paintFarCrystals = (brush) => {
    const { width, height } = brush, floors = waves(width, [2, 12, 0.2], [5, 7, 0.6], [11, 3]).map((wave) => 290 + wave), count = 34;
    for (let i = 0; i < count; i++) {
      const isHung = i % 3 === 0, long = 90 + brush.randomInt(180);
      paintCrystal(brush, {
        x: (i + brush.random() * 0.8) * (width / count), y: isHung ? -14 : 316 + brush.randomInt(20), wide: 10 + brush.randomInt(20),
        angle: (isHung ? 1 : -1) * (PI / 2) + brush.jitter(1.7), length: isHung ? long * 0.7 : long, tones: PALE, fog: 0.9,
      });
    }
    for (let x = 0; x < width; x++) for (let y = round(floors[x]); y < height; y++) {
      brush.put(x, y, toneAt(x, y, (y - floors[x]) / 22, [COLOR.capy, COLOR.capyDark, COLOR.capyDark], 0.8));
    }
    sinkTop(brush, 84);
  };
  // Os grandes: [x, y do pé, direção, comprimento, grossura]
  const BEAMS = deepFreeze([
    [60, 344, -1.05, 330, 50], [210, 348, -1.95, 250, 40], [300, 346, -1.3, 190, 26], [470, 350, -0.62, 350, 58], [640, 348, -2.2, 290, 34],
    [760, 346, -1.6, 230, 46], [900, 350, -0.95, 340, 42], [1010, 346, -2.35, 260, 54], [1110, 346, -1.35, 170, 24],
    [150, -10, 0.9, 210, 34], [560, -12, 2.05, 190, 30], [840, -12, 1.2, 150, 24],
  ]);
  const paintGreatCrystals = (brush) => {
    for (const [x, y, angle, length, wide] of BEAMS) paintCrystal(brush, { x, y, angle, length, wide, tones: GOLDEN });
    for (let x = 14; x < brush.width; x += 26 + brush.randomInt(30)) for (let n = 0; n < 3; n++) {
      paintCrystal(brush, {
        x: x + n * 8, y: 346, angle: -PI / 2 + brush.jitter(1), length: 26 + brush.randomInt(48), wide: 8 + brush.randomInt(9),
        tones: GOLDEN,
      });
    }
    sinkTop(brush, 96);
  };

  // --- Salão do lago ---------------------------------------------------------------------------------------------------
  // Colunas escorridas, acesas por baixo pela água
  const SEA = [
    COLOR.taboaLight, COLOR.taboaLeaf, COLOR.taboaDark, COLOR.taboaSpikeLight, COLOR.taboaSpike, COLOR.taboaSpikeDark, COLOR.taboaTip,
  ];
  const paintDripstone = (brush, center, wide, shift) => {
    const { width, height } = brush, ribs = waves(width, [23, 1.6], [37, 1.1, 0.3]);
    for (let y = 0; y < height; y++) {
      const waist = 0.42 + 0.58 * abs((y - 178) / 178) ** 2.2,
        half = wide * waist + sin(y * 0.21 + center) * 1.6 + sin(y * 0.07 + center) * 3;
      for (let x = ceil(-half); x < half; x++) {
        const across = x / half, light = clamp((height - y) / 210, 0, 1), rib = ribs[wrap(round(center + x + sin(y * 0.05) * 4), width)];
        const level = 1.1 + light * 4.2 + across * across * 1.1 - (across > 0.55 && across < 0.8 ? 1.1 : 0) + rib * 0.22 + shift;
        if (isCovered(x, y, clamp((y - 4) / 40, 0, 1))) brush.put(center + x, y, toneAt(x + 400, y, level, SEA, 0.5));
      }
    }
  };
  const paintGrotto = (brush) => {
    const { width, height } = brush;
    for (const [center, wide] of [[70, 50], [250, 30], [410, 64], [590, 26], [760, 54], [900, 34]])
      paintDripstone(brush, center, wide, 0.9);
    for (const [center, wide] of [[160, 34], [500, 42], [840, 30]]) paintDripstone(brush, center, wide, -0.1);
    for (let x = 0; x < width; x++) for (let k = 0, tall = 8 + sin(x * 0.05) * 5 + sin(x * 0.13) * 3; k < tall; k++) {
      brush.put(x, height - 1 - k, toneAt(x, k, 1.4 + k / 9, SEA));
    }
  };

  // --- A roda ------------------------------------------------------------------------------------------------------------
  // Roda de madeira de 12 raios, que puxa os baldes: seis desenhos, cada um 5 graus adiante, lado a lado na mesma imagem
  const WHEEL = 228, TURNS = 6;
  const wheelTone = (dx, dy, turn) => {
    const far = hypot(dx, dy), angle = atan2(dy, dx) + (turn * PI) / 36, off = far * sin(wrap(angle, PI / 6) - PI / 12),
      light = (dx - dy) / far;
    if (far > 112) return null;
    if (far < 15) return far < 5 ? 2 : light > 0.5 ? 0 : 1; // cubo
    if ((far > 100 && far < 109) || (far > 74 && far < 79)) return far > 107 || far < 75.2 ? 2 : light > 0.55 ? 0 : 1; // aros
    if (far > 96 && abs(off) < 3.4) return off > 1 ? 1 : off < -1 ? 2 : 0; // pás
    if (far < 101 && abs(off) < (far < 30 ? 2 : 2.6)) return off > 1 ? 1 : off < -1 ? 2 : light > 0 ? 0 : 1; // raios
    return far > 79 && far < 100 && abs(abs(off) - (far - 79) * 0.62) < 1.1 ? 2 : null; // mãos-francesas
  };
  const paintWheel = (brush) => {
    for (let turn = 0; turn < TURNS; turn++) for (let y = 0; y < WHEEL; y++) for (let x = 0; x < WHEEL; x++) {
      const tone = wheelTone(x - WHEEL / 2 + 0.5, y - WHEEL / 2 + 0.5, turn);
      if (tone !== null) brush.put(turn * WHEEL + x, y, FAR_WOOD[tone]);
    }
  };

  // --- Na tela ---------------------------------------------------------------------------------------------------------------
  // O ar de cada salão, de cima para baixo: cores e a altura, contada do meio dele, em que cada uma está cheia
  const MIDDLE = 380; // metade da altura da faixa de ar
  const airOf = (stops) => lazy(() => {
    const tones = stops.map(([, name]) => COLOR[name]);
    return Uint8Array.from({ length: MIDDLE * 8 }, (_, i) => {
      const height = MIDDLE - (i >> 2), next = stops.findIndex(([at]) => at <= height),
        from = next < 0 ? stops.length - 1 : max(0, next - 1);
      return toneAt(i & 3, i >> 2, next > 0 ? from + (stops[from][0] - height) / (stops[from][0] - stops[next][0]) : from, tones, 0.7);
    });
  });
  const GALLERY_AIR = airOf([[300, 'extra1'], [100, 'extra2'], [-85, 'extra3'], [-190, 'extra4'], [-310, 'extra3']]);
  // Os salões: de onde a onde vai cada um, a altura do mapa em que as camadas se assentam ("mid"), o ar, as camadas, da mais longe para a
  // mais perto ([desenho, paralaxe, a mesma na vertical, altura do topo dela acima de "mid"]), e o que se mexe por cima de cada camada
  const CEILING = 316, BOTTOM = -480; // até onde os salões sobem e descem
  const CRYSTAL_HALL = {
    from: 7966, to: 9762, mid: -60, layers: [['minaCristaisLonge', 0.18, 0.3, 150], ['minaCristais', 0.4, 0.55, 110, 'glints']],
    air: airOf([[330, 'capyDark'], [160, 'capy'], [10, 'ipeDark'], [-120, 'ipe'], [-240, 'ipeDark'], [-330, 'capyDark']]),
  };
  const HALLS = [
    { from: 2986, to: 3726, mid: 10, air: GALLERY_AIR, layers: [['minaFundo', 0.16, 0.3, 150, 'wheel']] },
    {
      from: 4640, to: 7006, mid: 0, air: GALLERY_AIR,
      layers: [['minaFundo', 0.16, 0.3, 160, 'train'], ['minaPilares', 0.36, 0.5, 190, 'moonlight']]
    },
    {
      from: 7006, to: 7966, mid: -40, layers: [['minaGrutao', 0.3, 0.45, 122, 'ripples']],
      air: airOf([[260, 'taboaTip'], [90, 'taboaSpikeDark'], [-60, 'taboaSpike'], [-160, 'taboaSpikeLight'], [-240, 'taboaDark']]),
    },
    CRYSTAL_HALL, { ...CRYSTAL_HALL, from: 9762, to: 9996, crown: 118 }, // perto da saída o morro desce, e acima dele já é céu
  ];
  // Onde um salão encosta no outro, e a boca da saída, que acaba na altura do lombo do morro
  const SEAMS = deepFreeze([[7006, 'minaUmbral'], [7190, 'minaBoca'], [7966, 'minaUmbral'], [9972, 'minaBoca', 146]]);

  // Copia uma camada que se repete, só nas colunas de "from" a "to" e nas linhas de "first" a "last"
  const blitSpan = ({ pixels, width }, picture, scroll, y, { from, to, first, last }) => {
    const start = wrap(scroll + from, picture.width), foot = min(picture.height, last - y);
    for (let row = max(0, first - y); row < foot; row++) {
      const line = row * picture.width;
      for (let column = from, source = start, at = (y + row) * width + from; column < to; column++, at++) {
        const color = picture.pixels[line + source];
        if (color) pixels[at] = color;
        if (++source === picture.width) source = 0;
      }
    }
  };
  const fillAir = ({ pixels, width }, tones, top, { from, to, first, last }) => {
    for (let row = first; row < last; row++) {
      const line = clamp(row - top, 0, MIDDLE * 2 - 1) << 2;
      for (let column = from, at = row * width + from; column < to; column++, at++) pixels[at] = tones[line + (column & 3)];
    }
  };

  // Luz que passa por cima do que já está pintado: cada cor vira a que está um degrau mais clara
  const brighter = (...ramps) => lazy(() => {
    const table = Uint8Array.from({ length: 256 }, (_, color) => color);
    for (const names of ramps) names.slice(1).forEach((name, i) => { table[COLOR[name]] = COLOR[names[i]]; });
    return table;
  });
  const MOONLIT = brighter(
    ['hillLight', 'extra4', 'extra3', 'extra2', 'extra1'], ['capyLight', 'hillLight', 'hill', 'hillDark'],
    ['hill', 'treeLight', 'tree', 'treeDark'], ['buritiTrunkLight', 'buritiTrunk', 'buritiTrunkDark'],
  );
  const SEALIT = brighter(['taboaLight', 'taboaLeaf', 'taboaDark', 'taboaSpikeLight', 'taboaSpike', 'taboaSpikeDark', 'taboaTip']);
  const SUNLIT = brighter(
    ['extra5', 'extra6', 'ipeLight', 'ipe', 'ipeDark', 'capy', 'capyDark'], ['ipeLight', 'extra7'], ['ipeLight', 'capyLight']
  );
  // Feixe de luz tombado: na linha "row" ele vai de "left(row)" até "wide" px adiante, e some nas beiradas
  const castBeam = ({ pixels, width }, table, { from, to, first, last }, { left, wide, soft = 14, strength = 1 }) => {
    for (let row = first; row < last; row++) {
      const start = left(row), end = min(to, round(start + wide));
      for (let column = max(from, round(start)); column < end; column++) {
        const edge = min(column - start, start + wide - column) / soft;
        if (isCovered(column, row, min(1, edge) * strength)) { const at = row * width + column; pixels[at] = table[pixels[at]]; }
      }
    }
  };

  // O que se mexe no fundo de cada salão, por cima da camada. Em "seat" vêm as colunas e as linhas da tela que são dele; "rowAt" dá a linha
  // de uma altura naquele plano, e "scroll", quanto a camada andou
  const CHIMNEY = deepFreeze({ x: 5480, wide: 66 }); // por onde entra o luar, na ficha
  const LIVE = {
    // A roda gira devagar, e dela pendem duas correntes de baldes: uma sobe, a outra desce
    wheel: (frame, { lens, time }, seat) => {
      const { from, to, first, last, rowAt } = seat, picture = pictureOf(BIOMA_MINA, 'minaRoda'), reach = 104, pace = 60;
      const center = round((3356 - lens.left - frame.width / 2) * 0.5 + frame.width / 2), axis = rowAt(0.55, 20);
      if (!picture) return;
      const put = (x, y, color) => { if (x >= from && x < to && y >= first && y < last) frame.set(x, y, color); };
      for (const side of [-1, 1]) {
        const x = center + side * reach, step = 92, shift = wrap(side * time * pace, step);
        for (let y = axis - 330; y < axis + 330; y++) put(x, y, y % 4 < 2 ? FAR_WOOD[1] : FAR_WOOD[2]);
        for (let y = axis - 330 + shift; y < axis + 330; y += step) for (let k = 0; k < 13; k++) {
          const half = 8 - (k >> 2);
          for (let i = -half; i <= half; i++) {
            put(x + i, round(y) + k, k < 2 ? COLOR.hillLight : i > 4 ? FAR_WOOD[0] : i < -4 ? FAR_WOOD[2] : FAR_WOOD[1]);
          }
        }
      }
      const turn = floor(((time * pace) / reach / (PI / 36)) % TURNS), left = max(from, center - WHEEL / 2),
        right = min(to, center + WHEEL / 2);
      if (right > left) blitSpan(frame, picture, turn * WHEEL - (center - WHEEL / 2), axis - WHEEL / 2, { ...seat, from: left, to: right });
      for (const side of [-1, 1]) for (let k = 0; k < 260; k++) for (let i = 0; i < 5; i++) { // as pernas que a seguram
        put(center + side * round(4 + k * 0.22) + i, axis + k, i < 1 ? FAR_WOOD[2] : i > 3 ? FAR_WOOD[0] : FAR_WOOD[1]);
      }
      for (let k = -5; k <= 5; k++) for (let i = -5; i <= 5; i++) if (i * i + k * k < 28) {
        put(center + i, axis + k, i - k > 3 ? COLOR.rockLight : i * i + k * k < 6 ? COLOR.rockDark : COLOR.rock);
      }
    },
    // Um trenzinho no beiral do outro lado, com a luzinha na frente
    train: (frame, { time }, { from, to, first, last, rowAt, scroll }) => {
      if (!benches) return;
      const line = benches[1], top = rowAt(0.3, 160);
      for (const start of [0, 620]) for (let n = 0; n < 4; n++) {
        const x = wrap(start + time * 26 - n * 13, line.length), column = wrap(round(x) - scroll, line.length),
          row = top + line[floor(x)] - 3;
        if (column < from + 12 || column > to - 20 || row < first + 8 || row > last) continue;
        for (let i = 0; i < 10; i++) for (let k = 0; k < 6; k++) {
          frame.set(column - i, row - k, k > 4 ? COLOR.hillLight : k > 0 ? COLOR.ipeDark : i % 6 < 2 ? COLOR.extra1 : COLOR.hillDark);
        }
        if (n) continue;
        frame.rect(column + 1, row - 5, 2, 2, COLOR.glowCore); frame.rect(column + 3, row - 4, 9, 1, COLOR.ipe);
        frame.rect(column + 5, row - 3, 12, 1, COLOR.ipeDark);
      }
    },
    // O luar que entra pela chaminé e a poeira que dança nele
    moonlight: (frame, { lens, time }, seat) => {
      const top = lens.row(CEILING), lean = -0.34, left = (row) => lens.column(CHIMNEY.x - CHIMNEY.wide / 2) + (row - top) * lean;
      if (lens.column(CHIMNEY.x + 60) < seat.from || left(seat.last) > seat.to) return;
      for (const [shift, wide, strength] of [[0, CHIMNEY.wide, 1], [16, 26, 1]]) {
        castBeam(frame, MOONLIT(), seat, { left: (row) => left(row) + shift + (row - top) * shift * 0.003, wide: wide + 10, strength });
      }
      for (let n = 0; n < 26; n++) {
        const row = round(top + wrap(grain(n, 1) * 640 + time * (5 + grain(n, 2) * 8), 640));
        const column = round(left(row) + 8 + grain(n, 3) * (CHIMNEY.wide - 8) + sin(time * 0.6 + n) * 5);
        if (row < seat.first || row >= seat.last || column < seat.from || column >= seat.to) continue;
        frame.set(column, row, sin(time * 1.3 + n * 2) > 0.2 ? COLOR.rockLight : COLOR.capyLight);
      }
    },
    // A luz da água, que anda pelas colunas de pedra: tanto mais fraca quanto mais alto
    ripples: (frame, { lens, time }, { from, to, first, last }) => {
      const { pixels, width } = frame, table = SEALIT(), shore = lens.row(-304);
      for (let n = 0; n < 54; n++) {
        const up = grain(n, 1) ** 1.6 * 150, wide = 16 + grain(n, 2) * 34, row = round(shore - up - sin(time * 0.9 + n) * 3);
        const x = wrap(grain(n, 3) * 700 - lens.left * 0.3 + sin(time * 0.35 + n * 1.7) * 14, 760) - 60,
          glow = 0.45 + 0.4 * sin(time * 1.1 + n * 2.3);
        for (let i = 0; i < wide; i++) {
          const column = round(x + i), y = row + round(sin(i * 0.19 + time * 1.4 + n) * 2.4), fade = min(i, wide - i) / 7;
          if (column < from || column >= to || y < first || y + 1 >= last) continue;
          for (const at of [y * width + column, (y + 1) * width + column]) {
            if (isCovered(column, at === y * width + column ? y : y + 1, min(1, fade) * glow)) pixels[at] = table[table[pixels[at]]];
          }
        }
      }
    },
    // Faíscas nas quinas dos cristais, e o sol que entra pela boca da montanha
    glints: (frame, { lens, time }, seat) => {
      const { from, to, first, last, rowAt, scroll } = seat, top = rowAt(0.55, 110), mouth = lens.column(9996), sun = lens.row(150);
      if (mouth < to + 420) for (const [shift, wide, lean] of [[0, 54, 1.5], [84, 30, 1.7], [150, 70, 1.9], [270, 38, 2.2]]) {
        castBeam(frame, SUNLIT(), seat, { left: (row) => mouth - shift - (row - sun) * lean, wide, soft: 18, strength: 0.9 });
      }
      for (let n = 0; n < 24; n++) {
        const [x, y, angle, length, wide] = BEAMS[n % BEAMS.length], along = length * (0.42 + grain(n, 1) * 0.52),
          across = (grain(n, 2) - 0.5) * wide * 0.8;
        const column = wrap(round(x + cos(angle) * along - sin(angle) * across) - scroll, 1200),
          row = round(top + y + sin(angle) * along + cos(angle) * across);
        const beat = sin(time * 1.7 + n * 2.1), size = beat > 0.93 ? 3 : beat > 0.8 ? 2 : beat > 0.62 ? 1 : 0;
        if (!size || column < from + 3 || column >= to - 3 || row < first + 3 || row >= last - 3) continue;
        for (let k = -size; k <= size; k++) { frame.set(column + k, row, COLOR.white); frame.set(column, row + k, COLOR.white); }
      }
    },
  };

  const drawSeam = (frame, { lens, biome }, [x, name, crown = CEILING]) => {
    const picture = pictureOf(biome, name), column = lens.column(x) - picture?.width / 2, first = max(0, lens.row(CEILING));
    if (!picture || column > frame.width || column + picture.width < 0) return;
    const left = max(0, -column), right = min(picture.width, frame.width - column), last = min(frame.height, lens.row(BOTTOM));
    const tops = Array.from(
      { length: picture.width },
      (_, i) => (crown < CEILING ? lens.row(crown + (picture.width / 2 - i) * 0.8 - grain(i >> 2, 7) * 8) : first)
    );
    for (let row = first; row < last; row++) {
      const line = wrap(row - lens.base, picture.height) * picture.width;
      for (let i = left; i < right; i++) if (row >= tops[i] && picture.pixels[line + i])
        frame.pixels[row * frame.width + column + i] = picture.pixels[line + i];
    }
  };
  const draw = (frame, stage) => {
    const { lens, biome } = stage, center = round(frame.height * 0.55), last = min(frame.height, lens.row(BOTTOM));
    if (lens.row(CEILING) >= last) return;
    for (const { from: start, to: end, mid, air, layers, crown = CEILING } of HALLS) {
      const from = max(0, lens.column(start)), to = min(frame.width, lens.column(end)), first = max(0, lens.row(crown));
      if (from >= to || first >= last) continue;
      const rowAt = (climb, height) => center + round((lens.row(mid) - center) * climb) - height, seat = { from, to, first, last, rowAt };
      fillAir(frame, air(), rowAt(0.5, MIDDLE), seat);
      for (const [name, parallax, climb, top, live] of layers) {
        const picture = pictureOf(biome, name), scroll = floor(lens.left * parallax);
        if (picture) blitSpan(frame, picture, scroll, rowAt(climb, top), seat);
        if (live) LIVE[live](frame, stage, { ...seat, scroll });
      }
    }
    for (const seam of SEAMS) drawSeam(frame, stage, seam);
  };

  // As pinturas, para o bioma registrar entre as camadas dele: [nome, largura, altura, pintura]
  const pictures = [
    ['minaFundo', 1200, 340, paintFarWorks], ['minaPilares', 1120, 340, paintPillars], ['minaCristaisLonge', 1000, 340, paintFarCrystals],
    ['minaCristais', 1200, 340, paintGreatCrystals], ['minaGrutao', 960, 340, paintGrotto], ['minaRoda', WHEEL * TURNS, WHEEL, paintWheel],
    ['minaUmbral', UMBRAL.width, UMBRAL.height, paintUmbral({ crib: true, light: 0.3 })],
    ['minaBoca', UMBRAL.width, UMBRAL.height, paintUmbral({ crib: false, light: 0.7 })],
  ];
  return { draw, pictures, paintCrystal, TEAL };
})();
