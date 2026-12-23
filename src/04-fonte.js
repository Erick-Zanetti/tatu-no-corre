/* =====================================================================================================
   4. FONTE, LETREIRO E ÍCONES
   ===================================================================================================== */

// Fonte "Goiva", desenhada para este jogo como letra talhada em madeira: hastes de 2 px, base pesada e pontas
// cortadas sempre na mesma diagonal. O, C, G e Q pendem para a frente e o zero fica em pé, para não se confundirem.
// Cada bloco traz as letras no cabeçalho e o desenho de cada uma na coluna logo embaixo.
const FONT_SHEET = `
  A       B       C       D       E       F       G       H       I
  ..###.  #####.  ..####  #####.  ######  ######  ..####  ##..##  .####.
  .#####  ##..##  .####.  ##..##  #####.  #####.  .####.  ##..##  .###..
  ##..##  ##..##  ##....  ##..##  ##....  ##....  ##....  ##..##  ..##..
  ##..##  #####.  ##....  ##..##  ####..  ####..  ##.###  ######  ..##..
  ######  ##..##  ##....  ##..##  ##....  ##....  ##..##  ##..##  ..##..
  ##..##  ######  ######  #####.  ######  ##....  ######  ##..##  ..###.
  ##..##  #####.  .####.  ####..  #####.  ##....  .####.  ##..##  .####.

  J       K       L       M        N        O       P       Q       R
  ..####  ##..##  ##....  ##...##  ##...##  ..###.  #####.  ..###.  #####.
  ....##  ##.##.  ##....  ###.###  ###..##  .#####  ##..##  .#####  ##..##
  ....##  ####..  ##....  #######  ####.##  ##..##  ##..##  ##..##  ##..##
  ....##  ###...  ##....  ##.#.##  #######  ##..##  ######  ##..##  #####.
  ##..##  ####..  ##....  ##...##  ##.####  ##..##  #####.  #####.  ####..
  ######  ##.##.  ######  ##...##  ##..###  #####.  ##....  .####.  ##.##.
  .####.  ##..##  #####.  ##...##  ##...##  .###..  ##....  ...###  ##..##

  S       T       U       V       W        X       Y       Z
  .####.  .#####  ##..##  ##..##  ##...##  ##..##  ##..##  .#####
  ##..##  #####.  ##..##  ##..##  ##...##  ##..##  ##..##  ######
  ###...  ..##..  ##..##  ##..##  ##...##  .####.  .####.  ...##.
  .####.  ..##..  ##..##  ##..##  ##.#.##  ..##..  ..##..  ..##..
  ...###  ..##..  ##..##  .####.  #######  .####.  ..##..  .##...
  ##..##  ..##..  ######  .####.  ###.###  ##..##  ..##..  ######
  .####.  ..##..  .####.  ..##..  ##...##  ##..##  ..##..  #####.

  0       1       2       3       4       5       6       7       8       9
  .####.  ..##..  .####.  #####.  ...##.  ######  ..###.  ######  .####.  .####.
  ##..##  .###..  ##..##  ....##  ..###.  #####.  .###..  ######  ##..##  ##..##
  ##..##  ####..  ....##  ....##  .####.  ##....  ##....  ....##  .####.  ##..##
  ##..##  ..##..  ..###.  ..###.  ##.##.  #####.  #####.  ...##.  ##..##  .#####
  ##..##  ..##..  .##...  ....##  ######  ....##  ##..##  ..##..  ##..##  ....##
  ######  ######  ######  ######  ...##.  ######  ######  ..##..  ######  ..###.
  .####.  #####.  #####.  #####.  ...##.  #####.  .####.  ..##..  .####.  .###..

  .   ,    !     ?       :   ;    -      +       /       (     )     '    "       ×
  ..  ...  .###  .####.  ..  ...  .....  ......  ....##  ..##  ##..  .##  .##.##  ......
  ..  ...  .###  ##..##  ##  .##  .....  ..##..  ...##.  .##.  .##.  .##  .##.##  ##..##
  ..  ...  .##.  ....##  ##  .##  .....  ..##..  ...##.  ##..  ..##  ##.  ##.##.  .####.
  ..  ...  .##.  ..###.  ..  ...  .####  ######  ..##..  ##..  ..##  ...  ......  ..##..
  ..  .##  ....  ..##..  ..  .##  ####.  ######  .##...  ##..  ..##  ...  ......  .####.
  ##  .##  ##..  ......  ##  .##  .....  ..##..  .##...  .##.  .##.  ...  ......  ##..##
  ##  ##.  ##..  ..##..  ##  ##.  .....  ..##..  ##....  ..##  ##..  ...  ......  ......

  %       &        º     ª
  ##..##  .###...  .##.  .##.
  ##.##.  ##.##..  #..#  ...#
  ...##.  .###...  #..#  .###
  ..##..  .###.##  .##.  #..#
  .##...  ##.###.  ....  .###
  .##.##  ##..##.  ....  ....
  ##..##  .###.##  ....  ....

  ←        →        ↑        ↓
  ...#...  ...#...  ...#...  ..###..
  ..##...  ...##..  ..###..  ..###..
  .######  ######.  .#####.  ..###..
  #######  #######  #######  #######
  .######  ######.  ..###..  .#####.
  ..##...  ...##..  ..###..  ..###..
  ...#...  ...#...  ..###..  ...#...
`;

