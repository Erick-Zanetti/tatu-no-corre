// Pequis, habilidades, roupas, conquistas e o que fica salvo de cada fase.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const NAMES =
  'CONFIG, STATE, MODES, SKILLS, SKILL_PRICES, OUTFITS, ACHIEVEMENTS, EMPTY_PROFILE, LEVELS, EGGS_PER_LEVEL, abilitiesFrom, buySkill, nextSkillPrice, chooseOutfit, rewardedBy, newAchievements, grantAchievement, achievementProgress, goalOf, bankRun, earnedPequis, levelRecord, journeyTotals, isOpen, nextLevel, secretsFound, readProfile, saveProfile, createGame, startRun, finishRun, finishLevel, view, formatScore, EGG_STAGES, EGGS_IN_ALL, stageIndex';
const load = (saved) => {
  const storage = new Map(saved === undefined ? [] : [['tatu-no-corre:progresso', saved]]),
    { run } = boot(SCREENS.desktop, { storage });
  return { ...run(`({ ${NAMES} })`), storage, run };
};
const g = load(),
  { EMPTY_PROFILE, SKILLS, SKILL_PRICES, OUTFITS, ACHIEVEMENTS, LEVELS, CONFIG } = g,
  plain = (value) => JSON.parse(JSON.stringify(value));
const rich = { ...EMPTY_PROFILE, pequis: 99999 },
  pieces = Object.entries(OUTFITS).flatMap(([slot, items]) =>
    Object.entries(items).map(([id, item]) => ({ slot, id, ...item })),
  );
// Uma fase jogada até o fim, ou até o fogo alcançar
const played = (profile, { index = 0, eggs = [], escaped = true, clock = 40, ...extra } = {}) => {
  const game = g.startRun(g.createGame(g.view, profile), g.view, index);
  return (escaped ? g.finishLevel : g.finishRun)({
    ...game,
    world: {
      ...game.world,
      eggs,
      clock,
      furthest: 5000,
      bonus: 100,
      pequis: 40,
      tally: { worm: 7, topSpeed: 500 },
      ...extra,
    },
  });
};

