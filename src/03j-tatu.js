// --- Tatu ---------------------------------------------------------------------------------------------
// Cada parte do corpo é uma matriz; as poses, no fim, só dizem quais partes entram e em que coluna e linha. Mudou a cabeça
// ou o casco, mudou em todos os quadros. Nas pernas, "l" é o meio-tom entre a pele clara (s) e a sombra (t).
//   dressedHero({ hat, neck })  todos os quadros com essa roupa: { idle1, run1, roll1... }, de 40x48 em pé e 40x34 enrolado
//   standingHero({ hat, neck }) só os quadros em pé, que bastam às miniaturas: todos demoram bem mais
//   peekOut({ neck })           o tatu espiando da toca, parado (peek1) e piscando (peek2)

// Fechado numa função porque são dezenas de partes que só a montagem usa
const { dressedHero, standingHero, peekOut } = (() => {
  // --- Casco, cauda e barriga ---
  const SHELL = [ // círculo de 24 px com a aba cortada; 4 sulcos separam escudo, 3 cintas e escudo
    '........########........',
    '......##l#llllll##......',
    '....##lll#llllllll##....',
    '...#m#mlll#lmlllllll#...',
    '..#mm#mmll#llllllllll#..',
    '..#mml#mmml#llmllllll#..',
    '.##mml#mmmml#lllllllll#.',
    '.##mmml#mmmml#llmlllll#.',
    '#mm#mmmm#mmmmm#mlllllll#',
    '#mm#mmmmm#mmmmm##mmllll#',
    '#dmm#mmmmm#mmmmmm##mmml#',
    '##dmm#dmmmm#mmmmmmm##m#.',
    '##dddm#ddmmm##mmmmmmm##.',
    '#d#dddm#dddmmm##mmmmm#..',
    '#dd#dddd#ddddmmm##mmm#..',
    '#dmd#dddd##ddddmmm###...',
    '.#ddd#ddddd##dddmmm#....',
    '.#ddmd#dddddd##ddd#.....',
    '..#dddd##dddddd###......',
    '..#dddmdd##ddddd#.......',
    '...#ddddddd##dd#........',
    '....#dddmdddd##.........',
    '.....##dddd##...........',
    '.......####.............',
  ];
  const TAIL = [
    '.....###..',
    '....#mm#..',
    '...#ldmm#.',
    '..#mmdmd#.',
    '.#ldmmdd#.',
    '#mmddd##..',
    '#md###....',
    '###.......',
  ];
  const BELLY = [
    '...............ttss#.',
    '..............tttsss#',
    '.............ttttsss#',
    '............tttttsss#',
    '...........ttttttsss#',
    '..........tttttttsss#',
    '.........tttttttsss#.',
    '........ttttttttsss#.',
    '.......ttttttttsss#..',
    '......tttttttttsss#..',
    '.....tttttttttsss#...',
    '....tttttttttttt#....',
    '...ttttttttttt##.....',
    '.....ttttttt##.......',
    '.....#######.........',
  ];

  // --- Cabeça, orelhas, olhos e braço ---
  const HEAD = [
    '.###................',
    '#sss###.............',
    '#stss#t###..........',
    '#stts#tt#l###.......',
    '.#sts#t#dlldl###....',
    '.#stts##mdlldlll##..',
    '..###s#mmmdmlldlll#.',
    '....##dmmmdmmmdmm##.',
    '...#sssd##mmdmmmds##',
    '...#sss##w#dddddss##',
    '...#sss##w#ssssssst#',
    '...#tss####sssst###.',
    '...#tsss##ssst##....',
    '....#ttsssst#.......',
    '.....#######........',
  ];
  const EARS_LOW = [ // na passagem as orelhas atrasam 1 px em relação ao corpo
    '_________',
    '_##_##___',
    '#ss##tt#.',
    '#sts##tt.',
    '.#sts#t..',
  ];
  const MOUTH_OPEN = [ // sorriso de quem corre
    'sd#####_',
    'RRRs#___',
    'sss#____',
    '###_____',
  ];
  const EYE_SHUT = [
    'dddm',
    'ssdd',
    'ssss',
    '#ss#',
    's##s',
  ];
  const EYE_SHOCK = [
    '.####.',
    '#wwww#',
    '#ww#w#',
    '#wwww#',
    '.####.',
  ];
  const EYE_TUCK = [ // desenhado deitado: gira junto com a cabeça no quadro tuck
    'd##d',
    '#w##',
    '####',
    's##s',
    'ssss',
  ];
  const ARM = [
    '.######...',
    '#ssssss##.',
    '#tssssssw#',
    '.##tssw#w#',
    '...##w##w#',
    '.....##.#.',
  ];
  const ARM_UP = [
    '......#.#.',
    '.....#w#w#',
    '....##w#w#',
    '...#sssww#',
    '.##sssss#.',
    '#ssssss#..',
    '#tsss##...',
    '.####.....',
  ];

  // --- Pernas, desenhadas como a do lado de cá: a do lado de lá é a mesma, um tom abaixo ---
  const LEG_STAND = [ // parado
    '.........tsst.....',
    '........tlssst....',
    '.......tlssssst...',
    '......tlsssssst...',
    '.....tlssssssst...',
    '....tlsssssssst...',
    '..#ttlssssssss#...',
    '..#tlsssssssss#...',
    '..#ttlssssssss#...',
    '...#tlsssssss#....',
    '...#ttlsssss#.....',
    '....#tlssss#......',
    '....#tlsss#.......',
    '....#tlssss##.....',
    '....#tlsssssss#...',
    '....#tsss#w#w#w#..',
    '....############..',
  ];
  const LEG_FRONT = [ // corrida: à frente, em contato
    '..........tss#..........',
    '.........tssss#.........',
    '........tlsssss#........',
    '.......tlssssss#........',
    '......tlssssssss#.......',
    '.....tlsssssssss#.......',
    '....tlssssssssss#.......',
    '..#ttlsssssssss#........',
    '...##ttlsssssss#........',
    '.....###tlsssss#........',
    '........##tsssss#.......',
    '..........#tssss##......',
    '..........#tssssss##....',
    '...........#tsssssss#...',
    '............##tssssss#..',
    '..............###w#w#w#.',
    '................#######.',
  ];
  const LEG_SUPPORT = [ // corrida: apoio na passagem
    '.........tsst.......',
    '........tlssst......',
    '.......tlssssst.....',
    '......tlsssssst.....',
    '.....tlssssssst.....',
    '....tlssssssss#.....',
    '..#ttlssssssss#.....',
    '..#tlssssssss#......',
    '...#tlssssss#.......',
    '...#tlsssss#........',
    '....#tssss#.........',
    '....#tsss#..........',
    '....#tsss##.........',
    '....#tsssss####.....',
    '....#tlsssssss###...',
    '.....#tssss#w#w#w#..',
    '.....#############..',
  ];
  const LEG_BACK = [ // corrida: esticada para trás
    '....................tsst',
    '..................tlssst',
    '................tlssssst',
    '.............ttlssssssst',
    '........##tttlssssssssst',
    '......##tlssssssssssss#.',
    '....##tsssssssssssss##..',
    '...#tsssssssssss####....',
    '..#tssssssss####........',
    '.#tsssss####............',
    '#sssss##................',
    '#w#w#w#.................',
    '.#.#.#..................',
  ];
  const LEG_SWING = [ // corrida: dobrada, joelho à frente
    '...............ssssss##...',
    '.............ssssssssss#..',
    '...........sssssssssssss#.',
    '.........tlsssssssssssss#.',
    '..###...ttlsssssssssssss#.',
    '.#sss###ddddtlsssssssss#..',
    '#sssssssssssdddsssssss#...',
    '#sssssssssssssssssss##....',
    '#sstttttlssssssss###......',
    '#w#w#w##tttttl###.........',
    '.#.#.#..######............',
  ];
  const LEG_TUCK = [ // salto: recolhida
    '...........ssss##...',
    '..........sssssss#..',
    '........tssssssss#..',
    '......tlsssssssss#..',
    '.....tlsssssssss#...',
    '...tttlsssssss##....',
    '...ttttttlsss#......',
    '..#tlsssst###.......',
    '.#tssss##...........',
    '.#tsss#.............',
    '#tsss#..............',
    '#ssss#..............',
    '#ssss#..............',
    '#w#w#w#.............',
    '.#.#.#..............',
  ];
  const LEG_LAND = [ // queda: procurando o chão
    '.........ssss#........',
    '........ssssss#.......',
    '......tsssssss#.......',
    '.....tlssssssss#......',
    '....tlsssssssss#......',
    '...ttlssssssssss#.....',
    '..tttlssssssssss#.....',
    '...##tlsssssssss#.....',
    '.....##tlssssssss#....',
    '.......##tlssssss##...',
    '.........#tssssssss##.',
    '..........#tssssssssw#',
    '...........#tssssssw#.',
    '............#tlsssw#..',
    '.............######...',
  ];
  const LEG_TRAIL = [ // queda: atrás
    '...............tss#',
    '.............tlsss#',
    '...........tlsssss#',
    '........tttlssssss#',
    '......##tsssssssss#',
    '....##tssssssssss#.',
    '...#tssssssssss##..',
    '..#tsssssssss##....',
    '..#tssssss###......',
    '.#tsssss##.........',
    '.#tssss#...........',
    '#tssss#............',
    '#w#w#w#............',
    '.#.#.#.............',
  ];
  const LEG_KICK = [ // impacto: jogada para a frente
    '......ssssssss#..........',
    '....tsssssssss##.....#...',
    '...tlsssssssssss##..#w#..',
    '..ttlsssssssssssss##ssw#.',
    '.#ttlsssssssssssssssssw#.',
    '..##ttlsssssssssssssss#..',
    '....###tttlssssssssssw#..',
    '.......####tttlssssss#...',
    '...........####ttlss#....',
    '...............#####.....',
  ];
  const FOOT = [ // enrolando: só o pé aparece
    '..#####...',
    '.#sssss##.',
    '#tsssssss#',
    '#ttss#w#w#',
    '##########',
  ];

  // --- Lenço: volta do pescoço e pontas ---
  const RING = [
    '..##..............',
    '.#rr#.............',
    '.#rrr#............',
    '.#Rrrr#...........',
    '.#Rrrr............',
    '..#Rrr............',
    '..#Rrr............',
    '..#Rrr............',
    '...#Rrr...........',
    '...#RRrr..........',
    '....#Rrrrrrrrr....',
    '.....#RRrrrrrrr#..',
    '......##RRRRRr#...',
    '........######....',
  ];
  const TAILS_RUN = [[ // a onda anda para a esquerda, um quarto de volta por quadro
    '...#####...........',
    '.##rrrrr###........',
    '#rrrrrrrrrr##......',
    '.#rrRRRRrrrrr##....',
    '#rrR#####RRRrrr#...',
    '#RR#.....###RRrr#..',
    '.##.........##Rrr#.',
    '..............#Rrr#',
    '...............####',
  ], [
    '###................',
    '#rr##..............',
    '.#rrr###...........',
    '#rrrrrrr####.......',
    '#rRRRrrrrrrr##.....',
    '.####RRRrrrrrr##...',
    '.....###RRRrrrrr##.',
    '........###RRrrrrr#',
    '...........##RRrrr#',
    '.............######',
  ], [
    '...................',
    '.........#####.....',
    '.##..####rrrrr#....',
    '#rr##rrrrrrrrrr#...',
    '.#rrrrrrrRRRRrrr#..',
    '#rrrrrRRR####Rrr#..',
    '#RRRRR###....#Rrr#.',
    '.#####.......#Rrrr#',
    '..............#####',
  ], [
    '.....####..........',
    '..###rrrr###.......',
    '##rrrrrrrrrr##.....',
    '#rrrrRRRRrrrrr#....',
    '.#rRR####RRrrrr#...',
    '#RR##....##RRrrr#..',
    '.##........##Rrr#..',
    '.............#Rrr#.',
    '..............#RRr#',
    '...............####',
  ]];
  const TAILS_REST = [[ // brisa leve
    '........#####......',
    '.....###rrrrr##....',
    '..###rrrrrrrrrr#...',
    '.#rrrrRRRRRRrrrr#..',
    '#rrrRR#######Rrrr#.',
    '#rrR##.......#Rrrr#',
    '#rR#..........#RRr#',
    '#r#............####',
    '.#.................',
  ], [
    '.........####......',
    '.....####rrrr##....',
    '.####rrrrrrrrrr#...',
    '#rrrrrRRRRRRrrrr#..',
    '#rrRRR#######Rrrr#.',
    '#rR###.......#Rrrr#',
    '.##...........#RRr#',
    '...............####',
  ]];
  const TAILS_DOWN = [ // subindo: a ponta escorre pelo casco
    '............###',
    '..........##rr#',
    '.........#rrrr#',
    '........#rrrrr#',
    '.......#rrrrR#.',
    '......#rrrrR#..',
    '......#rrrR#...',
    '.....#rrrR#....',
    '....#rrrR#.....',
    '..##rrrR#......',
    '.#rrrrrR#......',
    '#rrrrrR#.......',
    '#RR#rR#........',
    '.##.#R#........',
    '.....#.........',
  ];
  const TAILS_UP = [ // descendo: o vento joga a ponta para o alto
    '..####............',
    '.#rrrr##..........',
    '..#rrrrr#.........',
    '.#Rrrrrrr#........',
    '#Rrr#Rrrrr#.......',
    '.###.#Rrrrr#......',
    '......#Rrrrr###...',
    '.......#Rrrrrrr#..',
    '........##Rrrrrr#.',
    '..........#RRrrrr#',
    '...........##RRrr#',
    '.............####.',
  ];
  const FLAPS = [[ // pontas atrás da bola, uma por quadro de roll
    '.####.......',
    '#rrrr###....',
    '.#rrrrrr##..',
    '#rrRRrrrrr#.',
    '.####RRrrrr#',
    '.....##RRRr#',
    '.......####.',
  ], [
    '.....###....',
    '.##.#rrr##..',
    '#rr#rrrrrr#.',
    '.#rrrrRRrrr#',
    '#rrrRR##RRr#',
    '.#####..###.',
  ], [
    '.......###..',
    '.....##rrr#.',
    '..###rrrrrr#',
    '.#rrrrrrRRr#',
    '#rrrrRRR###.',
    '.#rRR###....',
    '#rR##.......',
    '.##.........',
  ], [
    '..###.......',
    '##rrr##.....',
    '#rrrrrr##...',
    '.#RRrrrrr##.',
    '#RR#RRrrrrr#',
    '.##.##RRRrr#',
    '......#####.',
  ]];

  // --- Colar e gravata: entram no lugar da volta do lenço e não têm pontas ---
  const BEADS = [
    '..###.............',
    '.#rrw#............',
    '.#rrr#............',
    '.#Rrr#............',
    '..###.............',
    '.#xxw#............',
    '.#xxx#............',
    '.#Xxx#............',
    '..#####...........',
    '...#rrw####.###...',
    '...#rrr#xxw#rrw#..',
    '...#Rrr#xxx#rrr#..',
    '....####Xxx#Rrr#..',
    '........###.###...',
  ];
  const STRAP = [ // fita da gravata
    '..................',
    '..##..............',
    '..#r#.............',
    '..#Rr#............',
    '..#Rr#............',
    '...#Rr............',
    '...#Rr............',
    '...#Rr............',
    '....#Rr...........',
    '....#Rrr..........',
    '.....#RRrr........',
    '......##RRrr......',
    '........####......',
  ];
  const BOW = [ // laço, na frente de tudo
    '.###...###.',
    '#rrr###rrr#',
    '#rrrr#rrrr#',
    '#Rrr#r#rrR#',
    '#RR##R##RR#',
    '.##..#..##.',
  ];

  // --- Bola: as marcas giram, a luz fica parada ---
  // "-" é a placa do casco (o tom vem de BALL_LIGHT), "o" uma escama, "q" sombra fixa e "e" o olho; o resto é como no corpo
  const BALL_MARKS = [ // cintas em leque no alto/esquerda; lenço e rosto encaixados embaixo/direita
    '........########........',
    '......##----#---##......',
    '....##------#-----##....',
    '...#--#-----#---o---#...',
    '..#----#----#-------o#..',
    '..#----#----#-o--o---#..',
    '.#------#---#--------o#.',
    '.##------#--#---o--o--#.',
    '#--##----#--#----------#',
    '#----##---#-------o--o-#',
    '#------##--------------#',
    '#-------------#####----#',
    '#------------#rrrrr#####',
    '#-----####---#rrrrrrrrr#',
    '######-------#RRRRRrrrr#',
    '#--o--------#######RRRR#',
    '.#--o------#ssssss#####.',
    '.#-----o---#sseeeq----#.',
    '..#---o---#ssseeeq-o-#..',
    '..#-o-----#ssseeeq---#..',
    '...#-----#ssssssq-o-#...',
    '....##--o#ssssqq--##....',
    '......###sssq---##......',
    '........########........',
  ];
  const BALL_BEADS = [ // remendos da bola: trocam o pano por contas ou por uma gravatinha
    '-.###------#',
    '-#rrw####--#',
    '-#rrr#xxw###',
    '-#Rrr#xxx#r#',
    '######Xxx#R#',
    '......###...',
  ];
  const BALL_BOW = [
    '-##---##---#',
    '#rr###rr#--#',
    '#rrr#rrr####',
    '#Rrr#rrR#RR#',
    '#RR###RR####',
    '.##...##....',
  ];

  // --- Toca: o tatu espia para fora depois que o fogo passa ---
  const BURROW = [ // borda de trás e o escuro da toca
    '.........###...................###......',
    '........#BBA###################BBA#.....',
    '.......#BBB####################DBAA#....',
    '......#BBBD#####################DAA#....',
    '......#CBBD#####################DBAA#...',
    '......#CBBB#####################BBAA#...',
    '.....#CCBBBB###################BBBAAA#..',
    '...............###############..........',
  ];
  const MOUND = [ // borda da frente e o monte de terra
    '......#CBA......................ABBA#...',
    '.....#CCBBAA..................AAABBAA#..',
    '...##CCBBBBBAAAA..........AAAABBBBBBA#..',
    '..#BBDCCBBBBBBBAAAAAAAAAAABBBBBBBBBBAA#.',
    '..#CBBDCBBBBBBBBBBBBBAAABBBBBBBBBBBBAA#.',
    '..#CCBBBBBBBAABBBBBBBCCBBBBBBBAAABBBBA#.',
    '.#CCCBBBBBBBCCBBBBBBBBBBBBBBBBCCABBBBBA#',
    '.#CCCCBBBBBBBBBBBBBAABBBBBAABBBBBBBBBBA#',
    '#CCCCCCCCBBBBBBBBBBCCBBBBBCCBBBBBAABBBB#',
    '.######################################.',
  ];
  const PAW = [ // garras por cima da borda
    '.####.',
    '#ssss#',
    '#tsss#',
    '#w#w#.',
    '.#.#..',
  ];
  const SCARF_END = [ // ponta do lenço caída por cima da borda
    '..#rrr',
    '.#rrr#',
    '#Rrrr#',
    '#Rrr#.',
    '#Rrrr#',
    '#RRrr#',
    '#R#Rr#',
    '.#.##.',
  ];
  const SPROUT = [ // broto novo: o Cerrado rebrota logo depois do fogo
    '....###',
    '.###GG#',
    '#GG#Gg#',
    '#gGGg#.',
    '.##g#..',
    '..#g#..',
    '..#g#..',
    '..#g#..',
  ];
  const SMILE = ['#....', '.####', '.sst#']; // risco da boca e queixo
  const EYE_JOY = ['dddm', 'ssss', 's##s', '#ss#', 'ssss']; // olhinho fechado em arco: alívio e alegria

  // --- Ferramentas de montagem ---
  const far = ([rows, x, y]) => [recolor(rows, { s: 't', l: 't', t: 'd', w: 's' }), x, y]; // membro do lado de lá

  // Gira "quarters" quartos de volta no sentido horário
  const turn = (rows, quarters) => {
    if (!quarters || !rows.length) return rows;
    const turned = [...rows[0]].map((_, x) => rows.map((row) => row[x]).reverse().join(''));
    return turn(turned, quarters - 1);
  };

  // Inclina a cabeça: depois da coluna "from", sobe 1 px a cada "every" colunas (negativo desce)
  const tilt = (rows, every, from) => {
    const width = rows[0].length, stepsAt = (x) => Math.max(0, Math.floor((x - from) / Math.abs(every)));
    const most = stepsAt(width - 1), dropAt = (x) => (every > 0 ? most - stepsAt(x) : stepsAt(x)); // linhas que a coluna x desce
    const grid = Array.from({ length: rows.length + most }, () => Array(width).fill('.'));
    rows.forEach((row, y) => [...row].forEach((letter, x) => { grid[y + dropAt(x)][x] = letter; }));
    return seal(grid.map((row) => row.join('')));
  };

  // --- Estampas ---
  // Cada uma diz a cor de um ponto do pano: "r" a principal, "x" a segunda, "#" preto; nas dobras a cor sai mais escura.
  // "along" é a distância andando por dentro do pano desde a ponta presa, a da direita: a estampa acompanha a dobra e não
  // escorrega quando o lenço balança. "across" é a distância até a beirada
  const WEAVES = {
    stripes: (along) => (along % 6 < 3 ? 'r' : 'x'), // faixas de 3 px
    checks: (along, across) => ((Math.floor(along / 2) + Math.floor(across / 2)) % 2 ? 'r' : 'x'), // xadrez de 2 px
    dots: (along, across) => (Math.floor(along) % 4 === 2 && across === 1 ? 'x' : 'r'), // uma bolinha a cada 4 px, no meio
    coral: (along) => 'rrrr#xx#'[Math.floor(along) % 8], // anéis da cobra-coral
  };
  const isCloth = (letter) => letter === 'r' || letter === 'R';

  // Distância de cada ponto do pano até a ponta presa: os vizinhos passam a conta adiante até nada mais mudar
  const clothDistance = (rows) => {
    const right = Math.max(...rows.map((row) => Math.max(row.lastIndexOf('r'), row.lastIndexOf('R'))));
    const steps = [-1, 0, 1].flatMap((dy) => [-1, 0, 1].map((dx) => [dx, dy, Math.hypot(dx, dy)]));
    let distance = rows.map((row) => [...row].map((letter, x) => (isCloth(letter) && x === right ? 0 : Infinity)));
    const nearest = (x, y) => Math.min(...steps.map(([dx, dy, length]) => (distance[y + dy]?.[x + dx] ?? Infinity) + length));
    for (let changed = true; changed;) {
      const next = rows.map((row, y) => [...row].map((letter, x) => (isCloth(letter) ? nearest(x, y) : Infinity)));
      changed = next.some((line, y) => line.some((value, x) => value < distance[y][x]));
      distance = next;
    }
    return distance;
  };

  // Troca o pano liso de um desenho pela estampa
  const weave = (rows, pattern) => {
    if (pattern === 'plain') return rows; // pano liso
    const along = clothDistance(rows);
    const clothAbove = (x, y) => (isCloth(rows[y - 1]?.[x]) ? 1 + clothAbove(x, y - 1) : 0);
    const clothBefore = (x, y) => (isCloth(rows[y][x - 1]) ? 1 + clothBefore(x - 1, y) : 0);
    return rows.map((row, y) => [...row].map((letter, x) => {
      if (!isCloth(letter)) return letter;
      const thread = WEAVES[pattern](along[y][x], Math.min(clothAbove(x, y), clothBefore(x, y)));
      return letter === 'R' ? thread.toUpperCase() : thread;
    }).join(''));
  };

  // --- Luz da bola ---
  const BALL_LIGHT = BALL_MARKS.map((row, y) => [...row].map((_, x) => {
    const glow = ((x - 15.1) / 6.6) ** 2 + ((y - 6.5) / 5.6) ** 2;
    return glow < 1 ? 'l' : Math.hypot(x - 14.5, y - 8.5) > 12 ? 'd' : 'm';
  }));
  const SHADED = { s: 't', r: 'R', x: 'X' }; // pele e pano na parte escura da bola
  const shadeBall = (marks) => marks.map((row, y) => [...row].map((letter, x) => {
    const light = BALL_LIGHT[y][x];
    if (letter === 'e') return marks[y - 1][x] !== 'e' && row[x + 1] !== 'e' ? 'w' : '#'; // brilho no alto, à direita
    if (letter === '-') return light;
    if (letter === 'o') return light === 'm' ? 'd' : 'm';
    if (letter === 'q') return 'd';
    return (light === 'd' && SHADED[letter]) || letter;
  }).join(''));

  // --- Roupa sob medida ---
  // Peças de cada estilo de pescoço: a volta, o que vai na frente dela, as pontas de cada pose, a bola e o pano caído na
  // borda da toca
  const NO_TAILS = {
    front: [], run: [[], [], [], []], rest: [[], []], down: [], up: [], flaps: [[], [], [], []], drape: [],
  };
  const NECK_PIECES = {
    scarf: {
      ring: RING, front: [], run: TAILS_RUN, rest: TAILS_REST, down: TAILS_DOWN, up: TAILS_UP,
      flaps: FLAPS, ball: BALL_MARKS, drape: SCARF_END,
    },
    beads: { ...NO_TAILS, ring: BEADS, ball: patch(BALL_MARKS, BALL_BEADS, 12, 11) },
    bow: { ...NO_TAILS, ring: STRAP, front: BOW, ball: patch(BALL_MARKS, BALL_BOW, 12, 11) },
  };

  // Pano preso por outro lado que não o direito: gira até ele ficar à direita, ganha a estampa e volta
  const weaveFrom = (rows, pattern, quarters = 0) => turn(weave(turn(rows, quarters), pattern), (4 - quarters) % 4);

  const tailorNeck = (id) => {
    const { style, pattern } = NECKS[id], hasFrames = (piece) => Array.isArray(piece[0]);
    const pieces = Object.entries({ ...NECK_PIECES[style], ...ACTIONS.cloth[style] }).map(([name, piece]) => {
      const quarters = ACTIONS.heldBy[name], sew = (rows) => weaveFrom(rows, pattern, quarters);
      return [name, hasFrames(piece) ? piece.map(sew) : sew(piece)];
    });
    // a boca aberta divide a cor com a dobra do lenço vermelho; com outra peça, usa a cor própria
    return { ...Object.fromEntries(pieces), mouth: id === 'red' ? 'R' : 'u' };
  };

  // O chapéu sai das letras dele para as da legenda do tatu
  const letterOf = Object.fromEntries(Object.entries(LEGENDS.tatu).map(([letter, color]) => [color, letter]));
  const tailorHat = (id) => {
    const { legend = {}, at = [0, 0], ear = [0, 0], worn = [], float = [] } = HATS[id];
    const letters = Object.fromEntries(Object.entries(legend).map(([letter, color]) => {
      if (!letterOf[color]) throw new Error(`Chapéu "${id}": a cor "${color}" não tem letra em LEGENDS.tatu`);
      return [letter, letterOf[color]];
    }));
    return { at, ear, worn: recolor(worn, letters), float: recolor(float, letters) };
  };

  // --- Cabeça com chapéu ---
  const BACK = 8, ABOVE = 14; // folga em volta da cabeça nua: colunas atrás da orelha e linhas acima dela
  const headAt = (head, x, y) => [head, x - BACK, y - ABOVE]; // "x" e "y" são o lugar da cabeça nua

  // Contorno, pele e contorno das primeiras linhas da orelha da frente, que passa por cima do chapéu
  const frontEar = (head, count) => head.slice(0, count).map((row) => (row.match(/^\.*#+(?:[st]+#)?/) ?? [''])[0]);

  // Com "lean" o chapéu pende para trás: a cada "lean" linhas acima da aba, 1 px para a esquerda
  const wear = (head, { worn, at: [left, top], ear: [count, lift] }, lean = Infinity) => {
    const brim = worn.length - 1, leaning = (row) => Math.floor((brim - row) / lean);
    return compose(head[0].length + BACK, head.length + ABOVE, [
      [head, BACK, ABOVE],
      ...worn.map((line, row) => [[line], BACK + left - leaning(row), ABOVE + top + row]),
      [frontEar(head, count), BACK, ABOVE - lift],
    ]);
  };

  // --- Poses ---
  const WIDTH = 40, HEADROOM = 10; // largura dos quadros e espaço para o chapéu em cima da cabeça
  const STANDING = 38 + HEADROOM, CURLED = 24 + HEADROOM; // altura dos quadros

  // A linha 0 das poses é o topo do desenho sem chapéu: o espaço do chapéu fica nas linhas negativas
  const assemble = (height, parts) => seal(compose(WIDTH, height, parts.map(([rows, x, y]) => [rows, x, y + HEADROOM])));

  // Parado, correndo, no ar e no tropeço. O tronco inteiro sobe e desce com "y": 0 no contato, -1 na passagem. "back" e
  // "front" são as pernas de lá e de cá, cada uma [matriz, coluna, linha]
  const standingPoses = (hat, neck) => {
    const smile = patch(HEAD, recolor(MOUTH_OPEN, { R: neck.mouth }), 12, 11);
    const calm = wear(HEAD, hat), run = wear(smile, hat), pass = wear(patch(smile, EARS_LOW, 0, 0), hat);
    const stand = ({ y = 0, back, front, tails, tailsAt = [0, 1], head = calm, headY = 0, arm = 24, skin = [] }) => assemble(STANDING, [
      far(back), [TAIL, 0, 25], [BELLY, 10, 17 + y], front, [SHELL, 1, 6 + y], [tails, tailsAt[0], tailsAt[1] + y], ...skin,
      headAt(head, 20, 3 + y + headY), [neck.ring, 17, 7 + y], [ARM, arm, 20 + y], [neck.front, 25, 17 + y],
    ]);
    const idle = { y: -1, back: [LEG_STAND, 14, 20], front: [LEG_STAND, 10, 21], tails: neck.rest[0] };
    return {
      idle1: stand(idle),
      idle2: stand({ ...idle, y: 0, tails: neck.rest[1] }),
      blink: stand({ ...idle, head: wear(patch(HEAD, EYE_SHUT, 7, 8), hat) }),
      run1: stand({ back: [LEG_BACK, 4, 23], front: [LEG_FRONT, 12, 21], tails: neck.run[0], head: run, arm: 23 }),
      run2: stand({ y: -1, back: [LEG_SWING, 9, 21], front: [LEG_SUPPORT, 12, 21], tails: neck.run[1], head: pass }),
      run3: stand({ back: [LEG_FRONT, 15, 21], front: [LEG_BACK, 1, 24], tails: neck.run[2], head: run, arm: 25 }),
      run4: stand({ y: -1, back: [LEG_SUPPORT, 15, 21], front: [LEG_SWING, 8, 21], tails: neck.run[3], head: pass, arm: 23 }),
      jump: stand({
        back: [LEG_TUCK, 17, 22], front: [LEG_TUCK, 11, 23], tails: neck.down, tailsAt: [5, 8],
        head: tilt(wear(smile, hat, 5), 3, BACK + 10), headY: -4,
        skin: neck.front.length ? [[['tt'], 22, 9], [['tt'], 30, 17]] : [], // a fita da gravata não cobre o pescoço esticado
      }),
      fall: stand({
        back: [LEG_TRAIL, 4, 23], front: [LEG_LAND, 14, 23], tails: neck.up, tailsAt: [1, 0],
        head: tilt(calm, -8, BACK + 8), arm: 25,
      }),
      hit: assemble(STANDING, [
        far([LEG_KICK, 15, 25]), [TAIL, 0, 28], [BELLY, 9, 19], [LEG_KICK, 12, 28], [SHELL, 0, 8], [neck.up, 0, 1],
        headAt(tilt(wear(patch(smile, EYE_SHOCK, 6, 8), hat, 4), 3, BACK + 7), 19, 2),
        [neck.ring, 16, 10], [ARM_UP, 25, 18], [neck.front, 24, 20],
      ]),
    };
  };

  // Enrolando e rolando. O chapéu flutua de 1 a 2 px acima da bola, que gira um quarto de volta por quadro
  const curledPoses = (hat, neck) => {
    const hatWidth = hat.float[0]?.length ?? 0;
    const floating = (bob) => [hat.float, 22 - Math.floor(hatWidth / 2), bob - 2 - hat.float.length];
    const roll = (quarter, bob) => assemble(CURLED, [
      [neck.flaps[quarter], 0, 6], [shadeBall(turn(neck.ball, quarter)), 10, 0], floating(bob),
    ]);
    return {
      tuck: assemble(CURLED, [
        [neck.flaps[0], 0, 5], far([FOOT, 17, 19]), [SHELL, 8, 0], [FOOT, 12, 19],
        [turn(patch(HEAD, EYE_TUCK, 7, 8), 1), 23, 4], [turn(neck.ring, 1), 20, 1], floating(1),
      ]),
      roll1: roll(0, 0), roll2: roll(1, 1), roll3: roll(2, 1), roll4: roll(3, 0),
    };
  };

  // Espiando: de trás para a frente, o fundo da toca, a cabeça, a volta do pescoço, a borda, a ponta do pano, patas e broto
  const peekPoses = ({ ring, drape }) => {
    const relieved = patch(HEAD, SMILE, 12, 10);
    const collar = drape.length ? ring.slice(0, 11).map((row) => row.slice(0, 6)) : ring; // do lenço só aparece o começo
    const peek = (head) => seal(compose(WIDTH, 24, [
      [BURROW, 0, 9], [head, 12, 0], [collar, 9, 4], [MOUND, 0, 14], [drape, 8, 13],
      [PAW, 13, 13], [PAW, 24, 13], [SPROUT, 33, 6],
    ]));
    return { peek1: peek(relieved), peek2: peek(patch(relieved, EYE_JOY, 7, 8)) };
  };

  // Cada roupa é montada uma vez só
  const closet = new Map();
  const remember = (key, make) => closet.get(key) ?? closet.set(key, make()).get(key);
  // O que as poses de escalar, nadar, cavar, frear e comemorar (ACTIONS, no arquivo seguinte) aproveitam daqui
  const KIT = { TAIL, HEAD, EARS_LOW, MOUTH_OPEN, EYE_JOY, LEG_STAND, LEG_TUCK, BACK, far, turn, tilt, headAt, wear };
  const dressHero = (hatId, neckId) => {
    const hat = tailorHat(hatId), neck = tailorNeck(neckId);
    return {
      ...spriteSet('tatu', { ...standingPoses(hat, neck), ...curledPoses(hat, neck) }),
      ...spriteSet(ACTIONS.legend, ACTIONS.poses(KIT, hat, neck)),
    };
  };
  return {
    dressedHero: ({ hat, neck }) => remember(`tatu:${hat}:${neck}`, () => dressHero(hat, neck)),
    standingHero: ({ hat, neck }) => remember(`parado:${hat}:${neck}`, () => spriteSet('tatu', standingPoses(tailorHat(hat), tailorNeck(neck)))),
    peekOut: ({ neck }) => remember(`toca:${neck}`, () => spriteSet('peek', peekPoses(tailorNeck(neck)))),
  };
})();

