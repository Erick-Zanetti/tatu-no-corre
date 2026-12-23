// --- Ranking ----------------------------------------------------------------------------------------------
// Duas coisas. O caderno guarda as melhores fugas de quem joga, por fase, e funciona sem internet. A ponte conversa com o servidor do
// ranking, quando há um em CONFIG.ranking.url: manda a fita da fuga, que ele joga de novo antes de aceitar, e busca as listas.
// Uma fuga do caderno é { score, time (em décimos de segundo), mode, plain (sem habilidade nenhuma), at (o instante em que acabou) }.

const RANKING = deepFreeze({
  most: 10,                       // linhas de cada lista do caderno
  week: 7, day: 86_400_000, monday: 3, // 1º de janeiro de 1970 foi uma quinta-feira: a semana vira na segunda, à 0h de Greenwich
  shortest: 3, longest: 12,       // letras do apelido
  patience: 8000,                 // quantos milissegundos se espera pelo servidor
  lastDay: 8.64e15,               // o último instante que o calendário do navegador sabe escrever
});

const weekOf = (at) => Math.floor((Math.floor(at / RANKING.day) + RANKING.monday) / RANKING.week);

// No empate, quem fez primeiro fica na frente
const RUN_ORDERS = {
  points: (a, b) => b.score - a.score || a.at - b.at,
  time: (a, b) => a.time - b.time || a.at - b.at,
};

// As melhores de uma fase, na ordem pedida: de sempre ou só desta semana, todas ou só as sem habilidade
const bestRuns = (runs = NOTHING, { by = 'points', plain = false, week = null } = {}) => (
  runs.filter((run) => (!plain || run.plain) && (week === null || weekOf(run.at) === week)).sort(RUN_ORDERS[by]).slice(0, RANKING.most)
);

// Mais uma fuga no caderno. Só fica a que aparece em alguma lista
const noteRun = (book, id, run) => {
  const runs = [...(book[id] ?? NOTHING), run], week = weekOf(run.at), kept = new Set();
  for (const by of Object.keys(RUN_ORDERS)) {
    for (const plain of [false, true]) for (const when of [null, week]) bestRuns(runs, { by, plain, week: when }).forEach((one) => kept.add(one));
  }
  return { ...book, [id]: runs.filter((one) => kept.has(one)) };
};

const isRun = (run) => Boolean(run) && [run.score, run.time, run.at].every((value) => Number.isSafeInteger(value) && value >= 0) && run.time > 0 && run.at <= RANKING.lastDay
  && MODES.some(({ id }) => id === run.mode) && typeof run.plain === 'boolean';

// Do que está salvo, só vale o que tem jeito de fuga
const readBook = () => {
  const saved = storage.readJson(CONFIG.storage.book);
  if (!saved || typeof saved !== 'object') return {};
  return Object.fromEntries(EGG_STAGES.map(({ id }) => [id, Array.isArray(saved[id]) ? saved[id].filter(isRun) : NOTHING]).filter(([, runs]) => runs.length));
};
const saveBook = (book) => storage.write(CONFIG.storage.book, JSON.stringify(book));

const runFrom = ({ level: { id }, mode, score, clock }, { skills }, at) => (
  { id, run: { score, time: Math.max(1, tenthsOf(clock)), mode: mode.id, plain: !Object.values(skills).some((step) => step > 0), at } }
);

// --- A ponte com o servidor ---
// "send" é o fetch do navegador. A resposta é sempre um objeto: o que o servidor disse, ou { error }, que é 'rede' quando ele não
// respondeu a tempo ou não deu para ler o que disse
const createRankingLink = ({ url, send, wait = setTimeout, stop = clearTimeout, Abort = window.AbortController }) => {
  const ask = async (path, body) => {
    const abort = new Abort(), timer = wait(() => abort.abort(), RANKING.patience);
    try {
      const post = body && { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body) };
      const data = await (await send(`${url}${path}`, { ...post, signal: abort.signal })).json();
      return data && typeof data === 'object' ? data : { error: 'rede' };
    } catch {
      return { error: 'rede' }; // sem internet ou servidor fora do ar: a tela do ranking diz isso, e o jogo segue igual
    } finally {
      stop(timer);
    }
  };
  const asked = (filters) => Object.entries(filters).filter(([, value]) => value).map(([name, value]) => `${name}=${encodeURIComponent(value)}`).join('&');
  return Object.freeze({
    board: (filters) => ask(`/board?${asked(filters)}`),
    tape: (run) => ask(`/tape?run=${run}`),
    join: (name) => ask('/players', { name }),
    submit: ({ id, key }, tape) => ask('/runs', { id, key, tape }),
    report: ({ id, key }, run) => ask('/reports', { id, key, run }),
    leave: ({ id, key }) => ask('/leave', { id, key }),
  });
};

