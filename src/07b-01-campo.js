/* =====================================================================================================
   BIOMA DO CAMPO ABERTO: o Cerrado, com serra, chapadões, vereda de buritis e capim dourado
   ===================================================================================================== */

// --- Carimbos: desenhos pequenos em matriz de letras ------------------------------------------------
// "axis" é a coluna que cai em cima da posição pedida, e a última linha é o pé. Quem carimba diz a cor de cada letra:
//   l luz, m tom do meio, d sombra | s folha seca ou pele, t pele na sombra | g ponto que brilha à noite
//   w branco, b bico e pernas | # olho fechado | . transparente
const STAMPS = deepFreeze({
  // copas de buriti, em quatro tamanhos
  palmL: { axis: 9, rows: [
    '.........l.l.........',
    '.....m.m.lll.l.l.....',
    '....mmmm.lllllll.....',
    '.....mmmmmlllll..l.l.',
    '.m.m..mmmmmlll.lllll.',
    '.mmmm.dmmmmll.lllll..',
    'mmmmmmddmmmmmllllllll',
    '.ddmmmmddmdmmmmlll...',
    '..dddddddddmmmmmmm.l.',
    '.ddd.dddddddmmmmmlll.',
    'dddddddd.dd.dmm.mmlll',
    '.dd.ddd..dd..mmm.mmm.',
    'dd..dd...dd...mmm..mm',
    '.d..d.s..dd..s.mm...m',
    '....d.ss.dd.ss..m....',
    '.......s.dd.s........',
  ] },
  palmM: { axis: 7, rows: [
    '......l.l......',
    '..m.m.ll.l.l...',
    '..mmmm.lllll...',
    'm..mmmmlll..l.l',
    'mmm.dmmmllllll.',
    '.mmmmddmmmlllll',
    '.dddmmdddmmmm..',
    'dddddddddmmmmll',
    '.d.ddd.d.mmm.ml',
    '.d.dd..d..mm..m',
    '...d.s.d.s.m...',
    '.....s.d.s.....',
  ] },
  palmS: { axis: 5, rows: [
    '.....l.l...',
    '.m.m.ll.l..',
    '.mmmmllll..',
    '...mmmll.l.',
    'mmmddmmllll',
    '.dmmddmmml.',
    'dddddddmmll',
    '.d.dd.d.mml',
    '.d.d..d..m.',
  ] },
  palmXS: { axis: 3, rows: [
    '..l.l..',
    '.mlll.l',
    'mmdmlll',
    '.ddmmm.',
    'd..d.ml',
  ] },
  // garça na beira da água
  heron: { axis: 3, rows: [
    '.ww...',
    'bbw...',
    '..w...',
    '..ww..',
    '.dwww.',
    '.dwwww',
    '..dww.',
    '...b..',
    '...b..',
    '...b..',
  ] },
  // cupinzeiros vistos de longe
  moundS: { axis: 3, rows: [
    '..mll..',
    '.dmmll.',
    '.dmgml.',
    'ddmmmll',
    'dgmmgml',
    'ddmmmml',
  ] },
  moundM: { axis: 4, rows: [
    '...mll...',
    '..dmmll..',
    '..dmgml..',
    '.ddmmml..',
    '.dgmmmll.',
    '.dmmgmml.',
    'ddmmmmml.',
    'dgmmmgmll',
    'dddmmmmml',
  ] },
  moundL: { axis: 6, rows: [
    '....mll.....',
    '...dmmll....',
    '...dmgml....',
    '..ddmmml.ll.',
    '..dgmmmldmll',
    '..dmmgmldmgl',
    '.ddmmmmdmmml',
    '.dgmmmmdgmml',
    'ddmmgmmdmmgl',
    'ddmmmmmdmmml',
    'dddmmmmddmmm',
  ] },
  // tatuzinho dormindo na toca
  sleeper: { axis: 11, rows: [
    '.......mmlll..........',
    '.....mmmdlldll........',
    '...mmmmdmldmldl.......',
    '..mmmmmdmldmldll......',
    '.mmmmmdmmldmldlll.s...',
    '.mmmmmdmmdmmdmlll.ss..',
    'dmmmmmdmmdmmdmmlltss..',
    'dmmmmdmmmdmmdmmmstsss.',
    'dmmmmdmmddmmdmmssssss.',
    'ddmmmdmmdmmmdmms##sss.',
    'ddmmddmmdmmddmtsssssss',
    '.ddddddddmddddttssssst',
    '...ddddddddd.ttttttt..',
  ] },
  // pote de cerâmica enterrado e cacos
  pot: { axis: 7, rows: [
    '....mmll......',
    '...dmmmll.....',
    '..mmmmmmlll...',
    '.mdmmdmmdmll..',
    '.dmddmddmdml..',
    'mmmmmmmmmmmll.',
    'dmmmmmmmmmml..',
    '.dmmmmmmmm....',
    '..ddmmmm......',
  ] },
  shardA: { axis: 2, rows: [
    '.mll.',
    'mdmll',
    'dmdm.',
    '.dd..',
  ] },
  shardB: { axis: 2, rows: [
    'mll..',
    'dmdml',
    '.ddm.',
  ] },
});

// --- Serra: a silhueta mais distante ----------------------------------------------------------------