const readFontSheet = (sheet) => {
  const lines = sheet.split('\n').map((line) => line.trim()).filter(Boolean);
  const blocks = Array.from({ length: lines.length / 8 }, (_, i) => (
    lines.slice(i * 8, i * 8 + 8).map((line) => line.split(/\s+/))
  ));
  return Object.fromEntries(blocks.flatMap(([letters, ...rows]) => (
    letters.map((letter, column) => [letter, rows.map((row) => row[column])])
  )));
};

const FONT = { ...readFontSheet(FONT_SHEET), ...readFontSheet(MORE_LETTERS) };
const LETTER_ADVANCE = 8; // letras e números andam sempre 8 px; o espaço e os sinais estreitos, menos
const NARROW_ADVANCE = {
  ' ': 6, '\u00a0': 6, '.': 4, ',': 5, '!': 6, '¡': 6, ':': 4, ';': 5, '-': 7, '(': 6, ')': 6, "'": 5, '‘': 5, '’': 5, '"': 8,
};

// Acentos: posição a partir do canto da letra e desenho
const MARKS = {
  acute:      { dx: 2, dy: -3, rows: ['.##', '##.'] },
  grave:      { dx: 1, dy: -3, rows: ['##.', '.##'] },
  circumflex: { dx: 0, dy: -3, rows: ['..##..', '##..##'] },
  tilde:      { dx: 0, dy: -4, rows: ['.##..#', '######', '#..##.'] },
  cedilla:    { dx: 1, dy: 7, rows: ['.##', '##.'] },
  ...MORE_MARKS,
};

const COMPOSED = {
  'Á': ['A', 'acute'], 'À': ['A', 'grave'], 'Â': ['A', 'circumflex'], 'Ã': ['A', 'tilde'],
  'É': ['E', 'acute'], 'Ê': ['E', 'circumflex'],
  'Í': ['I', 'acute'],
  'Ó': ['O', 'acute'], 'Ô': ['O', 'circumflex'], 'Õ': ['O', 'tilde'],
  'Ú': ['U', 'acute'],
  'Ç': ['C', 'cedilla'],
  ...Object.fromEntries(Object.entries(MORE_COMPOSED).flatMap(([mark, pairs]) => pairs.split(' ').map(([base, letter]) => [letter, [base, mark]]))),
};

const twinOf = Object.fromEntries(TWINS.flatMap(([letters, shapes]) => [...letters].map((letter, i) => [letter, [...shapes][i]])));

const GLYPH_ASCENT = 4; // espaço reservado para acentos acima da letra

// Junta a letra e o acento num sprite de uma cor só; a cor de verdade entra na hora de escrever
const compileGlyph = (letter, mark) => {
  const glyph = new Raster(LETTER_ADVANCE, 13);
  const stamp = (rows, left, top) => rows.forEach((row, y) => [...row].forEach((dot, x) => {
    if (dot === '#') glyph.set(left + x, top + y, 1);
  }));
  stamp(FONT[twinOf[letter] ?? letter], 0, GLYPH_ASCENT);
  if (mark) stamp(MARKS[mark].rows, MARKS[mark].dx, GLYPH_ASCENT + MARKS[mark].dy);
  return glyph;
};

const GLYPHS = Object.fromEntries([
  ...[...Object.keys(FONT), ...Object.keys(twinOf)].map((letter) => [letter, compileGlyph(letter)]),
  ...Object.entries(COMPOSED).map(([letter, [base, mark]]) => [letter, compileGlyph(base, mark)]),
]);

const advanceOf = (letter) => NARROW_ADVANCE[letter] ?? (GLYPHS[letter] ? LETTER_ADVANCE : wideLetterOf(letter)?.step ?? LETTER_ADVANCE);
const formatScore = (score) => String(score).padStart(5, '0');

