// --- Interface ---------------------------------------------------------------------------------------
// Cada tela devolve { buttons, draw }. "buttons" vira desenho no canvas e, por cima dele, botões de verdade no HTML,
// para mouse, toque, teclado e leitor de tela. "action" é o pedido que segue para as regras (reduceMenu) ou os comandos. "text" e
// "label", o nome falado, ficam em português e saem na língua de agora; sem "label", vale o próprio texto.

const isLow = ({ height, zoom }) => height < 190 * zoom; // celular deitado: falta altura

const centered = (left, width, inner) => Math.round(left + (width - inner) / 2);
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0);

// A mesma área com "by" pixels a mais de cada lado, ou a menos, se for negativo
const inflate = ({ x, y, width, height }, by) => ({ x: x - by, y: y - by, width: width + by * 2, height: height + by * 2 });

// Arruma blocos em colunas, cada um [nome, altura, folga embaixo]. Tudo em pixels de letra, que "zoom" transforma em pixels da
// tela. "top" é onde as colunas começam. Devolve a área de cada bloco, contada do canto, e onde acaba a coluna mais comprida
const stackBlocks = (columns, widths, { zoom, pad, gap = 14, top = pad }) => {
  const placed = columns.map((column, i) => column.reduce(({ y, blocks }, [id, height, below]) => {
    const x = (pad + sum(widths.slice(0, i)) + gap * i) * zoom, area = { x, y: y * zoom, width: widths[i] * zoom, height: height * zoom };
    return { y: y + height + below, blocks: { ...blocks, [id]: area } };
  }, { y: top, blocks: {} }));
  return { blocks: Object.assign({}, ...placed.map(({ blocks }) => blocks)), bottom: Math.max(...placed.map(({ y }) => y)) * zoom };
};

// Os mesmos blocos, com os de texto crescendo quando a altura escrita não basta. "needs" diz, para cada um, quanto ele precisa numa
// largura, em pixels de letra
const growBlocks = (columns, widths, needs) => columns.map((column, i) => (
  column.map(([id, height, below]) => [id, Math.max(height, needs[id]?.(widths[i]) ?? 0), below])
));

// --- O escolhido ---------------------------------------------------------------------------------------
// O botão em foco pelas teclas ou pelo controle (13-controles) ganha uma moldura grossa que respira, clara e com fio escuro dos dois
// lados, para se ver de longe sobre o céu, a madeira ou o painel. O fio dourado do meio, a 2 pixels do botão, é de drawFrame

const CHOSEN_BEAT = 900; // em milésimos de segundo
const chosenId = () => document.activeElement?.dataset?.id;
const isChosen = (id) => id !== undefined && chosenId() === id;
const isUnderMouse = (id) => id !== undefined && id === hovered;
const drawChosen = (frame, { id, area }, zoom) => {
  if (isUnderMouse(id)) outlineBox(frame, inflate(area, 1), COLOR.uiLight); // só um fio claro
  if (!isChosen(id)) return;
  const isWide = !REDUCED_MOTION && performance.now() % CHOSEN_BEAT < CHOSEN_BEAT / 2;
  const rings = isWide ? CHOSEN_RINGS.wide : CHOSEN_RINGS.close;
  rings.forEach((color, i) => {
    for (let k = 0; k < zoom; k++) outlineBox(frame, inflate(area, (rings.length - i - 1) * zoom + k), color);
  });
};
// Do fio de fora ao que encosta no botão
const CHOSEN_RINGS = Object.freeze({
  wide: [COLOR.uiInk, COLOR.uiLight, COLOR.uiMid, COLOR.uiInk, COLOR.uiInk], close: [COLOR.uiInk, COLOR.uiMid, COLOR.uiLight, COLOR.uiInk],
});

// --- As respostas dos botões -----------------------------------------------------------------------------

// Quem acaba de entrar na toca, no mapa ou nas conquistas vê o painel subir para o lugar: quantos pixels ainda faltam
const ENTRY = Object.freeze({ time: 0.18, rise: 16 });
const entryDrop = ({ time, ui: { enteredAt } }) => (
  REDUCED_MOTION ? 0 : Math.round((1 - smoothstep((time - enteredAt) / ENTRY.time)) * ENTRY.rise));

// Um "não" balança o botão de lado, e a tela diz por quê enquanto "stay" dura
const REFUSAL = Object.freeze({ shake: 0.4, swings: 4, reach: 3, stay: 2.2 });
const refusalAge = ({ ui: { refused }, time }, id) => (refused?.id === id ? time - refused.at : Infinity);
const isRefused = (game, id) => refusalAge(game, id) < REFUSAL.stay;
const nudgeOf = (game, id) => {
  const age = refusalAge(game, id) / REFUSAL.shake;
  return age >= 1 || REDUCED_MOTION ? 0 : Math.round(Math.sin(age * REFUSAL.swings * Math.PI * 2) * REFUSAL.reach * (1 - age));
};