// Crista, ponto a ponto: [x, altura]. O último ponto repete a altura do primeiro, para a camada emendar
const RIDGE = deepFreeze([
  [0, 66], [44, 72], [92, 90], [150, 91], [172, 80], [236, 78], [262, 98], [332, 100], [350, 88], [424, 85],
  [470, 72], [540, 68], [604, 84], [640, 104], [704, 105], [722, 92], [784, 88], [836, 74], [900, 70], [960, 66],
]);

// Encosta lisa sob a crista, que clareia para baixo até sumir na névoa
const paintSerra = (brush) => {
  const tones = [COLOR.farLight, COLOR.haze], hazeFrom = brush.rowAt(100), hazeDepth = 26;
  RIDGE.slice(1).forEach(([toX, toHeight], i) => {
    const [fromX, fromHeight] = RIDGE[i], slope = (toHeight - fromHeight) / (toX - fromX);
    for (let x = fromX; x < toX; x++) {
      const crest = Math.round(brush.rowAt(fromHeight + slope * (x - fromX)));
      for (let y = crest; y < brush.height; y++) {
        const level = (y - hazeFrom) / hazeDepth - slope * 0.4; // o trecho que desce para a direita pega mais luz
        brush.put(x, y, ramp(x, y, level, tones, 0.9));
      }
    }
  });
};

// --- Chapadões e cachoeira --------------------------------------------------------------------------

// Esporões: pontas de chapada que avançam para cá, com topo plano, paredão e talude (a encosta de entulho no pé).
// Do fundo para a frente:
//   left, corner, right  começo, quina e fim do topo; à esquerda da quina é sombra, à direita é luz
//   top, foot            alturas do topo e do pé do talude acima do chão
//   cliff                altura do paredão
//   spread               quanto o talude se espalha para cada lado
//   pale                 fica mais longe, um tom mais claro
const SPURS = deepFreeze([
  { left: 770, corner: 850, right: 1030, top: 97, cliff: 12, foot: 62, spread: 50, pale: true },
  { left: 836, corner: 862, right: 912, top: 95, cliff: 14, foot: 58, spread: 44 },
  { left: 590, corner: 690, right: 790, top: 107, cliff: 15, foot: 64, spread: 44, pale: true },
  { left: 690, corner: 712, right: 752, top: 104, cliff: 16, foot: 58, spread: 40 },
  { left: 548, corner: 576, right: 618, top: 119, cliff: 22, foot: 58, spread: 60 },
  { left: 1066, corner: 1096, right: 1178, top: 111, cliff: 22, foot: 58, spread: 56 },
  { left: 90, corner: 180, right: 330, top: 125, cliff: 20, foot: 72, spread: 60, pale: true },
  { left: 40, corner: 84, right: 168, top: 128, cliff: 27, foot: 60, spread: 50 },
  { left: 304, corner: 334, right: 396, top: 111, cliff: 19, foot: 60, spread: 46 },
  { left: 212, corner: 236, right: 280, top: 126, cliff: 24, foot: 60, spread: 42 },
]);
const CHIPPED_RIM = deepFreeze([9, 5, 5, 2, 2, 1, 1]); // as pontas do topo caem em degraus: quantos pixels em cada coluna
const WATERFALL = deepFreeze({ x: 132, top: 129, height: 30 }); // desce pelo esporão que vai de 40 a 168

// Linha em que o paredão termina em cada coluna: um recorte de arcos irregulares, por onde o talude sobe
const cliffFeet = (brush, { left, right, top, cliff }) => {
  const wall = brush.rowAt(top) + cliff, feet = {};
  for (let x = left, width; x < right; x += width) {
    width = 7 + brush.randomInt(12);
    const depth = 2 + brush.random() * 6;
    for (let i = 0; i < width; i++) feet[x + i] = wall + (Math.abs(i / width - 0.5) * 2 - 0.5) * depth;
  }
  return feet;
};

// Rocha: o topo de pontas quebradas, o paredão liso e o talude em leque, com sulcos que alargam para baixo
const paintRock = (brush, spur, feet, tones) => {
  const { left, corner, right, spread } = spur;
  const top = brush.rowAt(spur.top), wallFoot = top + spur.cliff, screeFoot = brush.rowAt(spur.foot);
  for (let x = left - spread; x < right + spread; x++) {
    const outside = Math.max(left - x, x - right + 1, 0); // distância até o paredão; 0 para quem está nele
    const fan = 1 - (1 - outside / spread) ** 1.7;        // o talude desce íngreme no começo e vai deitando
    const screeTop = Math.round(outside ? wallFoot - 5 + (screeFoot - wallFoot + 5) * fan : feet[x]);
    const rim = outside ? screeTop : top + (CHIPPED_RIM[Math.min(x - left, right - 1 - x)] ?? 0);
    for (let y = rim; y < brush.height; y++) {
      const edge = corner + Math.max(0, y - wallFoot) * 0.3 + 2.2 * Math.sin(y / 4 + corner); // a quina desce torta
      const lit = x < edge ? 0 : 1;
      if (y < screeTop) {
        brush.put(x, y, tones[y === rim ? lit + 1 : lit]); // a beirada do topo é um tom mais clara
        continue;
      }
      const fall = clamp((y - wallFoot) / (screeFoot - wallFoot), 0, 1); // 0 no pé do paredão, 1 no pé do talude
      const groove = Math.sin((x - edge) / (4 + fall * 5) + 0.6) * 0.4;
      brush.put(x, y, ramp(x, y, 0.45 + lit * 0.9 + groove + fall * fall * 1.8, tones, 0.55)); // clareia no pé, com a névoa
    }
  }
};

