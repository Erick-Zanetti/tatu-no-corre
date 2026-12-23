// A placa das opções: abre na tela inicial e na pausa, muda na hora, guarda e fecha sem mexer no resto.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const load = (screen = 'desktop') => {
  const app = boot(SCREENS[screen]);
  if (SCREENS[screen][3]) app.run('applyView({ touch: true })');
  return app;
};
const ids = (app) => [
  ...app.run('currentScreen({ view, game, clock: 0, muted: false, held: {} }).buttons.map(({ id }) => id)'),
];
const labels = (app) =>
  Object.fromEntries(
    app.run(
      'currentScreen({ view, game, clock: 0, muted: false, held: {} }).buttons.map(({ id, label }) => [id, label])',
    ),
  );
const send = (app, action) => app.run(`dispatch(${JSON.stringify(action)})`);

describe('abrir e fechar', () => {
  test('a engrenagem aparece na tela inicial e na pausa, e só nelas', () => {
    const app = load();
    assert.ok(ids(app).includes('options'));
    app.run('beginRun(0)');
    assert.ok(!ids(app).includes('options'), 'na fuga não');
    app.run('setPaused(true)');
    assert.ok(ids(app).includes('options'), 'na pausa');
    app.run('setPaused(false); game = finishRun(game); game = { ...game, stateTime: 5 }');
    assert.ok(!ids(app).includes('options'));
    send(app, { type: 'open', screen: 'skills' });
    assert.ok(!ids(app).includes('options'));
  });
  test('aberta na tela inicial, fecha com o botão, com Esc e com Enter, e continua na tela inicial', () => {
    for (const close of ["dispatch({ type: 'tuning', open: false })", 'commandBack()', 'confirm()']) {
      const app = load();
      send(app, { type: 'tuning', open: true });
      assert.ok(ids(app).includes('tune-shake'));
      assert.ok(!ids(app).includes('play'), 'os botões de trás somem');
      app.run(close);
      assert.equal(app.run('game.tuning'), false, close);
      assert.equal(app.run('game.screen'), 'title', close);
      assert.equal(app.run('game.state'), app.run('STATE.MENU'), close);
    }
  });
  test('aberta na pausa, fechar volta para a pausa; retomar e recomeçar a fecham', () => {
    const app = load();
    app.run('beginRun(0); setPaused(true)');
    send(app, { type: 'tuning', open: true });
    app.run('confirm()');
    assert.equal(app.run('game.paused'), true);
    assert.equal(app.run('game.tuning'), false);
    send(app, { type: 'tuning', open: true });
    app.run('setPaused(false)');
    assert.equal(app.run('game.tuning'), false);
    app.run('setPaused(true)');
    send(app, { type: 'tuning', open: true });
    app.run('commandRestart()');
    assert.equal(app.run('game.tuning'), false);
  });
  test('tocar no cenário com a placa aberta não começa o jogo', () => {
    const app = load('retrato');
    send(app, { type: 'tuning', open: true });
    app.run(
      "onPointerDown({ button: 0, pointerId: 1, isPrimary: true, pointerType: 'touch', target: { closest: () => null } })",
    );
    assert.equal(app.run('game.screen'), 'title');
  });
});

test('atrás das opções e das línguas a cena fica na penumbra, na tela inicial e na pausa, e volta à luz ao fechar', () => {
  const app = load();
  app.run('syncScenery(); while (paintNextPicture(game.world.level.biome));');
  // brilho médio de uma faixa na beirada esquerda, onde a placa não chega
  const light = () =>
    app.run(
      `{ drawFrame({ display, view, scenery, game, clock: 1, screen: currentScreen({ view, game, clock: 1, muted: false, held: {} }) }); let sum = 0, count = 0; for (let y = 110; y < 200; y++) for (let x = 2; x < 12; x++, count++) { const at = (y * view.width + x) * 4, { data } = display.image; sum += data[at] + data[at + 1] + data[at + 2]; } sum / count / 3; }`,
    );
  const day = light();
  for (const sign of ['options', 'tongues']) {
    app.run(`game = { ...game, tuning: '${sign}' }`);
    assert.ok(light() < day * 0.85, `${sign}: ${light().toFixed(0)} contra ${day.toFixed(0)}`);
  }
  app.run('game = { ...game, tuning: false }');
  assert.equal(light(), day);
  app.run('beginRun(0); game = { ...game, stateTime: 5 }');
  const run = light();
  app.run('setPaused(true)');
  const paused = light();
  assert.ok(paused < run * 0.85);
  app.run("game = { ...game, tuning: 'options' }");
  assert.ok(Math.abs(light() - paused) < 1, 'a placa por cima da pausa não escurece de novo');
});

