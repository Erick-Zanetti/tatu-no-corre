// --- Placa do ranking -------------------------------------------------------------------------------------
// A lista de uma fase, em duas ordens: por pontos e por tempo. Sem servidor (CONFIG.ranking.url vazio), são as melhores fugas de quem
// joga, com o dia de cada uma; com ele, também as do mundo e as do país. Em pixels de letra, como as outras placas

const BOARD_ROW = 12, BOARD_ROWS = RANKING.most; // altura de cada linha da lista, e quantas vão juntas
const boardHeight = (rows) => BOARD_ROW * rows - 3, rowsIn = (height, line) => Math.floor((height + 3) / line); // a última não precisa da folga
// Uma linha que se toca tem pelo menos o tamanho que um dedo acerta, 24 px
const touchRow = ({ touch, unit, zoom }) => Math.max(BOARD_ROW, touch ? Math.ceil(24 / unit / zoom) : 0);
const boardSign = (hasServer) => ({
  wide: { width: 372, widths: [0], columns: [[['tabs', 21, 8], ['board', boardHeight(BOARD_ROWS), 0]]] },
  mid: { width: 330, widths: [0], columns: [[['tabs', 21, 7], ['board', boardHeight(BOARD_ROWS), 0]]] },
  low: { width: 290, widths: [104, 0], columns: [[['tabs', 21, 0]], [['board', boardHeight(7), 0]]] },
  tight: { width: 290, widths: [104, 0], columns: [[['tabs', 21, 0]], [['board', boardHeight(5), 0]]] },
  tall: { width: 189, widths: [0], columns: [[['tabs', 21, 7], ['board', boardHeight(BOARD_ROWS), 0]]] },
  short: { width: 189, widths: [0], columns: [[['tabs', 21, 6], ['board', boardHeight(hasServer ? 4 : 6), 0]]] }, // com servidor há mais abas
});

// --- As abas ---
// Cada grupo é uma escolha só: a que vale fica dourada. Os grupos vão lado a lado enquanto couberem, e a linha se estica até as beiradas

const BOARD_TABS = deepFreeze([
  { id: 'place', isOnline: true, values: [['mine', 'VOCÊ'], ['world', 'MUNDO'], ['country', 'PAÍS']] },
  { id: 'by', values: [['points', 'PONTOS'], ['time', 'TEMPO']] },
  { id: 'when', values: [['ever', 'SEMPRE'], ['week', 'SEMANA']] },
  { id: 'who', isOnline: true, values: [['all', 'TODAS'], ['plain', 'SEM HABILIDADE']] },
]);
const TAB_ROOM = Object.freeze({ air: 10, gap: 2, apart: 8, low: 12 }); // folga do texto, entre abas e entre grupos, e a altura no celular deitado

// Em "size", quanto a letra das abas encolhe, de 1 para baixo, quando um grupo sozinho não cabe na linha
const tabWidth = ([, label], size = 1) => Math.ceil(textWidth(say(label)) * size) + TAB_ROOM.air;
const groupWidth = ({ values }, size) => sum(values.map((value) => tabWidth(value, size))) + TAB_ROOM.gap * (values.length - 1);
const lineWidth = (groups, size) => sum(groups.map((group) => groupWidth(group, size))) + TAB_ROOM.apart * (groups.length - 1);
const tabLines = (groups, width) => groups.reduce((lines, group) => {
  const last = lines.at(-1);
  return last && lineWidth([...last, group]) <= width ? [...lines.slice(0, -1), [...last, group]] : [...lines, [group]];
}, []);
const tabHeight = (view) => (isLow(view) ? TAB_ROOM.low : buttonHeight(view)); // no celular deitado, cada linha conta
const tabsNeed = (view, groups) => (width) => tabLines(groups, width).length * (tabHeight(view) + TAB_ROOM.gap) - TAB_ROOM.gap;

