// --- Miudezas da interface: engrenagem dos ajustes, ninho do álbum e medalhões das fases secretas -----------------

// Medalhão de madeira com um desenho no meio. "ground" são as duas cores do fundo dele, a de cima e a de baixo
const token = (ground, legend, rows) => {
  const size = 23, middle = 11, art = sprite(legend, rows), disc = new Raster(size, size);
  for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
    const far = Math.hypot(x - middle, y - middle), isLit = x - y > 2;
    const rim = far > 10.4 ? 'uiInk' : far > 9.4 ? (isLit ? 'uiSand' : 'uiWood') : far > 8.4 ? (isLit ? 'uiWoodLight' : 'uiWoodDark') : far > 7.6 ? 'uiInk' : null;
    if (far <= 11.4) disc.set(x, y, COLOR[rim ?? ground[y > 12 || (y > 9 && (x + y) % 2) ? 1 : 0]]);
  }
  disc.blit(art, middle - (art.width >> 1), middle - (art.height >> 1));
  return disc;
};

const EXTRA_ICONS = {
  ...spriteSet('icon', sideBySide(`
  iconGear       iconGlobe
  .....###.....  ....#####....
  .##.#sls#.##.  ..##sGsGs##..
  #ss##sls##sl#  .#sGGsGsGGs#.
  #tsssssssssl#  .#GGGsGsGGG#.
  .#tss###ssl#.  #sssssssssss#
  ##ss#...#ss##  #gGGGsGsGGGG#
  #sls#...#sll#  #gGGGsGsGGGG#
  ##ts#...#ss##  #ggGGsGsGGGG#
  .#tss###sss#.  #sssssssssss#
  #ttsssssssss#  .#gggsGsGGG#.
  #tt##tss##st#  .#tggsgsGGs#.
  .##.#tts#.##.  ..##tgtgt##..
  .....###.....  ....#####....
  `)),
  iconFlip: sprite('icon', [ // virar o mapa ao avesso
    '....##.......',
    '...#l#.......',
    '..#ll#######.',
    '.#llllllllm#.',
    '..#mm#######.',
    '...#m#.......',
    '....##.##....',
    '.......#l#...',
    '.#######ll#..',
    '.#lllllllll#.',
    '.#######mm#..',
    '.......#m#...',
    '.......##....',
  ]),
  iconFull: sprite('icon', [ // tela cheia: os quatro cantos
    '.####...####.',
    '#llll#.#llll#',
    '#l###...###l#',
    '#l#.......#l#',
    '#l#.......#l#',
    '.#.........#.',
    '.............',
    '.#.........#.',
    '#m#.......#m#',
    '#m#.......#m#',
    '#m###...###m#',
    '#mmmm#.#mmmm#',
    '.####...####.',
  ]),
  iconTrash: sprite('icon', [ // apagar o progresso
    '....#####....',
    '...#sssss#...',
    '.###########.',
    '#sssssssssst#',
    '.###########.',
    '..#s#s#s#t#..',
    '..#s#s#s#t#..',
    '..#s#s#s#t#..',
    '..#s#s#s#t#..',
    '..#s#s#s#t#..',
    '..#ssssstt#..',
    '...#######...',
  ]),
  // palha: cobre o pé de quem está dentro dele
  nestBowl: sprite('icon', [
    '.#..................#.',
    '#l##..............##m#',
    '#mllm############mmlm#',
    '#omlmmlmmlllmmlmmmmlo#',
    '.#oomlmmmlmmmlmmlmoo#.',
    '..##doomoommoomood##..',
    '....##dddodddodd##....',
    '......##########......',
  ]),
  // a mão carimbada na pedra, o balão de São João e o carrinho cheio de cristal
  'token-pintura': token(['uiSand', 'uiShellLight'], { r: 'hatRedDark', w: 'uiLight' }, [
    '....r.r...',
    'w.r.r.r..w',
    '..r.r.r.r.',
    '..r.r.r.r.',
    'r.rrrrrrr.',
    'rrrrrrrrr.',
    '.rrrrrrrr.',
    '..rrrrrr..',
    'w..rrrrr.w',
    '...rrrr...',
  ]),
  'token-arraial': token(['uiDeep', 'uiHollow'], { r: 'hatRed', R: 'hatRedDark', y: 'uiMid', o: 'uiAmber', g: 'uiLeaf', w: 'uiLight', k: 'uiWoodDark', f: 'uiMid' }, [
    '....yy....',
    '..rryyoo..',
    '.rrwyyooo.',
    'rrrwyyoooo',
    'RRrwyyooog',
    '.gggwwRRR.',
    '..gggwRR..',
    '...kkkk...',
    '....ff....',
    '...fwwf...',
    '....ff....',
  ]),
  'token-mina': token(['uiHollow', 'uiInk'], { c: 'uiWaterLight', C: 'uiWater', w: 'uiLight', b: 'uiWood', B: 'uiWoodLight', k: 'uiWoodDark', s: 'uiStone', t: 'uiStoneDark' }, [
    '...w........',
    '..wcC..w....',
    '..wcC.wcC...',
    '.wwcCCwcCwC.',
    '.wccCCwcCcC.',
    'ssssssssssst',
    '.kBBBBBBBbk.',
    '.kbBBBBBbbk.',
    '..kbbbbbbk..',
    '..tt....tt..',
    '..ss....ss..',
  ]),
  'token-shut': token(['uiStoneDark', 'uiHollow'], { l: 'uiLight', s: 'uiStone' }, [
    '.llll.',
    'll..ll',
    '....ll',
    '...ll.',
    '..ll..',
    '..ss..',
    '......',
    '..ll..',
    '..ll..',
  ]),
  glint1: sprite('icon', ['.....', '..l..', '.lll.', '..l..', '.....']),
  glint2: sprite('icon', ['..l..', '..l..', 'lllll', '..l..', '..l..']),
};