describe('mudar', () => {
  test('o volume anda com − e +, vale na hora e fica guardado', () => {
    const app = load();
    app.run('globalThis.mixes = []; sound.setMix = (mix) => mixes.push(mix);');
    send(app, { type: 'tuning', open: true });
    const action = app.run(
      "currentScreen({ view, game, clock: 0, muted: false, held: {} }).buttons.find(({ id }) => id === 'music-less').action",
    );
    send(app, action);
    send(app, action);
    assert.equal(app.run('game.options.music'), app.run('USUAL_OPTIONS.music') - 2);
    assert.equal(app.run('mixes.length'), 2);
    assert.ok(app.run('mixes[1].music') < app.run('mixes[0].music'));
    assert.equal(JSON.parse(app.storage.get('tatu-no-corre:opcoes')).music, app.run('USUAL_OPTIONS.music') - 2);
    assert.match(labels(app)['music-less'], /música.*5 de 10/i);
  });
  test('no zero e no máximo, o botão que não anda fica apagado', () => {
    const app = load();
    send(app, { type: 'tuning', open: true });
    const off = (id) =>
      app.run(
        `Boolean(currentScreen({ view, game, clock: 0, muted: false, held: {} }).buttons.find((button) => button.id === '${id}').disabled)`,
      );
    for (let i = 0; i < 12; i++) send(app, { type: 'tune', id: 'effects', step: -1 });
    assert.equal(app.run('game.options.effects'), 0);
    assert.equal(off('effects-less'), true);
    assert.equal(off('effects-more'), false);
    for (let i = 0; i < 12; i++) send(app, { type: 'tune', id: 'effects', step: 1 });
    assert.equal(off('effects-more'), true);
    assert.equal(off('effects-less'), false);
  });
  test('as outras dão a volta nos valores, e o nome do botão diz qual vale', () => {
    const app = load();
    send(app, { type: 'tuning', open: true });
    const seen = [];
    for (let i = 0; i < 4; i++) {
      seen.push(app.run('game.options.shake'));
      send(
        app,
        app.run(
          "currentScreen({ view, game, clock: 0, muted: false, held: {} }).buttons.find(({ id }) => id === 'tune-shake').action",
        ),
      );
    }
    assert.deepEqual(seen, [2, 0, 1, 2]);
    assert.match(labels(app)['tune-shake'], /tremor.*sem/i);
    assert.match(labels(app)['tune-tips'], /dicas.*sim/i);
  });
  test('sair para uma fuga ou para outra tela não perde o que foi escolhido', () => {
    const app = load();
    send(app, { type: 'tune', id: 'tips', step: -1 });
    app.run('beginRun(0)');
    assert.equal(app.run('game.options.tips'), 0);
    app.run('setPaused(true)');
    send(app, { type: 'open', screen: 'map' });
    assert.equal(app.run('game.options.tips'), 0);
    assert.equal(app.run('game.tuning'), false);
  });
});

test('com a placa aberta na pausa a música toca, para se ouvir o que está sendo ajustado', () => {
  const app = load();
  app.run('beginRun(0); setPaused(true)');
  assert.equal(app.run('hearGame(game).mood'), 'still');
  send(app, { type: 'tuning', open: true });
  assert.equal(app.run('hearGame(game).mood'), 'menu');
});
