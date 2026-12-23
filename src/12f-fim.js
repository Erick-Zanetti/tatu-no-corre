// --- Placas: fase completa, fim de jogo e pausa ---------------------------------------------------------
// Cada placa é um painel com uma tábua pregada em cima, onde vai o título. O miolo é uma pilha de blocos, como no cartão do mapa:
// [bloco, altura, folga embaixo], em pixels de letra. "wide" é a tela larga; "low", o celular deitado e a janela pequena; "tall" e
// "short", o celular em pé; "tight", o deitado em que o texto ficou comprido: os ovos encolhem. A coluna de largura 0 fica com a sobra.

const COMPLETE_SIGN = {
  wide: {
    width: 434, widths: [204, 0],
    columns: [[['time', 7, 6], ['points', 7, 7], ['haul', 10, 9], ['seals', 43, 3]], [['eggRows', 88, 0]]],
  },
  low: {
    width: 290, widths: [0, 138],
    columns: [[['time', 7, 7], ['points', 7, 7], ['haul', 23, 0]], [['strip', 24, 5], ['clue', 27, 0]]],
  },
  tall: {
    width: 189, widths: [0],
    columns: [[['time', 7, 6], ['points', 7, 7], ['haul', 10, 9], ['sealLine', 17, 7], ['eggRows', 84, 2]]],
  },
  short: {
    width: 189, widths: [0],
    columns: [[['time', 7, 6], ['points', 7, 7], ['haul', 10, 9], ['strip', 24, 5], ['clue', 27, 2]]],
  },
  tight: { width: 290, widths: [0, 138], columns: [[['time', 7, 7], ['points', 7, 7], ['haul', 23, 0]], [['strip', 12, 4], ['clue', 27, 0]]] },
};
const GAME_OVER_SIGN = {
  wide: { width: 336, widths: [0], columns: [[['trail', 13, 8], ['points', 7, 7], ['haul', 10, 9], ['advice', 16, 2]]] },
  low: { width: 290, widths: [0, 138], columns: [[['trail', 13, 7], ['points', 7, 6], ['haul', 10, 4]], [['advice', 34, 0]]] },
  tall: { width: 189, widths: [0], columns: [[['trail', 13, 8], ['points', 7, 7], ['haul', 10, 9], ['advice', 25, 2]]] },
};
const PAUSE_SIGN = {
  wide: { width: 412, widths: [0, 194], columns: [[['eggRows', 84, 2]], [['commands', 84, 0]]] },
  low: { width: 290, widths: [0, 128], columns: [[['strip', 24, 5], ['clue', 29, 0]], [['commands', 60, 0]]] },
  tight: { width: 290, widths: [0, 128], columns: [[['strip', 12, 4], ['clue', 29, 0]], [['commands', 60, 0]]] },
  tall: { width: 189, widths: [0], columns: [[['eggRows', 84, 6], ['commands', 76, 2]]] },
  short: { width: 189, widths: [0], columns: [[['strip', 24, 5], ['clue', 27, 5], ['commands', 60, 0]]] },
};
const HAVEN_PAUSE_SIGN = {
  wide: { width: 250, widths: [0], columns: [[['commands', 84, 0]]] },
  low: { width: 250, widths: [0], columns: [[['commands', 60, 0]]] },
};

const BUTTON_ROW = Object.freeze({ height: 21, least: 17, gap: 4 });
// No celular basta o tamanho do dedo, 44 px: na tela deitada cada linha conta
const buttonHeight = ({ zoom, unit }) => (zoom === 1 ? BUTTON_ROW.height : clamp(Math.ceil(44 / unit / zoom), BUTTON_ROW.least, BUTTON_ROW.height));
// A folga entre a beirada da placa e o que vai nela, em pixels de letra
const signPad = (view) => (view.zoom === 1 ? 12 : isLow(view) ? 5 : 7);
// Um bloco, medido do canto da placa, no lugar dele na tela
const onSign = ({ x, y }, area) => ({ ...area, x: x + area.x, y: y + area.y });

// Os botões numa linha. Se não couberem, o que é "isSpare" fica só com o desenho ou, na tela baixa, de fora; senão, o principal vai
// sozinho e os outros, embaixo dele. "letter" é o tamanho da letra com que a conta é feita
const buttonRows = (view, buttons, room, letter = view.zoom) => {
  const needOf = (row) => sum(row.map((button) => slimWidth(button, letter))) + BUTTON_ROW.gap * view.zoom * (row.length - 1);
  const brief = buttons.map((button) => (button.isSpare ? { ...button, text: '' } : button));
  const least = buttons.filter(({ isSpare }) => !isSpare);
  const row = [buttons, brief, ...(isLow(view) ? [least] : [])].find((list) => needOf(list) <= room);
  return row ? [row] : [buttons.slice(0, 1), buttons.slice(1)];
};

