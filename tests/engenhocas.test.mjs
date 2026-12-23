// As engenhocas dos mapas, uma a uma, com o mundo de verdade: o tatu anda, sobe nelas, encosta, e o tempo passa.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../tools/core.mjs';
const g = loadCore(
  [
    'CONFIG',
    'createWorld',
    'stepWorld',
    'abilitiesFrom',
    'MODES',
    'thing',
    'cave',
    'block',
    'plug',
    'ledge',
    'createView',
    'SPRITES',
    'addGadgets',
    'addSprites',
    'floorAt',
    'solidOf',
    'itemBoxes',
    'isCurled',
    'swung',
    'vineX',
  ],
  `
  const createView = () => ({ width: 640, height: 323, groundY: 226 });`,
);
const DT = 1 / 120,
  VIEW = g.createView();
let count = 0;
const levelWith = (items, extra = {}) => ({
  id: `teste-${count++}`,
  biome: {},
  ground: [
    [0, 0],
    [6000, 0],
  ],
  relief: [],
  items,
  eggs: [],
  start: { x: 1000 },
  exit: null,
  fire: null,
  ...extra,
});
const worldWith = (items, { hero = {}, ...extra } = {}) => {
  const world = g.createWorld(levelWith(items, extra), VIEW, g.abilitiesFrom({}), g.MODES[1]);
  return { ...world, hero: { ...world.hero, ...hero } };
};
// Passa o tempo. "keys" é o que está apertado em cada instante; "watch" vê o mundo a cada passo
const play = (world, seconds, keys = {}, watch = () => {}) => {
  let now = world,
    before = {};
  const events = [];
  for (let t = 0; t < seconds - 1e-9; t += DT) {
    const held = typeof keys === 'function' ? keys(t, now) : keys;
    const input = {
      move: (held.right ? 1 : 0) - (held.left ? 1 : 0),
      jumpHeld: Boolean(held.jump),
      jumpPressed: Boolean(held.jump && !before.jump),
      rollHeld: Boolean(held.roll),
      rollPressed: Boolean(held.roll && !before.roll),
    };
    const next = g.stepWorld(now, input, VIEW, DT);
    now = next.world;
    before = held;
    events.push(...next.events.map((event) => ({ ...event, t })));
    watch(now, t);
  }
  return {
    world: now,
    hero: now.hero,
    events,
    had: (type) => events.some((event) => event.type === type),
    item: (kind) => now.items.find((item) => item.kind === kind),
  };
};
const { thing } = g;

