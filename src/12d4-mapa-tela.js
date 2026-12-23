// --- A tela do mapa: onde fica cada coisa -------------------------------------------------------------------
// Em cima, o território (12d2) com os marcos; embaixo ou ao lado, o cartão da fase escolhida

// O cartão da fase escolhida é uma pilha de blocos, em uma, duas ou três colunas: [bloco, altura, folga embaixo], em pixels de
// letra. "wide" é a tela larga; "pair", a janela pequena; "tall" e "stack", o celular em pé; "side", deitado, com o mapa do lado. A pista
// fica em cima da linha do modo: "air" é a folga que o acento de lá pede
const CARD_BLOCKS = {
  wide: (name) => [
    [['head', 7, 6], ['name', name, 6], ['sealRows', 54, 0]], [['eggRows', 78, 0]], [['tabs', 20, 5], ['mode', 19, 6], ['start', 28, 0]],
  ],
  pair: (name) => [
    [['head', 7, 6], ['name', name, 5], ['strip', 24, 4], ['clue', 27, 0]], [['mode', 19, 5], ['tabs', 22, 5], ['start', 24, 0]],
  ],
  tall: (name) => [[['head', 7, 6], ['name', name, 5], ['sealLine', 17, 5], ['eggRows', 84, 2], ['mode', 19, 4], ['foot', 22, 0]]],
  stack: (name, strip, clue, air) => [
    [['head', 7, 6], ['name', name, 5], ['strip', strip, 4], ['clue', 27, Math.max(3, air)], ['mode', 19, 4], ['foot', 22, 0]],
  ],
  side: (name, strip, clue, air) => [
    [['head', 7, 5], ['name', name, 3], ['strip', strip, 3], ['clue', clue, Math.max(2, air)], ['mode', 19, 3], ['foot', 20, 0]],
  ],
};
const CLUE_ROOM = Object.freeze({ usual: 27, small: 10 }); // a pista na letra do cartão e, onde ela não cabe, em letra miúda
const CARD_ROOM = Object.freeze({ wide: 560, pair: 400 }); // de que largura para cima cada arrumação serve ao computador
const CARD_COLUMNS = { wide: [182, 0, 148], pair: [0, 86], tall: [0], stack: [0], side: [0] }; // a de largura 0 fica com a sobra

// Quanto os blocos de texto do cartão crescem. Na mesma coluna que o nome da fase ("isShared"), eles aproveitam a linha que um nome
// curto deixa livre. "shrink" é quantas vezes a letra da pista é menor que a do cartão
const cardNeeds = (isShared, tallest, shrink) => {
  const spareIn = (level, width) => (isShared ? tallest - linesHeight(wrapEvenly(say(level.name), width)) : 0);
  const needOf = (id, { spare = spareIn, times = 1 } = {}) => (width) => Math.max(...EGG_STAGES.map((level) => {
    const needs = eggNeeds(level.eggs, sealFacts(level, levelRecord(EMPTY_PROFILE, level.id)));
    return Math.ceil(needs[id](width * times) / times) - spare(level, width);
  }));
  return { eggRows: needOf('eggRows'), clue: needOf('clue', { times: shrink }), sealLine: needOf('sealLine', { spare: () => 0 }) };
};

// Onde fica o botão das melhores fugas: ao lado de COMEÇAR; se ele for estreito, na linha do modo ou, na janela pequena, na dos modos
const BOARD_SPOT = Object.freeze({ side: 22, gap: 4, low: 20, slim: 19, apart: 6 });
const withBoard = (blocks, zoom) => {
  const { side, gap, low, slim, apart } = BOARD_SPOT, { start, foot, mode, tabs } = blocks;
  const cut = (area, by) => ({ ...area, width: area.width - by * zoom });
  const endOf = ({ x, y, width, height }, wide) => ({ x: x + width - wide * zoom, y, width: wide * zoom, height });
  if (foot) return { ...blocks, mode: cut(mode, side + gap), board: { ...endOf(mode, side), y: mode.y - zoom, height: low * zoom } };
  if (start.width > 120 * zoom) return { ...blocks, board: endOf(start, side) };
  return { ...blocks, tabs: cut(tabs, slim + apart), board: endOf(tabs, slim) };
};