// Nos ícones só o miolo é desenhado; o contorno de 1 px é fechado aqui
const outlined = (rows) => {
  const at = (x, y) => rows[y]?.[x] ?? '.';
  const touches = (x, y) => [at(x - 1, y), at(x + 1, y), at(x, y - 1), at(x, y + 1)].some((dot) => dot !== '.');
  return Array.from({ length: rows.length + 2 }, (_, row) => Array.from({ length: rows[0].length + 2 }, (_, column) => {
    const x = column - 1, y = row - 1;
    return at(x, y) !== '.' ? at(x, y) : touches(x, y) ? '#' : '.';
  }).join(''));
};

// Tecla em relevo com uma letra ou seta da fonte no topo. A barra de espaço é mais larga e traz só o risco dela
const SPACE_SIGN = ['...............', '...............', '#.............#', '#.............#', '###############'];
const keycap = (symbol, width = 15) => {
  const line = (edge, tone) => `${edge}${tone.repeat(width - edge.length * 2)}${[...edge].reverse().join('')}`;
  const rows = [
    line('..', '#'), line('.#', 'l'), ...Array(8).fill(`#m${'l'.repeat(width - 3)}#`),
    line('#', 'm'), line('#', 'd'), line('#', 'd'), line('.#', 'd'), line('..', '#'),
  ];
  const sign = symbol === '␣' ? SPACE_SIGN : FONT[symbol], left = Math.floor((width + 1 - sign[0].length) / 2);
  return rows.map((row, y) => [...row].map((dot, x) => (sign[y - 2]?.[x - left] === '#' ? '#' : dot)).join(''));
};

// Botões do controle: redondos, em três tons, da luz à sombra, com a letra ou o símbolo no meio; e o direcional com um braço aceso
const PAD_SIGNS = {
  A: FONT.A, B: FONT.B,
  cross: ['##...##', '###.###', '.#####.', '..###..', '.#####.', '###.###', '##...##'],
  ring: ['..###..', '.#####.', '##...##', '##...##', '##...##', '.#####.', '..###..'],
  menu: ['.......', '#######', '.......', '#######', '.......', '#######', '.......'],
};
const padButton = (sign, [light, face, dark]) => {
  const rows = PAD_SIGNS[sign], left = Math.floor((15 - rows[0].length) / 2);
  return Array.from({ length: 15 }, (_, y) => Array.from({ length: 15 }, (_, x) => {
    const far = Math.hypot(x - 7, y - 7);
    if (far > 7.5) return '.';
    if (far > 6.4 || rows[y - 4]?.[x - left] === '#') return '#';
    return y > 10 ? dark : y < 3 ? light : face;
  }).join(''));
};
const crossPad = (side) => outlined(Array.from({ length: 13 }, (_, y) => Array.from({ length: 13 }, (_, x) => {
  if (Math.abs(x - 6) > 2 && Math.abs(y - 6) > 2) return '.';
  return (x - 6) * side > 2 ? 'm' : y > 10 ? 't' : 's';
}).join('')));

