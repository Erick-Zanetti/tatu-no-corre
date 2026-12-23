/* =====================================================================================================
   BIOMA DE DUNAS E FERVEDOUROS, terceira parte: água que jorra, areia que anda, o redemoinho de fogo e a ficha do bioma
   ===================================================================================================== */

const BIOMA_DUNAS = (() => {
  const { abs, ceil, cos, floor, max, min, round, sin, sqrt } = Math; // nos laços que rodam por pixel, um nome local é bem mais rápido

  const { tones, layers, sand, soil, stone, wall, edges, edgesOf, relight, noiseOn } = DUNAS_PAISAGEM;
  const { ROCKS, trims, obstacles, shelter, ledges } = DUNAS_MORADORES;

  // --- Fervedouro ------------------------------------------------------------------------------------------------

  // Textura da água que sobe, que se repete nos dois sentidos: 0 espuma, 1 brilho, 2 água clara, 3 água. Os lados são potências de dois
  const JET = deepFreeze({ width: 64, height: 128 });
  let jetTile = null;
  const paintJetTile = () => {
    const strands = noiseOn(JET.width, 21, 71), foam = noiseOn(JET.width, 16, 73);
    // o fim casa com o começo
    const blend = (noise, u, v, cells) => lerp(noise(u, v * cells), noise(u, (v - 1) * cells + 40), smoothstep((v - 0.8) / 0.2));
    return Uint8Array.from({ length: JET.width * JET.height }, (_, i) => {
      const u = i % JET.width, v = floor(i / JET.width) / JET.height, flow = blend(strands, u, v, 4) * 0.6 + blend(foam, u, v, 12) * 0.5;
      return flow > 0.72 ? 0 : flow > 0.6 ? 1 : flow > 0.42 ? 2 : 3;
    });
  };
  // começa em -2: a coroa clareia dois tons
  const WATER = [COLOR.white, COLOR.white, COLOR.white, COLOR.poolShine, COLOR.poolLight, COLOR.poolMid, COLOR.poolDark];

  // Jato: coluna de água com a areia branca fervendo no pé e uma coroa que se desmancha em gotas. Antes de subir, a água incha
  const drawJet = (frame, item, { lens, time, dark }) => {
    const { width, tall, blowing, every, moment = 0, blows } = item, { pixels, shade } = frame, middle = lens.column(item.x + width / 2);
    const base = lens.row(item.height), isSteady = blows >= every;
    const toNext = every - moment, swelling = !blowing && toNext < 0.7 ? 1 - toNext / 0.7 : 0;
    const grown = isSteady ? 1 : min(1, moment * 5) * clamp((blows - moment) * 4, 0.25, 1);
    const high = blowing ? tall * grown + sin(time * 9 + item.x) * 3 : 5 + swelling * 15, top = round(base - high);
    const rise = floor(time * (blowing ? 250 : 60));
    const shadeAt = (row) => frame.shade[clamp(row, 0, frame.height - 1) * frame.width + clamp(middle, 0, frame.width - 1)];
    const isGloomy = (row) => row > -90 && row < frame.height + 90 && shadeAt(row) & DARK_BITS;
    if (dark && blowing) for (let up = 10; up < high + 30; up += 60) if (isGloomy(base - up)) shine(frame, middle, base - up, width + 46);
    jetTile ??= paintJetTile();
    for (let row = max(0, top); row < min(frame.height, base); row++) {
      const up = (base - row) / high, half = (width / 2) * (blowing ? 0.72 + up * 0.28 : sqrt(1 - up * up) * (0.7 + swelling * 0.3));
      const sway = blowing ? round(sin(row * 0.045 + time * 4) * 1.6 * up) : 0;
      const left = max(0, ceil(middle - half + sway)), right = min(frame.width - 1, floor(middle + half + sway)), line = row * frame.width;
      const bright = row < top + 5 ? 0 : 2;
      for (let x = left; x <= right; x++) {
        const aside = x - middle, away = abs(aside - sway) / half;
        const tone = jetTile[((row + rise + (aside >> 3) * 17) & 127) * 64 + (aside & 63)];
        if (away > 0.84 && tone > 1 && blowing && (row + x) % 3) continue; // a beirada é rala
        pixels[line + x] = WATER[tone + bright + (away > 0.72 ? 1 : 0)];
        if (dark) shade[line + x] &= TINT_BITS; // a água traz a luz lá de cima
      }
    }
    // coroa: gomos de espuma que incham e somem, e gotas que caem para os lados
    if (blowing) {
      for (let i = 0; i < 7; i++) {
        const beat = wrap(time * 2.6 + i * 0.37, 1), x = middle + (i / 6 - 0.5) * width * 1.15;
        const radius = 3 + (width / 11) * sin(beat * Math.PI), y = top + 3 - beat * 5;
        for (let j = -ceil(radius); j <= radius; j++) for (let k = -ceil(radius); k <= radius; k++) if (j * j + k * k <= radius * radius) {
          frame.set(round(x + k), round(y + j), j > radius * 0.35 ? COLOR.poolLight : k > -radius * 0.3 ? COLOR.white : COLOR.poolShine);
        }
      }
      for (let i = 0; i < width / 3; i++) {
        const own = grain(i, 5), age = wrap(time * (0.9 + own * 0.5) + own * 7, 1), side = i % 2 ? 1 : -1;
        const x = middle + side * (width * 0.4 + age * (12 + own * 22)), y = top - sin(age * 3) * (9 + own * 12) + age * age * 74;
        frame.set(round(x), round(y), COLOR.poolShine); frame.set(round(x), round(y) - 1, age < 0.6 ? COLOR.white : COLOR.poolLight);
      }
    }
    // areia branca que ferve em volta do olho d'água
    for (let i = 0; i < 26; i++) {
      const own = grain(i, 23), age = wrap(time * (0.7 + own * 0.6) + own * 5, 1);
      const x = middle + (own - 0.5) * width * 2.1 * (0.5 + age * 0.6);
      const y = base + 7 - sin(age * Math.PI) * (blowing ? 12 : 4 + swelling * 9);
      frame.set(round(x), round(y), i % 3 ? COLOR.white : COLOR.poolShine);
    }
  };

  // Olho d'água sem bacia, na beirada da mesa: uma poça rasa em volta do pé do jato
  const drawPuddle = (frame, item, stage) => {
    const { lens, time } = stage, half = item.width / 2 + 12, middle = lens.column(item.x + item.width / 2), base = lens.row(item.height);
    for (let i = -half; i <= half; i++) for (let k = 0, deep = 5 * sqrt(1 - (i / half) ** 2); k < deep; k++) {
      const crest = sin(i * 0.5 + time * 6) > 0.2 ? COLOR.poolShine : COLOR.poolLight;
      frame.set(round(middle + i), base + k, k === 0 ? crest : k > deep - 1.6 ? COLOR.poolDark : COLOR.poolMid);
    }
    drawJet(frame, item, stage);
  };

  // --- Areia que anda ----------------------------------------------------------------------------------------------

  // Fio de areia: escorre do teto em grãos que nunca param, e o monte embaixo solta uma poeira fina
  const drawStream = (frame, { x, width, tall, height, flow }, { lens, time }) => {
    const left = lens.column(x), base = lens.row(height), top = lens.row(height + tall), pile = 4 + width * 0.35;
    for (let i = 0; i < width; i++) {
      const edge = width < 4 ? 1 : min(1, (min(i, width - 1 - i) + 1) / 4), own = grain(i + x, 17), speed = 210 + own * 120;
      const sway = round(sin(i * 0.7) * 0.8);
      for (let row = max(0, top); row < min(frame.height, base); row++) {
        const ribbon = sin((row - time * speed) * (0.05 + own * 0.05) + i * 2.4) * 0.3 + own * 0.35 + 0.35, share = flow * edge;
        if (ribbon > share || (ribbon > share * 0.72 && (row + i) & 1)) continue;
        frame.set(left + i + sway, row, ribbon < share * 0.34 ? COLOR.extra1 : ribbon < share * 0.68 ? COLOR.extra2 : COLOR.soilLight);
      }
    }
    const middle = left + width / 2, half = 9 + width * 0.9;
    for (let i = -round(half); i <= half; i++) for (let k = 0, high = pile * (1 - abs(i) / half) ** 0.9; k < high; k++) {
      frame.set(round(middle + i), base - k, k > high - 1.3 ? COLOR.extra2 : i > 0 ? COLOR.soilLight : COLOR.soil);
    }
    for (let n = 0; n < 7; n++) {
      const age = wrap(time * 1.6 + grain(n, x), 1);
      frame.set(round(middle + (grain(n, 3) - 0.5) * half * 2 * (0.4 + age)), round(base - pile - sin(age * Math.PI) * 7), COLOR.extra1);
    }
  };

  // O que roda em cima do sumidouro: grãos em voltas cada vez menores e um pequi, enterrado até a metade
  const drawSwirl = (frame, middle, top, time) => {
    for (let n = 0; n < 34; n++) {
      const age = wrap(time * 0.3 + grain(n, 41), 1), radius = 62 * (1 - age) ** 0.8 + 3;
      const angle = grain(n, 43) * 6.3 + time * (1.6 + age * 6), high = sin(angle) * radius * 0.1;
      const column = round(middle + cos(angle) * radius), row = round(top + 1 + high + (1 - radius / 62) * 5);
      frame.set(column, row, n % 3 ? COLOR.extra1 : COLOR.white); frame.set(column + 1, row, COLOR.extra2);
    }
    const angle = time * 1.5, sprite = SPRITES.pequi1, left = round(middle + cos(angle) * 30 - sprite.width / 2);
    const first = top + round(sin(angle) * 3) - round(sprite.height * 0.55);
    for (let j = 0; j < sprite.height * 0.62; j++) for (let i = 0; i < sprite.width; i++) if (sprite.get(i, j)) {
      frame.set(left + i, first + j, sprite.get(i, j));
    }
  };

  // Areia movediça: camadas que afundam devagar no meio. No sumidouro ela gira de verdade, e o meio afunda num olho escuro. "funnel"
  // [largura, fundura] é o barranco de cada lado dela
  const drawMire = (frame, { x, spins, funnel }, { lens, time, world: { ground } }) => {
    const pool = ground.pools.find(({ kind, x: left }) => kind === 'sand' && left === x), screen = pool.x - lens.left;
    const { pixels, width } = frame;
    const middle = pool.width / 2, top = lens.row(pool.level), earth = pictureOf({ id: 'dunas' }, 'soil');
    const [crest, light, body, deep] = spins ? [COLOR.extra1, COLOR.extra2, COLOR.soilLight, COLOR.soil]
      : [COLOR.extra3, COLOR.soilLight, COLOR.soil, COLOR.soilDark];
    const first = max(0, top), sunk = time * (spins ? 26 : 6);
    for (let i = max(0, -screen), end = min(pool.width, width - screen); i < end; i++) {
      const away = abs(i - middle), bottom = min(frame.height, lens.row(pool.bases[i])), eye = spins ? max(0, 1 - away / 24) * 12 : 0;
      const bank = earth && funnel && middle - away < funnel[0] ? ((middle - away) / funnel[0]) * funnel[1] : Infinity;
      const lean = away * 0.8 - sunk, sway = i * 0.23 * LAP, bed = earth && GROUND_LINE * earth.width + wrap(pool.x + i, earth.width);
      for (let row = first, at = first * width + screen + i; row < bottom; row++, at += width) {
        const depth = row - top;
        if (depth > bank) { pixels[at] = depth < bank + 1.5 ? COLOR.soilLight : earth.pixels[bed + depth * earth.width]; continue; }
        if (depth === 0 || depth < eye) { pixels[at] = depth === 0 ? crest : depth < eye / 2 ? COLOR.extra6 : COLOR.soilDark; continue; }
        const layer = depth + lean + SINE[(sway + depth * 0.1 * LAP) & 1023] * 1.6, pack = floor(layer / 11), line = layer - pack * 11;
        pixels[at] = line > 8.6 ? deep : line < 2 && grain(pack, i >> 3) > 0.25 ? light : body;
      }
    }
    if (spins) drawSwirl(frame, screen + middle, top, time);
  };

  // --- Seriema -------------------------------------------------------------------------------------------------------

  // Espera o tatu chegar perto, dispara na frente dele até "to" e ali para, olhando para trás. Depois que ele passa, vai atrás e fica pelo
  // caminho. Quem cai nas costas dela ganha um pulo
  const seriema = {
    create: ({ x, to, on }, ground) =>
      ({ x: x - 21, width: 42, tall: 42, height: standHeight(ground, { x, on }), to, vx: 0, stride: 0, age: 0, awake: false }),
    boxes: ({ x, height }) => [{ x: x + 8, y: -height - 32, width: 22, height: 16 }],
    step: (item, { hero, ground }, dt) => {
      const lead = centerX(item) - hero.x, awake = item.awake || (abs(lead) < 210 && abs(hero.y - item.height) < 170);
      const isPassed = lead < -60;
      if (lead < -460) return { item: null, events: [] };
      const isResting = !awake || (centerX(item) > item.to && !isPassed) || lead > 330;
      const pace = isResting ? 0 : isPassed ? 210 : clamp(abs(hero.vx) * 0.75 + 130, 190, 430);
      const vx = approach(item.vx, pace, 640 * dt), x = item.x + vx * dt, height = floorAt(ground, x + 21, item.height + 26);
      const isWet = ground.pools?.some(({ x: left, width, level }) => x + 21 > left && x + 21 < left + width && height < level - 4);
      // não salta buraco, não sobe parede e não entra na água
      if (isWet || abs(height - item.height) > 12) return { ...item, awake, vx: 0, age: item.age + dt };
      return { ...item, x, vx, awake, age: item.age + dt, stride: item.stride + (vx * dt) / 9, height };
    },
    touch: (hero, item) => {
      if (hero.grounded || hero.vy >= 0 || hero.y <= item.height + 18) return {};
      const leaping = { ...hero, ...freed, y: item.height + 33, vy: 560, leapFrom: -Infinity };
      return { hero: leaping, tally: { bounces: 1 }, events: [{ type: 'bounce', skin: item.kind }] };
    },
    draw: (frame, item, { lens }) => {
      const isRunning = item.vx > 24, sprite = isRunning ? SPRITES[`dunasSeriema${wrap(floor(item.stride), 6) + 1}`] : SPRITES.dunasSeriema;
      standOn(frame, !isRunning && item.age % 2.2 > 0.9 ? mirrorOf(sprite) : sprite, item.x, lens, item.height);
      if (item.vx < 160) return;
      for (let n = 0; n < 6; n++) { // poeira dos pés
        const age = wrap(item.age * 2.4 + n / 6, 1);
        frame.set(lens.column(item.x + 6 - age * 26), round(lens.row(item.height) - 1 - sin(age * 3) * 5 * grain(n, 9)), COLOR.extra1);
      }
    },
  };

  // --- Fresta: um raio de sol que entra pelo teto da galeria ----------------------------------------------------------

  // Onde o raio bate não há escuro nenhum: aparecem a parede e a poeira. "lean" é quanto ele se inclina a cada px que desce
  const drawBeam = (frame, { x, width, tall, height, lean }, { lens, time }) => {
    const haze = min(4, 1.6 + width / 26); // quanto mais largo o raio, mais poeira ele acende
    const top = lens.row(height + tall), foot = lens.row(height), left = lens.column(x), { shade, pixels } = frame;
    for (let row = max(0, top), last = min(frame.height, foot); row < last; row++) {
      const depth = row - top, start = left + depth * lean - depth * 0.06, end = start + width + depth * 0.12;
      const dense = haze - (depth / tall) * haze * 0.7, line = (row & 3) * 4;
      const stop = min(frame.width, end);
      for (let column = max(0, floor(start)), at = row * frame.width + column; column < stop; column++, at++) {
        const dots = BAYER[line + (column & 3)];
        if ((column - start) * 3 < dots || (end - column) * 3 < dots) continue; // a beirada do raio é esgarçada
        shade[at] &= TINT_BITS;
        if (dots < dense) pixels[at] = COLOR.lampFar;
      }
    }
    for (let n = 0; n < 16; n++) { // poeira que passeia no raio
      const up = wrap(grain(n, 3) - time * (0.03 + grain(n, 5) * 0.05), 1), depth = up * tall;
      const column = left + depth * lean + (grain(n, 7) + sin(time * 0.7 + n) * 0.12) * width;
      frame.set(round(column), round(top + depth), n % 3 ? COLOR.extra1 : COLOR.extra2);
    }
    shine(frame, left + tall * lean + width / 2, foot, width * 2 + 40);
  };

  // Reflexo da água na barriga da pedra: linhas claras que ondulam. "roofs" é a altura do teto em cada coluna
  const drawRipples = (frame, { x, width, roofs }, { lens, time }) => {
    const left = lens.column(x);
    for (let i = max(0, -left); i < min(width, frame.width - left); i++) for (let k = 0; k < 4; k++) {
      const wave = sin(i * 0.16 + time * 1.7 + k * 2.1) + sin(i * 0.071 - time * 1.2 + k), fade = 1 - abs(i / width - 0.5) * 2;
      if (wave <= 1.7 - fade * 1.1 + k * 0.1) continue;
      const row = lens.row(roofs[i]) - 3 - k * 5 + round(sin(i * 0.05 + time + k * 1.7) * 2);
      frame.set(left + i, row, k ? COLOR.poolLight : COLOR.poolShine);
    }
  };

  // Engenhocas só desta fase. Quem as põe na tabela do jogo é a ficha do mapa, porque a tabela só nasce depois dos biomas
  const gadgets = {
    // Pedaço de rocha atrás do terreno, no lugar certo do mundo: veja ROCKS
    'dunas-fundo': {
      create: ({ sprite }) => {
        const { left, top, width, height } = ROCKS[sprite];
        return { x: left, width, tall: height, height: top - height, sprite, far: true };
      },
      draw: (frame, item, { lens }) => frame.blit(SPRITES[item.sprite], lens.column(item.x), lens.row(item.height + item.tall)),
    },
    // Fio de areia do teto ao piso: "on" é uma altura dentro da galeria e "flow", quanto ele é cheio
    'dunas-fio': {
      create: ({ x, on, width = 3, flow = 0.75, roof = null }, ground) => {
        const height = floorAt(ground, x, on), top = roof ?? roofAt(ground, x, height + 8);
        return { x: round(x - width / 2), width, height, tall: top - height, flow };
      },
      draw: drawStream,
    },
    // Superfície viva da areia movediça que começa em "x"
    'dunas-areia': {
      front: true,
      create: ({ x, width = 122, spins = false, funnel = null }) => ({ x, width, height: 0, spins, funnel }),
      draw: drawMire,
    },
    'dunas-seriema': seriema,
    // Raio de sol: "on" é uma altura dentro da galeria
    'dunas-fresta': {
      create: ({ x, on, width = 16, lean = -0.32, roof = null }, ground) => {
        const top = roof ?? roofAt(ground, x, on), first = floorAt(ground, x, on);
        const height = floorAt(ground, x + (top - first) * lean + width / 2, on);
        return { x, width, height, tall: top - height, lean };
      },
      draw: drawBeam,
    },
    // Teto que brilha em cima da água, de "x" em diante, na altura "on"
    'dunas-reflexo': {
      create: ({ x, on, width }, ground) => (
        { x, width, height: on, roofs: Array.from({ length: width }, (_, i) => roofAt(ground, x + i, on)) }
      ),
      draw: drawRipples,
    },
  };

  // --- Ar: véus de areia rente ao chão e soprados das cristas ----------------------------------------------------------

  // De onde a areia se solta ("crests") e a altura da tona nas colunas alagadas ("tide"): dentro d'água não há poeira
  const winds = new WeakMap();
  const windOf = (map) => {
    if (!winds.has(map)) {
      const { surface, length, pools } = map, crests = [], tide = new Float32Array(length).fill(-Infinity);
      for (let x = 60; x < length - 60; x++) {
        const isTop = surface[x] >= surface[x - 1] && surface[x] > surface[x + 1];
        if (isTop && surface[x] - surface[x - 50] > 5 && surface[x] - surface[x + 50] > 8) crests.push(x);
      }
      for (const { kind, x: left, width, level } of pools) {
        for (let x = left; x < left + width; x++) if (kind === 'water' && level > surface[x] + 4) tide[x] = level;
      }
      winds.set(map, { crests, tide });
    }
    return winds.get(map);
  };

  const drawAir = (frame, { map, lens, time }) => {
    const { crests, tide } = windOf(map), isDry = (column, row) => row < lens.row(tide[clamp(column + lens.left, 0, map.length - 1)]);
    for (const x of crests) {
      const crest = lens.column(x);
      if (crest < -90 || crest > frame.width + 10) continue;
      const row = lens.row(map.surface[x]), breath = 0.6 + 0.4 * sin(time * 0.8 + x);
      for (let i = 0; i < 54; i++) {
        const own = grain(i, x), along = wrap(own + time * (0.5 + grain(i, 7) * 0.5), 1);
        if (grain(i, 91) < along * 0.9) continue;
        const column = round(crest - 14 + along * (74 + 30 * breath));
        const top = round(row - 2 - sin(along * 5 + own * 9 + time * 2) * (1 + along * 5) - along * 14 * grain(i, 13) + along * along * 16);
        if (!isDry(column, top)) continue;
        for (let k = 0; k < 3 - along * 2; k++) frame.set(column + k, top, along < 0.45 ? COLOR.extra1 : COLOR.extra2);
      }
    }
    // fiapos que correm colados na superfície
    for (let i = 0; i < 16; i++) {
      const span = frame.width + 120, left = round(wrap(grain(i, 3) * span + time * (120 + grain(i, 5) * 90) - lens.left, span) - 60);
      const length = 12 + floor(grain(i, 8) * 22), up = 2 + floor(grain(i, 6) * 9);
      if (sin(time * 1.3 + i * 2.1) < -0.2) continue;
      for (let k = 0; k < length; k++) {
        const at = left + k + lens.left;
        if (at > 0 && at < map.length && tide[at] === -Infinity && (k + i) % 5) {
          frame.set(left + k, lens.row(map.surface[at]) - up - round(sin(k * 0.2 + time * 3 + i)), COLOR.extra1);
        }
      }
    }
  };

  // --- Redemoinho de fogo: a ameaça desta fase ----------------------------------------------------------------------------
  // Uma coluna de fogo que gira. A quina direita dela, no chão, é a frente do fogo ("edge"): encostou, acabou. Atrás vêm outras, mais
  // fracas, e a areia já virou carvão. Tudo depende só do instante, nunca do quadro anterior

  // O fogo pede dois senos e um sorteio por pixel, com a tela já cheia: eles ficam em tabelas. Uma volta inteira são 1024 casas
  const LAP = 1024 / (Math.PI * 2), SINE = Float32Array.from({ length: 1024 }, (_, i) => sin(i / LAP));
  let flicker = null; // os sorteios só podem ser feitos com o jogo já montado
  // ângulo na superfície da coluna, da esquerda para a direita
  const TURN = Float32Array.from({ length: 65 }, (_, i) => Math.asin(i / 32 - 1) * LAP);
  const HEATS = [COLOR.fireCore, COLOR.fireLight, COLOR.ember, COLOR.fire, COLOR.fireDark, COLOR.smokeGlow];

  // Coluna: "foot" é a linha do pé, "tall", a altura, "base" e "wide", a meia largura embaixo e em cima, e "cool" apaga os tons
  const drawWhirl = (frame, { x, foot, tall, base, wide, lean, time, seed, cool = 0 }) => {
    const { pixels, shade, width, height } = frame;
    flicker ??= Float32Array.from({ length: 4096 }, (_, i) => (grain(i, 77) - 0.5) * 0.7);
    for (let row = max(0, round(foot - tall)); row < min(height, foot + 2); row++) {
      const up = (foot - row) / tall;
      const radius = base * (1 + 0.7 * Math.exp(-up * 26)) + (wide - base) * up ** 1.25 + sin(up * 17 - time * 7 + seed) * (1 + up * 4);
      const middle = x + lean * up ** 1.6 + sin(time * 1.9 + up * 4.2 + seed) * 13 * up, fray = 4.6 / (1 - up * 0.35);
      const slow = (up * tall * 0.085 - time * 10.5 + seed) * LAP, fast = (time * 15 - up * tall * 0.21 + seed * 2) * LAP;
      const spark = ((row + floor(time * 90)) >> 2) * 61, dots = (row & 3) * 4, warmth = 1.9 + up * 0.9 + cool;
      for (let column = max(0, ceil(middle - radius)), end = min(width - 1, floor(middle + radius)); column <= end; column++) {
        const across = (column - middle) / radius, edge = across < 0 ? -across : across, around = TURN[(across * 32 + 32.5) | 0];
        const band = SINE[(around * 2 + slow) & 1023] + 0.6 * SINE[(around * 3 + fast) & 1023] + flicker[((column >> 1) + spark) & 4095];
        if (edge > 0.62 && band < (edge - 0.62) * fray - 0.9) continue; // a beirada é rasgada
        const level = warmth - band * 1.15 + edge * 1.5 - (edge < 0.4 ? 0.5 : 0) + (BAYER[dots + (column & 3)] - 7.5) / 26;
        const at = row * width + column;
        pixels[at] = HEATS[level < 0 ? 0 : level > 5 ? 5 : level | 0];
        shade[at] = 0;
      }
    }
  };

  // Palha e brasa que giram em volta da coluna
  const drawDebris = (frame, { x, foot, tall, base, wide, lean, time, seed }, count) => {
    for (let i = 0; i < count; i++) {
      const own = grain(i, seed + 3), up = wrap(own + time * (0.16 + grain(i, 5) * 0.2), 1);
      const angle = grain(i, 7) * 6.3 + time * (5.5 - up * 2.4);
      const radius = (base + (wide - base) * up ** 1.25) * (1.2 + grain(i, 9) * 0.55) + 6;
      const column = round(x + lean * up ** 1.6 + sin(time * 1.9 + up * 4.2 + seed) * 13 * up + cos(angle) * radius);
      const row = round(foot - up * tall + sin(angle) * radius * 0.16);
      if (sin(angle) < -0.35) continue; // está passando por trás
      const color = i % 4 === 0 ? COLOR.charDark : i % 3 ? COLOR.ember : COLOR.fireLight;
      for (let k = 0; k < 2 + (i % 3); k++) frame.set(column - k, row + (k >> 1), color);
    }
  };

  const CHARRED = {
    extra1: 'charLight', extra2: 'charLight', extra3: 'charLight', extra4: 'char', extra5: 'charDark', extra6: 'charDark',
    soilLight: 'char', soil: 'charDark', soilDark: 'charDark', rockLight: 'charLight', extra8: 'char',
    grassLight: 'char', grass: 'charDark', grassDark: 'charDark', leafLight: 'char', leaf: 'charDark',
    fieldLight: 'ember', field: 'char', fieldDark: 'charDark',
  };
  let burnt = null;

  const drawWhirlwinds = (frame, { time, edge, groundAt }) => {
    const { width, height, pixels } = frame, last = min(width, round(edge) + 26);
    if (!burnt) {
      burnt = Uint8Array.from({ length: 256 }, (_, color) => color);
      for (const [fresh, burned] of Object.entries(CHARRED)) burnt[COLOR[fresh]] = COLOR[burned];
    }
    // ar em brasa atrás da frente, mais denso perto do chão e longe do tatu
    for (let x = 0; x < min(width, edge - 6); x++) {
      const ground = groundAt(x), behind = clamp((edge - 6 - x) / 150, 0, 1);
      const near = (x * 0.045 + time * 1.7) * LAP, away = (x * 0.02 - time * 1.1) * LAP;
      for (let row = 0, at = x, end = min(height, ground); row < end; row++, at += width) {
        const rise = (ground - row) / (ground + 40), dots = BAYER[(row & 3) * 4 + (x & 3)];
        const billow = SINE[(near + row * 0.03 * LAP) & 1023] + SINE[(away - row * 0.05 * LAP) & 1023];
        const thick = behind * (17 - rise * 9 + billow * 2.4) - dots;
        if (thick > 1) pixels[at] = thick - rise * 6 > 8 ? COLOR.fireDark : thick > 4 ? COLOR.smokeGlow : COLOR.smokeDark;
      }
    }
    // areia queimada
    for (let x = 0; x < last; x++) {
      const near = ((edge + 26 - x) / 34) * 16, ground = groundAt(x);
      for (let row = max(0, ground - 1), at = row * width + x; row < height; row++, at += width) {
        if (near - (row - ground) * 0.12 > BAYER[(row & 3) * 4 + (x & 3)]) pixels[at] = burnt[pixels[at]];
      }
    }
    const footAt = (x) => groundAt(clamp(x, 0, width - 1)) + 1;
    const spin = (behind, size, cool, seed) => {
      const foot = footAt(edge - behind);
      return {
        x: edge - behind + sin(time * 1.3 + seed) * 7, foot, tall: max(150, foot + 14) * size, base: 15 * size + 4, wide: 62 * size,
        lean: 34 * size, time: time * (1 + seed * 0.07), seed, cool,
      };
    };
    [spin(286, 0.62, 1.6, 4), spin(196, 0.74, 1.2, 2), spin(118, 0.6, 0.8, 3)].forEach((column) => {
      if (column.x > -80) drawWhirl(frame, column);
    });
    drawBlaze(frame, round(edge) - 340, 330, 34, time, (i) => footAt(round(edge) - 340 + i)); // o chão pegando fogo
    const front = { ...spin(30, 1, 0, 1), x: edge - 29 };
    drawWhirl(frame, front);
    drawDebris(frame, front, 40);
    // clarão na areia, à frente
    for (let x = max(0, round(edge) - 4); x < min(width, edge + 60); x++) for (let k = 0; k < 6; k++) {
      const near = 1 - (x - edge) / 60;
      if (near * 15 - k * 2.2 > BAYER[(k & 3) * 4 + (x & 3)]) {
        frame.set(x, groundAt(x) + k, k < 2 ? COLOR.fireLight : k < 4 ? COLOR.ember : COLOR.fire);
      }
    }
  };

  // Ao longe: três colunas finas que andam pelo horizonte, com o clarão embaixo
  const drawFarWhirlwinds = (frame, { time, edge, baseY }) => {
    for (let x = 0; x < min(frame.width, edge); x++) for (let k = 0; k < 26; k++) {
      const glow = clamp((edge - x) / 90, 0, 1) * (15 - k * 0.55);
      if (glow <= BAYER[((baseY - k) & 3) * 4 + (x & 3)]) continue;
      frame.set(x, baseY - k, k < 5 ? COLOR.fire : k < 13 ? COLOR.fireDark : COLOR.smokeGlow);
    }
    for (const [behind, tall, cool, seed] of [[210, 58, 2.2, 5], [128, 74, 1.4, 6], [16, 104, 0.4, 7]]) {
      const x = edge - behind + sin(time * 0.9 + seed) * 5;
      if (edge - behind > -30) drawWhirl(frame, { x, foot: baseY, tall, base: 3.4, wide: tall * 0.2, lean: 12, time, seed, cool });
    }
  };

  return deepFreeze({
    id: 'dunas', tones, layers, sand, soil, stone, wall, edges, edgesOf, relight, trims, gadgets, clouds: false,
    ledges, obstacles, shelter, skins: { agua: drawJet, 'dunas-olho': drawPuddle },
    air: drawAir, chase: drawWhirlwinds, farChase: drawFarWhirlwinds,
  });
})();
