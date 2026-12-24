// O mundo ao avesso: a mesma fase, vista do outro lado. As regras não mudam; viram o desenho, os comandos e o som.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { open } from '../tools/cam.mjs';
import { play, saved } from '../tools/passeio.mjs';
const RIGHT = 'ArrowRight',
  LEFT = 'ArrowLeft',
  veteran = (extra = {}) => ({ ...saved(10), arrived: true, homed: [], ...extra });
const placeOf = (p, id) =>
    p.run(
      `currentScreen({ view, game, clock: 1, muted: false, held: {} }).buttons.find(({ id }) => id === '${id}')?.area`,
    ),
  middle = ({ x, width }) => x + width / 2;
const toRefuge = (p) => {
  p.click('play');
  p.pass(0.6);
  if (p.run('game.ui.level') !== 10) {
    p.touch('level-10');
    p.pass(3);
  }
  return p;
};

describe('virar o mapa', () => {
  test('só quem já chegou ao refúgio pode, e só no cartão dele', () => {
    const early = toRefuge(play('desktop', { profile: veteran({ arrived: false }) }));
    assert.equal(early.button('flip'), undefined, 'antes da chegada, nada');
    const p = toRefuge(play('desktop', { profile: veteran() }));
    assert.ok(p.button('flip'));
    p.click('level-3');
    p.pass(3);
    assert.equal(p.button('flip'), undefined, 'nas fases, o lugar é do modo');
  });
  test('os marcos trocam de lado, e desvirar devolve tudo', () => {
    const p = toRefuge(play('desktop', { profile: veteran() })),
      width = p.run('view.width'),
      before = [0, 3, 10].map((i) => middle(placeOf(p, `level-${i}`)));
    p.click('flip');
    p.pass(1);
    assert.equal(p.run('game.profile.flipped'), true);
    [0, 3, 10].forEach((i, at) =>
      assert.ok(Math.abs(middle(placeOf(p, `level-${i}`)) + before[at] - width) <= 1, `fase ${i}`),
    );
    p.click('flip');
    p.pass(1);
    assert.equal(p.run('game.profile.flipped'), false);
    [0, 3, 10].forEach((i, at) => assert.equal(middle(placeOf(p, `level-${i}`)), before[at]));
  });
  test('fica guardado de um dia para o outro', () => {
    const p = toRefuge(play('desktop', { profile: veteran() }));
    p.click('flip');
    p.pass(0.2);
    assert.equal(JSON.parse(p.storage.get('tatu-no-corre:progresso')).flipped, true);
    assert.equal(play('desktop', { profile: veteran({ flipped: true }) }).run('game.profile.flipped'), true);
    assert.equal(
      play('desktop', { profile: veteran({ flipped: true, arrived: false }) }).run('game.profile.flipped'),
      false,
      'sem ter chegado ao refúgio, não vale',
    );
    assert.equal(
      play('desktop', { profile: saved(4) }).run('game.profile.flipped'),
      false,
      'progresso antigo, sem esse dado',
    );
  });
  test('no mapa virado, a seta para a direita leva ao marco que está à direita', () => {
    const p = toRefuge(play('desktop', { profile: veteran({ flipped: true }) })),
      at = () => middle(placeOf(p, `level-${p.run('game.ui.level')}`)),
      x = at();
    p.tap(RIGHT);
    p.pass(2);
    assert.ok(at() > x);
    p.tap(LEFT);
    p.pass(2);
    assert.equal(at(), x);
  });
});

