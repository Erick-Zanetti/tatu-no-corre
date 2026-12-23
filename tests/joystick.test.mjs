// Joystick: um controle de mentira no lugar do navegador, lido uma vez por quadro como o de verdade.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
import { play, saved } from '../tools/passeio.mjs';
const load = () => {
  const app = boot(SCREENS.janela),
    pad = {
      connected: true,
      mapping: 'standard',
      axes: [0, 0, 0, 0],
      buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
      shakes: [],
      vibrationActuator: {
        playEffect(kind, how) {
          pad.shakes.push({ kind, ...how });
          return Promise.resolve();
        },
      },
    };
  const pads = [null, pad];
  let now = 0;
  app.run('window').navigator = { getGamepads: () => pads };
  const hold = (ids, axes = [0, 0]) => {
    pad.buttons = pad.buttons.map((_, i) => ({ pressed: ids.includes(i) }));
    pad.axes = [...axes, 0, 0];
  };
  const frames = (seconds) => {
    for (let t = 0; t < seconds; t += 1 / 60) {
      now += 1000 / 60;
      app.run(`tick(${now})`);
    }
  };
  const tap = (...ids) => {
    hold(ids);
    frames(0.05);
    hold([]);
    frames(0.05);
  };
  return { ...app, pad, pads, hold, frames, tap };
};
const A = 0,
  B = 1,
  X = 2,
  Y = 3,
  START = 9,
  UP = 12,
  DOWN = 13,
  LEFT = 14,
  RIGHT = 15;

