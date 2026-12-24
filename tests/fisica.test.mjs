import test from 'node:test';
import assert from 'node:assert/strict';
import { loadCore } from '../tools/core.mjs';
const g = loadCore([
  'CONFIG',
  'BODY',
  'buildMap',
  'prepareMap',
  'bareGround',
  'cave',
  'block',
  'plug',
  'ledge',
  'floorAt',
  'roofAt',
  'wallAt',
  'slopeAt',
  'createHero',
  'stepHero',
  'abilitiesFrom',
  'isCramped',
  'createWorld',
  'stepWorld',
  'MODES',
  'thing',
  'trail',
  'groundOf',
]);
const DT = 1 / 120,
  IDLE = { move: 0, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false },
  skills = g.abilitiesFrom({});
const sheet = (ground, extra = {}) => ({
  id: `teste-${Math.random()}`,
  ground,
  relief: [],
  items: [],
  eggs: [],
  start: { x: 100 },
  exit: { x: 1e9, y: 0 },
  fire: { from: -9999, speed: 0, maxLead: 1e9 },
  ...extra,
});
const terrain = (points, extra) => {
  const map = g.prepareMap(sheet(points, extra));
  return g.groundOf({ map, opened: {}, signals: {}, time: 0 }, []);
};
// Roda "seconds" de física. "keys" diz os comandos em cada instante; as teclas recém-apertadas saem da comparação com o passo anterior
const play = (ground, hero, seconds, keys, watch = () => {}, abilities = skills) => {
  let state = { ...g.createHero(), ...hero },
    before = {};
  const events = [];
  for (let t = 0; t < seconds; t += DT) {
    const now = typeof keys === 'function' ? keys(t, state) : keys,
      input = {
        ...IDLE,
        move: (now.right ? 1 : 0) - (now.left ? 1 : 0),
        jumpHeld: Boolean(now.jump),
        jumpPressed: Boolean(now.jump && !before.jump),
        rollHeld: Boolean(now.roll),
        rollPressed: Boolean(now.roll && !before.roll),
      };
    const next = g.stepHero(state, input, ground, abilities, DT);
    state = next.hero;
    before = now;
    events.push(...next.events.map((e) => ({ ...e, t })));
    watch(state, t);
  }
  return { hero: state, events, had: (type) => events.some((e) => e.type === type) };
};
const flat = terrain([
  [0, 0],
  [4000, 0],
]);

