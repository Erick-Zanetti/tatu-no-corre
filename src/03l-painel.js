// --- Painel de madeira --------------------------------------------------------------------------------
// A moldura das listas do menu: ripas de 3 px entre dois fios de tinta, com dentes talhados à goiva, como a borda de uma
// capa de cordel, e uma tacha dourada em cada canto. O miolo é liso, para o texto. "C" é a tabela de cores.

// Caixa com os cantos arredondados em dois degraus
const roundedBox = (frame, { x, y, width, height }, color) => {
  frame.rect(x + 2, y, width - 4, height, color);
  frame.rect(x + 1, y + 1, width - 2, height - 2, color);
  frame.rect(x, y + 2, width, height - 4, color);
};

// Cantoneira de 7x7 com a tacha
const drawStud = (frame, x, y, C) => {
  roundedBox(frame, { x, y, width: 7, height: 7 }, C.uiInk);
  frame.rect(x + 1, y + 1, 5, 5, C.uiWoodLight);
  frame.rect(x + 1, y + 5, 5, 1, C.uiWood);
  frame.rect(x + 1, y + 1, 1, 5, C.uiWood);
  frame.rect(x + 2, y + 2, 3, 3, C.uiMid);
  frame.rect(x + 2, y + 4, 2, 1, C.uiAmber);
  frame.set(x + 2, y + 3, C.uiAmber);
  frame.set(x + 4, y + 2, C.uiLight);
};

const drawPanel = (frame, { x, y, width, height }, C) => {
  const right = x + width - 1, bottom = y + height - 1;
  roundedBox(frame, { x, y, width, height }, C.uiInk);
  roundedBox(frame, { x: x + 1, y: y + 1, width: width - 2, height: height - 2 }, C.uiWood);
  // a luz vem do alto e da direita: em cada ripa, o lado virado para lá é o claro
  const across = [[y + 1, C.uiWoodLight], [y + 3, C.uiWoodDark], [bottom - 3, C.uiWoodLight], [bottom - 1, C.uiWoodDark]];
  const down = [[x + 1, C.uiWoodDark], [x + 3, C.uiWoodLight], [right - 3, C.uiWoodDark], [right - 1, C.uiWoodLight]];
  for (const [row, color] of across) frame.rect(x + 3, row, width - 6, 1, color);
  for (const [column, color] of down) frame.rect(column, y + 3, 1, height - 6, color);
  frame.rect(x + 4, y + 4, width - 8, height - 8, C.uiInk);
  frame.rect(x + 5, y + 5, width - 10, height - 10, C.uiHollow);
  for (const at of [11, 15, 19]) { // dentes de goiva saindo dos cantos
    if (at >= Math.min(width, height) / 2 - 3) continue;
    for (const left of [x + at, right - at - 2]) {
      for (const [row, tip] of [[y + 1, 1], [bottom - 1, -1]]) {
        frame.rect(left, row, 3, 1, C.uiAmber);
        frame.set(left + 1, row + tip, C.uiAmber);
      }
    }
    for (const top of [y + at, bottom - at - 2]) {
      for (const [column, tip] of [[x + 1, 1], [right - 1, -1]]) {
        frame.rect(column, top, 1, 3, C.uiAmber);
        frame.set(column + tip, top + 1, C.uiAmber);
      }
    }
  }
  for (const left of [x + 1, right - 7]) for (const top of [y + 1, bottom - 7]) drawStud(frame, left, top, C);
};

// --- Ícones da interface ------------------------------------------------------------------------------

const ICON_SPRITES = spriteSet('icon', {
  // habilidades: fôlego (pegada em disparada), arranque (raio), salto (o arco por cima do cupinzeiro),
  // casco (escudo com as três cintas do tatu-bola) e faro (o focinho e o cheiro subindo)
  ...sideBySide(`
    skillPace         skillBurst        skillLeap         skillShell        skillNose
    .........###....  .......#######..  ....#######.....  .######..######.  ..###...........
    ........#lll#...  ......#mmllll#..  ..##GGGGGGG##...  #mmlll####lllll#  .#SSB#..........
    ........#mll#...  ......#mmlll#...  .#gGGGGGGGGGG#..  #mm###mlll###ll#  .#SBB#####......
    #####...#omm###.  .....#mmmll#....  .#gGG#####GGG#..  #m#BBB####SSS#l#  ..#B#BBSBB##....
    #oooo#...###lll#  .....#mmmll#....  #gGG#.....#GG#..  #m#bBBBSSSSSS#l#  ..##bBBBSBBB##..
    #####.####.#mll#  ....#ommmll####.  #gG#..##.##GG##.  #m#B########S#l#  .#S##bBBBSSSS###
    .....#llll##omm#  ....#ommmllllll#  #gG#.#SS#GGGGGG#  #m##BBBSSSSS##l#  .#S##SSSSSSSS#l#
    ######mllll####.  ...#oommmmllll#.  #gg#.#BSS#GGGG#.  #m#b########S#l#  .#SSSSSSSSSSS###
    #mmmm#mmlll#lll#  ...#ddoommmml#..  #gg#.#bBS##gG#..  #o##bBBBSSSS##m#  .#BSSSSSSSS##...
    ######mmmll#mll#  ....#####mmm#...  .##.#bBBBS##g#..  #o#b########B#m#  ..#BBBSSS##.....
    .....#ommm##omm#  ......#ommm#....  ....#kbBBB#.#...  .#o#bbBBBBBB#m#.  ...######..##.##
    #####.#########.  ......#omm#.....  ...#kbbBBBS#....  .#oo#bbBBBB#mm#.  ..........#G##G#
    #oooo#..#lll#...  .....#oom#......  ...#kkbbBBB#....  ..#oo##bB##mm#..  .........#G##G#.
    #####...#mll#...  .....#oo#.......  ..#kkbbbBBBB#...  ...#ooo##mmm#...  .........#G##G#.
    ........#omm#...  ....#do#........  ..############..  ....##doom##....  ..........#g##g#
    .........###....  ....###.........  ................  ......####......  ...........##.##
  `),
  // troféu com a folha de buriti gravada na taça, boca da toca com a luz acesa, conquista feita e por fazer
  ...sideBySide(`
    iconTrophy       iconHome         medal            medalEmpty
    ...#########...  .....#...#.....  #####.....#####  #####.....#####
    ...#mmlllll#...  .#..#G#.#G#.#..  #dddd#...#dddo#  #tttt#...#tttt#
    .###mmlllll###.  #G##GG###GG#G#.  .#dddd#.#dddo#.  .#tttt#.#tttt#.
    #mm#GmGlGlG#ll#  #gGGGGGGGGGGG#.  .#kdddd#dddo#..  .#ktttt#tttt#..
    #m##GGGGGGG##l#  .#ggGGgGGGGG##.  ..#kddddddo#...  ..#kttttttt#...
    #m##mGgGgGl##l#  .##BggBBgGgSS#.  ...#########...  ...#########...
    #mm#omggGll#ll#  #bBBB#####SSSS#  ..##mmlllll##..  ..##kkttttt##..
    .#mm#omgll#mm#.  #bBB##kkk##SSS#  .#mm#ml#ll#ll#.  .#kk#hh#hh#tt#.
    ..###ommll###..  #bBB#kkkkb#BSS#  .#m#G##G##G#l#.  .#k#kh#k#hk#t#.
    .....#oml#.....  #bB##kkoob##BS#  #om#gG#G#GG#ll#  #kk#kk#k#kk#tt#
    .....#omm#.....  #bB#kkommob#BS#  #omm#gGGGG#mll#  #kkh#kkkkk#htt#
    ....#oommm#....  #bb#kommmmo#BB#  #omm##gGG##mml#  #kkh##kkk##htt#
    ...#ddooomm#...  #kb#ommmmmm#bB#  #oomm#ggG#mmmm#  #kkhh#kkk#hhkt#
    ...#ddddooo#...  ###############  .#oomm###mmmm#.  .#kkhh###hhkk#.
    ...#########...  -                .#ooommmmmmmm#.  .#kkkhhhhhkkk#.
    -                -                ..##oooommm##..  ..##kkkkkkk##..
    -                -                ....#######....  ....#######....
  `),
  // abas do guarda-roupa (chapéu, lenço e três bolas de tinta) e jogar
  ...sideBySide(`
    iconHat        iconNeck       iconColor      iconPlay
    .............  ...######....  .....###.....  .##..........
    ....#####....  .##ddddoo##..  ....#doo#....  #ll##........
    ...#mllll#...  #ddd####ooo#.  ...#dddoo#...  #mlll##......
    ..#mmmllll#..  #dd#....#oo#.  ...#ddddo#...  #mmllll##....
    ..#ommmlll#..  #kd##..##do#.  ...#kdddd#...  #mmmlllll##..
    ..#ommmmll#..  #kkdd##dddo#.  ....#kdd#....  #mmmmllllll#.
    ..#ddddddd#..  .##kdddddd#..  ..#########..  #mmmmmllllll#
    ###kdddddd###  ...##dddd#...  .#gGG###sll#.  #ommmmmllll#.
    #mm#######ll#  ....#kddo##..  #ggGGG#sllll#  #oommmmml##..
    #ommmmmmllll#  ....#kdddoo#.  #gggGG#sllll#  #ooommm##....
    .#oommmmmmm#.  .....#kddddo#  #ggggG#sslll#  #ooom##......
    ..###ooo###..  ......#d#d#o#  .#ggg###sss#.  #oo##........
    .....###.....  .......#.#.#.  ..###...###..  .##..........
  `),
  // pequi (moeda), cadeado, feito, setas e nível de habilidade: caroço plantado na cova ou a cova vazia
  ...sideBySide(`
    iconPequi   iconLock    iconCheck     iconLeft   iconRight  pip       pipEmpty
    ...####...  ...####...  .........##.  .......##  ##.......  ..####..  ..####..
    ..#gGGG#..  ..#slll#..  ........#GG#  .....##l#  #l##.....  .#mlll#.  .#tttt#.
    .#gGlllG#.  .#ss##ll#.  .......#GGG#  ....#lll#  #lll#....  #mmmlll#  #t####t#
    #ggmmllmG#  .#s#..#l#.  .##...#GGG#.  ..##mlll#  #mlll##..  #ommmll#  #s####t#
    #gGmmmllG#  .#s#..#l#.  #GG#.#GGG#..  .#mmllll#  #mmllll#.  #oommmm#  #s####t#
    #gGommmmG#  ##########  #gGG#GGG#...  #mmmllll#  #mmmllll#  .#ooom#.  .#sstt#.
    #ggoommmG#  #ommmmmml#  .#gGGGG#....  .#mmmlll#  #ommmll#.  ..####..  ..####..
    .#ggooGG#.  #omm##mml#  ..#gGG#.....  ..##mmml#  #ommm##..  -         -
    ..#gggG#..  #omm##mml#  ...#g#......  ....#omm#  #oom#....  -         -
    ...####...  #oomm#mmm#  ....#.......  .....##o#  #o##.....  -         -
    -           #doooommm#  -             .......##  ##.......  -         -
    -           ##########  -             -          -          -         -
  `),
});

