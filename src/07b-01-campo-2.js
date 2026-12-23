/* =====================================================================================================
   BIOMA DO CAMPO ABERTO, segunda parte: os desenhos soltos do mapa, que são as árvores em que se sobe, o cupinzeiro gigante, o
   canastra e o que há dentro da terra
   ===================================================================================================== */

// --- Árvores -----------------------------------------------------------------------------------------------
// Os tons vão da luz para a sombra. A luz entra pelo alto, à direita

const CERRADO_BARK = [COLOR.logLight, COLOR.log, COLOR.logDark];
const PETALS = [COLOR.ipeLight, COLOR.ipe, COLOR.ipeDark, COLOR.extra1];
const PEQUI_LEAVES = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark, COLOR.extra2];

// Curva mansa que passa por todos os pontos, de 1 em 1 px: [x, y, quanto do caminho já andou]
const curveThrough = (points) => points.slice(1).flatMap((to, i) => {
  const from = points[i], before = points[i - 1] ?? from, after = points[i + 2] ?? to;
  const steps = Math.ceil(Math.hypot(to[0] - from[0], to[1] - from[1]));
  const bend = (axis, t) => 0.5 * (2 * from[axis] + (to[axis] - before[axis]) * t
    + (2 * before[axis] - 5 * from[axis] + 4 * to[axis] - after[axis]) * t * t
    + (3 * from[axis] - before[axis] - 3 * to[axis] + after[axis]) * t ** 3);
  return Array.from({ length: steps }, (_, step) => {
    const t = step / steps;
    return [bend(0, t), bend(1, t), (i + t) / (points.length - 1)];
  });
});

// Galho ou tronco roliço, em qualquer direção, com a casca grossa e rachada das árvores do cerrado
const paintBough = (brush, points, start, end, { cracks = 0.3 } = {}) => {
  const [light, middle, dark] = CERRADO_BARK, path = curveThrough(points), radiusAt = (along) => lerp(start, end, along) / 2;
  const coats = [[dark, 1, 0, 0], [middle, 0.8, 0.2, 0.14], [light, 0.3, 0.52, 0.3]]; // cor, tamanho e deslocamento para a luz
  for (const [color, size, across, up] of coats) for (const [x, y, along] of path) {
    const radius = radiusAt(along);
    if (color !== light || radius > 1.6) brush.disc(x + radius * across, y - radius * up, Math.max(0.4, radius * size - 0.4), color);
  }
  path.forEach(([x, y, along], i) => {
    const next = path[i + 5], radius = radiusAt(along);
    if (!next || radius < 3 || !brush.chance(cracks)) return;
    const length = 3 + brush.randomInt(5), side = brush.jitter(1.5) * radius, reach = Math.hypot(next[0] - x, next[1] - y) || 1;
    const [ahead, down] = [(next[0] - x) / reach, (next[1] - y) / reach];
    for (let k = 0; k < length; k++) {
      brush.put(x - down * side + ahead * k, y + ahead * side + down * k, dark);
      if (k % 2) brush.put(x - down * side + ahead * k + 1, y + ahead * side + down * k, light);
    }
  });
};

// Copa em cachos, do alto para baixo, cada um com a sua luz: os de cima pegam sol, os de baixo ficam à sombra deles
const paintCrown = (brush, x, y, radiusX, radiusY, [first, second, third, last], { size = 13 } = {}) => {
  const count = Math.ceil((radiusX * radiusY * 2.6) / (size * size)), turn = brush.random() * 6;
  const clumps = Array.from({ length: count }, (_, i) => {
    const angle = turn + i * 2.39996, reach = Math.sqrt((i + 0.5) / count); // espalhados por igual
    return [Math.cos(angle) * reach, Math.sin(angle) * reach];
  }).sort((a, b) => a[1] - b[1]);
  for (const [across, down] of clumps) {
    const light = across * 0.45 - down * 0.75 + brush.jitter(0.5), wide = size * (0.8 + brush.random() * 0.45);
    paintFoliage(brush, x + across * (radiusX - wide * 0.6), y + down * (radiusY - wide * 0.4), wide, wide * 0.62,
      light > -0.3 ? [first, second, third] : [second, third, last], { tuft: 2, shine: light * 0.35 });
  }
};

