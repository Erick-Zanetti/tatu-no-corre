// O laço principal quadro a quadro, numa página com teclas e foco: a fase que espera as pinturas do cenário, a porta que se abre no meio
// de um quadro e o erro de um quadro só.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../tools/pagina.mjs';
const c = launch('desktop', { progress: 5 }),
  FRAME = 1 / 30;
c.run(
  "globalThis.forget = (id) => [...paintings.keys()].filter((key) => key.startsWith(id + '/')).forEach((key) => paintings.delete(key))",
);
// Um computador lento: cada olhada no relógio gasta um quadro, e por quadro só se pinta uma peça
c.run('{ let spent = 0; performance.now = () => (spent += 1000); }');
const missing = () =>
  c.run('picturesOf(game.world.level.biome).filter(([name]) => !pictureOf(game.world.level.biome, name)).length');
// Quadros em que a fuga já anda e o fundo ainda está sendo pintado
const nakedFrames = () => {
  let count = 0;
  for (let i = 0; i < 90; i++) {
    const isLive = c.run('game.stateTime > 0'),
      left = missing();
    if (isLive && !left) break;
    if (isLive) count++;
    c.pass(FRAME);
  }
  assert.equal(missing(), 0);
  assert.ok(c.run('game.stateTime > 0'), 'e a fase começa');
  return count;
};
const settle = () => {
  for (let i = 0; i < 90 && !c.run('game.stateTime > 0'); i++) c.pass(FRAME);
};

describe('a fase só anda com o cenário pintado', () => {
  test('quando se entra pela porta escondida, em qualquer passo do quadro em que ela se abra', () => {
    for (const extra of [0, 1, 2]) {
      c.run("forget('pintura'); beginRun(stageIndex('serra'))");
      settle();
      c.run(`{ const { world } = game, door = world.items.find(({ to }) => to === 'pintura'), hero = { ...world.hero, x: door.x + door.width / 2, y: door.height, vx: 0, grounded: true };
        game = { ...game, opens: false, world: { ...world, started: true, hero, camera: createCamera(hero, view, world.map), fire: { x: -9000 }, items: world.items.map((item) => (item === door ? { ...door, pull: 0.96 } : item)) } }; advance(${extra} / 120); }`);
      for (let i = 0; i < 90 && c.run('game.world.level.id') === 'serra'; i++) c.pass(FRAME);
      assert.equal(c.run('game.world.level.id'), 'pintura');
      assert.equal(nakedFrames(), 0, `aberta ${extra} passos adiante`);
    }
  });
  test('quando se recomeça antes de ela se abrir', () => {
    c.run("dispatch({ type: 'open', screen: 'title' }); forget('mata'); beginRun(stageIndex('mata'))");
    c.pass(FRAME * 3);
    assert.ok(missing() > 0);
    c.tap('KeyR', 'r');
    assert.equal(nakedFrames(), 0);
  });
});

describe('o que se pinta de uma vez não espera a corrida para se pintar', () => {
  const undone = (id) =>
    c.run(
      `(() => { const level = levelAt(stageIndex('${id}')); return [...mapOf(level).plugs.filter((plug) => !isPlugReady(plug)).map((plug) => plug.id), ...(shelters.has(level.biome.id) ? [] : ['abrigo'])]; })()`,
    );
  test('a fase nova só se abre com os remendos e o abrigo do fim prontos', () => {
    c.run(
      "dispatch({ type: 'open', screen: 'title' }); forget('serra'); shelters.clear(); beginRun(stageIndex('serra'))",
    );
    settle();
    assert.deepEqual([...undone('serra')], []);
  });
  test('e, se já se conhece a fase, também', () => {
    c.run("dispatch({ type: 'open', screen: 'title' }); beginRun(stageIndex('meteoro'))");
    settle();
    c.run("beginRun(stageIndex('serra'))");
    settle();
    assert.deepEqual([...undone('serra')], []);
    assert.deepEqual([...undone('meteoro')], []);
  });
  test('os da próxima fase se adiantam enquanto a placa de fase completa está na tela', () => {
    c.run("shelters.clear(); beginRun(stageIndex('canion'))");
    settle();
    c.run('completeLevel()');
    const next = c.run('levelAt(stageAfter(game.profile, game.index)).id');
    c.pass(8);
    assert.equal(c.state().split('/')[0], 'ESCAPED');
    assert.deepEqual([...undone(next)], [], next);
  });
});