// --- Selos, modos e miudezas do mapa ----------------------------------------------------------------------

// Os três selos de uma fase, do tamanho de um carimbo: a borda (e), o fundo (f) e a figura de 11x11 no meio
const BADGE_COIN = [
  '.....#######.....', '...##eeeeeee##...', '..#eefffffffee#..', '.#eefffffffffee#.', '.#efffffffffffe#.', '#eefffffffffffee#',
  ...Array(5).fill('#efffffffffffffe#'),
  '#eefffffffffffee#', '.#efffffffffffe#.', '.#eefffffffffee#.', '..#eefffffffee#..', '...##eeeeeee##...', '.....#######.....',
];
const BADGE_FACES = sideBySide(`
  badgeSwift   badgeTough   badgeKeeper
  ......###..  ...#####...  ....###....
  .....#ll#..  .##mlllm##.  ...#llw#...
  ....#ll#...  .#m#lll#l#.  ..#llllw#..
  ...#ll#....  #mm#mll#ll#  ..#lplll#..
  ..#lll###..  #dm#mll#ll#  .#llpllll#.
  ..#lllll#..  #dm#mml#ml#  .#lllllpl#.
  ..###lll#..  #dd#dmm#mm#  .#mllllpl#.
  ....#ll#...  #dd#dmm#mm#  .#mmpllll#.
  ...#ll#....  .#d#ddd#m#.  ..#mmmml#..
  ..#ll#.....  .##ddddd##.  ...#mmm#...
  ..###......  ...#####...  ....###....
`);
const BADGE_INKS = {
  badgeSwift: { '#': 'uiInk', e: 'uiWater', f: 'uiWaterLight', l: 'uiMid' },
  badgeTough: { '#': 'uiInk', e: 'uiDeep', f: 'uiAmber', d: 'uiShellDark', m: 'uiShell', l: 'uiShellLight' },
  badgeKeeper: { '#': 'uiInk', e: 'uiLeafDark', f: 'uiLeaf', m: 'uiSand', l: 'uiLight', w: 'uiLight', p: 'uiAmber' },
};
const BADGE_GOLD = { '#': 'uiInk', e: 'uiAmber', f: 'uiMid', l: 'uiLight' }; // o do tempo de ouro
const BADGE_BLANK = { // o lugar do selo que ainda falta
  '#': 'uiInk', e: 'uiStoneDark', f: 'uiHollow', d: 'uiStoneDark', m: 'uiStoneDark', l: 'uiStoneDark', w: 'uiStoneDark', p: 'uiHollow',
};
const BADGE_SPRITES = Object.fromEntries(Object.entries(BADGE_FACES).flatMap(([name, face]) => {
  const rows = BADGE_COIN.map((row, y) => [...row].map((letter, x) => {
    const mark = face[y - 3]?.[x - 3] ?? '.';
    return mark === '.' ? letter : mark;
  }).join(''));
  const gold = name === 'badgeSwift' ? [['badgeSwiftGold', sprite(BADGE_GOLD, rows)]] : [];
  return [[name, sprite(BADGE_INKS[name], rows)], [`${name}Blank`, sprite(BADGE_BLANK, rows)], ...gold];
}));