// Quem é o jogador lá no servidor: { id, key, name, country }, ou null para quem ainda não escolheu apelido
const isPlayer = (player) => Boolean(player) && Number.isSafeInteger(player.id)
  && [player.key, player.name, player.country].every((text) => typeof text === 'string' && text);
const readPlayer = () => {
  const saved = storage.readJson(CONFIG.storage.player);
  return isPlayer(saved) ? saved : null;
};
const savePlayer = (player) => (player ? storage.write(CONFIG.storage.player, JSON.stringify(player)) : storage.remove(CONFIG.storage.player));

// --- O que a tela mostra ---
// "stage" é a fase, pelo lugar em EGG_STAGES; os quatro filtros têm os valores das abas da placa (12e5); "list", o que o servidor
// respondeu, é null enquanto ele não responde; "now", o instante em que a tela abriu, e "latest", o da fuga que acabou de acontecer
// Na placa do apelido, "typed" são as letras já escolhidas, "note", o que ela tem a dizer, e "isLeaving", se só falta confirmar a saída,
// pedida no instante "askedAt". "isCalling": já se pediu a fuga de quem se vai desafiar. "picked" é a fuga da pessoa com o cartão aberto, e
// "notice", o que ele tem a dizer
const NEW_BOARD = deepFreeze({
  stage: 0, place: 'mine', by: 'points', when: 'ever', who: 'all', list: null, page: 0, now: 0, latest: null, typed: '', note: null, isLeaving: false,
  askedAt: 0, isCalling: false, picked: 0, notice: null,
});
const lookAtBoard = (ranking, change) => ({ ...ranking, ...change, list: null, page: 0 });

// A fase aberta mais próxima numa direção, ou a mesma, se não há outra
const boardStageAfter = (profile, stage, step) => {
  const isOpenAt = (at) => canEnter(profile, STAGES.indexOf(EGG_STAGES[at]));
  for (let at = stage + step; EGG_STAGES[at]; at += step) if (isOpenAt(at)) return at;
  return stage;
};

const DAY_STYLE = Object.freeze({ day: 'numeric', month: 'numeric' });
const sayDay = (at) => rulerOf('day', (code) => new Intl.DateTimeFormat(code, DAY_STYLE)).format(at);
const bookRows = (book, { stage, by, when, who, now, latest }) => {
  const week = when === 'week' ? weekOf(now) : null, today = sayDay(now);
  return bestRuns(book[EGG_STAGES[stage].id], { by, plain: who === 'plain', week }).map((run, i) => {
    const day = sayDay(run.at), isNew = run.at === latest;
    return { ...run, rank: i + 1, name: day === today ? say('HOJE') : day, isMine: isNew, isNew };
  });
};

// O pedido que corresponde aos filtros de agora
const boardFilters = ({ stage, place, by, when, who }, player) => ({
  level: EGG_STAGES[stage].id, by, week: when === 'week' ? 1 : 0, plain: who === 'plain' ? 1 : 0,
  country: place === 'country' ? player?.country ?? 'me' : '', id: player?.id ?? 0,
});

// A resposta do servidor nas linhas da placa. O que vem de fora só entra se tiver jeito de linha
const isRow = (row) => Boolean(row) && typeof row.name === 'string' && [row.rank, row.score, row.time].every(Number.isSafeInteger);
const readRows = ({ error, top, near, total }) => {
  if (error || !Array.isArray(top)) return { error: error ?? 'rede' };
  const rows = [...top.filter(isRow), ...(Array.isArray(near) ? near.filter((row) => isRow(row) && row.rank > top.length) : [])];
  return {
    total: Number(total) || rows.length,
    rows: rows.map(({ rank, name, country, score, time, mode, isMine, run }) => ({
      rank, name: name.slice(0, RANKING.longest), country: String(country ?? '').slice(0, 2), score, time, mode, isMine: Boolean(isMine), run: Number(run) || 0,
    })),
  };
};

// Quem desafiar numa lista: quem está logo à frente ou, para quem é o primeiro, quem vem logo atrás. Quem não está nela desafia o primeiro
const rivalIn = (rows = NOTHING) => {
  const mine = rows.findIndex(({ isMine }) => isMine);
  return (mine < 0 ? rows[0] : rows[mine - 1] ?? rows[1]) ?? null;
};

const pickedRow = ({ list, picked }) => list?.rows?.find(({ run }) => run === picked) ?? null;

const NAME_PATTERN = /^[A-ZÁÀÂÃÄÅÆÇÉÈÊËÍÌÎÏÑÓÒÔÕÖØÚÙÛÜŒ0-9 .-]$/; // as letras que o servidor aceita

// Uma letra a mais no apelido ou, sem letra, uma a menos
const typeLetter = (ranking, letter) => {
  const { typed } = ranking, next = letter === undefined ? typed.slice(0, -1) : `${typed}${letter}`.trimStart().slice(0, RANKING.longest);
  return { ...ranking, typed: next, note: null };
};