// Fendas no paredão, em grupos: riscos tortos de sombra, com a quina ao lado iluminada
const paintClefts = (brush, { left, corner, right, top, cliff }, feet, tones) => {
  for (let start = left + 5; start < right - 5; start += brush.chance(0.6) ? 3 + brush.randomInt(4) : 11 + brush.randomInt(18)) {
    const from = brush.rowAt(top) + (brush.chance(0.45) ? 0 : 2 + brush.randomInt(cliff * 0.5)); // quase metade nasce no topo
    const to = feet[start] - brush.randomInt(7), thickness = 1 + brush.randomInt(2.5);
    for (let y = from, x = start; y < to; y++) {
      if (brush.chance(0.18)) x += brush.chance(0.5) ? -1 : 1;
      const width = y > to - 6 ? 1 : thickness; // termina fina
      for (let i = 0; i < width; i++) brush.put(x + i, y, tones[0]);
      brush.put(x - 1, y, tones[x < corner ? 1 : 2]);
    }
  }
};

// Mata: uma faixa de copas no pé do paredão e arvoredo ralo no topo
const paintCliffWoods = (brush, { left, corner, right, top }, feet, tones) => {
  for (let x = left; x < right; x += 2 + brush.randomInt(5)) {
    const y = feet[x] + brush.randomInt(4), radius = 1 + brush.random() * 1.6;
    brush.disc(x, y + 1, radius, tones[0]);
    brush.disc(x + 1, y, radius - 0.9, tones[x < corner ? 0 : 1]);
  }
  for (let start = left + 8; start < right - 10; start += 6 + brush.randomInt(26)) {
    const count = 3 + brush.randomInt(7), color = tones[start < corner ? 0 : 1];
    for (let i = 0; i < count; i++) {
      const height = count > 5 && i > 1 && i < count - 1 ? 3 : 2; // nos grupos grandes o meio é mais alto
      for (let k = 0; k < height; k++) brush.put(start + i, brush.rowAt(top) - k, color);
    }
  }
};

// Cachoeira: garganta escura no paredão, dois saltos, névoa no pé e um riacho que se perde na mata
const paintWaterfall = (brush) => {
  const { x, height } = WATERFALL, top = brush.rowAt(WATERFALL.top), bottom = top + height;
  const { farDark, far, haze, waterfall: water } = COLOR;
  const gorge = [farDark, farDark, farDark, water, water, haze, far, far]; // as cores de um lado ao outro
  for (let k = 0; k < height; k++) {
    const ledge = k > height * 0.55 ? 2 : 0; // o segundo salto cai 2 px mais para a direita
    gorge.forEach((color, i) => brush.put(x - 3 + i + ledge, top + k, color));
  }
  for (let k = 0; k < 26; k++) brush.put(x + 2 + 3 * Math.sin(k / 3.5) + k * 0.3, bottom + k, water); // o riacho
  const spray = [[-3, 1, 1.5, haze], [6, 0, 2, haze], [2, 1, 2.5, haze], [0, 0, 1, water], [3, -1, 1.5, water], [5, 1, 1, water]];
  for (const [across, down, radius, color] of spray) brush.disc(x + across, bottom + down, radius, color);
};

// A camada inteira: um esporão por vez, com rocha, fendas e mata, e a cachoeira por cima
const paintChapadoes = (brush) => {
  const near = [COLOR.farDark, COLOR.far, COLOR.farLight, COLOR.haze]; // da sombra para a luz
  const away = [COLOR.far, COLOR.farLight, COLOR.haze, COLOR.haze];
  for (const spur of SPURS) {
    const tones = spur.pale ? away : near, feet = cliffFeet(brush, spur);
    paintRock(brush, spur, feet, tones);
    paintClefts(brush, spur, feet, tones);
    paintCliffWoods(brush, spur, feet, tones);
  }
  paintWaterfall(brush);
};

// --- Morros arredondados e matas --------------------------------------------------------------------

// Morros de trás e da frente: [x do centro, meia largura, altura a partir de HILL_BASE]
const HILLS_AWAY = deepFreeze([
  [90, 84, 36], [176, 70, 28], [410, 112, 38], [530, 70, 27], [724, 92, 33], [960, 120, 39], [1064, 74, 29],
]);
const HILLS_NEAR = deepFreeze([
  [24, 90, 25], [244, 84, 28], [338, 60, 21], [606, 110, 32], [862, 84, 23], [908, 52, 18], [1104, 62, 21],
]);
const HILL_BASE = 56; // altura do pé dos morros acima do chão

// Matas de beira d'água ao longe: [x da primeira árvore, altura do pé acima do chão, quantas árvores]
const WOODS = deepFreeze([
  [104, 71, 7], [292, 74, 9], [392, 71, 4], [476, 73, 8], [690, 74, 5], [764, 71, 10], [930, 73, 4], [1040, 72, 7],
]);
const WOODS_GAP = 6; // distância entre uma árvore e outra

