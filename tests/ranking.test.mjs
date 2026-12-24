// O ranking do lado do jogo: o caderno das melhores fugas, que não precisa de internet, e a ponte com o servidor.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const NAMES =
  'NEW_BOARD, lookAtBoard, boardStageAfter, bookRows, boardFilters, readRows, rivalIn, typeLetter, trailOfTape, trailTime, freshGhost, chasedIn, isFastest, EGG_STAGES, LEVELS, EMPTY_PROFILE, NEW_LEVEL, RANKING, weekOf, bestRuns, noteRun, runFrom, readBook, saveBook, createRankingLink, readPlayer, savePlayer, storage, CONFIG';
const load = (storage = new Map()) => {
  const { run } = boot(SCREENS.desktop, { storage });
  return { ...run(`({ ${NAMES} })`), run };
};
const r = load(),
  plain = (value) => JSON.parse(JSON.stringify(value)),
  MONDAY = Date.UTC(2026, 11, 21),
  DAY = r.RANKING.day;
const run = (score, time, more = {}) => ({ score, time, mode: 'ventania', plain: false, at: MONDAY, ...more });

describe('o caderno das melhores fugas', () => {
  test('por pontos, a maior na frente; por tempo, a menor; no empate, a mais antiga', () => {
    const runs = [run(300, 400), run(500, 450), run(300, 390, { at: MONDAY - 1 }), run(100, 390)];
    assert.deepEqual(
      plain(r.bestRuns(runs, { by: 'points' })).map(({ score, at }) => [score, at]),
      [
        [500, MONDAY],
        [300, MONDAY - 1],
        [300, MONDAY],
        [100, MONDAY],
      ],
    );
    assert.deepEqual(
      plain(r.bestRuns(runs, { by: 'time' })).map(({ time, score }) => [time, score]),
      [
        [390, 300],
        [390, 100],
        [400, 300],
        [450, 500],
      ],
    );
  });
  test('só as sem habilidade e só as desta semana, quando se pede', () => {
    const runs = [run(900, 300, { at: MONDAY - 1 }), run(700, 310, { plain: true }), run(800, 305)];
    assert.deepEqual(
      plain(r.bestRuns(runs, { plain: true })).map(({ score }) => score),
      [700],
    );
    assert.deepEqual(
      plain(r.bestRuns(runs, { week: r.weekOf(MONDAY + 3 * DAY) })).map(({ score }) => score),
      [800, 700],
    );
  });
  test('a semana vira na segunda-feira, à 0h de Greenwich', () => {
    assert.equal(r.weekOf(MONDAY - 1) + 1, r.weekOf(MONDAY));
    assert.equal(r.weekOf(MONDAY), r.weekOf(MONDAY + 7 * DAY - 1));
    assert.equal(r.weekOf(MONDAY + 7 * DAY), r.weekOf(MONDAY) + 1);
  });
  test('guarda só o que entra em alguma lista, e não mexe no caderno de antes', () => {
    let book = {};
    for (let i = 0; i < 60; i++) book = r.noteRun(book, 'campo', run(i, 1000 - i, { at: MONDAY + i, plain: i < 15 }));
    const runs = plain(book.campo);
    assert.ok(runs.length <= 4 * r.RANKING.most, `${runs.length} fugas`);
    assert.deepEqual(
      plain(r.bestRuns(book.campo)).map(({ score }) => score),
      [59, 58, 57, 56, 55, 54, 53, 52, 51, 50],
    );
    assert.equal(plain(r.bestRuns(book.campo, { plain: true }))[0].score, 14);
    const before = plain(book);
    r.noteRun(book, 'campo', run(999, 1));
    assert.deepEqual(plain(book), before);
  });
  test('a fuga sai do mundo que acabou: tempo em décimos, para cima, e sem habilidade só com todas no zero', () => {
    const world = { level: { id: 'serra' }, mode: { id: 'brisa' }, score: 812, clock: 31.21 };
    assert.deepEqual(plain(r.runFrom(world, { skills: { a: 0, b: 0 } }, 5)), {
      id: 'serra',
      run: { score: 812, time: 313, mode: 'brisa', plain: true, at: 5 },
    });
    assert.equal(r.runFrom(world, { skills: { a: 0, b: 2 } }, 5).run.plain, false);
  });
  test('volta igual quando o jogo abre de novo, e texto estragado é ignorado', () => {
    const shelf = new Map(),
      first = load(shelf);
    first.saveBook(first.noteRun({}, 'mata', run(500, 400)));
    assert.deepEqual(plain(load(shelf).readBook()), { mata: [run(500, 400)] });
    const key = first.CONFIG.storage.book;
    for (const text of [
      '',
      '{',
      '7',
      '[]',
      '{"mata":7}',
      '{"mata":[{"score":-1}]}',
      '{"mata":[null,{"score":1,"time":2,"mode":"x","plain":true,"at":1}]}',
      '{"mata":[{"score":1,"time":2,"mode":"brisa","plain":true,"at":9000000000000000}]}',
      '{"lua":[]}',
    ]) {
      shelf.set(key, text);
      assert.deepEqual(plain(load(shelf).readBook()), {}, text);
    }
  });
});

