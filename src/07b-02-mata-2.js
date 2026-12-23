/* =====================================================================================================
   MATA DOS CIPÓS, ÁRVORES: os troncos em que os galhos se prendem, as copas do teto e as árvores com nome próprio
   (o gigante oco, a emergente e a samaúma)
   ===================================================================================================== */

const ARVORES_MATA = (() => {
  const { lazyDrawing, paintLeaf, paintLeaves, paintLeafCrown, paintBlade, paintFern, paintTrunk, paintLiana, paintBromeliad } =
    PINCEIS_MATA;
  const BARK = [COLOR.extra9, COLOR.extra10, COLOR.extra11, COLOR.extra12], MOSS = [COLOR.leaf, COLOR.leafDark, COLOR.extra1];
  const LEAVES = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], CANOPY = [COLOR.extra5, COLOR.extra6, COLOR.extra7, COLOR.extra8];

  // Sapopemas: raízes em tábua que descem do tronco para os lados: [de onde saem, até onde vão, altura em que nascem]. As de trás primeiro
  const paintFeet = (brush, x, foot, roots, [light, middle, dark, deep]) => roots.forEach(([from, reach, up]) => {
    const footAt = typeof foot === 'function' ? foot : () => foot, side = Math.sign(reach - from), length = Math.abs(reach - from),
      crest = (i) => footAt(x + from + side * i) - up * (1 - i / length) ** 2.3 - 3 * (1 - i / length);
    for (let i = 0; i <= length; i++) {
      const top = Math.round(crest(i)), px = x + from + side * i;
      for (let y = top, last = footAt(px); y <= last; y++) {
        const down = y - top, isVein = (down - i * 0.12) % 11 < 1.2 && grain(i >> 3, Math.floor(down / 11) + from) > 0.3;
        const shade = down < 2 ? 0 : i < 2 ? 3 : down < 7 ? 1 : down < 22 ? 2 : 3;
        brush.put(px, y, [light, middle, dark, deep][Math.min(3, shade + (isVein && down > 3 ? 1 : 0) + (side < 0 && down > 1 && shade < 2
          ? 1 : 0))]);
      }
    }
  });

  // Galho grosso que sai da forquilha e se abre para o lado, mais fino na ponta
  const paintBranch = (brush, [fromX, fromY], [toX, toY], thick, [light, middle, dark, deep]) => {
    const at = (t) => [lerp(fromX, toX, t ** 1.35), lerp(fromY, toY, t ** 0.82)];
    for (let i = 0; i <= 240; i++) {
      const t = i / 240, [x, y] = at(t), [nextX, nextY] = at(t + 0.01), size = Math.hypot(nextX - x, nextY - y) || 1,
        across = -(nextY - y) / size, down = (nextX - x) / size, half = lerp(thick, 6, t ** 0.75) / 2;
      for (let s = -half; s <= half; s += 0.5) {
        const lit = (across * 0.6 - down * 0.8) * (s / half);
        brush.put(x + across * s, y + down * s, lit > 0.55 ? light : lit > -0.15 ? middle : lit > -0.7 ? dark : deep);
      }
    }
  };

  // Parasita que sobe enrolada no tronco
  const paintClimber = (brush, center, half, top, foot, turns, seed) => {
    for (let y = top; y < foot; y += 0.5) {
      const turn = (y / (foot - top)) * Math.PI * 2 * turns + seed, side = Math.sin(turn);
      if (Math.cos(turn) < -0.1) continue; // passa por trás
      const x = center(y) + side * (half(y) + 1);
      brush.put(x, y, COLOR.extra2); brush.put(x + 1, y, COLOR.extra1); brush.put(x + 2, y, COLOR.leafDark);
      if (Math.round(y * 2) % 26 === 0) paintLeaf(brush, x + 1, y, side > 0 ? 0.4 : 2.7, 6, 4, COLOR[side > 0 ? 'leaf' : 'leafDark']);
    }
  };

  // Tronco solto da mata, do pé enterrado até dentro das copas
  const paintTree = ({ wide, lean, bend, seed, plants, turns, feet, ground = null }) => (brush) => {
    const { width, height } = brush, middle = width / 2, foot = ground ? Math.round(ground(middle)) + 12 : height - 1;
    const center = (y) => middle + lean * (1 - y / foot) + Math.sin(y / 70 + seed) * bend,
      half = (y) => (wide / 2) * (0.82 + 0.18 * (y / foot)) + Math.max(0, (y - foot + 70) / 70) ** 2.6 * wide * 0.26;
    paintTrunk(brush, { top: 0, foot, center, half, seed, tones: BARK, plate: 9, deep: 1, base: 0.12, moss: { tones: MOSS, from: 0.68 } });
    paintFeet(brush, middle, ground ? (x) => ground(x) + 7 : foot, feet, BARK);
    if (turns) paintClimber(brush, center, half, 30, foot - 20, turns, seed);
    for (const [y, side, size, kind] of plants) {
      const x = center(y) + side * (half(y) - 1);
      if (kind === 'bromelia') paintBromeliad(brush, x, y, size, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
      else if (kind === 'samambaia') paintFern(brush, x, y, size, LEAVES, { count: 6 });
      else if (kind === 'galho') {
        brush.limb([[center(y), y + 6], [x + side * size * 0.5, y], [x + side * size, y - size * 0.35]], 7, 3, COLOR.extra10,
          COLOR.extra11);
        paintLeaves(brush, x + side * size, y - size * 0.4, 12, 7, LEAVES, { length: 6, width: 3 });
      }
      else { brush.oval(x - side * 9, y, 5, 7, COLOR.extra12); brush.oval(x - side * 9 + 1, y, 3, 5, COLOR.burrow); } // oco de coruja
    }
  };

  // Copa do teto da mata: luz nas folhas de cima, sombra embaixo e pontas penduradas
  const paintRoof = (seed) => (brush) => {
    const { width, height } = brush;
    for (let i = 0; i < 5; i++) {
      const x = width * (0.18 + i * 0.16);
      paintLiana(brush, [x, height * 0.5], [x + brush.jitter(20), height - 4 - brush.randomInt(26)], 0, [COLOR.extra7, COLOR.extra8],
        { thick: 2, leaf: [COLOR.extra5, COLOR.extra6], every: 8 });
    }
    paintLeafCrown(brush, width * 0.27, height * 0.44, width * 0.25, height * 0.26, CANOPY,
      { cluster: 19, length: 9, width: 5, inside: true });
    paintLeafCrown(brush, width * 0.74, height * 0.46, width * 0.24, height * 0.25, CANOPY,
      { cluster: 19, length: 9, width: 5, inside: true });
    paintLeafCrown(brush, width * 0.5, height * 0.34, width * 0.34, height * 0.29, CANOPY,
      { cluster: 21, length: 10, width: 5, inside: true });
    paintLeafCrown(brush, width * 0.5, height * 0.62, width * 0.36, height * 0.17, CANOPY.slice(1),
      { cluster: 17, length: 9, width: 5, inside: true });
  };

  const TREES = {
    1: { width: 150, height: 470, seed: 51, look: { wide: 46, lean: 10, bend: 4, seed: 3, turns: 2.5,
      plants: [[250, 1, 21, 'bromelia'], [150, -1, 20, 'samambaia'], [330, 1, 0, 'oco']],
      feet: [[-16, -58, 66], [18, 60, 56], [-2, -30, 60], [6, 34, 74]] } },
    2: { width: 130, height: 470, seed: 52, look: { wide: 34, lean: -14, bend: 6, seed: 8, turns: 0,
      plants: [[210, -1, 19, 'bromelia'], [300, 1, 30, 'galho'], [120, 1, 18, 'samambaia']],
      feet: [[-10, -44, 52], [12, 46, 46], [2, 22, 60]] } },
    3: { width: 170, height: 470, seed: 53, look: { wide: 58, lean: 6, bend: 3, seed: 14, turns: 1.6,
      plants: [[190, 1, 22, 'bromelia'], [280, -1, 22, 'samambaia'], [100, -1, 20, 'bromelia'], [340, 1, 0, 'oco']],
      feet: [[-20, -74, 88], [22, 72, 76], [-6, -42, 78], [10, 40, 96]] } },
    // mais altas, para o chão baixo do vale e do igarapé
    6: { width: 130, height: 640, seed: 54, look: { wide: 38, lean: 12, bend: 7, seed: 5, turns: 2.2,
      plants: [[300, 1, 20, 'bromelia'], [410, -1, 19, 'samambaia'], [230, -1, 18, 'bromelia'], [500, 1, 0, 'oco']],
      feet: [[-12, -50, 74], [14, 52, 60], [2, 26, 82]] } },
    7: { width: 170, height: 640, seed: 55, look: { wide: 56, lean: -8, bend: 5, seed: 11, turns: 0,
      plants: [[260, -1, 22, 'samambaia'], [380, 1, 21, 'bromelia'], [470, -1, 30, 'galho'], [180, 1, 20, 'bromelia']],
      feet: [[-20, -76, 96], [22, 74, 84], [-4, -44, 90], [10, 42, 108]] } },
  };
  // Árvore de um lugar só, com as raízes acompanhando a ladeira: "ground" (coluna) > linha do chão naquele ponto
  const big = (width, height, paint, seed) => lazyDrawing(width, height, drawing(width, height, paint, seed));
  const paintRooted = (kind, height, ground) => big(TREES[kind].width, height, paintTree({ ...TREES[kind].look, ground }),
    TREES[kind].seed);

  addSprites(Object.fromEntries(Object.entries(TREES).map(([kind, { width, height, seed, look }]) =>
    [`mataTronco${kind}`, big(width, height, paintTree(look), seed)])));
  addSprites({
    mataCopa1: big(320, 170, paintRoof(1), 61), mataCopa2: big(280, 160, paintRoof(2), 62), mataCopa3: big(350, 180, paintRoof(3), 63),
  });

  // --- O gigante oco ------------------------------------------------------------------------------------------
  // Jequitibá que fecha o chão. É pintado de uma vez só e depois recortado: os galhos ficam atrás do terreno, o pé na frente dele e a
  // casca do meio é a fachada que some quando o tatu entra. No quadro, o tronco vai de x 128 a 312; a forquilha está na linha 228 e
  // o chão, na 402

  const GIANT = deepFreeze({ width: 440, height: 440, left: 128, right: 312, fork: 228, floor: 402 });
  const OLD_BARK = [COLOR.moundLight, COLOR.mound, COLOR.moundDark, COLOR.extra12];

  const paintGiant = (brush) => {
    const { left, right, fork, floor } = GIANT, middle = (left + right) / 2, moss = { tones: MOSS, from: 0.66 };
    // o galho de trás e os dois da forquilha
    for (const [from, to, wide, thin, seed] of [[226, 236, 44, 30, 9], [178, 92, 74, 50, 5], [276, 352, 66, 44, 7]]) {
      paintTrunk(brush, { top: 0, foot: fork + 34, seed, tones: OLD_BARK, plate: 11, base: seed === 9 ? 0.34 : 0.1, round: 0.6, moss,
        center: (y) => lerp(from, to, ((fork + 34 - y) / (fork + 34)) ** 1.15), half: (y) =>
        lerp(thin, wide, (y / (fork + 34)) ** 1.6) / 2 });
    }
    paintFeet(brush, middle, floor + 4, [[80, 168, 118], [58, 122, 96]], OLD_BARK);
    const wide = (right - left) / 2;
    paintTrunk(brush, { top: fork, foot: brush.height - 1, seed: 21, tones: OLD_BARK, plate: 14, deep: 1.05, base: 0.1, round: 0.46,
      flutes: [4.4, 0.13], moss, center: () => middle, half: () => wide });
    for (const [x, y, size] of [[176, 286, 9], [262, 330, 7]]) { // nós antigos da madeira
      for (let ring = size; ring > 0; ring -= 2) brush.oval(x, y, ring, ring * 1.35, OLD_BARK[(size - ring) % 4 ? 3 : 2]);
      brush.disc(x, y, 1.5, COLOR.burrow);
    }
    for (const [x, top, long] of [[150, fork, 92], [206, fork, 60], [288, fork, 118], [296, fork, 70]]) paintLiana(brush, [x, top],
      [x + brush.jitter(10), top + long], 0, [COLOR.leafDark, COLOR.extra2], { thick: 2, leaf: [COLOR.leaf, COLOR.leafDark], every: 8 });
    for (const [x, y, size] of [[238, 268, 18], [140, 330, 16]]) paintBromeliad(brush, x, y, size, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
    for (const [x, y, size] of [[302, 300, 17], [196, 372, 12]]) paintFern(brush, x, y, size, LEAVES, { count: 6 });
    for (let x = left; x <= right; x++) { // o musgo da forquilha, na linha em que se pisa
      const hang = 5 + Math.round(2.4 * Math.sin(x / 6) + (grain(x >> 2, 5) > 0.6 ? 4 : 0));
      for (let k = 0; k < hang; k++) brush.put(x, fork + k, k < 2 ? COLOR.grassLight : k < hang - 2 ? COLOR.grass : COLOR.grassDark);
    }
    for (const [x, wide, tall] of [[214, 13, 9], [262, 17, 12], [298, 12, 8]]) for (let i = -wide; i <= wide; i++) { // calombos de raiz
      const high = Math.round(tall * Math.sqrt(Math.max(0, 1 - (i / wide) ** 2)));
      for (let k = 0; k < high; k++) brush.put(x + i, floor - k, k > high - 3 ? OLD_BARK[i > -wide * 0.3 ? 0 : 1] : i < -wide * 0.4
        ? OLD_BARK[3] : OLD_BARK[k > high * 0.5 ? 1 : 2]);
    }
    for (let x = left + 34; x <= right; x++) for (let k = -1, high = 3 + Math.round(
      2 * Math.sin(x / 7) + (grain(x >> 2, 6) > 0.6 ? 3 : 0)); k < high; k++) brush.put(x, floor - k,
      k > high - 2 ? COLOR.leaf : k > high - 4 ? COLOR.leafDark : COLOR.extra1);
    for (const [x, size] of [[178, 13], [236, 18], [282, 15], [306, 19]]) paintFern(brush, x, floor, size, LEAVES, { count: 6 });
    // o rasgo do pé
    for (let k = 0; k < 27; k++) for (let i = 0; i < 31 - k * 0.55 + Math.sin(k * 0.9) * 1.5; i++) brush.put(left + i, floor - k,
      i > 28 - k * 0.55 ? OLD_BARK[2] : k > 24 ? OLD_BARK[3] : COLOR.burrow);
  };

  // Pedaço de um desenho grande; "keep" (x, y) diz que pontos ficam
  const cut = (source, left, top, width, height, keep = () => true) => () => {
    const whole = source(), piece = new Raster(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) if (keep(left + x, top + y)) piece.set(x, y,
      whole.get(left + x, top + y));
    return piece;
  };
  const once = (make) => { let done = null; return () => (done ??= make()); };
  const giant = once(drawing(GIANT.width, GIANT.height, paintGiant, 71)), isCore = (x, y) => x >= GIANT.left && x <= GIANT.right
    && y >= GIANT.fork;

  addSprites({
    mataGiganteGalhos: lazyDrawing(GIANT.width, GIANT.fork + 36, cut(giant, 0, 0, GIANT.width, GIANT.fork + 36, (x, y) => !isCore(x, y))),
    mataGigantePe: lazyDrawing(GIANT.width, GIANT.height - GIANT.fork - 36, cut(giant, 0, GIANT.fork + 36, GIANT.width,
      GIANT.height - GIANT.fork - 36, (x, y) => !isCore(x, y))),
    mataGiganteCasca: lazyDrawing(GIANT.right - GIANT.left + 1, GIANT.floor - GIANT.fork + 6,
      cut(giant, GIANT.left, GIANT.fork, GIANT.right - GIANT.left + 1, GIANT.floor - GIANT.fork + 6)),
  });

  // Raiz em arco na frente do rasgo: por baixo dela passa um tatu enrolado
  const paintArchRoot = (brush) => {
    for (let i = 0; i <= 200; i++) {
      const t = i / 200, x = 50 - 44 * t, y = 6 + 50 * t ** 2.4, thick = 13 - 5 * t;
      for (let k = 0; k < thick; k++) brush.put(x, y + k, k < 2 ? OLD_BARK[0] : k < thick * 0.5 ? OLD_BARK[1] : k < thick - 1.5
        ? OLD_BARK[2] : OLD_BARK[3]);
      if (i % 9 < 5 && t < 0.8) { brush.put(x, y, COLOR.grass); brush.put(x, y - 1, COLOR.grassLight); }
    }
  };

  // --- A emergente ----------------------------------------------------------------------------------------------
  // A árvore que passa de todas as outras: casca clara e lisa, e uma copa aberta que segura o ninho da harpia. A linha 0 é a altura 560
  // do mundo e a coluna 0, o x 5690

  const PALE_BARK = [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.extra7],
    SUNNY = [COLOR.grassLight, COLOR.leaf, COLOR.extra6, COLOR.extra7];
  const paintEmergent = (brush) => {
    const foot = 502, middle = 222, bend = (y) => middle + 14 * (1 - y / foot) + 5 * Math.sin(y / 60);
    for (const [x, y, wide, tall] of [[84, 128, 74, 34], [360, 122, 84, 36], [150, 92, 40, 20], [330, 82, 44, 20]]) paintLeafCrown(brush, x,
      y, wide, tall, SUNNY, { cluster: 17, length: 8, width: 4, inside: true });
    for (const [toX, toY, thick] of [[84, 134, 26], [374, 128, 27], [156, 92, 19], [326, 88, 20], [236, 104, 24]]) paintBranch(brush,
      [bend(236) + clamp((toX - middle) / 9, -13, 13), 240], [toX, toY], thick, PALE_BARK);
    paintFeet(brush, middle, foot, [[-20, -128, 150], [24, 138, 138], [-8, -74, 128], [12, 84, 150], [2, 34, 120]], PALE_BARK);
    paintTrunk(brush, { top: 232, foot, center: bend, half: (y) => 30 + Math.max(0, (y - foot + 130) / 130) ** 2 * 12, seed: 33,
      tones: PALE_BARK, plate: 16, deep: 0.45, base: 0.06, round: 0.6, flutes: [2.6, 0.08], moss: { tones: MOSS, from: 0.79 } });
    paintFeet(brush, middle, foot, [[-6, -44, 116], [10, 46, 132]], PALE_BARK);
    for (const [x, y, wide, tall] of [[62, 146, 58, 20], [388, 142, 62, 21], [146, 164, 44, 14], [312, 160, 46, 15],
      [226, 176, 34, 9]]) paintLeafCrown(brush, x, y, wide, tall, SUNNY, { cluster: 14, length: 8, width: 4, inside: true });
    for (const [x, long] of [[34, 40], [120, 62], [338, 54], [420, 34]]) paintLiana(brush, [x, 160], [x + brush.jitter(12), 160 + long], 0,
      [COLOR.extra6, COLOR.extra8], { thick: 2, leaf: [COLOR.leaf, COLOR.leafDark], every: 8 });
    for (const [x, y, size] of [[250, 330, 20], [196, 290, 17]]) paintBromeliad(brush, x, y, size, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
  };

  // --- A samaúma do morro ---------------------------------------------------------------------------------------
  // Tronco enorme no alto do morro; as sapopemas descem as duas encostas. "ground" (coluna) > linha do chão, passado pela fase
  const paintSamauma = (slope) => (brush) => {
    const middle = 260, footAt = (x) => slope(x) + 5;
    paintFeet(brush, middle, footAt, [[-40, -206, 120], [44, 222, 128], [-20, -128, 170], [26, 142, 178]], PALE_BARK);
    paintTrunk(brush, { top: 0, foot: footAt(middle), center: (y) => middle + 6 * Math.sin(y / 80),
      half: (y) => 54 + Math.max(0, (y - 240) / 130) ** 2 * 16, seed: 45, tones: PALE_BARK, plate: 16, deep: 0.5, base: 0.06, round: 0.56,
      flutes: [3.6, 0.12], moss: { tones: MOSS, from: 0.74 } });
    paintFeet(brush, middle, footAt, [[-14, -74, 190], [6, 88, 205], [-30, -24, 60]], PALE_BARK);
    for (const [x, y, size] of [[306, 118, 22], [212, 196, 19]]) paintBromeliad(brush, x, y, size, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
    for (const [x, long] of [[226, 150], [282, 96], [304, 190]]) paintLiana(brush, [x, 0], [x + brush.jitter(16), long], 0,
      [COLOR.leafDark, COLOR.extra2], { thick: 2, leaf: [COLOR.leaf, COLOR.leafDark], every: 9 });
  };

  addSprites({ mataRaizArco: drawing(60, 66, paintArchRoot, 72), mataEmergente: big(460, 512, paintEmergent, 73) });

  // --- Tora caída, folhas soltas e moitas -------------------------------------------------------------------------
  // Tora oca deitada: a boca escura fica à vista nas duas pontas; o tatu passa por dentro, enrolado. O chão é a última linha

  const paintFallenLog = (brush) => {
    const { width, height } = brush, tones = OLD_BARK, foot = height - 1;
    for (let x = 6; x < width - 6; x++) {
      const end = Math.min(x - 6, width - 7 - x), round = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - end / 9) ** 2)),
        top = Math.round(6 + (1 - round) * 10 + Math.sin(x / 17) * 1.4), sag = foot - Math.round((1 - round) * 7);
      for (let y = top; y <= sag; y++) {
        const v = (y - top) / (sag - top), plate = Math.sin(x / 23 + Math.floor((y + Math.sin(x / 9) * 2) / 7) * 2.1),
          isSeam = (y + Math.round(Math.sin(x / 9) * 2)) % 7 === 0 && plate > -0.5;
        brush.put(x, y, ramp(x, y, (Math.abs(v - 0.24) * 0.9 + (isSeam ? 0.34 : 0) + plate * 0.05) * 4, tones, 0.25));
      }
      const hang = 4 + Math.round(2 * Math.sin(x / 5) + (grain(x >> 2, 8) > 0.6 ? 5 : 0));
      if (end > 3) for (let k = 0; k < hang; k++) brush.put(x, top + k, k < 2 ? COLOR.grassLight : k < hang - 1
        ? COLOR.grass : COLOR.grassDark);
    }
    for (const [x, side] of [[13, -1], [width - 14, 1]]) { // as duas bocas: anel de madeira clara e o escuro de dentro
      brush.oval(x, foot - 17, 12, 21, tones[3]);
      brush.oval(x, foot - 17, 11, 20, tones[0]);
      brush.oval(x - side, foot - 16, 9, 17, tones[2]);
      brush.oval(x - side, foot - 15, 8, 16, COLOR.burrow);
      for (let i = -10; i <= 10; i++) for (let y = foot - 1; y <= foot; y++) if (brush.get(x + i, y)) brush.put(x + i, y, COLOR.burrow);
    }
    for (const [x, tall, wide] of [[52, 5, 6], [60, 8, 9], [104, 5, 7]]) {
      for (let k = 0; k < tall; k++) brush.put(x, 7 - k + 2, COLOR.eggLight);
      for (let i = -(wide >> 1); i <= wide >> 1; i++) for (let k = 0; k < Math.sqrt(
        1 - (i / (wide / 2 + 0.5)) ** 2) * wide * 0.5; k++) brush.put(x + i, 10 - tall - k,
        i > 1 ? COLOR.hatRedLight : i < -1 ? COLOR.hatRedDark : COLOR.hatRed);
    }
    paintFern(brush, 86, 8, 15, LEAVES, { count: 6 });
    paintLiana(brush, [34, 9], [120, 12], 22, [COLOR.leafDark, COLOR.extra2], { thick: 2, leaf: [COLOR.leaf, COLOR.leafDark], every: 7 });
  };

  // Moitas do fundo do vale: folhas largas e samambaias altas, no escuro, que se repetem de ponta a ponta
  const FADE = 26;
  const paintThicket = (brush) => {
    const { width, height } = brush, tones = [COLOR.extra1, COLOR.extra2, COLOR.extra3];
    for (let x = 0; x < width; x++) for (let y = height - 26 + Math.round(3 * Math.sin(
      (x / width) * Math.PI * 14)); y < height; y++) brush.put(x, y, COLOR.extra4);
    // o que sai de um lado volta pelo outro
    const pen = { ...brush, put: (x, y, color) => brush.put(wrap(Math.round(x), width), y, color) };
    for (let x = 0; x < width; x += 15 + brush.randomInt(16)) {
      const size = 34 + brush.randomInt(34);
      if (brush.chance(0.55)) paintFern(pen, x, height, size, tones, { count: 7 });
      else for (let i = 0; i < 5; i++) paintBlade(pen, x + i * 2, height, { side: i % 2 ? 1 : -1, rise: 1.5 - i * 0.16, droop: 1,
        length: size * 1.15, width: 13, torn: 0.14, stem: 0.2 }, tones, COLOR.extra1);
    }
    // o pé some no escuro aos poucos, para a fileira não terminar num corte reto
    for (let y = height - FADE; y < height; y++) for (let x = 0; x < width; x++) {
      if (((y - height + FADE) / (FADE - 4)) * 16 > BAYER[(y & 3) * 4 + (x & 3)]) brush.put(x, y, COLOR.extra4);
    }
  };

  // Mato da outra beirada de um buraco: aparece por cima da borda dele
  const paintFarBank = (brush) => {
    const { width, height } = brush, tones = [COLOR.leafDark, COLOR.extra1, COLOR.extra2];
    for (let x = 14; x < width - 12; x += 10 + brush.randomInt(10)) paintFern(brush, x, height - 4, 22 + brush.randomInt(14), tones,
      { count: 6 });
    for (let x = 0; x < width; x++) for (let k = 0; k < 9 + Math.round(2 * Math.sin(x / 5)); k++) brush.put(x, height - 1 - k,
      k > 7 ? COLOR.leafDark : COLOR.extra2);
  };

  // Galho alto em que um cipó se prende, do tronco (esquerda, embaixo) até a ponta. Não tem o lombo claro dos galhos em que se anda
  const paintHoldingBough = (brush) => {
    const { width, height } = brush, tip = [width - 12, 16], root = [-4, height - 14];
    const fork = [width * 0.56, lerp(root[1], tip[1], 0.62)];
    paintBranch(brush, fork, [width * 0.74, height - 8], 6, BARK);
    paintBranch(brush, root, tip, 8 + width / 32, BARK);
    paintLeaves(brush, width * 0.74, height - 9, 10, 5, CANOPY.slice(1), { length: 7, width: 4 });
    for (let x = width * 0.3; x < width - 16; x += 26 + brush.randomInt(16)) {
      paintLeaves(brush, x, lerp(root[1], tip[1], (x / width) ** 0.6) + 3, 9, 4, CANOPY.slice(1), { length: 6, width: 3, droop: 1.1 });
    }
    paintLeaves(brush, ...tip, 11, 7, CANOPY, { length: 7, width: 4 });
  };

  addSprites({
    mataEsteio1: drawing(84, 44, paintHoldingBough, 71), mataEsteio2: drawing(190, 60, paintHoldingBough, 72),
    mataTora: drawing(152, 58, paintFallenLog, 75), mataMoitas: drawing(512, 86, paintThicket, 76),
    mataBeira: big(150, 44, paintFarBank, 79),
    mataFolhas1: drawing(96, 50, (brush) => paintLeafCrown(brush, 48, 24, 38, 14, CANOPY,
      { cluster: 14, length: 8, width: 5, inside: true }), 77),
    mataFolhas2: drawing(70, 40, (brush) => paintLeafCrown(brush, 35, 19, 26, 11,
      [COLOR.leafLight, COLOR.leaf, COLOR.leafDark, COLOR.extra2], { cluster: 11, length: 7, width: 4, inside: true }), 78),
    // ramo da emergente, que esconde o ovo de quem olha de baixo
    mataFolhas3: drawing(84, 58, (brush) => paintLeafCrown(brush, 42, 30, 27, 17, SUNNY,
      { cluster: 13, length: 8, width: 4, inside: true }), 81),
  });
  // sem a parte de cima, para as árvores baixas da clareira
  addSprites({ mataTronco4: lazyDrawing(150, 374, cut(() => SPRITES.mataTronco1, 0, 96, 150, 374)),
    mataTronco5: lazyDrawing(130, 374, cut(() => SPRITES.mataTronco2, 0, 96, 130, 374)) });

  // --- Abrigo: a raiz oca da última samaúma -----------------------------------------------------------------------
  // A árvore é pintada duas vezes pelo mesmo código: inteira, atrás do terreno, e só o pé, na frente, com o oco aberto entre as raízes.
  // Por isso a emenda não aparece

  const paintLastTree = (brush, axis, foot) => {
    const half = (y) => 50 + Math.max(0, (y - foot + 120) / 120) ** 2 * 20;
    paintFeet(brush, axis, foot, [[-40, -186, 108], [44, 194, 118], [-26, -124, 146], [30, 132, 156]], PALE_BARK);
    paintTrunk(brush, { top: Math.max(0, foot - 460), foot, center: () => axis, half, seed: 52, tones: PALE_BARK, plate: 16, deep: 0.5,
      base: 0.06, round: 0.56, flutes: [3.6, 0.12], moss: { tones: MOSS, from: 0.76 } });
    paintFeet(brush, axis, foot, [[-28, -84, 104], [30, 90, 116]], PALE_BARK);
  };
  const LAST = deepFreeze({ width: 440, height: 480, axis: 220, foot: 460 });
  const paintBehindShelter = (brush) => {
    const { axis, foot } = LAST;
    paintLastTree(brush, axis, foot);
    for (const [x, y, size] of [[40, 230, 22], [-46, 160, 20], [-30, 300, 18]]) paintBromeliad(brush, axis + x, y, size, LEAVES,
      [COLOR.bloom, COLOR.bloomCore]);
    for (const [x, long] of [[-36, 170], [18, 120], [44, 220]]) paintLiana(brush, [axis + x, 0], [axis + x + brush.jitter(14), long], 0,
      [COLOR.leafDark, COLOR.extra2], { thick: 2, leaf: [COLOR.leaf, COLOR.leafDark], every: 9 });
  };

  const paintShelterRoot = (brush, { mouth, tall }) => {
    const { axis, foot } = LAST, shifted = { ...brush, put: (x, y, color) => {
      if (y > foot - 123 && y <= foot + 2) brush.put(x - axis, y - foot, color);
    } };
    paintLastTree(shifted, axis, foot);
    const arch = (i) => tall * (1 - Math.min(1, Math.abs(i) / (mouth + 7)) ** 2.1) ** 0.55; // contorno do beiço de casca em volta do vão
    for (let i = -mouth - 7; i <= mouth + 7; i++) for (let k = 0, high = Math.round(arch(i)) + 7; k < high; k++) brush.put(i, -k,
      k > high - 3 ? PALE_BARK[0] : i > mouth * 0.4 ? PALE_BARK[1] : PALE_BARK[i < -mouth * 0.7 ? 3 : 2]);
    for (let y = 0; y < tall; y++) {
      const half = Math.round(mouth * Math.sqrt(1 - (y / tall) ** 2.3) + Math.sin(y * 0.4) * 1.4);
      for (let i = -half; i <= half; i++) {
        const edge = half - Math.abs(i), glow = Math.hypot(i, (y - 22) * 1.05) / 31;
        brush.put(i, -y, edge < 1 ? COLOR.ink : edge < 3 && i < 0 ? COLOR.burrow : ramp(i, y, glow * 3.2,
          [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow, COLOR.burrow], 0.7));
      }
    }
    // cama de folhas secas
    for (let k = 0; k < 5; k++) brush.oval(0, 1 - k, 24 - k * 3, 2, k < 2 ? COLOR.nestDark : k < 4 ? COLOR.nest : COLOR.nestLight);
    for (const [x, y] of [[-14, -30], [6, -44], [16, -24], [-5, -20], [2, -53], [-20, -44], [21, -38], [-9, -38], [11, -33]]) {
      for (const [i, j] of CROSS) brush.put(x + i, y + j, COLOR.lampGlow);
      brush.put(x, y, COLOR.lampCore);
    }
    // raízes na boca
    for (let x = -27; x <= 27; x += 4 + brush.randomInt(3)) {
      const long = 7 + brush.randomInt(13), top = -arch(x) + 1;
      brush.limb([[x, top], [x + brush.jitter(4), top + long]], 2, 1, PALE_BARK[1], PALE_BARK[3]);
    }
    for (let i = -mouth - 5; i <= mouth + 5; i++) for (let k = 0, top = -Math.round(arch(i)) - 8,
      hang = 4 + Math.round(1.6 * Math.sin(i / 3.4)) + (grain(i >> 1, 9) > 0.7 ? 3 : 0); k < hang; k++) brush.put(i, top + k,
      k < 1 ? COLOR.grassLight : k < hang - 1 ? COLOR.grass : COLOR.grassDark);
    for (const [x, y, size] of [[-52, 0, 20], [-76, 0, 15], [50, 0, 18], [80, 0, 15]]) paintFern(brush, x, y, size, LEAVES, { count: 6 });
    paintBromeliad(brush, -48, -74, 15, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
    paintBromeliad(brush, 50, -88, 14, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
  };
  addSprites({ mataSamaumaFim: big(LAST.width, LAST.height, paintBehindShelter, 93) });

  // --- Galhos em que se anda --------------------------------------------------------------------------------
  // O lombo é sempre a mesma linha clara de musgo do chão: é ela que diz "aqui se pisa". "root" é onde
  // o tronco o segura, de 0 (ponta esquerda) a 1; null, preso nas duas pontas

  const paintBough = ({ root = 0, thick = 15, thin = 7, twigs = 2 } = {}) => (brush, { width, drop }) => {
    const bark = [COLOR.logLight, COLOR.log, COLOR.logDark, COLOR.extra12];
    for (let x = -8; x < width + 8; x++) {
      const t = clamp(x / width, 0, 1), away = root === null ? 0.5 - Math.abs(t - 0.5) : Math.abs(t - root) / Math.max(root, 1 - root),
        y = Math.round((drop * x) / width);
      const size = Math.round(lerp(thick, thin, away ** 0.8) + Math.sin(x / 9 + width) * 1.2), end = Math.min(x + 8, width + 7 - x),
        body = Math.min(size, end < 5 ? size * (0.4 + end * 0.12) : size);
      for (let k = 3; k < body; k++) {
        const shade = (k / body) * 1.15 + (grain((x + 40) >> 2, k + width) > 0.8 ? 0.22 : 0);
        brush.put(x, y + k, bark[Math.min(3, Math.floor(shade * 3.4))]);
      }
      if (x < 0 || x >= width) { if (end > 2) { brush.put(x, y + 3, COLOR.grassDark); brush.put(x, y + 2, COLOR.grass); } continue; }
      const hang = 3 + Math.round(1.6 + 1.6 * Math.sin(x / 5.3 + width) + (grain(x >> 1, 4) > 0.7 ? 1.5 : 0));
      for (let k = 0; k < hang; k++) brush.put(x, y + k, k < 1 ? COLOR.grassLight : k < 2
        ? (grain(x, 7) > 0.3 ? COLOR.grassLight : COLOR.grass) : k < hang - 1 ? COLOR.grass : COLOR.grassDark);
    }
    const at = (x) => (drop * x) / width;
    for (let x = 8; x < width - 6; x += 13 + brush.randomInt(22)) paintLeaves(brush, x, at(x) + 9 + brush.randomInt(4), 8, 4,
      [COLOR.leaf, COLOR.leafDark, COLOR.extra2], { length: 6, width: 3, droop: 1.1, shine: 0.1 });
    for (let n = 0; n < twigs; n++) { // ramos pendurados
      const x = width * (0.25 + 0.5 * (n / Math.max(1, twigs - 1 || 1))) + brush.jitter(16), long = 12 + brush.randomInt(12);
      paintLiana(brush, [x, at(x) + 8], [x + brush.jitter(8), at(x) + 8 + long], 0, [COLOR.leafDark, COLOR.extra2],
        { thick: 1, leaf: [COLOR.leaf, COLOR.leafDark], every: 5 });
    }
    const flower = brush.randomInt(3), spot = width * (root > 0.5 ? 0.72 : 0.28) + brush.jitter(14);
    if (flower === 0) paintBromeliad(brush, spot, at(spot) + 7, 9, LEAVES, [COLOR.bloom, COLOR.bloomCore]);
    if (flower === 1) for (let i = 0; i < 3; i++) {
      brush.disc(spot + i * 5, at(spot) + 9 + (i % 2) * 3, 1, COLOR.bloom);
      brush.put(spot + i * 5, at(spot) + 9 + (i % 2) * 3, COLOR.white);
    }
    if (root !== null && root > 0.2) paintLeaves(brush, 9, 5, 11, 7, LEAVES, { length: 7, width: 4 }); // folhas nas pontas soltas
    if (root !== null && root < 0.8) paintLeaves(brush, width - 9, at(width - 9) + 5, 11, 7, LEAVES, { length: 7, width: 4 });
  };

  // Orelha-de-pau presa no tronco pela esquerda (root 0) ou pela direita (1), com duas menores embaixo: carnuda na casca, fina na beira
  // nova, riscada de faixas de crescimento e escura na barriga. Pisa-se na linha 0, a mais clara
  const SHELF = [COLOR.white, COLOR.canaryLight, COLOR.canary, COLOR.fungus, COLOR.ticoRust, COLOR.ticoDark];
  // As faixas do chapéu, de fora para dentro: [de que ponto em diante, tom]
  const SHELF_BANDS = [[0.93, 1], [0.84, 2], [0.71, 3], [0.67, 4], [0.61, 2], [0.45, 3], [0.41, 4], [0.36, 2], [0.16, 3], [-9, 4]];
  const paintShelf = (root) => (brush, { width }) => {
    const cap = (top, reach, tall) => {
      for (let i = -5; i <= reach; i++) {
        const along = Math.max(0, i) / reach, neck = i < 0 ? 1 + i / 6.5 : 1,
          thick = Math.max(2, Math.round(tall * neck * Math.sqrt(1 - along ** 2.6)));
        for (let k = 0; k <= thick; k++) {
          const across = k / thick, grown = along - across * 0.1 + Math.sin(i * 0.6 + reach) * 0.018;
          const band = SHELF_BANDS.find(([from]) => grown >= from)[1], belly = across > 0.84 ? 5 : across > 0.6 ? Math.max(4, band) : band;
          brush.put(root ? width - 1 - i : i, top + k, SHELF[k === 0 ? (along > 0.3 ? 0 : 1) : k === 1 ? Math.min(band, 2) : belly]);
        }
      }
    };
    cap(30, width * 0.2, 6); cap(19, width * 0.4, 8); cap(0, width - 1, 14);
  };

  const paintRootLedge = (brush, { width, drop }) => {
    for (let x = -9; x < width + 9; x++) {
      const y = (drop * x) / width + (x < 0 || x > width ? 1 : 0) + Math.sin(x / 7) * 0.4,
        size = 6 + Math.round(Math.sin(x / 11 + width) * 1.2);
      for (let k = 0; k < size; k++) brush.put(x, y + k, k < 1 ? COLOR.white : k < 2 ? COLOR.logLight : k < size - 2
        ? COLOR.log : COLOR.logDark);
    }
    for (let x = 4; x < width; x += 9 + brush.randomInt(9)) {
      const long = 5 + brush.randomInt(12);
      brush.limb([[x, 5], [x + brush.jitter(6), 5 + long]], 2, 1, COLOR.log, COLOR.logDark);
    }
  };

  // Ninho da harpia: um monte de galhos trançados, com ramos verdes frescos por cima
  const paintGreatNest = (brush, { width }) => {
    const sticks = [COLOR.nestLight, COLOR.nest, COLOR.nestDark, COLOR.logDark];
    for (let x = -8; x < width + 8; x++) for (let k = 2, deep = 20 - ((x - width / 2) / (
      width / 2 + 9)) ** 4 * 15; k < deep; k++) brush.put(x, k, k > deep - 3 ? COLOR.logDark : COLOR.nestDark);
    for (let n = 0; n < width * 0.9; n++) {
      const x = brush.random() * width, y = 3 + brush.random() * 14 * (1 - Math.abs(x / width - 0.5)), long = 10 + brush.randomInt(18),
        rise = brush.jitter(6), tone = sticks[Math.min(3, Math.floor(y / 6 + brush.random() * 1.4))];
      brush.limb([[x - long / 2, y + rise / 2], [x + long / 2, y - rise / 2]], 1, 1, tone, tone);
    }
    for (let x = 0; x < width; x++) {
      brush.put(x, 0, COLOR.grassLight);
      brush.put(x, 1, grain(x >> 1, 3) > 0.4 ? COLOR.grass : COLOR.nestLight);
      brush.put(x, 2, COLOR.nest);
    }
    for (let x = 4; x < width; x += 11 + brush.randomInt(16)) paintLeaves(brush, x, 3, 7, 3, LEAVES, { length: 5, width: 3 });
    for (const side of [0, width]) for (let n = 0; n < 9; n++) brush.limb([[side, 4 + n],
      [side + (side ? 1 : -1) * (4 + brush.randomInt(6)), brush.randomInt(9) - 5 + n]], 1, 1, sticks[n % 3], sticks[n % 3]);
  };

  return { TREES, paintRooted, paintSamauma, big, paintShelterRoot, ledges: { galho: paintBough(), galhoM: paintBough({ root: 0.5 }),
    galhoE: paintBough({ root: 1 }), ponte: paintBough({ root: null, thick: 17, thin: 11, twigs: 4 }), orelha: paintShelf(0),
    orelhaE: paintShelf(1), raiz: paintRootLedge, ninho: paintGreatNest } };
})();