// Raízes que seguram o pé no chão
const paintRootFoot = (brush, middle, foot, reach) => {
  for (const side of [-1, 1]) for (const [far, tall, thick] of [[1, 9, 7], [0.55, 16, 9]]) {
    paintBough(brush, [[middle + side * reach * 0.2, foot - tall], [middle + side * reach * 0.55 * far, foot - tall * 0.4],
      [middle + side * reach * far, foot + 1]], thick, 3, { cracks: 0 });
  }
};

// Ipê-amarelo em flor, sem uma folha: tronco torto, galhos abertos e cachos de flor na ponta de cada um. As copas ficam em volta das
// alturas em que há galho de verdade para pisar
const paintGreatIpe = (brush) => {
  const { width, height } = brush, foot = height - 1, middle = width / 2, at = ([across, up]) => [middle + across, foot - up];
  const crown = (across, up, radiusX, radiusY, look) => paintCrown(brush, middle + across, foot - up, radiusX, radiusY, PETALS, look);
  const bough = (points, start, end, look) => paintBough(brush, points.map(at), start, end, look);
  [[-102, 246, 46, 26], [86, 284, 58, 30], [4, 298, 54, 28], [-34, 336, 66, 30], [-56, 178, 54, 27], [126, 206, 54, 28], [18, 246, 48, 20]]
    .forEach((place) => crown(...place)); // o fundo da copa
  paintRootFoot(brush, middle, foot, 30);
  bough([[-2, 130], [-26, 144], [-62, 150], [-98, 168]], 12, 4);
  bough([[4, 150], [36, 172], [84, 180], [150, 188]], 12, 4);
  bough([[-2, 206], [-34, 232], [-84, 238]], 9, 3);
  bough([[4, 226], [36, 256], [78, 272]], 9, 3);
  bough([[0, 0], [-8, 48], [8, 104], [2, 160], [-6, 220], [4, 268], [-14, 318]], 27, 7, { cracks: 0.5 });
  [[-30, 166, 24, 12], [-86, 178, 26, 14], [96, 196, 28, 13], [152, 202, 24, 12], [-76, 254, 30, 15], [16, 258, 36, 13],
    [96, 298, 34, 16], [-58, 326, 36, 16], [6, 332, 38, 17]].forEach((place) => crown(...place, { size: 10 })); // e a frente dela
  for (let i = 0; i < 70; i++) { // flor virada para o sol
    const x = brush.randomInt(width), y = brush.randomInt(height * 0.62), under = brush.get(x, y);
    if (under === COLOR.ipeLight) { brush.put(x, y, COLOR.canaryLight); brush.put(x + 1, y, COLOR.canaryLight); }
  }
};

// Tapete de flores caídas embaixo dele, mais fechado perto do tronco
const paintPetalRug = (brush) => {
  const { width, height } = brush;
  for (let i = 0; i < 190; i++) {
    const x = width / 2 + (brush.random() + brush.random() - 1) * width * 0.5, y = height - 1 - brush.randomInt(4);
    brush.put(x, y, brush.chance(0.5) ? COLOR.ipeLight : COLOR.ipe);
    if (brush.chance(0.5)) brush.put(x + 1, y, COLOR.ipeDark);
  }
};