// Faíscas em cruz que se abrem em roda, de "from" a "to" pixels do centro. "age" vai de 0 a 1
const PARTY_COLORS = [COLOR.uiLight, COLOR.uiMid, COLOR.uiMid, COLOR.uiAmber];
const drawSparks = (frame, { x, y, from, to, age, count }, zoom) => {
  if (!(age >= 0 && age < 1)) return;
  const spread = REDUCED_MOTION ? 0.6 : 1 - (1 - age) ** 2, arm = age < 0.35 ? 2 * zoom : age < 0.7 ? zoom : 0;
  for (let k = 0; k < count; k++) {
    const angle = (k / count) * Math.PI * 2 + (k % 2) * 0.2, far = lerp(from, to * (k % 2 ? 1 : 0.72), spread);
    const color = PARTY_COLORS[k % PARTY_COLORS.length];
    const left = Math.round(x + Math.cos(angle) * far), top = Math.round(y + Math.sin(angle) * far);
    frame.rect(left - arm, top, arm * 2 + zoom, zoom, color);
    frame.rect(left, top - arm, zoom, arm * 2 + zoom, color);
  }
};

// A marca do que é novo desde a última visita: um lacre vermelho com "!", no canto de cima, que dá um pulinho
const NEWS_MARK = Object.freeze({ width: 9, height: 11, beat: 1100, hop: 160 });
const drawNews = (frame, { x, y, width }, zoom) => {
  const hop = !REDUCED_MOTION && performance.now() % NEWS_MARK.beat < NEWS_MARK.hop ? zoom : 0;
  const left = x + width - (NEWS_MARK.width - 3) * zoom, top = y - 4 * zoom - hop;
  const tall = NEWS_MARK.height * zoom, wide = NEWS_MARK.width * zoom;
  roundedBox(frame, { x: left, y: top, width: wide, height: tall }, COLOR.uiInk);
  roundedBox(frame, { x: left + zoom, y: top + zoom, width: wide - zoom * 2, height: tall - zoom * 2 }, COLOR.uiDeep);
  frame.rect(left + zoom * 4, top + zoom * 2, zoom, zoom * 4, COLOR.uiLight);
  frame.rect(left + zoom * 4, top + zoom * 7, zoom, zoom, COLOR.uiLight);
};

// --- Botões -------------------------------------------------------------------------------------------

// Só o contorno: o botão aparece sem esconder o que vem correndo por trás dele
const drawHollowBox = (frame, area) =>
  [COLOR.uiInk, COLOR.uiMid, COLOR.uiInk].forEach((color, inset) => outlineBox(frame, inflate(area, -inset), color));

// Numa fileira de comandos ("isCommand"), o dourado é do principal até haver um escolhido; aí passa a ser dele
const LIT_WOOD = Object.freeze({ ...WOOD, fill: COLOR.uiWoodLight, light: COLOR.uiMid }); // a madeira, clareada embaixo do mouse
const toneOf = ({ id, style = WOOD, disabled = false, isCommand = false }) => {
  if (disabled) return DULL;
  const followsChosen = isCommand && style && chosenId();
  if (followsChosen && isChosen(id)) return GOLD;
  const usual = followsChosen ? WOOD : style;
  return isUnderMouse(id) && usual === WOOD ? LIT_WOOD : usual;
};

// Botão com ícone e texto centralizados. "style" pode ser GOLD (principal), WOOD (comum), DULL (agora não dá) ou null (só o ícone)
const drawWidget = (frame, { nudge = 0, area: still, ...button }, usual) => {
  const { id, icon, text: key = '', style = WOOD, down = false, hollow = false, hasNews = false, zoom = usual } = button;
  const text = say(key), tone = toneOf(button), area = nudge ? { ...still, x: still.x + nudge * usual } : still;
  const y = area.y + (down ? 2 : 0);
  const textRoom = text ? textWidth(text, zoom) : 0;
  const gap = 5 * zoom;
  drawChosen(frame, { id, area }, usual);
  if (style && hollow && !down) drawHollowBox(frame, { ...area, y });
  else if (style) drawBox(frame, { ...area, y }, tone);
  const iconRoom = icon ? SPRITES[icon].width * zoom + (text ? gap : 0) : 0;
  const fits = iconRoom + textRoom <= area.width - 4 * zoom;
  const picture = icon && (fits || !text) ? enlarge(SPRITES[icon], zoom) : null; // sem espaço para os dois, fica só o texto
  const left = centered(area.x, area.width, textRoom + (picture ? iconRoom : 0));
  const middle = y + Math.round(area.height / 2) - (style ? 1 : 0);
  if (picture) frame.blit(picture, left, middle - picture.height / 2);
  if (text)
    drawText(frame, text, left + (picture ? iconRoom : 0), middle - Math.round(3.5 * zoom), {
      zoom,
      color: tone.text,
      outline: tone.outline,
    });
  if (hasNews) drawNews(frame, area, usual);
};

const widthFor = ({ text = '', icon }, zoom) => (
  textWidth(say(text), zoom) + (icon ? SPRITES[icon].width * zoom + 5 * zoom : 0) + (text ? 14 : 8) * zoom
);
// A largura sem o ícone; quem só tem o ícone fica com ele
const slimWidth = ({ text, icon }, zoom) => widthFor(text ? { text } : { icon }, zoom);

