// O chão e o fundo de uma fase aberta do zero, com as pinturas sendo feitas uma por quadro, como no navegador.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';

describe('fase aberta antes de as pinturas ficarem prontas', () => {
  const { run } = boot(SCREENS.desktop),
    ids = JSON.parse(run('JSON.stringify(LEVELS.map(({ id }) => id))'));
  let now = 0;
  ids.forEach((id, index) =>
    test(id, () => {
      run(`beginRun(${index})`);
      let waited = 0;
      do {
        now += 1000 / 60;
        run(`tick(${now})`);
        waited++;
        assert.ok(waited < 60, 'as pinturas acabam');
      } while (run('game.stateTime') === 0);
      run(`tick(${(now += 1000 / 60)})`); // o quadro em que a fase começa a se abrir já tem todo o chão
      const count = run(
        'globalThis.__kept = [...tiles].map(([key, { raster }]) => [key, raster.pixels.slice()]), __kept.length',
      );
      assert.ok(count > 4, `${count} pedaços de chão`);
      run('tiles.clear(); plugPictures.clear();');
      run(
        '__redo = (key) => { const line = Math.round(key / 4096), column = key - line * 4096; const lens = createLens(view, game.world); return tileAt(createStage(view, game), column, line).raster.pixels; }',
      );
      const wrong = [
        ...run(
          '__kept.filter(([key, pixels]) => { const again = __redo(key); return pixels.some((color, i) => color !== again[i]); }).map(([key]) => key)',
        ),
      ];
      assert.deepEqual(wrong, [], 'pedaço de chão guardado com a pintura errada');
    }),
  );
});

describe('o fogo entra na tela aos poucos, de perto e de longe', () => {
  const MOST = 2000; // pontos da tela que podem mudar de cor quando a beirada dele anda 4 px
  const { run } = boot(SCREENS.desktop),
    ids = JSON.parse(
      run("JSON.stringify(EGG_STAGES.filter(({ id, biome }) => id === 'campo' || biome.chase || biome.farChase).map(({ id }) => id))"),
    );
  for (const id of ids)
    test(id, () => {
      const steps = JSON.parse(
        run(`(() => {
        game = startRun(createGame(view, EMPTY_PROFILE), view, stageIndex('${id}')); syncScenery(); while (paintNextPicture(game.world.level.biome));
        const { world } = game, { start, exit } = world.level, x = Math.round((start.x + exit.x) / 2), hero = { ...createHero(), x, y: floorAt(world.ground, x, Infinity) };
        game = { ...game, time: 40, world: { ...world, started: true, hero, camera: createCamera(hero, view, world.map) } };
        const { frame } = display, paint = (edge) => {
          game = { ...game, world: { ...game.world, fire: { x: game.world.camera.left + edge } } };
          drawWorld(frame, { view, scenery, game, clock: 0 });
          return frame.pixels.slice();
        };
        const bare = paint(-5000), list = [];
        for (let edge = -300; edge <= -20; edge += 4) list.push([edge, paint(edge).reduce((sum, color, i) => sum + (color !== bare[i] ? 1 : 0), 0)]);
        return JSON.stringify(list);
      })()`),
      );
      const [edge, jump] = steps.slice(1).map(([at, count], i) => [at, count - steps[i][1]]).reduce((most, one) => (one[1] > most[1] ? one : most));
      assert.ok(jump < MOST, `com a beirada em ${edge}, ${jump} pontos mudam de uma vez`);
    });
});

