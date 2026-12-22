import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { g, reseed, STEP, IDLE, view, courseOf, FLAT, worldWith, itemAt, run, hold } from './support/kit.mjs';
const { CONFIG } = g;
const landed = (world, events) => events.some((event) => event.type === 'land');
const count = (types, type) => types.filter((name) => name === type).length;

describe('pulo', () => {
  const full = run(worldWith(), hold('jump'), { until: landed }),
    tap = run(worldWith(), hold('jump', 0, 0.03), { until: landed });

  test('o pulo cheio atinge a altura que a física prevê', () => {
    const expected = CONFIG.jump.speed ** 2 / (2 * CONFIG.jump.gravity);
    assert.ok(Math.abs(full.peak - expected) < 1.5, `${full.peak} x ${expected}`);
  });
  test('soltar cedo encurta o pulo, que ainda sai do chão de verdade', () =>
    assert.ok(tap.peak < full.peak * 0.7 && tap.peak > 30, `${tap.peak} x ${full.peak}`));
  test('abaixar no ar acelera a queda e pousa enrolado', () => {
    const fast = run(worldWith(), (time) => ({ ...hold('jump', 0, 0.3)(time), ...hold('roll', 0.3)(time) }), {
      until: landed,
    });
    assert.ok(fast.time < full.time * 0.75, `${fast.time} x ${full.time}`);
    assert.equal(fast.world.hero.rolling, true);
  });
  test('pular e pousar avisam o resto do jogo uma vez só', () => {
    assert.equal(count(full.types, 'jump'), 1);
    assert.equal(count(full.types, 'land'), 1);
  });
  test('apertar pouco antes de pousar garante o próximo pulo', () => {
    const again = run(
      worldWith(),
      (time) => ({
        ...hold('jump', 0, 0.4)(time),
        ...(time >= full.time - 0.08 ? hold('jump', full.time - 0.08)(time) : {}),
      }),
      { seconds: full.time + 0.2 },
    );
    assert.equal(count(again.types, 'jump'), 2);
  });
  test('não existe pulo duplo no ar', () => {
    const twice = run(
      worldWith(),
      (time) => ({ jumpPressed: time < STEP / 2 || Math.abs(time - 0.2) < STEP / 2, jumpHeld: true }),
      { until: landed },
    );
    assert.equal(count(twice.types, 'jump'), 1);
  });
  test('logo depois de sair da beirada ainda dá para pular; mais tarde, não', () => {
    const course = courseOf({ length: 60 }, { length: 6, rise: -200, shape: 'cliff' });
    const jumpAfter = (delay) => {
      let edge = null;
      const result = run(
        worldWith({ course, hero: { x: 30 } }),
        (time, { hero }) => {
          if (edge === null && !hero.grounded) edge = time;
          const now = edge !== null && time >= edge + delay && time < edge + delay + STEP * 1.5;
          return { jumpPressed: now, jumpHeld: now };
        },
        { seconds: 0.5 },
      );
      return count(result.types, 'jump');
    };
    assert.equal(jumpAfter(0.05), 1);
    assert.equal(jumpAfter(0.2), 0);
  });
  test('a habilidade SALTO aumenta a altura a cada nível', () => {
    const peaks = [0, 1, 2, 3, 4, 5].map(
      (leap) => run(worldWith({ skills: { leap } }), hold('jump'), { until: landed }).peak,
    );
    peaks.slice(1).forEach((peak, i) => assert.ok(peak > peaks[i] + 3, peaks.join(' ')));
  });
});