// Larguras dos botões de uma linha: com ícone; se não couber, só o texto; depois, com menos folga dos lados; por fim, com letra menor
const fitWidths = (items, room, gap, zoom) => {
  const slim = items.map((item) => slimWidth(item, zoom));
  const options = [items.map((item) => widthFor(item, zoom)), slim, slim.map((width, i) => width - (items[i].text ? 8 : 2) * zoom)];
  const widths = options.find((list) => sum(list) + gap * (list.length - 1) <= room);
  if (!widths && zoom > 1) return fitWidths(items, room, gap, zoom - 1);
  return items.map((item, i) => ({ ...item, zoom, width: (widths ?? options.at(-1))[i] }));
};

// Põe botões lado a lado, centralizados numa faixa
const lineUp = (items, { x, width, y, height }, gap) => {
  const total = sum(items.map((item) => item.width)) + gap * (items.length - 1);
  const start = centered(x, width, total);
  return items.map((item, i) => ({
    ...item,
    area: { x: start + sum(items.slice(0, i).map((other) => other.width + gap)), y, width: item.width, height },
  }));
};

// Cantinho de som e pausa: os desenhos são pequenos, mas ficam longe o bastante para o dedo não errar (44 px cada)
const soundArea = ({ zoom, insets, width }) => ({
  x: width - insets.right - 9 - 15 * zoom,
  y: insets.top + 8,
  width: 15 * zoom,
  height: 13 * zoom,
});
const pauseArea = (view) => ({
  ...soundArea(view),
  x: soundArea(view).x + 2 - Math.max(25 * view.zoom, Math.ceil(44 / view.unit)),
  width: 11 * view.zoom,
});

const soundButton = (view, muted) => ({
  id: 'sound',
  label: 'Som',
  pressed: !muted,
  icon: muted ? 'iconSoundOff' : 'iconSoundOn',
  style: null,
  action: { type: 'sound' },
  area: soundArea(view),
});

// O desenho de cada comando: a tecla ou, no toque, o botão da tela
const KEY_ART = deepFreeze({
  '←': { key: 'keyLeft', touch: 'iconLeft', letters: 'padLeft' }, '→': { key: 'keyRight', touch: 'iconRight', letters: 'padRight' },
  '↑': { key: 'keyUp', touch: 'iconJump', letters: 'padA', symbols: 'padCross', flipped: 'padLowB' },
  '↓': { key: 'keyDown', touch: 'iconRoll', letters: 'padB', symbols: 'padRing', flipped: 'padRightA' },
  P: { key: 'keyP', touch: 'iconPause', letters: 'padMenu' }, M: { key: 'keyM', touch: 'iconSoundOn' }, // o controle não tem botão de som
  '␣': { key: 'keySpace' }, // só no teclado: nos outros, pular já tem o seu botão
});
const keyArt = ({ touch, pad }, keys = '') => [...keys].map((key) => KEY_ART[key] ?? {})
  .map((art) => SPRITES[pad ? art[pad] ?? art.letters : touch ? art.touch : art.key]).filter(Boolean);

// --- Ovos e selos, no cartão do mapa e nas placas -------------------------------------------------------

// Um ovo: salvo, em cores; visto e perdido, meio apagado; desconhecido, só a sombra
const drawEgg = (frame, egg, state, x, y, zoom) => {
  const sprite = enlarge(eggSprite(egg), zoom);
  frame.blit(sprite, x, y, state === 'none' ? COLOR.uiWoodDark : 0);
  if (state === 'none') drawText(frame, '?', x + 10 * zoom, y + 9 * zoom, { align: 'center', zoom, color: COLOR.uiWoodLight });
  if (state !== 'seen') return;
  for (let row = 0; row < 24; row++) for (let column = row % 2; column < 20; column += 2) {
    if (sprite.get(column * zoom, row * zoom)) frame.rect(x + column * zoom, y + row * zoom, zoom, zoom, COLOR.uiHollow);
  }
};
const eggStateIn = ({ eggs, seen }, i) => (eggs[i] ? 'saved' : seen[i] ? 'seen' : 'none');

// Um selo: "under" é o que está ali enquanto ele não foi ganho. "press" são os segundos desde o carimbo; logo antes, ele vem caindo de
// perto dos olhos, e logo depois levanta poeira
const drawSeal = (frame, { icon, under, isDone, press = 9 }, x, y, zoom) => {
  const isDown = isDone && press >= 0;
  frame.blit(enlarge(SPRITES[isDown ? icon : under], zoom), x, y);
  if (isDone && press < 0 && press > -0.18) {
    const size = zoom + (press < -0.08 ? 2 : 1), shift = Math.round(8.5 * (size - zoom));
    frame.blit(enlarge(SPRITES[icon], size), x - shift, y - shift);
  }
  if (!isDown || press > 0.3) return;
  for (let k = 0; k < 12; k++) {
    const angle = (k / 12) * Math.PI * 2, far = 9 * zoom + press * 34 * zoom * (k % 2 ? 1 : 0.7), size = press < 0.16 ? zoom : 1;
    const column = x + 8.5 * zoom + Math.cos(angle) * far, row = y + 8.5 * zoom + Math.sin(angle) * far;
    frame.rect(Math.round(column), Math.round(row), size, size, k % 3 ? COLOR.uiMid : COLOR.uiLight);
  }
};

