/* =====================================================================================================
   OS BICHOS DO ARRAIAL, que dançam, olham o balão subir e fogem quando ele cai, e as plantas em volta
   ===================================================================================================== */

const BICHOS_ARRAIAL = (() => {
  const { abs, floor, max, min, PI, round, sin, sqrt } = Math;
  const { rnd, RED, GOLD, BLUE, GREEN, CREAM, PARTY, lateness } = ENGENHOCAS_ARRAIAL;
  const { PINK, TILE, WOOD, STONE, box, framed, write } = CASAS_ARRAIAL;
  const STRAW = [COLOR.fieldLight, COLOR.field, COLOR.fieldDark];

  // --- O corpo ----------------------------------------------------------------------------------------------------
  // Todo bicho é pintado virado para a direita, com medidas a partir do meio dos pés: "x" para a frente, "up" para cima. A pose diz
  // quanto ele salta (hop), quanto se inclina (lean), onde estão as mãos e os pés e se ele olha para o alto (gaze)
  const rigOf = (brush, { hop = 0, lean = 0 }) => {
    const middle = brush.width / 2, foot = brush.height - 2, at = ([x, up]) => [middle + x + lean * up, foot - up - hop];
    return {
      limb: (points, ...look) => brush.limb(points.map(at), ...look),
      oval: (x, up, wide, tall, paint) => brush.oval(...at([x, up]), wide, tall, paint),
      dot: (x, up, color) => brush.put(...at([x, up]), color),
      patch: (x, up, wide, tall, color) => {
        const [left, row] = at([x, up]);
        for (let j = 0; j < tall; j++) for (let i = 0; i < wide; i++) brush.put(left + i, row + j, color);
      },
    };
  };
  // Pelo e pena: luz pela frente e pelo alto. Pano: xadrez, ou chita de bolinhas
  const fur = ([light, main, dark]) => (distance, across, down) => (
    across * 0.7 - down * 0.8 > 0.55 ? light : across * 0.7 - down * 0.5 < -0.5 ? dark : main
  );
  const plaid = ([light, main, dark], wide, tall) => (_, across, down) => {
    const i = round(across * wide + 40), j = round(down * tall + 40), hits = (i % 4 < 2) + (j % 4 < 2);
    return hits === 2 ? dark : hits ? main : light;
  };
  const dotted = ([light, main, dark], wide, tall) => (_, across, down) => {
    const i = round(across * wide + 40), j = round(down * tall + 40);
    return j % 4 === 0 && (i + (j % 8 ? 2 : 0)) % 4 === 0 ? COLOR.white : across > 0.45 ? light : across < -0.5 ? dark : main;
  };
  const hatOn = (rig, x, up, wide = 9) => { // chapéu de palha desfiado
    rig.oval(x, up, wide, 2, (distance, across, down) => (down > 0.2 ? STRAW[2] : across > 0 ? STRAW[0] : STRAW[1]));
    rig.oval(x, up + 3, wide * 0.55, 3.6, (distance, across) => (across > 0.2 ? STRAW[0] : STRAW[1]));
    rig.patch(x - wide * 0.5, up + 2, round(wide), 2, RED[1]);
    rig.dot(x - wide - 1, up - 1, STRAW[1]); rig.dot(x + wide + 1, up - 1, STRAW[0]);
  };
  // O braço da frente: erguido, ele passa por trás da cabeça; baixo, pela frente do peito
  const armOn = (rig, isBehind, from, hand, wide, light, dark, palm) => {
    if (hand[1] > 23 !== isBehind) return;
    rig.limb([from, hand], ...wide, light, dark); if (palm) rig.oval(...hand, 2.2, 2.2, palm);
  };
  const eyeOn = (rig, x, up, tall = 3) => { rig.patch(x, up, 2, tall, COLOR.ink); rig.dot(x + 1, up, COLOR.white); };

  // --- Quem é quem -------------------------------------------------------------------------------------------------
  // Cada um recebe o corpo e a pose: { hands: [de trás, da frente], feet: [de trás, da frente], gaze, ... }

  const paintFox = (rig, { hands, feet, gaze = 0, wag = 0 }) => {
    rig.limb([[-4, 11], [-11, 12 + wag], [-16, 20 + wag]], 4, 7, TILE[0], TILE[1]); rig.oval(-16, 22 + wag, 3.4, 4, COLOR.extra10);
    rig.limb([[-3, 20], hands[0]], 4, 3, TILE[1], TILE[2]);
    for (const [n, [x, up]] of feet.entries()) {
      rig.limb([[n ? 3 : -3, 11], [x, up + 2]], 5, 4, n ? BLUE[1] : BLUE[2], BLUE[2]); rig.patch(x - 2, up + 1, 6, 2, COLOR.extra10);
    }
    rig.oval(0, 16, 7, 7.4, plaid([CREAM[0], RED[1], RED[2]], 7, 7.4));
    armOn(rig, true, [3, 20], hands[1], [4, 3], RED[0], RED[1], TILE[0]);
    rig.oval(2, 27 + gaze, 8, 6.6, fur(TILE));
    for (const x of [-3, 5]) {
      rig.limb([[x, 30 + gaze], [x - 1 - gaze, 37]], 6, 1, TILE[1], TILE[1]);
      rig.limb([[x, 32 + gaze], [x - gaze, 34]], 2, 1, COLOR.extra10, COLOR.extra10);
    }
    rig.limb([[7, 25 + gaze], [14, 24 + gaze * 3]], 6, 3, CREAM[0], TILE[1]); rig.oval(4, 23 + gaze, 5, 2.4, CREAM[0]);
    rig.patch(13, 26 + gaze * 3, 3, 2, COLOR.ink);
    eyeOn(rig, 6, 30 + gaze);
    armOn(rig, false, [3, 20], hands[1], [4, 3], RED[0], RED[1], TILE[0]); rig.patch(-4, 22, 9, 2, GOLD[1]);
  };
  const paintOpossum = (rig, { hands, feet, gaze = 0, wag = 0, drum = 0 }) => {
    rig.limb([[-4, 9], [-12, 7], [-17, 13 + wag], [-13, 18 + wag]], 3, 2, PINK[0], PINK[1]);
    rig.limb([[-3, 19], hands[0]], 4, 3, STONE[1], STONE[2]);
    for (const [n, [x, up]] of feet.entries()) {
      rig.limb([[n ? 3 : -3, 10], [x, up + 2]], 5, 4, n ? STONE[1] : STONE[2], STONE[2]); rig.patch(x - 2, up + 1, 6, 2, PINK[1]);
    }
    rig.oval(0, 15, 7.4, 7.4, (distance, across, down) => (
      down > -0.1 || (abs(across) > 0.35 && abs(across) < 0.62) ? BLUE[across > 0.3 ? 0 : 1] : STONE[0]
    ));
    armOn(rig, true, [3, 19], hands[1], [4, 3], STONE[0], STONE[1], PINK[0]);
    for (const x of [-5, 4]) { rig.oval(x, 33 + gaze, 3.4, 3.4, COLOR.extra10); rig.dot(x + 1, 34 + gaze, PINK[0]); }
    rig.oval(1, 26 + gaze, 7.4, 6.4, fur([CREAM[0], STONE[0], STONE[1]]));
    rig.limb([[6, 25 + gaze], [15, 23 + gaze * 3]], 6, 2, CREAM[0], CREAM[1]); rig.patch(14, 25 + gaze * 3, 3, 2, PINK[1]);
    rig.limb([[1, 31 + gaze], [6, 27 + gaze]], 4, 3, STONE[2], STONE[2]); eyeOn(rig, 6, 29 + gaze);
    if (drum) { // a zabumba, pendurada no pescoço
      rig.oval(10, 12, 8, 8, (distance) => (distance > 0.72 ? RED[1] : distance > 0.55 ? RED[2] : CREAM[0]));
      rig.limb([hands[1], [11, 12 + (drum - 1) * 9]], 2, 2, WOOD[0], WOOD[1]);
    }
    armOn(rig, false, [3, 19], hands[1], [4, 3], STONE[0], STONE[1], PINK[0]);
    hatOn(rig, -1 - gaze, 32 + gaze * 1.4);
  };
  const paintOwl = (rig, { hands, feet, gaze = 0, bell = 0 }) => {
    rig.limb([[-5, 14], hands[0]], 8, 4, WOOD[1], WOOD[2]);
    for (const [n, [x, up]] of feet.entries()) {
      rig.limb([[n ? 3 : -2, 8], [x, up + 1]], 3, 2, CREAM[1], CREAM[2]); rig.patch(x - 1, up + 1, 5, 2, GOLD[2]);
    }
    rig.oval(0, 13, 8, 8, (distance, across, down) => (
      across > 0.05 ? (round(down * 8 + 40) % 3 === 0 && round(across * 8 + 40) % 3 ? WOOD[1] : CREAM[across > 0.6 ? 0 : 1])
        : round(across * 8 + down * 16 + 80) % 5 === 0 ? CREAM[1] : WOOD[1]
    ));
    armOn(rig, true, [5, 15], hands[1], [7, 3], WOOD[0], WOOD[1]);
    rig.oval(1, 23 + gaze, 8.4, 6.6, fur(WOOD)); rig.oval(5, 23 + gaze * 1.6, 5.4, 4.8, CREAM[1]);
    rig.oval(5, 23 + gaze * 1.6, 3.4, 3.4, GOLD[0]); rig.oval(6, 23 + gaze * 2, 1.6, 1.8, COLOR.ink);
    rig.dot(7, 24 + gaze * 2, COLOR.white);
    rig.oval(-2, 24 + gaze, 2.4, 2.6, GOLD[1]); rig.dot(-1, 24 + gaze, COLOR.ink);
    rig.limb([[10, 22 + gaze * 2], [11, 19 + gaze * 2]], 2, 1, GOLD[2], GOLD[2]);
    armOn(rig, false, [5, 15], hands[1], [6, 3], WOOD[0], WOOD[1]);
    if (bell) { // o triângulo, pendurado na asa
      const [x, up] = hands[1], base = up - 9, corners = [[x, up], [x - 5 + bell * 2, base], [x + 5 + bell * 2, base]];
      corners.forEach((corner, n) => rig.limb([corner, corners[(n + 1) % 3]], 2, 2, CREAM[0], STONE[0]));
    }
    hatOn(rig, -1 - gaze, 29 + gaze * 1.5, 8);
  };
  const paintFrog = (rig, { hands, feet, gaze = 0, squeeze = 0 }) => {
    rig.limb([[-3, 13], hands[0]], 3, 3, GREEN[1], GREEN[2]);
    for (const [n, [x, up]] of feet.entries()) {
      rig.limb([[n ? 4 : -4, 7], [n ? x + 3 : x - 3, up + 5], [x, up + 1]], 5, 3, n ? GREEN[1] : GREEN[2], GREEN[2]);
      rig.patch(x - 3, up + 1, 8, 2, GREEN[n ? 0 : 1]);
    }
    rig.oval(0, 10, 8.4, 7.4, (distance, across, down) => (
      across * 0.9 + down * 0.4 > 0.12 ? CREAM[down < 0 ? 0 : 1] : GREEN[across < -0.5 ? 2 : 1]
    ));
    armOn(rig, true, [4, 13], hands[1], [3, 3], GREEN[0], GREEN[1], GREEN[0]);
    rig.oval(1, 18 + gaze, 9.4, 5.6, fur(GREEN)); rig.limb([[1, 16 + gaze], [10, 17 + gaze * 1.8]], 1, 1, COLOR.ink);
    rig.oval(5, 14 + gaze, 4.6, 1.8, CREAM[0]);
    for (const x of [-3, 6]) {
      rig.oval(x, 23 + gaze, 3.4, 3.4, GREEN[x > 0 ? 0 : 1]); rig.oval(x + 1, 23 + gaze, 2, 2.2, GOLD[0]);
      rig.patch(x + 1, 24 + gaze * 1.5, 2, 3, COLOR.ink);
    }
    if (squeeze) { // a sanfona, que abre e fecha
      const wide = squeeze, folds = [[14, 11, RED[1]], [14, 11, RED[1]], [13, 9, CREAM[0]], [13, 9, RED[2]]];
      for (let i = 0; i < wide; i++) { const [up, tall, tone] = folds[i % 4]; rig.patch(3 - wide / 2 + i, up, 1, tall, tone); }
      for (const [x, tone] of [[-wide / 2 - 1, WOOD[1]], [3 + wide / 2, WOOD[0]]]) { // as duas caixas, com os botões
        rig.patch(x, 15, 4, 13, tone); for (let k = 0; k < 4; k++) rig.dot(x + 1, 13 - k * 3, CREAM[0]);
      }
    }
    armOn(rig, false, [4, 13], hands[1], [3, 3], GREEN[0], GREEN[1], GREEN[0]);
  };
  const paintSeriema = (rig, { hands, feet, gaze = 0, wag = 0 }) => {
    for (const [n, [x, up]] of feet.entries()) {
      rig.limb([[n ? 2 : -3, 17], [n ? x + 1 : x - 3, up + 9], [x, up + 1]], 2, 2, n ? RED[0] : RED[1], RED[1]);
      rig.patch(x - 1, up + 1, 6, 2, RED[1]);
    }
    rig.limb([[-6, 22], [-17, 25 + wag]], 7, 3, STONE[0], STONE[1]); rig.limb([[-6, 20], [-16, 21 + wag]], 3, 2, CREAM[1], STONE[2]);
    rig.limb([[-4, 24], hands[0]], 4, 3, STONE[1], STONE[2]);
    // a barra de babados
    rig.oval(0, 21, 9, 7, dotted(PINK, 9, 7));
    for (let i = -9; i < 9; i += 3) rig.patch(i, 16 + (i % 2 ? 1 : 0), 3, 3, i % 2 ? CREAM[0] : PINK[0]);
    rig.limb([[5, 24], [8 - gaze, 32], [8 - gaze, 39]], 5, 4, CREAM[0], STONE[0]);
    rig.oval(9 - gaze, 40, 5, 4, fur([CREAM[0], STONE[0], STONE[1]]));
    rig.limb([[13 - gaze, 40 + gaze], [19 - gaze, 39 + gaze * 3]], 3, 1, RED[0], RED[1]); eyeOn(rig, 9 - gaze, 42, 2);
    // o topete
    rig.limb([[13 - gaze, 43 + gaze], [16 - gaze, 48 + gaze]], 1, 1, STONE[0]);
    rig.limb([[12 - gaze, 43 + gaze], [13 - gaze, 49 + gaze]], 1, 1, CREAM[0]);
    rig.limb([[4, 24], hands[1]], 5, 3, STONE[0], STONE[1]); hatOn(rig, 7 - gaze * 1.6, 44 + gaze * 0.6, 7);
  };

  // --- As poses ------------------------------------------------------------------------------------------------------------
  // Os quadros de cada um, nesta ordem: dois da dança, um olhando para o alto de braços abertos e dois da corrida
  const DANCE = [
    { hop: 0, lean: -0.08, hands: [[-10, 13], [15, 35]], feet: [[-4, 0], [6, 5]], wag: 0 },
    { hop: 2, lean: 0.08, hands: [[-13, 30], [11, 15]], feet: [[-6, 4], [4, -2]], wag: 3 },
  ];
  const AWE = { lean: -0.05, hands: [[-13, 31], [15, 36]], feet: [[-4, 0], [4, 0]], gaze: 2 };
  const RUN = [
    { hop: 2, lean: 0.24, hands: [[-10, 15], [10, 20]], feet: [[-10, 4], [8, 1]], wag: 4 },
    { hop: 0, lean: 0.24, hands: [[3, 13], [-4, 14]], feet: [[1, 5], [-3, 0]], wag: 1 },
  ];
  const lower = (pose, by) => ({ ...pose, hands: pose.hands.map(([x, up]) => [x, up - by]) });
  const CAST = { // nome: [largura, altura, pintar, poses]
    Raposa: [48, 46, paintFox, [...DANCE, AWE, ...RUN]],
    Gamba: [48, 46, paintOpossum, [...DANCE, AWE, ...RUN].map((pose) => lower(pose, 1))],
    Coruja: [56, 46, paintOwl, [
      ...[...DANCE, AWE].map((pose) => lower(pose, 5)),
      { lean: 0.42, hop: 5, hands: [[-28, 30], [-21, 34]], feet: [[-9, 5], [-6, 3]] },
      { lean: 0.42, hop: 5, hands: [[-14, 3], [-3, -1]], feet: [[-9, 5], [-6, 3]] },
    ]],
    Sapo: [54, 40, paintFrog, [
      ...[...DANCE, AWE].map((pose) => lower(pose, 9)),
      { lean: 0.1, hands: [[-6, 5], [9, 5]], feet: [[-4, 0], [5, 0]] },
      { lean: 0.5, hop: 3, hands: [[-2, 5], [13, 14]], feet: [[-16, 2], [-12, 0]] },
    ]],
    Seriema: [48, 58, paintSeriema, [
      { lean: -0.04, hands: [[-11, 17], [12, 32]], feet: [[-4, 0], [6, 6]] },
      { hop: 2, lean: 0.05, hands: [[-10, 31], [11, 16]], feet: [[-7, 5], [3, -2]], wag: 3 },
      { hands: [[-11, 32], [13, 33]], feet: [[-3, 0], [4, 0]], gaze: 2 },
      { hop: 2, lean: 0.16, hands: [[-12, 26], [2, 14]], feet: [[-14, 6], [10, 3]], wag: 3 },
      { lean: 0.16, hands: [[-10, 17], [4, 16]], feet: [[3, 7], [-3, 0]] },
    ]],
    // a banda do coreto
    Sanfoneiro: [48, 40, paintFrog, [
      { lean: -0.06, hands: [[-7, 9], [12, 9]], feet: [[-4, 0], [5, 0]], squeeze: 9 },
      { hop: 1, lean: 0.06, hands: [[-10, 10], [16, 11]], feet: [[-4, -1], [6, 3]], squeeze: 17 },
    ]],
    Zabumbeiro: [48, 46, paintOpossum, [
      { lean: -0.03, hands: [[-8, 13], [16, 23]], feet: [[-4, 0], [5, 0]], drum: 1.5 },
      { hop: 1, lean: 0.04, hands: [[-8, 15], [16, 17]], feet: [[-4, -1], [5, -1]], drum: 1 },
    ]],
    Triangueiro: [52, 42, paintOwl, [
      { lean: -0.05, hands: [[-9, 12], [17, 19]], feet: [[-3, 0], [4, 0]], bell: 0.4 },
      { hop: 1, lean: 0.05, hands: [[-12, 24], [17, 20]], feet: [[-3, -1], [4, 2]], bell: -0.6 },
    ]],
  };
  const nameOf = (who, n) => `arraial${who}${n + 1}`;
  const portrait = (width, height, paint, pose) => drawing(width, height, (brush) => {
    paint(rigOf(brush, pose), pose); inkAround(brush);
  });
  const FRAMES = Object.fromEntries(Object.entries(CAST).flatMap(([who, [width, height, paint, poses]]) => (
    poses.map((pose, n) => [nameOf(who, n), portrait(width, height, paint, pose)])
  )));

  // --- Os filhotes dos ovos ---------------------------------------------------------------------------------------------------

  const paintOwlet = (rig, { flap }) => {
    for (const x of [-3, 2]) rig.patch(x, 1, 3, 2, GOLD[2]);
    for (const side of [-1, 1]) rig.limb([[side * 4, 6], [side * (flap ? 8 : 6), flap ? 9 : 2]], 3, 2, WOOD[0], WOOD[1]);
    rig.oval(0, 5, 5, 4, (_, across, down) => (round(down * 4 + 40) % 2 && round(across * 5 + 40) % 2 ? WOOD[0] : CREAM[1]));
    rig.oval(0, 9, 6.4, 4.4, fur(WOOD));
    for (const x of [-2.6, 3]) { rig.oval(x, 9, 2.7, 2.7, GOLD[0]); rig.patch(x, 10, 2, 2, COLOR.ink); }
    rig.patch(0, 7, 1, 2, GOLD[2]);
    rig.oval(0, 13, 8, 1.4, STRAW[1]); rig.oval(0, 15, 4.6, 1.6, STRAW[0]); rig.patch(-4, 14, 9, 1, RED[1]);
  };
  const paintFroglet = (rig, { flap }) => {
    for (const x of [-7, 3]) rig.patch(x, 1, 5, 2, GREEN[0]);
    rig.oval(0, 4, 6, 4, GREEN[1]); rig.oval(0, 8, 7.4, 4, fur(GREEN)); rig.limb([[-3, 7], [4, 7]], 1, 1, COLOR.ink);
    for (const x of [-4, 4]) {
      rig.oval(x, 12, 2.7, 2.7, GREEN[x > 0 ? 0 : 1]); rig.oval(x, 12, 1.6, 1.6, GOLD[0]);
      rig.dot(x, 12, COLOR.ink); rig.dot(x, 11, COLOR.ink);
    }
    const wide = flap ? 10 : 5; // a sanfoninha
    for (let i = 0; i < wide; i++) rig.patch(i - wide / 2, 5, 1, 5, [CREAM[0], RED[1], RED[2]][i % 3]);
    for (const x of [-wide / 2 - 2, wide / 2]) rig.patch(x, 6, 2, 6, WOOD[0]);
  };
  const paintSeriemaChick = (rig, { flap }) => {
    rig.limb([[-2, 4], [flap ? -5 : -2, 1]], 1, 1, RED[1]); rig.limb([[2, 4], [flap ? 4 : 2, 1]], 1, 1, RED[1]);
    for (const x of flap ? [-5, 4] : [-2, 2]) rig.patch(x, 1, 3, 1, RED[1]);
    rig.limb([[-4, 8], [-9, flap ? 12 : 10]], 3, 1, STONE[0], STONE[1]); rig.oval(0, 7, 6, 3.6, dotted(PINK, 6, 4));
    for (let i = -6; i < 6; i += 2) rig.patch(i, 4, 2, 1, i % 4 ? CREAM[0] : PINK[0]);
    rig.limb([[3, 9], [4, 11]], 3, 3, CREAM[0], STONE[0]); rig.oval(5, 12, 3.4, 3, fur([CREAM[0], STONE[0], STONE[1]]));
    rig.patch(8, 12, 3, 1, RED[1]); rig.patch(6, 13, 1, 2, COLOR.ink);
    rig.limb([[7, 14], [9, 16]], 1, 1, STONE[0]); rig.oval(2, 15, 2, 1.6, RED[1]); rig.dot(2, 15, GOLD[0]);
    if (flap) rig.limb([[-1, 9], [-5, 13]], 2, 1, STONE[0], STONE[1]);
  };
  const CHICKS = {
    arraialCorujinha: [20, 20, paintOwlet], arraialSapinho: [20, 18, paintFroglet], arraialSeriemma: [22, 19, paintSeriemaChick],
  };
  const CHICK_FRAMES = Object.fromEntries(Object.entries(CHICKS).flatMap(([name, [width, height, paint]]) => (
    [0, 1].map((flap) => [`${name}${flap + 1}`, portrait(width, height, paint, { hop: flap, flap })])
  )));

  addSprites({ ...FRAMES, ...CHICK_FRAMES });

  // --- As plantas ----------------------------------------------------------------------------------------------------------------

  const LEAF = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark];
  const paintCorn = (brush) => { // pé de milho: colmo, folhas arqueadas, espiga e pendão
    const { width, height } = brush, middle = width / 2, foot = height - 1, tall = height - 8, bend = brush.jitter(5);
    const at = (up) => middle + bend * (up / tall) ** 2;
    brush.limb([[middle, foot], [at(tall * 0.5), foot - tall * 0.5], [at(tall), foot - tall]], 4, 2, LEAF[0], LEAF[1]);
    for (let n = 0; n < 7; n++) {
      const up = 8 + n * (tall / 8), side = n % 2 ? 1 : -1, reach = 15 - n, x = at(up);
      const [light, dark] = side > 0 ? LEAF : LEAF.slice(1), tip = foot - up - 2 + brush.randomInt(5);
      brush.limb([[x, foot - up], [x + side * reach * 0.6, foot - up - 9], [x + side * reach, tip]], 4, 1, light, dark);
    }
    for (const [up, side] of [[tall * 0.42, 1], [tall * 0.6, -1]].slice(0, 1 + brush.randomInt(2))) {
      const x = at(up) + side * 5, y = foot - up; brush.oval(x, y, 3, 6, (_, across) => (across > 0 ? LEAF[0] : LEAF[1]));
      brush.oval(x + side, y - 5, 2, 4, GOLD[1]); brush.put(x + side + 1, y - 7, GOLD[0]); brush.put(x + side, y - 9, RED[2]);
    }
    for (const lean of [-6, -3, 0, 3, 6]) {
      brush.limb([[at(tall), foot - tall], [at(tall) + lean, foot - tall - 8 + abs(lean) * 0.6]], 1, 1, lean > 0 ? STRAW[0] : STRAW[1]);
    }
  };
  const paintScarecrow = (brush) => {
    const { width, height } = brush, middle = width / 2, foot = height - 1;
    brush.limb([[middle, foot], [middle, 14]], 4, 4, WOOD[0], WOOD[2]); brush.limb([[2, 32], [width - 3, 28]], 3, 3, WOOD[0], WOOD[1]);
    brush.oval(middle, 38, 11, 13, plaid([CREAM[1], BLUE[1], BLUE[2]], 11, 13));
    brush.limb([[middle - 6, 32], [6, 34]], 9, 7, BLUE[1], BLUE[2]);
    brush.limb([[middle + 6, 31], [width - 7, 31]], 9, 7, BLUE[0], BLUE[1]);
    for (let n = 0; n < 26; n++) {
      const side = n % 3 - 1, x = side ? middle + side * (width / 2 - 5) : middle + brush.jitter(16), y = side ? 32 : 50;
      brush.limb([[x, y], [x + side * 5 + brush.jitter(6), y + 3 + brush.randomInt(6)]], 1, 1, STRAW[brush.randomInt(3)]);
    }
    brush.oval(middle, 18, 8, 8, (_, across, down) => (across * 0.7 - down * 0.6 > 0.4 ? CREAM[0] : across < -0.5 ? CREAM[2] : CREAM[1]));
    for (const x of [-4, 3]) for (const [i, j] of [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]]) brush.put(middle + x + i, 15 + j, COLOR.ink);
    for (let i = -4; i < 6; i++) brush.put(middle + i, 22 + (abs(i - 1) > 3 ? -1 : 0), i % 2 ? COLOR.ink : CREAM[2]);
    brush.oval(middle, 10, 14, 2.4, STRAW[1]); brush.oval(middle + 1, 6, 7, 5, (_, across) => (across > 0.1 ? STRAW[0] : STRAW[1]));
    box(brush, middle - 6, 8, 14, 2, RED[1]);
    inkAround(brush);
  };
  // O arco de bambu da entrada, com a faixa da festa. O vão tem a largura do caminho
  const paintArch = (brush) => {
    const { width, height } = brush, foot = height - 1, rise = (x) => 34 - 22 * sin(((x - 8) / (width - 16)) * PI);
    for (const x of [8, width - 9]) {
      for (let y = 30; y <= foot; y++) for (let i = -3; i < 4; i++) {
        brush.put(x + i, y, abs(i) === 3 ? COLOR.ink : y % 19 === 5 ? COLOR.logDark : i > 0 ? COLOR.logLight : COLOR.log);
      }
      paintFoliage(brush, x, foot - 5, 9, 7, LEAF); paintFoliage(brush, x, 32, 9, 8, LEAF);
    }
    for (let x = 6; x < width - 6; x++) for (let k = 0; k < 6; k++) {
      brush.put(x, rise(x) + k, k === 0 || k === 5 ? COLOR.ink : x % 21 === 9 ? COLOR.logDark : k < 3 ? COLOR.logLight : COLOR.log);
    }
    for (let x = 14, n = 0; x < width - 20; x += 10, n++) for (let k = 0; k < 9; k++) for (let j = 0; j < 8; j++) { // bandeirinhas
      if (k <= 5 || abs(j - 3.5) >= k - 5) brush.put(x + j, rise(x + j) + 6 + k, PARTY[n % 5][j > 5 ? 0 : j < 1 ? 2 : 1]);
    }
    const wide = 76, left = width / 2 - wide / 2; framed(brush, left, 28, wide, 19, COLOR.ink, RED[1]);
    box(brush, left + 1, 29, wide - 2, 2, RED[0]); box(brush, left + 1, 44, wide - 2, 2, RED[2]);
    write(brush, 'ARRAIAL', width / 2, 34, COLOR.extra1);
  };
  // A árvore do balãozinho: tronco torto, um galho seco comprido em que ele se enroscou, e a copa por trás do galho do ovo
  const paintTree = (brush) => {
    const { height } = brush, foot = height - 1, wood = [COLOR.logLight, COLOR.log, COLOR.logDark];
    const spine = (up) => 152 - 22 * sin((up / 300) * PI * 0.8) + max(0, up - 200) * 0.12;
    const girth = (up) => 15 - up * 0.027 + 14 * Math.exp(-up / 9);
    const crown = [[92, 78, 56, 32], [176, 70, 62, 40], [138, 40, 72, 32], [208, 110, 38, 24], [118, 102, 40, 18]];
    for (const [x, y, wide, tall] of crown) {
      paintFoliage(brush, x, y, wide, tall, [COLOR.leaf, COLOR.leafDark, COLOR.treeDark], { tuft: 2.6 });
    }
    for (let up = 0; up < 306; up++) for (let i = -girth(up); i <= girth(up); i++) { // o tronco, com a casca em lascas compridas
      const across = i / girth(up), twist = i + 40 + sin(up * 0.05) * 3, flake = floor(twist / 5);
      const isCrack = wrap(twist, 5) < 1 && (up + flake * 37) % 46 > 7, isBright = across > 0.55 || (up + flake * 23) % 31 < 2;
      brush.put(spine(up) + i, foot - up, wood[isCrack ? 2 : across < -0.35 ? 2 : isBright ? 0 : 1]);
    }
    const branch = (points, wide, thin = 3) => brush.limb(points, wide, thin, wood[0], wood[1]), at = (up) => [spine(up), foot - up];
    branch([at(190), [92, foot - 208], [60, foot - 203], [30, foot - 199]], 10); // o galho seco
    branch([[76, foot - 206], [60, foot - 220], [54, foot - 232]], 4, 1); branch([[52, foot - 202], [44, foot - 192]], 3, 1);
    branch([at(140), [170, foot - 158], [186, foot - 160], [196, foot - 168]], 7, 2);
    branch([at(228), [166, foot - 256], [200, 100]], 10, 5); branch([at(244), [110, foot - 272], [92, 96]], 8, 5);
    for (const [x, y, wide, tall] of [[170, 88, 40, 16], [92, 94, 27, 12], [198, 62, 28, 15], [140, 24, 42, 14], [132, 72, 30, 13]]) {
      paintFoliage(brush, x, y, wide, tall, LEAF);
    }
  };

  // A ramada que guarda o ovo do balãozinho: folhas na frente dele, com a palha do ninho espetada para fora. É a pista
  const paintBough = (brush) => {
    const { height } = brush, straw = [COLOR.nestLight, COLOR.nest, COLOR.nestDark];
    for (const [x, y, wide, tall] of [[62, 34, 32, 20], [28, 38, 26, 17], [48, 20, 30, 16], [80, 24, 22, 15]]) {
      paintFoliage(brush, x, y, wide, tall, LEAF);
    }
    const nest = { x: 47, y: height - 17, wide: 20, deep: 11 }; // o fundo do ninho: palha trançada, com pontas soltas
    for (let i = -nest.wide; i <= nest.wide; i++) {
      const down = nest.deep * sqrt(1 - (i / (nest.wide + 1)) ** 2);
      for (let k = 0; k < down; k++) {
        const isStrand = (i + k * 2) % 5 === 0 || (i - k * 2 + 60) % 7 === 0;
        brush.put(nest.x + i, nest.y + k, down - k < 1.5 ? COLOR.ink : isStrand ? straw[0] : i < -6 ? straw[1] : straw[2]);
      }
    }
    for (const [i, lean, long] of [[-15, -5, 6], [-7, -2, 5], [4, 2, 6], [12, 4, 5]]) {
      const y = nest.y + nest.deep * sqrt(1 - (i / (nest.wide + 1)) ** 2) - 2;
      brush.limb([[nest.x + i, y], [nest.x + i + lean, y + long]], 1, 1, straw[0], straw[1]);
    }
    for (const [x, y, wide, tall] of [[26, 42, 14, 6], [50, 42, 20, 6], [76, 43, 18, 7]]) paintFoliage(brush, x, y, wide, tall, LEAF);
  };

  const PLANTS = { // nome: [largura, altura, pintar, semente]
    arraialRamada: [106, 62, paintBough, 21],
    arraialMilhoA: [38, 74, paintCorn, 3], arraialMilhoB: [38, 66, paintCorn, 14], arraialMilhoC: [38, 82, paintCorn, 29],
    arraialEspantalho: [50, 78, paintScarecrow, 5], arraialArco: [132, 116, paintArch, 6], arraialArvore: [250, 380, paintTree, 8],
  };
  addSprites(Object.fromEntries(Object.entries(PLANTS).map(
    ([name, [width, height, paint, seed]]) => [name, drawing(width, height, paint, seed)]
  )));

  // --- O que eles fazem --------------------------------------------------------------------------------------------------------------
  // Cada um dança no seu lugar. Quando o balão sobe, olha para ele de braços abertos; com o aviso "flees" ele corre para a direita (ou
  // voa, ou salta), se o tatu já estiver a "near" px; com "flees" vazio, ele só dança. Com "den", para onde ele corre é a porta do
  // abrigo, e ali ele some
  const BEAT = 2.7; // passos por segundo, no compasso da festa
  // Como cada um foge: quanto sobe por segundo, o pulinho do passo e os passos por segundo
  const GAITS = {
    Coruja: { lift: 34, hop: 5, pace: 8 }, Sapo: { lift: 0, hop: 17, pace: 2.6 }, Seriema: { lift: 0, hop: 3, pace: 6.5 },
  };
  const WALK = { lift: 0, hop: 3, pace: 7 }, TALL = 60; // o dos outros; e quanto acima dos pés se procura o chão
  const RUNNERS = { Sanfoneiro: 'Sapo', Zabumbeiro: 'Gamba', Triangueiro: 'Coruja' };

  // Com o tatu já no abrigo, o jogo não mexe mais em nada: quem ficou para trás segue correndo só no desenho, até entrar também
  const homeward = (item, ground, late) => {
    const x = item.x + item.speed * late;
    return {
      ...item, x, who: RUNNERS[item.who] ?? item.who, clock: item.clock + late, run: max(item.run, item.wait) + late, flip: false,
      height: floorAt(ground, x, item.height + TALL),
    };
  };

  const arraialBicho = {
    create: ({
      x, y, on, who, flip = false, still = false, far = true, calls = false,
      flees = 'arraial-cai', near = Infinity, speed = 285, den = 9090,
    }, ground) => ({
      x, width: 1, height: y ?? standHeight(ground, { x, on }), who, flip, still, far, flees, near, speed, den, calls,
      seed: round(x * 0.37), clock: rnd(round(x), 5) * 0.12, fall: 0, run: -1, wait: 0.1 + rnd(round(x), 6) * 0.4,
    }),
    step: (item, { hero, ground, signals, items }, dt) => {
      const clock = item.clock + dt;
      if (item.run < 0) {
        if (signals[item.flees] !== undefined && hero.x > item.x - item.near) {
          return { ...item, clock, run: 0, who: RUNNERS[item.who] ?? item.who };
        }
        if (!item.flees || signals['arraial-sobe'] === undefined) return { ...item, clock };
        const balloon = items.find(({ kind }) => kind === 'arraialBalaoGrande');
        return balloon ? { ...item, clock, awe: true, flip: centerX(balloon) < item.x } : { ...item, clock, awe: false };
      }
      const run = item.run + dt;
      if (run < item.wait) return { ...item, clock, run };
      const x = item.x + item.speed * dt, lift = GAITS[item.who]?.lift ?? 0;
      if (x > item.den || x > hero.x + 760 || x < hero.x - 460) return { item: null, events: [] };
      // na água, ele nada com a cabeça de fora
      const pool = ground.pools.find(({ kind, x: left, width, level }) => (
        kind === 'water' && x > left && x < left + width && item.height < level + 8
      ));
      const base = max(floorAt(ground, x, item.height + 30), pool ? pool.level - 15 : -Infinity);
      const fall = item.height > base + 1 ? item.fall + 900 * dt : 0, rise = item.height < base + 90 ? lift * dt : 0;
      const height = lift ? max(base, item.height) + rise : max(base, item.height - fall * dt);
      return { ...item, clock, run, x, height, fall, flip: false, far: item.far && x < item.den - 260 };
    },
    draw: (frame, resting, stage) => {
      const { lens, world: { ground } } = stage, late = lateness(stage), item = late ? homeward(resting, ground, late) : resting;
      if (item.x > item.den) return;
      const { who, clock, run, seed } = item, isRunning = run >= item.wait, isCalling = item.calls && !isRunning;
      const gait = GAITS[who] ?? WALK, step = isRunning ? run * gait.pace : clock * BEAT + seed * 0.5;
      const phase = wrap(step, 1), isUp = who === 'Sapo' ? abs(phase - 0.5) < 0.36 : phase < 0.5;
      const isGazing = (item.awe || run >= 0 || isCalling) && CAST[who][3].length > 2; // os da banda só têm os quadros de tocar
      const pose = isRunning ? (isUp ? 4 : 3) : isGazing ? 2 : floor(step) % 2;
      const hop = isRunning ? sin(phase * PI) * gait.hop : isCalling || item.awe ? abs(sin(clock * 6 + seed)) * 4 : 0;
      // na quadrilha, de quatro em quatro passos eles se viram
      const turns = !item.still && !isRunning && !item.awe && !isCalling && floor(step / 4) % 2 === 1;
      const sprite = SPRITES[nameOf(who, pose)], picture = item.flip !== turns ? mirrorOf(sprite) : sprite;
      const left = lens.column(item.x) - (picture.width >> 1), top = lens.row(item.height + hop) + SINK - picture.height + 1;
      if (item.den - item.x > 60) { frame.blit(picture, left, top); return; }
      const edge = lens.column(item.den); // quem entra no abrigo some no escuro da porta
      for (let j = 0; j < picture.height; j++) for (let i = 0; i < min(picture.width, edge - left); i++) {
        const color = picture.get(i, j); if (color) frame.set(left + i, top + j, color);
      }
    },
  };

  return { sizeOf: (name) => PLANTS[name], gadgets: { arraialBicho } };
})();
