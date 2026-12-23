/* =====================================================================================================
   CENÁRIO DA VEREDA ALAGADA: buritis de perto, palafitas, a árvore do ninho, a chalana, o rancho e os obstáculos
   ===================================================================================================== */

const DESENHOS_VEREDA = (() => {
  // --- Madeira --------------------------------------------------------------------------------------------

  // Tronco ou galho roliço, por vários pontos, que afina de uma ponta à outra. A luz vem do alto e da direita, qualquer que seja o rumo
  // dele
  const bough = (brush, points, from, to, tones) => points.slice(1).forEach(([toX, toY], i) => {
    const [fromX, fromY] = points[i], length = Math.hypot(toX - fromX, toY - fromY), acrossX = (toY - fromY) / length;
    const acrossY = -(toX - fromX) / length;
    for (let step = 0; step <= length; step += 0.6) {
      const along = (i + step / length) / (points.length - 1), half = lerp(from, to, along) / 2;
      const x = lerp(fromX, toX, step / length), y = lerp(fromY, toY, step / length);
      for (let side = -half; side <= half; side += 0.6) {
        const light = (side / half) * (acrossX * 0.75 - acrossY * 0.75);
        const bark = Math.sin(side * 1.7 + step * 0.13 + Math.sin(step * 0.05 + i) * 3) > 0.62 ? 0.7 : 0;
        const putX = Math.round(x + acrossX * side), putY = Math.round(y + acrossY * side);
        brush.put(putX, putY, ramp(putX, putY, 1.7 - light * 1.7 + bark, tones, 0.6));
      }
    }
  });

  // cotovelo, onde o rumo muda
  const joint = (brush, x, y, wide, tones) => brush.oval(
    x, y, wide / 2, wide / 2,
    (_, across, down) => ramp(Math.round(x + across * wide), Math.round(y), 1.7 - (across - down) * 0.9, tones, 0.6),
  );

  const DRY_WOOD = [COLOR.extra13, COLOR.logLight, COLOR.log, COLOR.logDark]; // madeira morta, lavada de chuva
  const RAW_WOOD = [COLOR.logLight, COLOR.log, COLOR.logDark, COLOR.logDark];

  // --- Buriti -----------------------------------------------------------------------------------------------

  // Folha: talo comprido e, na ponta, um leque de pregas com a beirada em tiras. "lit" clareia a folha inteira
  const paintFan = (brush, x, y, angle, reach, [light, middle, dark], lit = 0, away = 0.42) => {
    const stem = reach * away, tipX = x + Math.cos(angle) * stem, tipY = y - Math.sin(angle) * stem, pleats = 5 + reach * 0.1;
    brush.limb([[x, y], [tipX, tipY]], 2, 1, dark, dark);
    brush.oval(tipX, tipY, reach * 0.64, reach * 0.64, (distance, across, down) => {
      const way = Math.atan2(-down, across), aside = wrap(way - angle + Math.PI, Math.PI * 2) - Math.PI, far = Math.sqrt(distance);
      const pleat = Math.abs(Math.sin(aside * pleats));
      if (Math.abs(aside) > 1.5 || far > 0.56 + pleat * 0.44) return 0;
      const fold = (pleat < 0.34 && far > 0.3 ? -0.5 : 0) + (far < 0.3 ? -0.3 : 0);
      const sun = Math.cos(way) * 0.5 + Math.sin(way) * 0.6 + lit + fold;
      return sun > 0.5 ? light : sun > -0.2 ? middle : dark;
    });
  };

  const CROWN = deepFreeze({ // as folhas, de trás para a frente: [rumo, claridade]
    back: [[3.75, -0.5], [-0.6, -0.4], [3, -0.3], [0.15, -0.15]], front: [[2.7, -0.55], [0.45, -0.35], [1.57, -0.3]],
    top: [[2.3, 0], [0.8, 0.2], [1.55, 0.12]],
  });

  // Buriti inteiro, com o pé em (x, foot). "bark" são as cores do tronco e dos cachos: luz e sombra
  const paintBuriti = (brush, x, foot, trunk, reach, tones, [bark, barkDark]) => {
    const top = foot - trunk, wide = Math.max(2, Math.round(reach / 7));
    for (let k = 0; k < trunk; k++) for (let i = 0; i < wide; i++) {
      brush.put(x - (wide >> 1) + i, foot - k, k % 6 === 0 ? tones[2] : i >= wide - Math.ceil(wide / 3) ? bark : barkDark);
    }
    for (const [aside, length] of [[-0.16, 0.4], [0.04, 0.52], [0.2, 0.32]]) {
      // cachos
      brush.limb(
        [[x, top + 2], [x + aside * reach, top + 2 + length * reach]], Math.max(2, reach / 12), Math.max(2, reach / 14), bark, barkDark,
      );
    }
    CROWN.back.forEach(([angle, lit]) => paintFan(brush, x, top, angle, reach, tones, lit));
    CROWN.front.forEach(([angle, lit]) => paintFan(brush, x, top + 1, angle, reach * 0.94, tones, lit, 0.1));
    CROWN.top.forEach(([angle, lit]) => paintFan(brush, x, top - 1, angle, reach, tones, lit));
  };
  const nearBuriti = (trunk, reach) => drawing(reach * 2 + 20, trunk + reach + 12, (brush) => {
    const x = brush.width >> 1, foot = brush.height - 1;
    paintBuriti(brush, x, foot, trunk, reach, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], [COLOR.logLight, COLOR.log]);
    for (let i = -14; i <= 14; i += 2) {
      brush.limb(
        [[x + i * 0.7, foot], [x + i * 1.2, foot - 5 - brush.randomInt(9)]], 2, 1, i % 4 ? COLOR.grass : COLOR.grassLight, COLOR.grassDark,
      );
    }
  });

  // --- Palafitas ------------------------------------------------------------------------------------------------

  // Porta aberta, com o escuro morno lá dentro e um pano puxado para o lado
  const paintDoor = (brush, x, foot, wide, tall) => {
    for (let i = 0; i < wide; i++) for (let k = 0; k < tall; k++) {
      const glow = Math.hypot(i - wide * 0.6, (k - tall * 0.5) * 0.6) / wide;
      brush.put(x + i, foot - k, ramp(x + i, k, glow * 4, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.burrow], 0.8));
    }
    for (let k = 0; k < tall - 8; k++) for (let i = 0; i < wide * 0.42 - k * 0.09; i++) {
      brush.put(x + i, foot - tall + 1 + k, (i + (k >> 3)) % 4 ? COLOR.hatRed : COLOR.hatRedDark);
    }
    brush.limb([[x - 1, foot], [x - 1, foot - tall], [x + wide, foot - tall], [x + wide, foot]], 2, 2, COLOR.logLight, COLOR.logDark);
  };

  // Janela com luz: as duas folhas abertas para os lados e um vaso no parapeito
  const paintWindow = (brush, x, y, wide, tall, [light, , dark]) => {
    for (let i = 0; i < wide; i++) for (let k = 0; k < tall; k++) {
      brush.put(x + i, y + k, i === wide >> 1 || k === tall >> 1 ? COLOR.logDark : k + i < tall ? COLOR.sunCore : COLOR.ipeLight);
    }
    for (const [from, tone] of [[x - 9, light], [x + wide + 1, dark]]) for (let i = 0; i < 8; i++) for (let k = -1; k <= tall; k++) {
      brush.put(from + i, y + k, k % 4 === 0 ? COLOR.logDark : tone);
    }
    brush.line(x - 2, x + wide + 1, y + tall, COLOR.logLight); brush.line(x - 2, x + wide + 1, y + tall + 1, COLOR.logDark);
    paintFoliage(brush, x + 4, y + tall - 4, 4, 3, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], { tuft: 1 });
    brush.put(x + 2, y + tall - 6, COLOR.bloom); brush.put(x + 6, y + tall - 7, COLOR.bloom);
  };

  // Frente de casa de tábua: "wide" de largura, parede até "eaves" e a ponta do oitão em "ridge". O telhado de palha é a plataforma
  const house = ({ wide, eaves, ridge, wall, door, pane, seed }) => drawing(wide, ridge, (brush) => {
    const foot = brush.height - 1, middle = wide / 2, [light, tone, dark] = wall;
    for (let x = 0; x < wide; x++) {
      const roof = Math.round(ridge - eaves - (ridge - eaves) * (1 - Math.abs(x - middle) / middle)), plank = Math.floor(x / 8);
      const own = grain(plank, seed);
      for (let y = roof; y <= foot; y++) {
        const shadow = y - roof < 15, stain = foot - y < 4 + own * 8, joint = x % 8 === 0;
        brush.put(
          x, y,
          joint ? COLOR.logDark : shadow || (stain && (x + y) % 3) ? dark : x % 8 === 7 || own > 0.92 ? light
            : (y * 3 + plank * 11) % 37 < 2 ? dark : tone,
        );
      }
    }
    for (const x of [1, wide - 5]) for (let k = 0; k < eaves; k++) for (let i = 0; i < 4; i++) {
      brush.put(x + i, foot - k, i > 2 ? COLOR.logLight : i ? COLOR.log : COLOR.logDark);
    }
    paintDoor(brush, door, foot, 26, 48);
    paintWindow(brush, pane, foot - 45, 19, 20, wall);
    brush.disc(middle, ridge - eaves - 6, 6, COLOR.logDark); brush.disc(middle, ridge - eaves - 6, 4, COLOR.lampFar); // óculo do oitão
    for (const side of [-1, 1]) brush.limb([[middle, ridge - eaves - 11], [middle, ridge - eaves - 1]], 1, 1, COLOR.logDark, side);
  }, seed);

  // Remo, rede e um peixe secando: o que se pendura do lado de fora
  const paintTackle = (brush) => {
    brush.limb([[6, 2], [9, 40]], 2, 2, COLOR.logLight, COLOR.log); brush.oval(9.5, 44, 3, 7, COLOR.logLight);
    for (let i = 0; i < 20; i++) for (let k = 0; k < 26 - Math.abs(i - 10); k++) if ((i + k) % 4 === 0 || (i - k + 40) % 4 === 0) {
      brush.put(17 + i, 5 + k, COLOR.extra13);
    }
    brush.line(15, 38, 4, COLOR.logDark);
    for (const x of [44, 53]) {
      brush.limb([[x, 3], [x, 9]], 1, 1, COLOR.logDark);
      brush.oval(x, 15, 3, 6, (distance, across) => (across > 0.2 ? COLOR.rockLight : COLOR.rock));
      brush.limb([[x, 21], [x - 2, 24], [x + 3, 24]], 1, 1, COLOR.rock);
    }
  };

  // Varal de roupa entre dois paus
  const paintLaundry = (brush) => {
    const { width, height } = brush, sag = (x) => 5 + Math.round(5 * Math.sin((x / width) * Math.PI));
    for (const x of [1, width - 3]) for (let k = 0; k < height; k++) {
      brush.put(x, k, COLOR.logDark); brush.put(x + 1, k, COLOR.logLight);
    }
    for (let x = 2; x < width - 2; x++) brush.put(x, sag(x), COLOR.logDark);
    const cloths = [
      [8, 15, 19, COLOR.hatWoolLight, COLOR.hatWool], [27, 11, 14, COLOR.white, COLOR.cloud], [42, 17, 22, COLOR.hatRedLight, COLOR.hatRed],
      [64, 12, 16, COLOR.hatGoldLight, COLOR.hatGold],
    ];
    for (const [left, wide, tall, light, dark] of cloths) for (let i = 0; i < wide; i++) {
      for (let k = 0; k < tall - (i % 5 === 4 ? 1 : 0); k++) {
        brush.put(left + i, sag(left + i) + 1 + k, i % 6 > 3 || k > tall - 3 ? dark : light);
      }
    }
  };

  // Canoa de um pau só, vista de lado, com o remo dentro
  const paintCanoe = (brush) => {
    const { width } = brush;
    brush.limb([[14, 8], [46, 1]], 2, 2, COLOR.logLight, COLOR.log); brush.oval(50, 1, 6, 2, COLOR.logLight);
    for (let x = 0; x < width; x++) {
      const along = (x / (width - 1)) * 2 - 1, rim = Math.round(3 + 6 * (1 - Math.abs(along) ** 3));
      const keel = Math.round(17 - 9 * Math.abs(along) ** 4);
      for (let y = rim; y <= keel; y++) {
        brush.put(
          x, y,
          y === rim ? COLOR.logLight : y === rim + 1 ? COLOR.logDark : y > keel - 2 ? COLOR.logDark
            : (x * 2 + y * 9) % 31 < 4 ? COLOR.logDark : COLOR.log,
        );
      }
      if (Math.abs(along) < 0.9) brush.put(x, rim + 4, COLOR.hatWool);
    }
  };

  // --- A árvore do ninho --------------------------------------------------------------------------------------------
  // Morta e lavada de chuva. Os galhos em que se pisa são plataformas do mapa: aqui vão o tronco e as pontes dele até cada um.
  // Medidas a partir do pé do tronco: x para a direita, y para cima

  const SNAG = deepFreeze({ width: 400, height: 350, foot: 190 });
  const paintSnag = (brush) => {
    const at = (points) => points.map(([x, y]) => [SNAG.foot + x, SNAG.height - 1 - y]), limb = (points, from, to) => {
      at(points).slice(1, -1).forEach(([x, y], i) => joint(brush, x, y, lerp(from, to, (i + 1) / (points.length - 1)), DRY_WOOD));
      bough(brush, at(points), from, to, DRY_WOOD);
    };
    // galhada de trás
    limb([[-4, 214], [-22, 262], [-14, 300], [-34, 338]], 13, 3); limb([[-18, 268], [-52, 292], [-60, 318]], 7, 2);
    limb([[-15, 298], [6, 326]], 5, 2);
    limb([[6, 48], [-10, 68], [-30, 74]], 18, 12); limb([[0, 120], [12, 138], [28, 142]], 16, 11);
    limb([[2, 178], [-8, 204], [-22, 210]], 14, 10);
    limb([[4, 196], [30, 236], [48, 266]], 16, 11); limb([[48, 262], [92, 268]], 11, 7); limb([[90, 268], [116, 292], [112, 316]], 7, 2);
    limb([[104, 280], [140, 288]], 5, 2);
    // raízes de tábua
    for (const [aside, wide] of [[-46, 15], [-26, 17], [24, 17], [44, 14]]) {
      limb([[aside, -4], [aside * 0.5, 14], [aside * 0.15, 52]], wide * 0.5, wide);
    }
    limb([[0, -4], [4, 60], [-1, 130], [5, 200]], 36, 18);
    limb([[-1, 198], [-10, 232]], 15, 12);
    brush.oval(SNAG.foot + 1, SNAG.height - 96, 6, 11, (distance) => (distance > 0.7 ? COLOR.logDark : COLOR.burrow)); // oco de coruja
    for (const [x, y] of [[-13, 24], [9, 104], [-8, 152]]) { // orelhas-de-pau
      for (let i = 0; i < 3; i++) {
        brush.oval(
          SNAG.foot + x, SNAG.height - y - i * 7, 8 - i, 2.4, (distance, across, down) => (down < -0.2 ? COLOR.white : COLOR.fungus),
        );
      }
    }
    for (const [x, y] of [[-34, 74], [16, 138], [-22, 206], [30, 240], [78, 270]]) { // bromélias nas forquilhas
      for (let k = -4; k <= 4; k++) {
        brush.limb(
          [[SNAG.foot + x, SNAG.height - y], [SNAG.foot + x + k * 2.6, SNAG.height - y - 11 + Math.abs(k) * 1.6]], 2, 1,
          k > 0 ? COLOR.leafLight : COLOR.leaf, COLOR.leafDark,
        );
      }
      brush.disc(SNAG.foot + x, SNAG.height - y - 9, 1.4, COLOR.bloom);
    }
    // barba-de-velho
    for (const [x, y, count] of [[-49, 69, 4], [-32, 206, 3], [27, 134, 3], [56, 262, 6]]) for (let i = 0; i < count; i++) {
      const left = SNAG.foot + x + i * 5, tall = 14 + brush.randomInt(20);
      for (let k = 0; k < tall; k++) {
        brush.put(left + Math.sin(k * 0.3 + i) * 1.4, SNAG.height - y + k, k < tall * 0.6 ? COLOR.leafLight : COLOR.leaf);
      }
    }
  };

  // Árvore afogada: já virou sombra, com limo nos galhos
  const drownedTree = (seed, limbs) => drawing(110, 190, (brush) => {
    const tones = [COLOR.extra3, COLOR.extra4, COLOR.extra5, COLOR.extra6];
    bough(brush, [[56, 190], [52, 120], [58, 60]], 15, 8, tones);
    for (const [y, reachX, reachY] of limbs) {
      bough(brush, [[55, y], [55 + reachX * 0.5, y - reachY * 0.4], [55 + reachX, y - reachY]], 7, 2, tones);
    }
    for (let i = 0; i < 26; i++) {
      const [y, reachX, reachY] = limbs[i % limbs.length], along = 0.3 + brush.random() * 0.7, tall = 8 + brush.randomInt(20);
      for (let k = 0; k < tall; k++) {
        brush.put(55 + reachX * along + Math.sin(k * 0.3 + i) * 1.6, y - reachY * along + k, k % 5 ? COLOR.leafDark : COLOR.leaf);
      }
    }
  }, seed);

  // --- A chalana ------------------------------------------------------------------------------------------------------
  // Barco de rio de dois andares, deitado no leito. Por fora são duas fachadas, casco e cabine; por dentro, dois cenários

  // Mancha solta, de 0 a 1, que muda devagar de um ponto para o outro
  const blot = (x, y, size, seed) => {
    const column = Math.floor(x / size), row = Math.floor(y / size), across = smoothstep(x / size - column);
    const down = smoothstep(y / size - row), at = (i, j) => grain(column + i + seed * 57, row + j);
    return lerp(lerp(at(0, 0), at(1, 0), across), lerp(at(0, 1), at(1, 1), across), down);
  };
  // Tinta velha: descascada até a madeira em alguns lugares e, em outros, escorrida
  const worn = (x, y, [light, tone, dark]) => {
    const peel = blot(x, y, 11, 1) * 0.65 + blot(x, y, 4, 2) * 0.35;
    if (peel > 0.735) return peel > 0.765 ? COLOR.log : COLOR.logDark;
    return peel < 0.27 ? light : grain(x, 5) > 0.8 && blot(x, y, 16, 3) > 0.45 ? dark : tone;
  };
  const CREAM = [COLOR.white, COLOR.cloudLight, COLOR.cloud], CRIMSON = [COLOR.hatRedLight, COLOR.hatRed, COLOR.hatRedDark];
  const NAVY = [COLOR.hatWoolLight, COLOR.hatWool, COLOR.hatWoolDark], SLIME = [COLOR.leaf, COLOR.leafDark, COLOR.logDark];
  // limo que escorre
  const weed = (brush, x, y, tall) => {
    for (let k = 0; k < tall; k++) brush.put(x + Math.sin(k * 0.45 + x) * 1.3, y + k, k < tall * 0.5 ? COLOR.leaf : COLOR.leafDark);
  };

  // Casco (326x76): a proa, à esquerda, sobe em bico. Os rombos deixam ver o escuro do porão
  const paintHull = (brush) => {
    const { width, height } = brush;
    const holes = [[22, 34, 17, 20], [40, 40, 14, 15], [298, 36, 16, 19], [284, 43, 11, 12]];
    const isHole = (x, y) => holes.some(
      ([left, top, wide, tall]) => ((x - left) / wide) ** 2 + ((y - top) / tall) ** 2 < 1 + Math.sin(x * 0.9 + y * 0.6) * 0.16
    );
    for (let x = 0; x < width; x++) {
      const rim = Math.round(12 - 11 * Math.max(0, 1 - x / 60) ** 2 - 3 * Math.max(0, (x - width + 40) / 40) ** 2);
      const keel = Math.round(height - 4 - 30 * Math.max(0, 1 - x / 34) ** 2 - 10 * Math.max(0, (x - width + 18) / 18) ** 2);
      for (let y = rim; y <= keel; y++) {
        const row = y - rim, isBand = row > 7 && row < 14, seam = (y - rim) % 9 === 8;
        const hole = row > 6 && y < keel - 2 && isHole(x, y);
        const nearHole = !hole && row > 4 && (isHole(x + 2, y) || isHole(x, y - 2) || isHole(x - 2, y));
        const paint = isBand ? worn(x, y, CRIMSON) : seam ? COLOR.cloudDark : worn(x, y, y > keel - 8 ? SLIME : CREAM);
        brush.put(x, y, hole ? COLOR.burrow : nearHole || row < 3 ? COLOR.logLight : row === 3 ? COLOR.logDark : paint);
      }
    }
    for (let x = 60; x < width - 40; x += 7 + brush.randomInt(15)) weed(brush, x, 14 + brush.randomInt(8), 8 + brush.randomInt(22));
    [...'ESTRELA'].forEach((letter, i) => brush.stamp({ axis: 0, rows: NAMEPLATE[letter] }, 92 + i * 7, 41, { x: COLOR.hatWoolDark }));
  };
  const NAMEPLATE = deepFreeze({ // as letras do nome do barco
    E: ['xxxxx', 'x....', 'x....', 'xxxx.', 'x....', 'x....', 'xxxxx'], S: ['.xxxx', 'x....', 'x....', '.xxx.', '....x', '....x', 'xxxx.'],
    T: ['xxxxx', '..x..', '..x..', '..x..', '..x..', '..x..', '..x..'], R: ['xxxx.', 'x...x', 'x...x', 'xxxx.', 'x.x..', 'x..x.', 'x...x'],
    L: ['x....', 'x....', 'x....', 'x....', 'x....', 'x....', 'xxxxx'], A: ['.xxx.', 'x...x', 'x...x', 'xxxxx', 'x...x', 'x...x', 'x...x'],
  });

  // Cabine (286x76): janelas com uma luz fraca lá dentro, que é a pista de quem passa nadando
  const paintCabin = (brush) => {
    const { width, height } = brush;
    for (let x = 0; x < width; x++) {
      const isWall = x > 14 && x < width - 14;
      for (let y = 0; y < 15; y++) {
        brush.put(
          x, y + (x < 5 || x > width - 6 ? 2 : 0),
          y < 2 ? COLOR.white : y < 5 ? COLOR.cloudLight : y < 7 ? COLOR.cloud : y === 7 ? COLOR.logDark : y < 12 ? worn(x, y, NAVY)
            : COLOR.logDark,
        );
      }
      for (let y = 15; y < height && isWall; y++) {
        const isRail = y > height - 12, joint = x % 11 === 0;
        brush.put(x, y, y < 19 ? COLOR.cloudDark : joint ? COLOR.cloudDark : isRail ? worn(x, y, CRIMSON) : worn(x, y, CREAM));
      }
    }
    for (const x of [34, 74, 114, 154, 236]) {
      brush.oval(
        x + 8, 38, 9, 9,
        (distance, across, down) => (
          distance > 0.72 ? COLOR.logDark : across + down < -0.4 ? COLOR.ipeLight : distance < 0.3 ? COLOR.lampNear : COLOR.lampMid
        ),
      );
    }
    // porta emperrada
    for (let i = 0; i < 26; i++) for (let k = 0; k < 46; k++) {
      brush.put(
        190 + i, height - 1 - k,
        i < 2 || i > 23 || k > 43 ? COLOR.logDark : (i * 3 + k) % 17 === 0 ? COLOR.logDark : i > 20 ? COLOR.logLight : COLOR.log,
      );
    }
    for (let x = 8; x < width - 8; x += 9 + brush.randomInt(17)) weed(brush, x, 13, 6 + brush.randomInt(20));
  };

  // Porão: cavernas do casco, barris e caixotes. A luz desce pelo alçapão
  const paintHold = (brush) => {
    const { width, height } = brush;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const beam = clamp(1 - Math.abs(x - 234 + (y - height) * 0.25) / (15 + y * 0.35), 0, 1), rib = wrap(x, 34) < 5;
      brush.put(
        x, y,
        ramp(
          x, y, 2.6 - beam * 2.6 + (rib ? -0.7 : y % 11 === 10 ? 0.8 : 0),
          [COLOR.logLight, COLOR.log, COLOR.logDark, COLOR.soilDeep, COLOR.burrow], 0.7,
        ),
      );
    }
    for (const [x, half, tall] of [[62, 11, 24], [88, 11, 24], [75, 10, 45], [262, 11, 24]]) {
      paintBarrel(brush, x, height - 1 - (tall === 45 ? 23 : 0), half, 22);
    }
    for (const [left, wide] of [[118, 26], [150, 20]]) for (let i = 0; i < wide; i++) for (let k = 0; k < wide * 0.7; k++) {
      brush.put(
        left + i, height - 1 - k,
        i < 2 || k < 2 || i > wide - 3 || k > wide * 0.7 - 3 ? COLOR.logLight : Math.abs(i - k * 1.4) < 2 ? COLOR.logLight : COLOR.logDark,
      );
    }
  };
  const paintBarrel = (brush, x, foot, half, tall) => {
    for (let k = 0; k < tall; k++) {
      const wide = half - 1.6 * ((k / (tall - 1)) * 2 - 1) ** 2 - (k === 0 || k === tall - 1 ? 1 : 0);
      const hoop = k === 3 || k === 4 || k === tall - 4 || k === tall - 5;
      for (let i = -Math.round(wide); i <= Math.round(wide); i++) {
        brush.put(
          x + i, foot - k,
          hoop ? (i > half * 0.3 ? COLOR.rockLight : COLOR.rock) : i > half * 0.45 ? COLOR.logLight
            : i < -half * 0.4 || (i + 20) % 5 === 0 ? COLOR.logDark : COLOR.log,
        );
      }
    }
  };

  // Cabine por dentro: seca e arrumada, como se o dono fosse voltar
  const paintQuarters = (brush) => {
    const { width, height } = brush, foot = height - 1;
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const glow = Math.hypot((x - 128) * 0.7, y - 20) / 34;
      brush.put(
        x, y,
        x % 13 === 0 || y === 26 ? COLOR.logDark
          : ramp(x, y, glow, [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.logDark, COLOR.soilDeep], 0.8),
      );
    }
    // vigias, com a água lá fora
    for (const x of [18, 58, 98]) {
      brush.oval(
        x + 8, 22, 9, 9, (distance, across, down) => (distance > 0.7 ? COLOR.logLight : across - down > 0.5 ? COLOR.extra2 : COLOR.extra4),
      );
    }
    for (let i = 0; i <= 62; i++) { // rede armada
      const sag = Math.round(26 + 14 * Math.sin((i / 62) * Math.PI)), thick = Math.round(2 + 9 * Math.sin((i / 62) * Math.PI));
      for (let k = 0; k < thick; k++) {
        brush.put(
          4 + i, sag + k - thick / 2, (i >> 2) % 3 === 0 ? COLOR.hatRed : (i >> 2) % 3 === 1 ? COLOR.hatGoldLight : COLOR.hatWoolLight,
        );
      }
      if (i > 12 && i < 52 && i % 3 === 0) brush.put(4 + i, sag + thick / 2 + 1, COLOR.white);
    }
    // mesa, com o mapa e a caneca
    for (let i = 0; i < 44; i++) for (let k = 0; k < 3; k++) brush.put(112 + i, foot - 17 + k, k ? COLOR.log : COLOR.logLight);
    for (const x of [115, 150]) brush.limb([[x, foot - 15], [x, foot]], 3, 3, COLOR.log, COLOR.logDark);
    for (let i = 0; i < 20; i++) for (let k = 0; k < 2; k++) brush.put(118 + i, foot - 19 + k, i % 7 === 3 ? COLOR.hatRed : COLOR.extra13);
    brush.oval(147, foot - 21, 3, 3, COLOR.hatWoolLight);
    for (const [left, wide, y] of [[162, 34, 14], [166, 26, 30]]) { // prateleiras
      brush.line(left, left + wide, y, COLOR.logLight); brush.line(left, left + wide, y + 1, COLOR.logDark);
      for (let i = 2; i < wide - 3; i += 6) {
        brush.oval(left + i + 1, y - 4, 2, 3, [COLOR.leafLight, COLOR.bloom, COLOR.extra13, COLOR.hatWoolLight][(i / 6) % 4 | 0]);
      }
    }
    brush.limb([[128, 0], [128, 10]], 1, 1, COLOR.logDark);
  };

  // Mastro da chalana (90x262), com os cabos e uma bandeirola que sobrou
  const paintMast = (brush) => {
    const foot = brush.height - 1, stays = 106; // a linha da verga, de onde saem os cabos
    for (const side of [-40, 40]) for (let k = 0; k <= foot - stays; k++) if (k % 5 < 3) {
      brush.put(45 + (side * k) / (foot - stays), stays + k, COLOR.extra13);
    }
    for (let y = 4; y <= foot; y++) for (let i = 0; i < 5; i++) {
      brush.put(43 + i, y, i > 3 ? COLOR.logLight : i < 1 || y % 31 === 0 ? COLOR.logDark : COLOR.log);
    }
    brush.disc(45, 3, 2, COLOR.hatGold);
    for (let i = 0; i < 20; i++) for (let k = 0; k < 9 - i * 0.24; k++) {
      brush.put(
        48 + i, 7 + k + Math.round(Math.sin(i * 0.5) * 1.4), i > 15 && (i + k) % 3 === 0 ? 0 : k < 2 ? COLOR.hatRedLight : COLOR.hatRed,
      );
    }
  };

  // Gancho de pendurar lamparina (20x44)
  const paintHook = (brush) => {
    brush.limb([[4, 43], [4, 4]], 4, 3, COLOR.logLight, COLOR.log);
    brush.limb([[4, 14], [12, 5]], 2, 2, COLOR.log, COLOR.logDark); brush.limb([[3, 5], [17, 4]], 3, 2, COLOR.logLight, COLOR.log);
    for (const y of [9, 11]) brush.line(2, 6, y, COLOR.extra13);
  };

  // Tora de buriti caída, boiando (96x28): pisa-se na linha 12, do 6 ao 90
  const paintLog = (brush) => {
    bough(brush, [[25, 14], [18, 3]], 6, 3, RAW_WOOD);
    bough(brush, [[6, 18], [90, 18]], 13, 13, RAW_WOOD);
    for (let x = 6; x < 88; x++) {
      brush.put(x, 12, grain(x >> 2, 8) > 0.6 ? COLOR.leafLight : COLOR.logLight);
      if (grain(x >> 2, 8) > 0.6) brush.put(x, 13, COLOR.leaf);
    }
    brush.oval(
      88, 18, 4, 6.4,
      (distance) => (distance > 0.62 ? COLOR.log : distance > 0.3 ? COLOR.extra13 : distance > 0.1 ? COLOR.logLight : COLOR.extra13),
    );
    for (const x of [40, 46, 71]) { brush.oval(x, 20, 4, 2, COLOR.fungus); brush.line(x - 3, x + 3, 18, COLOR.white); }
    for (let k = -3; k <= 3; k++) {
      brush.limb([[31, 12], [31 + k * 2.4, 4 + Math.abs(k) * 1.4]], 2, 1, k > 0 ? COLOR.leafLight : COLOR.leaf, COLOR.leafDark);
    }
    brush.disc(31, 5, 1.3, COLOR.bloom);
  };

  // --- Obstáculos: a tralha que a cheia espalhou --------------------------------------------------------------------

  const { outlined } = BICHOS_VEREDA;
  const STRAW = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark], CLAY = [COLOR.moundLight, COLOR.mound, COLOR.moundDark];

  // Covo de pescar (30x22): um cesto deitado, de boca para a direita
  const paintFishTrap = (brush) => {
    for (let x = 1; x < 25; x++) {
      const half = 4 + 5.5 * Math.sin(Math.min(1, x / 17) * Math.PI * 0.5), isHoop = x % 7 === 5;
      for (let k = -Math.round(half); k <= half; k++) {
        const light = k < -half * 0.4 ? 0 : k < half * 0.45 ? 1 : 2;
        brush.put(x, 11 + k, isHoop ? COLOR.logLight : (k + 20) % 4 === 0 ? COLOR.logDark : STRAW[light]);
      }
    }
    brush.oval(25, 11, 4, 9.6, (distance) => (distance > 0.66 ? COLOR.fieldLight : COLOR.burrow));
    for (const [x, y] of [[24, 9], [26, 13]]) brush.put(x, y, COLOR.white);
  };
  // Pote de barro (22x24), com a faixa pintada
  const paintClayPot = (brush) => {
    for (let y = 1; y < 23; y++) {
      const half = y < 4 ? 6 : y < 7 ? 4.6 : 9.6 * Math.sqrt(Math.max(0.2, 1 - ((y - 14.5) / 10.5) ** 2));
      for (let i = -Math.round(half); i <= half; i++) {
        const light = i / half - (y - 14) / 22, isBand = y > 11 && y < 16 && (i + y + 30) % 6 < 2;
        brush.put(11 + i, y, isBand ? COLOR.white : light > 0.45 ? CLAY[0] : light > -0.4 ? CLAY[1] : CLAY[2]);
      }
    }
    brush.line(5, 16, 1, CLAY[0]); brush.line(7, 14, 2, COLOR.burrow);
  };
  // Dois caixotes empilhados, com a rede jogada por cima (34x42)
  const paintCrates = (brush) => {
    for (const [left, top, size] of [[2, 20, 29], [7, 2, 18]]) for (let i = 0; i < size; i++) {
      for (let k = 0; k < (size > 20 ? 21 : 18); k++) {
        const tall = size > 20 ? 21 : 18, isFrame = i < 3 || k < 3 || i > size - 4 || k > tall - 4;
        const isBrace = Math.abs(i - (k * size) / tall) < 1.8;
        brush.put(
          left + i, top + k,
          isFrame ? (k < 1 || i > size - 2 ? COLOR.extra13 : COLOR.logLight) : isBrace ? COLOR.logLight : k % 6 === 5 ? COLOR.logDark
            : COLOR.log,
        );
      }
    }
    for (let i = 0; i < 15; i++) for (let k = 0; k < 24 - Math.abs(i - 7) * 1.3; k++) {
      if (((i + k) % 4 === 0 || (i - k + 40) % 4 === 0) && brush.get(8 + i, 3 + k)) brush.put(8 + i, 3 + k, COLOR.white);
    }
    for (const [x, y] of [[9, 21], [20, 22], [15, 28]]) brush.disc(x, y, 2, COLOR.hatRed); // boias
  };
  // Tonel em pé (30x38), com um peixe seco pendurado na borda
  const paintCask = (brush) => {
    for (let y = 1; y < 37; y++) {
      const half = 13.4 - 2.6 * ((y - 19) / 18) ** 2, isHoop = [6, 7, 29, 30].includes(y);
      for (let i = -Math.round(half); i <= half; i++) {
        const light = i / half, stave = Math.abs(Math.sin(Math.asin(clamp(light, -1, 1)) * 4)) < 0.13;
        brush.put(
          15 + i, y,
          isHoop ? (light > 0.3 ? COLOR.rockLight : COLOR.rock) : y < 3 ? COLOR.extra13 : stave ? COLOR.logDark
            : light > 0.45 ? COLOR.logLight : light > -0.4 ? COLOR.log : COLOR.logDark,
        );
      }
    }
    brush.oval(11, 17, 3.4, 7, (distance, across) => (across > 0.1 ? COLOR.white : COLOR.rockLight));
    brush.limb([[11, 23], [8, 27], [14, 27]], 2, 1, COLOR.rockLight, COLOR.rock);
    brush.put(12, 12, COLOR.ink); brush.limb([[11, 3], [11, 10]], 1, 1, COLOR.white);
  };
  // Murundu (36x32): o cupinzeiro do campo alagado, redondo, com uma cabeleira de capim
  const paintMurundu = (brush) => {
    for (let x = 1; x < 36; x++) {
      const across = (x - 18) / 17.5, top = Math.round(32 - 25 * (1 - Math.abs(across) ** 2.6) + Math.sin(x * 0.9) * 0.7);
      for (let y = top; y < 32; y++) {
        brush.put(x, y, ramp(x, y, 1.25 - across * 1.3 + (y - 19) * 0.035 + Math.sin(x * 0.7 + y * 0.5) * 0.15, CLAY, 0.7));
      }
    }
    for (const [x, y] of [[12, 19], [23, 16], [27, 25], [16, 27]]) {
      brush.oval(x, y, 2, 1.6, COLOR.burrow); brush.put(x + 1, y - 2, CLAY[0]);
    }
    for (let i = -7; i <= 7; i++) {
      brush.limb(
        [[18 + i * 1.1, 9 + Math.abs(i) * 0.7], [18 + i * 2.1, 3 + Math.abs(i) * 1.1 + brush.randomInt(4)]], 2, 1,
        i % 3 ? COLOR.grass : COLOR.grassLight, COLOR.grassDark,
      );
    }
    for (const x of [3, 6, 31, 34]) brush.limb([[x, 31], [x + (x < 18 ? -2 : 2), 23]], 2, 1, COLOR.grassLight, COLOR.grass);
  };

  // --- Abrigo ------------------------------------------------------------------------------------------------------------
  // Rancho de palafita no alto da ilha, longe da água e do fogo: porta larga, varanda dos dois lados e a lamparina acesa.
  // O eixo é o meio da porta e o pé, a linha 0; para cima é negativo

  const REFUGE = deepFreeze({ half: 80, eaves: 62, ridge: 120, deck: 11 });
  const paintRefuge = (brush, { mouth, tall }) => {
    const { half, eaves, ridge, deck } = REFUGE, roofAt = (x) => eaves + (ridge - eaves) * (1 - Math.abs(x) / (half + 14));
    const wood = [COLOR.extra13, COLOR.extra14, COLOR.extra15];
    for (let x = -half; x <= half; x++) { // parede de tábuas, até o oitão, e o vão escuro embaixo do assoalho
      const own = grain(Math.floor(x / 7), 23), isJoint = wrap(x, 7) === 0;
      for (let y = 0; y < roofAt(x) - 6; y++) {
        const isShadow = y > roofAt(x) - 21;
        brush.put(
          x, -y,
          y < deck ? COLOR.burrow : isJoint ? COLOR.extra16 : isShadow ? COLOR.extra15 : wood[own > 0.6 ? 0 : wrap(x, 7) > 4 ? 0 : 1],
        );
      }
    }
    // varandas
    for (let x = -half - 12; x <= half + 12; x++) if (Math.abs(x) > mouth) {
      [COLOR.extra13, COLOR.logLight, COLOR.log, COLOR.logDark].forEach((color, k) => brush.put(x, k - deck - 1, color));
    }
    // esteios
    for (const x of [-half - 8, -half + 26, half - 32, half + 3]) for (let y = -1; y < (Math.abs(x) > half ? eaves + 4 : deck - 2); y++) {
      for (let i = 0; i < 6; i++) brush.put(x + i, -y, i > 4 ? COLOR.logLight : i > 0 ? COLOR.log : COLOR.logDark);
    }
    for (const side of [-1, 1]) { // guarda-corpo e degraus
      for (let x = mouth + 12; x < half + 8; x++) {
        brush.put(side * x, -deck - 17, COLOR.logLight); brush.put(side * x, -deck - 16, COLOR.logDark);
        if (x % 9 === 0) for (let k = 3; k < 17; k++) brush.put(side * x, -deck - k, COLOR.log);
      }
      for (let i = 0; i < 5; i++) for (let y = 0; y < deck; y++) {
        brush.put(side * (mouth + 1 + i), -y, y % 4 === 2 ? COLOR.logLight : COLOR.log);
      }
    }
    paintDoorway(brush, mouth, tall);
    for (let x = -half - 14; x <= half + 14; x++) { // telhado de palha
      const top = Math.round(roofAt(x)), ragged = Math.round(grain(x + 200, 3) * 3);
      for (let k = 0; k < 14 + grain(x + 200, 7) * 5; k++) {
        brush.put(
          x, k - top,
          k === 0 ? COLOR.fieldLight : [COLOR.fieldLight, COLOR.field, COLOR.field, COLOR.fieldDark, COLOR.logDark][(k + ragged) % 5],
        );
      }
    }
    for (let i = -10; i <= 10; i += 5) brush.limb([[i - 3, 6 - ridge], [i + 3, -3 - ridge]], 2, 2, COLOR.fieldLight, COLOR.fieldDark);
    paintRefugeTrinkets(brush);
  };
  // O vão da porta: um quarto fundo, com assoalho, uma rede de dormir e a lamparina acesa no meio
  const paintDoorway = (brush, mouth, tall) => {
    const light = [COLOR.lampNear, COLOR.lampMid, COLOR.lampFar, COLOR.soilDark, COLOR.burrow], flame = tall - 22;
    for (let y = 0; y < tall; y++) for (let x = -mouth; x <= mouth; x++) {
      const isFloor = y < 9, isPlank = isFloor ? wrap(x * (1 + (8 - y) * 0.06), 11) < 1 : wrap(x, 8) === 0;
      const far = Math.hypot(x, isFloor ? (flame - 9) * 0.8 : y - flame) / 13 - 0.6 + (isPlank ? 0.7 : 0) + (isFloor ? -0.5 : 0);
      brush.put(
        x, -y, Math.abs(x) > mouth - 4 || y > tall - 5 ? (x > 0 || y > tall - 2 ? COLOR.logLight : COLOR.log) : ramp(x, y, far, light, 0.7),
      );
    }
    for (let x = -mouth + 4; x <= mouth - 4; x++) brush.put(x, -9, COLOR.lampFar);
    for (let i = 0; i <= 44; i++) { // a rede de dormir, atravessada no quarto
      const belly = 1 - ((i - 22) / 22) ** 2, y = -30 + Math.round(belly * 12);
      const thick = Math.abs(i - 22) > 17 ? 1 : 2 + Math.round(belly * 4);
      for (let k = 0; k < thick; k++) brush.put(i - 22, y + k, thick < 2 ? COLOR.extra13 : (i >> 2) % 3 ? COLOR.hatRed : COLOR.hatGold);
    }
    brush.limb([[0, 5 - tall], [0, 13 - tall]], 1, 1, COLOR.logDark); // a lamparina
    brush.limb([[-4, 17 - tall], [0, 12 - tall], [4, 17 - tall]], 1, 1, COLOR.ink);
    for (let y = 17; y < 29; y++) for (let i = -4; i <= 4; i++) {
      const isMetal = y < 19 || y > 26, isFlame = Math.abs(i) < 2.2 - Math.max(0, 22 - y) * 0.5;
      brush.put(i, y - tall, isMetal ? COLOR.hatRedDark : Math.abs(i) === 4 ? COLOR.ink : isFlame ? COLOR.white : COLOR.lampCore);
    }
  };
  // O que mora na parede do rancho: lamparina na porta, janela acesa, rede, remo e potes
  const paintRefugeTrinkets = (brush) => {
    for (let i = 0; i < 17; i++) for (let k = 0; k < 15; k++) { // janela
      const isBar = i === 0 || k === 0 || i === 16 || k === 14 || i === 8 || k === 7;
      brush.put(50 + i, -46 + k, isBar ? COLOR.logDark : i + k < 14 ? COLOR.sunCore : COLOR.ipeLight);
    }
    brush.line(48, 68, -31, COLOR.extra13); brush.line(48, 68, -30, COLOR.logDark);
    for (const x of [-70, -48]) brush.limb([[x, -56], [x, -52]], 2, 2, COLOR.logDark); // rede de pesca, pendurada em dois tornos
    for (let i = 0; i <= 22; i++) {
      const sag = Math.round(Math.sin((i / 22) * Math.PI) * 5), tall = 14 + Math.round(Math.sin((i / 22) * Math.PI) * 9);
      for (let k = 0; k < tall; k++) if ((i + k) % 5 === 0 || (i - k + 60) % 5 === 0 || k === 0) {
        brush.put(-70 + i, -53 + sag + k, COLOR.white);
      }
      if (i % 6 === 3) brush.disc(-70 + i, -53 + sag, 1.6, COLOR.hatRed);
    }
    brush.limb([[-41, -56], [-43, -22]], 2, 2, COLOR.logLight, COLOR.log); brush.oval(-43, -18, 3, 6, COLOR.logLight); // remo
    for (const [x, size] of [[-62, 5], [60, 4]]) { // potes na varanda
      brush.oval(
        x, -12 - size, size, size, (distance, across, down) => (across - down > 0.3 ? CLAY[0] : across - down > -0.7 ? CLAY[1] : CLAY[2]),
      );
      brush.line(x - 2, x + 2, -12 - size * 2, CLAY[0]);
    }
    paintFoliage(brush, 60, -26, 6, 5, [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], { tuft: 1.4 });
    // o peixe entalhado no oitão
    brush.oval(
      2, -92, 10, 5, (distance, across, down) => (distance > 0.72 ? COLOR.logDark : down < -0.1 ? COLOR.hatGoldLight : COLOR.hatGold),
    );
    for (let k = 0; k < 7; k++) for (let i = -Math.round(k * 0.7); i <= k * 0.7; i++) {
      brush.put(-7 - k, -92 + i, k > 5 || Math.abs(i) > k * 0.7 - 1 ? COLOR.logDark : COLOR.hatGold);
    }
    brush.put(8, -94, COLOR.ink); brush.limb([[4, -95], [4, -90]], 1, 1, COLOR.logDark);
  };

  // Raízes da árvore, que descem do teto do arco e bebem na cheia: uma grossa e as finas em volta, abertas em forquilha na ponta
  const paintRoots = (count, thick) => (brush) => {
    const { width, height } = brush, order = Array.from({ length: count }, (_, n) => n).sort((a, b) => (a * 5) % count - (b * 5) % count);
    for (const n of order) {
      const isMain = n === count >> 1, x = ((n + 0.5) / count) * width + brush.jitter(4), lean = brush.jitter(width * 0.16);
      const deep = height * (isMain ? 1 : 0.42 + brush.random() * 0.5), wide = thick * (isMain ? 1 : 0.3 + brush.random() * 0.3);
      const at = (along) => [x + lean * Math.sin(along * 2.6) + Math.sin(along * 9 + n) * 2, along * deep];
      const tones = isMain ? [COLOR.logLight, COLOR.logDark] : [COLOR.log, COLOR.soilDark];
      for (const side of [-1, 1]) {
        const from = 0.4 + brush.random() * 0.35, [forkX, forkY] = at(from), reach = 6 + brush.random() * 10;
        brush.limb(
          [[forkX, forkY], [forkX + side * reach, forkY + deep * 0.14], [forkX + side * reach * 1.2, forkY + deep * (0.98 - from)]],
          wide * 0.5, 1, ...tones,
        );
      }
      brush.limb([0, 0.2, 0.4, 0.6, 0.8, 1].map(at), wide, isMain ? 2.4 : 1, ...tones);
    }
  };

  addSprites({
    veredaRaiz1: outlined(84, 116, paintRoots(5, 11), 6), veredaRaiz2: outlined(58, 100, paintRoots(4, 8), 14),
    veredaMastro: drawing(90, 262, paintMast), veredaGancho: outlined(20, 44, paintHook), veredaTora: outlined(96, 28, paintLog),
    veredaCovo: outlined(31, 23, paintFishTrap), veredaPote: outlined(23, 24, paintClayPot), veredaMurundu: outlined(37, 32, paintMurundu),
    veredaCaixotes: outlined(34, 42, paintCrates), veredaTonel: outlined(31, 38, paintCask),
    veredaBuriti1: nearBuriti(112, 40), veredaBuriti2: nearBuriti(78, 34),
    veredaCasa1: house(
      { wide: 176, eaves: 72, ridge: 118, wall: [COLOR.hatWoolLight, COLOR.hatWool, COLOR.hatWoolDark], door: 38, pane: 110, seed: 3 }
    ),
    veredaCasa2: house(
      { wide: 168, eaves: 86, ridge: 130, wall: [COLOR.moundLight, COLOR.mound, COLOR.moundDark], door: 104, pane: 38, seed: 8 }
    ),
    veredaTralha: drawing(60, 52, paintTackle), veredaVaral: drawing(86, 44, paintLaundry), veredaCanoa: drawing(76, 19, paintCanoe),
    veredaAfogada1: drownedTree(4, [[62, -18, 52], [66, 24, 40], [104, 34, 30], [120, -40, 34], [150, 22, 16]]),
    veredaAfogada2: drownedTree(9, [[60, 14, 56], [64, -30, 36], [92, -36, 22], [112, 40, 44], [140, -20, 20]]),
    veredaArvore: drawing(SNAG.width, SNAG.height, paintSnag, 5),
    veredaCasco: drawing(326, 76, paintHull, 2), veredaCabine: drawing(286, 76, paintCabin, 3), veredaPorao: drawing(284, 48, paintHold),
    veredaAposento: drawing(232, 60, paintQuarters),
  });

  return deepFreeze({ bough, paintBuriti, paintRefuge, DRY_WOOD });
})();
