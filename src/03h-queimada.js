// --- Queimada -----------------------------------------------------------------------------------------
// A ameaça do jogo: uma frente de fogo de capim que vem da esquerda, com a fumaça armada por cima dela como uma onda
// prestes a cair. Uns 450 px atrás da frente o fogo já se apagou e sobra o chão queimado. O desenho depende só do instante
// ("time"), nunca do quadro anterior. Para mexer nele, comece pelos ajustes: FLAMES, WAVE e EMBERS.
//   drawFire      o fogo de perto. Vem depois do terreno: também queima a terra que ficou para trás e clareia o capim à
//                 frente. "edge" é a coluna da frente do fogo e "scroll", a coluna do mundo na borda esquerda da tela,
//                 para o capim queimado passar junto com o chão
//   drawFarFire   a mesma queimada vista ao longe, com o pé na linha "baseY"
// "C" é a tabela de cores.

// Fechado numa função porque são dezenas de ajustes e rascunhos que só o fogo usa
const { drawFire, drawFarFire } = (() => {
  // --- Ajustes ---
  // Fileiras de labaredas, de trás para a frente. Cada língua nasce atrás, corre para a frente e some na ponta do fogo.
  //   gap   distância entre línguas            low, high  altura mínima e máxima
  //   half  meia largura no pé                 back       quanto a fileira fica atrás da frente do fogo
  //   ramp  distância até a altura cheia       lean       quanto o vento deita a ponta (fração da altura)
  //   curl  aperto das curvas (rad por px)     climb      velocidade com que as curvas sobem (rad/s)
  //   flow  px/s para a direita                heat       px da borda até virar laranja, amarelo e miolo claro
  //   soft  largura do pontilhado entre tons   drops      solta gotas de chama pela ponta
  const FLAMES = deepFreeze([
    {
      gap: 28, low: 86, high: 146, half: 23, back: 30, ramp: 84, lean: 0.38, curl: 0.058, climb: 6.2, flow: 14,
      heat: [4.5, 11, 99], soft: 3, drops: true,
    },
    {
      gap: 18, low: 40, high: 82, half: 15, back: 12, ramp: 60, lean: 0.44, curl: 0.085, climb: 7.8, flow: 22,
      heat: [3, 7, 12], soft: 2,
    },
    {
      gap: 10, low: 12, high: 34, half: 9, back: 0, ramp: 30, lean: 0.5, curl: 0.14, climb: 10, flow: 32,
      heat: [1.4, 3.4, 5.6], soft: 1,
    },
  ]);
  const FAR_FLAMES = deepFreeze([
    {
      gap: 11, low: 9, high: 19, half: 6.5, back: 4, ramp: 26, lean: 0.4, curl: 0.3, climb: 7, flow: 5,
      heat: [1.4, 3.4, 99], soft: 1,
    },
    {
      gap: 6, low: 4, high: 9, half: 4, back: 0, ramp: 12, lean: 0.5, curl: 0.5, climb: 9, flow: 8,
      heat: [0.8, 1.8, 2.8], soft: 1,
    },
  ]);

  // O fogo arde inteiro até "depth" px atrás da frente e se apaga nos "fade" px seguintes
  const BURN = deepFreeze({ depth: 330, fade: 130 });
  const FAR_BURN = deepFreeze({ depth: 200, fade: 70 });

  // Onda de fumaça: os rolos sobem por trilhos. Os primeiros fazem a crista e se dobram para a frente; os de trás vão até
  // o topo da tela
  const WAVE = deepFreeze({
    crests: 4, crestGap: 32, crestSize: 27, // trilhos da crista: quantos, distância entre eles e raio dos rolos
    backs: 12, backGap: 30, backSize: 37, // trilhos de trás, idem
    heave: 7, // quanto a onda avança e recua ao "respirar", em px
    spin: 0.5, // giro dos rolos (rad/s)
    redraws: 8, // redesenhos por segundo de cada rolo
  });
  const FAR_WAVE = deepFreeze({ lanes: 17, gap: 16, size: 10 }); // tufos, distância entre eles e raio dos rolos

  const EMBERS = 40; // brasas no ar
  const SCORCH_EDGE = 26; // largura do pontilhado entre a terra queimada e a viva

  // --- Ferramentas ---
  const FULL_TURN = Math.PI * 2;

  // Sorteio fixo: o mesmo par (n, salt) dá sempre o mesmo número entre 0 e 1
  const hash = (n, salt) => {
    let bits = Math.imul(n ^ (salt * 0x9e3779b1), 0x85ebca6b);
    bits = Math.imul(bits ^ (bits >>> 13), 0xc2b2ae35);
    return ((bits ^ (bits >>> 16)) >>> 0) / 4294967296;
  };

  // Pontilhado: o limiar de cada pixel numa grade que se repete, de 2x2 (0 a 3) ou de 4x4 (0 a 15)
  const BAYER2 = [0, 2, 3, 1];
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const dither2 = (x, y) => BAYER2[(y & 1) * 2 + (x & 1)];
  const dither4 = (x, y) => BAYER4[(y & 3) * 4 + (x & 3)];

  // Rascunhos do tamanho da tela, criados uma vez e reaproveitados em todo quadro
  let heatLine = new Uint8Array(0); // calor das labaredas numa linha da tela
  let ground = new Int16Array(0); // linha do chão em cada coluna
  let foot = new Int16Array(0); // pé das labaredas: o chão com os degraus alisados
  let relief = new Float32Array(0); // o chão bem alisado, para a fumaça rasteira
  let flare = new Float32Array(0); // quanto o clarão do fogo sobe a mais na fumaça, em cada coluna
  let smoke = new Uint8Array(0); // tom da fumaça em cada pixel
  let coverFrom = new Int16Array(0), coverTo = new Int16Array(0); // trecho de cada linha já coberto de fumaça

  const prepareDrafts = ({ width, height }) => {
    if (ground.length !== width) {
      heatLine = new Uint8Array(width);
      ground = new Int16Array(width);
      foot = new Int16Array(width);
      relief = new Float32Array(width);
      flare = new Float32Array(width);
    }
    if (smoke.length !== width * height || coverFrom.length !== height) {
      smoke = new Uint8Array(width * height);
      coverFrom = new Int16Array(height);
      coverTo = new Int16Array(height);
    }
  };

  // Média móvel do chão: "radius" colunas para cada lado
  const softenGround = (target, radius) => {
    const width = ground.length;
    let sum = 0, count = 0;
    for (let x = -radius; x < width; x++) {
      if (x + radius < width) { sum += ground[x + radius]; count++; }
      if (x > radius) { sum -= ground[x - radius - 1]; count--; }
      if (x >= 0) target[x] = sum / count;
    }
  };

  // --- Labaredas ---
  // Contornos, do pé (0) à ponta (1), como fração da meia largura: a língua presa ao chão e a gota que se solta dela
  const outlineOf = (shape) => Float32Array.from({ length: 101 }, (_, i) => shape(i / 100));
  const TONGUE = outlineOf((v) => (1 - v) ** 1.35 * (1 + 1.25 * v));
  const DROP = outlineOf((v) => (v < 0.28 ? Math.sqrt(v / 0.28) : ((1 - v) / 0.72) ** 1.25));

  // Da distância até a borda da chama (em meios px) para o calor, em quartos de tom: 4 vermelho, 8 laranja, 12 amarelo,
  // 16 miolo. Os valores do meio saem pontilhados com os dois tons vizinhos
  const heatTable = ({ heat: [toFire, toLight, toCore], soft }) => Uint8Array.from({ length: 120 }, (_, i) => {
    const inside = i / 2;
    for (const [limit, level] of [[toCore, 16], [toLight, 12], [toFire, 8]]) {
      if (inside >= limit) return level;
      if (inside >= limit - soft) return level - 4 + Math.floor(((inside - limit + soft) / soft) * 4);
    }
    return 4;
  });
  const HEAT = new Map([...FLAMES, ...FAR_FLAMES].map((row) => [row, heatTable(row)]));

  // Gota de chama que brota da ponta da língua, sobe e se apaga
  const dropOf = ({ x, height, half, seed }, n, time) => {
    const life = (time * (0.9 + 0.5 * hash(n, 4)) + hash(n, 5)) % 1, girth = Math.min(1, life * 6) * (1 - life ** 1.8);
    return {
      x, seed, outline: DROP,
      lift: height * (0.68 + 0.58 * life), height: height * 0.34 * (1 - life * 0.8), half: half * 0.34 * girth,
    };
  };

  // As chamas de uma fileira neste instante: { x, lift (altura do pé), height, half, seed, outline }. "phase" desencontra as
  // rajadas de vento das fileiras
  const flamesOf = (row, phase, { time, edge, burn }) => {
    const flow = (time * row.flow) / row.gap, flames = [];
    const farthest = Math.min(burn.depth + burn.fade, edge - row.back + row.high * 0.6 + row.half); // até a borda da tela
    for (let n = Math.ceil(flow); (n - flow) * row.gap <= farthest; n++) {
      const behind = (n - flow) * row.gap, x = edge - row.back - behind;
      const grow = clamp(behind / row.ramp, 0, 1), seed = hash(n, 1) * FULL_TURN, size = hash(n, 2);
      const gust = (0.78 + 0.22 * Math.sin(x * 0.045 - time * 2.3 + phase)) * (0.9 + 0.1 * Math.sin(time * 3.7 + seed * 3));
      const left = 1 - smoothstep((behind - burn.depth) / burn.fade); // quanto resta para queimar
      const height = (row.low + (row.high - row.low) * size * size) * grow * (2 - grow) * gust * left;
      if (height < 3) continue;
      const half = row.half * (0.7 + 0.45 * size + 0.15 * hash(n, 3)) * (0.45 + 0.55 * grow);
      const tongue = { x, lift: 0, height, half, seed, outline: TONGUE };
      flames.push(tongue);
      if (row.drops) flames.push(dropOf(tongue, n, time));
    }
    return flames;
  };

  // Junta em "heatLine" o calor das chamas na altura "h", contada do pé, e devolve o trecho que elas ocupam
  const layHeat = (row, flames, h, time) => {
    const table = HEAT.get(row), width = heatLine.length;
    let first = width, last = -1;
    for (const { x, lift, height, half, seed, outline } of flames) {
      const v = (h - lift) / height, loose = lift > 0; // v vai de 0, no pé, a 1, na ponta; loose é a gota solta no ar
      if (v < 0 || v >= 1) continue;
      const ripple = loose ? 0 : 0.27 * v * Math.sin(h * row.curl * 1.8 - time * row.climb * 1.6 + seed);
      const reach = half * (outline[Math.trunc(v * 100)] + ripple);
      if (reach < 0.4) continue;
      const lean = row.lean * h * (loose ? 1 : v), swing = (0.05 + 0.09 * (loose ? 0.55 : v)) * h;
      const center = x + lean + swing * Math.sin(h * row.curl - time * row.climb + seed * 2);
      const from = Math.max(0, Math.ceil(center - reach)), to = Math.min(width - 1, Math.floor(center + reach));
      const warming = loose ? 3 : 2 - v * 0.7; // meios px da tabela por px da tela: a ponta e a gota têm menos corpo
      first = Math.min(first, from);
      last = Math.max(last, to);
      for (let column = from; column <= to; column++) {
        const level = table[Math.trunc((reach - Math.abs(column - center)) * warming)];
        if (level > heatLine[column]) heatLine[column] = level;
      }
    }
    return { first, last };
  };

  // Passa "heatLine" para a tela e a deixa limpa para a próxima linha
  const paintHeat = ({ width, pixels }, h, { first, last }, colors) => {
    for (let x = first; x <= last; x++) {
      const level = heatLine[x], y = foot[x] - h;
      heatLine[x] = 0;
      if (level && y >= 0 && y < ground[x]) pixels[y * width + x] = colors[(level + dither2(x, y)) >> 2];
    }
  };

  // Onde o chão cai de repente, a chama escorre pelo barranco
  const pourFlames = ({ width, pixels }, { edge, burn }) => {
    const first = Math.max(0, Math.ceil(edge - burn.depth)), last = Math.min(width, edge - 3);
    for (let x = first; x < last; x++) {
      for (let y = Math.max(1, foot[x] + 1); y < ground[x]; y++) pixels[y * width + x] = pixels[(y - 1) * width + x];
    }
  };

  const drawFlames = (frame, rows, scene) => {
    const { time, C } = scene, colors = [0, C.fireDark, C.fire, C.fireLight, C.fireCore];
    rows.forEach((row, phase) => {
      const flames = flamesOf(row, phase, scene);
      const tallest = flames.reduce((top, { lift, height }) => Math.max(top, lift + height), 0);
      for (let h = 0; h < tallest; h++) paintHeat(frame, h, layHeat(row, flames, h, time), colors);
    });
    pourFlames(frame, scene);
  };

  // --- Fumaça: os rolos ---
  // Cada rolo é pintado numa folha só dele poucas vezes por segundo, como nos jogos de 16 bits, e colado na tela em todo
  // quadro: o movimento continua liso e o custo cai a uma fração.
  const BELLY = 1, SHADE = 2, BODY = 3, LIT = 4, GAP = 5; // tons: barriga, sombra, base, luz e o escuro entre os rolos
  const LOBES = 7;
  const SUN = deepFreeze({ x: 0.62, y: -0.78 }); // para que lado fica a luz: alto e direita

  // "n" e "tick" dizem de que rolo e de que instante é o desenho; "spans", o que há em cada linha (ver measureSpans)
  const createPuff = () => ({
    n: -1, tick: -1, visible: false, size: 0, pixels: new Uint8Array(0), spans: new Int16Array(0),
  });

  // Folha quadrada e limpa, reaproveitada enquanto o rolo couber nela
  const clearPuff = (puff, size) => {
    if (puff.spans.length < size * 4) {
      puff.pixels = new Uint8Array(size * size);
      puff.spans = new Int16Array(size * 4);
    } else {
      puff.pixels.fill(0, 0, size * size);
    }
    puff.size = size;
  };

  // Meia largura de cada linha de um disco, calculada uma vez por raio
  const discs = [];
  const discOf = (r) => {
    discs[r] ??= Int16Array.from({ length: 2 * r + 1 }, (_, i) => Math.round(Math.sqrt((r + 0.4) ** 2 - (i - r) ** 2)));
    return discs[r];
  };

  // Pontilha em xadrez um trecho de linha, só por cima do que já foi pintado
  const speckle = ({ pixels, size }, row, from, to, tone) => {
    const start = row * size;
    for (let column = from + ((from + row) & 1); column <= to; column += 2) {
      if (pixels[start + column]) pixels[start + column] = tone;
    }
  };

  // Disco na folha do rolo; "soft" cerca o disco com um anel pontilhado
  const paintDisc = (puff, centerX, centerY, radius, tone, soft) => {
    const x = Math.round(centerX), y = Math.round(centerY), r = Math.round(radius);
    if (r < 1) return;
    const half = discOf(r);
    for (let i = 0; i <= 2 * r; i++) {
      const middle = (y - r + i) * puff.size + x, to = middle + half[i];
      for (let p = middle - half[i]; p <= to; p++) puff.pixels[p] = tone;
    }
    if (!soft) return;
    const outer = discOf(r + 1);
    for (let i = 0; i <= 2 * r + 2; i++) {
      const row = y - r - 1 + i, inner = half[i - 1] ?? -1;
      speckle(puff, row, x - outer[i], x - inner - 1, tone);
      speckle(puff, row, x + inner + 1, x + outer[i], tone);
    }
  };

  // Em cada linha da folha: onde o desenho começa e termina, e o trecho cheio em volta do meio
  const measureSpans = ({ pixels, size, spans }, middle) => {
    for (let row = 0; row < size; row++) {
      const start = row * size, center = start + middle;
      let first = start, last = start + size - 1, solidFrom = center, solidTo = center - 1;
      while (first <= last && !pixels[first]) first++;
      while (last > first && !pixels[last]) last--;
      if (pixels[center]) {
        solidTo = center;
        while (pixels[solidFrom - 1]) solidFrom--;
        while (pixels[solidTo + 1]) solidTo++;
      }
      spans[row * 4] = first - start;
      spans[row * 4 + 1] = last - start;
      spans[row * 4 + 2] = solidFrom - start;
      spans[row * 4 + 3] = solidTo - start;
    }
  };

  // Lóbulos que giram em volta do miolo; "facing" diz quanto cada um está virado para a luz (-1 a 1)
  const lobesOf = ({ r, spin, seed }) => Array.from({ length: LOBES }, (_, i) => {
    const angle = spin + ((i + 0.5 * hash(seed + i, 51)) * FULL_TURN) / LOBES, x = Math.cos(angle), y = Math.sin(angle);
    return { x: x * r * 0.68, y: y * r * 0.68, r: r * (0.32 + 0.22 * hash(seed + i, 52)), facing: x * SUN.x + y * SUN.y };
  });

  // Pinta um rolo de raio "r" em 4 demãos: barriga, sombra, base e luz. Nas duas claras cada lóbulo encolhe para o lado da
  // luz, e os que já estão desse lado encolhem menos. "rim" é a grossura da barriga e "light", a força da luz
  const paintPuff = (puff, look) => {
    const { r, seed, rim, light } = look, middle = Math.ceil(r * 1.24 + rim) + 2;
    const lobes = lobesOf(look), core = { x: 0, y: 0, r: r * 0.74, facing: 0 }, all = [...lobes, core];
    clearPuff(puff, 2 * middle + 1);

    // "part" é a fração do lóbulo que o tom cobre, encostada no lado da luz; "away" empurra o disco para o lado contrário
    const dab = (lobe, tone, part, { dx = 0, dy = 0, away = 0 } = {}) => {
      const radius = lobe.r * part, slack = lobe.r * (1 - part) - away;
      if (radius < 2.5) return;
      const x = middle + lobe.x + dx + slack * SUN.x, y = middle + lobe.y + dy + slack * SUN.y;
      paintDisc(puff, x, y, radius - (tone > SHADE ? 1 : 0), tone, tone === BODY);
    };
    const cover = (lobe) => (lobe === core ? 0.92 : 0.78 + 0.06 * light + 0.18 * lobe.facing);

    for (const lobe of all) if (lobe.y > -0.2 * r) dab(lobe, BELLY, 1, { dx: -rim * 0.3, dy: rim });
    for (const lobe of all) dab(lobe, SHADE, 1);
    for (const lobe of all) dab(lobe, BODY, cover(lobe));

    // a luz é coberta de novo pela base, um pouco para o lado: sobra uma faixa, que engrossa aos poucos, sem piscar
    const sunny = light > 0 ? lobes.filter(({ facing }) => facing > 0) : [];
    for (const lobe of sunny) dab(lobe, LIT, cover(lobe));
    for (const lobe of sunny) dab(lobe, BODY, cover(lobe), { away: r * 0.5 * light * smoothstep(lobe.facing / 0.7) });

    lobes.forEach((lobe, i) => { // perto do fogo, os lóbulos de baixo têm a própria barriga acesa
      const ablaze = smoothstep((0.4 - light) / 0.3) * smoothstep(lobe.y / (0.35 * r)), part = 0.5 + 0.34 * ablaze;
      if (ablaze < 0.05 || hash(seed + i, 53) < 0.25) return;
      dab(lobe, BELLY, part, { dy: rim * 0.4 * ablaze });
      dab(lobe, BODY, part + 1 / lobe.r, { dy: -rim * 0.35 * ablaze });
    });
    measureSpans(puff, middle);
  };

  // Copia um trecho de linha do rolo para o rascunho, só onde ainda não há fumaça
  const fillGaps = (pixels, source, target, from, to) => {
    for (let i = from; i <= to; i++) if (!smoke[target + i]) smoke[target + i] = pixels[source + i];
  };

  // Soma um trecho cheio ao que a linha já tem coberto, se os dois se encostam
  const growCover = (line, from, to) => {
    if (to < from) return;
    const empty = coverTo[line] < coverFrom[line];
    if (!empty && (from > coverTo[line] + 1 || to < coverFrom[line] - 1)) return;
    coverFrom[line] = empty ? from : Math.min(coverFrom[line], from);
    coverTo[line] = empty ? to : Math.max(coverTo[line], to);
  };

  // Cola um rolo no rascunho. A colagem vai da frente para trás: só entra o que ainda está vazio, e o trecho que a linha já
  // tem coberto é pulado de uma vez
  const stampPuff = ({ pixels, size, spans }, x, y, { width, bottom }) => {
    const left = Math.round(x) - (size >> 1), top = Math.round(y) - (size >> 1), last = Math.min(size, bottom + 1 - top);
    for (let row = Math.max(0, -top); row < last; row++) {
      const line = top + row, source = row * size - left, target = line * width;
      const from = Math.max(0, left + spans[row * 4]), to = Math.min(width - 1, left + spans[row * 4 + 1]);
      if (from >= coverFrom[line] && to <= coverTo[line]) continue;
      fillGaps(pixels, source, target, from, Math.min(to, coverFrom[line] - 1));
      fillGaps(pixels, source, target, Math.max(from, coverTo[line] + 1), to);
      growCover(line, Math.max(0, left + spans[row * 4 + 2]), Math.min(width - 1, left + spans[row * 4 + 3]));
    }
  };

  // --- Fumaça: a onda ---
  // Ponto da curva de Bézier em "s" (0 a 1); "axis" é 0 para x e 1 para a altura
  const along = ([a, b, c, d], axis, s) => {
    const u = 1 - s;
    return u * u * u * a[axis] + 3 * u * u * s * b[axis] + 3 * u * s * s * c[axis] + s * s * s * d[axis];
  };

  // Trilho por onde os rolos sobem: curva com 4 pontos [px à direita da frente do fogo, altura]. "count" rolos por vez,
  // "speed" rolos por segundo; "ease" > 1 amontoa os rolos no fim; a partir de "fade" (0 a 1) eles encolhem até sumir;
  // "stray" é o quanto se desviam, em px
  const createLane = (id, path, options) => ({
    id, path, ease: 1, fade: 1, light: 1, ...options, puffs: Array.from({ length: options.count }, createPuff),
  });
  const flowOf = ({ id, speed }, time) => time * speed + id * 0.37; // quantos rolos já saíram deste trilho
  const ageOf = (lane, n, time) => clamp(1 - (n - flowOf(lane, time)) / lane.count, 0, 1); // de 0, ao nascer, a 1

  // Onde está o rolo "n": px à direita da frente do fogo e altura
  const placeOf = (lane, n, time) => {
    const s = 1 - (1 - ageOf(lane, n, time)) ** lane.ease;
    return {
      x: along(lane.path, 0, s) + (hash(n, lane.id + 40) - 0.5) * lane.stray,
      h: along(lane.path, 1, s) + (hash(n, lane.id + 20) - 0.5) * lane.stray,
    };
  };

  // A folha do rolo "n", repintada quando chega a hora dele: os rolos se revezam para o custo não cair todo num quadro só
  const puffOf = (lane, n, time, scale) => {
    const { id, count, size, fade, light } = lane, puff = lane.puffs[wrap(n, count)];
    const offset = hash(n, id + 100), tick = Math.floor(time * WAVE.redraws + offset);
    if (puff.n === n && puff.tick === tick) return puff;
    const then = (tick - offset) / WAVE.redraws, age = ageOf(lane, n, then), high = placeOf(lane, n, then).h / scale;
    const growth = 0.62 + 0.38 * smoothstep(age / 0.4), variety = 0.78 + 0.46 * hash(n, id + 60);
    const r = size * growth * variety * (1 - smoothstep((age - fade) / (1.001 - fade)));
    Object.assign(puff, { n, tick, visible: r >= 2 });
    if (puff.visible) {
      paintPuff(puff, {
        r, seed: n * 11 + id * 977, spin: then * WAVE.spin + hash(n, id + 80) * FULL_TURN,
        rim: clamp(3.4 - (high - 60) / 90, 1, 3.4) * Math.max(0.4, scale), light: light * smoothstep((high - 80) / 90),
      });
    }
    return puff;
  };

  // Corpo escuro atrás dos rolos, para o céu não aparecer entre eles: de "tail" até "lead" em cada altura, em px à direita
  // da frente do fogo. Os "leaders" primeiros trilhos desenham a frente dele e o último, as costas
  const bodyOf = (lanes, { leaders, top, crest }) => {
    const NONE = -9999, lead = new Int16Array(top).fill(NONE), tail = new Int16Array(top).fill(NONE);
    const backPath = lanes.at(-1).path, [startX, startH] = backPath[0];
    for (let s = 0; s < 1; s += 0.001) {
      for (const { path } of lanes.slice(0, leaders)) {
        const h = along(path, 1, s), row = Math.floor(h), rising = along(path, 1, s + 0.001) > h;
        if (row < top && rising) lead[row] = Math.max(lead[row], along(path, 0, s) + (h > crest * 0.35 ? 5 : 8));
      }
      const row = Math.floor(along(backPath, 1, s));
      if (row < top) tail[row] = along(backPath, 0, s) + 6;
    }
    for (let h = 0; h < top; h++) { // tapa os buracos entre um ponto e outro das curvas
      if (lead[h] === NONE) lead[h] = h ? lead[h - 1] : lanes[0].path[0][0] - 3;
      if (h < startH) tail[h] = startX + (startH - h) * 1.6; // no fim da queimada a fumaça se desprega do chão
      else if (tail[h] === NONE) tail[h] = tail[h - 1];
    }
    return { lead, tail };
  };

  const createNearWave = (height) => {
    const { crests, crestGap, crestSize, backs, backGap, backSize } = WAVE;
    const sky = height * 0.7, crest = clamp(sky * 0.88, 150, 310), reach = clamp(sky * 0.54, 90, 135);
    const front = Array.from({ length: crests }, (_, i) => {
      const x = -70 - i * crestGap;
      const path = [ // pé, subida, dobra e ponta da crista
        [x, 20], [x - 4, crest * 0.85],
        [reach * (0.5 - 0.22 * i), crest * (1.28 + 0.13 * i)], [reach * (1 - 0.03 * i * i), crest * (0.62 + 0.19 * i)],
      ];
      return createLane(i, path, {
        count: 15, speed: 1.6, size: crestSize, stray: 12, ease: 1.6, fade: 0.68, light: i < 2 ? 1 : 0.85,
      });
    });
    const back = Array.from({ length: backs }, (_, i) => {
      const x = -70 - crests * crestGap - i * backGap, count = Math.round((sky * 1.35 + 160) / 48);
      const path = [ // pé, subida, meio do céu e acima da tela
        [x, 20 + Math.max(0, i - 5) * 14], [x - 6, sky * 0.35 + i * 4], [-40 - i * 36, sky * 0.6], [80 - i * 36, sky * 1.35],
      ];
      return createLane(crests + i, path, { count, speed: 0.8, size: backSize, stray: 26, light: 0.7 });
    });
    const lanes = [...front, ...back], body = bodyOf(lanes, { leaders: crests + 1, top: Math.ceil(sky * 1.35), crest });
    return { height, lanes, crest, scale: 1, body };
  };

  let nearWave = { height: 0 };
  const nearWaveFor = (height) => { // refeita só quando a altura da tela muda
    if (nearWave.height !== height) nearWave = createNearWave(height);
    return nearWave;
  };

  // Ao longe cada trilho é um tufo separado, de altura própria, e tudo é mais claro
  const farWave = {
    crest: 40, scale: 0.35, pale: true,
    lanes: Array.from({ length: FAR_WAVE.lanes }, (_, i) => {
      const x = -8 - i * FAR_WAVE.gap, tall = 26 + 26 * hash(i, 61);
      const path = [[x, 3], [x - 1, tall * 0.5], [x + 8, tall], [x + 10 + tall, tall * 1.06]];
      return createLane(i, path, { count: 6, speed: 0.6, size: FAR_WAVE.size, stray: 4, fade: 0.35 });
    }),
  };

  // A onda respira: vai e volta, mais no alto do que no pé
  const swayAt = (h, time, { crest, scale }) => WAVE.heave * scale * Math.sin(time * 1.1) * (h / crest) ** 1.5;

  // Cola no rascunho os rolos que aparecem na tela, da crista para trás e do mais novo para o mais velho
  const layPuffs = (area, { time, edge, level }, wave) => {
    const { width } = area;
    for (const lane of wave.lanes) {
      const { count, size, path } = lane, flow = flowOf(lane, time), reach = size * 1.5;
      if (edge + path[3][0] + size * 2 < 0) continue;
      for (let n = Math.ceil(flow + count) - 1; n >= flow; n--) {
        const place = placeOf(lane, n, time), x = edge + place.x + swayAt(place.h, time, wave);
        // rente ao chão a fumaça acompanha o relevo; no alto, só a altura média dele
        const dip = (relief[clamp(Math.round(x), 0, width - 1)] - level) * (1 - smoothstep(place.h / (130 * wave.scale)));
        const y = level - place.h + dip;
        if (x + reach < 0 || x - reach > width || y + reach < 0) continue;
        const puff = puffOf(lane, n, time, wave.scale);
        if (puff.visible) stampPuff(puff, x, y, area);
      }
    }
  };

  // Escurece o que sobrou entre os rolos
  const layBody = ({ width, bottom }, { time, edge, level }, wave) => {
    const { lead, tail } = wave.body;
    for (let y = 0; y <= bottom; y++) {
      const h = clamp(Math.floor(level - y), 0, lead.length - 1), shift = edge + swayAt(h, time, wave), start = y * width;
      const from = Math.max(0, Math.round(shift + tail[h])), to = Math.min(width, Math.round(shift + lead[h]));
      for (let x = from; x < to; x++) {
        if (x >= coverFrom[y] && x <= coverTo[y]) x = coverTo[y]; // pula o trecho já coberto
        else if (!smoke[start + x]) smoke[start + x] = GAP;
      }
    }
  };

  // O clarão dança com as rajadas, acompanha o relevo e some onde o fogo já passou
  const measureFlare = ({ first, last }, { time, edge, level, burn }, { scale }) => {
    for (let x = first; x < last; x++) {
      const dance = 14 * Math.sin(x * 0.045 - time * 2.3) + 5 * Math.sin(x * 0.13 + time * 3.1);
      flare[x] = dance - (relief[x] - level) / scale - 120 * smoothstep((edge - x - burn.depth + 60) / burn.fade);
    }
  };

  // Do rascunho para a tela: junto do fogo cada tom desce um degrau e a barriga fica em brasa; no alto, ela se apaga
  const developSmoke = ({ width, pixels }, { level, C }, { scale, pale }, { first, last, bottom }) => {
    const shade = pale ? C.smoke : C.smokeDark, body = pale ? C.smokeLight : C.smoke;
    const cold = [0, shade, shade, body, C.smokeLight, shade];
    const warm = [0, C.smokeGlow, shade, body, C.smokeLight, shade];
    const hot = [0, C.fireDark, C.smokeGlow, C.smokeDark, C.smoke, C.smokeDark];
    let brightest = -Infinity, hilltop = Infinity;
    for (let x = first; x < last; x++) {
      brightest = Math.max(brightest, flare[x]);
      hilltop = Math.min(hilltop, ground[x]);
    }
    for (let y = 0; y <= bottom; y++) {
      const h = (level - y) / scale, heat = 17.6 - (h - 45) * 0.23, glow = 30 - (h - 50) * 0.094; // os dois caem com a altura
      const calm = heat + brightest * 0.23 < 0.5, low = y >= hilltop; // calm: longe do fogo, só a barriga muda de cor
      for (let x = first; x < last; x++) {
        const i = y * width + x, tone = smoke[i];
        if (!tone || (low && y >= ground[x])) continue;
        if (calm && tone !== BELLY) { pixels[i] = cold[tone]; continue; }
        const limit = dither4(x, y) + 0.5;
        pixels[i] = (heat + flare[x] * 0.23 > limit ? hot : glow + flare[x] * 0.1 > limit ? warm : cold)[tone];
      }
    }
  };

  const drawSmoke = (frame, scene, wave) => {
    const { width, height } = frame, { edge } = scene, tailEnd = wave.lanes.at(-1).path[0][0] - 60;
    const first = Math.max(0, Math.floor(edge + tailEnd)), last = Math.min(width, Math.ceil(edge + 190));
    if (last <= first) return;
    let bottom = 0; // última linha em que pode haver fumaça
    for (let x = first; x < last; x++) bottom = Math.max(bottom, Math.min(ground[x], height) - 1);
    const area = { width, first, last, bottom };
    smoke.fill(0, 0, (bottom + 1) * width);
    coverFrom.fill(1); // de 1 a 0: nada coberto
    coverTo.fill(0);
    layPuffs(area, scene, wave);
    if (wave.body) layBody(area, scene, wave);
    measureFlare(area, scene, wave);
    developSmoke(frame, scene, wave, area);
  };

  // --- Chão queimado, clarão e brasas ---
  // O que cada cor da terra vira depois do fogo
  const SCORCHED = deepFreeze({
    grassLight: 'charLight', grass: 'char', grassDark: 'charDark', soilLight: 'charLight', soil: 'charDark', soilDark: 'soilDeep',
    bloom: 'char', bloomCore: 'ember', white: 'charLight', rockLight: 'rockDark',
  });

  // Terra queimada atrás da frente do fogo; a passagem para a terra viva é pontilhada e mais adiantada na superfície
  const drawScorch = ({ width, height, pixels }, { edge, C }) => {
    const burnt = Uint8Array.from({ length: 256 }, (_, color) => color), last = Math.min(width, edge + SCORCH_EDGE);
    for (const [from, to] of Object.entries(SCORCHED)) burnt[C[from]] = C[to];
    for (let x = 0; x < last; x++) {
      let near = ((edge + SCORCH_EDGE - x) / (SCORCH_EDGE + 8)) * 16;
      for (let i = ground[x] * width + x, y = ground[x]; y < height; y++, i += width) {
        if (near > dither4(x, y) + 0.5) pixels[i] = burnt[pixels[i]];
        near -= 0.05;
      }
    }
  };

  // Clarão no capim à frente do fogo
  const drawGroundLight = ({ width, height, pixels }, { edge, C }) => {
    const reach = 56, first = Math.max(0, Math.round(edge) - 2), last = Math.min(width, edge + reach);
    for (let x = first; x < last; x++) {
      const near = 1 - (x - edge) / reach;
      for (let k = -1; k < 5; k++) {
        const y = ground[x] + k;
        if (y < 0 || y >= height || near * 13 - Math.abs(k) * 2.2 <= dither4(x, y)) continue;
        pixels[y * width + x] = k < 1 ? C.fireLight : k < 3 ? C.ember : C.fire;
      }
    }
  };

  // Crosta de carvão com faíscas, que rareiam para trás
  const drawChar = (frame, { edge, scroll, C }) => {
    const last = Math.min(frame.width, edge);
    for (let x = 0; x < last; x++) {
      const worldX = x + scroll, behind = edge - x, sparkColor = hash(worldX >> 2, 8) > 0.5 ? C.ember : C.fireDark;
      const thickness = Math.min(3 + Math.floor(hash(worldX >> 1, 7) * 4), Math.ceil(behind / 3));
      for (let k = 0; k < thickness; k++) {
        const spark = k > 0 && hash(worldX * 3 + k, 9) > 0.9 + behind * 0.00015;
        const inside = k > 0 && k < thickness - 1;
        frame.set(x, ground[x] + k, spark ? sparkColor : inside ? C.charDark : C.char);
      }
    }
  };

  // Hastes de capim em brasa, pretas contra o fogo: até uma a cada 5 px; para trás só restam tocos
  const drawStalks = (frame, { edge, scroll, C }) => {
    const last = Math.min(edge, frame.width);
    for (let cell = Math.floor((scroll - 5) / 5); cell * 5 - scroll < last; cell++) {
      const x = Math.floor(cell * 5 + hash(cell, 12) * 5 - scroll), behind = edge - x;
      if (hash(cell, 11) > 0.7 || x < 0 || x >= frame.width || behind < 2) continue;
      const tall = (5 + 12 * hash(cell, 13)) * Math.min(1, behind / 16) * clamp(1.4 - behind / 120, 0.25, 1);
      const lean = hash(cell, 14) * 0.7 - 0.1;
      for (let k = 0; k < tall; k++) {
        const glowing = k > tall - 2 && behind < 400;
        frame.set(Math.round(x + (lean * k * k) / tall), ground[x] - 1 - k, glowing ? C.ember : C.charDark);
      }
    }
  };

  // Brasas que o vento carrega para a direita, com um risco atrás das maiores
  const drawEmbers = (frame, { time, edge, level, C }) => {
    const cooling = [C.fireCore, C.fireLight, C.ember, C.fire, C.fireDark];
    for (let i = 0; i < EMBERS; i++) {
      const life = 1.2 + hash(i, 31) * 1.4, turn = time / life + hash(i, 32), cycle = Math.floor(turn), age = turn - cycle;
      const seed = i * 131 + cycle * 17; // a cada volta a brasa renasce noutro lugar
      const speed = (i % 3 ? 110 : 200) * (0.6 + 0.6 * hash(seed, 34)), climb = 60 * (0.4 + hash(seed, 36));
      const startX = edge - 110 * hash(seed, 33), startY = level - 16 - 90 * hash(seed, 35);
      const big = hash(seed, 37) > 0.6 && age < 0.6, trail = big ? 4 : age < 0.7 ? 2 : 0, tone = Math.floor(age * 4);
      for (let step = trail; step >= 0; step--) {
        const t = Math.max(0, age * life - step / speed);
        const x = Math.round(startX + speed * t + 5 * Math.sin(t * 5 + i));
        const y = Math.round(startY - climb * t + 17 * t * t + 5 * Math.sin(t * 6 + i * 2));
        if (x < 0 || x >= frame.width || y >= ground[x]) continue;
        frame.set(x, y, cooling[Math.min(4, tone + step)]);
        if (big && step < 2) frame.set(x, y + 1, cooling[Math.min(4, tone + step + 1)]);
      }
    }
  };

  // --- O fogo de perto e o de longe ---
  const drawFire = (frame, { time, edge, groundAt, C, scroll = 0 }) => {
    const { width, height } = frame;
    prepareDrafts(frame);
    for (let x = 0; x < width; x++) ground[x] = clamp(Math.round(groundAt(x)), 0, height);
    softenGround(foot, 9);
    softenGround(relief, 60);
    // altura média do terreno numa janela larga: a onda inteira sobe e desce devagar com os morros
    const span = Math.min(320, width), left = clamp(Math.round(edge) - 160, 0, width - span);
    const level = ground.subarray(left, left + span).reduce((sum, y) => sum + y, 0) / span;
    const scene = { time, edge, level, scroll: Math.floor(scroll), burn: BURN, C };
    drawSmoke(frame, scene, nearWaveFor(height));
    drawScorch(frame, scene);
    drawGroundLight(frame, scene);
    drawFlames(frame, FLAMES, scene);
    drawChar(frame, scene);
    drawStalks(frame, scene);
    drawEmbers(frame, scene);
  };

  const drawFarFire = (frame, { time, edge, baseY, C }) => {
    prepareDrafts(frame);
    ground.fill(baseY + 1);
    foot.fill(baseY);
    relief.fill(baseY);
    const scene = { time, edge, level: baseY, burn: FAR_BURN, C };
    drawSmoke(frame, scene, farWave);
    drawFlames(frame, FAR_FLAMES, scene);
  };

  return { drawFire, drawFarFire };
})();

