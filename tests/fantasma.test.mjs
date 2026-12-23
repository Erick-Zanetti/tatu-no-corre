// O fantasma: a fuga mais rápida de cada fase, anotada, guardada em texto curto e mostrada de novo.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const NAMES =
  'GHOST, packTrail, unpackTrail, noteSpot, spotAt, timeTo, ghostShelf, ghostPose, dressedHero, EMPTY_PROFILE, LEVELS, MODES, CONFIG, createGame, startRun, stepGame, finishLevel, view, storage';
const load = (storage = new Map()) => {
  const { run } = boot(SCREENS.desktop, { storage });
  return { ...run(`({ ${NAMES} })`), storage, run };
};
const g = load(),
  { GHOST } = g,
  plain = (value) => JSON.parse(JSON.stringify(value));
// Uma corrida inventada: anda, pula, é arremessada, para e volta
const trailOf = (
  seconds,
  shape = (t) => ({ x: 400 + t * 250 + Math.sin(t) * 60, y: Math.max(0, Math.sin(t * 2.6) * 97) }),
) =>
  Array.from({ length: Math.round(seconds * GHOST.rate) + 1 }, (_, i) => {
    const { x, y } = shape(i / GHOST.rate);
    return { x: Math.round(x), y: Math.round(y), pose: GHOST.poses[i % GHOST.poses.length], facing: i % 7 ? 1 : -1 };
  });
const still = { move: 0, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false };

describe('a gravação', () => {
  test('o texto volta a ser exatamente a mesma trilha', () => {
    for (const trail of [
      trailOf(60),
      trailOf(3, (t) => ({ x: t * 2400, y: -t * 900 })),
      trailOf(2, (t) => ({ x: t > 1 ? 9000 : 100, y: t > 1 ? -4000 : 800 })),
    ])
      assert.deepEqual(plain(g.unpackTrail(g.packTrail(trail))), plain(trail));
  });
  test('um minuto de fuga ocupa menos de 3 KB', () => {
    const size = g.packTrail(trailOf(60)).length;
    assert.ok(size < 3072, `${size} letras`);
  });
  test('gravação estragada é ignorada, sem erro', () => {
    const good = g.packTrail(trailOf(5));
    for (const text of [
      null,
      undefined,
      '',
      'x',
      '???',
      good.slice(0, 9),
      good.slice(3),
      `${good}é`,
      good.replace(/^./, '9'),
      '{"x":1}',
      7,
    ])
      assert.equal(g.unpackTrail(text), null, String(text).slice(0, 20));
  });
  test('cada fase e cada modo tem a sua gaveta, e a fuga longa demais não se guarda', () => {
    const shelf = load(),
      [campo] = shelf.LEVELS,
      trail = trailOf(20);
    shelf.ghostShelf.write(campo.id, 'brisa', trail);
    assert.deepEqual(plain(shelf.ghostShelf.read(campo.id, 'brisa')), plain(trail));
    assert.equal(shelf.ghostShelf.read(campo.id, 'ventania'), null);
    shelf.ghostShelf.write(campo.id, 'ventania', trailOf(GHOST.longest + 5));
    assert.equal(shelf.ghostShelf.read(campo.id, 'ventania'), null);
    const again = load(shelf.storage);
    assert.deepEqual(
      plain(again.ghostShelf.read(campo.id, 'brisa')),
      plain(trail),
      'continua lá quando o jogo abre de novo',
    );
    again.ghostShelf.clear();
    assert.deepEqual(
      plain(again.ghostShelf.read(campo.id, 'brisa')),
      plain(trail),
      'desocupar o navegador não tira o da partida aberta',
    );
    assert.equal(load(shelf.storage).ghostShelf.read(campo.id, 'brisa'), null);
  });
  test('armazenamento cheio ou bloqueado não atrapalha', () => {
    const blocked = load();
    blocked.run(
      "window.localStorage.setItem = () => { throw new Error('cheio'); }; window.localStorage.getItem = () => { throw new Error('bloqueado'); }; console.warn = () => {};",
    );
    blocked.ghostShelf.write('campo', 'brisa', trailOf(5));
    assert.equal(blocked.ghostShelf.read('mata', 'brisa'), null);
  });
});