// Mede uma placa neste tipo de arrumação: { width, height, blocks, buttonsY, rows, pad }. "needs" são os blocos que crescem
const measureSign = (view, { width: wish, widths, columns }, name, buttons, needs, letter) => {
  const { zoom, insets } = view, gap = 12, air = isLow(view) ? 3 : 5, pad = signPad(view);
  const width = Math.min(Math.floor((view.width - insets.left - insets.right - 8) / zoom), wish), inner = width - pad * 2;
  const headTop = zoom === 1 ? 17 : pad + 7, nameHeight = Math.max(linesHeight(wrapEvenly(name, inner)), needs.name?.(inner) ?? 0);
  const head = stackBlocks([[['name', nameHeight, air + 2]]], [inner], { zoom, pad, top: headTop });
  const sizes = widths.map((size) => size || inner - sum(widths) - gap * (widths.length - 1));
  const body = stackBlocks(growBlocks(columns, sizes, needs), sizes, { zoom, pad, gap, top: head.bottom / zoom });
  const rows = buttonRows(view, buttons, inner * zoom, letter), buttonsY = body.bottom + air * zoom;
  const height = buttonsY + (rows.length * (buttonHeight(view) + BUTTON_ROW.gap) - BUTTON_ROW.gap + pad) * zoom;
  return { width: width * zoom, height, blocks: { ...head.blocks, ...body.blocks }, buttonsY, rows, pad: pad * zoom };
};

const TITLE_RISE = 9; // quanto as letras do título ficam acima da beirada do painel
// Escolhe a arrumação e o lugar: no meio do que sobra da tela, com o tatu à vista embaixo dela se houver espaço, e sem encostar
// no botão de som. Se nenhuma couber com todos os botões, os que são "isSpare" ficam de fora; deitado, se ainda faltar altura, a letra
// deles diminui para irem numa linha só. "spare" é a altura que se guarda embaixo da placa, se couber
const planSign = (view, kinds, name, buttons, needs = {}, spare = 0) => {
  const { zoom, insets, groundY, width: across } = view, corner = soundArea(view), bottom = view.height - insets.bottom - 4;
  const topFor = ({ width }) => {
    const isUnderCorner = centered(0, across, width) + width > corner.x - 6;
    return insets.top + Math.max(zoom === 1 ? 14 : 11 * zoom, isUnderCorner ? corner.y - insets.top + corner.height + TITLE_RISE : 0);
  };
  const holds = (kind) => kinds[kind] && across - insets.left - insets.right >= (kinds[kind].width + 8) * zoom;
  const lying = [...(holds('low') ? [] : ['tall', 'short']), 'low', ...(kinds.tight ? ['tight'] : [])];
  const upright = [...(zoom === 1 && holds('mid') ? ['mid'] : []), 'tall', 'short'];
  const order = zoom === 1 && holds('wide') ? ['wide'] : view.portrait ? upright : lying;
  const plansFor = (row, letter) => order.map((kind) => measureSign(view, kinds[kind] ?? kinds.tall ?? kinds.low, name, row, needs, letter));
  const fits = (one) => topFor(one) + one.height <= bottom, least = plansFor(buttons.filter(({ isSpare }) => !isSpare));
  const last = isLow(view) ? plansFor(buttons, Math.max(1, zoom - 1)).at(-1) : least.at(-1);
  const plan = plansFor(buttons).find(fits) ?? least.find(fits) ?? last;
  const top = Math.min(topFor(plan), bottom - plan.height), floor = zoom === 1 ? Math.max(groundY - 32, top + plan.height) : bottom;
  const below = zoom > 1 && top + plan.height + spare <= bottom ? spare : 0;
  return { ...plan, fits: fits(plan), x: centered(0, across, plan.width), y: top + Math.round((floor - top - plan.height - below) / 2) };
};

// Os botões da placa, esticados para ocupar a linha toda
const signButtons = (view, { x, width, pad, rows, buttonsY }, y) => rows.flatMap((row, i) => {
  const { zoom } = view, gap = BUTTON_ROW.gap * zoom, height = buttonHeight(view) * zoom, room = width - pad * 2, line = fitWidths(row, room, gap, zoom);
  const taken = sum(line.map((button) => button.width)) + gap * (line.length - 1);
  const spare = Math.max(0, Math.floor((room - taken) / line.length));
  const wider = line.map((button) => ({ ...button, tight: true, isCommand: true, width: button.width + spare }));
  return lineUp(wider, { x, width, y: y + buttonsY + i * (height + gap), height }, gap);
});

