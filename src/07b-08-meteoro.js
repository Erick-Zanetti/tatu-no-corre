/* =====================================================================================================
   BIOMA DA NOITE DO METEORO, primeira parte: as cores, o céu, a serra, a cidade dos cupins e a terra
   Azul-noite e verde-luz em tudo. O dourado só existe no meteoro.
   ===================================================================================================== */

const METEORO_PAISAGEM = (() => {
  const { Math } = globalThis; // atalho: nos laços que pintam ponto por ponto, buscá-lo de fora a cada conta custa caro
  const night = { // aqui é sempre noite: cada cor vale para qualquer hora
    // céu sem lua: anil no alto e um resto de luz verde no horizonte
    sky0: '#080a24', sky1: '#0d1442', sky2: '#142760', sky3: '#1b467a', sky4: '#2a7a90', sky5: '#5cc0a2',
    star: '#f4f8ff', starDim: '#7f93cf',
    // Via Láctea, da beirada ao miolo
    extra1: '#1c2462', extra2: '#33347e', extra3: '#5f549e', extra4: '#a08bc6', extra5: '#e6d8ef',
    // ouro do meteoro, da luz à sombra, e o ferro da casca dele
    extra6: '#fff3b0', extra7: '#ffcf4a', extra8: '#e08f1f', extra9: '#8f4a17', extra10: '#44200f',
    extra11: '#7b7694', extra12: '#443e58', extra13: '#241f33',
    // luz verde que se espalha no ar
    extra14: '#1d5560', extra15: '#2f8a72', extra16: '#54c08c',
    cloudLight: '#4a5a96', cloud: '#2d3a6c', cloudDark: '#1b254b', waterfall: '#2c7f78', // torres ao longe e o halo das janelas delas
    farLight: '#28568a', far: '#1c3f70', farDark: '#142e5c', haze: '#2f7488', mist: '#276578',
    hillLight: '#1f5a6e', hill: '#164460', hillDark: '#0f3050',
    treeLight: '#2a6472', tree: '#143a54', treeDark: '#0b2238',
    fieldLight: '#256068', field: '#154052', fieldDark: '#0c273c',
    grassLight: '#74d8a8', grass: '#2f827a', grassDark: '#1d4f60',
    soilLight: '#62508a', soil: '#41366c', soilDark: '#2c2651', soilDeep: '#1d1a3c', burrow: '#100f2a',
    moundLight: '#b590a4', mound: '#72547a', moundDark: '#3f2f54',
    leafLight: '#8be0b2', leaf: '#388c82', leafDark: '#1c4a5e', bloom: '#c892e6', bloomCore: '#f3ecc4',
    rockLight: '#97a6d0', rock: '#5c6c9b', rockDark: '#384470',
    logLight: '#9488b0', log: '#5c5080', logDark: '#352d56',
    tamanduaLight: '#b9a4b4', tamandua: '#7d688c', tamanduaDark: '#3d3052', birdCream: '#f2e6d2', birdDark: '#1d1838', bird: '#4a3f78',
    ticoLight: '#d2b49a', tico: '#8f6a6e', ticoDark: '#533c56', canary: '#ffdf6a', finchBeak: '#d8cbb6',
    poolLight: '#e9e2ff', poolMid: '#4fdca6', // vapor, e o véu verde da luz das galerias
    charLight: '#63547a', char: '#322a48', charDark: '#17132a',
  };

  // Ruído que emenda na horizontal: grades sorteadas, cada uma com metade da força da anterior. Devolve de 0 a quase 1.
  // O campo inteiro é calculado de uma vez, linha por linha, que é bem mais rápido do que ponto a ponto
  const createNoise = ({ width, height, random }, sizes) => {
    const field = new Float32Array(width * height);
    sizes.forEach((size, octave) => {
      const columns = width / size, knots = Float32Array.from({ length: columns * (Math.ceil(height / size) + 2) }, random);
      const force = 1 / 2 ** (octave + 1);
      const share = Float32Array.from({ length: size }, (_, i) => smoothstep(i / size)), row = new Float32Array(columns + 1);
      for (let y = 0, at = 0; y < height; y++) {
        const line = Math.floor(y / size) * columns, down = share[y % size];
        for (let i = 0; i < columns; i++) row[i] = (knots[line + i] * (1 - down) + knots[line + columns + i] * down) * force;
        row[columns] = row[0];
        for (let i = 0; i < columns; i++) {
          const from = row[i], rise = row[i + 1] - from;
          for (let k = 0; k < size; k++, at++) field[at] += from + rise * share[k];
        }
      }
    });
    return (x, y) => field[y * width + x];
  };

  // Degradê pontilhado, como o do motor, só que sem chamar ninguém: é a conta que mais se repete aqui
  const ramp = (x, y, level, tones, soft = 0.4) => {
    const last = tones.length - 1, band = level > 0 ? (level >= last ? last : level | 0) : 0;
    return tones[band < last && ((level - band - 1 + soft) / soft) * 16 > BAYER[(y & 3) * 4 + (x & 3)] ? band + 1 : band];
  };

  // Ruído que casa nas quatro bordas, pronto para o que se mexe na tela: fogo, fumaça, vapor
  const CLOUD = 128, CLOUD_NOISE = createNoise({ ...createDice(5), width: CLOUD, height: CLOUD }, [32, 16, 8]);
  const cloud = Float32Array.from({ length: CLOUD * CLOUD }, (_, i) => {
    const x = i % CLOUD, y = Math.floor(i / CLOUD);
    return lerp(CLOUD_NOISE(x, y), CLOUD_NOISE(x, CLOUD - 1 - y), y / CLOUD);
  });
  const cloudAt = (x, y) => cloud[(y & (CLOUD - 1)) * CLOUD + (x & (CLOUD - 1))];

  // --- Via Láctea: um arco de poeira clara com um rasgo escuro no meio ---------------------------------

  const DUST = [0, COLOR.extra1, COLOR.extra2, COLOR.extra3, COLOR.extra4, COLOR.extra5]; // o 0 é o céu que aparece pelo rasgo
  const paintGalaxy = (brush) => {
    const { width, height } = brush, noise = createNoise(brush, [96, 48, 24, 12]);
    const middle = (x) => brush.rowAt(158 + 66 * Math.sin(Math.PI * 2 * (x / width - 0.32)));
    for (let x = 0; x < width; x++) {
      const center = middle(x), wide = 58 + 15 * Math.sin(Math.PI * 2 * (x / width) * 2 + 1);
      for (let y = Math.max(0, Math.floor(center - wide * 1.4)); y < Math.min(height, center + wide * 1.4); y++) {
        const off = Math.abs(y - center) / wide, level = 3.5 * (1 - off * Math.sqrt(off)) + (noise(x, y) - 0.46) * 6.5;
        if (level < 0.05) continue;
        const split = ((y - center) / wide - 0.06 + (noise((x + 400) % width, y) - 0.46) * 1.7) / 0.15;
        const rift = 3.4 / (1 + split * split * 0.6) ** 2;
        brush.put(x, y, ramp(x, y, level - rift, DUST, 0.95));
      }
    }
    for (let i = 0; i < 620; i++) { // estrelas miúdas, mais juntas no miolo
      const x = brush.random() * width, y = middle(x) + (brush.random() + brush.random() + brush.random() - 1.5) * 74;
      brush.put(x, y, brush.chance(0.35) ? COLOR.star : COLOR.starDim);
      if (brush.chance(0.03)) for (const [dx, dy] of CROSS) brush.put(x + dx, y + dy, COLOR.starDim);
    }
  };

  // --- A Ema: a constelação que os guaranis veem na parte escura da Via Láctea, com o Cruzeiro do Sul junto da cabeça --------------
  // Fica no alto, onde só a tela em pé alcança: nas deitadas, sobraria só a ponta dos pés

  // Corpo, penas da cauda e cabeça: [x, altura, raio na horizontal, na vertical]. Pescoço, bico e pernas: pontos e grossura nas pontas
  const EMA = deepFreeze({
    left: 112, foot: 226, width: 176, height: 172,
    lumps: [[80, 92, 44, 28], [106, 96, 22, 19], [44, 86, 28, 21], [27, 68, 12, 18], [40, 62, 12, 15], [56, 66, 14, 12], [143, 160, 9, 6]],
    limbs: [
      [[[114, 100], [130, 112], [134, 132], [130, 150], [139, 160]], 12, 6], [[[149, 160], [165, 154]], 4, 1],
      [[[84, 68], [72, 40], [84, 8], [98, 5]], 15, 3], [[[100, 68], [114, 42], [128, 11], [143, 9]], 15, 3],
    ],
  });
  // Cruzeiro do Sul e as Guardas: [x, altura, brilha muito?]
  const SOUTHERN_CROSS = deepFreeze([
    [362, 384, 1], [350, 350, 1], [340, 371, 1], [373, 369, 1], [362, 361, 0], [330, 324, 1], [318, 310, 1],
  ]);

  // O ponto que fica à parte "share" de um caminho dado por pontos
  const pointOn = (points, share) => {
    const along = share * (points.length - 1), i = Math.min(points.length - 2, Math.floor(along)), [x, y] = points[i];
    return [lerp(x, points[i + 1][0], along - i), lerp(y, points[i + 1][1], along - i)];
  };

  // Quanto cada ponto do retângulo da Ema é dela, de 0 a 1, com a beirada mole
  const maskEma = () => {
    const { width, height, lumps, limbs } = EMA, mask = new Float32Array(width * height), discs = [];
    for (const [points, from, to] of limbs) for (let i = 0; i <= 60; i++) {
      const radius = lerp(from, to, i / 60) / 2 + 0.8;
      discs.push([...pointOn(points, i / 60), radius, radius]);
    }
    for (const [x, y, radiusX, radiusY] of [...lumps, ...discs]) {
      const reachX = Math.ceil(radiusX * 1.3), reachY = Math.ceil(radiusY * 1.3);
      for (let j = -reachY; j <= reachY; j++) for (let i = -reachX; i <= reachX; i++) {
        const column = Math.round(x) + i, row = Math.round(y) + j;
        if (column < 0 || row < 0 || column >= width || row >= height) continue;
        const share = clamp((1.22 - Math.hypot(i / radiusX, j / radiusY)) / 0.3, 0, 1), at = row * width + column;
        if (share > mask[at]) mask[at] = share;
      }
    }
    return (x, altitude) => {
      const across = x - EMA.left, up = altitude - EMA.foot;
      return across < 0 || across >= width || up < 0 || up >= height ? 0 : mask[up * width + across];
    };
  };

  const paintEma = (brush) => {
    const { width, height } = brush, noise = createNoise(brush, [96, 48, 24, 12]), emaAt = maskEma();
    for (let x = 0; x < width; x++) {
      const share = smoothstep(1.3 - Math.abs(((x + 220) % width) - 460) / 250), center = 322 + 14 * Math.sin(x * 0.011);
      for (let y = 0; share && y < height; y++) {
        const altitude = Math.round(brush.rowAt(y)), away = (altitude - center) / 92, cloud = noise(x, y) - 0.46;
        const level = share * 5.2 - 2 - away * away * 3.4 - Math.max(0, (250 - altitude) / 28) ** 2 * 6 + cloud * 6.5;
        const ema = emaAt(x, altitude);
        if (level > 0.05) brush.put(x, y, ramp(x, y, level - (ema ? clamp(ema * 1.3 + cloud, 0, 1) * 3.4 : 0), DUST, 0.95));
      }
    }
    for (let i = 0; i < 260; i++) { // as estrelas miúdas rodeiam a Ema
      const x = brush.randomInt(500), altitude = 234 + brush.randomInt(190);
      if (emaAt(x, altitude) < 0.2) brush.put(x, brush.rowAt(altitude), brush.chance(0.4) ? COLOR.star : COLOR.starDim);
    }
    for (const [x, altitude, isBig] of SOUTHERN_CROSS) {
      const y = brush.rowAt(altitude);
      for (const [dx, dy] of CROSS) {
        brush.put(x + dx, y + dy, isBig ? COLOR.star : COLOR.starDim);
        if (isBig) brush.put(x + dx * 2, y + dy * 2, COLOR.starDim);
      }
      brush.put(x, y, COLOR.white);
    }
  };

  // --- Serra: recortes de papel, um atrás do outro -------------------------------------------------------

  // A crista da frente é uma mulher deitada olhando o céu: cabelo, testa, nariz, boca, queixo e peito. [x, altura]
  const SLEEPER = deepFreeze([
    [0, 50], [60, 44], [130, 58], [196, 52], [270, 60], [340, 54], [398, 70], [436, 88], [470, 93], [496, 90], [508, 86], [526, 104],
    [534, 111], [541, 105], [546, 95], [555, 100], [561, 94], [569, 99], [578, 90], [592, 96], [608, 92], [628, 68], [660, 60], [704, 82],
    [744, 97], [780, 94], [828, 72], [880, 60], [926, 58], [960, 50],
  ]);
  const crestOf = (points) => (x) => {
    const i = Math.max(1, points.findIndex(([at]) => at >= x)), [fromX, from] = points[i - 1], [toX, to] = points[i];
    return lerp(from, to, smoothstep((x - fromX) / (toX - fromX)));
  };

  const paintSerras = (brush) => {
    const { width, height } = brush, noise = waves(width, [37, 0.9], [61, 0.6, 0.3], [97, 0.5, 0.7]);
    const away = waves(width, [2, 13, 0.55], [5, 7, 0.2], [11, 3, 0.4]), sleeper = crestOf(SLEEPER);
    const low = waves(width, [3, 9, 0.1], [7, 5, 0.6], [16, 2]);
    const plane = (heightAt, tones, foot, deep) => {
      for (let x = 0; x < width; x++) {
        const crest = Math.round(brush.rowAt(heightAt(x) + noise[x]));
        for (let y = crest; y < height; y++) brush.put(x, y, ramp(x, y, (y - brush.rowAt(foot)) / deep, tones, 0.9));
      }
    };
    plane((x) => 88 + away[x], [COLOR.farLight, COLOR.haze], 82, 26);
    plane(sleeper, [COLOR.far, COLOR.farLight, COLOR.haze], 62, 16);
    plane((x) => 44 + low[x], [COLOR.farDark, COLOR.far, COLOR.mist], 40, 14);
  };

  // --- Planície estrelada: cupinzeiros até perder de vista, cada um com as suas luzinhas -------------------

  const moundLights = []; // [coluna, linha] de cada luz que pisca na planície
  // Cupinzeiro ao longe: um pináculo torto, mais claro à direita, às vezes com um menor encostado
  const paintFarMound = (brush, x, foot, tall, [light, middle, dark], keep) => {
    const lean = brush.jitter(tall * 0.24), wide = tall * (0.3 + brush.random() * 0.16), phase = brush.random() * 6;
    for (let k = 0; k < tall; k++) {
      const share = k / tall, half = wide * (1 - share ** 1.9) + Math.sin(k * 0.8 + phase) * tall * 0.02;
      const middleX = x + lean * share * share;
      for (let i = -Math.round(half); i <= half; i++) {
        brush.put(middleX + i, foot - k, i > half * 0.35 ? light : i > -half * 0.45 ? middle : dark);
      }
    }
    for (let i = 0; i < tall / 4; i++) {
      const k = tall * (0.12 + brush.random() * 0.66), windowX = Math.round(x + brush.jitter(wide * 1.3)), y = Math.round(foot - k);
      brush.put(windowX, y, COLOR.glow);
      if (tall > 14) brush.put(windowX, y - 1, COLOR.glowCore);
      if (keep && brush.chance(0.4)) moundLights.push([wrap(windowX, brush.width), y]);
    }
  };

  const paintPlain = (brush) => {
    const { width, height } = brush, swell = waves(width, [3, 3, 0.2], [8, 1.5, 0.6]);
    const ground = [COLOR.mist, COLOR.hillLight, COLOR.hill, COLOR.hillDark];
    for (let x = 0; x < width; x++) {
      const crest = brush.rowAt(62);
      for (let y = Math.round(crest + swell[x]); y < height; y++) brush.put(x, y, ramp(x, y, (y - crest) / 17, ground, 0.9));
    }
    for (let row = 0, foot = 58; foot > 6; row++, foot -= 5 + row * 1.5) { // da fileira mais longe para a mais perto
      const tall = 4 + row * row * 0.95;
      const body = row < 4 ? [COLOR.haze, COLOR.hillLight, COLOR.hill] : [COLOR.mist, COLOR.hill, COLOR.hillDark];
      for (let x = brush.random() * 14; x < width; x += (5 + row * 5.5) * (0.5 + brush.random() * 1.5)) {
        const y = Math.round(brush.rowAt(foot + brush.jitter(4)) + swell[Math.floor(x) % width]);
        for (let i = -tall; i < 0; i++) if (i & 1) brush.put(x + i, y, COLOR.hillDark);
        paintFarMound(brush, x, y, tall * (0.6 + brush.random() * 0.7), body, true);
      }
      for (let i = 0; i < 26; i++) brush.put(brush.randomInt(width), brush.rowAt(foot - 2 + brush.jitter(6)), COLOR.extra16);
      const from = brush.randomInt(width), rowY = brush.rowAt(foot - 2); // um lençol de névoa por fileira
      for (let i = 0, length = 200 + brush.randomInt(260); i < length; i++) {
        const thick = 3 * Math.sin((i / length) * Math.PI);
        for (let k = 0; k < thick; k++) if (BAYER[((rowY + k) & 3) * 4 + ((from + i) & 3)] < 7) brush.put(from + i, rowY + k, COLOR.mist);
      }
    }
  };

  // As luzes da planície piscam cada uma no seu compasso, como estrelas no chão
  const twinklePlain = (frame, { rowAt, scroll, time }) => {
    const top = rowAt(PLAIN.top), start = wrap(scroll, PLAIN.width);
    for (let i = 0; i < moundLights.length; i++) {
      const [column, row] = moundLights[i], x = wrap(column - start, PLAIN.width), beat = Math.sin(time * (0.7 + (i % 7) * 0.23) + i * 2.4);
      if (x >= frame.width) continue;
      frame.set(x, top + row, beat > 0.2 ? COLOR.glowCore : beat > -0.6 ? COLOR.glow : COLOR.extra15);
      if (beat > 0.86) for (const [dx, dy] of CROSS) frame.set(x + dx, top + row + dy, COLOR.extra16);
    }
  };
  const PLAIN = {
    name: 'planicie', parallax: 0.13, width: 1280, height: 106, top: 70, liftShare: 0.4, seed: 808,
    paint: paintPlain, animate: twinklePlain,
  };

  // --- Cidade: torres de cupim e árvores tortas, a contraluz ----------------------------------------------

  // Dedo de barro de "tall" px: quanto da largura sobra na altura k, com a ponta redonda, que ocupa os últimos "dome" px
  const fingerAt = (k, tall, dome) => (k > tall - dome ? Math.sqrt(1 - ((k - tall + dome) / dome) ** 2) : 1);

  // Torre: dedos de barro grudados, com janelinhas em fila torta. Por baixo do arco, de altura "arch", vê-se o outro lado
  const paintFarTower = (brush, x, foot, tall, wide, arch = 0) => {
    const clay = [COLOR.cloudDark, COLOR.cloud, COLOR.cloudLight];
    const finger = (center, up, half) => {
      const phase = brush.random() * 6, dome = Math.min(up * 0.6, half * 1.7);
      for (let k = 0; k < up; k++) {
        const round = fingerAt(k, up, dome), flare = 1 + 0.22 * (1 - k / up) ** 2;
        const reach = half * round * flare + Math.sin(k * 0.17 + phase) * 1.2 * round;
        for (let i = -Math.round(reach); i <= reach; i++) {
          if (k < arch && ((center + i - x) / (wide * 0.3)) ** 2 + (k / arch) ** 2 < 1) continue;
          const across = i / Math.max(1, reach), column = Math.round(center + i);
          brush.put(column, foot - k, ramp(column, foot - k, 1.05 + across * 1.25 + Math.sin(column * 0.9) * 0.2, clay, 0.45));
        }
      }
      for (let y = arch * 1.2 + 6 + brush.randomInt(8); y < up - half; y += 6 + brush.randomInt(8)) {
        const left = Math.round(center + Math.sin(y * 0.2 + phase) * half * 0.45), row = Math.round(foot - y);
        for (let k = -1; k < 4; k++) brush.put(left - 1, row - k, COLOR.waterfall), brush.put(left + 2, row - k, COLOR.waterfall);
        for (let k = 0; k < 3; k++) {
          brush.put(left, row - k, k ? COLOR.glow : COLOR.glowCore); brush.put(left + 1, row - k, k < 2 ? COLOR.glow : COLOR.waterfall);
        }
      }
    };
    [[-0.66, 0.42, 0.2], [0.7, 0.52, 0.2], [-0.34, 0.74, 0.26], [0.36, 0.84, 0.24], [0.02, 1, 0.3]].forEach(([shift, share, half]) => (
      finger(x + shift * wide, tall * share * (0.88 + brush.random() * 0.2), wide * half)
    ));
  };

  // Árvore do Cerrado: tronco que muda de ideia a cada palmo e copa em tufos soltos, de alturas diferentes, com céu entre eles
  const paintTwistedTree = (brush, x, foot, tall) => {
    const leaf = [COLOR.treeLight, COLOR.tree, COLOR.treeDark], side = brush.chance(0.5) ? 1 : -1;
    const at = (across, up) => [x + across * tall * side, foot - up * tall];
    const limb = (points, thick) => brush.limb(points.map((point) => at(...point)), thick, 1.6, COLOR.tree, COLOR.treeDark);
    const crown = (across, up, radiusX, radiusY) => (
      paintFoliage(brush, ...at(across, up), radiusX * tall, radiusY * tall, leaf, { tuft: 2.1 })
    );
    crown(-0.34, 0.6, 0.15, 0.09); crown(0.42, 0.72, 0.17, 0.1);
    limb([[0, 0], [-0.07, 0.2], [0.05, 0.36], [-0.04, 0.56], [0.09, 0.78], [0.04, 0.92]], 6);
    limb([[-0.06, 0.22], [-0.2, 0.36], [-0.24, 0.5], [-0.36, 0.6]], 3.4);
    limb([[0.04, 0.4], [0.2, 0.46], [0.26, 0.62], [0.42, 0.7]], 3.4);
    limb([[-0.03, 0.58], [-0.16, 0.74], [-0.14, 0.86]], 2.4);
    crown(-0.17, 0.88, 0.14, 0.09); crown(0.08, 0.97, 0.19, 0.1); crown(0.24, 0.8, 0.1, 0.06);
  };

  // Lobo-guará parado no capim, de orelha em pé, olhando o céu
  const WOLF = { axis: 13, rows: [
    '.....................m...m..', '....................mm..mm..', '....................mmm.mm..', '....................mmmmmm..',
    '....................mmmmmmmm', '...................ddmmmmlll', '..................dddmmm....', '.................ddddmm.....',
    '....mmmmmmmmmmmmmdddmmm.....', '...mmmmmmmmmmmmmmmmmmm......', '..mmmmmmmmmmmmmmmmmmm.......', '.mmmmmmmm....mmmmmmm........',
    '.mmm.mm.mm.....mm.mm........', 'mmm..dm..d.....dm..d........', 'llm..d...d.....d...d........', 'll...d...d.....d...d........',
    '.....d...d.....d...d........', '.....d...d.....d...d........', '.....dd..dd....dd..dd.......',
  ] };

  const paintCity = (brush) => {
    const { width, height } = brush, swell = waves(width, [2, 5, 0.1], [5, 3, 0.7], [11, 1.4, 0.3]);
    const blades = grassHeights(brush, ['01213', '2432', '10', '3521', '0121']);
    const footAt = (x) => Math.round(brush.rowAt(30) + swell[wrap(Math.round(x), width)]);
    const towers = [
      [70, 98, 40, 26], [176, 56, 24], [330, 116, 46, 30], [414, 62, 26], [626, 80, 32], [770, 110, 44, 28], [856, 52, 22], [1016, 88, 36],
      [1190, 122, 48, 32], [1290, 66, 26],
    ];
    const trees = [[244, 78], [492, 96], [702, 70], [940, 92], [1104, 76]];
    trees.forEach(([x, tall]) => paintTwistedTree(brush, x, footAt(x) + 2, tall));
    towers.forEach(([x, tall, wide, arch]) => paintFarTower(brush, x, footAt(x) + 3, tall, wide, arch));
    brush.stamp(WOLF, 556, footAt(556) + 1, { m: COLOR.tree, d: COLOR.treeDark, l: COLOR.treeLight });
    for (let x = 0; x < width; x++) {
      const top = footAt(x) - blades[x];
      for (let y = top; y < height; y++) {
        brush.put(x, y, y - top < 2 ? COLOR.treeLight : ramp(x, y, (y - top) / 12, [COLOR.tree, COLOR.tree, COLOR.treeDark], 0.8));
      }
    }
  };

  // --- Capim alto: a última camada, quase toda sombra --------------------------------------------------------

  const paintTallGrass = (brush) => {
    const { width, height } = brush, tips = brush.rowAt(26), tones = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark];
    for (let y = Math.round(tips) + 20; y < height; y++) for (let x = 0; x < width; x++) {
      brush.put(x, y, ramp(x, y, (y - tips - 60) / 150, [COLOR.fieldDark, COLOR.burrow], 0.9));
    }
    for (let row = 0, foot = tips + 12; foot < height; row++, foot += 8 + row * 2.4) { // fileira por fileira, cada vez mais no escuro
      const relief = waves(width, [4, 4, row * 0.23], [9, 2.4, row * 0.41]), shade = Math.max(0, row - 3) * 0.4;
      for (let x = 0; x < width; x += 1 + brush.randomInt(2 + (row >> 1))) {
        const root = Math.round(foot + relief[x]), tall = 7 + brush.randomInt(9) + row * 1.4, lean = brush.jitter(1) - 0.35;
        for (let k = -4; k < tall; k++) {
          const share = Math.max(0, k / tall), level = 2.4 - share * 2.6 + shade;
          if (level < 2.6) brush.put(x + lean * share * share * 7, root - k, tones[clamp(Math.floor(level), 0, 2)]);
        }
      }
    }
    for (let i = 0; i < 60; i++) { // vaga-lumes pousados
      const x = brush.randomInt(width), y = tips + 2 + brush.random() ** 2 * 160;
      for (const [dx, dy] of CROSS) brush.put(x + dx, y + dy, COLOR.extra14);
      brush.put(x, y, COLOR.spark);
    }
  };

  // O vento passa em ondas, que clareiam as pontas
  const waveGrass = (frame, { rowAt, scroll, time }) => {
    const first = rowAt(34), rows = 44;
    for (let x = 0; x < frame.width; x++) {
      const along = x + scroll;
      if (Math.sin(along * 0.031 - time * 1.7) + Math.sin(along * 0.013 - time * 0.9) < 1.2) continue;
      for (let row = Math.max(0, first), at = row * frame.width + x; row < Math.min(frame.height, first + rows); row++, at += frame.width) {
        if (frame.pixels[at] === COLOR.field) frame.pixels[at] = COLOR.fieldLight;
      }
    }
  };

  // --- Terra, barro, pedra e chão queimado ------------------------------------------------------------------

  // Pedras ou placas encaixadas, numa grade torta: de cada ponto, onde ele está dentro da célula dele e quanto falta para a divisa
  const createCells = ({ width, height, random }, sizeX, sizeY) => {
    const columns = Math.round(width / sizeX), rows = Math.ceil(height / sizeY) + 3, step = width / columns;
    const found = { across: 0, down: 0, tone: 0, edge: 0 };
    const seeds = Array.from({ length: columns * rows }, (_, i) => (
      [((i % columns) + 0.1 + random() * 0.8) * step, (Math.floor(i / columns) - 0.9 + random() * 0.8) * sizeY, random()]
    ));
    return (x, y) => {
      const column = Math.floor(x / step), row = Math.floor(y / sizeY) + 1;
      let best = 1e9, second = 1e9;
      for (let line = Math.max(0, row - 1); line <= Math.min(rows - 1, row + 1); line++) for (let i = column - 1; i <= column + 1; i++) {
        const cell = wrap(i, columns), [seedX, seedY, tone] = seeds[line * columns + cell];
        const across = x - seedX - (i - cell) * step, down = y - seedY, far = across * across + down * down * 1.44;
        if (far < best) {
          second = best; best = far;
          found.across = across / sizeX; found.down = down / sizeY; found.tone = tone;
        } else if (far < second) second = far;
      }
      found.edge = Math.sqrt(second) - Math.sqrt(best);
      return found;
    };
  };

  // Desenho de curvas de nível de um ruído: redemoinhos como os do céu, só que na terra
  const isSwirl = (level, thick) => level - Math.floor(level) < thick;

  // Terra: camadas roxas, uma linha de seixos de quartzo e, no fundo, redemoinhos quase apagados
  const paintEarth = (brush) => {
    const { width, height } = brush, noise = createNoise(brush, [160, 80, 40]);
    const bed = waves(width, [4, 7, 0.1], [9, 4, 0.7], [23, 1.5, 0.3]);
    const soils = [COLOR.soil, COLOR.soilDark, COLOR.soilDeep, COLOR.burrow];
    for (let x = 0; x < width; x++) for (let y = GROUND_LINE; y < height; y++) {
      const depth = y - GROUND_LINE + bed[x] * 0.6;
      const level = depth < 34 ? depth / 34 : depth < 118 ? 1 + (depth - 34) / 84 : 2 + (depth - 118) / 100;
      const swirl = depth > 40 && y < height - 24 && isSwirl(noise(x, y) * 15, 0.14);
      brush.put(x, y, depth > 226 ? (swirl ? COLOR.soilDeep : COLOR.burrow) : ramp(x, y, swirl ? level - 0.8 : level, soils, 0.2));
    }
    paintBuried(brush);
    paintClods(brush);
    // a linha de seixos, com falhas
    for (let x = 0; x < width; x += brush.chance(0.8) ? 6 + brush.randomInt(9) : 26 + brush.randomInt(60)) {
      const size = 1 + brush.random() * 2.2, y = GROUND_LINE + 52 + bed[x] + brush.jitter(13);
      const quartz = brush.chance(0.3) ? [COLOR.rockLight, COLOR.rock, COLOR.rockDark] : [COLOR.rock, COLOR.rockDark, COLOR.soilDeep];
      paintLump(brush, x, y, size * 1.4, size * 0.8, quartz);
    }
    for (const x of [60, 210, 382, 520, 700, 868, 1010]) paintTuber(brush, x + brush.randomInt(40));
    for (const [x, length] of [[130, 120], [450, 150], [790, 110], [1080, 140]]) paintRoot(brush, { x, depth: 6, length, width: 4 });
    paintMeadow(brush);
  };

  // O que a terra guardou, bem no fundo: o Cerrado já foi mar, já teve tatu do tamanho de um carro, e já caiu pedra do céu
  const paintBuried = (brush) => {
    const at = (depth) => GROUND_LINE + depth, crumbs = [COLOR.soil, COLOR.soilDark, COLOR.soilDeep];
    const ammonites = [[96, 292, 9], [420, 320, 7], [470, 396, 12], [700, 268, 6], [905, 388, 10], [1060, 330, 8]];
    for (const [x, length] of [[40, 210], [330, 250], [655, 190], [960, 240]]) paintDeepRoot(brush, x, at(130), length);
    paintGlyptodon(brush, 214, at(400));
    for (const [x, depth, radius] of ammonites) paintAmmonite(brush, x, at(depth), radius);
    paintOldMeteor(brush, 590, at(352)); paintGeode(brush, 822, at(312));
    for (let i = 0; i < 46; i++) {
      const x = brush.randomInt(brush.width), y = at(236 + brush.randomInt(200));
      paintLump(brush, x, y, 2 + brush.randomInt(5), 1 + brush.randomInt(3), crumbs);
    }
  };

  // Raiz funda, com uma gota de luz em cada ponta: embaixo do Cerrado há outra mata, de cabeça para baixo
  const paintDeepRoot = (brush, start, top, length) => {
    for (let x = start, k = 0, drift = 0; k < length; k++) {
      drift = drift * 0.95 + brush.jitter(0.16); x += clamp(drift, -0.8, 0.8);
      const thick = Math.ceil((1 - k / length) * 3.4);
      if (brush.random() * 40 < k + 4) for (let i = 0; i < thick; i++) { // nasce aos poucos
        brush.put(x + i, top + k, k < 26 ? COLOR.soilDark : i === thick - 1 ? COLOR.soilLight : COLOR.soil);
      }
      if (k > 30 && length - k > 26 && k % 34 === 0) paintDeepRoot(brush, x, top + k, (length - k) * 0.6);
      if (k > length - 1.5) for (const [dx, dy] of [[0, 1], [0, 2], [1, 1]]) brush.put(x + dx, top + k + dy, COLOR.glow);
    }
  };

  // Esqueleto de gliptodonte, o tatu gigante da era do gelo: casco de rosetas, crânio curto e cauda de anéis
  const paintGlyptodon = (brush, x, foot) => {
    const bone = COLOR.logLight, dull = COLOR.log, hollow = COLOR.soilDeep;
    for (const [from, to] of [[-24, -27], [-12, -11], [14, 13], [25, 29]]) {
      brush.limb([[x + from, foot - 13], [x + to, foot - 6], [x + to + 2, foot]], 6, 4, bone, dull);
    }
    for (let i = 0; i < 9; i++) paintLump(brush, x - 40 - i * 5, foot - 15 + i * 1.5, 4.4 - i * 0.36, 5 - i * 0.42, [bone, dull, hollow]);
    for (let row = 0; row < 38; row++) for (let i = -40; i <= 40; i++) {
      if ((i / 40) ** 2 + ((38 - row) / 38) ** 2 > 1) continue;
      const line = Math.floor(row / 7), cellX = wrap(i + (line % 2) * 4 + 400, 8) - 3.5, cellY = (row % 7) - 3;
      const far = Math.hypot(cellX, cellY * 1.1); // do meio da roseta
      brush.put(x + i, foot - 46 + row, far > 3.6 ? hollow : far > 2.2 ? dull : i + row > 6 ? bone : COLOR.soilLight);
    }
    brush.oval(x + 47, foot - 17, 10, 8, (distance, across, down) => {
      const isSocket = Math.hypot(across - 0.1, down + 0.15) < 0.3; // o buraco do olho
      return isSocket ? COLOR.burrow : across - down > 0.2 ? bone : dull;
    });
    brush.limb([[x + 42, foot - 8], [x + 57, foot - 10]], 3, 3, bone, dull);
  };

  // Amonite: caracol do mar antigo
  const paintAmmonite = (brush, x, y, radius) => {
    for (let turn = 0; turn < 17; turn += 0.12) {
      const reach = radius * (turn / 17), ridge = Math.floor(turn * 2.4) % 2;
      brush.put(x + Math.cos(turn) * reach, y + Math.sin(turn) * reach, ridge ? COLOR.logLight : COLOR.log);
      if (turn > 9) brush.put(x + Math.cos(turn) * (reach - 1), y + Math.sin(turn) * (reach - 1), COLOR.soilLight);
    }
  };

  // Um meteoro de outra noite, frio há muito tempo, com um fio de ouro apagado
  const paintOldMeteor = (brush, x, y) => {
    const cellAt = createCells({ width: 60, height: 60, random: brush.random }, 14, 12);
    const iron = [COLOR.extra13, COLOR.extra12, COLOR.extra11];
    for (let i = -26; i <= 26; i++) for (let k = -20; k <= 20; k++) {
      if ((i / 26) ** 2 + (k / 20) ** 2 > 1 + Math.sin(i * 0.4) * 0.08) continue;
      const { across, down, edge } = cellAt(i + 30, k + 30);
      const gold = k < 2 ? COLOR.extra9 : COLOR.extra10, face = ramp(x + i, y + k, 1 + across - down * 1.3 + (i - k) / 40, iron, 0.3);
      brush.put(x + i, y + k, edge < 1.3 ? gold : face);
    }
  };

  // Geodo de ametista
  const paintGeode = (brush, x, y) => {
    brush.oval(x, y, 19, 14, (distance, across, down) => {
      const rind = across - down > 0.5 ? COLOR.rockLight : COLOR.rock;
      return distance > 0.74 ? rind : distance > 0.6 ? COLOR.rockDark : COLOR.burrow;
    });
    for (let i = 0; i < 13; i++) {
      const angle = (i / 13) * Math.PI * 2, length = 5 + brush.randomInt(4);
      for (let k = 0; k < length; k++) {
        const color = k > length - 2 ? COLOR.extra5 : i % 2 ? COLOR.extra4 : COLOR.extra3;
        brush.put(x + Math.cos(angle) * (15 - k), y + Math.sin(angle) * (10.6 - k * 0.8), color);
      }
    }
  };

  // Xilopódio: a batata lenhosa que guarda água e faz o campo rebrotar depois do fogo
  const paintTuber = (brush, x) => {
    const y = GROUND_LINE + 17 + brush.randomInt(6), wood = [COLOR.logLight, COLOR.log, COLOR.logDark];
    for (let k = 4; k < y; k++) brush.put(x + Math.sin(k * 0.4), k, COLOR.log);
    for (let i = 0; i < 4; i++) {
      paintLump(brush, x + brush.jitter(12), y + brush.jitter(8), 3 + brush.randomInt(4), 2 + brush.randomInt(4), wood);
    }
    for (let i = -1; i < 2; i++) {
      const rootlet = [[x + i * 4, y + 3], [x + i * 7 + brush.jitter(6), y + 14], [x + i * 9 + brush.jitter(10), y + 26]];
      brush.limb(rootlet, 2, 1, COLOR.log, COLOR.logDark);
    }
  };

  // Borda de capim com orvalho: franja que escorre pela terra, pontas soltas e gotas que brilham
  const paintMeadow = (brush) => {
    const tips = grassHeights(brush, ['0010020', '3100', '0204', '12030', '000', '0143020', '00200']);
    const fringe = grassHeights(brush, ['3546', '56834', '4365', '7543', '369534']);
    for (let x = 0; x < brush.width; x++) for (let depth = -tips[x]; depth < fringe[x] + 2; depth++) {
      const under = depth < fringe[x] * 0.5 ? COLOR.grass : depth <= fringe[x] ? COLOR.grassDark : COLOR.soilDark;
      brush.put(x, GROUND_LINE + depth, depth < 2 ? COLOR.grassLight : under);
    }
    for (let x = 5; x < brush.width; x += 9 + brush.randomInt(26)) {
      brush.put(x, GROUND_LINE + brush.randomInt(4), brush.chance(0.3) ? COLOR.white : COLOR.leafLight);
    }
  };

  // Barro de cupim: escorridos grossos, como vela derretida, bolotas de barro novo e poros
  const paintClay = (brush) => {
    const { width, height } = brush, noise = createNoise(brush, [64, 32, 16]), clay = [COLOR.moundDark, COLOR.mound, COLOR.moundLight];
    for (let x = 0; x < width; x++) for (let y = 1; y < height; y++) {
      const cloud = noise(x, y), depth = y - GROUND_LINE, crest = clamp(1 - depth / 5, 0, 1);
      if (depth < 0 && cloud < 0.44 - depth * 0.09) continue; // o alto é esfarelado
      const drip = Math.sin(x * 0.17 + cloud * 11 + Math.sin(y * 0.021 + x * 0.004) * 2);
      brush.put(x, y, ramp(x, y, 1.12 + drip * 0.36 + (cloud - 0.44) * 2.6 + crest * 1.4, clay, 0.5));
    }
    for (let i = 0; i < (width * height) / 620; i++) { // bolotas: luz em cima, sombra embaixo
      const x = brush.randomInt(width), y = GROUND_LINE + 9 + brush.randomInt(height - 20), radius = 2 + brush.random() * 3.4;
      brush.oval(x, y, radius * 1.2, radius, (distance, across, down) => (
        across - down > 0.75 ? COLOR.moundLight : down - across * 0.5 > 0.62 ? COLOR.moundDark : 0
      ));
    }
    for (let i = 0; i < (width * height) / 340; i++) { // poros: um furo escuro com a beirada de baixo clara
      const x = brush.randomInt(width), y = GROUND_LINE + 7 + brush.randomInt(height - 12);
      brush.put(x, y, COLOR.moundDark); brush.put(x + 1, y, COLOR.burrow); brush.put(x + 1, y + 1, COLOR.moundLight);
    }
  };

  // Pedra: matacões redondos encaixados, lisos demais para as unhas
  const paintBoulders = (brush) => {
    const cellAt = createCells(brush, 30, 22), stone = [COLOR.rockDark, COLOR.rock, COLOR.rockLight];
    for (let x = 0; x < brush.width; x++) for (let y = GROUND_LINE; y < brush.height; y++) {
      const { across, down, tone, edge } = cellAt(x, y), bulge = across * 1.1 - down * 1.5;
      const face = edge < 3 && bulge < 0 ? COLOR.rockDark : ramp(x, y, 1.1 + bulge + (tone - 0.5) * 0.7, stone, 0.3);
      brush.put(x, y, y < GROUND_LINE + 2 ? COLOR.rockLight : edge < 1.7 ? COLOR.soilDeep : face);
    }
  };

  // Chão que o meteoro cozinhou: cinza por cima, placas de vidro escuro embaixo e brasa em uma ou outra fresta. No fundo vira terra de novo
  const paintScorch = (brush) => {
    const { width, height } = brush, cellAt = createCells(brush, 24, 15), noise = createNoise(brush, [64, 32]);
    const stubble = grassHeights(brush, ['0010', '0', '02', '100', '0003', '00']);
    for (let x = 0; x < width; x++) for (let y = GROUND_LINE - stubble[x]; y < height; y++) {
      const { across, down, tone, edge } = cellAt(x, y), depth = y - GROUND_LINE, cloud = noise(x, y), heat = cloud * 1.7 - depth / 40;
      const face = across * 0.5 - down * 1.1 + tone * 0.8 - depth / 60, isEarth = BAYER[(y & 3) * 4 + (x & 3)] < (depth - 24) * 1.4;
      const crack = heat > 0.84 ? COLOR.fireLight : heat > 0.74 ? COLOR.fire : heat > 0.58 ? COLOR.fireDark : COLOR.charDark;
      const plate = edge < 1.5 ? crack : face > 0.6 ? COLOR.charLight : face > 0 ? COLOR.char : COLOR.charDark;
      const ash = depth < 0 ? COLOR.char : depth < 2 ? COLOR.cloudLight : depth < 3 + cloud * 5 ? COLOR.charLight : 0;
      brush.put(x, y, ash || (isEarth ? ramp(x, y, (depth - 34) / 26, [COLOR.soilDark, COLOR.soilDeep, COLOR.burrow], 0.5) : plate));
    }
  };

  // Parede do fundo das galerias: escura, com os mesmos redemoinhos da terra
  const paintBackWall = (brush) => {
    const { width, height } = brush, turn = (Math.PI * 2) / width, gloom = [COLOR.soilDeep, COLOR.soilDark, COLOR.soil];
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const eddy = Math.sin(x * turn * 2 + 2 * Math.sin(y * turn)) + Math.sin(y * turn * 3 + 1.6 * Math.sin(x * turn * 2));
      const level = eddy + 0.6 * Math.sin((x + y) * turn * 4);
      brush.put(x, y, isSwirl(level * 2.3, 0.1) ? COLOR.soil : ramp(x, y, 1 + level * 0.3, gloom, 0.5));
    }
    const stones = [COLOR.soilLight, COLOR.soil, COLOR.soilDeep];
    for (let i = 0; i < 46; i++) {
      paintLump(brush, brush.randomInt(width), 6 + brush.randomInt(height - 12), 2 + brush.randomInt(4), 1 + brush.randomInt(3), stones);
    }
  };

  // --- Enfeites que nascem sozinhos ---------------------------------------------------------------------
  // O mesmo lugar ganha uma coisa ou outra conforme o pedaço do mapa: campo, alto de torre, galeria verde ou terra queimada

  const CRATER_X = 5330; // onde o meteoro cai
  const isBurnt = (x) => x > CRATER_X - 330 && x < 8370;
  // Torres de cupim em que se sobe: [x, largura, altura do topo]. A segunda parte da cidade está de pé, menos a que caiu, em 2132
  const TOWERS = [
    [1560, 96, 152], [1768, 80, 204], [1948, 88, 238], [2132, 224, 98], [2480, 104, 208], [2700, 70, 190], [2880, 84, 150],
    [3120, 170, 342], [8736, 80, 176],
  ];
  const towerAt = (x) => TOWERS.find(([from, width]) => x >= from - 3 && x < from + width + 3);
  const isTower = (x, row) => { const tower = towerAt(x); return Boolean(tower) && -row > tower[2] - 40; };

  // Capim de semente: hastes que vergam, com a espiga clara na ponta e, às vezes, um vaga-lume pousado
  const paintSeedGrass = (pen, x, row) => {
    for (let i = 0, blades = 4 + pen.randomInt(5); i < blades; i++) {
      const tall = 9 + pen.randomInt(15), bend = pen.jitter(1.5) - 0.3;
      for (let k = 0; k < tall; k++) {
        const share = k / tall, column = x + i * 2 - blades + bend * share * share * 9;
        pen.put(column, row - k, share > 0.8 ? COLOR.leafLight : share > 0.35 ? COLOR.grass : COLOR.grassDark);
        if (share > 0.8 && k % 2) pen.put(column + 1, row - k, COLOR.grassLight);
      }
      const tip = x + i * 2 - blades + bend * 9;
      if (i === 2 && pen.chance(0.4)) { pen.put(tip, row - tall, COLOR.glowCore); pen.put(tip, row - tall - 1, COLOR.glow); }
    }
  };
  // Capim que o calor torceu: riscos de carvão com a ponta ainda acesa
  const paintBurntGrass = (pen, x, row) => {
    for (let i = 0; i < 4; i++) {
      const tall = 4 + pen.randomInt(9), bend = pen.jitter(1.6);
      for (let k = 0; k < tall; k++) {
        const color = k > tall - 2 && i % 2 ? COLOR.fire : k > tall * 0.6 ? COLOR.charLight : COLOR.char;
        pen.put(x + i * 3 - 5 + bend * (k / tall) ** 2 * 6, row - k, color);
      }
    }
  };
  // Lobeira: folhas largas de beirada ondulada e a fruta-do-lobo, redonda e clara como uma lua
  const paintWolfApple = (pen, x, row) => {
    for (const [across, up, radius] of [[-8, 6, 5], [7, 5, 5], [0, 11, 6], [-3, 5, 5]]) {
      pen.oval(x + across, row - up, radius * 1.3, radius * 0.8, (distance, side, down) => (
        Math.abs(down) < 0.16 ? COLOR.leafLight : side * 0.6 - down > 0.2 ? COLOR.leaf : COLOR.leafDark
      ));
    }
    for (let i = 0, fruits = 1 + pen.randomInt(2); i < fruits; i++) {
      paintLump(pen, x + pen.jitter(18), row - 5 - pen.randomInt(7), 2.6, 2.6, [COLOR.white, COLOR.grassLight, COLOR.leaf]);
    }
  };
  const taperAt = (k, tall) => Math.ceil((1 - k / tall) * 2.4); // largura de uma lasca, que afina até a ponta
  // Lascas de vidro que o impacto cravou no chão
  const paintGlass = (pen, x, row) => {
    const shards = [[-5, 7 + pen.randomInt(5), -0.35], [0, 11 + pen.randomInt(7), 0.12], [5, 6 + pen.randomInt(6), 0.45]];
    for (const [across, tall, lean] of shards) for (let k = 0; k < tall; k++) for (let i = 0, half = taperAt(k, tall); i < half; i++) {
      pen.put(x + across + lean * k + i, row - k, i === half - 1 ? COLOR.rockLight : i ? COLOR.charLight : COLOR.char);
    }
  };
  // Cupinzeirinho com uma ou duas janelas acesas; no alto das torres, é uma chaminé de barro
  const paintLittleMound = (pen, x, row, tall) => {
    const clay = [COLOR.moundDark, COLOR.mound, COLOR.moundLight];
    for (let k = -1; k < tall; k++) {
      const half = tall * 0.42 * (1 - Math.max(0, k / tall) ** 2) + 0.6;
      for (let i = -Math.round(half); i <= half; i++) pen.put(x + i, row - k, clay[i > half * 0.3 ? 2 : i > -half * 0.5 ? 1 : 0]);
    }
    for (let k = 2; k < tall - 3; k += 4) {
      pen.put(x + (k % 3) - 1, row - k, COLOR.glowCore); pen.put(x + (k % 3) - 1, row - k - 1, COLOR.glow);
    }
  };
  const paintEmberCrack = (pen, x, row) => {
    for (let i = -9, y = 1; i < 10; i++) {
      if (pen.chance(0.5)) y = clamp(y + pen.randomInt(3) - 1, 0, 3);
      pen.put(x + i, row + 1 + y, Math.abs(i) < 4 ? COLOR.fireLight : COLOR.fire); pen.put(x + i, row + 2 + y, COLOR.fireDark);
    }
  };
  // Flor-de-coco: o cogumelo do Cerrado que brilha a noite toda
  const paintGlowShroom = (pen, x, row, tall) => {
    const wide = Math.round(tall * 0.5) + 1;
    for (let k = 0; k < tall; k++) pen.put(x, row - k, k > tall - 4 ? COLOR.leafLight : COLOR.extra16);
    for (let i = -wide; i <= wide; i++) {
      const high = Math.round(Math.sqrt(1 - (i / (wide + 0.5)) ** 2) * wide * 0.8);
      for (let k = 0; k <= high; k++) {
        pen.put(x + i, row - tall - k + 1, k === 0 ? COLOR.glow : k === high || i > wide * 0.4 ? COLOR.glowCore : COLOR.leafLight);
      }
    }
  };
  const paintShrooms = (pen, x, row) => {
    const clump = [[0, 8 + pen.randomInt(6)], [-6, 4 + pen.randomInt(4)], [6, 3 + pen.randomInt(5)]];
    for (const [across, tall] of clump) paintGlowShroom(pen, x + across, row, tall);
  };
  const paintCinders = (pen, x, row) => {
    const tones = [COLOR.fire, COLOR.char, COLOR.charDark];
    for (let i = 0; i < 3; i++) paintLump(pen, x + i * 6 - 6, row - 1, 2 + pen.randomInt(3), 1 + pen.randomInt(2), tones);
  };
  // Raiz que desce do teto, com uma gota de luz na ponta; na terra queimada, um pingo de vidro derretido
  const paintDrip = (pen, x, row) => {
    if (towerAt(x) && row < -40) { // no arco das torres, barro que escorreu
      for (let k = 0, tall = 3 + pen.randomInt(6); k < tall; k++) for (let i = 0, half = taperAt(k, tall); i < half; i++) {
        pen.put(x + i, row + k, i === half - 1 ? COLOR.moundLight : COLOR.mound);
      }
      return;
    }
    const burnt = isBurnt(x), tall = burnt ? 5 + pen.randomInt(12) : 10 + pen.randomInt(26), sway = pen.random() * 6;
    for (let k = 0; k < tall; k++) {
      const column = x + (burnt ? 0 : Math.sin(k / 5 + sway) * (1 + k / 12)), half = burnt ? (1 - k / tall) * 3.4 : k < tall * 0.4 ? 1 : 0;
      for (let i = 0; i <= half; i++) {
        const [light, dark] = burnt ? [COLOR.charLight, COLOR.charDark] : [COLOR.soilLight, COLOR.log];
        pen.put(column + i, row + k, (burnt ? i > half - 1 : i) ? light : dark);
      }
    }
    pen.put(x + (burnt ? 0 : Math.sin(tall / 5 + sway) * (1 + tall / 12)), row + tall, burnt ? COLOR.fire : COLOR.glowCore);
  };
  // Na parede do fundo: raízes grossas com larvas que brilham como uma constelação, ou rachaduras em brasa
  const paintWallMarks = (pen, x, row) => {
    if (towerAt(x) && row < 0) return;
    const burnt = isBurnt(x), arms = burnt ? 5 : 3;
    for (let arm = 0; arm < arms; arm++) {
      let angle = pen.random() * Math.PI * 2, column = x, line = row;
      for (let k = 0, length = 26 + pen.randomInt(30); k < length; k++) {
        angle += pen.jitter(burnt ? 1.3 : 0.5); column += Math.cos(angle); line += Math.sin(angle) * 0.8;
        if (burnt) pen.put(column, line, k < 9 ? COLOR.fire : COLOR.fireDark);
        else {
          pen.put(column, line, COLOR.soilDark); pen.put(column, line + 1, COLOR.soilDeep);
          if (k % 9 === 4) { pen.put(column, line - 1, COLOR.glowCore); pen.put(column + 1, line - 1, COLOR.glow); }
        }
      }
    }
  };

  // Lado de dentro das torres: barro no escuro, com as galerias dos cupins e uma luzinha perdida
  const paintInside = (pen, x, row) => {
    if (!towerAt(x) || row > 0) return;
    for (let i = 0; i < 9; i++) for (let k = -96; k < 96; k++) {
      const column = Math.floor(x / 8) * 8 + i, line = row + k, wave = cloudAt(column * 0.8, line * 0.55 + column * 0.1);
      const vein = Math.abs(wave - 0.42);
      pen.put(column, line, vein < 0.012 ? COLOR.mound : vein < 0.03 ? COLOR.moundDark : wave > 0.42 ? COLOR.soilDeep : COLOR.burrow);
      if (vein < 0.02 && grain(column, line) > 0.985) { pen.put(column, line, COLOR.glowCore); pen.put(column, line + 1, COLOR.extra16); }
    }
  };

  const trims = [
    { on: 'back', every: 8, reach: 9, room: 24, paint: paintInside },
    { on: 'top', every: 47, odds: 0.72, reach: 20, paint: (pen, x, row) => {
      if (isTower(x, row)) paintLittleMound(pen, x, row, 6 + pen.randomInt(7));
      else (isBurnt(x) ? paintBurntGrass : paintSeedGrass)(pen, x, row);
    } },
    { on: 'top', every: 176, odds: 0.6, reach: 24,
      paint: (pen, x, row) => { if (!isTower(x, row)) (isBurnt(x) ? paintGlass : paintWolfApple)(pen, x, row); } },
    { on: 'top', every: 118, odds: 0.55, reach: 14, paint: (pen, x, row) => {
      if (isBurnt(x)) paintEmberCrack(pen, x, row);
      else if (!isTower(x, row)) paintLittleMound(pen, x, row, 8 + pen.randomInt(8));
    } },
    { on: 'top', every: 23, odds: 0.45, reach: 6, paint: (pen, x, row) => { // flores que só abrem de noite; na terra queimada, pedrinhas
      if (isBurnt(x)) { paintLump(pen, x, row, 1.6, 1, [COLOR.rockLight, COLOR.charLight, COLOR.charDark]); return; }
      if (isTower(x, row)) return;
      for (const [dx, dy] of CROSS) pen.put(x + dx, row - 2 + dy, COLOR.white);
      pen.put(x, row - 2, COLOR.bloomCore); pen.put(x, row, COLOR.grassDark);
    } },
    { on: 'floor', every: 58, odds: 0.66, room: 40, reach: 16, paint: (pen, x, row) => {
      (isBurnt(x) ? paintCinders : paintShrooms)(pen, x, row);
    } },
    { on: 'floor', every: 9, odds: 0.75, reach: 7, paint: (pen, x, row) => {
      const [light, dark] = isBurnt(x) ? [COLOR.charLight, COLOR.char] : [COLOR.extra16, COLOR.leaf];
      for (let i = 0, wide = 3 + pen.randomInt(6); i < wide; i++) {
        pen.put(x + i, row, light); pen.put(x + i, row + 1, dark);
        if (pen.chance(0.4)) pen.put(x + i, row + 2, dark);
      }
    } },
    { on: 'roof', every: 33, odds: 0.74, reach: 10, room: 34, paint: paintDrip },
    { on: 'back', every: 132, odds: 0.8, reach: 60, room: 64, paint: paintWallMarks },
  ];

  return {
    createNoise, createCells, cloudAt, ramp, fingerAt, pointOn,
    tones: Object.fromEntries(Object.entries(night).map(([name, hex]) => [name, always(hex)])),
    layers: [
      { name: 'ema', parallax: 0.012, climb: 0.006, width: 960, height: 244, top: 464, liftShare: 0.9, seed: 22, paint: paintEma },
      { name: 'galaxia', parallax: 0.012, climb: 0.006, width: 960, height: 280, top: 300, liftShare: 0.9, seed: 21, paint: paintGalaxy },
      { name: 'serras', parallax: 0.05, width: 960, height: 120, top: 116, liftShare: 0.6, seed: 33, paint: paintSerras },
      PLAIN,
      { name: 'cidade', parallax: 0.3, width: 1360, height: 210, top: 168, liftShare: 0.2, seed: 77, paint: paintCity },
      {
        name: 'capim', parallax: 0.52, width: 1080, height: 260, top: 40, liftShare: 0, seed: 5, below: 'burrow',
        paint: paintTallGrass, animate: waveGrass,
      },
    ],
    trims, crater: { x: CRATER_X }, isBurnt, towers: TOWERS,
    soil: { width: 1120, height: 470, seed: 90, paint: paintEarth },
    wood: { width: 512, height: 380, seed: 14, paint: paintClay },
    stone: { width: 360, height: 220, seed: 6, paint: paintBoulders },
    sand: { width: 768, height: 120, seed: 31, paint: paintScorch },
    wall: { width: 256, height: 256, seed: 12, paint: paintBackWall },
    edges: {
      floor: [COLOR.soilLight, COLOR.soilLight, COLOR.soil], roof: [COLOR.soilDeep, COLOR.soilDark], side: [COLOR.soilLight, COLOR.soil],
    },
    edgesOf: {
      madeira: {
        floor: [COLOR.moundLight, COLOR.mound], roof: [COLOR.moundDark, COLOR.moundDark],
        side: [COLOR.moundLight, COLOR.mound, COLOR.mound],
      },
      areia: { floor: [COLOR.charLight, COLOR.char], roof: [COLOR.charDark], side: [COLOR.charLight, COLOR.char] },
    },
  };
})();