const planCard = (view, kind, width, { strip = 24, clueZoom = view.zoom } = {}) => {
  const { zoom } = view, pad = zoom === 1 ? 10 : kind === 'side' ? 5 : 6, inner = Math.floor(width / zoom) - pad * 2;
  const fixed = CARD_COLUMNS[kind], spare = inner - sum(fixed) - 14 * (fixed.length - 1), widths = fixed.map((size) => size || spare);
  const tallest = Math.max(...[...journeyStops(), ...SECRETS].map(({ name }) => linesHeight(wrapEvenly(say(name), widths[0]))));
  const clue = clueZoom < zoom ? CLUE_ROOM.small : CLUE_ROOM.usual;
  const air = 1 + Math.max(...MODES.map((mode) => mostOverhang(say(mode.name), 'rise')));
  const columns = growBlocks(CARD_BLOCKS[kind](tallest, strip, clue, air), widths, cardNeeds(kind !== 'wide', tallest, zoom / clueZoom));
  const { blocks, bottom } = stackBlocks(columns, widths, { zoom, pad });
  return { height: bottom + pad * zoom, blocks: withBoard(blocks, zoom), clueZoom };
};

const mapPlans = new WeakMap(); // a conta é a mesma enquanto não mudam a tela nem a língua
const planMap = (view) => {
  if (mapPlans.get(view)?.tongue !== tongue) mapPlans.set(view, { ...measureMap(view), tongue });
  return mapPlans.get(view);
};
const measureMap = (view) => {
  const { width, height, zoom, insets, portrait } = view, foot = 11 + 8 * zoom, top = insets.top + (zoom === 1 ? 22 : 44);
  const full = height - insets.top - insets.bottom, roomIn = (area) => ({ ...area, top, left: insets.left, foot });
  if (isLow(view)) { // o mapa à esquerda e o cartão à direita; se faltar altura, a tira dos ovos encolhe e, depois, a letra da pista
    const wide = Math.max(294, Math.round(width * 0.46)), x = width - insets.right - wide - 3, area = { x: 0, y: 0, width: x - 3, height };
    const plans = [{}, { strip: 12 }, { strip: 12, clueZoom: 1 }].map((sizes) => planCard(view, 'side', wide, sizes));
    const { blocks, clueZoom, height: tall } = plans.find((plan) => plan.height <= full - 6) ?? plans.at(-1);
    const y = insets.top + Math.max(3, Math.round((full - tall) / 2));
    return { area, room: roomIn(area), blocks, clueZoom, card: { x, y, width: wide, height: tall } };
  }
  const wide = width - insets.left - insets.right - 6;
  const rowsOver = (card) => (full - card.height - 5 - top + insets.top) / (MARK_ROOM.height + foot); // fileiras do mapa à vista
  const isWide = zoom === 1 && wide >= CARD_ROOM.wide, isPair = !portrait || (zoom === 1 && wide >= CARD_ROOM.pair);
  const kinds = isWide ? ['wide'] : isPair ? ['pair'] : ['tall', 'stack'], plans = kinds.map((kind) => planCard(view, kind, wide));
  const usual = plans.length > 1 && rowsOver(plans[0]) < 3.4 ? plans[1] : plans[0];
  const { blocks, height: tall } = portrait && rowsOver(usual) < 2 ? planCard(view, 'stack', wide, { strip: 12 }) : usual;
  const y = height - insets.bottom - tall - 3, area = { x: 0, y: 0, width, height: y - 2 };
  return { area, room: roomIn(area), blocks, clueZoom: zoom, card: { x: insets.left + 3, y, width: wide, height: tall } };
};

// --- O cartão -----------------------------------------------------------------------------------------------

// De que o cartão pequeno fala agora: a cada pouco, a pista seguinte
const clueOf = ({ ui: { clue, clueAt }, time }) => clue + Math.floor((time - clueAt) / 4.5);

const MODE_ICONS = { brisa: 'modeBrisa', ventania: 'modeVentania', redemoinho: 'modeRedemoinho' };
const drawModeLine = (frame, { x, y, width }, mode, zoom, isLucky) => {
  const flames = 1 + MODES.indexOf(mode), isWide = width >= 140 * zoom, name = say(mode.name);
  const worth = `×${sayNumber(mode.pequis * (isLucky ? LUCKY.times : 1))}`;
  drawText(frame, name, x, y, { zoom, color: COLOR.uiMid });
  const speed = isWide ? say(['LENTO', 'NORMAL', 'VELOZ'][flames - 1]) : ''; // o que muda: o fogo e o valor do pequi
  const at = y + Math.max(10, pitchOf(speed, name) - 1) * zoom;
  for (let i = 0; i < flames; i++) frame.blit(enlarge(SPRITES.flameSmall, zoom), x + i * 8 * zoom, at);
  const next = x + (flames * 8 + 4) * zoom;
  if (speed) drawText(frame, speed, next, at + zoom, { zoom });
  const right = isWide ? next + textWidth(speed, zoom) + 10 * zoom : next + 2 * zoom;
  frame.blit(enlarge(SPRITES.iconPequi, zoom), right, at - zoom);
  drawText(frame, worth, right + 12 * zoom, at + zoom, { zoom, color: isLucky ? COLOR.uiMid : COLOR.uiLight });
};