// A tábua do título, pregada na beirada de cima do painel. "side" é o desenho dos lados dela, e "rest", a altura em que a placa vai parar
const drawPlank = (frame, view, title, middle, { y, rest }, side) => {
  const { zoom } = view, size = zoom === 1 ? 2 : zoom, width = textWidth(title, size) + 14 * zoom, height = 7 * size + 8 * zoom;
  const x = Math.round(middle - width / 2), rise = Math.round(height * 0.55), top = y - rise, art = side && enlarge(SPRITES[side], zoom);
  drawSign(frame, { x, y: top, width, height });
  drawText(frame, title, middle, top + Math.round((height - 7 * size) / 2), { align: 'center', zoom: size, color: COLOR.uiMid });
  const corner = soundArea(view), isInCorner = art && x + width + art.width > corner.x && rest - rise < corner.y + corner.height;
  if (!art || x < art.width || isInCorner) return; // na tela estreita não há lugar para eles, nem embaixo do botão de som
  const row = top + Math.round((height - art.height) / 2);
  frame.blit(art, x - art.width / 2 - 2 * zoom, row);
  frame.blit(art, x + width - art.width / 2 + 2 * zoom, row);
};

// A placa. A do fim da fuga desce do alto ("slide", de 0 a 1), e enquanto "isReady" é falso não há botões: um toque atrasado não pula a tela
const signScreen = (view, plan, { title, side, isReady = true, slide = 1, facts, awards = null }) => {
  const { x, width, height } = plan, y = plan.y - Math.round((1 - slide) * (plan.y + height));
  return {
    buttons: isReady ? signButtons(view, plan, y) : [],
    draw: (frame) => {
      if (slide <= 0) return;
      drawPanel(frame, { x, y, width, height }, COLOR);
      drawPlank(frame, view, title, x + width / 2, { y, rest: plan.y }, side);
      Object.entries(plan.blocks).forEach(([id, area]) => (
        SIGN_PARTS[id](frame, onSign({ x, y }, area), { ...facts, zoom: view.zoom })
      ));
      awards?.cards.forEach((card) => drawAward(frame, view, card));
    },
  };
};
const slideIn = (stateTime, lock) => (REDUCED_MOTION ? 1 : smoothstep((stateTime - lock * 0.4) / 0.3));

// --- O que vai nas placas ---------------------------------------------------------------------------------

// Os comandos, com os que se esquecem: em "more", cada linha vem da frase mais comprida à mais curta, e vale a primeira que
// couber. "brief" é o que fica quando falta altura
const DIG_HELP = ['PARADO: CAVA E DESCE', 'PARADO: CAVA'], VINE_HELP = ['SEGURE: AGARRA CIPÓ', 'SEGURE: CIPÓ'];
const COMMAND_HELP = deepFreeze([
  { keys: '←→', name: 'ANDAR', more: [], brief: [] },
  { keys: '↑', name: 'PULAR', more: [['SEGURE: MAIS ALTO'], VINE_HELP], brief: [VINE_HELP] },
  { keys: '↓', name: 'ROLAR', more: [DIG_HELP], brief: [DIG_HELP] },
]);

const drawCommands = (frame, { x, y, width, height }, { view, zoom }) => {
  const isBrief = height < 70 * zoom, gap = 2 * zoom;
  const art = COMMAND_HELP.map(({ keys }) => keyArt(view, keys).map((key) => enlarge(key, zoom)));
  const acrossOf = (keys) => sum(keys.map((key) => key.width + gap)), edge = x + Math.max(...art.map(acrossOf)), left = edge + 4 * zoom;
  const room = x + width - left, fitting = (texts) => texts.map((text) => say(text)).find((text) => textWidth(text, zoom) <= room) ?? say(texts.at(-1));
  COMMAND_HELP.reduce((top, { name, more, brief }, i) => {
    const lines = [say(name), ...(isBrief ? brief : more).map(fitting)], tall = Math.max(linesHeight(lines), view.touch ? 11 : 15) * zoom;
    art[i].reduce((at, key) => { // as teclas ficam encostadas no texto
      frame.blit(key, at, top + Math.round((Math.min(tall, 16 * zoom) - key.height) / 2));
      return at + key.width + gap;
    }, edge - acrossOf(art[i]));
    const down = lines.length === 1 ? Math.round((tall - 7 * zoom) / 2) : 0;
    const tops = lineTops(lines);
    lines.forEach((text, line) => (
      drawText(frame, text, left, top + down + tops[line] * zoom, { zoom: zoomFor(text, room, zoom), color: line ? COLOR.uiLight : COLOR.uiMid })
    ));
    return top + tall + 5 * zoom;
  }, y);
};

