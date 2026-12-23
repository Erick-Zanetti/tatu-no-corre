/* =====================================================================================================
   O ARRAIAL: a noite de festa numa vila do interior, anil no céu e luz de lampião no chão
   Aqui ficam as cores, o fundo, a terra e os enfeites que nascem sozinhos. Nos arquivos seguintes: 2, engenhocas; 3, a história do
   balão; 4, as casas; 5, as coisas; 6, os bichos e as plantas; 7, as luzes e a ficha do bioma, que junta tudo.
   ===================================================================================================== */

const CENARIO_ARRAIAL = (() => {
  const { abs, floor, hypot, max, min, PI, round, sin } = Math;

  // --- Cores ------------------------------------------------------------------------------------------
  // É sempre noite: cada cor vale igual nas quatro horas do dia. Quem usa cada família: far* os morros do horizonte | hill* as colinas |
  // tree* e extra4 a 6 os quintais do fundo | leaf* e ipe* a roça | extra1 a 3 a cal das casas e o papel claro | extra7 a 9 o rosa |
  // extra10 o escuro das portas | extra11 a 13 os fogos se apagando, e extra14 a 16 acesos | mound* a telha | nest*, buritiFruit*,
  // taboaSpike* e taboa* o amarelo, o vermelho, o azul e o verde das bandeirinhas
  const NIGHT = {
    ink: '#150d22', white: '#fff6e0',
    sky0: '#070a26', sky1: '#0b1540', sky2: '#13265c', sky3: '#233c78', sky4: '#57537f', sky5: '#b77a68',
    star: '#fff3d2', starDim: '#6f7fc0',
    cloudLight: '#4a5f9a', cloud: '#30457f', cloudDark: '#20316a',
    farLight: '#4a5c94', far: '#36497f', farDark: '#2a3a6c', haze: '#6b5a80',
    hillLight: '#35508a', hill: '#243a6c', hillDark: '#1a2b56', mist: '#4d4a78',
    treeLight: '#2f5e6c', tree: '#1d4156', treeDark: '#132c44',
    extra4: '#8f86a6', extra5: '#5f5c8a', extra6: '#3e3f6e',
    lampCore: '#fff8d0', lampGlow: '#ffdc74', lampNear: '#f2a648', lampMid: '#a9613e', lampFar: '#5c3848',
    spark: '#ffd76a', glow: '#ffc85a', glowCore: '#fff3c0',
    soilLight: '#d2935c', soil: '#a86543', soilDark: '#743f3a', soilDeep: '#472734', burrow: '#1f1322',
    grassLight: '#b4b45c', grass: '#6e8a48', grassDark: '#3f5c44',
    leafLight: '#b2d868', leaf: '#4f9a54', leafDark: '#235a4c', ipeLight: '#ecc76a', ipe: '#a88c4e', ipeDark: '#5c6450',
    buritiLight: '#8cc26c', buritiLeaf: '#43845a', buritiDark: '#20504a',
    buritiTrunkLight: '#dcae7c', buritiTrunk: '#9c6c58', buritiTrunkDark: '#5c3e4a',
    logLight: '#dba066', log: '#9c6242', logDark: '#5b3432',
    fieldLight: '#f7d070', field: '#cd9740', fieldDark: '#8c5a32',
    rockLight: '#c9b6b0', rock: '#8a7a86', rockDark: '#554a62',
    moundLight: '#ee9a64', mound: '#bb5b40', moundDark: '#75343c',
    buritiFruitLight: '#ff8a66', buritiFruit: '#e23f3f', buritiFruitDark: '#96243e',
    nestLight: '#ffe27c', nest: '#f4b034', nestDark: '#b26a24',
    taboaSpikeLight: '#84c8f4', taboaSpike: '#3b7cd0', taboaSpikeDark: '#264a96',
    taboaLight: '#a4e486', taboaLeaf: '#40a862', taboaDark: '#1f6a56',
    extra1: '#fff1cf', extra2: '#ecca9e', extra3: '#b58c82', extra7: '#f7a08c', extra8: '#c9606c', extra9: '#7c3860', extra10: '#2c1b36',
    extra11: '#8c2038', extra12: '#1f7048', extra13: '#2c4aa8', extra14: '#ff5c5c', extra15: '#70f08c', extra16: '#70b4ff',
    canaryLight: '#fff2a4', canary: '#f4c544', canaryDark: '#b47c2e', canaryHead: '#ee8a4a',
    capyLight: '#d2a272', capy: '#99684c', capyDark: '#5a3b42', emaLight: '#d6c8ba', ema: '#96888c', emaDark: '#574c60',
    tamanduaLight: '#baa290', tamandua: '#7a6662', tamanduaDark: '#483b4c',
    birdLight: '#b08e78', bird: '#66505a', birdDark: '#33283c', birdCream: '#fbeccb',
    poolShine: '#b0e6f0', poolLight: '#58aed2', poolMid: '#2c6aa8', poolDark: '#1b4078',
    smokeLight: '#77658a', smoke: '#463a5c', smokeDark: '#281f3a', smokeGlow: '#b4523c',
  };
  const TONES = Object.fromEntries(Object.entries(NIGHT).map(([name, hex]) => [name, [hex, hex, hex, hex]]));

  // --- O fundo ------------------------------------------------------------------------------------------

  // Morro redondo, desses que se emendam até o horizonte: beirada clara do lado da lua, sombra do outro, e o pé que se perde na névoa
  const paintDome = (brush, { x, wide, tall, foot }, tones, { fog = 40, rows = 0 } = {}) => {
    for (let i = -wide; i <= wide; i++) {
      const across = i / wide, rise = tall * (1 - across * across) ** 0.8, top = foot - rise;
      for (let y = round(top); y < brush.height; y++) {
        const deep = y - top, facing = across * 1.1 - deep / tall,
          isRow = rows && deep > 5 && (round(deep + across * across * 26) % rows) < 1;
        const level = deep < 1.5 && across > -0.4 ? 0 : isRow ? 2.4 : 1.35 - facing * 0.8;
        const mist = (y - foot + fog) / fog;
        brush.put(
          x + i, y,
          mist > 0 && mist * 16 > BAYER[(y & 3) * 4 + ((x + i) & 3)] ? tones[3] : ramp(x + i + 999, y, level, tones.slice(0, 3), 0.4)
        );
      }
    }
  };

  // Luzinha de casa ao longe: um ponto quente e o seu halo
  const paintGlint = (brush, x, y, size = 1) => {
    if (size > 1) for (const [dx, dy] of CROSS) brush.put(x + dx, y + dy, COLOR.lampMid);
    brush.put(x, y, size > 1 ? COLOR.lampGlow : COLOR.lampNear);
  };

  // O mar de morros do horizonte, com outra vila acesa lá no fim
  const paintMorros = (brush) => {
    const { width, height } = brush, tones = [COLOR.farLight, COLOR.far, COLOR.farDark, COLOR.haze];
    for (let row = 0; row < 3; row++) for (let x = brush.randomInt(60); x < width; x += 90 + brush.randomInt(110)) {
      paintDome(
        brush, { x, wide: 80 + brush.randomInt(80), tall: 44 + brush.randomInt(26) - row * 6, foot: height - 22 + row * 9 }, tones,
        { fog: 34 }
      );
    }
    for (const [middle, count] of [[210, 16], [690, 9]]) for (let n = 0; n < count; n++) {
      paintGlint(brush, middle + brush.jitter(70), height - 20 + brush.jitter(12), n % 5 ? 1 : 2);
    }
  };

  // Fila de eucaliptos: tronco fino e comprido, tufos no alto
  const paintEucalypts = (brush, x, foot, count, tones) => {
    for (let n = 0; n < count; n++) {
      const at = x + n * 7 + brush.randomInt(3), tall = 34 + brush.randomInt(16);
      for (let k = 0; k < tall; k++) brush.put(at, foot - k, k % 9 < 6 ? tones[1] : tones[0]);
      for (let k = 0; k < 7; k++) brush.oval(at + brush.jitter(7), foot - tall + 14 - k * 3.4, 3.4, 2.4, k % 3 ? tones[1] : tones[0]);
    }
  };
  // Casinha vista de longe, com a janela acesa
  const paintFarHouse = (brush, x, foot, wide, tall, [light, wall, roof]) => {
    for (let i = 0; i < wide; i++) for (let k = 0; k < tall; k++) brush.put(x + i, foot - k, i > wide - 5 ? light : wall);
    for (let k = 0; k < tall * 0.7; k++) for (let i = -3 + k; i < wide + 3 - k; i++) {
      brush.put(x + i, foot - tall - k, k < 1 ? roof : i > wide / 2 ? wall : roof);
    }
    const window = x + round(wide * 0.3);
    for (let i = 0; i < 4; i++) for (let k = 0; k < 4; k++) {
      brush.put(window + i, foot - round(tall * 0.35) - k, i === 2 ? COLOR.lampMid : COLOR.lampGlow);
    }
    for (const [dx, dy] of [[-2, 0], [5, 0], [-2, -3], [5, -3], [1, 3]]) {
      brush.put(window + dx, foot - round(tall * 0.35) + dy, COLOR.lampMid);
    }
  };

  // As colinas: [meio, meia largura, altura, riscos da roça, quanto o pé fica abaixo do das outras]
  const HILLS = [
    [90, 190, 66, 5, 0], [430, 230, 84, 0, 0], [760, 200, 70, 6, 0], [1060, 220, 88, 0, 0],
    [260, 170, 46, 0, 14], [620, 180, 50, 5, 14], [930, 180, 48, 0, 14],
  ];
  const HILLS_SIZE = { width: 1200, height: 170, top: 152 }, HILLS_FOOT = 30; // o desenho delas, e quanto sobra dele embaixo do pé
  // Altura da crista em cada coluna do desenho, contada do chão, para se acender um fogo lá em cima
  const CREST = Array.from({ length: HILLS_SIZE.width }, (_, x) => {
    const { width, height, top } = HILLS_SIZE;
    return max(...HILLS.map(([middle, wide, tall, , sink]) => {
      const across = min(1, abs(wrap(x - middle + width / 2, width) - width / 2) / wide);
      return top - height + HILLS_FOOT - sink + tall * (1 - across * across) ** 0.8;
    }));
  });

  // Colinas com roças em curva, eucaliptos e sítios
  const paintColinas = (brush) => {
    const { width, height } = brush, foot = height - HILLS_FOOT, woods = [COLOR.hill, COLOR.hillDark];
    HILLS.forEach(([x, wide, tall, rows, sink], i) => {
      paintDome(brush, { x, wide, tall, foot: foot + sink }, [COLOR.hillLight, COLOR.hill, COLOR.hillDark, COLOR.mist], { fog: 30, rows });
      if (i === 1) paintEucalypts(brush, x - 90, foot - 66, 9, woods);
      if (i === 3) paintEucalypts(brush, x + 30, foot - 82, 7, woods);
    });
    for (const [x, up] of [[150, 58], [560, 66], [880, 60], [1010, 34]]) {
      paintFarHouse(brush, x, height - up, 17, 9, [COLOR.extra5, COLOR.extra6, COLOR.hillDark]);
    }
    for (let n = 0; n < 12; n++) paintGlint(brush, brush.randomInt(width), height - 24 - brush.randomInt(30));
  };

  // Mangueira, jaqueira: copa redonda e fechada no fundo do quintal
  const paintYardTree = (brush, x, foot, size, tones) => {
    brush.limb([[x, foot], [x + 1, foot - size * 0.9]], 5, 3, tones[1], tones[2]);
    for (const [across, up, wide] of [[-0.7, 1.1, 0.8], [0.7, 1.15, 0.8], [0, 1.5, 1]]) {
      paintFoliage(brush, x + across * size, foot - up * size, wide * size, wide * size * 0.66, tones, { tuft: 2.4 });
    }
  };
  // Coqueiro: tronco curvo e folhas em arco
  const paintCoconut = (brush, x, foot, tall, tones) => {
    const lean = brush.jitter(22), top = [x + lean, foot - tall];
    brush.limb([[x, foot], [x + lean * 0.25, foot - tall * 0.5], top], 4, 2, tones[0], tones[2]);
    for (let n = 0; n < 9; n++) {
      const angle = -PI * 0.5 + (n - 4) * 0.46, long = 19 + brush.randomInt(6);
      for (let k = 0; k < long; k++) {
        const px = top[0] + Math.cos(angle) * k, py = top[1] + sin(angle) * k * 0.8 + (k * k) / 44;
        for (let j = 0; j < 4 - (k * 3) / long; j++) brush.put(px, py + j, j === 0 ? (n > 4 ? tones[0] : tones[1]) : tones[2]);
      }
    }
  };
  // Casa vista por trás, do outro lado do quintal: cal azulada pela noite, telhado e janelas acesas
  const paintBackHouse = (brush, x, foot, wide, tall) => {
    const half = wide / 2 + 6;
    for (let i = 0; i < wide; i++) for (let k = 0; k < tall; k++) {
      brush.put(x + i, foot - k, ramp(x + i, k, 1.7 - i / wide + (k < 5 ? 0.6 : 0), [COLOR.extra4, COLOR.extra5, COLOR.extra6]));
    }
    for (let k = 0; k < 17; k++) for (let i = -half + k * 2; i < half - k * 2; i++) {
      brush.put(x + wide / 2 + i, foot - tall - k, (i + k * 3 + 90) % 6 < 1 ? COLOR.hillDark : i > 0 ? COLOR.extra6 : COLOR.hillDark);
    }
    for (let at = 9; at < wide - 12; at += 22) {
      for (let i = -1; i < 9; i++) for (let k = -1; k < 11; k++) {
        const isFrame = i < 0 || i > 7 || k < 0 || k > 9, isBar = i === 3 || k === 5;
        brush.put(x + at + i, foot - 10 - k, isFrame ? COLOR.extra6 : isBar ? COLOR.lampMid : k > 5 ? COLOR.lampGlow : COLOR.lampNear);
      }
    }
  };
  // Fio de lâmpadas entre dois paus
  const paintBulbs = (brush, x, to, y, sag, foot) => {
    for (const at of [x, to]) for (let row = y - 3; row < foot; row++) brush.put(at, row, COLOR.treeDark);
    for (let i = 0; i <= to - x; i++) {
      const t = i / (to - x), row = y + sag * 4 * t * (1 - t);
      brush.put(x + i, row, COLOR.treeDark);
      if (i % 11 === 6) {
        brush.put(x + i, row + 1, COLOR.lampGlow); brush.put(x + i, row + 2, COLOR.lampCore);
        brush.put(x + i + 1, row + 2, COLOR.lampNear); brush.put(x + i - 1, row + 2, COLOR.lampNear);
      }
    }
  };

  // Os quintais da vila: árvores de fruta, coqueiros, fundos de casa e fios de lâmpada
  const QUINTAL_FOOT = 26;
  const paintQuintais = (brush) => {
    const { width, height } = brush, foot = height - QUINTAL_FOOT, green = [COLOR.treeLight, COLOR.tree, COLOR.treeDark];
    const rise = waves(width, [2, 5, 0.2], [5, 3, 0.6], [13, 1.2, 0.1]);
    for (const x of [40, 212, 418, 610, 820, 1010, 1190]) {
      paintYardTree(brush, x + brush.jitter(30), foot + 2, 24 + brush.randomInt(12), [COLOR.tree, COLOR.treeDark, COLOR.treeDark]);
    }
    for (const [x, wide, tall] of [[96, 78, 27], [500, 62, 25], [706, 84, 29], [1070, 70, 26]]) {
      paintBackHouse(brush, x, foot + 4, wide, tall);
    }
    paintBulbs(brush, 176, 300, foot - 52, 12, foot); paintBulbs(brush, 300, 408, foot - 52, 10, foot);
    paintBulbs(brush, 860, 1000, foot - 56, 14, foot);
    for (const [x, tall] of [[196, 92], [330, 70], [574, 96], [676, 74], [944, 88], [1164, 78]]) {
      paintCoconut(brush, x, foot + 4, tall, green);
    }
    for (let x = 0; x < width; x++) for (let y = round(foot - rise[x] + 4); y < height; y++) {
      const deep = y - foot + rise[x] - 4;
      brush.put(x, y, deep < 1 ? COLOR.treeLight : ramp(x, y, deep / 12, [COLOR.tree, COLOR.treeDark], 0.6));
    }
    for (let x = 0; x < width; x += 5 + brush.randomInt(9)) {
      paintFoliage(
        brush, x, foot - rise[wrap(x, width)] + 4, 6 + brush.randomInt(5), 4 + brush.randomInt(3), green, { tuft: 1.6, shine: -0.2 }
      );
    }
  };

  // Uma fileira de milho sobre a ondulação "footOf". Onde a roça é mais viçosa ela cresce mais e solta pendão; quanto mais perto, menos
  // se vê o dourado, que fica por conta das fileiras do fundo
  const paintCornRow = (brush, footOf, { tall, gap, tones, gold, share }) => {
    const lush = waves(brush.width, [2, 0.5, brush.random()], [5, 0.35, brush.random()], [11, 0.25, brush.random()]);
    for (let x = brush.randomInt(gap); x < brush.width; x += gap - 3 + brush.randomInt(7)) {
      const foot = footOf[x], vigor = lush[x], high = round(tall + brush.randomInt(8) + vigor * 6), lean = brush.jitter(5);
      for (let k = 0; k < high; k++) brush.put(x + lean * (k / high) ** 2, foot - k, tones[1]);
      for (let k = 6 + brush.randomInt(4); k < high - 3; k += 4 + brush.randomInt(4)) {
        const side = brush.chance(0.5) ? 1 : -1, long = 6 + brush.randomInt(7), rise = 3 + brush.randomInt(3),
          from = x + lean * (k / high) ** 2;
        for (let i = 0; i < long; i++) {
          const y = foot - k - min(i, rise) + max(0, i - rise) ** 1.6 * 0.5;
          brush.put(from + side * i, y, side > 0 ? tones[0] : tones[1]);
          if (i < long * 0.6) brush.put(from + side * i, y + 1, side > 0 ? tones[1] : tones[2]);
        }
      }
      if (vigor + brush.random() * 1.4 - 0.7 < 1 - share * 2) continue;
      for (let i = -2; i <= 2; i++) if (i % 2 === 0 || brush.chance(0.5)) {
        brush.limb([[x + lean, foot - high], [x + lean + i * 1.5, foot - high - 5 + abs(i)]], 1, 1, gold[i > 0 ? 0 : 1]);
      }
    }
  };
  const paintScarecrow = (brush, x, foot, tones) => {
    brush.limb([[x, foot], [x, foot - 50]], 2, 2, tones[0], tones[2]); brush.line(x - 17, x + 17, foot - 40, tones[0]);
    for (let i = -15; i <= 15; i++) for (let k = 0; k < 7 + (abs(i) < 7 ? 14 : (i * 5 + 20) % 4); k++) {
      brush.put(x + i, foot - 41 + k, (i + k) % 5 ? tones[1] : tones[2]);
    }
    brush.disc(x, foot - 47, 4, tones[0]);
    for (let i = -9; i <= 9; i++) brush.put(x + i, foot - 50, tones[2]);
    for (let k = 0; k < 5; k++) brush.line(x - 5 + k * 0.6, x + 5 - k * 0.6, foot - 51 - k, tones[1]);
  };
  // A roça, perto: fileiras de pés de milho com o pendão dourado, e dois espantalhos de braços abertos: [fileira, x]
  const ROCA_FOOT = 150, SCARECROWS = [[1, 340], [2, 930]];
  const paintRoca = (brush) => {
    const { width, height } = brush, top = height - ROCA_FOOT;
    const night = [COLOR.tree, COLOR.treeDark, COLOR.hillDark], near = [COLOR.leafDark, COLOR.tree, COLOR.treeDark];
    const looks = [
      { tall: 22, gap: 8, tones: night, gold: [COLOR.ipeLight, COLOR.ipe], share: 0.62 },
      { tall: 26, gap: 10, tones: night, gold: [COLOR.ipe, COLOR.fieldDark], share: 0.5 },
      { tall: 31, gap: 12, tones: near, gold: [COLOR.ipe, COLOR.fieldDark], share: 0.3 },
      { tall: 36, gap: 14, tones: near, gold: [COLOR.fieldDark, COLOR.leafDark], share: 0.24 },
      { tall: 40, gap: 15, tones: near, gold: [COLOR.leafDark, COLOR.tree], share: 0.2 },
    ];
    const rows = looks.map(
      (_, n) => waves(width, [1, 7 + n, 0.1 + n * 0.13], [3, 3 + n, 0.4 + n * 0.21]).map((sway) => round(top + n * n * 4 + n * 8 + sway))
    );
    looks.forEach((look, n) => {
      for (let x = 0; x < width; x++) {
        const foot = rows[n][x], end = rows[n + 1]?.[x] ?? height;
        for (let y = foot - 6; y < end; y++) brush.put(x, y, ramp(x, y, (y - foot) / 26 + 0.4, [COLOR.treeDark, COLOR.extra10], 0.7));
      }
      for (const [row, x] of SCARECROWS) {
        if (row === n) paintScarecrow(brush, x, rows[n][x] + 4, [COLOR.extra5, COLOR.extra6, COLOR.treeDark]);
      }
      paintCornRow(brush, rows[n], look);
    });
  };

  // Janela que pisca, lâmpada que balança, vaga-lume: pontos quentes que tremem no fundo
  const twinkle = (every) => (frame, { rowAt, time }) => {
    const first = max(0, rowAt(96)), last = min(frame.height, rowAt(-10)), turn = floor(time * 6) * 13;
    for (let row = first; row < last; row++) for (let x = (row * 7 + turn) % every; x < frame.width; x += every) {
      const at = row * frame.width + x, color = frame.pixels[at];
      if (color === COLOR.lampGlow) frame.pixels[at] = COLOR.lampCore;
      if (color === COLOR.lampNear) frame.pixels[at] = COLOR.lampGlow;
    }
  };

  // --- A terra ------------------------------------------------------------------------------------------
  // O barranco é talhado como uma gravura de cordel: faixas lisas de cor e, dentro delas, os riscos que a goiva deixa na madeira

  const BANDS = [[0, COLOR.soil], [30, COLOR.soilDark], [94, COLOR.soilDeep], [176, COLOR.burrow]]; // a partir de que fundura
  const bandAt = (depth) => max(0, BANDS.findLastIndex(([from]) => depth >= from));

  // Risco de goiva: fino nas pontas e grosso no meio, com a sombra embaixo
  const paintStroke = (brush, x, rowOf, long, light, dark) => {
    for (let i = 0; i < long; i++) {
      const y = rowOf(x + i), isThick = i > long * 0.25 && i < long * 0.75;
      brush.put(x + i, y, light); if (isThick) brush.put(x + i, y + 1, light);
      if (dark && i > 2) brush.put(x + i, y + (isThick ? 2 : 1), dark);
    }
  };

  // O que a vila perdeu ou enterrou: [desenho, x, fundura]
  const BURIED = [
    ['roda', 150, 74], ['ferradura', 330, 46], ['botija', 520, 128], ['garrafa', 668, 58], ['moringa', 790, 84], ['ferradura', 900, 112],
    ['osso', 420, 92],
  ];
  const paintBuried = {
    roda: (brush, x, y) => { // roda de carro de boi
      for (let n = 0; n < 130; n++) for (const far of [19, 18, 17]) {
        brush.put(x + Math.cos(n / 20.7) * far, y + sin(n / 20.7) * far, far > 18 ? COLOR.soil : COLOR.logDark);
      }
      for (let n = 0; n < 6; n++) {
        brush.limb([[x, y], [x + Math.cos(n * PI / 3 + 0.3) * 17, y + sin(n * PI / 3 + 0.3) * 17]], 2, 2, COLOR.soil, COLOR.logDark);
      }
      brush.disc(x, y, 4, COLOR.logDark); brush.disc(x, y, 1.6, COLOR.soilLight);
    },
    ferradura: (brush, x, y) => {
      for (let n = -26; n <= 26; n++) for (const far of [6, 7, 8]) {
        brush.put(x + sin(n / 11) * far, y - Math.cos(n / 11) * far, far === 8 ? COLOR.rockLight : far === 7 ? COLOR.rock : COLOR.rockDark);
      }
    },
    garrafa: (brush, x, y) => {
      brush.limb([[x, y], [x + 11, y + 5]], 5, 5, COLOR.taboaLeaf, COLOR.taboaDark);
      brush.limb([[x + 11, y + 5], [x + 16, y + 7]], 2, 2, COLOR.taboaLight, COLOR.taboaDark);
    },
    moringa: (brush, x, y) => {
      paintLump(brush, x, y, 8, 7, [COLOR.moundLight, COLOR.mound, COLOR.moundDark]);
      brush.limb([[x, y - 6], [x + 1, y - 12]], 4, 5, COLOR.moundLight, COLOR.mound);
      brush.line(x - 6, x + 6, y - 1, COLOR.extra2);
    },
    botija: (brush, x, y) => { // a panela de moedas das histórias
      paintLump(brush, x, y, 11, 9, [COLOR.mound, COLOR.moundDark, COLOR.extra10]); brush.oval(x, y - 8, 8, 2.4, COLOR.burrow);
      for (const [dx, dy] of [[-4, -9], [0, -10], [4, -9], [-1, -8], [13, 7], [17, 8], [-15, 8]]) {
        brush.put(x + dx, y + dy, COLOR.nest); brush.put(x + dx + 1, y + dy, COLOR.nestLight);
      }
    },
    osso: (brush, x, y) => {
      brush.limb([[x, y], [x + 12, y + 4]], 2, 2, COLOR.extra2, COLOR.extra3);
      for (const [dx, dy] of [[0, -1], [-1, 1], [12, 3], [11, 6]]) brush.disc(x + dx, y + dy, 1.3, COLOR.extra2);
    },
  };

  // A pele do chão: terra batida pelos pés da festa, moitinhas de capim aqui e ali, e papel picado por cima
  const paintCrust = (brush) => {
    const patches = waves(brush.width, [9, 1, 0.3], [23, 0.8, 0.1], [4, 0.6, 0.6]);
    const tips = grassHeights(brush, ['0310', '0421', '021043', '0432103', '02410']),
      roots = grassHeights(brush, ['5464', '4653', '635', '554']);
    for (let x = 0; x < brush.width; x++) {
      const isGrassy = patches[x] > 0.35, wear = (x * 7) % 11;
      brush.put(x, GROUND_LINE, isGrassy ? COLOR.grassLight : wear < 7 ? COLOR.extra2 : COLOR.soilLight);
      for (let k = 1; k < 5; k++) brush.put(x, GROUND_LINE + k, k < 3 || (k === 3 && wear > 4) ? COLOR.soilLight : COLOR.soil);
      if (!isGrassy) continue;
      for (let k = -tips[x]; k < roots[x]; k++) {
        brush.put(x, GROUND_LINE + k, k === -tips[x] || k < 1 ? COLOR.grassLight : k < roots[x] - 2 ? COLOR.grass : COLOR.grassDark);
      }
    }
    const paper = [COLOR.buritiFruit, COLOR.nest, COLOR.taboaSpikeLight, COLOR.extra7, COLOR.taboaLeaf, COLOR.white];
    for (let x = 0, n = 0; x < brush.width; x += 3 + brush.randomInt(19), n++) {
      const y = GROUND_LINE - 1 + brush.randomInt(5), color = paper[n % paper.length];
      brush.put(x, y, color); brush.put(x + 1, y, color);
    }
  };

  const paintEarth = (brush) => {
    const { width, height } = brush, shallow = waves(width, [3, 4, 0.2], [8, 2.2, 0.5], [19, 0.8]),
      deep = waves(width, [2, 9, 0.7], [5, 5, 0.2], [13, 1.5]);
    const bend = (x, depth) => lerp(shallow[wrap(x, width)], deep[wrap(x, width)], clamp((depth - 20) / 60, 0, 1));
    for (let x = 0; x < width; x++) for (let y = GROUND_LINE; y < height; y++) {
      const depth = y - GROUND_LINE + bend(x, y - GROUND_LINE), band = bandAt(depth), isLip = band > 0 && depth - BANDS[band][0] < 1.2;
      brush.put(x, y, isLip ? BANDS[band - 1][1] : band < 3 && BANDS[band + 1][0] - depth < 1.6 ? BANDS[band + 1][1] : BANDS[band][1]);
    }
    const lights = [COLOR.soilLight, COLOR.soil, COLOR.soilDark, COLOR.soilDeep], darks = [COLOR.soilDark, COLOR.soilDeep, COLOR.burrow, 0];
    for (let depth = 10, row = 0; depth < height - 14; depth += depth < 30 ? 7 : 9, row++) {
      for (let x = brush.randomInt(30); x < width; x += 16 + brush.randomInt(depth < 30 ? 44 : 34)) {
        const long = 7 + brush.randomInt(17), band = bandAt(depth + 1);
        paintStroke(brush, x, (at) => GROUND_LINE + depth - bend(at, depth) + sin(at * 0.09 + row) * 1.2, long, lights[band], darks[band]);
        x += long;
      }
    }
    for (const [name, x, depth] of BURIED) paintBuried[name](brush, x, GROUND_LINE + depth);
    for (let x = 14; x < width; x += 26 + brush.randomInt(50)) {
      paintLump(
        brush, x, GROUND_LINE + 12 + brush.randomInt(14), 2 + brush.randomInt(3), 1 + brush.randomInt(2),
        [COLOR.rockLight, COLOR.rock, COLOR.rockDark]
      );
    }
    for (let x = 0; x < width; x++) brush.put(x, height - 1, BANDS[3][1]); // lisa: é ela que se estica até o fundo do mapa
    paintCrust(brush);
  };

  // Pedra solta empilhada sem massa: serve de muro e, na primeira fiada, de calçamento
  const paintStoneWall = (brush) => {
    const { width, height } = brush;
    const kinds = [ // cinza, rosada e escura
      [COLOR.rockLight, COLOR.rock, COLOR.rockDark], [COLOR.extra3, COLOR.rock, COLOR.rockDark],
      [COLOR.rock, COLOR.rockDark, COLOR.extra10],
    ];
    for (let x = 0; x < width; x++) for (let y = GROUND_LINE; y < height; y++) brush.put(x, y, COLOR.extra10);
    for (let y = GROUND_LINE, row = 0; y < height; row++) {
      const tall = row ? 9 + brush.randomInt(6) : 7;
      for (let x = brush.randomInt(9); x < width + 4;) {
        const wide = row ? 10 + brush.randomInt(13) : 7 + brush.randomInt(6),
          [light, main, dark] = kinds[row ? brush.randomInt(3) : brush.randomInt(2)];
        for (let i = 0; i < wide - 1; i++) for (let k = 0; k < tall - 1; k++) {
          const side = min(i, wide - 2 - i), end = min(k, tall - 2 - k);
          if (side + end < 2) continue;
          brush.put(
            x + i, y + k,
            k < 2 && i > 1 ? light : k > tall - 4 || i < 2 ? dark : i > wide - 4 ? light : (i * 5 + k * 3 + x) % 23 < 2 ? dark : main
          );
        }
        x += wide;
      }
      y += tall;
    }
  };

  // Tábuas deitadas, com veios, nós e cabeças de prego
  const paintPlanks = (brush) => {
    const { width, height } = brush, veins = waves(width, [5, 1.4, 0.2], [12, 1, 0.7]);
    for (let y = GROUND_LINE, row = 0; y < height; y += 10, row++) {
      for (let x = 0; x < width; x++) for (let k = 0; k < 10; k++) {
        const isVein = round(k + veins[wrap(x + row * 61, width)] * 1.4) === 5 && (x + row * 37) % 50 < 34;
        brush.put(x, y + k, k === 0 ? COLOR.logLight : k === 9 ? COLOR.extra10 : isVein || k === 8 ? COLOR.logDark : COLOR.log);
      }
      for (let x = brush.randomInt(60); x < width; x += 54 + brush.randomInt(40)) {
        for (let k = 1; k < 9; k++) { brush.put(x, y + k, COLOR.logDark); brush.put(x + 1, y + k, COLOR.logLight); }
        for (const side of [-4, 5]) { brush.put(x + side, y + 3, COLOR.extra10); brush.put(x + side, y + 7, COLOR.extra10); }
      }
    }
  };

  // Parede dos porões e da cisterna: tijolo assentado à mão, com uns poucos que pegaram luz
  const paintBricks = (brush) => {
    const { width, height } = brush;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const row = floor(y / 8), along = wrap(x + (row % 2) * 10, 20), isJoint = y % 8 === 7 || along === 19;
      brush.put(x, y, isJoint ? COLOR.burrow : COLOR.extra10);
    }
    for (let row = 0; row < height / 8; row++) for (let i = 0; i < width / 20; i++) {
      const x = i * 20 - (row % 2) * 10, y = row * 8, luck = brush.random();
      if (luck > 0.62) for (let k = 1; k < 18; k++) brush.put(x + k, y, COLOR.soilDeep);
      if (luck > 0.86) for (let k = 1; k < 18; k++) for (let j = 1; j < 6; j++) if ((k + j) % 2) brush.put(x + k, y + j, COLOR.soilDeep);
      if (luck < 0.08) for (let k = 0; k < 19; k++) for (let j = 0; j < 7; j++) brush.put(x + k, y + j, COLOR.burrow);
    }
  };

  // --- Enfeites que nascem sozinhos ---------------------------------------------------------------------

  const paintMarigold = (pen, x, row) => { // cravo-de-defunto: touceira baixa de flor alaranjada
    for (let i = -7; i <= 7; i += 3) {
      const tall = 6 + pen.randomInt(6), tip = x + i * 1.3;
      pen.limb([[x + i * 0.5, row], [tip, row - tall]], 1, 1, COLOR.leaf, COLOR.leaf); pen.put(tip - 1, row - tall * 0.5, COLOR.leafLight);
      pen.disc(tip, row - tall, 1.6, i % 2 ? COLOR.nest : COLOR.canaryHead); pen.put(tip, row - tall - 1, COLOR.nestLight);
    }
  };
  const paintGrassClump = (pen, x, row, tall) => paintTuft(pen, x, row, [COLOR.grassLight, COLOR.grass, COLOR.grassDark], tall);
  const paintStreamer = (pen, x, row) => { // serpentina caída
    const [light, dark] = pen.chance(0.5) ? [COLOR.extra7, COLOR.extra8] : [COLOR.taboaSpikeLight, COLOR.taboaSpike];
    for (let i = 0; i < 17; i++) {
      const y = row - 1 - abs(sin(i * 0.55)) * 4; pen.put(x + i, y, i % 6 < 3 ? light : dark); pen.put(x + i, y + 1, dark);
    }
  };
  const WICK = [ // a chama da vela
    [0, 1, COLOR.lampGlow], [0, 0, COLOR.lampCore], [0, -1, COLOR.lampCore], [0, -2, COLOR.lampGlow], [1, 0, COLOR.lampNear],
    [-1, 0, COLOR.lampNear],
  ];
  const DRY = 226; // no canal a água começa logo abaixo daqui: vela nenhuma fica mais funda
  const paintNiche = (pen, x, spot) => { // vela acesa num vão da parede, que clareia os tijolos em volta
    const row = min(spot, DRY);
    pen.oval(x, row, 17, 14, (distance, across, down) => (
      BAYER[(round(down * 14) & 3) * 4 + (round(across * 17) & 3)] < (1 - distance) * 13 ? COLOR.soilDark : 0
    ));
    for (let i = -6; i <= 6; i++) for (let k = -8; k <= 6; k++) {
      const isIn = k > -3 || hypot(i / 6, (k + 3) / 5) < 1;
      if (isIn) pen.put(x + i, row + k, hypot(i, k + 1) < 4 ? COLOR.lampMid : COLOR.lampFar);
    }
    for (let i = -8; i <= 8; i++) { pen.put(x + i, row + 7, COLOR.soilLight); pen.put(x + i, row + 8, COLOR.soilDark); }
    for (let k = 0; k < 5; k++) for (let i = -1; i < 2; i++) pen.put(x + i, row + 6 - k, i > 0 ? COLOR.extra1 : COLOR.extra2);
    for (const [i, k, color] of WICK) pen.put(x + i, row + k, color);
  };
  const paintWeb = (pen, x, row) => { // teia com um fio solto
    for (let n = 0; n < 4; n++) pen.limb([[x, row], [x - 8 + n * 6, row + 9 - abs(n - 1.5) * 3]], 1, 1, COLOR.extra6, COLOR.extra6);
    for (let i = -6; i < 8; i++) pen.put(x + i, row + 5 - abs(i) * 0.4, COLOR.extra6);
  };
  const paintChaff = (pen, x, row) => { // palha espalhada
    for (let i = -5; i < 6; i++) pen.put(x + i, row - (i * i) % 3, i % 2 ? COLOR.fieldLight : COLOR.field);
  };
  const TRIMS = [
    { on: 'top', every: 46, odds: 0.5, reach: 14, room: 130, paint: (pen, x, row) => paintGrassClump(pen, x, row, 6 + pen.randomInt(6)) },
    { on: 'top', every: 230, odds: 0.6, reach: 16, room: 130, paint: paintMarigold },
    { on: 'top', every: 310, odds: 0.5, reach: 20, room: 130, paint: paintStreamer },
    { on: 'floor', every: 70, odds: 0.6, reach: 12, paint: paintChaff },
    { on: 'roof', every: 96, odds: 0.5, reach: 12, room: 40, paint: paintWeb },
    { on: 'back', every: 190, odds: 0.7, reach: 10, room: 56, paint: paintNiche },
  ];

  return {
    crest: CREST, tones: TONES, trims: TRIMS,
    layers: [
      {
        name: 'morros', parallax: 0.04, climb: 0.05, width: 1000, height: 100, top: 116, liftShare: 0.6, seed: 24, below: 'haze',
        paint: paintMorros,
      },
      { name: 'colinas', parallax: 0.1, climb: 0.09, ...HILLS_SIZE, liftShare: 0.6, seed: 6, below: 'mist', paint: paintColinas },
      {
        name: 'quintais', parallax: 0.24, climb: 0.2, width: 1240, height: 150, top: 118, liftShare: 0.5, seed: 29, below: 'treeDark',
        paint: paintQuintais, animate: twinkle(23),
      },
      {
        name: 'roca', parallax: 0.48, climb: 0.4, width: 1200, height: 210, top: 44, liftShare: 0, seed: 13, below: 'extra10',
        paint: paintRoca,
      },
    ],
    soil: { width: 960, height: 236, seed: 613, paint: paintEarth },
    stone: { width: 320, height: 140, seed: 5, paint: paintStoneWall },
    wood: { width: 280, height: 124, seed: 8, paint: paintPlanks },
    wall: { width: 240, height: 160, seed: 21, paint: paintBricks },
    edges: { floor: [COLOR.soilLight, COLOR.soil], roof: [COLOR.soilDark, COLOR.soilDeep], side: [COLOR.soilLight, COLOR.soil] },
    edgesOf: {
      pedra: { floor: [COLOR.rockLight, COLOR.rock], roof: [COLOR.rockDark], side: [COLOR.rockLight, COLOR.rock] },
      madeira: { floor: [COLOR.logLight, COLOR.log], roof: [COLOR.logDark, COLOR.extra10], side: [COLOR.logLight, COLOR.log] },
    },
    shadow: 'burrow',
  };
})();