describe('habilidades', () => {
  test('comprar desconta o preço, sobe um nível e para no máximo', () => {
    for (const { id } of SKILLS) {
      let profile = rich;
      for (const [level, price] of [...SKILL_PRICES].entries()) {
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
      burst: (a, b) => b.acceleration > a.acceleration && b.climb > a.climb,
      leap: (a, b) => b.jump > a.jump,
      shell: (a, b) => b.speedKept > a.speedKept && b.smashSpeed < a.smashSpeed,
      nose: (a, b) => b.magnet > a.magnet && b.sniff > a.sniff,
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
    const again = g.chooseOutfit(g.chooseOutfit(bought, slot, EMPTY_PROFILE.wearing[slot]), slot, id);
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
  test('a de estatística sai na hora em que a meta é batida, uma vez só, e entrega o prêmio', () => {
    for (const goal of ACHIEVEMENTS.filter(({ stat }) => stat)) {
      const before = { [goal.stat]: g.goalOf(goal) - 1 },
        reached = { [goal.stat]: g.goalOf(goal) },
        has = (profile, run) => g.newAchievements(profile, run).some(({ id }) => id === goal.id);
      assert.equal(has(EMPTY_PROFILE, before), false, goal.id);
      assert.ok(has(EMPTY_PROFILE, reached), goal.id);
      const granted = g.grantAchievement(EMPTY_PROFILE, goal),
        [slot, item] = Object.entries(goal.reward)[0];
      assert.ok(granted.owned.includes(`${slot}:${item}`));
      assert.equal(has(granted, reached), false);
    }
  });
  test('completar tudo com todos os ovos alcança as que contam fases e ovos', () => {
    const profile = [...g.EGG_STAGES].reduce(
      (sum, level) => played(sum, { index: g.stageIndex(level.id), eggs: [0, 1, 2], clock: 20 }).profile,
      EMPTY_PROFILE,
    );
    assert.equal(g.secretsFound(profile), g.EGGS_IN_ALL);
    for (const id of ['first', 'journey', 'secrets'])
      assert.ok(
        g.newAchievements(profile, {}).some((goal) => goal.id === id),
        id,
      );
  });
});

describe('o que fica de cada fase', () => {
  test('ovo secreto só fica salvo se chegar ao abrigo; senão, fica a lembrança de onde estava', () => {
    const lost = played(EMPTY_PROFILE, { eggs: [1], escaped: false }).profile,
      saved = played(lost, { eggs: [1] }),
      id = LEVELS[0].id;
    assert.deepEqual([...g.levelRecord(lost, id).eggs], [false, false, false]);
    assert.deepEqual([...g.levelRecord(lost, id).seen], [false, true, false]);
    assert.deepEqual([...g.levelRecord(saved.profile, id).eggs], [false, true, false]);
    assert.deepEqual([...saved.newEggs], [1]);
    assert.equal(played(saved.profile, { eggs: [1] }).newEggs.length, 0, 'ovo já salvo não é novo');
  });
  test('guarda a melhor marca e o menor tempo, e nunca piora', () => {
    const id = LEVELS[0].id,
      slow = played(EMPTY_PROFILE, { clock: 50 }),
      fast = played(slow.profile, { clock: 30 }),
      worse = played(fast.profile, { clock: 60, bonus: 0, furthest: 10 });
    const [a, b, c] = [slow, fast, worse].map(({ profile }) => g.levelRecord(profile, id));
    assert.ok(b.time < a.time && b.best > a.best);
    assert.equal(c.time, b.time);
    assert.equal(c.best, b.best);
    assert.equal(c.done, 3);
    assert.ok(fast.newRecord && !worse.newRecord);
  });
  test('perder não completa a fase, mas guarda o que se colheu, conforme o modo', () => {
    const { profile } = played(EMPTY_PROFILE, { escaped: false });
    assert.equal(g.levelRecord(profile, LEVELS[0].id).done, 0);
    assert.equal(profile.pequis, 40);
    assert.equal(profile.totals.worm, 7);
    assert.equal(profile.bests.topSpeed, 500);
    assert.equal(profile.totals.topSpeed, undefined);
    assert.equal(played({ ...EMPTY_PROFILE, mode: 'redemoinho' }, { escaped: false }).profile.pequis, 60);
  });
  test(
    'cada fase abre quando a anterior é completada, e a viagem continua de onde parou',
    { skip: LEVELS.length < 2 && 'só há uma fase' },
    () => {
      assert.ok(g.isOpen(EMPTY_PROFILE, 0) && !g.isOpen(EMPTY_PROFILE, 1));
      const { profile } = played(EMPTY_PROFILE);
      assert.ok(g.isOpen(profile, 1) && !g.isOpen(profile, 2));
      assert.equal(g.nextLevel(profile), 1);
      const all = LEVELS.reduce((sum, _, index) => played(sum, { index }).profile, EMPTY_PROFILE);
      assert.equal(g.nextLevel(all), LEVELS.length - 1);
    },
  );
});

describe('total da jornada', () => {
  test('soma os melhores pontos e tempos das fases da trilha; faltando o tempo de uma, não há tempo da jornada', () => {
    const all = LEVELS.reduce((sum, _, index) => played(sum, { index }).profile, EMPTY_PROFILE),
      records = LEVELS.map(({ id }) => g.levelRecord(all, id)),
      add = (field) => records.reduce((sum, record) => sum + record[field], 0);
    assert.deepEqual({ ...g.journeyTotals(all) }, { best: add('best'), time: add('time') });
    assert.ok(add('best') > 0 && add('time') > 0);
    const first = LEVELS[0].id,
      skipped = { ...all, levels: { ...all.levels, [first]: { ...all.levels[first], time: 0 } } };
    assert.equal(g.journeyTotals(skipped).time, 0);
    assert.equal(g.journeyTotals(EMPTY_PROFILE).best, 0);
  });
});

describe('progresso salvo', () => {
  test('o que se salva volta igual', () => {
    const { profile } = played(
      { ...rich, mode: 'brisa', skills: { pace: 2, burst: 0, leap: 1, shell: 0, nose: 3 } },
      { eggs: [0, 2] },
    );
    g.saveProfile(profile);
    const again = load(g.storage.get(CONFIG.storage.profile));
    assert.deepEqual(plain(again.readProfile()), plain(profile));
  });
  test('dado corrompido, de outra versão ou forjado não quebra o jogo', () => {
    const id = LEVELS[0].id,
      bad = [
        '',
        '{',
        'null',
        '7',
        '[]',
        '{"levels":7}',
        `{"levels":{"${id}":null}}`,
        `{"levels":{"${id}":{"done":-3,"eggs":"sim","time":"x"}},"skills":{"pace":99},"pequis":-5,"owned":"tudo","wearing":{"hat":"nada"},"mode":"moleza","done":["inventada"]}`,
        '{"levels":{"fase-que-nao-existe":{"done":1}},"highScores":{"ventania":900},"totals":{"veredas":3}}',
      ];
    for (const text of bad) {
      const profile = load(text).readProfile();
      assert.ok(profile.pequis >= 0 && profile.owned.length >= 3, text);
      assert.ok((profile.skills.pace ?? 0) <= SKILL_PRICES.length);
      assert.equal(g.levelRecord(profile, id).eggs.length, 3);
      assert.ok(g.createGame(g.view, profile).world.hero, text);
    }
  });
  test('nome que todo objeto já tem não passa por peça de roupa', () => {
    const { owned, wearing } = load(
      '{"owned":["neck:constructor","toString:id","hat:__proto__"],"wearing":{"neck":"constructor"}}',
    ).readProfile();
    assert.ok(!owned.some((key) => /constructor|toString|proto/.test(key)), [...owned].join());
    assert.equal(wearing.neck, EMPTY_PROFILE.wearing.neck);
  });
  test('o prêmio de uma conquista já feita está sempre no guarda-roupa, mesmo que na versão antiga ele fosse outro', () => {
    const { owned, done } = load(
      '{"done":["first","nose"],"owned":["neck:arara","hat:que-saiu-do-jogo"]}',
    ).readProfile();
    assert.deepEqual([...done], ['first', 'nose']);
    assert.ok(owned.includes('color:lua'));
    assert.equal(owned.filter((key) => key === 'neck:arara').length, 1);
    assert.ok(!owned.includes('hat:que-saiu-do-jogo'));
  });
  test('com o armazenamento cheio, o progresso entra no lugar dos fantasmas e das fitas', () => {
    const full = load(),
      { run, storage } = full,
      size = () => [...storage].reduce((sum, [key, value]) => sum + key.length + value.length, 0);
    run(
      "console.warn = () => {}; for (const mode of MODES) { ghostShelf.write('campo', mode.id, Array.from({ length: 900 }, (_, i) => ({ x: i * i % 97, y: i % 13, pose: 'run', facing: 1 }))); storage.write(CONFIG.storage.tapes + ':campo:' + mode.id, 'x'.repeat(900)); }",
    );
    const most = size() + 40,
      { setItem } = run('window.localStorage');
    run('window').localStorage.setItem = (key, value) => {
      if (size() - (storage.get(key)?.length ?? -key.length) + value.length > most)
        throw new Error('QuotaExceededError');
      setItem(key, value);
    };
    const { profile } = played(rich, { eggs: [0, 2] });
    full.saveProfile(profile);
    assert.equal(JSON.parse(storage.get(CONFIG.storage.profile) ?? 'null')?.pequis, profile.pequis);
    assert.deepEqual(plain(load(storage.get(CONFIG.storage.profile)).readProfile().levels), plain(profile.levels));
  });
});