// O que o tatu juntou: ícone e quantidade, só do que houve. O que não couber na linha vai para a de baixo. Em pixels de letra
const HAUL_ROW = 13;
const placeHaul = (haul, width) => haul.reduce(({ left, row, placed }, [icon, text]) => {
  const across = SPRITES[icon].width + 3 + textWidth(text), isNext = left > 0 && left + across > width;
  const at = { icon, text, x: isNext ? 0 : left, row: isNext ? row + 1 : row };
  return { left: at.x + across + 9, row: at.row, placed: [...placed, at] };
}, { left: 0, row: 0, placed: [] });
const drawHaul = (frame, { x, y, width }, { haul, zoom }) => placeHaul(haul, width / zoom).placed.forEach(({ icon, text, x: left, row }) => {
  const art = enlarge(SPRITES[icon], zoom), middle = y + (5 + row * HAUL_ROW) * zoom;
  frame.blit(art, x + left * zoom, Math.round(middle - art.height / 2));
  drawText(frame, text, x + left * zoom + art.width + 3 * zoom, middle - 3 * zoom, { zoom });
});
const haulNeed = (haul) => (width) => 10 + placeHaul(haul, width).row * HAUL_ROW;

// A peça que a conquista anunciada deu, na mesma moldura do guarda-roupa, à direita do tempo e dos pontos
const PRIZE_BOX = Object.freeze({ width: 30, height: 26 });
const drawPrize = (frame, goal, right, y, zoom) => {
  const [slot, id] = pieceOf(goal), width = (PRIZE_BOX.width - 2) * zoom;
  drawThumb(frame, { x: right - width, y: y - 3 * zoom, width, height: PRIZE_BOX.height * zoom }, slot, id, { looking: true }, zoom);
};

const SIGN_PARTS = {
  ...SHARED_BLOCKS,
  haul: drawHaul,
  tongues: () => {}, // só botões
  credit: (frame, { x, y, width }, { credit, zoom }) => drawText(frame, credit, x + width / 2, y, { zoom, align: 'center', color: COLOR.uiStone }),
  tabs: () => {},
  letters: () => {},
  typed: drawTyped,
  board: drawBoard,
  options: drawOptions,
  moreOptions: drawOptions,
  commands: drawCommands,
  name: (frame, { x, y, width, height }, { name, nameColor = COLOR.uiLight, zoom }) => {
    const lines = wrapEvenly(name, width, zoom), top = y + Math.round((height - linesHeight(lines) * zoom) / 2);
    drawLines(frame, lines, x + width / 2, top, { zoom, align: 'center', colorOf: () => nameColor });
  },
  time: (frame, { x, y, width }, { seconds, timeNote, prize, clock, zoom }) => {
    const text = formatTime(seconds), next = 15 * zoom + textWidth(text, zoom) + 9 * zoom, isLit = timeNote?.isNew && clock % 0.5 < 0.3;
    if (prize) drawPrize(frame, prize, x + width, y, zoom);
    frame.blit(enlarge(SPRITES.iconClock, zoom), x, y - 2 * zoom);
    drawText(frame, text, x + 15 * zoom, y, { zoom, color: isLit ? COLOR.uiMid : COLOR.uiLight });
    if (!timeNote || next + textWidth(timeNote.text, zoom) > width - (prize ? PRIZE_BOX.width * zoom : 0)) return;
    drawText(frame, timeNote.text, x + next, y, { zoom, color: timeNote.isNew ? COLOR.uiMid : COLOR.uiStone });
  },
  points: (frame, { x, y, width: across }, { score, isRecord, best, prize, clock, zoom }) => {
    const width = across - (prize ? PRIZE_BOX.width * zoom : 0);
    const text = formatScore(score), next = textWidth(text, zoom) + 9 * zoom;
    const note = isRecord ? say('RECORDE!') : best ? `HI ${formatScore(best)}` : say('PONTOS');
    const color = isRecord && clock % 0.5 < 0.3 ? COLOR.uiMid : COLOR.uiLight; // o recorde pisca
    drawText(frame, text, x, y, { zoom, color });
    if (next + textWidth(note, zoom) <= width) drawText(frame, note, x + next, y, { zoom, color: isRecord ? color : COLOR.uiStone });
  },
  seals: (frame, { x, y, width }, { seals, zoom }) => seals.forEach((seal, i) => {
    const middle = x + (width / 3) * (i + 0.5), size = zoom + 1, color = seal.isDone && !(seal.press < 0) ? COLOR.uiMid : COLOR.uiStone;
    drawSeal(frame, seal, Math.round(middle - 8.5 * size), y, size);
    drawText(frame, seal.name, middle, y + 17 * size + 3 * zoom, { align: 'center', zoom, color });
  }),
  trail: (frame, { x, y, width }, { trail, clock, zoom }) => (
    drawTrail(frame, { x: x + (trail.isBack ? 18 : 8) * zoom, y: y + 6 * zoom, width: width - 26 * zoom }, trail, zoom, clock)
  ),
  advice: (frame, { x, y, width }, { advice, zoom }) => (
    drawLines(frame, wrapEvenly(advice, width, zoom), x, y, { zoom, colorOf: () => COLOR.uiMid })
  ),
};

