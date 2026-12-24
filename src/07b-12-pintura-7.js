/* =====================================================================================================
   O ESQUECIMENTO: a ameaça desta fase, no lugar da queimada
   A pedra descasca em lascas, a tinta vira pó e atrás fica só o branco, com a sombra do que esteve pintado ali. Encostar nele é ser
   apagado. As lascas têm lugar fixo na parede: cada uma racha, solta e cai quando a frente do branco passa por ela.
   ===================================================================================================== */

const ESQUECIMENTO_PINTURA = (() => {
  const { abs, floor, max, min, PI, round, sin, cos } = Math;
  const { cell, cloud, glyph, stencil, worn } = TINTA_PINTURA;

  // O vazio: branco com manchas quase invisíveis e o fantasma de alguns desenhos. Um azulejo que casa por todos os lados
  const VOID = 256;
  const paintVoid = (brush) => {
    for (let y = 0; y < VOID; y++) for (let x = 0; x < VOID; x++) {
      const level = cloud(x, y, 32, 8) * 0.5 + cloud(x + 99, wrap(y * 2, 512), 16, 16) * 0.5;
      brush.put(x, y, level > 0.66 || cell(x, y) > 0.985 ? COLOR.fire : level > 0.4 ? COLOR.fireLight : COLOR.fireCore);
    }
    const ghost = worn(COLOR.fire, 0.4, 5), faint = worn(COLOR.fireDark, 0.62, 9);
    glyph(brush.put, 'veado', { x: 62, y: 96, size: 1.2, paint: ghost });
    glyph(brush.put, 'veado', { x: 62, y: 96, size: 1.2, paint: faint });
    glyph(brush.put, 'ema', { x: 190, y: 120, size: 1.1, flip: true, paint: ghost });
    glyph(brush.put, 'espiral', { x: 128, y: 200, size: 1.6, paint: ghost });
    glyph(brush.put, 'tatu', { x: 206, y: 214, size: 1.1, paint: faint });
    stencil(brush.put, { x: 44, y: 196, size: 1.1, paint: ghost, seed: 4 });
  };
  addSprites({ pinturaVazio: drawing(VOID, VOID, paintVoid, 6) });

  // Uma lasca: em que coluna da parede ela se solta. "wide" e "tall" são o tamanho dela; as fileiras são desencontradas
  const CHIP = { wide: 18, tall: 13, ragged: 72, crack: 54 };
  const dropsAt = (column, line) => (column + 0.5 + (line & 1) / 2) * CHIP.wide
    + (cell(column * 7 + line, line * 5 + column) - 0.5) * CHIP.ragged;
  const PIGMENTS = [COLOR.grass, COLOR.log, COLOR.extra3, COLOR.rock, COLOR.extra4, COLOR.birdDark, COLOR.extra2];

  // As beiradas das lascas não são retas: a parede inteira é entortada antes de ser repartida em tijolos
  const bendX = Float32Array.from({ length: 1024 }, (_, y) => sin(y * 0.21) * 3 + sin(y * 0.0614 + 1) * 4 + sin(y * 0.47) * 1.4);
  const bendY = Float32Array.from({ length: 1024 }, (_, x) => sin(x * 0.1657) * 3 + sin(x * 0.0491 + 2) * 3 + sin(x * 0.41) * 1.2);

  // Quanto a frente do branco já passou de cada lasca que está na tela: negativo, ela ainda está no lugar
  const agesOf = ({ front, from, to, top, bottom }) => {
    const first = floor((from - 18) / CHIP.wide), columns = floor((to + 9) / CHIP.wide) - first + 1;
    const start = floor((top - 8) / CHIP.tall), lines = floor((bottom + 8) / CHIP.tall) - start + 1,
      ages = new Float32Array(columns * lines);
    for (let j = 0; j < lines; j++) for (let i = 0; i < columns; i++) ages[j * columns + i] = front - dropsAt(first + i, start + j);
    return { ages, first, columns, start };
  };

  const eraseWall = (frame, { edge, scroll, lens }) => {
    const { width, height, pixels, shade } = frame, blank = SPRITES.pinturaVazio.pixels, half = CHIP.ragged / 2 + CHIP.wide;
    const sure = clamp(round(edge) - half, 0, width), reach = clamp(round(edge) + half + CHIP.crack, 0, width), top = -lens.base;
    const wall = agesOf({ front: scroll + edge, from: sure + scroll, to: reach + scroll, top, bottom: top + height });
    for (let row = 0; row < height; row++) {
      const y = row + top, start = row * width, tile = (y & 255) << 8, bend = bendX[y & 1023];
      for (let x = 0; x < sure;) { // daqui para trás não sobrou nada: copia o vazio de uma vez
        const at = tile + ((x + scroll) & 255), run = min(tile + 256 - at, sure - x);
        pixels.set(blank.subarray(at, at + run), start + x); x += run;
      }
      shade.fill(0, start, start + sure);
      for (let x = sure; x < reach; x++) {
        const across = x + scroll, v = y + bendY[across & 1023], line = floor(v / CHIP.tall),
          u = across + bend - (line & 1) * CHIP.wide * 0.5;
        const column = floor(u / CHIP.wide), age = wall.ages[(line - wall.start) * wall.columns + column - wall.first], at = start + x;
        if (age > 0) {
          const isDeep = age < 26 && BAYER[(row & 3) * 4 + (x & 3)] > age * 0.6; // sombra da casca que ainda está de pé
          pixels[at] = isDeep ? COLOR.smoke : blank[tile + (across & 255)]; shade[at] = 0;
        } else if (age > -CHIP.crack && (u - column * CHIP.wide < 1.2 || v - line * CHIP.tall < 1.2)) {
          pixels[at] = age > -16 ? COLOR.fireCore : COLOR.ink; shade[at] = 0;
        } else if (age > -13 && (row + x) & 1) pixels[at] = COLOR.fireLight; // a tinta já perdeu a cor
      }
    }
  };

  // Lasca solta, em cinco tamanhos e oito voltas: pontos [x, y, é contorno], feitos na primeira vez que aparecem
  const chipShapes = new Map();
  const chipShape = (size, turn) => {
    const key = size * 8 + turn;
    if (!chipShapes.has(key)) {
      const c = cos((turn * PI) / 8), s = sin((turn * PI) / 8), dots = [];
      for (let y = -size; y <= size; y++) for (let x = -size; x <= size; x++) {
        const away = abs(x * c + y * s) + abs(y * c - x * s) * 1.7;
        if (away <= size) dots.push(x, y, away > size - 1.3 ? 1 : 0);
      }
      chipShapes.set(key, dots);
    }
    return chipShapes.get(key);
  };

  // As lascas giram e caem, cada uma da cor do que ela levava pintado
  const dropChips = (frame, { edge, scroll, lens }) => {
    const { width, height, pixels } = frame, front = scroll + edge, top = -lens.base;
    const first = floor((front - 150) / CHIP.wide), last = floor((front + 40) / CHIP.wide);
    for (let line = floor(top / CHIP.tall) - 8; line * CHIP.tall < top + height; line++)
      for (let column = first; column <= last; column++) {
      const age = front - dropsAt(column, line), share = age / 90;
      if (share <= 0 || share >= 1) continue;
      const own = cell(column * 3, line * 11), size = round((4 + own * 5) * (1 - share * 0.7)),
        tone = PIGMENTS[floor(own * 97) % PIGMENTS.length];
      const x = round((column + 0.5) * CHIP.wide - scroll - share * 26 * own),
        y = round(line * CHIP.tall - top + share * share * 170 + own * 6);
      if (x < 0 || y < -size || x >= width || y >= height + size) continue;
      const dots = chipShape(size, floor(age * 0.23 + own * 8) & 7);
      for (let i = 0; i < dots.length; i += 3) {
        const px = x + dots[i], py = y + dots[i + 1];
        if (px >= 0 && py >= 0 && px < width && py < height) pixels[py * width + px] = dots[i + 2] ? COLOR.ink : tone;
      }
    }
  };

  // Pó de tinta que o esquecimento sopra para a frente, nas cinco cores
  const DUST = [COLOR.grass, COLOR.log, COLOR.fireCore, COLOR.rock, COLOR.grassLight, COLOR.fireCore, COLOR.birdDark];
  const blowDust = (frame, { edge, time }) => {
    const beat = floor(time * 12) / 12;
    for (let i = 0; i < 90; i++) {
      const own = cell(i, 31), pace = 60 + own * 120, far = (own * 900 + beat * pace) % 170, x = round(edge - 40 + far);
      const y = round(cell(i, 77) * (frame.height + 40) - 20 - far * 0.25 + sin(beat * 3 + i) * 6), size = far < 60 ? 3 : far < 120 ? 2 : 1;
      if (cell(i, 5) > far / 190) frame.rect(x, y, size, size, DUST[i % DUST.length]);
    }
  };

  // De perto: a parede descascando até a coluna "edge" da tela
  const chase = (frame, { time, edge, scroll, stage: { lens } }) => {
    const sight = { time, edge, scroll, lens };
    eraseWall(frame, sight); dropChips(frame, sight); blowDust(frame, sight);
  };
  // Ao longe: as pinturas do fundo se apagam antes, em pontilhado, como tinta raspada a pincel seco: cada faixa de linhas vai até um
  // ponto diferente, para a beirada nunca ser uma linha reta
  const FADE = { reach: BIOMA_PINTURA.farReach, slope: 15 };
  const farChase = (frame, { edge }) => {
    const { width, height, pixels } = frame;
    for (let row = 0; row < height; row++) {
      const end = round(edge + FADE.reach - cell(row >> 1, 61) * 30 - cell(row >> 3, 62) * 40 - cell(row >> 5, 63) * 40);
      for (let n = 0; n < 4; n++) {
        const tone = BAYER[(row & 3) * 4 + n], stop = tone < 13 ? min(width, end - tone * FADE.slope) : 0;
        for (let x = n, at = row * width + n; x < stop; x += 4, at += 4) pixels[at] = COLOR.fireLight;
      }
    }
  };

  // --- A luz de fora --------------------------------------------------------------------------------------------------
  // Sombra de galho que balança devagar por cima de tudo. A forma é sorteada uma vez só e guardada em trechos: [linha, de, até]
  const SHADE = { width: 460, height: 250, every: 1060 };
  const growBranches = () => {
    const raster = drawing(SHADE.width, SHADE.height, (brush) => {
      const grow = (x, y, angle, long, wide, depth) => {
        const tipX = x + cos(angle) * long, tipY = y + sin(angle) * long;
        brush.limb([[x, y], [(x + tipX) / 2 + brush.jitter(8), (y + tipY) / 2 + brush.jitter(6)], [tipX, tipY]], wide, max(1, wide * 0.6), 1, 1);
        if (depth === 0 || long < 14) {
          for (let i = 0; i < 7; i++) brush.oval(tipX + brush.jitter(30), tipY + brush.jitter(22), 5 + brush.random() * 5,
            2.6 + brush.random() * 2, 1);
          return;
        }
        for (const lean of [-0.5, 0.42]) grow(tipX, tipY, angle + lean + brush.jitter(0.3), long * (0.66 + brush.random() * 0.14),
          wide * 0.62, depth - 1);
      };
      grow(-6, 6, 0.42, 116, 11, 4); grow(130, -8, 0.95, 70, 7, 3); grow(300, -8, 1.2, 46, 5, 3);
    }, 33)();
    const runs = [];
    for (let y = 0; y < SHADE.height; y++) for (let x = 0, from = -1; x <= SHADE.width; x++) {
      const isOn = x < SHADE.width && raster.get(x, y);
      if (isOn && from < 0) from = x;
      if (!isOn && from >= 0) { runs.push([y, from, x]); from = -1; }
    }
    return runs;
  };
  let branchRuns = null;
  const branches = () => (branchRuns ??= growBranches());
  const paintNext = () => !branchRuns && Boolean(branches()); // antes de a fase abrir; diz se ainda faltava
  const castBranches = (frame, { lens, time }) => {
    const { width, height, shade } = frame, beat = floor(time * 6) / 6, slide = lens.left * 0.86, sway = sin(beat * 0.7) * 6;
    for (let n = floor((slide - SHADE.width) / SHADE.every); n * SHADE.every < slide + width; n++) {
      const left = n * SHADE.every + 520 - slide;
      if (left > width || left + SHADE.width < -12) continue;
      for (const [y, from, to] of branches()) {
        if (y >= height) break;
        const shift = round(left + sway * (y / SHADE.height) + sin(beat * 1.3 + y * 0.03) * 1.5), end = min(width, to + shift);
        for (let x = max(0, from + shift), at = y * width + x; x < end; x++, at++) if (((x + y) & 1) && (shade[at] & 7) < 2) shade[at] += 1;
      }
    }
  };
  // Fresta de sol: duas faixas tortas de luz que se acendem e se apagam, com poeira dentro
  const BEAMS = { every: 1480, lean: 0.55 };
  const pierceWall = (frame, { lens, time }) => {
    const { width, height, shade } = frame, slide = lens.left * 0.92, beat = floor(time * 6) / 6;
    for (let n = floor((slide - 420) / BEAMS.every); n * BEAMS.every < slide + width; n++) {
      const left = n * BEAMS.every + 180 - slide, strength = 4.5 + sin(beat * 0.45 + n * 2) * 4;
      if (left > width || left + 120 + height * BEAMS.lean < 0) continue;
      for (const [shift, wide, share] of [[0, 62, 1], [84, 20, 0.75]]) for (let row = 0; row < height; row++) {
        const from = round(left + shift + row * BEAMS.lean), end = min(width, from + wide),
          limit = strength * share * (1 - row / (height * 1.25));
        for (let x = max(0, from), at = row * width + x; x < end; x++, at++)
          if (!shade[at] && BAYER[(row & 3) * 4 + (x & 3)] < limit) shade[at] = TINT.fire;
      }
      for (let i = 0; i < 9; i++) {
        const row = round((cell(i, n + 40) * height + beat * (5 + i)) % height),
          x = round(left + 6 + cell(n + 9, i) * 50 + row * BEAMS.lean + sin(beat + i) * 4);
        frame.set(x, row, COLOR.fireCore); if (i % 3 === 0) frame.set(x + 1, row, COLOR.fireLight);
      }
    }
  };
  const air = (frame, stage) => { castBranches(frame, stage); pierceWall(frame, stage); };

  return { chase, farChase, air, paintNext };
})();
