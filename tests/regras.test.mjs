// As regras da fuga num mapa de mentira: fogo, tropeços, coletáveis, bichos, ovos, abrigo e câmera.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../tools/core.mjs';
const g = loadCore(
  [
    'CONFIG',
    'createWorld',
    'stepWorld',
    'createHero',
    'abilitiesFrom',
    'MODES',
    'thing',
    'cave',
    'createView',
    'leadOf',
    'dangerAt',
    'isCurled',
    'heroBoxes',
    'itemBoxes',
    'boxesOverlap',
    'TREATS',
    'deepFreeze',
    'SPRITES',
    'wallAt',
  ],
  `const createView = () => ({ width: 640, height: 323, groundY: 226 });`,
);
const DT = 1 / 120,
  VIEW = g.createView(),
  { thing, cave, CONFIG } = g;
let count = 0;
const levelWith = (extra = {}) => ({
  id: `regra-${count++}`,
  biome: {},
  ground: [
    [0, 0],
    [9000, 0],
  ],
  relief: [],
  items: [],
  eggs: [],
  start: { x: 1500 },
  exit: { x: 8000, y: 0 },
  fire: { from: 300, speed: 120, maxLead: 1200 },
  par: 60,
  ...extra,
});
const worldWith = ({ hero = {}, skills = {}, mode = 1, fire, ...level } = {}) => {
  const world = g.createWorld(levelWith(level), VIEW, g.abilitiesFrom(skills), g.MODES[mode]);
  return { ...world, hero: { ...world.hero, ...hero }, fire: fire ?? world.fire };
};
const play = (world, seconds, keys = {}, { dt = DT, watch = () => {} } = {}) => {
  let now = world,
    before = {};
  const events = [];
  for (let i = 0, steps = Math.round(seconds / dt); i < steps; i++) {
    const held = typeof keys === 'function' ? keys(i * dt, now) : keys,
      input = {
        move: (held.right ? 1 : 0) - (held.left ? 1 : 0),
        jumpHeld: Boolean(held.jump),
        jumpPressed: Boolean(held.jump && !before.jump),
        rollHeld: Boolean(held.roll),
        rollPressed: Boolean(held.roll && !before.roll),
      };
    const next = g.stepWorld(now, input, VIEW, dt);
    now = next.world;
    before = held;
    events.push(...next.events.map((event) => ({ ...event, t: i * dt })));
    watch(now);
    if (next.events.some(({ type }) => type === 'caught' || type === 'escaped')) break;
  }
  return {
    world: now,
    hero: now.hero,
    events,
    had: (type) => events.some((event) => event.type === type),
    times: (type) => events.filter((event) => event.type === type).length,
  };
};

