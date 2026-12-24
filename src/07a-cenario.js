/* =====================================================================================================
   7. CENÁRIO: céu, camadas de fundo em paralaxe e as ferramentas para pintá-las
   Cada fase tem o seu bioma, que diz as cores, as camadas de fundo, a terra e a parede das grutas. Tudo é pintado por código
   uma única vez e repetido na horizontal, sem emenda.

   Um bioma é um objeto com:
     id ........ nome curto
     tones ..... cores que ele troca na paleta: { grass: '#4e9a3c', sky0: ['#..dia', '#..tarde', '#..noite', '#..manhã'], ... }
     layers .... camadas de fundo, da mais distante para a mais próxima. Em cada uma:
                   name, width e height (o tamanho do desenho, que depois se repete; use múltiplos de 4, para o pontilhado
                   casar na emenda), seed (semente do sorteio), paint (pincel) que a pinta e animate (opcional) que a anima
                   parallax   velocidade em relação ao chão: com 0 fica parada, com 1 anda junto com o terreno
                   climb      o mesmo na vertical, quando a câmera sobe ou desce (sem ele, metade da parallax)
                   top        altura do topo do desenho acima da linha do chão
                   liftShare  em tela alta os planos de trás sobem e se separam: que parte dessa subida a camada acompanha
                   below      cor que continua embaixo do desenho, até o pé da tela
     soil ...... a terra por dentro, com a borda de capim, areia ou pedra: { width, height, top: GROUND_LINE, seed, paint }
                 mais fundo que o desenho vale a última linha dele, ou, com "loop", as últimas tantas linhas se repetem
     stone, sand, wood ... idem, para os blocos de material 'pedra', 'areia' e 'madeira' (opcionais). Com "fixed: true", só as 17
                 primeiras linhas acompanham o relevo; o resto do desenho fica parado no mundo e se repete também para baixo: as
                 camadas não entortam nos paredões
     wall ...... parede do fundo das grutas: um azulejo { width, height, seed, paint } que se repete para todos os lados
     edges ..... cores das bordas escavadas, da beirada para dentro: { floor: [...], roof: [...], side: [...] }
     relight ... (cor, { map, kind, x, row, depth }) > cor: retoca cada ponto do terreno sabendo onde ele está no relevo (opcional). Serve
                 para a luz do sol numa encosta e a sombra na outra
     trims ..... enfeites espalhados sozinhos pelo mapa (veja a seção 12)
     clouds, lights, stars, fireflies: false tira do céu as nuvens, o sol e a lua, as estrelas, e do capim os vaga-lumes
     behind, air ... (tela, palco) pinta o ar entre o fundo e o terreno, e na frente de tudo: raios de luz, névoa, chuva, cinza
     water ..... a água do jeito dele: { body, veil }, duas funções (tela, palco) no lugar da pintura comum. "body" pinta o corpo dela,
                   atrás do terreno; "veil", o véu por cima do que está dentro. Para fase em que ela ocupa a tela inteira
     chase, farChase ... desenham a ameaça que vem atrás, de perto e ao longe, no lugar da queimada (veja drawFire e drawFarFire)
     farReach .. até quantos px à frente da beirada vai o desenho de farChase (sem isto, 40): é o que o faz entrar na tela aos poucos
   ===================================================================================================== */

// GROUND_LINE é a linha do chão dentro do desenho da terra; acima dela ficam só as pontas do capim
const GROUND_LINE = 4;

// --- Ferramentas de pintura -------------------------------------------------------------------------

