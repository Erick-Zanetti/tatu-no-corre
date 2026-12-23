// As fases secretas: o que as abre, como aparecem no mapa, a porta escondida e para onde se segue depois delas.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const load = (screen = 'desktop', options = {}) => {
  const app = boot(SCREENS[screen], options);
  if (SCREENS[screen][3]) app.run('applyView({ touch: true })');
  return app;
};
const app = load(),
  run = app.run,
  send = (action, on = app) => on.run(`dispatch(${JSON.stringify(action)})`),
  json = (code, on = app) => JSON.parse(on.run(`JSON.stringify(${code})`));
const DOOR = run('SECRETS.find(({ secret }) => secret.door).id'),
  PAID = run('SECRETS.find(({ secret }) => secret.eggs).id'),
  PRICE = run(`levelAt(stageIndex('${PAID}')).secret.eggs`),
  HOST = run(`levelAt(stageIndex('${DOOR}')).secret.beside`);
// "eggs" ovos salvos, da primeira fase em diante; "done" fases completadas; "doors" portas já achadas
const profile = ({ eggs = 0, done = 0, doors = [] } = {}) =>
  `({ ...EMPTY_PROFILE, doors: ${JSON.stringify(doors)}, levels: Object.fromEntries(LEVELS.map(({ id }, i) => [id, { ...NEW_LEVEL, done: i < ${done} ? 1 : 0, eggs: [0, 1, 2].map((k) => i * 3 + k < ${eggs}) }])) })`;
const openMap = (state = {}, on = app) => {
  on.run(`game = createGame(view, ${profile(state)})`);
  send({ type: 'open', screen: 'map' }, on);
};
const screenOf = (on = app) => on.run('currentScreen({ view, game, clock: 0, muted: false, held: {} })'),
  button = (id, on = app) => [...screenOf(on).buttons].find((one) => one.id === id);
const at = (id) => run(`stageIndex('${id}')`);

describe('o que abre uma fase secreta', () => {
  test('a que se paga com ovos abre no número certo deles', () => {
    for (const [eggs, open] of [
      [0, false],
      [PRICE - 1, false],
      [PRICE, true],
    ])
      assert.equal(run(`canEnter(${profile({ eggs, done: 10 })}, ${at(PAID)})`), open, `${eggs} ovos`);
  });
  test('a que tem porta não abre com ovo nenhum, só depois de achada', () => {
    assert.equal(run(`canEnter(${profile({ eggs: 30, done: 10 })}, ${at(DOOR)})`), false);
    assert.equal(run(`canEnter(${profile({ doors: [DOOR] })}, ${at(DOOR)})`), true);
  });
  test('a trilha e o refúgio continuam abrindo como antes', () => {
    const count = run('LEVELS.length');
    assert.deepEqual(
      [0, 1, 2, count].map((i) => run(`canEnter(${profile({ done: 1 })}, ${i})`)),
      [true, true, false, false],
    );
    assert.equal(run(`canEnter(${profile({ done: count })}, ${count})`), true);
    assert.equal(run('levelAt(LEVELS.length).id'), run('REFUGE.id'));
  });
  test('a jornada conta só a trilha: fase secreta completada não vale por uma dela', () => {
    assert.equal(run(`levelsDone({ levels: { '${PAID}': { ...NEW_LEVEL, done: 3 } } })`), 0);
  });
});