// Modos (brisa, ventania e redemoinho), relógio, ovinhos e bandeira do mapa. "seal" fecha o contorno dos riscos
const sealedSet = (legend, drawings) => (
  spriteSet(legend, Object.fromEntries(Object.entries(drawings).map(([name, rows]) => [name, seal(rows)])))
);
const MAP_SPRITES = {
  ...BADGE_SPRITES,
  ...sealedSet('icon', sideBySide(`
    modeBrisa        modeVentania     modeRedemoinho
    ...............  ...............  ...............
    .......lll.....  ....lll........  .lllllllllllll.
    ......l...l....  .......l.......  ...............
    ..........l....  .llllll....ll..  ..lllllllllll..
    .lllllllll.....  .............l.  ...............
    ............GG.  .llllllllllll..  ...llllllll....
    ...llllll..GGg.  ...............  ...............
    ...........Gg..  .lllllllll.....  .....lllllll...
    ..........g....  ..........l....  ...............
    ...............  ........ll.....  ......llll.....
    -                ...............  ...............
    -                -                ........l......
    -                -                ...............
  `)),
  ...spriteSet('icon', sideBySide(`
    iconClock    eggSaved  eggSeen  eggUnknown  flagRed1       flagRed2       flagGold1      flagGold2      iconBadge  flameSmall
    ...#####...  ..###..  ..###..  ..###..  .#...........  .#...........  .#...........  .#...........  ..#####..  ...#...
    ..#lllll#..  .#GGl#.  .#tss#.  .#hhh#.  #l###........  #l#...###....  #l###........  #l#...###....  .#mmlll#.  ..#m#..
    .#lll#lll#.  #GGGGl#  #ttsss#  #hhhhh#  #ldddd##.###.  #l####ddd#...  #lmmll##.###.  #l####mll#...  #mm#l#ll#  .#dm#..
    #llll#llll#  #GlGGG#  #tstts#  #hhkhh#  #ldddddddddd#  #ldddddddd##.  #lmmllmmmmll#  #lmmllmmmm##.  #m#####l#  .#dmm#.
    #llll#llll#  #gGGlG#  #ttttt#  #hhhkh#  #ldddddddddd#  #ldddddddddd#  #lmmllmmmmmm#  #lmmllmmmmmm#  #om###ll#  #dmlmd#
    #llll###ll#  #ggGGG#  #ttstt#  #hhkhh#  #lkddddddkk#.  #lkdddddddd#.  #lommmmmmmoo.  #lommmmmmmm#.  #oo#m#ml#  #dmllm#
    #lllllllll#  .#ggg#.  .#ttt#.  .#hhh#.  #l#kkkkkk##..  #l##kkkdkk#..  #l#oooooo##..  #l##ooommo#..  .#oomml#.  #dmllm#
    .#lllllll#.  ..###..  ..###..  ..###..  #l#######....  #l#.######...  #l#######....  #l#.######...  ..#####..  .#dmm#.
    ..#lllll#..  -        -        -        #s#..........  #s#..........  #s#..........  #s#..........  -          ..###..
    ...#####...  -        -        -        #s#..........  #s#..........  #s#..........  #s#..........  -          -
    -            -        -        -        #s#..........  #s#..........  #s#..........  #s#..........  -          -
    -            -        -        -        #s#..........  #s#..........  #s#..........  #s#..........  -          -
    -            -        -        -        #t#..........  #t#..........  #t#..........  #t#..........  -          -
    -            -        -        -        .#...........  .#...........  .#...........  .#...........  -          -
  `)),
  // o pódio das melhores fugas e a tecla do espaço
  ...spriteSet('icon', sideBySide(`
    iconPodium       iconSpace
    .......#.......  ###.......###
    ......#l#......  #l#.......#l#
    ..#####m#####..  #l#########l#
    ...#lmmmmml#...  #lllllllllll#
    ....##mmm##....  #############
    ....#mm#mm#....  -
    ....#######....  -
    ....#mllll#....  -
    .####mmlll#....  -
    .#ss#mmmll####.  -
    .#ts#mmmml#od#.  -
    .#ts#ommmm#dd#.  -
    .#############.  -
  `)),
  // o tatu visto de longe, que anda pela trilha: parado, piscando e dois passos. As letras são as do tatu grande
  ...spriteSet('tatu', sideBySide(`
    miniStand             miniBlink             miniStep1             miniStep2
    ..............#.#...  ..............#.#...  ..............#.#...  ..............#.#...
    .....#####...#s#s#..  .....#####...#s#s#..  .....#####...#s#s#..  .....#####...#s#s#..
    ...##mllll##.#ssss#.  ...##mllll##.#ssss#.  ...##mllll##.#ssss#.  ...##mllll##.#ssss#.
    ..#mm#lll#ll#sss#ss#  ..#mm#lll#ll#sssttt#  ..#mm#lll#ll#sss#ss#  ..#mm#lll#ll#sss#ss#
    .#dmm#mll#ll#ssssss#  .#dmm#mll#ll#ssssss#  .#dmm#mll#ll#ssssss#  .#dmm#mll#ll#ssssss#
    #tdmm#mml#ml#rsss##.  #tdmm#mml#ml#rsss##.  #tdmm#mml#ml#rsss##.  #tdmm#mml#ml#rsss##.
    .#ddm#dmm#mm#rrr#...  .#ddm#dmm#mm#rrr#...  .#ddm#dmm#mm#rrr#...  .#ddm#dmm#mm#rrr#...
    ..#dd#ddm#dm#Rr#....  ..#dd#ddm#dm#Rr#....  ..#dd#ddm#dm#Rr#....  ..#dd#ddm#dm#Rr#....
    ...##tt####tt##.....  ...##tt####tt##.....  ...##tt####tt##.....  ...##tt####tt##.....
    ....#ss#..#ss#......  ....#ss#..#ss#......  ...#ss#....#ss#.....  .....#ss##ss#.......
    ....####..####......  ....####..####......  ...###......###.....  .....###..###.......
  `)),
};

// --- Marcos do mapa ---------------------------------------------------------------------------------------
// Cada fase, no mapa da jornada, é um destes desenhos: 78x62 px, com o pé no meio da última linha. São pintados por código, com
// as ferramentas da seção 7, só na primeira vez que o mapa aparece. A luz vem do alto e da direita.

const LANDMARK_SIZE = Object.freeze({ width: 78, height: 62 });

// Montanha: a face virada para a luz é clara e a outra fica na sombra, com a quina torta no meio
const paintPeak = (brush, { x, foot, tall, left, right, bluff = 1 }, [light, middle, dark]) => {
  let bend = 0;
  for (let k = 0; k <= tall; k++) {
    const share = (k / tall) ** bluff, y = foot - tall + k;
    const from = Math.round(x - left * share - brush.random() * 1.4), to = Math.round(x + right * share + brush.random() * 1.4);
    bend = clamp(bend + brush.jitter(2.2), -left * share * 0.35, right * share * 0.35);
    for (let column = from; column <= to; column++) {
      const across = column - x - bend, isLit = across > 0, side = isLit ? to - x - bend : x + bend - from;
      const depth = (Math.abs(across) / Math.max(1, side)) * (isLit ? 1.5 : 1.3);
      brush.put(column, y, ramp(column, y, depth, [isLit ? light : dark, middle], 0.5));
    }
  }
};

// Cupinzeiro-torre da noite, com as luzinhas acesas
const paintGlowMound = (brush, x, foot, tall, half, tones, [glow, core]) => {
  paintPeak(brush, { x, foot, tall, left: half, right: half, bluff: 0.45 }, tones);
  for (let i = 0; i < tall * 0.7; i++) {
    const down = brush.random();
    brush.put(x + brush.jitter(half * 1.8 * down ** 0.45), foot - 1 - (1 - down) * (tall - 3), i % 3 ? glow : core);
  }
};

// Moita rasteira na frente do pé, para o desenho nascer do chão
const paintTufts = (brush, from, to, y, tones) => {
  for (let x = from; x < to; x += 2 + brush.randomInt(4)) {
    const tall = 2 + brush.randomInt(4);
    for (let k = 0; k < tall; k++) brush.put(x + (k > 2 ? 1 : 0), y - k, tones[Math.min(tones.length - 1, k >> 1)]);
  }
};

// Várias copas de uma vez: cada uma é [x, y, meia largura, meia altura]
const paintCrowns = (brush, crowns, tones, options) => (
  crowns.forEach(([x, y, across, down]) => paintFoliage(brush, x, y, across, down, tones, options))
);