describe('joystick', () => {
  test('do título à fuga só com o controle: A abre o mapa e começa a fase', () => {
    const { run, tap, frames } = load();
    frames(0.5);
    tap(A);
    assert.equal(run('game.screen'), 'map');
    frames(0.5);
    tap(A);
    frames(0.3);
    assert.equal(run('game.state'), 'PLAYING');
  });
  test('na fuga, manche e direcional andam para os dois lados, A pula e B enrola', () => {
    const { run, hold, frames, tap } = load();
    run('beginRun(0)');
    frames(1);
    const from = run('game.world.hero.x');
    hold([], [0.9, 0]);
    frames(0.6);
    const there = run('game.world.hero.x');
    assert.ok(there > from + 60, `${from} → ${there}`);
    hold([]);
    frames(0.4);
    hold([LEFT]);
    frames(0.6);
    assert.ok(run('game.world.hero.x') < there);
    hold([]);
    frames(0.5);
    const floor = run('game.world.hero.y');
    hold([A]);
    frames(0.25);
    assert.ok(run('game.world.hero.y') > floor + 40, 'pulou');
    hold([]);
    frames(1.2);
    hold([RIGHT, B]);
    frames(0.4);
    assert.equal(run('game.world.hero.rolling'), true);
    hold([]);
    frames(0.1);
    assert.deepEqual([...run('input.held')], []);
    tap(RIGHT);
  });
  test('manche encostado de leve não anda, e para cima no manche não pula em terra firme', () => {
    const { run, hold, frames } = load();
    run('beginRun(0)');
    frames(1);
    const { x, y } = run('game.world.hero');
    hold([], [0.3, 0]);
    frames(0.4);
    hold([], [0, -1]);
    frames(0.4);
    assert.equal(run('game.world.hero.x'), x);
    assert.equal(run('game.world.hero.y'), y);
  });
  test('START pausa e volta, Y recomeça, e o botão que já vinha apertado não vale duas vezes', () => {
    const { run, tap, frames, hold } = load();
    run('beginRun(0)');
    frames(1);
    hold([START]);
    frames(0.5);
    assert.equal(run('game.paused'), true);
    hold([]);
    frames(0.1);
    tap(START);
    assert.equal(run('game.paused'), false);
    frames(0.8);
    hold([RIGHT]);
    frames(0.5);
    hold([]);
    assert.ok(run('game.world.started'));
    tap(Y);
    assert.equal(run('game.world.started'), false);
  });
  test('nos menus, B volta e as setas andam de fase em fase no mapa', () => {
    const { run, tap, frames } = load();
    frames(0.3);
    tap(A);
    run(
      'game = { ...game, profile: { ...game.profile, levels: Object.fromEntries(LEVELS.map(({ id }) => [id, { ...levelRecord(EMPTY_PROFILE, id), cleared: 1 }])) } }',
    );
    frames(0.3);
    const at = run('game.ui.level');
    tap(RIGHT);
    frames(0.1);
    assert.equal(run('game.ui.level'), Math.min(at + 1, run('LEVELS.length')));
    tap(LEFT);
    assert.equal(run('game.ui.level'), at);
    tap(B);
    assert.equal(run('game.screen'), 'title');
  });
  test('tirar o controle no meio da corrida solta tudo e pausa', () => {
    const { run, hold, frames, pads } = load();
    run('beginRun(0)');
    frames(1);
    hold([RIGHT]);
    frames(0.3);
    pads[1] = null;
    frames(0.1);
    assert.deepEqual([...run('input.held')], []);
    assert.equal(run('game.paused'), true);
  });
  test('o controle treme no tombo só para quem está jogando com ele', () => {
    const { run, tap, frames, pad } = load();
    run('beginRun(0)');
    frames(1);
    run("react({ type: 'stumble', x: 0, y: 0 })");
    assert.equal(pad.shakes.length, 0);
    tap(A);
    frames(0.5);
    run("react({ type: 'stumble', x: 0, y: 0 })");
    assert.equal(pad.shakes.length, 1);
    assert.equal(pad.shakes[0].kind, 'dual-rumble');
  });
  test('e treme na força escolhida nos ajustes: fraco treme menos, e desligado não treme', () => {
    const { run, tap, frames, pad } = load();
    tap(A);
    frames(0.5);
    const force = (level) => {
      pad.shakes.length = 0;
      run(`game = { ...game, options: { ...game.options, shake: ${level} } }; react({ type: 'stumble' })`);
      return pad.shakes[0]?.strongMagnitude ?? 0;
    };
    const [off, soft, full] = [0, 1, 2].map(force);
    assert.equal(off, 0);
    assert.ok(soft > 0 && soft < full, `${soft} e ${full}`);
  });
  test('os desenhos dos comandos acompanham o que está na mão, com a letra de cada marca de controle', () => {
    const { run, tap, frames, pad } = load(),
      shown = () =>
        JSON.parse(
          run(
            "JSON.stringify(['↑', '↓', '←', 'P', 'M'].map((key) => keyArt(view, key).map((art) => Object.keys(SPRITES).find((name) => SPRITES[name] === art)).join('')))",
          ),
        );
    frames(0.3);
    assert.deepEqual(shown(), ['keyUp', 'keyDown', 'keyLeft', 'keyP', 'keyM']);
    tap(LEFT);
    assert.deepEqual(shown(), ['padA', 'padB', 'padLeft', 'padMenu', '']);
    pad.id = 'DualSense Wireless Controller (STANDARD GAMEPAD Vendor: 054c Product: 0ce6)';
    tap(LEFT);
    assert.deepEqual(shown(), ['padCross', 'padRing', 'padLeft', 'padMenu', '']);
    pad.id = '057e-2009-Pro Controller';
    tap(LEFT);
    assert.deepEqual(shown().slice(0, 2), ['padLowB', 'padRightA']);
    run("onKeyDown({ code: 'ArrowLeft', key: 'ArrowLeft', target: {}, preventDefault: () => {} })");
    assert.equal(shown()[0], 'keyUp', 'uma tecla traz as teclas de volta');
  });
  test('no celular, o controle tira os botões da tela, e o dedo os traz de volta', () => {
    const { run, tap, frames, pads } = load();
    run('applyView({ touch: true }); beginRun(0)');
    frames(1);
    const pads2 = () => run('touchPads(view, {}).length');
    assert.ok(pads2() > 0);
    tap(RIGHT);
    assert.equal(pads2(), 0);
    run("onPointerDown({ pointerType: 'touch', button: 0, pointerId: 1, isPrimary: true, target: {} })");
    assert.ok(pads2() > 0);
    assert.equal(run('view.pad'), null);
    tap(RIGHT);
    assert.equal(pads2(), 0);
    pads[1] = null;
    frames(0.1);
    assert.equal(run('view.pad'), null);
  });
  test('a tela inicial convida com o botão do controle, sem falar em teclas', () => {
    const { run, tap, frames } = load();
    frames(0.3);
    const lines = () => [...run('invitationFor(view, game.profile)')];
    assert.match(lines()[0], /ESPAÇO/);
    tap(LEFT);
    assert.equal(lines()[0], 'COMEÇAR');
    assert.ok(!run('planKeyHints(view).some(({ hints }) => hints.some(({ pictures }) => pictures.length === 0))'));
    run('window.innerWidth = 330; window.innerHeight = 700; applyView()');
    const rows = run(
        'planKeyHints(view).flatMap(({ hints }) => hints.map(({ area }) => [area.x, area.x + area.width]))',
      ),
      wide = run('view.width');
    assert.ok(
      [...rows].every(([from, to]) => from >= 0 && to <= wide),
      `em janela estreita nada sai da tela: ${JSON.stringify([...rows])} em ${wide}`,
    );
  });
  test('A aperta o botão como o teclado: na volta, o foco está em quem abriu a placa, e botão apagado soa a recusa', () => {
    const pad = {
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, () => ({ pressed: false })),
      },
      page = play('janela', { profile: saved(4), pads: [pad] });
    const tapPad = (id) => {
      for (const pressed of [true, false]) {
        pad.buttons = pad.buttons.map((_, i) => ({ pressed: pressed && i === id }));
        page.pass(0.05);
      }
    };
    page.run("dispatch({ type: 'tuning', open: true })");
    page.pass(0.1);
    tapPad(DOWN);
    page.focus('tongue');
    tapPad(A);
    assert.equal(page.run('game.tuning'), 'tongues');
    tapPad(B);
    page.pass(0.1);
    assert.equal(page.focused(), 'tongue');
    page.focus('tongue');
    tapPad(A);
    page.focus('tongues-next');
    for (let i = 0; i < 9 && !page.run("idle.has('tongues-next')"); i++) tapPad(A);
    assert.ok(page.run("idle.has('tongues-next')"), 'chegou à última página');
    page.sounds();
    tapPad(A);
    assert.deepEqual(
      page.sounds().filter((name) => name === 'click' || name === 'denied'),
      ['denied'],
    );
  });
  test('sem suporte no navegador, o jogo segue igual', () => {
    const app = boot(SCREENS.janela);
    app.run('beginRun(0); tick(16); tick(33);');
    assert.equal(app.run('game.state'), 'PLAYING');
  });
});