// Morro: meia esfera achatada, mais clara quanto mais a encosta está virada para a direita, para cima e para a frente
const paintHill = (brush, [centerX, halfWidth, height], tones) => {
  const base = brush.rowAt(HILL_BASE);
  for (let i = -halfWidth; i <= halfWidth; i++) {
    const x = centerX + i, across = i / halfWidth;
    const top = base - Math.round(height * (1 - across * across) ** 0.9);
    for (let y = top; y < brush.height; y++) {
      const up = clamp((base - y) / height, 0, 1), front = Math.sqrt(Math.max(0, 1 - across * across - up * up));
      const light = across * 0.7 + up * 0.5 + front * 0.5;
      brush.put(x, y, ramp(x, y, light * 2.7 + 0.35, tones, 0.45));
    }
  }
};

// Mata: buritis miúdos atrás, uma fileira de copas na frente e a margem embaixo
const paintWood = (brush, [left, altitude, count]) => {
  const foot = brush.rowAt(altitude), right = left + count * WOODS_GAP, leaf = [COLOR.hill, COLOR.hillDark, COLOR.tree];
  for (let i = brush.randomInt(3); i < count; i += 2 + brush.randomInt(4)) {
    paintPalm(brush, 'palmXS', left + i * WOODS_GAP, foot, 8 + brush.randomInt(7), leaf);
  }
  for (let i = 0; i < count; i++) {
    const radiusY = 2 + brush.randomInt(3), x = left + i * WOODS_GAP + brush.randomInt(3);
    paintFoliage(brush, x, foot - radiusY - 1, 4 + brush.randomInt(3), radiusY, leaf, { tuft: 1.4 });
  }
  brush.line(left + 1, right - 6, foot - 2, COLOR.tree);
  brush.line(left + 1, right - 6, foot - 1, COLOR.tree);
  brush.line(left - 2, right, foot, COLOR.hillDark);
  brush.line(left - 4, right + 2, foot + 1, COLOR.hill);
};

// A camada inteira: os morros de trás, apagados pela névoa, os da frente e as matas
const paintMorros = (brush) => {
  HILLS_AWAY.forEach((hill) => paintHill(brush, hill, [COLOR.far, COLOR.farLight, COLOR.mist]));
  HILLS_NEAR.forEach((hill) => paintHill(brush, hill, [COLOR.hillDark, COLOR.hill, COLOR.hillLight]));
  WOODS.forEach((wood) => paintWood(brush, wood));
};

// --- Vereda: buritis e espelho d'água ---------------------------------------------------------------

const SHORE = 69; // altura da beira da água acima do chão

// Moitas na margem: [x, raio na horizontal, raio na vertical]
const BUSHES = deepFreeze([
  [36, 9, 4], [120, 14, 6], [176, 7, 3], [296, 18, 7], [318, 10, 5], [440, 8, 3], [560, 20, 8], [584, 12, 6],
  [640, 8, 4], [800, 12, 5], [930, 22, 8], [960, 14, 6], [1090, 8, 3], [1230, 14, 6], [1300, 8, 4],
]);
// Buritis, por tamanho da copa: [x, altura do tronco]
const PALMS = deepFreeze({
  palmS: [[97, 14], [152, 11], [214, 10], [282, 12], [700, 11], [770, 13], [1024, 11], [1196, 11]],
  palmM: [[60, 18], [230, 17], [268, 22], [345, 15], [520, 16], [716, 18], [754, 21], [820, 13], [1010, 17], [1182, 16]],
  palmL: [[80, 27], [142, 20], [248, 29], [536, 23], [736, 28], [1160, 25], [1260, 19]],
});
// Grupos de aguapés: [x, distância da margem, quantas folhas]
const LILIES = deepFreeze([
  [20, 12, 5], [176, 15, 7], [392, 9, 4], [430, 17, 8], [610, 13, 6], [660, 20, 7],
  [872, 10, 5], [900, 18, 9], [1090, 14, 7], [1120, 24, 8], [1310, 16, 6],
]);
const HERONS = deepFreeze([401, 1103]); // x de cada garça

// Que cor cada coisa da margem ganha no reflexo; o que não está aqui reflete o céu
const REFLECTIONS = new Map([
  [COLOR.treeLight, COLOR.hill], [COLOR.tree, COLOR.hillDark], [COLOR.treeDark, COLOR.hillDark],
  [COLOR.fieldDark, COLOR.hill], [COLOR.hill, COLOR.hillLight], [COLOR.hillLight, COLOR.hillLight],
]);
const SWAY = deepFreeze([0, 0, 1, 1, 0, 0, -1, -1]); // quanto o reflexo balança para o lado, linha a linha

// Margem de grama, de altura irregular, com capim mais escuro na beira
const paintBank = (brush, shore) => {
  const relief = waves(brush.width, [3, 2, 0.1], [7, 1.2, 0.4], [19, 0.6]);
  const reeds = grassHeights(brush, ['1121', '123121', '1', '11', '2132', '111']);
  for (let x = 0; x < brush.width; x++) {
    for (let y = Math.round(shore - 3 - relief[x]); y < shore; y++) {
      brush.put(x, y, shore - y <= reeds[x] ? COLOR.hill : COLOR.hillLight);
    }
  }
};

