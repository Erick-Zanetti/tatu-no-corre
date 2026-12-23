/* =====================================================================================================
   MATA DOS CIPÓS, BICHOS: moradores, filhotes dos ovos, obstáculos e as plantas que fazem quicar
   Em cada matriz: # contorno | . vazio. As outras letras estão na legenda de cada bicho
   ===================================================================================================== */

const BICHOS_MATA = (() => {
  // Completa as linhas curtas com vazio, para a matriz ficar legível
  const art = (legend, rows) => () => {
    const width = Math.max(...rows.map((row) => row.length));
    return sprite({ '#': 'ink', ...legend }, rows.map((row) => row.padEnd(width, '.')));
  };
  // Um quadro que troca só algumas linhas de outro: { linha: 'desenho novo' }
  const change = (rows, lines) => rows.map((row, i) => lines[i] ?? row);

  // --- Tucano: k preto, b brilho azulado, w papo branco, y amarelo, e pele laranja, c olho, o O bico, r vermelho do rabo, f pé
  const TOUCAN = { k: 'birdDark', b: 'emaDark', w: 'white', y: 'canaryLight', e: 'canaryHead', c: 'poolMid', o: 'fungus', O: 'ticoRust',
    r: 'hatRed', f: 'emaDark' };
  const TOUCAN_REST = [
    '.........######',
    '.......##kkkkkk##..####',
    '......#kkbbkkkkkk##oooo###',
    '.....#kkbkkkeeeeeoooooooo##',
    '.....#kkkkkeec#eeoooooooooo#',
    '.....#kkkkkecc#eeOoooooooooo#',
    '.....#kkkwweeeeeeOOOOOOOo###o#',
    '.....#kkwwwwwee##OOOOOO#####o#',
    '....#kkkwwwwwww#.######.#####',
    '....#kkkwwwwwww#........###',
    '....#kkkkwwwwwy#',
    '...#kkkkkkwwyyy#',
    '...#kkbkkkkyyrk#',
    '..#kkbbkkkkkkkk#',
    '..#kbbbkkkkkkkk#',
    '..#kbbbbkkkkkk#',
    '.#kkbbbbkkkkkk#',
    '.#kkkbbbkkkkk#',
    '.#kkkkbkkkkk#',
    '#kkkkkkkkkr#',
    '#kkkk#kkrrr#',
    '#kkk#.#####f#',
    '#kkk#..#f#f#',
    '#kk#...#f#f##',
    '#kk#...######',
    '###',
  ];
  const TOUCAN_CALL = change(TOUCAN_REST, { // de bico para o alto, chamando
    0: '.........######.....###',
    1: '.......##kkkkkk##.##ooo#',
    2: '......#kkbbkkkkkk#oooooo##',
    3: '.....#kkbkkkeeeeeooooooooo#',
    4: '.....#kkkkkeec#eeoooooo####o#',
    5: '.....#kkkkkecc#eeOooo##...##',
    6: '.....#kkkwweeeeee##########',
    7: '.....#kkwwwwweeOOOOOOOO#',
    8: '....#kkkwwwwwww########',
    9: '....#kkkwwwwwww#',
  });

  // --- Harpia: g cinza-claro da cabeça, d penas escuras, m meio das asas, w peito branco, y pé e pele amarela, s bico
  const HARPY = { g: 'ticoGrey', d: 'emaDark', D: 'tamanduaDark', m: 'ema', w: 'white', v: 'eggDark', y: 'canary', Y: 'ipeDark',
    s: 'emaDark', o: 'canaryLight' };
  const HARPY_REST = [
    '....#....#',
    '...#d#..#d#',
    '...#dd##dd#',
    '....#dd#ddd#####',
    '.....#ddddgggggg##',
    '.....#ddggggggggggg#',
    '......#gggggggggggww#',
    '......#ggggggdddggwy##',
    '......#gggggdoo#dgyss##',
    '......#wggggdo##dgysss#',
    '......#wwggggdddggwsss#',
    '......#gwwwwggggww##ss#',
    '.....#ddgwwwwwwwg#..#s#',
    '....#dDDddddddddd#...#',
    '...#dDDDDDDDDDDDdd#',
    '..#dmmDDDDDDDDDDDD#',
    '..#dmmmDDDDDwwwDDD#',
    '.#ddmmmmDDwwwwwwwv#',
    '.#dmmdmmmDwwwwwwwv#',
    '.#dmmmdmmmwwwwwwwwv#',
    '.#dmmmmdmmwwwwwwwwv#',
    '#ddmdmmmdmmwwwwwwwv#',
    '#ddmmdmmmdmwwwwwwwv#',
    '#ddmmmdmmmdwwwwwwv#',
    '#dddmmmdmmdwwwwwwv#',
    '#dDddmmmdmdwwwwwv#',
    '#dDDddmmdddwwwwwv#',
    '#dDDDdddddwwwvwv#',
    '.#dDDDDddwwwv#ww#',
    '.#dDDDDD#wwv#.#wv#',
    '.#ddDDDD#yyY#.#yY#',
    '..#dDDd#.#yY#.#yY#',
    '..#ddDd#.#yY#..#yY#',
    '..#dDDd##yyyY##yyyY#',
    '..#dDd##y#y#y##y#y#y#',
    '..#dDd#.#s#s#s#.#s#s#s#',
    '..#dDd#..#.#.#...#.#.#',
    '...###',
  ];
  const HARPY_BLINK = change(HARPY_REST, { 8: '......#gggggdggddgyss##', 9: '......#wggggd##ddgysss#' });
  const HARPY_CREST = change(HARPY_REST, { // topete em pé: ela viu o tatu
    0: '..#...#...#',
    1: '..##.#d#.#d#',
    2: '..#d##d##dd#',
    3: '...#dd#dd#dd####',
    4: '....#dddddgggggg##',
  });

  // --- Bugio: r pelo ruivo, o meio, d sombra, f cara escura, l beiço, w olho
  const HOWLER = { r: 'ticoRust', o: 'tico', d: 'ticoDark', f: 'birdDark', l: 'bird', w: 'canaryLight', m: 'mouth' };
  const HOWLER_REST = [
    '.........######',
    '.......##rrrrrr##',
    '......#rrrrrrrrrr#',
    '.....#rrrffffffrro#',
    '.....#rrffffffffro#',
    '.....#rrfw#ffw#ffo#',
    '.....#roffffffffdo#',
    '......#roffl#l#fdo#',
    '......#rooffllffdo#',
    '.....#rroooffffdoo#',
    '....#rrrrooooooooo#',
    '...#rrrrrrroooooo#',
    '..#rrrrrrrrrrooo#',
    '..#rrorrrrrrrrood#',
    '.#rrroorrrrrrrrood#',
    '.#rrrrdorrrrrrrood#',
    '.#rrrrodorrrrrrood#',
    '.#rrrroodorrrrrood#',
    '.#orrrroodooroorod#',
    '..#oorrrood##oorod#',
    '..#dooorrrood#ordd#',
    '...#ddooorrod#orod#',
    '..#fffddoordd#fffd#',
    '..#######ffff#####',
    '.........####',
  ];
  const HOWLER_ROAR = change(HOWLER_REST, { // roncando, de boca redonda
    5: '.....#rrf##fff##fo#',
    7: '......#rofl###lfdo#',
    8: '......#roof#m#ffdo#',
    9: '.....#rroof#m#fdoo#',
    10: '....#rrrroo###oooo#',
  });

  // --- Preguiça pendurada de barriga para cima: l m d pelo, c cara, n máscara, a algas verdes no pelo
  const SLOTH = { l: 'tamanduaLight', m: 'tamandua', d: 'tamanduaDark', c: 'birdCream', n: 'tamanduaDark', a: 'leafDark', g: 'eggLight' };
  const SLOTH_REST = [
    '..#g#g#................#g#g#',
    '..#g#g#................#g#g#',
    '..#gmg#................#gmg#',
    '..#mmm#................#mmm#',
    '..#lmm#................#lmd#',
    '..#lmm#................#lmd#',
    '..#lmmd#..............#llmd#',
    '...#lmm#..............#lmmd#',
    '...#llmd#..........####lmmd#',
    '....#lmmd#########llllllmd#',
    '....#llmmllllllllllllllllmd#',
    '...#llllllllalllllllmmccccc##',
    '...#lllllaalllllalllmcccccccc#',
    '..#lllllllllllaaallmccnn#ccnn#',
    '..#llllmllllllllllmmcnnn#cc##c#',
    '..#lmlllmmlllllllmmmcccccccccc#',
    '..#mmmllllmmmmmmmmmdmcc####cc#',
    '...#mmmmmmmmmmmmmmdddmccccccc#',
    '...#ddmmmmmmmmmmddd##ddccccd#',
    '....##ddddddddddd##..#######',
    '......###########',
  ];
  const SLOTH_WAVE = change(SLOTH_REST, { 13: '..#lllllllllllaaallmccnnncnnn#', 14: '..#llllmllllllllllmmcn###c###c#' });

  // --- Borboleta azul: três batidas de asa
  const MORPHO = { l: 'extra15', b: 'extra15', d: 'extra16', k: 'birdDark', w: 'white' };
  const MORPHO_OPEN = [
    '.##.........##',
    '#bb##.....##bb#',
    '#blbb#...#bblb#',
    '#dlllb#k#blllw#',
    '.#blllbkblllb#',
    '..#dblbkblbd#',
    '...#dbbkbbd#',
    '..#bbldkdlbb#',
    '..#dbb#.#bbd#',
    '...###...###',
  ];
  const MORPHO_HALF = ['', '...##...##', '..#bb#.#bb#', '..#llb#blw#', '..#dllkllb#', '...#lbkbl#', '...#dbkbd#', '...#bdkdb#', '....#b.b#',
    '.....#.#'];
  const MORPHO_SHUT = ['', '', '......###', '.....#lb#', '.....#lb#', '......#kb#', '......#kb#', '.....#kbd#', '.....#kb#', '......##'];

  // --- Sapo-mola: l m d verde, w papo, r olho
  const FROG = { l: 'pequiRindLight', m: 'pequiRind', d: 'pequiRindDark', w: 'birdCream', v: 'eggDark', r: 'hatRed', y: 'canaryLight',
    o: 'fungus' };
  const FROG_REST = [
    '............####',
    '...........#lyy#..###',
    '.......#####yr##.#yy#',
    '....###llllllyy###r##',
    '...#lllllllllllllllll#',
    '..#llmmllllllllllllllm#',
    '..#lmmmmlllllmlllllllm#',
    '.#mmmddmmllmmmm#######',
    '.#mmdmmmdmmmmmwwwwwwv#',
    '#mmdmmmmmdmmmmwwwwwv#',
    '#mdmmmmmmdmmmmmwwvv#',
    '#mdddmmmdd#mm##mm##',
    '#ooooo#ooo#oo##oo#',
    '.##########.##..##',
  ];
  const FROG_CROAK = change(FROG_REST, {
    7: '.#mmmddmmllmmmm########',
    8: '.#mmdmmmdmmmmmwwwwwwwwv#',
    9: '#mmdmmmmmdmmmmwwwwwwwwv#',
    10: '#mdmmmmmmdmmmmwwwwwwwvv#',
    11: '#mdddmmmdd#mm#wwwwwwvv#',
    12: '#ooooo#ooo#oo##vvvvvo#',
    13: '.##########.##########',
  });

  // --- Filhotes -------------------------------------------------------------------------------------------------
  const CHICK_TOUCAN = { k: 'birdDark', b: 'emaDark', w: 'white', y: 'canaryLight', o: 'fungus', O: 'ticoRust', c: 'poolMid',
    p: 'wormLight', f: 'emaDark' };
  const TOUCANET = [
    '....#.#.#',
    '...#k#k#k#',
    '..#kbkkkkk##',
    '.#kkkkkkkkkk####',
    '.#kkkkwwwwkoooooo##',
    '.#kkkww#cwooooooooo#',
    '.#kkkww##wOooooo##o#',
    '.#kkkwwwwwOOOOO####',
    '.#kkkkwwyyy####',
    '#kbkkkwyyyyk#',
    '#kbbkkkyyykk#',
    '#kkbbkkkkkkk#',
    '#kkkkkkkkkk#',
    '.#kkkkkkkk#',
    '..#########',
    '...#f#.#f#',
    '...###.###',
  ];
  const TOUCANET_HOP = change(TOUCANET, {
    4: '.#kkkkwwwwkooooo###',
    5: '.#kkkww#cwoooooooo#',
    6: '.#kkkww##w########',
    7: '.#kkkwwwwwOOOOO#',
    9: '##bkkkwyyyyk##',
    10: '#kbbkkkyyykkk#',
  });
  const CHICK_HARPY = { w: 'white', g: 'ticoGrey', d: 'emaDark', y: 'canary', s: 'emaDark', p: 'eggDark', c: 'ink' };
  const HARPYLET = [
    '...##...##',
    '..#dw#.#wd#',
    '..#dww#wwd#',
    '...#wwwwwww##',
    '..#wwwwwwwwww#',
    '.#wwwwwwwwwwww#',
    '.#wwwww##wwyys#',
    '.#gwwww##wwysss#',
    '.#gwwwwwwwww#ss#',
    '.#ggwwwwwwwg##',
    '#wwggwwwwggww#',
    '#wwwggggggwww#',
    '#gwwwwwwwwwwg#',
    '#ggwwwwwwwwgg#',
    '.#ggwwwwwwgg#',
    '..##########',
    '...#yy#.#yy#',
    '...####.####',
  ];
  const HARPYLET_HOP = change(HARPYLET, {
    6: '.#wwwwwwwwwyys#',
    7: '.#gwww###wwysss#',
    10: '##wggwwwwggw##',
    11: '#wwwggggggwwww#',
    12: '#wwwwwwwwwwwww#',
    13: '##gwwwwwwwwg##',
  });
  const CHICK_FROG = { l: 'pequiRindLight', m: 'pequiRind', d: 'pequiRindDark', w: 'birdCream', r: 'hatRed', y: 'canaryLight', o: 'fungus',
    p: 'wormLight' };
  const FROGLET = [
    '...####..####',
    '..#lyyy##yyyl#',
    '..#yy##yy##yy#',
    '..#yy##yy##yy#',
    '.#llyyyllyyyll#',
    '#llllllllllllll#',
    '#lpplllllllpplm#',
    '#lll#llllll#llm#',
    '#mlll######lllm#',
    '.#mwwwwwwwwwwm#',
    '.#mmwwwwwwwwmm#',
    '#mmdmwwwwwwmdmm#',
    '#mmdd#wwww#ddmm#',
    '#oooo######oooo#',
    '.####......####',
  ];
  const FROGLET_CROAK = change(FROGLET, {
    8: '#mlll######lllm#',
    9: '.#wwwwwwwwwwww#',
    10: '#wwwwwwwwwwwwww#',
    11: '#mwwwwwwwwwwwwm#',
    12: '#mmdwwwwwwwwdmm#',
  });

  // --- Cobra-coral: ondula para a direita, com os anéis vermelhos, pretos e brancos que avisam de longe -----------------
  const paintCoral = (phase) => (brush) => {
    const bands = [COLOR.hatRed, COLOR.hatRed, COLOR.hatRed, COLOR.hatRed, COLOR.hatRed, COLOR.birdDark, COLOR.birdDark, COLOR.white,
      COLOR.white, COLOR.birdDark, COLOR.birdDark];
    const lift = (x) => Math.round(6 + 2.6 * Math.sin(x / 4.6 - (phase * Math.PI * 2) / 3) * Math.min(1, (36 - x) / 12));
    for (const coat of [0, 1]) for (let x = 1; x < 36; x++) {
      const half = x < 6 ? 1 : 2, y = lift(x);
      for (let k = -half - 1; k <= half + 1; k++) {
        const isEdge = Math.abs(k) > half;
        if (isEdge !== (coat === 0)) continue;
        brush.put(x, y + k, isEdge ? COLOR.ink : k === -half && bands[x % 11] === COLOR.hatRed ? COLOR.hatRedLight : k === half
          && bands[x % 11] === COLOR.hatRed ? COLOR.hatRedDark : bands[x % 11]);
      }
    }
    const y = lift(37);
    brush.oval(39, y, 5, 3.6, COLOR.ink); brush.oval(39, y, 4, 2.6, COLOR.birdDark);
    for (const [i, j, color] of [[36, -1, 'white'], [36, 0, 'white'], [36, 1, 'white'], [37, -2, 'white'], [37, 2, 'white'],
      [40, -1, 'canaryLight']]) brush.put(i, y + j, COLOR[color]);
    if (phase === 1) { brush.put(44, y + 1, COLOR.hatRed); brush.put(45, y, COLOR.hatRed); brush.put(45, y + 2, COLOR.hatRed); }
  };

  // --- Lambari: prata em cima, dourado na barriga, rabo vermelho
  const FISH = { w: 'white', g: 'canaryLight', d: 'emaDark', s: 'emaLight', r: 'hatRed', o: 'ink' };
  const FISH_REST = [
    '........####',
    '##....##ssdd##',
    '#r##.#swwwwsdd##',
    '#rrr#swwwwwwwwos#',
    '.#rr#gggwwwwwwww#',
    '#rrr#ggggggggww#',
    '#r##.##gggggg##',
    '##.....######',
  ];
  const FISH_TURN = change(FISH_REST, { 1: '.#....##ssdd##', 2: '.##..#swwwwsdd##', 3: '.#r##swwwwwwwwos#', 4: '.#rr#gggwwwwwwww#',
    5: '.#r##ggggggggww#', 6: '.##..##gggggg##', 7: '.......######' });

  addSprites({
    mataPeixe1: art(FISH, FISH_REST), mataPeixe2: art(FISH, FISH_TURN),
    mataTucano1: art(TOUCAN, TOUCAN_REST), mataTucano2: art(TOUCAN, TOUCAN_CALL),
    mataHarpia1: art(HARPY, HARPY_REST), mataHarpia2: art(HARPY, HARPY_BLINK), mataHarpia3: art(HARPY, HARPY_CREST),
    mataBugio1: art(HOWLER, HOWLER_REST), mataBugio2: art(HOWLER, HOWLER_ROAR),
    mataPreguica1: art(SLOTH, SLOTH_REST), mataPreguica2: art(SLOTH, SLOTH_WAVE),
    mataAzul1: art(MORPHO, MORPHO_OPEN), mataAzul2: art(MORPHO, MORPHO_HALF), mataAzul3: art(MORPHO, MORPHO_SHUT),
    mataSapo1: art(FROG, FROG_REST), mataSapo2: art(FROG, FROG_CROAK),
    mataFilhoteA1: art(CHICK_TOUCAN, TOUCANET), mataFilhoteA2: art(CHICK_TOUCAN, TOUCANET_HOP),
    mataFilhoteB1: art(CHICK_HARPY, HARPYLET), mataFilhoteB2: art(CHICK_HARPY, HARPYLET_HOP),
    mataFilhoteC1: art(CHICK_FROG, FROGLET), mataFilhoteC2: art(CHICK_FROG, FROGLET_CROAK),
    mataCoral1: drawing(47, 14, paintCoral(0)), mataCoral2: drawing(47, 14, paintCoral(1)), mataCoral3: drawing(47, 14, paintCoral(2)),
  });

  // --- Obstáculos e plantas que quicam: tudo em que se encosta tem contorno ----------------------------------------------------

  const { paintBlade, paintLeaf, paintFern, paintTrunk } = PINCEIS_MATA, LEAVES = [COLOR.leafLight, COLOR.leaf, COLOR.leafDark],
    WOOD = [COLOR.logLight, COLOR.log, COLOR.logDark];
  const outlined = (width, height, paint, seed) => () => {
    const inner = drawing(width - 2, height - 1, paint, seed)(), raster = new Raster(width, height);
    for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
      const own = inner.get(x - 1, y - 1);
      raster.set(x, y, own || (CROSS.some(([i, j]) => inner.get(x - 1 + i, y - 1 + j)) ? COLOR.ink : 0));
    }
    return raster;
  };
  const paintMossCap = (brush, from, to, topOf) => {
    for (let x = from; x <= to; x++) {
      const top = topOf(x), hang = 3 + (grain(x >> 1, 2) > 0.55 ? 2 : 0) + (x % 7 === 3 ? 2 : 0);
      for (let k = 0; k < hang; k++) brush.put(x, top + k, k < 1 ? COLOR.grassLight : k < hang - 1 ? COLOR.grass : COLOR.grassDark);
    }
  };
  const paintCap = (brush, x, y, wide, tall, [light, middle, dark], spots = COLOR.white) =>
    brush.oval(x, y, wide / 2, tall, (_, across, down) => {
    if (down > 0.12) return 0;
    return spots && (Math.round(across * wide + 60) * 5 + Math.round(down * tall) * 7) % 23 < 4 && down < -0.2
      ? spots : across - down * 0.6 > 0.62 ? light : across < -0.35 ? dark : middle;
  });

  // Toco baixo, com os anéis à mostra
  const paintStump = (brush) => {
    const { width, height } = brush, middle = width / 2;
    paintTrunk(brush, { top: 5, foot: height - 1, center: () => middle, half: (y) => 8 + Math.max(0, y - height + 7) ** 1.5 * 0.35, seed: 4,
      tones: WOOD, plate: 6, deep: 0.8, base: 0.05 });
    brush.oval(middle, 5, 8.4, 3.6, COLOR.logLight);
    brush.oval(middle, 5, 5.6, 2.2, COLOR.log);
    brush.oval(middle, 5, 3.4, 1.2, COLOR.logLight);
    for (let x = middle - 8; x < middle - 1; x++) for (let k = 0; k < 4 + (x % 3); k++) brush.put(x, 6 + k,
      k < 1 ? COLOR.grassLight : COLOR.grass);
    paintCap(brush, middle + 8, 10, 8, 4, [COLOR.canaryLight, COLOR.fungus, COLOR.ticoRust], 0);
  };
  // Cogumelos vermelhos em pé: a bola passa por cima deles
  const paintToadstools = (brush) => {
    const { height } = brush;
    for (const [x, tall, wide] of [[6, 9, 11], [21, 8, 10], [13, 14, 15]]) {
      brush.limb([[x, height - 1], [x, height - tall]], 4, 3, COLOR.eggLight, COLOR.eggDark);
      paintCap(brush, x, height - tall + 1, wide, wide * 0.55, [COLOR.hatRedLight, COLOR.hatRed, COLOR.hatRedDark]);
    }
  };
  // Raiz que saiu da terra e fez um nó
  const paintKnot = (brush) => {
    const { width, height } = brush;
    for (const [reach, up, thick] of [[24, 25, 10], [15, 17, 7]]) for (let i = 0; i <= 160; i++) {
      const t = i / 160, turn = Math.PI * t, x = width / 2 - 1 - Math.cos(turn) * reach, y = height - 1 - Math.sin(turn) ** 0.72 * up,
        size = thick * (0.72 + 0.28 * Math.sin(turn));
      for (let k = 0; k < size; k++) {
        const px = x + (Math.abs(Math.cos(turn)) > 0.8 ? k - size / 2 : 0), py = y + (Math.abs(Math.cos(turn)) > 0.8 ? 0 : k);
        if (py < height) brush.put(px, py, WOOD[k < 2 ? 0 : k < size * 0.6 ? 1 : 2]);
      }
    }
    paintMossCap(brush, 10, width - 14, (x) => Math.round(height - 26 + ((x - width / 2 + 1) / 21) ** 2 * 7));
    paintFern(brush, 8, height - 1, 10, LEAVES, { count: 4 });
  };
  // Tronco podre, rachado e cheio de orelha-de-pau: a bola em velocidade o arrebenta
  const paintRotten = (brush) => {
    const { width, height } = brush, middle = width / 2, rim = (x) => 6 + Math.round(
      1.6 * Math.sin(x * 0.9) + 1.2 * Math.sin(x * 0.37 + 2) + (x < middle - 4 ? 3 : 0));
    paintTrunk(brush, { top: 2, foot: height - 1, center: () => middle, half: (y) =>
      13 + Math.sin(y / 4) * 0.7 + Math.max(0, y - height + 8) * 0.5, seed: 9, tones: [COLOR.logLight, COLOR.log, COLOR.logDark], plate: 6,
      deep: 1.3, base: 0.12 });
    for (let x = 0; x < width; x++) {
      for (let y = 0; y < rim(x); y++) brush.put(x, y, 0);
      if (brush.get(x, rim(x))) { brush.put(x, rim(x), COLOR.nestLight); brush.put(x, rim(x) + 1, COLOR.logLight); }
    }
    brush.oval(middle + 2, 9, 7, 2.4, COLOR.burrow); // oco de cima
    // rachaduras largas
    for (const [x, y, turn, long] of [[middle - 2, 12, 0.35, 17], [middle + 7, 13, -0.3, 12], [middle - 8, 19, 0.5, 9]]) {
      for (let k = 0; k < long; k++) {
        const px = x + k * turn + (k % 5 > 2 ? 1 : 0);
        for (let i = 0; i < (k < long * 0.5 ? 2 : 1); i++) brush.put(px + i, y + k, COLOR.burrow);
        brush.put(px + 2, y + k, COLOR.logLight);
      }
    }
    for (const [x, y, wide] of [[middle - 12, 17, 12], [middle + 13, 21, 13], [middle - 11, 26, 9]]) paintCap(brush, x, y, wide, 3.4,
      [COLOR.canaryLight, COLOR.fungus, COLOR.ticoRust], 0);
    paintMossCap(brush, middle + 3, middle + 13, () => height - 6);
  };

  // Bromélia-tanque: roseta larga, com a água no copo do meio. "spread" abre e achata as folhas quando alguém cai nela
  const paintTank = (spread) => (brush) => {
    const { width, height } = brush, middle = width / 2, foot = height - 2;
    const fan = (list, tones, rib) => list.forEach(([side, rise, long]) => paintBlade(brush, middle, foot,
      { side, rise: rise * (1 - spread * 0.3), droop: 1.05 + spread * 0.4, length: long * (1 + spread * 0.08), width: 8, stem: 0 }, tones,
      rib));
    fan([[-1, 0.62, 26], [1, 0.6, 26], [-1, 0.95, 27], [1, 0.95, 27]], [COLOR.leaf, COLOR.leafDark, COLOR.extra2], COLOR.leaf);
    fan([[-1, 1.2, 25], [1, 1.2, 25], [-1, 1.42, 22], [1, 1.42, 22]], LEAVES, COLOR.leafLight);
    fan([[-1, 0.86, 17], [1, 0.86, 17], [-1, 1.15, 17], [1, 1.15, 17]], [COLOR.bloom, COLOR.hatRed, COLOR.hatRedDark], COLOR.wormLight);
    brush.oval(middle, foot - 14 + spread * 5, 8, 3, COLOR.hatRedDark);
    brush.oval(middle, foot - 15 + spread * 5, 7, 2, COLOR.poolLight);
    brush.put(middle + 2, foot - 16 + spread * 5, COLOR.white);
    brush.put(middle + 3, foot - 16 + spread * 5, COLOR.white);
    for (const i of [-4, 0, 4]) {
      brush.put(middle + i, foot - 18 + spread * 4 + Math.abs(i) * 0.4, COLOR.bloomCore);
      brush.put(middle + i, foot - 17 + spread * 4 + Math.abs(i) * 0.4, COLOR.bloom);
    }
  };
  // Cogumelo do salão: chapéu grande e luminoso, com pintas e lamelas embaixo
  const GLOW_CAP = [COLOR.lampCore, COLOR.extra13, COLOR.extra14, COLOR.leaf];
  const paintGreatCap = (spread) => (brush) => {
    const { width, height } = brush, middle = width / 2 - 0.5, top = 15 + spread * 5, wide = width / 2 - 1, tall = 14 - spread * 4;
    for (let y = top; y < height; y++) for (let i = -5; i <= 5; i++) if (Math.abs(i) <= 4 + (y > height - 5 ? 1 : 0)) brush.put(middle + i,
      y, i < -2 ? COLOR.eggDark : i > 1 ? COLOR.eggLight : COLOR.egg);
    brush.oval(middle, top, wide, tall, (_, across, down) => (down > 0 ? 0 : ramp(Math.round(middle + across * wide),
      Math.round(top + down * tall), (1 - (across * 0.5 - down * 0.8 + 0.25)) * 2.9, GLOW_CAP, 0.5)));
    for (let i = -wide + 1; i < wide; i++) for (let k = 1; k < 4 - Math.abs(i / wide) * 3; k++) brush.put(middle + i, top + k,
      (i + 60) % 3 ? COLOR.extra14 : COLOR.leaf);
    for (const [x, y, size] of [[-12, -5, 2], [-3, -10, 2.4], [7, -7, 2], [15, -3, 1.4], [1, -4, 1.2], [-18, -2, 1]]) brush.oval(middle + x,
      top + y * (tall / 14), size + 0.6, size * 0.8, COLOR.white);
  };

  // Tora que boia no igarapé: deitada, com musgo no lombo. Pisa-se na linha 4
  const paintDriftwood = (brush) => {
    const { width } = brush;
    for (let x = 0; x < width; x++) {
      const end = Math.min(x, width - 1 - x), round = Math.sqrt(Math.max(0, 1 - Math.max(0, 1 - end / 6) ** 2)),
        top = 4 + Math.round((1 - round) * 5), foot = 15 - Math.round((1 - round) * 5);
      for (let y = top; y <= foot; y++) {
        const v = (y - 4) / 11, isSeam = (y * 3 + (x >> 3) * 5) % 11 === 0;
        brush.put(x, y, WOOD[v < 0.25 ? 0 : v < 0.66 ? (isSeam ? 2 : 1) : 2]);
      }
      if (end > 3) for (let k = 0, hang = 3 + Math.round(1.4 * Math.sin(x / 4)) + (x % 11 === 5 ? 3 : 0); k < hang; k++) brush.put(x, 4 + k,
        k < 1 ? COLOR.grassLight : k < hang - 1 ? COLOR.grass : COLOR.grassDark);
    }
    brush.oval(width - 5, 9.5, 3.4, 5, WOOD[0]); brush.oval(width - 5, 9.5, 2, 3.2, WOOD[1]); brush.oval(width - 5, 9.5, 0.9, 1.6, WOOD[0]);
  };

  // Cogumelos-lanterna do salão: pé grosso e chapéu de sino, com a luz saindo das lamelas
  const paintLantern = (wide, tall, lean) => (brush) => {
    const { width, height } = brush, middle = width / 2, headX = middle + lean, rim = height - tall, deep = Math.round(wide * 0.86);
    for (let y = rim; y < height; y++) {
      const t = (y - rim) / tall, x = lerp(headX, middle, t ** 0.7), half = wide * 0.13 + 1 + t ** 3 * wide * 0.12;
      for (let i = -half; i <= half; i++) brush.put(x + i, y, i < -half * 0.25 ? COLOR.eggDark : i > half * 0.5
        ? COLOR.white : COLOR.eggLight);
    }
    // anel do pé
    for (let i = -Math.round(wide * 0.24); i <= wide * 0.24; i++) for (let k = 0; k < 3; k++) brush.put(headX + i,
      rim + tall * 0.24 + k + Math.abs(i) * 0.12, k ? COLOR.eggDark : COLOR.white);
    for (let i = -wide; i <= wide; i += 0.5) {
      const u = i / wide, round = Math.sqrt(1 - u * u), top = Math.round(rim - deep * round ** 0.9), low = rim + 1 + 4 * round;
      for (let y = top; y <= low; y++) {
        const v = (y - rim) / deep, light = (1 - (u * 0.52 - v * 0.7 + 0.16)) * 2.7;
        brush.put(headX + i, y, y > rim ? (Math.round(i) % 3 ? COLOR.lampCore : COLOR.extra13) : ramp(Math.round(headX + i), y, light,
          GLOW_CAP, 0.5));
      }
    }
    for (const [u, v, size] of [[-0.5, 0.36, 0.1], [0.02, 0.62, 0.14], [0.5, 0.4, 0.1], [0.2, 0.24, 0.07], [-0.2, 0.2, 0.08],
      [-0.28, 0.72, 0.07]]) brush.oval(headX + u * wide, rim - deep * v, wide * size + 0.6, wide * size * 0.75 + 0.4, COLOR.white);
  };

  addSprites({
    mataBoia: outlined(68, 18, paintDriftwood, 87),
    mataLanterna1: drawing(44, 56, paintLantern(17, 36, -3), 88), mataLanterna2: drawing(66, 92, paintLantern(26, 64, 5), 89),
    mataLanterna3: drawing(30, 34, paintLantern(11, 20, 2), 90),
    mataToco: outlined(28, 21, paintStump, 81), mataCogumelos: outlined(31, 23, paintToadstools, 82),
    mataNo: outlined(62, 31, paintKnot, 83), mataPodre: outlined(38, 34, paintRotten, 84),
    mataBromelia1: outlined(62, 34, paintTank(0), 85), mataBromelia2: outlined(62, 34, paintTank(1), 85),
    mataChapeu1: outlined(48, 34, paintGreatCap(0), 86), mataChapeu2: outlined(48, 34, paintGreatCap(1), 86),
  });

  // --- Aparência das engenhocas -----------------------------------------------------------------------------------

  const bouncy = (rest, squashed) => (frame, item, { lens }) => {
    const picture = SPRITES[item.squash > 0.12 ? squashed : rest];
    frame.blit(picture, lens.column(centerX(item)) - picture.width / 2, lens.row(item.height) + 2 - picture.height);
  };
  const drift = (frame, item, { lens, time }) => frame.blit(SPRITES.mataBoia, lens.column(item.x) + (item.width >> 1) - 34,
    lens.row(item.height) - 5 + Math.round(Math.sin(time * 1.9 + item.x) * 0.7));

  // Luz verde de cogumelo: em volta dele a terra escura ganha a cor da luz, em pontilhado que rareia para longe
  const hazes = new Map();
  const hazeOf = (radius) => {
    if (!hazes.has(radius)) {
      const cells = new Uint8Array(4 * radius * radius);
      for (let y = 0, at = 0; y < radius * 2; y++) for (let x = 0; x < radius * 2; x++, at++) {
        cells[at] = Math.max(0, (1 - Math.hypot(x - radius + 0.5, y - radius + 0.5) / radius) * 17);
      }
      hazes.set(radius, cells);
    }
    return hazes.get(radius);
  };
  const LIT_EARTH = (() => {
    const table = new Uint8Array(256);
    table[COLOR.burrow] = COLOR.glow;
    table[COLOR.soilDeep] = COLOR.glowCore;
    table[COLOR.soilDark] = COLOR.glowCore;
    return table;
  })();
  const tint = (frame, x, y, wide, time) => {
    const radius = Math.max(4, Math.round(wide / 4) * 4), cells = hazeOf(radius), { pixels, width, height } = frame, dots = BAYER,
      lit = LIT_EARTH, left = Math.round(x) - radius, top = Math.round(y) - radius;
    const breath = 1 + 0.09 * Math.sin(time * 1.7); // multiplica, para a luz continuar morrendo na beirada do círculo
    for (let row = Math.max(0, -top), rows = Math.min(radius * 2, height - top); row < rows; row++) {
      const line = (top + row) * width + left, from = row * radius * 2, turn = ((top + row) & 3) * 4;
      for (let i = Math.max(0, -left), end = Math.min(radius * 2, width - left); i < end; i++) {
        const color = lit[pixels[line + i]];
        if (color && cells[from + i] * breath > dots[turn + ((left + i) & 3)]) pixels[line + i] = color;
      }
    }
  };
  // Cogumelo-lanterna: o próprio desenho não escurece
  const lantern = (name) => (frame, item, { lens, time }) => {
    const picture = SPRITES[name], { pixels, shade, width, height } = frame, left = lens.column(centerX(item)) - (picture.width >> 1),
      top = lens.row(item.height) + 2 - picture.height;
    if (item.lit > 0) tint(frame, left + picture.width / 2, top + picture.height * 0.4, item.radius * 0.95 * item.lit, time + item.x);
    for (let row = Math.max(0, -top); row < picture.height && top + row < height; row++) for (let i = Math.max(0, -left); i < picture.width
      && left + i < width; i++) {
      const color = picture.pixels[row * picture.width + i], at = (top + row) * width + left + i;
      if (color) { pixels[at] = color; if (item.lit > 0.3) shade[at] = 0; }
    }
  };
  const mataLuzes = (frame, item, { lens, time }) => {
    const middle = lens.column(centerX(item)), floor = lens.row(item.height), side = Math.round(item.x) & 1 ? 1 : -1;
    if (item.lit > 0) tint(frame, middle, floor - 10, item.radius * 0.8 * item.lit, time + item.x);
    for (const [shift, tall, wide] of [[-9, 6, 7], [8, 8, 8], [0, 14, 11], [-4, 4, 5], [13, 4, 5]]) {
      const x = middle + shift * side, top = floor - tall;
      for (let y = top; y <= floor; y++) { frame.set(x, y, COLOR.eggLight); if (wide > 7) frame.set(x + 1, y, COLOR.eggDark); }
      for (let i = -(wide >> 1) - 1; i <= (wide >> 1) + 1; i++) {
        const high = Math.round(Math.sqrt(Math.max(0, 1 - (i / (wide / 2 + 0.6)) ** 2)) * wide * 0.52);
        const isRim = Math.abs(i) > wide / 2, inner = i < -wide * 0.2 ? COLOR.extra14 : COLOR.extra13;
        for (let k = -1; k <= high; k++) {
          const isEdge = k < 0 || k >= high || isRim, edge = high || k < 0 ? COLOR.leafDark : 0;
          const color = isEdge ? edge : k > high - 2 && i > -1 ? COLOR.lampCore : inner;
          if (color) frame.set(x + i, top - k, color);
        }
      }
    }
  };

  return { skins: { mataBromelia: bouncy('mataBromelia1', 'mataBromelia2'), mataChapeu: bouncy('mataChapeu1', 'mataChapeu2'), mataLuzes,
    mataLanterna1: lantern('mataLanterna1'), mataLanterna2: lantern('mataLanterna2'), mataLanterna3: lantern('mataLanterna3'),
    mataBoia: drift } };
})();
