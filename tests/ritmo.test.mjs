// O laço do jogo em telas de várias taxas de atualização: a fuga tem de sair igual, o que se vê tem de andar liso, e nenhum toque se perde.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
// Uma fuga de verdade, quadro a quadro pelo relógio da tela. "keys(t)" diz o que está apertado; os toques chegam no quadro em que acontecem
const playAt = (hz, seconds, keys, { jitter = () => 0, watch = () => {} } = {}) => {
  const { run, context } = boot(SCREENS.sepe),
    source = { left: 'a', right: 'b', jump: 'c', roll: 'd' };
  let before = {};
  run('game = startRun(game, view, 0); game = { ...game, world: { ...game.world, items: [] } };'); // sem obstáculos: só o terreno e o fogo
  for (let i = 1; i <= seconds * hz; i++) {
    const t = i / hz,
      now = keys(t);
    for (const name of Object.keys(source)) {
      if (now[name] && !before[name]) run(`press('${name}', '${source[name]}')`);
      if (!now[name] && before[name]) run(`release('${source[name]}')`);
    }
    before = now;
    context.__now = (t + jitter(i)) * 1000;
    run('previousTime ??= 0; advance((__now - previousTime) / 1000); previousTime = __now;');
    watch(run('({ x: glimpse().world.hero.x, left: glimpse().world.camera.left, y: glimpse().world.hero.y })'), t);
  }
  return run(
    '({ x: game.world.hero.x, y: game.world.hero.y, vx: game.world.hero.vx, fire: game.world.fire.x, time: game.world.time, bonus: game.world.bonus, state: game.state, jumps: game.world.hero.leapFrom })',
  );
};
// rola ladeira abaixo, pula, volta um pouco e segue
const route = (t) => ({
  right: t > 0.1 && !(t > 4 && t < 4.6),
  left: t > 4 && t < 4.6,
  roll: (t > 1 && t < 2.1) || (t > 5 && t < 6),
  jump: (t > 2.5 && t < 2.8) || (t > 6.5 && t < 6.6),
});
const base = playAt(120, 8, route);

for (const hz of [30, 60, 75, 90, 144, 165, 240, 360])
  test(`a ${hz} Hz, a mesma fuga`, () => {
    const run = playAt(hz, 8, route);
    assert.ok(Math.abs(run.time - base.time) < 0.0095, `tempo ${run.time} e ${base.time}`);
    assert.ok(Math.abs(run.fire - base.fire) < 5 + 750 / hz, `fogo ${run.fire} e ${base.fire}`);
    assert.ok(Math.abs(run.x - base.x) < 30, `${Math.round(run.x)} e ${Math.round(base.x)}`);
    assert.equal(run.state, base.state);
  });

test('a 144 e a 240 Hz, cada quadro mostra o tatu e a câmera um pouco adiante, sem parar nem saltar', () => {
  for (const hz of [144, 165, 240]) {
    const seen = [];
    playAt(hz, 3, (t) => ({ right: t > 0.1 }), {
      watch: (now, t) => {
        if (t > 1.6) seen.push(now);
      },
    });
    const moves = seen.slice(1).map(({ x }, i) => x - seen[i].x),
      pans = seen.slice(1).map(({ left }, i) => left - seen[i].left),
      ideal = 250 / hz;
    assert.ok(
      Math.min(...moves) > ideal * 0.6 && Math.max(...moves) < ideal * 1.4,
      `${hz} Hz: de ${Math.min(...moves).toFixed(2)} a ${Math.max(...moves).toFixed(2)}, ideal ${ideal.toFixed(2)}`,
    );
    assert.ok(
      Math.min(...pans) >= 0 && Math.max(...pans) <= Math.ceil(ideal) + 1,
      `${hz} Hz: câmera de ${Math.min(...pans)} a ${Math.max(...pans)}`,
    );
  }
});

test('com o relógio do navegador balançando 1 ms, o que se vê acompanha o relógio', () => {
  const seen = [],
    shake = (i) => (((i * 7) % 3) - 1) * 0.001;
  playAt(60, 3, (t) => ({ right: t > 0.1 }), {
    jitter: shake,
    watch: ({ x }, t) => {
      if (t > 1.6) seen.push([t + shake(Math.round(t * 60)), x]);
    },
  });
  const speeds = seen.slice(1).map(([t, x], i) => (x - seen[i][1]) / (t - seen[i][0]));
  assert.ok(Math.min(...speeds) > 200 && Math.max(...speeds) < 300, `${Math.min(...speeds)} a ${Math.max(...speeds)}`);
});

test('um toque de um quadro só vale em qualquer tela', () => {
  for (const hz of [60, 144, 240, 360]) {
    let top = 0;
    playAt(hz, 1.2, (t) => ({ jump: Math.abs(t - 0.5) < 0.5 / hz }), {
      watch: ({ y }) => {
        top = Math.max(top, y);
      },
    });
    const { run } = boot(SCREENS.sepe);
    run('game = startRun(game, view, 0)');
    assert.ok(top - run('game.world.hero.y') > 20, `${hz} Hz: subiu ${top}`);
  }
});

test('na pausa o tempo não se acumula', () => {
  const { run } = boot(SCREENS.sepe);
  run(
    'game = startRun(game, view, 0); game = { ...game, paused: true }; for (let i = 0; i < 100; i++) advance(0.016);',
  );
  assert.equal(run('owed'), 0);
  assert.equal(run('game.world.time'), 0);
});

test('quem tem pressa de abrir a fase pinta uma peça atrás da outra até gastar o quadro', () => {
  const { run } = boot(SCREENS.sepe);
  run('{ let spent = 0; performance.now = () => (spent += 4); } beginRun(0);');
  const left = () => run('picturesOf(LEVELS[0].biome).filter(([name]) => !pictureOf(LEVELS[0].biome, name)).length'),
    before = left();
  run('tick(16)');
  assert.equal(before - left(), 3);
});
test('a fase nova só se abre com os fundos pintados, e a placa de fase completa já prepara a seguinte', () => {
  const { run } = boot(SCREENS.sepe),
    missing = (level) => run(`picturesOf(${level}.biome).filter(([name]) => !pictureOf(${level}.biome, name)).length`);
  run('{ let spent = 0; performance.now = () => (spent += 1000); }'); // um computador lento: uma peça por quadro
  run(
    'globalThis.__now = 0; globalThis.frames = (count) => { for (let i = 0; i < count; i++) tick(__now += 1000 / 60); }; beginRun(0);',
  );
  assert.ok(missing('LEVELS[0]') > 3);
  run('press("right", "ArrowRight"); frames(2)');
  assert.equal(run('game.stateTime'), 0, 'espera');
  assert.equal(run('game.world.started'), false, 'e o fogo também');
  run('frames(20)');
  assert.equal(missing('LEVELS[0]'), 0);
  assert.ok(run('game.stateTime') > 0.1 && run('game.world.started'), 'agora anda');
  run('release("ArrowRight"); game = finishLevel(game); frames(60)');
  const next = run('game.index + 1 < LEVELS.length') ? 'LEVELS[1]' : 'REFUGE',
    before = missing(next);
  run('frames(150)');
  assert.ok(before > 0 && missing(next) === 0, `faltam ${missing(next)}`);
  assert.equal(run(`prepared.has(${next}.id)`), true);
});
