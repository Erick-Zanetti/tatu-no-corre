/* =====================================================================================================
   BIOMA DO VULCÃO, primeira parte: as cores e as camadas de fundo
   A mesma pintura conta a fuga inteira, só trocando a paleta: de noite, rios de lava, cinza e céu baixo de fumaça; na
   chegada, com a manhã de chuva, os rios viram riachos, a cinza vira musgo e a fumaça, nuvem carregada.
   ===================================================================================================== */

const FUNDO_VULCAO = (() => {
  // [dia, entardecer, noite, amanhecer]. A fase corre da noite para o amanhecer; de dia e à tarde valem as vizinhas
  const from = (night, dawn, day = dawn, dusk = night) => [day, dusk, night, dawn];

  const tones = {
    // céu: noite vinho, e uma manhã clara por trás da chuva
    sky0: from('#07060f', '#5d7686'), sky1: from('#0f0a1c', '#728b97'), sky2: from('#1c1029', '#8ca3a7'),
    sky3: from('#301835', '#a9bab4'), sky4: from('#4f213b', '#c8d2bd'), sky5: from('#7a3236', '#e6ebc2'),
    starDim: from('#5b4a78', '#8ca3a7'), star: from('#f0e6ff', '#c8d2bd'),
    // teto de fumaça, com a barriga acesa pela lava; de manhã, nuvem de chuva
    cloudDark: from('#150d1f', '#6d818d'), cloud: from('#241630', '#8296a0'), mist: from('#46203a', '#a3b4b8'),
    haze: from('#8b352f', '#c9d5cf'),
    cloudLight: from('#6d4a5e', '#e4ebe2'),
    // o cone ao longe, as cristas, as colunas de basalto e a beira do caminho
    farLight: from('#4d2a4a', '#a7bab4'), far: from('#321b38', '#8aa09f'), farDark: from('#22122a', '#728b8e'),
    hillLight: from('#4a2439', '#93b283'), hill: from('#2d182d', '#6d9476'), hillDark: from('#1c0f20', '#527a68'),
    treeLight: from('#46405f', '#7f9d7c'), tree: from('#262138', '#587a69'), treeDark: from('#161325', '#3e5f59'),
    fieldLight: from('#5a3a48', '#a3c762'), field: from('#2c1c29', '#5f8f4c'), fieldDark: from('#170f18', '#3d6643'),
    // o que corre pelas encostas: lava de noite, água de manhã
    extra7: from('#ffd257', '#f0fbf0'), extra8: from('#ff7a1e', '#a5d6d3'), extra9: from('#a3262a', '#6ba3a8'),
    waterfall: from('#ffe58a', '#f4fbf4'), spark: from('#ff9a3c', '#5f8f4c'),
    // a cinza que cobre o chão e que a chuva transforma em musgo; embaixo dela, a escória vermelha
    grassLight: from('#a392a0', '#bfe060'), grass: from('#6d5b6b', '#6fae45'), grassDark: from('#43333f', '#3f7a44'),
    soilLight: from('#7d4644', '#916154'), soil: from('#4f2d37', '#684444'), soilDark: from('#35202c', '#4b3138'),
    soilDeep: from('#231521', '#33232c'), burrow: from('#140c16', '#1f1620'),
    // basalto, azulado; e a parede do fundo das galerias, da cor do vinho
    rockLight: from('#8497bd', '#adc0c6'), rock: from('#3e4664', '#61707d'), rockDark: from('#252a42', '#3c4753'),
    extra10: from('#4b2a38', '#574048'), extra11: from('#33202d', '#412f38'), extra12: from('#211420', '#2c2029'),
    // obsidiana: brilho, corpo e fundo
    extra1: from('#a9a4e2', '#c4cbe8'), extra2: from('#3f3868', '#4c4a70'), extra3: from('#1d1933', '#26233c'),
    // fogo azul do boitatá, enxofre e pedra-pomes
    extra4: '#d2faff', extra5: '#5cc8f6', extra6: '#2f6fd6', extra13: from('#e6cf4e', '#efe27a'), extra14: from('#9c7a2a', '#b89c44'),
    extra15: from('#cfc2b4', '#ece6d2'), extra16: from('#8d8088', '#b4aca2'),
    // madeira queimada, e o verde que volta
    logLight: from('#77606a', '#94806e'), log: from('#3c2c36', '#5c4a42'), logDark: from('#1f151f', '#33282a'),
    glow: from('#ff8a2a', '#684444'), glowCore: from('#ffd257', '#916154'), // brasa dentro do chão: de manhã some na terra
    leafLight: from('#7c7764', '#c3e868'), leaf: from('#4b4a40', '#58ad54'), leafDark: from('#2b2a2c', '#2b6a4c'),
    bloom: from('#a3525e', '#ff7f9e'), bloomCore: from('#d9a25a', '#ffe08a'),
    // água da chuva
    poolShine: from('#c8b8d8', '#f4fff0'), poolLight: from('#8a7aa8', '#b8e4dc'), poolMid: from('#55486e', '#7cc0bf'),
    poolDark: from('#352c4c', '#4c9292'),
    // cinza no ar e nuvem ardente
    smokeLight: from('#8d7684', '#b9b2ae'), smoke: from('#4a3646', '#857c80'), smokeDark: from('#1f1522', '#565058'),
    smokeGlow: from('#b8462a', '#b57250'),
    charLight: from('#6a5560', '#7a6a6c'), char: from('#2f2230', '#43363c'), charDark: from('#150d17', '#231a20'),
  };

  // --- Teto de fumaça -----------------------------------------------------------------------------------
  // Rolos de fumaça: cada um é escuro em cima e aceso por baixo, do lado de onde vem a luz da lava
  const puff = (brush, x, y, radiusX, radiusY, shades, lift = 0) => brush.oval(x, y, radiusX, radiusY, (distance, across, down) => {
    const lit = down * 1.15 - across * 0.25 + (grain(Math.round(x + across * radiusX) >> 2, Math.round(y + down * radiusY) >> 1) - 0.5)
      * 0.35 + lift;
    return distance > 0.94 && down < 0 ? shades[0] : lit > 0.92 ? shades[3] : lit > 0.5 ? shades[2] : lit > -0.25 ? shades[1] : shades[0];
  });

  const paintCeiling = (brush) => {
    const shades = [COLOR.cloudDark, COLOR.cloud, COLOR.mist, COLOR.haze], { width } = brush;
    const belly = waves(width, [2, 9, 0.2], [5, 6, 0.6], [11, 3]);
    for (let x = 0; x < width; x += 17) brush.oval(x + brush.jitter(8), 20 + brush.jitter(10), 24, 14, COLOR.cloudDark);
    for (let x = 0; x < width; x++) for (let y = 24; y < 62 + belly[x]; y++) brush.put(x, y, COLOR.cloudDark);
    for (const [step, depth, size, lift] of [[23, 44, 21, -0.5], [19, 62, 17, -0.2], [15, 76, 13, 0]]) {
      for (let x = brush.randomInt(step); x < width; x += step * (0.6 + brush.random() * 0.8)) {
        const y = depth + belly[Math.floor(x) % width] + brush.jitter(9), radius = size * (0.7 + brush.random() * 0.6);
        puff(brush, x, y, radius * 1.5, radius * 0.72, shades, lift);
      }
    }
    for (let x = 0; x < width; x += 26 + brush.randomInt(70)) { // fiapos soltos embaixo
      const y = 92 + belly[x] + brush.jitter(8), length = 14 + brush.randomInt(34);
      for (let i = 0; i < length; i++) if (brush.chance(0.86))
        brush.put(x + i, y + Math.sin(i * 0.3) * 1.2, i < length / 3 ? COLOR.haze : COLOR.mist);
    }
    for (let n = 0; n < 17; n++) { // faixas finas, até perto do horizonte
      const x = brush.randomInt(width), y = 112 + brush.randomInt(60), length = 60 + brush.randomInt(130), thick = 1 + brush.random() * 2.2;
      for (let i = 0; i < length; i++) {
        const half = thick * Math.sin((Math.PI * i) / length) ** 0.7 + brush.jitter(0.5);
        for (let k = 0; k < half; k++) brush.put(x + i, y + k + Math.sin(i * 0.05 + n) * 1.6, k + 1 > half && i & 1 ? 0 : COLOR.mist);
      }
    }
  };

  // Por cima do teto, as torres de fumaça que o vulcão empurra para o alto: só o celular em pé as vê inteiras, com as estrelas nos vãos.
  // Cada uma é [x, largura, altura]. Alargam no pé, onde o clarão as acende, e se abrem em bigorna no alto
  const TOWERS = [[110, 210, 196], [330, 140, 104], [570, 250, 262]];
  const paintTowers = (brush) => {
    const shades = [COLOR.cloudDark, COLOR.cloud, COLOR.mist, COLOR.haze], { width, height } = brush;
    for (const [middle, wide, tall] of TOWERS) for (let up = tall; up > -20; up -= 14) { // os de baixo ficam na frente
      const part = Math.max(0, up) / tall, waist = 0.62 + (part - 0.55) ** 2 * 1.5, half = (wide / 2) * waist * (part > 0.93 ? 0.7 : 1);
      for (let n = 0, last = Math.max(2, Math.round(half / 15)); n <= last; n++) {
        const x = middle + ((n / last) * 2 - 1) * half + brush.jitter(10) + Math.sin(up * 0.03 + middle) * 12;
        const radius = 12 + brush.randomInt(11);
        for (const shift of [-width, 0, width]) if (Math.abs(x + shift - width / 2) < width / 2 + 60)
          puff(brush, x + shift, height - 34 - up + brush.jitter(7), radius * 1.3, radius * 0.84, shades, 0.12 - part * 0.42);
      }
    }
    for (let x = 0; x < width; x++) for (let y = height - 26; y < height; y++) brush.put(x, y, COLOR.cloudDark); // o que encosta no teto
  };

  // --- O cone ao longe --------------------------------------------------------------------------------------
  // É o vulcão que se vai atravessar: está à frente na largada, some quando se está no alto dele e, na descida, fica para trás
  const CONE = deepFreeze({ x: 620, tall: 136, reach: 262, mouth: 17, focus: 24, climb: 0.26 });
  const coneAt = (across) => {
    const far = Math.abs(across) - CONE.mouth;
    if (far <= 0) return CONE.tall - 6 - Math.round(2 * Math.cos(across * 0.35));
    return far >= CONE.reach ? 0 : CONE.tall * (1 - far / CONE.reach) ** 1.72 + Math.sin(across * 0.19) * 1.4;
  };

  // Rios que descem do cone. "ray" é o rumo, e eles se abrem conforme descem; "forks" são os que saem deles: [altura, desvio]
  const RIVERS = deepFreeze([
    { ray: -0.62, from: 129, to: 8, width: 3, sway: 2.2 }, { ray: 0.16, from: 131, to: 34, width: 4, sway: 3 },
    { ray: 0.78, from: 128, to: 4, width: 3, sway: 2.4 },
    { ray: -0.2, from: 96, to: 26, width: 2, sway: 2 }, { ray: 0.44, from: 82, to: 10, width: 2, sway: 2.6 },
    { ray: -1.15, from: 70, to: 6, width: 2, sway: 2 },
  ]);
  const courseOf = ({ ray, from: high, to: low, width, sway }) => Array.from({ length: high - low }, (_, i) => {
    const altitude = high - i, spread = CONE.tall + CONE.focus - altitude;
    return { x: CONE.x + ray * spread + Math.sin(altitude * 0.16 + ray * 9) * sway, altitude: Math.min(altitude, coneAt(ray * spread) - 1),
      width: Math.max(1, Math.round(width * (1 - i / (high - low)) + 0.6)) };
  });
  const COURSES = deepFreeze(RIVERS.map(courseOf));

  const paintRiver = (brush, course) => {
    for (const [border, color] of [[2, COLOR.extra9], [1, COLOR.extra8], [0, COLOR.extra7]]) {
      for (const { x, altitude, width } of course) {
        const half = width / 2 + border - (border ? 0.5 : 0.8);
        for (let i = -Math.floor(half); i <= half; i++) brush.put(x + i, brush.rowAt(altitude), color);
      }
    }
  };

  // Serra baixa dos dois lados do cone, com a luz fria da direita, e o mar de fumaça que ela atravessa
  const paintRange = (brush, ridge) => {
    for (let x = 0; x < brush.width; x++) {
      const slope = ridge[(x + 4) % brush.width] - ridge[wrap(x - 4, brush.width)];
      for (let altitude = Math.round(ridge[x]); altitude > -70; altitude--) {
        const depth = ridge[x] - altitude, fog = (26 - altitude) / 26 + Math.sin(x * 0.03 + altitude * 0.2) * 0.12;
        const face = slope < -1.4 && depth < 14 + grain(x >> 2, altitude >> 2) * 9 ? COLOR.farLight : depth < 1 ? COLOR.farLight
          : slope > 1.5 ? COLOR.farDark : COLOR.far;
        brush.put(x, brush.rowAt(altitude),
          fog > 0.35 ? ramp(x, altitude + 90, (fog - 0.35) * 2.4, [face, COLOR.far, COLOR.hill, COLOR.hillDark], 0.7) : face);
      }
    }
  };

  const paintCone = (brush) => {
    const { width, rowAt } = brush, ridge = waves(width, [3, 9, 0.1], [7, 7, 0.55], [17, 4, 0.3], [41, 1.6]).map((y) => 27 + y);
    paintRange(brush, ridge);
    for (let across = -CONE.reach - CONE.mouth; across <= CONE.reach + CONE.mouth; across++) {
      const tall = coneAt(across);
      for (let altitude = Math.round(tall); altitude > -6; altitude--) {
        const ray = across / (CONE.tall + CONE.focus - altitude), depth = tall - altitude;
        const fold = Math.sin(ray * 21 + 0.8) + 0.65 * Math.sin(ray * 47 + 2) + 0.4 * Math.sin(ray * 93) + (across > 0 ? 0.45 : -0.35)
          + (grain((CONE.x + across) >> 1, altitude >> 2) - 0.5) * 0.7;
        const face = depth < 1.2 ? (across > -CONE.mouth ? COLOR.farLight : COLOR.far) : fold > 1.05 ? COLOR.farLight
          : fold > -0.7 ? COLOR.far : COLOR.farDark;
        if (altitude > ridge[CONE.x + across] - 14 || altitude > 18) brush.put(CONE.x + across, rowAt(altitude), face);
      }
    }
    COURSES.forEach((course) => paintRiver(brush, course));
    // a boca, acesa
    for (let i = -CONE.mouth + 2; i < CONE.mouth - 1; i++) for (let k = 0; k < 3; k++)
      brush.put(CONE.x + i, rowAt(coneAt(i) + 1 - k), k ? COLOR.extra8 : COLOR.extra7);
  };

  // O que se mexe nele: a lava que desce, o clarão da boca e um penacho que o vento leva
  const stirCone = (frame, { rowAt, scroll, phase, time }) => {
    const night = nightness(phase), at = (x) => wrap(Math.round(x) - scroll, 1400);
    COURSES.forEach((course, n) => course.forEach(({ x, altitude, width }, i) => {
      if (wrap(i - Math.floor(time * (9 + n * 2)) + n * 5, 23) > 4) return;
      const column = at(x), row = Math.round(rowAt(altitude));
      frame.set(column, row, COLOR.waterfall); if (width > 1) frame.set(column + 1, row, COLOR.waterfall);
    }));
    const column = at(CONE.x), row = Math.round(rowAt(CONE.tall));
    if (night > 0.2) for (let j = 0; j < 26; j++) for (let i = -34; i <= 34; i++) { // clarão em cima da boca
      const far = (i * i) / 1156 + (j * j) / 676, heat = (1 - far) * (0.62 + 0.14 * SWING[Math.floor(time * 6) & 15]) * 16;
      if (heat > BAYER[((row - j) & 3) * 4 + ((column + i) & 3)]) frame.set(column + i, row - j + 3, heat > 11 ? COLOR.haze : COLOR.mist);
    }
    for (let n = 0; n < 15; n++) { // penacho
      const age = wrap(time * 0.055 + n / 15, 1), radius = 3 + age * 15,
        x = column - age * age * 120 + SWING[(n * 3 + Math.floor(time * 2)) & 15] * 2, y = row - 2 - age * 74 + age * age * 26;
      softDisc(frame, Math.round(x), Math.round(y), radius, age < 0.12 && night > 0.3 ? COLOR.smokeGlow : n % 3 ? COLOR.cloud : COLOR.mist,
        1 - age * age);
    }
  };
  const SWING = Float32Array.from({ length: 16 }, (_, i) => Math.sin((i / 16) * Math.PI * 2));

  // Disco pontilhado: "body" de 0 a 1 diz quanto dele fica opaco
  const softDisc = (frame, x, y, radius, color, body) => {
    const limit = body * 16, square = radius * radius;
    for (let j = -Math.floor(radius); j <= radius; j++) for (let i = -Math.floor(radius); i <= radius; i++) {
      const far = i * i + j * j;
      if (far <= square && (far < square * 0.55 ? limit * 1.35 : limit) > BAYER[((y + j) & 3) * 4 + ((x + i) & 3)])
        frame.set(x + i, y + j, color);
    }
  };

  // --- Cristas: montes de escória com cones pequenos e filetes -----------------------------------------------
  const paintRidges = (brush) => {
    const { width, rowAt } = brush, streams = [];
    const ridge = waves(width, [2, 13, 0.4], [5, 10, 0.15], [11, 6, 0.7], [23, 2.6, 0.2], [61, 1.1]).map((y) => 46 + y);
    for (const [x, tall, reach] of [[210, 34, 70], [640, 26, 56], [985, 38, 78]]) { // cones parasitas
      for (let i = -reach; i <= reach; i++) {
        const at = wrap(x + i, width), high = Math.abs(i) < 7 ? tall - 4 : tall * (1 - Math.abs(i) / reach) ** 1.3;
        ridge[at] = Math.max(ridge[at], 50 + high);
      }
      streams.push([x + 3, 50 + tall - 5, 1]);
    }
    for (let x = 0; x < width; x++) {
      const slope = ridge[(x + 3) % width] - ridge[wrap(x - 3, width)];
      for (let altitude = Math.round(ridge[x]); altitude > -90; altitude--) {
        const depth = ridge[x] - altitude,
          lean = slope * 0.5 + Math.sin(x * 0.12 + depth * 0.16) * 0.8 + (grain(x >> 1, altitude >> 1) - 0.5) * 1.4;
        const light = depth < 1.5 ? (slope < 1 ? COLOR.hillLight : COLOR.hill) : lean < -1.5 && depth < 34 ? COLOR.hillLight
          : lean > 1.2 ? COLOR.hillDark : COLOR.hill;
        brush.put(x, rowAt(altitude),
          depth > 40 ? ramp(x, altitude + 100, (depth - 40) / 22, [light, COLOR.hillDark, COLOR.hillDark], 0.8) : light);
      }
    }
    for (let i = 0; i < 6; i++) { const x = 60 + i * 190 + brush.randomInt(80); streams.push([x, ridge[x % width] - 3, 0]); }
    for (const [start, high, isWide] of streams) for (let altitude = high, x = start; altitude > 0; altitude--) {
      if (brush.chance(0.35)) x += brush.chance(0.5) ? 1 : -1;
      brush.put(x - 1, rowAt(altitude), COLOR.extra9);
      brush.put(x, rowAt(altitude), COLOR.extra8);
      brush.put(x + 1, rowAt(altitude), isWide ? COLOR.extra7 : COLOR.extra9);
    }
  };

  // --- Tubos de órgão: paredões de colunas de basalto, com a base em pedra solta ------------------------------------
  const paintPipes = (brush) => {
    const { width, rowAt } = brush, floor = waves(width, [3, 7, 0.2], [8, 4, 0.5], [19, 2]).map((y) => 20 + y);
    for (const [start, wide, tall] of [[20, 210, 76], [330, 120, 48], [520, 250, 96], [830, 90, 40], [960, 190, 70]]) {
      for (let x = start; x < start + wide;) {
        const thick = 5 + brush.randomInt(5), place = (x - start) / wide,
          high = floor[x % width] + tall * Math.sin(Math.PI * clamp(place * 0.9 + 0.08, 0, 1)) ** 0.6 * (0.7 + brush.random() * 0.36);
        const joints = Array.from({ length: 6 }, () => high - 8 - brush.randomInt(80));
        for (let i = 0; i < thick; i++) for (let altitude = Math.round(high); altitude > -100; altitude--) {
          const depth = high - altitude, isJoint = joints.includes(altitude);
          brush.put(x + i, rowAt(altitude),
            depth < 2 ? COLOR.treeLight : i === thick - 1 ? COLOR.treeDark : isJoint ? COLOR.treeDark : i === thick - 2 && depth < 60
            && !brush.chance(0.12) ? COLOR.treeLight : COLOR.tree);
        }
        x += thick;
      }
    }
    for (let x = 0; x < width; x++) for (let altitude = Math.round(floor[x]); altitude > -100; altitude--)
      brush.put(x, rowAt(altitude), floor[x] - altitude < 1 ? COLOR.treeLight : COLOR.treeDark);
    for (let i = 0; i < width / 3; i++) { // pedra solta no pé
      const x = brush.randomInt(width), depth = brush.random() ** 1.6 * 26, size = 1 + brush.randomInt(4);
      paintLump(brush, x, rowAt(floor[x] - depth), size + 1, size, [COLOR.treeLight, COLOR.tree, COLOR.treeDark]);
    }
    for (let x = 14; x < width; x += 34 + brush.randomInt(60))
      paintSnag(brush, x, rowAt(floor[x % width] - 1), 14 + brush.randomInt(16), [COLOR.treeLight, COLOR.treeDark, COLOR.leafDark]);
  };

  // Árvore queimada, só tronco e galhos. O tufo de folha na ponta é da cor da cinza, e de manhã rebrota
  const paintSnag = (brush, x, foot, tall, [light, dark, leaf]) => {
    const lean = brush.jitter(0.5), tip = x + lean * tall * 0.4;
    brush.limb([[x, foot], [x + lean * tall * 0.15, foot - tall * 0.5], [tip, foot - tall]], Math.max(1, tall / 11), 1, light, dark);
    for (let k = 0; k < 2 + tall / 14; k++) {
      const up = 0.4 + brush.random() * 0.5, side = brush.chance(0.5) ? 1 : -1, reach = tall * (0.18 + brush.random() * 0.2),
        startX = x + lean * tall * 0.4 * up;
      brush.limb([[startX, foot - tall * up], [startX + side * reach, foot - tall * up - reach * 0.7]], Math.max(1, tall / 22), 1, dark,
        dark);
      brush.disc(startX + side * reach, foot - tall * up - reach * 0.7 - 1, tall > 30 ? 2 : 1, leaf);
    }
    brush.disc(tip, foot - tall, tall > 30 ? 2 : 1, leaf);
  };

  // --- A beira do caminho: pedras, troncos queimados e tufos ------------------------------------------------------------
  // A encosta desce em degraus, um atrás do outro, para não virar um pano liso quando o chão da frente some ladeira abaixo
  const paintVerge = (brush) => {
    const { width, rowAt } = brush, shades = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark];
    const steps = [[0, 1], [-34, 3], [-72, 2], [-112, 5],
      [-150, 4]].map(([drop, turn]) => waves(width, [4, 6, 0.35 * turn], [9, 4, 0.1 + turn * 0.3],
        [21, 1.6, turn * 0.2]).map((y) => 16 + drop + y));
    const floor = steps[0];
    for (let x = 40; x < width; x += 120 + brush.randomInt(110))
      paintSnag(brush, x, rowAt(floor[x % width] - 3), 44 + brush.randomInt(30), [COLOR.field, COLOR.fieldDark, COLOR.fieldLight]);
    steps.forEach((step, n) => {
      for (let x = 10 + brush.randomInt(40); x < width; x += (n ? 24 : 46) + brush.randomInt(90))
        paintLump(brush, x, rowAt(step[x % width] - 1), 6 + brush.randomInt(n ? 9 : 13), 4 + brush.randomInt(8), shades);
      const last = n < steps.length - 1 ? -62 - n * 38 : -172; // o resto de cada degrau fica atrás do seguinte
      for (let x = 0; x < width; x++) for (let altitude = Math.round(step[x]),
        body = 5 + grain(x >> 1, 7 + n) * 5; altitude > last; altitude--) {
        const depth = step[x] - altitude;
        brush.put(x, rowAt(altitude),
          depth < 1.2 ? (n ? COLOR.field : COLOR.fieldLight) : depth < body
          || (n && depth < body + 9 && (x + altitude) & 1 && grain(x >> 2, altitude >> 1) > 0.5) ? COLOR.field : COLOR.fieldDark);
      }
      paintTufts(brush, step, n ? 9 : 5, n ? 7 : 9);
      // brasas no chão
      for (let i = 0; i < 34; i++) {
        const x = brush.randomInt(width);
        brush.put(x, rowAt(step[x] - 2 - brush.randomInt(16)), COLOR.spark);
      }
    });
  };
  // Tufos: cinza de noite, samambaia de manhã
  const paintTufts = (brush, floor, gap, tall) => {
    for (let x = 0; x < brush.width; x += gap + brush.randomInt(13)) {
      const foot = brush.rowAt(floor[x % brush.width]), blades = 3 + brush.randomInt(4), size = 4 + brush.randomInt(tall);
      for (let k = 0; k < blades; k++) {
        const side = (k - (blades - 1) / 2) * 2.4;
        brush.limb([[x, foot], [x + side * 0.6, foot - size * 0.7], [x + side * 1.7, foot - size + Math.abs(side)]], 1, 1,
          k % 2 ? COLOR.fieldLight : COLOR.field);
      }
    }
  };

  const layers = [
    { name: 'vulcao-torres', parallax: 0.03, climb: 0.05, width: 800, height: 330, top: 518, liftShare: 1, seed: 19, paint: paintTowers },
    { name: 'vulcao-teto', parallax: 0.03, climb: 0.05, width: 1200, height: 184, top: 236, liftShare: 1, seed: 77, paint: paintCeiling },
    { name: 'vulcao-cone', parallax: 0.055, climb: CONE.climb, width: 1400, height: 240, top: 170, liftShare: 0.6, seed: 5,
      paint: paintCone, animate: stirCone, below: 'hillDark' },
    { name: 'vulcao-cristas', parallax: 0.15, climb: 0.2, width: 1200, height: 210, top: 120, liftShare: 0.5, seed: 31, paint: paintRidges,
      below: 'hillDark' },
    { name: 'vulcao-tubos', parallax: 0.28, climb: 0.22, width: 1200, height: 230, top: 130, liftShare: 0.35, seed: 12, paint: paintPipes,
      below: 'treeDark' },
    { name: 'vulcao-beira', parallax: 0.5, climb: 0.26, width: 1200, height: 270, top: 100, liftShare: 0, seed: 40, paint: paintVerge,
      below: 'fieldDark' },
  ];

  return { tones, layers, CONE, softDisc, paintSnag, SWING };
})();
