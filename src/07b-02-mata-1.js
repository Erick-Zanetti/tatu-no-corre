/* =====================================================================================================
   MATA DOS CIPÓS, PINCÉIS: folhas, copas, troncos e cipós, usados nas camadas de fundo e nos desenhos da fase
   Tons vão sempre da luz para a sombra. A luz entra pelo alto, à direita.
   ===================================================================================================== */

const PINCEIS_MATA = (() => {
  // Ruído manso, de 0 a 1: manchas do tamanho de uma unidade, sempre as mesmas para a mesma semente
  const cloudy = (x, y, seed = 0) => {
    const left = Math.floor(x), top = Math.floor(y), tx = smoothstep(x - left), ty = smoothstep(y - top),
      at = (i, j) => grain(left + i + seed * 57, top + j);
    return lerp(lerp(at(0, 0), at(1, 0), tx), lerp(at(0, 1), at(1, 1), tx), ty);
  };

  // Uma folha inteira do mesmo ruído, com manchas de cellX por cellY px: os pontos da grade são sorteados uma vez e o resto é passagem
  const cloudySheet = (width, height, cellX, cellY, seed = 0) => {
    const columns = Math.ceil(width / cellX) + 2, sheet = new Float32Array(width * height),
      across = Array.from({ length: width }, (_, x) => [Math.floor(x / cellX), smoothstep((x / cellX) % 1)]);
    const knots = Float32Array.from({ length: columns * (Math.ceil(height / cellY) + 2) },
      (_, n) => grain((n % columns) + seed * 57, Math.floor(n / columns)));
    for (let y = 0, at = 0; y < height; y++) {
      const line = Math.floor(y / cellY) * columns, ty = smoothstep((y / cellY) % 1);
      for (let x = 0; x < width; x++, at++) {
        const [left, tx] = across[x], n = line + left, above = knots[n] + (knots[n + 1] - knots[n]) * tx,
          below = knots[n + columns] + (knots[n + columns + 1] - knots[n + columns]) * tx;
        sheet[at] = above + (below - above) * ty;
      }
    }
    return sheet;
  };

  // Tufo de copa ao longe: bola achatada de borda picotada. A forma e a luz de cada tamanho são calculadas uma vez só
  const puffShapes = new Map();
  const puffShape = (radiusX, radiusY, kind) => {
    const key = radiusX * 1000 + radiusY * 10 + kind;
    if (!puffShapes.has(key)) {
      const dots = [];
      for (let j = -radiusY; j <= radiusY; j++) for (let i = -radiusX; i <= radiusX; i++) {
        const across = i / radiusX, down = j / radiusY, angle = Math.atan2(down, across);
        if (across * across + down * down > 0.8 + 0.2 * Math.sin(angle * 5 + kind * 1.7) * Math.sin(angle * 3 - kind)) continue;
        dots.push(i, j, 0.5 - (across * 0.55 - down * 0.95) / 2);
      }
      puffShapes.set(key, Float32Array.from(dots));
    }
    return puffShapes.get(key);
  };
  // Oval cheio, em pontos [para o lado, para baixo]
  const ovalShapes = new Map();
  const ovalShape = (radiusX, radiusY) => {
    const key = radiusX * 1000 + radiusY;
    if (!ovalShapes.has(key)) {
      const dots = [];
      for (let j = -radiusY; j <= radiusY; j++) for (let i = -radiusX; i <= radiusX; i++) if (
        (i / (radiusX + 0.4)) ** 2 + (j / (radiusY + 0.4)) ** 2 <= 1) dots.push(i, j);
      ovalShapes.set(key, Int8Array.from(dots));
    }
    return ovalShapes.get(key);
  };

  // Monte: guarda tufos e folhas e só pinta no fim, do último para o primeiro, pulando o que já está coberto. Assim cada ponto é pintado
  // uma vez só, por mais que eles se cubram. Numa camada do fundo, o que sai por um lado volta pelo outro
  const createPile = (brush) => {
    const { width, height, put } = brush, isWrapped = Boolean(brush.rowAt), stack = [], dither = BAYER;
    const add = (dots, step, x, y, tones, soft, dim) => stack.push({ dots, step,
      left: isWrapped ? wrap(Math.round(x), width) : Math.round(x), top: Math.round(y), tones, soft, dim });
    const puff = (x, y, radiusX, radiusY, tones, { soft = 0.3, dim = 0 } = {}) =>
      add(puffShape(Math.max(1, Math.round(radiusX)), Math.max(1, Math.round(radiusY)), brush.randomInt(6)), 3, x, y, tones, soft, dim);
    const flat = (dots, x, y, color) => add(dots, 2, x, y, [color], 1, 0);
    const oval = (x, y, radiusX, radiusY, color) => flat(ovalShape(Math.max(1, Math.round(radiusX)), Math.max(1, Math.round(radiusY))), x,
      y, color);
    const flush = () => {
      const done = new Uint8Array(width * height);
      for (let n = stack.length - 1; n >= 0; n--) {
        const { dots, step, left, top, tones, soft, dim } = stack[n], count = tones.length, last = count - 1, spread = 16 / soft;
        for (let k = 0; k < dots.length; k += step) {
          const y = top + dots[k + 1];
          let x = left + dots[k];
          if (isWrapped) x = x < 0 ? x + width : x >= width ? x - width : x;
          if (y < 0 || y >= height || x < 0 || x >= width || done[y * width + x]) continue;
          done[y * width + x] = 1;
          if (!last) { put(x, y, tones[0]); continue; }
          const level = (dots[k + 2] + dim) * count - 0.25, band = level > 0 ? level | 0 : 0;
          put(x, y, tones[band >= last ? last : (level - band - 1 + soft) * spread > dither[(y & 3) * 4 + (x & 3)] ? band + 1 : band]);
        }
      }
    };
    return { puff, flat, oval, flush };
  };

  // Os pontos de uma folha pequena, para cada tamanho e direção (16 em volta), calculados uma vez só
  const leafShapes = new Map();
  const leafShape = (turn, length, width) => {
    const key = `${turn}/${length}/${width}`;
    if (!leafShapes.has(key)) {
      const angle = (turn / 16) * Math.PI * 2, dots = new Map();
      for (let s = 0; s <= length; s += 0.4) {
        const half = (width / 2) * Math.sin(Math.PI * Math.min(1, 0.12 + (s / length) * 0.88)) ** 0.8;
        for (let t = -half; t <= half; t += 0.4) {
          const x = Math.round(Math.cos(angle) * s - Math.sin(angle) * t), y = Math.round(Math.sin(angle) * s + Math.cos(angle) * t);
          dots.set(`${x},${y}`, [x, y]);
        }
      }
      leafShapes.set(key, Int8Array.from([...dots.values()].flat()));
    }
    return leafShapes.get(key);
  };
  const turnOf = (angle) => wrap(Math.round((angle / (Math.PI * 2)) * 16), 16);
  const paintLeaf = (brush, x, y, angle, length, width, color) => {
    const left = Math.round(x), top = Math.round(y), dots = leafShape(turnOf(angle), length, width);
    for (let n = 0; n < dots.length; n += 2) brush.put(left + dots[n], top + dots[n + 1], color);
  };

  // Folhagem de perto: folhas que se veem uma a uma, abertas para fora e caídas para baixo, em três demãos da sombra para a luz
  // ("pile": em vez de pintar na hora, põe num monte)
  const paintLeaves = (brush, x, y, radiusX, radiusY, [light, middle, dark], { length = 6, width = 3, shine = 0, thick = 0.085, droop = 0.5,
    pile = null } = {}) => {
    const leaves = Array.from({ length: Math.round(radiusX * radiusY * thick) + 5 }, () => {
      const angle = brush.random() * Math.PI * 2, reach = Math.sqrt(brush.random());
      const across = Math.cos(angle) * reach, down = Math.sin(angle) * reach;
      return { across, down, angle: Math.atan2(down + droop, across) + brush.jitter(1.1) };
    }).sort((a, b) => a.down - b.down);
    (pile ?? brush).oval(x, y, radiusX * 0.78, radiusY * 0.74, dark);
    for (const [color, least, shift] of [[dark, -9, 0], [middle, -0.3 - shine, 1], [light, 0.4 - shine, 2]]) {
      for (const { across, down, angle } of leaves) {
        if (across * 0.6 - down * 0.8 <= least) continue;
        const left = x + across * radiusX + shift * 0.6, top = y + down * radiusY - shift, long = length - (shift > 1 ? 1 : 0),
          wide = width - (shift ? 1 : 0);
        if (pile) pile.flat(leafShape(turnOf(angle), long, wide), left, top, color);
        else paintLeaf(brush, left, top, angle, long, wide, color);
      }
    }
  };

  // Lugares espalhados por igual dentro de um círculo de raio 1, do alto para baixo: [para o lado, para baixo]
  const scatter = (brush, count) => {
    const turn = brush.random() * 6;
    return Array.from({ length: count }, (_, i) => {
      const angle = turn + i * 2.39996, reach = Math.sqrt((i + 0.5) / count);
      return [Math.cos(angle) * reach + brush.jitter(0.12), Math.sin(angle) * reach + brush.jitter(0.12)];
    }).sort((a, b) => a[1] - b[1]);
  };

  // Copa de perto: cachos de folhas em escamas, do alto para baixo. Os de cima pegam sol; os de baixo ficam na sombra deles
  const paintLeafCrown = (brush, x, y, radiusX, radiusY, tones, { cluster = 15, length = 7, width = 4, fill = 2.2,
    inside = false } = {}) => {
    const keep = (at, reach, size) => (inside ? clamp(at, reach + length, size - reach - length) : at); // nenhuma folha cortada na beirada
    const clusters = scatter(brush, Math.ceil((radiusX * radiusY * fill) / (cluster * cluster)));
    const [first, second, third, last = third] = tones, sunny = [first, second, third], plain = [second, third, last],
      pile = createPile(brush);
    pile.oval(x, y + 1, radiusX * 0.7, radiusY * 0.62, last);
    for (const [across, down] of clusters) {
      const isSunny = down - across * 0.35 < -0.12 + brush.jitter(0.5);
      const wide = cluster * (0.8 + brush.random() * 0.5), tall = cluster * (0.42 + brush.random() * 0.2);
      paintLeaves(brush, keep(x + across * radiusX, wide, brush.width), keep(y + down * radiusY, tall, brush.height), wide, tall,
        isSunny ? sunny : plain, { length, width, droop: 0.7, shine: isSunny ? 0.1 : -0.15,
        thick: 0.13, pile });
    }
    pile.flush();
  };

  // Pontos de uma nervura que nasce subindo "rise" (radianos) para o lado "side" e vai caindo "droop" até a ponta
  const spine = (x, y, { side, rise, droop, length }, visit) => {
    for (let s = 0, px = x, py = y; s <= length; s += 0.5) {
      const tilt = rise - droop * (s / length), across = Math.cos(tilt) * side, up = Math.sin(tilt);
      visit(s / length, px, py, across, up);
      px += across * 0.5; py -= up * 0.5;
    }
  };

  // Folha comprida de helicônia ou bananeira: nervura clara, a metade de cima na luz e a de baixo na sombra. "torn" rasga as bordas
  const paintBlade = (brush, x, y, { width, torn = 0, stem = 0.12, ...pose }, [light, middle, dark], rib = light) => {
    const seed = brush.randomInt(99);
    spine(x, y, pose, (along, px, py, across, up) => {
      const t = (along - stem) / (1 - stem), half = t <= 0 ? 0 : (width / 2) * Math.sin(Math.PI * t ** 0.75) ** 0.75;
      for (let k = -half; k <= half; k += 0.5) { // de um lado ao outro da folha
        if (torn && Math.abs(k) > 1.2 && grain(Math.floor((along * pose.length) / 3) + seed, k > 0 ? 5 : 9) < torn) continue;
        const isUpper = k * pose.side < 0;
        brush.put(px + up * k, py + across * k, Math.abs(k) < 0.5 ? rib : isUpper ? light : Math.abs(k) > half - 1 ? dark : middle);
      }
      if (half < 0.5) brush.put(px, py, rib);
    });
  };

  // Folha de samambaia ou de palmeira: folíolos dos dois lados da nervura, que encurtam para a ponta e pendem com "hang"
  const paintFrond = (brush, x, y, { leaf = 7, step = 2, hang = 0.5, ...pose }, [light, middle, dark]) => {
    let next = 0;
    spine(x, y, pose, (along, px, py, across, up) => {
      const s = along * pose.length;
      if (s >= next && along > 0.08) {
        next = s + step;
        const reach = Math.max(1, leaf * Math.sin(Math.PI * Math.min(1, 0.22 + along * 0.8)) ** 0.8);
        for (const wing of [1, -1]) { // 1 pende para baixo, -1 fica por cima
          const dx = across * 0.6 + up * pose.side * wing * 0.8, dy = -up * 0.6 + Math.abs(across) * wing * 0.8 + hang * (wing > 0
            ? 0.3 : 0.6), size = Math.hypot(dx, dy) || 1;
          for (let k = 1; k <= reach; k++) brush.put(px + (dx / size) * k, py + (dy / size) * k + (k * k * hang) / 40,
            wing > 0 ? (k > reach * 0.6 ? dark : middle) : k > reach * 0.35 ? light : middle);
        }
      }
      brush.put(px, py, along < 0.5 ? dark : middle);
    });
  };

  // Touceira de samambaia: folhas em leque a partir de um ponto do chão
  const paintFern = (brush, x, y, size, tones, { count = 6, lean = 0 } = {}) => {
    for (let i = 0; i < count; i++) {
      const place = count > 1 ? i / (count - 1) : 0.5, side = place < 0.5 ? -1 : 1, open = Math.abs(place - 0.5) * 2;
      paintFrond(brush, x + (place - 0.5) * 3, y, { side, rise: 1.45 - open * 0.95 + lean * side + brush.jitter(0.2),
        droop: 1.1 + open * 0.7, length: size * (0.75 + 0.35 * brush.random()), leaf: Math.max(2, size * 0.24), step: 2, hang: 0.35 },
        side < 0 && open > 0.3 ? [tones[1], tones[1], tones[2]] : tones);
    }
  };

  // Palmeira fina de sub-bosque (palmito, açaí): estipe com anéis e folhas em arco
  const paintPalmTree = (brush, x, foot, tall, size, tones, [barkLight, barkDark], { lean = 0, count = 9, thick = 3 } = {}) => {
    const topX = x + lean, bend = (t) => x + lean * t * t;
    for (let k = 0; k < tall; k++) {
      const px = bend(k / tall), ring = k % 9 === 0;
      for (let i = 0; i < thick; i++) brush.put(px + i - thick / 2, foot - k, i === thick - 1 && !ring ? barkLight : barkDark);
    }
    for (let i = 0; i < count; i++) {
      const place = i / (count - 1), side = i % 2 ? 1 : -1, open = place;
      paintFrond(brush, topX, foot - tall, { side, rise: 1.35 - open * 1.35 + brush.jitter(0.15), droop: 1.5,
        length: size * (0.8 + brush.random() * 0.3), leaf: size * 0.3, step: 2, hang: 1 },
        side < 0 || open > 0.75 ? [tones[1], tones[1], tones[2]] : tones);
    }
  };

  // Casca de árvore: uma folha de 128 x 512 com as fendas entre as placas (escuras, com a quina clara ao lado) e manchas largas.
  // Serve a todos os troncos: cada um lê um pedaço diferente dela
  const BARK = { width: 128, height: 512 };
  const barkSheets = new Map();
  const barkSheet = (plate) => {
    if (!barkSheets.has(plate)) {
      const { width, height } = BARK, sheet = cloudySheet(width, height, 6, 11, plate), columns = Math.round(width / plate),
        wide = width / columns;
      for (let y = 0; y < height; y++) {
        const turn = (y / height) * Math.PI * 2, sway = 2.4 * Math.sin(turn * 4) + 1.2 * Math.sin(turn * 10 + 1);
        for (let i = 0; i < width; i++) {
          const at = wrap(i + sway, width), column = Math.floor(at / wide), inside = at - column * wide,
            isOpen = inside < 2.6 && grain(column * 7 + plate, Math.floor((y + column * 17) / 13)) > 0.22;
          sheet[y * width + i] = (sheet[y * width + i] - 0.5) * 0.22 + (isOpen ? (inside < 1.3 ? 0.42 : -0.13) : 0);
        }
      }
      barkSheets.set(plate, sheet);
    }
    return barkSheets.get(plate);
  };
  let moss = null;
  const mossSheet = () => {
    if (!moss) {
      const broad = cloudySheet(BARK.width, BARK.height, 13, 24, 3), fine = cloudySheet(BARK.width, BARK.height, 4, 6, 8);
      moss = broad.map((value, at) => value * 0.66 + fine[at] * 0.34);
    }
    return moss;
  };

  // Tronco: "center" e "half" dizem, para cada linha, o meio e a metade da largura. "moss" { tones, from } põe musgo, mais do
  // lado da sombra; "flutes" [quantas, fundura] faz dobras largas de alto a baixo, como as dos troncos muito velhos
  const paintTrunk = (brush, { top, foot, center, half, tones, seed = 1, plate = 8, deep = 1, moss: growth = null, edge = 0, lit = 0.42,
    base = 0, flutes = null, round = 0.72 }) => {
    const sheet = barkSheet(plate), patches = growth && mossSheet();
    for (let y = Math.floor(top); y <= foot; y++) {
      const middle = center(y), wide = half(y), left = Math.round(middle - wide), right = Math.round(middle + wide),
        line = ((y + seed * 37) & 511) * BARK.width;
      for (let x = left; x <= right; x++) {
        const u = (x - middle) / Math.max(1, wide), at = line + ((x - left + seed * 11) & 127);
        let color = ramp(x, y, (base + Math.abs(u - lit) * round + sheet[at] * deep + (flutes
          ? flutes[1] * Math.sin(u * Math.PI * flutes[0] + Math.sin(y / 47 + seed) * 0.7) : 0)) * tones.length, tones, 0.25);
        if (edge && (x === left || x === right)) color = edge;
        else if (growth) {
          const patch = patches[at] + (u < -0.25 ? 0.14 : u > 0.6 ? 0.03 : -0.1);
          if (patch > growth.from) color = growth.tones[patch > growth.from + 0.12 && u > -0.7 ? 0 : patch > growth.from + 0.04 ? 1 : 2]
            ?? color;
        }
        brush.put(x, y, color);
      }
    }
  };

  // Cipó de enfeite: pende entre dois pontos com uma barriga de "sag" px, ou cai solto quando as pontas têm o mesmo x
  const paintLiana = (brush, [fromX, fromY], [toX, toY], sag, [light, dark], { thick = 2, leaf = null, every = 9 } = {}) => {
    const steps = Math.ceil(Math.hypot(toX - fromX, toY - fromY) + Math.abs(sag) * 1.6), swing = brush.random() * 6;
    for (let k = 0; k <= steps; k++) {
      const t = k / steps, x = lerp(fromX, toX, t) + Math.sin(t * 7 + swing) * 1.6, y = lerp(fromY, toY, t) + sag * 4 * t * (1 - t);
      for (let i = 0; i < thick; i++) brush.put(x + i, y, i === thick - 1 && k % 7 ? light : dark);
      if (leaf && k % every === 4) paintLeaf(brush, x + ((k / every) & 1 ? thick : -1), y,
        ((k / every) & 1 ? 0.5 : Math.PI - 0.5) + brush.jitter(0.6), 5, 3, leaf[(k / every) & 1 ? 0 : 1]);
    }
  };

  // Clareia faixas inclinadas do que já está pintado: os raios de sol que furam a copa. "lighter" diz que tom vira qual
  const paintRays = (brush, rays, lighter, { slant = 0.55 } = {}) => {
    for (const [x, width, from, to] of rays) for (let y = from; y < to; y++) {
      const left = x - (y - from) * slant, fade = Math.min(1, (to - y) / 40), wide = width * (0.8 + (y - from) / 420);
      for (let i = 0; i < wide; i++) {
        const edge = Math.min(i, wide - i) / 5, color = lighter[brush.get(left + i, y)];
        if (color && Math.min(edge, fade) * 16 > BAYER[(y & 3) * 4 + (Math.round(left + i) & 3)]) brush.put(left + i, y, color);
      }
    }
  };

  // Bromélia presa num galho ou tronco: roseta de folhas duras com o miolo colorido
  const paintBromeliad = (brush, x, y, size, [light, middle, dark], [petal, core]) => {
    for (const [side, rise] of [[-1, 0.35], [1, 0.3], [-1, 0.75], [1, 0.8], [-1, 1.15], [1, 1.2]]) {
      paintBlade(brush, x, y, { side, rise, droop: 0.9, length: size * (1.15 - rise * 0.2), width: Math.max(2.4, size * 0.26), stem: 0 },
        side > 0 ? [light, middle, dark] : [middle, middle, dark], side > 0 ? light : middle);
    }
    for (const [i, j] of [[0, -3], [-1, -4], [1, -4], [0, -5], [0, -6]]) brush.put(x + i, y + j - size * 0.3, petal);
    brush.put(x, y - 4 - size * 0.3, core);
  };

  // --- Desenhos que esperam a vez ---------------------------------------------------------------------------
  // Quem só pergunta o tamanho de uma árvore não a faz nascer: ela é pintada quando alguém a olha ou quando chega a vez dela na fila, uma
  // por quadro. As grandes têm a vez antes de a fase abrir; as outras, desde a largada

  const waiting = new Set();
  class LatePicture {
    #paint;
    #picture = null;

    constructor(width, height, paint) {
      this.width = width;
      this.height = height;
      this.#paint = paint;
      waiting.add(this);
    }

    get picture() {
      if (!this.#picture) { waiting.delete(this); this.#picture = this.#paint(); }
      return this.#picture;
    }

    get pixels() { return this.picture.pixels; }
    get(x, y) { return this.picture.get(x, y); }
    mirrored() { return this.picture.mirrored(); }
  }
  const lazyDrawing = (width, height, paint) => Object.assign(() => new LatePicture(width, height, paint), { width, height });
  const paintWaiting = (least = 0) => {
    for (const late of waiting) if (late.width * late.height >= least) return Boolean(late.picture);
    return false;
  };

  return { lazyDrawing, paintWaiting, cloudy, scatter, createPile, paintLeaf, paintLeaves, paintLeafCrown, paintBlade, paintFrond,
    paintFern, paintPalmTree, paintTrunk, paintLiana, paintRays, paintBromeliad };
})();