// Moitas e, na frente delas, os buritis
const paintGrove = (brush, shore) => {
  const leaf = [COLOR.treeLight, COLOR.tree, COLOR.treeDark];
  for (const [x, radiusX, radiusY] of BUSHES) paintFoliage(brush, x, shore - radiusY * 0.7, radiusX, radiusY, leaf, { tuft: 2 });
  for (const [size, places] of Object.entries(PALMS)) {
    for (const [x, trunk] of places) paintPalm(brush, size, x, shore, trunk, [...leaf, COLOR.fieldDark]);
  }
};

// Espelho d'água: o céu e a margem de ponta-cabeça, cortados por marolas que aumentam perto de nós
const paintPond = (brush, shore) => {
  const swell = waves(brush.width, [37, 1], [61, 0.7]), sky = [COLOR.sky5, COLOR.sky4, COLOR.sky3, COLOR.sky2];
  brush.line(0, brush.width - 1, shore, COLOR.hillDark);
  for (let row = 1; shore + row < brush.height; row++) {
    const calmLimit = row % 4 === 3 ? 0.2 : 1.55 - row * 0.03; // uma linha em cada quatro é bem mais agitada
    const sway = row > 5 ? SWAY[row % SWAY.length] : 0;
    for (let x = 0; x < brush.width; x++) {
      const wave = swell[(x + row * 41) % brush.width]; // a mesma ondulação, deslocada a cada linha
      const calm = row < 3 || wave < calmLimit, glints = row > 5 && row % 5 === 3 && wave > 1.5;
      const reflected = calm && REFLECTIONS.get(brush.get(x + sway, shore - 1 - row));
      const water = reflected || ramp(x, shore + row, 0.4 + row / 9, sky, 0.5);
      brush.put(x, shore + row, glints ? COLOR.waterfall : water);
    }
  }
};

// Aguapés: folhas deitadas na água, com sombra embaixo, ponta clara e uma flor em cada cinco
const paintLilies = (brush, shore) => {
  for (const [centerX, distance, count] of LILIES) {
    for (let i = 0; i < count; i++) {
      const length = 2 + brush.randomInt(4);
      const x = centerX + brush.jitter(count * 6), y = shore + distance + brush.jitter(count * 0.7);
      brush.line(x, x + length - 2, y + 1, COLOR.hillDark);
      brush.line(x, x + length, y, COLOR.hill);
      brush.put(x + length, y, COLOR.hillLight);
      if (brush.chance(0.2)) brush.put(x + 1, y - 1, COLOR.bloom);
    }
  }
};

// A camada inteira: a margem com as plantas, a água, os aguapés e as garças
const paintVereda = (brush) => {
  const shore = brush.rowAt(SHORE);
  paintBank(brush, shore);
  paintGrove(brush, shore);
  paintPond(brush, shore); // depois das plantas, porque reflete o que já está pintado
  paintLilies(brush, shore);
  for (const x of HERONS) brush.stamp('heron', x, shore + 4, { w: COLOR.white, d: COLOR.farLight, b: COLOR.ipeDark });
};

// Cores de água aberta, o único lugar em que um brilho aparece
const WATER_COLORS = new Set([COLOR.sky2, COLOR.sky3, COLOR.sky4, COLOR.sky5]);

// A cada quadro: brilhos que piscam na água. Metade deles se junta embaixo do sol ou da lua
const glintWater = (frame, { view, rowAt, skyline, phase, time }) => {
  const firstRow = rowAt(SHORE) + 1, rows = 34; // só nas 34 linhas de água mais perto da margem
  const [sun, moon] = LIGHTS.map((light) => placeLight(light, view, skyline, phase));
  const lightX = (sun.height > moon.height ? sun : moon).x;
  for (let i = 0; i < 26; i++) {
    const beat = time * 1.4 + i * 0.37; // cada brilho pisca no seu compasso e muda de lugar a cada batida
    if (beat % 1 > 0.7) continue;
    const rng = createRng(i * 131 + Math.floor(beat) * 17);
    const row = Math.floor(rng() * rows), length = 2 + Math.floor(rng() * 5);
    const x = Math.floor(i % 2 ? lightX + (rng() - 0.5) * (8 + row * 1.2) : rng() * view.width); // o facho alarga para baixo
    for (let k = 0; k < length; k++) {
      if (WATER_COLORS.has(frame.get(x + k, firstRow + row))) frame.set(x + k, firstRow + row, COLOR.waterfall);
    }
  }
};

// --- Campo de capim dourado -------------------------------------------------------------------------

const FIELD_FOOT = 5; // altura em que o campo encosta no chão da frente e escurece

// Touceiras de capim: cada algarismo é a altura de uma folha
const TUFTS = deepFreeze(['1246354231', '13574653', '12354765342', '2465321', '135246753421']);

