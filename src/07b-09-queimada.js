/* =====================================================================================================
   BIOMA DA QUEIMADA GRANDE: a fazenda no meio do incêndio. Aqui ficam as cores, o fundo, a terra queimada e o ar
   ===================================================================================================== */

const BIOMA_QUEIMADA = (() => {
  // Cor da largada (fim de tarde) e do abrigo (a noite que chega): a fase vai de uma à outra
  const dusk = (first, last = first) => [first, first, last, last];
  const TONES = {
    ink: dusk('#1c0b12', '#12070c'), white: dusk('#fff0dc', '#f7e4d2'),
    sky0: dusk('#2b0c16', '#14050c'), sky1: dusk('#541424', '#2c0a16'), sky2: dusk('#8c2226', '#57131b'),
    sky3: dusk('#c74022', '#8f271b'), sky4: dusk('#f07628', '#cb4c1e'), sky5: dusk('#ffb54a', '#f3862e'),
    sunCore: dusk('#ff8f58'), sun: dusk('#ea3422'),
    cloudLight: dusk('#a4412b', '#74291f'), cloud: dusk('#5e222a', '#3b141c'), cloudDark: dusk('#371521', '#200b14'),
    farLight: dusk('#b23c25', '#7c251b'), far: dusk('#752427', '#4d161c'), farDark: dusk('#551b23', '#381018'),
    haze: dusk('#e2652b', '#b5421f'), mist: dusk('#b8452b', '#842e1f'),
    hillLight: dusk('#86302a', '#5c1d1d'), hill: dusk('#5a1b21', '#3b1118'), hillDark: dusk('#41131b', '#2a0c13'),
    treeLight: dusk('#652324', '#45161a'), tree: dusk('#3d131b', '#290c13'), treeDark: dusk('#2a0c14', '#1b070d'),
    fieldLight: dusk('#7b3a30', '#552622'), field: dusk('#4a1d22', '#331318'), fieldDark: dusk('#331219', '#220b11'),
    spark: dusk('#ff9a3c'),
    grassLight: dusk('#d8c6ba', '#c2b1aa'), grass: dusk('#97827d', '#82706f'), grassDark: dusk('#5b484b', '#4c3b41'),
    soilLight: dusk('#8a5247', '#74443f'), soil: dusk('#5b3431', '#4b2a2b'), soilDark: dusk('#402327', '#341c22'),
    soilDeep: dusk('#2c171e', '#241219'), burrow: dusk('#1a0d14', '#140910'),
    rockLight: dusk('#d9c4b7', '#c3b0aa'), rock: dusk('#9a8080', '#867072'), rockDark: dusk('#5e4850', '#4f3c46'),
    logLight: dusk('#d39a72', '#b98563'), log: dusk('#7a4e45', '#69423d'), logDark: dusk('#41282f', '#352028'),
    leafLight: dusk('#d08b3e', '#b87535'), leaf: dusk('#63502f', '#524229'), leafDark: dusk('#372a22', '#2b201c'),
    charLight: dusk('#c7b5ac', '#ad9c98'), char: dusk('#5d4b4f', '#4c3c43'), charDark: dusk('#2b1c23', '#21151c'),
    smokeLight: dusk('#a5716a', '#84544f'), smoke: dusk('#5d333a', '#44232b'), smokeDark: dusk('#361722', '#230d16'),
    smokeGlow: dusk('#bb4b30', '#a03c27'),
    poolShine: dusk('#e6fbff', '#d6f3fb'), poolLight: dusk('#8fdcf2', '#7accea'), poolMid: dusk('#3a9bcc', '#2f87ba'),
    poolDark: dusk('#1f6494', '#1a5380'),
    moundLight: dusk('#f2b588', '#d79e78'), mound: dusk('#bf7452', '#a66346'), moundDark: dusk('#7b4139', '#673430'),
    buritiTrunkLight: dusk('#f3dabf', '#d9c0a8'), buritiTrunk: dusk('#c99f85', '#ae8873'), buritiTrunkDark: dusk('#875c52', '#704b45'),
    capyLight: dusk('#e8a56c', '#c98e60'), capy: dusk('#a9603f', '#8f5139'), capyDark: dusk('#64352f', '#512b2a'),
    emaLight: dusk('#e6d2c2', '#cbb7ac'), ema: dusk('#a48a86', '#8c7575'), emaDark: dusk('#5d4650', '#4c3944'),
    tamanduaLight: dusk('#dcb79c', '#bf9e89'), tamandua: dusk('#8a6a66', '#745959'), tamanduaDark: dusk('#48313b', '#3a2731'),
    birdLight: dusk('#c08a74', '#a37664'), bird: dusk('#64424a', '#54383f'), birdDark: dusk('#33202c', '#291923'),
    birdCream: dusk('#ffe9c8', '#e8cfb2'),
    ticoLight: dusk('#e6a468', '#c98f5d'), tico: dusk('#a8623e', '#905437'), ticoDark: dusk('#63332d', '#532b28'),
    ticoRust: dusk('#ec6f30', '#cf602c'),
    finchBeak: dusk('#f0dcc8', '#d6c2b1'), canaryLight: dusk('#fff09a', '#e8d488'), canary: dusk('#ffcf3e', '#e0b23a'),
    canaryDark: dusk('#dd8a2c', '#ba7428'),
    nestLight: dusk('#f6d38c', '#dab878'), nest: dusk('#c08c4e', '#a57743'), nestDark: dusk('#74492e', '#5f3b28'),
    pequiRindLight: dusk('#d3de62', '#b9d45c'), pequiRind: dusk('#6f9f45', '#548a43'), pequiRindDark: dusk('#3d5638', '#2e4732'),
    buritiFruitLight: dusk('#f09a62', '#d38352'), buritiFruit: dusk('#b64f38', '#9b4130'), buritiFruitDark: dusk('#6c2931', '#58212a'),
  };

  // --- Carpintaria: as ferramentas de tudo que é feito de tábua, barro e pedra na fazenda -------------------
  // Cada material em três tons, da luz para a sombra
  const WOOD = [COLOR.logLight, COLOR.log, COLOR.logDark], OLD = [COLOR.log, COLOR.logDark, COLOR.burrow];
  const CLAY = [COLOR.moundLight, COLOR.mound, COLOR.moundDark], TILES = [COLOR.buritiFruitLight, COLOR.buritiFruit, COLOR.buritiFruitDark];
  const STONE = [COLOR.rockLight, COLOR.rock, COLOR.rockDark], DIM = [COLOR.soil, COLOR.soilDark, COLOR.soilDeep];
  const STRAW = [COLOR.nestLight, COLOR.nest, COLOR.nestDark];

  // Tábua ou mourão reto, com veio; a quina de cima e a da direita são claras
  const board = (brush, x, y, width, height, [light, middle, dark] = WOOD) => {
    const isFlat = width >= height;
    for (let j = 0; j < height; j++) for (let i = 0; i < width; i++) {
      const lit = isFlat ? j === 0 : i === width - 1, shaded = isFlat ? j === height - 1 : i === 0;
      const vein = isFlat ? grain((x + i) >> 3, y + j) : grain(x + i, (y + j) >> 3);
      brush.put(x + i, y + j, lit ? light : shaded || vein > 0.84 ? dark : middle);
    }
  };
  // Caibro em qualquer ângulo
  const beam = (brush, [fromX, fromY], [toX, toY], thick, [light, middle, dark] = WOOD) => {
    const isFlat = Math.abs(toX - fromX) > Math.abs(toY - fromY), steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1);
    for (let i = 0; i <= steps; i++) for (let k = 0; k < thick; k++) {
      const x = Math.round(lerp(fromX, toX, i / steps)), y = Math.round(lerp(fromY, toY, i / steps)), side = isFlat ? k : thick - 1 - k;
      brush.put(
        isFlat ? x : x + k, isFlat ? y + k : y, side === 0 ? light : side === thick - 1 || grain(i >> 3, k + fromX) > 0.86 ? dark : middle,
      );
    }
  };
  // Furo de fogo: come o que já foi pintado e deixa a beirada em brasa
  const scorch = (brush, x, y, radius, hole = 0.5) => {
    for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
      const column = Math.round(x + i), row = Math.round(y + j);
      const far = Math.hypot(i, j) / radius + (grain(column >> 1, row >> 1) - 0.5) * 0.36;
      if (far > 1 || !brush.get(column, row)) continue;
      brush.put(
        column, row,
        far < hole ? 0 : far < hole + 0.1 ? COLOR.ember : far < hole + 0.2 ? COLOR.fireDark : far < hole + 0.44 ? COLOR.burrow
          : COLOR.charDark,
      );
    }
  };
  // Fuligem: escurece em pontilhado o que já foi pintado
  const soot = (brush, x, y, radiusX, radiusY, strength = 1) => brush.oval(x, y, radiusX, radiusY, (distance, across, down) => {
    const column = Math.round(x + across * radiusX), row = Math.round(y + down * radiusY);
    return brush.get(column, row) && (1 - distance) * strength * 22 > BAYER[(row & 3) * 4 + (column & 3)] ? COLOR.charDark : 0;
  });

  // --- Fogo, fumaça e vapor: o que se mexe em toda parte ---------------------------------------------------
  const { abs, round, sin } = Math; // à mão, porque o fogo as usa em cada coluna da tela
  const flicker = (at, time) => sin(at * 0.83 + time * 8.3) * 0.5 + sin(at * 0.31 - time * 5.9) * 0.35 + sin(at * 1.9 + time * 13.1) * 0.15;
  // Labareda de enfeite: sem miolo claro, para não se confundir com a chama que queima de verdade
  const drawFarFlame = (frame, middle, foot, half, tall, time) => {
    const floor = round(foot);
    for (let i = -round(half); i <= half; i++) {
      const top = tall * (1 - abs(i / half) ** 1.7) * (0.72 + flicker(i + middle * 0.2, time) * 0.45);
      for (let k = 0; k < top; k++) {
        frame.set(middle + i, floor - k, k < top * 0.34 ? COLOR.fire : k < top * 0.72 ? COLOR.fireDark : COLOR.smokeGlow);
      }
    }
  };
  // Fiapo de fumaça de coisa que acabou de apagar
  const drawWisp = (frame, x, row, tall, time) => {
    for (let k = 0; k < tall; k++) {
      if (((k + Math.floor(time * 14)) & 3) >= 3 - (k / tall) * 2) continue;
      frame.set(Math.round(x + Math.sin(k * 0.2 - time * 2.4) * (1 + k * 0.09)), row - k, k < tall * 0.5 ? COLOR.smokeLight : COLOR.smoke);
    }
  };
  // Vapor: água que encontrou brasa
  const drawSteam = createSteam([COLOR.rockDark, COLOR.rock, COLOR.rockLight, COLOR.white]);

  // Faixa de fumaça: fina e comprida, acesa por baixo
  const paintStreak = (brush, x, altitude, long, thick) => {
    for (let i = -long; i <= long; i++) {
      const taper = 1 - Math.abs(i / long) ** 1.6, wave = Math.sin(i * 0.05 + x) * 2 + Math.sin(i * 0.13 + altitude) * 1.2;
      const top = brush.rowAt(altitude) + wave, half = thick * taper * (0.75 + 0.35 * Math.sin(i * 0.09 + altitude));
      for (let k = -half; k <= half; k++) {
        brush.put(x + i, top + k, k > half - 1.4 ? COLOR.cloudLight : k > -half * 0.3 ? COLOR.cloud : COLOR.cloudDark);
      }
    }
  };

  // --- O sol cor de sangue ------------------------------------------------------------------------------
  // A camada mais distante quase não anda: o sol fica no mesmo lugar do céu a fase inteira, com o clarão pontilhado em volta
  // e faixas de fumaça na frente
  const paintBloodSun = (brush) => {
    const middle = 452, center = brush.rowAt(148), radius = 37;
    const halo = (reachX, reachY, strength, color) => {
      for (let j = -reachY; j <= reachY; j++) for (let i = -reachX; i <= reachX; i++) {
        const near = 1 - Math.hypot(i / reachX, j / reachY), x = middle + i, y = center + j;
        if (near > 0 && near * strength * 16 > BAYER[(y & 3) * 4 + (x & 3)] + 0.5) brush.put(x, y, color);
      }
    };
    halo(210, 92, 0.8, COLOR.sky4);
    halo(104, 66, 0.95, COLOR.sky5);
    brush.oval(middle, center, radius, radius, (distance, across, down) => (
      distance > 0.9 ? COLOR.sun : ramp(
        Math.round(across * radius), Math.round(down * radius), 1.5 - down * 1.1 - distance * 0.4, [COLOR.sun, COLOR.sunCore], 0.9,
      )
    ));
    for ( // faixas de fumaça na frente dele
      const [x, altitude, long, thick] of [
        [-70, 170, 150, 4], [40, 158, 120, 5], [-20, 141, 190, 6], [90, 128, 140, 4], [-130, 126, 110, 5], [20, 112, 230, 5],
      ]
    ) paintStreak(brush, middle + x, altitude, long, thick);
  };

  // --- Torres de fumaça ---------------------------------------------------------------------------------
  // Sobem do horizonte estreitas e acesas pelo fogo, engordam, viram para a direita com o vento e se abrem no alto
  const PLUMES = [[150, 196, 62, 40], [470, 158, 44, 29], [760, 216, 78, 46], [1040, 172, 54, 33]]; // x, altura, quanto deita, tamanho
  const plumeAt = (tall, lean, size, t) => (
    { shift: lean * t ** 1.5, radius: size * (0.16 + 0.62 * t + 0.32 * t ** 4), up: 52 + tall * t }
  );
  const paintPuff = (brush, x, y, radius, t) => (y + radius < 0 || y - radius > brush.height ? null : brush.oval(
    x, y, radius, radius * 0.82,
    (distance, across, down) => {
      const lit = down * 0.8 - across * 0.5 + 0.55 - t * 1.75; // quem ilumina é o fogo lá embaixo
      return lit > 0.55 ? COLOR.smokeGlow : lit > -0.15 ? COLOR.smoke : distance > 0.72 && down < 0 && across > -0.2 ? COLOR.smoke
        : COLOR.smokeDark;
    },
  ));
  const paintTower = (brush, [x, tall, lean, size]) => {
    for (let k = tall; k >= 0; k -= 4) {
      const t = k / tall, { shift, radius, up } = plumeAt(tall, lean, size, t), wobble = Math.sin(k * 0.11 + x) * radius * 0.42;
      paintPuff(brush, x + shift + wobble + brush.jitter(radius * 0.7), brush.rowAt(up), radius * (0.72 + brush.random() * 0.4), t);
    }
    // a boca, no horizonte
    brush.oval(
      x, brush.rowAt(54), size * 0.36, 7,
      (distance) => (distance < 0.35 ? COLOR.fireLight : distance < 0.7 ? COLOR.fire : COLOR.fireDark),
    );
  };
  // No alto as torres se abrem e se juntam num teto só, aceso por baixo pelos incêndios. Em tela deitada mal se vê; no celular em
  // pé é metade do céu
  const CEILING = 420; // altitude em que ele fecha
  const stretchAt = ([, tall, lean, size], t) => ( // da ponta da torre (t = 0) até ela se perder no teto (t = 1)
    { shift: lean * (1 + t * 1.6 + t * t), radius: size * (1 + t * 0.5), up: lerp(52 + tall, CEILING + 24, t) }
  );
  // Rolo visto de baixo: a barriga acesa, o alto na sombra. "glow", de 0 a 5, é quanto do clarão chega até ele. Cada um é pintado uma
  // vez só e carimbado de quatro em quatro pontos, para o pontilhado casar com o dos vizinhos
  const bellies = new Map();
  const bellyOf = (radius, glow) => {
    const key = radius * 8 + glow, tall = Math.round(radius * 0.72);
    if (!bellies.has(key)) {
      const raster = new Raster(radius * 2 + 1, tall * 2 + 1), tones = [COLOR.smokeDark, COLOR.smoke, COLOR.smokeGlow];
      createShapes((x, y, color) => raster.set(x, y, color)).oval(radius, tall, radius, tall, (distance, across, down) => {
        const level = down * 1.3 - across * 0.35 + glow * 0.3 - 0.35;
        return distance > 0.8 && down < 0.15 ? COLOR.cloudDark : ramp(radius + across * radius, tall + down * tall, level, tones, 0.5);
      });
      bellies.set(key, raster);
    }
    return bellies.get(key);
  };
  const paintBelly = (brush, x, y, radius, glow) => {
    const { width, height, pixels } = bellyOf(radius, glow);
    const left = Math.round((x - radius) / 4) * 4, top = Math.round(y / 4) * 4 - (height >> 1);
    if (top + height < 0 || top > brush.height) return; // fora desta metade do desenho
    for (let row = 0, at = 0; row < height; row++) for (let column = 0; column < width; column++, at++) {
      if (pixels[at]) brush.put(left + column, top + row, pixels[at]);
    }
  };
  const paintCeiling = (brush) => {
    const { width } = brush, hem = waves(width, [2, 26, 0.3], [5, 18, 0.72], [11, 8, 0.15]); // quanto a barra dele desce em cada ponto
    const clumps = waves(width, [7, 1, 0.1], [16, 0.7, 0.6]);
    const bank = (up, thin) => { // uma fieira de rolos; as de baixo ficam na frente das de cima, e só em grupos
      for (let x = brush.randomInt(20); x < width; x += 16 + brush.randomInt(18)) {
        const low = up + hem[x] + brush.jitter(14), radius = 13 + brush.randomInt(14);
        if (clumps[x] > thin) paintBelly(brush, x, brush.rowAt(low), radius, Math.round(clamp((CEILING + 80 - low) / 22, 0, 5)));
      }
    };
    for (const streak of [[90, 318, 130, 5], [330, 352, 170, 6], [610, 300, 120, 4], [830, 346, 150, 6], [1060, 312, 150, 5]]) {
      paintStreak(brush, ...streak);
    }
    for (let x = 0; x < width; x++) { // acima dos rolos, um véu só
      for (let y = 0, last = brush.rowAt(CEILING + 60 + hem[x]); y < last; y++) brush.put(x, y, COLOR.smokeDark);
    }
    for (let up = CEILING + 84; up > CEILING; up -= 14) bank(up, -9);
    for (const plume of PLUMES) for (let k = 0; k <= 24; k++) { // o pescoço de cada torre
      const t = k / 24, { shift, radius, up } = stretchAt(plume, t), wobble = Math.sin(t * 19 + plume[0]) * radius * 0.4;
      const x = plume[0] + shift + wobble + brush.jitter(radius * 0.7), wide = radius * (0.62 + brush.random() * 0.36);
      paintPuff(brush, x, brush.rowAt(up), wide, 0.86 - t * 0.1);
    }
    bank(CEILING, -0.6); bank(CEILING - 12, 0.2);
  };
  // Tudo isso é um desenho só, alto demais para uma camada: há duas, pintadas igual e com a mesma semente, e cada uma mostra a sua
  // metade
  const paintPlumes = (brush) => { paintCeiling(brush); PLUMES.forEach((plume) => paintTower(brush, plume)); };
  // Rolos novos que sobem por dentro de cada torre. Cada tamanho e tom é pintado uma vez só e depois carimbado
  const puffs = new Map();
  const puffOf = (radius, shade) => {
    const key = radius * 16 + shade;
    if (!puffs.has(key)) {
      const raster = new Raster(radius * 2 + 1, radius * 2 + 1);
      for (let j = -radius; j <= radius; j++) for (let i = -radius; i <= radius; i++) {
        const lit = (j * 0.8 - i * 0.5) / radius + 0.55 - (shade / 12) * 1.75;
        if (Math.hypot(i, j) <= radius) {
          raster.set(radius + i, radius + j, lit > 0.5 ? COLOR.smokeGlow : lit > -0.1 ? COLOR.smoke : COLOR.smokeDark);
        }
      }
      puffs.set(key, raster);
    }
    return puffs.get(key);
  };
  const riseSmoke = (frame, { rowAt, scroll, time }) => { // do horizonte (t = 0) à ponta da torre (t = 1) e dali ao teto (t = 2)
    for (const plume of PLUMES) for (let n = 0; n < 11; n++) {
      const [x, tall, lean, size] = plume, t = wrap(time * 0.045 + (n * 2) / 11 + x * 0.01, 2);
      const { shift, radius, up } = t < 1 ? plumeAt(tall, lean, size, t) : stretchAt(plume, t - 1);
      const own = Math.round(radius * 0.46 * Math.min(1, t * 3.4 + 0.2, (2 - t) * 3)), row = rowAt(up);
      const column = wrap(Math.round(x + shift + Math.sin(n * 2.4 + t * 5) * radius * 0.5) - scroll + 120, 1200) - 120;
      if (own < 2 || row < -own || column > frame.width + 40) continue;
      frame.blit(puffOf(own, Math.min(10, Math.round(t * 12))), column - own, row - own);
    }
  };

  // --- Os morros que queimam ----------------------------------------------------------------------------
  // Linha de fogo que atravessa as encostas. A altura dela em cada coluna fica guardada para a animação
  const RIDGE_WIDTH = 1280;
  const ridgeFires = [new Float32Array(RIDGE_WIDTH), new Float32Array(RIDGE_WIDTH)];
  const paintBurningHills = (brush) => {
    const { width, height } = brush;
    const back = waves(width, [2, 15, 0.1], [5, 9, 0.62], [11, 3.4, 0.3], [29, 1.2]).map((wave) => 104 + wave);
    const front = waves(width, [3, 13, 0.55], [7, 7, 0.2], [17, 2.4, 0.8], [41, 1]).map((wave) => 78 + wave);
    [[back, COLOR.farLight, COLOR.far, 0], [front, COLOR.far, COLOR.farDark, 1]].forEach(([crest, light, dark, which]) => {
      const drift = waves(width, [4, 9, which * 0.4], [9, 5, 0.7], [23, 2]), gate = waves(width, [3, 1, 0.2 + which * 0.5], [8, 0.7, 0.4]);
      for (let x = 0; x < width; x++) {
        const line = gate[x] > -0.35 ? crest[x] - 19 + drift[x] - which * 4 : 0; // onde o fogo está agora
        ridgeFires[which][x] = line > 42 && line < crest[x] - 1 ? line : 0;
        for (let y = Math.round(brush.rowAt(crest[x])); y < height; y++) {
          const up = brush.rowAt(0) - y, isBurned = up < line, glow = line ? Math.max(0, 1 - Math.abs(up - line) / 17) : 0;
          const base = y - brush.rowAt(crest[x]) < 1.5 ? light : ramp(x, y, isBurned ? 1.2 : 0.55, [light, dark, dark], 0.9);
          const dots = (BAYER[(y & 3) * 4 + (x & 3)] + 0.5) / 16;
          brush.put(
            x, y,
            glow * 0.85 > dots ? (glow > 0.72 && which ? COLOR.haze : COLOR.mist) : up < 58 && (58 - up) / 34 > dots ? COLOR.mist : base,
          );
        }
        // brasas no que já queimou
        if (brush.chance(0.1) && line) {
          brush.put(x, brush.rowAt(line - 5 - brush.random() * 20), brush.chance(0.3) ? COLOR.fireLight : COLOR.fire);
        }
      }
      for (let x = 0; x < width; x += 3 + brush.randomInt(9)) { // mata rala na crista
        const y = brush.rowAt(crest[x]), tall = 2 + brush.randomInt(which ? 6 : 4);
        for (let k = 0; k < tall; k++) brush.put(x, y - k, dark);
        if (brush.chance(0.5)) brush.disc(x, y - tall, 1 + brush.random() * 1.5, dark);
      }
    });
  };
  const burnHills = (frame, { rowAt, scroll, time }) => {
    ridgeFires.forEach((lines, which) => {
      for (let x = 0; x < frame.width; x++) {
        const at = (scroll + x) % RIDGE_WIDTH;
        if (!lines[at]) continue;
        const row = round(rowAt(lines[at])), tall = 2.5 + which * 1.5 + flicker(at, time) * (3 + which * 2);
        for (let k = 0; k < tall; k++) {
          frame.set(x, row - k, k < tall * 0.35 ? COLOR.fireLight : k < tall * 0.7 ? COLOR.fire : COLOR.fireDark);
        }
      }
    });
  };

  // --- As árvores contra o clarão -----------------------------------------------------------------------
  const WOOD_WIDTH = 1360, torches = []; // copas que ardem: [x, altura, meia largura, tamanho da chama]
  // as da mangueira, medidas pelo tamanho dela
  const CROWN_FIRES = [[-0.72, 0.84, 8, 15], [-0.34, 1.12, 11, 20], [0.1, 1.24, 13, 25], [0.5, 0.96, 10, 18], [0.8, 0.78, 6, 11]];
  const paintGumTree = (brush, x, foot, tall, [light, dark]) => { // eucalipto: fino, alto, com tufos inclinados pelo vento
    brush.limb([[x, foot], [x + 1, foot - tall * 0.6], [x + 4, foot - tall]], 3, 1, light, dark);
    for (let k = 0; k < 9; k++) {
      const t = 0.42 + k * 0.066, side = k % 2 ? 1 : -1, reach = (1.12 - t) * 24 * (0.7 + brush.random() * 0.5);
      const root = [x + 1 + t * 3, foot - tall * t];
      brush.limb([root, [root[0] + side * reach, root[1] - 5 - brush.random() * 6]], 1, 1, dark, dark);
      brush.oval(root[0] + side * reach + 2, root[1] - 7, 4 + brush.random() * 5, 2 + brush.random() * 2, dark);
      if (side > 0) brush.oval(root[0] + reach + 4, root[1] - 8, 3, 1.4, light);
    }
    brush.oval(x + 5, foot - tall, 5, 4, dark);
  };
  const paintBroadTree = (brush, x, foot, size, [light, dark]) => { // mangueira ao longe: copa redonda e pesada
    brush.limb([[x, foot], [x - 1, foot - size * 0.7]], 5, 3, light, dark);
    for (const [across, up, radius] of [[-0.62, 0.72, 0.42], [0.58, 0.74, 0.44], [0, 1.02, 0.56], [-0.2, 0.7, 0.5], [0.3, 0.6, 0.4]]) {
      brush.oval(x + across * size, foot - up * size, radius * size, radius * size * 0.78, dark);
    }
    for (let i = 0; i < size; i++) {
      const angle = -0.15 - brush.random() * 1.5, far = size * (0.7 + brush.random() * 0.28);
      brush.disc(x + Math.cos(angle) * far * 0.95, foot - size * 0.86 + Math.sin(angle) * far * 0.72, 1 + brush.random(), light);
    }
  };
  const paintBareTree = (brush, x, foot, tall, tone) => { // árvore seca, só galhos
    const grow = (fromX, fromY, angle, long, thick) => {
      const toX = fromX + Math.cos(angle) * long, toY = fromY + Math.sin(angle) * long;
      brush.limb([[fromX, fromY], [toX, toY]], thick, Math.max(1, thick - 1), tone, tone);
      if (long > 7) for (const turn of [-0.45, 0.4]) {
        grow(toX, toY, angle + turn + brush.jitter(0.35), long * (0.62 + brush.random() * 0.16), Math.max(1, thick - 1));
      }
    };
    grow(x, foot, -Math.PI / 2 + brush.jitter(0.2), tall * 0.36, 3);
  };
  const paintWoods = (brush) => {
    const away = [COLOR.hillLight, COLOR.hill], near = [COLOR.treeLight, COLOR.tree], foot = brush.rowAt(38);
    for (let x = 20; x < WOOD_WIDTH - 20; x += 34 + brush.randomInt(46)) { // de trás
      const kind = brush.random();
      if (kind < 0.55) paintGumTree(brush, x, foot, 74 + brush.randomInt(38), away);
      else if (kind < 0.8) paintBroadTree(brush, x, foot, 30 + brush.randomInt(14), away);
      else paintBareTree(brush, x, foot, 64 + brush.randomInt(20), COLOR.hill);
    }
    const rise = waves(WOOD_WIDTH, [3, 6, 0.3], [8, 3, 0.1], [21, 1.4]);
    for (let x = 0; x < WOOD_WIDTH; x++) for (let y = Math.round(brush.rowAt(47 + rise[x])); y < brush.height; y++) {
      const deep = y - brush.rowAt(47 + rise[x]);
      brush.put(x, y, deep < 2 ? COLOR.hillLight : ramp(x, y, deep / 26, [COLOR.hill, COLOR.hillDark, COLOR.mist], 0.8));
    }
    for (
      const [x, kind, size] of [
        [70, 'g', 132], [104, 'g', 112], [262, 'm', 50], [420, 'b', 96], [560, 'g', 126], [596, 'g', 140], [760, 'm', 56], [880, 'b', 84],
        [1010, 'g', 118], [1160, 'm', 46], [1262, 'g', 136],
      ]
    ) {
      const low = 32 + rise[x], base = brush.rowAt(low);
      if (kind === 'g') { paintGumTree(brush, x, base, size, near); if (x % 4 < 2) torches.push([x + 3, low + size * 0.72, 13, 24]); }
      if (kind === 'm') {
        paintBroadTree(brush, x, base, size, near);
        torches.push(...CROWN_FIRES.map(([across, up, half, tall]) => [x + across * size, low + size * up, half, tall]));
      }
      if (kind === 'b') { paintBareTree(brush, x, base, size, COLOR.treeDark); torches.push([x, low + 2, 12, 16]); }
    }
  };
  const burnWoods = (frame, { rowAt, scroll, time }) => {
    for (const [x, altitude, half, tall] of torches) {
      const column = wrap(x - scroll + 80, WOOD_WIDTH) - 80;
      if (column < frame.width + 60) drawFarFlame(frame, Math.round(column), rowAt(altitude), half, tall, time + x);
    }
  };

  // --- O pasto queimado, logo atrás do caminho ------------------------------------------------------------
  const PASTURE_WIDTH = 1200;
  const PASTURE_CREST = waves(PASTURE_WIDTH, [2, 10, 0.2], [5, 5, 0.75], [12, 2, 0.4], [31, 1]).map((wave) => 48 + wave); // altura dela
  // x, altura do pé, meia largura, tamanho
  const PASTURE_FIRES = [[96, 44, 17, 22], [330, 33, 26, 18], [612, 48, 14, 26], [835, 30, 30, 17], [1078, 40, 18, 24]];
  // Sulco do arado, com restolho seco e fogo rasteiro que ainda anda por ele. Quanto mais perto, mais escuro e mais espaçado
  const paintFurrow = (brush, crest, deep, tone) => {
    const { width } = brush;
    const rowAt = (x) => brush.rowAt(
      48 + (crest[wrap(x, width)] - 48) * (1 - deep / 190)
    ) + deep + Math.sin((x / width) * Math.PI * 14 + deep) * 2;
    for (let x = 0; x < width; x++) {
      if (brush.chance(0.5)) brush.put(x, rowAt(x), tone);
      // restolho
      if (brush.chance(0.34)) for (let k = 1, tall = 2 + brush.randomInt(3 + deep * 0.05); k < tall; k++) brush.put(x, rowAt(x) - k, tone);
      if (brush.chance(0.03)) brush.put(x, rowAt(x) - 1, brush.chance(0.4) ? COLOR.fire : COLOR.fireDark);
    }
    for (let n = 0; n < 5; n++) { // línguas baixas, umas ao lado das outras
      const x = brush.randomInt(width), long = 5 + brush.randomInt(8);
      for (let i = -long; i < long; i++) {
        const at = wrap(x + i, width), tall = (1 - Math.abs(i / long)) * (3 + deep * 0.03) * (0.4 + brush.random() * 0.9);
        for (let k = 0; k < tall; k++) brush.put(at, rowAt(at) - k, k < tall * 0.45 && deep < 80 ? COLOR.fire : COLOR.fireDark);
      }
    }
  };
  const paintPasture = (brush) => {
    const { width, height } = brush, crest = PASTURE_CREST;
    for (let x = 0; x < width; x++) {
      const top = Math.round(brush.rowAt(crest[x]));
      for (let y = top; y < height; y++) {
        const deep = y - top + Math.sin(x * 0.06 + y * 0.11) * 3;
        brush.put(
          x, y, y === top ? COLOR.fieldLight : ramp(x, y, deep / 34, [COLOR.field, COLOR.fieldDark, COLOR.fieldDark, COLOR.burrow], 0.7),
        );
      }
      for (const [at, , half] of PASTURE_FIRES) { // clarão no chão em volta de cada foguinho
        const near = 1 - Math.abs(wrap(x - at + width / 2, width) - width / 2) / (half * 2.6);
        for (let k = 0; near > 0 && k < 22; k++) if (near * (1 - k / 22) * 14 > BAYER[((top + k) & 3) * 4 + (x & 3)] + 0.5) {
          brush.put(x, top + 3 + k, COLOR.fieldLight);
        }
      }
      // toco de capim
      if (brush.chance(0.32)) for (let k = 0, tall = 1 + brush.randomInt(4); k < tall; k++) {
        brush.put(x + (k > 2 ? 1 : 0), top - k, COLOR.fieldDark);
      }
      if (brush.chance(0.07)) brush.put(x, top + 3 + brush.randomInt(40), brush.chance(0.35) ? COLOR.fire : COLOR.fireDark); // brasa
    }
    for (
      const [deep, tone] of [
        [12, COLOR.fieldLight], [21, COLOR.field], [32, COLOR.field], [46, COLOR.field], [63, COLOR.field], [83, COLOR.fieldDark],
        [106, COLOR.fieldDark], [132, COLOR.fieldDark],
      ]
    ) {
      paintFurrow(brush, crest, deep, tone);
    }
    for (let x = 16; x < width - 16; x += 56) { // cerca de arame, com mourões tortos e um ou outro caído
      const top = brush.rowAt(crest[x]), lean = brush.jitter(6), tall = brush.chance(0.16) ? 9 : 23;
      brush.limb([[x, top + 3], [x + lean, top - tall]], 4, 3, COLOR.fieldLight, COLOR.treeDark);
      for (const up of [8, 15, 21]) for (let i = 0; i < 56; i++) if (tall > 12) {
        brush.put(x + i, brush.rowAt(crest[wrap(x + i, width)]) - up + Math.sin((i / 56) * Math.PI) * 3, COLOR.treeDark);
      }
    }
    for (const [x, tall] of [[210, 74], [505, 58], [735, 82], [985, 64]]) {
      paintBareTree(brush, x, brush.rowAt(crest[x] - 3), tall, COLOR.treeDark);
    }
  };
  const burnPasture = (frame, { rowAt, scroll, time }) => {
    for (const [x, altitude, half, tall] of PASTURE_FIRES) {
      const column = wrap(x - scroll + 60, PASTURE_WIDTH) - 60;
      if (column < frame.width + 60) drawFarFlame(frame, Math.round(column), rowAt(altitude), half, tall, time * 1.1 + x);
    }
  };

  // --- A terra queimada ---------------------------------------------------------------------------------
  // De cima para baixo: cinza clara, crosta de carvão com brasas, terra avermelhada pelo calor e o fundo escuro
  const RELICS = { // coisas da fazenda perdidas na terra
    skull: {
      axis: 9,
      rows: [
        'lm...............lm', 'dlm.............lmd', '.dllm.mmllllm.mlld.', '..ddllllllllllldd..', '.....dmllllllm.....',
        '.....#dlllll#m.....', '.....ddlllllmm.....', '......dmllmd.......', '......dd#l#d.......', '.......dmld........',
      ],
    },
    shoe: { axis: 4, rows: ['.mll.....', 'dm.lm....', 'd...l....', 'd...m....', 'dd..m....', '.d.dm....'] },
    pot: {
      axis: 7,
      rows: [
        '....mmll......', '...dmmmll.....', '..mmmmmmlll...', '.mdmmdmmdmll..', '.dmddmddmdml..', 'mmmmmmmmmmmll.', 'dmmmmmmmmmml..',
        '.dmmmmmmmm....', '..ddmmmm......',
      ],
    },
    wheel: {
      axis: 10,
      rows: [
        '......mmmmmll.......', '....mm...d..lll.....', '...m.....d.....l....', '..m..d...d...d..l...', '.m....d..d..d....l..',
        '.m......dld......l..', 'mddddddddlldddddddl.', '.m......ddd......l..', '.m....d..d..d....m..', '..m..d...d...d..m...',
        '...m.....d.....m....',
      ],
    },
  };
  const paintBurntSoil = (brush) => {
    const { width, height } = brush, shallow = waves(width, [3, 5, 0.1], [8, 2.6, 0.4], [21, 1.2]);
    const deep = waves(width, [2, 9, 0.6], [7, 4, 0.2], [17, 2]);
    paintStrata(brush, shallow, deep);
    paintClods(brush);
    paintStones(brush, deep);
    for (let x = 24; x < width; x += 38 + brush.randomInt(70)) {
      paintRoot(brush, { x, depth: 9, length: 26 + brush.randomInt(60), width: 2 + brush.randomInt(3), lean: brush.jitter(1) });
    }
    for (let x = 60; x < width - 40; x += 150 + brush.randomInt(170)) { // raiz que arde por dentro da terra
      let column = x, drift = brush.jitter(1);
      for (let k = 0, long = 16 + brush.randomInt(30); k < long; k++) {
        drift = clamp(drift + brush.jitter(0.5), -1, 1); column += drift;
        const y = GROUND_LINE + 11 + k, hot = 1 - k / long;
        for (const side of [-1, 1]) brush.put(column + side, y, hot > 0.45 ? COLOR.fireDark : COLOR.soilDeep);
        brush.put(column, y, hot > 0.6 ? COLOR.fireLight : hot > 0.25 ? COLOR.fire : COLOR.fireDark);
      }
    }
    const bone = { l: COLOR.rockLight, m: COLOR.rock, d: COLOR.rockDark, '#': COLOR.burrow };
    const clay = { l: COLOR.soilLight, m: COLOR.soil, d: COLOR.soilDeep }, iron = { l: COLOR.rock, m: COLOR.rockDark, d: COLOR.soilDeep };
    [
      ['skull', 170, 62, bone], ['shoe', 410, 34, iron], ['pot', 640, 78, clay],
      ['wheel', 905, 96, { l: COLOR.soilLight, m: COLOR.soil, d: COLOR.soilDeep }], ['shoe', 1130, 52, iron],
    ]
      .forEach(([name, x, y, colors]) => brush.stamp(RELICS[name], x, GROUND_LINE + y, colors));
    const crust = waves(width, [31, 1.1], [67, 0.9, 0.3], [13, 0.8, 0.7]);
    for (let x = 0; x < width; x++) {
      const ash = 2 + (crust[x] > 0.4 ? 1 : 0), coal = 7 + Math.round(crust[x] * 1.6 + brush.random() * 2.4);
      for (let k = 0; k < coal + 3; k++) {
        const rim = k < ash ? (
          k === 0 ? COLOR.grassLight : brush.chance(0.75) ? COLOR.charLight : COLOR.grass
        ) : k < ash + 2 ? COLOR.char : k < coal ? COLOR.charDark : brush.chance(0.5) ? COLOR.charDark : 0;
        if (rim) brush.put(x, GROUND_LINE + k, rim);
      }
      // brasa viva
      if (brush.chance(0.05)) for (let i = 0; i < 3; i++) {
        brush.put(x + i, GROUND_LINE + ash + 1 + brush.randomInt(3), i === 1 ? COLOR.fireLight : COLOR.fire);
      }
      // talo de capim
      if (brush.chance(0.2)) for (let k = 1, tall = 1 + brush.randomInt(4); k <= tall; k++) {
        brush.put(x, GROUND_LINE - k, k === tall && brush.chance(0.12) ? COLOR.ember : k > 2 ? COLOR.grass : COLOR.char);
      }
    }
    for (let x = 0; x < width; x++) brush.put(x, height - 1, COLOR.burrow); // abaixo do desenho a última linha se repete: sem riscos
  };
  // Tábuas pregadas umas sobre as outras: carro de boi, caixotes
  const paintPlanks = (brush) => {
    for (let y = GROUND_LINE; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      const depth = y - GROUND_LINE, row = Math.floor(depth / 11), inRow = depth % 11, along = wrap(x + row * 29, 64);
      const nail = inRow === 5 && (along === 4 || along === 59);
      brush.put(
        x, y,
        depth === 0 ? COLOR.rockLight : nail ? COLOR.rock : inRow === 10 || along === 0 ? COLOR.burrow : inRow === 0 ? COLOR.logLight
          : grain(x >> 3, y) > 0.76 || inRow === 9 ? COLOR.logDark : COLOR.log,
      );
    }
  };
  const paintAdobe = (brush) => { // tijolo de barro cru
    for (let y = GROUND_LINE; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      const depth = y - GROUND_LINE, row = Math.floor(depth / 8), joint = depth % 8 === 7 || wrap(x + row * 9, 18) === 0;
      brush.put(
        x, y, depth === 0 ? CLAY[0] : joint ? CLAY[2] : grain(Math.floor((x + row * 9) / 18), row) > 0.6 ? COLOR.soilLight : CLAY[1],
      );
    }
  };
  const paintEarthWall = (brush) => { // o fundo dos túneis: terra escura, pedras e raízes finas
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      const vein = Math.sin((x * 2 * Math.PI) / 128 + Math.sin((y * 2 * Math.PI) / 64) * 1.4) + Math.sin((y * 2 * Math.PI * 3) / 256 + 1);
      brush.put(x, y, ramp(x, y, 1 + vein * 0.42, [COLOR.burrow, COLOR.soilDeep, COLOR.soilDeep, COLOR.soilDark], 0.8));
    }
    for (let i = 0; i < 46; i++) {
      const x = brush.randomInt(256), y = brush.randomInt(256), size = 2 + brush.randomInt(4);
      for (const shift of [-256, 0, 256]) paintLump(brush, x, y + shift, size, size * 0.66, [COLOR.soil, COLOR.soilDark, COLOR.burrow]);
    }
  };

  // --- O ar -----------------------------------------------------------------------------------------------------
  // O calor: as linhas do fundo escorregam um ponto para lá e para cá, em ondas que sobem do chão. Com o fogo perto, tremem mais
  const shimmer = (frame, { view, time, world: { hero, fire } }) => {
    const { width, pixels } = frame, near = fire ? clamp(1 - (hero.x - fire.x - 180) / 420, 0, 1) : 0;
    const top = Math.max(0, view.groundY - 156), bottom = Math.min(frame.height, view.groundY + 44);
    for (let row = top; row < bottom; row++) {
      const reach = (0.62 + near * 1.5) * Math.min(1, (row - top) / 60 + 0.7);
      const shift = round((sin(row * 0.37 + time * 6.5) * 0.7 + sin(row * 0.11 + time * 2.9) * 0.5) * reach), start = row * width;
      if (shift > 0) pixels.copyWithin(start + shift, start, start + width - shift);
      else if (shift < 0) pixels.copyWithin(start, start - shift, start + width);
    }
  };
  // Fumaça rasteira que passa atrás do terreno
  const driftSmoke = (frame, { lens, time }) => {
    for (let n = 0; n < 7; n++) {
      const sprite = SPRITES[`queimadaFumaca${(n % 3) + 1}`];
      const x = wrap(n * 191 + time * (15 + n * 3) - lens.left * 0.7, frame.width + 260) - 260;
      frame.blit(sprite, x, lens.base * 0.3 + frame.height * (0.32 + 0.07 * (n % 4)) + Math.sin(time * 0.5 + n) * 3);
    }
  };
  // Bandos de garças que fogem por cima de tudo, no rumo do tatu: um a cada "FLOCK.every" segundos, cada um na sua altura. São
  // claras para se destacar da fumaça
  const FLOCK = { every: 7, birds: 9, span: 132 };
  const HERON = [ // asas em pé, abertas e para baixo
    ['....l', '....ml', '.....mll', '.....mmll', 'kkkmllllllllo', '....dmmm'], ['', '', '', '..mllllllm', 'kkkmllllllllo', '....dmmm'],
    ['', '', '', '', 'kkkmllllllllo', '....dmmm', '...dmm', '...dm'],
  ];
  const HERON_TONES = { l: COLOR.grassLight, m: COLOR.rockLight, d: COLOR.rock, k: COLOR.treeDark, o: COLOR.fireLight };
  const drawFlocks = (frame, { view, time, world: { camera } }) => {
    const pace = time / FLOCK.every + 0.6, turn = Math.floor(pace), along = wrap(pace, 1);
    const altitude = 140 + grain(turn, 5) * 50, front = lerp(-20, frame.width + FLOCK.span + 40, along * 1.2);
    for (let n = 0; n < FLOCK.birds; n++) {
      const back = (n / FLOCK.birds) * FLOCK.span, side = n % 2 ? 1 : -1; // voam em cunha, um pouco desalinhadas
      const left = Math.round(front - back + (grain(n, turn) - 0.5) * 16 + Math.sin(time * 1.3 + n) * 3);
      const up = altitude + side * back * 0.2 + along * 22 + Math.sin(time * 2.6 + n * 1.9) * 3;
      const top = Math.round(view.groundY + camera.y * 0.1 - up);
      HERON[[0, 1, 2, 1][Math.floor(time * 9 + n * 1.7) % 4]].forEach((line, y) => {
        for (let x = 0; x < line.length; x++) if (line[x] !== '.') frame.set(left + x, top + y, HERON_TONES[line[x]]);
      });
    }
  };
  // Brasas que sobem e cinza que cai, mais depressa que o chão: estão entre o tatu e quem joga
  const FLAKES = Array.from(
    { length: 58 },
    (_, n) => ({
      isEmber: n % 5 < 2, x: (n * 0.6180339) % 1, y: (n * 0.7548776) % 1, pace: 0.6 + ((n * 0.3247) % 1) * 0.9, size: n % 7 === 0 ? 2 : 1,
    }),
  );
  // Folha que cai girando com a beirada em brasa: cada linha é uma volta dela, vista de frente, de lado e de quina
  const LEAF = [['.dd#', 'ddo#', 'do#.', 'o...'], ['.dddo', 'o##..'], ['o', 'd', 'd', '#'], ['#...', 'do#.', 'ddo#', '.dd#']];
  const LEAF_TONES = { d: COLOR.char, '#': COLOR.fire, o: COLOR.fireLight };
  const blowLeaves = (frame, { lens, time }) => {
    const wide = frame.width + 60, high = frame.height + 40;
    for (let n = 0; n < 6; n++) {
      const pace = 0.8 + grain(n, 3) * 0.7, sway = Math.sin(time * 1.6 * pace + n * 2);
      const left = Math.round(wrap(n * 0.377 * wide + time * 30 * pace - lens.left * 1.15 + sway * 20, wide) - 30);
      const top = Math.round(wrap(n * 0.618 * high + time * 34 * pace + lens.base * 0.9 - Math.abs(sway) * 7, high) - 20);
      LEAF[Math.floor(time * 5 * pace + n) % LEAF.length].forEach((line, y) => {
        for (let x = 0; x < line.length; x++) if (line[x] !== '.') frame.set(left + x, top + y, LEAF_TONES[line[x]]);
      });
    }
  };
  const blowFlakes = (frame, { lens, time }) => {
    const wide = frame.width + 40, high = frame.height + 30;
    FLAKES.forEach(({ isEmber, x, y, pace, size }, n) => {
      const column = Math.round(
        wrap(
          x * wide + time * (isEmber ? 46 : 16) * pace - lens.left * (1.06 + pace * 0.16) + Math.sin(time * 1.7 * pace + n) * 11, wide,
        ) - 20
      );
      const row = Math.round(wrap(y * high + time * (isEmber ? -38 : 24) * pace + lens.base * 0.9, high) - 15);
      if (isEmber && Math.sin(time * 6 * pace + n * 2) < -0.6) return; // a brasa pisca
      frame.rect(column, row, size, size, isEmber ? (n % 3 ? COLOR.fire : COLOR.fireLight) : n % 2 ? COLOR.rock : COLOR.charLight);
    });
  };

  return { // sem trava: a quinta parte ainda acrescenta coisas
    id: 'queimada', tones: TONES, stars: false, lights: false, clouds: false, fireflies: false, shadow: 'burrow',
    layers: [
      { name: 'sol', parallax: 0.012, climb: 0.02, width: 1280, height: 226, top: 248, liftShare: 0.9, seed: 31, paint: paintBloodSun },
      { name: 'teto', parallax: 0.045, width: 1200, height: 340, top: 670, liftShare: 0.8, seed: 77, paint: paintPlumes },
      {
        name: 'torres', parallax: 0.045, width: 1200, height: 292, top: 330, liftShare: 0.8, seed: 77, paint: paintPlumes,
        animate: riseSmoke,
      },
      {
        name: 'morros', parallax: 0.1, width: RIDGE_WIDTH, height: 128, top: 138, liftShare: 0.6, seed: 404, paint: paintBurningHills,
        animate: burnHills, below: 'mist',
      },
      {
        name: 'mata', parallax: 0.24, width: WOOD_WIDTH, height: 176, top: 186, liftShare: 0.4, seed: 902, paint: paintWoods,
        animate: burnWoods, below: 'mist',
      },
      {
        name: 'pasto', parallax: 0.5, width: PASTURE_WIDTH, height: 244, top: 132, liftShare: 0, seed: 1207, paint: paintPasture,
        animate: burnPasture, below: 'burrow',
      },
    ],
    soil: { width: 1280, height: 292, seed: 99, paint: paintBurntSoil },
    stone: {
      width: 512, height: 340, seed: 52,
      paint: (brush) => paintRockFace(
        brush, [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.burrow],
        { bed: 15, cap: [COLOR.grassLight, COLOR.charLight, COLOR.char] },
      ),
    },
    wood: { width: 256, height: 120, seed: 3, paint: paintPlanks }, sand: { width: 180, height: 90, seed: 4, paint: paintAdobe },
    wall: { width: 256, height: 256, seed: 7, paint: paintEarthWall },
    behind: (frame, stage) => { drawFlocks(frame, stage); shimmer(frame, stage); driftSmoke(frame, stage); },
    air: (frame, stage) => { blowFlakes(frame, stage); blowLeaves(frame, stage); },
    // as ferramentas acima servem também às outras partes do bioma, nos arquivos seguintes. A quinta traz o que falta aqui: "trims",
    // "ledges", "skins", "obstacles" e "shelter"
    kit: {
      PASTURE_CREST, puffOf, flicker, drawFarFlame, drawWisp, drawSteam, board, beam, scorch, soot,
      WOOD, OLD, CLAY, TILES, STONE, DIM, STRAW,
    },
    edges: {
      floor: [COLOR.charLight, COLOR.soilLight, COLOR.soil], roof: [COLOR.burrow, COLOR.soilDeep], side: [COLOR.soilLight, COLOR.soil],
    },
    edgesOf: {
      madeira: { floor: [COLOR.rockLight, COLOR.logLight], roof: [COLOR.burrow, COLOR.logDark], side: [COLOR.logLight, COLOR.log] },
      areia: { floor: [CLAY[0], CLAY[1]], roof: [COLOR.charDark, CLAY[2]], side: [CLAY[0], CLAY[1]] },
    },
  };
})();
