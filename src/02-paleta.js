/* =====================================================================================================
   2. PALETA E PIXELS
   ===================================================================================================== */

const always = (hex) => [hex, hex, hex, hex]; // cor que não muda com a hora do dia

// Cada cor em 4 horas do dia: [dia, entardecer, noite, amanhecer]. O jogo mistura as vizinhas para fazer a transição.
const PALETTE = deepFreeze({
  // contorno e branco
  ink:              ['#231a2b', '#1f1230', '#050916', '#1e1833'],
  white:            ['#fffbef', '#ffe9d6', '#d6e4fa', '#fff0e6'],
  // céu, do topo (0) ao horizonte (5)
  sky0:             ['#2b8fc4', '#31205f', '#050a1c', '#2f4a86'],
  sky1:             ['#3fabd0', '#5b2f7d', '#081430', '#5a63a3'],
  sky2:             ['#66c5d8', '#97418a', '#0d2146', '#8f7fb5'],
  sky3:             ['#97dbdc', '#d65a78', '#13305c', '#c998b5'],
  sky4:             ['#c9ecd9', '#f4865c', '#1b4370', '#f0b3a2'],
  sky5:             ['#f6f3cf', '#ffc163', '#2a5c80', '#fddc9f'],
  // astros
  sunCore:          ['#fffbe0', '#fff0b8', '#fff0b8', '#fff6d0'],
  sun:              ['#ffe58a', '#ffcf6e', '#ffcf6e', '#ffe09a'],
  moonLight:        always('#fdf6dc'),
  moon:             ['#dcdcd8', '#dcd0d4', '#cfe0ea', '#dcd6dc'],
  moonDark:         ['#a9b6cc', '#a596b8', '#8fa9c6', '#a9a4c4'],
  star:             ['#fffbef', '#ffe9d6', '#f2f8ff', '#fff0e6'],
  starDim:          ['#97dbdc', '#d65a78', '#6f97c4', '#c998b5'],
  // nuvens
  cloudLight:       ['#fffdf2', '#ffc9a3', '#33567f', '#ffe3cf'],
  cloud:            ['#e2f2ea', '#e58a8c', '#234368', '#e6b8ba'],
  cloudDark:        ['#b7dbe0', '#a85a92', '#183252', '#b392b5'],
  // chapadões ao longe (azulados) e cachoeira
  farLight:         ['#bcd6d6', '#c96a86', '#1d3f63', '#bfa0b8'],
  far:              ['#9bbccb', '#a04f80', '#163355', '#a187ac'],
  farDark:          ['#7fa2bb', '#7d3f76', '#102748', '#84709c'],
  waterfall:        ['#f4fbf4', '#ffd6b0', '#6fa3bd', '#ffe9dc'],
  // névoa no pé das serras e verde lavado dos morros de trás
  haze:             ['#d8ecd9', '#ee8f74', '#24527a', '#e8bdb3'],
  mist:             ['#c2dfae', '#dc7d70', '#205569', '#cfb0ac'],
  // morros e veredas
  hillLight:        ['#acd08c', '#c06a68', '#1d5260', '#ad989a'],
  hill:             ['#82b57f', '#934966', '#154053', '#8a7c8c'],
  hillDark:         ['#5f9775', '#6d385f', '#0f3044', '#6b647f'],
  // árvores e buritis (silhuetas do plano médio)
  treeLight:        ['#8bc872', '#b06a60', '#24645f', '#a09f92'],
  tree:             ['#5aa16a', '#80465d', '#184a54', '#767d86'],
  treeDark:         ['#3e7f69', '#5b3556', '#0f3444', '#566078'],
  // ipê-amarelo
  ipeLight:         ['#ffe75a', '#ffc863', '#b3bd80', '#ffe08a'],
  ipe:              ['#f9c43c', '#f2934a', '#7a9a78', '#f0bd6e'],
  ipeDark:          ['#d99a30', '#c2624a', '#45706c', '#c8926a'],
  // capim dourado (campo próximo)
  fieldLight:       ['#f8e694', '#f5a862', '#2f6a68', '#eccb98'],
  field:            ['#e9cc6c', '#d58054', '#23525a', '#cda584'],
  fieldDark:        ['#c9a552', '#a55a54', '#1a3f4c', '#a68078'],
  // luzinhas do campo: de dia somem no tom do capim, à noite acendem
  spark:            ['#e9cc6c', '#d58054', '#6ff09c', '#cda584'],
  // chão: capim da borda, terra vermelha e fundo das tocas
  grassLight:       ['#c8e070', '#e0a85a', '#3f8470', '#c8c288'],
  grass:            ['#86b84c', '#a8744e', '#2a6262', '#93a070'],
  grassDark:        ['#4f8a48', '#754e50', '#1b4652', '#667866'],
  soilLight:        ['#de7b4e', '#bd5442', '#3c4272', '#bd6e5e'],
  soil:             ['#c25a3a', '#9b4043', '#2d325f', '#9d5551'],
  soilDark:         ['#983f36', '#73304a', '#21254f', '#7a4050'],
  soilDeep:         ['#6d2d34', '#502344', '#161a3d', '#573049'],
  burrow:           ['#4a212f', '#381837', '#0d1130', '#3d2340'],

  // cupinzeiros; "glow" some no tom da terra de dia e acende de verde à noite
  moundLight:       ['#eba36a', '#f59662', '#4f6690', '#dfa086'],
  mound:            ['#bd6541', '#b4524b', '#33466f', '#ac6a62'],
  moundDark:        ['#7f3c3b', '#78354b', '#202e55', '#754854'],
  glow:             ['#7f3c3b', '#96483f', '#7dffa0', '#8a6a58'],
  glowCore:         ['#5c2b35', '#7a3a3a', '#e8ffd2', '#6e5a50'],
  // gravatá (bromélia espinhosa)
  leafLight:        ['#a4de78', '#cfb060', '#70c4a0', '#b2c884'],
  leaf:             ['#45a164', '#76744f', '#318280', '#5f9470'],
  leafDark:         ['#256a5c', '#4a4a52', '#1a4a5c', '#3c6664'],
  bloom:            ['#ff5f8a', '#ff5a76', '#c0609e', '#ff7494'],
  bloomCore:        ['#ffd24a', '#ffd24a', '#e0c08a', '#ffdc7a'],
  // pedras de quartzito
  rockLight:        ['#e2dfe6', '#f0a89a', '#7f93bc', '#e0bec4'],
  rock:             ['#a5a3bb', '#a87488', '#55688f', '#a48aa2'],
  rockDark:         ['#696891', '#704a72', '#38466f', '#6f5c80'],
  // troncos secos e cogumelo orelha-de-pau
  logLight:         ['#d3a688', '#dc946e', '#66789c', '#cf9f8c'],
  log:              ['#946658', '#8f5254', '#41517a', '#906660'],
  logDark:          ['#5a3e48', '#58304a', '#29355c', '#5a4252'],
  fungus:           ['#ff9d42', '#ff9048', '#d08a72', '#ffa866'],

  // tatu-bola: aqui o casco e a pele só dizem quanto a cor muda em cada hora; a cor de cada casco se troca em SHELL_COLORS,
  // no guarda-roupa (seção 3). A da boca, aqui mesmo
  shellLight:       ['#f6c983', '#ffc07c', '#93a9c0', '#f3c79c'],
  shell:            ['#cf8a4e', '#cc7a52', '#5d769c', '#c48a6a'],
  shellDark:        ['#8d5239', '#884a4d', '#394f7a', '#875a5c'],
  skin:             ['#ffdcb4', '#ffc89c', '#b4c4dc', '#fdd8bc'],
  skinDark:         ['#e0a284', '#d8887c', '#7c8db4', '#d6a094'],
  mouth:            ['#a62447', '#a01f48', '#742a66', '#a02c50'],
  // pano do pescoço, do mesmo jeito: a cor de cada um se troca em NECKS. Cor principal e segunda cor, cada uma com a sua dobra
  scarf:            ['#e83a4e', '#e8344c', '#b0407c', '#e2465a'],
  scarfDark:        ['#a62447', '#a01f48', '#742a66', '#a02c50'],
  scarfAlt:         ['#fff0dc', '#ffdcc0', '#c4cde0', '#ffe6d6'],
  scarfAltDark:     ['#e0a89c', '#d08c8c', '#8088b4', '#d6a4a4'],
  // chapéus: palha, couro, vermelho, dourado, lã, pompom e pétala roxa
  hatStrawLight:    ['#ffeaa0', '#ffd68e', '#d5d8ae', '#ffe6b1'],
  hatStraw:         ['#e8bd5c', '#f0ae58', '#aaa583', '#e9bf7c'],
  hatStrawDark:     ['#b0793a', '#b96b3b', '#6e6a74', '#b27e58'],
  hatLeatherLight:  ['#c98550', '#cf784e', '#8a7694', '#c98a6a'],
  hatLeather:       ['#96502f', '#9e4332', '#5c4664', '#985748'],
  hatLeatherDark:   ['#5f3027', '#6e1f2a', '#332849', '#65343a'],
  hatRedLight:      ['#ff7d68', '#f97864', '#bf7897', '#f8887c'],
  hatRed:           ['#e03c46', '#d63b49', '#a13f71', '#d74c5a'],
  hatRedDark:       ['#97233f', '#981a40', '#63235b', '#952d4c'],
  hatGoldLight:     ['#fff3a8', '#ffde94', '#f1ebb4', '#ffeeb7'],
  hatGold:          ['#ffc93a', '#ffbf3d', '#d6ba74', '#fecf6a'],
  hatGoldDark:      ['#c77d22', '#cd7429', '#8a6f66', '#c7864b'],
  hatWoolLight:     ['#7cc4ea', '#999cc4', '#6fa8e0', '#8bb0d0'],
  hatWool:          ['#3a82c4', '#5b59a4', '#2f68b4', '#4b70a9'],
  hatWoolDark:      ['#25508f', '#432c79', '#1c3c80', '#34447d'],
  hatPompom:        ['#c3d8e8', '#d8b0b8', '#93abd6', '#cdc0cc'],
  hatPetal:         ['#b26ae0', '#b754c1', '#7863d2', '#b366c1'],

  // carcará
  birdLight:        ['#a88672', '#c08068', '#8499c8', '#aa8580'],
  bird:             ['#634850', '#6a3c50', '#465889', '#664a5e'],
  birdDark:         ['#352939', '#371f3c', '#222e58', '#352a45'],
  birdCream:        ['#fbf0d6', '#ffdcb0', '#cfdef5', '#fbe6d2'],
  birdFace:         ['#f5763c', '#f56438', '#cc6a80', '#f27a50'],
  beak:             ['#b4cfdd', '#d0b0b8', '#8fb4da', '#c4bccc'],
  // capivara
  capyLight:        ['#d9a566', '#e3986a', '#8296b4', '#d8ab88'],
  capy:             ['#a86c42', '#a9604b', '#50658f', '#a0725f'],
  capyDark:         ['#6c4236', '#693a49', '#31426e', '#6a4853'],
  // ema
  emaLight:         ['#d8ccbc', '#efbfa4', '#a9bcd8', '#dfc9bf'],
  ema:              ['#a09089', '#a87c80', '#6c81aa', '#a28d93'],
  emaDark:          ['#675a64', '#694862', '#3f507f', '#695b70'],
  // tamanduá-bandeira
  tamanduaLight:    ['#bfa88e', '#dfa487', '#8b9cc2', '#c7ab9e'],
  tamandua:         ['#857069', '#8d6167', '#53648f', '#88727b'],
  tamanduaDark:     ['#524350', '#543752', '#2f3b66', '#53475c'],

  // pequi: casca verde, polpa clara e caroço ouro, que continua quente à noite para brilhar no azul
  pequiRindLight:   ['#a9e24a', '#c9cf4e', '#7fdc86', '#b6dc5c'],
  pequiRind:        ['#36a043', '#66963c', '#2f9468', '#4f9d4c'],
  pequiRindDark:    ['#1a6148', '#3c5a48', '#175058', '#2d6452'],
  pequiPulp:        ['#fbffdc', '#fff2cc', '#e6fbdc', '#fffbdc'],
  pequiPitLight:    ['#ffe03c', '#ffdc48', '#ffe672', '#ffe254'],
  pequiPit:         ['#ffb010', '#ffa61c', '#ffbb3a', '#ffb226'],
  pequiPitDark:     ['#e4680e', '#da541c', '#d0703a', '#de6a24'],
  // canário-da-terra; o bico serve também ao tico-tico
  canaryLight:      ['#fff48c', '#fff09a', '#f2ecae', '#fff2a0'],
  canary:           ['#ffd02a', '#ffcf3e', '#d6c86c', '#ffd24e'],
  canaryDark:       ['#dc961e', '#dd8a2c', '#8f9a68', '#d89a3c'],
  canaryHead:       ['#ff8b26', '#ff7a32', '#dc8a62', '#ff8e40'],
  canaryWing:       ['#8e9138', '#94803a', '#4f7a72', '#8c8a4c'],
  canaryWingDark:   ['#575c2c', '#5c4a34', '#2e5058', '#545640'],
  finchBeak:        ['#e9dccb', '#f0d0b8', '#a9b8d4', '#e6d6ca'],
  // tico-tico
  ticoLight:        ['#d9a067', '#e09a62', '#96a0c4', '#d8a47c'],
  tico:             ['#a5663c', '#a86240', '#6874a4', '#a0684e'],
  ticoDark:         ['#663a2e', '#6a3436', '#3e4876', '#64403e'],
  ticoGrey:         ['#c4c0cc', '#d0b4b4', '#9fb0d4', '#c6bcc6'],
  ticoRust:         ['#e8702c', '#ee6830', '#c07078', '#e4744a'],
  // minhocuçu
  wormLight:        ['#ffb9b4', '#ffb4a4', '#dcb0d0', '#ffbcb8'],
  worm:             ['#f07f8e', '#f27a80', '#b07cae', '#ec8492'],
  wormDark:         ['#b34a68', '#b0446a', '#6c4a8c', '#ac4f6c'],
  wormRing:         ['#ffe3d0', '#ffdcc0', '#f0dcec', '#ffe4d6'],
  // ovo pequeno, salpicado; "eggGlint" é o brilho dos dois ovos, sempre o ponto mais claro
  eggLight:         ['#fff4e2', '#fff0da', '#d3e0f6', '#fff0e0'],
  egg:              ['#f2dac6', '#fbd4b8', '#b4c4e6', '#f2d4c2'],
  eggDark:          ['#b9a0b4', '#c28a9e', '#7082b4', '#b698aa'],
  eggSpot:          ['#7e4038', '#7e3844', '#343e72', '#784846'],
  eggFreckle:       ['#c98a68', '#d0785c', '#7286b8', '#c48c76'],
  eggGlint:         ['#fffef4', '#fffaea', '#fbfff4', '#fffcf2'],
  // ovo de ema e ninho
  emaEggLight:      ['#f6fbd8', '#fff6cc', '#e2f8da', '#fbf6d4'],
  emaEgg:           ['#d3e2ac', '#e0dfa2', '#b0dac2', '#d6dcae'],
  emaEggDark:       ['#93b98a', '#a3ae84', '#68a4a6', '#9cb48e'],
  emaEggDeep:       ['#5f8d78', '#6a787c', '#3c7082', '#688a80'],
  nestLight:        ['#ffdf7a', '#ffcb70', '#a8bf96', '#f6d494'],
  nest:             ['#d9952f', '#cc7a3a', '#5f8479', '#c8925a'],
  nestDark:         ['#8c5224', '#8a4238', '#2c4a5c', '#84563f'],

  // buriti da vereda: os verdes das árvores do fundo, mais vivos; tronco claro e frutos cor de telha
  buritiLight:      ['#a6e05c', '#dcc45c', '#62c08c', '#bccf7a'],
  buritiLeaf:       ['#43a862', '#868a4c', '#2f8478', '#6a9a70'],
  buritiDark:       ['#1f6b5a', '#454a54', '#184c5c', '#416a68'],
  buritiTrunkLight: ['#ecca9c', '#f2b286', '#93a9bc', '#dcb8a0'],
  buritiTrunk:      ['#b98c68', '#b06e5a', '#5a7290', '#a88478'],
  buritiTrunkDark:  ['#7a5148', '#6e3e4c', '#33466c', '#6a5058'],
  buritiFruitLight: ['#f59a4e', '#f58a4e', '#c8848c', '#ee9c6c'],
  buritiFruit:      ['#d0532f', '#cc4a34', '#8e5278', '#c0604c'],
  buritiFruitDark:  ['#86303a', '#7a2a42', '#523468', '#7c3e48'],
  // taboas: folhas, espigas e ponta seca
  taboaLight:       ['#c2ea6a', '#e6cc5e', '#7fd0a4', '#c8d886'],
  taboaLeaf:        ['#4fae56', '#8c9048', '#32887a', '#6aa06c'],
  taboaDark:        ['#226c56', '#4a4e54', '#1b4c5e', '#3f6a66'],
  taboaSpikeLight:  ['#d98a4c', '#e08a56', '#7f8bb4', '#cf8f6c'],
  taboaSpike:       ['#96512f', '#94483c', '#4e5684', '#8c5648'],
  taboaSpikeDark:   ['#5c2e2c', '#5a2838', '#2a3060', '#5a3640'],
  taboaTip:         ['#f2dc8a', '#f5b870', '#9fc0a4', '#e8cc98'],
  // água rasa: o céu refletido, um pouco mais clara que ele à noite para não virar um buraco preto
  poolShine:        ['#c9ecd9', '#f4936a', '#3a7698', '#f0b3a2'],
  poolLight:        ['#97dbdc', '#dd647c', '#235680', '#d0a2ba'],
  poolMid:          ['#5fc3d8', '#a2468c', '#173c66', '#9a89bb'],
  poolDark:         ['#36a3cc', '#66337f', '#0f2a4c', '#6a72ae'],

  // queimada: o fogo é igual a qualquer hora; a fumaça escurece à noite, menos a barriga dela (smokeGlow), que o fogo acende
  fireCore:         always('#fff3b4'),
  fireLight:        always('#ffc837'),
  fire:             always('#ff7a1e'),
  fireDark:         always('#cf2d24'),
  ember:            always('#ffa040'),
  smokeLight:       ['#ad9691', '#ae7279', '#464a70', '#a48d97'],
  smoke:            ['#735f6a', '#6c425e', '#282a48', '#6d5b70'],
  smokeDark:        ['#443342', '#3e2645', '#13152b', '#40354c'],
  smokeGlow:        ['#9c4a38', '#a5423b', '#9a3a28', '#9c483d'],
  // chão queimado
  charLight:        ['#6b5560', '#6b4a5c', '#3c3a58', '#655468'],
  char:             ['#3c2d38', '#38243a', '#1c1b33', '#362b3c'],
  charDark:         ['#221823', '#1f1428', '#0b0b1a', '#1d1624'],

  // broto que renasce na boca da toca: verde em qualquer hora
  sproutLight:      ['#a8e27a', '#c4dc6a', '#86d8a4', '#b8e084'],
  sprout:           ['#45a164', '#6c9a50', '#3a9484', '#5aa070'],
  // luz dos vaga-lumes dentro da toca: miolo, vidro aceso e os três anéis na parede, do mais perto ao mais longe
  lampCore:         ['#fbffd2', '#fff9cc', '#f6ffd6', '#fdfbd0'],
  lampGlow:         ['#d8ea62', '#e6e060', '#c4f072', '#dfe668'],
  lampNear:         ['#d8a94c', '#dba24c', '#a9b060', '#d8aa56'],
  lampMid:          ['#ab6f3c', '#ad663f', '#5f7f62', '#ab7049'],
  lampFar:          ['#854534', '#823d42', '#35506a', '#814b48'],

  // cores livres: não têm dono, e cada bioma dá a elas o tom que quiser em "tones" (cristal, basalto, obsidiana, coral...)
  extra1: always('#8a7fa8'), extra2: always('#6d6390'), extra3: always('#514a74'), extra4: always('#3a3558'),
  extra5: always('#7fc9c4'), extra6: always('#4f9fa6'), extra7: always('#357680'), extra8: always('#23505c'),
  extra9: always('#e8a0c0'), extra10: always('#c06a98'), extra11: always('#8c4478'), extra12: always('#5a2c54'),
  extra13: always('#f0d8a8'), extra14: always('#d0a878'), extra15: always('#a07850'), extra16: always('#6c4c38'),

  // interface: não muda com a hora do dia. As cores com "ui" no nome ficam fora do clarão e da luz do fogo
  uiInk:            always('#231a2b'),
  uiLight:          always('#fffbef'),
  uiMid:            always('#ffd24a'),
  uiAmber:          always('#f2983a'),
  uiDeep:           always('#e5573a'),
  // madeira das placas, botões e painéis
  uiWoodLight:      always('#c98a62'),
  uiWood:           always('#8a5442'),
  uiWoodDark:       always('#5e3434'),
  uiSand:           always('#f6c98a'),
  uiHollow:         always('#38202d'),
  // cinza do que está desligado
  uiStone:          always('#a8949c'),
  uiStoneDark:      always('#6b5560'),
  // ícones: tatu, folha e água
  uiShellLight:     always('#f6c983'),
  uiShell:          always('#cf8a4e'),
  uiShellDark:      always('#8d5239'),
  uiSkin:           always('#ffdcb4'),
  uiSkinDark:       always('#e0a284'),
  uiScarf:          always('#e83a4e'),
  uiScarfDark:      always('#a62447'),
  uiLeafLight:      always('#b4ea5a'),
  uiLeaf:           always('#4bb457'),
  uiLeafDark:       always('#237055'),
  uiWaterLight:     always('#c4f4f0'),
  uiWater:          always('#4bb8dc'),
});