// Pequizeiro: tronco grosso e torto, folha larga, flor clara e fruto verde. "boughs" são as copas, cada uma com um galho de
// verdade para pisar: [distância do tronco, altura, raio]; "extras", copas menores só de enfeite, do mesmo jeito
const paintPequizeiro = (boughs, extras = []) => (brush) => {
  const { width, height } = brush, foot = height - 1, middle = width / 2;
  const lowest = Math.min(...boughs.map(([, up]) => up)), fork = clamp(lowest * 0.62, 26, 84);
  const crown = (across, up, radiusX, radiusY, look) => paintCrown(brush, middle + across, foot - up, radiusX, radiusY, PEQUI_LEAVES, look);
  const branch = (across, up, thick) => paintBough(brush, [[middle, foot - fork + 8], [middle + across * 0.22, foot - lerp(fork, up, 0.3)],
    [middle + across * 0.62, foot - lerp(fork, up, 0.55)], [middle + across, foot - up]], thick, 5);
  for (const [across, up, radius] of extras) { branch(across, up, 10); crown(across, up + 8, radius, radius * 0.5); }
  for (const [across, up, radius] of boughs) {
    crown(across - radius * 0.35, up + 22, radius * 0.72, 22);
    crown(across + radius * 0.4, up + 16, radius * 0.62, 18);
  }
  paintRootFoot(brush, middle, foot, 28);
  boughs.forEach(([across, up]) => branch(across, up, 15));
  const trunk = [[4, 0], [-6, fork * 0.45], [4, fork * 0.8], [0, fork + 4]].map(([across, up]) => [middle + across, foot - up]);
  paintBough(brush, trunk, 28, 18, { cracks: 0.7 });
  for (const [across, up, radius] of boughs) {
    crown(across - radius * 0.1, up + 32, radius * 0.5, 12, { size: 10 });
    for (let i = 0; i < radius / 5; i++) {
      paintPequi(brush, middle + across + brush.jitter(radius * 1.7), foot - up - 6 - brush.randomInt(34));
    }
    for (let i = 0; i < radius / 7; i++) {
      paintPequiFlower(brush, middle + across + brush.jitter(radius * 1.6), foot - up - 14 - brush.randomInt(30));
    }
  }
};
const paintPequi = (brush, x, y) => {
  brush.disc(x, y, 2.2, COLOR.leafDark); brush.disc(x, y, 1.3, COLOR.canaryLight); brush.put(x + 1, y - 1, COLOR.white);
};
const paintPequiFlower = (brush, x, y) => {
  for (let k = 0; k < 7; k++) brush.put(x + brush.jitter(5), y + brush.jitter(4), k % 3 ? COLOR.white : COLOR.canaryLight);
};

// Galho em que se pisa: a madeira aparece por baixo, e em cima vai a linha clara de folha ou de flor que diz onde fica o pé
const paintLeafyLedge = (tones, trinket) => (brush, { width, drop }) => {
  const [light, , dark] = tones, rowAt = (x) => (drop * x) / width;
  paintBough(brush, [[-8, 9], [width * 0.45, 9 + drop * 0.45], [width + 5, 7 + drop]], 8, 5, { cracks: 0.2 });
  for (let x = 6; x < width - 4; x += 13 + brush.randomInt(12)) {
    paintFoliage(brush, x, 13 + rowAt(x), 6 + brush.randomInt(4), 4, tones.slice(1), { tuft: 1.8 });
  }
  for (let x = 1; x < width; x += 7 + brush.randomInt(4)) paintFoliage(brush, x, 4 + rowAt(x), 8, 4, tones, { tuft: 1.8, shine: 0.2 });
  for (let x = 0; x < width; x++) {
    brush.put(x, 1 + rowAt(x), light);
    if (!brush.chance(0.7)) brush.put(x, rowAt(x), light);
    if (brush.chance(0.12)) brush.put(x, 8 + rowAt(x), dark);
  }
  if (trinket) for (let x = 9; x < width - 4; x += 17 + brush.randomInt(16)) trinket(brush, x, 15 + rowAt(x));
};

// --- Cupinzeiros --------------------------------------------------------------------------------------------