// O que esta fuga juntou, para drawHaul: [desenho, quanto]. Na fase do dia, os pequis e quantas vezes eles valeram: +57 ×2
const haulOf = ({ earned, isLucky, world: { tally } }) => {
  const pequis = isLucky ? `+${earned / LUCKY.times} ×${LUCKY.times}` : `+${earned}`;
  const finds = [['worm2', tally.worm], ['birdA1', tally.birdie], ['egg1', (tally.egg ?? 0) + (tally.bigEgg ?? 0)]];
  return [['iconPequi', pequis], ...finds.filter(([, amount]) => amount > 0).map(([icon, amount]) => [icon, String(amount)])];
};

const RESTART_BUTTON = { id: 'restart', icon: 'iconRestart', style: WOOD, action: { type: 'restart' } };

// --- Os prêmios das conquistas ------------------------------------------------------------------------------
// Cada conquista que sai no fim da fuga ganha um cartão, que sobe do pé da tela na hora dela: a medalha, o nome e a peça que ela dá

const AWARD = Object.freeze({ gap: 5, slide: 0.3, party: 0.8, turn: 3 });
const awardsOn = (game) => (
  prizeCues(game).filter(({ at }) => game.stateTime >= at).map(({ goal, at }) => ({ goal, age: game.stateTime - at })));

// Na tela larga, com folga e a medalha em dobro; no celular, justo, para o cartão caber
const awardStyle = (zoom) => (zoom === 1
  ? { pad: 7, apart: 6, medal: enlarge(SPRITES.medal, 2) }
  : { pad: 4, apart: 4, medal: enlarge(SPRITES.medal, zoom) });
const measureAward = (goal, zoom) => {
  const lines = [say('CONQUISTA!'), say(goal.name), say(findOutfit(...pieceOf(goal)).name)], { pad, apart, medal } = awardStyle(zoom);
  const words = Math.max(...lines.map((text) => textWidth(text))), wordsX = (pad + apart) * zoom + medal.width;
  const width = wordsX + (words + apart + pad) * zoom + THUMB.width * zoom + 2;
  return { goal, lines, wordsX, width, height: Math.max((linesHeight(lines) + pad * 2 - 1) * zoom, THUMB.height * zoom + 8) };
};

// Tantos lado a lado quantos couberem na largura
const awardLines = (prizes, room, gap) => prizes.reduce((list, card) => {
  const last = list.at(-1), isRoomy = last && sum(last.map((one) => one.width + gap)) + card.width <= room;
  return isRoomy ? [...list.slice(0, -1), [...last, card]] : [...list, [card]];
}, []);

// Onde eles ficam: embaixo da placa ou, na tela larga, na terra, embaixo do tatu. O que não cabe junto se reveza. Sem lugar para nenhum,
// devolve null, e o alto da placa dá a notícia
const placeAwards = (view, plan, game) => {
  const { zoom, width, height, insets, groundY } = view, gap = AWARD.gap * zoom, room = width - 8;
  const under = plan.y + plan.height + gap, from = zoom === 1 ? Math.max(under, groundY + 8) : under, floor = height - insets.bottom - 4;
  const shown = awardsOn(game), prizes = prizesOf(game).map((goal) => measureAward(goal, zoom));
  if (!prizes.length || Math.max(...prizes.map((card) => card.width)) > room) return null;
  const tall = Math.max(...prizes.map((card) => card.height)), most = Math.floor((floor - from + gap) / (tall + gap));
  if (most < 1) return null;
  const lines = awardLines(prizes, room, gap);
  const pages = Array.from({ length: Math.ceil(lines.length / most) }, (_, i) => lines.slice(i * most, (i + 1) * most));
  // Aparece a página do mais novo e, depois que todos saíram, uma de cada vez
  const newest = pages.findIndex((page) => page.flat().some(({ goal }) => goal.id === shown.at(-1)?.goal.id));
  const turns = shown.length === prizes.length ? Math.floor(shown.at(-1).age / AWARD.turn) : 0;
  const page = pages[(Math.max(0, newest) + turns) % pages.length];
  const top = from + Math.round((floor - from - page.length * (tall + gap) + gap) / 2);
  const cards = page.flatMap((line, i) => lineUp(line, { x: 0, width, y: top + i * (tall + gap), height: tall }, gap));
  const ageOf = ({ goal: { id } }) => shown.find(({ goal }) => goal.id === id)?.age;
  return { cards: cards.map((card) => ({ ...card, age: ageOf(card) })).filter(({ age }) => age !== undefined) };
};
const awardRoom = (game, { zoom }) => Math.max(0, ...prizesOf(game).map((goal) => measureAward(goal, zoom).height + AWARD.gap * zoom));