// O que se conta de cada ovo e de cada selo de uma fase
const eggFacts = (level, record) => level.eggs.map((egg, i) => (
  { egg, state: eggStateIn(record, i), isDone: record.eggs[i], text: say(record.eggs[i] ? egg.name : egg.hint), hop: 0 }
));
// "next" é o ouro que ainda falta a quem já ganhou o selo
const sealFacts = (level, record) => BADGES.map((badge) => {
  const isDone = badge.isWon(level, record), { gold } = badge, isGold = Boolean(gold?.isWon(level, record));
  const factsOf = ({ name, icon, note }) => ({ name: say(name), icon, note: note(level) });
  return { ...factsOf(isGold ? gold : badge), under: `${badge.icon}Blank`, isDone, next: gold && isDone && !isGold ? factsOf(gold) : null };
});

// O texto da tira fala de uma coisa por vez: primeiro o que falta, depois o ouro e quem já foi salvo. "part" é o desenho de que se fala
const cluesOf = (eggs, seals) => {
  const ofEggs = eggs.map(({ text, isDone }, i) => ({ part: `egg${i}`, isDone, text }));
  const ofSeals = seals.map(({ name, note, isDone }, i) => ({ part: `seal${i}`, isDone, text: sayPair(name, note) }));
  const golds = seals.flatMap(({ next }, i) => (next ? [{ part: `seal${i}`, isDone: false, text: sayPair(next.name, next.note) }] : []));
  const isMissing = ({ isDone }) => !isDone;
  return [...ofEggs.filter(isMissing), ...ofSeals.slice(0, 2).filter(isMissing), ...golds, ...ofEggs.filter(({ isDone }) => isDone)];
};

// Quanto os blocos que falam dos ovos e dos selos precisam de altura: cabe o nome e a pista de qualquer um destes
const eggNeeds = (eggs, seals = []) => {
  const texts = eggs.flatMap(({ name, hint }) => [say('{name}!', { name }), say(hint)]), marks = seals.map(({ name, note }) => sayPair(name, note));
  return {
    eggRows: (width) => Math.max(24, deepestOf(texts, width - 26) + 3) * EGGS_PER_LEVEL,
    clue: (width) => 2 + Math.max(...[...texts, ...marks].map((text) => linesDepth(wrapEvenly(text, width)))),
    sealLine: (width) => Math.max(17, ...seals.map((seal) => linesHeight([seal.name, seal.note].flatMap((text) => wrapEvenly(text, width - 61))))),
  };
};

// Os blocos que o cartão e as placas têm em comum. Cada um desenha na área que recebe
const SHARED_BLOCKS = {
  // um ovo por linha, com o nome de quem foi salvo ou a pista de quem falta
  eggRows: (frame, { x, y, width, height }, { eggs, zoom }) => eggs.forEach(({ egg, state, isDone, text, hop }, i) => {
    const row = y + Math.round((height / eggs.length) * i), lines = wrapEvenly(text, width - 26 * zoom, zoom);
    const top = row + Math.max(0, Math.round((24 - linesHeight(lines)) / 2)) * zoom;
    drawEgg(frame, egg, state, x, row - Math.round(hop * zoom), zoom);
    drawLines(frame, lines, x + 26 * zoom, top, { zoom, colorOf: () => (isDone ? COLOR.uiMid : COLOR.uiLight) });
  }),
  // selos e ovos numa tira só, em tamanho inteiro ou pela metade; a setinha aponta de quem fala o texto de baixo
  strip: (frame, { x, y, height }, { eggs, seals, clue, zoom, clock }) => {
    const size = height / 24, from = (seals.length ? 66 : 0) * size, tips = {};
    seals.forEach((seal, i) => {
      tips[`seal${i}`] = x + (i * 19 + 8.5) * size;
      drawSeal(frame, seal, x + i * 19 * size, y + 4 * size, size);
    });
    eggs.forEach(({ egg, state, hop }, i) => {
      const left = x + from + i * 24 * size;
      tips[`egg${i}`] = left + 10 * size;
      drawEgg(frame, egg, state, left, y - Math.round(hop * size), size);
    });
    if (!clue) return;
    const tip = Math.round(tips[clue.part]), lift = clock % 0.8 < 0.4 ? 0 : 1;
    for (let k = 0; k < 3; k++) frame.rect(tip - k * zoom, y + height + (k - 0.5) * zoom + lift, (k * 2 + 1) * zoom, zoom, COLOR.uiMid);
  },
  clue: (frame, { x, y, width }, { clue, zoom }) => {
    if (!clue) return;
    const color = clue.isDone ? COLOR.uiMid : COLOR.uiLight;
    drawLines(frame, wrapEvenly(clue.text, width, zoom), x, y + zoom * 2, { zoom, colorOf: () => color });
  },
  // os selos um embaixo do outro, com o que cada um pede; o que não cabe numa linha ganha duas
  sealRows: (frame, { x, y, width }, { seals, zoom }) => seals.forEach((seal, i) => {
    const { name, note } = seal.next ?? seal, isDone = seal.isDone && !seal.next; // quem já o ganhou lê quanto falta para o ouro
    const row = y + i * 18 * zoom, room = width - 22 * zoom, whole = isDone ? name : sayPair(name, note);
    const lines = textWidth(whole, zoom) <= room ? [whole] : [name, note], top = row + Math.round((17 - linesHeight(lines)) / 2) * zoom;
    drawSeal(frame, seal, x, row, zoom);
    drawLines(frame, lines, x + 22 * zoom, top, { zoom, colorOf: (line) => (isDone || (lines[1] && !line) ? COLOR.uiMid : COLOR.uiLight) });
  }),
  // os três lado a lado, e ao lado o próximo a ganhar
  sealLine: (frame, { x, y, width, height }, { seals, zoom }) => {
    seals.forEach((seal, i) => drawSeal(frame, seal, x + i * 19 * zoom, y + Math.round((height - 17 * zoom) / 2), zoom));
    const missing = seals.find(({ isDone }) => !isDone) ?? seals.find(({ next }) => next)?.next, fold = (text) => wrapEvenly(text, width - 61 * zoom, zoom);
    const title = fold(missing ? missing.name : say('TODOS OS SELOS!')), lines = [...title, ...(missing ? fold(missing.note) : [])];
    const top = y + Math.round((height / zoom - linesHeight(lines)) / 2) * zoom;
    drawLines(frame, lines, x + 61 * zoom, top, { zoom, colorOf: (i) => (i < title.length ? COLOR.uiMid : COLOR.uiLight) });
  },
};