// Escolhe um tom da rampa: level 0 é o primeiro, 1 o segundo e assim por diante. Cada tom é uma faixa lisa, e só o fim
// dela (a fração "soft") é pontilhado com o tom seguinte. BAYER é a ordem em que os pontos acendem num bloco de 4x4;
// é lida a cada pixel, e como Uint8Array a pintura fica mais rápida do que com uma lista congelada
const BAYER = Uint8Array.of(0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
const ramp = (x, y, level, tones, soft = 0.4) => {
  const place = clamp(level, 0, tones.length - 0.001), band = Math.floor(place);
  const dots = ((place - band - 1 + soft) / soft) * 16; // quantos pontos do bloco já têm o tom seguinte
  const isNext = band + 1 < tones.length && dots > BAYER[(y & 3) * 4 + (x & 3)];
  return tones[isNext ? band + 1 : band];
};

// Ondulação que casa nas duas pontas: soma de senos com número inteiro de ciclos, cada um [ciclos, amplitude, fase em voltas]
const waves = (width, ...parts) => Array.from({ length: width }, (_, x) => parts.reduce(
  (sum, [cycles, amplitude, phase = 0]) => sum + amplitude * Math.sin(Math.PI * 2 * ((x * cycles) / width + phase)), 0,
));

// Sorteios da camada. Saem sempre na mesma ordem, então pôr ou tirar uma coisa muda os detalhes das que são pintadas depois
const createDice = (seed) => {
  const random = createRng(seed); // de 0 a 1
  return {
    random,
    randomInt: (limit) => Math.floor(random() * limit), // inteiro a partir de 0 e menor que "limit"
    chance: (odds) => random() < odds,                  // verdadeiro nesta fração das vezes
    jitter: (range) => (random() - 0.5) * range,        // desvio para os dois lados, com esta largura total
  };
};

// Formas prontas, a partir de um "put(x, y, cor)" qualquer
const createShapes = (put) => {
  // Elipse. No lugar da cor pode vir uma função que escolhe a cor de cada ponto (0 deixa sem pintar). Ela recebe o quadrado
  // da distância ao centro, de 0 a 1 na borda, e a posição de -1 a 1: across vai para a direita e down, para baixo
  const oval = (centerX, centerY, radiusX, radiusY, paint) => {
    for (let j = -Math.floor(radiusY); j <= radiusY; j++) {
      for (let i = -Math.floor(radiusX); i <= radiusX; i++) {
        const across = i / radiusX, down = j / radiusY, distance = across ** 2 + down ** 2;
        if (distance > 1) continue;
        const color = typeof paint === 'function' ? paint(distance, across, down) : paint;
        if (color) put(centerX + i, centerY + j, color);
      }
    }
  };

  // Disco; o 0.6 engorda os raios pequenos, que senão virariam um ponto só
  const disc = (x, y, radius, color) => {
    const rounded = Math.sqrt(radius * radius + 0.6);
    oval(x, y, rounded, rounded, color);
  };

  // Tronco, galho ou haste: linha por vários pontos, que afina de uma ponta à outra. A borda direita é clara, e com 1 px de
  // grossura só ela aparece
  const limb = (points, startWidth, endWidth, light, dark) => points.slice(1).forEach(([toX, toY], i) => {
    const [fromX, fromY] = points[i], steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1);
    for (let step = 0; step <= steps; step++) {
      const along = step / steps;
      const thickness = Math.max(1, Math.round(lerp(startWidth, endWidth, (i + along) / (points.length - 1))));
      const left = lerp(fromX, toX, along) - Math.floor(thickness / 2), y = lerp(fromY, toY, along);
      for (let k = 0; k < thickness; k++) put(left + k, y, k === thickness - 1 ? light : dark);
    }
  });
  const line = (fromX, toX, y, color) => limb([[fromX, y], [toX, y]], 1, 1, color); // traço horizontal

  // Carimba um desenho (o nome dele em STAMPS, ou { axis, rows }) com o eixo em x e o pé em y; "colors" dá a cor de cada letra
  const stamp = (name, x, y, colors) => {
    const { axis, rows } = typeof name === 'string' ? STAMPS[name] : name;
    rows.forEach((row, j) => [...row].forEach((letter, i) => {
      if (colors[letter]) put(x - axis + i, y - rows.length + 1 + j, colors[letter]);
    }));
  };

  return { oval, disc, limb, line, stamp };
};

// Pincel: pinta numa imagem que dá a volta na horizontal, ou seja, o que sai por um lado entra pelo outro. Em cima e
// embaixo, o que passa da borda é cortado. "pixels" é a própria imagem, linha a linha, para quem a enche inteira de uma vez
const createBrush = (raster, { top, seed }) => {
  const { width, height } = raster;
  const rowAt = (altitude) => top - altitude; // linha da imagem que fica a esta altura acima do chão
  const put = (x, y, color) => raster.set(wrap(Math.round(x), width), Math.round(y), color);
  const get = (x, y) => raster.get(wrap(Math.round(x), width), Math.round(y));
  return { ...createDice(seed), ...createShapes(put), width, height, rowAt, put, get, pixels: raster.pixels };
};

// Copa de árvore ou moita: tufos espalhados numa elipse, em três demãos, da sombra para a luz. Cada demão pega só os tufos
// mais virados para o alto e para a direita, de onde vem o sol; "shine" aumenta a parte clara
const paintFoliage = (brush, centerX, centerY, radiusX, radiusY, [light, middle, dark], { tuft = 1.8, shine = 0 } = {}) => {
  const tufts = Array.from({ length: Math.round(radiusX * radiusY * 0.5) }, () => {
    const angle = brush.random() * Math.PI * 2, reach = Math.sqrt(brush.random()); // sem a raiz, eles se juntariam no centro
    return { across: Math.cos(angle) * reach, down: Math.sin(angle) * reach };
  });
  const coats = [
    { color: dark, minLight: -Infinity, shift: 0 },
    { color: middle, minLight: -0.25 - shine, shift: 1 },
    { color: light, minLight: 0.42 - shine, shift: 1 },
  ];
  brush.oval(centerX, centerY, radiusX * 0.8, radiusY * 0.8, dark);
  for (const { color, minLight, shift } of coats) {
    for (const { across, down } of tufts) {
      if (across * 0.7 - down * 0.75 <= minLight) continue;
      brush.disc(centerX + across * radiusX + shift, centerY + down * radiusY - shift, tuft - shift * 0.6, color);
    }
  }
};

