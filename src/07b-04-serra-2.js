/* =====================================================================================================
   DESENHOS DA SERRA DAS DUAS TRILHAS: bichos, filhotes, obstáculos, a agulha do pico, as pinturas da gruta e as plantas
   ===================================================================================================== */

(() => {
  // --- Bichos -------------------------------------------------------------------------------------------
  // d m l pelo, pena ou escama, da sombra para a luz | c barriga | w branco do olho | y amarelo | v garganta roxa | b bico

  const MOCO = { '#': 'ink', d: 'tamanduaDark', m: 'tamandua', l: 'tamanduaLight', c: 'emaLight', w: 'white' };
  const CALANGO = { '#': 'ink', d: 'leafDark', m: 'leaf', l: 'leafLight', y: 'ipeLight', o: 'ipe', w: 'white' };
  const GAVIAO = { '#': 'ink', d: 'birdDark', m: 'bird', l: 'birdLight', c: 'birdCream', e: 'emaLight', y: 'ipe', b: 'beak', w: 'white' };
  const COLIBRI = { '#': 'ink', d: 'leafDark', m: 'leaf', l: 'leafLight', v: 'taboaDark', V: 'taboaLeaf', c: 'white', w: 'cloudLight',
    W: 'cloudDark' };
  const MORCEGO = { '#': 'ink', d: 'rockDark', m: 'rock', y: 'ipeLight' };

  addSprites({
    // Mocó: roedor de pedra, sem rabo. De sentinela, deitado e em duas passadas de corrida
    serraMoco1: sprite(MOCO, [
      '.......##..##...',
      '......#ll##ll#..',
      '......#llllllll#',
      '......#lllw#lll#',
      '......#lll##lll#',
      '......#mllllll#.',
      '.....#mmllcccc#.',
      '....#mmmlcccc#..',
      '....#mmmlccc#...',
      '...#dmmmlccc##..',
      '...#dmmmlcccll#.',
      '..#ddmmmlcc#ll#.',
      '..#ddmmmmcc##l#.',
      '..#ddmmmmcccc#..',
      '..#dddmmmmccc#..',
      '..#dddmmmmccc#..',
      '...#dddmmmmc#...',
      '...#ddd##dmm#...',
      '....###.#dddd#..',
      '.........####...',
    ]),
    serraMoco2: sprite(MOCO, [
      '................##......',
      '..............##ll#.....',
      '...........###lllll#....',
      '.......####lllllw#l##...',
      '.....##llllllllll##ll#..',
      '....#llllllllllmllllll#.',
      '...#mlllllllllmmlllll##.',
      '..#mmmlllllllmmmlccc#...',
      '..#mmmmmmlllmmmmmcc#....',
      '.#dmmmmmmmmmmmmmccc#....',
      '.#dmmmmmdmmmmmmcccc#....',
      '.#ddmmmdddmmmmccccc#....',
      '.#dddmmdddddmmcccc#.....',
      '..#dddddd#ddd#cdd#......',
      '..#dd####.#dd##dd#......',
      '...##......##..##.......',
    ]),
    serraMoco3: sprite(MOCO, [
      '................##.......',
      '...............#ll###....',
      '......########.#llll##...',
      '....##llllllll##llw#ll#..',
      '..##mlllllllllllll##lll#.',
      '.#dmmmlllllllllmmlllll##.',
      '#ddmmmmmmmmmmmmmmmccc#...',
      '#dddmmmmddmmmmmmcccc#....',
      '#ddd#dddddddddcccc##.....',
      '#dd#.##########.#ddd#....',
      '#d#..............#dd#....',
      '.#................##.....',
    ]),
    serraMoco4: sprite(MOCO, [
      '...............##........',
      '........####..#ll###.....',
      '......##llll##lllll##....',
      '.....#lllllllllllw#ll#...',
      '....#mlllllllllll##lll#..',
      '...#dmmmlllllmmmlllll##..',
      '...#ddmmmmmmmmmmmccc#....',
      '...#dddmmmddmmmmcccc#....',
      '....#ddddd##ddddccc#.....',
      '.....#dddd#.#dddd##......',
      '......#ddd#.#ddd#........',
      '.......###...###.........',
    ]),
    // Calango na pedra: levanta e abaixa a cabeça
    serraCalango1: sprite(CALANGO, [
      '.....................####...',
      '....................#mlll#..',
      '...................#mll#wl#.',
      '..........######...#mll##ll#',
      '....#######llylly##dmllllll#',
      '..##mmmmmmllllllllmmmlyyy##.',
      '.#ddd###ddmmylllylmmyyy##...',
      '#dd#...#ddd#######dd##......',
      '#d#...#dd#......#dd#dd#.....',
      '.#.....##........##.##......',
    ]),
    serraCalango2: sprite(CALANGO, [
      '............................',
      '............................',
      '.....................####...',
      '..........######....#mlll#..',
      '....#######llylly###mll#wl#.',
      '..##mmmmmmllllllllmmmll##ll#',
      '.#ddd###ddmmylllylmmmlllyy#.',
      '#dd#...#ddd#######dd#yyy##..',
      '.#d#..#dd#......#dd#dd##....',
      '..#....##........##.##......',
    ]),
    // Gavião pousado, de olho no tatu
    serraGaviao1: sprite(GAVIAO, [
      '........#####.....',
      '.......#mmlll#....',
      '......#mmmmlll#...',
      '......#dmmmmw#y#..',
      '......#dmmmm##ybb#',
      '......#ddmmmcccb#b',
      '.....#ddmmccccc###',
      '....#dddmmcmcmc#..',
      '....#ddmmmccccc#..',
      '...#dddmmlcmcmcc#.',
      '...#ddmmmlcccccc#.',
      '..#dddmmllcmcmcm#.',
      '..#ddmmmllcccccc#.',
      '..#ddmmmllmcmcmc#.',
      '.#dddmmmllccccc#..',
      '.#dddmmmlmcmcmc#..',
      '.#ddmmmllccccc#...',
      '.#dddmml#cccc#....',
      '#dddmml#.#y#y#....',
      '#ddmml#..#y#y#....',
      '#ddmm#..#yy#yy#...',
      '#dmm#....##.##....',
      '.###..............',
    ]),
    serraGaviao2: sprite(GAVIAO, [
      '..................',
      '........#####.....',
      '.......#mmlll#....',
      '......#mmmmlll#...',
      '......#dmmm###y#..',
      '......#dmmmmmmybb#',
      '.....#dddmmmcccb#b',
      '....#dddmmccccc###',
      '....#ddmmmcmcmc#..',
      '...#dddmmlccccc#..',
      '...#ddmmmlcmcmcc#.',
      '..#dddmmllcccccc#.',
      '..#ddmmmllcmcmcm#.',
      '..#ddmmmllcccccc#.',
      '.#dddmmmllmcmcmc#.',
      '.#dddmmmlmccccc#..',
      '.#ddmmmllcmcmc#...',
      '.#dddmml#cccc#....',
      '#dddmml#.#y#y#....',
      '#ddmml#..#y#y#....',
      '#ddmm#..#yy#yy#...',
      '#dmm#....##.##....',
      '.###..............',
    ]),
    // A fêmea no ninho, arrepiada em cima do que choca: não sai dali à toa
    serraChoca1: sprite(GAVIAO, [
      '................#####............',
      '...............#mmlll#...........',
      '..............#mmmmlll#..........',
      '..............#dmmmmw#y#.........',
      '..............#dmmmm##ybb#.......',
      '............###ddmmmcccb#b.......',
      '.........###mmdddmmccccc##.......',
      '......###mmmmmmddmmcmcmccc##.....',
      '....##dmmmmmmmmmddmmcccccccc#....',
      '...#ddmmmmmmmlmmmddmlcmcmcmcc#...',
      '..#dddmmmmlmmmlmmmddmlcccccccc#..',
      '.#ddddmmlmmmlmmmlmmddmlcmcmcmc#..',
      '#ddddddmmmlmmmlmmmmmddmlcccccc#..',
      '#dddddddmmmmmmmmlmmmmddmlcmcmc#..',
      '#dddd##ddddmmmmmmmmmmmddmlcccc#..',
      '.####..##dddddddmmmmmmmddmlcc#...',
      '.........###ddddddddddddddd##....',
      '............###############......',
    ]),
    serraChoca2: sprite(GAVIAO, [
      '.................................',
      '................#####............',
      '...............#mmlll#...........',
      '..............#mmmmlll#..........',
      '..............#dmmm###y#.........',
      '............###dmmmmmmybb#.......',
      '.........###mmdddmmmcccb#b.......',
      '......###mmmmmmddmmccccccc##.....',
      '....##dmmmmmmmmmddmmcmcmcmcc#....',
      '...#ddmmmmmmmlmmmddmlccccccccc#..',
      '..#dddmmmmlmmmlmmmddmlcmcmcmcc#..',
      '.#ddddmmlmmmlmmmlmmddmlccccccc#..',
      '#ddddddmmmlmmmlmmmmmddmlcmcmcm#..',
      '#dddddddmmmmmmmmlmmmmddmlccccc#..',
      '#dddd##ddddmmmmmmmmmmmddmlcccc#..',
      '.####..##dddddddmmmmmmmddmlcc#...',
      '.........###ddddddddddddddd##....',
      '............###############......',
    ]),
    // O gavião levantando voo, e planando lá no alto
    serraVoo1: sprite(GAVIAO, [
      '........###...................',
      '.......#dmm#..................',
      '.......#ddmm#.................',
      '........#ddmm#................',
      '........#dddmm#...............',
      '.........#dddmm#....####......',
      '.........#ddddmm####mmll#.....',
      '.###......#ddddmmmmmmmlw#y#...',
      '#dddd#####ddddddmmmmmmm#ybb#..',
      '.#ddddddmmmmdddmmcccccc###b#..',
      '..####ddmmmmmmmccccmcc#...#...',
      '......#######ccmcmcc##........',
      '.............#######..........',
      '..............................',
      '..............................',
      '..............................',
    ]),
    serraVoo2: sprite(GAVIAO, [
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '....................####......',
      '..###########.######mmll#.....',
      '.#dddddmmmmmm#mmmmmmmmlw#y#...',
      '#dddddddddmmmmmmmmmmmmm#ybb#..',
      '#ddd######dddddddmcccccc###b#.',
      '.###..####ddmmmmmccccmcc#..#..',
      '....##dddddmmmmccmcmccc#......',
      '...#dddd#####ccccccc###.......',
      '....####.....#######..........',
      '..............................',
      '..............................',
      '..............................',
    ]),
    serraVoo3: sprite(GAVIAO, [
      '..............................',
      '..............................',
      '..............................',
      '..............................',
      '....................####......',
      '..............######mmll#.....',
      '..####......##mmmmmmmmlw#y#...',
      '.#dddd######mmmmmmmmmmm#ybb#..',
      '..#ddddddmmmmmmmmmcccccc###b#.',
      '...####ddmmmmddmmccccmcc#..#..',
      '......#####mdddmmmcmccc#......',
      '..........#ddddmm#cc###.......',
      '..........#dddmm###...........',
      '.........#dddmm#..............',
      '.........#ddmm#...............',
      '..........####................',
    ]),
    serraPlana1: sprite(GAVIAO, [
      '.###..................................###.',
      '#eddd##............................##ddde#',
      '.##edddd###......................###dddde##.',
      '...##edddmmm###......####......###mmmddde##...',
      '.....##eddddmmmm#####mmll#####mmmmdddde##.....',
      '.......###ecccmmmmmmmmmlw#ymmmmmccce###.......',
      '..........####cccccmmmcccccccccc####..........',
      '..............#####dcccccd#####...............',
      '..................#ddmcdd#....................',
      '..................#dcdcdd#....................',
      '...................######.....................',
    ].map((row) => row.replace(/^\.+|\.+$/g, '')).map((row) => row.padStart(23 + Math.ceil(row.length / 2), '.').padEnd(46, '.'))),
    serraPlana2: sprite(GAVIAO, [
      '',
      '',
      '.#######..............................#######.',
      '#eddddddd#####........####........#####ddddddde#',
      '.##eedddddmmmm########mmll########mmmmdddddee##.',
      '...###eeccccmmmmmmmmmmmlw#ymmmmmmmmcccceee###...',
      '......#####ccccccccmmmcccccccccccc#####......',
      '...........########dcccccd########...........',
      '..................#ddmcdd#....................',
      '..................#dcdcdd#....................',
      '...................######.....................',
    ].map((row) => row.replace(/^\.+|\.+$/g, '')).map((row) => row.padStart(24 + Math.ceil(row.length / 2), '.').padEnd(48, '.'))),
    // Beija-flor parado no ar: a asa passa depressa demais para se ver direito
    serraColibri1: sprite(COLIBRI, [
      '.....ww..............',
      '....wwWw.............',
      '....wwwWw............',
      '.....wwwWw.###.......',
      '......wwwW#lll#......',
      '.......ww#mllw##.....',
      '........#mmll#########',
      '.......#dmmlVV#......',
      '......#dmmlvVV#......',
      '.....#dmmlccvv#......',
      '....#ddmmcccc#.......',
      '...#dd##cccc#........',
      '..#dd#..###..........',
      '.#dd#................',
      '..##.................',
    ].map((row) => row.padEnd(22, '.'))),
    serraColibri2: sprite(COLIBRI, [
      '.....................',
      '.....................',
      '.....................',
      '...........###.......',
      '..........#lll#......',
      '.........#mllw##.....',
      '........#mmll#########',
      '..wwwwwwwwwlVV#......',
      'wwwwWWwwwwwvVV#......',
      '.wwwwwwwWwlcvv#......',
      '....#dwwwcccc#.......',
      '...#dd##cccc#........',
      '..#dd#..###..........',
      '.#dd#................',
      '..##.................',
    ].map((row) => row.padEnd(22, '.'))),
    serraColibri3: sprite(COLIBRI, [
      '.....................',
      '.....................',
      '.....................',
      '...........###.......',
      '..........#lll#......',
      '.........#mllw##.....',
      '........#mmll#########',
      '.......#dmmlVV#......',
      '......#dwwlvVV#......',
      '.....#dwwwwcvv#......',
      '....#dwwWwccc#.......',
      '...#dwwWwccc#........',
      '..#dwwWw###..........',
      '.#dwwWw..............',
      '..#www...............',
    ].map((row) => row.padEnd(22, '.'))),
    // Morcego do túnel
    serraMorcego1: sprite(MORCEGO, [
      '.#..................#.',
      '.##................##.',
      '.#d##............##d#.',
      '..#dd##..#..#..##dd#..',
      '..#dmmd###mm###dmmd#..',
      '...#dmmmmymmymmmmd#...',
      '...#d#dmmmmmmmmd#d#...',
      '....#..#d#mm#d#..#....',
      '........#.##.#........',
      '......................',
      '......................',
    ]),
    serraMorcego2: sprite(MORCEGO, [
      '......................',
      '......................',
      '.........#..#.........',
      '....######mm######....',
      '..##dmmmmymmymmmmd##..',
      '.#dmmd#dmmmmmmd#dmmd#.',
      '.#dd#..#dmmmmd#..#dd#.',
      '.#d#....#.##.#....#d#.',
      '..#................#..',
      '......................',
      '......................',
    ]),
    // Filhotes dos três ovos
    serraFilhoteA1: sprite(GAVIAO, [
      '....######.......',
      '...#cccccc#......',
      '..#cccccccc#.....',
      '..#ccccw#cc##....',
      '..#cccc##ccyy#...',
      '..#ecccccccybb#..',
      '..#eecccccc##b#..',
      '.#eleeccccccc#...',
      '#emmleccccccc#...',
      '#dmmmlecccccc#...',
      '#ddmmmeccccce#...',
      '.#ddmeeccccee#...',
      '..###eeeceee#....',
      '.....##y##y##....',
      '.....#yy#yy#.....',
      '......##.##......',
    ]),
    serraFilhoteA2: sprite(GAVIAO, [
      '.................',
      '....######.......',
      '...#cccccc#......',
      '..#cccccccc#.....',
      '..#ccccw#cc##....',
      '..#cccc##ccyy#...',
      '#.#ecccccccybb#..',
      '####eccccccc#b#..',
      '#mm#lecccccc##...',
      '#dmmmleccccc#....',
      '.#dmmmeccccce#...',
      '..#ddeeccccee#...',
      '...##eeeceee#....',
      '.....##y##y##....',
      '.....#yy#yy#.....',
      '......##.##......',
    ]),
    serraFilhoteB1: sprite(CALANGO, [
      '.............#####....',
      '............#mllll#...',
      '...........#mlll##l#..',
      '...........#mlll#wll#.',
      '...######..#mllllllll#',
      '..#llyllm##dmllllll##.',
      '.#mlllllylmmmmlyyy#...',
      '#ddmmylllllmmmyyyy#...',
      '#d##dmmmmmmmmmyyy#....',
      '.#..#ddd###ddd###.....',
      '....#dd#..#dd#........',
      '.....##....##.........',
    ]),
    serraFilhoteB2: sprite(CALANGO, [
      '......................',
      '.............#####....',
      '............#mllll#...',
      '...........#mlll##l#..',
      '...######..#mlll#wll#.',
      '#.#llyllm##mllllllll#.',
      '##mlllllylmdmlllll##..',
      '#ddmmylllllmmmyyyy#...',
      '.###dmmmmmmmmmyyy#....',
      '....#ddd###ddd###.....',
      '....#dd#..#dd#........',
      '.....##....##.........',
    ]),
    serraFilhoteC1: sprite(COLIBRI, [
      '...ww................',
      '..wwWw.....####......',
      '..wwwWw...#llll#.....',
      '...wwwWw.#mllw##.....',
      '....wwwW##mll####....',
      '.....ww#mmmlll#######',
      '......#dmmmlVVV#.....',
      '.....#dmmmlvVVV#.....',
      '....#ddmmmccvvv#.....',
      '....#dddmcccccc#.....',
      '...#dd#dccccccc#.....',
      '..#dd#.#cccccc#......',
      '..###...##V#V#.......',
      '..........#.#........',
    ]),
    serraFilhoteC2: sprite(COLIBRI, [
      '.....................',
      '...........####......',
      '..........#llll#.....',
      '.........#mllw##.....',
      '........##mll####....',
      '.......#mmmlll#######',
      '.wwwwwwwwmmlVVV#.....',
      'wwwwWWwwwwlvVVV#.....',
      '.wwwwwwWwwccvvv#.....',
      '....#dddmcccccc#.....',
      '...#dd#dccccccc#.....',
      '..#dd#.#cccccc#......',
      '..###...##V#V#.......',
      '..........#.#........',
    ]),
  });

  // --- Obstáculos ---------------------------------------------------------------------------------------

  const { paintStack, paintCanela, paintSempreViva } = BIOMA_SERRA.brushes;

  // Pinta e depois passa o contorno escuro em volta de tudo: é o que separa do cenário o que se toca
  const inked = (paint) => (brush) => {
    paint(brush);
    const rim = [];
    for (let y = 0; y < brush.height; y++) for (let x = 0; x < brush.width; x++) {
      if (!brush.get(x, y) && CROSS.some(([dx, dy]) => brush.get(x + dx, y + dy))) rim.push([x, y]);
    }
    rim.forEach(([x, y]) => brush.put(x, y, COLOR.ink));
  };
  const rockTones = () => [COLOR.rockLight, COLOR.rock, COLOR.rockDark, COLOR.extra1];

  // Gomo de cacto: cilindro com costelas em pé, ponta redonda e espinhos claros
  const paintColumn = (brush, x, foot, tall, half) => {
    const { buritiLight, buritiLeaf, buritiDark, white } = COLOR;
    for (let k = 0; k < tall; k++) {
      const wide = half * Math.sqrt(clamp((tall - k) / (half * 1.1), 0.12, 1));
      for (let i = -Math.round(wide); i <= wide; i++) {
        const across = i / half, rib = Math.sin(Math.asin(clamp(across, -1, 1)) * 5 + 0.6), light = across * 0.9 + rib * 0.55;
        brush.put(x + i, foot - k,
          rib > 0.8 && (k + i) % 4 === 0 ? white : light > 0.5 ? buritiLight : light > -0.55 ? buritiLeaf : buritiDark);
      }
    }
  };

  // Cabeça-de-frade: cacto redondo com um gorro vermelho de lã
  const paintFriar = (brush) => {
    const { buritiLight, buritiLeaf, buritiDark, white, buritiFruitLight, buritiFruit, buritiFruitDark, bloom } = COLOR;
    brush.oval(12, 16, 10.4, 8.6, (_, across, down) => {
      const rib = Math.sin(Math.asin(clamp(across / Math.sqrt(1.02 - down * down), -1, 1)) * 7 + 0.8),
        light = across * 0.8 - down * 0.4 + rib * 0.5;
      return rib > 0.85 && Math.round(down * 8.6) % 3 === 0 ? white : light > 0.55 ? buritiLight : light > -0.45 ? buritiLeaf : buritiDark;
    });
    brush.oval(12, 7.5, 5.4, 5,
      (_, across, down) => (across - down > 0.75 ? buritiFruitLight : across - down > -0.6 ? buritiFruit : buritiFruitDark));
    for (const [x, y] of [[9, 4], [14, 3], [12, 6], [16, 7]]) brush.put(x, y, bloom);
  };

  // Cupinzeiro de pedra e barro cinza: a bola quebra
  const paintMurundu = (brush) => {
    const tones = [COLOR.moundLight, COLOR.mound, COLOR.moundDark];
    for (const [x, half, tall] of [[8, 6, 17], [21, 6, 14], [14, 9, 31]]) for (let k = 0; k < tall; k++) {
      const wide = half * (1 - (k / tall) ** 2.6) + Math.sin(k * 0.8 + x) * 0.9;
      for (let i = -Math.round(wide); i <= wide; i++) {
        const light = (i / Math.max(1, wide)) * 1.1 + Math.sin(k * 0.55 + i * 0.7 + x) * 0.45;
        brush.put(x + i, 32 - k, grain(x + i, k) > 0.93 ? COLOR.extra1 : light > 0.5 ? tones[0] : light > -0.5 ? tones[1] : tones[2]);
      }
    }
  };

  addSprites({
    serraPedras: drawing(28, 17, inked((brush) => {
      paintLump(brush, 8, 11, 6, 4, rockTones()); paintLump(brush, 20, 12, 5, 3, rockTones()); paintLump(brush, 14, 6, 5, 4, rockTones());
      for (const x of [4, 5, 24, 13]) brush.put(x, 15, COLOR.grassLight);
    }), 3),
    serraFrade: drawing(25, 26, inked(paintFriar), 4),
    serraFacheiro: drawing(34, 46, inked((brush) => {
      paintColumn(brush, 7, 44, 24, 4); paintColumn(brush, 27, 44, 30, 4); paintColumn(brush, 17, 44, 41, 5);
      for (const [x, y] of [[17, 3], [27, 13]]) { brush.disc(x, y, 2, COLOR.taboaLight); brush.put(x, y, COLOR.white); }
    }), 5),
    serraTotem: drawing(28, 44,
      inked((brush) =>
        paintStack(brush,
          { x: 14, foot: 43, tall: 41, half: (t) => (t < 0.2 ? 6 : 7 + t * 4) + Math.sin(t * 17) * 1.4, beds: [5, 9], loose: 1.3,
            tones: rockTones() })),
      11),
    serraMurundu: drawing(30, 34, inked(paintMurundu), 6),
  });

  // Rochedo de qualquer forma ("isInside" diz o que é pedra), em camadas: luz nas quinas da direita e de cima, sombra nas outras
  const paintOutcrop = (brush, isInside, [light, middle, dark, crack]) => {
    for (let top = 0, deep = 0, shift = 0, joints = [], y = 0; y < brush.height; y++) {
      if (y >= top + deep) {
        top = y; deep = 5 + brush.randomInt(12); shift = brush.jitter(6); joints = [0, 1].map(() => brush.randomInt(brush.width * 1.6));
      }
      const at = (x, row = y) => isInside(x - shift, row);
      for (let x = 0; x < brush.width; x++) {
        if (!at(x)) continue;
        const isRight = !at(x + 2), isLeft = !at(x - 3), k = y - top, level = 1.2 - (x / brush.width - 0.5) * 1.2 + (k / deep) * 0.4;
        const tone = k === deep - 1 ? crack : isRight || !at(x, y - 1) ? light : isLeft ? dark : !at(x + 9) ? middle : joints.includes(x)
          ? dark : k === 0 ? light : 0;
        brush.put(x, y, tone || ramp(x, y, clamp(level, 0, 2), [light, middle, dark], 0.4));
      }
    }
  };

  // --- A agulha, o marco e as plantas grandes -------------------------------------------------------------

  // Líquen: manchas claras e amarelas na pedra que já está pintada
  const paintLichen = (brush, count) => {
    for (let n = 0; n < count; n++) {
      const x = brush.randomInt(brush.width), y = brush.randomInt(brush.height), tint = brush.chance(0.55) ? COLOR.ipe : COLOR.leafLight;
      for (let i = 0; i < 7; i++) {
        const dx = brush.randomInt(5) - 2, dy = brush.randomInt(4) - 2;
        if ([COLOR.rock, COLOR.rockLight].includes(brush.get(x + dx, y + dy))) brush.put(x + dx, y + dy, tint);
      }
    }
  };

  // Ninho de gravetos, visto de lado: a beirada esconde o pé do que está nele
  const paintNest = (brush) => {
    for (let n = 0; n < 46; n++) {
      const x = 3 + brush.randomInt(36), y = 4 + brush.randomInt(6), long = 5 + brush.randomInt(8), lean = brush.jitter(0.7);
      if (((x + long / 2 - 22) / 21) ** 2 + ((y - 3) / 7) ** 2 > 1) continue;
      brush.limb([[x, y], [x + long, y + lean * long * 0.4]], 1, 1, [COLOR.logLight, COLOR.log, COLOR.fieldDark][n % 3], COLOR.log);
    }
    for (let x = 6; x < 39; x++) brush.put(x, 10 + Math.round(Math.sin((x / 45) * Math.PI)), COLOR.logDark);
  };

  // Saliência de um paredão: lajes que sobram para fora da face. Vai atrás do terreno, com o eixo na quina: só aparece o que passa dela
  const paintJut = (half) => (brush) => {
    const { width, height } = brush;
    paintOutcrop(brush, (x, y) => {
      const t = y / height, wide = half * Math.sin(Math.PI * Math.min(1, t ** 0.62 * 1.02)) * (0.8 + 0.2 * Math.sin(t * 23 + half));
      return t < 1 && Math.abs(x - width / 2) < wide;
    }, rockTones());
    for (let x = 3; x < width - 3; x += 2 + brush.randomInt(4)) { // capim no alto dela
      const top = Array.from({ length: height }, (_, y) => y).find((y) => brush.get(x, y));
      if (top < height * 0.4) for (let k = 1, tall = 2 + brush.randomInt(5); k < tall; k++)
        brush.put(x, top - k, k > tall - 2 ? COLOR.grassLight : COLOR.grass);
    }
  };

  addSprites({
    serraNinho: drawing(44, 13, inked(paintNest), 6),
    serraSaliencia1: drawing(40, 74, paintJut(15), 5), serraSaliencia2: drawing(34, 52, paintJut(12), 12),
    serraSaliencia3: drawing(46, 96, paintJut(18), 23),
    // Taça de pedra: mesa larga em cima, cintura fina e pé que alarga. O alto fica rente ao degrau em que se pisa
    serraAgulha: drawing(120, 290, (brush) => {
      paintStack(brush,
        { x: 60, foot: 290, tall: 262, half: (t) => 14 + 34 * t ** 1.5 + Math.sin(t * 21) * 2, lean: 4, beds: [6, 20], loose: 2.4,
          tones: rockTones() });
      paintStack(brush,
        { x: 60, foot: 34, tall: 34, half: (t) => (t < 0.45 ? 31 - t * 8 : 27 - (t - 0.45) * 22), beds: [5, 9], loose: 1,
          tones: rockTones() });
      paintLichen(brush, 46);
    }, 21),
    // Marco de tropeiro: pedras empilhadas por quem passou, uma em cima da outra
    serraMarco: drawing(46, 42, inked((brush) => {
      for (const [x, y, rx, ry] of [[12, 36, 10, 5], [33, 36, 11, 5], [22, 29, 13, 5], [21, 21, 10, 4], [23, 14, 7, 4], [22, 7, 5, 3]])
        paintLump(brush, x, y, rx, ry, rockTones());
      paintLichen(brush, 8);
    }), 9),
    // Canela-de-ema centenária, que serve de escada
    serraCanela: drawing(150, 130, (brush) => {
      paintCanela(brush, 70, 129,
        [[[-4, -26], [-26, -48], [-52, -58]], [[2, -30], [6, -62], [-6, -92]], [[4, -24], [30, -46], [56, -50]],
          [[5, -50], [26, -78], [34, -96]]],
        24, { wide: 11, bloom: 0.8 });
    }, 15),
    // A do zigue-zague: um galho reto para a direita, na altura em que se pisa
    serraCanela2: drawing(120, 150, (brush) => {
      paintCanela(brush, 44, 149,
        [[[-2, -40], [2, -74], [14, -96]], [[-4, -34], [-24, -62], [-32, -84]], [[0, -60], [-4, -92], [-10, -116]]], 22,
        { wide: 9, bloom: 0.8 });
    }, 18),
    serraPilar: drawing(70, 100, (brush) => {
      paintStack(brush,
        { x: 35, foot: 100, tall: 100, half: (t) => (t < 0.12 ? 26 : 13 + 14 * t ** 1.4 + Math.sin(t * 13) * 2), beds: [5, 12], loose: 2,
          tones: rockTones() });
      paintLichen(brush, 14);
    }, 44),
    serraCanelinha: drawing(64, 62,
      (brush) =>
        paintCanela(brush, 32, 61, [[[-2, -12], [-12, -26]], [[1, -14], [2, -34]], [[3, -10], [15, -22]]], 15, { wide: 5, bloom: 0.7 }),
      6),
    // Moita que respira na frente da parede rachada: o sopro que sai da gruta mexe as folhas
    ...Object.fromEntries([0, 1, 2].map((n) => [`serraMoita${n + 1}`, drawing(56, 40, (brush) => {
      const tones = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark], sway = -n * 1.4;
      for (const [x, y, rx, ry] of [[14, 29, 12, 10], [42, 29, 12, 10], [28, 24, 15, 14]])
        paintFoliage(brush, x + sway * ((40 - y) / 14), y, rx, ry, tones);
      for (let i = 0; i < 9; i++) {
        const x = 8 + brush.randomInt(40) + sway, y = 13 + brush.randomInt(20); if (brush.get(x, y)) brush.disc(x, y, 1, COLOR.ipe);
      }
    }, 5)])),
    // Coluna que sai da água do rio: lajes empilhadas, com o alto rente ao degrau em que se pisa
    ...Object.fromEntries([0, 1, 2].map((n) => [`serraColuna${n + 1}`, drawing(64, 150, (brush) => {
      paintStack(brush,
        { x: 32, foot: 150, tall: 150, half: (t) => (t < 0.09 ? 22 : 13 + 9 * t + Math.sin(t * 15 + n * 2) * 2), beds: [5, 14], loose: 2,
          tones: rockTones() });
    }, 31 + n)])),
    // Pedra furada: um arco que o vento cavou, ao longe na chapada
    serraArco: drawing(236, 150, (brush) => paintOutcrop(brush, (x, y) => {
      const across = (x - 118) / 112, down = (150 - y) / 142, hole = ((x - 128) / 44) ** 2 + ((y - 128) / 74) ** 2,
        nook = ((x - 62) / 12) ** 2 + ((y - 92) / 16) ** 2;
      return down < 1.02 - Math.abs(across) ** 3.4 - 0.12 * Math.sin(across * 4 + 0.6) && hole > 1 && nook > 1;
    }, rockTones()), 14),
    serraSamambaia: drawing(52, 34, (brush) => {
      for (let n = 0; n < 9; n++) {
        const angle = (n / 8) * 2.7 - 1.35, reach = 19 + brush.randomInt(8), tone = [COLOR.leafDark, COLOR.leaf, COLOR.leafLight][n % 3];
        for (let k = 2; k < reach; k++) {
          const x = 26 + Math.sin(angle) * k, y = 33 - Math.cos(angle) * k + (k * k * Math.abs(angle)) / 46,
            side = 3.4 * Math.sin((k / reach) * Math.PI * 0.9);
          brush.put(x, y, tone);
          if (k % 3 === 0) for (let i = 1; i <= side; i++) {
            brush.put(x + Math.cos(angle) * i, y + Math.sin(angle) * i - i * 0.4, tone);
            brush.put(x - Math.cos(angle) * i, y - Math.sin(angle) * i - i * 0.4, tone);
          }
        }
      }
    }, 3),
    // Raízes que descem pela chaminé de terra
    serraRaizes: drawing(76, 96, (brush) => {
      for (let n = 0; n < 15; n++) {
        const x = 5 + brush.randomInt(66), long = 26 + brush.randomInt(66), bend = brush.jitter(16);
        brush.limb([[x, 0], [x + bend * 0.4, long * 0.4], [x + bend, long * 0.75], [x + bend * 0.7, long]], 3, 1,
          n % 3 ? COLOR.logLight : COLOR.soilLight, n % 2 ? COLOR.log : COLOR.logDark);
      }
    }, 12),
    // Muro de pedra seca, que anuncia a casa do tropeiro
    serraMuro: drawing(190, 30, (brush) => {
      for (let row = 0; row < 4; row++) for (let x = 2 + (row % 2) * 6 + row * 3; x < 184 - row * 4;) {
        const wide = 5 + brush.randomInt(6);
        paintLump(brush, x + wide, 26 - row * 6, wide, 3 + brush.random(), rockTones());
        x += wide * 2;
      }
      paintLichen(brush, 22);
    }, 8),
    // Lasca que caiu da parede pintada: ainda tem nela o rabo do bicho
    serraCaco: drawing(30, 15, (brush) => {
      brush.oval(14, 9, 13, 5,
        (distance, across, down) =>
          (distance > 0.72 ? (across - down > 0.2 ? COLOR.rockLight : COLOR.extra1) : down < -0.2 ? COLOR.rock : COLOR.extra3));
      brush.limb([[6, 10], [11, 7], [17, 10], [22, 8]], 2, 1, COLOR.taboaSpikeLight, COLOR.taboaSpike);
    }, 2),
    serraToca: drawing(30, 22, (brush) => {
      brush.oval(15, 14, 13, 11, (distance) => (distance > 0.62 ? COLOR.extra1 : COLOR.burrow));
      for (const [x, y, rx, ry] of [[4, 18, 4, 3], [26, 18, 4, 3], [8, 7, 4, 3], [21, 6, 5, 3]])
        paintLump(brush, x, y, rx, ry, rockTones());
    }, 2),
    serraTufo: drawing(30, 22, (brush) => paintSempreViva(brush, 15, 21, 7, 15), 4),
    serraSempreVivas: drawing(48, 26, (brush) => { paintSempreViva(brush, 15, 25, 6, 19); paintSempreViva(brush, 32, 25, 7, 15); }, 8),
  });
})();