// O nome da fase, em linhas; o da trancada é segredo
const nameLines = ({ level, isReady, zoom }, width) => (isReady ? wrapEvenly(say(level.name), width, zoom) : ['???']);

// O que cada bloco do cartão desenha, na área dele
const CARD_PARTS = {
  ...SHARED_BLOCKS,
  head: (frame, { x, y, width }, { index, level, record, isReady, isHaven, zoom }) => {
    const title = isHaven ? say('FIM DA JORNADA') : stageTitle(index), right = x + width;
    drawText(frame, title, x, y, { zoom, color: COLOR.uiAmber });
    if (isHaven || !isReady) return;
    const clock = 15 * zoom, gap = 8 * zoom, room = width - textWidth(title, zoom) - gap, points = formatScore(record.best);
    const usual = formatTime(record.time ? record.time / 10 : level.par), times = record.time ? [usual] : [say('META {time}', { time: usual }), usual];
    const beside = times.find((text) => clock + textWidth(text, zoom) <= room), time = beside ?? times.find((text) => textWidth(text, zoom) <= room);
    if (!time) return; // sem espaço, primeiro sai a palavra, depois o relógio e, por fim, o tempo
    const spare = room - textWidth(time, zoom) - (beside ? clock : 0) - gap;
    const best = record.best ? [`HI ${points}`, points].find((text) => textWidth(text, zoom) <= spare) : '';
    const at = right - (best ? textWidth(best, zoom) + gap : 0) - textWidth(time, zoom);
    if (best) drawText(frame, best, right, y, { zoom, align: 'right', color: COLOR.uiMid });
    drawText(frame, time, at, y, { zoom });
    if (beside) frame.blit(enlarge(SPRITES.iconClock, zoom), at - 14 * zoom, y - 2 * zoom);
  },
  name: (frame, { x, y, width }, facts) => (
    drawLines(frame, nameLines(facts, width), x, y, { zoom: facts.zoom, colorOf: () => COLOR.uiMid })
  ),
  mode: (frame, area, { mode, zoom, isLucky }) => drawModeLine(frame, area, mode, zoom, isLucky),
  clue: (frame, area, { clueZoom, ...facts }) => SHARED_BLOCKS.clue(frame, area, { ...facts, zoom: clueZoom }),
};

// --- A tela -------------------------------------------------------------------------------------------------

// Botões do cartão: os três modos, com o escolhido em dourado, e COMEÇAR. Numa coluna só, dividem a última linha
const cardButtons = ({ blocks, card }, facts) => {
  const { profile, level, isReady, isHaven, nudge, zoom } = facts;
  const at = ({ x, y, width, height }) => ({ x: card.x + x, y: card.y + y, width, height }), tabs = at(blocks.tabs ?? blocks.foot);
  const gap = 2 * zoom, size = blocks.tabs ? Math.floor((tabs.width - gap * 2) / 3) : 22 * zoom, taken = (size + gap) * 3 + gap;
  const whole = blocks.start ? at(blocks.start) : { ...tabs, x: tabs.x + taken, width: tabs.width - taken };
  const hasBoard = isReady && !isHaven, board = at(blocks.board);
  const start = hasBoard && board.y === whole.y ? { ...whole, width: board.x - gap * 2 - whole.x } : whole;
  const beside = facts.flip?.isSnug ? facts.flip.area.width + gap : 0;
  // no refúgio não há fogo: some o modo
  const line = blocks.start ? whole : tabs, area = isHaven ? { ...line, x: line.x + beside, width: line.width - beside } : start;
  const [text, label] = isHaven ? ['ENTRAR', 'Entrar no refúgio'] : ['COMEÇAR', say('Começar {name}', level)];
  const shut = area.width > textWidth(say('TRANCADA'), zoom) + 10 * zoom ? 'TRANCADA' : ''; // sem espaço, só o cadeado
  const play = { id: 'play', tight: true, isFirst: true, isCommand: true, action: { type: 'play' }, area, nudge };
  return [
    ...(isHaven ? [] : MODES).map(({ id, name, info }, i) => ({
      id: `mode-${id}`, label: say('Modo {name}: {info}', { name, info }), icon: MODE_ICONS[id], style: id === profile.mode ? GOLD : WOOD,
      pressed: id === profile.mode, tight: true, action: { type: 'mode', id },
      area: { x: tabs.x + (size + gap) * i, y: tabs.y, width: size, height: tabs.height },
    })),
    isReady
      ? { ...play, label, text, icon: 'iconPlay', style: GOLD }
      : {
        ...play, label: isHaven ? 'Refúgio trancado' : 'Fase trancada', text: shut, icon: 'iconLock', style: DULL,
        disabled: true, answers: true,
      },
    ...(hasBoard ? [{ ...RANKING_BUTTON, tight: true, action: { type: 'ranking' }, area: board }] : []),
  ];
};