// Árvores, medidas a partir do pé (y negativo é para cima): galhos com a grossura [no começo, na ponta] e os pontos [x, y]
// por onde passam; copas em elipses [x, y, raio na horizontal, raio na vertical]
const TREES = deepFreeze({
  crooked: {
    limbs: [
      { width: [4, 2], path: [[0, 0], [-3, -6], [1, -12], [-2, -19], [3, -27], [5, -33]] },
      { width: [2, 1], path: [[-2, -7], [-9, -12], [-12, -19]] },
      { width: [3, 1], path: [[1, -13], [8, -17], [14, -25]] },
      { width: [2, 1], path: [[-2, -19], [-7, -25], [-8, -31]] },
    ],
    crowns: [[-13, -22, 7, 5], [15, -28, 8, 6], [-8, -35, 8, 6], [5, -39, 9, 6]],
  },
  shrub: {
    limbs: [
      { width: [3, 2], path: [[0, 0], [3, -5], [0, -10], [4, -16]] },
      { width: [2, 1], path: [[1, -8], [-5, -12], [-7, -17]] },
      { width: [2, 1], path: [[2, -11], [9, -14]] },
    ],
    crowns: [[-8, -20, 6, 5], [5, -21, 7, 6], [12, -16, 5, 4]],
  },
  ipe: {
    limbs: [
      { width: [3, 2], path: [[0, 0], [1, -9], [-1, -17], [1, -26]] },
      { width: [2, 1], path: [[0, -15], [-7, -22], [-10, -28]] },
      { width: [2, 1], path: [[0, -17], [8, -23], [12, -29]] },
    ],
    crowns: [[-11, -28, 8, 6], [14, -29, 7, 5], [-5, -36, 9, 6], [8, -37, 9, 6], [1, -31, 9, 6], [2, -43, 7, 4]],
  },
});

// O que há no campo, do fundo para a frente: [árvore de TREES ou cupinzeiro de STAMPS, x, altura do pé acima do chão]
const PLANTS = deepFreeze([
  ['crooked', 70, 38], ['crooked', 560, 38], ['ipe', 990, 38], ['moundS', 128, 36], ['moundS', 416, 36], ['moundM', 425, 35],
  ['moundS', 742, 36], ['moundM', 930, 35], ['moundM', 1160, 35], ['shrub', 206, 34], ['ipe', 340, 33], ['shrub', 604, 34],
  ['crooked', 800, 33], ['shrub', 1034, 33], ['moundL', 24, 28], ['moundS', 36, 27], ['moundL', 688, 28], ['moundS', 701, 27],
  ['moundM', 1100, 28], ['moundS', 1110, 27], ['moundL', 262, 20], ['moundM', 500, 21], ['moundL', 884, 20],
]);

// Capim-dourado: hastes finas com flor em estrela na beira de trás do campo, em grupos
const paintFlowerStalks = (brush) => {
  for (let x = 6; x < brush.width; x += brush.chance(0.7) ? 3 + brush.randomInt(6) : 40 + brush.randomInt(60)) {
    const tip = brush.rowAt(48 + brush.randomInt(6));
    brush.limb([[x, brush.rowAt(42)], [x, tip + 3], [x - 2, tip]], 1, 1, COLOR.field);
    brush.put(x - 2, tip, COLOR.fieldLight);
    brush.put(x - 3, tip, COLOR.ipe);
    brush.put(x - 2, tip - 1, COLOR.ipe);
  }
};

// Uma fileira de touceiras com o pé na linha "y": folhas vergadas para a esquerda, claras na ponta e escuras embaixo.
// "gap" é a distância até a fileira seguinte; onde o vento abre o capim, a parte clara cresce
const paintGrassRow = (brush, row, y, gap) => {
  const { width } = brush, blades = grassHeights(brush, TUFTS), fieldFoot = brush.rowAt(FIELD_FOOT);
  const relief = waves(width, [5, 1.6, row * 0.3], [2, 1.5, row * 0.4]);
  const wind = waves(width, [4, 0.6, row * 0.17], [9, 0.4, row * 0.29]);
  for (let x = 0; x < width; x++) {
    const root = Math.round(y + relief[x]);
    for (let line = root - 13; line < root + gap + 9; line++) { // de acima da folha mais alta até debaixo da próxima fileira
      const height = root - line, lean = height > 0 ? Math.round(height * height * 0.05) : 0; // a ponta verga mais que o pé
      const column = (x + lean) % width, blade = blades[column], gust = wind[column];
      const depth = blade * (0.6 + row * 0.13) * (1 + gust * 0.35) - height; // distância até a ponta da folha
      if (depth < 0) continue;
      const isFoot = line > fieldFoot ? 1 : 0;
      const lit = gap * (0.75 + gust * 0.45) + (blade % 3) * 1.5 - isFoot * 9; // até esta profundidade é claro...
      const shaded = lit + gap * 0.5 + (blade % 2) * 2 + isFoot * 6;           // ...e a partir desta, escuro
      brush.put(x, line, depth < lit ? COLOR.fieldLight : depth < shaded ? COLOR.field : COLOR.fieldDark);
    }
  }
};

// Árvore: galhos, copas e, debaixo do ipê, um tapete de flores caídas
const paintTree = (brush, kind, x, foot) => {
  const { limbs, crowns } = TREES[kind], blooming = kind === 'ipe';
  const leaf = blooming ? [COLOR.ipeLight, COLOR.ipe, COLOR.ipeDark] : [COLOR.treeLight, COLOR.tree, COLOR.treeDark];
  for (const { width: [start, end], path } of limbs) {
    brush.limb(path.map(([across, down]) => [x + across, foot + down]), start, end, COLOR.fieldDark, COLOR.treeDark);
  }
  for (const [across, down, radiusX, radiusY] of crowns) {
    paintFoliage(brush, x + across, foot + down, radiusX, radiusY, leaf, { shine: blooming ? 0.2 : 0 });
  }
  const petals = blooming ? 40 : 0;
  for (let i = 0; i < petals; i++) {
    const across = (brush.random() + brush.random() - 1) * 22; // somar dois sorteios junta mais flores perto do tronco
    brush.put(x + across, foot - 2 + brush.random() * 5, i % 2 ? COLOR.ipeLight : COLOR.ipe);
  }
};

