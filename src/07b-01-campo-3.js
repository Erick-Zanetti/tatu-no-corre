/* =====================================================================================================
   BIOMA DO CAMPO ABERTO, terceira parte: os vizinhos do tatu, os filhotes dos ovos, o ar e a ficha do bioma
   Em cada matriz: # contorno | . vazio. As outras letras estão na legenda de cada bicho
   ===================================================================================================== */

const BIOMA_CAMPO = (() => {
  // Completa as linhas curtas com vazio, para a matriz ficar legível
  const art = (legend, rows) => () => {
    const width = Math.max(...rows.map((row) => row.length));
    return sprite({ '#': 'ink', ...legend }, rows.map((row) => row.padEnd(width, '.')));
  };
  // Um quadro que troca só algumas linhas de outro: { linha: 'desenho novo' }
  const change = (rows, lines) => rows.map((row, i) => lines[i] ?? row);
  // Cabeça de lado, como faz a coruja que estranha alguém: as linhas de cima escorregam "far" px, e a última das "neck", nada
  const tilt = (rows, neck, far) => rows.map((row, i) => (i < neck ? '.'.repeat(Math.round(far * (1 - i / neck))) + row : row));

  // --- Coruja-buraqueira: k m l penas, w branco, y olho, b bico, f pernas compridas
  const OWL = { k: 'ticoDark', m: 'tico', l: 'ticoLight', w: 'birdCream', y: 'canary', b: 'finchBeak', f: 'capyLight' };
  const OWL_REST = [
    '.....#######',
    '...##mmmmmmm##',
    '..#mlmmlmmlmmm#',
    '.#mmwwwmmmwwwmm#',
    '.#mwwwwwmwwwwwm#',
    '.#mwyyywwwyyywm#',
    '.#mwy#ywbwy#ywm#',
    '.#mwyyywbwyyywk#',
    '.#mmwwwwbwwwwmk#',
    '..#mmkkwwwkkmk#',
    '..#lwwwkkkwwwk#',
    '.#lmlwwwwwwwmlk#',
    '.#mmmwkwwwkwmmk#',
    '.#mlmwwwwwwwmlk#',
    '.#mmmmwkwkwmmmk#',
    '.#klmmwwwwwmlkk#',
    '..#kmmmwwwmmmk#',
    '..#kkmlmmmlmkk#',
    '...#kkkmmmkkk#',
    '....##k###k##',
    '......#f#f#',
    '......#f#f#',
    '.....#ff#ff#',
    '.....###.###',
  ];
  const OWL_WINK = change(OWL_REST, { 5: '.#mwwwwwwwwwwwm#', 6: '.#mwkkkwbwkkkwm#', 7: '.#mwwwwwbwwwwwk#' });

  // --- Codorna: d m l penas riscadas, c papo claro, b bico, f pernas
  const QUAIL = { d: 'ticoDark', m: 'tico', l: 'ticoLight', c: 'birdCream', b: 'finchBeak', f: 'capyLight', w: 'white' };
  const QUAIL_STAND = [
    '..............###',
    '.............#ddd#',
    '............#dlllc#',
    '............#lcwcl##',
    '............#llc#cbb#',
    '............#dlccc##',
    '......######llccl#',
    '....##mdlmdlmlccc#',
    '...#mdlmdlmdlmlcl#',
    '..#dlmdlmdlmdlmcc#',
    '.#dmlmdlmdlmdlccc#',
    '#ddmdmlmdlmllcccc#',
    '.##dddmmlmllcccc#',
    '...##dddmllcccc#',
    '.....##########',
    '.......#f#.#f#',
    '.......#f#.#f#',
    '.......##ff##ff#',
  ];
  const QUAIL_STRIDE = change(QUAIL_STAND, { 15: '......#f#...#f#', 16: '.....#f#.....#f#', 17: '....#f#......##f#' });
  const QUAIL_PASS = change(QUAIL_STAND, { 15: '........#ff#', 16: '........#ff#', 17: '.......##fff#' });
  const QUAIL_PECK = [
    '',
    '',
    '',
    '',
    '',
    '......######',
    '....##mdlmdl##',
    '...#mdlmdlmdlm##',
    '..#dlmdlmdlmdlml#',
    '.#dmlmdlmdlmdlmcc#',
    '#ddmdmlmdlmllccddd##',
    '.##dddmmlmllcc#dlllc#',
    '...##dddmllcc#.#lcwcl#',
    '.....########..#llc#c#',
    '.......#f#.#f#..#lcbb#',
    '.......#f#.#f#...##b#',
    '.......##ff##ff#...#',
    '',
  ].slice(0, 17);

  // --- Periquito-rei: o testa laranja, g l d penas, w em volta do olho, b bico, B ponta azul da asa, f pés
  const PARAKEET = { g: 'pequiRind', l: 'pequiRindLight', d: 'pequiRindDark', y: 'canary', o: 'canaryHead', w: 'white', b: 'finchBeak',
    B: 'hatWool', f: 'emaDark' };
  const PARAKEET_REST = [
    '.....#####',
    '...##loooo#',
    '..#gglllooy#',
    '..#gglllwwyb#',
    '..#ggllww#bbb#',
    '..#gglllwwlbb#',
    '..#dggllllllb#',
    '.#ddgggllll##',
    '.#dgdggglll#',
    '#dggddggglll#',
    '#dgggddgglll#',
    '#dBggdgdggll#',
    '#dBBgddgdgl#',
    '.#dBBgddggl#',
    '.#ddBBgdgg#',
    '..#ddBgd##f#',
    '..#gd#dd#ff#',
    '..#gd####.#',
    '.#gd#',
    '.#gd#',
    '#gd#',
    '#d#',
    '##',
  ];
  const PARAKEET_CALL = change(PARAKEET_REST, { // de asa aberta, chamando
    4: '..#ggllww#bbb##',
    5: '..#gglllwwl###',
    6: '..#dgglllll#',
    9: '##ggddggglll#',
    10: '#ggggddgglll#',
    11: '#gBgg#gdggll#',
    12: '#BBg##dgdgl#',
    13: '#B##.#ddggl#',
    14: '##...#gdgg#',
  });

  // --- Lobo-guará: o r pelo, k crina, focinho e pernas pretas, w branco, y olho
  const WOLF = { o: 'fungus', r: 'ticoRust', k: 'birdDark', w: 'birdCream', y: 'canaryLight', d: 'ticoDark' };
  const WOLF_REST = [
    '......................#...#',
    '.....................#r#.#r#',
    '.....................#rw#rw#',
    '.....................#rwwrww#',
    '.....................#oooooo#',
    '....................#oooooooo#',
    '....................#ooo#ooo###',
    '....................#ooooooowwk#',
    '...................#koooowwwwkk#',
    '..................#kkoooowww###',
    '.................#kkkooowww#',
    '....###########..#kkkooowww#',
    '..##oooooooooo####kkkooooww#',
    '.#ooorrooooooooookkkooooow#',
    '.#orrrroooooooooookoooooo#',
    '#orr##orroooooooooooooooo#',
    '#or#.#orrroooooooooooooor#',
    '#rr#.#orrrroooooooooooorr#',
    '#rr#.#rrrr#drrrrroooooorr#',
    '#wr#.#rrr#.#######rrrrrr#',
    '#ww#.#rr#.........#rrrrr#',
    '.##..#dk#.........#dk#dk#',
    '.....#kk#.........#kk#kk#',
    '.....#kk#.........#kk#kk#',
    '.....#kkk#........#k#.#k#',
    '.....#k#k#........#k#.#k#',
    '.....#k#.#k#......#k#.#k#',
    '.....#k#.#k#......#k#.#k#',
    '.....#k#.#k#......#k#.#k#',
    '.....#k#.#k#......#k#.#k#',
    '.....#kk##kk#.....#kk##kk#',
    '.....####.###.....####.###',
  ];
  const WOLF_BLINK = change(WOLF_REST, { 6: '....................#ooodooo###' });
  const WOLF_HOWL = change(WOLF_REST, { // de orelha em pé e boca aberta
    7: '....................#ooooooowwkk#',
    8: '...................#koooowwww###',
    9: '..................#kkoooow##',
    10: '.................#kkkooowwww#',
  });

  // --- Filhotes dos ovos: a codorna do capim, a coruja do cupinzeiro e o periquito do ipê. p bochecha -----------------
  const QUAILLET_COAT = { ...QUAIL, p: 'wormLight' }, OWLET_COAT = { ...OWL, m: 'ticoLight', l: 'nestLight' };
  const PARROTLET_COAT = { ...PARAKEET, p: 'wormLight' };
  const QUAILLET = [
    '.....#####',
    '...##ldldl##',
    '..#ldldldldl#',
    '..#lldllllll#',
    '.#dllllw#lll##',
    '.#ldlll##llbbb#',
    '.#llllllllpbb#',
    '.#dlllllccc##',
    '#ddldllccccc#',
    '#dldlldlcccc#',
    '#ddlddllcccc#',
    '.#ddldllccc#',
    '..##dllccc##',
    '....######',
    '....#f#.#f#',
    '....###.###',
  ];
  const QUAILLET_HOP = change(QUAILLET, {
    4: '.#dlllllllll##', 5: '.#ldlll###lbbb#', 8: '##dldllccccc##', 9: '#ddldlldlccccl#', 10: '#dlddllllcccll#', 11: '.##dldllccc##',
  });
  const OWLET = [
    '....#######',
    '..##mlmmmlm##',
    '.#mmwwmmmwwmm#',
    '.#mwwwwmwwwwm#',
    '#mwyyywwwyyywm#',
    '#mwy#ywbwy#ywm#',
    '#mwyyywbwyyywm#',
    '#mmwwwwbwwwwmm#',
    '.#mmwwwwwwwmm#',
    '.#mlwwwwwwwlm#',
    '#mllwlwwwlwllm#',
    '#mmlwwwlwwwlmm#',
    '#mmmlwwwwwlmmm#',
    '.#mmmllwllmmm#',
    '..###########',
    '...#ff#.#ff#',
    '...####.####',
  ];
  const OWLET_HOP = change(OWLET, {
    4: '#mwwwwwwwwwwwm#', 5: '#mwmmmwbwmmmwm#', 9: '##mlwwwwwwwlm##', 10: '#mllwlwwwlwllm#', 11: '#lmlwwwlwwwlml#', 12: '#l#mlwwwwwlm#l#',
  });
  const PARROTLET = [
    '.....#####',
    '...##lloo##',
    '..#gglloooo#',
    '..#gglllwwy##',
    '.#ggglllw#ybb#',
    '.#ggglllwwybbb#',
    '.#gggllllppbb#',
    '.#dgglllllll#',
    '#ddggglllllll#',
    '#dggdgglllyyl#',
    '#dgggdgllyyyl#',
    '#ddggdgllyyy#',
    '.#ddddggllll#',
    '#gd#########',
    '#d#..#f#.#f#',
    '##...###.###',
  ];
  const PARROTLET_HOP = change(PARROTLET, {
    3: '..#gglllllly##', 4: '.#ggglll###bb#', 5: '.#ggglllllybb##', 6: '.#gggllllpp###', 8: '##dggglllllll##', 9: '#gdgdgglllyylg#',
    10: '#ggd#dgllyyy#g#',
  });

  addSprites({
    campoCoruja1: art(OWL, OWL_REST), campoCoruja2: art(OWL, OWL_WINK), campoCoruja3: art(OWL, tilt(OWL_REST, 10, 3)),
    campoCodorna1: art(QUAIL, QUAIL_STAND), campoCodorna2: art(QUAIL, QUAIL_PECK), campoCodorna3: art(QUAIL, QUAIL_STRIDE),
    campoCodorna4: art(QUAIL, QUAIL_PASS),
    campoPeriquito1: art(PARAKEET, PARAKEET_REST), campoPeriquito2: art(PARAKEET, PARAKEET_CALL),
    campoLobo1: art(WOLF, WOLF_REST), campoLobo2: art(WOLF, WOLF_BLINK), campoLobo3: art(WOLF, WOLF_HOWL),
    campoFilhoteA1: art(QUAILLET_COAT, QUAILLET), campoFilhoteA2: art(QUAILLET_COAT, QUAILLET_HOP),
    campoFilhoteB1: art(OWLET_COAT, OWLET), campoFilhoteB2: art(OWLET_COAT, OWLET_HOP),
    campoFilhoteC1: art(PARROTLET_COAT, PARROTLET), campoFilhoteC2: art(PARROTLET_COAT, PARROTLET_HOP),
  });

  // Cupinzeiro aceso: moram nele larvas de vaga-lume, e cada uma pisca no seu tempo
  const drawLantern = (frame, item, { lens, time }) => {
    const left = lens.column(item.x + item.width / 2) - LANTERN.width / 2, floor = lens.row(item.height) + SINK;
    frame.blit(SPRITES.campoLanterna, left, floor - LANTERN.height);
    LANTERN.lights.forEach(([x, up], i) => {
      const glow = Math.sin(time * (1.1 + (i % 3) * 0.35) + i * 2.3 + item.x);
      if (glow < -0.6) return;
      if (glow > 0.3) for (const [across, down] of CROSS) frame.set(left + x + across, floor - up + down, COLOR.lampGlow);
      frame.set(left + x, floor - up, COLOR.lampCore);
    });
  };

  // --- O ar ------------------------------------------------------------------------------------------------------------

  // Bando ao longe: garças que atravessam o céu na mesma direção do tatu, em "V", e urubus que rodam numa coluna de ar quente
  const EGRET_POSES = [
    ['w......w', '.w....w.', '..wwww..', '...ddww.'],
    ['........', 'www..www', '..wwww..', '...ddww.'],
    ['........', '........', '.wwwwww.', 'w..dd.ww'],
    ['........', 'www..www', '..wwww..', '...ddww.'],
  ];
  const EGRETS = [[0, 0], [-15, 6], [-13, -7], [-31, 12], [-28, -13], [-47, 17]], EGRET_SPAN = 1500;
  const flyEgrets = (frame, { rowAt, scroll, time }) => EGRETS.forEach(([behind, below], n) => {
    const left = Math.round(wrap(420 + behind - scroll + time * 21, EGRET_SPAN)) - 60;
    const top = Math.round(rowAt(132) + below + Math.sin(time * 0.8 + n) * 2);
    if (left > frame.width) return;
    EGRET_POSES[Math.floor(time * 5 + n * 0.7) & 3].forEach((row, j) => [...row].forEach((letter, i) => {
      if (letter !== '.') frame.set(left + i, top + j, letter === 'w' ? COLOR.cloudLight : COLOR.farLight);
    }));
  });
  const VULTURE_SPAN = 1300, VULTURE = [[-4, -1], [-3, -1], [-2, 0], [-1, 0], [0, 1], [1, 0], [2, 0], [3, -1], [4, -1]];
  const circleVultures = (frame, { rowAt, scroll, time }) => {
    const middle = wrap(900 - scroll, VULTURE_SPAN) - 100;
    for (let n = 0; n < 4; n++) {
      const turn = time * (0.32 + n * 0.03) + n * 1.7, x = Math.round(middle + Math.cos(turn) * (26 + n * 7));
      const row = Math.round(rowAt(146 + n * 9) + Math.sin(turn) * 5), bank = Math.sin(turn) > 0.3 ? 1 : 0;
      for (const [across, down] of VULTURE) frame.set(x + across, row + (across > 1 ? down + bank : down), COLOR.farDark);
    }
  };

  // Um cisco que só aparece no sol: dentro das tocas não voa nada
  const speck = (frame, x, y, color) => {
    const column = Math.round(x), row = Math.round(y);
    if (column < 0 || row < 0 || column >= frame.width || row >= frame.height) return;
    if (!frame.shade[row * frame.width + column]) frame.pixels[row * frame.width + column] = color;
  };
  // Paina no vento: tufos claros que passam devagar na frente de tudo
  const drawFluff = (frame, { lens, time }) => {
    for (let n = 0; n < 18; n++) {
      const depth = 0.8 + grain(n, 4) * 0.5, pace = 12 + grain(n, 3) * 18;
      const x = wrap(grain(n, 1) * 900 - lens.left * depth + time * pace, frame.width + 20) - 10;
      const y = wrap(grain(n, 2) * 640 + lens.base * depth + time * 5 + Math.sin(time * 0.8 + n) * 14, frame.height + 20) - 10;
      speck(frame, x, y, COLOR.white);
      if (n % 3) speck(frame, x + 1, y, COLOR.cloudLight);
      if (n % 4 === 0) { speck(frame, x, y - 1, COLOR.cloudLight); speck(frame, x + 1, y - 1, COLOR.white); }
    }
  };
  // A fumaça da queimada espia por cima do barranco na largada: é a primeira notícia dela, quando o fogo ainda está longe demais para se
  // ver. Quem volta para a esquerda a tem sempre no mesmo canto, e quem corre a deixa para trás. "edge" é a coluna da frente dela
  const OMEN = Object.freeze({ edge: -16, parallax: 0.42, gone: -150, over: 40 });
  const drawOmen = (frame, { view, level: { start }, world: { hero }, time }) => {
    const edge = Math.round(OMEN.edge - Math.max(0, hero.x - start.x) * OMEN.parallax);
    if (edge > OMEN.gone) drawFire(frame, { time, edge, groundAt: () => view.groundY - OMEN.over, C: COLOR });
  };
  // Flores que se soltam do ipê grande, uma por vez, e caem rodando
  const SHEDDING = Object.freeze({ from: 4850, width: 300, top: 360, foot: 44 });
  const drawPetalFall = (frame, { lens, time }) => {
    const { from, width, top, foot } = SHEDDING;
    if (lens.column(from) > frame.width || lens.column(from + width) < 0) return;
    for (let n = 0; n < 20; n++) {
      const fall = wrap(time * (22 + grain(n, 6) * 14) + grain(n, 2) * 700, top - foot);
      const x = from + grain(n, 1) * width + Math.sin(fall / 17 + n) * 11;
      const column = lens.column(x) + fall * 0.12, row = lens.row(top - fall), isFlat = Math.sin(fall / 6 + n) > 0;
      speck(frame, column, row, COLOR.ipeLight);
      speck(frame, column + (isFlat ? 1 : 0), row + (isFlat ? 0 : 1), COLOR.ipe);
    }
  };

  return deepFreeze({
    id: 'cerrado',
    tones: { extra1: '#b9742a', extra2: '#1b4d50' }, // o fundo da sombra das copas: a de flor e a de folha
    layers: [
      { name: 'serra', parallax: 0.04, width: 960, height: 90, top: 112, liftShare: 0.6, paint: paintSerra },
      { name: 'chapadoes', parallax: 0.09, width: 1280, height: 110, top: 134, liftShare: 0.6, seed: 1414, paint: paintChapadoes,
        animate: circleVultures },
      { name: 'morros', parallax: 0.18, width: 1120, height: 66, top: 96, liftShare: 0.5, seed: 1216, paint: paintMorros,
        animate: flyEgrets },
      { name: 'vereda', parallax: 0.28, width: 1360, height: 150, top: 116, liftShare: 0.5, seed: 1476, paint: paintVereda,
        animate: glintWater },
      { name: 'campo', parallax: 0.5, width: 1200, height: 268, top: 100, liftShare: 0, seed: 1300, paint: paintCampo, animate: blowWind,
        below: 'burrow' },
    ],
    soil: { width: 1280, height: 274, seed: 1284, paint: paintChao },
    stone: { width: 512, height: 180, seed: 52, paint: (brush) => paintRockFace(brush,
      [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.ink], { cap: [COLOR.grassLight, COLOR.grass, COLOR.grassDark] }) },
    wall: { width: 256, height: 256, seed: 77, paint: paintSoilWall },
    edges: { floor: [COLOR.soilLight, COLOR.soilLight, COLOR.soil], roof: [COLOR.soilDeep, COLOR.soilDark],
      side: [COLOR.soilLight, COLOR.soil] },
    trims: CERRADO_TRIMS,
    ledges: { ipe: paintLeafyLedge(PETALS), pequi: paintLeafyLedge(PEQUI_LEAVES, paintPequi) },
    skins: { cristal: drawLantern },
    behind: drawOmen,
    air: (frame, stage) => { drawFluff(frame, stage); drawPetalFall(frame, stage); },
  });
})();