test('a porta que se abre no instante em que o fogo chega leva o tatu, e a fase nova não acaba ali', () => {
  c.run("beginRun(stageIndex('serra'))");
  settle();
  const types = c.run(
    `{ const { world } = game; finishStep({ ...world, started: true, fire: { x: world.hero.x } }, [{ type: 'door', to: 'pintura' }]).events.map(({ type }) => type); }`,
  );
  assert.deepEqual([...types], ['door']);
});

test('quem pausa a chegada ao refúgio e sai pelo mapa não leva a tempestade dela para os menus', () => {
  c.run('beginRun(LEVELS.length)');
  settle();
  c.run('game = ARRIVAL.begin(game)');
  c.pass(0.5);
  assert.ok(c.run('Boolean(game.scene)'));
  c.tap('Escape');
  c.click('map');
  assert.equal(c.state(), 'MENU/map');
  assert.equal(c.run('game.scene'), null);
});

test('com o jogo em duas abas, o que se faz numa não apaga o que se fez na outra', () => {
  const saved = new Map([...c.saved]),
    [old, fresh] = [0, 1].map(() => launch('desktop', { saved })),
    key = c.run('CONFIG.storage.profile'),
    done = () => Object.keys(JSON.parse(saved.get(key)).levels);
  const finish = (page, index) => {
    const before = saved.get(key);
    page.run(`beginRun(${index}); completeLevel()`);
    if (saved.get(key) !== before)
      [old, fresh]
        .filter((other) => other !== page)
        .forEach((other) => other.windowed.fire('storage', { key, newValue: saved.get(key) }));
  };
  const [next, after] = ['canion', 'dunas'].map((id) => c.run(`stageIndex('${id}')`));
  finish(fresh, next);
  finish(fresh, after);
  assert.ok(done().includes('dunas'));
  finish(old, 0);
  assert.ok(done().includes('canion') && done().includes('dunas'), done().join(' '));
  old.windowed.fire('storage', { key: 'outra-coisa', newValue: '1' });
  old.windowed.fire('storage', { key, newValue: null });
  assert.ok(
    old.run("levelRecord(game.profile, 'dunas').done") > 0,
    'e apagar o que está salvo não apaga a partida aberta',
  );
});

test('quando o computador dorme no meio da fuga, ela espera em pausa e nenhuma tecla fica presa', () => {
  c.run('beginRun(1)');
  settle();
  c.key('ArrowRight');
  c.pass(0.5);
  const before = c.run('game.world.hero.x');
  assert.ok(before > c.run('game.world.level.start.x'));
  c.sleep(600);
  c.pass(0.5);
  assert.equal(c.state(), 'PLAYING/1/pausa');
  assert.equal(c.run('game.world.hero.x'), before);
  c.tap('Escape');
  c.pass(1.5);
  assert.equal(c.state(), 'PLAYING/1');
  assert.ok(Math.abs(c.run('game.world.hero.x') - before) < 60, 'ao voltar, ele não sai correndo sozinho');
});

describe('erro num quadro só', () => {
  const box = c.document.getElementById('edit-error'),
    fail = () => c.windowed.fire('error', { message: 'teste', lineno: 7 });
  box.hidden = true;
  test('a caixa de erro aparece e, se o jogo segue andando, sai da frente', () => {
    fail();
    assert.equal(box.hidden, false);
    assert.match(box.textContent, /teste/);
    c.pass(4);
    assert.equal(box.hidden, false, 'dá tempo de ler');
    c.pass(6);
    assert.equal(box.hidden, true);
  });
});
