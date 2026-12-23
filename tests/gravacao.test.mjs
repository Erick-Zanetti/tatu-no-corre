// A fita: os comandos de uma fuga, guardados em texto curto, refazem a partida inteira, passo a passo. É a base do ranking conferido.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { boot, SCREENS, seeded } from '../tools/cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  robot = readFileSync(`${root}tools/robo-dentro.js`, 'utf8'),
  only = process.env.FASE?.split(',');
const routes = readdirSync(`${root}tests/rotas`)
  .filter((name) => name.endsWith('.json'))
  .map((name) => ({ name: name.slice(0, -5), ...JSON.parse(readFileSync(`${root}tests/rotas/${name}`, 'utf8')) }));
const plain = (value) => JSON.parse(JSON.stringify(value));
const NAMES =
  'TAPE, LEVELS, MODES, SKILLS, EMPTY_PROFILE, blankTape, noteInput, packTape, unpackTape, replayTape, tapeShelf';
const load = (screen = 'desktop', storage = new Map()) => {
  const { run, context } = boot(SCREENS[screen], { storage });
  run(`globalThis.__now = () => 0; ${robot}`);
  return { ...run(`({ ${NAMES} })`), run, context, storage };
};
const g = load(),
  other = load('retrato'),
  still = { move: 0, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false };
// Joga uma rota do robô pelo jogo de verdade, com semente nova e habilidades, e devolve o fim e a fita
const play = ({ id, mode = 1, route }, { skills = {}, seed = 'undefined', from = g } = {}) => {
  from.context.__play = { id, mode, route, skills };
  return from.run(`(() => { const { id, mode, route, skills } = __play;
  game = startRun({ ...createGame(view, { ...EMPTY_PROFILE, skills, mode: MODES[mode].id }) }, view, stageIndex(id), ${seed});
  for (const input of ROBO.inputs(route)) { const { game: next, events } = stepGame(game, input, view, CONFIG.time.step); game = next; events.forEach(react); if (game.state !== STATE.PLAYING) break; }
  const { world } = game; return { state: game.state, score: world.score, time: Math.ceil(world.clock * 10), eggs: [...world.eggs], tumbles: world.tally.tumbles ?? 0, x: world.hero.x, y: world.hero.y, text: packTape(game.tape, world) }; })()`);
};
const ids = [...new Set(routes.map(({ id }) => id))].filter((id) => !only || only.includes(id));