// Cupinzeiro ao longe, com luzinhas em volta: de dia elas se confundem com o capim, à noite brilham
const paintMound = (brush, kind, x, foot) => {
  brush.stamp(kind, x, foot, { l: COLOR.logLight, m: COLOR.fieldDark, d: COLOR.mound, g: COLOR.spark });
  for (let i = 0; i < 5; i++) brush.put(x + brush.jitter(34), foot - 4 + brush.random() * 9, COLOR.spark);
};

// Uma árvore ou um cupinzeiro da lista: sombra no capim para a esquerda, o desenho e uma touceira na frente do pé
const paintPlant = (brush, [kind, x, altitude]) => {
  const foot = brush.rowAt(altitude), isTree = kind in TREES;
  for (let i = isTree ? 17 : 11; i > 0; i--) brush.put(x - i, foot + (i % 3 ? 1 : 2), COLOR.field);
  if (isTree) paintTree(brush, kind, x, foot);
  else paintMound(brush, kind, x, foot);
  [...TUFTS[x % TUFTS.length]].forEach((digit, i) => {
    const height = Number(digit) * (isTree ? 0.6 : 0.3);
    for (let k = 0; k < height; k++) brush.put(x - 5 + i, foot + 1 - k, isTree && k < 2 ? COLOR.field : COLOR.fieldLight);
  });
};

// A camada inteira: fileiras de capim, árvores e cupinzeiros, e mais luzinhas espalhadas
const paintCampo = (brush) => {
  paintFlowerStalks(brush);
  let y = brush.rowAt(43), gap = 5;
  for (let row = 0; y < brush.height; row++) { // cada fileira cobre o pé da anterior; mais perto de nós, são mais espaçadas
    paintGrassRow(brush, row, y, gap);
    y += gap;
    gap += 1.5;
  }
  PLANTS.forEach((plant) => paintPlant(brush, plant));
  for (let i = 0; i < 80; i++) brush.put(brush.randomInt(brush.width), brush.rowAt(10 + brush.randomInt(30)), COLOR.spark);
};

// A cada quadro: vento, em faixas de luz que correm pelo capim. A rajada só depende da diagonal, então basta calcular uma
// linha e deslocá-la a cada fileira
const blowWind = (frame, { rowAt, scroll, time }) => {
  const from = 44, rows = from - FIELD_FOOT, firstRow = rowAt(from), slant = 1.6; // desta altura até o pé do campo
  const gusts = Array.from({ length: frame.width + Math.ceil(rows * slant) }, (_, i) => {
    const along = i + scroll;
    return Math.sin(along * 0.045 - time * 2.1) + Math.sin(along * 0.017 - time * 1.3) > 1.35;
  });
  for (let row = 0; row < rows && firstRow + row < frame.height; row++) {
    const shift = Math.floor((rows - row) * slant), line = (firstRow + row) * frame.width;
    for (let x = 0; x < frame.width; x++) {
      if (gusts[x + shift] && frame.pixels[line + x] === COLOR.field) frame.pixels[line + x] = COLOR.fieldLight;
    }
  }
};

// --- Chão e subsolo ---------------------------------------------------------------------------------
// Nesta parte as medidas são de fundura, abaixo da linha do chão. O subsolo só aparece inteiro no celular em pé e tem pouco
// contraste de propósito, porque os botões ficam por cima dele.

// Raízes: [x, comprimento, grossura]
const ROOTS = deepFreeze([
  [96, 190, 5], [118, 52, 2], [330, 30, 2], [446, 44, 2], [700, 130, 4],
  [724, 36, 2], [902, 220, 5], [930, 46, 2], [1040, 30, 2], [1200, 90, 3],
]);
const CRACKS = deepFreeze([200, 392, 560, 640, 838, 985, 1130]); // x de cada rachadura na beira
// Cerâmica enterrada: [desenho de STAMPS, x, fundura]
const POTTERY = deepFreeze([
  ['pot', 777, 86], ['shardA', 790, 91], ['shardB', 754, 94], ['shardB', 242, 172], ['pot', 1157, 188], ['shardA', 1172, 189],
]);

// Quartzo enterrado, sozinho ou em par, e a linha de pedras entre as duas camadas do fundo. Nada disso fica logo abaixo do capim:
// aquela faixa se repete no alto dos paredões
const paintBuriedStones = (brush, deep) => {
  const quartz = [COLOR.rockLight, COLOR.rock, COLOR.rockDark], stone = [COLOR.soil, COLOR.soilDark, COLOR.burrow];
  for (let x = 30 + brush.randomInt(40); x < brush.width - 20; x += 40 + brush.randomInt(80)) {
    const y = GROUND_LINE + 25 + brush.randomInt(20);
    paintLump(brush, x, y, 2 + brush.randomInt(3), 1 + brush.randomInt(2), quartz);
    if (brush.chance(0.6)) paintLump(brush, x + 8 + brush.randomInt(4), y + 2 + brush.randomInt(4), 2, 1, quartz);
  }
  for (let x = 0; x < brush.width; x += brush.chance(0.6) ? 7 + brush.randomInt(8) : 40 + brush.randomInt(60)) {
    paintLump(brush, x, GROUND_LINE + 116 - deep[x] + brush.randomInt(5), 2 + brush.randomInt(4), 1 + brush.randomInt(3), stone);
  }
};

