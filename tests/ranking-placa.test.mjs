// A placa do ranking com um servidor de mentira: virar a lista, abrir o cartão de uma pessoa, desafiar e denunciar.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../tools/pagina.mjs';
import { play, saved } from '../tools/passeio.mjs';

const PLAYER = { id: 7, key: 'chave', name: 'TATU VELOZ', country: 'BR' };
// Uma lista de tantas pessoas. A fuga de quem está no lugar n é a de número 100 + n, e "mine" é o lugar de quem joga
const peopleOf = (count, mine = 0) =>
  Array.from({ length: count }, (_, i) => ({
    rank: i + 1,
    name: `BICHO ${i + 1}`,
    country: 'BR',
    score: 9000 - i,
    time: 400 + i,
    mode: 'ventania',
    isMine: i + 1 === mine,
    run: 101 + i,
  }));

// Deixa as respostas do servidor chegarem
const settle = async (page) => {
  for (let i = 0; i < 6; i++) {
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    page.pass(0.05);
  }
};
const openBoard = async ({ player = PLAYER, people = peopleOf(3, 2), answers = {} } = {}) => {
  const asked = [];
  const server = (path, body) => {
    asked.push([path, body]);
    return path.startsWith('/board')
      ? { top: people, near: [], total: people.length }
      : (answers[path.split('?')[0]] ?? {});
  };
  const page = launch('desktop', { progress: 3, server });
  page.run(`game = { ...game, player: ${JSON.stringify(player)} }`);
  page.run("dispatch({ type: 'open', screen: 'map' }); dispatch({ type: 'lookLevel', level: 0 })");
  page.pass(0.2);
  page.click('ranking');
  page.click('rank-place-world');
  await settle(page);
  return { page, asked };
};
const rowsIn = (page) =>
  page
    .buttons()
    .map(({ dataset }) => dataset.id)
    .filter((id) => id.startsWith('row-'));
const press = (page, id) => {
  page.run(`choose('${id}')`);
  page.tap('Enter');
};

describe('a lista', () => {
  test('cada linha abre o cartão de uma pessoa, menos a de quem joga', async () => {
    const { page } = await openBoard();
    assert.deepEqual(rowsIn(page), ['row-101', 'row-103']);
    page.click('row-103');
    assert.equal(page.run('game.tuning'), 'person');
  });

  test('as melhores de quem joga não têm cartão', async () => {
    const { page } = await openBoard();
    page.run("game = { ...game, book: { campo: [{ score: 900, time: 300, mode: 'brisa', plain: false, at: 1 }] } }");
    page.click('rank-place-mine');
    assert.deepEqual(rowsIn(page), []);
  });

  test('quando não cabe inteira, o botão no pé dela vira a página, e depois da última volta à primeira', async () => {
    const { page } = await openBoard({ people: peopleOf(21) }),
      first = rowsIn(page),
      pages = [first];
    assert.equal(first[0], 'row-101');
    for (let i = 0; i < 9 && (i === 0 || rowsIn(page)[0] !== first[0]); i++) {
      page.click('board-page');
      pages.push(rowsIn(page));
    }
    assert.deepEqual(pages.at(-1), first);
    assert.equal(new Set(pages.flat()).size, 21, 'todas aparecem');
  });

  test('a linha de quem joga está à vista em todas as páginas', async () => {
    const { page } = await openBoard({ people: peopleOf(21, 20) });
    const isInSight = () => page.run('boardFacts(game, 10).rows.some(({ isMine }) => isMine)');
    for (let i = 0; i < 3; i++) {
      assert.ok(isInSight(), `página ${i + 1}`);
      page.click('board-page');
    }
  });
});

describe('o cartão de uma pessoa', () => {
  test('fechar volta à lista, na mesma linha', async () => {
    const { page } = await openBoard();
    press(page, 'row-103');
    assert.equal(page.focused(), 'race');
    page.tap('Escape');
    assert.equal(page.run('game.tuning'), 'ranking');
    assert.equal(page.focused(), 'row-103');
  });

  test('desafiar busca a fuga dessa pessoa, e não a de quem está à frente', async () => {
    const { page, asked } = await openBoard();
    page.click('row-103');
    page.click('race');
    await settle(page);
    assert.deepEqual(asked.at(-1), ['/tape?run=103', undefined]);
  });

  test('se a fuga não chega, o cartão continua aberto e diz isso', async () => {
    const { page } = await openBoard();
    page.click('row-103');
    page.click('race');
    await settle(page);
    assert.equal(page.run('game.tuning'), 'person');
    assert.equal(page.run('game.ranking.notice'), 'rede');
  });

  // Desafia uma pessoa, abre o cartão de outra e só então o servidor responde
  const answerLate = async (answerFor) => {
    let answer;
    const { page } = await openBoard({
      answers: {
        '/tape': new Promise((resolve) => {
          answer = resolve;
        }),
      },
    });
    page.click('row-101');
    page.click('race');
    await settle(page);
    page.click('close');
    page.click('row-103');
    answer(answerFor(page));
    await settle(page);
    return page;
  };
  const tapeIn = (page) =>
    page.run(`(() => {
    let run = startRun(createGame(view, EMPTY_PROFILE), view, 0, 77);
    for (let i = 0; i < 400; i++) run = stepGame(run, { ...STILL, move: 1 }, view, CONFIG.time.step).game;
    return packTape(run.tape, run.world);
  })()`);

  test('a fuga que chega depois de aberto o cartão de outra pessoa não larga sozinha', async () => {
    const page = await answerLate((page) => ({ tape: tapeIn(page) }));
    assert.equal(page.state(), 'MENU/map');
    assert.equal(page.run('game.tuning'), 'person');
    assert.equal(page.run('game.ranking.isCalling'), false);
  });

  test('e, se ela falha, o cartão da outra pessoa não reclama', async () => {
    const page = await answerLate(() => ({ error: 'rede' }));
    assert.equal(page.run('game.ranking.notice'), null);
    assert.equal(page.run('game.ranking.isCalling'), false);
  });

  test('denunciar vai uma vez só, com a chave de quem denuncia, e o cartão agradece', async () => {
    const { page, asked } = await openBoard();
    page.click('row-101');
    page.click('report');
    await settle(page);
    assert.deepEqual(asked.at(-1), ['/reports', { id: 7, key: 'chave', run: 101 }]);
    assert.equal(page.run('game.ranking.notice'), 'sent');
    press(page, 'report');
    await settle(page);
    assert.equal(asked.filter(([path]) => path === '/reports').length, 1);
  });

  test('sem internet, a denúncia avisa e dá para tentar de novo', async () => {
    const { page, asked } = await openBoard({ answers: { '/reports': { error: 'rede' } } });
    page.click('row-101');
    page.click('report');
    await settle(page);
    assert.equal(page.run('game.ranking.notice'), 'rede');
    page.click('report');
    await settle(page);
    assert.equal(asked.filter(([path]) => path === '/reports').length, 2);
  });

  test('o aviso de um cartão não passa para o seguinte', async () => {
    const { page } = await openBoard();
    page.click('row-101');
    page.click('report');
    await settle(page);
    page.click('close');
    page.click('row-103');
    assert.equal(page.run('game.ranking.notice'), null);
  });

  test('quem não entrou no ranking desafia, mas não denuncia', async () => {
    const { page } = await openBoard({ player: null });
    page.click('row-101');
    assert.ok(page.button('race'));
    assert.equal(page.button('report'), undefined);
  });
});