test('anda para a direita e para a esquerda, e para quando solta', () => {
  const right = play(flat, { x: 1000 }, 1, { right: 1 });
  assert.ok(right.hero.x > 1190 && right.hero.x < 1250, `x=${right.hero.x}`);
  assert.equal(Math.round(right.hero.vx), 250);
  assert.equal(right.hero.facing, 1);
  const left = play(flat, { x: 1000 }, 1, { left: 1 });
  assert.ok(left.hero.x < 810);
  assert.equal(left.hero.facing, -1);
  const stop = play(flat, { x: 1000, vx: 250 }, 0.4, {});
  assert.equal(stop.hero.vx, 0);
  assert.ok(stop.hero.x < 1035, `parou em ${stop.hero.x}`);
});
test('o pulo cheio passa de 90 px e o curto não chega a 50', () => {
  let high = 0,
    low = 0;
  play(flat, { x: 1000 }, 1, { jump: 1 }, (h) => {
    high = Math.max(high, h.y);
  });
  play(
    flat,
    { x: 1000 },
    1,
    (t) => ({ jump: t < 0.03 }),
    (h) => {
      low = Math.max(low, h.y);
    },
  );
  assert.ok(high > 90 && high < 100, `cheio ${high}`);
  assert.ok(low > 18 && low < 50, `curto ${low}`);
});
test('não atravessa parede de pedra e sobe barranco de terra segurando a seta', () => {
  const wall = (kind) =>
    terrain(
      [
        [0, 0],
        [600, 0],
        [600, 120],
        [1200, 120],
      ],
      { kind },
    );
  const stone = play(wall('pedra'), { x: 400 }, 3, { right: 1 });
  assert.ok(stone.hero.x < 592.1 && stone.hero.y === 0, `${stone.hero.x} ${stone.hero.y}`);
  const soil = play(wall('terra'), { x: 400 }, 3, { right: 1 });
  assert.ok(soil.hero.x > 640 && soil.hero.y === 120, `${soil.hero.x} ${soil.hero.y}`);
  assert.ok(soil.had('climb'));
  const back = play(
    terrain([
      [0, 120],
      [600, 120],
      [600, 0],
      [1200, 0],
    ]),
    { x: 800 },
    3,
    { left: 1 },
  );
  assert.ok(back.hero.x < 560 && back.hero.y === 120, `de volta: ${back.hero.x} ${back.hero.y}`);
});
test('agarrado no barranco, o pulo o lança para o outro lado', () => {
  const ground = terrain([
    [0, 0],
    [600, 0],
    [600, 300],
    [1200, 300],
  ]);
  let far = 9999;
  const { had } = play(
    ground,
    { x: 560 },
    1.3,
    (t) => ({ right: t < 0.5, jump: t > 0.5 && t < 0.7 }),
    (h, t) => {
      if (t > 0.5) far = Math.min(far, h.x);
    },
  );
  assert.ok(had('leap'));
  assert.ok(far < 520, `foi até ${far}`);
});
test('degrau baixo não atrapalha e ladeira suave não vira parede', () => {
  const steps = play(
    terrain([
      [0, 0],
      [500, 0],
      [500, 8],
      [700, 8],
      [700, 0],
      [1500, 0],
    ]),
    { x: 300 },
    3,
    { right: 1 },
  );
  assert.ok(steps.hero.x > 900);
  assert.ok(!steps.had('climb'));
  const hill = play(
    terrain([
      [0, 0],
      [400, 0],
      [700, 250, 'r'],
      [1000, 0, 'r'],
      [2000, 0],
    ]),
    { x: 300 },
    6,
    { right: 1 },
  );
  assert.ok(hill.hero.x > 1200, `x=${hill.hero.x}`);
  assert.ok(!hill.had('climb') && !hill.had('thud'));
});
test('no plano, tocar em rolar sem parar rende quase o mesmo que correr', () => {
  const ground = terrain([
    [0, 0],
    [9000, 0],
  ]);
  for (const abilities of [skills, g.abilitiesFrom({ pace: 5, burst: 5, leap: 5, shell: 5, nose: 5 })]) {
    const reach = (keys) => play(ground, { x: 100 }, 12, keys, undefined, abilities).hero.x - 100, run = reach({ right: 1 });
    for (const every of [0.1, 0.2, 0.33, 0.5, 1, 1.5]) {
      const tapped = reach((t) => ({ right: 1, roll: t > 0.5 && t % every < 0.02 }));
      assert.ok(tapped < run * 1.04, `um toque a cada ${every} s: ${Math.round(tapped)} px, e correndo são ${Math.round(run)}`);
    }
  }
});
test('quem se enrola correndo ganha um empurrão, e só volta a ganhar outro depois de um respiro', () => {
  const ground = terrain([
    [0, 0],
    [9000, 0],
  ]);
  // A velocidade logo antes e logo depois de cada toque em rolar, nestes instantes
  const gains = (times, vx = g.CONFIG.run.speed) => {
    const speeds = [];
    play(ground, { x: 100, vx }, times.at(-1) + 0.2, (t) => ({ right: 1, roll: times.some((at) => t >= at && t < at + 0.03) }), (hero, t) => speeds.push([t, hero.vx]));
    const speedAt = (time) => speeds.find(([t]) => t >= time)[1];
    return times.map((at) => Math.round(speedAt(at + 0.02) - speedAt(at - 0.02)));
  };
  const [first, soon, later] = gains([0.5, 1, 2.6]);
  assert.ok(first > 30 && later > 30, `empurrões de ${first} e ${later} px/s`);
  assert.ok(soon <= 0, `meio segundo depois: ${soon} px/s`);
  assert.ok(gains([0.1], 500)[0] <= 0, 'quem já vem mais rápido que a corrida não ganha nada');
});
test('correndo, os pés acompanham a descida; rolando, a bola decola da crista e ganha velocidade', () => {
  const ground = terrain([
    [0, 0],
    [500, 0],
    [900, -260, 'r'],
    [2600, -260],
  ]);
  let air = 0,
    fastest = 0;
  play(ground, { x: 300 }, 2.6, { right: 1 }, (h) => {
    if (!h.grounded) air++;
  });
  assert.ok(air < 3, `${air} passos no ar`);
  const ball = play(
    ground,
    { x: 300 },
    2.4,
    (t) => ({ right: 1, roll: t > 0.5 }),
    (h) => {
      fastest = Math.max(fastest, h.vx);
    },
  );
  assert.ok(fastest > 420, `rolou a ${fastest}`);
  assert.ok(ball.had('roll'));
});
test('a bola que voa de uma crista não estanca na subida seguinte: encosta nela e segue', () => {
  // colinas sem parede nenhuma: descida longa para embalar e depois ondas de vários tamanhos
  const hills = (rise, wave) =>
    terrain([
      [0, 700],
      [300, 700],
      [1100, 60, 'r'],
      ...Array.from({ length: 12 }, (_, i) => [1100 + wave * (i + 1), i % 2 ? 60 : 60 + rise, 'r']),
      [1100 + wave * 14, 60],
    ]);
  for (const [rise, wave] of [
    [30, 90],
    [46, 120],
    [70, 160],
    [90, 170],
    [40, 70],
  ]) {
    let before = 0,
      worst = 1,
      at = 0;
    const ground = hills(rise, wave);
    const { hero } = play(
      ground,
      { x: 250 },
      5,
      (t) => ({ right: 1, roll: t > 0.35 }),
      (h) => {
        if (before > 280 && h.vx / before < worst) {
          worst = h.vx / before;
          at = h.x;
        }
        before = h.vx;
      },
    );
    assert.ok(
      worst > 0.54,
      `ondas de ${rise} px a cada ${wave}: perdeu ${Math.round((1 - worst) * 100)}% de uma vez em x=${Math.round(at)}`,
    );
    assert.ok(rise > 80 || hero.x > 1100 + wave * 4, `ondas de ${rise}: chegou a ${Math.round(hero.x)}`);
  }
});
test('parede de verdade continua parando a bola, no chão e no ar', () => {
  const ground = terrain(
      [
        [0, 400],
        [300, 400],
        [900, 0, 'r'],
        [1300, 0],
        [1300, 200],
        [2000, 200],
      ],
      { kind: 'pedra' },
    ),
    rolled = play(ground, { x: 250 }, 4, (t) => ({ right: 1, roll: t > 0.35 }));
  assert.ok(rolled.hero.x < 1292.1 && rolled.hero.y < 1, `${rolled.hero.x} ${rolled.hero.y}`);
  let high = 0;
  play(ground, { x: 1200, vx: 420, vy: 380, y: 30 }, 1, { right: 1, roll: 1 }, (h) => {
    high = Math.max(high, h.y);
    assert.ok(h.x < 1292.1, `atravessou: ${h.x}`);
  });
  assert.ok(high < 150);
});
test('passagem baixa só enrolado, e lá dentro ele não consegue ficar de pé', () => {
  const ground = terrain(
    [
      [0, 0],
      [2000, 0],
    ],
    {
      relief: [
        g.block(
          [
            [600, 100],
            [900, 100],
          ],
          [
            [600, 25],
            [900, 25],
          ],
          { kind: 'pedra' },
        ),
      ],
    },
  );
  const up = play(ground, { x: 400 }, 3, { right: 1 });
  assert.ok(up.hero.x < 593, `em pé foi até ${up.hero.x}`);
  const ball = play(ground, { x: 400 }, 6, (t) => ({ right: 1, roll: t > 0.3 && t < 2 }));
  assert.ok(ball.hero.x > 920, `enrolado foi até ${ball.hero.x}`);
  assert.ok(!ball.hero.rolling);
});
test('atravessa plataforma fina por baixo, fica em cima e desce com ↓', () => {
  const ground = terrain(
    [
      [0, 0],
      [2000, 0],
    ],
    { relief: [g.ledge(500, 70, 200)] },
  );
  const on = play(ground, { x: 600 }, 1.2, (t) => ({ jump: t < 0.5 }));
  assert.equal(on.hero.y, 70);
  const off = play(ground, { x: 600, y: 70 }, 1, (t) => ({ roll: t < 0.1 }));
  assert.equal(off.hero.y, 0);
});
test('gruta embaixo do morro: por dentro e por cima chega ao outro lado', () => {
  const ground = terrain(
    [
      [0, 0],
      [400, 0],
      [700, 260],
      [1000, 0],
      [2000, 0],
    ],
    {
      relief: [
        g.cave(
          [
            [380, 80],
            [1020, 80],
          ],
          [
            [380, 0],
            [1020, 0],
          ],
        ),
      ],
    },
  );
  const inside = play(ground, { x: 300 }, 4, { right: 1 });
  assert.ok(inside.hero.x > 1050);
  let top = 0;
  play(ground, { x: 700, y: 260 }, 1, { right: 1 }, (h) => {
    top = Math.max(top, h.y);
  });
  assert.ok(top >= 258);
  assert.ok(g.roofAt(ground, 700, 10) < 90 && g.roofAt(ground, 700, 10) > 70);
  assert.equal(g.roofAt(ground, 700, 300), Infinity);
  assert.equal(g.floorAt(ground, 700, 60), 0);
  assert.ok(Math.abs(g.floorAt(ground, 700, 1000) - 260) < 1);
});
test('parede rachada só abre com a bola em velocidade; terra fofa abre cavando', () => {
  const ground = terrain(
    [
      [0, 0],
      [2000, 0],
    ],
    {
      relief: [
        g.plug(
          'racha',
          'roll',
          [
            [600, 90],
            [620, 90],
          ],
          [
            [600, 0],
            [620, 0],
          ],
          { kind: 'pedra' },
        ),
      ],
    },
  );
  assert.ok(!play(ground, { x: 400 }, 2, { right: 1 }).had('open'));
  const { events } = play(ground, { x: 400 }, 1.2, (t) => ({ right: 1, roll: t > 0.45 }));
  assert.equal(events.find((e) => e.type === 'open')?.plug, 'racha');
  const soft = terrain(
    [
      [0, 0],
      [2000, 0],
    ],
    {
      relief: [
        g.cave(
          [
            [500, 0],
            [560, 0],
          ],
          [
            [500, -80],
            [560, -80],
          ],
        ),
        g.plug(
          'fofa',
          'dig',
          [
            [500, 0],
            [560, 0],
          ],
          [
            [500, -14],
            [560, -14],
          ],
        ),
      ],
    },
  );
  const dug = play(soft, { x: 530 }, 1, { roll: 1 });
  assert.equal(dug.events.find((e) => e.type === 'open')?.plug, 'fofa');
  assert.ok(!play(soft, { x: 530 }, 0.3, { roll: 1 }).had('open'));
});
test('a bola que pousa bem no pé da parede rachada também a quebra', () => {
  const ground = terrain(
      [
        [0, 0],
        [2000, 0],
      ],
      {
        relief: [
          g.plug(
            'racha',
            'roll',
            [
              [600, 90],
              [620, 90],
            ],
            [
              [600, 0],
              [620, 0],
            ],
            { kind: 'pedra' },
          ),
        ],
      },
    ),
    missed = [];
  for (let x = 560; x < 592; x += 0.25)
    for (const y of [1, 2, 4]) {
      const { events } = play(ground, { x, y, vx: 420, vy: -160, rolling: true, grounded: false }, 0.3, {
        right: 1,
        roll: 1,
      });
      if (!events.some(({ type }) => type === 'open')) missed.push(`${x}:${y}`);
    }
  assert.deepEqual(missed, []);
});
test('na água boia, mergulha com ↓ e sai pulando', () => {
  const ground = terrain(
    [
      [0, 0],
      [300, 0],
      [300, -160],
      [900, -160],
      [900, 0],
      [2000, 0],
    ],
    { pools: [{ x: 300, width: 600, level: -10 }] },
  );
  const float = play(ground, { x: 320, y: 0 }, 2.5, {});
  const drift = play(ground, { x: 500, y: -20 }, 2, {});
  assert.ok(Math.abs(drift.hero.y - -27) < 2, `boia em ${drift.hero.y}`);
  assert.ok(float.hero.wet);
  const deep = play(ground, { x: 500, y: -20 }, 2, { roll: 1 });
  assert.equal(deep.hero.y, -160);
  const out = play(ground, { x: 700, y: -27 }, 4, (t) => ({ right: 1, jump: t > 1 && Math.floor(t * 3) % 2 === 0 }));
  assert.ok(out.hero.x > 950 && out.hero.y === 0, `saiu em ${out.hero.x}, ${out.hero.y}`);
});
test('sobe no cipó com o pulo apertado', () => {
  const ground = terrain(
    [
      [0, 0],
      [2000, 0],
    ],
    { vines: [{ x: 600, top: 260, bottom: 30 }], relief: [g.ledge(560, 262, 90)] },
  );
  const up = play(ground, { x: 600 }, 3, { jump: 1 });
  assert.ok(up.hero.y >= 262, `y=${up.hero.y}`);
});
test('na areia movediça afunda devagar, sai se insistir no pulo e cai na câmara de baixo se deixar', () => {
  const ground = terrain(
    [
      [0, 0],
      [2000, 0],
    ],
    {
      relief: [
        g.cave(
          [
            [500, 0],
            [600, 0],
          ],
          [
            [500, -120],
            [600, -120],
          ],
        ),
        g.cave(
          [
            [440, -120],
            [760, -120],
          ],
          [
            [440, -220],
            [760, -220],
          ],
        ),
      ],
      pools: [{ kind: 'sand', x: 500, width: 100, level: -2, base: -120 }],
    },
  );
  const sunk = play(ground, { x: 550 }, 6, {});
  assert.equal(sunk.hero.y, -220);
  const slow = play(ground, { x: 550 }, 1, {});
  assert.ok(slow.hero.y > -45, `em 1 s: ${slow.hero.y}`);
  const out = play(ground, { x: 550 }, 5, (t) => ({ right: 1, jump: Math.floor(t * 12) % 2 === 0 }));
  assert.ok(out.hero.x > 620 && out.hero.y >= 0, `saiu em ${out.hero.x}, ${out.hero.y}`);
});
test('ao entrar e ao sair, o respingo é do líquido em que ele estava', () => {
  for (const kind of ['mud', 'sand', 'water']) {
    const ground = terrain(
      [
        [0, 0],
        [300, 0],
        [300, -120],
        [700, -120],
        [700, 0],
        [2000, 0],
      ],
      { pools: [{ kind, x: 300, width: 400, level: -6 }] },
    );
    const { events } = play(ground, { x: 500, y: 60, grounded: false }, 6, (t) => ({
        right: 1,
        jump: t > 1 && Math.floor(t * 12) % 2 === 0,
      })),
      splashes = events.filter(({ type }) => type === 'splash');
    assert.ok(splashes.some((one) => one.in) && splashes.some((one) => !one.in), `${kind}: entrou e saiu`);
    assert.deepEqual([...new Set(splashes.map(({ liquid }) => liquid))], [kind]);
  }
});