describe('a fase do outro lado', () => {
  // A cena sem a interface por cima, a de sempre e a virada
  const sceneOf = (c, isBack) =>
    c.run(
      `game = { ...game, profile: { ...game.profile, arrived: true, flipped: ${isBack} } }; drawFrame({ display, view, scenery, game, clock: 2, screen: { buttons: [], draw() {} } }); Array.from(display.rgba)`,
    );
  test('a cena é a mesma, de trás para a frente', () => {
    // o placar do alto não vira, e fica fora da conta
    const c = open('notebook', { level: 'serra' });
    c.put(3000, 'Infinity', '{ facing: 1 }');
    c.pass(0.4, { move: 1 });
    const [width, height] = c.run('[view.width, view.height]'),
      usual = sceneOf(c, false),
      back = sceneOf(c, true);
    let wrong = 0;
    for (let y = 60; y < height; y++)
      for (let x = 0; x < width; x++) if (usual[y * width + x] !== back[y * width + width - 1 - x]) wrong += 1;
    assert.equal(wrong, 0);
  });
  test('o que está escrito no mundo continua direito', () => {
    const c = open('desktop', { level: 'serra' });
    c.put(3000);
    const word = (isBack) =>
        c.run(
          `(() => { const sheet = new Raster(120, 20); sheet.isFlipped = ${isBack}; drawText(sheet, '+10 PEQUI', 60, 6, { align: 'center' }); return Array.from(sheet.pixels); })()`,
        ),
      plain = word(false),
      back = word(true);
    for (let y = 0; y < 20; y++)
      for (let x = 0; x < 120; x++)
        assert.equal(Boolean(plain[y * 120 + x]), Boolean(back[y * 120 + (119 - x)] ?? 0), `${x}, ${y}`);
  });
  const run = (extra, key, index = 0) => {
    const p = play('desktop', { profile: veteran(extra) });
    p.run(`beginRun(${index}); while (paintNextPicture(game.world.level.biome));`);
    p.pass(1);
    const x = p.run('game.world.hero.x');
    p.hold(key, 0.8);
    return p.run('game.world.hero.x') - x;
  };
  test('a tecla da direita leva para a direita da tela, que é a largada do mundo', () => {
    assert.ok(run({}, RIGHT) > 40);
    assert.ok(run({ flipped: true }, RIGHT) < 0);
    assert.ok(run({ flipped: true }, LEFT) > 40);
  });
  test('no refúgio nada vira', () => {
    const p = play('desktop', { profile: veteran({ flipped: true }) });
    p.run('beginRun(10)');
    p.pass(0.5);
    assert.equal(p.run('isFlipped(game)'), false);
  });
  test('na trilha do alto, o abrigo fica à esquerda, e o que queimou, à direita', () => {
    const c = open('desktop', { level: 'campo' }),
      marks = (isBack) =>
        c.run(
          `(() => { const list = [], frame = new Raster(300, 40), blit = frame.blit.bind(frame); frame.blit = (sprite, x, y) => { list.push(x + sprite.width / 2); return blit(sprite, x, y); }; drawTrail(frame, { x: 50, y: 20, width: 200 }, { level: game.world.level, flame: 2000, tatu: 5000, isBack: ${isBack} }, 1, 0); return list; })()`,
        );
    const [home, flame, tatu] = marks(false),
      [homeBack, flameBack, tatuBack] = marks(true);
    assert.ok(flame < tatu && tatu < home);
    assert.ok(homeBack < tatuBack && tatuBack < flameBack);
    assert.ok(Math.abs(home + homeBack - 300) <= 1);
    assert.ok(Math.abs(tatu + tatuBack - 300) <= 1);
  });
  test('o som vem do lado em que a coisa está na tela', () => {
    const c = open('desktop', { level: 'campo' }),
      pan = (side) => c.run(`heardFrom({ x: 1000, y: 0${side} }, { x: 1200, y: 0 }).pan`);
    assert.ok(pan('') > 0);
    assert.equal(pan(', side: -1'), -pan(''));
  });
  test('as setas das dicas viram; as duas juntas ficam como estão', () => {
    const c = open('desktop', { level: 'campo' });
    assert.deepEqual(
      [...c.run("['←', '→', '←→', '↑', '←↑'].map((keys) => flipKeys(keys))")],
      ['→', '←', '←→', '↑', '→↑'],
    );
  });
  test('a fuga gravada de um lado é a mesma do outro', () => {
    const trip = (flipped, key) => {
      const p = play('desktop', { profile: veteran({ flipped }) });
      p.run('Math.random = () => 0.42; beginRun(0); while (paintNextPicture(game.world.level.biome));');
      p.pass(1);
      p.hold(key, 1.5);
      p.hold('Space', 0.3);
      p.pass(0.5);
      return p.run('JSON.stringify({ x: game.world.hero.x, y: game.world.hero.y, runs: game.tape.runs ?? game.tape })');
    };
    assert.equal(trip(false, RIGHT), trip(true, LEFT));
  });
});