describe('terreno', () => {
  const after = (course, input, options) =>
    run(worldWith({ course, hero: { x: 0 } }), input, { seconds: 1.6, ...options }).world.hero;
  const down = courseOf({ length: 900, rise: -300 }),
    up = courseOf({ length: 900, rise: 300 });

  test('a subida freia e a descida ajuda quem corre', () => {
    const [climbing, level, descending] = [up, FLAT, down].map((course) => after(course).vx);
    assert.ok(climbing < level * 0.93 && descending > level * 1.05, `${climbing} ${level} ${descending}`);
  });
  test('rolar na descida passa muito do ritmo; rolar no plano perde velocidade', () => {
    assert.ok(after(down, hold('roll')).vx > g.paceAt(0) * 1.4);
    assert.ok(after(FLAT, hold('roll')).vx < g.paceAt(0) * 0.9);
  });
  test('passar rápido pela crista do morro faz decolar sem pular', () => {
    const course = courseOf({ length: 250, rise: 90 }, { length: 200, rise: -90 });
    const flight = run(worldWith({ course, hero: { vx: 560 } }), hold('roll'), {
      until: ({ hero }) => !hero.grounded,
      seconds: 3,
    });
    assert.equal(flight.world.hero.grounded, false);
    assert.equal(count(flight.types, 'jump'), 0);
  });
  test('a mesma crista faz decolar igual em telas de 30, 60, 144 e 240 Hz', () => {
    const course = courseOf({ length: 200 }, { length: 160, rise: -60 }),
      airborne = [30, 60, 144, 240].map((rate) => {
        const dt = 1 / rate / Math.ceil(1 / rate / CONFIG.time.maxStep);
        let time = 0;
        run(worldWith({ course, hero: { x: 150, vx: 450, rolling: true } }), () => ({ rollHeld: true }), {
          dt,
          until: ({ hero }) => {
            if (!hero.grounded) time += dt;
            return hero.x > 380;
          },
        });
        return time;
      });
    for (const time of airborne)
      assert.ok(time > 0.1 && Math.abs(time - airborne[1]) < 0.04, airborne.map((value) => value.toFixed(2)).join(' '));
  });
  test('cair na voçoroca atrasa, mas só correndo se sai dela', () => {
    const gap = { x: 200, length: 100, height: 0 },
      course = courseOf(
        { length: 200 },
        { length: 18, rise: -60, shape: 'cliff', gap },
        { length: 64, gap },
        { length: 18, rise: 60, shape: 'cliff', gap },
      );
    const fallen = run(worldWith({ course, hero: { x: 100 } }), undefined, {
      seconds: 4,
      until: ({ hero }) => hero.x > 330,
    });
    const straight = run(worldWith({ hero: { x: 100 } }), undefined, { seconds: 4, until: ({ hero }) => hero.x > 330 });
    assert.ok(fallen.world.hero.x > 330 && fallen.time > straight.time + 0.3, `${fallen.time} x ${straight.time}`);
  });
  test('a voçoroca mais larga se atravessa com um pulo no ritmo mais lento', () => {
    const widest = Math.max(...g.STRETCHES.flatMap(({ steps }) => steps.map(({ gully }) => gully?.[1] ?? 0))),
      airTime = (2 * CONFIG.jump.speed) / CONFIG.jump.gravity;
    assert.ok(widest > 0 && widest < CONFIG.run.startSpeed * 0.8 * airTime, `${widest}`);
  });
  test('o chão sorteado não tem emenda solta, fica na faixa de altura e traz uma vereda por etapa', () => {
    const seen = new Set();
    for (let seed = 1; seed <= 25; seed++) {
      reseed(seed);
      let course = g.createCourse();
      for (let stage = 1; stage <= 12; stage++) course = g.extendCourse(course, -1e9, 0, stage);
      course.pieces.slice(1).forEach((piece, i) => {
        const before = course.pieces[i];
        assert.equal(before.x + before.length, piece.x);
        assert.equal(before.to, piece.from);
      });
      course.pieces
        .filter(({ gap }) => !gap)
        .forEach(({ to }) =>
          assert.ok(to > CONFIG.course.lowest - 90 && to < CONFIG.course.highest + 90, `altura ${to}`),
        );
      course.stages
        .slice(0, 12)
        .forEach(({ from, to }) =>
          assert.ok(to - from >= CONFIG.stage.length && to - from < CONFIG.stage.maxLength + 2600, `${to - from}`),
        );
      for (const { kind, x } of course.spawns) {
        assert.ok(Number.isFinite(x), `${kind} sem posição`);
        seen.add(kind);
      }
    }
    for (const kind of [
      'small',
      'large',
      'mound',
      'bird',
      'capy',
      'ema',
      'tamandua',
      'vereda',
      ...Object.keys(g.TREATS),
    ])
      assert.ok(seen.has(kind), `nunca apareceu: ${kind}`);
  });
});