describe('a fita', () => {
  for (const id of ids)
    test(`${id}: refaz a mesma partida em outra tela, até o último número`, () => {
      for (const route of routes.filter((one) => one.id === id && /-(saida|ovo\d)$/.test(one.name))) {
        const { text, state, ...end } = play(route),
          again = plain(other.run(`replayTape(${JSON.stringify(text)}, view)`));
        assert.equal(again.escaped, state === 'ESCAPED', route.name);
        for (const key of ['score', 'time', 'eggs', 'tumbles', 'x', 'y'])
          assert.deepEqual(again[key], plain(end[key]), `${route.name}: ${key}`);
        assert.equal(again.level, id);
        assert.equal(again.mode, g.MODES[route.mode ?? 1].id);
        assert.ok(text.length < 4096, `${route.name}: ${text.length} letras`);
      }
    });
  test('o mundo só sorteia na criação, e a semente decide o sorteio', () => {
    for (const id of ids) {
      const route = routes.find(({ name }) => name === `${id}-saida`);
      g.context.__seen = null;
      const ends = [5, 5, 6].map((seed) => {
        const from = g;
        from.context.__play = route;
        return from.run(`(() => { const loose = Math.random; let world = freshWorld(EMPTY_PROFILE, stageIndex(__play.id), view, ${seed}); const born = JSON.stringify(world.items.map(({ age, alert }) => [age, alert]));
        Math.random = () => { throw new Error('acaso solto no meio da fuga'); }; try { for (const input of ROBO.inputs(__play.route)) { const next = stepWorld(world, input, view, CONFIG.time.step); world = next.world; if (next.events.some(({ type }) => type === 'escaped' || type === 'caught')) break; } } finally { Math.random = loose; } return born; })()`);
      });
      assert.equal(ends[0], ends[1], id);
      if (/\d\.\d/.test(ends[0])) assert.notEqual(ends[0], ends[2], `${id}: outra semente, outro sorteio`);
    }
  });
  test('guarda as habilidades e o modo, que mudam a partida', () => {
    const route = routes.find(({ name }) => name === 'campo-saida'),
      skills = { pace: 2, burst: 1, leap: 3 },
      { text, ...end } = play({ ...route, mode: 0 }, { skills }),
      again = plain(g.replayTape(text, g.run('view')));
    assert.deepEqual(
      { pace: again.skills.pace, burst: again.skills.burst, leap: again.skills.leap, shell: again.skills.shell },
      { ...skills, shell: 0 },
    );
    assert.equal(again.mode, 'brisa');
    assert.equal(again.x, end.x);
    assert.equal(again.score, end.score);
  });
  test('pausa e respiro não entram na fita', () => {
    const steps =
      g.run(`(() => { game = startRun(createGame(view, EMPTY_PROFILE), view, 0); const go = (n, input = STILL) => { for (let i = 0; i < n; i++) game = stepGame(game, { ...STILL, ...input }, view, CONFIG.time.step).game; };
      go(30, { move: 1 }); game = { ...game, resume: 0.5 }; go(40, { move: 1 }); go(200, { move: 1 }); const tape = unpackTape(packTape(game.tape, game.world)); return [tape.runs.reduce((sum, { steps }) => sum + steps, 0), game.world.time / CONFIG.time.step]; })()`);
    assert.equal(steps[0], Math.round(steps[1]));
  });
  test('fita estragada é recusada, sem erro', () => {
    const { text } = play(routes.find(({ name }) => name === 'campo-saida')),
      parts = text.split('.');
    const broken = [
      null,
      undefined,
      7,
      '',
      'x',
      text.slice(0, 12),
      `9${text.slice(1)}`,
      text.replace('campo', 'lua'),
      text.replace(/ventania|brisa|redemoinho/, 'furacao'),
      [...parts.slice(0, 3), '99999', ...parts.slice(4)].join('.'),
      `${text}é`,
      [...parts.slice(0, -1), ''].join('.'),
      [...parts.slice(0, -1), `${'_'.repeat(40)}A`].join('.'),
    ];
    for (const one of broken) assert.equal(g.replayTape(one, g.run('view')), null, String(one).slice(0, 40));
  });
  test('comandos ao acaso também se repetem', () => {
    const random = seeded(31),
      flip = (odds) => random() < odds;
    let input = still;
    const inputs = Array.from({ length: 4800 }, () => {
      const jumpHeld = flip(0.03) ? !input.jumpHeld : input.jumpHeld,
        rollHeld = flip(0.02) ? !input.rollHeld : input.rollHeld;
      input = {
        move: flip(0.02) ? Math.floor(random() * 3) - 1 : input.move,
        jumpHeld,
        rollHeld,
        jumpPressed: flip(0.01) || (jumpHeld && !input.jumpHeld),
        rollPressed: flip(0.01) || (rollHeld && !input.rollHeld),
      };
      return input;
    });
    g.context.__inputs = inputs;
    const [text, x, y] = g.run(
      `(() => { game = startRun(createGame(view, EMPTY_PROFILE), view, 2); for (const input of __inputs) { const { game: next, events } = stepGame(game, input, view, CONFIG.time.step); game = next; if (events.some(({ type }) => type === 'caught' || type === 'escaped')) break; } return [packTape(game.tape, game.world), game.world.hero.x, game.world.hero.y]; })()`,
    );
    const again = other.run(`replayTape(${JSON.stringify(text)}, view)`);
    assert.equal(again.x, x);
    assert.equal(again.y, y);
    assert.equal(again.escaped, false);
  });
});

describe('a gaveta das fitas', () => {
  test('a melhor em pontos e a mais rápida de cada fase e modo ficam guardadas', () => {
    const storage = new Map(),
      shelf = load('desktop', storage),
      route = routes.find(({ name }) => name === 'campo-saida');
    const { text, score } = play(route, { from: shelf });
    const kept = plain(shelf.tapeShelf.read('campo', 'ventania'));
    assert.equal(kept.points, text);
    assert.equal(kept.time, text);
    assert.equal(shelf.tapeShelf.read('campo', 'brisa').points, null);
    const again = load('desktop', storage);
    assert.equal(again.tapeShelf.read('campo', 'ventania').points, text, 'continua lá quando o jogo abre de novo');
    assert.equal(again.replayTape(text, again.run('view')).score, score);
  });
  test('uma chegada pior não apaga a melhor', () => {
    const shelf = load(),
      route = routes.find(({ name }) => name === 'campo-saida'),
      first = play(route, { from: shelf }).text;
    shelf.run(
      `game = { ...startRun(game, view, 0), tape: { ...game.tape } }; game = { ...game, world: { ...game.world, clock: 200, started: true } }; completeLevel();`,
    );
    assert.equal(shelf.tapeShelf.read('campo', 'ventania').time, first);
    assert.equal(shelf.tapeShelf.read('campo', 'ventania').points, first);
  });
});