// Torres de barro, altas e caneladas, uma na frente da outra: [meio, meia largura no pé, altura]
const paintTowers = (brush, towers) => {
  const foot = brush.height - 1, tones = [COLOR.moundLight, COLOR.mound, COLOR.moundDark];
  for (const [center, wide, tall] of towers) for (let k = 0; k < tall; k++) {
    const share = k / tall, half = wide * (1 - share ** 3) ** 0.6 * (1 + Math.sin(k * 0.24 + center) * 0.07);
    const middle = center + Math.sin(k * 0.06 + center) * wide * 0.12, groove = Math.sin(k * 0.13 + center) * 1.5;
    for (let i = -Math.round(half); i <= half; i++) {
      const flute = Math.sin(i * (7 / (wide * 0.5 + 3)) + groove) * 0.42, dots = (BAYER[(k & 3) * 4 + (i & 3)] / 16 - 0.5) * 0.3;
      const light = Math.abs(i) > half - 1 ? -1 : (i / Math.max(1, half)) * 0.8 + share * 0.25 + flute + dots; // a beira é escura
      brush.put(middle + i, foot - k, tones[light > 0.5 ? 0 : light > -0.4 ? 1 : 2]);
    }
  }
};

// O gigante, crivado de furos
const paintGreatMound = (brush) => {
  const { width, height } = brush;
  paintTowers(brush, [[34, 13, 82], [76, 14, 90], [22, 16, 52], [54, 21, 105], [88, 15, 60], [66, 16, 38], [40, 14, 26]]);
  for (let i = 0; i < 34; i++) {
    const x = brush.randomInt(width), y = 14 + brush.randomInt(height - 22), under = brush.get(x, y);
    if (!under || !brush.get(x + 2, y) || !brush.get(x - 2, y)) continue;
    brush.put(x, y, COLOR.burrow); brush.put(x + 1, y, COLOR.burrow); brush.put(x, y + 1, COLOR.moundLight);
  }
};

// Cupinzeiro pequeno das galerias. As luzes dele são acesas por quem o desenha na tela (veja "skins")
const LANTERN = deepFreeze({
  width: 34, height: 30, lights: [[17, 25], [14, 18], [20, 16], [16, 9], [21, 6], [12, 6], [6, 9], [8, 4], [28, 8], [26, 3]],
});
const paintLantern = (brush) => paintTowers(brush, [[7, 6, 15], [27, 6, 14], [17, 8, 29]]);

// --- O canastra e o teto que pinga ----------------------------------------------------------------------------

// Contorno escuro em volta do que já foi pintado: é o que separa um bicho do cenário
const inkAround = (brush) => {
  const edge = [], isFilled = (x, y) => { const color = brush.get(x, y); return color && color !== COLOR.ink; };
  for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
    if (!brush.get(x, y) && (isFilled(x - 1, y) || isFilled(x + 1, y) || isFilled(x, y - 1) || isFilled(x, y + 1))) edge.push([x, y]);
  }
  edge.forEach(([x, y]) => brush.put(x, y, COLOR.ink));
};

// Casco do canastra: cintas em arco e, na beira, a faixa clara da espécie
const canastraShell = (distance, across, down) => {
  if (down > 0.5) return 0;
  if (down > 0.32) return COLOR.canaryLight;
  const isSeam = Math.abs(((across * 23 + down * down * 5 + 60) % 5) - 0.5) < 0.6, light = across * 0.5 - down * 0.9;
  return isSeam ? COLOR.rockDark : light > 0.62 ? COLOR.rockLight : light > -0.05 ? COLOR.rock : COLOR.rockDark;
};
const canastraHead = (distance, across, down) => (
  across * 0.4 - down > 0.25 ? COLOR.moundLight : down > 0.45 ? COLOR.moundDark : COLOR.mound
);

