// Menus, dicas, avisos de conquista e efeitos: o que o jogo mostra e toca em cada acontecimento.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readdirSync, readFileSync } from 'node:fs';
import { boot, SCREENS } from '../tools/cam.mjs';
const load = (screen = 'desktop') => {
  const app = boot(SCREENS[screen]);
  return {
    ...app,
    call: (work, ...args) => {
      app.context.__args = args;
      return app.run(`(${work})(...__args)`);
    },
  };
};
const app = load(),
  g = app.run(
    '({ CONFIG, STATE, LEVELS, REFUGE, MODES, OUTFITS, EMPTY_PROFILE, TIPS, REACTIONS, TREATS, view, createGame, startRun, finishRun, finishLevel, reduceMenu, stepGame, applyReaction, createEffects, createHero, outfitStatus, sound })',
  ),
  plain = (value) => JSON.parse(JSON.stringify(value));
const rich = { ...g.EMPTY_PROFILE, pequis: 9000 },
  start = g.createGame(g.view, rich),
  act = (game, action) => g.reduceMenu(game, action, g.view),
  IDLE = { move: 0, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false };

describe('menus', () => {
  test('abrir e voltar, com o visual sempre começando pelo que está vestido', () => {
    const looking = act(act(start, { type: 'open', screen: 'wardrobe' }).game, {
      type: 'browse',
      slot: 'hat',
      id: 'straw',
    }).game;
    assert.equal(looking.ui.browse.hat, 'straw');
    assert.equal(looking.profile.wearing.hat, 'none', 'experimentar não veste');
    assert.equal(
      act(act(looking, { type: 'open', screen: 'title' }).game, { type: 'open', screen: 'wardrobe' }).game.ui.browse
        .hat,
      'none',
    );
  });
  test('comprar veste e toca o som de compra; sem pequis, o de recusa', () => {
    const looking = act(start, { type: 'browse', slot: 'hat', id: 'straw' }).game,
      bought = act(looking, { type: 'buyOutfit', slot: 'hat' });
    assert.equal(bought.game.profile.wearing.hat, 'straw');
    assert.equal(bought.sound, 'buy');
    const poor = act({ ...looking, profile: g.EMPTY_PROFILE }, { type: 'buyOutfit', slot: 'hat' });
    assert.equal(poor.sound, 'denied');
    assert.equal(poor.game.profile, g.EMPTY_PROFILE);
    assert.equal(act({ ...start, profile: g.EMPTY_PROFILE }, { type: 'buySkill', id: 'pace' }).sound, 'denied');
  });
  test('o segundo clique de um clique duplo que abre a toca não compra nada; depois disso, compra', () => {
    for (const from of [start, g.finishRun(g.startRun(start, g.view))])
      for (const action of [
        { type: 'buySkill', id: 'leap' },
        { type: 'buyOutfit', slot: 'hat' },
      ]) {
        const opened = act(from, { type: 'open', screen: 'skills' }).game,
          den = { ...opened, ui: { ...opened.ui, browse: { ...opened.ui.browse, hat: 'straw' } } },
          early = act({ ...den, time: den.time + 0.2 }, action);
        assert.equal(early.game.profile, den.profile);
        assert.equal(early.sound, undefined);
        const later = act({ ...den, time: den.time + 0.6 }, action);
        assert.ok(later.game.profile.pequis < den.profile.pequis);
        assert.equal(later.sound, 'buy');
      }
  });
  test('o provador diz quanto falta, no singular quando é um só', () => {
    const { price } = g.OUTFITS.hat.straw;
    assert.deepEqual(
      [price - 2, price - 1, price].map(
        (pequis) => g.outfitStatus({ ...g.EMPTY_PROFILE, pequis }, 'hat', 'straw').detail,
      ),
      ['FALTAM 2 PEQUIS', 'FALTA 1 PEQUI', 'PODE COMPRAR'],
    );
  });
  test('cada modo é escolhido pelo botão dele, e continua escolhido', () => {
    for (const { id } of g.MODES) {
      const { game, sound } = act({ ...start, screen: 'map' }, { type: 'mode', id });
      assert.equal(game.profile.mode, id);
      assert.equal(sound, 'click');
      assert.equal(g.startRun(game, g.view).profile.mode, id);
    }
  });
  test('no mapa, olhar uma fase mostra o lugar dela ao fundo, depois que o tatuzinho chega lá', () => {
    const levels = Object.fromEntries(
      g.LEVELS.map(({ id }) => [
        id,
        {
          done: 1,
          best: 0,
          time: 60,
          eggs: [false, false, false],
          seen: [false, false, false],
          clean: false,
          modes: [],
        },
      ]),
    );
    const home = g.createGame(g.view, { ...rich, levels }, 0),
      map = act(home, { type: 'open', screen: 'map' }).game,
      wanted = map.ui.level === 1 ? 2 : 1,
      look = act(map, { type: 'lookLevel', level: wanted }).game;
    assert.equal(look.world.level.id, map.world.level.id, 'a caminho, o cenário ainda é o de antes');
    let game = look;
    for (let t = 0; t < 4; t += 1 / 60) game = g.stepGame(game, IDLE, g.view, 1 / 60).game;
    assert.equal(game.world.level.id, g.LEVELS[wanted].id);
    assert.equal(game.index, wanted);
    assert.equal(game.state, g.STATE.MENU);
  });
  test('fase nova entra se abrindo em volta do tatu; tentar de novo é na hora', () => {
    const run = g.startRun(start, g.view);
    assert.equal(run.opens, true, 'vindo do mapa');
    assert.equal(g.startRun(g.finishLevel(run), g.view, 1).opens, true, 'vindo da fase anterior');
    assert.equal(g.startRun({ ...run, stateTime: 3 }, g.view).opens, false, 'recomeço no meio');
    assert.equal(g.startRun(run, g.view).opens, true, 'recomeço antes de ela se abrir');
    assert.equal(g.startRun(g.finishRun(run), g.view).opens, false, 'depois de o fogo alcançar');
    const covered = (time) =>
      app.call((at) => {
        game = { ...startRun(createGame(view, EMPTY_PROFILE), view), stateTime: at };
        const frame = new Raster(view.width, view.height);
        if (isOpening(game)) drawIris(frame, view, game);
        return frame.pixels.filter(Boolean).length / frame.pixels.length;
      }, time);
    const shares = [0, 0.2, 0.4, g.CONFIG.effects.openTime].map(covered);
    assert.ok(shares[0] > 0.95 && shares[0] < 1, `${shares}`);
    assert.ok(shares[1] < shares[0] && shares[2] < shares[1], `${shares}`);
    assert.equal(shares[3], 0);
  });
  test('sair do fim de jogo para outra tela recomeça o cenário do zero', () => {
    const run = g.startRun(start, g.view),
      over = g.finishRun({ ...run, world: { ...run.world, hero: { ...run.world.hero, x: 5000 } } }),
      den = act(over, { type: 'open', screen: 'skills' }).game;
    assert.equal(den.state, g.STATE.MENU);
    assert.equal(den.world.hero.x, start.world.hero.x);
    assert.equal(den.effects.particles.length, 0);
  });
});