// Uma linha de abas: [grupo, valor, começo, largura] de cada uma, com a sobra dividida entre elas
const placeTabs = (groups, room, size) => {
  const tabs = groups.flatMap(({ id, values }, i) => values.map((value, k) => ({ id, value, apart: k ? TAB_ROOM.gap : i ? TAB_ROOM.apart : 0 })));
  const spare = Math.floor((room - lineWidth(groups, size)) / tabs.length);
  return tabs.reduce(({ edge, placed }, { id, value, apart }) => {
    const left = edge + apart, width = tabWidth(value, size) + spare;
    return { edge: left + width, placed: [...placed, { id, value, left, width }] };
  }, { edge: 0, placed: [] }).placed;
};

const tabButtons = (view, { x, y, width }, groups, ranking) => {
  const { zoom } = view, room = Math.floor(width / zoom), height = tabHeight(view) * zoom, lines = tabLines(groups, room);
  const letter = lines.some((line) => lineWidth(line) > room) ? Math.max(1, zoom - 1) : zoom; // a mesma em todas as linhas
  return lines.flatMap((line, row) => placeTabs(line, room, letter / zoom).map(({ id, value: [key, label], left, width: wide }) => {
    const isOn = ranking[id] === key, action = { type: 'board', change: { [id]: key } };
    return {
      id: `rank-${id}-${key}`, text: label, style: isOn ? GOLD : WOOD, pressed: isOn, tight: true, zoom: letter, action,
      area: { x: x + left * zoom, y: y + row * (height + TAB_ROOM.gap * zoom), width: wide * zoom, height },
    };
  }));
};

// --- A lista ---

const formatLap = (tenths) => `${Math.floor(tenths / 600)}:${sayTenths((tenths % 600) / 10).padStart(4, '0')}`; // com os décimos: 0:41,3
const RANK_COLORS = [COLOR.uiMid, COLOR.uiLight, COLOR.uiAmber]; // ouro, prata e bronze

// O que vai em cada linha, da esquerda para a direita, e quanto ocupa. Sem largura para tudo, sai primeiro o país, depois o modo, o número
// que não é o da ordem e, por último, o fim dos nomes compridos
const planColumns = (rows, by, width) => {
  const widest = (textOf) => Math.max(0, ...rows.map((row) => textWidth(textOf(row))));
  const sizes = {
    rank: Math.max(12, widest(({ rank }) => String(rank))), name: widest(({ name }) => name), country: widest(({ country = '' }) => country),
    mode: 8 * MODES.length, score: widest(({ score }) => formatScore(score)), time: widest(({ time }) => formatLap(time)),
  };
  const order = ['rank', 'name', 'country', 'mode', 'score', 'time'], other = by === 'time' ? 'score' : 'time', gap = 8;
  const roomFor = (names) => sum(names.map((name) => sizes[name])) + gap * (names.length - 1);
  const kinds = [[], ['country'], ['country', 'mode'], ['country', 'mode', other]].map((out) => order.filter((name) => sizes[name] > 0 && !out.includes(name)));
  const shown = kinds.find((names) => roomFor(names) <= width) ?? kinds.at(-1), spare = Math.max(0, width - roomFor(shown));
  sizes.name -= Math.max(0, roomFor(shown) - width);
  // a sobra fica depois do nome: os números encostam na direita
  return shown.reduce(({ at, columns }, name) => {
    const isLeft = name === 'rank' || name === 'name', left = at + (isLeft || columns.isSpread ? 0 : spare);
    return { at: left + sizes[name] + gap, columns: { ...columns, [name]: { left, right: left + sizes[name] }, isSpread: columns.isSpread || !isLeft } };
  }, { at: 0, columns: {} }).columns;
};

// O começo do texto que cabe em "room"; nada, se nem uma letra couber
const cutTo = (text, room) => {
  let shown = text;
  while (shown && textWidth(shown) > room) shown = shown.slice(0, -1);
  return shown;
};

