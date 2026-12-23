/* =====================================================================================================
   12. DESENHO E INTERFACE
   ===================================================================================================== */

// --- Texto e caixas ---------------------------------------------------------------------------------

// Sprites ampliados em 2x, 3x... para letras e ícones no celular; cada um é ampliado uma vez só
const enlarged = new Map();
const enlarge = (sprite, zoom) => {
  if (zoom === 1) return sprite;
  const sizes = enlarged.get(sprite) ?? enlarged.set(sprite, new Map()).get(sprite);
  if (!sizes.has(zoom)) {
    const big = new Raster(sprite.width * zoom, sprite.height * zoom);
    for (let y = 0; y < big.height; y++)
      for (let x = 0; x < big.width; x++) big.set(x, y, sprite.get(Math.floor(x / zoom), Math.floor(y / zoom)));
    sizes.set(zoom, big);
  }
  return sizes.get(zoom);
};

const OUTLINE = [
  [-1, -1],
  [0, -1],
  [1, -1],
  [-1, 0],
  [1, 0],
  [-1, 1],
  [0, 1],
  [1, 1],
];

// A sombra de uma letra para todos os lados, que pintada por baixo dela faz o contorno. Também se faz uma vez só
const letterShadows = new Map();
const outlineOf = (glyph, zoom) => {
  const big = enlarge(glyph, zoom);
  if (!letterShadows.has(big)) {
    const shadow = new Raster(big.width + zoom * 2, big.height + zoom * 2);
    for (const [dx, dy] of OUTLINE) shadow.blit(big, (dx + 1) * zoom, (dy + 1) * zoom);
    letterShadows.set(big, shadow);
  }
  return letterShadows.get(big);
};

const textWidth = (text, zoom = 1) =>
  ([...text.toUpperCase()].reduce((width, letter) => width + advanceOf(letter), 0) - 2) * zoom;

// O tamanho de letra em que um texto cabe: o da tela ou, se ele passar do espaço, um degrau menor
const zoomFor = (text, room, zoom) => (textWidth(text, zoom) <= room ? zoom : Math.max(1, zoom - 1));

// Quantas letras há para ler: um sinal do chinês, do japonês ou do coreano vale por duas
const lettersIn = (text) => [...text.toUpperCase()].reduce((count, letter) => count + (GLYPHS[letter] || !letter.trim() ? 1 : 2), 0);

// Escreve com a fonte do jogo. "align" diz se x é a esquerda, o centro ou a direita do texto
const drawText = (frame, text, x, y, { color = COLOR.uiLight, align = 'left', outline = COLOR.uiInk, zoom = 1 } = {}) => {
  const left = align === 'left' ? Math.round(x) : Math.round(x - textWidth(text, zoom) / (align === 'center' ? 2 : 1));
  const top = y - GLYPH_ASCENT * zoom, letters = [...text.toUpperCase()];
  // numa cena que ainda vai ser virada ("isFlipped"), a palavra é escrita de trás para a frente, para acabar direita
  const printLetter = (shape, at, tint, edge) => (frame.isFlipped
    ? frame.blit(mirrorOf(shape), left * 2 + textWidth(text, zoom) - at - shape.width, top - edge, tint)
    : frame.blit(shape, at, top - edge, tint));
  const print = (shapeOf, edge, tint) => letters.reduce((cursor, letter) => {
    const glyph = glyphOf(letter);
    if (glyph) printLetter(shapeOf(glyph, zoom), cursor - edge, tint, edge);
    return cursor + advanceOf(letter) * zoom;
  }, left);
  if (outline) print(outlineOf, zoom, outline);
  print(enlarge, 0, color);
};

// Quanto cada letra passa da altura comum: "rise" para cima, com o acento, e "hang" para baixo, com a cedilha
const overhangs = new Map();
const measureOverhang = ({ pixels, width, height }) => {
  const isInked = (y) => pixels.subarray(y * width, (y + 1) * width).some(Boolean);
  const inked = Array.from({ length: height }, (_, y) => y).filter(isInked);
  return { rise: Math.max(0, GLYPH_ASCENT - Math.min(...inked)), hang: Math.max(0, Math.max(...inked) - GLYPH_ASCENT - 6) };
};
const overhangOf = (glyph) => overhangs.get(glyph) ?? overhangs.set(glyph, measureOverhang(glyph)).get(glyph);
const mostOverhang = (text, side) => [...text.toUpperCase()].reduce((most, letter) => {
  const glyph = letter === ' ' ? null : glyphOf(letter);
  return glyph ? Math.max(most, overhangOf(glyph)[side]) : most;
}, 0);

// Quanto uma linha fica abaixo da de cima, em pixels de letra. O acento precisa de lugar e não pode se passar pela cedilha de um
// C de cima; e a cedilha, pelo acento de uma letra de baixo
const ACCENT_RISE = 3; // o que sobe um acento agudo, grave ou circunflexo
const pitchOf = (text, above) => {
  const rise = mostOverhang(text, 'rise'), hang = mostOverhang(above, 'hang');
  return Math.max(9, 8 + rise) + (hang || Number(rise === ACCENT_RISE && above.includes('C')));
};
// O que as letras da língua de agora sempre passam da altura comum: só as de 12x12 do chinês, do japonês e do coreano
const wideReach = () => (LANGUAGES[tongue].letters ? 2 : 0);
const lineTops = (lines) => lines.map((_, i) => lines.slice(1, i + 1).reduce((top, text, k) => top + pitchOf(text, lines[k]), 0));
const linesHeight = (lines) => (lineTops(lines).at(-1) ?? -7) + 7;
const linesDepth = (lines) => linesHeight(lines) + mostOverhang(lines.at(-1), 'hang'); // com a cedilha da última

