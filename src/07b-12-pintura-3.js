/* =====================================================================================================
   OS GIGANTES: quem foi pintado aqui já sumiu do mundo
   O avô gliptodonte, a preguiça em pé, os mastodontes do rio, o que bebe água e o toxodonte que dorme. Os que ficam parados são desenhos
   postos em cima de um bloco do terreno, feito com o mesmo perfil (veja 08c-12); os que andam são engenhocas.
   ===================================================================================================== */

const GIGANTES_PINTURA = (() => {
  const { abs, floor, PI, round, sin, cos } = Math;
  const { cell, curve, fill, stroke, along, wash, figure } = TINTA_PINTURA;

  // --- Tintas ---------------------------------------------------------------------------------------------------
  const RED = [COLOR.capyLight, COLOR.capy, COLOR.capyDark], OCHRE = [COLOR.tamanduaLight, COLOR.tamandua, COLOR.tamanduaDark];
  const COAL = [COLOR.rockLight, COLOR.rock, COLOR.rockDark], WINE = [COLOR.bird, COLOR.birdDark, COLOR.birdDark];
  const CREAM = [COLOR.white, COLOR.cloud, COLOR.cloudDark];

  // Ferramentas com a origem no meio do bicho, na altura 0 do desenho dele: x para a direita, y para baixo
  const easel = (brush, axis, line) => {
    const put = (x, y, color) => brush.put(x + axis, y + line, color), get = (x, y) => brush.get(x + axis, y + line);
    return {
      put, get,
      shape: (points, tones, options) => fill(put, curve(points), Array.isArray(tones) ? wash(tones, options) : tones),
      trace: (points, wide, tones, options) => stroke(put, curve(points, false), wide, Array.isArray(tones) ? wash(tones, options) : tones),
      dots: (points, radius, color) => points.forEach(([x, y]) => brush.disc(x + axis, y + line, radius, color)),
      over: (x, y, color) => { if (get(x, y)) put(x, y, color); }, // só pinta onde já há tinta
      eye: (x, y, size = 3.4) => {
        brush.disc(x + axis, y + line, size, COLOR.white); brush.disc(x + axis + 0.6, y + line, size * 0.45, COLOR.ink);
      },
    };
  };
  const HERD = { width: 356, height: 288, axis: 132, line: 20 }; // folha do mastodonte: o meio do lombo nela e a linha da altura 0
  const BACK = [[-104, -20], [-94, -5], [-62, 2], [-12, -4], [36, 6], [68, 12], [94, 3], [104, -12]]; // o lombo em que se corre

  // Perna em pilar, que pisa em "foot", com três unhas claras
  const leg = ({ shape, put }, x, top, foot, reach, tones, seed) => {
    const end = x + reach * 12, sole = foot - (reach > 0 ? 3 : 0);
    shape([
      [x - 19, top], [x + 19, top], [x + 14 + reach * 4, lerp(top, foot, 0.45)], [end + 13, foot - 38], [end + 17, sole - 4],
      [end + 15, sole],
      [end - 15, sole], [end - 16, sole - 4], [end - 12, foot - 38], [x - 14 + reach * 4, lerp(top, foot, 0.45)],
    ], tones, { lean: 1, seed });
    for (const i of [-9, 0, 9]) for (const [a, b] of [[-2, 0], [-1, 0], [0, 0], [1, 0], [2, 0], [-1, -1], [0, -1], [1, -1], [-2, 1],
      [-1, 1], [0, 1], [1, 1], [2, 1]]) {
      put(end + i + a, sole - 3 + b, COLOR.cloud);
    }
  };
  // Pelo comprido em riscos, só dentro do que já foi pintado
  const fringe = ({ over }, from, to, topOf, tones, long = 26) => {
    for (let x = from; x < to; x += 5) {
      const top = topOf(x) + cell(x + 200, 3) * 16, tall = long + cell(x + 200, 8) * 22, tone = tones[(x / 5) & 1];
      for (let k = 0; k < tall; k++) over(x + round(sin(k * 0.16 + x) * 1.3), top + k, tone);
    }
  };

  // --- Mastodonte da manada ---------------------------------------------------------------------------------------
  const paintMastodon = (step) => (brush) => {
    const tools = easel(brush, HERD.axis, HERD.line), { shape, trace, dots, eye } = tools;
    leg(tools, -46, 84, 264, -step, WINE, 4); leg(tools, 52, 84, 264, step, WINE, 5);
    const trunk = [
      [166, 60], [172, 96], [170 + step * 3, 134], [178 + step * 6, 164], [192 + step * 6, 172], [194 + step * 6, 180],
      [176 + step * 6, 182],
      [160 + step * 5, 170], [152 + step * 2, 136], [150, 104],
    ];
    shape([
      [-104, 20], [-94, 5], [-62, -2], [-12, 4], [36, -6], [68, -12], [94, -3], [108, 12], [126, 12], [146, 20], [160, 38], ...trunk,
      [144, 88], [128, 94], [112, 88], [100, 104], [60, 120], [0, 126], [-60, 118], [-94, 104], [-112, 72], [-112, 40],
    ], RED, { lean: 0.15, long: 18, seed: 2 });
    leg(tools, -80, 84, 264, step, RED, 6); leg(tools, 82, 84, 264, -step, RED, 7);
    fringe(tools, -96, 100, (x) => 78 + abs(x) * 0.08, [COLOR.birdDark, COLOR.capyDark]);
    shape([[98, 30], [112, 24], [126, 34], [124, 58], [112, 74], [102, 60]], WINE, { lean: 0.5, seed: 9 });
    trace([[140, 86], [168, 98], [198, 94], [220, 74]], (t) => 9 - t * 6, COLOR.white);
    trace([[142, 90], [168, 101], [198, 97], [216, 82]], 1.4, COLOR.cloudDark);
    eye(146, 44);
    dots(along([[-90, 14], [-60, 8], [-12, 14], [36, 4], [66, -2], [92, 8]], 9), 1.6, COLOR.white);
    dots(along([[-98, 34], [-60, 24], [-12, 30], [36, 20], [66, 16], [88, 26]], 13), 1.1, COLOR.cloud);
    trace([[-108, 34], [-122, 56], [-124, 84], [-120, 98]], (t) => 5 - t * 2, RED);
    dots([[-120, 100], [-122, 104], [-118, 105]], 2.2, COLOR.birdDark);
  };

  // --- O avô: gliptodonte de casco preto -------------------------------------------------------------------------------
  // O casco tem o perfil do bloco que está embaixo; ele usa um lenço vermelho igual ao do tatu
  const SHELL = [
    [-149, 24], [-142, 0], [-126, -24], [-96, -48], [-50, -68], [0, -76], [50, -70], [98, -50], [130, -24], [144, 0], [150, 24],
  ];
  const paintElder = (brush) => {
    const { shape, trace, dots, put, over } = easel(brush, 250, 86), roofOf = (x) => heightOn(SHELL, clamp(x, -149, 150));
    trace([[-140, 4], [-176, 12], [-206, 24], [-226, 30]], (t) => 26 - t * 12, OCHRE, { seed: 3 });
    for (const x of [-160, -174, -188, -202]) trace([[x, 0 - (x + 160) * 0.2], [x - 3, 22 - (x + 160) * 0.3]], 2, COLOR.logDark);
    for (let i = 0; i < 7; i++) trace([[-228, 31], [-228 + cos(i * 0.9 + 1.2) * 22, 31 + sin(i * 0.9 + 1.2) * 18]], (t) => 7 - t * 5,
      COLOR.cloud);
    dots([[-228, 31]], 11, COLOR.log); dots([[-231, 28], [-224, 34], [-232, 35]], 2, COLOR.white);
    for (const [x, tones] of [[-70, WINE], [82, WINE], [-108, OCHRE], [116, OCHRE]]) {
      shape([[x - 15, 14], [x + 15, 14], [x + 16, 46], [x + 18, 51], [x - 17, 51], [x - 16, 46]], tones, { lean: 1 });
      dots([[x - 9, 49], [x, 49], [x + 9, 49]], 1.8, COLOR.white);
    }
    fill(put, SHELL, wash(COAL, { long: 22, seed: 5 }));
    // placas do casco: rodelas em fileiras tortas, cada vez menores perto da borda
    for (let row = 0; row < 5; row++) for (let i = -8; i <= 8; i++) {
      const x = (i + (row % 2) / 2) * 21, y = roofOf(x) + 14 + row * 19, size = 7.4 - row * 0.5;
      if (abs(x) > 138 - row * 4 || y > 17) continue;
      for (let k = 0; k < 26; k++) {
        const angle = (k * PI) / 13, tone = row % 2 ? COLOR.log : COLOR.cloud;
        if (cell(k + i * 7, row * 9) > 0.16) over(x + cos(angle) * size, y + sin(angle) * size * 0.86, tone);
      }
      dots([[x, y]], row % 2 ? 1.4 : 2, row % 2 ? COLOR.white : COLOR.grass);
    }
    for (let x = -146; x < 148; x += 11) shape([[x, 16], [x + 11, 16], [x + 9, 25], [x + 5, 27], [x + 2, 25]], CREAM, { seed: 2 });
    dots(along([[-138, 0], [-122, -20], [-94, -44], [-50, -63], [0, -71], [50, -65], [96, -46], [126, -20], [140, 0]], 8), 1.3,
      COLOR.white);
  };
  const paintElderHead = (isBlinking) => (brush) => {
    const { shape, trace, dots, eye } = easel(brush, 14, 44);
    // lenço
    trace([[0, 20], [-6, 30], [-12, 42]], (t) => 9 - t * 3, COLOR.grass);
    trace([[5, 20], [4, 32], [-1, 44]], (t) => 8 - t * 3, COLOR.grassDark);
    for (const [x, tones] of [[20, [COLOR.tamandua, COLOR.tamanduaDark, COLOR.tamanduaDark]], [11, OCHRE]]) { // orelhas em pé
      shape([[x - 5, -16], [x - 8, -30], [x - 3, -42], [x + 3, -32], [x + 5, -17]], tones);
    }
    shape([
      [-8, -10], [4, -20], [22, -24], [40, -19], [53, -7], [64, 7], [73, 13], [73, 20], [62, 23], [44, 26], [22, 29], [4, 26], [-8, 14],
    ], OCHRE, { seed: 7 });
    shape([[14, -22], [24, -27], [38, -23], [46, -15], [32, -14], [16, -16]], COAL, { seed: 3 }); // capacete de osso
    dots([[22, -20], [30, -21], [38, -18]], 1.4, COLOR.white);
    // barba
    for (const [x, long] of [[34, 9], [38, 14], [42, 17], [46, 15], [50, 10]])
      trace([[x, 24], [x + 1, 24 + long * 0.6], [x - 2, 24 + long]], 3, COLOR.white);
    trace([[-3, -12], [2, 4], [-1, 24]], 9, COLOR.grass); trace([[-6, -9], [-2, 4], [-5, 21]], 2.4, COLOR.grassLight);
    trace([[72, 20], [58, 21], [46, 17]], 1.6, COLOR.logDark); dots([[72, 13]], 2.4, COLOR.ink);
    if (isBlinking) trace([[36, 1], [41, 3], [46, 1]], 1.8, COLOR.ink); else eye(41, 1, 4.2);
    trace([[33, -7], [41, -10], [49, -6]], 3, COLOR.white); // sobrancelha
  };

  // --- A preguiça-gigante, em pé, abraçada no paredão ----------------------------------------------------------------------
  // As costas dela são a borda esquerda do bloco (x = -46); a cabeça é o topo dele
  const SLOTH = { width: 254, height: 332, axis: 118, line: 268 };
  const paintSloth = (brush) => {
    const { shape, trace, dots, eye, over } = easel(brush, SLOTH.axis, SLOTH.line);
    const claws = (x, y) => {
      for (const i of [0, 7, 14]) trace([[x + i * 0.5, y + i], [x + 13 + i * 0.4, y + i - 2], [x + 17 + i * 0.3, y + i + 8]],
        (t) => 6 - t * 4, COLOR.white);
    };
    // rabo de apoio
    shape([[-40, 26], [-70, 40], [-100, 52], [-112, 57], [-100, 60], [-40, 60], [10, 60], [10, 20]], OCHRE, { lean: 0.3, seed: 6 });
    // braço de trás e garras que seguram a beirada do paredão
    const shaded = [COLOR.tamandua, COLOR.tamanduaDark, COLOR.tamanduaDark];
    trace([[30, -150], [58, -182], [66, -226], [82, -248]], (t) => 27 - t * 7, shaded, { lean: 1 });
    shape([[62, -250], [78, -262], [96, -260], [106, -250], [100, -240], [80, -238], [66, -240]], shaded); claws(94, -254);
    // corpo: das costas retas à cabeça redonda
    shape([
      [-44, 58], [-44, 58], [-51, 24], [-50, -14], [-45, -62], [-50, -112], [-49, -150], [-44, -182], [-34, -196], [-14, -203], [14, -203],
      [34, -202],
      [48, -198], [60, -186], [62, -168], [54, -150], [52, -120], [58, -60], [60, 0], [54, 58], [54, 58],
    ], OCHRE, { lean: 3, long: 16, seed: 2 });
    for (let x = -44; x < 54; x += 4) for (let y = -170 + cell(x + 99, 4) * 40; y < 56; y += 34 + cell(x + 99, round(y)) * 18) {
      const long = 16 + cell(x + 60, round(y)) * 18, tone = cell(x + 70, round(y)) > 0.55 ? COLOR.tamanduaDark : COLOR.tamanduaLight;
      for (let k = 0; k < long; k++) over(x + round(sin((y + k) * 0.09 + x) * 1.6), y + k, tone);
    }
    // pés com garras, joelho e o braço da frente
    shape([[-34, 14], [-8, -8], [26, 0], [44, 26], [42, 60], [-34, 60], [-44, 40]], OCHRE, { lean: 1, seed: 8 });
    trace([[-34, 16], [-8, -8], [26, 0], [44, 26]], 2, COLOR.tamanduaDark);
    for (const x of [8, 20, 32]) trace([[x, 54], [x + 9, 52], [x + 13, 60]], (t) => 5 - t * 3, COLOR.cloud);
    trace([[-2, -132], [34, -124], [66, -142], [84, -176]], (t) => 30 - t * 9, OCHRE, { lean: 1, seed: 4 }); claws(86, -186);
    // rosto: máscara clara, olho manso, focinho
    shape([[4, -196], [30, -198], [54, -190], [66, -176], [62, -164], [40, -158], [14, -162], [2, -178]], CREAM, { seed: 5 });
    trace([[20, -182], [34, -178], [48, -180]], 7, COLOR.logDark); eye(33, -181, 4);
    dots([[63, -175], [62, -170]], 2.6, COLOR.ink); trace([[60, -163], [46, -162], [34, -166]], 1.6, COLOR.ink);
    trace([[-6, -190], [-14, -182], [-8, -174]], 6, COLOR.tamanduaDark);
    dots(along([[-38, -150], [-36, -90], [-38, -30], [-34, 20]], 12), 1.6, COLOR.white);
    dots(along([[-26, -140], [-24, -80], [-26, -20]], 16), 1.2, COLOR.cloud);
    // pelo arrepiado
    for (let y = -170; y < 50; y += 5) trace([[-46, y], [-51 - cell(3, y + 300) * 4, y + 5 + cell(7, y + 300) * 4]], 2, COLOR.tamandua);
    // o filhote, agarrado nas costas
    shape([[-34, -92], [-30, -106], [-16, -112], [-2, -106], [2, -92], [-4, -80], [-18, -76], [-30, -82]],
      [COLOR.tamandua, COLOR.tamanduaDark, COLOR.tamanduaDark], { seed: 9 });
    shape([[-25, -100], [-13, -105], [-2, -98], [-3, -88], [-14, -84], [-25, -89]], CREAM, { seed: 3 });
    trace([[-20, -96], [-9, -96]], 4, COLOR.logDark); dots([[-18, -96], [-8, -96]], 1.6, COLOR.white); dots([[-12, -91]], 1.4, COLOR.ink);
  };
  // --- O mastodonte que bebe água, em raio X ----------------------------------------------------------------------------------
  // Olha para a esquerda, de cabeça baixa. Tem o perfil do bloco do terreno, e a garganta e a barriga ficam vazadas: por ali se vê, e se
  // anda, na gruta que está atrás do desenho. Os ossos são brancos
  const TOP = [[-165, 112], [-155, 84], [-129, 58], [-85, 42], [-45, 22], [15, 8], [95, 14], [145, 26], [165, 60]];
  const paintDrinker = (brush) => {
    const tools = easel(brush, 200, 20), { shape, trace, dots, eye, put } = tools;
    leg(tools, -20, 140, 262, 0.3, [COLOR.capyDark, COLOR.birdDark, COLOR.birdDark], 4);
    leg(tools, 104, 130, 262, -0.3, [COLOR.capyDark, COLOR.birdDark, COLOR.birdDark], 5);
    shape([
      ...TOP, [172, 90], [166, 124], [140, 146], [105, 166], [40, 170], [-45, 168], [-85, 178], [-130, 188], [-165, 192], [-172, 182],
      [-170, 168],
      [-166, 140],
    ], WINE, { lean: 0.2, long: 18, seed: 2 });
    leg(tools, -52, 146, 262, -0.3, WINE, 6); leg(tools, 136, 110, 262, 0.4, WINE, 7);
    fringe(tools, -90, 160, () => 140, [COLOR.birdDark, COLOR.capyDark], 18);
    // janela: some a tinta da boca até o buraco de trás
    fill((x, y) => put(x, y, 0), [
      [-180, 113], [-115, 105], [-55, 59], [15, 45], [85, 47], [135, 59], [180, 61], [180, 113], [135, 115], [85, 151], [-55, 151],
      [-115, 167], [-180, 171],
    ], 1);
    // costelas
    for (let i = 0; i < 7; i++) trace([[-46 + i * 24, 40], [-56 + i * 24, 78], [-46 + i * 24, 116 - abs(i - 3) * 5]], (t) => 5 - t * 2.4,
      COLOR.cloud);
    dots(along([[-120, 70], [-84, 54], [-44, 34], [16, 20], [94, 26], [144, 38], [158, 56]], 10), 3, COLOR.cloud); // espinha
    dots(along([[-120, 70], [-84, 54], [-44, 34], [16, 20], [94, 26], [144, 38], [158, 56]], 10), 1.2, COLOR.birdDark);
    shape([[-78, 50], [-62, 40], [-46, 50], [-48, 78], [-60, 92], [-74, 78]], RED, { lean: 0.5, seed: 9 }); eye(-116, 84, 3.8);
    trace([[-126, 74], [-116, 70], [-106, 76]], 2, COLOR.cloud);
    trace([[164, 44], [180, 66], [184, 104], [180, 128]], (t) => 5 - t * 2, WINE);
    dots([[180, 130], [178, 134], [182, 135]], 2.4, COLOR.grass);
  };
  // Tromba e queixo: 1, bebendo de boca fechada; 2, no meio; 3, de tromba erguida e boca aberta. A origem é a testa
  const TRUNKS = [
    [[4, -8], [-22, 8], [-38, 40], [-44, 76], [-40, 102]], [[4, -10], [-30, 0], [-60, 10], [-84, 4], [-94, -12]],
    [[6, -12], [-26, -20], [-50, -42], [-58, -70], [-44, -90], [-30, -82]],
  ];
  const paintTrunk = (pose) => (brush) => {
    const { shape, trace } = easel(brush, 104, 104);
    if (pose < 2) { // o queixo: fechado encosta no focinho; no meio, já desceu a metade
      const drop = pose * 30;
      shape([[-16, 20 + drop], [6, 16 + drop], [34, 18 + drop], [36, 60], [32, 90], [6, 92], [-14, 90], [-22, 64 + drop * 0.4]], WINE,
        { seed: 6 });
      trace([[-18, 40 + drop * 0.8], [4, 46 + drop * 0.6], [30, 42 + drop * 0.6]], 2, COLOR.cloud);
    } else { // a boca aberta: dentes em cima, o beiço de cada lado e a língua, que serve de tapete para dentro da barriga
      for (const x of [2, 11, 20, 29]) trace([[x, 18], [x, 25 - x * 0.1]], 6, COLOR.white);
      shape([[-20, 6], [0, 2], [40, 2], [42, 15], [20, 19], [2, 21], [-8, 28], [-16, 31], [-23, 22]], WINE, { seed: 7 });
      shape([[-26, 66], [-18, 61], [-10, 67], [10, 71], [36, 69], [38, 78], [-8, 84], [-24, 78]], WINE, { seed: 8 });
      trace([[-31, 60], [-29, 70], [-18, 70], [4, 71], [38, 68]], (n) => 7 - n * n * 6, COLOR.grass);
      trace([[-27, 71], [-12, 73], [8, 73]], 1.4, COLOR.grassDark);
    }
    trace(TRUNKS[pose], (t) => 28 - t * 15, WINE, { lean: 0.6, seed: 3 });
    for (let i = 1; i < 7; i++) { // anéis da tromba
      const line = curve(TRUNKS[pose], false), at = line[floor((i / 7) * (line.length - 1))], reach = 10 - i;
      trace([[at[0] - reach * (pose === 2 ? 0.4 : 0.9), at[1] - reach * 0.5],
        [at[0] + reach * (pose === 2 ? 0.8 : 0.6), at[1] + reach * 0.4]], 1.4, COLOR.capyDark);
    }
    trace([[8, 14], [-16, 26], [-40, 22], [-56, 4]], (t) => 9 - t * 6, COLOR.white);
    trace([[6, 18], [-16, 30], [-38, 26]], 1.4, COLOR.cloudDark);
  };

  // --- O toxodonte que dorme de barriga para cima do barulho: quem cai nele quica --------------------------------------------------
  const paintSleeper = (breath) => (brush) => {
    const { shape, trace, dots } = easel(brush, 84, 78), lift = breath * 3;
    shape([[-78, -2], [-80, -24], [-66, -46 - lift], [-34, -60 - lift], [2, -62 - lift], [32, -54 - lift], [46, -36], [48, -2]], WINE,
      { lean: 0.2, seed: 3 });
    for (let i = 0; i < 6; i++) trace([[-58 + i * 17, -50 - lift + abs(i - 3) * 2.5], [-62 + i * 17, -34 - lift * 0.6],
      [-56 + i * 17, -18]], 4, i % 2 ? COLOR.log : COLOR.cloud);
    shape([[30, -34], [46, -44], [64, -40], [80, -26], [84, -12], [78, -1], [44, -1], [30, -12]], WINE, { seed: 5 }); // cabeça deitada
    shape([[66, -32], [80, -26], [85, -12], [78, -1], [66, -2], [62, -16]], CREAM, { seed: 6 });
    dots([[78, -20], [82, -14]], 1.6, COLOR.ink);
    trace([[40, -40], [36, -52], [44, -54]], (t) => 7 - t * 3, WINE); trace([[50, -25], [55, -22], [60, -25]], 2, COLOR.cloud);
    for (const x of [-56, -20, 20]) {
      shape([[x - 12, -12], [x + 10, -12], [x + 16, -2], [x - 14, -2]], [COLOR.bird, COLOR.bird, COLOR.birdDark], { seed: 8 });
      dots([[x + 4, -3], [x + 11, -3]], 1.8, COLOR.cloud);
    }
    trace([[-78, -20], [-86, -10], [-82, -2]], 4, WINE);
    dots(along([[-66, -42 - lift], [-34, -56 - lift], [2, -58 - lift], [32, -50 - lift]], 8), 1.4, COLOR.white);
  };

  addSprites({
    pinturaMastodonte1: figure(HERD.width, HERD.height, paintMastodon(-1), { seed: 3, wear: 0.16 }),
    pinturaMastodonte2: figure(HERD.width, HERD.height, paintMastodon(0), { seed: 3, wear: 0.16 }),
    pinturaMastodonte3: figure(HERD.width, HERD.height, paintMastodon(1), { seed: 3, wear: 0.16 }),
    pinturaAvo: figure(406, 140, paintElder, { seed: 4, wear: 0.1 }),
    pinturaAvoCabeca1: figure(92, 88, paintElderHead(false), { seed: 5, wear: 0.08 }),
    pinturaAvoCabeca2: figure(92, 88, paintElderHead(true), { seed: 5, wear: 0.08 }),
    pinturaPreguica: figure(SLOTH.width, SLOTH.height, paintSloth, { seed: 6, wear: 0.12 }),
    pinturaBebedor: figure(392, 288, paintDrinker, { seed: 8, wear: 0.12 }),
    pinturaTromba1: figure(148, 210, paintTrunk(0), { seed: 9, wear: 0.08 }),
    pinturaTromba2: figure(148, 210, paintTrunk(1), { seed: 9, wear: 0.08 }),
    pinturaTromba3: figure(148, 210, paintTrunk(2), { seed: 9, wear: 0.08 }),
    pinturaToxodonte1: figure(174, 82, paintSleeper(0), { seed: 10, wear: 0.1 }),
    pinturaToxodonte2: figure(174, 82, paintSleeper(1), { seed: 10, wear: 0.1 }),
  });

  // --- Engenhocas ---------------------------------------------------------------------------------------------------

  // Gigante parado: um desenho com a origem (axis, line) posta em (x, y). Diferente de "decor", só pinta o desenho quando ele aparece
  // na tela, e com "shade" a sombra do tatu cai em cima dele
  const pinturaFigura = {
    create: ({ x, y, width, axis, line, frames, rate = 0, far = false, front = false, shade = false }) => (
      { x: x - axis, width, height: y, line, frames, rate, far, front, shade }
    ),
    draw: (frame, item, stage) => {
      const { lens, time, world: { hero } } = stage;
      frame.blit(frameAt(item.frames, time, item.rate || 1), lens.column(item.x), lens.row(item.height) - item.line);
      if (item.shade && hero.x > item.x && hero.x < item.x + item.width) dropShadow(frame, stage, hero.x, hero.y, 28);
    },
  };

  // Vai e volta em linha reta, com uma parada em cada ponta: de -1 a 1, e para que lado está indo
  const pacing = (time, period, rest = 0.12) => {
    const turn = wrap(time / period, 1), isBack = turn >= 0.5, half = (turn % 0.5) * 2, share = clamp((half - rest) / (1 - rest), 0, 1);
    return { at: (isBack ? 1 - share : share) * 2 - 1, toward: isBack ? -1 : 1, isWalking: half > rest };
  };

  // Mastodonte que anda dentro do rio, de lá para cá. Corre-se nas costas dele
  const STEPS = { name: 'rumble', level: 0.45 }, STILL = { name: 'rumble', level: 0 }; // o passo pesado, que se ouve de longe
  const pinturaMastodonte = {
    create: ({ x, y, walk = 44, period = 7, phase = 0 }) => (
      { x: x - 104, width: 208, height: y, home: x, walk, period, phase, stand: y, toward: 1, vx: 0, stride: 0, hum: STEPS }
    ),
    solid: ({ x, width, stand, vx }) => ({ x, width, top: stand, through: true, vx }),
    step: (item, { hero, time }, dt) => {
      const { at, toward, isWalking } = pacing(time + item.phase * item.period, item.period), middle = item.home + at * item.walk,
        x = middle - 104;
      return {
        ...item, x, toward, vx: dt > 0 ? (x - item.x) / dt : 0, stride: item.stride + (isWalking ? dt : 0), hum: isWalking ? STEPS : STILL,
        stand: item.height + heightOn(BACK, clamp((hero.x - middle) * toward, -104, 104)),
      };
    },
    draw: (frame, item, stage) => {
      const { lens, world: { hero } } = stage;
      const pose = SPRITES[`pinturaMastodonte${[1, 2, 3, 2][floor(item.stride * 3) % 4]}`], isLeft = item.toward < 0;
      const left = lens.column(item.x + 104) - (isLeft ? HERD.width - HERD.axis : HERD.axis);
      frame.blit(isLeft ? mirrorOf(pose) : pose, left, lens.row(item.height) - HERD.line);
      if (hero.x > item.x && hero.x < item.x + item.width && hero.y > item.stand - 4 && !hero.wet)
        dropShadow(frame, stage, hero.x, hero.y, 28);
    },
  };

  // Boca do mastodonte que bebe água: abre e fecha. Fechada, o queixo é uma parede; nunca se fecha com o tatu no caminho
  const pinturaBoca = {
    create: ({ x, y, width = 26, tall = 52, open = 2.4, shut = 1.7, phase = 0 }) => (
      { x, width, tall, height: y, open, shut, phase, gape: 0, blocked: true }
    ),
    solid: ({ blocked, x, width, height, tall }) => (blocked ? { x, width, top: height + tall, base: height } : null),
    step: (item, { hero, time }, dt) => {
      const isOpen = (time + item.phase) % (item.open + item.shut) < item.open;
      const isHeroIn = hero.x > item.x - 16 && hero.x < item.x + item.width + 16 && hero.y > item.height - 34
        && hero.y < item.height + item.tall;
      const gape = approach(item.gape, isOpen || (isHeroIn && item.gape > 0.4) ? 1 : 0, dt * 3);
      return { ...item, gape, blocked: gape < 0.5 };
    },
    draw: (frame, item, { lens }) => {
      const pose = SPRITES[`pinturaTromba${item.gape < 0.25 ? 1 : item.gape < 0.8 ? 2 : 3}`];
      frame.blit(pose, lens.column(item.x + 6) - 104, lens.row(item.height + 68) - 104);
    },
  };

  return { gadgets: { pinturaFigura, pinturaMastodonte, pinturaBoca } };
})();