describe('remendos (paredes rachadas, terra fofa e fachadas)', () => {
  const { run } = boot(SCREENS.desktop),
    ids = JSON.parse(run('JSON.stringify(STAGES.map(({ id }) => id))')),
    wanted = process.env.FASE?.split(',') ?? ['campo', 'serra', 'mina', 'pintura'];
  const openAt = (id) =>
    run(
      `game = startRun(createGame(view, EMPTY_PROFILE), view, ${ids.indexOf(id)}); syncScenery(); while (paintNextPicture(game.world.level.biome)); tiles.clear(); plugPictures.clear(); globalThis.__stage = createStage(view, game); __stage.map.plugs.length`,
    );
  for (const id of wanted)
    test(`${id}: pintados em fatias, saem iguais aos pintados de uma vez`, () => {
      assert.ok(openAt(id) > 0);
      const wrong = JSON.parse(
        run(`JSON.stringify(__stage.map.plugs.filter((plug) => {
      const { seal = 0 } = plug, { raster, shade, top } = plugPicture(__stage, plug), whole = paintGround(__stage, plug.x - seal, top, raster.width, raster.height, __stage.map.plugs), marks = PLUG_MARKS[plug.looks ?? plug.opens];
      for (let i = 0; i < raster.width; i++) for (let row = 0, at = clamp(i - seal, 0, plug.width - 1); row < raster.height; row++) if (row < -Math.round(plug.tops[at]) - top - GROUND_LINE || row >= -Math.round(plug.bases[at]) - top + seal) whole.raster.set(i, row, 0);
      marks?.(whole, createDice(plug.x + 5)); return raster.pixels.some((color, i) => color !== whole.raster.pixels[i] || (color && shade[i] !== whole.shade[i])); }).map(({ id, x }) => id + ' ' + x))`),
      );
      assert.deepEqual(wrong, []);
    });
  test('com a placa da fase anterior na tela, um pedaço por vez; com a fase fechada, um remendo inteiro', () => {
    const paintAll = (isHurried) => {
      openAt('serra');
      return run(`(() => { const level = game.world.level; let times = 0; while (paintNextPiece(level, { isHurried: ${isHurried} })) times++;
      const plugs = mapOf(level).plugs; return { times, plugs: plugs.length, ready: plugs.filter(isPlugReady).length }; })()`);
    };
    const calm = paintAll(false),
      hurried = paintAll(true);
    assert.equal(calm.ready, calm.plugs);
    assert.equal(hurried.ready, hurried.plugs);
    assert.ok(hurried.times <= hurried.plugs + 1, `${hurried.times} quadros para ${hurried.plugs} remendos`);
    assert.ok(calm.times > hurried.times, 'sem pressa, os grandes vão em fatias');
  });
  test('dois com o mesmo nome têm cada um o seu desenho', () => {
    openAt('serra');
    assert.ok(
      run(
        `(() => { const [plug] = __stage.map.plugs, twin = { ...plug, x: plug.x + 7 }; return plugPicture(__stage, plug) !== plugPicture(__stage, twin); })()`,
      ),
    );
  });
});

test('todo líquido das fases tem a cor do seu respingo', () => {
  const { run } = boot(SCREENS.desktop),
    kinds = JSON.parse(
      run('JSON.stringify([...new Set(STAGES.flatMap(({ pools = [] }) => pools.map(({ kind = "water" }) => kind)))])'),
    );
  assert.deepEqual(
    kinds.filter((kind) => !run(`LIQUID_COLORS['${kind}']?.length`)),
    [],
  );
  assert.ok(kinds.length > 3);
});

test('o eucalipto ao longe não muda de lado conforme o que foi pintado antes dele', () => {
  const standing = (before) => {
    const { run } = boot(SCREENS.desktop);
    return run(`{
    beginRun(LEVELS.findIndex(({ id }) => id === 'queimada'));
    const stage = createStage(view, game), { hero, ground } = game.world, blank = () => new Raster(view.width, view.height);
    globalThis.__draw = (toward) => { const frame = blank(); GADGETS.queimadaAoLonge.draw(frame, GADGETS.queimadaAoLonge.create({ x: hero.x, toward }, ground), stage); return frame.pixels; };
    ${before ? `__draw(${before});` : ''} [...__draw(-1)].join() }`);
  };
  assert.equal(standing(1), standing(null));
});