describe('a ponte com o servidor', () => {
  const linkTo = (send) =>
    r.createRankingLink({ url: 'http://ranking', send, wait: setTimeout, stop: clearTimeout, Abort: AbortController });
  test('pede a lista só com os filtros ligados', async () => {
    const asked = [];
    const link = linkTo(async (url) => {
      asked.push(url);
      return { json: async () => ({ top: [] }) };
    });
    assert.deepEqual(await link.board({ level: 'serra', by: 'time', plain: 1, week: 0, country: '' }), { top: [] });
    assert.deepEqual(asked, ['http://ranking/board?level=serra&by=time&plain=1']);
  });
  test('manda a fita com a chave de quem joga, no corpo do pedido e não no endereço', async () => {
    let seen;
    const link = linkTo(async (url, options) => {
      seen = { url, ...options };
      return { json: async () => ({ rank: {} }) };
    });
    await link.submit({ id: 3, key: 'segredo', name: 'TATU' }, '1.campo');
    assert.equal(seen.url, 'http://ranking/runs');
    assert.equal(seen.method, 'POST');
    assert.deepEqual(JSON.parse(seen.body), { id: 3, key: 'segredo', tape: '1.campo' });
  });
  test('sem internet, com resposta estragada ou vazia, devolve o erro e não quebra', async () => {
    for (const send of [
      async () => {
        throw new TypeError('sem rede');
      },
      async () => ({
        json: async () => {
          throw new SyntaxError('não é JSON');
        },
      }),
      async () => ({ json: async () => null }),
    ])
      assert.equal((await linkTo(send).board({})).error, 'rede');
  });
  test('desiste de quem demora demais', async () => {
    const link = r.createRankingLink({
      url: '',
      Abort: AbortController,
      stop: () => {},
      wait: (give) => {
        setImmediate(give);
        return 0;
      },
      send: (url, { signal }) =>
        new Promise((_, fail) => {
          signal.addEventListener('abort', () => fail(new Error('cortado')));
        }),
    });
    assert.equal((await link.board({})).error, 'rede');
  });
  test('o jogador fica guardado, some quando sai, e texto estragado é como não ter entrado', () => {
    const shelf = new Map(),
      one = load(shelf),
      player = { id: 4, key: 'k', name: 'TATU', country: 'BR' };
    one.savePlayer(player);
    assert.deepEqual(plain(load(shelf).readPlayer()), player);
    one.savePlayer(null);
    assert.equal(load(shelf).readPlayer(), null);
    for (const text of ['{', '7', '{"id":"4"}', '{"id":4,"key":"","name":"A","country":"BR"}']) {
      shelf.set(one.CONFIG.storage.player, text);
      assert.equal(load(shelf).readPlayer(), null, text);
    }
  });
});