describe('o que se ganha', () => {
  // Leva o tatu até a porta do abrigo e o faz andar para dentro, com a tecla do lado certo
  const arrive = (p, key) => {
    p.run(
      '{ const { exit } = game.world.level, w = game.world, hero = { ...createHero(), x: exit.x - 40, y: floorAt(w.ground, exit.x - 40, Infinity) }; game = { ...game, world: { ...w, started: true, hero, camera: createCamera(hero, view, w.map), fire: { x: exit.x - 1500 } } }; }',
    );
    p.hold(key, 1.5);
    assert.match(p.state(), /^ESCAPED/);
    return p;
  };
  test('completar do outro lado põe a bandeira de lá, e as dez dão a conquista, com a cor que se vê no espelho', () => {
    const p = play('desktop', { profile: veteran({ flipped: true }) });
    p.run('beginRun(2)');
    arrive(p, LEFT);
    p.pass(1);
    assert.equal(p.run('game.profile.levels.vereda.flipped'), true);
    assert.equal(p.run('flippedLevels(game.profile)'), 1);
    const back = p.run(
      `(() => { const levels = Object.fromEntries(Object.entries(game.profile.levels).map(([id, record]) => [id, { ...record, flipped: true }])), goal = ACHIEVEMENTS.find(({ id }) => id === 'flipped'), profile = { ...game.profile, levels }; return [goal.count(profile), goal.goal(profile), Object.entries(goal.reward)[0].join(':'), Boolean(findOutfit(...pieceOf(goal)))]; })()`,
    );
    assert.deepEqual([...back], [10, 10, 'color:avesso', true]);
  });
  test('do lado de sempre, a bandeira de lá não aparece', () => {
    const p = play('desktop', { profile: veteran() });
    p.run('beginRun(2)');
    arrive(p, RIGHT);
    p.pass(1);
    assert.equal(p.run('game.profile.levels.vereda.flipped'), false);
  });
  test('depois da primeira chegada ao refúgio, um aviso conta que o mundo vira, e só nessa vez', () => {
    const visit = (extra) => {
      const p = play('desktop', { profile: veteran(extra) });
      p.run('beginRun(10)');
      p.pass(0.3);
      p.tap('Enter');
      const texts = new Set();
      for (let i = 0; i < 60; i++) {
        p.pass(0.2);
        texts.add(p.run('game.effects.banner?.text'));
      }
      return texts.has('O OUTRO LADO');
    };
    assert.ok(visit({ arrived: false }));
    assert.ok(!visit({}));
  });
  for (const isSkipped of [false, true])
    test(`esse aviso aparece quando a cena da chegada ${isSkipped ? 'é pulada' : 'acaba'}, com o som dele, e fica o bastante para se ler`, () => {
      const done = play('desktop').run('ACHIEVEMENTS.map(({ id }) => id)'), // sem conquista nova na fila dos avisos
        p = play('desktop', { profile: veteran({ arrived: false, done: [...done] }) });
      p.run('beginRun(10)');
      p.pass(1);
      p.sounds();
      if (isSkipped) p.tap('Enter');
      let shown = 0,
        rang = null,
        after = 0;
      for (let t = 0; t < 26; t += 0.1) {
        p.pass(0.1);
        const { text, isBusy, tip } = p.run('({ text: game.effects.banner?.text, isBusy: Boolean(game.scene), tip: game.effects.tip?.text })');
        const isSeen = text === 'O OUTRO LADO' && !isBusy;
        if (p.sounds().includes('secret')) rang = isSeen;
        if (isSeen) shown += 0.1;
        else if (shown && tip) after += 0.1;
      }
      assert.equal(rang, true, 'o som toca com o aviso na tela');
      assert.ok(shown > 4.5 && shown < 5.5, `${shown.toFixed(1)} s na tela`);
      assert.ok(after > 3, `a tarja dos ovos vem depois, por ${after.toFixed(1)} s`);
    });
});
