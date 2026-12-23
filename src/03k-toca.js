// --- Toca ---------------------------------------------------------------------------------------------
// A casa do tatu, por trás das telas do menu.
//   planBurrow    onde fica cada coisa, para qualquer tamanho de tela. "floorY" é a linha em que o tatu pisa
//   burrowParts   as partes da pintura, na ordem em que se fazem. A toca inteira demora: quem chama a pinta aos poucos e a guarda
// "C" é a tabela de cores.

// Fechado numa função porque são dezenas de objetos e pinceladas que só a toca usa
const { planBurrow, burrowParts } = (() => {
  // --- Objetos ---
  const DEN = deepFreeze({
    // lampião de vaga-lumes, pote d'água com a cuia emborcada, pilão e buquê de capim-dourado
    ...sideBySide(`
      lantern              waterJar                mortar          goldenGrass
      .......#####.......  .........####.........  ..........###.  ..P....P...P..
      ......#.....#......  .......##bBBB##.......  .........#bBB#  .PSP..PSP.PSP.
      .....#.......#.....  ......#kbbBBBBS#......  .........#bBB#  P.s.PP.s..Ps..
      .....#.......#.....  .....#kkbbbBBBBB#.....  .........#kbB#  SP.s.PP.s.s..P
      ....###########....  ....##############....  ........#bB##.  .s..s.s.s.s.PS
      ...#kbbbbBBBBBB#...  ....#ddmmmmmmmmll#....  .#######bB##..  ..s.s.s.s.s.s.
      ...#kkbbbbbBBBB#...  .....############.....  #bBBBBB#bB#B#.  ...s.ss.s.ss..
      ....###########....  ....#dddmmmmmmmll#....  #k######bB#B#.  ....s.s.ss.s..
      ....#sSsSsSsSS#....  ..##dddmmmmmmmmmll##..  #kkbbbb##bBB#.  ....sasssss...
      ...#onyyyyyyyyw#...  .#ddddmmmmmmmmmmmmll#.  #kkbbbbbbBBB#.  ...#########..
      ..#onyyyyyyyyyyw#..  #ddddmmmmmmmmmmmmmmll#  .#kkbbbbBBB#..  ...#dmmmmll#..
      .#onyyycyyyyyyyww#.  #ddSdmmSmmmSmmmSmmmSl#  .#kkbbbbBBB#..  ....#dmmml#...
      .#nyyycccyyyyyyyw#.  #dSdSmSmSmSmSmSmSmSmS#  ..#kkbbbBB#...  ....#rrrrr#...
      .#nyyyycyyyycyyyw#.  #SddmSmmmSmmmSmmmSmml#  ..#kkbbbBB#...  ...#dmmmmll#..
      .#nyyyyyyyycccyyw#.  #dddddmmmmmmmmmmmmmml#  .#kkbbbbBBB#..  ...#ddmmmml#..
      .#nyycyyyyyycyyyy#.  #dddddmmmmmmmmmmmmmml#  #kkbbbbbbBBB#.  ....#dddmm#...
      .#nycccyyyyyyyyyy#.  #ddddddmmmmmmmmmmmmmm#  #kkbbbbbbBBB#.  .....#####....
      .#nyycyyyycyyyyyy#.  .#dddddmmmmmmmmmmmmm#.  #kkkbbbbbbBB#.  -
      .#onyyyyycccyyyyn#.  .#ddddddmmmmmmmmmmmm#.  .###########..  -
      .#onyyyyyycyyGyyn#.  ..#ddddddmmmmmmmmmm#..  -               -
      .#oongyyyyygGyGnn#.  ...#dddddddmmmmmmm#...  -               -
      .#oegggyGygGgGGno#.  ....#dddddddmmmmm#....  -               -
      ..#oeegggggGggno#..  .....############.....  -               -
      ...#ooeegeggooo#...  -                       -               -
      ....###########....  -                       -               -
    `),
    // moringa, pequi em conserva, cabaça, cuias, chapéu de palha e cesto de pequis
    ...sideBySide(`
      clayPot       pequiJar    gourd       bowls         strawHat               basket
      ...######...  .########.  ....##....  ..########..  ..........#..........  .......##..##.........
      ..#dmmmll#..  .#kbbBBB#.  ...#BB#...  .#dmmmmmll#.  .........#.#.........  ....##pPP##GG##.##....
      ...#dmml#...  .########.  ...####...  ..#dmmmll#..  ......#######........  ..##gGpPPpPPgGG#PP##..
      ..##dmml##..  ..#vvvw#..  ..#asSS#..  .##########.  .....#assSSSS##......  .#gGGgpppPPPpgGpPPPG#.
      .#ddmmmmll#.  .#vpPPpw#.  ..#asSS#..  #kbbbbbBBBB#  ....#asssSSSSSS#.....  .####################.
      #ddmmmmmmll#  #vqpPqpPw#  ...#sS#...  .#kbbbbbBB#.  ....#aasssSSSSS#.....  #aSsaSsaSsaSsSaSsSaSS#
      #dmSmmSmmSl#  #vpqpPPqw#  ..#rrrr#..  ..#kkbbbb#..  ....#aassssSSSS#.....  .####################.
      #dSmSSmSSmS#  #vPpqpPpw#  .#aassSS#.  ...######...  ....#RRrrrrrrrr#.....  .#asSasSasSasSasSaSS#.
      #ddmmmmmmml#  #vqpPpqPv#  #aasssSSS#  -             .####RRRrrrrrrr####..  .#sSasSasSasSasSasSs#.
      #dddmmmmmml#  #vqqpqppv#  #aassssSS#  -             #aasassssssSsSSSSSS#.  .#aassassassassSssSs#.
      .#dddmmmmm#.  .#vqqqqv#.  #aassssSS#  -             #aaasasssssssSsSSSSS#  ..#asSasSasSasSasSs#..
      ..#ddddmm#..  ..######..  #aaasssss#  -             .##aaaasasssssssss##.  ..#aasSasSasSasSass#..
      ...######...  -           .#aaasss#.  -             ...###aaaaaass####...  ...#aaassassassass#...
      -             -           ..######..  -             ......########.......  ....##############....
    `),
  });

  // Pintura rupestre em ocre na parede: um tatu e o sol, como nas lapas do Cerrado
  const ROCK_ART = [
    '............................x....',
    '.........................x.....x.',
    '.......xxxxxx..............xxx...',
    '.....xx.xx.xxxx...........xxxxx..',
    '....xxx.xx.xx.xxx..x....x.xxxxx.x',
    '...xxx.xx.xxx.xxxxxxx.....xxxxx..',
    '...xxx.xx.xx.xxxxxxxxx.....xxx...',
    'x..xx.xxx.xx.xxxxxx......x.....x.',
    'xxxxx.xx.xxx.xxxx...........x....',
    '....xxxxxxxxxxxx.................',
    '....xx..x...xx.x.................',
    '...xx...x....x.xx................',
  ];

  // Chama "paint" para cada letra de um desenho
  const eachLetter = (rows, paint) => rows.forEach((row, y) => [...row].forEach((letter, x) => {
    if (letter !== '.') paint(letter, x, y);
  }));

  // --- Planta: onde fica cada coisa ---
  // O palco (tatu, rede, prateleira, lampião) ocupa a metade esquerda; com o celular em pé, a largura toda. O resto é
  // parede escura e lisa, para os painéis
  const planBurrow = ({ width, height, floorY: floorLine }) => {
    const floorY = Math.round(floorLine), portrait = height > width, stage = portrait ? width : Math.round(width / 2);
    const unit = clamp(Math.min(stage / 320, floorY / 262), 0.5, 1.15); // tamanho das peças que esticam
    const at = (u, v) => ({ x: Math.round(stage * u), y: Math.round(floorY * v) }); // frações do palco e da altura do piso
    return {
      width, height, floorY, portrait, stage, unit,
      ceiling: Math.round(lerp(12, 21, unit)),
      hero: at(0.62, 1), // eixo do tatu, em cima do tapete
      lamp: at(0.76, 0.36), // centro do vidro do lampião
      window: { ...at(0.185, 0.345), radius: Math.round(38 * unit) },
      shelf: { ...at(0.365, 0.48), length: Math.round(stage * 0.25) },
      hammock: { from: at(0.025, 0.6), to: at(0.45, 0.575), sag: Math.round(floorY * 0.13) },
      art: at(0.64, 0.62),
      jar: at(0.09, 0.985),
      mortar: at(0.215, 0.988),
      basket: at(0.89, 0.985),
    };
  };

  // --- Luz ---
  // A terra usa uma escada única de tons, do breu ao claro do lampião. As funções de luz devolvem o degrau, de 0 a 7;
  // textura e sombra só sobem ou descem um degrau, e por isso combinam com qualquer canto da toca
  const LADDER = ['ink', 'burrow', 'soilDeep', 'lampFar', 'lampMid', 'lampNear', 'lampGlow'];

  // Distância até a borda do buraco, negativa dentro da terra, com o contorno meio torto
  const depthInRoom = ({ width, floorY, ceiling }, x, y) => {
    const middle = floorY * 0.62, halfWidth = width / 2 - 6, halfHeight = middle - ceiling;
    const u = Math.abs(x - width / 2) / halfWidth;
    const v = y < middle ? (middle - y) / halfHeight : ((y - middle) / halfHeight) * 0.5;
    const rough = 2.8 * Math.sin(x / 23 + 1) + 1.8 * Math.sin(x / 9.7) + 0.8 * Math.sin(x / 4.1 + y / 5) + 2.2 * Math.sin(y / 15);
    return (1 - Math.cbrt(u * u * u + v * v * v)) * halfHeight + rough;
  };

  // Luz do lampião: o halo do vidro, os anéis de tom na parede e o resto, que apaga devagar. RINGS são os raios, em px
  const RINGS = [9, 32, 60, 94, 138, 200];
  const lampLevel = ({ lamp, unit }, x, y) => {
    const far = Math.hypot(x - lamp.x, (y - lamp.y) * 1.05);
    const ripple = (2.8 * Math.sin(x / 17 + y / 23) + 1.8 * Math.sin(x / 8.5 - y / 11)) * clamp((far - 20) / 25, 0, 1);
    const distance = far + ripple;
    let inner = 0;
    for (let i = 0; i < RINGS.length; i++) {
      const outer = RINGS[i] * (i ? lerp(unit, 1, 0.3) : 1);
      if (distance < outer) return 7 - i - (distance - inner) / (outer - inner);
      inner = outer;
    }
    return 0;
  };

  // Claridade sem o lampião: a janela aquece a parede em volta; o resto apaga devagar para fora do palco
  const ambientLevel = ({ stage, floorY, window }, x, y) => {
    const away = Math.hypot((x - stage * 0.5) / stage, (y - floorY * 0.55) / (floorY * 1.4));
    const spill = 3.35 - (Math.hypot(x - window.x, y - window.y) - window.radius) / (window.radius * 0.75);
    return Math.max(2.05 - 0.85 * smoothstep((away - 0.45) / 0.5), Math.min(3.1, spill));
  };

  // Tom de um degrau quebrado: faixa lisa, com pontilhado só na passagem para o próximo. "soft" é a fração que pontilha
  const BAYER4 = [0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5];
  const ramp = (x, y, level, tones, soft = 0.42) => {
    const value = clamp(level, 0, tones.length - 0.001), i = Math.floor(value), t = ((value - i - 1 + soft) / soft) * 16;
    return tones[i + 1 < tones.length && t > BAYER4[(y & 3) * 4 + (x & 3)] ? i + 1 : i];
  };

  // --- Pincel ---
  // Curva macia que passa por todos os pontos (Catmull-Rom). Devolve [x, y, avanço de 0 a 1]
  const curveThrough = (points) => {
    const last = points.length - 1, at = (i) => points[clamp(i, 0, last)];
    return points.slice(1).flatMap((_, i) => {
      const [p0, p1, p2, p3] = [at(i - 1), at(i), at(i + 1), at(i + 2)];
      const steps = Math.max(1, Math.ceil(Math.hypot(p2[0] - p1[0], p2[1] - p1[1]) * 1.6));
      return Array.from({ length: steps }, (__, k) => {
        const t = k / steps;
        const along = (axis) => 0.5 * (2 * p1[axis] + (p2[axis] - p0[axis]) * t
          + (2 * p0[axis] - 5 * p1[axis] + 4 * p2[axis] - p3[axis]) * t * t
          + (3 * p1[axis] - p0[axis] - 3 * p2[axis] + p3[axis]) * t * t * t);
        return [along(0), along(1), (i + t) / last];
      });
    });
  };

  // As pinceladas que todas as partes da toca usam. O sorteio é fixo: a toca sai sempre igual
  const createBrush = (raster, C, plan) => {
    const { lamp } = plan, rng = createRng(83);
    const tones = LADDER.map((name) => C[name]), rungOf = new Map(tones.map((color, i) => [color, i]));
    const put = (x, y, color) => raster.set(Math.round(x), Math.round(y), color);

    // Sobe ou desce degraus da terra já pintada. Não mexe em objetos nem passa do anel mais claro
    const shift = (x, y, steps) => {
      const column = Math.round(x), row = Math.round(y), rung = rungOf.get(raster.get(column, row));
      if (rung !== undefined) raster.set(column, row, tones[clamp(rung + steps, 0, Math.max(rung, tones.length - 2))]);
    };

    const line = (fromX, fromY, toX, toY, paint) => {
      const steps = Math.max(Math.abs(toX - fromX), Math.abs(toY - fromY), 1);
      for (let i = 0; i <= steps; i++) paint(lerp(fromX, toX, i / steps), lerp(fromY, toY, i / steps));
    };

    // Elipse cheia. "paint" recebe também "q", de 0 no centro a 1 na borda, e a posição (u, v), de -1 a 1
    const oval = (centerX, centerY, radiusX, radiusY, paint) => {
      for (let j = -Math.ceil(radiusY); j <= radiusY; j++) {
        for (let i = -Math.ceil(radiusX); i <= radiusX; i++) {
          const u = i / (radiusX + 0.3), v = j / (radiusY + 0.3), q = u * u + v * v;
          if (q <= 1) paint(centerX + i, centerY + j, q, u, v);
        }
      }
    };

    const stamp = (rows, x, y) => eachLetter(rows, (letter, i, j) => put(x + i, y + j, C[LEGENDS.den[letter]]));
    // Sombra do objeto na parede, para o lado oposto do lampião
    const shadow = (rows, x, y) => eachLetter(rows, (_, i, j) => shift(x + i + (x < lamp.x ? -3 : 3), y + j + 2, -1));

    // Madeira: o fio de luz (0), o corpo (1) e a sombra (2) têm cada um a sua rampa, do canto escuro ao claro
    const grain = [['logDark', 'log', 'logLight'], ['burrow', 'logDark', 'log'], ['burrow', 'burrow', 'logDark']]
      .map((names) => names.map((name) => C[name]));
    const lightOn = (x, y) => (
      Math.max(lampLevel(plan, x, y), ambientLevel(plan, x, y)) - Math.max(0, 1 - depthInRoom(plan, x, y) / 14)
    );
    const wood = (x, y, part, light = lightOn(x, y)) => (
      ramp(Math.round(x), Math.round(y), (light - 0.7) * 0.92, grain[part], 0.5)
    );
    const woodDisc = (centerX, centerY, radius, part, light) => {
      for (let j = -Math.ceil(radius); j <= radius; j++) {
        for (let i = -Math.ceil(radius); i <= radius; i++) {
          if (i * i + j * j > radius * radius + 0.3) continue;
          put(centerX + i, centerY + j, wood(centerX + i, centerY + j, part, light));
        }
      }
    };

    // Para que lado fica a luz num ponto: o do lampião, puxado para o alto e a direita
    const lightSide = (x, y) => {
      const away = Math.hypot(lamp.x - x, lamp.y - y) || 1;
      const sideX = ((lamp.x - x) / away) * 0.7 + 0.25, sideY = ((lamp.y - y) / away) * 0.7 - 0.45;
      const size = Math.hypot(sideX, sideY) || 1;
      return { sideX: sideX / size, sideY: sideY / size };
    };

    // Galho ou raiz roliça, que afina de "thickFrom" a "thickTo": sombra, corpo e um fio de luz do lado do lampião.
    // "fixedLight" ignora a luz da sala
    const limb = (points, thickFrom, thickTo, fixedLight) => {
      const path = curveThrough(points).map(([x, y, t]) => (
        { x, y, r: Math.max(0.5, lerp(thickFrom, thickTo, t) / 2), light: fixedLight ?? lightOn(x, y), ...lightSide(x, y) }
      ));
      for (const { x, y, r, light } of path) woodDisc(x, y, r, r > 1.2 ? 2 : 1, light);
      for (const { x, y, r, light, sideX, sideY } of path) {
        if (r > 1.2) woodDisc(x + sideX * 0.7, y + sideY * 0.7, r - 0.8, 1, light);
      }
      for (const { x, y, r, light, sideX, sideY } of path) {
        put(x + sideX * (r - 0.35), y + sideY * (r - 0.35), wood(x, y, 0, light));
      }
    };

    return { raster, C, rng, tones, int: (n) => Math.floor(rng() * n), put, shift, line, oval, stamp, shadow, wood, limb };
  };

  // --- Terra: paredes, teto, piso e subsolo ---
  const FLOOR_BACK = 9, FLOOR_FRONT = 7; // o piso é visto de cima: tantas linhas atrás e na frente do pé do tatu

  // Parede e teto. "seam" é a linha em que a parede encontra o piso
  const wallLevel = (plan, x, y, seam) => {
    const room = depthInRoom(plan, x, y), glow = lampLevel(plan, x, y);
    if (room < 0) return room > -1.4 ? Math.max(1.05, glow - 1.3) : 0.8 + room / 18; // a terra em volta do buraco
    const shade = 1.5 * Math.max(0, 1 - room / 19) + 0.9 * Math.max(0, 1 - (seam - y) / 9); // rente ao teto e ao piso
    return Math.max(glow, ambientLevel(plan, x, y)) - shade;
  };

  // Piso batido, com a poça de luz do lampião
  const floorLevel = (plan, x, y) => {
    const pool = Math.hypot((x - plan.lamp.x) / plan.unit, (y - plan.floorY) * 5);
    return Math.max(4.75 - pool / 40, ambientLevel(plan, x, y) + 0.7 * clamp(depthInRoom(plan, x, y) / 26, 0, 1));
  };

  // As colunas de "from" até antes de "to"
  const paintEarth = (brush, plan, from, to) => {
    const { height, floorY } = plan;
    for (let x = from; x < to; x++) {
      const seam = floorY - FLOOR_BACK + Math.round(Math.sin(x / 17) + 0.8 * Math.sin(x / 7 + 2));
      const lip = floorY + FLOOR_FRONT + Math.round(0.9 * Math.sin(x / 21 + 1) + 0.7 * Math.sin(x / 6)); // beirada do piso
      const fade = clamp((height - lip) * 0.55, 34, 200);
      const levelAt = (y) => {
        if (y < seam) return wallLevel(plan, x, y, seam);
        if (y < lip) return floorLevel(plan, x, y) - (y === seam ? 1 : 0);
        return y === lip ? 2.1 : 1.5 - ((y - lip) / fade) * 1.1; // corte da terra embaixo do piso, que escurece para baixo
      };
      for (let y = 0; y < height; y++) brush.put(x, y, ramp(x, y, levelAt(y), brush.tones));
    }
  };

  // Torrões: só a quina virada para a luz e a sombra do outro lado
  const paintClods = (brush, { width, height, floorY, stage, lamp, portrait }) => {
    const clod = (centerX, centerY, radiusX, radiusY) => {
      const angle = Math.atan2(lamp.y - centerY, lamp.x - centerX);
      const lightX = Math.cos(angle) * 0.6 + 0.3, lightY = Math.sin(angle) * 0.6 - 0.5;
      brush.oval(centerX, centerY, radiusX, radiusY, (x, y, q, u, v) => {
        const side = u * lightX + v * lightY;
        if (q > 0.5 && Math.abs(side) > 0.55) brush.shift(x, y, side > 0 ? 1 : -1);
      });
    };
    const spread = (left, right, top, bottom, step) => {
      for (let y = top; y < bottom; y += step * 0.72) {
        for (let x = left + brush.int(step); x < right; x += step * (0.7 + brush.rng() * 1.3)) {
          clod(Math.round(x), Math.round(y + brush.int(step * 0.6)), 2 + brush.int(4), 1 + brush.int(3));
        }
      }
    };
    spread(6, stage, 20, floorY - 14, 20);
    if (!portrait) spread(stage, width - 6, 28, floorY - 14, 42); // mais raros atrás dos painéis
    spread(4, width, floorY + 14, height, portrait ? 44 : 26);
  };

  const paintFloorSpecks = (brush, { width, floorY }) => {
    for (let i = 0; i < width / 9; i++) {
      const x = brush.int(width), y = floorY - 6 + brush.int(11), size = 1 + brush.int(3);
      for (let k = 0; k < size; k++) {
        brush.shift(x + k, y, 1);
        brush.shift(x + k - 1, y + 1, -1);
      }
    }
  };

  // Marcas de unha de quem cavou: três riscos paralelos. Cada uma é [posição no palco, altura, lado para que deitam]
  const CLAW_MARKS = [
    [0.6, 0.19, -1], [0.53, 0.7, 1], [0.93, 0.56, -1], [0.05, 0.8, 1], [1.24, 0.34, 1], [1.7, 0.6, -1], [1.5, 0.82, 1],
  ];
  const paintClawMarks = (brush, { width, stage, floorY }) => {
    for (const [u, v, side] of CLAW_MARKS) {
      const left = stage * u, top = floorY * v;
      if (left > width - 12) continue; // fora da tela em pé
      for (const [i, lag] of [[0, 1], [1, 0], [2, 1]]) { // os riscos de fora começam depois e são mais curtos
        for (let k = 0; k < 10 - lag * 2; k++) {
          const x = left + i * 4 + side * (k * 0.45 + k * k * 0.03), y = top + k + lag;
          brush.shift(x, y, -1);
          brush.shift(x + 1, y, 1);
        }
      }
    }
  };

  const paintRockArt = (brush, { art }) => {
    eachLetter(ROCK_ART, (_, x, y) => brush.put(art.x + x, art.y + y, brush.C.soil));
  };

  // --- Raízes ---
  const ceilingAt = (plan, x) => {
    let y = 0;
    while (y < plan.floorY && depthInRoom(plan, x, y) < 0) y++;
    return y;
  };

  // Raízes do teto. "u" é a posição no palco; "reach", o comprimento em fração da altura; "sway", o balanço para o lado
  const ROOTS = deepFreeze([
    { u: 0.035, reach: 0.27, thick: 5, sway: 7, hairs: 3 }, { u: 0.475, reach: 0.13, thick: 3, sway: -6, hairs: 2 },
    { u: 0.545, reach: 0.19, thick: 5, sway: 9, hairs: 3 }, { u: 0.655, reach: 0.1, thick: 3, sway: -5, hairs: 2 },
    { u: 0.9, reach: 0.24, thick: 6, sway: -9, hairs: 4 }, { u: 0.985, reach: 0.14, thick: 3, sway: 6, hairs: 2 },
    { u: 1.2, reach: 0.13, thick: 4, sway: 7, hairs: 2 }, { u: 1.47, reach: 0.1, thick: 3, sway: -5, hairs: 1 },
    { u: 1.62, reach: 0.17, thick: 5, sway: -8, hairs: 3 }, { u: 1.86, reach: 0.2, thick: 4, sway: 6, hairs: 2 },
  ]);
  const paintRoots = (brush, plan) => {
    const { stage, width, floorY, unit } = plan;
    for (const { u, reach, thick, sway, hairs } of ROOTS) {
      const x = Math.round(stage * u), length = floorY * reach, top = ceilingAt(plan, x) - 4, wide = sway * lerp(unit, 1, 0.4);
      if (x > width - 6) continue; // fora da tela em pé
      const spine = [
        [x - wide * 0.3, top], [x + wide * 0.35, top + length * 0.3], [x - wide * 0.15, top + length * 0.62],
        [x + wide * 0.45, top + length * 0.9], [x + wide, top + length],
      ];
      const path = curveThrough(spine);
      for (let i = 0; i < hairs; i++) { // as radículas saem da raiz, alternando os lados
        const [left, start] = path[Math.floor(path.length * (0.25 + (0.6 * i) / hairs))];
        const side = i % 2 ? 1 : -1, size = length * (0.34 - i * 0.05);
        const hair = [[left, start], [left + side * size * 0.4, start + size * 0.4], [left + side * size * 0.45, start + size]];
        brush.limb(hair, 1, 1);
      }
      brush.limb(spine, thick * lerp(unit, 1, 0.5), 1);
    }
  };

  // Raízes que furam o piso e descem pelas beiradas, só quando sobra terra embaixo (celular em pé). Aqui "u" e "reach" são
  // frações da largura da tela e da terra que sobra, e é sempre escuro
  const DEEP_ROOTS = deepFreeze([
    { u: 0.035, reach: 0.52, thick: 5, sway: 9 }, { u: 0.93, reach: 0.66, thick: 6, sway: -12 },
    { u: 0.985, reach: 0.3, thick: 3, sway: 5 },
  ]);
  const UNDERGROUND = 1.1;
  const paintDeepRoots = (brush, { width, height, floorY }) => {
    const depth = height - floorY - 30, top = floorY + FLOOR_FRONT + 3;
    if (depth < 120) return;
    for (const { u, reach, thick, sway } of DEEP_ROOTS) {
      const x = width * u, length = depth * reach;
      const spine = [
        [x, top], [x + sway * 0.6, top + length * 0.25], [x - sway * 0.3, top + length * 0.55],
        [x + sway * 0.8, top + length * 0.8], [x + sway * 0.4, top + length],
      ];
      const path = curveThrough(spine);
      for (const [t, side, size] of [[0.3, 1, 26], [0.5, -1, 34], [0.72, 1, 22]]) {
        const [left, start] = path[Math.floor(path.length * t)];
        const hair = [[left, start], [left + side * size * 0.3, start + size * 0.45], [left + side * size * 0.35, start + size]];
        brush.limb(hair, 1, 1, UNDERGROUND);
      }
      brush.limb(spine, thick, 1, UNDERGROUND);
    }
  };

  // --- Janela: o túnel de saída, com o céu lá fora ---
  const paintTunnel = (brush, { x: centerX, y: centerY, radius }) => {
    const { C } = brush, daylight = [C.soilDeep, C.soilDark, C.soil, C.soilLight];
    brush.oval(centerX, centerY, radius + 4, radius + 3, (x, y, q, u, v) => { // beiço de terra em volta
      if (q > 0.8) brush.shift(x, y, u * 0.6 - v * 0.7 > 0.2 ? 1 : -1);
    });
    // o sol entra pelo alto, à direita, e bate na parede de baixo, à esquerda
    brush.oval(centerX, centerY, radius, radius, (x, y, q, u, v) => {
      const facing = (v * 0.75 - u * 0.65) * Math.sqrt(q) + 0.1 * Math.sin(u * 9 + v * 13);
      brush.put(x, y, q > 0.94 ? C.burrow : ramp(x, y, 1.6 + facing * 2.2, daylight));
    });
    for (const [drop, half] of [[0.62, 0.52], [0.8, 0.4]]) { // degraus cavados no barro
      for (let i = -Math.round(radius * half); i <= radius * half; i++) {
        const y = centerY + radius * drop - (i * i) / (radius * 4.8);
        brush.put(centerX + i - 1, y, C.soilLight);
        brush.put(centerX + i - 1, y + 1, C.soilDark);
      }
    }
  };

  // Céu em faixas, serra e morro. "mouth" é a boca do túnel
  const paintOutdoors = (brush, { x: left, y: top, radiusX, radiusY, radius, horizon }) => {
    const { C } = brush, sky = [C.sky1, C.sky2, C.sky3, C.sky4, C.sky5];
    brush.oval(left, top, radiusX, radiusY, (x, y, q) => {
      const far = horizon - 3 - radius * 0.07 * Math.sin((x - left) / (radius * 0.26) + 0.6);
      const near = horizon + 3 + radius * 0.06 * Math.sin((x - left) / (radius * 0.34) + 3.4);
      const land = y > near + 2 ? C.hill : y > near ? C.hillLight : y > far ? C.farLight : 0;
      brush.put(x, y, q > 0.86 ? C.soilDeep : land || ramp(x, y, ((y - top + radiusY) / (radiusY * 1.36)) * 4.4, sky, 0.5));
    });
  };

  // As estrelas têm a cor do céu de dia e só aparecem à noite
  const paintCloudsAndStars = (brush, { x: left, y: top, radius }) => {
    const { C } = brush;
    for (const [u, v, size] of [[-0.42, -0.2, 0.34], [-0.3, -0.27, 0.2], [0.1, -0.52, 0.22]]) {
      brush.line(left + u * radius, top + v * radius, left + (u + size) * radius, top + v * radius, (x, y) => {
        brush.put(x, y, C.cloudLight);
        brush.put(x - 1, y + 1, C.cloud);
      });
    }
    for (let i = 0; i < 26; i++) {
      const x = Math.round(left + (brush.rng() - 0.5) * radius * 1.3), y = Math.round(top + (brush.rng() - 0.6) * radius);
      if (brush.raster.get(x, y) === C.sky3) brush.put(x, y, C.starDim);
    }
  };

  // Buriti na beira da vereda
  const CROWN = ['..l.l..', '.mllll.', 'mmdmlll', 'md.d.ml', '...d...'];
  const paintPalm = (brush, { x: left, radius, horizon }) => {
    const { C } = brush, leaf = { l: C.treeLight, m: C.tree, d: C.treeDark };
    const x = Math.round(left + radius * 0.24), foot = Math.round(horizon + radius * 0.16), trunk = Math.round(radius * 0.36);
    for (let k = 0; k < trunk; k++) brush.put(x, foot - k, C.treeDark);
    eachLetter(CROWN, (letter, i, j) => brush.put(x - 3 + i, foot - trunk - 3 + j, leaf[letter]));
  };

  // Capim na boca do túnel, contra a luz
  const BLADES = [2, 4, 7, 3, 5, 2, 6, 3, 1, 4, 8, 5]; // alturas, em px
  const paintMouthGrass = (brush, { x: left, y: top, radiusX, radiusY, radius }) => {
    const { C } = brush, isInside = (x, y) => ((x - left) / radiusX) ** 2 + ((y - top) / radiusY) ** 2 < 0.86;
    for (let i = -Math.round(radiusX * 0.9); i <= radiusX * 0.9; i++) {
      const base = top + Math.sqrt(1 - (i / radiusX) ** 2) * radiusY;
      const tall = BLADES[(i + 99) % BLADES.length] * lerp(radius / 38, 1, 0.35);
      for (let k = 0; k < tall; k++) {
        if (k < 4 || isInside(left + i, base - k)) brush.put(left + i, base - k, k > tall - 2 ? C.grass : C.grassDark);
      }
    }
  };

  const paintWindow = (brush, { window }) => {
    const { x, y, radius } = window;
    const mouth = {
      radius, x: Math.round(x + radius * 0.12), y: Math.round(y - radius * 0.13), radiusX: radius * 0.7, radiusY: radius * 0.68,
    };
    const scene = { ...mouth, horizon: mouth.y + mouth.radiusY * 0.36 };
    paintTunnel(brush, window);
    paintOutdoors(brush, scene);
    paintCloudsAndStars(brush, scene);
    paintPalm(brush, scene);
    paintMouthGrass(brush, scene);
  };

  // --- Mobília ---
  // Uma raiz desce do teto, engrossa na curva e vira prateleira; a ponta enrola para cima
  const paintShelf = (brush, plan) => {
    const { shelf: { x, y, length }, unit } = plan, top = ceilingAt(plan, x - 10) - 5, drop = y - top;
    brush.line(x, y + 9, x + length, y + 9, (column, row) => { // sombra na parede
      brush.shift(column - 3, row, -1);
      brush.shift(column - 3, row + 1, -1);
    });
    for (const [at, size, lean] of [[0.02, 0.2, -4], [0.16, 0.12, 3], [0.36, 0.16, -3], [0.52, 0.09, 3]]) { // radículas
      const left = x + length * at, reach = drop * size;
      brush.limb([[left, y + 5], [left + lean * 0.7, y + 5 + reach * 0.5], [left + lean * 0.2, y + 5 + reach]], 1, 1);
    }
    const stem = [
      [x - 4 * unit, top], [x - 15 * unit, top + drop * 0.3], [x - 9 * unit, top + drop * 0.62],
      [x - 10 * unit, top + drop * 0.84], [x + 3, y + 3],
    ];
    const plank = [[x - 2, y + 2], [x + length * 0.3, y + 3], [x + length * 0.65, y + 3], [x + length, y + 2]];
    const end = x + length, curl = [[end - 1, y + 2], [end + 6, y - 1], [end + 8, y - 7], [end + 4, y - 10], [end + 1, y - 7]];
    brush.limb(stem, 5 + 2 * unit, 7);
    brush.limb(plank, 7, 5);
    brush.limb(curl, 4, 1);
    for (let i = -2; i < length; i++) { // tampo aplainado: fio de luz e veios
      brush.put(x + i, y, brush.wood(x + i, y, 0));
      if (i % 13 > 4 && i % 13 < 10) brush.put(x + i, y + 3 + (i % 26 > 13 ? 1 : 0), brush.wood(x + i, y + 3, 2));
    }
  };

  // O que fica na prateleira, da esquerda para a direita. O que não cabe fica de fora
  const PROPS = [DEN.goldenGrass, DEN.pequiJar, DEN.clayPot, DEN.bowls, DEN.gourd, DEN.pequiJar];
  const paintProps = (brush, { shelf }) => {
    const place = (rows, x, y) => {
      brush.shadow(rows, x, y);
      brush.stamp(rows, x, y);
    };
    const chosen = [];
    let used = 0;
    for (const prop of PROPS) {
      if (used + prop[0].length + 1 > shelf.length) continue;
      chosen.push(prop);
      used += prop[0].length + 1;
    }
    const gap = Math.floor((shelf.length - used) / Math.max(1, chosen.length));
    let x = shelf.x;
    for (const prop of chosen) {
      place(prop, x, shelf.y - prop.length);
      x += prop[0].length + 1 + gap;
    }
    place(DEN.strawHat, shelf.x + shelf.length - DEN.strawHat[0].length + 6, shelf.y + 5); // pendurado na ponta
  };

  // Faixas do pano da rede, de cima para baixo: [cor na luz, cor na sombra]
  const STRIPES = deepFreeze([
    ['birdCream', 'skinDark'], ['hatRed', 'hatRedDark'], ['hatRed', 'hatRedDark'], ['birdCream', 'skinDark'],
    ['leaf', 'leafDark'], ['ipe', 'ipeDark'], ['hatRed', 'hatRedDark'],
  ]);

  // Uma coluna do pano: "rim" é a beirada de cima, "s" vai de 0 a 1 ao longo da rede e "deep" é a fundura no meio
  const paintHammockColumn = (brush, x, { rim, s, deep }) => {
    const { C } = brush, belly = Math.sin(Math.PI * clamp(s, 0, 1)), back = Math.round(rim - 5 * belly);
    const size = Math.round(4 + deep * belly ** 0.7), lace = [2, 4, 6, 4][x & 3] * belly ** 0.5;
    for (let y = back; y < rim; y++) brush.put(x, y, y === back ? C.birdCream : C.hatRedDark); // lado de dentro
    for (let k = 0; k < size; k++) {
      const row = k / size, [light, dark] = STRIPES[Math.min(STRIPES.length - 1, Math.floor(row * STRIPES.length))];
      const isLit = s * 0.6 + (1 - row) * 0.7 > 0.5 + (BAYER4[(k & 3) * 4 + (x & 3)] / 16) * 0.2;
      brush.put(x, rim + k, C[isLit ? light : dark]);
    }
    for (let k = 0; k < lace; k++) { // varanda de crochê
      if ((x + k) & 1) brush.put(x, rim + size + k, k > lace - 2 ? C.birdCream : C.skinDark);
    }
    for (let k = 3; k < 8; k++) brush.shift(x - 4, rim + size + k, -1); // sombra na parede
  };

  const paintHammock = (brush, { hammock: { from, to, sag }, shelf }) => {
    const { C } = brush, span = to.x - from.x, start = 0.16, end = 0.84; // entre "start" e "end" é pano; fora, corda
    const curve = (t) => lerp(from.y, to.y, t) + sag * 4 * t * (1 - t) * 0.8;
    const rope = (x, y) => brush.put(x, y, C.fieldDark);
    for (const [hook, edge] of [[from, start], [to, end]]) { // punhos: cordas que abrem do gancho até o pano
      for (const spread of [-1, 1.5, 4]) brush.line(hook.x, hook.y, from.x + span * edge, curve(edge) + spread, rope);
    }
    brush.line(to.x, to.y, to.x + 1, shelf.y + 6, rope); // amarrada na prateleira
    for (let x = Math.round(from.x + span * start); x <= from.x + span * end; x++) {
      const t = (x - from.x) / span;
      paintHammockColumn(brush, x, { rim: Math.round(curve(t)), s: (t - start) / (end - start), deep: Math.round(sag * 0.72) });
    }
  };

  const paintLamp = (brush, plan) => {
    const { C } = brush, { lamp: { x, y }, stage, floorY } = plan, top = y - 15;
    brush.line(x, ceilingAt(plan, x) - 2, x, top, (column, row) => brush.put(column, row, C.logDark));
    brush.stamp(DEN.lantern, x - 9, top);
    for (const [u, v] of [[-0.12, -0.15], [0.1, 0.14], [-0.09, 0.19], [0.15, -0.06]]) { // vaga-lumes do lado de fora
      const left = Math.round(x + u * stage), row = Math.round(y + v * floorY);
      for (const [i, j] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) brush.put(left + i, row + j, C.lampGlow);
      brush.put(left, row, C.lampCore);
    }
  };

  // Tapete de palha trançada: anéis claros e escuros, com um debrum na beirada
  const paintRug = (brush, { hero, unit, floorY }) => {
    const { C } = brush, radius = Math.round(46 * lerp(unit, 1, 0.4)), y = floorY + 1;
    brush.oval(hero.x - 1, y + 1, radius + 1, 5, (column, row) => brush.shift(column, row, -1));
    brush.oval(hero.x, y, radius, 4.6, (column, row, q, u, v) => {
      const ring = Math.floor(Math.sqrt(q) * 5), isOver = (column + ring * 2) % 4 < 2;
      const [over, under] = ring % 2 ? [C.fieldLight, C.field] : [C.field, C.fieldDark];
      const hem = v < 0 || u > 0.6 ? C.field : C.fieldDark;
      brush.put(column, row, q > 0.82 ? hem : isOver ? over : under);
    });
  };

  // Objeto apoiado no piso, com a sombra deitada para longe do lampião
  const paintOnFloor = (brush, { lamp }, rows, { x, y }) => {
    const width = rows[0].length;
    brush.oval(x + (x < lamp.x ? -4 : 4), y - 1, width * 0.55, 3, (column, row) => brush.shift(column, row, -1));
    brush.stamp(rows, x - (width >> 1), y - rows.length);
  };

  // --- A toca inteira, do fundo para a frente ---
  const paintFurniture = (brush, plan) => {
    paintOnFloor(brush, plan, DEN.waterJar, plan.jar);
    paintOnFloor(brush, plan, DEN.mortar, plan.mortar);
    paintOnFloor(brush, plan, DEN.basket, plan.basket);
    paintRug(brush, plan);
  };
  const EARTH_PART = 2400; // pontos de terra em cada parte: ela é quase todo o trabalho, e vai em faixas de poucas colunas
  const burrowParts = (raster, C, { floorY }) => {
    const { width, height } = raster, plan = planBurrow({ width, height, floorY }), brush = createBrush(raster, C, plan);
    const strip = Math.max(1, Math.round(EARTH_PART / height));
    const earth = Array.from({ length: Math.ceil(width / strip) }, (_, i) => (
      () => paintEarth(brush, plan, i * strip, Math.min(width, (i + 1) * strip))
    ));
    const layers = [
      paintClods, paintFloorSpecks, paintClawMarks, paintRockArt, paintWindow, paintRoots, paintDeepRoots,
      paintShelf, paintProps, paintHammock, paintLamp, paintFurniture,
    ];
    return [...earth, ...layers.map((paint) => () => paint(brush, plan))];
  };

  return { planBurrow, burrowParts };
})();