describe('fogo', () => {
  test('espera o primeiro movimento, e aí avança sozinho', () => {
    const still = play(worldWith(), 3);
    assert.equal(still.world.fire.x, 300);
    assert.equal(still.world.clock, 0);
    const moved = play(worldWith(), 1, { left: 1 });
    assert.ok(moved.world.fire.x > 400 && moved.world.clock > 0.9);
  });
  test('quem não foge acaba alcançado, uma vez só', () => {
    const { events, had } = play(worldWith(), 30, (t) => ({ right: t < 0.1 }));
    assert.ok(had('caught'));
    assert.equal(events.filter(({ type }) => type === 'caught').length, 1);
  });
  test('nunca fica mais longe que a folga da fase', () => {
    let most = 0;
    play(
      worldWith(),
      15,
      { right: 1 },
      {
        watch: (world) => {
          most = Math.max(most, g.leadOf(world));
        },
      },
    );
    assert.ok(most <= 1200 + 250 / 60 && most > 1150, `${most}`);
  });
  test('a folga e a velocidade mudam com o modo', () => {
    const run = (mode) => play(worldWith({ mode }), 4, (t) => ({ right: t < 0.1 })).world.fire.x;
    assert.ok(run(0) < run(1) && run(1) < run(2));
    assert.ok(g.MODES[0].lead > g.MODES[1].lead && g.MODES[1].lead > g.MODES[2].lead);
  });
  test('pode ter velocidade diferente em cada trecho do mapa', () => {
    const after = (speed) =>
      play(worldWith({ fire: undefined, start: { x: 1500 }, ...{}, ...(speed ? {} : {}) }), 0.01).world &&
      play({ ...worldWith(), level: { ...levelWith(), fire: { from: 300, speed, maxLead: 9000 } } }, 3, (t) => ({
        right: t < 0.1,
      })).world.fire.x;
    assert.ok(
      after([
        [0, 60],
        [9000, 60],
      ]) <
        after([
          [0, 200],
          [9000, 200],
        ]) -
          300,
    );
  });
  test('a folga máxima muda ao longo do mapa e encolhe na reta final, em qualquer modo', () => {
    const leadAt = (x, maxLead, mode = 1) => {
      const world = worldWith({ hero: { x }, mode }),
        level = { ...world.level, fire: { from: -9000, speed: 0, maxLead } };
      return Math.round(g.leadOf(play({ ...world, level, fire: { x: -9000 } }, 0.05, { right: 1 }).world));
    };
    assert.equal(leadAt(3000, 1000), 1000);
    assert.equal(leadAt(3000, 1000, 2), Math.round(1000 * g.MODES[2].lead));
    const { finaleShare } = CONFIG.fire;
    assert.equal(leadAt(7900, 1000), Math.round(1000 * finaleShare), 'na porta do abrigo');
    const middle = leadAt(8000 - (CONFIG.fire.finaleFrom + CONFIG.fire.finaleTo) / 2, 1000);
    assert.ok(middle < 995 && middle > 1000 * finaleShare + 5, `no meio da reta final: ${middle}`);
    const profile = [
      [1000, 1200],
      [3000, 800],
    ];
    assert.equal(leadAt(900, profile), 1200);
    assert.ok(Math.abs(leadAt(2000, profile) - 1000) < 3);
    assert.equal(leadAt(3500, profile), 800);
  });
  test('o fogo nunca anda para trás quando a folga volta a crescer', () => {
    const world = worldWith({ hero: { x: 2000 } }),
      level = {
        ...world.level,
        fire: {
          from: -9000,
          speed: 0,
          maxLead: [
            [2000, 600],
            [2400, 1500],
          ],
        },
      };
    let last = -Infinity;
    play(
      { ...world, level, fire: { x: -9000 } },
      3,
      { right: 1 },
      {
        watch: ({ fire }) => {
          assert.ok(fire.x >= last);
          last = fire.x;
        },
      },
    );
  });
  test('o ovo de ema guardado livra do fogo uma vez; sem ele, acaba', () => {
    const close = { fire: { x: 1490 } },
      saved = play(worldWith({ ...close, hero: { chances: 1 } }), 1, { right: 1 });
    assert.equal(saved.times('rescue'), 1);
    assert.ok(!saved.had('caught'));
    assert.equal(saved.hero.chances, 0);
    assert.ok(g.leadOf(saved.world) > 200);
    assert.ok(play(worldWith(close), 1, { right: 1 }).had('caught'));
  });
  test('o perigo vai de 0 a 1 conforme ele chega', () => {
    assert.equal(g.dangerAt(5000), 0);
    assert.equal(g.dangerAt(-10), 1);
    assert.ok(g.dangerAt(CONFIG.fire.dangerFar * 0.6) > 0);
  });
});

describe('tropeços', () => {
  const facing = (kind, extra) => worldWith({ items: [thing('obstacle', 1800, { x: 1800, sprite: kind, ...extra })] });
  test('custam velocidade, não a fuga, e não se repetem logo em seguida', () => {
    const two = worldWith({ items: [1800, 1840].map((x) => thing('obstacle', x, { x, sprite: 'rockS' })) }),
      { times, had } = play(two, 2.2, { right: 1 });
    assert.equal(times('stumble'), 1);
    assert.ok(!had('caught'));
  });
  test('enrolado e veloz quebra o cupinzeiro; em pé, tropeça; pedra nunca quebra', () => {
    const roll = (sprite, vx) =>
      play({ ...facing(sprite), hero: { ...facing(sprite).hero, x: 1700, vx } }, 0.6, { right: 1, roll: 1 });
    assert.ok(roll('moundS1', 330).had('smash'));
    assert.ok(roll('moundS1', 330).world.bonus >= CONFIG.score.smash);
    assert.ok(play(facing('moundS1'), 2, { right: 1 }).had('stumble'));
    assert.ok(!roll('rockS', 330).had('smash'));
    assert.ok(roll('rockS', 330).had('stumble'));
  });
  test('gravatá não segura quem está enrolado', () => {
    assert.ok(
      !play({ ...facing('gravataS1'), hero: { ...facing('gravataS1').hero, x: 1700, vx: 300 } }, 0.6, {
        right: 1,
        roll: 1,
      }).had('stumble'),
    );
  });
  test('todo obstáculo da fase 1 se pula sem habilidade nenhuma', () => {
    for (const sprite of ['moundS1', 'moundL1', 'moundL2', 'moundL3', 'stumpM', 'gravataL', 'logS', 'rockM', 'rockS']) {
      const clean = [250, 260, 270, 280].some(
        (at) =>
          !play(facing(sprite), 2.4, (_, { hero }) => ({
            right: 1,
            jump: hero.x > 1470 + at && hero.x < 1700 + at,
          })).had('stumble'),
      );
      assert.ok(clean, sprite);
    }
  });
});

