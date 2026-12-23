/* =====================================================================================================
   PLATAFORMAS, ENGENHOCAS E AR DA VEREDA ALAGADA
   O que afunda é chato e verde; o que joga para o alto é redondo, listrado ou de penas; o que passeia tem olho.
   ===================================================================================================== */

const ENGENHOCAS_VEREDA = (() => {
  const { CAIMAN, SNAKE, COIL_SHEET, SNAKE_HEAD, coilAt, outlined } = BICHOS_VEREDA, { bough, DRY_WOOD } = DESENHOS_VEREDA;
  const { sin, round, min, max } = Math; // os laços daqui rodam milhares de vezes por quadro

  // --- Plataformas finas ---------------------------------------------------------------------------------
  // A origem do pincel é a ponta esquerda, na linha em que se pisa

  // Fiapo pendurado: limo, corda ou barba-de-velho
  const strand = (brush, x, y, tall, light, dark) => {
    for (let k = 0; k < tall; k++) brush.put(x + Math.sin(k * 0.4 + x) * 1.2, y + k, k < tall * 0.6 ? light : dark);
  };

  // Trapiche: tábuas atravessadas em cima de uma viga. Cada tábua tem o seu tom, e de umas pende limo
  const paintDock = (brush, { width, drop }) => {
    const heightAt = (x) => Math.round((drop * x) / width);
    for (let x = 0; x < width; x++) {
      const own = grain(Math.floor(x / 10), 41), isGap = x % 10 === 9;
      const [light, middle] = own > 0.66 ? [COLOR.extra13, COLOR.logLight] : own > 0.2 ? [COLOR.logLight, COLOR.log]
        : [COLOR.log, COLOR.log];
      const rows = isGap
        ? [COLOR.log, COLOR.logDark, COLOR.logDark, COLOR.logDark, COLOR.log, COLOR.log, COLOR.logDark]
        : [light, middle, COLOR.log, COLOR.logDark, COLOR.log, COLOR.log, COLOR.logDark];
      rows.forEach((color, k) => brush.put(x, heightAt(x) + k, color));
    }
    for (let x = 12; x < width - 8; x += 44) for (let i = 0; i < 6; i++) for (let k = 0; k < 6; k++) { // topo das travessas
      const isRing = i === 0 || k === 0 || i === 5 || k === 5;
      brush.put(x + i, heightAt(x) + 3 + k, isRing ? COLOR.logDark : i > 2 ? COLOR.logLight : COLOR.log);
    }
    for (let x = 6 + brush.randomInt(12); x < width - 4; x += 15 + brush.randomInt(34)) {
      strand(brush, x, heightAt(x) + 7, 4 + brush.randomInt(9), COLOR.leaf, COLOR.leafDark);
    }
  };

  // Telhado de palha: fiadas que cobrem umas às outras, com as pontas desfiadas embaixo
  const STRAW = [COLOR.fieldLight, COLOR.fieldLight, COLOR.field, COLOR.field, COLOR.fieldDark, COLOR.logDark];
  const paintThatch = (brush, { width, drop }) => {
    for (let x = -8; x < width + 8; x++) {
      const top = Math.round((drop * x) / width), ragged = Math.round(grain(x >> 1, 3) * 3), last = 17 + Math.round(grain(x, 7) * 6);
      for (let k = 0; k < last; k++) {
        if (k > 15 && grain(x, k) > 0.7) continue;
        brush.put(x, top + k, k === 0 ? COLOR.fieldLight : grain(x, 19) > 0.84 ? COLOR.fieldDark : STRAW[(k + ragged) % STRAW.length]);
      }
    }
    const ridge = drop < 0 ? width : 0; // a cumeeira, na ponta mais alta: feixes amarrados em cruz
    for (let i = -8; i <= 8; i += 4) {
      brush.limb([[ridge + i - 3, Math.min(drop, 0) + 6], [ridge + i + 3, Math.min(drop, 0) - 3]], 2, 2, COLOR.fieldLight, COLOR.fieldDark);
    }
  };

  // Orelha-de-pau: a prateleira de fungo, clara e larga, que abraça o tronco. É o degrau da árvore
  const paintBracket = (brush, x, wide) => {
    for (let i = 0; i < wide; i++) {
      const bulge = Math.sqrt(1 - (((i + 0.5) / wide) * 2 - 1) ** 2), thick = Math.round(3 + bulge * 7);
      const tones = [COLOR.white, COLOR.eggLight, COLOR.fungus, COLOR.fungus, COLOR.canaryHead];
      for (let k = 0; k < thick; k++) {
        brush.put(x + i, k, k > thick - 3 ? COLOR.logDark : tones[Math.min(tones.length - 1, Math.floor((k / thick) * 6))]);
      }
    }
  };

  // Galho seco: grosso junto do tronco, fino na ponta. "side" 1 cresce para a direita e -1, para a esquerda; "hold" é a parte dele que
  // passa na frente do tronco, com o degrau
  const BRACKET = 44;
  const dryBranch = (side, hold = 0) => (brush, { width: whole }) => {
    const width = whole - hold, start = side > 0 ? hold : 0;
    const at = (along, y) => [start + (side > 0 ? along * width : width - along * width), y];
    for (const [along, reach, rise] of [[0.5, 0.12, 9], [0.72, 0.1, 12], [0.9, 0.09, 7]]) {
      bough(brush, [at(along, 3), at(along + reach, 3 - rise)], 4, 2, DRY_WOOD);
    }
    bough(brush, [at(-0.07, 6), at(1.05, 3)], 12, 5, DRY_WOOD);
    for (let x = 0; x < width; x++) brush.put(start + x, 0, COLOR.extra13);
    for (let i = 0; i < 6; i++) {
      const along = 0.15 + brush.random() * 0.75;
      strand(brush, at(along, 0)[0], 11 - along * 5, 5 + brush.randomInt(10), COLOR.leafLight, COLOR.leaf);
    }
    if (hold) paintBracket(brush, side > 0 ? -2 : whole + 2 - BRACKET, BRACKET);
  };

  // Ninho de tuiuiú: um monte de gravetos do tamanho de uma cama, com penugem em cima. A beirada da frente é outro desenho, que
  // esconde o que há dentro até o tatu entrar
  const STICKS = [[COLOR.extra13, COLOR.logLight], [COLOR.logLight, COLOR.log], [COLOR.log, COLOR.logDark]];
  const stick = (brush, x, y, reach, slope, [light, dark]) => brush.limb(
    [[x - reach, y - slope], [x + reach, y + slope]], 2, 1, light, dark,
  );
  const paintNest = (brush, { width }) => {
    for (let i = 0; i < 150; i++) {
      const across = brush.random() * 2 - 1, deep = (1 - across ** 2) * 19, y = 1 + brush.random() * deep;
      const tones = STICKS[Math.min(2, Math.floor((y / 20) * 2.4 + brush.random() * 0.9))];
      stick(brush, width / 2 + (across * width) / 2, y, 6 + brush.randomInt(8), brush.jitter(5), tones);
    }
    for (let x = 0; x < width; x++) brush.put(x, 0, grain(x >> 2, 5) > 0.3 ? COLOR.extra13 : COLOR.logLight);
  };
  const paintNestRim = (brush) => {
    const { width, height } = brush, middle = width / 2;
    for (let i = 0; i < 230; i++) {
      const across = brush.random() * 2 - 1, tall = (height - 5) * (1 - Math.abs(across) ** 5), up = brush.random() * tall;
      const tones = STICKS[clamp(Math.floor(2.3 - (up / height) * 2.6 + brush.random() * 0.8), 0, 2)];
      stick(brush, middle + across * (middle - 14), height - 2 - up, 6 + brush.randomInt(7), brush.jitter(7), tones);
    }
    // penugem
    for (let i = 0; i < 8; i++) { const x = 16 + brush.randomInt(width - 32); brush.line(x, x + 2, 4 + brush.randomInt(4), COLOR.white); }
  };
  addSprites({ veredaNinhoFrente: drawing(122, 32, paintNestRim, 8) });

  // Topo de um poste fincado no leito, onde só cabe uma garça
  const paintPoleTop = (brush, { width }) => {
    const middle = width / 2;
    for (let k = 0; k < 24; k++) for (let i = -3; i < 4; i++) {
      brush.put(middle + i, k, i > 1 ? COLOR.logLight : i < -1 ? COLOR.logDark : COLOR.log);
    }
    for (let x = 0; x < width; x++) [COLOR.extra13, COLOR.logLight, COLOR.log, COLOR.logDark].forEach((color, k) => brush.put(x, k, color));
    for (const k of [5, 7, 9]) brush.line(middle - 4, middle + 4, k, COLOR.extra13); // volta de corda
  };

  // Verga do mastro da chalana, com a vela enrolada
  const paintYard = (brush, { width }) => {
    for (let x = -4; x < width + 4; x++) {
      const bulge = 5 + Math.round(3 * Math.abs(Math.sin(x * 0.2)));
      for (let k = 0; k < bulge; k++) {
        brush.put(x, 3 + k, x % 16 === 8 ? COLOR.log : k < 2 ? COLOR.white : k < bulge - 2 ? COLOR.cloudLight : COLOR.cloud);
      }
      [COLOR.logLight, COLOR.log, COLOR.logDark].forEach((color, k) => brush.put(x, k, color));
    }
    strand(brush, 2, 10, 14, COLOR.extra13, COLOR.logLight);
  };

  // Cesto da gávea, no alto do mastro: assoalho, mãos-francesas e um guarda-corpo de corda
  const paintCrowsNest = (brush, { width }) => {
    const middle = width / 2;
    for (const side of [-1, 1]) {
      brush.limb([[middle + side * 3, 20], [middle + side * (middle - 4), 4]], 3, 3, COLOR.logLight, COLOR.logDark);
    }
    for (let x = 2; x < width; x += 8) for (let k = 1; k < 13; k++) {
      brush.put(x, -k, k > 11 || x > middle ? COLOR.logLight : COLOR.log);
    }
    for (const [y, sag] of [[-12, 2], [-6, 2]]) for (let x = 0; x < width; x++) {
      brush.put(x, y + Math.sin(((x % 8) / 8) * Math.PI) * sag, COLOR.extra13);
    }
    for (let x = -2; x < width + 2; x++) {
      [COLOR.extra13, COLOR.logLight, COLOR.log, COLOR.logDark].forEach(
        (color, k) => brush.put(x, k, x % 9 === 8 && k < 3 ? COLOR.logDark : color),
      );
    }
  };

  // --- Folha, tora e jacaré ---------------------------------------------------------------------------------

  // Vitória-régia: prato raso visto um pouco de cima, de borda virada e avesso avermelhado. Afunda com o peso
  const PAD_WIDTHS = [64, 74, 90], PAD_LINE = 8; // larguras que o mapa usa, e a linha do desenho em que se pisa
  const paintPad = (brush) => {
    const half = brush.width / 2;
    for (let i = 0; i < brush.width; i++) {
      const across = (i + 0.5) / half - 1, bow = Math.sqrt(1 - across ** 2), back = -Math.round(bow * 3), front = Math.round(bow * 2);
      for (let row = back - 4; row < front + 4; row++) {
        const isVein = Math.abs(Math.sin(Math.atan2(row * 5, i - half) * 5)) < 0.24;
        const inside = isVein ? COLOR.leafLight : COLOR.leaf;
        const outside = row === front ? COLOR.leafLight : row > front + 2 ? COLOR.wormDark : COLOR.bloom;
        brush.put(i, PAD_LINE + row, row < back - 2 ? COLOR.leafLight : row < back ? COLOR.leafDark : row < front ? inside : outside);
      }
    }
  };
  addSprites(Object.fromEntries(PAD_WIDTHS.map((width) => [`veredaFolha${width}`, drawing(width, 16, paintPad)])));
  const drawPad = (frame, item, { lens, time }) => {
    const left = lens.column(item.x), top = lens.row(item.height), half = item.width / 2;
    for (let k = 4; k < 34; k++) frame.rect(Math.round(left + half + Math.sin(k * 0.13 + time) * k * 0.1), top + k, 2, 1, COLOR.leafDark);
    frame.blit(SPRITES[`veredaFolha${item.width}`], left, top - PAD_LINE);
  };

  const LOG_EDGE = deepFreeze({ side: 6, top: 12 }); // folga do desenho da tora em volta da plataforma
  const drawTrunk = (frame, item, { lens }) => (
    frame.blit(SPRITES.veredaTora, lens.column(item.x) - LOG_EDGE.side, lens.row(item.height) - LOG_EDGE.top)
  );

  const WARNING = 1; // o jacaré avisa um segundo antes de mergulhar
  const leftToDive = ({ dips: [up, down], phase, age = 0 }) => up - wrap(age + phase * (up + down), up + down);
  const isWarning = (item) => { const left = leftToDive(item); return left > 0 && left < WARNING; };

  // Bolha: um ponto, ou um anel com o brilho no alto
  const drawBubble = (frame, x, y, size) => {
    if (size < 2) { frame.rect(x, y, 2, 2, COLOR.white); return; }
    for (let i = 1; i < size; i++) for (const [dx, dy] of [[i, 0], [i, size], [0, i], [size, i]]) {
      frame.set(x + dx, y + dy, COLOR.poolShine);
    }
    frame.set(x + size - 1, y + 1, COLOR.white);
  };

  // Avisando, ele fecha o olho, abaixa a cabeça e solta bolhas. Embaixo d'água, volta para o começo do trajeto
  const drawCaiman = (frame, item, { lens, time }) => {
    const warns = isWarning(item), isBack = item.vx < 0 && item.sunk > 12;
    const picture = warns ? frameAt(['veredaJacareAviso1', 'veredaJacareAviso2'], time, 5)
      : frameAt(['veredaJacare1', 'veredaJacare2', 'veredaJacare3', 'veredaJacare4'], time, 5);
    const left = lens.column(item.x) - (isBack ? CAIMAN.width - CAIMAN.tail - item.width : CAIMAN.tail), tide = lens.row(0);
    frame.blit(isBack ? mirrorOf(picture) : picture, left, lens.row(item.height) - CAIMAN.back);
    if (warns || item.sunk > 2) for (let n = 0; n < 14; n++) {
      const beat = wrap(time * (1.5 + grain(n, 2)) + grain(n, 8), 1), aside = 8 + grain(n, 5) * (CAIMAN.width - 16);
      drawBubble(frame, Math.round(left + aside), Math.round(tide + 9 - beat * (n % 3 ? 12 : 24)), 1 + (n % 3));
    }
    if (item.sunk < 6) for (let i = 0; i < 18; i++) { // esteira
      const far = wrap(i * 7 + time * 26, 60);
      frame.rect(left - 4 - Math.round(far), tide - 1 - (i & 1), 5 - Math.round(far / 14), 1, COLOR.poolShine);
    }
  };

  // --- O que joga para o alto -----------------------------------------------------------------------------------

  // Quanto a coisa cede quando o tatu cai nela, de -1 a 1, e volta
  const giveOf = ({ squash }) => (squash > 0 ? Math.sin(squash * 25) : 0);

  // Pé de aguapé (30x38): duas folhas redondas e o cacho de flores lilases, cada uma com o olho amarelo
  const paintHyacinth = (brush) => {
    const leaf = (distance, across, down) => (
      Math.abs(across) < 0.1 ? COLOR.leafLight : across - down > 0.3 ? COLOR.leafLight : across - down > -0.7 ? COLOR.leaf : COLOR.leafDark
    );
    brush.limb([[15, 37], [13, 26], [13, 16]], 3, 2, COLOR.leaf, COLOR.leafDark);
    brush.limb([[15, 37], [7, 29]], 2, 2, COLOR.leaf, COLOR.leafDark); brush.limb([[15, 37], [23, 27]], 2, 2, COLOR.leaf, COLOR.leafDark);
    brush.oval(6, 25, 5, 5, leaf); brush.oval(24, 23, 5, 6, leaf);
    for (const [x, y] of [[13, 4], [9, 8], [17, 8], [13, 11], [8, 14], [18, 14], [13, 17]]) {
      brush.disc(x, y, 2.7, COLOR.hatWoolLight); brush.put(x - 2, y + 1, COLOR.hatWool); brush.put(x - 1, y + 2, COLOR.hatWool);
      brush.put(x + 1, y - 1, COLOR.white);
      brush.put(x, y, COLOR.hatGold);
    }
  };
  addSprites({ veredaAguape: outlined(30, 38, paintHyacinth) });

  // Aguapé inchado: um bulbo cheio de ar, com gomos, raízes que pendem e o pé florido atrás
  const drawBulb = (frame, item, { lens, time }) => {
    const middle = lens.column(centerX(item)), floor = lens.row(item.height) + 3, give = giveOf(item), tall = item.tall + 3 - give * 5;
    const half = item.width / 2 + give * 4;
    for (let n = -5; n <= 5; n++) for (let k = 0; k < 15 - Math.abs(n); k++) {
      frame.set(
        Math.round(middle + n * 3.4 + Math.sin(time * 1.6 + k * 0.3 + n) * k * 0.12), floor + k, k & 1 ? COLOR.leafDark : COLOR.logDark,
      );
    }
    frame.blit(SPRITES.veredaAguape, middle - Math.round(half) - 9, floor - 36 + Math.round(give * 3 + Math.sin(time * 1.4)));
    for (let i = -Math.floor(half); i <= half; i++) {
      const across = i / (half + 0.5), high = tall * Math.sqrt(1 - across ** 2);
      for (let k = -2; k < high; k++) {
        const light = (k / tall) * 1.3 + across * 0.5, seam = Math.abs(Math.sin(Math.asin(across) * 5)) < 0.2;
        const tone = light > 1.18 ? COLOR.white : light > 0.78 ? COLOR.leafLight : light > 0.18 ? COLOR.leaf : COLOR.leafDark;
        frame.set(
          middle + i, Math.round(floor - k), high - k < 1.2 || k < -1 ? COLOR.ink : seam && tone !== COLOR.white ? COLOR.leafDark : tone,
        );
      }
    }
  };

  // Rede de dormir entre dois trapiches: listrada, com varanda de franja
  const STRIPES = [COLOR.hatRed, COLOR.hatRed, COLOR.hatGoldLight, COLOR.hatWool, COLOR.hatWool, COLOR.hatGoldLight];
  const drawHammock = (frame, item, { lens }) => {
    const left = lens.column(item.x) - 8, top = lens.row(item.height + item.tall), width = item.width + 16, give = giveOf(item);
    for (let i = 0; i < width; i++) {
      const across = (i / (width - 1)) * 2 - 1, belly = 1 - across ** 2, y = Math.round(top - 9 + belly * (9 + give * 7));
      const thick = Math.round(2 + belly * 7);
      if (Math.abs(across) > 0.84) { frame.rect(left + i, y, 1, 2, COLOR.extra13); continue; }
      for (let k = 0; k < thick; k++) frame.set(left + i, y + k, k === thick - 1 ? COLOR.hatRedDark : STRIPES[(i >> 2) % STRIPES.length]);
      if (i % 3 === 0) frame.rect(left + i, y + thick, 1, 4, COLOR.white);
    }
  };

  // Rede de pesca de içar: um arco de taquara, uma vara comprida presa no jirau e a malha bem esticada, com boias vermelhas
  const RIG = deepFreeze({ apex: [76, 4], half: 36, drop: 50 }); // no desenho da armação: o alto do arco, meia largura e altura
  const paintRig = (brush) => {
    const { apex: [x, y], half, drop } = RIG, bamboo = [COLOR.logLight, COLOR.log];
    brush.limb([[4, y + 53], [x, y]], 3, 3, ...bamboo);
    for (const side of [-1, 1]) {
      brush.limb(
        Array.from({ length: 13 }, (_, i) => [x + side * half * (1 - (1 - i / 12) ** 2), y + drop * (i / 12) ** 1.6]), 3, 3, ...bamboo,
      );
    }
    for (const [knotX, knotY] of [[24, 42], [50, 23]]) brush.disc(knotX, knotY, 1.6, COLOR.logDark);
    for (let k = -2; k <= 2; k++) brush.line(x - 3, x + 3, y + k * 2, COLOR.extra13); // a amarração
  };
  addSprites({ veredaArmacao: outlined(118, 62, paintRig) });
  const drawLiftNet = (frame, item, { lens }) => {
    const left = lens.column(item.x), top = lens.row(item.height + item.tall), { width } = item, give = giveOf(item);
    const { apex: [x, y], drop } = RIG;
    frame.blit(SPRITES.veredaArmacao, left + width / 2 - x, top - drop - y);
    for (let i = 0; i < width; i++) {
      const belly = 1 - ((i / (width - 1)) * 2 - 1) ** 2, deep = Math.round(4 + belly * (15 + give * 8));
      const first = Math.round(belly * give * 6);
      for (let k = 2; k <= deep; k++) if ((i + k) % 6 === 0 || (i - k + 60) % 6 === 0 || k === deep) {
        frame.set(left + i, top + first + k, k === deep ? COLOR.extra13 : COLOR.white);
      }
      frame.rect(left + i, top + first, 1, 3, i % 4 < 2 ? COLOR.white : COLOR.extra13);
      if (i % 15 === 7) {
        frame.rect(left + i - 2, top + first - 1, 5, 5, COLOR.hatRedDark); frame.rect(left + i - 1, top + first - 1, 4, 3, COLOR.hatRed);
      }
    }
  };

  // --- Olho-d'água -----------------------------------------------------------------------------------------------
  // Ferve no leito, fura a tona numa coluna maciça e, lá em cima, abre num penacho que se desmancha em gotas

  // A água da coluna: fios que sobem, de ponta gorda e rabo fino. O desenho se repete na vertical e corre para cima
  const FLOW = deepFreeze({ width: 34, height: 120, speed: 330 });
  const paintFlow = (brush) => {
    const { width, height } = brush, lit = (x) => x / width - 0.5; // o sol está à direita
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      brush.put(x, y, ramp(x, y, 1.1 - lit(x) * 2.2, [COLOR.poolShine, COLOR.poolLight, COLOR.extra1], 0.8));
    }
    for (let n = 0; n < 40; n++) {
      const x = brush.randomInt(width), top = brush.randomInt(height), tall = 14 + brush.randomInt(34), wide = 1 + brush.random() * 1.8;
      const color = brush.random() < 0.55 + lit(x) * 0.7 ? COLOR.white : brush.chance(0.6) ? COLOR.poolShine : COLOR.poolLight;
      for (let k = 0; k < tall; k++) {
        const half = wide * Math.sin(Math.min(1, (1 - k / tall) * 1.3) * Math.PI * 0.62) * Math.min(1, (k + 1) / 3);
        for (let i = -half; i <= half; i++) brush.put(x + i, wrap(top + k, height), color);
      }
    }
  };
  addSprites({ veredaFio: drawing(FLOW.width, FLOW.height, paintFlow) });

  const scatter = (n, k) => grain(n * n * 7 + n * k, k); // sorteio de 0 a 1 em que os vizinhos não se alinham

  // Bola de espuma: cheia, com a sombra embaixo e à esquerda
  const foamBall = (frame, x, y, radius) => {
    const coats = [[-1, 1, radius, COLOR.poolLight], [0, 0, radius, COLOR.poolShine], [1, -1, radius * 0.7, COLOR.white]];
    for (const [aside, down, size, color] of coats) {
      for (let row = -Math.floor(size); row <= size; row++) {
        const half = Math.round(Math.sqrt(size * size - row * row));
        frame.rect(Math.round(x + aside) - half, Math.round(y + down) + row, half * 2 + 1, 1, color);
      }
    }
  };

  // Debaixo d'água: os mesmos fios, rarefeitos, e bolhas que nascem juntas no leito e sobem se abrindo
  const drawBoil = (frame, middle, floor, tide, time) => {
    const { pixels, width: across } = SPRITES.veredaFio, run = Math.floor(time * FLOW.speed * 0.6);
    for (let row = Math.max(0, tide); row < Math.min(frame.height, floor + 2); row++) {
      const along = (floor - row) / (floor - tide), half = Math.round(6 + along * 7 + Math.sin((row + run) * 0.06) * 1.5);
      const line = wrap(row + run, FLOW.height) * across + across / 2;
      for (let i = -half; i <= half; i++) {
        const color = pixels[line + i], isLoose = Math.abs(i) > half - 4 && (row + i) & 1;
        if (color !== COLOR.white && color !== COLOR.poolShine) continue;
        if (!isLoose) frame.set(middle + i, row, color === COLOR.white ? COLOR.poolShine : COLOR.poolLight);
      }
    }
    for (let n = 0; n < 48; n++) {
      const along = wrap(time * (0.7 + scatter(n, 1) * 0.5) + scatter(n, 2), 1), big = scatter(n, 4);
      const x = Math.round(middle + (scatter(n, 3) - 0.5) * (14 + along * 34) + Math.sin(time * 6 + n) * 1.5);
      const y = Math.round(floor + (tide - floor) * along);
      if (big < 0.5) frame.rect(x, y, 2, 2, COLOR.white);
      else { // as maiores são ocas, com um brilho
        for (const [aside, down] of CROSS) frame.set(x + aside * 2, y + down * 2, COLOR.poolShine);
        for (const aside of [-1, 1]) for (const down of [-1, 1]) {
          frame.set(x + aside, y + down, aside + down < 0 ? COLOR.white : COLOR.poolShine);
        }
      }
    }
  };

  const drawColumn = (frame, middle, crest, tide, time) => {
    const { pixels, width: across } = SPRITES.veredaFio, run = Math.floor(time * FLOW.speed);
    for (let row = Math.max(0, crest); row < Math.min(frame.height, tide + 2); row++) {
      const along = (tide - row) / (tide - crest), swell = (row + run) * 0.05; // engrossa e afina, em ondas que sobem
      const left = Math.round(9 - along * 2 + Math.sin(swell) * 1.6), right = Math.round(9 - along * 2 + Math.sin(swell * 1.7 + 2) * 1.6);
      const line = wrap(row + run, FLOW.height) * across, start = across / 2;
      for (let i = -left; i <= right; i++) {
        const isEdge = i === -left || i === right;
        frame.set(middle + i, row, isEdge ? (i < 0 ? COLOR.poolLight : COLOR.poolShine) : pixels[line + start + i]);
      }
      for (const side of [-1, 1]) { // respingos que se soltam da beirada
        if (grain((row + run) >> 2, side + 5) > 0.82) frame.set(middle + side * (12 + (grain((row + run) >> 2, 9) * 5)), row, COLOR.white);
      }
    }
  };

  const PLUME = 22; // bolas de espuma no penacho
  const drawPlume = (frame, middle, crest, time) => {
    for (let n = 0; n < 16; n++) { // gotas que voam mais longe
      const age = wrap(time * 1.1 + scatter(n, 7), 1), aside = (scatter(n, 8) - 0.5) * 118;
      frame.rect(
        Math.round(middle + aside * age), Math.round(crest - 34 * age + 104 * age * age), age < 0.6 ? 2 : 1, 3,
        n & 1 ? COLOR.white : COLOR.poolShine,
      );
    }
    const balls = Array.from({ length: PLUME }, (_, n) => {
      const age = wrap(time * 0.85 + n / PLUME, 1), side = n & 1 ? 1 : -1, leap = 6 + scatter(n, 5) * 7;
      return {
        age, size: (5 + scatter(n, 9) * 5) * (1 - age) ** 0.8 + 0.6, x: middle + side * (1 + age * (22 + scatter(n, 6) * 9)),
        y: crest - Math.sin(Math.min(1, age * 1.7) * Math.PI) * leap + age * age * 58,
      };
    });
    balls.sort((a, b) => b.age - a.age).forEach(({ size, x, y }) => foamBall(frame, x, y, size));
  };

  const drawSpring = (frame, item, { lens, time }) => {
    const middle = lens.column(centerX(item)), floor = lens.row(item.height), tide = lens.row(0);
    const crest = lens.row(item.height + item.tall) + 14;
    drawBoil(frame, middle, floor, tide, time);
    drawColumn(frame, middle, crest, tide, time);
    drawPlume(frame, middle, crest, time);
    for (let i = -30; i <= 30; i++) { // o anel de espuma onde ela fura a tona
      const hump = (1 - (i / 31) ** 2) * (5 + 4 * Math.sin(i * 0.55 + time * 9) + 3 * Math.sin(i * 0.23 - time * 13));
      if (hump < 1) continue;
      frame.rect(middle + i, tide - Math.round(hump), 1, Math.round(hump) + 2, COLOR.poolShine);
      frame.rect(middle + i, tide - Math.round(hump), 1, 2, COLOR.white);
    }
  };

  // --- Luzes ----------------------------------------------------------------------------------------------------

  const HALO = 104;
  addSprites({
    veredaHalo: drawing(HALO, HALO, (brush) => {
      for (let y = 0; y < HALO; y++) for (let x = 0; x < HALO; x++) {
        const near = 1 - Math.hypot(x - HALO / 2, y - HALO / 2) / (HALO / 2), dots = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
        if (near * 0.62 > dots) brush.put(x, y, near * near * 0.8 > dots ? COLOR.glow : COLOR.leaf);
      }
    }),
  });
  const drawAlgae = (frame, item, { lens, time }) => { // alga que brilha: fios com contas de luz, no meio de um clarão verde
    const middle = lens.column(centerX(item)), floor = lens.row(item.height);
    frame.blit(SPRITES.veredaHalo, middle - HALO / 2, floor - 14 - HALO / 2);
    [[-7, 13], [-4, 20], [-1, 26], [3, 22], [6, 15]].forEach(([shift, tall], n) => {
      for (let k = 0; k < tall; k++) {
        const x = Math.round(middle + shift + Math.sin(time * 1.3 + k * 0.22 + n) * k * 0.13), isBead = k % 6 === 5;
        frame.rect(isBead ? x - 1 : x, floor - k, isBead ? 4 : 2, 1, isBead ? COLOR.glowCore : k > tall - 4 ? COLOR.glowCore : COLOR.glow);
      }
    });
  };

  const drawFireflies = (frame, item, { lens, time }) => {
    const middle = lens.column(centerX(item)), floor = lens.row(item.height);
    for (let n = 0; n < 6; n++) {
      if (Math.sin(time * 2.1 + n * 1.9) < -0.45) continue;
      const x = Math.round(middle + Math.sin(time * 0.6 + n * 2.4) * (10 + n * 3));
      const y = Math.round(floor - 12 + Math.cos(time * 0.8 + n * 1.7) * (7 + n * 2));
      frame.rect(x, y, 2, 2, COLOR.glowCore);
      for (const [dx, dy] of [[-1, 0], [2, 1], [0, -1], [1, 2]]) frame.set(x + dx, y + dy, COLOR.glow);
    }
  };

  const drawOilLamp = (frame, item, { lens, time }) => { // lamparina de lata, pendurada, com a chama que treme
    const x = lens.column(centerX(item)) + Math.round(Math.sin(time * 1.5) * 0.8), y = lens.row(item.height);
    frame.rect(x, y - 18, 1, 6, COLOR.logDark);
    frame.rect(x - 4, y - 12, 9, 2, COLOR.ink); frame.rect(x - 4, y - 10, 9, 8, COLOR.lampGlow);
    frame.rect(x - 5, y - 2, 11, 4, COLOR.hatRedDark);
    frame.rect(x - 5, y - 2, 11, 1, COLOR.hatRed);
    const tall = 5 + Math.round(Math.sin(time * 11) + Math.sin(time * 7.3));
    frame.rect(x - 1, y - 3 - tall, 3, tall, COLOR.lampCore); frame.set(x, y - 4 - tall, COLOR.white);
  };

  // --- Moradores e coisas que se mexem ------------------------------------------------------------------------------

  // Garça no poste: quem cai nas costas dela ganha impulso, e ela se zanga e bate asas
  const FLAP = 0.8;
  const egret = {
    create: (spec, ground) => ({
      ...GADGETS.critter.create({ frames: ['veredaGarca1', 'veredaGarca2'], rate: 0.6, mood: 'mola', power: 560, ...spec }, ground),
      flap: 0,
    }),
    boxes: (item) => GADGETS.critter.boxes(item),
    step: (item, _, dt) => ({ ...item, age: item.age + dt, flap: Math.max(0, item.flap - dt) }),
    touch: (hero, item, world) => {
      const change = GADGETS.critter.touch(hero, item, world);
      return change.tally ? { ...change, item: { ...item, flap: FLAP } } : change;
    },
    draw: (frame, item, stage) => {
      if (!item.flap) { standOn(frame, frameAt(item.frames, item.age, item.rate), item.x, stage.lens, item.height); return; }
      const picture = frameAt(['veredaGarcaVoa1', 'veredaGarcaVoa2'], item.flap, 9);
      const hop = Math.round(Math.sin((item.flap / FLAP) * Math.PI) * 7);
      standOn(frame, picture, centerX(item) - picture.width / 2, stage.lens, item.height + hop);
    },
  };

  // Estacas de palafita, do trapiche ao leito: escuras na linha da água, com limo embaixo e ovos de aruá, cor-de-rosa, em cima. Cada uma é
  // pintada uma vez só, com folga dos dois lados para o limo. "above" é quanto dela fica fora d'água
  const SLIME = 3;
  const postPictures = new Map();
  const paintPost = (brush, above, wide, seed) => {
    for (let row = 0; row < brush.height; row++) {
      const high = above - row, isStained = high < 5 && high > -3, knot = grain(row >> 2, seed) > 0.9;
      for (let i = 0; i < wide; i++) {
        brush.put(
          SLIME + i, row,
          isStained ? (i > wide - 2 ? COLOR.leaf : COLOR.leafDark) : i === wide - 1 ? COLOR.logLight : i === 0 || knot ? COLOR.logDark
            : COLOR.log,
        );
      }
      if (high < 0 && grain(row >> 1, seed + 3) > 0.62) for (const i of [0, 1]) {
        brush.put(SLIME + (row & 2 ? wide : -2) + i, row, COLOR.leaf);
      }
    }
    if (grain(seed, 6) > 0.45) for (let k = 0; k < 7; k++) for (let i = 0; i < 4; i++) {
      brush.put(SLIME + (k & 1) + i, above - 15 + k, k & 1 ? COLOR.bloom : COLOR.white);
    }
  };
  const postPicture = (tall, above, wide, seed) => {
    const name = [tall, above, wide, seed].join();
    if (!postPictures.has(name)) postPictures.set(name, drawing(wide + SLIME * 2, tall, (brush) => paintPost(brush, above, wide, seed))());
    return postPictures.get(name);
  };
  const posts = {
    create: ({ x, to = x, every = 46, top, wide = 5, braced = false }, ground) => {
      const count = Math.max(1, Math.round((to - x) / every) + 1);
      const feet = Array.from({ length: count }, (_, i) => {
        const at = count > 1 ? lerp(x, to, i / (count - 1)) : x;
        return { at, foot: floorAt(ground, at, top - 8) - 10 };
      });
      return { x: x - 4, width: to - x + 8, height: top, feet, wide, braced, far: true };
    },
    draw: (frame, { height, feet, wide, braced }, { lens }) => {
      const top = lens.row(height) + 3;
      if (braced) feet.slice(1).forEach(({ at }, i) => { // travessas em xis
        const from = lens.column(feet[i].at), span = max(1, lens.column(at) - from), low = lens.row(3);
        for (let k = 0; k <= span; k++) for (const down of [k / span, 1 - k / span]) {
          const row = round(lerp(top + 6, low, down));
          frame.set(from + k, row, COLOR.logDark); frame.set(from + k, row + 1, COLOR.logDark);
        }
      });
      for (const { at, foot } of feet) {
        frame.blit(postPicture(lens.row(foot) - top, lens.row(0) - top, wide, round(at)), lens.column(at) - (wide >> 1) - SLIME, top);
      }
    },
  };

  // Moita que ondula: "fita" e "pinheirinho" dentro d'água; "taboa" na beira, com as espigas. São milhares de risquinhos por quadro, e
  // por isso cada um vai direto para a tela
  const dash = (frame, x, row, wide, color) => {
    const { pixels, width } = frame, end = row * width + min(width, x + wide);
    for (let at = row * width + max(0, x); at < end; at++) pixels[at] = color;
  };
  const BLADES = {
    fita: (frame, x, row, k, tall, own) => {
      const isTurned = ((k + own * 40) % 22) < 8, wide = k > tall - 5 ? 1 : isTurned ? 2 : 3;
      dash(frame, x, row, wide, isTurned ? COLOR.leafLight : COLOR.leaf);
      if (wide > 1) dash(frame, x, row, 1, COLOR.leafDark);
    },
    pinheirinho: (frame, x, row, k, tall) => {
      const half = round(5 * (1 - (k / tall) ** 2)) + 1;
      if (k % 4 === 0) dash(frame, x - half, row, half, COLOR.leafDark);
      if (k % 4 === 1) dash(frame, x + 1, row, half, COLOR.leaf);
      dash(frame, x, row, 1, COLOR.leaf);
    },
    taboa: (frame, x, row, k, tall, own) => {
      if (own > 0.55 && k > tall - 18 && k < tall - 4) { // a espiga
        dash(frame, x - 1, row, 4, COLOR.taboaSpike); dash(frame, x + 2, row, 1, COLOR.taboaSpikeLight);
        dash(frame, x - 1, row, 1, COLOR.taboaSpikeDark);
      } else dash(frame, x, row, k > tall * 0.7 ? 1 : 2, own > 0.3 ? COLOR.leaf : COLOR.leafLight);
    },
  };
  const plants = {
    create: ({ x, on, look = 'fita', count = 7, tall = 60, spread = 34, front = false, far = false }, ground) => {
      const stalks = Array.from({ length: count }, (_, i) => {
        const own = grain(i + Math.round(x), 11), at = x + ((i + 0.5) / count - 0.5) * spread + (own - 0.5) * 6;
        return {
          at, own, foot: floorAt(ground, at, on) - 2, tall: tall * (0.55 + grain(i, Math.round(x)) * 0.5),
          lean: (own - 0.5) * (look === 'taboa' ? 0.3 : 0.12),
        };
      });
      return { x: x - spread / 2, width: spread, height: stalks[0].foot, stalks, look, front, far, swing: look === 'taboa' ? 0.035 : 0.13 };
    },
    draw: (frame, item, { lens, time }) => item.stalks.forEach(({ at, own, foot, tall, lean }) => {
      const floor = lens.row(foot), column = lens.column(at), blade = BLADES[item.look], beat = time * 1.3 + own * 6 + at * 0.01;
      for (let k = max(0, floor - frame.height + 1), end = min(tall, floor + 1); k < end; k++) {
        blade(frame, column + round(lean * k + sin(beat - k * 0.055) * k * item.swing), floor - k, k, tall, own);
      }
    }),
  };

  // Fio de bolhas que sobe de "y" até "to" e rebenta ali
  const bubbles = {
    create: ({ x, y, to = 0, width = 12, count = 9, pace = 52 }) => ({ x: x - width / 2, width, height: y, to, count, pace, age: 0 }),
    step: (item, _, dt) => ({ ...item, age: item.age + dt }),
    draw: (frame, item, { lens }) => {
      const span = item.to - item.height, middle = lens.column(centerX(item));
      for (let n = 0; n < item.count; n++) {
        const along = wrap(item.age * item.pace * (0.85 + grain(n, 3) * 0.3) + ((n + grain(n, 5)) * span) / item.count, span);
        const left = span - along;
        const x = middle + Math.round(Math.sin(along * 0.07 + n * 2) * item.width * 0.4 + (grain(n, 8) - 0.5) * item.width);
        if (left < 5) frame.rect(x - 4, lens.row(item.to) - 1, 9, 1, COLOR.white);
        else drawBubble(frame, x, lens.row(item.height + along), 1 + Math.floor((along / span) * 2.4 + (n % 3) * 0.6));
      }
    },
  };

  const isBuried = ({ start, tops, bases, length }, x, y) => { // se o ponto cai dentro da areia ou da pedra
    const column = clamp(Math.floor(x), 0, length - 1);
    for (let i = start[column]; i < start[column + 1]; i++) if (tops[i] > y - 4 && bases[i] < y + 4) return true;
    return false;
  };

  // Cardume: peixinhos soltos em volta de um ponto que vai e vem. Quando o tatu chega perto, cada um foge para o seu lado
  const shoal = {
    create: ({ x, y, to = x + 90, count = 12, look = 'veredaPiaba', pace = 0.05 }) => (
      {
        x: Math.min(x, to) - 30, width: Math.abs(to - x) + 60, height: y, from: x, to, count, look, pace, scare: 0, away: 1, at: x,
        toward: 1,
      }
    ),
    step: (item, { hero, time }, dt) => {
      const swing = Exact.sin(time * item.pace * Math.PI * 2 + item.from), at = lerp(item.from, item.to, 0.5 + swing * 0.5);
      const isNear = Exact.hypot(hero.x - at, hero.y + 14 - item.height) < 74;
      const scare = approach(item.scare, isNear ? 1 : 0, dt * (isNear ? 5 : 0.7));
      return {
        ...item, at, scare, toward: at >= item.at ? 1 : -1, away: isNear && item.scare < 0.05 ? Math.sign(at - hero.x) || 1 : item.away
      };
    },
    draw: (frame, item, { lens, time, map }) => {
      const fish = SPRITES[item.look], isRight = item.scare > 0.1 ? item.away > 0 : item.toward > 0;
      const picture = isRight ? fish : mirrorOf(fish);
      for (let n = 0; n < item.count; n++) {
        const [far, high] = [grain(n, 21) - 0.5, grain(n, 43) - 0.5], flee = item.scare * (34 + grain(n, 9) * 46);
        const x = item.at + far * 58 + Math.sin(time * 1.2 + n) * 4 + item.away * flee;
        const y = item.height + high * 34 + Math.sin(time * 1.7 + n * 1.3) * 2 + high * flee * 1.2;
        if (y < -6 && !isBuried(map, x + 4, y)) frame.blit(picture, lens.column(x), lens.row(y)); // o que foge demais some atrás da pedra
      }
    },
  };

  // Fachada da chalana: como a peça "cover", mas com a mesma luz no desenho inteiro, debaixo d'água ("isWet") ou no seco
  const facade = {
    front: true,
    create: ({ isWet, ...spec }, ground) => ({ ...GADGETS.cover.create(spec, ground), isWet }),
    step: (item, world, dt) => GADGETS.cover.step(item, world, dt),
    draw: (frame, item, { lens }) => {
      const sprite = SPRITES[item.sprite], left = lens.column(item.x), top = lens.row(item.height) + SINK - sprite.height;
      const gone = item.clear * 16, first = Math.max(0, -left);
      const right = Math.min(sprite.width, frame.width - left), bottom = Math.min(sprite.height, frame.height - top);
      for (let y = Math.max(0, -top); y < bottom; y++) {
        for (let x = first; x < right; x++) {
          const color = sprite.pixels[y * sprite.width + x], at = (top + y) * frame.width + left + x;
          if (!color || BAYER[(y & 3) * 4 + (x & 3)] < gone) continue;
          frame.pixels[at] = color; frame.shade[at] = item.isWet ? TINT.water : 0;
        }
      }
    },
  };

  // Tuiuiú de guarda: vira o bico para o tatu e, se ele está lá embaixo, abaixa a cabeça para olhar
  const stork = {
    create: ({ x, on, up = 0 }, ground) => (
      { x: x - 19, width: 38, tall: 48, height: standHeight(ground, { x, on, up }), toward: -1, isDown: false }
    ),
    step: (item, { hero }) => ({ ...item, toward: hero.x < centerX(item) ? -1 : 1, isDown: hero.y < item.height - 24 }),
    draw: (frame, item, { lens, time }) => {
      const nod = !item.isDown && time % 5 < 0.5 && Math.floor(time * 10) % 2;
      const picture = SPRITES[item.isDown || nod ? 'veredaTuiuiu2' : 'veredaTuiuiu1'];
      standOn(frame, item.toward < 0 ? mirrorOf(picture) : picture, item.x, lens, item.height);
    },
  };

  // O jacaré é uma plataforma que vai e vem, e que avisa: com barulho de bolha quando o tatu está perto
  const HEARING = 340;
  const caiman = {
    create: ({ x, reach, phase = 0, period = 3.6 }, ground) => (
      GADGETS.mover.create(
        { x, y: 9, to: [x + reach, 9], width: 84, period, phase, dips: [period * 0.68, period * 0.32], dive: 34 }, ground,
      )
    ),
    solid: (item) => GADGETS.mover.solid(item),
    step: (item, world, dt) => {
      const next = GADGETS.mover.step(item, world, dt), warns = isWarning(next);
      if (!warns || item.warns || Math.abs(world.hero.x - centerX(next)) > HEARING) return { ...next, warns };
      return { item: { ...next, warns }, events: [{ type: 'gush', at: { x: next.x + next.width, y: 2 }, skin: 'veredaBolha' }] };
    },
    draw: drawCaiman,
  };

  // Sucuri: cada volta do corpo sobe e desce, uma depois da outra, como uma onda que corre para a cabeça. Cada altura tem o seu desenho.
  // Eles são feitos antes de a fase abrir, um punhado por quadro: "paintNextCoils" diz se ainda faltava algum
  const coilPictures = new Map();
  const coilPicture = (height) => {
    if (!coilPictures.has(height)) coilPictures.set(height, coilAt(height));
    return coilPictures.get(height);
  };
  const COIL_HEIGHTS = Object.freeze(Array.from({ length: SNAKE.high - SNAKE.low + 1 }, (_, i) => SNAKE.low + i));
  const paintNextCoils = () => {
    const next = COIL_HEIGHTS.filter((height) => !coilPictures.has(height)).slice(0, 12);
    next.forEach(coilPicture);
    return next.length > 0;
  };
  const coil = {
    create: ({ x, phase = 0, period = 3.6 }) => ({ x: x - SNAKE.flat / 2, width: SNAKE.flat, height: SNAKE.low, phase, period }),
    solid: ({ x, width, height }) => ({ x, width, top: height, through: true }),
    step: (item, { time }) => {
      const along = (1 - Exact.cos((time / item.period + item.phase) * Math.PI * 2)) / 2;
      return { ...item, height: lerp(SNAKE.low, SNAKE.high, along) };
    },
    draw: (frame, item, { lens, time }) => {
      const left = lens.column(centerX(item)) - COIL_SHEET.width / 2, tide = lens.row(0), height = Math.round(item.height);
      frame.blit(coilPicture(height), left, tide - COIL_SHEET.tide);
      if (height < 6) return;
      for (const foot of [0, COIL_SHEET.width - SNAKE.girth]) for (let i = -5; i < SNAKE.girth + 5; i++) { // espuma onde ela fura a tona
        const lap = Math.sin(i * 0.7 + time * 5 + item.x) + Math.sin(i * 0.31 - time * 3);
        if (lap > -0.3) frame.rect(left + foot + i, tide - (lap > 0.9 ? 2 : 1), 1, 2, lap > 0.4 ? COLOR.white : COLOR.poolShine);
      }
    },
  };
  // A cabeça é uma peça "bouncer": quem pisa nela é arremessado, e ela pisca e abaixa
  const drawSnakeHead = (frame, item, { lens, time }) => {
    const beat = time % 3.1, picture = item.squash ? 'veredaSucuri3' : beat < 0.5 && beat % 0.25 < 0.16 ? 'veredaSucuri2' : 'veredaSucuri1';
    const left = lens.column(centerX(item)) - SNAKE_HEAD.middle, top = lens.row(item.height + item.tall) - SNAKE_HEAD.crown;
    frame.blit(SPRITES[picture], left, top);
  };

  // --- Ar -------------------------------------------------------------------------------------------------------

  // Libélulas: param no ar, disparam para outro lugar e param de novo
  const DRAGONFLIES = deepFreeze({ every: 230, high: [12, 58], tones: ['hatWoolLight', 'hatRedLight', 'hatGoldLight'] });
  const drawDragonflies = (frame, { lens, time, map }) => {
    const { every, high: [low, high], tones } = DRAGONFLIES;
    for (let n = Math.floor(lens.left / every) - 1; n * every < lens.left + frame.width + every; n++) {
      const beat = time * 0.55 + grain(n, 2) * 9, hop = Math.floor(beat), ease = smoothstep((beat - hop) * 3.4);
      const spot = (step) => [n * every + grain(n, step) * every, lerp(low, high, grain(step, n))], [fromX, fromY] = spot(hop);
      const [toX, toY] = spot(hop + 1);
      const x = lerp(fromX, toX, ease), y = lerp(fromY, toY, ease) + Math.sin(time * 3 + n) * 1.5;
      if (x < 0 || x >= map.length || map.surface[Math.floor(x)] > -20) continue; // só por cima da água
      const column = lens.column(x), row = lens.row(y), side = toX > fromX ? 1 : -1, tone = COLOR[tones[wrap(n, tones.length)]];
      for (let i = 0; i < 9; i++) frame.set(column - side * i, row, i < 2 ? COLOR.ink : tone);
      const lift = Math.floor(time * 24 + n) % 2 ? 1 : -1;
      for (const at of [2, 4]) for (let k = 1; k < 5; k++) frame.set(column - side * (at + (k >> 1)), row - k * lift, COLOR.white);
    }
  };

  // Ciscos que a correnteza leva, só debaixo d'água
  const drawMotes = (frame, { lens, time }) => {
    const tide = lens.row(0) + 8;
    if (tide >= frame.height) return;
    for (let n = 0; n < 26; n++) {
      const x = wrap(grain(n, 1) * 900 + time * (16 + (n % 4) * 9) - lens.left, frame.width + 20) - 10;
      const y = wrap(grain(n, 6) * 400 + Math.sin(time * 0.7 + n) * 6 + lens.base, 400);
      if (tide + y < frame.height) frame.set(Math.round(x), Math.round(tide + y), n % 3 ? COLOR.extra1 : COLOR.poolShine);
    }
  };

  return deepFreeze({
    ledges: {
      veredaTrapiche: paintDock, veredaPalha: paintThatch, veredaGalhoDireito: dryBranch(1, 36),
      veredaGalhoEsquerdo: dryBranch(-1, 30), veredaGalhoSeco: dryBranch(1),
      veredaNinho: paintNest, veredaPoste: paintPoleTop, veredaVerga: paintYard, veredaGavea: paintCrowsNest,
    },
    skins: {
      veredaFolha: drawPad, veredaTora: drawTrunk, veredaAguape: drawBulb, veredaRede: drawHammock, veredaPuca: drawLiftNet,
      veredaJorro: drawSpring, veredaSucuri: drawSnakeHead,
      veredaAlga: drawAlgae, veredaVagalume: drawFireflies, veredaLamparina: drawOilLamp,
    },
    gadgets: {
      veredaJacare: caiman, veredaGarca: egret, veredaEstacas: posts, veredaMato: plants, veredaBolhas: bubbles, veredaCardume: shoal,
      veredaTuiuiu: stork, veredaFachada: facade, veredaVolta: coil,
    },
    air: (frame, stage) => { drawMotes(frame, stage); drawDragonflies(frame, stage); },
    paintNextCoils,
  });
})();