const drawAward = (frame, view, { goal, lines, wordsX, area, age }) => {
  const { zoom } = view, [slot, id] = pieceOf(goal), { pad: space, medal } = awardStyle(zoom), pad = space * zoom;
  const rise = REDUCED_MOTION ? 0 : (1 - smoothstep(age / AWARD.slide)) * (view.height - area.y);
  const y = area.y + Math.round(rise), side = { width: THUMB.width * zoom + 2, height: THUMB.height * zoom + 2 };
  const thumb = { ...side, x: area.x + area.width - pad - side.width, y: centered(y, area.height, side.height) };
  drawPlate(frame, { ...area, y }, COLOR.uiMid);
  frame.blit(medal, area.x + pad, centered(y, area.height, medal.height));
  const colorOf = (i) => [COLOR.uiAmber, COLOR.uiMid, COLOR.uiLight][i];
  drawLines(frame, lines, area.x + wordsX, centered(y, area.height, linesHeight(lines) * zoom), { zoom, colorOf });
  drawThumb(frame, thumb, slot, id, { worn: true }, zoom);
  const party = { y: y + area.height / 2, from: 12 * zoom, to: 34 * zoom, count: 12, age: (age - AWARD.slide * 0.8) / AWARD.party };
  drawSparks(frame, { ...party, x: area.x + pad + medal.width / 2 }, zoom);
  drawSparks(frame, { ...party, x: thumb.x + side.width / 2 }, zoom);
};

// --- Fase completa -----------------------------------------------------------------------------------------

// Os ovos e os selos como estão neste instante da placa: os novos só aparecem na hora de cada um (cuesOf)
const revealed = (game) => {
  const { world: { level, eggs: carried }, profile, before, stateTime } = game, record = levelRecord(profile, level.id), cues = cuesOf(game);
  const had = sealFacts(level, levelRecord(before, level.id)); // o ouro carimba por cima do selo que já estava ali
  const since = (part) => { const cue = cues.find((one) => one.part === part); return cue ? stateTime - cue.at : 9; };
  const hopOf = (age) => (age > 0.9 || REDUCED_MOTION ? 0 : Math.abs(Math.sin(age * 7)) * 11 * (1 - age / 0.9));
  return {
    cues,
    eggs: eggFacts(level, record).map((egg, i) => {
      const age = since(`egg${i}`), isNew = carried.includes(i) && age < 9;
      if (age < 0) return { ...egg, state: 'seen', isDone: false, text: '' };
      return { ...egg, hop: hopOf(age), text: isNew ? say('{name}!', { name: egg.text }) : egg.text };
    }),
    seals: sealFacts(level, record).map((seal, i) => ({ ...seal, under: had[i].isDone ? had[i].icon : seal.under, press: since(`seal${i}`) })),
  };
};

// De que fala o texto da placa pequena: do que acaba de carimbar ou quicar; depois, em rodízio, do que falta e do que se ganhou
const storyOf = ({ stateTime }, { cues, eggs, seals }) => {
  const talkOf = ({ part }) => {
    const i = Number(part.at(-1));
    return { part, isDone: true, text: part.startsWith('egg') ? eggs[i].text : sayPair(seals[i].name, seals[i].note) };
  };
  const now = cues.filter(({ at }) => at <= stateTime).at(-1), end = cues.length ? cues.at(-1).at + 1.4 : 0.8;
  if (stateTime < end) return now ? talkOf(now) : null;
  const talks = [...cluesOf(eggs, seals).filter(({ isDone }) => !isDone), ...cues.map(talkOf)];
  if (!talks.length) return { part: 'egg1', isDone: true, text: say('NADA FICOU PARA TRÁS!') };
  return talks[Math.floor((stateTime - end) / 3.4) % talks.length];
};

// O que esta fuga trouxe: um lugar novo, as conquistas, cada uma com a peça que deu, e os pequis para a próxima habilidade; na derrota,
// quem fala deles é o conselho. "hasCards" diz se cada conquista já tem o cartão dela, embaixo da placa
const PURSE_NEWS = 'SEUS PEQUIS JÁ COMPRAM UMA HABILIDADE NA TOCA';
const hasNewPlace = ({ profile, before }) => secretsOpen(profile).length > secretsOpen(before).length;
// O lugar desta fuga no ranking do mundo, quando é a melhor de quem jogou. A resposta do servidor chega um pouco depois da placa
const standingNews = ({ standing, world: { level } }) => (standing?.level !== level.id ? [] : [
  ...(standing.isBest.points ? [{ text: say('PONTOS: Nº {n} NO MUNDO!', { n: standing.rank.points }) }] : []),
  ...(standing.isBest.time ? [{ text: say('TEMPO: Nº {n} NO MUNDO!', { n: standing.rank.time }) }] : []),
]);
// Quem se desafiou no ranking ficou para trás?
const duelNews = ({ ghost: { rival }, world: { clock } }) => (
  rival && clock < trailTime(rival.trail) ? [{ text: say('VOCÊ PASSOU {name}!', { name: rival.name }) }] : []);
