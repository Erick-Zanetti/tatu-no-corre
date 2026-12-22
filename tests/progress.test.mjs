import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { g, plain, view, courseOf, worldWith, itemAt, run, STEP, IDLE } from './support/kit.mjs';
import { loadGame } from './support/load.mjs';
const { EMPTY_PROFILE, SKILLS, SKILL_PRICES, OUTFITS, ACHIEVEMENTS, CONFIG } = g;
const rich = { ...EMPTY_PROFILE, pequis: 99999 };
const pieces = Object.entries(OUTFITS).flatMap(([slot, items]) =>
  Object.entries(items).map(([id, item]) => ({ slot, id, ...item })),
);

describe('habilidades', () => {
  test('comprar desconta o preço, sobe um nível e para no máximo', () => {
    for (const { id } of SKILLS) {
      let profile = rich;
      for (const [level, price] of SKILL_PRICES.entries()) {
        const next = g.buySkill(profile, id);
        assert.equal(next.pequis, profile.pequis - price);
        assert.equal(next.skills[id], level + 1);
        profile = next;
      }
      assert.equal(g.nextSkillPrice(profile, id), null);
      assert.equal(g.buySkill(profile, id), profile);
    }
  });
  test('sem pequis suficientes nada muda', () => {
    const poor = { ...EMPTY_PROFILE, pequis: SKILL_PRICES[0] - 1 };
    assert.equal(g.buySkill(poor, 'pace'), poor);
  });
  test('cada nível melhora de verdade o que promete', () => {
    const better = {
      pace: (a, b) => b.pace > a.pace,
      burst: (a, b) => b.acceleration > a.acceleration,
      leap: (a, b) => b.jump > a.jump,
      shell: (a, b) => b.speedKept > a.speedKept && b.smashSpeed < a.smashSpeed,
      nose: (a, b) => b.magnet > a.magnet,
    };
    for (const { id } of SKILLS)
      for (let level = 1; level <= SKILL_PRICES.length; level++)
        assert.ok(better[id](g.abilitiesFrom({ [id]: level - 1 }), g.abilitiesFrom({ [id]: level })), `${id} ${level}`);
  });
  test('a pontuação tem 5 dígitos com zeros à esquerda', () => {
    assert.equal(g.formatScore(0), '00000');
    assert.equal(g.formatScore(123), '00123');
  });
});

describe('guarda-roupa', () => {
  test('há pelo menos 9 cores, 9 enfeites de pescoço e 8 chapéus, com nomes diferentes', () => {
    const size = (slot) => Object.keys(OUTFITS[slot]).length;
    assert.ok(size('color') >= 9 && size('neck') >= 9 && size('hat') >= 8);
    for (const slot of Object.keys(OUTFITS)) {
      const names = Object.values(OUTFITS[slot]).map(({ name }) => name);
      assert.equal(new Set(names).size, names.length);
    }
  });
  test('toda peça se consegue de um jeito só: já vem, custa pequis ou é prêmio', () => {
    for (const { slot, id, price } of pieces) {
      const ways = [EMPTY_PROFILE.owned.includes(`${slot}:${id}`), price > 0, Boolean(g.rewardedBy(slot, id))];
      assert.equal(ways.filter(Boolean).length, 1, `${slot}:${id} ${ways}`);
    }
  });
  test('comprar veste e desconta; depois disso trocar é de graça', () => {
    const { slot, id, price } = pieces.find((piece) => piece.price > 0),
      bought = g.chooseOutfit(rich, slot, id);
    assert.equal(bought.pequis, rich.pequis - price);
    assert.equal(bought.wearing[slot], id);
    const back = g.chooseOutfit(bought, slot, EMPTY_PROFILE.wearing[slot]),
      again = g.chooseOutfit(back, slot, id);
    assert.equal(again.pequis, bought.pequis);
    assert.equal(again.wearing[slot], id);
  });
  test('prêmio não se compra, e sem pequis não se leva', () => {
    const prize = pieces.find(({ slot, id }) => g.rewardedBy(slot, id)),
      sold = pieces.find((piece) => piece.price > 0);
    assert.equal(g.chooseOutfit(rich, prize.slot, prize.id), rich);
    assert.equal(g.chooseOutfit(EMPTY_PROFILE, sold.slot, sold.id), EMPTY_PROFILE);
  });
});

