/* =====================================================================================================
   MATA DOS CIPÓS, ENGENHOCAS: o que só existe nesta fase. A maior parte só desenha; ninguém aqui machuca
   ===================================================================================================== */

const ENGENHOCAS_MATA = (() => {
  // Um ponto na tela que ignora o escuro da gruta: luzinha, pó de madeira
  const glint = (frame, x, y, color) => {
    const column = Math.round(x), row = Math.round(y);
    if (column < 0 || row < 0 || column >= frame.width || row >= frame.height) return;
    frame.pixels[row * frame.width + column] = color; frame.shade[row * frame.width + column] = 0;
  };
  const seat = ({ x, y, on, up = 0 }, ground) => y ?? standHeight(ground, { x, on, up });

  // No feixe de luz a terra escura fica esverdeada, da cor do sol que passou pelas folhas: um tom na beirada e outro, mais claro, no miolo
  let beamTables = null;
  const beamTones = () => {
    if (beamTables) return beamTables;
    beamTables = [new Uint8Array(256), new Uint8Array(256)];
    for (const [dark, soft, bright] of [['burrow', 'glow', 'glowCore'], ['soilDeep', 'glow', 'glowCore'],
      ['soilDark', 'glowCore', 'extra5']]) {
      beamTables[0][COLOR[dark]] = COLOR[soft];
      beamTables[1][COLOR[dark]] = COLOR[bright];
    }
    return beamTables;
  };

  // Cipós que seguram gente: corda grossa e verde com folhas; o que balança tem uma flor vermelha na ponta, o parado, um broto
  const FLOWER = ['...rr.rr...', '..rRRrRRr..', '..rRRRRRr..', '.rrRRyRRrr.', 'rRRRyYyRRRr', 'rRRyYYYyRRr', 'rRRRyYyRRRr', '.rrRRyRRrr.',
    '..rRRRRRr..', '..rRRrRRr..', '...rr.rr...'];
  const VINE_LEAF = [0, 3, 5, 6, 4, 2]; // quantos pontos tem cada linha da folha, de cima para baixo
  const drawRope = (frame, { lens, time, world: { hero } }, { x, top, bottom, lean, swing }) => {
    const first = lens.row(top), last = lens.row(bottom), held = hero.vine?.x === x ? 2.4 : 1,
      tones = [COLOR.extra8, COLOR.leaf, COLOR.leafLight, COLOR.leaf, COLOR.leafDark, COLOR.extra8];
    const columnAt = (row) => {
      const along = (row - first) / Math.max(1, last - first);
      return Math.round(lens.column(x) + (lean ?? 0) * along + Exact.sin(time * 1.6 + along * 3 + x) * along * 2.2 * held);
    };
    for (let row = Math.max(0, first); row < Math.min(frame.height, last); row++) {
      const column = columnAt(row), turn = (row - first) % 8;
      for (let i = 0; i < 6; i++) frame.set(column - 2 + i, row, i > 0 && i < 5 && (turn + i) % 8 < 2 ? COLOR.leafDark : tones[i]);
      const place = (row - first) % 17 - 5, isRight = ((row - first) / 17) & 1; // uma folha a cada 17 linhas, ora de um lado, ora do outro
      for (let k = 0; k < (VINE_LEAF[place] ?? 0); k++) {
        const under = k > 3 ? COLOR.leafDark : COLOR.leaf;
        frame.set(column + (isRight ? 4 + k : -3 - k), row - (k >> 2), place < 2 ? COLOR.leafLight : under);
      }
    }
    if (last < 0 || last > frame.height + 6) return;
    const foot = columnAt(last - 1), petals = swing ? { r: COLOR.bloom, R: COLOR.hatRed, y: COLOR.bloomCore,
      Y: COLOR.white } : { r: COLOR.leafLight, R: COLOR.leaf, y: COLOR.bloomCore, Y: COLOR.bloomCore };
    FLOWER.forEach((line, j) => [...line].forEach((letter, i) => {
      if (letter !== '.' && (swing || (j > 2 && j < 8 && i > 2 && i < 8))) frame.set(foot - 4 + i, last - 4 + j, petals[letter]);
    }));
  };

  // Lama: corpo mole que escurece para baixo, com reflexos compridos e mansos; o barro do fundo fica encharcado, um tom mais escuro
  let soakedTones = null;
  const soaked = () => {
    if (soakedTones) return soakedTones;
    soakedTones = new Uint8Array(256);
    for (const [dry, wet] of [['extra9', 'log'], ['extra10', 'soilDark'], ['extra11', 'soilDeep'], ['soil', 'soilDark'],
      ['rock', 'extra10'], ['rockDark', 'extra11'], ['logLight', 'log']]) soakedTones[COLOR[dry]] = COLOR[wet];
    return soakedTones;
  };
  const paintMire = (frame, { x, width, height, beds }, lens, time) => {
    const left = lens.column(x), top = lens.row(height), body = [COLOR.logDark, COLOR.soilDeep, COLOR.burrow], wet = soaked();
    for (let i = Math.max(0, -left); i < Math.min(width, frame.width - left); i++) {
      if (beds[i] >= height) continue;
      const foot = Math.min(frame.height, lens.row(beds[i]) + SINK + 1 + Math.round(1 + Exact.sin(i * 0.3))); // cobre também os pés
      const shine = Exact.sin(i * 0.19 + time * 0.8) + Exact.sin(i * 0.07 - time * 0.5);
      const roll = Exact.sin(i * 0.13 + time * 0.35) * 0.22 + Exact.sin(i * 0.05 - time * 0.2) * 0.2;
      const toneAt = (row, depth) => {
        if (depth === 0) return shine > 0.5 ? COLOR.logLight : COLOR.log;
        if (depth === 1) return shine > 1 ? COLOR.log : COLOR.soilDark;
        const gleam = Exact.sin(i * 0.085 + depth * 1.9 + time * 0.45) * Exact.sin(depth * 2.3 + 0.7);
        return depth < 13 && gleam > 0.82 ? COLOR.soilDark : ramp(x + i, row, depth / 12 + roll, body, 0.7);
      };
      for (let row = Math.max(0, top); row < foot; row++) frame.set(left + i, row, toneAt(row, row - top));
      const seep = 28 * Math.min(1, (Math.min(i, width - 1 - i) - 2) / 18) + grain(i, 4) * 4; // até onde a água desce no barro
      for (let row = Math.max(0, foot); row < Math.min(frame.height, foot + seep); row++) {
        const at = row * frame.width + left + i;
        frame.pixels[at] = wet[frame.pixels[at]] || frame.pixels[at];
      }
    }
  };
  // Bolha que incha na tona e estoura em quatro pingos; "age" vai de 0 a 1
  const paintBubble = (frame, column, row, size, age) => {
    if (age > 0.86) {
      const burst = (age - 0.86) / 0.14;
      for (const side of [-1, 1]) for (const far of [0.6, 1.2]) {
        frame.set(column + Math.round(side * far * (2 + burst * 6)), row - Math.round(Exact.sin(burst * 2.8) * 7 / far), COLOR.log);
      }
      return;
    }
    const radius = size * smoothstep(age * 1.4);
    for (let i = -Math.ceil(radius); i <= radius; i++) for (let k = 0; k <= radius; k++) {
      const far = Exact.hypot(i, k);
      if (far > radius) continue;
      frame.set(column + i, row - k, far > radius - 1 ? COLOR.log : i < 0 && k > radius * 0.4 ? COLOR.logLight : COLOR.logDark);
    }
  };
  // Saúva andando para a direita, em dois passos, com a carga em cima: d, l e L são os tons dela, do escuro para o claro
  const LOAD = ['..ddd....', '.dlLLd...', '..dlld...', '....k....'];
  const ANT = [[...LOAD, 'kk.kk.kk.', '.kkkkkkk.', '.k..k..k.'], [...LOAD, 'kk.kk.kk.', '.kkkkkkk.', 'k..k..k..']];
  const LEAF_PIECE = { d: 'leafDark', l: 'leaf', L: 'leafLight' }, PETAL = { d: 'hatRed', l: 'bloom', L: 'white' };

  const FLOATING = [['.lLl.', 'dddd.'], ['.oq.', 'qqqq']]; // as folhas que boiam
  const FLOATING_TONES = { l: 'leaf', L: 'leafLight', d: 'leafDark', o: 'fungus', q: 'ticoRust' };

  return {
    // O que se vê da lama: a poça mesmo é do motor. "y" é a altura da tona
    mataLama: {
      front: true,
      create: ({ x, y, width }, ground) => ({
        x, width, height: y, beds: Array.from({ length: width }, (_, i) => standHeight(ground, { x: x + i, on: y + 8 })),
      }),
      draw: (frame, item, { lens, time }) => {
        paintMire(frame, item, lens, time);
        const { x, width, height } = item, row = lens.row(height);
        for (let n = 0; n < 4; n++) { // cada bolha nasce num lugar, no seu compasso
          const beat = time / (2.6 + grain(n + x, 2) * 2.4) + grain(n, 5), place = 0.16 + 0.68 * grain(Math.floor(beat) + n * 7, x);
          paintBubble(frame, lens.column(x + place * width), row, 2.4 + grain(n, 8) * 2.6, beat % 1);
        }
        FLOATING.forEach((shape, n) => shape.forEach((line, j) => [...line].forEach((letter, i) => {
          if (letter === '.') return;
          const place = width * (0.3 + n * 0.42) + Exact.sin(time * 0.4 + n * 2) * 4;
          frame.set(lens.column(x + place) + i, row - 1 + j, COLOR[FLOATING_TONES[letter]]);
        })));
      },
    },

    mataCipos: {
      create: ({ x = 0, width }) => ({ x, width, height: 0 }),
      draw: (frame, _, stage) => {
        for (const vine of stage.world.ground.vines) {
          const column = stage.lens.column(vine.x);
          if (column > -110 && column < frame.width + 110) drawRope(frame, stage, vine);
        }
      },
    },

    // Fachada desenhada que não herda o escuro do oco que ela esconde. "room": [esquerda, direita, piso, teto], a partir do pé do desenho
    mataFachada: {
      ...GADGETS.cover,
      front: true,
      draw: (frame, item, { lens }) => {
        const picture = SPRITES[item.sprite], left = lens.column(item.x), top = lens.row(item.height) + 1 - picture.height,
          gone = item.clear * 16, dither = BAYER;
        const { pixels, shade, width } = frame, right = Math.min(picture.width, width - left),
          low = Math.min(picture.height, frame.height - top);
        for (let y = Math.max(0, -top); y < low; y++) for (let x = Math.max(0, -left), from = y * picture.width,
          to = (top + y) * width + left, turn = (y & 3) * 4; x < right; x++) {
          const color = picture.pixels[from + x];
          if (color && dither[turn + (x & 3)] >= gone) { pixels[to + x] = color; shade[to + x] = 0; }
        }
      },
    },

    // Fio de serragem que escorre de um buraco, com o montinho que ela já fez no chão
    mataSerragem: {
      front: true,
      create: ({ x, y, on, up, tall = 26 }, ground) => ({ x: x - 8, width: 16, height: seat({ x, y, on, up }, ground), tall }),
      draw: (frame, { x, height, tall }, { lens, time }) => {
        const column = lens.column(x) + 8, floor = lens.row(height), tones = [COLOR.canaryLight, COLOR.nestLight, COLOR.nest];
        for (let i = -7; i <= 7; i++) for (let k = 0; k < 4 - Math.abs(i) * 0.55 + grain(i, 3); k++) glint(frame, column + i, floor - k,
          tones[(i + k + 20) % 3]);
        for (let n = 0; n < 13; n++) {
          const fall = wrap(time * (0.75 + grain(n, 2) * 0.5) + n / 13, 1), drift = Exact.sin(time * 2 + n) * fall * 2;
          glint(frame, column + (grain(n, 9) - 0.5) * 5 + drift + fall * 2, floor - tall * (1 - fall * fall), tones[n % 3]);
        }
      },
    },

    // Feixe de luz que entra por um buraco do teto e clareia a gruta: de (y) até "tall" px acima, com "beam" px de largura no alto.
    // "well" é o poço por onde ele desce, [parede esquerda, parede direita, altura em que o poço se abre na gruta]: a luz não
    // atravessa a terra
    mataFeixe: {
      front: true,
      create: ({ x, y, tall, well, beam = 40, lean = 0.12 }) => ({ x: x - beam * 2, width: beam * 4, height: y, tall, well, beam, lean }),
      draw: (frame, { x, width, height, tall, well, beam, lean }, { lens, time }) => {
        const top = lens.row(height + tall), foot = lens.row(height), middle = lens.column(x + width / 2),
          breath = 0.92 + 0.08 * Exact.sin(time * 0.8);
        const { pixels, shade, width: across } = frame, dither = BAYER, [soft, bright] = beamTones(), mouth = lens.row(well[2]);
        for (let row = Math.max(0, top); row < Math.min(frame.height, foot); row++) {
          const along = (row - top) / tall, half = beam * (0.5 + along * 0.42), center = middle - lean * (row - top),
            power = breath * (1.25 - along * 0.75) * 17;
          const edge = half * 0.45, turn = (row & 3) * 4, isWell = row < mouth, near = isWell ? lens.column(well[0]) : 0,
            far = isWell ? lens.column(well[1]) - 1 : across - 1;
          for (let column = Math.max(0, near, Math.round(center - half)), end = Math.min(across - 1, far,
            Math.round(center + half)); column <= end; column++) {
            const at = row * across + column, inside = column < center ? column - center + half : center + half - column;
            const level = (inside < edge ? inside / edge : 1) * power - dither[turn + (column & 3)], color = pixels[at];
            if (level <= 0) continue;
            shade[at] = level > 6 || shade[at] < 1 ? 0 : 1;
            if (soft[color]) pixels[at] = level > 9 ? bright[color] : soft[color];
          }
        }
        for (let n = 0; n < 9; n++) { // poeira que sobe na luz
          const rise = wrap(grain(n, 1) + time * (0.03 + grain(n, 2) * 0.05), 1), row = foot - rise * tall;
          if (Exact.sin(time * 1.3 + n * 2) < -0.3) continue;
          const aside = (grain(n, 6) - 0.5) * beam * (1.5 - rise * 0.7) + Exact.sin(time * 0.7 + n) * 4;
          glint(frame, middle - lean * (row - top) + aside, row, n % 3 ? COLOR.haze : COLOR.spark);
        }
      },
    },

    // Morador que nota o tatu, como os vizinhos do campo. "y" é a altura do pé no mundo, para quem fica pendurado
    mataMorador: {
      ...GADGETS.campoVizinho,
      create: ({ near = 130, ...spec }, ground) => (
        { ...GADGETS.campoVizinho.create({ near, ...spec }, ground), height: seat(spec, ground) }
      ),
    },

    // Trilha de saúvas pelo chão, de "x" até "x + width" ("pace" negativo: ao contrário). Quase todas levam um pedaço de folha; uma ou
    // outra, uma pétala, e algumas voltam de mãos vazias
    mataSauvas: {
      create: ({ x, width, on, count = 11, pace = 13 }, ground) => {
        const tops = Array.from({ length: width }, (_, i) => standHeight(ground, { x: x + i, on }));
        return { x, width, height: tops[0], tops, count, pace };
      },
      draw: (frame, { x, width, tops, count, pace }, { lens, time }) => {
        for (let n = 0; n < count; n++) {
          const along = wrap((n / count) * width + time * pace + grain(n, 7) * 9, width), i = Math.floor(along),
            column = lens.column(x + i), row = lens.row(tops[i]) - 5, step = Math.floor(along / 2) & 1;
          const load = n % 5 === 4 ? null : n % 7 === 2 ? PETAL : LEAF_PIECE;
          ANT[step].forEach((line, j) => [...line].forEach((letter, k) => {
            if (letter === '.' || (j < 4 && !load)) return;
            const sway = j < 3 ? step : 0, across = pace > 0 ? k - 4 + sway : 4 - k - sway;
            frame.set(column + across, row + j, letter === 'k' ? COLOR.ticoDark : COLOR[load[letter]]);
          }));
        }
      },
    },

    // Só marca onde pende uma cortina de samambaias: quem a desenha é o ar da fase, porque ela passa na frente até da terra
    mataCortina: { create: ({ x, y, width }) => ({ x, width, height: y }), draw: () => {} },

    // Vaga-lumes: dão voltas em torno de um ponto e acendem um de cada vez. Com "into" [x, y], vão um a um até ali e somem lá dentro
    mataVagalumes: {
      front: true,
      create: ({ x, y, on, up, count = 6, spread = 24, into = null }, ground) => (
        { x: x - spread, width: spread * 2, height: seat({ x, y, on, up }, ground), count, spread, into }),
      draw: (frame, { x, height, count, spread, into }, { lens, time }) => {
        for (let n = 0; n < count; n++) {
          const own = grain(n + x, 5) * 40, turn = time * (0.5 + grain(n, 8) * 0.5) + own,
            trip = into ? wrap(time / 4.5 + n / count, 1) : 0, along = smoothstep(trip * 1.15);
          const px = x + spread + Exact.cos(turn) * spread * (0.4 + 0.6 * grain(n, 3)) * (1 - along * 0.85),
            py = height + Exact.sin(turn * 1.7) * spread * 0.6 * (1 - along * 0.8);
          const at = into ? [lerp(px, into[0], along), lerp(py, into[1], along)] : [px, py],
            glow = into ? (trip < 0.9 ? 1 : 0) : Exact.sin(time * 1.9 + own) * 0.5 + 0.5;
          if (glow < 0.25) continue;
          const column = lens.column(at[0]), row = lens.row(at[1]);
          if (glow > 0.6) for (const [i, j] of CROSS) glint(frame, column + i, row + j, COLOR.lampGlow);
          glint(frame, column, row, COLOR.lampCore);
        }
      },
    },
  };
})();
addGadgets(ENGENHOCAS_MATA);
