/* =====================================================================================================
   3. SPRITES: cada letra é um pixel, "." é transparente
   As letras têm o mesmo papel em todas as famílias: d sombra, m tom médio, l luz, # contorno. A luz vem do alto
   e da direita, onde ficam o sol e a lua. A última linha de cada desenho é a que pisa no chão.
   ===================================================================================================== */

// Que cor da paleta cada letra pinta, família por família
const LEGENDS = deepFreeze({
  // tatu: casco (d m l), pele (s t) e boca (u); pano do pescoço (r R) e a segunda cor dele (x X)
  tatu: {
    '#': 'ink', w: 'white', d: 'shellDark', m: 'shell', l: 'shellLight', s: 'skin', t: 'skinDark', u: 'mouth',
    r: 'scarf', R: 'scarfDark', x: 'scarfAlt', X: 'scarfAltDark',
    // cores dos chapéus: cada chapéu é desenhado com letras só dele e passa para estas ao ser vestido
    A: 'hatStrawDark', B: 'hatStraw', C: 'hatStrawLight', D: 'hatLeatherDark', E: 'hatLeather', F: 'hatLeatherLight',
    G: 'hatRedDark', H: 'hatRed', I: 'hatRedLight', J: 'hatGoldDark', K: 'hatGold', L: 'hatGoldLight',
    M: 'hatWoolDark', N: 'hatWool', O: 'hatWoolLight', P: 'hatPompom', Q: 'hatPetal',
    S: 'leafDark', T: 'leaf', U: 'leafLight', V: 'bloom',
  },
  // o tatu espiando da toca: as letras dele, a terra da luz ao fundo (A B C D) e o broto (g G)
  peek: {
    '#': 'ink', w: 'white', d: 'shellDark', m: 'shell', l: 'shellLight', s: 'skin', t: 'skinDark',
    r: 'scarf', R: 'scarfDark', x: 'scarfAlt', X: 'scarfAltDark',
    A: 'soilLight', B: 'soil', C: 'soilDark', D: 'soilDeep', g: 'sprout', G: 'sproutLight',
  },

  // obstáculos
  mound: { '#': 'ink', d: 'moundDark', m: 'mound', l: 'moundLight', g: 'glow', G: 'glowCore', h: 'grass', H: 'grassLight' },
  rock: { '#': 'ink', w: 'white', d: 'rockDark', m: 'rock', l: 'rockLight', h: 'grass', H: 'grassLight' },
  log: { '#': 'ink', w: 'white', d: 'logDark', m: 'log', l: 'logLight', o: 'fungus' },
  plant: { '#': 'ink', w: 'white', d: 'leafDark', m: 'leaf', l: 'leafLight', f: 'bloom', y: 'bloomCore' },

  // bichos: capim na boca da capivara (g G); bico, canela (s t) e boca da ema (r R); pata e língua do tamanduá (c r)
  bird: { '#': 'ink', w: 'white', d: 'birdDark', m: 'bird', l: 'birdLight', c: 'birdCream', f: 'birdFace', b: 'beak' },
  capy: { '#': 'ink', w: 'white', d: 'capyDark', m: 'capy', l: 'capyLight', g: 'grass', G: 'grassLight' },
  ema: {
    '#': 'ink', w: 'white', d: 'emaDark', m: 'ema', l: 'emaLight', s: 'logLight', t: 'log', r: 'hatRed', R: 'mouth',
  },
  tamandua: { '#': 'ink', w: 'white', d: 'tamanduaDark', m: 'tamandua', l: 'tamanduaLight', c: 'birdCream', r: 'bloom' },

  // coletáveis
  canary: {
    '#': 'ink', w: 'white', d: 'canaryDark', m: 'canary', l: 'canaryLight', o: 'canaryHead', g: 'canaryWing',
    G: 'canaryWingDark', b: 'finchBeak',
  },
  tico: {
    '#': 'ink', w: 'white', d: 'ticoDark', m: 'tico', l: 'ticoLight', h: 'ticoGrey', r: 'ticoRust', c: 'birdCream',
    b: 'finchBeak',
  },
  worm: { '#': 'ink', d: 'wormDark', m: 'worm', l: 'wormLight', c: 'wormRing', S: 'soil', s: 'soilLight' },
  egg: { '#': 'ink', w: 'eggGlint', d: 'eggDark', m: 'egg', l: 'eggLight', p: 'eggSpot', q: 'eggFreckle' },
  emaEgg: { // casca (D d m l) e palha do ninho (N n y)
    '#': 'ink', w: 'eggGlint', D: 'emaEggDeep', d: 'emaEggDark', m: 'emaEgg', l: 'emaEggLight',
    N: 'nestDark', n: 'nest', y: 'nestLight',
  },
  pequi: { // casca e folhas (d m l), polpa (c) e caroço (o y Y)
    '#': 'ink', w: 'white', d: 'pequiRindDark', m: 'pequiRind', l: 'pequiRindLight', c: 'pequiPulp',
    o: 'pequiPitDark', y: 'pequiPit', Y: 'pequiPitLight',
  },

  // objetos da toca: barro (d m l), madeira (k b B), palha (a s S), folha (e g G), pequi (q p P), pano (r R),
  // vidro (v w) e vaga-lumes (o n y c)
  den: {
    '#': 'burrow', d: 'moundDark', m: 'mound', l: 'moundLight', k: 'logDark', b: 'log', B: 'logLight',
    a: 'fieldDark', s: 'field', S: 'fieldLight', e: 'leafDark', g: 'leaf', G: 'leafLight',
    q: 'ipeDark', p: 'ipe', P: 'ipeLight', r: 'hatRed', R: 'hatRedDark', v: 'beak', w: 'white',
    o: 'lampMid', n: 'lampNear', y: 'lampGlow', c: 'lampCore',
  },

  // céu
  cloud: { d: 'cloudDark', m: 'cloud', l: 'cloudLight' },
  sun: { m: 'sun', l: 'sunCore' },
  moon: { d: 'moonDark', m: 'moon', l: 'moonLight' },

  // interface: cores que não mudam com a hora do dia
  ui: { '#': 'uiInk', d: 'uiDeep', m: 'uiMid', l: 'uiLight' },
  icon: { // dourado (d o m l), madeira (k b B S), folha (g G), cinza (t s) e buraco (h)
    '#': 'uiInk', d: 'uiDeep', o: 'uiAmber', m: 'uiMid', l: 'uiLight',
    k: 'uiWoodDark', b: 'uiWood', B: 'uiWoodLight', S: 'uiSand',
    g: 'uiLeaf', G: 'uiLeafLight', t: 'uiStoneDark', s: 'uiStone', h: 'uiHollow',
  },
  uiTatu: { // as mesmas letras do tatu
    '#': 'uiInk', w: 'uiLight', d: 'uiShellDark', m: 'uiShell', l: 'uiShellLight', s: 'uiSkin', t: 'uiSkinDark',
    r: 'uiScarf', R: 'uiScarfDark',
  },
  uiVereda: { // folhas (d m l), tronco (T t) e água (b B)
    '#': 'uiInk', d: 'uiLeafDark', m: 'uiLeaf', l: 'uiLeafLight', T: 'uiShellDark', t: 'uiShellLight',
    b: 'uiWater', B: 'uiWaterLight',
  },
});