// No cartão do refúgio, onde fica o botão que vira o mundo: no lugar do modo ou, se ali ele taparia o ninho, só o desenho dele, ao lado
// de ENTRAR ("isSnug")
const flipPlace = ({ blocks, card }, facts) => {
  const { profile, level, isReady, isHaven, zoom, clueZoom } = facts;
  if (!isHaven || !isReady || !canFlip(profile)) return null;
  const { mode, tabs, foot, start, board } = blocks, { x, y, width, height } = tabs ?? { ...mode, y: mode.y - zoom, height: 20 * zoom };
  const words = say(level.line), { spot, from } = plainRoom({ card, blocks }, facts, words);
  const deep = linesHeight(wrapEvenly(words, spot.width, clueZoom)) * clueZoom + (EGG_GRID.height + EGG_GRID.gap) * zoom;
  const isSnug = x === spot.x && from + deep > y;
  if (isSnug) return { isSnug, area: { x: card.x + (tabs ?? foot).x, y: card.y + (start ?? foot).y, width: 22 * zoom, height: (start ?? foot).height } };
  const whole = board && Math.abs(board.y - y) < 4 * zoom ? Math.max(width, board.x + board.width - x) : width; // sem o ranking ao lado
  return { isSnug, area: { x: card.x + x, y: card.y + y, width: whole, height } };
};
const flipButtons = ({ profile, flip }) => (!flip ? [] : [{
  id: 'flip', label: profile.flipped ? 'Desvirar o mundo' : 'Virar o mundo ao avesso', text: flip.isSnug ? '' : profile.flipped ? 'DESVIRAR' : 'AO AVESSO',
  icon: 'iconFlip', style: WOOD, pressed: Boolean(profile.flipped), tight: true, action: { type: 'flip' }, area: flip.area,
}]);

// No refúgio, em quantas fases cada selo já foi ganho
const sealCounts = (profile) => BADGES.map((badge, i) => {
  const most = EGG_STAGES.length, won = EGG_STAGES.filter((level) => badgesOf(level, levelRecord(profile, level.id))[i]).length;
  return { ...badge, name: say(badge.name), under: `${badge.icon}Blank`, isDone: won === most, note: say('{won} DE {most}', { won, most }) };
});

// O que o cartão conta da fase escolhida
const cardFacts = (game, { level, index }) => {
  const { profile } = game, record = levelRecord(profile, level.id), isReady = canEnter(profile, index), isHaven = index === LEVELS.length;
  const eggs = eggFacts(level, record), seals = isHaven ? sealCounts(profile) : sealFacts(level, record);
  const clues = isReady && !isHaven ? cluesOf(eggs, seals) : [];
  const clue = clues.length ? clues[wrap(clueOf(game), clues.length)] : null;
  const answer = { nudge: nudgeOf(game, 'play'), isRefused: isRefused(game, 'play'), isLucky: luckyLevel(profile, game.today) === level };
  return { profile, level, index, record, isReady, isHaven, eggs, seals, clue, mode: modeOf(profile), ...answer };
};