describe('conquistas', () => {
  test('toda conquista dá uma peça que existe, e nenhuma peça é prêmio de duas', () => {
    const prizes = ACHIEVEMENTS.flatMap(({ id, reward }) => {
      const entries = Object.entries(reward);
      assert.equal(entries.length, 1, id);
      const [slot, item] = entries[0];
      assert.ok(OUTFITS[slot][item], id);
      return [`${slot}:${item}`];
    });
    assert.equal(new Set(prizes).size, prizes.length);
  });
  test('sai na hora em que a meta é batida, uma vez só, e entrega o prêmio', () => {
    for (const goal of ACHIEVEMENTS) {
      const before = { [goal.stat]: goal.goal - 1 },
        reached = { [goal.stat]: goal.goal };
      assert.equal(
        g.newAchievements(EMPTY_PROFILE, before).some(({ id }) => id === goal.id),
        false,
        goal.id,
      );
      assert.ok(
        g.newAchievements(EMPTY_PROFILE, reached).some(({ id }) => id === goal.id),
        goal.id,
      );
      const granted = g.grantAchievement(EMPTY_PROFILE, goal),
        [slot, item] = Object.entries(goal.reward)[0];
      assert.ok(granted.owned.includes(`${slot}:${item}`));
      assert.equal(
        g.newAchievements(granted, reached).some(({ id }) => id === goal.id),
        false,
      );
    }
  });
  test('metas de uma fuga só não somam fugas diferentes; as outras somam', () => {
    const one = ACHIEVEMENTS.find(({ best }) => best),
      many = ACHIEVEMENTS.find(({ best, goal }) => !best && goal > 1),
      half = (goal) => ({ [goal.stat]: Math.ceil(goal.goal / 2) });
    assert.equal(
      g.achievementProgress(one, { ...EMPTY_PROFILE, bests: half(one), totals: half(one) }, half(one)),
      Math.ceil(one.goal / 2),
    );
    assert.ok(g.achievementProgress(many, { ...EMPTY_PROFILE, totals: half(many) }, half(many)) >= many.goal);
  });
  test('o texto da conquista fala o mesmo número da meta', () => {
    for (const { info, goal, scale = 1, id } of ACHIEVEMENTS)
      if (goal / scale > 1) assert.ok(info.includes(String(goal / scale)), `${id}: ${info}`);
  });
});

describe('fim da fuga', () => {
  const world = (extra) => ({
    ...g.createGame(view, EMPTY_PROFILE).world,
    score: 900,
    pequis: 40,
    tally: { worm: 7, veredas: 3, topSpeed: 500 },
    ...extra,
  });
  test('soma totais, guarda as melhores marcas e os pequis', () => {
    const first = g.bankRun(EMPTY_PROFILE, world()),
      second = g.bankRun(first, world({ score: 300, tally: { worm: 2, veredas: 1, topSpeed: 610 } }));
    assert.equal(second.totals.worm, 9);
    assert.equal(second.bests.veredas, 3);
    assert.equal(second.bests.topSpeed, 610);
    assert.equal(second.bests.score, 900);
    assert.equal(second.pequis, 80);
  });
  test('cada modo tem o seu recorde e o seu peso em pequis', () => {
    const [calm, normal, wild] = g.MODES,
      after = g.bankRun(g.bankRun(EMPTY_PROFILE, world({ mode: calm })), world({ mode: wild, score: 200 }));
    assert.equal(g.highScoreOf(after, calm.id), 900);
    assert.equal(g.highScoreOf(after, wild.id), 200);
    assert.equal(g.highScoreOf(after, normal.id), 0);
    const earned = g.MODES.map((mode) => g.earnedPequis(world({ mode })));
    assert.ok(earned[0] < earned[1] && earned[1] < earned[2]);
    assert.equal(earned[1], 40);
  });
  test('recorde novo só quando passa do anterior', () => {
    const game = g.startRun(g.createGame(view, EMPTY_PROFILE), view),
      finish = (score, profile = EMPTY_PROFILE) => g.finishRun({ ...game, profile, world: world({ score }) });
    assert.equal(finish(10).newRecord, true);
    assert.equal(finish(900, finish(900).profile).newRecord, false);
    assert.equal(finish(0).newRecord, false);
  });
});