// --- Placar da fuga ----------------------------------------------------------------------------------

const formatTime = (seconds) => `${Math.floor(seconds / 60)}:${String(Math.floor(seconds % 60)).padStart(2, '0')}`;

// O canto do placar: os pontos, o recorde embaixo ("best") e os pequis ("pequi"); em "extra", os ovos de ema guardados. Numa tela
// estreita sai o recorde, para a trilha caber; numa tela baixa fica tudo numa linha só. "width" é a linha mais comprida
const scoreArea = (view) => {
  const { zoom, insets } = view, isRow = isLow(view), hasBest = !isRow && view.width >= 172 * zoom, line = 12 * zoom;
  const x = insets.left + 9, y = insets.top + 8, points = textWidth('00000', zoom);
  const pequi = isRow ? { x: x + points + 7 * zoom, y } : { x, y: y + line * (hasBest ? 2 : 1) };
  const width = isRow ? pequi.x - x + 13 * zoom + textWidth('000', zoom) : hasBest ? textWidth('HI 00000', zoom) : points;
  return { x, y, width, best: hasBest ? y + line : null, pequi, extra: pequi.y + line + zoom };
};

const eggStates = ({ world: { level, eggs = [] }, profile }) => {
  const { eggs: saved } = levelRecord(profile, level.id);
  return level.eggs.map((_, i) => (eggs.includes(i) ? 'now' : saved[i] ? 'saved' : 'none'));
};

// O ovo que o faro acusa e a que distância está: de 0, no limite do faro, a 1, em cima dele
const sniffedEgg = (world) => {
  const egg = eggInReach(world);
  return egg ? { secret: egg.secret, near: 1 - eggDistance(world.hero, egg) / world.abilities.sniff } : null;
};

// Os três ovos secretos da fase: cheio o que está com ele agora ou já foi salvo, vazado o que falta. O que o faro acusa
// pisca, mais depressa quanto mais perto
const SLOT_ART = { none: 'slotEmpty', now: 'slotNow', saved: 'slotFull' };
const drawEggSlots = (frame, eggs, x, y, zoom, { sniffed = null, clock = 0 } = {}) => {
  const step = 11 * zoom, left = Math.round(x - (step * eggs.length - zoom) / 2);
  const beat = sniffed ? lerp(1.1, 0.35, sniffed.near) : 1, isLit = clock % beat < beat * 0.45;
  eggs.forEach((state, i) => {
    const isCalling = sniffed?.secret === i && isLit;
    frame.blit(enlarge(SPRITES[isCalling ? 'slotCall' : SLOT_ART[state]], zoom), left + i * step, y - (isCalling ? zoom : 0));
  });
};