// O que falta para uma fase abrir. O nome da que também está trancada continua em segredo
const keyTo = (profile, index) => {
  if (isSecret(index)) return say('SALVE {n} OVOS SECRETOS PARA ABRIR: VOCÊ TEM {found}', { n: levelAt(index).secret.eggs, found: secretsFound(profile) });
  if (canEnter(profile, index - 1)) return say('COMPLETE {name} PARA ABRIR', levelAt(index - 1));
  return index < LEVELS.length ? say('COMPLETE A FASE {n} PARA ABRIR', { n: index }) : say('COMPLETE AS {n} FASES PARA ABRIR', { n: LEVELS.length });
};

// A soma da jornada, numa linha centrada: os pontos e, com todas as fases cronometradas, o tempo
const drawTotals = (frame, middle, y, { best, time }, zoom) => {
  const points = `HI ${formatScore(best)}`, clock = time ? formatTime(time / 10) : '', apart = clock ? 24 * zoom : 0; // o relógio e as folgas dele
  const left = Math.round(middle - (textWidth(points, zoom) + apart + textWidth(clock, zoom)) / 2), next = left + textWidth(points, zoom) + apart;
  drawText(frame, points, left, y, { zoom, color: COLOR.uiMid });
  if (!clock) return;
  frame.blit(enlarge(SPRITES.iconClock, zoom), next - 14 * zoom, y - 2 * zoom);
  drawText(frame, clock, next, y, { zoom });
};

// O espaço livre do cartão sem pistas, em pixels, de cima ("from") a baixo ("floor"): na tela larga, a coluna do centro; nas outras,
// entre o nome e os botões ou, na mesma coluna, a linha do modo (no refúgio, o botão que vira o mundo). A cedilha de cima e o acento
// de baixo também ocupam lugar
const plainRoom = ({ card, blocks }, facts, words) => {
  const { mode, isReady, flip, zoom } = facts, { eggRows, name, foot } = blocks;
  if (eggRows && eggRows.x !== name.x) return { spot: eggRows, from: eggRows.y, floor: card.height - eggRows.y };
  const titles = nameLines(facts, name.width), end = foot?.y ?? card.height - 8 * zoom;
  const from = name.y + (linesHeight(titles) + Math.max(3, pitchOf(words, titles.at(-1)) - 7)) * zoom;
  const overMode = blocks.mode.y - Math.max(1, mostOverhang(say(mode.name), 'rise')) * zoom;
  const overFlip = flip && !flip.isSnug ? flip.area.y - card.y - 2 * zoom : end;
  return { spot: name, from, floor: blocks.mode.x !== name.x ? end : isReady ? overFlip : overMode };
};

// O ninho da jornada: uma coluna para cada fase, com os três ovos dela, mais juntas quando são muitas para a largura. "gap" é a folga
// em cima dele; embaixo, em pixels de letra, vão a conta dos ovos e a soma da jornada, se couberem, ou só o ar até o botão
const EGG_GRID = deepFreeze({ column: 12, row: 11, height: 33, gap: 5, under: { totals: 31, count: 18, none: 7 } });
const drawEggGrid = (frame, nests, profile, { middle, top, size, width }) => {
  const step = Math.min(EGG_GRID.column, Math.floor(width / nests.length / size));
  nests.forEach(({ id }, column) => levelRecord(profile, id).eggs.forEach((isSaved, row) => {
    const art = enlarge(SPRITES[isSaved ? 'eggSaved' : 'eggUnknown'], size), across = (column - (nests.length - 1) / 2) * step * size;
    frame.blit(art, Math.round(middle + across - art.width / 2), top + row * EGG_GRID.row * size);
  }));
};

// Fase trancada diz o que a abre; o refúgio mostra o ninho e a soma da jornada. Fica tudo no meio do espaço livre
const drawPlainCard = (frame, plan, facts) => {
  const { profile, level, index, isReady, isRefused: isTold, zoom, clueZoom } = facts, { column, height, gap, under } = EGG_GRID;
  const words = isReady ? say(level.line ?? '') : keyTo(profile, index), nests = [...LEVELS, ...secretsOpen(profile)];
  const { spot, from, floor } = plainRoom(plan, facts, words), space = floor - from;
  const linesIn = (size) => wrapEvenly(words, spot.width, size);
  const deepIn = (size) => linesDepth(linesIn(size)) * size;
  const letter = deepIn(zoom) <= space ? zoom : clueZoom, deep = deepIn(letter); // onde não cabe, a letra miúda da pista
  const isBig = space > 94 * zoom && nests.length * column * (zoom + 1) <= spot.width, size = isBig ? zoom + 1 : zoom;
  const rest = [under.totals, under.count, under.none].find((rows) => deep + height * size + rows * zoom <= space) ?? under.none;
  const tall = deep + (isReady ? height * size + rest * zoom : 0), y = plan.card.y + Math.round(from + Math.max(0, space - tall) / 2);
  const middle = plan.card.x + spot.x + spot.width / 2, top = y + deep + gap * zoom, bottom = top + height * size;
  const colorOf = () => (isTold ? COLOR.uiAmber : COLOR.uiLight);
  drawLines(frame, linesIn(letter), middle, y, { zoom: letter, align: 'center', colorOf });
  if (!isReady) return;
  drawEggGrid(frame, nests, profile, { middle, top, size, width: spot.width });
  const saved = say('{n} OVOS A SALVO', { n: secretsFound(profile) });
  if (rest >= under.count) drawText(frame, saved, middle, bottom + 3 * zoom, { zoom, align: 'center' });
  if (rest >= under.totals) drawTotals(frame, middle, bottom + 16 * zoom, journeyTotals(profile), zoom);
};