describe('o que se encontra', () => {
  test('cada coletável dá os seus pontos e pequis, uma vez só', () => {
    for (const [kind, { points, pequis }] of Object.entries(g.TREATS))
      if (kind !== 'birdie') {
        const { world, times } = play(worldWith({ items: [thing(kind, 1620, { x: 1620, up: 6 })] }), 1.6, { right: 1 });
        assert.equal(times('treat'), 1, kind);
        assert.equal(world.bonus, points, kind);
        assert.equal(world.pequis, pequis, kind);
        assert.equal(world.tally[kind], 1);
      }
  });
  test('o passarinho foge para o lado contrário do tatu; quem o alcança o salva, uma vez só, e ele vai embora voando', () => {
    const start = (at) => worldWith({ items: [thing('birdie', at, { x: at })], hero: { x: 1500 } }),
      birdOf = ({ world }) => world.items.find(({ treat }) => treat === 'birdie');
    const right = birdOf(play(start(1640), 0.8, { right: 1 })),
      left = birdOf(play(start(1360), 0.8, { left: 1 }));
    assert.ok(right.fleeing && right.x > 1640 && right.height > 5 && left.x < 1360);
    const chases = [0.1, 0.2, 0.3, 0.4, 0.5]
      .map((at) =>
        play({ ...start(1640), hero: { ...start(1640).hero, vx: 250 } }, 1.6, (t) => ({
          right: 1,
          jump: t > at && t < at + 0.3,
        })),
      )
      .filter(({ had }) => had('treat'));
    assert.ok(chases.length);
    for (const chase of chases) {
      assert.equal(chase.times('treat'), 1);
      assert.equal(chase.world.bonus, CONFIG.score.birdie);
      assert.ok(birdOf(chase)?.taken);
    }
  });
  test('o faro puxa pequi, mas não o ovo de ema; e se guardam no máximo três ovos', () => {
    const near = (kind, skills) =>
      play(worldWith({ skills, items: [thing(kind, 1500, { x: 1500, up: 60 })] }), 1.5).had('treat');
    assert.ok(!near('pequi', {}));
    assert.ok(near('pequi', { nose: 3 }));
    assert.ok(!near('bigEgg', { nose: 5 }));
    assert.equal(
      play(worldWith({ items: [1560, 1620, 1680, 1740].map((x) => thing('bigEgg', x, { x })) }), 2, { right: 1 }).hero
        .chances,
      3,
    );
  });
  test('cair nas costas de um bicho dá impulso; trombar de lado só atrapalha', () => {
    const start = worldWith({ items: [thing('capy', 1520, { x: 1520 })] }),
      above = { ...start, hero: { ...start.hero, x: 1541, y: 110, vx: 150, grounded: false } };
    const jump = play(above, 0.6);
    assert.ok(jump.had('bounce') && !jump.had('stumble'));
    const bump = play(worldWith({ items: [thing('capy', 1600, { x: 1600 })], hero: { vx: 250 } }), 1.5, { right: 1 });
    assert.ok(!bump.had('stumble'));
  });
  test('dentro de um túnel, cair nas costas de um bicho não enfia o tatu no teto', () => {
    const springs = [
      ['capy', {}],
      ['critter', { frames: ['capy1'], mood: 'mola', speed: 0 }],
      ['bouncer', {}],
    ];
    let bounced = 0;
    for (const [kind, extra] of springs)
      for (const roof of [34, 38, 42, 46, 52])
        for (const y of [8, 12, 16, 20, 24]) {
          if (y + 21 > roof) continue;
          const base = worldWith({
            ground: [
              [0, 200],
              [9000, 200],
            ],
            relief: [
              cave(
                [
                  [1300, roof],
                  [2200, roof],
                ],
                [
                  [1300, 0],
                  [2200, 0],
                ],
              ),
            ],
            items: [thing(kind, 1520, { x: 1520, on: 0, ...extra })],
          });
          let stuck = 0;
          const { had } = play(
            { ...base, hero: { ...base.hero, x: 1532, y, vx: 40, vy: -90, grounded: false, rolling: true } },
            0.6,
            { roll: 1 },
            {
              watch: ({ hero, ground }) => {
                stuck += Boolean(g.wallAt(ground, hero.x, hero.y + 2, hero.y + 19));
              },
            },
          );
          bounced += had('bounce');
          assert.equal(stuck, 0, `${kind}, teto a ${roof}, caindo de ${y}: ${stuck} passos dentro da pedra`);
        }
    assert.ok(bounced > 5, `${bounced} quiques`);
  });
  test('o carcará derruba quem está em pé e passa por cima da bola', () => {
    const start = () => worldWith({ items: [thing('bird', 1900, { x: 1900 })] });
    assert.ok(play(start(), 3, { right: 1 }).had('stumble'));
    assert.ok(!play(start(), 3, (t) => ({ right: 1, roll: t > 0.3 })).had('stumble'));
  });
  test('o ovo secreto vai junto com ele e é contado pelo número', () => {
    const { world, events } = play(
      worldWith({
        eggs: [
          { name: 'A', x: 2700 },
          { name: 'B', x: 1600 },
          { name: 'C', x: 5000 },
        ],
      }),
      1,
      { right: 1 },
    );
    assert.deepEqual([...world.eggs], [1]);
    assert.equal(events.find(({ type }) => type === 'secret').egg.name, 'B');
    assert.equal(world.bonus, CONFIG.score.secret);
  });
});