// A textura inteira: a terra, o que está enterrado nela e, por cima, a borda de capim
const paintChao = (brush) => {
  const shallow = waves(brush.width, [6, 2.5, 0.2], [17, 1.8, 0.5], [41, 1]);
  const deep = waves(brush.width, [3, 9, 0.3], [8, 5, 0.1], [29, 1.5]);
  paintStrata(brush, shallow, deep);
  paintClods(brush);
  paintBuriedStones(brush, deep);
  for (const [x, length, width] of ROOTS) paintRoot(brush, { x, depth: 5, length, width });
  for (const [name, x, depth] of POTTERY) {
    brush.stamp(name, x, GROUND_LINE + depth, { l: COLOR.moundLight, m: COLOR.mound, d: COLOR.moundDark });
  }
  CRACKS.forEach((x) => paintCrack(brush, x));
  paintTurf(brush);
  paintFlowers(brush);
};

// Parede do fundo das grutas de terra: escura e lisa, com torrões quase apagados e raízes finas
const paintSoilWall = (brush) => {
  for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) brush.put(x, y, COLOR.burrow);
  for (let i = 0; i < 130; i++) {
    const x = brush.randomInt(brush.width), y = 6 + brush.randomInt(brush.height - 12);
    paintLump(brush, x, y, 3 + brush.randomInt(5), 2 + brush.randomInt(3), [COLOR.soilDeep, 0, 0]);
  }
};

// --- Enfeites que nascem sozinhos pelo mapa ---------------------------------------------------------

// Touceira: folhas que saem do mesmo pé e se abrem, as do meio mais altas
const paintTuft = (pen, x, row, tones, tall) => {
  const blades = 5 + pen.randomInt(5);
  for (let i = 0; i < blades; i++) {
    const side = (i / (blades - 1)) * 2 - 1, height = tall * (1 - Math.abs(side) * 0.45) * (0.75 + pen.random() * 0.4);
    for (let k = 0; k < height; k++) {
      const share = k / height;
      pen.put(x + side * (1.5 + share * share * tall * 0.75), row - k, tones[share > 0.72 ? 0 : share > 0.3 ? 1 : 2]);
    }
  }
};

// Chuveirinho: hastes finas que saem de um ponto só, cada uma com um pompom branco na ponta
const paintSparkler = (pen, x, row) => {
  const foot = row - 6 - pen.randomInt(5);
  for (let k = 0; k < row - foot; k++) pen.put(x, row - k, COLOR.grassDark);
  for (let angle = -1.2; angle <= 1.2; angle += 0.4) {
    const reach = 7 + pen.randomInt(4), tipX = x + Math.sin(angle) * reach, tipY = foot - Math.cos(angle) * reach;
    pen.limb([[x, foot], [tipX, tipY]], 1, 1, COLOR.grass, COLOR.grass);
    pen.put(tipX, tipY, COLOR.white); pen.put(tipX + 1, tipY, COLOR.white); pen.put(tipX, tipY - 1, COLOR.cloudLight);
  }
};

// Raiz que fura o teto da gruta e desce torcida
const paintHangingRoot = (pen, x, row) => {
  const length = 10 + pen.randomInt(24), sway = pen.random() * 6;
  for (let k = 0; k < length; k++) {
    const column = x + Math.sin(k / 5 + sway) * (1 + k / 12);
    pen.put(column, row + k, k < 3 ? COLOR.soilLight : COLOR.soil);
    if (k < length * 0.5) pen.put(column + 1, row + k, COLOR.soilLight);
  }
};

// Moita: três cachos de folha, o do meio na frente
const paintThicket = (pen, x, row) => {
  for (const [shift, radius] of [[-9, 7], [8, 6], [0, 9]]) {
    paintFoliage(pen, x + shift, row - radius + 2, radius + 3, radius, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark]);
  }
};

const CERRADO_TRIMS = [
  { on: 'top', every: 58, odds: 0.62, reach: 16, paint: (pen, x, row) => paintTuft(pen, x, row, pen.chance(0.35)
    ? [COLOR.fieldLight, COLOR.field, COLOR.fieldDark] : [COLOR.grassLight, COLOR.grass, COLOR.grassDark], 8 + pen.randomInt(8)) },
  { on: 'top', every: 210, odds: 0.55, reach: 40, paint: (pen, x, row) => {
    for (let i = 0, count = 2 + pen.randomInt(3); i < count; i++) paintSparkler(pen, x + i * 13 - count * 6, row);
  } },
  { on: 'top', every: 340, odds: 0.6, reach: 34, paint: paintThicket },
  { on: 'roof', every: 37, odds: 0.7, reach: 10, room: 34, paint: paintHangingRoot },
  { on: 'floor', every: 64, odds: 0.6, reach: 12, paint: (pen, x, row) => {
    for (let i = 0; i < 3; i++) {
      paintLump(pen, x + i * 6 - 6, row - 1, 2 + pen.randomInt(3), 1 + pen.randomInt(2), [COLOR.rockLight, COLOR.rock, COLOR.rockDark]);
    }
  } },
];