const drawCard = (frame, plan, facts) => {
  const { card, blocks } = plan, { isReady, isHaven, zoom } = facts, isPlain = isHaven || !isReady;
  const plainParts = isHaven && isReady ? ['head', 'name', 'sealRows'] : isHaven ? ['head', 'name'] : ['head', 'name', 'mode'];
  const spare = blocks.name.height - linesHeight(nameLines(facts, blocks.name.width)) * zoom;
  drawPanel(frame, card, COLOR);
  for (const [id, area] of Object.entries(blocks)) {
    if (isPlain && !plainParts.includes(id)) continue;
    const isBelowName = area.x === blocks.name.x && area.y > blocks.name.y && id !== 'mode'; // nome curto: o que vem depois sobe
    CARD_PARTS[id]?.(frame, { ...area, x: card.x + area.x, y: card.y + area.y - (isBelowName ? spare : 0) }, facts);
  }
  if (isPlain) drawPlainCard(frame, plan, facts);
};

// Com o céu fora da tela, o cabeçalho vira uma faixa, e o que passa por baixo dela some. Devolve até que linha ela vai. "goal" é
// onde a rolagem vai parar: parada, a faixa está inteira ou não está
const bandOf = ({ room }, scroll, goal) => clamp((scroll - (goal > 24 ? 8 : 24)) * 3, 0, room.top - 2);

// No alto do marco da fase do dia, do lado que a bandeirinha deixa livre, uma plaquinha dourada: um pequi que vale por dois
const drawLuckyMark = (frame, x, y, { clock, band, edge }) => {
  const { iconPequi: art } = SPRITES, worth = `×${LUCKY.times}`, width = art.width + textWidth(worth) + 8, height = art.height + 4;
  const rest = y - 34 - height, high = 3, hop = REDUCED_MOTION ? 0 : Math.round(Math.abs(Math.sin(clock * 3)) * high);
  if (band && rest - high - 1 < band) return; // some inteira, e não só no alto de cada pulinho
  const left = Math.max(edge, x - 18 - width), top = rest - hop;
  frame.rect(left - 1, top - 1, width + 2, height + 2, COLOR.uiInk);
  frame.rect(left, top, width, height, COLOR.uiAmber);
  frame.rect(left + 1, top + 1, width - 2, height - 2, COLOR.uiHollow);
  frame.blit(art, left + 2, top + 2);
  drawText(frame, worth, left + art.width + 4, top + Math.round((height - 7) / 2), { color: COLOR.uiMid });
};

// Embaixo de cada marco, os três ovos; nas trancadas, o cadeado e "???"; nas completas, a bandeirinha, dourada com os três selos.
// Nada sai pela metade: o que a faixa do cabeçalho ("band") ou o fim do mapa ("floor") cortaria não aparece
const EGG_ART = { saved: 'eggSaved', seen: 'eggSeen', none: 'eggUnknown' };
const drawStopMarks = (frame, { x, y, level, index }, { profile, zoom, clock, band, floor, edge, isBack, lucky }) => {
  if (!canEnter(profile, index)) {
    const lock = enlarge(SPRITES.iconLock, zoom), top = y - 32 - lock.height / 2;
    if (!band || top > band) frame.blit(lock, x - lock.width / 2, top);
    if ((!band || y + 7 > band) && y + 9 + 7 * zoom < floor) drawText(frame, '???', x, y + 9, { align: 'center', zoom, color: COLOR.uiStone });
    return;
  }
  if (index >= LEVELS.length || (band && y + 6 < band) || y + 8 + SPRITES.eggSaved.height * zoom > floor) return;
  const record = levelRecord(profile, level.id), step = 9 * zoom;
  record.eggs.forEach((_, i) => {
    const art = enlarge(SPRITES[EGG_ART[eggStateIn(record, i)]], zoom);
    frame.blit(art, Math.round(x + (i - 1) * step - art.width / 2), y + 8);
  });
  if (level === lucky) drawLuckyMark(frame, x, y, { clock, band, edge });
  if (isBack ? !record.flipped : !record.done) return; // do outro lado, só as que já se fez de lá
  const cloth = badgesOf(level, record).every(Boolean) ? 'flagGold' : 'flagRed';
  const flag = SPRITES[`${cloth}${(clock * 3 + index * 0.4) % 2 < 1 || REDUCED_MOTION ? 1 : 2}`];
  frame.blit(flag, x + 22, y - 3 - flag.height);
};