const hasNewPurse = ({ state, profile, before }) => state === STATE.ESCAPED && canBuySkill(profile) && !canBuySkill(before);
const newsOf = (game, hasCards = false) => [
  ...(hasNewPlace(game) ? [{ text: say('LUGAR NOVO NO MAPA!') }] : []),
  ...duelNews(game),
  ...standingNews(game),
  ...(hasCards ? [] : prizesOf(game)).map((prize) => ({ text: say('CONQUISTA: {name}', prize), prize })),
  ...(hasNewPurse(game) ? [{ text: say(PURSE_NEWS), isSpare: true }] : []),
];
// As novidades passam uma a uma no alto da placa, no lugar do nome da fase, que volta depois da última. "age" conta da primeira
const headlineOf = (news, usual, age) => {
  const turns = [...news, { text: usual }], { text, prize = null } = age < 0 ? turns.at(-1) : turns[Math.floor(age / 2.4) % turns.length];
  return { name: text, nameColor: text === usual ? COLOR.uiLight : COLOR.uiMid, prize };
};

// A placa, os cartões dos prêmios e as novidades que o alto dela anuncia. A que é "isSpare" só entra se a placa couber e não crescer mais
// que uma linha por causa dela
const NEWS_LINE = 16; // em pixels de letra
const planNews = (view, game, kinds, { name, buttons, needs }) => {
  const isSure = ({ isSpare }) => !isSpare, all = newsOf(game), room = awardRoom(game, view);
  const nameNeed = (news) => (width) => deepestOf(news.map(({ text }) => text), width);
  const planFor = (news) => planSign(view, kinds, name, buttons, { ...needs, name: nameNeed(news) }, room);
  const whole = planFor(all), least = planFor(all.filter(isSure));
  const isRoomy = whole.fits && whole.height - least.height <= NEWS_LINE * view.zoom, plan = isRoomy ? whole : least;
  const awards = placeAwards(view, plan, game), news = newsOf(game, Boolean(awards));
  return { plan, awards, news: isRoomy ? news : news.filter(isSure) };
};

// O que vai ao lado do tempo: que nunca se fez melhor ali ou, enquanto o selo da pressa ainda tem o que dar, a meta dele
const timeNoteOf = ({ world: { level, clock }, before }, [swift]) => {
  const { time } = levelRecord(before, level.id), goal = swift.next ? level.gold : swift.isDone ? 0 : level.par;
  if (time > 0 && Math.ceil(clock * 10) < time) return { text: say('MELHOR TEMPO!'), isNew: true };
  return goal ? { text: say('META {time}', { time: formatTime(goal) }) } : null;
};

const completeScreen = (view, game, clock) => {
  const { world: { level, clock: seconds, score }, newRecord, stateTime, index } = game, { lock } = CONFIG.escape;
  const name = say(level.moral ?? level.name); // a fase que tem uma frase de despedida a mostra no lugar do nome
  const isLast = stageAfter(game.profile, index) === LEVELS.length;
  const counted = REDUCED_MOTION ? 1 : smoothstep((stateTime - 0.6) / 0.7); // os números sobem do zero
  const buttons = [
    {
      id: 'next', label: isLast ? 'Ir para o refúgio' : 'Próxima fase', text: isLast ? 'REFÚGIO' : 'PRÓXIMA FASE',
      icon: 'iconPlay', style: GOLD, isFirst: true, action: { type: 'next' },
    },
    { ...RESTART_BUTTON, label: 'Jogar esta fase de novo', text: 'DE NOVO' },
    { ...MAP_BUTTON, hasNews: hasNewPlace(game) }, { ...markNews(game, DEN_BUTTON), isSpare: true },
  ];
  const shown = revealed(game), haul = haulOf(game), needs = { ...eggNeeds(level.eggs, shown.seals), haul: haulNeed(haul) };
  const { news, plan, awards } = planNews(view, game, COMPLETE_SIGN, { name, buttons, needs });
  const facts = {
    ...shown, ...headlineOf(news, name, stateTime - lock - 0.3), clock, isRecord: newRecord, haul, clue: storyOf(game, shown),
    seconds: seconds * counted, score: Math.round(score * counted), timeNote: timeNoteOf(game, shown.seals),
  };
  const slide = slideIn(stateTime, lock);
  return signScreen(view, plan, { title: say('FASE COMPLETA!'), side: 'iconFlag', isReady: stateTime >= lock, slide, facts, awards });
};

// --- Fim de jogo -------------------------------------------------------------------------------------------