describe('fogo e veredas', () => {
  test('quem não faz nada acaba alcançado, e isso acontece uma vez só', () => {
    for (let seed = 1; seed <= 6; seed++) {
      reseed(seed);
      const world = g.createWorld(view, g.abilitiesFrom({}), g.MODES[1]),
        end = run(world, undefined, { seconds: 120, dt: 1 / 60 });
      assert.equal(count(end.types, 'caught'), 1, `semente ${seed}`);
      assert.ok(end.time > 12, `${end.time}s`);
    }
  });
  test('o fogo nunca fica fora de alcance', () => {
    const far = run(worldWith({ fire: { x: -9000 } }), undefined, { seconds: 0.1 }).world;
    assert.ok(g.leadOf(far) <= CONFIG.fire.maxLead + 1);
  });
  test('chegar à vereda soma pontos e pequis, afasta o fogo e muda de etapa', () => {
    const course = {
      ...FLAT,
      stages: [
        { from: 0, to: 400 },
        { from: 400, to: 190000 },
      ],
    };
    const { world, events } = run(worldWith({ course, hero: { x: 380 }, fire: { x: 80 } }), undefined, {
      until: ({ stage }) => stage === 2,
    });
    assert.equal(world.stage, 2);
    assert.equal(world.bonus, CONFIG.score.vereda);
    assert.equal(world.pequis, CONFIG.score.veredaPequis);
    assert.equal(world.tally.veredas, 1);
    assert.ok(g.leadOf(world) > 300 + CONFIG.fire.veredaGain * 0.8);
    assert.equal(events.at(-1).type, 'vereda');
  });
  test('o fogo acelera a cada etapa e do modo mais fácil ao mais difícil', () => {
    const paces = [1, 2, 5, 12].map((stage) => g.firePace(stage, g.MODES[1]));
    paces.slice(1).forEach((pace, i) => assert.ok(pace > paces[i]));
    const modes = g.MODES.map((mode) => g.firePace(3, mode));
    modes.slice(1).forEach((pace, i) => assert.ok(pace > modes[i]));
  });
  test('o ovo de ema guardado livra do fogo uma vez; sem ele, a fuga acaba', () => {
    const caught = { fire: { x: 95 }, hero: { x: 100 } };
    const saved = run(worldWith({ ...caught, hero: { x: 100, chances: 1 } }), undefined, { seconds: STEP });
    assert.deepEqual(
      saved.types.filter((type) => type !== 'step'),
      ['rescue'],
    );
    assert.equal(saved.world.hero.chances, 0);
    assert.ok(g.leadOf(saved.world) > 350);
    assert.ok(run(worldWith(caught), undefined, { seconds: STEP }).types.includes('caught'));
  });
  test('o perigo vai de 0 a 1 conforme o fogo chega', () => {
    assert.equal(g.dangerAt(900), 0);
    assert.equal(g.dangerAt(0), 1);
    assert.ok(g.dangerAt(200) > g.dangerAt(300));
  });
});