// Cada cor ganha um número (0 é transparente); os desenhos guardam só esse número
const COLOR_NAMES = Object.keys(PALETTE);
const COLOR = Object.freeze(Object.fromEntries(COLOR_NAMES.map((name, i) => [name, i + 1])));
const UI_COLORS = new Set(COLOR_NAMES.filter((name) => name.startsWith('ui')).map((name) => COLOR[name]));

const GLOW_COLORS = new Set([COLOR.glow, COLOR.spark]);

const hexToRgb = (hex) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));
const PALETTE_RGB = COLOR_NAMES.map((name) => {
  const tones = PALETTE[name];
  if (!Array.isArray(tones) || tones.length !== 4 || !tones.every((hex) => /^#[0-9a-f]{6}$/i.test(hex))) {
    throw new Error(`Cor "${name}": são 4 cores no formato '#rrggbb' (dia, entardecer, noite, amanhecer)`);
  }
  return tones.map(hexToRgb);
});

// Copiar uma camada: trecho maior que LONG_RUN vai de uma vez, e linha com trechos menores que SHORT_RUN, em média, ponto a ponto
const LONG_RUN = 48, SHORT_RUN = 160;

// Copia um trecho de linha, menos os pontos vazios. É uma função à parte porque o navegador compila bem o que é curto e muito
// chamado; o mesmo laço dentro de uma função longa, chamada poucas vezes por quadro, custa várias vezes mais
const copyPainted = (pixels, source, screen, target, many) => {
  for (let i = 0; i < many; i++) {
    const color = pixels[source + i];
    if (color) screen[target + i] = color;
  }
};
const copyOutline = (pixels, source, screen, target, many, tint) => { // o mesmo, tudo de uma cor só
  for (let i = 0; i < many; i++) if (pixels[source + i]) screen[target + i] = tint;
};
const copyWhole = (pixels, source, screen, target, many) => { // um trecho sem nenhum ponto vazio
  if (many > LONG_RUN) screen.set(pixels.subarray(source, source + many), target);
  else for (let i = 0; i < many; i++) screen[target + i] = pixels[source + i];
};

// Grade de pixels com números de cor (0 = transparente). Serve para sprites, camadas do cenário e a própria tela.
// É a única estrutura do jogo alterada no lugar: copiar a imagem inteira a cada pincelada custaria caro.
class Raster {
  // "| 0": o tamanho é guardado sempre como inteiro. Um 40.0 saído de conta com número quebrado vale o mesmo que 40, mas muda por dentro
  // o formato de todos os desenhos já prontos: as camadas do fundo passam a ser pintadas sem otimização, e o quadro custa até 4 vezes mais
  constructor(width, height, fill = 0) {
    this.width = width | 0;
    this.height = height | 0;
    this.pixels = new Uint8Array(width * height).fill(fill);
    this.inked = null; // veja "runs"
  }

  get(x, y) {
    return x >= 0 && y >= 0 && x < this.width && y < this.height ? this.pixels[y * this.width + x] : 0;
  }

  set(x, y, color) {
    if (x >= 0 && y >= 0 && x < this.width && y < this.height) this.pixels[y * this.width + x] = color;
  }

  rect(x, y, width, height, color) {
    const left = Math.max(0, Math.round(x)), right = Math.min(this.width, Math.round(x + width));
    const top = Math.max(0, Math.round(y)), bottom = Math.min(this.height, Math.round(y + height));
    if (right <= left) return;
    for (let row = top; row < bottom; row++) this.pixels.fill(color, row * this.width + left, row * this.width + right);
  }

  // Copia um sprite; com "tint", pinta a silhueta inteira de uma cor só
  blit(sprite, x, y, tint = 0) {
    const originX = Math.round(x), originY = Math.round(y);
    const left = Math.max(0, -originX), right = Math.min(sprite.width, this.width - originX);
    const top = Math.max(0, -originY), bottom = Math.min(sprite.height, this.height - originY);
    for (let row = top; row < bottom; row++) {
      const source = row * sprite.width + left, target = (originY + row) * this.width + originX + left;
      if (tint) copyOutline(sprite.pixels, source, this.pixels, target, right - left, tint);
      else copyPainted(sprite.pixels, source, this.pixels, target, right - left);
    }
  }

  // O mesmo desenho virado para o outro lado
  mirrored() {
    const mirror = new Raster(this.width, this.height);
    for (let y = 0; y < this.height; y++) for (let x = 0; x < this.width; x++) mirror.set(this.width - 1 - x, y, this.get(x, y));
    return mirror;
  }

  // Copia um sprite inclinado: cada coluna sobe ou desce conforme a ladeira. É como o tatu acompanha o terreno
  blitSheared(sprite, x, y, slope) {
    const originX = Math.round(x), originY = Math.round(y), pivot = sprite.width / 2;
    for (let column = 0; column < sprite.width; column++) {
      const left = originX + column, top = originY - Math.round((column - pivot) * slope);
      if (left < 0 || left >= this.width) continue;
      for (let row = Math.max(0, -top); row < sprite.height && top + row < this.height; row++) {
        const color = sprite.pixels[row * sprite.width + column];
        if (color) this.pixels[(top + row) * this.width + left] = color;
      }
    }
  }

  // Estende uma textura sobre o relevo: em cada coluna ela começa na altura tops[x]; "anchor" é a linha da textura que
  // coincide com o chão. Abaixo do fim da textura segue a cor "below"
  drape(texture, scroll, tops, { anchor, below }) {
    const { width, height, pixels } = texture;
    for (let x = 0; x < this.width; x++) {
      const column = wrap(scroll + x, width), top = tops[x] - anchor, first = Math.max(0, top);
      let target = first * this.width + x, source = (first - top) * width + column;
      for (let row = first; row < this.height; row++, target += this.width, source += width) {
        const color = row - top < height ? pixels[source] : below;
        if (color) this.pixels[target] = color;
      }
    }
  }

  // Os trechos pintados de cada linha: [começo, fim, começo, fim…] em "edges"; os da linha "row" vão de ends[row] a ends[row + 1]. É
  // contado uma vez, então só vale para desenho pronto
  get runs() {
    if (this.inked) return this.inked;
    const { width, height, pixels } = this, edges = [], ends = new Uint32Array(height + 1);
    for (let row = 0; row < height; row++) {
      for (let x = 0, isInk = false; x <= width; x++) {
        if ((x < width && pixels[row * width + x] > 0) !== isInk) { edges.push(x); isInk = !isInk; }
      }
      ends[row + 1] = edges.length;
    }
    this.inked = { edges: Uint16Array.from(edges), ends };
    return this.inked;
  }

  // Copia uma camada pronta que se repete na horizontal, deslocada por "scroll", trecho por trecho: o que está vazio nem se olha, e
  // trecho comprido vai de uma vez. Linha muito salpicada, como a de uma folhagem, sai mais barata ponto a ponto
  blitWrapped(layer, scroll, y) {
    const { edges, ends } = layer.runs, { pixels, width } = layer, screen = this.pixels;
    const top = Math.max(0, -y), bottom = Math.min(layer.height, this.height - y);
    for (let shift = -wrap(Math.floor(scroll), width); shift < this.width; shift += width) { // cada volta do desenho que aparece
      const first = Math.max(0, -shift), last = Math.min(width, this.width - shift);
      for (let row = top; row < bottom; row++) {
        const source = row * width, target = (y + row) * this.width + shift;
        if ((ends[row + 1] - ends[row]) * SHORT_RUN > width * 2) {
          copyPainted(pixels, source + first, screen, target + first, last - first);
          continue;
        }
        for (let k = ends[row]; k < ends[row + 1] && edges[k] < last; k += 2) {
          const from = Math.max(edges[k], first), to = Math.min(edges[k + 1], last);
          copyWhole(pixels, source + from, screen, target + from, to - from);
        }
      }
    }
  }
}


