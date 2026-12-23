// A fase do dia: qual é, quando existe, e o que muda para quem chega ao abrigo dela.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
import { launch } from '../tools/pagina.mjs';

const { run, context } = boot(SCREENS.desktop),
  plain = (value) => JSON.parse(JSON.stringify(value));
const IDS = plain(run('LEVELS.map(({ id }) => id)')),
  TODAY = 20260105;
const record = {
  done: 1,
  best: 500,
  time: 1000,
  eggs: [false, false, false],
  seen: [false, false, false],
  clean: false,
  modes: [],
};
const profileWith = (ids, extra = {}) => ({
  ...plain(run('EMPTY_PROFILE')),
  levels: Object.fromEntries(ids.map((id) => [id, record])),
  ...extra,
});
const luckyOf = (profile, day) => {
  context.__ask = [profile, day];
  return run('luckyLevel(...__ask)?.id ?? null');
};
// Todos os dias de um ano, como a fase do dia os vê
const YEAR = Array.from({ length: 365 }, (_, i) => run(`dayOf(${new Date(2026, 0, 1 + i, 12).getTime()})`));

describe('qual é', () => {
  test('o dia vira à meia-noite de quem joga', () => {
    assert.equal(run(`dayOf(${new Date(2026, 0, 5, 0, 0, 1).getTime()})`), TODAY);
    assert.equal(run(`dayOf(${new Date(2026, 0, 5, 23, 59, 59).getTime()})`), TODAY);
    assert.equal(new Set(YEAR).size, 365);
  });

  test('só existe com três fases completas, e é uma delas', () => {
    assert.equal(luckyOf(profileWith(IDS.slice(0, 2)), TODAY), null);
    for (const day of YEAR.slice(0, 40))
      assert.ok(IDS.slice(0, 3).includes(luckyOf(profileWith(IDS.slice(0, 3)), day)));
  });

  test('antes de se saber o dia, não há nenhuma', () => assert.equal(luckyOf(profileWith(IDS), 0), null));

  test('num ano todas têm a sua vez, e nenhuma fica quatro dias seguidos', () => {
    const all = YEAR.map((day) => luckyOf(profileWith(IDS), day));
    for (const id of IDS)
      assert.ok(all.filter((one) => one === id).length > 18, `${id}: ${all.filter((one) => one === id).length} dias`);
    all.slice(3).forEach((id, i) => assert.ok(new Set(all.slice(i, i + 4)).size > 1, `dia ${i}`));
  });

  test('completar mais uma no meio do dia não tira a de antes, a não ser para dar lugar à nova', () => {
    for (const day of YEAR.slice(0, 60)) {
      for (let count = 3; count < IDS.length; count++) {
        const before = luckyOf(profileWith(IDS.slice(0, count)), day),
          after = luckyOf(profileWith(IDS.slice(0, count + 1)), day);
        assert.ok(after === before || after === IDS[count], `${day}, com ${count + 1} fases`);
      }
    }
  });
});

describe('o que ela paga', () => {
  // Termina a fase pedida com tantos pequis colhidos e devolve o que mudou
  const finish = (profile, id, today = TODAY) => {
    context.__ask = [profile, IDS.indexOf(id), today];
    return plain(
      run(`(() => {
      const [profile, index, today] = __ask, fresh = createGame(view, deepFreeze(profile), index), started = startRun({ ...fresh, today }, view, index, 7);
      const { profile: after, earned, isLucky, world } = finishLevel({ ...started, world: { ...started.world, pequis: 40, clock: 30 } });
      return { after, earned, isLucky, score: world.score, usual: earnedPequis(world) };
    })()`),
    );
  };
  const all = profileWith(IDS),
    lucky = luckyOf(all, TODAY),
    other = IDS.find((id) => id !== lucky);

  test('chegar ao abrigo dela vale o dobro dos pequis, com os mesmos pontos', () => {
    const now = finish(all, lucky),
      later = finish(profileWith(IDS, { luckyDay: TODAY }), lucky);
    assert.ok(now.usual > 0 && now.isLucky);
    assert.equal(now.earned, now.usual * 2);
    assert.equal(now.after.pequis, now.usual * 2);
    assert.equal(now.score, later.score);
  });

  test('só uma vez por dia, e no dia seguinte há outra vez', () => {
    const { after } = finish(all, lucky),
      again = finish(after, lucky);
    assert.equal(after.luckyDay, TODAY);
    assert.equal(luckyOf(after, TODAY), null);
    assert.equal(again.earned, again.usual);
    assert.ok(luckyOf(after, TODAY + 1));
  });

  test('noutra fase, paga o de sempre, e a do dia continua esperando', () => {
    const { after, earned, usual, isLucky } = finish(all, other);
    assert.equal(earned, usual);
    assert.equal(isLucky, false);
    assert.equal(luckyOf(after, TODAY), lucky);
  });
});