describe('contatos', () => {
  const ROCK = 'large',
    at = 60;
  const meet = (item, hero = {}, input, options) =>
    run(worldWith({ items: [item], hero: { x: 0, ...hero }, ...options }), input, { seconds: 0.5 });
  const obstacle = (pool, test) => {
    for (let seed = 1; seed < 60; seed++) {
      reseed(seed);
      const item = itemAt(pool, at);
      if (test(item)) return item;
    }
    throw new Error(`sem obstáculo em ${pool}`);
  };
  const mound = obstacle('mound', (item) => item.breakable),
    rock = obstacle(ROCK, (item) => !item.breakable && !item.soft),
    bush = obstacle('small', (item) => item.soft);

  test('tropeçar custa velocidade, não a fuga, e não se repete logo em seguida', () => {
    const { world, types } = meet(rock);
    assert.equal(count(types, 'stumble'), 1);
    assert.equal(count(types, 'caught'), 0);
    assert.equal(world.tally.stumbles, 1);
    const hit = run(worldWith({ items: [rock] }), undefined, {
      until: (_, events) => events.some(({ type }) => type === 'stumble'),
    }).world.hero;
    assert.ok(hit.vx < 300 * 0.6 && hit.vx >= CONFIG.stumble.minSpeed - 1, `${hit.vx}`);
    assert.ok(hit.immune > 0);
  });
  test('enrolado e veloz quebra o cupinzeiro; devagar ou em pé, tropeça', () => {
    const fast = meet(mound, { vx: 450 }, hold('roll'));
    assert.equal(count(fast.types, 'smash'), 1);
    assert.equal(fast.world.tally.smashes, 1);
    assert.equal(fast.world.items.length, 0);
    assert.equal(fast.world.bonus, CONFIG.score.smash);
    assert.equal(count(meet(mound, { vx: 250 }, hold('roll')).types, 'stumble'), 1);
    assert.equal(count(meet(mound, { vx: 450 }).types, 'stumble'), 1);
  });
  test('pedra não quebra, e a gravata não segura quem está enrolado', () => {
    assert.equal(count(meet(rock, { vx: 500 }, hold('roll')).types, 'stumble'), 1);
    assert.equal(count(meet(bush, { vx: 300 }, hold('roll')).types, 'stumble'), 0);
    assert.equal(count(meet(bush).types, 'stumble'), 1);
  });
  test('cair nas costas de um bicho dá impulso; trombar de lado só atrapalha', () => {
    for (const species of Object.keys(g.ANIMALS)) {
      const animal = { ...itemAt(species, 20), height: 0 },
        above = run(worldWith({ items: [animal], hero: { x: 26, y: 52, vy: -300, grounded: false } }), undefined, {
          seconds: 0.4,
        });
      assert.equal(count(above.types, 'bounce'), 1, species);
      assert.equal(above.world.tally.bounces, 1);
      const beside = meet({ ...itemAt(species, 40), height: 0 });
      assert.equal(count(beside.types, 'bump'), 1, species);
      assert.equal(count(beside.types, 'stumble'), 0);
    }
  });
  test('o carcará derruba quem está em pé e passa por cima da bola', () => {
    const bird = itemAt('bird', 90);
    assert.equal(count(meet(bird).types, 'stumble'), 1);
    assert.equal(count(meet(bird, {}, hold('roll')).types, 'stumble'), 0);
  });
  test('o galho em brasa derruba e some', () => {
    const { types, world } = meet({ ...g.createBranch(50, 0), height: 30, vy: -20 });
    assert.equal(count(types, 'stumble'), 1);
    assert.equal(world.items.length, 0);
  });
  test('cada coletável dá os seus pontos e pequis, uma vez só', () => {
    for (const [kind, { points, pequis }] of Object.entries(g.TREATS)) {
      const { world, events } = run(
        worldWith({ items: [{ ...itemAt(kind, 0, FLAT, { height: 10 }), fleeing: false }], hero: { x: 0 } }),
        undefined,
        { seconds: 0.3 },
      );
      assert.equal(events.filter((event) => event.type === 'treat').length, 1, kind);
      assert.equal(world.bonus, points, kind);
      assert.equal(world.pequis, pequis, kind);
      assert.equal(world.tally[kind], 1, kind);
      assert.equal(world.items.length, kind === 'birdie' ? 1 : 0, kind);
    }
  });
  test('o passarinho foge quando o tatu chega perto e, salvo, vai embora voando', () => {
    const near = run(worldWith({ items: [itemAt('birdie', 60)] }), undefined, { seconds: 0.1 }).world.items[0];
    assert.equal(near.fleeing, true);
    const saved = run(worldWith({ items: [itemAt('birdie', 5)] }), undefined, { seconds: 1 }).world;
    assert.equal(saved.tally.birdie, 1);
    assert.ok(!saved.items[0] || saved.items[0].height > 100);
  });
  test('o faro puxa pequi, mas não o ovo de ema; e se guardam no máximo três ovos', () => {
    const pulled = (kind) => {
      const item = itemAt(kind, 45, FLAT, { height: 60 }),
        { world } = run(worldWith({ items: [item], skills: { nose: 5 }, hero: { vx: 0.1 } }), undefined, {
          seconds: 0.05,
        });
      return !world.items[0] || world.items[0].x !== item.x;
    };
    assert.equal(pulled('pequi'), true);
    assert.equal(pulled('bigEgg'), false);
    assert.equal(
      run(worldWith({ items: [itemAt('bigEgg', 0)], hero: { chances: 3 } }), undefined, { seconds: 0.2 }).world.hero
        .chances,
      3,
    );
  });
  test('o primeiro nível do faro já traz pequi que passaria sem encostar', () => {
    const caught = (nose) =>
      run(
        worldWith({ items: [itemAt('pequi', 160, FLAT, { height: 46 })], hero: { x: 0 }, skills: { nose } }),
        undefined,
        { seconds: 1 },
      ).world.tally.pequi ?? 0;
    assert.equal(caught(0), 0);
    assert.equal(caught(1), 1);
  });
  test('todo cacho de pequis se alcança com um pulo, sem habilidade nenhuma', () => {
    for (const stretch of g.STRETCHES.filter(({ steps }) =>
      steps.some(({ treats }) => [treats].flat().includes('bunch')),
    )) {
      let found = 0,
        reached = 0;
      for (let seed = 1; seed <= 8 && found < 3; seed++) {
        reseed(seed);
        const { x: end, height, pieces, spawns } = g.buildStretch(stretch, 0, 0),
          bunch = spawns.find(({ kind }) => kind === 'bunch');
        if (!bunch) continue;
        found++;
        const course = {
          pieces: [
            { x: -5000, length: 5000, from: 0, to: 0, shape: 'smooth' },
            ...pieces,
            { x: end, length: 200000, from: height, to: height, shape: 'smooth' },
          ],
          end: end + 200000,
          height,
          recent: [],
          spawns: [bunch],
          building: 1,
          stages: [{ from: 0, to: 190000 }],
        };
        for (let from = bunch.x - 220; from <= bunch.x; from += 10) {
          const { world } = run(
            worldWith({ course, hero: { x: from - 30, vx: g.paceAt(0) } }),
            (_, { hero }) => ({
              jumpPressed: hero.x >= from && hero.x < from + 4 && hero.grounded,
              jumpHeld: hero.x >= from,
            }),
            { seconds: 2, until: ({ hero }) => hero.x > bunch.x + 40 },
          );
          if (world.tally.bunch) {
            reached++;
            break;
          }
        }
      }
      assert.ok(found > 0 && reached === found, `${stretch.name}: ${reached} de ${found}`);
    }
  });
  test('nada disso altera o mundo recebido', () => {
    const freeze = (value) => {
      if (value && typeof value === 'object' && !Object.isFrozen(value) && !ArrayBuffer.isView(value)) {
        Object.freeze(value);
        Object.values(value).forEach(freeze);
      }
      return value;
    };
    reseed(5);
    let game = g.startRun(g.createGame(view, g.EMPTY_PROFILE), view);
    for (let i = 0; i < 1500; i++) {
      freeze(game);
      const { game: next, events } = g.stepGame(
        game,
        {
          ...IDLE,
          jumpPressed: i % 100 === 0,
          jumpHeld: i % 100 < 30,
          rollPressed: i % 100 === 60,
          rollHeld: i % 100 > 60,
        },
        view,
        STEP,
      );
      game = {
        ...next,
        effects: events.reduce((effects, event) => g.applyReaction(effects, event, next.world.hero), next.effects),
      };
    }
    assert.ok(game.time > 12);
  });
});