// A trilha da fase numa linha: o que já queimou, o tatu e o abrigo no fim. "flame" e "tatu" são lugares do mundo; se o fogo o
// alcançou ("isCaught"), a chama fica logo atrás dele, à vista. No mundo ao avesso ("isBack"), ela corre da direita para a esquerda
const drawTrail = (frame, { x, y, width }, { level: { start, exit, fire }, flame, tatu, isCaught = false, isBack = false }, zoom, clock) => {
  const thick = 2 * zoom + 1, from = Math.min(start.x, fire?.from ?? start.x);
  const place = (worldX) => Math.round(clamp((worldX - from) / (exit.x - from), 0, 1) * width), here = place(tatu);
  const burnt = isCaught ? Math.max(0, here - 9 * zoom) : place(flame), end = Math.max(burnt, here);
  const at = (along) => (isBack ? x + width - along : x + along); // do começo da trilha para a tela
  const stretch = (start, stop, color) => frame.rect(at(isBack ? stop : start), y, stop - start, thick, color);
  frame.rect(x - 1, y - 1, width + 2, thick + 2, COLOR.uiInk);
  frame.rect(x, y, width, thick, COLOR.uiWoodDark);
  stretch(0, burnt, COLOR.uiDeep);
  stretch(burnt, end, COLOR.uiMid);
  const mark = (name, along) => {
    const usual = enlarge(SPRITES[name], zoom), sprite = isBack ? mirrorOf(usual) : usual;
    frame.blit(sprite, at(along) - sprite.width / 2, y - sprite.height / 2);
  };
  mark('iconHome', width + 8 * zoom);
  mark(clock % 0.24 < 0.12 ? 'iconFlame1' : 'iconFlame2', burnt);
  mark('iconTatu', here);
};

// No alto, a trilha, entre o placar e a pausa. Embaixo dela, os ovos secretos; com a tela baixa, eles vão ao lado
const drawChase = (frame, view, game, clock) => {
  const { zoom } = view, { world } = game, score = scoreArea(view), eggs = eggStates(game), isRow = isLow(view);
  const slots = isRow ? (eggs.length * 11 + 3) * zoom : 0;
  const left = score.x + score.width + 10 * zoom, right = pauseArea(view).x - 21 * zoom - slots; // com a folga do abrigo
  const width = Math.round(Math.min(clamp(view.width * 0.28, 84, 190), right - left));
  const isBack = isFlipped(game), room = isBack ? 8 * zoom : 0; // ao avesso, a folga do abrigo é do lado do placar
  const x = clamp(centered(0, view.width, width + slots), left + room, right - width + room), y = score.y + (isRow ? 6 : 8) * zoom;
  drawTrail(frame, { x, y, width }, { level: world.level, flame: world.fire.x, tatu: world.hero.x, isBack }, zoom, clock);
  const [middle, top] = isRow ? [x + width + slots / 2 + 18 * zoom, y - 4 * zoom] : [x + width / 2, y + 9 * zoom];
  drawEggSlots(frame, eggs, middle, top, zoom, { sniffed: sniffedEgg(world), clock });
};

const drawHud = (frame, view, game, clock) => {
  const { zoom } = view, { x, y, best: bestY, pequi, extra } = scoreArea(view), { world, profile, effects } = game;
  if (!world.level.exit) return; // no refúgio não há o que contar
  const popping = effects.scorePop > 0 && Math.floor(effects.scorePop * 12) % 2 === 0;
  const best = Math.max(world.score, levelRecord(profile, world.level.id).best);
  drawText(frame, formatScore(world.score), x, popping ? y - 1 : y, { zoom, color: popping ? COLOR.uiMid : COLOR.uiLight });
  if (bestY) drawText(frame, `HI ${formatScore(best)}`, x, bestY, { zoom, color: COLOR.uiMid });
  frame.blit(enlarge(SPRITES.iconPequi, zoom), pequi.x, pequi.y - (isLow(view) ? 2 : 1) * zoom);
  drawText(frame, String(earnedPequis(world)), pequi.x + 13 * zoom, pequi.y + (isLow(view) ? 0 : zoom), { zoom });
  for (let i = 0; i < world.hero.chances; i++) frame.blit(enlarge(SPRITES.egg1, zoom), x + i * 12 * zoom, extra);
  drawChase(frame, view, game, clock);
};

// --- Abertura da fase ----------------------------------------------------------------------------------
// "FASE 4" pequeno, o nome grande e a frase da ficha. As letras caem no lugar uma a uma e, no fim, o vento as leva.

// Letra dourada, clara em cima e alaranjada embaixo, como as do letreiro
const gilded = new Map();
const gild = (glyph) => {
  if (!gilded.has(glyph)) {
    const art = new Raster(glyph.width, glyph.height);
    for (let y = 0; y < glyph.height; y++) for (let x = 0; x < glyph.width; x++) {
      const row = y - GLYPH_ASCENT;
      if (glyph.get(x, y)) art.set(x, y, row < 2 ? COLOR.uiLight : row < 5 ? COLOR.uiMid : COLOR.uiAmber);
    }
    gilded.set(glyph, art);
  }
  return gilded.get(glyph);
};

// Escreve com cada letra num ponto do seu caminho: "placeOf" diz quanto ela está fora do lugar, ou null se não aparece.
// Sem "color", ela sai dourada
const drawFlyingText = (frame, text, x, y, { zoom, color = 0, placeOf }) => {
  const letters = [];
  [...text.toUpperCase()].reduce((at, letter, i) => {
    const glyph = glyphOf(letter), place = glyph && placeOf(i);
    if (place) letters.push({ glyph, x: at + Math.round(place[0]), y: y + Math.round(place[1]) });
    return at + advanceOf(letter) * zoom;
  }, Math.round(x - textWidth(text, zoom) / 2));
  for (const { glyph, x: left, y: top } of letters) {
    frame.blit(outlineOf(glyph, zoom), left - zoom, top - (GLYPH_ASCENT + 1) * zoom, COLOR.uiInk);
  }
  for (const { glyph, x: left, y: top } of letters) {
    frame.blit(enlarge(color ? glyph : gild(glyph), zoom), left, top - GLYPH_ASCENT * zoom, color);
  }
};