describe('dicas', () => {
  // Passa "seconds" com o tatu parado nesse ponto da fase 1 e diz quais dicas apareceram
  const watch = (x, { bests = {}, tally = {}, seconds = 1, hero = {}, effects = {} } = {}) =>
    app.call(
      (at, extra, time) => {
        let run = startRun(
          createGame(view, { ...EMPTY_PROFILE, bests: { ...EMPTY_PROFILE.bests, ...extra.bests } }),
          view,
          0,
        );
        const y = floorAt(run.world.ground, at, 400),
          seen = {};
        run = {
          ...run,
          world: {
            ...run.world,
            items: run.world.items.filter(({ kind }) => kind !== 'sign'),
            hero: { ...run.world.hero, x: at, y, ...extra.hero },
            tally: { ...run.world.tally, ...extra.tally },
          },
          effects: { ...run.effects, ...extra.effects },
        };
        for (let t = 0; t < time; t += 1 / 120) {
          run = stepGame(
            run,
            { move: 0, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false },
            view,
            1 / 120,
          ).game;
          const { tip } = run.effects;
          if (tip) seen[tip.text] = (seen[tip.text] ?? 0) + 1 / 120;
        }
        return seen;
      },
      x,
      { bests, tally, hero, effects },
      seconds,
    );
  const mound = app.run(
      'createWorld(LEVELS[0], view, abilitiesFrom({}), MODES[0]).items.find(({ breakable, x }) => breakable && x > 2000).x',
    ),
    known = Object.fromEntries(
      [
        'smashes',
        'bounces',
        'digs',
        'swims',
        'vines',
        'climbs',
        'dives',
        'crawls',
        'jumps',
        'rolls',
        'backs',
        'lefts',
        'leaps',
        'heaves',
        'strokes',
      ].map((name) => [name, 5]),
    );
  test('a que ensina a quebrar aparece perto de um cupinzeiro, fica tempo de ler e some para quem já sabe', () => {
    const seen = watch(mound - 120, {
        bests: { ...known, smashes: 0, topSpeed: 900 },
        seconds: g.CONFIG.tips.minTime + 0.5,
      }),
      [[text, time] = []] = Object.entries(seen);
    assert.match(text ?? '', /QUEBRA/);
    assert.ok(time >= g.CONFIG.tips.minTime, `${time} s`);
    assert.deepEqual(plain(watch(mound - 120, { bests: { ...known, topSpeed: 900 } })), {});
  });
  test('espera a vez quando há um aviso grande na tela', () =>
    assert.deepEqual(
      plain(
        watch(mound - 120, {
          bests: { ...known, smashes: 0, topSpeed: 900 },
          effects: { banner: { text: 'CORRE!', detail: '', life: 9, age: 0 } },
        }),
      ),
      {},
    ));
  // As falas do alto, na ordem, de quem para "still" segundos na largada da fase 1 e depois corre para a direita até "x"
  const heard = (still, to) =>
    plain(
      app.call(
        (wait, end) => {
          let run = startRun(createGame(view, EMPTY_PROFILE), view, 0);
          const list = [];
          for (let t = 0; run.world.hero.x < end && t < 20; t += 1 / 120) {
            run = stepGame(
              run,
              { move: t < wait ? 0 : 1, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false },
              view,
              1 / 120,
            ).game;
            const { tip } = run.effects;
            if (tip?.text && tip.text !== list.at(-1)?.text)
              list.push({
                text: tip.text,
                keys: tip.keys,
                x: Math.round(run.world.hero.x),
                isSign: Boolean(tip.isSign),
              });
          }
          return list;
        },
        still,
        to,
      ),
    );
  test('na largada da fase 1, quem ainda não se mexeu lê o que há para fazer e com que teclas', () => {
    const [first] = heard(1, 750);
    assert.ok(first?.isSign, JSON.stringify(first));
    assert.match(first.text, /TRÊS OVOS/);
    assert.equal(first.keys, '←→');
    assert.ok(first.x <= g.LEVELS[0].start.x);
  });
  test('a de pular chega antes do primeiro obstáculo, mesmo que outra fala ainda esteja no alto', () => {
    const first = app.run(
      "createWorld(LEVELS[0], view, abilitiesFrom({}), MODES[0]).items.filter(({ kind, x }) => kind === 'obstacle' && x > LEVELS[0].start.x).sort((a, b) => a.x - b.x)[0].x",
    );
    for (const still of [0, 1, 6]) {
      const jump = heard(still, first).find(({ text }) => /PULAR/.test(text));
      assert.ok(jump && jump.x < first - 150, `parado ${still} s: ${JSON.stringify(jump)}`);
    }
  });
  test('não começa a dois passos de uma placa, que tomaria o lugar dela num piscar', () => {
    const last = (away, vx) =>
      app.call(
        (gap, speed) => {
          let run = startRun(createGame(view, EMPTY_PROFILE), view, 0);
          const { world } = run,
            x = 3000,
            sign = world.items.find(({ kind }) => kind === 'sign'),
            stone = world.items.find(({ kind }) => kind === 'obstacle'),
            y = floorAt(world.ground, 2620, 400);
          run = {
            ...run,
            world: {
              ...world,
              items: [
                { ...sign, x: 2620 + gap, height: y },
                { ...stone, x: 2620 + 200, height: y, breakable: false },
              ],
              hero: { ...world.hero, x: 2620, y, vx: speed },
            },
          };
          return (
            stepGame(
              run,
              { move: Math.sign(speed), jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false },
              view,
              1 / 120,
            ).game.effects.tip?.text ?? null
          );
        },
        away,
        vx,
      );
    assert.equal(last(200, 280), null);
    assert.match(last(900, 280), /PULAR/, 'placa longe não cala');
    assert.match(last(200, 0), /PULAR/, 'parado, dá tempo de ler');
  });
  test('toda dica tem texto, tecla e jeito de ser aprendida', () => {
    for (const { text, keys, learned, applies } of g.TIPS) {
      assert.ok(text && keys, text);
      assert.equal(text, text.toUpperCase());
      assert.equal(typeof learned({}), 'boolean', text);
      assert.equal(learned({}), false, `${text}: já nasce sabida`);
      assert.equal(typeof applies, 'function');
    }
    assert.equal(new Set(g.TIPS.map(({ text }) => text)).size, g.TIPS.length);
  });
});