// Escreve várias linhas: primeiro o contorno de todas, depois as letras, senão o contorno de uma apaga a cedilha da outra
const drawLines = (frame, lines, x, y, { colorOf, zoom = 1, align = 'left' }) => {
  const tops = lineTops(lines);
  const print = (options) =>
    lines.forEach((text, i) => drawText(frame, text, x, y + tops[i] * zoom, { zoom, align, ...options(i) }));
  print(() => ({ color: COLOR.uiInk }));
  print((i) => ({ color: colorOf(i), outline: 0 }));
};

// Onde uma linha pode quebrar: nos espaços e, no chinês e no japonês, que não usam espaço, entre uma palavra e outra. Não começam
// linha a pontuação, a letra pequena e, a não ser depois de uma vírgula, as terminações de uma ou duas letras do japonês
const SPACELESS = /[\u3040-\u30ff\u3400-\u9fff]/, CLINGS = /^[、。，．！？：；）」』】〉》…・々ーぁぃぅぇぉっゃゅょァィゥェォッャュョ]/;
const TAILS = /^[\u3040-\u309f]{1,2}$/, PAUSES = /[、。，．！？：；…]$/, OPENS = /[（「『【〈《]$/;
const isGlued = (before, word) => CLINGS.test(word) || OPENS.test(before) || (TAILS.test(word) && !PAUSES.test(before));
const wordSplitter = () => (Intl.Segmenter ? rulerOf('words', (code) => new Intl.Segmenter(code, { granularity: 'word' })) : null);
const splitSpaceless = (text) => {
  const splitter = wordSplitter(), words = splitter ? [...splitter.segment(text)].map(({ segment }) => segment) : [...text];
  return words.reduce((parts, word) => (
    parts.length && isGlued(parts.at(-1), word) ? [...parts.slice(0, -1), parts.at(-1) + word] : [...parts, word]
  ), []);
};
const piecesOf = (text) => text.split(' ').flatMap((word, i) => {
  const parts = SPACELESS.test(word) ? splitSpaceless(word) : [word];
  return parts.map((part, k) => ({ part, joint: i && !k ? ' ' : '' }));
});

// Quebra um texto em linhas que cabem na largura
const wrapText = (text, width, zoom = 1) =>
  piecesOf(text).reduce((lines, { part, joint }) => {
    const joined = lines.length ? `${lines.at(-1)}${joint}${part}` : part;
    return lines.length && textWidth(joined, zoom) <= width ? [...lines.slice(0, -1), joined] : [...lines, part];
  }, []);

// O mesmo, com as linhas de tamanho parecido, para não sobrar uma palavra sozinha na última
const widestOf = (lines, zoom) => Math.max(...lines.map((line) => textWidth(line, zoom)));
const evenLines = (text, width, zoom) => {
  const lines = wrapText(text, width, zoom), most = widestOf(lines, zoom), tighter = wrapText(text, most - 1, zoom);
  return tighter.length === lines.length && widestOf(tighter, zoom) < most ? evenLines(text, most - 1, zoom) : lines;
};
const wrapped = new Map(); // as últimas quebras: as telas pedem as mesmas em todo quadro
const wrapEvenly = (text, width, zoom = 1) => {
  const key = `${tongue}/${width}/${zoom}/${text}`;
  if (wrapped.size > 800) wrapped.clear();
  return wrapped.get(key) ?? wrapped.set(key, evenLines(text, width, zoom)).get(key);
};

// A altura que o mais comprido destes textos ocupa numa largura, em pixels de letra
const deepestOf = (texts, width) => Math.max(0, ...texts.map((text) => linesHeight(wrapEvenly(text, width))));

const WOOD = { fill: COLOR.uiWood, light: COLOR.uiWoodLight, dark: COLOR.uiWoodDark, text: COLOR.uiLight, outline: COLOR.uiInk };
const GOLD = { fill: COLOR.uiMid, light: COLOR.uiLight, dark: COLOR.uiDeep, text: COLOR.uiInk, outline: 0 };
const DULL = { fill: COLOR.uiWoodDark, light: COLOR.uiWood, dark: COLOR.uiInk, text: COLOR.uiWoodLight, outline: COLOR.uiInk };

// Caixa com cantos chanfrados, contorno, luz em cima e sombra embaixo
const drawBox = (frame, { x, y, width, height }, { fill, light, dark }) => {
  frame.rect(x + 1, y, width - 2, height, COLOR.uiInk);
  frame.rect(x, y + 1, width, height - 2, COLOR.uiInk);
  frame.rect(x + 1, y + 1, width - 2, height - 2, fill);
  frame.rect(x + 2, y + 1, width - 4, 1, light);
  frame.rect(x + 1, y + height - 3, width - 2, 2, dark);
};

// Placa de madeira pregada, para avisos
const drawSign = (frame, area) => {
  drawBox(frame, area, WOOD);
  const rng = createRng(5);
  for (let row = 6; row < area.height - 6; row += 5 + Math.floor(rng() * 6))
    for (let x = 8 + rng() * 10; x < area.width - 26; x += 22 + rng() * 60) {
      frame.rect(area.x + x, area.y + row, 6 + rng() * 14, 1, COLOR.uiWoodDark); // veios da madeira
    }
  for (const [x, y] of [
    [4, 4],
    [area.width - 6, 4],
    [4, area.height - 7],
    [area.width - 6, area.height - 7],
  ]) {
    // pregos
    frame.rect(area.x + x, area.y + y, 2, 2, COLOR.uiInk);
    frame.set(area.x + x + 1, area.y + y, COLOR.uiWoodLight);
  }
};