// Buriti: tronco reto, de 2 px só no maior tamanho, com a copa carimbada na ponta
const paintPalm = (brush, size, x, foot, trunk, [light, middle, dark, dry]) => {
  for (let y = foot - trunk; y < foot; y++) {
    brush.put(x, y, dark);
    if (size === 'palmL') brush.put(x + 1, y, dry);
  }
  brush.stamp(size, x, foot - trunk, { l: light, m: middle, d: dark, s: dry });
};

// Fileira de capim: emenda trechos sorteados da lista, em que cada algarismo é a altura de uma coluna
const grassHeights = (brush, pieces) => {
  let digits = '';
  while (digits.length < brush.width) digits += pieces[brush.randomInt(pieces.length)];
  return Array.from(digits, Number);
};

// --- Ferramentas de solo ----------------------------------------------------------------------------

// Trechos da borda de capim, coluna a coluna: altura das pontas acima do chão e fundura da franja que pende sobre a terra
const TURF = deepFreeze({
  tips: ['000000000000', '0310', '0431000', '0210042100', '00000000', '021043100', '0432103210', '0', '0320'],
  fringe: ['546475', '46537', '4354', '6574635', '55465', '3645', '7586454'],
});

// Luz e sombra de um torrão ou raiz: um tom acima e um abaixo da terra em volta, que escurece com a fundura
const buriedTones = (depth, topsoil) => {
  if (depth < topsoil) return [COLOR.soilLight, COLOR.soilDark];
  return depth < 112 ? [COLOR.soil, COLOR.soilDeep] : [COLOR.soilDark, COLOR.burrow];
};

// Terra em três camadas, cada vez mais escuras, com as divisas onduladas: "shallow" ondula a de cima e "deep", a de baixo
const paintStrata = (brush, shallow, deep) => {
  const soils = [COLOR.soil, COLOR.soilDark, COLOR.soilDeep, COLOR.burrow], first = 34, second = 118; // fundura das divisas
  for (let x = 0; x < brush.width; x++) {
    for (let y = GROUND_LINE; y < brush.height; y++) {
      const upper = y - GROUND_LINE + shallow[x], lower = y - GROUND_LINE + deep[x];
      let level = 2 + (lower - second) / 100;
      if (upper < first) level = upper / first;
      else if (lower < second) level = 1 + Math.max(0, lower - first) / (second - first);
      brush.put(x, y, ramp(x, y, level, soils, 0.2));
    }
  }
};

// Torrão ou pedra: quina clara à direita e no alto, sombra à esquerda e embaixo. Com 0 no meio, só as bordas aparecem
const paintLump = (brush, x, y, radiusX, radiusY, [light, middle, dark]) => {
  brush.oval(x, y, radiusX + 0.4, radiusY + 0.4, (distance, across, down) => {
    const facing = distance > 0.45 ? across - down * 1.2 : 0;
    return facing > 0.7 ? light : facing < -0.7 ? dark : middle;
  });
};

// Torrões em fileiras, mais juntas perto da superfície; no fundo, só em grupos
const paintClods = (brush) => {
  const clumps = waves(brush.width, [5, 1], [13, 1, 0.3]);
  for (let row = 0, line = GROUND_LINE + 13; line < 200; row++, line += line < 50 ? 9 : 13) {
    for (let x = brush.randomInt(12); x < brush.width; x += 8 + brush.randomInt(26)) {
      const y = line + brush.randomInt(7), depth = y - GROUND_LINE;
      if (depth > 40 && clumps[(x + row * 90) % brush.width] < 0) continue;
      const [light, dark] = buriedTones(depth, 32);
      paintLump(brush, x, y, 2 + brush.randomInt(4), 1 + brush.randomInt(3), [light, 0, dark]);
    }
  }
};