describe('pisos que se mexem', () => {
  test('o que esfarela treme, cai e volta', () => {
    const start = worldWith([thing('crumble', 980, { x: 980, y: 120, width: 60 })], { hero: { x: 1010, y: 120 } });
    const early = play(start, 0.3);
    assert.equal(early.hero.y, 120);
    assert.ok(early.item('crumble').shaking > 0.2);
    const late = play(start, 1.6);
    assert.equal(late.hero.y, 0);
    assert.ok(late.item('crumble').gone > 0);
    assert.equal(play(start, 5, { right: 1 }).item('crumble').gone, 0);
  });
  test('a folha afunda com o peso e volta à tona', () => {
    const start = worldWith([thing('float', 980, { x: 980, y: 60, width: 60, sinks: 30, pace: 30 })], {
      hero: { x: 1010, y: 60 },
    });
    const sunk = play(start, 1.5);
    assert.ok(Math.abs(sunk.hero.y - 30) < 1, `y=${sunk.hero.y}`);
    const free = play({ ...sunk.world, hero: { ...sunk.hero, x: 1500, y: 0 } }, 1.5);
    assert.equal(free.item('float').height, 60);
  });
  test('a laje que boia na lava sobe com ela e leva o tatu', () => {
    const start = worldWith(
      [
        thing('float', 980, { x: 980, y: -90, width: 60, sinks: 0, rides: true }),
        thing('sensor', 990, { x: 990, id: 'sobe', width: 40 }),
      ],
      {
        hero: { x: 1010, y: -90 },
        relief: [
          g.cave(
            [
              [900, 0],
              [1100, 0],
            ],
            [
              [900, -200],
              [1100, -200],
            ],
            { open: true },
          ),
        ],
        pools: [{ kind: 'lava', x: 900, width: 200, level: -92, rises: { waits: 'sobe', to: 40, speed: 40 } }],
      },
    );
    const up = play(start, 2);
    assert.ok(up.hero.y > -40 && up.hero.y < 10, `y=${up.hero.y}`);
    assert.ok(!up.had('rescue') && !up.had('caught'));
  });
  test('a tora leva quem está parado em cima dela', () => {
    const { hero, item } = play(
      worldWith([thing('mover', 980, { x: 980, y: 80, to: [1180, 80], width: 60, period: 4 })], {
        hero: { x: 1010, y: 80 },
      }),
      2,
    );
    assert.ok(Math.abs(hero.x - (item('mover').x + 30)) < 6, `tatu ${hero.x}, tora ${item('mover').x}`);
    assert.ok(hero.x > 1150);
  });
  test('o jacaré mergulha e deixa o tatu na água', () => {
    let lowest = 0;
    play(
      worldWith([thing('mover', 980, { x: 980, y: 80, width: 60, dips: [1, 1], dive: 40 })], {
        hero: { x: 1010, y: 80 },
      }),
      1.9,
      {},
      ({ items }) => {
        lowest = Math.max(lowest, items[0].sunk);
      },
    );
    assert.ok(lowest > 38);
  });
  test('o elevador sobe com ele, espera e volta sozinho', () => {
    const start = worldWith([thing('lift', 980, { x: 980, y: 0, to: [980, 200], speed: 100, back: 1 })], {
      hero: { x: 1008, y: 0 },
    });
    const up = play(start, 2.5);
    assert.ok(Math.abs(up.hero.y - 200) < 1, `y=${up.hero.y}`);
    const left = play({ ...up.world, hero: { ...up.hero, x: 1500, y: 0 } }, 0.8);
    assert.ok(left.item('lift').height > 199);
    assert.equal(play(left.world, 3).item('lift').height, 0);
  });
  test('a árvore que tomba avisa, cai para a frente, vira ponte e não machuca', () => {
    const start = worldWith([thing('topple', 1200, { x: 1200, tall: 180, near: 150 })], {
      relief: [
        g.cave(
          [
            [1210, 0],
            [1370, 0],
          ],
          [
            [1210, -140],
            [1370, -140],
          ],
          { open: true },
        ),
      ],
    });
    let fellAt = null;
    const { hero, events, had, item } = play(
      start,
      5.5,
      (t) => ({ right: t < 0.8 || t > 2.6 }),
      ({ items }, t) => {
        if (fellAt === null && items[0].state === 'down') fellAt = t;
      },
    );
    assert.equal(item('topple').state, 'down');
    assert.ok(fellAt > 1.6, `caiu em ${fellAt}`);
    assert.ok(hero.x > 1400, `x=${hero.x}`);
    assert.ok(!had('stumble'));
    assert.ok(events.some(({ type }) => type === 'crash'));
  });
});

describe('o que cai, rola e sopra', () => {
  test('a estalactite treme mais de um segundo antes de cair, e quem sai de baixo não é atingido', () => {
    const start = worldWith([thing('faller', 1300, { x: 1300, y: 200, near: 80 })]);
    let warned = null,
      fell = null;
    const { had } = play(start, 4, { right: 1 }, ({ items }, t) => {
      const state = items[0]?.state;
      if (state === 'warn') warned ??= t;
      if (state === 'fall') fell ??= t;
    });
    assert.ok(fell - warned >= 1.09, `${fell - warned} s`);
    assert.ok(!had('stumble'));
  });
  test('a que volta cai de novo; a que fica vira degrau', () => {
    const again = play(worldWith([thing('faller', 1000, { x: 1000, y: 200, every: 1 })], { hero: { x: 1060 } }), 6);
    assert.ok(again.events.filter(({ type }) => type === 'crash').length >= 2);
    const step = play(
      worldWith([thing('faller', 1000, { x: 1000, y: 200, tall: 34, stays: true })], { hero: { x: 1060 } }),
      3,
    );
    assert.equal(g.solidOf(step.item('faller')).top, 34);
  });
  test('a pedra que rola derruba quem está na frente, e dá para ir por cima', () => {
    const start = () => worldWith([thing('boulder', 1250, { x: 1250, near: 300 })]);
    assert.ok(play(start(), 2).had('stumble'));
    assert.ok(play({ ...start(), hero: { ...start().hero, x: 1236, y: 160, grounded: false } }, 1, {}).had('bounce'));
  });
  test('o jato levanta o tatu até perto da altura dele, só enquanto sopra', () => {
    let high = 0;
    play(worldWith([thing('geyser', 1000, { x: 1000, tall: 180, every: 3, blows: 1.5 })]), 1.5, {}, ({ hero }) => {
      high = Math.max(high, hero.y);
    });
    assert.ok(high > 150 && high < 280, `${high}`);
    let calm = 0;
    play(
      worldWith([thing('geyser', 1000, { x: 1000, tall: 180, every: 6, blows: 1, phase: 1.1 })]),
      3,
      {},
      ({ hero }) => {
        calm = Math.max(calm, hero.y);
      },
    );
    assert.equal(calm, 0);
  });
  test('o vento empurra e a corrente para cima segura a queda', () => {
    const pushed = play(worldWith([thing('gust', 900, { x: 900, y: 0, width: 400, tall: 200, push: 700 })]), 1);
    assert.ok(Math.abs(pushed.hero.x - 1000) > 4 || pushed.hero.vx > 0);
    const falling = (items) => play(worldWith(items, { hero: { y: 300, grounded: false } }), 0.8).hero.y;
    assert.ok(falling([thing('gust', 900, { x: 900, y: 0, width: 400, tall: 400, lift: 1700 })]) > falling([]) + 40);
  });
  test('o cogumelo joga para cima e, com mira, para o lado', () => {
    let high = 0;
    const { hero } = play(
      worldWith([thing('bouncer', 1000, { x: 1000, power: 700, aim: 260 })], { hero: { y: 60, grounded: false } }),
      0.9,
      {},
      (w) => {
        high = Math.max(high, w.hero.y);
      },
    );
    assert.ok(high > 150, `${high}`);
    assert.ok(hero.x > 1080);
  });
});