describe('a volta', () => {
  test('em qualquer instante ele está entre as duas anotações vizinhas', () => {
    const trail = trailOf(8),
      { rate } = GHOST;
    for (const clock of [0, 0.01, 1 / 144, 1.234, 5.5, 7.99]) {
      const i = Math.floor(clock * rate),
        t = clock * rate - i,
        spot = g.spotAt(trail, clock),
        next = trail[i + 1] ?? trail[i];
      assert.ok(Math.abs(spot.x - (trail[i].x + (next.x - trail[i].x) * t)) < 1e-6, `x em ${clock}`);
      assert.ok(Math.abs(spot.y - (trail[i].y + (next.y - trail[i].y) * t)) < 1e-6, `y em ${clock}`);
    }
    assert.equal(g.spotAt(trail, 9), null, 'depois da chegada, ele já entrou no abrigo');
    assert.equal(g.spotAt(trail, -1).x, trail[0].x);
  });
  test('num salto de lugar ele não atravessa a tela deslizando', () => {
    const trail = trailOf(2, (t) => ({ x: t > 1 ? 9000 : 100, y: 0 }));
    for (let clock = 0; clock < 2; clock += 0.011)
      assert.ok([100, 9000].includes(Math.round(g.spotAt(trail, clock).x)), String(clock));
  });
  test('diz em que instante ele passou por um lugar, para os dois lados', () => {
    const right = trailOf(10, (t) => ({ x: 400 + t * 200, y: 0 })),
      left = trailOf(10, (t) => ({ x: 3000 - t * 200, y: 0 }));
    assert.ok(Math.abs(g.timeTo(right, 1400) - 5) < 0.02);
    assert.ok(Math.abs(g.timeTo(left, 2000) - 5) < 0.02);
    assert.equal(g.timeTo(right, 9999), null);
  });
  test('toda pose guardada tem desenho', () => {
    const sprites = g.dressedHero(g.EMPTY_PROFILE.wearing);
    for (const pose of GHOST.poses)
      for (const x of [0, 13, 170, 999]) assert.ok(sprites[g.ghostPose({ x, y: 40, pose }, x / 90)], `${pose} em ${x}`);
  });
});

describe('na fuga', () => {
  const play = (from, seconds, keys = { ...still, move: 1 }) => {
    let game = from;
    for (let i = 0; i < seconds * 120; i++) game = g.stepGame(game, keys, g.view, 1 / 120).game;
    return game;
  };
  const fresh = (own = g) => own.startRun(own.createGame(own.view, own.EMPTY_PROFILE), own.view, 0);
  test('anota na cadência certa, só com o relógio da fase andando', () => {
    const idle = play(fresh(), 1, still);
    assert.equal(idle.ghost.trail.length, 0, 'parado na largada, o relógio não anda');
    const game = play(fresh(), 2),
      wanted = Math.floor(game.world.clock * GHOST.rate) + 1;
    assert.ok(Math.abs(game.ghost.trail.length - wanted) <= 1, `${game.ghost.trail.length} de ${wanted}`);
    const last = game.ghost.trail.at(-1),
      { hero } = game.world;
    assert.ok(Math.abs(last.x - hero.x) < 40 && Math.abs(last.y - hero.y) < 40);
  });
  test('a chegada mais rápida vira o fantasma da próxima vez; a mais lenta, não', () => {
    const own = load(),
      run = (clock) => {
        const game = play(fresh(own), 1),
          arrived = own.finishLevel({ ...game, world: { ...game.world, clock } });
        return arrived.ghost.isFastest;
      };
    assert.equal(run(40), true);
    own.ghostShelf.write(own.LEVELS[0].id, own.EMPTY_PROFILE.mode, trailOf(40));
    assert.equal(run(39), true);
    assert.equal(run(41), false);
    assert.ok(fresh(own).ghost.best.length > 100, 'a fuga seguinte já o traz');
  });
  test('em toda fase, o que se anota do tatu parado o fantasma sabe desenhar e guardar', () => {
    const own = load(),
      stages = JSON.parse(
        own.run('JSON.stringify(EGG_STAGES.map(({ id }) => [id, STAGES.findIndex((stage) => stage.id === id)]))'),
      );
    const drawings = own.dressedHero(own.EMPTY_PROFILE.wearing),
      begin = (index) => own.startRun(own.createGame(own.view, own.EMPTY_PROFILE), own.view, index);
    const wrong = stages
      .map(([id, index]) => {
        const game = begin(index),
          [spot] = own.noteSpot([], { ...game, world: { ...game.world, clock: 1 } });
        return { id, spot };
      })
      .filter(({ spot }) => !drawings[own.ghostPose(spot, 0)] || !own.unpackTrail(own.packTrail([spot, spot])));
    assert.equal(stages.length, 13);
    assert.deepEqual(
      wrong.map(({ id, spot }) => `${id}: ${spot.pose}`),
      [],
    );
  });
  test('ao passar por cada quarto do caminho, compara com o fantasma', () => {
    const own = load(),
      level = own.LEVELS[0],
      reach = level.exit.x - level.start.x;
    own.ghostShelf.write(
      level.id,
      own.EMPTY_PROFILE.mode,
      trailOf(40, (t) => ({ x: level.start.x + (reach * t) / 40, y: 0 })),
    );
    const game = fresh(own),
      gaps = [];
    let now = { ...game, world: { ...game.world, started: true } };
    for (const [part, clock] of [
      [0.24, 9],
      [0.26, 9.4],
      [0.27, 9.5],
      [0.51, 21.4],
      [0.76, 30],
    ]) {
      const x = level.start.x + reach * part;
      now = { ...now, world: { ...now.world, hero: { ...now.world.hero, x }, clock } };
      now = own.stepGame(now, still, own.view, 1 / 120).game;
      if (now.ghost.gap?.age === 0) gaps.push(now.ghost.gap);
    }
    assert.deepEqual(
      gaps.map(({ seconds }) => Math.sign(Math.round(seconds * 10))),
      [-1, 1, 0],
      JSON.stringify(gaps),
    );
  });
});