// Nuvem de três bolas, clara do lado da luz
const paintCloud = (brush, x, y, size, [light, middle, dark]) => {
  for (const [dx, dy, across, down] of [[-0.8, 1, 0.9, 0.36], [0.8, 1, 1, 0.38], [0, 0, 1, 0.5]]) {
    const toneOf = (_, side, low) => (side - low > 0.35 ? light : low > 0.35 ? dark : middle);
    brush.oval(x + dx * size, y + dy, across * size, down * size, toneOf);
  }
};

// Labareda de casa pegando fogo: línguas altas no meio, com o miolo claro
const paintFlames = (brush, x, foot, half, tall) => {
  const { fireCore, fireLight, fire, fireDark } = COLOR;
  for (let i = -half; i <= half; i++) {
    const high = tall * (1 - (i / (half + 1)) ** 2) * (0.6 + 0.4 * Math.abs(Math.sin(i * 1.7 + x)));
    const heatAt = (up) => (up < 0.25 ? fireCore : up < 0.52 ? fireLight : up < 0.8 ? fire : fireDark);
    for (let k = 0; k < high; k++) brush.put(x + i, foot - k, heatAt(k / high));
  }
};

const LANDMARKS = {
  // Morrinho dourado com o ipê em flor e dois cupinzeiros
  campo: (brush) => {
    const { ipeLight, ipe, ipeDark, fieldLight, field, fieldDark, moundLight, mound, moundDark, logDark, log } = COLOR;
    brush.oval(39, 58, 36, 9, (_, across, down) => (down > 0.55 ? fieldDark : across - down > 0.35 ? fieldLight : field));
    for (const [x, tall, half] of [[13, 15, 6], [23, 9, 4]]) {
      paintPeak(brush, { x, foot: 57, tall, left: half, right: half, bluff: 0.5 }, [moundLight, mound, moundDark]);
    }
    brush.limb([[46, 57], [45, 44], [39, 33]], 5, 2, log, logDark);
    brush.limb([[45, 46], [51, 38], [58, 30]], 3, 1, log, logDark);
    paintCrowns(brush, [[33, 27, 13, 8], [58, 25, 12, 9], [45, 17, 17, 11]], [ipeLight, ipe, ipeDark], { shine: 0.15 });
    for (let i = 0; i < 34; i++) { // o tapete de flores no chão
      brush.put(45 + (brush.random() + brush.random() - 1) * 26, 55 + brush.random() * 6, i % 2 ? ipeLight : ipe);
    }
    paintTufts(brush, 4, 74, 61, [fieldDark, fieldLight]);
  },

  // Mata fechada, com a sumaúma passando de todas as outras, cipós e um tucano
  mata: (brush) => {
    const { treeLight, tree, treeDark, leafLight, leaf, leafDark, logLight, log, ink, white, fungus, bloom } = COLOR;
    paintCrowns(brush, [[16, 38, 11, 9], [28, 33, 11, 9], [51, 32, 11, 9], [63, 38, 11, 9]], [tree, treeDark, leafDark]);
    brush.limb([[38, 60], [39, 40], [40, 16]], 6, 3, logLight, log);
    brush.limb([[34, 60], [38, 50]], 3, 1, logLight, log);
    paintCrowns(brush, [[28, 15, 13, 5], [53, 14, 13, 5], [40, 9, 18, 7]], [treeLight, tree, treeDark], { shine: 0.1 });
    for (const [x, y, tall] of [[24, 19, 15], [31, 20, 9], [49, 20, 12], [58, 18, 17]]) {
      for (let k = 0; k < tall; k++) brush.put(x + Math.round(Math.sin(k * 0.5)), y + k, k % 4 ? leaf : leafLight);
    }
    const front = [
      [12, 49, 9, 7], [24, 47, 10, 8], [55, 47, 10, 8], [67, 49, 8, 7], [33, 53, 9, 6], [47, 54, 9, 6], [20, 56, 8, 4], [59, 56, 8, 4],
    ];
    paintCrowns(brush, front, [leafLight, leaf, leafDark]);
    for (const [x, y] of [[18, 46], [30, 51], [52, 49], [63, 45]]) { brush.put(x, y, bloom); brush.put(x + 1, y - 1, bloom); }
    ['kkoo', 'kwwo', 'kk..'].forEach((row, y) => [...row].forEach((dot, x) => { // o tucano
      if (dot !== '.') brush.put(52 + x, 24 + y, { k: ink, w: white, o: fungus }[dot]);
    }));
  },

  // Lagoa da cheia, com buritis, casa de palafita e vitórias-régias
  vereda: (brush) => {
    const { poolShine, poolLight, poolMid, poolDark, grass, grassDark, grassLight, leafLight, leaf, bloom, white } = COLOR;
    const { logLight, log, logDark, buritiLight, buritiLeaf, buritiDark, buritiTrunk, fieldLight, field, fieldDark, fireLight } = COLOR;
    brush.oval(39, 48, 38, 14, (_, across, down) => (down > 0.4 ? grassDark : across - down > 0.5 ? grassLight : grass));
    brush.oval(39, 48, 34, 11.5, (distance, _, down) => (
      distance > 0.88 ? poolShine : down < -0.35 ? poolLight : down < 0.35 ? poolMid : poolDark
    ));
    for (const [from, to, y] of [[15, 25, 42], [30, 44, 40], [50, 62, 44], [22, 30, 54], [44, 56, 56]]) brush.line(from, to, y, poolShine);
    for (const [x, foot, tall] of [[12, 43, 22], [24, 40, 26], [33, 39, 18]]) {
      paintPalm(brush, tall > 20 ? 'palmL' : 'palmM', x, foot, tall, [buritiLight, buritiLeaf, buritiDark, buritiTrunk]);
    }
    for (const x of [51, 57, 64]) brush.limb([[x, 38], [x, 48]], 2, 2, log, logDark);
    for (let y = 26; y < 37; y++) brush.line(51, 64, y, y > 34 ? logDark : y % 3 ? log : logLight);
    brush.oval(57.5, 32, 2, 3, fireLight);
    for (let k = 0; k < 9; k++) for (let x = 48 + k; x < 69 - k; x++) { // o telhado de palha
      brush.put(x, 27 - k, k === 8 || x > 62 - k ? fieldLight : (x + k) % 3 ? field : fieldDark);
    }
    for (const [x, y, half] of [[20, 50, 5], [33, 52, 6], [43, 48, 4], [52, 54, 5]]) {
      brush.oval(x, y, half, 1.8, (_, across, down) => (across > 0.1 && down < 0 && across < 0.5 ? 0 : down < 0 ? leafLight : leaf));
    }
    for (const [x, y] of [[33, 50], [52, 52]]) {
      brush.put(x, y, white);
      for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1]]) brush.put(x + dx, y + dy, bloom);
    }
  },

  // A montanha das duas trilhas: uma sobe até o pico, a outra some no túnel. Do lado, a agulha com um gavião pousado
  serra: (brush) => {
    const { rockLight, rock, rockDark, cloudLight, cloud, cloudDark, hillLight, hill, hillDark, soilLight, soilDark } = COLOR;
    const { ink, fireCore, fireLight, birdDark } = COLOR, stone = [rockLight, rock, rockDark];
    paintPeak(brush, { x: 14, foot: 59, tall: 27, left: 13, right: 20 }, stone);
    paintPeak(brush, { x: 64, foot: 59, tall: 26, left: 22, right: 13 }, stone);
    paintPeak(brush, { x: 53, foot: 36, tall: 30, left: 4, right: 6, bluff: 0.55 }, stone);
    paintPeak(brush, { x: 33, foot: 60, tall: 57, left: 29, right: 38, bluff: 0.82 }, stone);
    const climb = [[43, 60], [61, 55], [44, 48], [56, 42], [40, 35], [47, 29], [36, 21], [38, 13], [34, 6]];
    climb.slice(1).forEach(([x, y], i) => {
      const [fromX, fromY] = climb[i];
      brush.limb([[fromX, fromY + 1], [x, y + 1]], 1, 1, rockDark);
      brush.limb([[fromX, fromY], [x, y]], 1, 1, soilLight);
    });
    brush.oval(24, 58, 7, 9, (distance, across, down) => ( // o túnel
      down > 0.35 ? 0 : distance > 0.74 ? (across > 0 ? rockLight : rock) : ink
    ));
    brush.oval(25, 59, 3, 3.4, (_, across, down) => (down > 0.6 ? 0 : across > 0 ? fireCore : fireLight));
    brush.limb([[36, 61], [27, 60]], 2, 2, soilLight, soilDark);
    for (const [x, y, size] of [[11, 33, 6], [66, 29, 7], [25, 40, 5]]) paintCloud(brush, x, y, size, [cloudLight, cloud, cloudDark]);
    ['..kk', '.kko', 'kkk.', '.kk.'].forEach((row, y) => [...row].forEach((dot, x) => {
      if (dot !== '.') brush.put(51 + x, 2 + y, dot === 'o' ? fireLight : birdDark);
    }));
    brush.oval(39, 61, 37, 3.4, (_, across, down) => (
      down > 0 ? 0 : ramp(39 + across * 37, 61 + down * 3, 1.4 - across * 1.6, [hillLight, hill, hillDark], 0.8)
    ));
    brush.line(38, 46, 60, soilLight);
  },

  // Boca da gruta, com cristais acesos lá dentro
  gruta: (brush) => {
    const { rockLight, rock, rockDark, extra13, extra14, extra15, extra16, white, ink, fungus, ember, bloom } = COLOR;
    const { treeLight, tree, treeDark } = COLOR;
    paintPeak(brush, { x: 18, foot: 61, tall: 38, left: 17, right: 24, bluff: 0.5 }, [rock, extra16, rockDark]);
    paintPeak(brush, { x: 60, foot: 61, tall: 36, left: 24, right: 17, bluff: 0.5 }, [rockLight, rock, extra16]);
    paintPeak(brush, { x: 41, foot: 61, tall: 54, left: 32, right: 31, bluff: 0.6 }, [rockLight, rock, extra16]);
    for (let x = 17; x <= 61; x++) { // um arco torto, com a borda clara do lado da luz e estalactites
      const across = (x - 39) / 22.5, rough = Math.sin(x * 0.9) * 1.6 + Math.sin(x * 0.37) * 2.2;
      const arch = 61 - 36 * Math.sqrt(Math.max(0, 1 - across * across)) - rough;
      const fang = x % 7 === 3 ? 6 : x % 7 === 2 || x % 7 === 4 ? 3 : 0;
      for (let y = Math.round(arch); y < 62; y++) {
        const deep = ramp(x, y, (y - 44) / 9 - Math.abs(across) * 1.4, [ink, rockDark, extra14], 0.7);
        brush.put(x, y, y - arch < 2 ? (x > 34 ? rockLight : rockDark) : y - arch < 3 + fang ? extra16 : deep);
      }
    }
    const crystal = ([x, lean, tall, half, [light, dark]]) => { // prisma inclinado, de ponta facetada
      for (let k = 0; k <= tall; k++) {
        const wide = Math.min(half, (tall - k) * 0.8), middle = x + (lean * k) / tall;
        for (let i = -Math.round(wide); i <= wide; i++) brush.put(middle + i, 61 - k, i >= wide - 0.6 ? white : i > -0.2 ? light : dark);
      }
    };
    const pink = [extra15, bloom], amber = [ember, fungus], cyan = [extra13, extra14];
    [
      [34, -11, 17, 2, pink], [45, 11, 19, 2, pink], [30, -7, 9, 2, amber], [50, 7, 10, 2, amber],
      [36, -4, 23, 3, cyan], [43, 4, 27, 3, cyan], [40, 0, 14, 2, pink],
    ].forEach(crystal);
    paintCrowns(brush, [[9, 40, 7, 4], [24, 22, 7, 4], [56, 17, 7, 4], [69, 38, 7, 4]], [treeLight, tree, treeDark]);
  },

  // Cânion de pedra rosada, aberto pela queda d'água
  canion: (brush) => {
    const { extra1, extra2, extra3, soilDeep, waterfall, poolShine, poolLight, poolMid, poolDark, white } = COLOR;
    const { leafLight, leaf, leafDark } = COLOR;
    const beds = [ // as camadas da pedra, de cima para baixo
      extra1, extra2, extra2, extra2, extra3, extra1, extra2, extra2, extra3,
      soilDeep, extra1, extra1, extra2, extra2, extra2, extra2, extra3,
    ];
    const mesa = (seed, steps) => steps.forEach(([from, to, top]) => { // degraus de pedra em camadas, cada um com a quina clara
      for (let x = from; x <= to; x++) {
        const edge = top + Math.round(Math.sin(x * 0.41 + seed) * 0.9 + Math.sin(x * 0.13 + seed));
        for (let y = edge; y < 60; y++) {
          const bed = beds[(y + Math.round(Math.sin(x * 0.07 + seed) * 2) + 4) % beds.length];
          const isCrack = (x * 7 + seed) % 19 === 0 && (y + x) % 13 > 3;
          brush.put(x, y, y - edge < 2 ? extra1 : isCrack || x - from < 3 ? (bed === extra1 ? extra2 : extra3) : bed);
        }
      }
    });
    mesa(1, [[1, 9, 38], [7, 17, 25], [15, 34, 12]]);
    mesa(4, [[45, 63, 7], [61, 71, 22], [69, 77, 37]]);
    for (let y = 15; y < 52; y++) for (let x = 33; x < 47; x++) {
      brush.put(x, y, x < 35 || x > 44 ? soilDeep : (x * 5 + (y >> 2)) % 7 < 3 ? waterfall : (x + y) % 5 ? poolShine : poolLight);
    }
    brush.line(33, 46, 14, extra1); brush.line(35, 44, 15, waterfall);
    brush.oval(39, 54, 29, 7, (distance, _, down) => (
      distance > 0.86 ? extra1 : down < -0.2 ? poolLight : down < 0.45 ? poolMid : poolDark
    ));
    for (let i = 0; i < 46; i++) brush.disc(39 + brush.jitter(20), 51 + brush.jitter(5), brush.random() * 1.6, i % 3 ? white : poolShine);
    const bushes = [[21, 11], [29, 13], [54, 6], [66, 21], [11, 24], [73, 36], [5, 38]].map(([x, y]) => [x, y, 5, 3]);
    paintCrowns(brush, bushes, [leafLight, leaf, leafDark]);
  },

  // Dunas de crista viva, a pedra furada e o fervedouro azul
  dunas: (brush) => {
    const { extra1, extra2, extra3, extra4, extra5, extra6, poolShine, poolLight, poolMid, poolDark, white } = COLOR;
    const { buritiLight, buritiLeaf, buritiDark, buritiTrunk } = COLOR;
    const dune = (x, foot, tall, left, right, bend) => { // a crista desce em S: de um lado a luz, com as ondas do vento, do outro a sombra
      for (let i = -left; i <= right; i++) {
        const top = foot - tall * Math.cos((i / (i < 0 ? left : right)) * Math.PI * 0.5) ** (i < 0 ? 1.7 : 1.25);
        for (let y = Math.round(top); y <= foot; y++) {
          const down = (y - foot + tall) / tall, crest = bend * Math.sin(down * 3.6) - down * left * 0.28;
          const wind = Math.sin(y * 1.05 + i * 0.16 + Math.sin(i * 0.11) * 2), isEdge = i - crest < 1.6 || y - top < 1;
          const lit = isEdge || wind > 0.62 ? extra4 : wind < -0.8 && down > 0.4 ? extra6 : extra5;
          brush.put(x + i, y, i < crest ? ramp(x + i, y, (crest - i) / 16, [extra6, extra6, extra5], 0.6) : lit);
        }
      }
    };
    dune(20, 46, 27, 19, 25, 4); dune(52, 49, 41, 32, 26, 6);
    for (let y = 25; y < 50; y++) for (let x = 0; x < 21; x++) { // a pedra furada
      const across = (x - 10) / 10.5, down = (y - 50) / 25, hollow = ((x - 11) / 5.4) ** 2 + ((y - 50) / 15) ** 2;
      if (across * across + down * down >= 1 || hollow <= 1) continue;
      brush.put(x + 1, y, across - down > 1.15 ? extra1 : across < -0.4 || hollow < 1.35 ? extra3 : extra2);
    }
    dune(15, 60, 13, 14, 26, 3); dune(66, 60, 15, 24, 12, -3);
    brush.oval(39, 55, 17, 5.5, (distance, _, down) => (
      distance > 0.8 ? poolShine : down < -0.3 ? poolLight : down < 0.4 ? poolMid : poolDark
    ));
    for (const [x, y] of [[36, 54], [38, 53], [40, 54], [42, 53], [39, 55], [39, 51], [41, 51]]) brush.put(x, y, white);
    paintPalm(brush, 'palmM', 60, 53, 17, [buritiLight, buritiLeaf, buritiDark, buritiTrunk]);
    brush.oval(39, 61, 30, 1.5, extra5);
  },

  // Cratera na noite do campo, com o meteoro de veios de ouro e os cupinzeiros acesos
  meteoro: (brush) => {
    const { extra7, extra8, extra9, extra10, extra11, extra12, ink, fireCore, fireLight, fire, ember, glow, glowCore } = COLOR;
    const { soilLight, soil, soilDark, soilDeep } = COLOR, night = [extra7, extra8, extra9], lights = [glow, glowCore];
    for (let k = 0; k < 32; k++) { // o risco que ele deixou no céu
      if (k % 6 < 4 || k > 20) brush.disc(76 - k * 0.95, 1 + k * 0.9, k / 20, k > 24 ? fireCore : k > 12 ? fireLight : ember);
    }
    for (const [x, foot, tall, half] of [[17, 40, 14, 3], [63, 41, 17, 4]]) paintGlowMound(brush, x, foot, tall, half, night, lights);
    brush.oval(39, 48, 36, 13, (distance, across, down) => { // a borda levantada e o buraco, com brasa no fundo
      if (distance > 0.74) return down < -0.62 || across - down > 0.5 ? soilLight : across > -0.6 ? soil : soilDark;
      const heat = 1.6 - Math.hypot(across * 1.5, down) * 1.6;
      return down < -0.3 ? soilDark : ramp(39 + across * 36, 48 + down * 13, heat, [ink, soilDeep, fire], 0.8);
    });
    brush.oval(38, 40, 14.5, 14, (distance, across, down) => {
      const facing = across - down + Math.sin(across * 7) * 0.12;
      return facing > 0.95 ? extra10 : facing > 0.1 ? extra11 : distance > 0.8 && across < 0 ? ink : extra12;
    });
    const veins = [
      [[27, 34], [33, 38], [31, 45], [37, 52]], [[33, 38], [41, 36], [45, 28]],
      [[41, 36], [44, 44], [50, 46]], [[36, 27], [38, 32], [41, 36]],
    ];
    veins.forEach((path, i) => brush.limb(path, 2, 1, i === 1 ? fireCore : fireLight, ember));
    brush.oval(39, 57, 33, 5, (_, across, down) => (
      down < 0 ? 0 : ramp(39 + across * 33, 57 + down * 5, 0.7 - across, down < 0.35 ? [soilLight, soil] : [extra7, extra8], 0.8)
    ));
    for (const [x, foot, tall, half] of [[8, 55, 23, 5], [71, 58, 15, 4], [20, 60, 9, 3]]) {
      paintGlowMound(brush, x, foot, tall, half, night, lights);
    }
  },

  // A fazenda pegando fogo: casa, cerca e caixa-d'água
  queimada: (brush) => {
    const { smoke, smokeDark, charLight, char, charDark, moundLight, mound, hatRedDark, buritiFruit, logLight, log, logDark, ink } = COLOR;
    const { fireCore, fireLight, rockLight, rock, rockDark, fieldDark } = COLOR;
    paintCrowns(brush, [[30, 12, 12, 8], [42, 7, 14, 7], [54, 14, 10, 7], [24, 21, 8, 6]], [smoke, smokeDark, charDark]);
    paintFlames(brush, 34, 32, 13, 20); paintFlames(brush, 49, 30, 8, 17);
    for (let y = 38; y < 59; y++) for (let x = 22; x < 56; x++) {
      brush.put(x, y, y > 56 ? charDark : x > 47 ? moundLight : (x + y) % 11 === 0 ? charLight : mound);
    }
    for (const [x, tall] of [[27, 7], [44, 7], [36, 15]]) { // janelas e porta, com o fogo lá dentro
      for (let j = 0; j < tall; j++) for (let i = 0; i < 6; i++) {
        brush.put(x + i, 43 + j, i === 0 || j === 0 ? logDark : j > tall - 4 ? fireCore : fireLight);
      }
    }
    for (let k = 0; k < 13; k++) for (let x = 18 + k; x < 60 - k; x++) { // o telhado, com um buraco no meio
      if (x > 28 + k * 0.4 && x < 40 - k * 0.3 && k > 3) continue;
      brush.put(x, 38 - k, k > 0 && (x + (k >> 1) * 2) % 4 ? buritiFruit : hatRedDark);
    }
    paintFlames(brush, 34, 35, 5, 12);
    for (const x of [64, 73]) brush.limb([[x, 59], [x, 34]], 2, 2, log, logDark);
    brush.limb([[64, 48], [73, 40]], 1, 1, logDark); brush.limb([[73, 48], [64, 40]], 1, 1, logDark);
    for (let y = 22; y < 35; y++) for (let x = 61; x < 77; x++) {
      brush.put(x, y, y === 22 || x > 73 ? rockLight : y > 32 || x < 63 ? rockDark : rock);
    }
    for (let x = 1; x < 22; x += 5) brush.limb([[x, 61], [x, 51]], 2, 2, logLight, log);
    brush.limb([[0, 53], [22, 54]], 1, 1, log); brush.limb([[0, 57], [22, 58]], 1, 1, log);
    paintFlames(brush, 10, 60, 4, 9); paintFlames(brush, 60, 60, 4, 10);
    paintTufts(brush, 2, 76, 61, [ink, char, fieldDark]);
  },

  // O vulcão acordado, com três línguas de lava
  vulcao: (brush) => {
    const { extra10, extra11, extra12, fireCore, fireLight, fire, fireDark, smokeGlow, ink } = COLOR, basalt = [extra10, extra11, extra12];
    paintPeak(brush, { x: 14, foot: 60, tall: 20, left: 14, right: 18 }, basalt);
    paintPeak(brush, { x: 66, foot: 60, tall: 24, left: 20, right: 12 }, basalt);
    for (let k = 0; k <= 50; k++) {
      const share = (k / 50) ** 1.35, y = 11 + k;
      const from = 29 - share * 26 - brush.random() * 1.5, to = 49 + share * 26 + brush.random() * 1.5;
      for (let x = Math.round(from); x <= to; x++) {
        brush.put(x, y, ramp(x, y, (1 - (x - from) / (to - from)) * 2.6 + Math.sin(x * 0.7 + k * 0.2) * 0.22, basalt, 0.4));
      }
    }
    brush.oval(39, 11, 10, 3.5, (distance, _, down) => (distance > 0.8 ? extra10 : down < 0 ? fireDark : fireLight));
    const flows = [
      [[42, 12], [45, 22], [43, 32], [49, 43], [52, 60]], [[43, 32], [37, 42], [38, 60]],
      [[35, 12], [33, 24], [27, 36], [26, 47], [18, 60]],
    ];
    for (const path of flows) {
      brush.limb(path, 3, 3, fire, fireDark);
      brush.limb(path, 1, 1, fireLight);
    }
    brush.limb([[42, 12], [45, 20]], 1, 1, fireCore);
    paintTufts(brush, 3, 76, 61, [ink, smokeGlow]);
  },

  // O vale verde, com a lagoa, a cachoeira, a árvore grande, a nuvem de chuva e o arco-íris
  refugio: (brush) => {
    const { leafLight, leaf, leafDark, treeLight, tree, treeDark, grassLight, grass, grassDark, poolShine, poolLight, poolMid } = COLOR;
    const { cloudLight, cloud, cloudDark, bloom, fungus, bloomCore, extra14, logLight, log, white, rock, rockDark } = COLOR;
    const green = [leafLight, leaf, leafDark];
    [bloom, fungus, bloomCore, leafLight, extra14].forEach((color, i) => { // o arco-íris
      for (let a = 0; a < 240; a++) {
        const turn = (a / 240) * Math.PI;
        brush.put(39 + Math.cos(turn) * (37 - i), 50 - Math.sin(turn) * (37 - i), color);
      }
    });
    const hill = (x, tall, left, right) => {
      for (let i = -left; i <= right; i++) {
        const high = tall * Math.cos((i / (i < 0 ? left : right)) * Math.PI * 0.5) ** 0.8;
        for (let k = 0; k < high; k++) {
          brush.put(x + i, 59 - k, high - k < 2 ? grassLight : ramp(x + i, 59 - k, (high - k) / 11 - i * 0.03, green, 0.6));
        }
      }
    };
    hill(19, 32, 18, 21); hill(61, 33, 27, 16);
    for (let y = 35; y < 56; y++) for (let x = 23; x < 37; x++) { // a queda sai de uma fenda entre os morros
      const wide = 2.6 + (y - 35) * 0.13, side = x - 29.5;
      if (Math.abs(side) > wide + 2 || (y < 37 && Math.abs(side) > wide - 1)) continue;
      brush.put(x, y, side < -wide ? rockDark : side > wide ? rock : (x * 3 + (y >> 1)) % 4 ? white : poolShine);
    }
    paintCrowns(brush, [[25, 36, 5, 3], [34, 37, 4, 3]], green);
    brush.limb([[58, 42], [58, 25]], 4, 3, logLight, log);
    paintCrowns(brush, [[50, 23, 9, 6], [66, 23, 9, 7], [58, 16, 12, 7]], [treeLight, tree, treeDark], { shine: 0.1 });
    brush.oval(37, 55, 23, 5.5, (distance, _, down) => (
      distance > 0.86 ? grassLight : down < -0.2 ? poolShine : down < 0.4 ? poolLight : poolMid
    ));
    for (let i = 0; i < 9; i++) brush.put(30 + brush.jitter(9), 52 + brush.jitter(3), white);
    for (const [x, y, across, down] of [[9, 11, 9, 4], [33, 11, 10, 4], [21, 10, 15, 6], [16, 6, 9, 5], [27, 6, 8, 5]]) {
      brush.oval(x, y, across, down, (_, side, low) => (side - low > 0.45 ? cloudLight : low > 0.3 ? cloudDark : cloud));
    }
    paintTufts(brush, 3, 76, 61, [grassDark, grass, grassLight]);
    for (const [x, y] of [[9, 57], [15, 60], [66, 59], [71, 57], [61, 60]]) { brush.put(x, y, bloom); brush.put(x + 1, y, white); }
  },
};
const LANDMARK_IDS = Object.keys(LANDMARKS);