describe('fogo miúdo e bichos', () => {
  const flame = (options) => worldWith([thing('flame', 1200, { x: 1200, ...options })]);
  test('o foguinho queima quem passa em pé e respeita a bola, a não ser que seja bravo', () => {
    assert.ok(play(flame({}), 1.6, { right: 1 }).had('burn'));
    assert.ok(!play(flame({}), 2, (t) => ({ right: 1, roll: t > 0.3 })).had('burn'));
    assert.ok(play(flame({ fierce: true }), 2, (t) => ({ right: 1, roll: t > 0.3 })).had('burn'));
  });
  test('o que acende e apaga avisa antes e deixa passar na hora certa', () => {
    const levels = [];
    play(flame({ every: 3, blows: 1 }), 3, {}, ({ items, time }) => levels.push([time, items[0].heat]));
    const at = (time) => levels.find(([t]) => t >= time)[1];
    assert.ok(at(0.5) > 0.9);
    assert.equal(at(2), 0);
    assert.ok(at(2.8) > 0.2 && at(2.8) < 0.5, `aviso ${at(2.8)}`);
    const crossing = (wait) => play(flame({ every: 3, blows: 1 }), 4, (t) => ({ right: t > wait })).had('burn');
    assert.ok(!crossing(0.3), 'passou apagado e queimou');
    assert.ok(crossing(2.3), 'passou aceso e não queimou');
  });
  test('o aviso apaga o fogo de vez, e o caminho fica livre', () => {
    const start = worldWith([
      thing('sensor', 1050, { x: 1050, id: 'chuva' }),
      thing('flame', 1200, { x: 1200, fierce: true, out: 'chuva' }),
    ]);
    const { had, item } = play(start, 2, { right: 1 });
    assert.ok(!had('burn'));
    assert.equal(item('flame'), undefined);
  });
  test('bicho bravo derruba em pé e não faz nada com a bola; o de mola joga para cima; o manso só enfeita', () => {
    const critter = (options, hero) =>
      worldWith([thing('critter', 1200, { x: 1200, frames: ['moundS1'], ...options })], { hero });
    assert.ok(play(critter({}), 1.6, { right: 1 }).had('stumble'));
    assert.ok(!play(critter({}), 1.6, (t) => ({ right: 1, roll: t > 0.3 })).had('stumble'));
    assert.ok(play(critter({ mood: 'mola' }, { x: 1200, y: 120, grounded: false }), 0.8).had('bounce'));
    const calm = play(critter({ mood: 'manso' }), 1.6, { right: 1 });
    assert.ok(!calm.had('stumble') && !calm.had('bump'));
  });
  test('ele vai e volta dentro do trecho dele', () => {
    let left = Infinity,
      right = 0;
    play(
      worldWith([thing('critter', 1200, { x: 1200, to: 1300, speed: 100, frames: ['moundS1'] })]),
      6,
      {},
      ({ items }) => {
        const at = items[0].x + items[0].width / 2;
        left = Math.min(left, at);
        right = Math.max(right, at);
      },
    );
    assert.ok(left > 1195 && right < 1306 && right - left > 90, `${left} a ${right}`);
  });
});