const drawBoardRow = (frame, { x, y, width }, row, columns, { by, clock, zoom }) => {
  const isLit = row.isNew && clock % 0.6 < 0.3, color = row.isMine && !isLit ? COLOR.uiMid : COLOR.uiLight, dull = row.isMine ? color : COLOR.uiStone;
  if (row.isMine) frame.rect(x - 3 * zoom, y - 2 * zoom, width + 6 * zoom, (BOARD_ROW - 1) * zoom, COLOR.uiWoodDark);
  const write = (name, text, style) => columns[name] && drawText(frame, text, x + columns[name][style.align ?? 'left'] * zoom, y, { zoom, ...style });
  write('rank', String(row.rank), { align: 'right', color: RANK_COLORS[row.rank - 1] ?? dull });
  write('name', cutTo(row.name, columns.name.right - columns.name.left), { color });
  write('country', row.country ?? '', { color: dull });
  write('score', formatScore(row.score), { align: 'right', color: by === 'time' ? dull : color });
  write('time', formatLap(row.time), { align: 'right', color: by === 'time' ? color : dull });
  for (let i = 0; columns.mode && i <= MODES.findIndex(({ id }) => id === row.mode); i++) {
    frame.blit(enlarge(SPRITES.flameSmall, zoom), x + (columns.mode.left + i * 8) * zoom, y - zoom);
  }
};

const drawBoard = (frame, { x, y, width, height }, facts) => {
  const { rows, by, note, zoom } = facts;
  if (note) {
    const lines = wrapEvenly(note, width - 12 * zoom, zoom);
    drawLines(frame, lines, x + width / 2, y + Math.round((height - linesHeight(lines) * zoom) / 2), { zoom, align: 'center', colorOf: () => COLOR.uiLight });
    return;
  }
  const columns = planColumns(rows, by, Math.floor(width / zoom));
  const line = facts.line ?? BOARD_ROW, top = 2 + ((line - BOARD_ROW) >> 1); // na linha alta, a letra fica no meio
  rows.forEach((row, i) => drawBoardRow(frame, { x, y: y + (top + i * line) * zoom, width }, row, columns, facts));
};

// --- A placa ---

const RANKING_BUTTON = { id: 'ranking', label: 'Melhores fugas', icon: 'iconPodium', style: WOOD };
const BOARD_NOTES = Object.freeze({
  mine: 'CHEGUE AO ABRIGO DESTA FASE PARA ENTRAR NA LISTA', week: 'NENHUMA FUGA SUA NESTA SEMANA', empty: 'NINGUÉM AINDA: A PRIMEIRA FUGA PODE SER A SUA',
  wait: 'PROCURANDO...', rede: 'SEM CONTATO COM O RANKING. TENTE DE NOVO MAIS TARDE',
});

// O que dizer numa lista sem nenhuma linha
const emptyNote = ({ place, when, list }) => {
  if (place === 'mine') return BOARD_NOTES[when === 'week' ? 'week' : 'mine'];
  if (!list) return BOARD_NOTES.wait;
  return list.error ? BOARD_NOTES.rede : BOARD_NOTES.empty;
};
// As linhas à vista e, se não há nenhuma, o que dizer no lugar delas. Quando não cabem todas em "room" linhas, a última é a do botão que
// vira a página, e a de quem joga aparece no fim das páginas em que não está
const boardFacts = ({ ranking, book }, room) => {
  const { place, list, page } = ranking, all = place === 'mine' ? bookRows(book, ranking) : list?.rows ?? NOTHING;
  const mine = all.filter((row) => row.isMine), perPage = all.length > room ? room - 1 - mine.length : room;
  const pages = Math.max(1, Math.ceil(all.length / perPage)), at = page % pages, shown = all.slice(at * perPage, (at + 1) * perPage);
  return { rows: [...shown, ...mine.filter((row) => !shown.includes(row))], pages, at, note: all.length ? '' : say(emptyNote(ranking)) };
};