// Tatu-canastra, o maior dos tatus, cavando: "swing" é o quanto a garra da frente está levantada
const paintCanastra = (swing) => (brush) => {
  const foot = brush.height - 2, handX = 55 + swing * 5, handY = foot - swing * 9;
  brush.limb([[12, foot - 7], [6, foot - 3], [1, foot]], 5, 1, COLOR.mound, COLOR.moundDark); // rabo
  brush.limb([[21, foot - 8], [19, foot]], 7, 6, COLOR.mound, COLOR.moundDark); // pata de trás
  brush.oval(57, foot - 9, 9, 6, canastraHead);
  brush.limb([[62, foot - 8], [71, foot - 4]], 6, 3, COLOR.moundLight, COLOR.mound);
  brush.oval(51, foot - 16, 2.6, 4, COLOR.mound); // orelha
  brush.put(60, foot - 11, COLOR.ink); brush.put(60, foot - 12, COLOR.ink); brush.put(61, foot - 12, COLOR.white);
  brush.oval(31, foot - 12, 23, 16, canastraShell);
  brush.limb([[46, foot - 9], [50 + swing * 4, foot - 4 - swing * 7], [handX, handY]], 7, 5, COLOR.mound, COLOR.moundDark); // braço
  for (let k = 0; k < 3; k++) { // garras
    brush.limb([[handX + k * 2, handY - 1], [handX + 5 + swing + k * 2, handY + 1 - swing * (2 + k)]], 2, 1, COLOR.white, COLOR.cloudDark);
  }
  inkAround(brush);
  if (swing > 0.5) return;
  for (const [x, up] of [[66, 5], [70, 11], [63, 14], [73, 3]]) { // terra que voa
    brush.put(x, foot - up, COLOR.soilLight); brush.put(x + 1, foot - up, COLOR.soil);
  }
};

// Gota que se solta do teto da toca, debaixo da lagoa, e estala no chão
const DROP_FALLS = [0, 1, 3, 9, 21, 38];
const paintDrop = (fall) => (brush) => {
  if (fall === null) {
    for (const [x, up] of [[1, 1], [5, 1], [0, 3], [6, 3]]) brush.put(x, brush.height - up, COLOR.poolLight);
    return;
  }
  brush.put(3, fall, COLOR.poolLight); brush.put(3, fall + 1, COLOR.white); brush.put(3, fall + 2, COLOR.poolMid);
};

// Capim que espia por trás de um buraco: disfarça o alto da parede do fundo
const paintRim = (brush) => {
  const { width, height } = brush;
  for (let x = 1; x < width; x += 1 + brush.randomInt(2)) {
    const tall = 4 + brush.randomInt(height - 6), lean = brush.jitter(0.6);
    for (let k = 0; k < tall; k++) {
      brush.put(x + lean * k, height - 1 - k, k > tall - 3 ? COLOR.grassLight : k > tall * 0.4 ? COLOR.grass : COLOR.grassDark);
    }
  }
};

// --- Dentro da terra --------------------------------------------------------------------------------
// Tocas e galerias de cupim são desenhos soltos, e não parte da textura do chão, que se repete: assim cada uma cai onde a terra é
// funda, e nenhum túnel a corta ao meio

// Galeria de cupim, debaixo do cupinzeiro: poço torto com câmaras de piso plano, ora de um lado, ora do outro, e cupins claros nelas
const paintGallery = (brush) => {
  const { width, height } = brush, shaft = (k) => width / 2 + 4 * Math.sin(k / 10 + height);
  for (let k = 0; k < height - 5; k++) brush.disc(shaft(k), k, k > height - 12 ? 0.3 : 0.9, COLOR.burrow);
  for (let k = 13, side = height % 2 * 2 - 1; k < height - 8; k += 10 + brush.randomInt(8), side = -side) {
    const half = 5 + brush.randomInt(6), centerX = shaft(k) + side * half;
    brush.oval(centerX, k, half, 4.5, (distance, across, down) => (down > 0.3 ? 0 : COLOR.burrow));
    brush.line(centerX - half + 2, centerX + half - 2, k + 2, COLOR.soil);
    for (let i = brush.randomInt(4); i > 0; i--) brush.put(centerX + brush.randomInt(half) - half / 2, k + 1, COLOR.moundLight);
  }
};

// Toca de tatu: túneis com o raio [no começo, no fim] e os pontos por onde passam, e as camas, da maior para a menor
const BURROW_TUNNELS = deepFreeze([
  { radius: [8, 5], path: [[45, 61], [66, 63], [84, 60], [100, 51], [109, 40], [107, 29], [115, 17], [126, 9]] },
  { radius: [5, 7], path: [[86, 61], [102, 68], [122, 68]] },
]);
const BURROW_BEDS = deepFreeze([
  { x: 30, y: 59, radiusX: 27, radiusY: 15, straw: 22, who: 'sleeper' },
  { x: 126, y: 66, radiusX: 17, radiusY: 10, straw: 12, who: { axis: 5, rows: [ // o filhote, na cama dele
    '...mmll.....',
    '.mmmdldll...',
    'mmmdmldmll..',
    'mmdmmdmmlts.',
    'dmdmmdmm#ss.',
    'ddmddmmdssss',
    '.dddddddtts.',
  ] } },
]);

