/* =====================================================================================================
   MATA DOS CIPÓS, AR: o que passa entre o fundo e o terreno (raios de sol, moitas) e na frente de tudo (pólen, folhas que caem e
   as samambaias que se mexem sozinhas)
   ===================================================================================================== */

const AR_MATA = (() => {
  const { paintWaiting } = PINCEIS_MATA;

  // --- Raios de sol ---------------------------------------------------------------------------------------
  // Faixas inclinadas que clareiam o que estiver atrás delas: cada tom do fundo vira o vizinho mais claro

  const LIT = {
    extra4: 'extra3', extra3: 'extra2', extra2: 'extra1', extra1: 'fieldLight', fieldDark: 'field', field: 'fieldLight', fieldLight: 'tree',
    treeDark: 'tree',
    tree: 'treeLight', treeLight: 'hillLight', hillDark: 'hill', hill: 'hillLight', hillLight: 'mist', mist: 'haze', farDark: 'far',
    far: 'farLight', farLight: 'haze',
  };
  const lookup = (steps) => {
    const table = new Uint8Array(256);
    for (const name of Object.keys(LIT)) table[COLOR[name]] = COLOR[Array.from({ length: steps }).reduce((tone) => LIT[tone] ?? tone,
      name)];
    return table;
  };
  const SOFT = lookup(1), BRIGHT = lookup(2);

  const RAY_SPAN = 1240, ROOF_HEIGHT = 470; // de quantos em quantos px eles se repetem, e a altura das copas de onde saem
  const RAYS = [[0, 58, 0.9], [120, 20, 1.4], [390, 74, 0.7], [500, 26, 1.1], [760, 50, 0.8], [880, 16, 1.3], [1010, 34, 1]];

  // Linha da tela abaixo da qual a terra, ou a parede do fundo dos buracos, tapa tudo o que é fundo
  const groundLine = (frame, { lens, map: { surface, backStart, backTops } }) => {
    let lowest = Infinity;
    for (let x = 0; x < frame.width; x += 4) {
      const column = clamp(lens.left + x, 0, surface.length - 1), wall = backTops[backStart[column]];
      lowest = Math.min(lowest, Math.max(surface[column], backStart[column] < backStart[column + 1] ? wall : -Infinity));
    }
    return lens.row(lowest) + 2;
  };

  const drawRays = (frame, { lens, time }, ground) => {
    const { pixels, width: across } = frame, dots = BAYER, soft = SOFT, bright = BRIGHT, roof = lens.row(ROOF_HEIGHT),
      first = Math.max(0, roof), last = Math.min(frame.height, lens.base + 150), bottom = Math.min(last, ground);
    for (const [at, width, pace] of RAYS) {
      const strength = 24 * (0.72 + 0.28 * Math.sin(time * 0.45 * pace + at)), start = wrap(at - lens.left * 0.5, RAY_SPAN) - 30;
      for (let row = first; row < bottom; row++) {
        const left = Math.round(start - (row - roof) * 0.46), wide = Math.round(width * (0.7 + (row - first) / 460)),
          power = strength * Math.min(1, (last - row) / 110), line = row * across, turn = (row & 3) * 4;
        for (let x = Math.max(0, left), end = Math.min(left + wide, across); x < end; x++) {
          const near = x - left < 7 ? (x - left) / 7 : left + wide - x < 7 ? (left + wide - x) / 7 : 1,
            level = near * power - dots[turn + (x & 3)];
          if (level <= 0) continue;
          const color = (level > 8 ? bright : soft)[pixels[line + x]];
          if (color) pixels[line + x] = color;
        }
      }
    }
  };

  // --- Moitas ----------------------------------------------------------------------------------------------
  // Duas fileiras: uma tapa o pé do plano mais próximo do fundo, a outra cresce no fundo do vale

  const BACK = deepFreeze({ top: 285, climb: 0.62, height: 340 }), VALLEY = -138; // medidas da camada "mata-perto" e altura do vale

  // De uma fileira à outra, mais algumas, cada uma mais perto e mais baixa: a mata desce a ladeira sem deixar buraco
  const STEP_DOWN = 34;
  const drawThickets = (frame, { lens, view, world: { camera } }, ground) => {
    const { width, height } = SPRITES.mataMoitas, shake = lens.base - view.groundY - Math.round(camera.y);
    const foot = view.groundY - BACK.top - liftFor(view.groundY) + shake + Math.round(camera.y * BACK.climb) + BACK.height;
    const first = foot - 58, last = lens.row(VALLEY) - height + 10, rows = Math.max(1, Math.ceil((last - first) / STEP_DOWN));
    for (let n = 0; n <= rows; n++) {
      const share = n / rows, top = Math.round(lerp(first, last, share));
      if (top >= Math.min(frame.height, ground)) break;
      if (last < first && n < rows) continue; // no fundo do vale, a de baixo já tapa a de cima
      frame.blitWrapped(SPRITES.mataMoitas, Math.floor(lens.left * (0.72 + 0.12 * share)) + (n * width) / 2.7, top);
      if (n === rows) frame.rect(0, top + height, frame.width, frame.height, COLOR.extra4);
    }
  };

  const behind = (frame, stage) => {
    const ground = groundLine(frame, stage);
    paintWaiting();
    drawRays(frame, stage, ground);
    drawThickets(frame, stage, ground);
  };

  // --- O que se mexe no fundo ("animate" das camadas) ------------------------------------------------------------

  // Araras em bando, fugindo para o mesmo lado que o tatu. São vistas por entre os troncos dos planos mais próximos
  const MACAW_POSES = [
    ['.....tt.....', '....ytt.....', '....yyr.....', '....rrr.....', 'ttttrrrrrwk.', '...dddrrr.k.'],
    ['............', '............', '...ttyyr....', 'ttttdrrrrwk.', '...dddrrr.k.'],
    ['............', '............', '............', 'ttttrrrrrwk.', '...dyyrrr.k.', '....tyy.....', '...tty......', '...tt.......'],
    ['............', '............', '...ttyyr....', 'ttttdrrrrwk.', '...dddrrr.k.'],
  ];
  const FLOCK = [[0, 0], [21, 9], [37, -4], [63, 5], [80, 15]], FLOCK_SPAN = 1040;
  const flyMacaws = (frame, { rowAt, scroll, time }) => {
    const coat = { r: COLOR.hatRed, d: COLOR.hatRedDark, y: COLOR.canary, t: COLOR.extra16, w: COLOR.cloudLight, k: COLOR.birdDark };
    FLOCK.forEach(([ahead, below], n) => {
      const x = Math.round(wrap(300 + ahead - scroll + time * 90, FLOCK_SPAN)) - 40;
      const top = Math.round(rowAt(88) + below + Math.sin(time * 1.1 + n * 1.7) * 4);
      if (x > frame.width) return;
      MACAW_POSES[Math.floor(time * 9 + n * 1.3) & 3].forEach((row, j) => {
        for (let i = 0; i < row.length; i++) if (coat[row[i]]) frame.set(x + i, top + j, coat[row[i]]);
      });
    });
  };

  // Fiapos de névoa que passam devagar entre os troncos. O pontilhado anda junto com eles, para não cintilar
  const WISP_SPAN = 1140; // [x, altura, meia largura, meia altura]
  const WISPS = [[40, 34, 74, 5], [300, 62, 96, 7], [520, 18, 66, 4], [760, 48, 110, 6], [960, 78, 60, 4]];
  const driftMist = (frame, { rowAt, scroll, time }) => {
    const { pixels, width: across, height } = frame, dots = BAYER, veil = COLOR.hillLight, core = COLOR.mist;
    WISPS.forEach(([at, altitude, wide, tall], n) => {
      const middle = Math.round(wrap(at - scroll + time * (7 + n * 1.5), WISP_SPAN)) - 120;
      const row = Math.round(rowAt(altitude) + Math.sin(time * 0.3 + n) * 3);
      for (let j = -tall; j <= tall; j++) {
        const y = row + j, half = wide * Math.sqrt(1 - (j / (tall + 0.5)) ** 2), turn = (j & 3) * 4;
        const center = middle + Math.round(Math.sin(j * 0.9 + n) * 9);
        if (y < 0 || y >= height) continue;
        for (let i = Math.max(-half, -center) | 0, end = Math.min(half, across - 1 - center); i <= end; i++) {
          const thick = (1 - (i < 0 ? -i : i) / half) * 22 - 2 - dots[turn + (i & 3)];
          if (thick > 0) pixels[y * across + center + i] = thick > 11 ? core : veil;
        }
      }
    });
  };

  const stirMist = (frame, plane) => { driftMist(frame, plane); flyMacaws(frame, plane); };

  // --- Na frente de tudo --------------------------------------------------------------------------------------

  // Um ponto que só aparece a céu aberto: dentro das grutas não voa pólen
  const speck = (frame, x, y, color) => {
    if (x < 0 || y < 0 || x >= frame.width || y >= frame.height) return;
    const cell = Math.round(y) * frame.width + Math.round(x);
    if (!frame.shade[cell]) frame.pixels[cell] = color;
  };

  const drawPollen = (frame, { lens, time }) => {
    for (let n = 0; n < 34; n++) {
      const depth = 0.75 + grain(n, 4) * 0.5, twinkle = Math.sin(time * (0.9 + grain(n, 5)) + n * 2.1);
      if (twinkle < -0.1) continue;
      const x = wrap(grain(n, 1) * 900 - lens.left * depth + Math.sin(time * 0.5 + n) * 18, frame.width + 20) - 10;
      const y = wrap(grain(n, 2) * 700 + lens.base * depth - time * (3 + grain(n, 3) * 7), frame.height + 20) - 10;
      speck(frame, x, y, twinkle > 0.55 ? COLOR.spark : COLOR.haze);
      if (twinkle > 0.9) speck(frame, x + 1, y, COLOR.haze);
    }
  };

  const LEAF_POSES = [[[0, 1], [1, 0], [2, 0], [3, 0]], [[0, 0], [1, 1], [2, 1], [3, 0]], [[0, 0], [1, 0], [2, 1], [3, 1]],
    [[1, 0], [1, 1], [2, 1]]];
  const drawFallingLeaves = (frame, { lens, time }) => {
    const tones = [[COLOR.leafLight, COLOR.leaf], [COLOR.ipe, COLOR.ipeDark], [COLOR.grassLight, COLOR.grass],
      [COLOR.fungus, COLOR.ticoRust]];
    for (let n = 0; n < 8; n++) {
      const fall = time * (17 + grain(n, 6) * 12) + grain(n, 2) * 900, sway = Math.sin(fall / 21 + n) * 13, [light, dark] = tones[n % 4];
      const x = wrap(grain(n, 1) * 1100 - lens.left * 1.05 + sway, frame.width + 60) - 30,
        y = wrap(fall + lens.base * 1.05, frame.height + 60) - 30;
      LEAF_POSES[Math.floor(fall / 13) & 3].forEach(([i, j], k) => speck(frame, x + i, y + j, k % 2 ? light : dark));
    }
  };

  // Samambaia pendurada: folhas compridas que caem retas, com os folíolos dos dois lados
  const paintHangingFern = (seedling) => (brush) => {
    const { width, height } = brush, tones = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark, COLOR.extra2];
    for (let n = 0; n < 6; n++) {
      const place = (n + 0.5) / 6, long = height * (0.72 + 0.28 * Math.sin(n * 2.4 + seedling)), isBack = n % 2 === 0,
        shift = isBack ? 1 : 0;
      for (let k = 0; k < long; k++) {
        const along = k / long, x = width * place + (place - 0.5) * 12 * along + Math.sin(k / 9 + n) * 1.2,
          reach = Math.max(1, 6 * Math.sin(Math.PI * Math.min(1, 0.18 + along * 0.84)) ** 0.7);
        if (k % 3 < 2) for (let i = 1; i <= reach; i++) {
          brush.put(x + i, k + i * 0.7, tones[(i > reach * 0.4 ? 0 : 1) + shift]);
          brush.put(x - i, k + i * 0.7, tones[(i > reach * 0.5 ? 1 : 2) + shift]);
        }
        brush.put(x, k, tones[2 + shift]);
      }
    }
  };

  addSprites({ mataSamambaia1: drawing(34, 60, paintHangingFern(0), 91), mataSamambaia2: drawing(30, 48, paintHangingFern(2), 92) });

  // O que pende balança mais na ponta. Ele conserva o escuro do lugar em que está
  const drawSwaying = (frame, picture, left, top, swing, phase) => {
    for (let row = Math.max(0, -top); row < picture.height && top + row < frame.height; row++) {
      const shift = left + Math.round(Math.sin(phase - row * 0.06) * swing * (row / picture.height) ** 1.2);
      for (let i = 0; i < picture.width; i++) {
        const color = picture.pixels[row * picture.width + i];
        if (color) frame.set(shift + i, top + row, color);
      }
    }
  };

  // Cortina de samambaias: pende na frente de tudo, até da terra, e dança com o sopro que vem de trás dela
  const drawCurtains = (frame, { lens, time, world: { items } }) => {
    for (const item of items) {
      if (item.kind !== 'mataCortina' || lens.column(item.x) > frame.width || lens.column(item.x + item.width) < 0) continue;
      for (let n = 0; n * 9 < item.width; n++) {
        const picture = SPRITES[n % 3 === 1 ? 'mataSamambaia2' : 'mataSamambaia1'], gust = 4 + 3 * Math.sin(time * 0.9 + n * 0.3);
        drawSwaying(frame, picture, lens.column(item.x + n * 9 - 8), lens.row(item.height) - Math.round(grain(n, 3) * 5), gust,
          time * 3.1 + n * 0.8);
      }
    }
  };

  const air = (frame, stage) => { drawPollen(frame, stage); drawFallingLeaves(frame, stage); drawCurtains(frame, stage); };

  return { behind, air, stirMist };
})();
