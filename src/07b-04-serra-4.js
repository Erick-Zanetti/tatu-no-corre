/* =====================================================================================================
   O QUE A SERRA GUARDA NA PEDRA: as pinturas da gruta, os ossos de um bicho antigo e os geodos
   ===================================================================================================== */

(() => {
  // Tinta velha na pedra: falhada, e aqui e ali mais clara
  const speck = (x, y) => { const n = Math.sin(x * 12.9898 + y * 78.233) * 43758.5453; return n - Math.floor(n); };
  const faded = (paint) => (brush) => {
    paint(brush);
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      if (!brush.get(x, y)) continue;
      if (speck(x, y) > 0.955 || speck(x >> 2, y >> 1) > 0.965) brush.put(x, y, 0);
      else if (brush.get(x, y) === COLOR.taboaSpike && speck(x >> 1, (y >> 1) + 40) > 0.76) brush.put(x, y, COLOR.taboaSpikeLight);
    }
  };
  const stroke = (brush, points, width = 3) => brush.limb(points, width, width, COLOR.taboaSpike, COLOR.taboaSpike);
  const painted = (width, height, paint, seed) => drawing(width, height, faded(paint), seed);

  // --- Pinturas da gruta ----------------------------------------------------------------------------------

  addSprites({
    // Mãos carimbadas na parede
    serraMao: drawing(34, 26, faded((brush) => {
      for (const [x, y, size] of [[8, 16, 1], [24, 12, 1.15]]) {
        brush.oval(x, y, 3.4 * size, 4 * size, COLOR.taboaSpike);
        for (const [dx, dy, long] of [[-3, -3, 4], [-1, -4, 6], [1, -4, 6], [3, -3, 5]])
          stroke(brush, [[x + dx * size, y + dy * size], [x + dx * 1.7 * size, y + (dy - long) * size]], 1);
        stroke(brush, [[x + 3, y + 1], [x + 7, y - 2]], 1);
      }
    }), 6),
    serraPinturaEma: painted(66, 66, (brush) => {
      brush.oval(26, 32, 19, 12, COLOR.taboaSpike);
      stroke(brush, [[40, 28], [47, 16], [45, 6], [52, 5]], 3); stroke(brush, [[50, 5], [59, 8]], 2);
      stroke(brush, [[22, 42], [18, 54], [22, 64], [28, 64]], 2); stroke(brush, [[32, 42], [36, 53], [31, 64], [38, 64]], 2);
      for (let i = 0; i < 6; i++) stroke(brush, [[12 + i * 3, 26 + i], [2 + i * 2, 34 + i * 3]], 1);
      for (let i = 0; i < 5; i++) stroke(brush, [[18 + i * 5, 27], [15 + i * 5, 37]], 1);
      for (let i = 0; i < 4; i++) brush.limb([[19 + i * 6, 25], [16 + i * 6, 39]], 1, 1, COLOR.taboaTip, COLOR.taboaTip);
    }, 3),
    serraPinturaVeado: painted(76, 64, (brush) => {
      brush.oval(32, 34, 21, 9, COLOR.taboaSpike);
      stroke(brush, [[48, 30], [57, 19], [66, 21]], 4);
      stroke(brush, [[57, 18], [54, 8], [48, 3]], 1);
      stroke(brush, [[55, 11], [61, 4]], 1);
      stroke(brush, [[59, 18], [63, 9], [70, 5]], 1);
      stroke(brush, [[62, 11], [58, 5]], 1);
      for (const [x, lean] of [[16, -4], [23, 1], [43, 2], [49, 7]]) stroke(brush, [[x, 40], [x + lean, 51], [x + lean + 1, 62]], 2);
      stroke(brush, [[12, 32], [6, 28]], 2);
      for (let i = 0; i < 6; i++) brush.limb([[17 + i * 6, 29], [17 + i * 6, 40]], 1, 1, COLOR.taboaTip, COLOR.taboaTip);
    }, 4),
    serraPinturaPeixe: painted(54, 28, (brush) => {
      brush.oval(24, 14, 18, 9, COLOR.taboaSpike); brush.oval(24, 14, 14, 5.6, 0);
      stroke(brush, [[40, 14], [51, 4]], 3); stroke(brush, [[40, 14], [51, 24]], 3); stroke(brush, [[51, 4], [47, 14], [51, 24]], 1);
      for (let i = 0; i < 4; i++) stroke(brush, [[17 + i * 6, 7], [14 + i * 6, 21]], 1);
      brush.disc(11, 12, 1, COLOR.taboaSpike);
    }, 5),
    serraPinturaGente: painted(86, 48, (brush) => {
      for (let i = 0; i < 5; i++) {
        const x = 10 + i * 16, up = i % 2 ? 3 : 0;
        stroke(brush, [[x, 14 - up], [x, 30 - up]], 3); brush.disc(x, 9 - up, 2.6, COLOR.taboaSpike);
        stroke(brush, [[x, 30 - up], [x - 4, 38], [x - 6, 46]], 2); stroke(brush, [[x, 30 - up], [x + 4, 37], [x + 3, 46]], 2);
        stroke(brush, [[x, 18 - up], [x - 8, 14 + up]], 2); stroke(brush, [[x, 18 - up], [x + 8, 14 + up]], 2);
        for (const lean of [-3, 0, 3]) stroke(brush, [[x, 6 - up], [x + lean, 2 - up]], 1);
      }
    }, 6),
    serraPinturaTatu: painted(66, 40, (brush) => {
      brush.oval(29, 26, 21, 19, (_, across, down) => (down > 0.12 ? 0 : COLOR.taboaSpike)); // o casco, com as cintas riscadas
      for (let i = 0; i < 4; i++) brush.limb([[20 + i * 6, 8], [17 + i * 7, 18], [17 + i * 7, 29]], 1, 1, COLOR.taboaTip, COLOR.taboaTip);
      stroke(brush, [[47, 25], [54, 24], [63, 31]], 5); stroke(brush, [[52, 22], [50, 14]], 2); stroke(brush, [[55, 22], [56, 14]], 2);
      stroke(brush, [[9, 25], [3, 31], [1, 38]], 2);
      for (const x of [15, 21, 36, 42]) stroke(brush, [[x, 28], [x - 1, 37], [x + 3, 37]], 3);
    }, 7),
    serraPinturaSol: painted(48, 48, (brush) => {
      brush.oval(24, 24, 14, 14, COLOR.taboaSpike);
      brush.oval(24, 24, 11, 11, 0);
      brush.oval(24, 24, 8, 8, COLOR.taboaTip);
      brush.oval(24, 24, 4.6, 4.6, 0);
      brush.disc(24, 24, 2, COLOR.taboaSpike);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        stroke(brush, [[24 + Math.cos(a) * 16, 24 + Math.sin(a) * 16], [24 + Math.cos(a) * 22, 24 + Math.sin(a) * 22]], 2);
      }
    }, 8),
    serraPinturaLagarto: painted(70, 34, (brush) => {
      stroke(brush, [[2, 6], [10, 16], [22, 17], [50, 16]], 4);
      brush.oval(34, 16, 13, 5, COLOR.taboaSpike);
      brush.oval(56, 15, 8, 5, COLOR.taboaSpike);
      stroke(brush, [[25, 18], [19, 26], [14, 26]], 2);
      stroke(brush, [[25, 14], [20, 6], [15, 7]], 2);
      stroke(brush, [[44, 18], [48, 27], [54, 27]], 2);
      stroke(brush, [[44, 14], [47, 5], [53, 5]], 2);
      for (let i = 0; i < 5; i++) brush.put(26 + i * 5, 16, COLOR.taboaTip);
      for (let i = 0; i < 5; i++) brush.put(27 + i * 5, 16, COLOR.taboaTip);
    }, 9),
    // O retrato vivo, porta de uma fase secreta: parado, acenando (dois desenhos) e de olho fechado
    ...Object.fromEntries([1, 2, 3, 4].map((pose) => [`serraRetrato${pose}`, painted(38, 32, (brush) => {
      brush.oval(16, 19, 11, 12, COLOR.taboaSpike); // o casco, de pé, com as cintas
      for (let i = 0; i < 4; i++)
        brush.limb([[7 + i, 13 + i * 4], [15, 11 + i * 4], [24 - i, 14 + i * 4]], 1, 1, COLOR.taboaTip, COLOR.taboaTip);
      brush.oval(26, 9, 6, 5, COLOR.taboaSpike); stroke(brush, [[29, 10], [36, 13]], 3); // a cabeça e o focinho
      stroke(brush, [[23, 5], [21, 0]], 2); stroke(brush, [[27, 5], [28, 0]], 2);
      stroke(brush, [[12, 29], [11, 31]], 3); stroke(brush, [[20, 29], [22, 31]], 3); stroke(brush, [[6, 24], [1, 29]], 2); // pés e rabo
      const paw = [[[25, 19], [31, 23]], [[25, 18], [32, 15], [34, 8]], [[25, 18], [32, 16], [37, 10]], [[25, 19], [31, 23]]][pose - 1];
      stroke(brush, paw, 2);
      if (pose === 4) brush.limb([[25, 9], [28, 9]], 1, 1, COLOR.taboaTip, COLOR.taboaTip); else brush.disc(27, 8, 1, COLOR.white);
    }, 21)])),
    // O retrato da própria serra: a montanha com o oco por dentro, a agulha e três pontos claros. Cada ponto é um ovo
    serraPinturaMapa: painted(150, 88, (brush) => {
      stroke(brush, [[3, 80], [30, 66], [52, 46], [70, 40], [90, 12], [97, 14], [112, 34], [126, 38], [128, 60], [147, 80]], 3);
      stroke(brush, [[108, 30], [107, 12]], 3); stroke(brush, [[102, 11], [113, 11]], 2); // a agulha
      stroke(brush, [[28, 72], [52, 70], [74, 74], [96, 66], [126, 64]], 2); // o túnel
      stroke(brush, [[72, 42], [71, 72]], 1);
      for (const [x, y] of [[107, 6], [49, 80], [134, 50]]) {
        brush.oval(x, y, 4, 4.6, COLOR.taboaTip); brush.oval(x, y, 2, 2.4, COLOR.white);
      }
      stroke(brush, [[49, 71], [49, 75]], 1); stroke(brush, [[139, 43], [142, 38], [145, 43]], 1);
      brush.oval(20, 18, 8, 8, COLOR.taboaSpike); brush.oval(20, 18, 5, 5, 0);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        stroke(brush, [[20 + Math.cos(a) * 10, 18 + Math.sin(a) * 10], [20 + Math.cos(a) * 14, 18 + Math.sin(a) * 14]], 1);
      }
    }, 10),
    // Onde falta um bicho: a pedra lascou no meio dele, e sobraram na parede o rabo, a ponta das patas e o focinho
    serraPinturaFalta: drawing(104, 52, (brush) => {
      faded((pen) => {
        stroke(pen, [[2, 8], [10, 20], [24, 25], [70, 24]], 5);
        pen.oval(48, 24, 20, 7, COLOR.taboaSpike);
        pen.oval(86, 22, 12, 7, COLOR.taboaSpike);
        stroke(pen, [[34, 26], [26, 40], [18, 41]], 3);
        stroke(pen, [[34, 21], [28, 7], [20, 8]], 3);
        stroke(pen, [[64, 26], [70, 42], [79, 42]], 3);
        stroke(pen, [[64, 21], [68, 6], [77, 6]], 3);
      })(brush);
      brush.oval(48, 25, 33, 20, (distance, across, down) => {
        const ragged = distance + Math.sin(across * 15 + down * 4) * 0.1 + Math.sin(down * 13) * 0.08;
        if (ragged > 0.93) return 0;
        const isEdge = ragged > 0.78, light = across - down;
        return isEdge ? (light < -0.2 ? COLOR.burrow : COLOR.rockLight)
          : speck(Math.round(across * 33) >> 2, Math.round(down * 20) >> 1) > 0.76 ? COLOR.rockDark : COLOR.rock;
      });
    }, 12),
  });

  // --- A câmara do gigante -------------------------------------------------------------------------------

  // Quem morou na serra viu o bicho, ou o desenhou de ouvir contar: um tatu do tamanho de uma casa, e a gente miúda em volta
  const paintGiant = (brush) => {
    brush.oval(74, 62, 50, 54, (_, across, down) => (down > 0.1 ? 0 : COLOR.taboaSpike)); // o casco
    for (let i = 0; i < 7; i++) { // as cintas
      const lean = (i - 3) * 7;
      const band = [[74 + lean * 1.7, 20 + Math.abs(lean) * 0.7], [74 + lean * 2, 42], [74 + lean * 2, 64]];
      brush.limb(band, 2, 2, COLOR.taboaTip, COLOR.taboaTip);
    }
    brush.oval(130, 50, 14, 11, COLOR.taboaSpike); stroke(brush, [[138, 52], [154, 65]], 7); // a cabeça e o focinho
    stroke(brush, [[125, 44], [121, 29]], 5); stroke(brush, [[133, 43], [137, 29]], 5);
    stroke(brush, [[26, 58], [12, 68], [4, 82]], 5);
    for (const [x, lean] of [[44, -3], [58, 2], [94, -2], [108, 3]]) { // patas, com as garras abertas
      stroke(brush, [[x, 62], [x + lean, 80]], 7);
      for (const claw of [-5, 0, 5]) stroke(brush, [[x + lean + claw * 0.5, 80], [x + lean + claw + 3, 87]], 2);
    }
    for (const [x, foot, arms] of [[10, 87, 1], [24, 87, -1], [136, 87, 1], [152, 87, -1], [164, 87, 1], [82, 9, 1]]) { // gente
      stroke(brush, [[x, foot - 13], [x, foot - 6]], 2); brush.disc(x, foot - 16, 1.6, COLOR.taboaSpike);
      stroke(brush, [[x, foot - 6], [x - 3, foot]], 1); stroke(brush, [[x, foot - 6], [x + 3, foot]], 1);
      stroke(brush, [[x - 5, foot - 12 - arms * 4], [x, foot - 11], [x + 5, foot - 12 - arms * 4]], 1);
    }
  };

  // Moldura da janela: a beirada roída do vão, com a luz de fora na quina e capim no peitoril
  const paintWindow = (brush) => {
    const middleX = brush.width / 2, middleY = brush.height / 2;
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      const across = (x - middleX) / 81, down = (y - middleY) / 62, turn = Math.atan2(down, across), distance = Math.hypot(across, down);
      const inner = 0.9 + Math.sin(turn * 5 + 1) * 0.035 + Math.sin(turn * 9) * 0.022 + (speck(Math.round(turn * 22), 3) - 0.5) * 0.05,
        thick = (distance - inner) * 62, outer = 9 + Math.sin(turn * 4) * 2.5 + speck(Math.round(turn * 30), 9) * 3;
      if (thick < 0 || thick > outer) continue;
      const isLit = down > 0.1 || across < -0.3; // o sol entra da direita e do alto: bate no peitoril e no lado de lá
      brush.put(x, y, thick < 2 ? (isLit ? COLOR.waterfall : COLOR.rock) : thick < 4.5 ? (isLit ? COLOR.rockLight : COLOR.rockDark)
        : thick < outer - 2 ? (speck(x >> 2, y >> 1) > 0.5 ? COLOR.rockDark : COLOR.extra3) : COLOR.extra3);
    }
    for (let n = 0; n < 26; n++) { // capim
      const x = middleX - 52 + n * 4 + brush.jitter(3), foot = middleY + 62 * 0.93 * Math.sqrt(Math.max(0, 1 - ((x - middleX) / 78) ** 2));
      for (let k = 0, tall = 3 + brush.randomInt(8), lean = brush.jitter(0.5); k < tall; k++)
        brush.put(x + lean * k, foot - k, k > tall - 3 ? COLOR.grassLight : COLOR.grass);
    }
  };

  // Samambaia que pende da boca do sumidouro
  const paintHanging = (brush) => {
    const { width } = brush;
    for (let n = 0; n < 8; n++) {
      const from = width * (0.2 + 0.6 * brush.random()), long = 22 + brush.randomInt(30), sway = brush.jitter(13),
        tone = [COLOR.leafDark, COLOR.leaf, COLOR.leafLight][n % 3];
      for (let k = 0; k < long; k++) {
        const t = k / long, x = from + sway * t * t, side = 4.6 * Math.sin(Math.PI * (0.12 + t * 0.86));
        brush.put(x, k, tone);
        if (k % 3 === 0) for (let i = 1; i <= side; i++) { brush.put(x + i, k + i * 0.7, tone); brush.put(x - i, k + i * 0.7, tone); }
      }
    }
  };

  // A beirada de lá do sumidouro: a parede do fundo chega à luz clara, roída e com capim, e escurece para dentro. "steps" são os
  // degraus dos dois lados do vão, para ela não passar na frente da pedra: [linha, esquerda, direita]
  const paintFarRim = (steps) => (brush) => {
    const { width, height } = brush, { waterfall, rockLight, rock, rockDark, extra3 } = COLOR;
    for (let x = 0; x < width; x++) {
      const top = 9 + Math.round(Math.sin(x * 0.09) * 2 + Math.sin(x * 0.31) * 1.2 + speck(x >> 2, 5) * 2),
        deep = 24 + Math.sin(x * 0.13 + 1) * 6 + speck(x >> 3, 7) * 12;
      for (let y = top; y < Math.min(height, top + deep); y++) {
        const [, left, right] = steps.findLast(([row]) => y >= row), k = y - top;
        if (x < left || x >= width - right) continue;
        const isSeam = (y + (x >> 4)) % 9 === 0, level = (k / deep) * 4 + (speck(x >> 3, y >> 2) - 0.5) * 0.9 + (isSeam ? 0.8 : 0);
        brush.put(x, y, k < 1 ? waterfall : ramp(x, y, clamp(level, 0, 4), [rockLight, rock, rockDark, extra3, extra3], 0.6));
      }
      if (x < steps[0][1] + 2 || x > width - steps[0][2] - 3) continue;
      const tall = speck(x, 11) > 0.45 ? 2 + speck(x, 12) * 6 : 1;
      for (let k = 0; k < tall; k++) brush.put(x + (k > 3 ? 1 : 0), top - k, k > tall - 2 ? COLOR.grassLight : COLOR.grass);
    }
  };

  addSprites({
    serraBoca: drawing(124, 50, paintFarRim([[0, 0, 0], [26, 8, 10]]), 7),
    serraPinturaGigante: drawing(172, 92, faded(paintGiant), 13),
    serraJanela: drawing(186, 148, paintWindow, 5),
    serraPendente1: drawing(44, 56, paintHanging, 3), serraPendente2: drawing(38, 50, paintHanging, 8),
  });

  // --- Presos na rocha ------------------------------------------------------------------------------------

  // Gliptodonte: o parente gigante do tatu, de carapaça inteiriça, que ficou dentro da serra. Osso claro, com placas em roseta
  const paintFossil = (brush) => {
    const { waterfall, rockLight, rock, extra1, burrow } = COLOR, middleX = 72, base = 68, wide = 54, tall = 58;
    const bone = (light) => (light > 0.45 ? waterfall : light > -0.35 ? rockLight : rock);
    const limb = (points, from, to) => {
      brush.limb(points, from + 2, to + 2, extra1, extra1); brush.limb(points, from, to, waterfall, rockLight);
    };
    limb([[24, 60], [13, 68], [5, 79]], 13, 4); // o rabo, em anéis
    for (const [x, y, long] of [[21, 55, 14], [17, 59, 12], [13, 64, 10], [10, 69, 8], [7, 74, 6]]) {
      for (let k = 0; k < long; k++) brush.put(x - 3 + k * 0.7, y + k * 0.8, extra1);
    }
    for (const [hip, knee, foot] of [[40, 38, 41], [54, 52, 55], [92, 94, 92], [106, 108, 106]]) { // patas curtas, de coluna
      limb([[hip, 62], [knee, 76]], 8, 6); limb([[knee, 77], [foot, 88]], 6, 6);
      brush.oval(knee, 77, 4, 3, (_, across, down) => bone(across - down));
      brush.oval(foot + 2, 90, 6, 2.6, (_, across, down) => bone(across - down));
    }
    // pescoço
    for (const x of [122, 127]) brush.oval(x, 58, 3, 5, (distance, across, down) => (distance > 0.7 ? extra1 : bone(across - down)));
    // a cabeça: alta e curta, com o osso da bochecha descendo atrás do olho
    brush.oval(139, 55, 12, 11, (distance, across, down) => (distance > 0.84 ? extra1 : bone(across * 0.8 - down)));
    brush.oval(141, 68, 11, 7, (distance, across, down) => (distance > 0.8 || down < -0.55 ? extra1 : bone(across * 0.8 - down)));
    for (let x = 135; x < 151; x += 3) brush.put(x, 63, waterfall); // dentes
    brush.oval(142, 53, 3.4, 3, burrow); brush.oval(150, 58, 1.6, 2, burrow);
    limb([[136, 57], [134, 64], [135, 71]], 3, 2);
    // a carapaça: meia bola, com as placas se apertando perto da beirada
    for (let y = base - tall; y <= base; y++) for (let x = middleX - wide; x <= middleX + wide; x++) {
      const across = (x - middleX) / wide, down = (y - base) / tall, distance = Math.sqrt(across * across + down * down);
      if (distance > 1) continue;
      const u = Math.asin(across * 0.96) * 46, v = Math.asin(down * 0.96) * 50, row = Math.round(v / 8.6), shift = row % 2 ? 5 : 0;
      const far = Math.hypot(u - shift - Math.round((u - shift) / 10) * 10, (v - row * 8.6) * 1.08), light = across * 0.9 - down - 0.5;
      // placas que caíram
      const isRim = distance > 0.965 || y > base - 1, isGap = speck(Math.round((u - shift) / 10) + 40, row + 60) > 0.86;
      brush.put(x, y, isRim ? extra1 : y > base - 7 ? ((x + 200) % 7 === 0 ? extra1 : bone(light + 0.5)) : isGap && far < 4.4 ? extra1
        : far > 4.5 ? COLOR.rockDark : far < 1.7 ? bone(light + 0.7) : bone(light));
    }
  };

  // Geodo: um oco na rocha maciça, forrado de pontas de cristal que apontam para o meio
  const paintGeode = (halfX, halfY) => (brush) => {
    const { rockLight, rock, extra1, taboaDark, taboaLeaf, taboaLight, white } = COLOR;
    brush.oval(halfX, halfY, halfX - 1, halfY - 1, (distance, across, down) => {
      const ragged = distance + Math.sin(across * 9 + down * 5) * 0.07;
      return ragged > 0.98 ? 0 : ragged > 0.74 ? (across - down > 0.3 ? rockLight : across - down > -0.6 ? rock : extra1) : ragged > 0.62
        ? taboaDark : COLOR.burrow;
    });
    for (let n = 0, count = Math.round(halfX * 1.1); n < count; n++) {
      const angle = (n / count) * Math.PI * 2 + brush.jitter(0.16), reach = halfY * (0.28 + brush.random() * 0.3),
        half = 1.4 + brush.random() * 1.2;
      for (let k = 0; k < reach; k++) for (let i = -half * (1 - k / reach); i <= half * (1 - k / reach); i += 0.5) {
        const x = halfX + Math.cos(angle) * (halfX * 0.8 - k) - Math.sin(angle) * i,
          y = halfY + Math.sin(angle) * (halfY * 0.8 - k) + Math.cos(angle) * i;
        brush.put(x, y, k > reach - 2 ? white : i * Math.cos(angle) > 0.2 || Math.sin(angle) > 0.75 ? taboaLight : taboaLeaf);
      }
    }
  };

  addSprites({
    serraFossil: drawing(156, 94, faded(paintFossil), 3),
    serraGeodo1: drawing(52, 36, paintGeode(26, 18), 4),
    serraGeodo2: drawing(34, 26, paintGeode(17, 13), 9),
  });
})();