describe('chegada e câmera', () => {
  test('a fase termina na porta do abrigo, no chão dela', () => {
    const near = worldWith({ hero: { x: 7900 }, fire: { x: 7000 } });
    assert.ok(play(near, 2, { right: 1 }).had('escaped'));
    const above = worldWith({ hero: { x: 8020, y: 200, grounded: false }, fire: { x: 7000 } });
    assert.ok(!play(above, 0.1).had('escaped'));
  });
  test('sem abrigo e sem fogo, como no refúgio, nada acaba', () => {
    const { had, world } = play(
      { ...worldWith({ exit: null }), level: { ...levelWith(), exit: null, fire: null }, fire: null },
      8,
      { right: 1 },
    );
    assert.ok(!had('escaped') && !had('caught'));
    assert.ok(world.hero.x > 3000);
  });
  test('a câmera deixa mais espaço para o lado em que ele vai e não sai do mapa', () => {
    const right = play(worldWith({ hero: { x: 3000 } }), 2.5, { right: 1 }),
      left = play(worldWith({ hero: { x: 3000 } }), 2.5, { left: 1 }),
      column = ({ world }) => world.hero.x - world.camera.left;
    assert.ok(column(right) < 320 && column(left) > 320, `${column(right)} e ${column(left)}`);
    assert.equal(play(worldWith({ hero: { x: 60 } }), 0.5, { left: 1 }).world.camera.left, 0);
    assert.ok(
      play(worldWith({ hero: { x: 8900 }, exit: null, fire: { x: 0 } }), 0.5, { right: 1 }).world.camera.left <=
        9000 - 640,
    );
  });
  test('os pontos crescem com o caminho, e voltar não tira', () => {
    const ahead = play(worldWith(), 3, { right: 1 }),
      back = play(ahead.world, 1, { left: 1 });
    assert.ok(ahead.world.score > 20);
    assert.ok(back.world.score >= ahead.world.score);
  });
});

describe('pouso', () => {
  test('o pulo faz um pouso só; rolando ladeira abaixo, a bola não fica batendo', () => {
    assert.equal(play(worldWith(), 1.5, (t) => ({ right: 1, jump: t < 0.3 })).times('land'), 1);
    const slope = worldWith({
        ground: [
          [0, 600],
          [1600, 600],
          [3500, 0],
          [9000, 0],
        ],
      }),
      { times, hero, had } = play(slope, 5, (t) => ({ right: 1, roll: t > 0.5 }));
    assert.ok(times('land') <= 2, `${times('land')} pousos`);
    assert.ok(had('roll') && hero.x > 3500);
  });
});

describe('contas certas', () => {
  test('um passo não altera o mundo recebido', () => {
    const world = worldWith({
      items: [
        thing('pequi', 1600, { x: 1600 }),
        thing('capy', 1700, { x: 1700 }),
        thing('crumble', 1540, { x: 1540, y: 40, width: 60 }),
      ],
      eggs: [{ name: 'A', x: 1650 }],
    });
    const { map, level, ground, ...rest } = world,
      before = JSON.stringify(rest);
    play(world, 0.5, { right: 1, jump: 1 });
    assert.equal(JSON.stringify(rest), before);
  });
  test('as caixas do tatu cabem no desenho, em pé e enrolado, para os dois lados', () => {
    for (const facing of [1, -1])
      for (const rolling of [false, true]) {
        const boxes = g.heroBoxes({ ...g.createHero(), facing, rolling }),
          left = Math.min(...boxes.map(({ x }) => x)),
          right = Math.max(...boxes.map(({ x, width }) => x + width));
        assert.ok(left > -21 && right < 21, `${left} a ${right}`);
        assert.ok(Math.min(...boxes.map(({ y }) => y)) > (rolling ? -24 : -32));
      }
  });
});