// Cristais de quartzo perto da superfície, sozinhos ou em par, e uma linha de pedras entre duas camadas do fundo
const paintStones = (brush, deep) => {
  const quartz = [COLOR.rockLight, COLOR.rock, COLOR.rockDark], stone = [COLOR.soil, COLOR.soilDark, COLOR.burrow];
  for (let x = 30 + brush.randomInt(40); x < brush.width - 20; x += 40 + brush.randomInt(80)) {
    const y = GROUND_LINE + 12 + brush.randomInt(24);
    paintLump(brush, x, y, 2 + brush.randomInt(3), 1 + brush.randomInt(2), quartz);
    if (brush.chance(0.6)) paintLump(brush, x + 8 + brush.randomInt(4), y + 2 + brush.randomInt(4), 2, 1, quartz);
  }
  for (let x = 0; x < brush.width; x += brush.chance(0.6) ? 7 + brush.randomInt(8) : 40 + brush.randomInt(60)) {
    const y = GROUND_LINE + 116 - deep[x] + brush.randomInt(5);
    paintLump(brush, x, y, 2 + brush.randomInt(4), 1 + brush.randomInt(3), stone);
  }
};

// Rocha: bancadas deitadas, de alturas diferentes, cada uma com a beirada de cima clara, a de baixo escura e fendas em pé.
// As cores vão da luz à fenda. "bed" é a altura média das bancadas, e "cap", as três cores, do alto para baixo, do que cobre as
// primeiras linhas (musgo, poeira, neve)
const paintRockFace = (brush, [light, middle, dark, crack], { bed = 17, cap }) => {
  const { width, height } = brush, sway = waves(width, [3, 2.2, 0.1], [7, 1.3, 0.6], [13, 0.8]);
  const beds = [], joints = []; // a linha do alto de cada bancada; e as fendas em pé: [x, alto, altura]
  for (let y = GROUND_LINE; y < height; y += bed * (0.6 + brush.random() * 0.8)) beds.push(Math.round(y));

  const toneAt = (x, level) => {
    const i = beds.findLastIndex((start) => start <= level), from = beds[Math.max(0, i)], next = beds[i + 1] ?? height + 9;
    const depth = level - from;
    if (depth === 0) return light;
    if (level === next - 1) return crack;
    if (level === next - 2) return dark;
    const stain = (Math.sin(x * 0.11 + i * 9) + Math.sin(x * 0.047 + i * 5)) * 0.5; // manchas, mais comuns no pé da bancada
    return stain + depth / (next - from) > 0.95 ? dark : middle;
  };
  for (let x = 0; x < width; x++) {
    for (let y = GROUND_LINE; y < height; y++) brush.put(x, y, toneAt(x, Math.round(y + sway[x])));
  }

  beds.forEach((top, i) => {
    for (let x = brush.randomInt(30); x < width; x += 18 + brush.randomInt(46)) joints.push([x, top, (beds[i + 1] ?? height) - top]);
  });
  for (const [start, top, tall] of joints) {
    for (let k = 0, x = start; k < tall; k++) {
      if (brush.chance(0.2)) x += brush.chance(0.5) ? 1 : -1;
      const y = Math.round(top + k - sway[wrap(x, width)]);
      if (y < GROUND_LINE) continue;
      brush.put(x, y, crack);
      brush.put(x + 1, y, light);
    }
  }

  for (let i = 0; i < (width * height) / 900; i++) { // lascas soltas
    const x = brush.randomInt(width), y = GROUND_LINE + 3 + brush.randomInt(height - 8);
    brush.put(x, y, dark);
    brush.put(x + 1, y, dark);
    brush.put(x + 1, y - 1, light);
  }

  const [rim, body, fringe] = cap;
  for (let x = 0; x < width; x++) {
    const deep = 2 + Math.round(brush.random() * 1.6 + sway[x] * 0.6 + 1.5);
    brush.put(x, GROUND_LINE, rim);
    for (let k = 1; k < deep; k++) brush.put(x, GROUND_LINE + k, k < deep - 1 ? body : fringe);
  }
};

// Raiz: desce em curva, afina, escurece com a fundura e de vez em quando solta um galho, que é outra raiz
const paintRoot = (brush, { x, depth, length, width, lean = 0 }) => {
  let column = x, drift = lean, turn = 0; // "turn" muda devagar o rumo, para a curva sair mansa
  for (let k = 0; k < length; k++) {
    turn = turn * 0.9 + brush.jitter(0.14);
    drift = drift * 0.94 + turn;
    column += clamp(drift, -0.95, 0.95);
    const thickness = Math.max(1, Math.round(width * (1 - k / length))), [light, dark] = buriedTones(depth + k, 40);
    for (let i = 0; i < thickness; i++) brush.put(column + i, GROUND_LINE + depth + k, i >= thickness - 2 ? light : dark);
    if (k > 6 && length - k > 12 && brush.chance(0.055)) {
      paintRoot(brush, {
        x: column, depth: depth + k, width: thickness - 1,
        length: (length - k) * (0.3 + brush.random() * 0.35),
        lean: (brush.chance(0.5) ? -1 : 1) * (0.5 + brush.random() * 0.7),
      });
    }
  }
};