const boardLine = ({ x, y, width }, i, line, zoom) => ({ x: x - 3 * zoom, y: y + i * line * zoom, width: width + 6 * zoom, height: line * zoom });
// Nas listas do servidor, um toque numa linha abre o cartão da pessoa (12e7), menos na de quem joga
const rowButtons = (rows, board, height, zoom) => rows.flatMap(({ run, rank, name, isMine }, i) => {
  if (!run || isMine) return NOTHING;
  const line = { id: `row-${run}`, area: boardLine(board, i, height, zoom) };
  const paint = (frame) => drawChosen(frame, line, zoom);
  return [{ ...line, label: sayPair(String(rank), name), tight: true, clear: true, paint, action: { type: 'pick', run } }];
});
const pageButton = ({ pages, at }, board, room, height, zoom) => (pages < 2 ? NOTHING : [{
  id: 'board-page', label: 'Ver mais da lista', text: `${at + 1}/${pages}`, style: WOOD, tight: true, action: { type: 'boardPage' },
  area: boardLine(board, room - 1, height, zoom),
}]);

// Correr ao lado do fantasma de alguém da lista
const raceButton = ({ name, rank }, isCalling) => ({
  id: 'race', label: say('Correr contra {name}', { name }), text: say('DESAFIAR Nº {n}', { n: rank }), disabled: isCalling, action: { type: 'race' },
});

// O primeiro botão da fileira, quando há servidor: entrar no ranking, ver o próprio apelido ou, numa lista de lá, desafiar alguém dela
const NICKNAME_BUTTON = { id: 'nickname', style: WOOD, action: { type: 'tuning', open: true, sign: 'nickname' } };
const doorButton = ({ player, ranking: { place, list, isCalling } }) => {
  if (!player) return { ...NICKNAME_BUTTON, label: 'Escolher um apelido e entrar no ranking', text: 'ENTRAR NO RANKING' };
  const rival = place === 'mine' ? null : rivalIn(list?.rows);
  if (rival) return { ...raceButton(rival, isCalling), style: WOOD };
  return { ...NICKNAME_BUTTON, label: say('Seu apelido: {name}', { name: player.name }), text: player.name };
};

const rankingScreen = (view, game, clock) => {
  const { zoom } = view, { ranking, profile } = game, { stage, place, by } = ranking, name = say(EGG_STAGES[stage].name);
  const hasServer = Boolean(CONFIG.ranking.url), groups = BOARD_TABS.filter(({ isOnline }) => hasServer || !isOnline);
  const turn = (id, label, icon, step) => {
    const to = boardStageAfter(profile, stage, step);
    return { id, label, icon, style: WOOD, disabled: to === stage, action: { type: 'board', change: { stage: to } } };
  };
  const footer = [
    ...(hasServer ? [doorButton(game)] : []), turn('board-back', 'Fase anterior', 'iconLeft', -1),
    { ...CLOSE_BUTTON, label: 'Fechar as melhores fugas', style: GOLD, isFirst: true }, turn('board-next', 'Próxima fase', 'iconRight', 1),
  ];
  const plan = planSign(view, boardSign(hasServer), name, footer, { tabs: tabsNeed(view, groups) });
  const tabs = onSign(plan, plan.blocks.tabs), board = onSign(plan, plan.blocks.board);
  const line = place === 'mine' ? BOARD_ROW : touchRow(view), room = rowsIn(board.height / zoom, line);
  const sheet = boardFacts(game, room), { rows, note } = sheet, facts = { name, rows, note, by, clock, line };
  const screen = signScreen(view, plan, { title: say(hasServer ? 'RANKING' : 'MELHORES FUGAS'), side: 'iconPodium', facts });
  const lines = [...rowButtons(rows, board, line, zoom), ...pageButton(sheet, board, room, line, zoom)];
  return { ...screen, buttons: [...tabButtons(view, tabs, groups, ranking), ...lines, ...screen.buttons] };
};