const drawMapHeader = (frame, view, { area }, profile, band) => {
  if (band) [COLOR.uiInk, COLOR.uiWoodDark, COLOR.uiHollow].forEach((color, i) => frame.rect(0, 0, area.width, band - i, color));
  const { zoom, insets } = view, y = insets.top + (zoom === 1 ? 8 : 14);
  const isWide = zoom === 1 && area.width >= CARD_ROOM.wide; // com espaço, a conta diz de quê
  const counts = [
    ['eggSaved', 'OVOS', `${secretsFound(profile)}/${EGGS_IN_ALL}`],
    ['iconBadge', 'SELOS', `${badgesFound(profile)}/${EGG_STAGES.length * BADGES.length}`],
  ].map(([icon, name, amount]) => [icon, isWide ? `${say(name)} ${amount}` : amount]);
  const right = area.width - (area.width === view.width ? insets.right : 0) - 6, close = 3 * zoom; // do desenho ao número dele
  const taken = sum(counts.map(([icon, text]) => SPRITES[icon].width * zoom + close + textWidth(text, zoom)));
  // Sem espaço, as contas se juntam, para a primeira não ficar atrás do botão de voltar
  const apart = clamp(right - taken - insets.left - 28 * zoom, 4 * zoom, 9 * zoom);
  const left = counts.reduceRight((edge, [icon, text]) => {
    const art = enlarge(SPRITES[icon], zoom), start = edge - textWidth(text, zoom);
    drawText(frame, text, start, y, { zoom });
    frame.blit(art, start - art.width - close, y + Math.round((7 * zoom - art.height) / 2));
    return start - art.width - close - apart;
  }, right);
  const middle = area.width / 2, half = Math.min(left - middle, middle - insets.left - 34 * zoom); // entre o voltar e as contas
  const titles = [profile.flipped ? 'A JORNADA AO AVESSO' : 'A JORNADA DO TATU', 'A JORNADA'].map((text) => say(text));
  const title = titles.find((text) => textWidth(text, zoom) / 2 < half);
  if (title) drawText(frame, title, middle, y, { align: 'center', zoom, color: COLOR.uiMid });
};

// O toque de um marco vai até a beira do medalhão que estiver ao lado, sem passar por cima dele
const keepOff = (area, nook) => {
  const deep = Math.min(area.y + area.height, nook.y + nook.height) - Math.max(area.y, nook.y), right = nook.x + nook.width;
  if (deep < 4 || nook.x >= area.x + area.width || right <= area.x) return area;
  return nook.x * 2 + nook.width > area.x * 2 + area.width
    ? { ...area, width: nook.x - area.x }
    : { ...area, x: right, width: area.x + area.width - right };
};
const nookArea = ({ x, y }) => ({ x: x - 15, y: y - 14, width: 30, height: 28 });

// O nome falado de cada parada; o da trancada é segredo
const stopLabel = (index, name, isReady) => {
  if (index === LEVELS.length) return isReady ? name : 'Fim da jornada, trancado';
  if (isSecret(index)) return isReady ? say('Fase secreta: {name}', { name }) : 'Fase secreta, trancada';
  return isReady ? say('Fase {n}: {name}', { n: index + 1, name }) : say('Fase {n}, trancada', { n: index + 1 });
};

