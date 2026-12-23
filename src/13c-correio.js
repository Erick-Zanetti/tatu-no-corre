// --- O correio do ranking -----------------------------------------------------------------------------------
// Tudo o que vai e volta do servidor. Sem endereço em CONFIG.ranking.url, não há correio, e nada disto acontece

const rankingLink = CONFIG.ranking.url ? createRankingLink({ url: CONFIG.ranking.url, send: (...request) => fetch(...request) }) : null;
const noteRanking = (change) => { game = { ...game, ranking: { ...game.ranking, ...change } }; };
const setPlayer = (player) => {
  savePlayer(player);
  game = { ...game, player };
};

// A lista que a tela pede é buscada uma vez. A resposta que chega tarde, com a tela já em outra lista, não vale
let asked = '';
const followRanking = () => {
  const { tuning, ranking, player } = game;
  if (!rankingLink || tuning !== 'ranking' || ranking.place === 'mine' || ranking.list) return;
  const keyNow = () => JSON.stringify(boardFilters(game.ranking, game.player)), key = keyNow();
  if (key === asked) return;
  asked = key;
  rankingLink.board(boardFilters(ranking, player)).then((answer) => {
    if (asked === key) asked = '';
    if (key === keyNow()) noteRanking({ list: readRows(answer) });
  });
};

// As fitas que esperam para ir ao servidor. Ficam no navegador até ele dizer o que achou de cada uma: sem internet, seguem na fila
const OUTBOX = Object.freeze({ most: 40, patience: 61_000 });
const readOutbox = () => {
  try {
    const saved = JSON.parse(storage.read(CONFIG.storage.outbox, '[]'));
    return Array.isArray(saved) ? saved.filter((tape) => unpackTape(tape)).slice(-OUTBOX.most) : NOTHING;
  } catch {
    return NOTHING; // fila estragada: começa outra
  }
};
let outbox = readOutbox(), isSending = false;
const setOutbox = (tapes) => {
  outbox = tapes.slice(-OUTBOX.most);
  storage.write(CONFIG.storage.outbox, JSON.stringify(outbox));
};

const sendRuns = async () => {
  if (!rankingLink || !game.player || isSending) return;
  isSending = true;
  while (outbox.length) {
    const [tape] = outbox, answer = await rankingLink.submit(game.player, tape);
    if (answer.error === 'calma') setTimeout(sendRuns, OUTBOX.patience);
    if (answer.error === 'chave') setPlayer(null); // o servidor não o conhece mais
    if (['rede', 'calma', 'chave'].includes(answer.error)) break;
    setOutbox(outbox.filter((other) => other !== tape));
    if (answer.rank) game = { ...game, standing: answer };
  }
  isSending = false;
};
const mailRun = (tape) => {
  if (!rankingLink || !tape) return;
  setOutbox([...outbox, tape]);
  sendRuns();
};

// Quem entra já leva as melhores fugas que tem guardadas
const storedTapes = () => EGG_STAGES.flatMap(({ id }) => MODES.flatMap((mode) => Object.values(tapeShelf.read(id, mode.id)))).filter(Boolean);

const RANKING_COMMANDS = {
  join: async () => {
    if (!rankingLink || game.ranking.note === 'wait') return;
    noteRanking({ note: 'wait' });
    const player = await rankingLink.join(game.ranking.typed.trim());
    if (!isPlayer(player)) { noteRanking({ note: player.error ?? 'rede' }); sound.play('denied'); return; }
    setPlayer(player);
    noteRanking({ note: null, typed: '', place: 'world', list: null });
    game = { ...game, tuning: game.tuning && 'ranking' };
    sound.play('record');
    setOutbox([...new Set([...outbox, ...storedTapes()])]);
    sendRuns();
  },
  // Busca a fuga de quem se quer desafiar, refaz o caminho dela e larga ao lado. Com um cartão aberto, é a da pessoa dele
  race: async () => {
    const { ranking, tuning } = game, stage = EGG_STAGES[ranking.stage], isByCard = tuning === 'person';
    const rival = isByCard ? pickedRow(ranking) : rivalIn(ranking.list?.rows);
    if (!rankingLink || !rival || ranking.isCalling) return;
    noteRanking({ isCalling: true });
    const { tape } = await rankingLink.tape(rival.run), trail = trailOfTape(tape, view);
    const isStillOpen = game.tuning === tuning && ['stage', 'picked'].every((name) => game.ranking[name] === ranking[name]);
    noteRanking({ isCalling: false, ...(isStillOpen && !trail && (isByCard ? { notice: 'rede' } : { list: { error: 'rede' } })) });
    if (!trail || !isStillOpen) return;
    game = { ...game, rival: { level: stage.id, name: rival.name, trail } };
    beginRun(STAGES.indexOf(stage));
  },
  report: async () => {
    const { player, ranking: { picked, notice } } = game;
    if (!rankingLink || !player || notice === 'wait' || notice === 'sent') return;
    noteRanking({ notice: 'wait' });
    const { error } = await rankingLink.report(player, picked);
    if (game.ranking.picked === picked) noteRanking({ notice: error ? 'rede' : 'sent' });
  },
  leave: async () => {
    if (!rankingLink || !game.player || game.ranking.note === 'wait') return;
    noteRanking({ note: 'wait' });
    const { error } = await rankingLink.leave(game.player);
    if (error && error !== 'chave') { noteRanking({ note: error }); return; }
    setPlayer(null);
    setOutbox(NOTHING);
    noteRanking({ note: null, isLeaving: false, place: 'mine', list: null });
    game = { ...game, tuning: game.tuning && 'ranking' };
  },
};