describe('conquistas na hora certa', () => {
  const goal = app.run(
    `(() => { const list = ACHIEVEMENTS.map((one) => ({ one, profile: { ...EMPTY_PROFILE, totals: { ...EMPTY_PROFILE.totals, smashes: 100000 }, bests: { ...EMPTY_PROFILE.bests, topSpeed: 9000 } } })); return newAchievements(list[0].profile).map(({ id, name }) => ({ id, name })); })()`,
  );
  test('duas de uma vez são anunciadas as duas, uma vez só cada', () => {
    assert.ok(goal.length >= 2, 'quebrar coisas e correr muito valem uma conquista cada');
    const { said, done } = load().call(() => {
      game = startRun(
        createGame(view, {
          ...EMPTY_PROFILE,
          totals: { ...EMPTY_PROFILE.totals, smashes: 100000 },
          bests: { ...EMPTY_PROFILE.bests, topSpeed: 9000 },
        }),
        view,
        0,
      );
      const said = [];
      for (let i = 0; i < 90; i++) {
        advance(1 / 60);
        const text = document.getElementById('announcer').textContent;
        if (text !== said.at(-1)) said.push(text);
      }
      return { said: said.join(' | '), done: [...game.profile.done] };
    });
    for (const { name } of goal) assert.equal(said.split(name).length - 1, 1, `${name}: ${said}`);
    assert.equal(new Set(done).size, done.length);
  });
  test('a que se completa no instante em que o fogo alcança sai mesmo assim e fica salva', () => {
    const end = load().call(() => {
      game = startRun(
        createGame(view, { ...EMPTY_PROFILE, totals: { ...EMPTY_PROFILE.totals, smashes: 100000 } }),
        view,
        0,
      );
      game = { ...game, world: { ...game.world, started: true, fire: { x: game.world.hero.x } } };
      advance(1 / 60);
      return {
        over: game.state === STATE.GAME_OVER,
        done: game.profile.done.length,
        saved: readProfile().done.length,
        owned: game.profile.owned.length,
        twice: game.profile.owned.length - new Set(game.profile.owned).size,
      };
    });
    assert.equal(end.over, true);
    assert.ok(end.done >= 1);
    assert.equal(end.saved, end.done);
    assert.equal(end.twice, 0);
  });
});