const openingOf = ({ effects: { banner: notice } }) => (notice?.opens ? notice : null);

// Linhas da abertura: o nome vai no maior tamanho que couber, em uma linha ou, com a tela em pé, em até duas
const planOpening = (view, { name, line }, title) => {
  const { width, zoom } = view, low = isLow(view), room = width - 16, most = zoom === 1 || low ? 1 : 2;
  const fits = (lines, size) => lines.length <= most && lines.every((text) => textWidth(text, size) <= room);
  const size = [3, 2].find((big) => fits(wrapText(name, room, big), big)) ?? zoom;
  const rows = [
    ...(title ? [{ text: title, size: zoom, color: COLOR.uiLight, below: (low ? 4 : 6) * zoom, hasTrim: true }] : []),
    ...wrapEvenly(name, room, size).map((text) => ({ text, size, below: (low ? 4 : 5) * zoom + (size - zoom) * 2 })),
    ...wrapEvenly(line, room, zoom).map((text) => ({ text, size: zoom, color: COLOR.uiLight, below: 2 * zoom })),
  ];
  const top = zoom === 1 ? 62 : scoreArea(view).y + (low ? 17 : 44) * zoom;
  const gapAfter = ({ text, below }, next) => Math.max(below, (pitchOf(next.text, text) - 6) * next.size); // cabe o acento de baixo
  const depths = rows.map((row, i) => row.size * 7 + (rows[i + 1] ? gapAfter(row, rows[i + 1]) : 0));
  return rows.map((row, i) => ({ ...row, y: top + sum(depths.slice(0, i)) }));
};

// O caminho de cada letra de um título: cai no lugar, passa um pouco dele e volta; na saída, sobe e se espalha. "row" atrasa as linhas
// de baixo
const letterFlight = ({ age, rest, size, row = 0 }) => (i) => {
  if (REDUCED_MOTION) return age > 0.1 && rest > 0.1 ? [0, 0] : null;
  const come = (age - row * 0.13 - i * 0.018) / 0.26, gone = (0.5 - rest - i * 0.009) / 0.24;
  if (come <= 0 || gone >= 1) return null;
  const back = Math.min(1, come) - 1, landed = 1 + 2.4 * back ** 3 + 1.4 * back ** 2; // passa um pouco do lugar e volta
  return [Math.max(0, gone) ** 2 * 18 * size, (landed - 1) * 9 * size - Math.max(0, gone) ** 2 * 4 * size];
};

const drawOpening = (frame, view, game) => {
  const { age, life } = openingOf(game), { name, line = '' } = game.world.level, middle = view.width / 2, rest = life - age;
  planOpening(view, { name: say(name), line: say(line) }, stageTitle(game.index)).forEach(({ text: words, y, size, color, hasTrim }, row) => {
    drawFlyingText(frame, words, middle, y, { zoom: size, color, placeOf: letterFlight({ age, rest, size, row }) });
    if (!hasTrim) return;
    // um fio de cada lado
    const long = Math.round(smoothstep(Math.min(age, rest - 0.1) / 0.4) * 30) * size, half = textWidth(words, size) / 2 + 7 * size;
    if (long > 2) for (const left of [middle - half - long, middle + half]) {
      frame.rect(left - 1, y + 3 * size - 1, long + 2, size + 2, COLOR.uiInk);
      frame.rect(left, y + 3 * size, long, size, COLOR.uiAmber);
    }
  });
};

// --- A tarja do alto: dicas, placas do caminho e avisos ----------------------------------------------------
// Sempre no mesmo lugar, embaixo da trilha, onde o tatu não passa.

// Chapa escura com um fio de cor
const drawPlate = (frame, area, trim) => (
  [COLOR.uiInk, trim, COLOR.uiHollow].forEach((color, i) => roundedBox(frame, inflate(area, -i), color))
);

// Onde ela cabe: na tela larga, no meio, ao lado do placar; nas outras, de lado a lado, embaixo dele e dos ovos guardados
const stripRoom = (view, { chances }) => {
  const { width, zoom, insets } = view, { y, extra } = scoreArea(view), eggs = chances * 12 * zoom;
  const side = zoom === 1 ? Math.max(84, (width - 480) / 2) : isLow(view) && eggs ? insets.left + 13 + eggs : insets.left + 6;
  const top = zoom === 1 ? y + 28 : isLow(view) ? y + 15 * zoom : Math.max(y + 28 * zoom, extra + zoom + (eggs ? 13 * zoom : 0));
  return { x: side, width: width - side * 2, y: top };
};