// Letreiro no espírito das capas de cordel: talhos de goiva entram pela esquerda e a cor desce do creme ao telha
const LOGO = [
  '.............................#########################.........................###########................#############......................###############.............#############................#############..',
  '..................#################################################...#####################..............##############################################################################.....########################.',
  '.................#############lllllllllllllllllllllll###########################lllllllll###............###lllllllllll########################lllllllllllll###############lllllllllll##....############lllllllllll###',
  '................###lllllllllllllllllllllllllllllllllllllllllllllll#####lllllllllllllllllll###..........###lllllllllllllllllllllllllllllllllllllllllllllllll####lllllllllllllllllllll###....##llllllllllllllllllllll##',
  '...............###llllllllllllllllllllllllllllllllllllllllllllllll####lllllllllllllllllllll##.........###llllllllllllllllllllllllllllllllllllllllllllllllll####lllllllllllllllllllll###...###llllllllllllllllllllll##',
  '...............##llllllllllllllllllllllllllllllllllllllllllllllllll###lllllllllllllllllllll###........##llllllllllllllllllllllllllllllllllllllllllllllllll#####llllllllllllllllllll###....####llllllllllllllllllll###',
  '..............###lllllllllllllllllllllllllllllllllllllllllllllllll###lllllllllllllllllllllll##.......###llllllllllllllllllllllllllllllllllllllllllllllllll#####llllllllllllllllllll###...#####lllllllllllllllllll####',
  '.............###llllllllllllllllllllllllllllllllllllllllllllllllll###lllllllllllllllllllllll##.......###llllllllllllllllllllllllllllllllllllllllllllllllll#####lllllllllllllllllll###....#####lllllllllllllllllll###.',
  '.............##lllllllllllllllllllllllllllllllllllllllllllllllllll##llllllllllllllllllllllll##......###llllllllllllllllllllllllllllllllllllllllllllllllll######mmmmmllllllllllllll###....#####mmmmmlllllllllllll####.',
  '............###llllllllllllllllllllllllllllllllllllllllllllllllll###llllllllllllllllllllllll###.....###llllllllllllllllllllllllllllllllllllllllllllllll#########llllllllllllllllll##.....#####llllllllllllllllll###..',
  '...........###lllllllllllllllllllllllllllllllllllllllllllllllllll##llllllllllllllllllllllllll##.....###mmmmmmmlllllllllllllllllllllllllllllllllllll#############lllllllllllllllll###.....#####lllllllllllllllll####..',
  '...........##mmmmmmmmlllllllllllllllllllllllllllllllllllllllllll###llllllllllllllllllllllllll##....###lllllllllllllllllllllllllllllllllllllllllllllll##########llllllllllllllllll###......####llllllllllllllll####...',
  '..........#####lllllllllllllllllllllllllllllllllllllllllllllllll##mmmmmllllllllllllllllllllll##....###llllllllllllllllllllllllllllllllllllllllllllllllll#######mmmmmmmmllllllllll##.......####mmmmmmmmllllllll###....',
  '..........###########llllllllllllllllllllllllllllllllllllllllll###mmmmmmmmmmmmmllllllllllllll###...###mmmmlllllllllllllllllllllllllllllllllllllllllllll########lllllllllllllllll###.......######llllllllllllll###....',
  '.........######mmmmllllllllllllllllllllllllllllllllllllllllllll##llllllllllllll##lllllllllllll#########mmmmmmmmmmmmmlllllllllllllllllllllllllllllllllll########lllllllllllllllll###.......##########llllllllll##.....',
  '.........###mmmmmmmmmmmmmmmmllllllllllllllllllllllllllllllllll###lllllllllllll###lllllllllllll#############mmmmlllllllllllllllllllllllllllllllllllllll#########mmmmmmmmmllllllll##........#######mmmmmmmmllll###.....',
  '.........##mmmmlllllllll##mmmmlllllllllllllllll##mmmmlllllllll##mmmmmmmlllllll###mmmmmmmllllll#########llllllllllllllllllllllllllllllll####lllllllllll##########mmmmmmmmmmmmmmm###........###mmmmmmmmmmmmmmmm###.....',
  '........###lllllllll#####llllllllllllllllllllll######lllllllll##mmmmmmmmmmmmm####mmmmmmmmmmmmm######mmmmmmmmmlllll#mmmmmmmmmmllllllllll#########mmmmm###...##########mmmmmmllll###........###mmmmmmmlllllllll##......',
  '........###mmmmmm########mmmmmmmmmmmmmlllllllll########mmmmmm###mmmmmmmllllll####mmmmmmmllllll######mmmmmmmmmm#####mmmmmmmmmmmmmmmmmmmm##########mmmm###...######llllllllllllll##.........###llllllllllllllll##......',
  '.......###mmmmm##########mmmmmmmmmmmmmmmmmmmmmm#########mmmmm##lllllllllllll#####lllllllllllll#####mmmmmmmm########mmmmmmmmmmllllllllll###########mm###....###mmmmmmmmmmmmlllll##........####mmmmmmmmmmmmllll##......',
  '.......###mmm############mmmmmmmmmmmllllllllll###########mmm#####mmmmmmmmmmm#####mmmmmmmmmmmmmm####lllll##########llllllllllllllllllll#############m###....###mmmmmmmmmmmmmmmmm##........#####mmmmmmmmmmmmmm###......',
  '.......####################mmmmmllllllllllllll#############m#########mmmmmm######mmmmmmmmmmmmmm####mmm############mmmmmmmmmmmmmmmmllll################.....##mmmmmmmmmllllllll###........############mmmmmmm###......',
  '......###########################mmmmmmmmmmmmm###################mmmmmmmmmm#######mmmmmmmmmmmmm###m###############mmmmmmmmmmmmmmmmmmmm################....###mmmmmmmmlllllllll###........########mmmmmmmllll##.......',
  '......#######################ddddmmmmmmmmmmmm################mmmmmmmllllll########mmmmmmmllllll#####################mmmmmmmmmmmmmlllll###############.....######mmmmmmmmmmmmmm##.........####mmmmmmmmmmmmmmm##.......',
  '......#############..####mmmmmmmmmmmmmmllllll################mmmmmmmmmmmmm########mmmmmmmmmmmmm##############################mmmmmmmm###.....########....################mmmmm##.........##dddddmmmmmmmmmmm###.......',
  '......##########.....###mmmmmmmmmllllllllllll###############ddddddmmmmmmm#########ddddddmmmmmmm#########################mmmmmmmmmmmmm###......######.....###########mmmmmmmmmm##........###mmmmmmmmmmmmmmmm###.......',
  '......########.......###mmmmmmmmmmmmmmmmmmmmm##################mmmmmmmmmm#########mmmmmmmmmmm#######################ddddddddmmmmmmmmm##........#####.....######mmmmmmmmmmmmmm###........###mmmmmmmmmmmmmm####........',
  '.......#####.........######ddddddmmmmmmmmmmm########################mmmm##########mmmmmmm#######################mmmmmmmmmmmmmmmmmmmm###.........###......###mmmmmmmmmmmmmmmmm###.......###mmmmmmmmmm#########........',
  '....................##################mmmmmm####################mmmmmmmm##########mmmmmmmmmmm###################mmmmmmmmmmmmmmmmmmmm###..................###dddddddmmmmmmmmmm##........###ddddddmmmmmm######.........',
  '....................############mmmmmmmmmmmm################ddddddmmmmm#####dddddddmmmmmmmmmmmmm################mmmmmmmmmmmmmmmmmmmm##...................###mmmmmmmmmmmmmmmmm###......###mmmmmmmmmmmmmmmm###.........',
  '....................#######dddddmmmmmmmmmmmm##############mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm################dddddddddddmmmmmmmmm##..................####mmmmmmmmmmmmmmllll##.....###mmmmmmmmmmmmmmllll##.........',
  '....................###ddddddddddddmmmmmmm###############mmmmmmmmmmmmmmmmmmmmmmmmmmmllllllllllll##################mmmmmmmmmmmmmmmmm###..................#####dddddddmmmmmmmmmm##....###dddddddmmmmmmmmmmmm##.........',
  '....................###ddddmmmmmmmmmmm###################ddddddmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm########################mmmmmmmmmmm###..................###########ddddddddddd########ddddddddddddddddddd###.........',
  '..............#########mmmmmmmmmmmmmmmmmm###############dddddddddddddddmmmmmmmmmmmmmmmmmmmmmmmmm####################ddddddddddmmmmm##...................#######dddddmmmmmmmmmmm######dddddmmmmmmmmmmmmmmm###.........',
  '.........#####mmmmm####ddddddddddmmmmmmmmmm#############ddddddmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm################dddddddddddddddmmmm##...................####mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm###..........',
  '...#######mmmmmmmmm######dddddddddddddddddd############mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm###############ddddddmmmmmmmmmmmmm##...................####ddddddddddddddmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm###..........',
  '...........#####################dddddmmmmm###############ddddddddddddmmmmmmmmmmmmmmmmmmmmmmmmmmmm################ddddmmmmmmmmmmmmm###...................####dddddddddddddddddddddddddddddddddddmmmmmmmm###...........',
  '...................#######mmmmmmmmmmmmmmmm########################ddddddddddddddddddddddddddddddd#########################dddddddd###...................#####ddddddddddmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm####...........',
  '...................###ddddddddddddmmmmmmmm##################ddddddddddmmmmmmmmmmmmmmmmmmmmmmmmmmm##################ddddddddddddddd##....................#####ddddddmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm###............',
  '...................##ddddddddddddddddddddd###########ddddmmmmmmmmmmmmmmmmm######ddddmmmmmmmmmmmmm#############ddddddddddddmmmmmmmm###...................#####dddddddddddddddddddddddddddddddddddddddd####............',
  '.......##############dddddddddddddmmmmmmmmm#########ddddddddddddddddd###########ddddddddddddddddd############dddddmmmmmmmmmmmmmmmmm##...................#####ddddddddddddddddddddddddddddddddddddddd####.............',
  '.#######ddddddddd###dddddddmmmmmmmmmmmmmmmm########ddddddddddddddddd#############dddddddddddddddd############ddddddddddddddddmmmmmm##...................######dddddddddddddddddmmmmmmmmmmmmmmmmmmmmm####.............',
  '........####ddddd##dddddddddddddddddddddddd########ddddddddddddddddd#############ddddddddddddddddd##########ddddddddddddddddddddddd##...................######dddddddddddddmmmmmmmmmmmmmmmmmmmmmmmm####..............',
  '............#######dddddddddddddddddddddddd#######dddddddddmmmmmmmm##############ddddddddddmmmmmmmm########ddddddddddddddddmmmmmmmm###...................######dddddddddddddddddddddddddddddddddd#####...............',
  '...............###dddddddddddddddddddddddddd#####dddddddddddddddddd##############dddddddddddddddddd######dddddddddddddmmmmmmmmmmmmmm###..................########dddddddddddddddddddddddddddddd#######...............',
  '..............###ddddddddddddddmmmmmmmmmmmmmm###ddddddddddddddddddd##############ddddddddddddddddddd####ddddddddddddddddddddddddddddd##..................##########dddddddddddddddddddddddddd########................',
  '.............###ddddddddddddddddddddddddddddd##dddddddddddddddddddd##############dddddddddddddddddddd##dddddddddddddddddddddddddddddd##..................###########dddddddddddddddddddddddd########.................',
  '.............##dddddddd################ddddddd###########dddddddddd#########################dddddddddd########dddddddddddddddd#########...................############dddddddddddddddddddd##########.................',
  '............###########################################################################################################################...................#########################################..................',
  '............##########d###d###d###d###############d###d###########################d###d###d###############d###################d###d###.....................#######################################...................',
  '...........#######d###d###d###d###d###d###d#######d###d###d###d###d###############d###d###d###d###d#######d###d###d###d###d###d###d###......................##########d###d###d###d###d#########.....................',
  '...........#######d###d###d###d###d###d###d#######d###d###d###d###d###############d###d###d###d###d#######d###d###d###d###d###d###d##.........................########d###d###d###d###d#######.......................',
  '...........#######d###################d###d###############d###d###d###########################d###d###########d###d###d###d##########...........................######d###d###d###d###d#####.........................',
  '...........#########################################################################################################################.............................##########################..........................',
  '............##########..............#########....####################################################......################################.....#########################################...####################.....',
  '................................................############################################...............######################################################################################################....',
  '................................................##llllllll######lllllll##########llllllll####............####lllllllllll##########llllllll#######lllllllllllllll#######lllllllllllllll#######llllllllllllllllll##....',
  '............................######################llllllll#####llllllll#########lllllllllll###..........####llllllllllll#########lllllllllll#####lllllllllllllllll#####lllllllllllllllll#####llllllllllllllllll##....',
  '..............##########lllllllllllllllllllllll###lllllllll####llllllll#######llllllllllllll##.........###lllllllllllll########llllllllllllll####llllllllllllllllll####llllllllllllllllll####lllllllllllllllll###....',
  '..........................#####llllllllllllllll###lllllllll####lllllll#######lllllllllllllll##........###llllllllllllll#######lllllllllllllll####llllllllllllllllll####llllllllllllllllll####lllllllllllllllll###....',
  '...............................####################mmmllllll###mmmllll######llllllllllllllll##.......###llllllllllllll#######mmmlllllllllllll####llllllllllllllllll####llllllllllllllllll####mmmmmlllllllllll###.....',
  '...............................................#######llllll###llllll######lllllll####llllll##......###mmmmmmlllllllll######lllllll####llllll###lllllll#####lllllll###mmmmmmm#####mmmmmmm###lllllll#####lllll###.....',
  '....................###############################mmmmmlllll##mmmmmm#####mmmmmmmm####mmmmmm##......##llllllll####lll######mmmmmlll####mmmmmm###mmmmmmm#####mmmmmmm###lllllll#####lllllll###mmmmmmm############......',
  '...............######mmmmmmmmmmmmmmmmmmmmmmmmm###mmmmmmmmmmmm##mmmmmm#####mmmllll#####mmmlll##.....###mmmmmmm##############mmmmmmm#####mmmmmm###llllll######llllll####mmmmmm######mmmmmm####mmmmmmmmllllll#####......',
  '#########mmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmmm####mmmllllllllll#mmmlll####mmmmmmm#####mmmmmmm##.....##mmmmmmm##############mmmllll#####mmmllll###mmmmmm#####mmmmmmm####mmmmmm#####mmmmmmm####mmmlllllllllll####.......',
  '..............######mmmmmmmmmmmmmmmmmmmmmmmmm####mmmmmmmmlllll#mmmmmm####mmmmmm######mmmmmmm##....####mmmmm###############mmmmmm######mmmmmmm###mmmmmmmmmmmmmmmmm#####mmmmmllllllllllll######mmmmmmmlllll#####.......',
  '....................############################mmmmmm#mmmmmmmmmmmmm####mmmmmmm######mmmmmm###....######mmm##############mmmmmmm######mmmmmm####mmmmmmllllllllll#####mmmmmmmmmmmmmmmmm#########mmmmmmmmmm####........',
  '.............................................###mmmmmm#mmmmmmmmlllll####mmmmmm######mmmmmmm###....####dddd###############mmmmmm######mmmmmmm#######mmmmmmmmmmmm######dddddmmmmmmmmmmm########mmmmmmmmlll###..........',
  '.............................................###mmmmmm##mmmmmmmmmmmm####dddddd######dddddd###.....##mmmmmm###############mmmmmm######mmmmmm######ddddmmmmmmmmm########mmmmmmmmmmmmmm#######mmmmmm############........',
  '.............................................###dddddd##dddddddmmmmm####mmmmmm#####mmmmmmm###....###ddddmmm#######ddd####dddddd#####ddddddd####mmmmmm##mmmmmmmm#########ddd##dddmmmmm######dddddd#############.......',
  '....................############################mmmmmm###mmmmmmmmmmm####dddddd####ddddmmm###.....###ddddddddmmmmmmmm#####mmmmmm####mmmmmmm#####dddddd##ddddmmmm#######ddddd##dddddddd######mmmmmmmmmmmmmmmmm##.......',
  '............########dddddddddddddddddddddddd###dddddd####ddddddmmmm#####ddddddddmmmmmmmmm###.....###mmmmmmmmmmmmmmmm#####dddddddmmmmmmmmmm####ddddddd###dddddddd####dddmmmm###dddmmmmm####dddddmmmmmmmmmmmm###.......',
  '......................######dddddddddddddddd###ddddddd####ddddddddd#####ddddmmmmmmmmmmmm###......###ddddddddmmmmmmm######dddddddddddddddd#####dddmmmm###dddmmmmm####ddddddd###dddddddd####dddddddddddddddd####.......',
  '............................###################ddddddd####dddddmmmm######ddddddddddmmm#####......####dddddddddddddd#######dddddmmmmmmmm#######ddddddd####dddddddd###ddddddd####dddddddd###dddddmmmmmmmmmmm###........',
  '............................................##dddddddd#####dddddddd######dddddddddddd#####.......####ddddddmmmmmmm########dddddddddddd#######dddddddd####dddddddd##dddddddd####dddddddd###ddddddddddddddd####........',
  '...........................................###dddddddd#####dddddddd########dddddddd#######.......######ddddddddddd##########dddddddd#########ddddddddd###dddddddd##ddddddddd###dddddddd###ddddddddddddddd###.........',
  '...........................................##############################################........##########################################################################################################..........',
  '...........................................#############################################..........##################...####################################################################################..........',
  '...........................................###########################################............#################....################...################################################################...........',
  '...........................................#########################...##############..............################.....##############....################################################################...........',
  '............................................##########...##########......##########..................#############........##########.......##############################################################............',
];