// O que se mexe em cada marco: pontos que nascem numa área ("at": x, y, largura, altura), andam ("go": px por segundo) e somem
// depois de "life" segundos. "puff" engorda com a idade, como fumaça
const LANDMARK_LIFE = {
  campo: [{ at: [30, 18, 32, 16], go: [-5, 9], life: 3.2, count: 5, colors: ['ipeLight', 'ipe'] }],
  mata: [{ at: [14, 24, 46, 24], go: [5, -2], life: 2.6, count: 3, colors: ['bloom', 'white'] }],
  vereda: [{ at: [12, 41, 52, 14], go: [0, 0], life: 1.1, count: 5, colors: ['white', 'poolShine'] }],
  serra: [{ at: [30, 4, 10, 2], go: [9, -1], life: 2.4, count: 3, colors: ['cloudLight', 'cloud'] }],
  gruta: [{ at: [26, 36, 28, 22], go: [0, -3], life: 1, count: 6, colors: ['white', 'extra13'] }],
  canion: [
    { at: [36, 16, 8, 4], go: [0, 34], life: 1, count: 12, colors: ['white', 'waterfall'] },
    { at: [30, 50, 20, 3], go: [0, -5], life: 0.7, count: 6, colors: ['white', 'poolShine'] },
  ],
  dunas: [
    { at: [50, 9, 6, 3], go: [16, 5], life: 1.4, count: 6, colors: ['extra4'] },
    { at: [34, 53, 10, 3], go: [0, -3], life: 0.8, count: 5, colors: ['white', 'poolShine'] },
  ],
  meteoro: [
    { at: [4, 34, 70, 22], go: [0, -3], life: 1.7, count: 7, colors: ['glow', 'glowCore'] },
    { at: [30, 28, 20, 10], go: [1, -9], life: 1.3, count: 4, colors: ['ember', 'fireLight'] },
  ],
  queimada: [
    { at: [26, 6, 30, 6], go: [7, -6], life: 2, count: 5, colors: ['smokeDark', 'smoke'], puff: 2.4 },
    { at: [22, 14, 32, 20], go: [2, -16], life: 1, count: 9, colors: ['fireLight', 'ember'] },
  ],
  vulcao: [
    { at: [34, 6, 10, 2], go: [6, -5], life: 2.6, count: 6, colors: ['smoke', 'smokeDark'], puff: 3 },
    { at: [35, 8, 8, 2], go: [0, -14], life: 0.8, count: 5, colors: ['fireCore', 'fireLight'] },
  ],
  refugio: [{ at: [4, 15, 38, 4], go: [-5, 44], life: 0.75, count: 16, colors: ['cloudLight', 'poolShine'] }],
};