describe('tempo', () => {
  test('30, 60, 144 e 240 Hz dão a mesma fuga', () => {
    const results = [30, 60, 144, 240].map((rate) => {
      reseed(9);
      const steps = Math.ceil(1 / rate / CONFIG.time.maxStep),
        dt = 1 / rate / steps;
      let world = g.createWorld(view, g.abilitiesFrom({}), g.MODES[1]),
        peak = 0,
        pressed = false;
      for (let frame = 0; frame < rate * 6; frame++)
        for (let i = 0; i < steps; i++) {
          const press = !pressed && frame / rate >= 0.5;
          pressed ||= press;
          world = g.stepWorld(world, { ...IDLE, jumpPressed: press, jumpHeld: true }, view, dt).world;
          peak = Math.max(peak, world.hero.y);
        }
      return { x: world.hero.x, peak, fire: world.fire.x };
    });
    results.forEach((result) => {
      assert.ok(Math.abs(result.x - results[1].x) < results[1].x * 0.01, `${result.x}`);
      assert.ok(Math.abs(result.peak - results[1].peak) < 1.5);
      assert.ok(Math.abs(result.fire - results[1].fire) < 15);
    });
  });
  test('o dia passa por entardecer, noite e amanhecer sem saltos', () => {
    let previous = g.dayPhaseAt(0);
    const hours = new Set();
    for (let km = 0; km < 6; km += 0.002) {
      const phase = g.dayPhaseAt(km);
      assert.ok(phase >= previous && phase - previous < 0.05, `salto em ${km}`);
      hours.add(Math.floor(phase) % 4);
      previous = phase;
    }
    assert.deepEqual([...hours].sort(), [0, 1, 2, 3]);
  });
  test('o céu nunca volta no tempo, nem quando se recomeça de noite', () => {
    let game = g.startRun({ ...g.createGame(view, g.EMPTY_PROFILE), sky: { phase: 2.1, base: 0 } }, view),
      previous = 2.1;
    for (let i = 0; i < 600; i++) {
      game = g.stepGame(game, IDLE, view, STEP).game;
      assert.ok(game.sky.phase >= previous);
      previous = game.sky.phase;
    }
    assert.ok(previous >= 4 && previous < 4.3, `${previous}`);
  });
  test('ao voltar da pausa há um respiro antes de o mundo andar', () => {
    let game = { ...g.startRun(g.createGame(view, g.EMPTY_PROFILE), view), resume: CONFIG.pause.resumeDelay };
    const { x } = game.world.hero;
    for (let time = 0; time < CONFIG.pause.resumeDelay - 0.05; time += STEP)
      game = g.stepGame(game, IDLE, view, STEP).game;
    assert.equal(game.world.hero.x, x);
    for (let i = 0; i < 30; i++) game = g.stepGame(game, IDLE, view, STEP).game;
    assert.ok(game.world.hero.x > x);
  });
});

describe('efeitos', () => {
  const samples = {
    treat: Object.keys(g.TREATS).map((treat) => ({ treat, at: { x: 0, y: 0 }, points: 1 })),
    smash: [{ at: { x: 0, y: 0 } }],
    ember: [{ at: { x: 0, y: 0 } }],
    vereda: [{ stage: 1 }],
    achievement: [{ name: 'X' }],
    land: [{ hard: true }, { hard: false }],
  };
  const every = Object.keys(g.REACTIONS).flatMap((type) =>
    (samples[type] ?? [{}]).map((extra) => ({ type, ...extra })),
  );
  test('toda reação toca um som que existe', () => {
    for (const event of every) {
      const { sound } = g.REACTIONS[event.type],
        name = typeof sound === 'function' ? sound({ event }) : sound;
      if (name) assert.ok(g.SOUNDS[name], `${event.type}: ${name}`);
    }
  });
  test('partículas e etiquetas têm teto', () => {
    let effects = g.createEffects();
    for (let i = 0; i < 30; i++) for (const event of every) effects = g.applyReaction(effects, event, g.createHero());
    assert.ok(effects.particles.length <= CONFIG.effects.maxParticles && effects.labels.length <= 12);
  });
});