describe('pelas teclas, com um pedido no ar', () => {
  const NEVER = new Promise(() => {}); // o servidor que ainda não respondeu

  test('reabrir o cartão de quem se está chamando deixa um botão em foco', async () => {
    const { page } = await openBoard({ answers: { '/tape': NEVER } });
    press(page, 'row-103');
    page.tap('Enter');
    await settle(page);
    page.tap('Escape');
    page.pass(0.1);
    page.tap('Enter');
    page.pass(0.1);
    assert.equal(page.run('game.tuning'), 'person');
    assert.equal(page.button('race').disabled, true);
    assert.equal(page.focused(), 'close');
  });

  test('e reabrir a placa do apelido também', async () => {
    const { page } = await openBoard({ player: null, answers: { '/players': NEVER } });
    const openName = () => {
      press(page, 'nickname');
      page.pass(0.1);
    };
    openName();
    ['letter-3', 'letter-4', 'letter-5', 'join'].forEach((id) => press(page, id));
    await settle(page);
    page.tap('Escape');
    page.pass(0.1);
    if (page.run('game.tuning') !== 'ranking') press(page, 'ranking');
    page.pass(0.1);
    openName();
    assert.equal(page.run('game.tuning'), 'nickname');
    assert.equal(page.button('letter-0').disabled, true);
    assert.equal(page.focused(), 'close');
  });
});

describe('sair do ranking', () => {
  const leavesOf = (asked) => asked.filter(([path]) => path === '/leave').length;
  const openName = async () => {
    const all = await openBoard({ answers: { '/leave': {} } });
    all.page.click('rank-place-mine');
    all.page.click('nickname');
    all.page.pass(0.1);
    return all;
  };

  test('dois toques seguidos no mesmo lugar não tiram ninguém do ranking', async () => {
    const { page, asked } = await openName();
    page.click('leave');
    page.pass(0.15);
    assert.equal(page.button('leave').disabled, true, 'a confirmação ainda não vale');
    assert.equal(page.button('close').disabled, false);
    await settle(page);
    assert.equal(leavesOf(asked), 0);
    assert.ok(page.run('game.player'));
  });

  test('passado um instante, a confirmação vale', async () => {
    const { page, asked } = await openName();
    page.click('leave');
    page.pass(1);
    page.click('leave');
    await settle(page);
    assert.equal(leavesOf(asked), 1);
    assert.equal(page.run('game.player'), null);
  });
});

test('a placa das melhores fugas abre em janela de qualquer tamanho', () => {
  for (const size of [
    [500, 420, 1.5],
    [390, 360, 1],
    [450, 380, 1.75],
    [320, 300, 2],
    [500, 420, 1],
  ]) {
    const page = play(size, { profile: saved(4) });
    page.run("dispatch({ type: 'open', screen: 'map' }); dispatch({ type: 'lookLevel', level: 0 })");
    page.run(
      "game = { ...game, book: { campo: [{ score: 14200, time: 402, mode: 'ventania', plain: true, at: 5 }] } }; dispatch({ type: 'ranking' })",
    );
    page.pass(0.2);
    assert.ok(
      page.ids().some((id) => id.includes('rank-by-time')),
      `${size}: ${page.ids()}`,
    );
  }
});

test('quem apaga o progresso não deixa fugas antigas na fila, à espera de outro apelido', async () => {
  const { page } = await openBoard({ player: null });
  page.run('beginRun(0)');
  page.pass(1.5);
  page.run('completeLevel()');
  page.pass(1);
  assert.equal(page.run('outbox.length'), 1);
  page.run("dispatch({ type: 'open', screen: 'title' }); dispatch({ type: 'erase' })");
  await settle(page);
  assert.equal(page.run('outbox.length'), 0);
  assert.equal(page.run('readOutbox().length'), 0);
});