describe('o que a placa mostra', () => {
  const board = (change) => ({ ...plain(r.NEW_BOARD), now: MONDAY + DAY, ...change });
  test('cada fuga aparece com o dia dela, e a que acabou de acontecer fica marcada', () => {
    const book = { campo: [run(900, 300, { at: MONDAY + DAY - 1000 }), run(700, 280, { at: MONDAY - 3 * DAY })] },
      rows = plain(r.bookRows(book, board({ latest: MONDAY - 3 * DAY })));
    assert.deepEqual(
      rows.map(({ rank, score, isMine }) => [rank, score, isMine]),
      [
        [1, 900, false],
        [2, 700, true],
      ],
    );
    assert.match(rows[1].name, /^\d+\/\d+$/);
    assert.deepEqual(
      plain(r.bookRows(book, board({ by: 'time' }))).map(({ time }) => time),
      [280, 300],
    );
    assert.equal(plain(r.bookRows(book, board({ when: 'week' }))).length, 1);
    assert.equal(plain(r.bookRows({}, board())).length, 0);
  });
  test('trocar de aba esquece a lista e a página de antes', () =>
    assert.deepEqual(
      plain(r.lookAtBoard(board({ list: { rows: [] }, page: 3 }), { by: 'time' })),
      board({ by: 'time' }),
    ));
  test('as setas só passam pelas fases abertas', () => {
    const levels = Object.fromEntries(r.LEVELS.slice(0, 2).map(({ id }) => [id, { ...plain(r.NEW_LEVEL), done: 1 }])),
      profile = { ...plain(r.EMPTY_PROFILE), levels };
    assert.deepEqual(
      [
        [0, 1],
        [1, 1],
        [2, 1],
        [0, -1],
        [2, -1],
      ].map(([stage, step]) => r.boardStageAfter(profile, stage, step)),
      [1, 2, 2, 0, 1],
    );
  });
  test('os filtros viram o pedido; sem apelido, o país é o de quem pergunta', () => {
    assert.deepEqual(
      plain(
        r.boardFilters(board({ stage: 3, place: 'world', by: 'time', when: 'week', who: 'plain' }), {
          id: 9,
          country: 'PT',
        }),
      ),
      { level: 'serra', by: 'time', week: 1, plain: 1, country: '', id: 9 },
    );
    assert.equal(r.boardFilters(board({ place: 'country' }), null).country, 'me');
    assert.equal(r.boardFilters(board({ place: 'country' }), { id: 9, country: 'PT' }).country, 'PT');
  });
  test('da resposta só entra o que tem jeito de linha', () => {
    const row = { rank: 1, name: 'TATU', country: 'BR', score: 10, time: 300, mode: 'brisa', isMine: true, run: 4 };
    assert.deepEqual(
      plain(
        r.readRows({
          top: [row, null, { rank: 'x' }, { ...row, score: 1.5 }],
          near: [{ ...row, rank: 60 }, row],
          total: 80,
        }),
      ),
      { total: 80, rows: [row, { ...row, rank: 60 }] },
    );
    for (const answer of [{ error: 'rede' }, {}, { top: 7 }]) assert.equal(r.readRows(answer).error, 'rede');
    assert.deepEqual(plain(r.readRows({ top: [row], near: [null, 7] })).rows.length, 1);
    const [long] = plain(r.readRows({ top: [{ ...row, name: 'A'.repeat(100_000), country: 'BRASIL' }] })).rows;
    assert.deepEqual([long.name.length, long.country], [r.RANKING.longest, 'BR']);
  });
  test('desafia quem está logo à frente; o primeiro, quem vem atrás; e quem está fora, o primeiro', () => {
    const rows = (mine) => [1, 2, 3].map((rank) => ({ rank, isMine: rank === mine }));
    assert.deepEqual(
      [3, 2, 1, 0].map((mine) => r.rivalIn(rows(mine)).rank),
      [2, 1, 2, 1],
    );
    assert.equal(r.rivalIn([]), null);
    assert.equal(r.rivalIn([{ rank: 1, isMine: true }]), null);
  });
  test('o apelido tem no máximo 12 letras, não começa com espaço e se apaga de trás para a frente', () => {
    let one = board({ note: 'ocupado' });
    one = r.typeLetter(one, ' ');
    assert.deepEqual([one.typed, one.note], ['', null]);
    for (const letter of 'TATU VELOZ 2026') one = r.typeLetter(one, letter);
    assert.equal(one.typed, 'TATU VELOZ 2');
    assert.equal(r.typeLetter(one).typed, 'TATU VELOZ ');
    assert.equal(r.typeLetter(board()).typed, '');
  });
});

describe('o desafio', () => {
  test('o rival só corre na fase dele, na frente do fantasma guardado, e não conta como recorde de quem joga', () => {
    const rival = {
      level: 'campo',
      name: 'JABUTI',
      trail: Array.from({ length: 451 }, (_, i) => ({ x: i, y: 0, pose: 'run', facing: 1 })),
    };
    assert.equal(r.freshGhost({ id: 'mata' }, 'brisa', rival).rival, null);
    const ghost = r.freshGhost({ id: 'campo' }, 'brisa', rival);
    assert.equal(r.chasedIn(ghost), rival.trail);
    assert.equal(r.trailTime(rival.trail), 30);
    assert.equal(
      r.isFastest({ ...ghost, trail: rival.trail }, { clock: 40 }),
      true,
      'mais lento que o rival, mas o melhor de quem joga',
    );
  });
  test('da fita sai o caminho inteiro de quem a gravou, e de uma fita estragada não sai nada', () => {
    const text = r.run(
      `(() => { let game = startRun(createGame(view, EMPTY_PROFILE), view, 0, 77); for (let i = 0; i < 600; i++) game = stepGame(game, { ...STILL, move: 1, jumpPressed: i % 90 === 0, jumpHeld: i % 90 < 30 }, view, CONFIG.time.step).game; globalThis.__trail = game.ghost.trail; return packTape(game.tape, game.world); })()`,
    );
    const trail = plain(r.trailOfTape(text, r.run('view'))),
      lived = plain(r.run('__trail'));
    assert.ok(trail.length > 50);
    assert.deepEqual(
      trail.map(({ x, y }) => [x, y]),
      lived.map(({ x, y }) => [x, y]),
    );
    assert.equal(r.trailOfTape(text.replace('.campo.', '.x.'), r.run('view')), null);
  });
});