// --- Enfeites miúdos do mapa ---------------------------------------------------------------------------------
// O que cresce em cada região. Cada enfeite recebe (pincel, x, pé); "spread" é a distância entre um e outro

const inked = (names) => names.map((name) => COLOR[name]);
const tuftProp = (light, dark) => (brush, x, y) => {
  for (const [i, tall] of [[-2, 2], [-1, 4], [0, 3], [1, 5], [2, 2]]) for (let k = 0; k < tall; k++) {
    brush.put(x + i, y - k, COLOR[k > 1 ? light : dark]);
  }
};
const crownProp = (names, size = 5, hasTrunk = false) => (brush, x, y) => {
  if (hasTrunk) brush.limb([[x, y], [x, y - size]], 2, 1, COLOR.log, COLOR.logDark);
  paintFoliage(brush, x, y - size * (hasTrunk ? 1.5 : 0.7), size, size * 0.8, inked(names));
};
const palmProp = (size, tall) => (brush, x, y) => (
  paintPalm(brush, size, x, y, tall + brush.randomInt(4), inked(['buritiLight', 'buritiLeaf', 'buritiDark', 'buritiTrunk']))
);
const peakProp = (names, half, tall) => (brush, x, y) => (
  paintPeak(brush, { x, foot: y, tall: tall + brush.randomInt(5), left: half, right: half + 1, bluff: 0.8 }, inked(names))
);
const stoneProp = (names) => (brush, x, y) => paintLump(brush, x, y - 2, 2 + brush.randomInt(3), 1.6 + brush.random(), inked(names));
const dotsProp = (names, count = 5) => (brush, x, y) => {
  for (let i = 0; i < count; i++) brush.put(x + brush.jitter(12), y + brush.jitter(7), COLOR[names[i % names.length]]);
};
const duneProp = (brush, x, y) => {
  const half = 7 + brush.randomInt(5);
  for (let i = -half; i <= half; i++) for (let k = 0, tall = half * 0.62 * Math.cos((i / half) * 1.57); k < tall; k++) {
    brush.put(x + i, y - k, i < (tall - k) * 0.7 - 2 ? COLOR.extra6 : k > tall - 1.6 ? COLOR.extra4 : COLOR.extra5);
  }
};
const crystalProp = (brush, x, y) => {
  const [light, dark] = inked(brush.chance(0.5) ? ['extra13', 'extra14'] : ['extra15', 'bloom']);
  for (const [i, tall] of [[-1, 4], [0, 6], [1, 5], [2, 2]]) for (let k = 0; k < tall; k++) {
    brush.put(x + i + (k > 3 ? 1 : 0), y - k, i > 0 ? light : dark);
  }
};
const snagProp = (brush, x, y) => { // árvore queimada
  brush.limb([[x, y], [x, y - 9]], 2, 1, COLOR.charLight, COLOR.charDark);
  for (const [dx, from, to] of [[4, 5, 9], [-3, 4, 7]]) brush.limb([[x, y - from], [x + dx, y - to]], 1, 1, COLOR.charDark);
};
const glowProp = (brush, x, y) => {
  const tall = 7 + brush.randomInt(5), half = 2 + brush.randomInt(2);
  paintGlowMound(brush, x, y, tall, half, inked(NIGHT_TONES), inked(['glow', 'glowCore']));
};
const ventProp = (brush, x, y) => { // boca de lava pequena
  paintPeak(brush, { x, foot: y, tall: 7, left: 6, right: 6 }, inked(['extra10', 'extra11', 'extra12']));
  brush.line(x - 1, x + 1, y - 7, COLOR.fireLight);
  brush.limb([[x + 1, y - 6], [x + 2, y - 2], [x + 4, y]], 1, 1, COLOR.fire);
};