describe('na tela', () => {
  const luckyOn = (page) => page.run('luckyLevel(game.profile, game.today)?.id ?? null');
  const openMap = () => {
    const page = launch('desktop', { progress: 5 });
    page.tap('Enter');
    page.pass(0.4);
    return page;
  };

  test('no mapa, o marco dela diz que hoje vale o dobro, e só o dela', () => {
    const page = openMap(),
      index = IDS.indexOf(luckyOn(page));
    assert.ok(index >= 0);
    const told = page
      .buttons()
      .filter(({ textContent }) => /dobro/.test(textContent))
      .map(({ dataset }) => dataset.id);
    assert.deepEqual(told, [`level-${index}`]);
  });

  test('perto da faixa do cabeçalho, a plaquinha aparece ou não aparece: nunca pisca', () => {
    const looks = run(`Array.from({ length: 90 }, (_, band) => {
      const seen = new Set();
      for (let clock = 0; clock < 2.2; clock += 0.05) {
        let isDrawn = false;
        const frame = new Proxy({ width: 400, height: 300 }, { get: (target, key) => target[key] ?? (() => { isDrawn = true; }) });
        drawLuckyMark(frame, 200, 100, { clock, band, edge: 3 });
        seen.add(isDrawn);
      }
      return [...seen];
    })`);
    assert.ok(
      looks.every((seen) => seen.length === 1),
      `pisca com a faixa em ${looks.findIndex((seen) => seen.length > 1)}`,
    );
    assert.ok(looks[0][0] && !looks.at(-1)[0]);
  });

  test('com o mapa aberto na virada do dia, a plaquinha passa para a fase do dia novo', () => {
    const page = openMap(),
      before = page.run('game.today');
    page.run('{ const now = Date.now; Date.now = () => now() + 24 * 3600 * 1000; }');
    page.pass(0.2);
    assert.equal(page.run('game.today'), page.run('dayOf(Date.now())'));
    assert.notEqual(page.run('game.today'), before);
  });

  test('quem começa a fuga antes da meia-noite e a pausa depois recebe o que o mapa prometeu', () => {
    const page = openMap(),
      before = page.run('game.today');
    page.run(`beginRun(${IDS.indexOf(luckyOn(page))})`);
    page.pass(1.5);
    page.run('{ const now = Date.now; Date.now = () => now() + 24 * 3600 * 1000; }');
    page.tap('KeyP', 'p');
    page.pass(0.2);
    page.tap('KeyP', 'p');
    page.pass(0.2);
    assert.equal(page.run('game.today'), before);
    page.run('completeLevel()');
    page.pass(0.5);
    assert.equal(page.run('game.profile.luckyDay'), before);
  });

  test('o que se ganhou fica salvo, e quem abre o jogo de novo no mesmo dia não ganha outra vez', () => {
    const page = openMap(),
      index = IDS.indexOf(luckyOn(page));
    page.run(`beginRun(${index})`);
    page.pass(1.5);
    page.run('completeLevel()');
    page.pass(1);
    const again = launch('desktop', { saved: page.saved });
    again.tap('Enter');
    again.pass(0.4);
    assert.equal(again.run('game.today'), page.run('game.today'));
    assert.equal(luckyOn(again), null);
  });

  test('texto estragado no lugar do dia é como não ter ganhado ainda', () => {
    const page = launch('desktop', {
      saved: new Map([['tatu-no-corre:progresso', JSON.stringify({ luckyDay: 'ontem' })]]),
    });
    assert.equal(page.run('game.profile.luckyDay'), 0);
  });
});