describe('fases secretas no mapa', () => {
  const shown = () => json('nooksOn(territoryFor(planMap(view).room), game.profile).map(({ level }) => level.id)');
  test('antes do primeiro ovo não há sinal delas; depois, a dos ovos aparece trancada, e a da porta continua escondida', () => {
    openMap({ done: 2 });
    assert.deepEqual(shown(), []);
    openMap({ done: 2, eggs: 1 });
    assert.ok(shown().includes(PAID));
    assert.ok(!shown().includes(DOOR));
    assert.match(button(`level-${at(PAID)}`).label, /trancada/);
    openMap({ done: 5, doors: [DOOR] });
    assert.ok(shown().includes(DOOR));
  });
  test('as setas passam por ela logo depois da fase vizinha', () => {
    openMap({ done: 5, eggs: 1, doors: [DOOR] });
    const order = json('mapOrder(game.profile)'),
      host = at(HOST);
    assert.equal(order[order.indexOf(host) + 1], at(DOOR));
    assert.equal(order.at(-1), run('LEVELS.length'));
    send({ type: 'lookLevel', level: host });
    run('moveFocus([1, 0])');
    assert.equal(run('game.ui.level'), at(DOOR));
    run('moveFocus([1, 0])');
    assert.equal(run('game.ui.level'), order[order.indexOf(host) + 2]);
    run('moveFocus([-1, 0])');
    run('moveFocus([-1, 0])');
    assert.equal(run('game.ui.level'), host);
  });
  test('trancada, diz quantos ovos faltam; aberta, começa', () => {
    openMap({ done: 2, eggs: 4 });
    send({ type: 'lookLevel', level: at(PAID) });
    assert.ok(button('play').disabled);
    assert.match(run(`keyTo(game.profile, ${at(PAID)})`), new RegExp(`${PRICE}.*4$`));
    openMap({ done: 10, eggs: PRICE });
    send({ type: 'lookLevel', level: at(PAID) });
    assert.ok(!button('play').disabled);
    send({ type: 'play' });
    assert.equal(run('game.world.level.id'), PAID);
    assert.equal(run('game.state'), run('STATE.PLAYING'));
    assert.match(run('stageName(game.index)'), /^FASE SECRETA: /);
    assert.ok(run('game.effects.banner.opens'), 'a abertura mostra o nome');
  });
  test('o tatuzinho sai da trilha pelo atalho, para ao lado do medalhão e volta por ele', () => {
    openMap({ done: 5, doors: [DOOR] });
    send({ type: 'lookLevel', level: 0 });
    run('game = { ...game, time: game.time + 9 }');
    send({ type: 'lookLevel', level: at(DOOR) });
    const host = at(HOST),
      spot = (dt) => json(`walkerAt({ ...game, time: game.time + ${dt} })`);
    assert.deepEqual(spot(0), { place: 0, nook: null, out: 0 });
    const last = spot(9);
    assert.equal(last.place, host);
    assert.equal(last.out, 1);
    let before = -1;
    for (let t = 0; t < 4; t += 0.05) {
      const { place, out } = spot(t),
        way = place + out;
      assert.ok(way >= before - 1e-9, `voltou para trás em ${t}`);
      before = way;
    }
    run('game = { ...game, time: game.time + 9 }');
    send({ type: 'lookLevel', level: 0 });
    assert.equal(spot(0).out, 1);
    assert.ok(spot(0.2).out < 1 && spot(0.2).place === host);
    assert.deepEqual(spot(9), { place: 0, nook: null, out: 0 });
  });
  test('os medalhões não ficam em cima dos marcos nem uns dos outros, em tela nenhuma', () => {
    for (const name of Object.keys(SCREENS)) {
      const one = load(name),
        land = json(
          '(() => { const { stops, nooks } = territoryFor(planMap(view).room); return { stops: stops.map(({ x, y }) => ({ x, y })), nooks: nooks.map(({ x, y, index }) => ({ x, y, index })) }; })()',
          one,
        );
      land.nooks.forEach((nook, i) => {
        land.stops.forEach((stop, k) =>
          assert.ok(
            Math.abs(nook.x - stop.x) > 20 || Math.abs(nook.y - stop.y) > 24,
            `${name}: medalhão ${i} na parada ${k}`,
          ),
        );
        land.nooks
          .slice(i + 1)
          .forEach((other) =>
            assert.ok(Math.hypot(nook.x - other.x, nook.y - other.y) > 26, `${name}: dois medalhões juntos`),
          );
      });
    }
  });
});

describe('a porta escondida', () => {
  const enter = () => {
    run(
      `game = startRun(createGame(view, ${profile({ done: at(HOST) })}), view, ${at(HOST)}); game = { ...game, world: { ...game.world, eggs: [1], pequis: 10 } }; react({ type: 'door', to: '${DOOR}' })`,
    );
  };
  test('leva direto para a fase secreta, que fica aberta para sempre', () => {
    enter();
    assert.equal(run('game.world.level.id'), DOOR);
    assert.equal(run('game.state'), run('STATE.PLAYING'));
    assert.equal(run('game.opens'), true);
    assert.deepEqual(json('game.profile.doors'), [DOOR]);
  });
  test('a fase de onde se saiu conta como completada, com os ovos e os pequis que ele trazia, mas sem tempo nem pontos', () => {
    enter();
    const record = json(`levelRecord(game.profile, '${HOST}')`);
    assert.equal(record.done, 1);
    assert.deepEqual(record.eggs, [false, true, false]);
    assert.equal(record.time, 0);
    assert.equal(record.best, 0);
    assert.deepEqual(record.modes, []);
    assert.ok(run('game.profile.pequis') > 0);
    assert.equal(run(`canEnter(game.profile, ${at(HOST) + 1})`), true);
  });
  test('na fase dela, quem para diante da porta é levado; quem só passa, não', () => {
    const stand = (seconds, vx = 0) =>
      run(`{
      game = startRun(createGame(view, ${profile({ done: at(HOST) })}), view, ${at(HOST)}); const { world } = game, door = world.items.find(({ to }) => to === '${DOOR}'), hero = { ...world.hero, x: door.x + door.width / 2 - ${vx} * 0.2, y: door.height, vx: ${vx}, grounded: true };
      game = { ...game, opens: false, world: { ...world, hero, fire: { ...world.fire, x: -9000 } } };
      for (let i = 0; i < ${seconds} * 120 && game.world.level.id === '${HOST}'; i++) { const { world: next, events } = stepWorld(game.world, { ...STILL, move: ${Math.sign(vx)} }, view, 1 / 120); game = { ...game, world: next }; events.forEach(react); }
      game.world.level.id; }`);
    assert.equal(stand(2), DOOR);
    assert.equal(stand(2, 300), HOST);
  });
  test('o que se achou continua salvo ao abrir o jogo de novo; porta inventada é ignorada', () => {
    enter();
    const again = boot(SCREENS.desktop, { storage: app.storage });
    assert.deepEqual(json('game.profile.doors', again), [DOOR]);
    const saved = JSON.parse(app.storage.get(run('CONFIG.storage.profile'))),
      odd = new Map([[run('CONFIG.storage.profile'), JSON.stringify({ ...saved, doors: ['nada', PAID, DOOR, 7] })]]);
    assert.deepEqual(json('game.profile.doors', boot(SCREENS.desktop, { storage: odd })), [DOOR]);
  });
});