// Um conselho por derrota: o que mais ajuda agora. "share" é quanto da fase foi feito, em %
const USUAL_ADVICE = Object.freeze([
  'ROLAR NA DESCIDA É MAIS RÁPIDO QUE CORRER', 'OVO DE EMA GUARDA UMA SEGUNDA CHANCE',
]);
const canBuySkill = (profile) => SKILLS.some(({ id }) => {
  const price = nextSkillPrice(profile, id);
  return price !== null && price <= profile.pequis;
});
// Boato sobre a fase secreta que falta achar: só se conta na fase que tem a porta, ou quando os ovos já são quase bastantes
const rumorFor = (profile, { id }) => {
  const door = SECRETS.find((level) => level.secret.door && level.secret.beside === id && !isSecretOpen(profile, level));
  const near = SECRETS.find(({ secret }) => secret.eggs > secretsFound(profile) && secret.eggs - secretsFound(profile) <= 4);
  if (door) return say(door.secret.rumor);
  return near ? say('COM {n} OVOS SALVOS, O MAPA MOSTRA UM LUGAR NOVO', { n: near.secret.eggs }) : null;
};
const adviceFor = ({ world: { eggs, level, mode, clock }, profile, before }, share) => {
  if (eggs.length) return say('{name}: SÓ FICA SALVO SE CHEGAR AO ABRIGO', level.eggs[eggs.at(-1)]);
  const purse = canBuySkill(profile) ? [PURSE_NEWS] : []; // na primeira vez é a notícia; depois, um conselho entre os outros
  if (purse.length && !canBuySkill(before)) return say(PURSE_NEWS);
  const isFire = !level.caught; // há fases em que a ameaça é outra
  if (isFire && share < 50 && mode.id !== MODES[0].id) return say('NO MODO {name}, O FOGO VEM MAIS LENTO', MODES[0]);
  const rumor = rumorFor(profile, level), usual = [...USUAL_ADVICE, ...(isFire ? ['TROPEÇOU, O FOGO CHEGA: PULE OU QUEBRE ENROLADO'] : [])];
  const advice = [...purse, ...(rumor ? [rumor] : []), ...usual];
  return say(advice[Math.floor(clock * 10) % advice.length]);
};

const gameOverScreen = (view, game, clock) => {
  const { world: { level, furthest, score }, profile, newRecord, stateTime } = game, lock = CONFIG.gameOver.restartLock;
  const buttons = [{ ...RESTART_BUTTON, text: 'TENTAR DE NOVO', style: GOLD, isFirst: true }, MAP_BUTTON, markNews(game, DEN_BUTTON)];
  const share = Math.round(clamp((furthest - level.start.x) / (level.exit.x - level.start.x), 0, 0.99) * 100);
  const name = say('{share}% DE {name}', { share, name: level.name });
  const haul = haulOf(game), advice = adviceFor(game, share), needs = { haul: haulNeed(haul), advice: (width) => deepestOf([advice], width) };
  const { news, plan, awards } = planNews(view, game, GAME_OVER_SIGN, { name, buttons, needs });
  const facts = {
    ...headlineOf(news, name, stateTime - lock - 0.3), prize: null, // aqui não há lugar para a miniatura
    clock, score, isRecord: newRecord, best: levelRecord(profile, level.id).best, haul, advice,
    trail: { level, flame: furthest, tatu: furthest, isCaught: true, isBack: isFlipped(game) },
  };
  const title = say(level.caught ?? 'O FOGO TE ALCANÇOU'), side = clock % 0.24 < 0.12 ? 'iconFlame1' : 'iconFlame2';
  return signScreen(view, plan, { title, side, isReady: stateTime >= lock, slide: slideIn(stateTime, lock), facts, awards });
};

// --- Pausa -------------------------------------------------------------------------------------------------

const pauseScreen = (view, game, clock) => {
  const { world: { level, eggs: carried }, profile, index } = game, isHaven = !level.exit;
  const resume = {
    id: 'resume', label: 'Voltar para a fuga', text: 'VOLTAR', icon: 'iconPlay', style: GOLD, isFirst: true, action: { type: 'pause' },
  };
  const buttons = isHaven
    ? [{ ...resume, label: 'Voltar para o refúgio' }, MAP_BUTTON, DEN_BUTTON, OPTIONS_BUTTON]
    : [resume, { ...RESTART_BUTTON, label: 'Recomeçar a fase', text: 'RECOMEÇAR' }, MAP_BUTTON, OPTIONS_BUTTON];
  const bring = ({ name }) => say('{name}: LEVE AO ABRIGO', { name });
  const eggs = eggFacts(level, levelRecord(profile, level.id)).map((egg, i) => (
    carried.includes(i) ? { ...egg, state: 'saved', isDone: true, text: bring(level.eggs[i]) } : egg
  ));
  const name = stageName(index), clues = cluesOf(eggs, []);
  const facts = { view, name, eggs, seals: [], clue: clues[Math.floor(clock / 4) % Math.max(1, clues.length)], clock };
  const needs = eggNeeds(level.eggs.map((egg) => ({ ...egg, name: bring(egg) })));
  const plan = planSign(view, isHaven ? HAVEN_PAUSE_SIGN : PAUSE_SIGN, name, buttons, needs);
  return signScreen(view, plan, { title: say('PAUSADO'), facts });
};
