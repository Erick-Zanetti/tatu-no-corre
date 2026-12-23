// A viagem inteira num progresso novo, com o laço e os menus de verdade: da primeira fase ao refúgio com as rotas gravadas, e depois outra
// vez atrás de cada ovo. Prova que o jogo se completa por inteiro sem comprar nada.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, SCREENS } from '../tools/cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  storage = new Map(),
  { run, context } = boot(SCREENS.desktop, { storage });
run(`globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')}`);
const ids = run('LEVELS.map(({ id }) => id)'),
  withEggs = run('EGG_STAGES.map(({ id }) => id)'), // as da trilha, e as que têm ovos: as secretas também
  routeOf = (id, target) => JSON.parse(readFileSync(`${root}tests/rotas/${id}-${target}.json`, 'utf8')).route;
run(`globalThis.pass = (seconds, input = {}) => { for (let t = 0; t < seconds; t += CONFIG.time.step) { const { game: next, events } = stepGame(game, { ...STILL, ...input }, view, CONFIG.time.step); game = next; events.forEach(react); } };
globalThis.follow = (route) => { for (const input of ROBO.inputs(route)) { if (game.state !== STATE.PLAYING) break; const { game: next, events } = stepGame(game, input, view, CONFIG.time.step); game = next; events.forEach(react); } return game.state; };`);
const follow = (route) => {
    context.__route = route;
    return run('follow(__route)');
  },
  look = () =>
    run(
      '({ state: game.state, index: game.index, level: game.world.level.id, saved: secretsFound(game.profile), done: [...game.profile.done], pequis: game.profile.pequis, next: nextLevel(game.profile), fire: game.world.fire })',
    );

test('da primeira fase ao refúgio, com um OK entre uma e outra', () => {
  run(`game = { ...createGame(view, EMPTY_PROFILE), screen: 'map' }; confirm();`);
  ids.forEach((id, i) => {
    const before = look();
    assert.equal(before.state, 'PLAYING');
    assert.equal(before.level, id);
    assert.equal(before.next, i);
    if (i + 1 < ids.length) assert.equal(run(`isOpen(game.profile, ${i + 1})`), false, 'a seguinte ainda está fechada');
    assert.equal(follow(routeOf(id, 'saida')), 'ESCAPED', `${id}: não chegou`);
    run('pass(6)');
    assert.equal(look().state, 'ESCAPED', 'espera o OK');
    run('confirm()');
  });
  const end = look();
  assert.equal(end.state, 'PLAYING');
  assert.equal(end.level, run('REFUGE.id'));
  assert.equal(end.fire, null);
  assert.ok(end.done.includes('journey'), end.done.join(' '));
  run('pass(20, { move: 1 })');
  assert.equal(look().state, 'PLAYING', 'no refúgio nada acaba');
});

test('com cada ovo buscado uma vez, os do jogo inteiro ficam salvos e o refúgio enche', () => {
  let count = 0;
  for (const id of withEggs)
    for (const egg of [1, 2, 3]) {
      run(`beginRun(stageIndex('${id}'))`);
      assert.equal(follow(routeOf(id, `ovo${egg}`)), 'ESCAPED', `${id}: ovo ${egg}`);
      assert.ok(look().saved > count, `${id}: o ovo ${egg} não ficou salvo`);
      count = look().saved;
    }
  assert.equal(count, withEggs.length * 3);
  assert.ok(look().done.includes('secrets'), look().done.join(' '));
  assert.equal(run('secretsFound(readProfile())'), count, 'continua salvo no navegador');
  const kept = (from) =>
    run(
      `(({ pequis, levels, totals, bests, owned, done }) => JSON.parse(JSON.stringify({ pequis, levels, totals, bests, owned: [...owned].sort(), done: [...done].sort() })))(${from})`,
    );
  assert.deepEqual(kept('readProfile()'), kept('game.profile'));
  console.log(`viagem inteira: ${look().pequis} pequis, conquistas: ${look().done.join(' ')}`);
});