describe('avisos e segredos', () => {
  test('o sensor acorda o cometa, e o cometa abre a passagem onde cai', () => {
    const start = worldWith(
      [
        thing('sensor', 1100, { x: 1100, id: 'ceu' }),
        thing('comet', 1800, { x: 1800, y: 0, waits: 'ceu', opens: ['cratera'] }),
      ],
      {
        relief: [
          g.cave(
            [
              [1700, 0],
              [1900, 0],
            ],
            [
              [1700, -80],
              [1900, -80],
            ],
            { open: true },
          ),
          g.plug(
            'cratera',
            'event',
            [
              [1700, 0],
              [1900, 0],
            ],
            [
              [1700, -80],
              [1900, -80],
            ],
          ),
        ],
      },
    );
    assert.equal(g.floorAt(start.ground, 1800, 100), 0);
    assert.ok(!play(start, 3).had('impact'));
    const after = play(start, 3.2, { right: 1 });
    assert.ok(after.had('impact'));
    assert.equal(g.floorAt(after.world.ground, 1800, 100), -80);
  });
  test('a fachada fica transparente com ele dentro e volta quando ele sai', () => {
    const start = worldWith([thing('cover', 1200, { x: 1200, sprite: 'moundL1', room: [0, 30, 0, 80] })]);
    const inside = play({ ...start, hero: { ...start.hero, x: 1200 } }, 1);
    assert.ok(inside.item('cover').clear > 0.9, `${inside.item('cover').clear}`);
    assert.equal(play(inside.world, 2, { right: 1 }).item('cover').clear, 0);
  });
  test('o cipó que balança leva o tatu junto e o pulo sai com o embalo', () => {
    const vines = [{ x: 1000, top: 300, bottom: 40, swing: 90, period: 2.6 }],
      start = worldWith([], { vines, hero: { y: 90, grounded: false } });
    let left = Infinity,
      right = -Infinity;
    const held = play(
      start,
      3,
      (t) => ({ jump: t < 0.05 }),
      ({ hero }, t) => {
        if (hero.vine && t > 0.4) {
          left = Math.min(left, hero.x);
          right = Math.max(right, hero.x);
        }
      },
    );
    assert.ok(held.hero.vine, 'soltou o cipó');
    assert.ok(right - left > 90, `balançou ${right - left}`);
    const leaps = [0.7, 1.95].map(
      (when) => play(start, when + 0.5, (t) => ({ jump: t < 0.05 || t > when, right: t > when })).hero.x,
    );
    assert.ok(Math.abs(leaps[0] - leaps[1]) > 30, `${leaps}`);
  });
  test('depois de uma segunda chance, a lava que sobe o joga para cima em vez de engolir de novo', () => {
    const lava = {
      relief: [
        g.cave(
          [
            [900, 0],
            [1100, 0],
          ],
          [
            [900, -200],
            [1100, -200],
          ],
          { open: true },
        ),
      ],
      pools: [{ kind: 'lava', x: 900, width: 200, level: -120, rises: { waits: 'sobe', to: 0, speed: 1 } }],
    };
    const start = (chances) => {
      const world = worldWith([], { ...lava, hero: { y: -110, chances, grounded: false } });
      return { ...world, signals: { sobe: 0 } };
    };
    assert.ok(play(start(0), 0.6).had('caught'));
    const saved = play(start(1), 1.6);
    assert.equal(saved.events.filter(({ type }) => type === 'rescue').length, 1);
    assert.ok(!saved.had('caught'));
  });
  test('engenhoca de mapa entra na tabela e o nome não se repete', () => {
    g.addGadgets({
      testeSino: {
        create: ({ x }) => ({ x, width: 10, height: 0, rung: 0 }),
        step: (item, _, dt) => ({ ...item, rung: item.rung + dt }),
      },
    });
    assert.ok(play(worldWith([thing('testeSino', 1000, { x: 1000 })]), 1).item('testeSino').rung > 0.9);
    assert.throws(() => g.addGadgets({ testeSino: {} }), /Já existe/);
  });
});