// Túnel: uma elipse arrastada pelo caminho
const paintTunnel = (brush, { radius: [start, end], path }) => path.slice(1).forEach(([toX, toY], i) => {
  const [fromX, fromY] = path[i];
  for (let along = 0; along <= 1; along += 0.03) {
    const radius = lerp(start, end, (i + along) / (path.length - 1));
    brush.oval(lerp(fromX, toX, along), lerp(fromY, toY, along), radius * 1.15, radius, COLOR.burrow);
  }
});

// Cama de palha trançada em diagonal, mais fina e mais alta nas pontas, como um ninho
const paintStraw = (brush, centerX, floor, half) => {
  for (let i = -half; i <= half; i++) {
    const away = Math.abs(i) / half, raised = away > 0.82 ? 3 : away > 0.6 ? 1 : 0;
    for (let k = brush.randomInt(2) + Math.floor(away * 3); k < 6; k++) {
      brush.put(centerX + i, floor + k - raised, wrap(i + k * 5, 9) < 3 ? COLOR.logLight : COLOR.log);
    }
  }
};

// A toca inteira, com "beds" camas ocupadas. A saída está entupida de terra solta: quem dorme fecha a porta
const paintDugout = (beds) => (brush) => {
  BURROW_TUNNELS.forEach((tunnel) => paintTunnel(brush, tunnel));
  for (let i = 0; i < 12; i++) {
    brush.oval(118 + brush.randomInt(18), 4 + brush.randomInt(11), 1 + brush.randomInt(3), 1 + brush.randomInt(2),
      i % 3 ? COLOR.soilDark : COLOR.soil);
  }
  for (const { x, y, radiusX, radiusY, straw, who } of BURROW_BEDS.slice(0, beds)) {
    const floor = y + Math.round(radiusY / 2);
    brush.oval(x, y, radiusX, radiusY, COLOR.burrow);
    paintStraw(brush, x, floor, straw);
    brush.stamp(who, x - 2, floor + 1, {
      l: COLOR.shell, m: COLOR.shellDark, d: COLOR.soilDeep, s: COLOR.skinDark, t: COLOR.mound, '#': COLOR.soilDeep,
    });
  }
};

addSprites({
  campoIpe: drawing(400, 372, paintGreatIpe, 41), campoPetalas: drawing(190, 5, paintPetalRug, 6),
  campoCupim: drawing(108, 108, paintGreatMound, 8), campoLanterna: drawing(LANTERN.width, LANTERN.height, paintLantern, 3),
  campoPequiA: drawing(250, 186, paintPequizeiro([[-58, 66, 50], [56, 122, 58]], [[-12, 104, 30]]), 12),
  campoPequiB: drawing(300, 248, paintPequizeiro([[-81, 156, 56], [87, 182, 58]], [[-8, 178, 40], [44, 118, 26]]), 31),
  campoPequiC: drawing(190, 212, paintPequizeiro([[0, 144, 56]], [[60, 98, 30], [-54, 84, 26]]), 5),
  campoCanastra1: drawing(76, 34, paintCanastra(0), 3), campoCanastra2: drawing(76, 34, paintCanastra(1), 3),
  campoBeira: drawing(64, 12, paintRim, 9),
  campoToca1: drawing(146, 80, paintDugout(1), 2), campoToca2: drawing(146, 80, paintDugout(2), 4),
  campoGaleria1: drawing(56, 74, paintGallery, 7), campoGaleria2: drawing(56, 95, paintGallery, 5),
  ...Object.fromEntries([...DROP_FALLS, null].map((fall, i) => [`campoGota${i + 1}`, drawing(7, 46, paintDrop(fall))])),
  campoGota8: drawing(7, 46, () => {}),
});
