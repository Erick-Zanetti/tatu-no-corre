/* =====================================================================================================
   AS CASAS DO ARRAIAL: a rua, a igrejinha, as barracas, o coreto, o poço, o carro de boi e os telhados em que se pisa
   Tudo aqui é cenário: quem segura o tatu são as plataformas da ficha (08c-13), que passam no alto de cada desenho.
   ===================================================================================================== */

const CASAS_ARRAIAL = (() => {
  const { abs, ceil, floor, hypot, max, min, PI, round, sin, sqrt } = Math;
  const { RED, GOLD, BLUE, GREEN, CREAM, PARTY } = ENGENHOCAS_ARRAIAL;

  // Mais famílias de cor: [luz, meio, sombra]
  const PINK = [COLOR.extra7, COLOR.extra8, COLOR.extra9], TILE = [COLOR.moundLight, COLOR.mound, COLOR.moundDark];
  const WOOD = [COLOR.logLight, COLOR.log, COLOR.logDark], STONE = [COLOR.rockLight, COLOR.rock, COLOR.rockDark];
  const LIT = [COLOR.lampCore, COLOR.lampGlow, COLOR.lampNear, COLOR.lampMid]; // o lado de dentro, iluminado

  // --- Ferramentas -------------------------------------------------------------------------------------------

  const box = (brush, x, y, wide, tall, color) => {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) brush.put(x + i, y + j, color);
  };
  const framed = (brush, x, y, wide, tall, edge, fill) => {
    box(brush, x, y, wide, tall, edge); box(brush, x + 1, y + 1, wide - 2, tall - 2, fill);
  };

  // Escreve com a letra do jogo num letreiro, centrado em "middle"
  const write = (brush, text, middle, y, color) => {
    let x = round(middle - textWidth(text) / 2);
    for (const letter of text) {
      const glyph = GLYPHS[letter];
      if (glyph) for (let j = 0; j < glyph.height; j++) for (let i = 0; i < glyph.width; i++) if (glyph.get(i, j)) {
        brush.put(x + i, y + j - GLYPH_ASCENT, color);
      }
      x += advanceOf(letter);
    }
  };

  // Pedras do alicerce, em fiadas desencontradas
  const paintBase = (brush, x, y, wide, tall) => {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
      const row = floor(j / 8), along = wrap(i + row * 9 + (row % 3) * 4, 17), isGap = j % 8 === 7 || along === 16;
      brush.put(
        x + i, y + j,
        isGap ? COLOR.extra10 : j % 8 === 0 || along > 13 ? (row ? STONE[1] : STONE[0]) : along < 3 || j % 8 > 5 ? COLOR.extra6 : STONE[2]
      );
    }
  };

  // Chita: pano florido das saias de mesa e das cortinas
  const paintCalico = (brush, x, y, wide, tall, [light, main, dark]) => {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
      const u = wrap(i + (floor(j / 7) % 2) * 6, 12) - 5, v = (j % 7) - 3, far = hypot(u, v);
      brush.put(
        x + i, y + j,
        far < 1 ? COLOR.nestLight : far < 2.3 ? COLOR.extra1 : far < 3 ? dark : (i * 5 + j * 3) % 31 === 0 ? COLOR.taboaLight
          : j > tall - 3 ? dark : j < 2 ? light : main
      );
    }
  };

  // Lanterna de papel: um balão de papel de seda com a vela dentro
  const paintLantern = (brush, x, y, [, main, dark], size = 6) => {
    brush.put(x, y - 2, COLOR.logDark); brush.put(x, y - 1, COLOR.logDark);
    for (let j = 0; j < size * 1.7; j++) {
      const t = j / (size * 1.7), half = round(size * 0.62 * sqrt(max(0, 1 - (t * 2 - 1) ** 2)) + 1);
      for (let i = -half; i <= half; i++) {
        const near = hypot(i / half, t * 2 - 1.2);
        brush.put(x + i, y + j, near < 0.4 ? COLOR.lampCore : near < 0.75 ? COLOR.lampGlow : i % 3 === 0 || i < -half + 1 ? dark : main);
      }
    }
    for (let k = 0; k < 4; k++) brush.put(x + (k & 1), y + ceil(size * 1.7) + k, k % 2 ? main : COLOR.nest);
  };

  // --- Portas e janelas ------------------------------------------------------------------------------------------
  // Cada uma recebe (pincel, x do canto esquerdo, linha do chão, medidas)

  // Luz de dentro de casa: mais forte embaixo do lampião, com a sombra de quem está lá
  const paintInside = (brush, x, y, wide, tall) => {
    for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) {
      const far = hypot((i - wide * 0.5) / wide, (j - tall * 0.25) / tall);
      brush.put(x + i, y + j, ramp(x + i, y + j, far * 3.4, LIT, 0.5));
    }
  };
  const PARTS = {
    porta: (brush, x, foot, { wide = 24, tall = 42, tone = BLUE, open = false }) => {
      const y = foot - tall;
      box(brush, x - 2, y - 2, wide + 4, tall + 2, tone[2]); box(brush, x - 2, y - 2, wide + 4, 1, tone[0]);
      if (open) { paintInside(brush, x, y, wide, tall); return; }
      for (let i = 0; i < wide; i++) for (let j = 0; j < tall; j++) {
        const leaf = i % (wide / 2), panel = j % (tall / 2);
        const isPanel = leaf > 2 && leaf < wide / 2 - 3 && panel > 3 && panel < tall / 2 - 3;
        brush.put(
          x + i, y + j,
          leaf < 1 ? tone[2] : isPanel ? (panel < 5 || leaf < 4 ? tone[2] : tone[1]) : leaf > wide / 2 - 2 ? tone[0] : tone[1]
        );
      }
      box(brush, x + wide / 2 + 2, y + tall / 2, 2, 2, COLOR.nestLight);
    },
    janela: (brush, x, foot, { up = 24, wide = 16, tall = 20, tone = BLUE, lit = true, flowers = true }) => {
      const y = foot - up - tall, leaf = 7;
      for (const [left, light] of [[x - leaf - 2, false], [x + wide + 2, true]]) { // as folhas abertas
        for (let i = 0; i < leaf; i++) for (let j = 0; j < tall + 2; j++) {
          brush.put(left + i, y - 1 + j, j % 4 === 3 ? tone[2] : i === 0 || i === leaf - 1 ? tone[light ? 0 : 1] : tone[1]);
        }
      }
      framed(brush, x - 2, y - 2, wide + 4, tall + 4, tone[2], tone[1]);
      if (lit) paintInside(brush, x, y, wide, tall); else box(brush, x, y, wide, tall, COLOR.extra10);
      box(brush, x + wide / 2 - 1, y, 1, tall, tone[2]); box(brush, x, y + tall * 0.45, wide, 1, tone[2]);
      box(brush, x - 3, y + tall + 2, wide + 6, 2, COLOR.extra1);
      if (flowers) for (let i = 0; i < wide; i += 2) {
        brush.put(x + i, y + tall, COLOR.leaf); brush.put(x + i + 1, y + tall + 1, COLOR.leafDark);
        brush.disc(x + i, y + tall - 1 - (i % 4 ? 1 : 0), 1, i % 6 === 0 ? COLOR.nest : i % 6 === 2 ? COLOR.buritiFruit : COLOR.white);
      }
    },
    arco: (brush, x, foot, { up = 0, wide = 30, tall = 46, tone = GREEN, open = false }) => { // porta ou janela de alto redondo
      for (let j = 0; j < tall + 3; j++) for (let i = -3; i < wide + 3; i++) {
        const y = tall - j, half = wide / 2, across = (i + 0.5 - half) / half;
        const over = y > tall - half ? (y - tall + half) / half : 0, far = hypot(across, over);
        const isIn = far < 1 && y > 0 && i >= 0 && i < wide;
        if (!isIn && (far > 1.2 || y <= 0)) continue;
        const inside = open ? LIT[min(3, floor(hypot(across, (y - tall * 0.6) / tall) * 3.2))]
          : abs(i - half) < 1 || (i + 2) % 7 === 0 ? tone[2] : i > half ? tone[0] : tone[1];
        brush.put(x + i, foot - up - y, isIn ? inside : COLOR.extra1);
      }
    },
    oculo: (brush, x, foot, { up = 80, radius = 7 }) => {
      brush.disc(x, foot - up, radius + 2, COLOR.extra1); brush.disc(x, foot - up, radius, COLOR.lampGlow);
      brush.disc(x + 1, foot - up - 1, radius * 0.5, COLOR.lampCore);
      for (let k = -radius; k <= radius; k++) { brush.put(x + k, foot - up, COLOR.extra9); brush.put(x, foot - up + k, COLOR.extra9); }
    },
    letreiro: (brush, x, foot, { up = 54, wide = 60, text, tone = RED }) => {
      framed(brush, x, foot - up, wide, 15, COLOR.extra10, tone[1]); box(brush, x + 1, foot - up + 1, wide - 2, 1, tone[0]);
      write(brush, text, x + wide / 2, foot - up + 4, COLOR.extra1);
    },
    lanterna: (brush, x, foot, { up = 56, tone = GOLD, size = 6 }) => paintLantern(brush, x, foot - up, tone, size),
  };

  // De noite, a cal só se mostra perto das luzes. Cada parte da casa diz onde a sua fica e até onde chega: [x, linha, alcance]
  const LIGHTS = {
    porta: (x, foot, { wide = 24, tall = 42, open = false }) => (open ? [x + wide / 2, foot - tall * 0.4, 58] : null),
    janela: (x, foot, { up = 24, wide = 16, tall = 20, lit = true }) => (
      lit ? [x + wide / 2, foot - up - tall / 2, 34 + wide * 0.5] : null
    ),
    arco: (x, foot, { up = 0, wide = 30, tall = 46, open = false }) => (open ? [x + wide / 2, foot - up - tall / 2, 40] : null),
    oculo: (x, foot, { up = 80, radius = 7 }) => [x, foot - up, radius * 3.4], lanterna: (x, foot, { up = 56 }) => [x, foot - up + 5, 46],
    letreiro: () => null,
  };
  const lightsOf = (parts, foot) => parts.map(([kind, x, options = {}]) => LIGHTS[kind](x, foot, options)).filter(Boolean);
  const limeAt = (x, y, tones, lights, shade = 0) => {
    const glow = lights.reduce((most, [left, row, reach]) => max(most, 1.15 - hypot(x - left, y - row) / reach), 0);
    return ramp(x, y, 2.2 + shade - glow * 2.4, tones, 0.5);
  };

  // Casa vista de frente, com o oitão embaixo do telhado: "eave" é a altura da parede, "rise" a do telhado em cima dela e "deep", o
  // alicerce que entra na terra
  const paintHouse = ({ eave, rise = 0, deep = 0, wall = CREAM, dado = BLUE, parts }) => (brush) => {
    const { width } = brush, middle = width / 2, foot = rise + eave, lights = lightsOf(parts, foot);
    for (let x = 8; x < width - 8; x++) {
      const top = round((rise * abs(x + 0.5 - middle)) / middle);
      for (let y = top; y < foot; y++) {
        const isDado = y >= foot - 12, shade = y - top < 9 ? 1 : x < 13 ? 0.7 : x > width - 13 ? -0.5 : 0;
        brush.put(x, y, y === foot - 12 ? limeAt(x, y, CREAM, lights) : limeAt(x, y, isDado ? dado : wall, lights, shade));
      }
    }
    for (let n = 0; n < 2; n++) { // reboco caído, com o tijolo aparecendo
      const x = 18 + brush.randomInt(width - 48), y = foot - 16 - brush.randomInt(6);
      for (let j = 0; j < 6; j++) for (let i = -abs(j - 3); i < 12 - abs(j - 2) * 2; i++) {
        brush.put(x + i, y - j, j % 3 === 2 || (i + (j > 2 ? 3 : 0)) % 7 === 6 ? COLOR.moundDark : COLOR.mound);
      }
    }
    if (deep) paintBase(brush, 6, foot, width - 12, deep);
    for (const [kind, x, options = {}] of parts) PARTS[kind](brush, x, foot, options);
  };

  // A igrejinha: a nave, com o frontão, e a torre com o vão do sino aberto para o céu
  const paintChurch = (brush) => {
    const foot = 230, nave = [14, 132], tower = [140, 198], ridge = 118;
    const parts = [
      ['arco', 58, { wide: 30, tall: 44, tone: BLUE }], ['arco', 26, { up: 14, wide: 14, tall: 27, open: true }],
      ['arco', 106, { up: 14, wide: 14, tall: 27, open: true }], ['oculo', 73, { up: 74, radius: 8 }],
      ['arco', 161, { up: 20, wide: 16, tall: 34, open: true }],
    ];
    const lights = [...lightsOf(parts, foot), [169, 146, 44], [169, 100, 60]]; // e a do relógio e a do sino
    for (let x = nave[0]; x < nave[1]; x++) {
      const top = round(ridge + abs(x + 0.5 - 73) * 0.54);
      for (let y = top; y < foot; y++) brush.put(x, y, limeAt(x, y, CREAM, lights, y - top < 9 ? 1 : x > nave[1] - 9 ? -0.5 : 0));
    }
    for (let x = tower[0]; x < tower[1]; x++) for (let y = 18; y < foot; y++) {
      const isOpen = x > 150 && x < 188 && y > 66 && y < 116 && hypot((x - 169) / 19, min(0, (y - 84) / 19)) < 1;
      if (!isOpen) brush.put(x, y, limeAt(x, y, CREAM, lights, x < tower[0] + 8 ? 0.7 : x > tower[1] - 10 ? -0.6 : 0));
    }
    for (const [x, y, wide] of [[136, 116, 66], [136, 40, 66], [138, 130, 62], [10, 176, 126]]) { // cornijas
      box(brush, x, y, wide, 2, COLOR.extra1); box(brush, x + 1, y + 2, wide - 2, 2, CREAM[2]);
    }
    // cunhais azuis
    for (const x of [140, 194, 14, 128]) for (let y = x < 136 ? 180 : 134; y < foot; y++) {
      box(brush, x, y, 4, 1, limeAt(x, y, BLUE, lights));
    }
    for (const [kind, x, options] of parts) PARTS[kind](brush, x, foot, options);
    brush.disc(169, 146, 10, COLOR.extra1); brush.disc(169, 146, 8, COLOR.white); // relógio
    for (let k = 0; k < 12; k++) brush.put(169 + sin((k * PI) / 6) * 7, 146 - Math.cos((k * PI) / 6) * 7, COLOR.extra9);
    brush.limb([[169, 146], [169, 141]], 1, 1, COLOR.ink, COLOR.ink); brush.limb([[169, 146], [173, 148]], 1, 1, COLOR.ink, COLOR.ink);
    box(brush, 72, 98, 3, 20, COLOR.extra1); box(brush, 66, 103, 15, 3, COLOR.extra1); // a cruz da cumeeira
    paintBase(brush, 8, foot, 192, 8);
  };

  // --- O largo -----------------------------------------------------------------------------------------------------

  // Barraca: dois esteios, prateleira no fundo e balcão com saia de chita. "stock" pinta o que ela vende
  const paintStall = ({ cloth, stock }) => (brush) => {
    const { width, height } = brush, counter = height - 26;
    for (const x of [5, width - 9]) for (let y = 0; y < height; y++) for (let i = 0; i < 4; i++) {
      brush.put(x + i, y, y % 15 === 8 ? WOOD[2] : i > 2 ? WOOD[0] : WOOD[1]);
    }
    for (let x = 9; x < width - 9; x++) for (let y = 12; y < counter; y++) {
      const far = hypot((x - width / 2) / width, (y - 20) / height);
      brush.put(x, y, ramp(x, y, far * 4.6, [COLOR.lampMid, COLOR.lampFar, COLOR.extra10], 0.6));
    }
    box(brush, 3, counter - 3, width - 6, 3, WOOD[0]); box(brush, 3, counter, width - 6, 2, WOOD[2]);
    paintCalico(brush, 5, counter + 2, width - 10, height - counter - 2, cloth);
    stock(brush, counter - 3);
  };
  const paintCob = (brush, x, y, long = 9) => {
    for (let k = 0; k < long; k++) for (let i = -2; i < 2; i++) brush.put(x + i, y - k, (k + i) % 2 ? COLOR.nestLight : COLOR.nest);
    for (let k = 0; k < long * 0.7; k++) { brush.put(x - 3, y - k, COLOR.leaf); brush.put(x + 2, y - k + 1, COLOR.leafLight); }
  };
  const stockCorn = (brush, y) => {
    for (let n = 0; n < 7; n++) paintCob(brush, 18 + n * 5, y - 1 - (n % 2) * 2, 8);
    // o caldeirão
    brush.oval(66, y - 7, 11, 9, (_, across, down) => (
      down < -0.5 ? COLOR.burrow : across > 0.4 ? COLOR.rockLight : across < -0.5 ? COLOR.rockDark : COLOR.rock
    ));
    for (let k = 0; k < 16; k++) brush.put(62 + sin(k * 0.8) * 2 + k * 0.2, y - 18 - k, k % 3 ? COLOR.extra4 : COLOR.extra5);
    for (const [x, tone] of [[24, RED], [46, GOLD], [70, GREEN]]) paintLantern(brush, x, 20, tone, 5);
  };
  // Peixinho de papel pendurado
  const paintPaperFish = (brush, x, y, [light, main, dark], flip = 1) => {
    for (let i = -5; i <= 5; i++) for (let k = -3; k <= 3; k++) if (hypot(i / 5.4, k / 3.2) < 1) {
      brush.put(x + i * flip, y + k, k < -1 ? light : k > 1 ? dark : main);
    }
    for (let i = 0; i < 4; i++) for (let k = -i; k <= i; k++) brush.put(x - (5 + i) * flip, y + k, k < 0 ? main : dark);
    brush.put(x + 3 * flip, y - 1, COLOR.ink); brush.put(x, y, light);
  };
  // A pescaria não tem balcão: a frente dela é a tina de aduelas, com um peixe pintado
  const paintFishStall = (brush) => {
    const { width, height } = brush;
    for (const x of [4, width - 8]) for (let y = 0; y < height; y++) for (let i = 0; i < 4; i++) {
      brush.put(x + i, y, y % 15 === 8 ? WOOD[2] : i > 2 ? WOOD[0] : WOOD[1]);
    }
    for (let i = 0; i < 5; i++) { // peixes pendurados em linhas de alturas diferentes
      const x = 20 + i * 21, y = 34 + ((i * 7) % 5) * 4;
      for (let k = 12; k < y - 3; k++) brush.put(x, k, COLOR.extra3);
      paintPaperFish(brush, x, y, PARTY[(i * 2 + 1) % 5], i % 2 ? 1 : -1);
    }
  };
  const paintTub = (brush) => {
    const { width, height } = brush;
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const stave = x % 9, isBand = (y > 5 && y < 9) || (y > height - 11 && y < height - 7);
      brush.put(
        x, y,
        isBand ? (y % 4 === 2 ? STONE[0] : STONE[2]) : y < 2 ? WOOD[0] : stave === 0 ? COLOR.extra10 : stave > 6 ? WOOD[0]
          : stave < 3 ? WOOD[2] : WOOD[1]
      );
    }
    brush.disc(width / 2, height / 2 + 1, 9, COLOR.extra1); paintPaperFish(brush, width / 2 + 1, height / 2 + 1, BLUE);
  };

  // Coreto: o palco alto, com treliça embaixo, colunas finas e grade
  const paintBandstand = (brush) => {
    const { width, height } = brush, floorRow = 88;
    for (let x = 16; x < width - 16; x++) for (let y = floorRow + 6; y < height; y++) { // treliça: por baixo se passa
      if ((x + y) % 10 < 2 || (x - y + 400) % 10 < 2) brush.put(x, y, COLOR.extra6);
    }
    for (const x of [14, 62, 110, width - 18]) for (let y = 14; y < height; y++) {
      const isBase = y > floorRow;
      for (let i = isBase ? -1 : 0; i < (isBase ? 5 : 4); i++) {
        brush.put(x + i, y, isBase ? (i > 2 ? STONE[0] : STONE[1]) : i > 2 ? COLOR.extra1 : i < 1 ? CREAM[2] : CREAM[1]);
      }
    }
    for (const x of [18, 66, 114]) for (let i = 0; i < 44; i++) { // arcos rendados entre as colunas
      box(brush, x + i, 14, 1, 3 + round(10 * (abs(i - 22) / 22) ** 2.2), i % 4 === 0 ? COLOR.extra3 : COLOR.extra1);
    }
    for (let x = 14; x < width - 14; x++) { // a grade do fundo
      brush.put(x, floorRow - 19, GREEN[0]); brush.put(x, floorRow - 18, GREEN[2]);
      if (x % 6 < 2) for (let y = floorRow - 17; y < floorRow; y++) brush.put(x, y, x % 6 ? GREEN[1] : GREEN[2]);
    }
    for (const [x, tone] of [[42, RED], [90, GOLD], [136, BLUE]]) paintLantern(brush, x, 24, tone, 6);
  };

  // Poço: a boca de pedra, o telhadinho e o sarilho com a corda
  const paintWell = (brush) => {
    const { width, height } = brush, foot = height;
    paintBase(brush, 6, foot - 24, width - 12, 24); box(brush, 3, foot - 27, width - 6, 4, STONE[0]);
    box(brush, 3, foot - 24, width - 6, 1, STONE[2]);
    for (const x of [9, width - 13]) for (let y = 14; y < foot - 26; y++) for (let i = 0; i < 4; i++) {
      brush.put(x + i, y, i > 2 ? WOOD[0] : i ? WOOD[1] : WOOD[2]);
    }
    for (let y = 0; y < 18; y++) for (let x = width / 2 - 14 - y; x < width / 2 + 14 + y; x++) {
      brush.put(x, y, (y + 1) % 6 === 0 ? TILE[2] : wrap(round(x), 7) < 2 ? TILE[2] : wrap(round(x), 7) > 4 ? TILE[0] : TILE[1]);
    }
    box(brush, 9, 30, width - 18, 5, WOOD[1]); box(brush, 9, 30, width - 18, 1, WOOD[0]);
    box(brush, width / 2 - 6, 29, 12, 7, COLOR.extra2);
    for (let i = 0; i < 12; i += 2) box(brush, width / 2 - 6 + i, 29, 1, 7, COLOR.extra3);
    for (let y = 36; y < foot - 24; y++) brush.put(width / 2 + 2, y, y % 3 ? COLOR.extra2 : COLOR.extra3);
    brush.limb([[width - 9, 32], [width - 4, 32], [width - 4, 40]], 2, 2, STONE[0], STONE[2]);
  };

  // Carro de boi: a roda maciça, a mesa e a lança encostada no chão. A palha em cima dele é a plataforma "arraialCarroca"
  const paintOxcart = (brush) => {
    const { width, height } = brush, hub = [38, height - 25], bed = 16;
    brush.limb([[width - 30, bed + 3], [width - 1, height - 3]], 5, 3, WOOD[0], WOOD[2]);
    box(brush, 2, bed, width - 28, 7, WOOD[1]); box(brush, 2, bed, width - 28, 1, WOOD[0]);
    box(brush, 2, bed + 6, width - 28, 1, COLOR.extra10);
    brush.disc(...hub, 25, COLOR.extra10); brush.disc(...hub, 24, WOOD[2]); brush.disc(...hub, 22, WOOD[1]);
    brush.disc(...hub, 17, COLOR.extra10);
    for (let n = 0; n < 6; n++) {
      brush.limb([hub, [hub[0] + Math.cos(n * PI / 3) * 18, hub[1] + sin(n * PI / 3) * 18]], 3, 3, WOOD[0], WOOD[1]);
    }
    brush.disc(...hub, 6, WOOD[0]); brush.disc(...hub, 2, COLOR.extra10);
  };

  // Entrada do porão, no pé do muro: portal de pedra lavrada, com a porta larga aberta e um lampião
  const paintCellarDoor = (brush) => {
    const { width, height } = brush;
    paintBase(brush, 0, 0, width, 62);
    box(brush, 0, 0, width, 5, STONE[0]); box(brush, 0, 5, width, 1, COLOR.extra10);
    box(brush, 0, 54, width, 9, STONE[0]); box(brush, 0, 61, width, 2, STONE[2]); // a verga
    for (let x = 6; x < width - 4; x += 14) box(brush, x, 54, 1, 7, STONE[2]);
    for (let y = 63; y < height; y++) for (let i = 0; i < 7; i++) {
      brush.put(i, y, y % 11 === 10 ? STONE[2] : i > 4 ? STONE[2] : i < 2 ? STONE[0] : STONE[1]);
    }
    framed(brush, 3, 20, width - 6, 17, COLOR.extra10, WOOD[1]); box(brush, 4, 21, width - 8, 1, WOOD[0]);
    write(brush, 'ADEGA', width / 2, 25, COLOR.extra1);
  };

  // E a saída dele, no barranco: a mesma pedra, com a ombreira do outro lado
  const paintCellarExit = (brush) => {
    const { width, height } = brush, lintel = 23;
    paintBase(brush, 6, 0, width - 6, lintel); box(brush, 4, 0, width - 4, 4, STONE[0]); box(brush, 4, 4, width - 4, 1, COLOR.extra10);
    box(brush, 0, lintel, width, 8, STONE[0]); box(brush, 0, lintel + 7, width, 2, STONE[2]);
    for (let x = 5; x < width - 4; x += 12) box(brush, x, lintel, 1, 7, STONE[2]);
    for (let y = lintel + 9; y < height; y++) for (let i = 0; i < 7; i++) {
      brush.put(width - 7 + i, y, y % 11 === 10 ? STONE[2] : i > 4 ? STONE[0] : i < 2 ? STONE[2] : STONE[1]);
    }
  };

  // Soleira: três pedras assentadas onde o chão do quintal vira o da adega. O chão sobe "slope" por coluna até as últimas "flat", planas
  const SLABS = [9, 10, 9]; // a largura de cada pedra
  const paintSill = (slope, flat) => (brush) => {
    let left = 0;
    SLABS.forEach((wide, n) => {
      for (let i = 0; i < wide; i++) {
        const isEnd = i === 0 || i > wide - 3, tall = 13 + (n * 2) % 3 - (isEnd ? 2 : 0);
        const top = round(max(0, brush.width - flat - left - i) * slope);
        for (let k = 0; k < tall; k++) {
          const isGap = i === wide - 1 || k === tall - 1, isDark = i === wide - 2 || k > tall - 4;
          brush.put(left + i, top + k, isGap ? COLOR.extra10 : k < 2 ? STONE[0] : isDark ? STONE[2] : STONE[1]);
        }
      }
      left += wide;
    });
  };

  // --- Onde se pisa ---------------------------------------------------------------------------------------------------
  // A origem do pincel é a ponta esquerda da plataforma, na linha em que se pisa. "drop" é quanto a outra ponta fica mais baixa

  // Telha de barro: deitada, mostra as fileiras de frente; inclinada, a beirada do telhado, com as bocas das telhas
  const paintTiles = (brush, { width, drop }) => {
    if (abs(drop) > 5) {
      const low = drop > 0 ? 8 : 0, high = drop > 0 ? 0 : 8;
      for (let x = -high; x < width + low; x++) {
        const y = round((drop * x) / width), bump = wrap(x, 9);
        for (let k = bump > 1 && bump < 7 ? -2 : -1; k < 10; k++) {
          const tile = TILE[k < 0 ? 0 : k > 2 || bump < 2 ? 2 : bump > 5 ? 0 : 1];
          brush.put(x, y + k, k < 6 ? tile : k < 8 ? COLOR.extra1 : COLOR.extra9);
        }
      }
      return;
    }
    for (let k = -2; k < 24; k++) for (let x = -min(9, 2 + k * 0.4); x < width + min(9, 2 + k * 0.4); x++) {
      const bump = wrap(round(x), 8), isEnd = (k + 2) % 7 === 6, isRidge = k < 3;
      if (k > 21 && bump < 2) continue;
      const ridge = wrap(round(x), 12) < 1 ? TILE[2] : k < 0 ? COLOR.extra7 : TILE[0];
      brush.put(x, k, isRidge ? ridge : isEnd || bump < 2 ? TILE[2] : bump > 5 ? TILE[0] : TILE[1]);
    }
  };

  // Toldo de pano listrado, com a barra recortada
  const paintAwning = (family) => (brush, { width }) => {
    for (let x = -6; x < width + 6; x++) {
      const isCream = wrap(floor((x + 6) / 10), 2) === 0, tones = isCream ? CREAM : family, lobe = wrap(x + 6, 10) - 4.5;
      const deep = 17 + round(sqrt(max(0, 25 - lobe * lobe)) * 0.9);
      for (let k = 0; k < deep; k++) {
        brush.put(x, k, k < 2 ? tones[0] : k === 15 ? tones[2] : k > 15 ? tones[1] : k > 9 ? tones[2] : tones[1]);
      }
    }
    for (let x = -6; x < width + 6; x++) brush.put(x, -1, COLOR.extra1);
  };

  const paintStage = (brush, { width }) => {
    for (let x = -4; x < width + 4; x++) {
      for (let k = 0; k < 8; k++) {
        brush.put(
          x, k,
          k < 1 ? WOOD[0] : k < 3 ? (wrap(x, 12) === 11 ? WOOD[2] : WOOD[1]) : k === 3 ? COLOR.extra10
            : k < 7 ? (wrap(x, 14) < 7 ? RED[1] : COLOR.extra1) : COLOR.extra9
        );
      }
      const lobe = wrap(x + 4, 14) - 6.5, long = round(sqrt(max(0, 49 - lobe * lobe)) * 0.7);
      for (let k = 8; k < 8 + long; k++) brush.put(x, k, PARTY[wrap(floor((x + 4) / 14), 5)][k < 9 ? 0 : 1]);
    }
  };

  // Telhado do coreto: tenda de oito águas, vista de lado, com a renda na beira
  const paintBandstandRoof = (brush, { width }) => {
    for (let k = -3; k < 18; k++) {
      const spread = min(10, 1 + k * 0.6);
      for (let x = -spread; x < width + spread; x++) {
        const pieceAt = (left) => floor(((left + spread) / (width + spread * 2)) * 7), piece = pieceAt(x);
        const isSeam = pieceAt(x + 1) !== piece;
        brush.put(
          x, k,
          k < 0 ? GOLD[k < -1 ? 0 : 1] : isSeam ? GREEN[2] : piece % 2 ? CREAM[k > 12 ? 2 : 1]
            : GREEN[piece > 3 ? (k < 5 ? 0 : 1) : k > 12 ? 2 : 1]
        );
      }
    }
    for (let x = -10; x < width + 10; x++) {
      const lobe = wrap(x, 8);
      for (let k = 18; k < 21 + (lobe > 1 && lobe < 6 ? 3 : 0); k++) brush.put(x, k, k === 18 ? COLOR.extra3 : COLOR.extra1);
    }
    for (let x = -4; x < width + 4; x += 12) {
      brush.put(x, 25, COLOR.lampGlow); brush.put(x, 24, COLOR.lampCore); brush.put(x + 1, 24, COLOR.lampNear);
    }
  };

  const BUILT = { // nome: [largura, altura, pintar, semente]
    arraialCasaRosa: [140, 102, paintHouse({
      eave: 70, rise: 24, deep: 8, wall: PINK, dado: CREAM, parts: [
        ['porta', 58, { tone: GREEN }], ['janela', 26, { tone: GREEN }], ['janela', 98, { tone: GREEN }],
        ['oculo', 70, { up: 74, radius: 5 }], ['lanterna', 48, { tone: RED }], ['lanterna', 92, { tone: BLUE }],
      ],
    }), 3],
    arraialVenda: [140, 96, paintHouse({
      eave: 88, deep: 8, wall: CREAM, dado: RED, parts: [
        ['letreiro', 40, { up: 66, wide: 60, text: 'VENDA' }], ['porta', 24, { wide: 30, tall: 42, tone: BLUE, open: true }],
        ['janela', 84, { up: 16, wide: 30, tall: 24, tone: BLUE, flowers: false }],
      ],
    }), 7],
    arraialCasaAzul: [140, 100, paintHouse({
      eave: 66, rise: 26, deep: 8, wall: BLUE, dado: CREAM, parts: [
        ['porta', 24, { tone: RED }], ['janela', 72, { tone: RED }], ['janela', 106, { tone: RED, wide: 12 }],
        ['oculo', 70, { up: 72, radius: 5 }], ['lanterna', 58, { tone: GOLD }],
      ],
    }), 9],
    arraialCasaBranca: [130, 160, paintHouse({
      eave: 78, rise: 24, deep: 58, wall: CREAM, dado: BLUE, parts: [
        ['janela', 26, { tone: BLUE }], ['janela', 88, { tone: BLUE }], ['porta', 54, { tone: BLUE, wide: 22, tall: 40 }],
        ['oculo', 65, { up: 80, radius: 5 }], ['lanterna', 48, { tone: RED }],
      ],
    }), 11],
    arraialCasaVerde: [130, 160, paintHouse({
      eave: 78, rise: 24, deep: 58, wall: GREEN, dado: PINK, parts: [
        ['porta', 24, { tone: PINK, wide: 22, tall: 40, open: true }], ['janela', 70, { tone: PINK, wide: 30 }],
        ['oculo', 65, { up: 80, radius: 5 }], ['lanterna', 60, { tone: GOLD }],
      ],
    }), 14],
    arraialCasaAmarela: [130, 160, paintHouse({
      eave: 78, rise: 24, deep: 58, wall: GOLD, dado: GREEN, parts: [
        ['janela', 22, { tone: GREEN }], ['porta', 54, { tone: RED, wide: 22, tall: 40 }], ['janela', 92, { tone: GREEN }],
        ['oculo', 65, { up: 80, radius: 5 }], ['lanterna', 84, { tone: PINK }],
      ],
    }), 15],
    arraialCasaCoral: [130, 160, paintHouse({
      eave: 78, rise: 24, deep: 58, wall: PINK, dado: CREAM, parts: [
        ['porta', 28, { tone: BLUE, wide: 22, tall: 40 }], ['janela', 80, { tone: BLUE, wide: 22 }], ['oculo', 65, { up: 80, radius: 5 }],
        ['lanterna', 62, { tone: GREEN }],
      ],
    }), 16],
    arraialIgreja: [206, 238, paintChurch, 4],
    arraialBarracaMilho: [96, 74, paintStall({ cloth: RED, stock: stockCorn }), 5],
    arraialPescaria: [124, 110, paintFishStall, 6], arraialTina: [74, 32, paintTub, 6],
    arraialCoretoCorpo: [170, 138, paintBandstand, 8], arraialPoco: [62, 76, paintWell, 2], arraialCarro: [104, 52, paintOxcart, 13],
    arraialAdega: [48, 124, paintCellarDoor, 17], arraialSaida: [34, 90, paintCellarExit, 18],
    arraialSoleira: [28, 16, paintSill(0, 0), 19], arraialDegrau: [28, 24, paintSill(0.39, 8), 20],
  };
  addSprites(Object.fromEntries(Object.entries(BUILT).map(
    ([name, [width, height, paint, seed]]) => [name, drawing(width, height, paint, seed)]
  )));

  return {
    PINK, TILE, WOOD, STONE, box, framed, write, paintLantern, paintCob,
    sizeOf: (name) => BUILT[name],
    ledges: {
      arraialTelha: paintTiles, arraialToldo: paintAwning(RED), arraialToldoAzul: paintAwning(BLUE), arraialPalco: paintStage,
      arraialCoreto: paintBandstandRoof,
    },
  };
})();