const UI_SPRITES = {
  logo: sprite('ui', LOGO),
  iconSoundOn: sprite('ui', outlined([
    '.....l.......',
    '....ll...mm..',
    '...lll....mm.',
    'llllll.mm..mm',
    'mlllll..mm.mm',
    'mlllll..mm.mm',
    'mlllll..mm.mm',
    'mmllll.mm..mm',
    '...mll....mm.',
    '....ml...mm..',
    '.....m.......',
  ])),
  iconSoundOff: sprite('ui', outlined([
    '.....l.......',
    '....ll.......',
    '...lll.......',
    'llllll##d###d',
    'mlllll##dd#dd',
    'mlllll###ddd#',
    'mlllll##dd#dd',
    'mmllll##d###d',
    '...mll.......',
    '....ml.......',
    '.....m.......',
  ])),
  iconRestart: sprite('ui', outlined([
    '........l......',
    '........ll.....',
    '....lllllll....',
    '..llllllllll...',
    '.llllllllll....',
    '.llll...ll.....',
    'mlll....l......',
    'mll............',
    'mll........lll.',
    'mll........lll.',
    'mlll......llll.',
    '.mlll....llll..',
    '.mmllllllllll..',
    '..mmllllllll...',
    '....mmmmm......',
  ])),
  iconRoll: sprite('ui', outlined([
    '....lllll....',
    '..lllllllll..',
    '.lllllllllll.',
    '.llll###llll.',
    'mllll###lllll',
    'mllll###lllll',
    'mll#######lll',
    'mmll#####llll',
    'mmlll###lllll',
    '.mmlll#llllm.',
    '.dmmlllllmmm.',
    '..ddmmmmmmm..',
    '....ddddd....',
  ])),
  iconJump: sprite('ui', outlined([
    '.....l.....',
    '....lll....',
    '...lllll...',
    '..lllllll..',
    '.lllllllll.',
    'lllllllllll',
    '...mllll...',
    '...mllll...',
    '...mmmmm...',
  ])),
  iconPause: sprite('ui', outlined([
    '.ll###lll',
    'mll###mll',
    'mll###mll',
    'mll###mll',
    'mll###mll',
    'mll###mll',
    'mll###mll',
    'mll###mll',
    'mll###mll',
    'mll###mll',
    'mmm###mm.',
  ])),
  // ovos secretos no placar: falta, o faro acusa um por perto, está com o tatu agora, já salvo
  slotEmpty: sprite('icon', ['..####...', '.#hhhh#..', '#hhhhhh#.', '#hhhhhh#.', '#hhhhhh#.', '#hhhhhh#.', '#hhhhhh#.', '.#hhhh#..', '..####...']),
  slotCall: sprite('icon', [
    '..####...', '.#mmmm#..', '#mmhhmm#.', '#mhhhhm#.', '#mhhhhm#.', '#mhhhhm#.', '#mmhhmm#.', '.#mmmm#..', '..####...',
  ]),
  slotNow: sprite('icon', ['..####...', '.#mllm#..', '#mmllmm#.', '#dmmmmm#.', '#mmddmm#.', '#mmmmmd#.', '#ommmmo#.', '.#oooo#..', '..####...']),
  slotFull: sprite('icon', ['..####...', '.#GGGG#..', '#gGGGGG#.', '#dgGGGG#.', '#ggddGG#.', '#gggggd#.', '#gggggg#.', '.#gggg#..', '..####...']),
  iconFlag: sprite('icon', [ // bandeirinha do mapa
    '.##..........', '#lS#.........', '#mb######....', '#mb#dddd###..', '#mb#odddooo#.', '#mb#oddooomm#', '#mb#oooommm#.', '#mb#ooommm#..',
    '#mb#oommm#...', '#mb#ommmmm#..', '#mb########..', '#mb#.........', '#kb#.........', '#kb#.........', '.##..........',
  ]),
  keyLeft: sprite('ui', keycap('←')),
  keyRight: sprite('ui', keycap('→')),
  keyUp: sprite('ui', keycap('↑')),
  keyDown: sprite('ui', keycap('↓')),
  keySpace: sprite('ui', keycap('␣', 31)),
  keyM: sprite('ui', keycap('M')),
  keyP: sprite('ui', keycap('P')),
  padA: sprite('uiVereda', padButton('A', 'lmd')),
  padB: sprite('uiTatu', padButton('B', 'rrR')),
  padCross: sprite('uiVereda', padButton('cross', 'Bbb')),
  padRing: sprite('uiTatu', padButton('ring', 'rrR')),
  padLowB: sprite('ui', padButton('B', 'llm')),
  padRightA: sprite('ui', padButton('A', 'llm')),
  padMenu: sprite('icon', padButton('menu', 'lss')),
  padLeft: sprite('icon', crossPad(-1)),
  padRight: sprite('icon', crossPad(1)),
};