// Rachadura: risco torto que desce de debaixo do capim, com a quina direita clara na metade de cima
const paintCrack = (brush, start) => {
  const length = 14 + brush.randomInt(16);
  for (let k = 0, x = start; k < length; k++) {
    if (k % 3 === 0) x += brush.randomInt(5) - 2;
    brush.put(x, GROUND_LINE + 7 + k, COLOR.soilDeep);
    if (k < length / 2) brush.put(x + 1, GROUND_LINE + 7 + k, COLOR.soilLight);
  }
};

// Capim da borda, coluna a coluna: pontas soltas acima do chão, duas linhas claras e uma franja irregular que escurece
const paintTurf = (brush) => {
  const tips = grassHeights(brush, TURF.tips), fringes = grassHeights(brush, TURF.fringe);
  const toneAt = (depth, tip, fringe) => {
    if (depth < 0) return depth === -tip ? COLOR.grassLight : COLOR.grass;
    if (depth < 2) return COLOR.grassLight;
    if (depth < fringe - 1) return COLOR.grass;
    return depth < fringe + 1 ? COLOR.grassDark : COLOR.soilDark;
  };
  for (let x = 0; x < brush.width; x++) {
    for (let depth = -tips[x]; depth < fringes[x] + 2; depth++) {
      brush.put(x, GROUND_LINE + depth, toneAt(depth, tips[x], fringes[x]));
    }
  }
};

// Florzinhas coladas no capim, em grupos, alternando três combinações de pétala e miolo
const paintFlowers = (brush) => {
  const kinds = [[COLOR.bloom, COLOR.bloomCore], [COLOR.white, COLOR.bloomCore], [COLOR.bloomCore, COLOR.white]];
  for (let x = 18, i = 0; x < brush.width - 8; x += brush.chance(0.45) ? 5 + brush.randomInt(9) : 60 + brush.randomInt(90), i++) {
    const [petal, core] = kinds[i % kinds.length], y = GROUND_LINE - 2 + brush.randomInt(2);
    brush.disc(x, y, 1, petal);
    brush.put(x, y, core);
  }
};

// --- Montagem das camadas ---------------------------------------------------------------------------

// Desenho solto, pintado por código: tronco oco, canoa, ruína. "paint" recebe um pincel com a origem no canto de cima, à esquerda.
// A função que o pinta leva a medida dele, para se saber que é grande antes de pintar
const drawing = (width, height, paint, seed = 1) => Object.assign(() => {
  const raster = new Raster(width, height), { round } = Math, put = (x, y, color) => raster.set(round(x), round(y), color);
  paint({ ...createDice(seed), ...createShapes(put), put, get: (x, y) => raster.get(round(x), round(y)), width, height });
  return raster;
}, { width, height });

// Pinta um desenho inteiro numa imagem nova
const paintPicture = (picture) => {
  const raster = new Raster(picture.width, picture.height);
  picture.paint(createBrush(raster, { top: GROUND_LINE, ...picture }));
  return Object.assign(raster, { loop: picture.loop ?? 1 });
};

// As pinturas não dependem do tamanho da janela, então cada uma é feita uma única vez. É uma por quadro, da mais próxima
// para a mais distante, para a fase aparecer na hora mesmo num celular lento
const paintings = new Map();
const pictureKey = (biome, name) => `${biome.id}/${name}`;
const pictureOf = (biome, name) => paintings.get(pictureKey(biome, name));

const GROUND_ART = ['soil', 'stone', 'sand', 'wood', 'wall'];
const isGroundPainted = (biome) => GROUND_ART.every((name) => !biome[name] || pictureOf(biome, name));
const picturesOf = (biome) => [
  ...GROUND_ART.filter((name) => biome[name]).map((name) => [name, biome[name]]),
  ...[...biome.layers].reverse().map((layer) => [layer.name, layer]),
];

// O próximo desenho grande do catálogo que esta fase espera: o nome dele começa pelo dela. Devolve se ainda faltava algum
const paintNextSprite = ({ id }) => {
  for (const name of awaitedSprites) if (name.startsWith(id)) return Boolean(SPRITES[name].picture ?? SPRITES[name]);
  return false;
};