// Cada marco à vista é um botão: o primeiro toque escolhe a fase, e o segundo começa. O medalhão só vira botão inteiro à vista
const stopButtons = ({ area, room }, stops, { profile, ui, today }) => {
  const lucky = luckyLevel(profile, today), tellLucky = (text, level) => (level === lucky ? say('{text}. Hoje os pequis valem o dobro', { text }) : text);
  const isInView = ({ index, y }) => (isSecret(index) ? y - 14 > room.top && y + 14 <= area.height : y > room.top + 20 && y < area.height + 12);
  const shown = stops.filter(isInView), nooks = shown.filter(({ index }) => isSecret(index)).map(nookArea);
  return shown.map(({ level, index, x, y }) => {
    const isReady = canEnter(profile, index), top = Math.max(room.top + 1, y - 64);
    const usual = { x: x - 30, y: top, width: 60, height: Math.min(area.height, y + room.foot - 2) - top };
    return {
      id: `level-${index}`, pressed: index === ui.level, tight: true, clear: true,
      paint: () => {}, // as setas andam pela trilha, sem passar por aqui
      label: tellLucky(stopLabel(index, level.name, isReady), level),
      action: index === ui.level ? { type: 'play' } : { type: 'lookLevel', level: index }, // trancada, "play" diz por que não dá
      area: isSecret(index) ? nookArea({ x, y }) : nooks.reduce(keepOff, usual),
    };
  });
};

// Onde o cartão só tem lugar para uma pista, um toque nela mostra a seguinte
const clueButton = ({ card, blocks: { strip, clue: spot } }, clue, zoom) => {
  if (!spot || !clue) return [];
  const id = 'clue', area = { x: card.x + spot.x, y: card.y + strip.y, width: spot.width, height: spot.y + spot.height - strip.y };
  const paint = (frame) => drawChosen(frame, { id, area }, zoom);
  return [{ id, area, label: say('{text}. Ver outra pista', clue), tight: true, clear: true, paint, action: { type: 'clue' } }];
};

const backButton = ({ zoom, insets }) => ({
  id: 'back', label: 'Voltar', icon: 'iconLeft', action: { type: 'open', screen: 'title' },
  area: { x: insets.left + 4, y: insets.top + (zoom === 1 ? 3 : 4), width: 22 * zoom, height: (zoom === 1 ? 17 : 18) * zoom },
});

// O mapa por trás de uma placa: sem os marcos, com o cartão vazio
const drawMapBehind = (frame, view, game, clock) => {
  drawJourney(frame, view, game, clock);
  drawPanel(frame, planMap(view).card, COLOR);
};

const mapScreen = (view, game, clock) => {
  const { zoom } = view, { profile, ui } = game, usual = planMap(view), { area, room, card } = usual, land = territoryFor(room);
  const plan = { ...usual, card: { ...card, y: card.y + entryDrop(game) } };
  const nooks = nooksOn(land, profile), chosen = [...land.stops, ...nooks].find(({ index }) => index === ui.level) ?? land.stops[0];
  const goal = scrollOf(land, area, spotPoint(land, spotOf(chosen.index)).y);
  const known = { ...cardFacts(game, chosen), zoom, clueZoom: usual.clueZoom, clock }, facts = { ...known, flip: flipPlace(plan, known) };
  const isBack = isFlipped(game), across = (spot, turn) => ({ ...spot, x: turned(spot.x, area.width, turn) }), side = isBack ? -1 : 1;
  const stopsFrom = (scroll, turn) => land.stops.map((stop) => across({ ...stop, y: stop.y - scroll }, turn));
  return {
    buttons: [
      backButton(view), ...stopButtons(plan, [...stopsFrom(goal, side), ...nooks.map((nook) => across({ ...nook, y: nook.y - goal }, side))], game),
      ...clueButton(plan, facts.clue, zoom), ...flipButtons(facts), ...cardButtons(plan, facts),
    ],
    scene: (frame) => drawJourney(frame, view, game, clock),
    draw: (frame) => {
      const scroll = scrollOf(land, area, spotPoint(land, walkerAt(game)).y), band = bandOf(plan, scroll, goal);
      const turn = turnOf(game), marks = Math.abs(turn) === 1 ? stopsFrom(scroll, turn) : []; // enquanto o mapa gira, só a folha
      const lucky = luckyLevel(profile, game.today);
      marks.forEach((stop) => drawStopMarks(frame, stop, { profile, zoom, clock, band, floor: area.height, edge: view.insets.left + 3, isBack, lucky }));
      drawMapHeader(frame, view, plan, profile, band);
      drawCard(frame, plan, facts);
    },
  };
};