// Todos os desenhos do jogo num catálogo só. O tatu entra com a roupa inicial, a mesma de EMPTY_PROFILE
const SPRITES = {
  ...dressedHero({ hat: 'none', neck: 'red' }), ...peekOut({ neck: 'red' }), ...OBSTACLE_SPRITES, ...SKY_SPRITES,
  ...ANIMAL_SPRITES, ...CRITTER_SPRITES, ...ITEM_SPRITES, ...ICON_SPRITES, ...EXTRA_ICONS, ...MAP_SPRITES, ...UI_SPRITES,
};

// Cada bioma põe no catálogo os desenhos dele. No lugar da imagem pode vir uma função que a faz: ela só é chamada na primeira
// vez em que o desenho aparece, para o jogo abrir na hora. Pintar um dos grandes no meio da corrida daria um tranco: eles ficam numa
// lista de espera e são feitos antes de a fase deles abrir (veja paintNextPicture)
const BIG_DRAWING = 9000; // pontos
const awaitedSprites = new Set();
const addSprites = (drawings) => Object.entries(drawings).forEach(([name, drawing]) => {
  if (name in SPRITES) throw new Error(`Já existe um desenho chamado "${name}"`);
  let ready = typeof drawing === 'function' ? null : drawing;
  const paint = () => { awaitedSprites.delete(name); ready = drawing(); return ready; };
  if (!ready && drawing.width * drawing.height >= BIG_DRAWING) awaitedSprites.add(name);
  Object.defineProperty(SPRITES, name, { enumerable: true, get: () => ready ?? paint() });
});