// Pinta a próxima que falta neste bioma: as camadas e, depois, os desenhos grandes. "paintNext" faz o mesmo com os que não estão no
// catálogo. Devolve se ainda faltava alguma
const paintNextPicture = (biome) => {
  const next = picturesOf(biome).find(([name]) => !pictureOf(biome, name));
  if (next) paintings.set(pictureKey(biome, next[0]), paintPicture(next[1]));
  return Boolean(next || paintNextSprite(biome) || biome.paintNext?.());
};

// Põe na tela as camadas já pintadas. "camera" é o canto esquerdo da tela no mundo e a altura do terreno: quando ela sobe
// um morro, cada plano desce na proporção da sua paralaxe
const drawLayers = (frame, view, { biome, layers, skyline }, { camera, shakeY, phase, time }) => {
  for (const layer of layers) {
    const { name, parallax, climb = parallax * 0.5, top, y, below } = layer, picture = pictureOf(biome, name);
    if (!picture) continue; // ainda não foi pintada
    const scroll = Math.floor(camera.x * parallax), firstRow = y + shakeY + Math.round(camera.y * climb);
    frame.blitWrapped(picture, scroll, firstRow);
    if (below) frame.rect(0, firstRow + picture.height, frame.width, frame.height, COLOR[below]);
    const rowAt = (altitude) => firstRow + top - altitude; // linha da tela, neste plano, a esta altura acima do chão
    layer.animate?.(frame, { view, rowAt, scroll, skyline, phase, time });
  }
};

// --- Céu --------------------------------------------------------------------------------------------
// "phase" é a hora do dia: 0 dia, 1 entardecer, 2 noite, 3 amanhecer, 4 dia de novo.

// A cor "descansa" em cada hora do dia e muda no meio do caminho; o sol e a lua andam sem parar
const colorPhase = (phase) => {
  const whole = Math.floor(phase);
  return whole + smoothstep((phase - whole - 0.2) / 0.6);
};

// Quanto é noite: 1 em volta da fase 2, 0 a quase uma fase de distância dela
const nightness = (phase) => clamp(1.5 - Math.abs(wrap(phase, 4) - 2) * 1.6, 0, 1);

// Quantos pixels os planos de trás sobem numa tela alta, para ocupar o céu que sobra, ou descem numa tela baixa. Com o
// chão na linha 224 eles ficam no lugar, e cada pixel a mais ou a menos os move 0,3
const liftFor = (groundY) => Math.round(clamp((groundY - 224) * 0.3, -14, 70));

// Seis faixas de cor, do topo ao horizonte, com pontilhado só nas passagens
const paintSky = ({ width, height, groundY }) => {
  const sky = new Raster(width, height), tones = [COLOR.sky0, COLOR.sky1, COLOR.sky2, COLOR.sky3, COLOR.sky4, COLOR.sky5];
  // o horizonte fica 88 px acima do chão e sobe com os planos de trás; com 0, a primeira linha do céu sairia sem cor
  const horizon = Math.max(1, groundY - 88 - liftFor(groundY));
  for (let y = 0; y < height; y++) {
    const level = (y * (tones.length - 1)) / horizon;
    const pattern = [0, 1, 2, 3].map((x) => ramp(x, y, level, tones, 0.45)); // o pontilhado se repete a cada 4 px
    for (let x = 0; x < width; x++) sky.set(x, y, pattern[x % 4]);
  }
  return sky;
};

const CROSS = deepFreeze([[1, 0], [-1, 0], [0, 1], [0, -1]]); // os 4 vizinhos de um pixel, para pontos que brilham

// Estrelas soltas, uma a cada 850 px e mais juntas no alto, e a faixa da Via Láctea, que sobe em diagonal para a direita.
// Cada uma acende num momento diferente do anoitecer
const createStars = (view) => {
  const rng = createRng(11), skyHeight = view.groundY - 50;
  const loose = Array.from({ length: Math.round((view.width * skyHeight) / 850) }, () => (
    { x: rng(), y: rng() ** 1.2, dim: rng() < 0.45, big: rng() > 0.95 }
  ));
  const milkyWay = Array.from({ length: Math.round(view.width * 0.7) }, () => {
    const along = rng();
    return { x: along, y: 0.72 - along * 0.6 + (rng() + rng() + rng() - 1.5) * 0.2, dim: rng() < 0.8, big: false };
  });
  return [...loose, ...milkyWay].filter((star) => star.y > 0 && star.y < 1).map((star) => ({
    ...star, x: Math.floor(star.x * view.width), y: Math.floor(star.y * skyHeight),
    lightsAt: 0.12 + rng() * 0.8, pace: 1 + rng() * 3, offset: rng() * Math.PI * 2,
  }));
};

