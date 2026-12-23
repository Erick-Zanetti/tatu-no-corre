// --- Tatu em ação ---------------------------------------------------------------------------------------
// As poses de escalar, nadar, mergulhar, cavar, frear, atolar e comemorar. Aqui ficam as partes que só elas usam e a
// montagem; a cabeça, o chapéu, a volta do pescoço e as ferramentas vêm do tatu, no "kit".
//   ACTIONS.poses(kit, hat, neck)  { swim1, climb1, dig1... } nas letras de ACTIONS.legend, todas viradas para a direita. A
//                                  folha é mais larga e mais alta que a das outras poses, com o meio também entre os pés
//   ACTIONS.cloth[style]           as peças de pescoço que essas poses acrescentam a cada estilo de NECKS
//   ACTIONS.heldBy                 por que lado cada peça de pano está presa, em quartos de volta a partir da direita: é de lá
//                                  que a estampa se conta

// Fechado numa função porque são dezenas de partes que só a montagem usa
const ACTIONS = (() => {
  const legend = { ...LEGENDS.tatu, y: 'soilLight', z: 'soil', Z: 'soilDark' }; // a terra acompanha as cores do bioma

  // --- Casco, rabo e barriga ---
  // A luz é a mesma em todos, da direita e do alto: o casco gira, mas o claro continua em cima
  const SHELLS = sideBySide(`
    flat                      dive                      up                     dig                       lean
    .........######.........  .......#######..........  .........######......  .........######.........  .........######......
    ......####lll#l###......  .....##ll#llll###.......  ......###llllll###...  ......###llm##l###......  ......###llllll##....
    .....#ll#lll#llll##.....  ....#mll#lllll#ll#......  .....#lllllmllllll#..  .....#llll##llllll#.....  .....#lllllmllll#....
    ....#mml#lll#lll#ll#....  ...#mml#mlll##llll#.....  ....#mmllllllllllll#.  ....#mmll#llllll####....  ....#mmlllllllll#....
    ...##mml#mll#llm#lll#...  ..#mmm#mmll#llllll##....  ...#m#mmmllllllmllll#  ...#mmml#mllll##llll#...  ...#mmmmmllllml##....
    ..#m#mm#mmll#lll#llll#..  .#mmm#mmmm#mllll#lll#...  ..#mmm##mmmlllllllll#  ..#mmdm#mmlll#lllmlll#..  ..#mmmmmmmmllll#l#...
    .#m#mmm#mmm#mmll#llmll#.  .#mm#mmmm#mmmll#lllll#..  .#mmmmmm##mmmmllllll#  .#mmmm#mmmm##mllllll###.  .#mmmdmmmmmmm##ll#...
    .#m#mmm#mmm#mmll#lllll#.  .#mm#mmm#mmdmm#mmlll##..  .##mmdmmmm###mmmllll#  .#mmm#mmmm#mmmllll##ll#.  .#mmmmmmmm###llll#...
    .#m#mdm#mmm#mmml#lllll#.  #ddm#mmm#mmmm#mmmll#ll#.  .#m##mmmmmmmm#######.  .#mm#mmmm#mmmmml##llll#.  .#########mmmmmmm#...
    #dm#dmm#mmm#mmmm#mmllll#  ##dm#dm#mmmm#mmmmm#mll#.  #ddmm#mmmmmmmmmmmll#.  #dm#dmmm#mmmmm##mmmllll#  #mmmmmmmmmmmmmmm#l#..
    #dd#dmm#mdm#mmmm#mmmmll#  ..##ddm#dmm#mmmmm#mmmm#.  ##ddmm##mmmmdmmmmmm#.  .#d#dmm#mmdmm#mmmmmll###  #dddmmmdmmmmmm##mm#..
    #dd#ddm#dmm#mmmm#mmmdmm#  ...##dd#dmm#mmmm#mmmmmm#  #d#dddmm###mmmmmmmm#.  ..##dd#dmmmm#mmmmmm##mm#  #dddddddmmmm##mdmm#..
    #dm#ddd#dmmm#mmm#mmmmmm#  .....###ddm#dmm#mmmdmmm#  #dd#ddddmmm########..  ...#dd#ddmm#mmmmmm#mmmm#  ############mmmmmm#..
    #ddd#ddd#dmm#mmm#mmmmmm#  .......#dd#ddmm#mmmmmmm#  #ddd#dddddmmmmmmmm#..  ....##dddm#dmmdm##mmdmm#  #dddddddmmmmmmmmm##..
    #ddd#dmd#ddm#dmmm#mmmmm#  ........###ddd#mmmmmmm#.  #dddd##dddddmmdmmm#..  .....#ddd#dddmm#mmmmmmm#  #dddmdddddddmm##mm#..
    .#dd#ddd#dddm#dmm#mmmm#.  ..........#ddd#ddmmmmm#.  .#ddmd##dddddddmm#...  ......#dd#dddm#mmmmmmm#.  .#ddddddddddd##mmdm#.
    ..##d#ddd#dddd#dm####...  ...........##d#ddddmmm#.  .##dddddd#########...  .......##dmdd#dddmmmmm#.  .###ddddd####dddmmm#.
    ....################....  .............##dddddd#..  .#d#ddddddmdddddd#...  ........#ddd#ddddddmmm#.  .#dd#####dddddddd###.
    -                         ...............######...  ..#d##dddddddddd#....  ........#ddd#dddmdddd#..  ..#dddddddmddddd#ddm#
    -                         -                         ...#dd####ddddd##....  .........#d#dddddddd#...  ...#ddddddddd###dddd#
    -                         -                         ....#ddmdd#####d#....  ..........##ddddddd#....  ....#########dmdddd#.
    -                         -                         .....#ddddddddd#.....  ...........#dddddd#.....  .....#dddddddddddd#..
    -                         -                         ......###dddddd#.....  ............######......  ......###dddddd###...
    -                         -                         .........######......  -                         .........######......
  `);

  const TRUNK = sideBySide(`
    tailFlat  tailUp     tailHang  bellyFlat               bellyUp         bellyDig         bellyLean   throat
    .###....  .##......  ..#mmm#.  #ttttttttttttttttttts#  ....tttsss#...  ##.............  ttsss#....  ttss#.
    #lmm##..  #lm#.....  .#lmmd#.  .#tttttttttttttttttss#  ....ttttsss#..  #tt#...........  tttsss#...  tttss#
    #mdmmm#.  #dml#....  .#mmdd#.  ..##ttttttttttttttss#.  ...tttttssss#.  #ttt#..........  tttssss#..  tttsss
    .##ddmm#  .#dmm#...  #lmmd#..  ....################..  ...tttttssss#.  #tttt##........  ttttssss#.  tttsss
    ...#####  .#mdml#..  #mmdd#..  -                       ...ttttttssss#  .#tttttt.......  ttttssss#.  tttsss
    -         ..#dmmm#.  #mdd#...  -                       ..tttttttssss#  .#ttttttt......  ttttssss#.  .ttsss
    -         ..#dmdmm#  #md#....  -                       ..tttttttssss#  ..#tttttttt....  tttttssss#  .ttsss
    -         ...##dmm#  .##.....  -                       ..tttttttssss#  ..#ttttttttt...  tttttssss#  -
    -         .....###.  -         -                       ..tttttttssss#  ...#ttttttttt..  tttttssss#  -
    -         -          -         -                       .ttttttttssss#  ....#ttttttttt.  tttttssss#  -
    -         -          -         -                       .ttttttttsss#.  .....##tttttttt  tttttsss#.  -
    -         -          -         -                       .tttttttssss#.  .......##tttttt  tttttsss#.  -
    -         -          -         -                       ttttttttssss#.  .........##tttt  ttttsss#..  -
    -         -          -         -                       ttttttttsss#..  ...........####  ttttss#...  -
    -         -          -         -                       tttttttsss#...  -                tttt##....  -
    -         -          -         -                       .ttttttss#....  -                -           -
    -         -          -         -                       .########.....  -                -           -
  `);

  // --- Cabeças inteiras, para quando inclinar a de sempre não basta ---
  // De bochechas cheias, olhando para o fundo e nivelada; e de olho apertado, com o focinho na terra
  const HEADS = sideBySide(`
    dive                 glide                    dig
    .####..............  ..####.................  ......###.......
    #ssss##............  ##ssss##.###...........  .....#sss#......
    #ttssss#...........  #sssssss#tt######......  ....#ssts#......
    .##ttsss#..........  #ttttsss##tdlllll##....  ....#stts#......
    ...#tsts#t#........  .####ttss#mmdlllllll#..  ....#stss##.....
    ....#sss#tt##......  .....##ss#mmmdmmlldll#.  .....#ts#tt#....
    ....#ss#t#dl##.....  .......#sdmmmmmdmmmmd##  ...###s##ttl#...
    .....#s##mmdll#....  ......##ssd##mmmmdmmd##  .##sss#mmtdll#..
    ....####mmdmlll#...  ......#ssss##w#dddddds#  .#ssssdmmddll#..
    ..##sssd##mdmdll#..  .....#sssss##w#sssssst#  #tssssdmmmdll##.
    .#sssss##w#mmmlll#.  .....#tssss####ssssss#.  #tss##ssmmmdll#.
    .#tssss##w#dmmmdll#  .....#tsssss##sssss##..  #tsss##smmddml#.
    #ttssss####ddmmdml#  .....#tsssssssssssst#..  #ts##sssddmmdl##
    #tssssss##ssdddmmm#  .....#ttssssssllssst#..  .#tssssssdmmdll#
    #tssssssssssssddd##  .....#tttsssssssssst#..  .#ttssssssddmll#
    #ttsssslssssssss###  ......#ttttssssssst#...  ..#ttsssssdddm##
    #tttssllssssssst##.  .......##tttttttt##....  ...##ttssssss##.
    .#ttssssssssst##...  .........########......  .....##ttsss##..
    .##tttssssstt#.....  -                        .......#####....
    ...##ttttt###......  -                        -
    .....#####.........  -                        -
  `);
  // Remendos da cabeça de sempre: orelhas que o embalo joga para a frente, olho espremido e dentes cerrados
  const FACE = sideBySide(`
    earsAhead             squeezed  teeth
    _______####_________  mddm      sd#####_
    _____##ssss#________  ##ss      w#w#____
    ____#sttsss##t#_____  ss##      sss#____
    ___#sttsss#ttt##____  ##ss      ###_____
    ___#stsss##tt##l##__  ssss      -
    ___#tsss##lldlldll#_  -         -
    ___##ss#mmdmlldlll#_  -         -
  `);

  // --- Pernas e braços, desenhados como os do lado de cá ---
  // Na água: empurrando, voltando, solta para trás e batendo. Na parede: esticada e dobrada. No chão: firme e freando
  const LEGS = {
    ...sideBySide(`
      push              pull            trailUp             trailDown
      ...........tssst  ..tlsssst.....  .#.#..............  ...........tsss
      ........ttlsssss  .#tlsssss#....  #w#w##............  ........ttlssss
      .....##tlssssss#  .#tlssssss#...  #wsssst##.........  ......ttlssssss
      ...##tlsssssss#.  ..#tlsssss#...  .#wssssst###......  ....#ttlsssssss
      .##tssssssss##..  ...#tlssss#...  ..##tsssssst##....  ..##tssssssss##
      #tsssssss###....  ...#tsss##....  ....##tsssssst#...  .#wsssssst##...
      #sssss###.......  ..#tsss#......  ......#ttsssssst..  #w#wwsst##.....
      #w#w#w#.........  .#tssss#......  .......##ttssssss.  .#.#w###.......
      .#.#.#..........  .#w#w#w#......  .........##ttsssst  ....#..........
      -                 ..#.#.#.......  ...........##ttsss  -
      -                 -               .............##tts  -
    `),
    ...sideBySide(`
      wallLow              wallHigh            brace            brake
      ..............#.#..  .............#.#..  .........tsssst  ....tsss............#.#..
      ..tsss#......#w#w#.  ...ssss###..#w#w#.  .......ttlsssss  ..ttsssss#.........#w#w#.
      .tlssss##....#sw#w#  .tsssssssss##sw#w#  ......tlssssss#  .ttlsssssss#.......#sw#w#
      tlssssssss#..#ssww#  .tlssssssssssssww#  .....tlsssssss#  .ttlssssssss#......#sssw#
      tlsssssssss##sssss#  tllsssssssssssss#.  ....tlsssssss#.  #ttlsssssssss#....#sssss#
      #tlsssssssssssssst#  tllssssssssssst#..  ...#tlssssss#..  .#ttlssssssssss##.#sssss#
      .#ttlssssssssssst#.  tllsssssssttt##...  ..#ttlsssss#...  ..#ttllssssssssss#sssss#.
      ..##ttlssssssssst#.  #tllssssst###.....  ..#ttlssss#....  ...##ttllsssssssssssssst#
      ....###ttlsssstt#..  .#ttllsstt#.......  ..#tlssss#.....  .....##ttllssssssssssst#.
      .......##ttttt##...  ..##tttttt#.......  ..#tlsss#......  .......##ttllssssssssst#.
      .........#####.....  ....######........  ..#tlsss#......  .........##ttllsssssst#..
      -                    -                   ...#tlss#......  ...........##ttllssstt#..
      -                    -                   ...#tlsss#.....  .............##tttttt#...
      -                    -                   ...#tlssss##...  ...............######....
      -                    -                   ...#tssssssss#.  -
      -                    -                   ...#tsss#w#w#w#  -
      -                    -                   ...###########.  -
    `),
  };
  const ARMS = sideBySide(`
    reach           pull       back          wallHigh      wallLow       digDown   digBack        brake
    .###..........  ....####.  .........##.  ........#.#.  .......#.#..  ..####..  ........###..  ...........#.#..
    #ssss###......  ...#ssss#  ......##sss#  .......#w#w#  .####.#w#w#.  .#ssss#.  .......#sss#.  .####.....#w#w#.
    #tsssssss##...  ...#tsss#  ...###ssssst  ......#sw#w#  #ssss##sw#w#  .#tsss#.  ......#tsss#.  #ssss####.#sw#w#
    .#ttsssssss#..  ..#tsss#.  .##sssssstt#  ......#sssw#  #tssssssssw#  .#tsss#.  .....#tsss#..  #tsssssss##sssw#
    ..###tssssww#.  ..#tsss#.  #wwssstt##..  .....#sssss#  #ttsssssss#.  #ttsss#.  ....#tsss#...  #ttssssssssssss#
    .....###w##w#.  .#tsss#..  #w#wt##.....  .....#ssss#.  .##tttss##..  #ttss#..  ...#tsss#....  .##tttssssssss#.
    ........#w##..  #w#w#w#..  .#w##.......  ....#tsss#..  ...#####....  #ttss#..  ..#tsss#.....  ...####tttsss#..
    .........#....  .#.#.#...  ..#.........  ...#tssss#..  -             #ttss#..  .#wsss#......  .......######...
    -               -          -             ...#tsss#...  -             #ttsss#.  #w#ws#.......  -
    -               -          -             ..#tssss#...  -             .#tsss#.  .#w##........  -
    -               -          -             ..#tsss#....  -             .#tssss#  ..#..........  -
    -               -          -             .#tssss#....  -             .#tsssw#  -              -
    -               -          -             #ttsss#.....  -             ..#w#w#.  -              -
    -               -          -             #ttss#......  -             -         -              -
    -               -          -             .####.......  -             -         -              -
  `);

  // --- Pescoço ---
  // Por trás da cabeça de bochechas cheias, da nuca à garganta: o lenço, as contas e a fita da gravata. Primeiro de
  // mergulho, depois com o corpo nivelado
  const COLLARS = sideBySide(`
    scarf         beads         strap         levelScarf          levelBeads          levelStrap
    ......#####.  ......####..  ......#####.  ..##..............  ..###.............  ..................
    ....##rrrrr#  ....##sss##.  ....##Rr#ss#  .#rr#.............  .#rrw#............  ..##..............
    ...#rrrrrrr#  ...#ts#####.  ...#RRr#sss#  .#rrr#............  .#rrr#............  ..#r#.............
    ..#Rrrrrrrr#  ..#tt#rrw#..  ..#RRr#ssss#  .#Rrrr#...........  .#Rrr#............  ..#Rr#............
    ..#Rrrrrrrr#  ..#tt#rrr#..  ..#Rr#tssss#  .#Rrrr............  ..###.............  ..#Rr#............
    .#Rrrrrrrrr#  .#ttt#Rrr#..  .#RRr#tssss#  ..#Rrr............  .#xxw#............  ..#Rr.............
    .#Rrrrrrrrr#  .#tts#####..  .#Rr#tsssss#  ..#Rrr............  .#xxx#............  ..#Rr.............
    #Rrrrrrrrrr#  #tts#xxw#s#.  #RRr#tsssss#  ..#Rrr............  .#Xxx#............  ..#Rr.............
    #Rrrrrrrrrr#  #tts#xxx#s#.  #Rr#ttsssss#  ..#RRr............  ..###.............  ..#Rr.............
    #Rrrrrrrr#..  #tts#Xxx#...  #Rr#ttsss#..  ..#RRr............  .#rrw#............  ..#Rr.............
    #RRrrrrr#...  #ttt#####...  #Rr#ttss#...  ...#RRr...........  .#rrr#............  ...#Rr............
    .#RRrrrr#...  .#tt#rrw#...  .#Rr#tts#...  ....#RRrr.........  .#Rrr####.........  ....#Rrr..........
    ..#RRrrr#...  ..#t#rrr#...  ..#Rr#tt#...  .....#RRrrrrrrrr#.  ..####xxw#........  .....##RRr........
    ...##RR#....  ...##Rrr#...  ...####t#...  ......#Rrrrrrrrrr#  .....#xxx#rrw#....  .......####.......
    .....##.....  .....###....  ......##....  .......##RRRRRRR#.  .....#Xxx#rrr#....  -
    -             -             -             .........#######..  ......####Rrr#....  -
    -             -             -             -                   ..........###.....  -
  `);
  // Pontas do lenço, em dois quadros: boiando, para trás no mergulho, a prumo nas costas e caindo por cima da testa. Na
  // freada, um quadro só, para a frente
  const ENDS = {
    ...sideBySide(`
      afloat1               afloat2               dive1                dive2                ahead
      ...####.............  ....................  ..####.............  ###................  .............###.
      .##rrrr###..........  .###......####......  .#rrrr##...........  #rr###.............  ..........###rrr#
      #rrrRRRrrr###..####.  #rrr##..##rrrr###...  ..#rrrrr##.........  .#rrrr##...........  .#########rrrrr#.
      .#RR###RRrrrr##rrrr#  .#Rrrr##rrrRRrrrr##.  .#Rrrrrrrr#........  #rrRrrrr##.........  #rrrrrrrrrrrrRr#.
      ..##...##RRrrrrrrRR#  ..#RRrrrrR###RRrrrr#  #Rrr##Rrrrr##......  #RR##RRrrr#........  #Rrrrrrrrrrr##rr#
      .........##RRRRR###.  ...##RRRR#...##RRRR#  .###..#RRrrrr#.....  .##...#Rrrr##......  #RRrrrrrrRRrr##R#
      ...........#####....  .....####......####.  ........#Rrrrr##...  .......#Rrrrr##....  .##RRRRRR##Rrr##.
      -                     -                     .........#RRrrrr#..  ........#RRrrrr##..  ...######..####..
      -                     -                     ..........##RRrrr#.  .........##Rrrrrr#.  -
      -                     -                     ............#RRrrr#  ...........#RRrrrr#  -
      -                     -                     .............##RRr#  ............##RRrr#  -
      -                     -                     ...............###.  ..............####.  -
    `),
    ...sideBySide(`
      hang1       hang2       droop1     droop2
      .....####.  .....####.  ..####...  ..####...
      ....#rrrr#  ....#rrrr#  .#rrrr#..  .#rrrr#..
      ....#Rrrr#  ....#Rrrr#  #Rrrrrr#.  #Rrrrrr#.
      ...#Rrrrr#  ....#Rrrr#  #RRrrrr#.  #RRrrrr#.
      ...#Rrrr#.  ....#Rrrr#  .#RRrrr#.  .#RRrrr#.
      ..#Rrrrr#.  ....#Rrrr#  ..#Rrrr#.  ..#Rrrr#.
      ..#Rrrr#..  ...#Rrrrr#  ..#Rrrr#.  ..#Rrrrr#
      ..#Rrrr#..  ..#Rrrrr#.  ..#RRrr#.  ..#RRrrr#
      ..#Rrrr#..  ..#Rrrr#..  ...#Rrr#.  ...#Rrrr#
      ..#Rrrrr#.  .#Rrrrr#..  ...#Rrrr#  ...#Rrr#.
      ..#Rrrrr#.  #Rrrrrr#..  ...#Rrrr#  ..#Rrrr#.
      .#Rrr#Rr#.  #RrR#Rr#..  ...#Rrrr#  ..#Rrr#..
      .#Rr#.#R#.  .##.#Rr#..  ...#Rrr#.  .#Rrrr#..
      ..##...#..  .....##...  ...#Rr#..  .#RrRr#..
      -           -           ...#R#...  ..##R#...
      -           -           ....#....  ....#....
    `),
  };
  const NAPE = ['tt', 'tt']; // pele que aparece entre a nuca e uma peça fina de pescoço

  const NO_ENDS = { swim: [[], []], dive: [[], []], hang: [[], []], droop: [[], []], ahead: [] };
  const cloth = {
    scarf: {
      collar: COLLARS.scarf, level: COLLARS.levelScarf, swim: [ENDS.afloat1, ENDS.afloat2], dive: [ENDS.dive1, ENDS.dive2],
      hang: [ENDS.hang1, ENDS.hang2], droop: [ENDS.droop1, ENDS.droop2], ahead: ENDS.ahead,
    },
    beads: { ...NO_ENDS, collar: COLLARS.beads, level: COLLARS.levelBeads },
    bow: { ...NO_ENDS, collar: COLLARS.strap, level: COLLARS.levelStrap },
  };
  const heldBy = { hang: 1, droop: 1, ahead: 2 };

  // --- Terra: torrões que voam, o monte na frente do focinho e a poeira da freada ---
  const SOIL = sideBySide(`
    clods1        clods2        heap               dust
    ....yy......  .y..........  .....yyy.........  ....y..
    ....zz......  ............  ...yyzzzyy..yy...  .yy....
    ............  ......yy....  ..yzzzzzzzyyzzy..  yyyy.yy
    .y..........  ......zz....  .yzzzzZzzzzzzzzy.  yzyyyyz
    ............  ..yy........  yzzZzzzzzzzZzzzzy  .zzyzz.
    ......yyy...  ..zz........  zzzzzzzzzzzzzzzzz  -
    ......zzz...  ............  -                  -
    .......Z....  .........y..  -                  -
    ............  yyy.........  -                  -
    .yy.........  zzz..yy.....  -                  -
    .zz...y.....  .Z...zz.....  -                  -
    ............  ............  -                  -
    ............  ............  -                  -
    ....yyy.....  .y..........  -                  -
    yy..zzz.....  ......yy....  -                  -
    zz...Z......  ..yy..zz....  -                  -
    ............  ..zz........  -                  -
    ............  ............  -                  -
    ...y........  y...........  -                  -
    ............  ...yy.......  -                  -
    yy..........  ...zz.......  -                  -
    zz..........  ............  -                  -
  `);

  // --- Montagem ---
  // A coluna e a linha 0 são as das outras poses: o que esta folha tem a mais fica dos lados e em cima
  const SHEET = { width: 48, height: 54, side: 4, above: 16 };
  const build = (parts) => {
    const placed = parts.map(([rows, x, y]) => [rows, x + SHEET.side, y + SHEET.above]);
    return seal(compose(SHEET.width, SHEET.height, placed), 'yzZ'); // a terra fica sem contorno
  };
  const lower = ([rows, x, y], by) => [rows, x, y + by];

  // Chapéu fora da cabeça, centrado na coluna "x" e com a aba logo acima da linha "y"
  const looseHat = ({ float }, x, y) => [float, x - Math.floor((float[0]?.length ?? 0) / 2), y - float.length];

  // "tilt" deixa no contorno de cima dentinhos e falhas de 1 px que o desenho não tinha: alisa cada um
  const smoothTilt = (tilt) => (rows, every, from) => {
    const tilted = tilt(rows, every, from), at = (grid, x, y) => grid[y]?.[x] ?? '.', ink = (grid, x, y) => at(grid, x, y) === '#';
    const isTip = (grid, x, y) => ink(grid, x, y) && [[-1, 0], [1, 0], [0, -1]].every(([dx, dy]) => at(grid, x + dx, y + dy) === '.');
    const isDent = (grid, x, y) => at(grid, x, y) === '.' && [[-1, 0], [1, 0], [0, 1]].every(([dx, dy]) => ink(grid, x + dx, y + dy));
    const isNew = (test, x) => !rows.some((_, y) => test(rows, x, y));
    const isBump = (x, y) => isTip(tilted, x, y) && ink(tilted, x - 1, y + 1) && ink(tilted, x + 1, y + 1) && isNew(isTip, x);
    const isGap = (x, y) => isDent(tilted, x, y) && !'.#'.includes(at(tilted, x - 1, y + 1)) && isNew(isDent, x);
    return tilted.map((row, y) => [...row].map((letter, x) => {
      if (isBump(x, y)) return '.';
      if (isBump(x, y - 1) || isGap(x, y)) return '#';
      return isGap(x, y - 1) ? at(tilted, x - 1, y) : letter;
    }).join(''));
  };

  // Na água: deitado à tona, de cabeça para baixo enquanto afunda, e nivelado no leito e na subida
  const waterPoses = ({ HEAD, TAIL, BACK, far, tilt, headAt, wear }, hat, neck) => {
    const head = smoothTilt(tilt)(wear(HEAD, hat), 5, BACK + 9); // focinho um pouco erguido, para fora d'água
    // Uma perna empurra enquanto a outra volta, e os braços fazem o contrário
    const strokes = [
      { y: 0, back: [LEGS.pull, 9, 22], front: [LEGS.push, 1, 22], farArm: [ARMS.pull, 20, 23], arm: [ARMS.reach, 24, 22] },
      { y: 1, back: [LEGS.push, 4, 22], front: [LEGS.pull, 5, 22], farArm: [ARMS.reach, 25, 22], arm: [ARMS.pull, 17, 23] },
    ];
    const swim = ({ y, back, front, farArm, arm }, tails) => build([
      far(farArm), far(back), [TRUNK.tailFlat, 0, 18 + y], [TRUNK.bellyFlat, 5, 22 + y], front, [SHELLS.flat, 3, 6 + y],
      headAt(head, 20, 2 + y), [NAPE, 27, 20 + y], [neck.ring, 17, 8 + y], [tails, 0, 14 + y], arm, [neck.front, 25, 18 + y],
    ]);
    // As patas de quem nada, mais baixas: no leito elas tocam o chão
    const glide = ({ y, back, front, farArm, arm }, tails) => build([
      far(lower(farArm, 5)), far(lower(back, 5)), [TRUNK.tailFlat, 0, 22 + y], [TRUNK.bellyFlat, 5, 27 + y], lower(front, 5),
      [SHELLS.flat, 3, 11 + y], [tails, 0, 5 + y], [NAPE, 21, 13 + y], [neck.level, 17, 12 + y], [HEADS.glide, 17, 7 + y],
      lower(arm, 5), [neck.front, 25, 23 + y], looseHat(hat, 28, 6 - y),
    ]);
    const dive = ({ y, back, front }, tails) => build([
      far(back), [TAIL, 0, 6], front, [ARMS.back, 10, 23 + y], [SHELLS.dive, 4, 5 + y], [tails, 2, 1 + y],
      [neck.collar, 15, 13 + y], [neck.front, 14, 24 + y], [HEADS.dive, 20, 13 + y], looseHat(hat, 27, 11 - y),
    ]);
    return {
      swim1: swim(strokes[0], neck.swim[0]), swim2: swim(strokes[1], neck.swim[1]),
      glide1: glide(strokes[0], neck.run[0]), glide2: glide(strokes[1], neck.run[2]),
      dive1: dive({ y: 0, back: [LEGS.trailDown, 4, 19], front: [LEGS.trailUp, 0, 13] }, neck.dive[0]),
      dive2: dive({ y: 1, back: [LEGS.trailUp, 1, 13], front: [LEGS.trailDown, 2, 19] }, neck.dive[1]),
    };
  };

  // Em pé, de barriga para a direita: agarrado na parede, que fica oito colunas depois do meio, atolado e em festa
  const uprightPoses = (kit, hat, neck) => {
    const { HEAD, EARS_LOW, MOUTH_OPEN, EYE_JOY, LEG_STAND, LEG_TUCK, TAIL, BACK, far, tilt, headAt, wear } = kit;
    const lookUp = (head) => smoothTilt(tilt)(wear(head, hat, 5), 3, BACK + 9); // o chapéu cai um pouco para trás
    const smiling = patch(HEAD, recolor(MOUTH_OPEN, { R: neck.mouth }), 12, 11), gritting = patch(HEAD, FACE.teeth, 12, 11);
    const happy = lookUp(patch(patch(smiling, EYE_JOY, 7, 8), EARS_LOW, 0, 0)), strained = lookUp(patch(gritting, FACE.squeezed, 7, 8));
    const stand = ({ x = 3, y = 0, head, tail = [TAIL, x - 3, 28 + y], back, front, farArm, arm }, tails) => build([
      far(farArm), far(back), tail, [TRUNK.bellyUp, x + 15, 15 + y], front, [SHELLS.up, x, 9 + y], [TRUNK.throat, x + 17, 12 + y],
      [NAPE, x + 8, 7 + y], [tails, x, 12 + y], headAt(head, x + 6, y - 3), [neck.ring, x + 3, 5 + y], arm, [neck.front, x + 16, 15 + y],
    ]);
    const climbing = { x: 0, head: lookUp(HEAD) }, standing = { back: [LEG_STAND, 15, 20], front: [LEG_STAND, 11, 21] };
    const sitting = {
      x: 1, tail: [TRUNK.tailFlat, -3, 31], back: [LEGS.wallLow, 15, 25], front: [LEGS.wallLow, 11, 27], farArm: [ARMS.wallLow, 23, 19], arm: [ARMS.wallLow, 18, 21],
    };
    // Na perna de lá, o vão entre a coxa e o pé fica cheio: aberto, sumiria entre os dois contornos
    const farLeg = patch(LEGS.wallLow, ['...s', '.tss', '.ts.', 'ts..'], 10, 2);
    return {
      climb1: stand({
        ...climbing, tail: [TRUNK.tailHang, 4, 30], back: [LEGS.wallHigh, 14, 21], front: [LEGS.wallLow, 12, 27],
        farArm: [ARMS.wallLow, 20, 13], arm: [ARMS.wallHigh, 20, 4],
      }, neck.hang[0]),
      climb2: stand({
        ...climbing, y: 1, tail: [TRUNK.tailHang, 5, 30], back: [farLeg, 13, 27], front: [LEGS.wallHigh, 13, 22],
        farArm: [ARMS.wallHigh, 20, -1], arm: [ARMS.wallLow, 19, 14],
      }, neck.hang[1]),
      mire1: stand({ ...standing, head: strained, farArm: [ARMS.wallLow, 25, 14], arm: [ARMS.wallHigh, 24, 3] }, neck.hang[0]),
      mire2: stand({ ...standing, x: 4, y: 1, head: strained, farArm: [ARMS.wallHigh, 26, 1], arm: [ARMS.wallLow, 24, 14] }, neck.hang[1]),
      joy1: stand({ ...standing, y: 1, head: happy, farArm: [ARMS.wallHigh, 28, 6], arm: [ARMS.wallHigh, 23, 7] }, neck.hang[0]),
      joy2: stand({
        y: -2, head: happy, back: [LEG_TUCK, 14, 21], front: [LEG_TUCK, 7, 23], farArm: [ARMS.wallHigh, 28, 1], arm: [ARMS.wallHigh, 24, 2],
      }, neck.hang[1]),
      // de braços abertos para a chuva: primeiro olha para o alto, depois fecha os olhos e respira
      awe1: stand({ ...standing, y: 1, head: lookUp(HEAD), farArm: [ARMS.wallHigh, 27, 9], arm: [ARMS.brake, 16, 16] }, neck.hang[0]),
      awe2: stand({ ...standing, y: 0, head: happy, farArm: [ARMS.wallHigh, 27, 7], arm: [ARMS.brake, 16, 14] }, neck.hang[1]),
      // sentado num banco, de pernas esticadas: olha longe e, de tempos em tempos, fecha os olhos e respira fundo
      sit1: stand({ ...sitting, y: 5, head: lookUp(HEAD) }, neck.hang[0]),
      sit2: stand({ ...sitting, y: 4, head: happy }, neck.hang[1]),
    };
  };

  // No chão: cavando, de rabo para cima e com o chapéu equilibrado na ponta dele, e freando
  const groundPoses = ({ HEAD, TAIL, far, turn, headAt, wear }, hat, neck) => {
    const dig = ({ y, farArm, arm, clods }, tails) => build([
      [clods, -4, 6], far(farArm), far([LEGS.brace, 3, 21]), [TRUNK.tailUp, 6 - y, y - 4], [TRUNK.bellyDig, 6, 11 + y],
      [LEGS.brace, -2, 21], [SHELLS.dig, 6, 1 + y], [turn(neck.ring, 1), 21, 15 + y], [turn(neck.front, 1), 18, 17 + y],
      [NAPE, 25, 23 + y], [HEADS.dig, 22, 18 + y], [tails, 32, 15 + y], arm, [SOIL.heap, 23, 32], looseHat(hat, 9 - y, y - 2),
    ]);
    // Sem chapéu que as segure, as orelhas vão para a frente com o embalo. Da perna de lá só aparece o pé
    const head = wear(hat.worn.length ? HEAD : patch(HEAD, FACE.earsAhead, 0, 0), hat), farFoot = LEGS.brake.map((row) => row.slice(12));
    return {
      dig1: dig({ y: 0, farArm: [ARMS.digBack, 11, 22], arm: [ARMS.digDown, 18, 23], clods: SOIL.clods1 }, neck.droop[0]),
      dig2: dig({ y: 1, farArm: [ARMS.digDown, 18, 23], arm: [ARMS.digBack, 10, 23], clods: SOIL.clods2 }, neck.droop[1]),
      skid: build([
        far([ARMS.brake, 21, 14]), far([farFoot, 29, 23]), [TAIL, 0, 26], [TRUNK.bellyLean, 20, 11], [LEGS.brake, 11, 24],
        [SHELLS.lean, 3, 5], headAt(head, 12, -3), [neck.ring, 9, 1], [neck.ahead, 20, 9], [ARMS.brake, 17, 16], [neck.front, 17, 11],
        [SOIL.dust, 36, 33],
      ]),
    };
  };

  const poses = (kit, hat, neck) => ({ ...waterPoses(kit, hat, neck), ...uprightPoses(kit, hat, neck), ...groundPoses(kit, hat, neck) });

  return { legend, cloth, heldBy, poses };
})();