describe('progresso salvo', () => {
  const KEY = CONFIG.storage.profile,
    load = (text) => {
      const { readProfile, game, currentScreen } = loadGame(['readProfile', 'game', 'currentScreen'], {
        storage: new Map([[KEY, text]]),
      });
      return { profile: plain(readProfile()), game, currentScreen };
    };
  test('vai e volta igual', () => {
    const profile = {
      ...g.grantAchievement(g.chooseOutfit(g.buySkill(rich, 'leap'), 'color', 'coral'), ACHIEVEMENTS[0]),
      totals: { worm: 12 },
      bests: { score: 77 },
      highScores: { brisa: 77 },
      mode: 'brisa',
    };
    const { profile: back } = load(JSON.stringify(profile));
    assert.deepEqual(back, {
      ...plain(profile),
      skills: { ...Object.fromEntries(SKILLS.map(({ id }) => [id, 0])), leap: 1 },
    });
  });
  test('dado estragado vira um progresso válido em vez de quebrar o jogo', () => {
    const broken = [
      '',
      'null',
      '[]',
      '"x"',
      '42',
      '{',
      '{"pequis":"abc"}',
      '{"pequis":-5,"skills":{"pace":99,"leap":-3,"voo":4}}',
      '{"owned":["color:nada",5,null,"x",{}],"wearing":{"color":"nada","hat":"crown"}}',
      '{"done":"tudo","totals":[1,2],"bests":null,"highScores":7}',
      '{"mode":"tufao","done":["x",3]}',
      '{"wearing":null,"owned":null,"skills":null}',
    ];
    for (const text of broken) {
      const { profile } = load(text),
        where = `com ${text}`;
      assert.ok(Number.isInteger(profile.pequis) && profile.pequis >= 0, where);
      assert.ok(
        g.MODES.some(({ id }) => id === profile.mode),
        where,
      );
      for (const slot of Object.keys(OUTFITS)) {
        assert.ok(OUTFITS[slot][profile.wearing[slot]], where);
        assert.ok(profile.owned.includes(`${slot}:${profile.wearing[slot]}`), where);
      }
      for (const { id } of SKILLS)
        assert.ok(
          profile.skills[id] === undefined || (profile.skills[id] >= 0 && profile.skills[id] <= SKILL_PRICES.length),
          where,
        );
    }
  });
  test('sobrevive a localStorage bloqueado', () => {
    const blocked = loadGame(['storage', 'game', 'saveProfile'], { brokenStorage: true });
    assert.equal(blocked.storage.read('x', 7), 7);
    assert.doesNotThrow(() => blocked.saveProfile(EMPTY_PROFILE));
    assert.equal(blocked.game.state, 'MENU');
  });
});

describe('menus', () => {
  const start = g.createGame(view, rich),
    act = (game, action) => g.reduceMenu(game, action, view);
  test('abrir e voltar, com o visual sempre começando pelo que está vestido', () => {
    const looking = act(act(start, { type: 'open', screen: 'wardrobe' }).game, {
      type: 'browse',
      slot: 'hat',
      id: 'straw',
    }).game;
    assert.equal(looking.ui.browse.hat, 'straw');
    assert.equal(looking.profile.wearing.hat, 'none', 'experimentar não veste');
    const again = act(act(looking, { type: 'open', screen: 'title' }).game, { type: 'open', screen: 'wardrobe' }).game;
    assert.equal(again.ui.browse.hat, 'none');
  });
  test('comprar pelo provador veste e toca o som de compra; sem pequis, o de recusa', () => {
    const looking = act(start, { type: 'browse', slot: 'hat', id: 'straw' }).game,
      bought = act(looking, { type: 'buyOutfit', slot: 'hat' });
    assert.equal(bought.game.profile.wearing.hat, 'straw');
    assert.equal(bought.sound, 'buy');
    const poor = act({ ...looking, profile: EMPTY_PROFILE }, { type: 'buyOutfit', slot: 'hat' });
    assert.equal(poor.sound, 'denied');
    assert.equal(poor.game.profile, EMPTY_PROFILE);
    assert.equal(act({ ...start, profile: EMPTY_PROFILE }, { type: 'buySkill', id: 'pace' }).sound, 'denied');
  });
  test('o segundo clique de um clique duplo em TOCA não compra nada; depois disso, compra', () => {
    const over = g.finishRun(g.startRun(start, view));
    for (const from of [start, over])
      for (const action of [
        { type: 'buySkill', id: 'leap' },
        { type: 'buyOutfit', slot: 'hat' },
      ]) {
        const open = act(from, { type: 'open', screen: 'skills' }).game,
          den = { ...open, ui: { ...open.ui, browse: { ...open.ui.browse, hat: 'straw' } } },
          early = act({ ...den, time: den.time + 0.2 }, action);
        assert.equal(early.game.profile, den.profile);
        assert.equal(early.sound, undefined);
        const later = act({ ...den, time: den.time + 0.6 }, action);
        assert.ok(later.game.profile.pequis < den.profile.pequis);
        assert.equal(later.sound, 'buy');
      }
  });
  test('o provador diz quanto falta, no singular quando é um só', () => {
    const { price } = g.OUTFITS.hat.straw,
      detail = (pequis) => g.outfitStatus({ ...EMPTY_PROFILE, pequis }, 'hat', 'straw').detail;
    assert.deepEqual([price - 2, price - 1, price].map(detail), ['FALTAM 2 PEQUIS', 'FALTA 1 PEQUI', 'PODE COMPRAR']);
  });
  test('o modo dá a volta na lista', () => {
    let game = start;
    const seen = [game.profile.mode];
    for (let i = 0; i < 3; i++) {
      game = act(game, { type: 'mode', step: 1 }).game;
      seen.push(game.profile.mode);
    }
    assert.equal(new Set(seen).size, 3);
    assert.equal(seen[3], seen[0]);
  });
  test('sair do fim de jogo para a toca recomeça o cenário do zero', () => {
    const over = g.finishRun({
        ...g.startRun(start, view),
        world: { ...start.world, hero: { ...start.world.hero, x: 5000 } },
      }),
      den = act(over, { type: 'open', screen: 'skills' }).game;
    assert.equal(den.state, 'MENU');
    assert.equal(den.world.hero.x, 0);
    assert.equal(den.effects.particles.length, 0);
  });
});