// Transforma a matriz de letras em imagem e avisa onde está o erro se uma edição deixar letra ou largura errada. "legend" é o
// nome de uma família acima ou uma legenda própria: { a: 'nome da cor', ... }
const sprite = (legend, rows) => {
  const colors = typeof legend === 'string' ? LEGENDS[legend] : legend;
  const raster = new Raster(rows[0].length, rows.length);
  rows.forEach((row, y) => {
    if (row.length !== raster.width) {
      throw new Error(`Sprite "${legend}": a linha ${y + 1} tem ${row.length} letras, mas a primeira tem ${raster.width}`);
    }
    [...row].forEach((letter, x) => {
      if (letter === '.') return;
      const color = COLOR[colors[letter]];
      if (!color) throw new Error(`Sprite "${legend}": letra "${letter}" desconhecida na linha ${y + 1}, coluna ${x + 1}`);
      raster.set(x, y, color);
    });
  });
  return raster;
};

// Vários desenhos com a mesma legenda: { nome: matriz } vira { nome: imagem }
const spriteSet = (legend, drawings) => Object.fromEntries(
  Object.entries(drawings).map(([name, rows]) => [name, sprite(legend, rows)]),
);

// --- Ferramentas de montagem --------------------------------------------------------------------------
// Os bichos e o tatu são montados com partes menores: mudou a cabeça, mudou em todos os quadros.

// Cola partes numa folha, de trás para a frente: cada uma é [matriz, coluna, linha]. "." não pinta e "_" apaga o que havia
const compose = (width, height, parts) => {
  const grid = Array.from({ length: height }, () => Array(width).fill('.'));
  const paint = (letter, x, y) => {
    if (letter === '.') return;
    if (!grid[y]?.[x]) throw new Error(`Letra "${letter}" fora da folha de ${width}x${height}: coluna ${x + 1}, linha ${y + 1}`);
    grid[y][x] = letter === '_' ? '.' : letter;
  };
  parts.forEach(([rows, left, top]) => {
    rows.forEach((row, y) => [...row].forEach((letter, x) => paint(letter, left + x, top + y)));
  });
  return grid.map((row) => row.join(''));
};

// Remenda uma matriz com outra menor, colada por cima
const patch = (rows, part, left, top) => compose(rows[0].length, rows.length, [[rows, 0, 0], [part, left, top]]);

// Troca letras: { l: 'm' } escurece tudo o que era luz
const recolor = (rows, letters) => rows.map((row) => [...row].map((letter) => letters[letter] ?? letter).join(''));

// Vários desenhos lado a lado num texto só: a primeira linha dá os nomes, cada coluna é um desenho e "-" preenche o espaço
// embaixo dos mais baixos. Devolve { nome: matriz }
const sideBySide = (text) => {
  const [names, ...lines] = text.trim().split('\n').map((line) => line.trim().split(/\s+/));
  const columnOf = (column) => lines.map((line) => line[column]).filter((row) => row !== '-');
  return Object.fromEntries(names.map((name, column) => [name, columnOf(column)]));
};

// Fecha o contorno: vira "#" todo vazio encostado num pixel pintado e todo furinho de 1 px.
// As letras em "bare" não ganham contorno
const seal = (rows, bare = '') => rows.map((row, y) => [...row].map((letter, x) => {
  const around = [rows[y - 1]?.[x], rows[y + 1]?.[x], row[x - 1], row[x + 1]];
  const touchesPaint = around.some((other) => other && !'.#'.includes(other) && !bare.includes(other));
  return letter === '.' && (touchesPaint || around.every((other) => other === '#')) ? '#' : letter;
}).join(''));