describe('efeitos', () => {
  const hero = { ...g.createHero(), x: 200, y: 0 },
    at = { x: 210, y: 10 },
    samples = {
      treat: Object.keys(g.TREATS).map((treat) => ({ treat, points: 5 })),
      secret: [{ egg: { name: 'OVO' } }],
      start: [{ name: 'FASE', detail: '' }],
      achievement: [{ name: 'X' }],
      open: [{ quiet: true }, { quiet: false }],
      splash: [
        { speed: 20, liquid: 'water', level: 0 },
        { speed: 300, liquid: 'lava', level: 0 },
        { speed: 300, liquid: 'sand', level: 0 },
      ],
    };
  const each = Object.keys(g.REACTIONS).flatMap((type) =>
    (samples[type] ?? [{}]).map((extra) => ({ type, at, points: 5, hard: true, ...extra })),
  );
  test('toda reação toca um som que existe', () => {
    const known = new Set(app.run('Object.keys(SOUNDS)'));
    for (const event of each) {
      const { sound } = g.REACTIONS[event.type],
        asked = typeof sound === 'function' ? sound({ hero, event }) : sound,
        name = asked?.name ?? asked;
      if (name) assert.ok(known.has(name), `${event.type}: ${name}`);
    }
  });
  test('todo acontecimento que as regras produzem tem reação', () => {
    const src = new URL('../src/', import.meta.url),
      rules = readdirSync(src)
        .filter((name) => /^(09|10|11a|11d)/.test(name))
        .map((name) => readFileSync(new URL(name, src), 'utf8'))
        .join('\n');
    const types = new Set(
      [
        ...rules.matchAll(/events?[^\n]*?\{ type: '([a-zA-Z]+)'/g),
        ...rules.matchAll(/(?:^|[[?:(,] ?)\{ type: '([a-zA-Z]+)'/gm),
      ].map(([, type]) => type),
    );
    assert.ok(types.size > 15, [...types].join(' '));
    for (const type of types) assert.ok(g.REACTIONS[type], `falta a reação a "${type}"`);
  });
  test('partículas e etiquetas têm teto, e nada vira número inválido', () => {
    let effects = g.createEffects();
    for (let i = 0; i < 60; i++) for (const event of each) effects = g.applyReaction(effects, event, hero);
    assert.ok(effects.particles.length <= g.CONFIG.effects.maxParticles);
    assert.ok(effects.labels.length <= 12);
    for (const { x, y, vx, vy } of effects.particles) assert.ok([x, y, vx, vy].every(Number.isFinite));
  });
});