// Estrelas já acesas a esta altura da noite
const drawStars = (frame, stars, night, time) => {
  for (const star of stars) {
    if (night < star.lightsAt) continue;
    const bright = !star.dim && Math.sin(time * star.pace + star.offset) > -0.7; // pisca de vez em quando
    frame.set(star.x, star.y, bright ? COLOR.star : COLOR.starDim);
    if (star.big && bright) for (const [dx, dy] of CROSS) frame.set(star.x + dx, star.y + dy, COLOR.starDim);
  }
};

// Uma estrela cadente a cada 11 s, em noite fechada: risco de 20 px que desce para a esquerda
const drawShootingStar = (frame, view, night, time) => {
  const period = 11, duration = 0.6, moment = time % period;
  if (night < 0.95 || moment > duration) return;
  const rng = createRng(Math.floor(time / period) + 3);
  const travel = (moment / duration) * 110;
  const headX = Math.round(view.width * (0.35 + rng() * 0.6) - travel);
  const headY = Math.round(view.groundY * (0.06 + rng() * 0.2) + travel * 0.4);
  for (let i = 0; i < 20; i++) frame.set(headX + i, headY - Math.round(i * 0.4), i < 7 ? COLOR.star : COLOR.starDim);
};

// "noon" é a fase do dia em que o astro está no alto; "span", quantas fases ele leva do alto até o fundo
const LIGHTS = deepFreeze([{ sprite: 'sun', noon: 0, span: 2.15 }, { sprite: 'moon', noon: 2.1, span: 1.5 }]);

// Posição do astro: height vai de 1 (no alto) a 0 (na linha dos chapadões) e fica negativo quando ele se põe
const placeLight = ({ noon, span }, view, skyline, phase) => {
  const sinceNoon = wrap(phase - noon + 2, 4) - 2; // em fases, de -2 a 2: negativo subindo, positivo descendo
  const height = Math.cos(Math.min(1, Math.abs(sinceNoon) / span) * Math.PI);
  const reach = height > 0 ? Math.min(skyline - 24, 190) : 120; // quantos pixels ele sobe ou desce a partir dos chapadões
  return { height, x: view.width * (0.72 + 0.09 * sinceNoon), y: skyline - height * reach };
};

// Sol e lua, menos o que já desceu tanto que está todo atrás dos morros
const drawSunAndMoon = (frame, view, skyline, phase) => {
  for (const light of LIGHTS) {
    const { height, x, y } = placeLight(light, view, skyline, phase), sprite = SPRITES[light.sprite];
    if (height > -0.7) frame.blit(sprite, x - sprite.width / 2, y - sprite.height / 2);
  }
};

// Nuvens: x e y são frações da largura e da altura do céu; "parallax" é quanto elas andam com o tatu e "drift", o vento em px/s
const CLOUDS = deepFreeze([
  { sprite: 'cloudL', x: 0.08, y: 0.24, parallax: 0.05, drift: 3.2 },
  { sprite: 'cloudM', x: 0.44, y: 0.12, parallax: 0.035, drift: 2.2 },
  { sprite: 'cloudS', x: 0.63, y: 0.34, parallax: 0.03, drift: 1.8 },
  { sprite: 'cloudWisp', x: 0.3, y: 0.42, parallax: 0.025, drift: 1.4 },
  { sprite: 'cloudM', x: 0.86, y: 0.3, parallax: 0.045, drift: 2.8 },
  { sprite: 'cloudWisp', x: 0.72, y: 0.07, parallax: 0.02, drift: 1.2 },
]);

// Nuvens levadas pelo vento para a esquerda; a que sai por um lado volta pelo outro
const drawClouds = (frame, view, { time, world }) => {
  const margin = 100, span = view.width + margin; // cabe a nuvem mais larga, que assim sai inteira antes de voltar
  for (const { sprite, x, y, parallax, drift } of CLOUDS) {
    const left = wrap(x * span - world.camera.left * parallax - time * drift, span) - margin;
    frame.blit(SPRITES[sprite], left, y * view.groundY);
  }
};