const GREY_STONE = ['rockLight', 'rock', 'rockDark'], PINK_STONE = ['extra1', 'extra2', 'extra3'];
const BASALT = ['extra10', 'extra11', 'extra12'], NIGHT_TONES = ['extra7', 'extra8', 'extra9'];
const TREE_TONES = ['treeLight', 'tree', 'treeDark'], LEAF_TONES = ['leafLight', 'leaf', 'leafDark'];
const MAP_FLORA = {
  campo: {
    spread: 15,
    kinds: [
      tuftProp('fieldLight', 'fieldDark'), tuftProp('fieldLight', 'fieldDark'), crownProp(['ipeLight', 'ipe', 'ipeDark'], 4, true),
      stoneProp(['moundLight', 'mound', 'moundDark']), crownProp(['grassLight', 'grass', 'grassDark'], 3),
    ],
  },
  mata: { spread: 9, kinds: [crownProp(TREE_TONES, 6), crownProp(LEAF_TONES), crownProp(['tree', 'treeDark', 'leafDark'], 6)] },
  vereda: {
    spread: 14,
    kinds: [palmProp('palmS', 9), palmProp('palmXS', 6), tuftProp('taboaLight', 'taboaDark'), crownProp(LEAF_TONES, 3)],
  },
  serra: { spread: 17, kinds: [peakProp(GREY_STONE, 8, 12), stoneProp(GREY_STONE), crownProp(TREE_TONES, 3), peakProp(GREY_STONE, 6, 8)] },
  gruta: {
    spread: 14,
    kinds: [stoneProp(GREY_STONE), peakProp(['rock', 'extra16', 'rockDark'], 5, 8), crystalProp, crownProp(TREE_TONES, 3)],
  },
  canion: { spread: 15, kinds: [peakProp(PINK_STONE, 4, 9), stoneProp(PINK_STONE), crownProp(LEAF_TONES, 3), peakProp(PINK_STONE, 6, 7)] },
  dunas: { spread: 17, kinds: [duneProp, duneProp, tuftProp('ipeLight', 'ipeDark'), palmProp('palmXS', 5)] },
  meteoro: { spread: 14, kinds: [glowProp, tuftProp('extra7', 'extra9'), crownProp(NIGHT_TONES, 4), dotsProp(['glow'], 3)] },
  queimada: { spread: 13, kinds: [snagProp, dotsProp(['ember', 'fire'], 4), stoneProp(['charLight', 'char', 'charDark']), snagProp] },
  vulcao: { spread: 14, kinds: [peakProp(BASALT, 5, 9), ventProp, stoneProp(BASALT), dotsProp(['ember', 'fire'], 4)] },
  refugio: {
    spread: 12,
    kinds: [crownProp(LEAF_TONES), dotsProp(['bloom', 'white'], 6), crownProp(TREE_TONES, 4, true), tuftProp('grassLight', 'leaf')],
  },
};