// Desenhos à esquerda e linhas de texto à direita: [{ text, size, color }]
const talkWidth = (lines) => Math.max(...lines.map(({ text, size }) => textWidth(text, size)));
const drawTalk = (frame, view, game, { pictures, lines, slide, paintBox }) => {
  const { zoom } = view, room = stripRoom(view, game.world.hero), pad = (isLow(view) ? 4 : 5) * zoom, gap = 3 * zoom;
  const across = sum(pictures.map(({ width }) => width + gap)) + (pictures.length ? gap : 0);
  const wide = across + talkWidth(lines) + pad * 2 + 2 * zoom;
  const pitches = lines.slice(1).map(({ text, size }, k) => {
    const above = lines[k];
    return 7 * above.size + (pitchOf(text, above.text) - 7) * Math.max(size, above.size);
  });
  const tops = lines.map((_, i) => sum(pitches.slice(0, i)));
  const deep = tops.at(-1) + 7 * lines.at(-1).size, tall = Math.max(deep, ...pictures.map(({ height }) => height)) + pad * 2;
  const area = { x: centered(room.x, room.width, wide), y: room.y - Math.round((1 - slide) * 9), width: wide, height: tall };
  paintBox(frame, area);
  pictures.reduce((x, art) => {
    frame.blit(art, x, area.y + Math.round((tall - art.height) / 2));
    return x + art.width + gap;
  }, area.x + pad + zoom);
  const left = area.x + pad + zoom + across, top = area.y + Math.round((tall - deep) / 2);
  lines.forEach(({ text, size, color }, i) => drawText(frame, text, left, top + tops[i], { zoom: size, color }));
};

// A miniatura da peça que uma conquista dá
const prizeArt = (goal) => thumbOf(...pieceOf(goal));
// Aviso do que acabou de acontecer: o ovo achado, a segunda chance, a conquista. O texto do aviso é a chave, em português
const NOTICE_ART = { 'O OUTRO LADO': 'iconFlip', 'OVO DE EMA!': 'egg1', 'SEGUNDA CHANCE!': 'egg1' };
const noticeArt = ({ eggs }, { text, detail }) => {
  const egg = eggs.find(({ name }) => name === detail), prize = text === 'CONQUISTA!' && ACHIEVEMENTS.find(({ name }) => name === detail);
  return egg ? eggSprite(egg) : prize ? prizeArt(prize) : SPRITES[NOTICE_ART[text]];
};
// O que vai escrito debaixo do nome do aviso. Até o primeiro ovo salvo, o ovo achado vem com o que fazer dele
const noticeDetail = ({ world: { level }, profile, effects: { banner: { detail } } }) => {
  const egg = level.eggs.find(({ name }) => name === detail);
  return egg && !secretsFound(profile) ? say('{name}: LEVE AO ABRIGO', egg) : say(detail);
};
// O desenho do aviso, no maior tamanho que ainda deixa o texto caber ao lado dele, ou nenhum
const NOTICE_MARGINS = 18; // as folgas da tarja, em pixels de letra
const fitsNotice = (text, size, { width }, zoom) => textWidth(text, size) <= width - NOTICE_MARGINS * zoom;
const noticePictures = (view, art, lines, { width }) => {
  const spare = width - talkWidth(lines) - NOTICE_MARGINS * view.zoom;
  const size = art && [isLow(view) ? 1 : view.zoom, 1].find((one) => art.width * one <= spare);
  return size ? [enlarge(art, size)] : [];
};
const drawNotice = (frame, view, game) => {
  const { effects: { banner: { text, detail = '', age, life } }, world: { level, hero } } = game, { zoom } = view;
  const slide = REDUCED_MOTION ? 1 : smoothstep(Math.min(age / 0.18, (life - age) / 0.2));
  if (slide < 0.3) return;
  const room = stripRoom(view, hero), details = detail ? wrapEvenly(noticeDetail(game), room.width - 26 * zoom, zoom) : [];
  const title = say(text), isBig = zoom === 1 && fitsNotice(title, 2, room, zoom);
  const lines = [
    { text: title, size: isBig ? 2 : zoom, color: COLOR.uiMid },
    ...details.map((line) => ({ text: line, size: zoom, color: COLOR.uiLight })),
  ];
  const pictures = noticePictures(view, noticeArt(level, { text, detail }), lines, room);
  drawTalk(frame, view, game, { pictures, lines, slide, paintBox: (sheet, area) => drawPlate(sheet, area, COLOR.uiMid) });
};

// Dica ou placa do caminho
const drawTip = (frame, view, game) => {
  const { tip } = game.effects;
  if (!tip?.text) return;
  const slide = REDUCED_MOTION ? 1 : smoothstep(tip.gone === undefined ? tip.age / 0.16 : 1 - tip.gone / TIP_TIMES.leave);
  if (slide < 0.3) return;
  const { zoom } = view, keys = isFlipped(game) ? flipKeys(tip.keys) : tip.keys, pictures = keyArt(view, keys).map((art) => enlarge(art, zoom));
  const room = stripRoom(view, game.world.hero).width - 14 * zoom - sum(pictures.map(({ width }) => width + 4 * zoom));
  const lines = wrapEvenly(say(tip.text), room, zoom).map((text) => ({ text, size: zoom, color: COLOR.uiLight }));
  const paintBox = tip.isSign ? drawSign : (sheet, area) => drawPlate(sheet, area, COLOR.uiWoodLight);
  drawTalk(frame, view, game, { pictures, lines, slide, paintBox });
};