describe('dicas', () => {
  const HILL = courseOf({ length: 700 }, { length: 180, rise: -50 }, { length: 900 }),
    CLIFF = courseOf({ length: 700 }, { length: 18, rise: -60, shape: 'cliff' }, { length: 900 });
  // corre com o mundo pedido e anota cada dica: por quanto tempo e em que ponto apareceu
  const watch = (world, { profile = EMPTY_PROFILE, seconds = 4.5, effects = {} } = {}) => {
    let game = g.startRun(g.createGame(view, profile), view);
    game = { ...game, world, effects: { ...game.effects, ...effects } };
    const seen = {};
    for (let t = 0; t < seconds; t += STEP) {
      game = g.stepGame(game, IDLE, view, STEP).game;
      const { tip } = game.effects;
      if (tip) {
        seen[tip.text] ??= {
          from: game.world.hero.x,
          gap: Math.min(...game.world.items.map((item) => item.x - game.world.hero.x)),
          time: 0,
        };
        seen[tip.text].time += STEP;
      }
    }
    return seen;
  };
  test('a da descida aparece antes dela e fica tempo de ler', () => {
    const { 'ROLE NA DESCIDA!': tip } = watch(worldWith({ course: HILL, hero: { x: 0 } }));
    assert.ok(tip, 'não apareceu');
    assert.ok(tip.from < 700, `só em ${tip.from}`);
    assert.ok(tip.time >= CONFIG.tips.minTime, `${tip.time} s`);
  });
  test('a da descida some depois de um morro rolado inteiro, e não por só correr', () => {
    const course = courseOf({ length: 250 }, { length: 190, rise: 60 }, { length: 290, rise: -60 }, { length: 600 }),
      top = (input) =>
        run(worldWith({ course, hero: { x: 0, vx: g.paceAt(0) } }), input, {
          seconds: 5,
          until: ({ hero }) => hero.x > 900,
        }).world.tally;
    const { learned } = g.TIPS.find(({ text }) => text === 'ROLE NA DESCIDA!');
    assert.equal(learned(top((_, { hero }) => ({ rollHeld: hero.x > 440 && hero.x < 730 }))), true);
    assert.equal(learned(top()), false);
  });
  test('barranco não é descida para rolar', () => {
    assert.deepEqual(plain(watch(worldWith({ course: CLIFF, hero: { x: 0 } }))), {});
  });
  test('a do bicho aparece com ele ainda longe', () => {
    const seen = watch(worldWith({ hero: { x: 0 }, items: [itemAt('tamandua', 600)] }), { seconds: 2 });
    assert.ok(seen['QUIQUE NAS COSTAS!']?.gap > 280, JSON.stringify(seen));
  });
  test('some assim que o jogador faz o que ela pede, e não volta', () => {
    const near = worldWith({ hero: { x: 0 }, items: [itemAt('tamandua', 200)] });
    let game = { ...g.startRun(g.createGame(view, EMPTY_PROFILE), view), world: near };
    game = g.stepGame(game, IDLE, view, STEP).game;
    assert.ok(game.effects.tip);
    game = g.stepGame({ ...game, world: { ...game.world, tally: { bounces: 1 } } }, IDLE, view, STEP).game;
    assert.equal(game.effects.tip, null);
    assert.deepEqual(plain(watch(near, { profile: { ...EMPTY_PROFILE, bests: { bounces: 1 } }, seconds: 0.5 })), {});
  });
  test('espera a vez quando há um aviso grande na tela', () => {
    assert.deepEqual(
      plain(
        watch(worldWith({ course: HILL, hero: { x: 560 } }), {
          effects: { banner: { text: 'CORRE!', detail: '', life: 9, age: 0 } },
          seconds: 0.5,
        }),
      ),
      {},
    );
  });
});