// --- O chão do mapa ------------------------------------------------------------------------------------------
// Tons de cada região, da luz à sombra, e as manchas de outro chão no meio dela: "spots" acima de "share" (0 a 1). "wet" faz
// das manchas água, "bands" põe camadas de pedra e "ripples", as ondas do vento na areia

const LANDS = deepFreeze({
  campo: { tones: ['fieldLight', 'field', 'fieldDark'], spots: ['grassLight', 'grass', 'grassDark'], share: 0.66 },
  mata: { tones: ['tree', 'treeDark', 'leafDark'], spots: TREE_TONES, share: 0.6 },
  vereda: { tones: ['grassLight', 'grass', 'grassDark'], spots: ['poolLight', 'poolMid', 'poolDark'], share: 0.52, wet: true },
  serra: { tones: ['hillLight', 'hill', 'hillDark'], spots: GREY_STONE, share: 0.55 },
  gruta: { tones: ['rock', 'extra16', 'rockDark'], spots: ['hill', 'hillDark', 'treeDark'], share: 0.62 },
  canion: { tones: ['extra1', 'extra2', 'extra2'], spots: ['extra2', 'extra2', 'extra3'], share: 0.6, bands: true },
  dunas: { tones: ['extra4', 'extra5', 'extra5'], spots: ['extra5', 'extra5', 'extra6'], share: 0.62, ripples: true },
  meteoro: { tones: NIGHT_TONES, spots: ['extra8', 'extra9', 'extra9'], share: 0.55 },
  queimada: { tones: ['charLight', 'char', 'charDark'], spots: ['soilDark', 'soilDeep', 'char'], share: 0.6 },
  vulcao: { tones: BASALT, spots: ['extra11', 'extra12', 'extra12'], share: 0.5 },
  refugio: { tones: ['leafLight', 'grassLight', 'leaf'], spots: ['grassLight', 'leaf', 'leafDark'], share: 0.64 },
});