// Vapor em rolos: bolas encostadas umas nas outras, cada uma redonda e clara do lado do céu. "tones" traz 4 cores, da sombra à luz;
// com "isLit", o vapor brilha também no escuro das galerias. Cada tamanho, forma e grau de desmanche é pintado uma vez só e depois
// carimbado. Devolve quem pinta uma coluna que sobe até "tall" px: no alto, os rolos vão se desfazendo, e os de baixo vêm na frente
const createSteam = (tones, isLit = false) => {
  const puffs = new Map();
  const paintPuff = (raster, reach, balls, worn) => {
    const { width } = raster, high = new Float64Array(width * width), lit = new Float64Array(width * width); // o relevo e a luz de cada ponto
    for (const [x, y, own] of balls) for (let j = Math.ceil(y - own); j <= y + own; j++) for (let i = Math.ceil(x - own); i <= x + own; i++) {
      const across = (i - x) / own, down = (j - y) / own, bulge = Math.sqrt(Math.max(0, 1 - across * across - down * down));
      const at = (reach + j) * width + reach + i;
      if (bulge * own > high[at]) { high[at] = bulge * own; lit[at] = bulge * 0.5 - across * 0.4 - down * 0.7; }
    }
    for (let j = -reach, at = 0; j <= reach; j++) for (let i = -reach; i <= reach; i++, at++) {
      if (!high[at] || (high[at] < worn && (i + j) & 1)) continue;
      const level = lit[at] * 2.7 + 0.9 + (BAYER[(j & 3) * 4 + (i & 3)] - 7.5) / 30;
      raster.set(reach + i, reach + j, tones[clamp(Math.floor(level), 0, 3)]);
    }
    return raster;
  };
  const puffOf = (radius, shape, worn) => {
    const key = `${radius}:${shape}:${worn}`;
    if (!puffs.has(key)) {
      const reach = Math.ceil(radius * 1.2), around = Array.from({ length: 5 }, (_, n) => {
        const angle = shape * 1.9 + n * 1.26, own = radius * (0.4 + grain(n, shape) * 0.2), far = radius * 1.15 - own;
        return [Math.cos(angle) * far, Math.sin(angle) * far, own];
      });
      puffs.set(key, paintPuff(new Raster(reach * 2 + 1, reach * 2 + 1), reach, [[0, 0, radius * 0.8], ...around], worn * radius * 0.13));
    }
    return puffs.get(key);
  };
  const lighten = ({ shade, width, height }, { pixels, width: across, height: down }, left, top) => {
    for (let j = Math.max(0, -top); j < Math.min(down, height - top); j++) {
      for (let i = Math.max(0, -left); i < Math.min(across, width - left); i++) {
        if (pixels[j * across + i]) shade[(top + j) * width + left + i] = 0;
      }
    }
  };
  return (frame, middle, floor, { tall, width, time, pace = 1.5, count = Math.ceil(tall / 8) }) => {
    const flow = time * pace * count, whole = Math.floor(flow);
    for (let k = count - 1; k >= 0; k--) {
      const up = (k + flow - whole) / count, n = wrap(k - whole, count);
      const radius = Math.round(3 + (0.4 + up * 0.8) * width * (0.18 + grain(n, 12) * 0.26));
      const puff = puffOf(radius, n % 5, Math.round(up * 4));
      const left = Math.round(middle + Math.sin(n * 2.6 + time * 4) * width * (0.1 + up * 0.18)) - (puff.width >> 1);
      const top = Math.round(floor - up * tall) - (puff.height >> 1);
      frame.blit(puff, left, top);
      if (isLit) lighten(frame, puff, left, top);
    }
  };
};

// Vaga-lumes: pontos verdes que passeiam pelo capim quando anoitece, com uma paralaxe entre a do campo e a do chão
const FIREFLIES = (() => {
  const rng = createRng(29);
  return deepFreeze(Array.from({ length: 18 }, () => (
    { x: rng(), y: rng(), pace: 1.2 + rng() * 1.6, offset: rng() * Math.PI * 2 }
  )));
})();

const drawFireflies = (frame, view, { time, world }, night) => {
  if (night < 0.4) return;
  const margin = 20, span = view.width + margin * 2;
  for (const { x, y, pace, offset } of FIREFLIES) {
    const pulse = Math.sin(time * pace + offset);
    if (pulse < 0) continue;
    const left = Math.round(wrap(x * span - world.camera.left * 0.7 + Math.sin(time * 0.6 + offset) * 14, span) - margin);
    const top = Math.round(view.groundY - 10 - y * 58 + Math.sin(time * 1.1 + offset * 2) * 5);
    if (pulse > 0.55) for (const [dx, dy] of CROSS) frame.set(left + dx, top + dy, COLOR.glow);
    frame.set(left, top, pulse > 0.3 ? COLOR.glowCore : COLOR.glow);
  }
};

// O que depende do tamanho da janela e do bioma, refeito quando mudam. "skyline" é a linha do topo dos chapadões, onde o sol se põe:
// 128 px acima do chão, mais a mesma subida deles (liftShare 0.6)
const createScenery = (view, biome) => {
  const lift = liftFor(view.groundY);
  return {
    biome,
    sky: paintSky(view),
    stars: createStars(view),
    skyline: view.groundY - 128 - Math.round(lift * 0.6),
    layers: biome.layers.map((layer) => ({ ...layer, y: view.groundY - layer.top - Math.round(lift * (layer.liftShare ?? 0)) })),
  };
};