describe('depois de uma fase secreta', () => {
  const finish = (id, state) =>
    run(
      `game = finishLevel(startRun(createGame(view, ${profile(state)}), view, ${at(id)})); game = { ...game, stateTime: 9 }`,
    );
  test('segue-se de onde a trilha parou, ou para o refúgio quando ela acabou', () => {
    finish(PAID, { done: 3, eggs: PRICE });
    send({ type: 'next' });
    assert.equal(run('game.index'), 3);
    finish(PAID, { done: 10, eggs: PRICE });
    assert.match(button('next').label, /refúgio/i);
    send({ type: 'next' });
    assert.equal(run('game.world.level.id'), run('REFUGE.id'));
  });
  test('os ovos dela contam no total, e o total inclui as que ainda não se acharam', () => {
    assert.equal(run('EGGS_IN_ALL'), run('(LEVELS.length + SECRETS.length) * 3'));
    run(
      `game = startRun(createGame(view, ${profile({ done: 3, eggs: PRICE })}), view, ${at(PAID)}); game = finishLevel({ ...game, world: { ...game.world, eggs: [0, 2] } })`,
    );
    assert.equal(run('secretsFound(game.profile)'), PRICE + 2);
    const again = boot(SCREENS.desktop, {
      storage: new Map([[run('CONFIG.storage.profile'), run('JSON.stringify(game.profile)')]]),
    });
    assert.equal(again.run('secretsFound(game.profile)'), PRICE + 2);
  });
  test('completar uma delas dá um prêmio de vestir, e a conquista só mostra o nome depois', () => {
    finish(PAID, { done: 3, eggs: PRICE });
    run('celebrateAchievements({})');
    const hidden = json(
      'ACHIEVEMENTS.filter(({ hidden, count }) => hidden && SECRETS.some(({ id }) => count({ ...EMPTY_PROFILE, levels: { [id]: { ...NEW_LEVEL, done: 1 } } }) > 0)).map(({ id, reward }) => ({ id, reward }))',
    );
    assert.equal(hidden.length, run('SECRETS.length'));
    for (const { reward } of hidden)
      for (const [slot, id] of Object.entries(reward))
        assert.ok(run(`Boolean(findOutfit('${slot}', '${id}'))`), `${slot}:${id} não existe`);
    assert.ok(run(`ACHIEVEMENTS.filter(({ hidden }) => hidden).some(({ id }) => game.profile.done.includes(id))`));
  });
  test('o ovo que abre uma delas é anunciado na placa da chegada', () => {
    run(
      `game = startRun(createGame(view, ${profile({ done: 9, eggs: PRICE - 1 })}), view, 5); game = finishLevel({ ...game, world: { ...game.world, eggs: [0, 1, 2] } })`,
    );
    const names = [2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12].map((t) =>
      run(`headlineOf(newsOf(game), 'NOME', ${t} - 1).name`),
    );
    assert.ok(
      names.some((name) => /LUGAR NOVO/.test(name)),
      names.join(),
    );
  });
});

test('na largada, só se fala de fogo a quem vai fugir do fogo', () => {
  const told = JSON.parse(
    run(
      `JSON.stringify(STAGES.map(({ id, caught }, index) => { beginRun(index); return { id, caught, text: document.getElementById('announcer').textContent }; }))`,
    ),
  );
  const others = told.filter(({ caught }) => caught);
  assert.ok(others.length >= 2);
  assert.deepEqual(
    others.filter(({ text }) => /fogo/i.test(text)).map(({ id }) => id),
    [],
  );
  assert.ok(
    others.every(({ text }) => text.length > 12),
    'diz o nome da fase e a frase dela',
  );
  assert.match(told[0].text, /O fogo só parte quando o tatu andar/);
});
