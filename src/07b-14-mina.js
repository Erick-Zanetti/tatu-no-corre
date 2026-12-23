/* =====================================================================================================
   BIOMA DA MINA VELHA: rocha verde-petróleo cortada a picareta, madeira cor de mel, veios de ouro e luz de lampião
   Aqui ficam as cores, a paisagem de fora, a rocha e as paredes. Nos arquivos seguintes: 2, os trilhos e o que anda neles; 3, o fundo
   dos salões; 4, obstáculos e a tralha dos mineiros; 5, enfeites do chão, plataformas, a casinha do vigia e o desabamento; 6, quem mora
   lá, as engenhocas dos segredos e os filhotes.
   ===================================================================================================== */

const BIOMA_MINA = (() => {
  const { abs, cos, floor, hypot, max, min, PI, round, sin, sqrt } = Math;

  // --- Cores ------------------------------------------------------------------------------------------
  // Só há duas horas nesta fase: a noite de quem entra e o amanhecer de quem sai. Lá dentro a cor muda pouco de uma para a outra
  const turn = (night, dawn = night) => [dawn, night, night, dawn];
  // Quem usa cada família: soil* e burrow a rocha | extra13 a 16 a parede das galerias | extra9 a 12, field e fieldDark a mesma rocha à luz
  // do lampião | mound* o piso batido | log* a madeira | rock* o ferro | nest* o ouro | buritiFruit* o vagonete | leaf* as correntes |
  // extra1 a 4, hill* e tree* o fundo dos salões, com buritiTrunk* nas madeiras de longe | taboa* o salão do lago | extra5 a 8, ipe* e
  // capy* o salão de cristais | far*, haze, mist e buriti* a paisagem de fora
  const TONES = {
    ink: turn('#07141c', '#1c2226'), white: turn('#f4f7e8', '#fffbe9'),
    sky0: turn('#04121c', '#3f7391'), sky1: turn('#071d2a', '#6c9aa6'), sky2: turn('#0b2c3b', '#a5bfa9'),
    sky3: turn('#123f4c', '#e2d19d'), sky4: turn('#1d5659', '#fac97d'), sky5: turn('#2f7168', '#ffe5a4'),
    cloudLight: turn('#23505a', '#fff3d4'), cloud: turn('#183f4b', '#f7d3a4'), cloudDark: turn('#102f3b', '#cfa58e'),
    farLight: turn('#1b4450', '#bccaaa'), far: turn('#143743', '#96b0a2'), farDark: turn('#0e2a36', '#789996'),
    haze: turn('#2a6463', '#ffe2ac'), mist: turn('#1f4f53', '#f0d09f'),
    grassLight: turn('#4f9a7c', '#d6d27c'), grass: turn('#2b6a5e', '#88a35d'), grassDark: turn('#1b4a48', '#507753'),
    buritiLight: turn('#2f6f62', '#b7bb70'), buritiLeaf: turn('#1d5350', '#709561'), buritiDark: turn('#123c41', '#406b59'),
    soilLight: turn('#8db7a6', '#d6c694'), soil: turn('#47736e', '#7c9279'), soilDark: turn('#2e5156', '#547066'),
    soilDeep: turn('#1d3942', '#365052'), burrow: turn('#0d1f29', '#1b3037'),
    extra13: turn('#2d4f53', '#48635a'), extra14: turn('#213e46', '#38504c'), extra15: turn('#182f38', '#293e40'),
    extra16: turn('#0f212b', '#1b2c31'),
    extra9: turn('#ffe2a2', '#ffeab4'), extra10: turn('#c8985a', '#d6a868'), extra11: turn('#916c47', '#a17c53'),
    extra12: turn('#66503a', '#735e45'),
    field: turn('#45392f', '#514637'), fieldDark: turn('#292625', '#322f2b'), fieldLight: turn('#e3b873', '#eec684'),
    moundLight: turn('#e0b77c', '#f0cf92'), mound: turn('#a27b54', '#b58f63'), moundDark: turn('#634b3b', '#74604a'),
    logLight: turn('#eebb6c', '#ffd68c'), log: turn('#ad733c', '#bf8649'), logDark: turn('#623f2c', '#734d36'),
    rockLight: turn('#cfded8', '#f1efdc'), rock: turn('#7d969a', '#9aa9a4'), rockDark: turn('#3f5862', '#556a6e'),
    nestLight: turn('#ffe58f', '#fff0ae'), nest: turn('#e6a52f', '#f0b743'), nestDark: turn('#8b5a22', '#9c6a2c'),
    buritiFruitLight: turn('#ff9a57', '#ffae6c'), buritiFruit: turn('#d94d2d', '#e35f38'), buritiFruitDark: turn('#8b2b2c', '#9a3a34'),
    leafLight: turn('#a9bcb8', '#d3d8c8'), leaf: turn('#6d848a', '#8b9a98'), leafDark: turn('#3a5059', '#52656a'),
    extra1: turn('#0f252f', '#1c3238'), extra2: turn('#173641', '#284750'), extra3: turn('#224d56', '#3a6263'),
    extra4: turn('#346a6c', '#5b8378'),
    hillLight: turn('#3a6b6c', '#5f8678'), hill: turn('#29525a', '#446a66'), hillDark: turn('#1b3d47', '#315255'),
    treeLight: turn('#35605f', '#567a6e'), tree: turn('#1d424b', '#355657'), treeDark: turn('#122d37', '#233f44'),
    buritiTrunkLight: turn('#8d7a55', '#a4906a'), buritiTrunk: turn('#5f5a48', '#787059'), buritiTrunkDark: turn('#34403d', '#4b524a'),
    taboaLight: turn('#b8fff0', '#c6fff0'), taboaLeaf: turn('#5fe0cf', '#74e6d3'), taboaDark: turn('#2ba6a6', '#3fb2ac'),
    taboaSpikeLight: turn('#1b7582', '#2b838a'), taboaSpike: turn('#124f5f', '#1f5f69'), taboaSpikeDark: turn('#0c3442', '#17434e'),
    taboaTip: turn('#07202c', '#0f2d37'),
    extra5: turn('#fff6cf', '#fff8d8'), extra6: turn('#f7d57c', '#ffe08e'), extra7: turn('#cf9440', '#e0a850'),
    extra8: turn('#875a30', '#9a6c3c'),
    ipeLight: turn('#d5b26a', '#efcb80'), ipe: turn('#a07c46', '#bf995a'), ipeDark: turn('#6b5638', '#8a7048'),
    capyLight: turn('#7aa39a', '#93b6a4'), capy: turn('#41696b', '#5b8580'), capyDark: turn('#254850', '#386064'),
    poolShine: turn('#d8fff2', '#f2fff0'), poolLight: turn('#74ead6', '#8ff0da'), poolMid: turn('#23a7ac', '#35b3b1'),
    poolDark: turn('#0f6477', '#1d7480'),
    glow: turn('#ffb84d', '#ffc766'), glowCore: turn('#fff3c0', '#fff7d4'),
  };

  // Escolhe o tom com pontilhado, sem chamar nada: rocha são centenas de milhares de pixels, pintados direto na imagem
  const shadeOf = (x, y, level, tones, soft) => {
    const last = tones.length - 0.001, place = level < 0 ? 0 : level > last ? last : level, band = place | 0;
    return tones[band + 1 < tones.length && ((place - band - 1 + soft) / soft) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? band + 1 : band];
  };

  // --- A paisagem de fora ----------------------------------------------------------------------------------
  // A mesma serra na largada, de noite, e na saída, com o sol nascendo: morros, neblina nos vales e o que sobrou da vila dos mineiros

  // Perfil de serra: "crest[x]" é a linha do alto, e o pé se desfaz em neblina
  const paintRange = (brush, crest, tones, fog, { foot, soft = 40, bumps = 0 }) => {
    const { width, height } = brush;
    for (let x = 0; x < width; x++) {
      const top = round(crest[x] - (bumps ? abs(sin(x * 0.27)) * bumps + grain(x >> 2, 3) * bumps : 0)),
        rise = crest[wrap(x + 9, width)] - crest[wrap(x - 9, width)];
      for (let y = max(0, top); y < height; y++) {
        const depth = y - top, gully = sin(x * 0.12 + depth * 0.2) + sin(x * 0.047 - depth * 0.11),
          level = 1 + clamp(rise * 0.13, -0.9, 0.9) + gully * 0.24 + min(0.4, depth * 0.01);
        const mistiness = clamp((y - (foot - soft)) / soft, 0, 1) * 16;
        brush.put(x, y, mistiness > BAYER[(y & 3) * 4 + (x & 3)] ? fog : depth < 1 ? tones[0] : shadeOf(x, y, level - 0.4, tones, 0.5));
      }
    }
  };
  const paintSierra = (brush) => {
    const { width } = brush, back = waves(width, [2, 15, 0.1], [3, 9, 0.5], [7, 5, 0.3], [17, 2, 0.8]),
      front = waves(width, [1, 12, 0.7], [4, 10, 0.2], [9, 4, 0.6], [23, 1.5]);
    paintRange(brush, back.map((y) => 34 - y), [COLOR.farLight, COLOR.farLight, COLOR.far], COLOR.haze, { foot: 128, soft: 66 });
    paintRange(brush, front.map((y) => 70 - y), [COLOR.farLight, COLOR.far, COLOR.farDark], COLOR.haze, { foot: 148, soft: 58 });
  };
  const paintWoods = (brush) => {
    const { width } = brush, back = waves(width, [2, 9, 0.4], [5, 5, 0.1], [11, 2]),
      front = waves(width, [3, 8, 0.8], [7, 4, 0.3], [13, 2, 0.6]);
    paintRange(
      brush, back.map((y) => 22 - y), [COLOR.farDark, COLOR.buritiLeaf, COLOR.buritiLeaf], COLOR.mist, { foot: 82, soft: 50, bumps: 3 }
    );
    paintRange(
      brush, front.map((y) => 52 - y), [COLOR.buritiLight, COLOR.buritiLeaf, COLOR.buritiDark], COLOR.mist,
      { foot: 120, soft: 34, bumps: 4 }
    );
  };

  // Madeiramento visto de longe, em contraluz, com um fio claro do lado do sol
  const farBeam = (brush, points, thick) => brush.limb(points, thick, thick, COLOR.buritiLight, COLOR.buritiDark);
  // Cavalete de poço: a torre com a roda em cima, que puxava o ouro lá do fundo, e a casa da máquina
  const paintHeadframe = (brush, x, foot, tall) => {
    farBeam(brush, [[x - tall * 0.2, foot], [x - 3, foot - tall]], 3); farBeam(brush, [[x + tall * 0.2, foot], [x + 3, foot - tall]], 3);
    farBeam(brush, [[x + tall * 0.62, foot], [x + 4, foot - tall + 4]], 2);
    for (const up of [0.22, 0.46, 0.7])
      farBeam(brush, [[x - tall * 0.2 * (1 - up) - 3, foot - tall * up], [x + tall * 0.2 * (1 - up) + 3, foot - tall * up]], 2);
    for (let angle = 0; angle < PI * 2; angle += 0.1)
      brush.put(x + cos(angle) * 9, foot - tall - 6 + sin(angle) * 9, angle > PI ? COLOR.buritiLight : COLOR.buritiDark);
    for (let spoke = 0; spoke < 3; spoke++)
      farBeam(
        brush,
        [
          [x - cos(spoke * 1.05) * 8, foot - tall - 6 - sin(spoke * 1.05) * 8],
          [x + cos(spoke * 1.05) * 8, foot - tall - 6 + sin(spoke * 1.05) * 8]
        ],
        1
      );
    paintShack(brush, x + tall * 0.62, foot + 2, 26, 15);
  };
  // Casa de tábua com o telhado cedido e uma janela, que à noite tem luz
  const paintShack = (brush, x, foot, wide, tall) => {
    for (let i = 0; i < wide; i++) for (let k = 0; k < tall; k++)
      brush.put(x + i, foot - k, i % 5 === 0 ? COLOR.buritiDark : i > wide - 4 ? COLOR.buritiLight : COLOR.buritiLeaf);
    for (let i = -4; i < wide + 4; i++) {
      const slant = abs(i - wide * 0.4) * 0.42;
      for (let k = 0; k < 4; k++) brush.put(x + i, foot - tall - 9 + slant + k, k < 1 ? COLOR.buritiLight : COLOR.buritiDark);
      for (let k = slant - 6; k < 0; k++) if (i >= 0 && i < wide) brush.put(x + i, foot - tall + k + 1, COLOR.buritiLeaf);
    }
    for (let i = 0; i < 5; i++) for (let k = 0; k < 5; k++)
      brush.put(x + wide * 0.55 + i, foot - tall * 0.45 - k, i === 2 || k === 2 ? COLOR.buritiDark : COLOR.glow);
  };
  const TREES = [COLOR.buritiLight, COLOR.buritiLeaf, COLOR.buritiDark];
  const paintVillage = (brush) => {
    const { width, height } = brush, ground = waves(width, [2, 5, 0.3], [5, 3, 0.7], [13, 1]).map((y) => 84 - y);
    for (let x = 0; x < width; x++) for (let y = round(ground[x]); y < height; y++) {
      const grass = shadeOf(x, y, (y - ground[x]) / 16 + sin(x * 0.2) * 0.2, [COLOR.buritiLeaf, COLOR.buritiDark], 0.7);
      brush.put(x, y, y - ground[x] < 2 ? COLOR.buritiLight : grass);
    }
    const at = (x) => ground[wrap(round(x), width)] + 2;
    paintHeadframe(brush, 262, at(262), 62); paintHeadframe(brush, 848, at(848), 48);
    paintShack(brush, 430, at(440), 34, 17); paintShack(brush, 672, at(684), 24, 13); paintShack(brush, 1010, at(1020), 30, 15);
    for (let x = 8; x < width; x += 15 + brush.randomInt(32)) {
      if ([[232, 330], [424, 472], [666, 702], [828, 912], [1004, 1046]].some(([from, to]) => x > from - 14 && x < to + 14)) continue;
      const tall = 13 + brush.randomInt(20), foot = at(x);
      brush.limb([[x, foot], [x + brush.jitter(4), foot - tall]], 3, 1, COLOR.buritiLeaf, COLOR.buritiDark);
      paintFoliage(brush, x, foot - tall - 3, 9 + brush.randomInt(7), 6 + brush.randomInt(5), TREES, { tuft: 2 });
    }
  };
  // O mato mais perto, com a cerca velha. Dele para baixo o vale se enche de neblina: só se vê das alturas da saída
  const paintThicket = (brush) => {
    const { width, height } = brush, ground = waves(width, [3, 4, 0.1], [7, 3, 0.4], [17, 1.4]).map((y) => 40 - y),
      CANOPY = [COLOR.buritiLeaf, COLOR.buritiDark, COLOR.buritiDark];
    for (let x = 0; x < width; x += 34) farBeam(brush, [[x + brush.jitter(3), ground[x] + 4], [x + brush.jitter(6), ground[x] - 15]], 3);
    for (const up of [6, 12]) for (let x = 0; x < width; x++) if (x % 170 < 128) {
      const row = ground[x] - up + sin(x * 0.09) * 1.5;
      brush.put(x, row, COLOR.buritiLight); brush.put(x, row + 1, COLOR.buritiDark);
    }
    for (let x = 0; x < width; x++) for (let y = round(ground[x]); y < height; y++)
      brush.put(x, y, y - ground[x] < 1 ? COLOR.buritiLeaf : COLOR.buritiDark);
    for (let x = 0; x < width; x += 18 + brush.randomInt(30)) {
      const wide = 12 + brush.randomInt(14), tall = 6 + brush.randomInt(8);
      paintFoliage(brush, x, ground[x] - tall * 0.3, wide, tall, CANOPY, { tuft: 2.2 });
    }
    for (let x = 0; x < width; x++) for (let k = 0, tall = 3 + grain(x, 9) * 7; k < tall; k++) {
      if (grain(x, 4) > 0.5) brush.put(x + k * 0.2, ground[x] - k, k > tall - 3 ? COLOR.buritiLight : COLOR.buritiLeaf);
    }
    for (const [depth, tones] of [[36, [COLOR.buritiLeaf, COLOR.buritiDark, 0]], [68, [COLOR.buritiLight, COLOR.buritiLeaf, 0]]]) {
      for (let x = 0; x < width; x += 15 + brush.randomInt(14))
        paintCanopy(brush, x, ground[x] + depth + brush.jitter(14), 8 + brush.randomInt(9), tones);
    }
    paintFogSea(brush, ground);
  };
  // Copa vista de cima, de longe: só as folhas que pegam luz
  const paintCanopy = (brush, x, y, reach, [light, middle]) => {
    for (let k = 0; k < reach; k++) {
      const angle = brush.random() * PI, far = reach * sqrt(brush.random()), left = x + cos(angle) * far, row = y - sin(angle) * far * 0.6;
      brush.oval(left, row, 2.6, 1.6, sin(angle) * far > reach * 0.5 ? light : middle);
    }
  };
  // Mar de neblina: rolos deitados, uns atrás dos outros, cada um com a crista clara
  const FOG_BANKS = deepFreeze([[92, 0.4], [128, 0.1], [170, 0.7], [220, 0.3]]); // [fundura, fase]
  const paintFogSea = (brush, ground) => {
    const { width, height, pixels } = brush, tones = [COLOR.haze, COLOR.haze, COLOR.mist, COLOR.farLight];
    const crests = FOG_BANKS.map(([depth, phase], i) => (
      waves(width, [3 + i, 9, phase], [8 + i * 2, 5, phase * 3], [19 + i, 2.5, phase]).map((wave, x) => (
        ground[x] * 0.3 + 28 + depth + wave - abs(sin(((x * (9 + i * 2)) / width) * PI + i)) * 9
      ))
    ));
    for (let x = 0; x < width; x++) {
      const light = crests.map((crest) => (crest[wrap(x + 7, width)] - crest[x]) * 0.05);
      for (let y = round(crests[0][x]) - 5, bank = 0; y < height; y++) {
        while (bank < 3 && y - crests[bank + 1][x] > BAYER[(y & 3) * 4 + (x & 3)] * 0.6 - 5) bank++;
        const into = y - crests[bank][x];
        if (bank || (into + 5) * 1.6 > BAYER[(y & 3) * 4 + (x & 3)]) {
          pixels[y * width + x] = shadeOf(x, y, into / (bank === 3 ? 60 : 13) + light[bank], tones, 0.7);
        }
      }
    }
  };
  // Neblina que anda devagar pelos vales
  const driftFog = (altitude, pace, tone) => {
    let banks = null; // sete bancos já pontilhados, pintados no primeiro quadro
    return (frame, { rowAt, scroll, time }) => {
      banks ??= Array.from({ length: 7 }, (_, n) => {
        const wide = round(90 + grain(n, 1) * 130), bank = new Raster(wide, 9);
        for (let y = 0; y < 9; y++) for (let x = 0, half = wide * 0.5 * sqrt(1 - ((y - 4) / 5) ** 2); x < half * 2; x++) {
          const left = round(wide / 2 - half + x), edge = min(x, half * 2 - x) / 26;
          if (BAYER[(y & 3) * 4 + (left & 3)] < min(9, edge * 12)) bank.set(left, y, COLOR[tone]);
        }
        return bank;
      });
      banks.forEach((bank, n) => {
        const x = wrap(grain(n, 2) * 1100 - scroll + time * pace * (0.6 + grain(n, 3)), frame.width + 300) - 200;
        frame.blit(bank, round(x), round(rowAt(altitude + grain(n, 4) * 26)) - 4);
      });
    };
  };

  // --- Rocha --------------------------------------------------------------------------------------------
  // Rocha cortada a picareta: camadas tombadas, partidas em blocos de duas faces, cada um virado para um lado. As camadas sobem para a
  // direita, e numa volta inteira da imagem sobem um jogo completo delas: por isso a emenda casa
  const PERIOD = 208;
  const paintHewn = (brush, tones, { base, contrast = 1, beds = 8, from = 0 }) => {
    const { width, height, pixels } = brush, lean = PERIOD / width,
      sway = waves(width, [1, 5, 0.2], [3, 2, 0.6], [23, 0.5, 0.1]);
    const shares = Array.from({ length: beds }, () => 0.5 + brush.random()), total = shares.reduce((sum, share) => sum + share, 0),
      rows = [];
    let start = 0;
    for (const share of shares) {
      const thick = (share / total) * PERIOD, count = 7 + brush.randomInt(9);
      rows.push({
        start, thick, count, shift: brush.random() * 90,
        faces: Array.from(
          { length: count }, () => ({ lit: brush.jitter(1.1), cut: brush.jitter(0.7), across: brush.jitter(2), down: brush.jitter(2) })
        ),
      });
      start += thick;
    }
    const bedOf = Uint8Array.from({ length: PERIOD }, (_, t) => rows.findLastIndex((row) => row.start <= t));
    for (let y = from; y < height; y++) {
      const level = base(y - from);
      for (let x = 0; x < width; x++) {
        const t = wrap(y + x * lean + sway[x], PERIOD), row = rows[bedOf[t | 0]], into = t - row.start, long = width / row.count;
        const s = wrap(x - y * lean * 0.8 + row.shift, width) / long, block = row.faces[(s | 0) % row.count], u = s - (s | 0),
          v = into / row.thick, edge = u * long;
        let tone = level - block.lit * contrast * 0.55 + (v - 0.5) * 0.5;
        if ((u - 0.5) * block.across + (v - 0.5) * block.down > block.cut) tone += 0.5 * contrast;
        if (into < 1.2) tone -= 0.95 * contrast;
        else if (into > row.thick - 1.3 || edge < 1.1) tone += 1.25;
        else if (edge < 2.2) tone -= 0.6 * contrast;
        pixels[y * width + x] = shadeOf(x, y, tone, tones, 0.32);
      }
    }
  };
  // Marcas de picareta: riscos curtos, tombados para o lado contrário das camadas
  const paintChisel = (brush, tones, count, from) => {
    const place = new Map(tones.map((tone, i) => [tone, i]));
    for (let i = 0; i < count; i++) {
      const x = brush.randomInt(brush.width), y = from + brush.randomInt(brush.height - from - 8), long = 3 + brush.randomInt(5),
        step = brush.chance(0.6) ? 1 : -1;
      for (let k = 0; k < long; k++) {
        const now = place.get(brush.get(x - k, y + k));
        if (now !== undefined) brush.put(x - k, y + k, tones[clamp(now + step, 0, tones.length - 1)]);
      }
    }
  };
  // Veio: uma fita que corre torta pela rocha, ora fina, ora com um bolsão, e se parte em outras menores. "angle" é o rumo dela.
  // Primeiro vai a beirada escura, depois o miolo, com a luz no alto e à direita
  const veinPath = (brush, { x, y, length, width, angle }) => {
    const path = [], branches = [];
    let turn = 0, column = x, row = y;
    for (let k = 0; k < length; k++) {
      turn = turn * 0.88 + brush.jitter(0.5);
      column += cos(angle + turn); row += sin(angle + turn);
      const taper = min(1, k / 9, (length - k) / 9), pocket = max(0, sin(k * 0.09 + x)) ** 5;
      path.push([column, row, max(0.5, width * taper * (0.5 + 0.35 * sin(k * 0.31 + y) + pocket * 1.5))]);
      if (width > 1.2 && k > 10 && length - k > 16 && brush.chance(0.03)) {
        branches.push(
          veinPath(
            brush, { x: column, y: row, length: (length - k) * 0.6, width: width * 0.55, angle: angle + (brush.chance(0.5) ? 0.8 : -0.8) }
          )
        );
      }
    }
    return [...path, ...branches.flat()];
  };
  const paintVein = (brush, { tones: [light, middle, dark], ...shape }) => {
    const path = veinPath(brush, shape);
    for (const [x, y, radius] of path) brush.oval(x, y, radius + 1.2, radius + 1.2, dark);
    for (const [x, y, radius] of path) {
      brush.oval(x, y, radius, radius, (_, across, down) => (radius < 0.8 ? middle : across - down > 0.5 ? light : middle));
      if (brush.chance(0.05)) brush.put(x + brush.jitter(radius * 5), y + brush.jitter(radius * 5), middle);
    }
  };
  const GOLD = [COLOR.nestLight, COLOR.nest, COLOR.nestDark], QUARTZ = [COLOR.rockLight, COLOR.soilLight, COLOR.soilDeep];

  const ROCK = [COLOR.soilLight, COLOR.soil, COLOR.soilDark, COLOR.soilDeep, COLOR.burrow];
  const paintBedrock = (brush) => {
    paintHewn(brush, ROCK, { base: (y) => 1.55 + min(1, y / 700) * 0.55, from: GROUND_LINE });
    paintChisel(brush, ROCK, 680, GROUND_LINE + 8);
    for (let i = 0; i < 22; i++) {
      const isGold = i % 4 !== 1, isCross = brush.chance(0.45);
      paintVein(brush, {
        x: brush.randomInt(brush.width), y: 60 + ((i + brush.random() * 0.7) / 22) * (brush.height - 160),
        length: 46 + brush.randomInt(110),
        width: isGold ? 1.3 + brush.random() * 1.5 : 0.7, angle: isCross ? 1 + brush.jitter(0.6) : -0.42 + brush.jitter(0.3),
        tones: isGold ? GOLD : QUARTZ,
      });
    }
    paintSod(brush);
  };
  // Capim ralo por cima da rocha, com a pedra aparecendo
  const paintSod = (brush) => {
    const tips = grassHeights(brush, TURF.tips), fringes = grassHeights(brush, TURF.fringe);
    for (let x = 0; x < brush.width; x++) for (let k = -tips[x]; k < fringes[x] + 1; k++) {
      brush.put(
        x, GROUND_LINE + k, k < 1 ? COLOR.grassLight : k < fringes[x] - 2 ? COLOR.grass : k < fringes[x] ? COLOR.grassDark : COLOR.soilDeep
      );
    }
  };

  // Parede do fundo das galerias: a mesma rocha, apagada
  const CAVERN = [COLOR.extra13, COLOR.extra14, COLOR.extra15, COLOR.extra16];
  const paintGalleryWall = (brush) => {
    paintHewn(brush, CAVERN, { base: () => 1.25, contrast: 0.75, beds: 7 });
    paintChisel(brush, CAVERN, 150, 0);
  };

  // Pilha de toras cruzadas, que segura o teto e serve de escada: nela as unhas entram
  const paintCribbing = (brush) => {
    const { width, height } = brush, tall = 13;
    for (let y = GROUND_LINE; y < height; y++) for (let x = 0; x < width; x++) {
      const row = floor((y - GROUND_LINE) / tall), k = (y - GROUND_LINE) % tall, isEnd = row % 2 === 1;
      const ring = hypot((x + (row % 4 > 1 ? 9 : 0)) % 24 - 11.5, (k - 6) * 1.7), isKnot = grain(x >> 3, y) > 0.8;
      const side = k < 1 || k > 8 || (k > 2 && isKnot) ? COLOR.logDark : k < 3 ? COLOR.logLight : COLOR.log;
      const end = ring > 11 ? COLOR.burrow : ring > 9.4 ? COLOR.logDark : ring % 4 < 1.1 ? COLOR.log : COLOR.logLight;
      brush.put(x, y, isEnd ? end : side);
    }
  };

  const ROCK_EDGES = {
    floor: [COLOR.moundLight, COLOR.mound, COLOR.moundDark], roof: [COLOR.burrow, COLOR.soilDeep], side: [COLOR.soilLight, COLOR.soil],
  };

  // Nome e medida das pinturas de SALOES_MINA, na mesma ordem de lá: aquele arquivo ainda não foi lido quando este bioma é montado
  const HALL_PICTURES = [
    ['minaFundo', 1200, 340], ['minaPilares', 1120, 340], ['minaCristaisLonge', 1000, 340], ['minaCristais', 1200, 340],
    ['minaGrutao', 960, 340], ['minaRoda', 1368, 228], ['minaUmbral', 124, 324], ['minaBoca', 124, 324],
  ];

  // O mesmo com os enfeites: aqui, onde cada um nasce (veja 12b-terreno); a pintura, na mesma ordem, está em CENAS_MINA.paintTrim
  const TRIM_PLACES = [
    { on: 'top', every: 34, odds: 0.66, reach: 14 }, // capim
    { on: 'top', every: 226, odds: 0.6, reach: 22 }, // moita
    { on: 'floor', every: 62, odds: 0.6, reach: 16 }, // lascas de pedra
    { on: 'floor', every: 188, odds: 0.6, reach: 12 }, // cogumelos que brilham
    { on: 'floor', every: 334, odds: 0.6, reach: 18 }, // pedaço de trilho
    { on: 'floor', every: 252, odds: 0.55, reach: 20 }, // poça
    { on: 'roof', every: 58, odds: 0.6, reach: 8, room: 40 }, // gota
    { on: 'roof', every: 270, odds: 0.6, reach: 8, room: 90 }, // corrente com gancho
    { on: 'roof', every: 206, odds: 0.6, reach: 26, room: 60 }, // teia
    { on: 'back', every: 212, odds: 0.62, reach: 26, room: 62 }, // veio de ouro
    { on: 'back', every: 390, odds: 0.75, reach: 18, room: 70 }, // desenho a giz
    { on: 'back', every: 460, odds: 0.6, reach: 22, room: 70 }, // tábuas pregadas
  ];
  const borrow = (table, names) => Object.fromEntries(names.map((name) => [name, (...args) => CENAS_MINA[table][name](...args)]));

  return deepFreeze({
    ...BIOMA_CAMPO,
    id: 'mina',
    tones: TONES,
    layers: [
      // o fundo dos salões, pintado junto com as outras camadas, mas posto na tela pelo "behind", só entre as paredes de cada um
      ...HALL_PICTURES.map(([name, width, height], i) => ({
        name, width, height, seed: 40 + i, parallax: 0, climb: 0, top: 99999, paint: (brush) => SALOES_MINA.pictures[i][3](brush),
      })),
      // a massa do desabamento
      {
        name: 'minaPoeira', width: 512, height: 256, seed: 60, parallax: 0, climb: 0, top: 99999,
        paint: (brush) => CENAS_MINA.paintDust(brush)
      },
      {
        name: 'minaSerra', parallax: 0.05, climb: 0.1, width: 1200, height: 150, top: 178, liftShare: 0.7, seed: 5, below: 'haze',
        paint: paintSierra, animate: driftFog(34, 3, 'haze')
      },
      {
        name: 'minaMorros', parallax: 0.13, climb: 0.16, width: 1160, height: 120, top: 104, liftShare: 0.5, seed: 21, below: 'mist',
        paint: paintWoods, animate: driftFog(0, 5, 'mist')
      },
      {
        name: 'minaVila', parallax: 0.27, climb: 0.26, width: 1200, height: 150, top: 98, liftShare: 0.3, seed: 8, below: 'buritiDark',
        paint: paintVillage
      },
      {
        name: 'minaMato', parallax: 0.55, climb: 0.5, width: 1000, height: 340, top: 34, liftShare: 0, seed: 3, below: 'farLight',
        paint: paintThicket, animate: driftFog(-104, 7, 'haze')
      },
    ],
    soil: { width: 512, height: 1000, seed: 1414, paint: paintBedrock },
    stone: { width: 512, height: 1300, seed: 1414, paint: paintBedrock },
    wood: { width: 96, height: 900, seed: 12, paint: paintCribbing },
    wall: { width: 416, height: 208, seed: 77, paint: paintGalleryWall },
    edges: ROCK_EDGES,
    edgesOf: {
      pedra: ROCK_EDGES, madeira: { floor: [COLOR.logLight, COLOR.log], roof: [COLOR.logDark], side: [COLOR.logLight, COLOR.log] },
    },
    shadow: 'extra16',
    behind: (frame, stage) => SALOES_MINA.draw(frame, stage),
    air: (frame, stage) => CENAS_MINA.floatDust(frame, stage),
    chase: (frame, scene) => CENAS_MINA.chase(frame, scene),
    farChase: (frame, scene) => CENAS_MINA.farChase(frame, scene),
    trims: TRIM_PLACES.map((place, i) => ({ ...place, paint: (...args) => CENAS_MINA.paintTrim[i](...args) })),
    ledges: borrow('ledges', ['minaPonte', 'minaTabua', 'minaToraPoleiro', 'minaVigaSapata', 'minaCristal']),
    skins: borrow('skins', ['minaTabuaJaula', 'minaTabuaJangada']),
    obstacles: {
      small: ['minaMinerio', 'minaPicareta'], large: ['minaCarrinho', 'minaTonel'], mound: [{ sprite: 'minaCaixote', breakable: true }]
    },
    shelter: (...args) => CENAS_MINA.shelter(...args),
  });
})();
