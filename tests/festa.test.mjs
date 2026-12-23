// O que o jogo responde fora da fuga: o carimbo dos selos, o não de quem não pode, a festa da compra e da conquista e a marca do que é novo.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { play, saved } from '../tools/passeio.mjs';
const games = new Map();
const fresh = (stages = 4, { device = 'desktop', ...extra } = {}) => {
  const key = JSON.stringify([stages, device, extra]),
    isNew = !games.has(key);
  if (isNew) {
    const p = play(device, { profile: stages === null ? null : saved(stages, false, extra) });
    p.run('globalThis.__first = game');
    games.set(key, p);
  }
  const p = games.get(key);
  if (!isNew) {
    p.run(
      "game = __first; input = NO_INPUT; speak('pt'); syncScenery(); exits.clear(); chosen = NOTHING_CHOSEN; usesKeys = null",
    );
    p.document.activeElement = p.document.body;
    p.pass(0.1);
  }
  p.sounds();
  return p;
};
const inRun = (p, index = 1) => {
  p.run(`beginRun(${index}); while (paintNextPicture(game.world.level.biome));`);
  p.pass(0.9);
  p.sounds();
  return p;
};
const screenOf = (p) =>
  p.run(
    'currentScreen({ view, game, clock: 1, muted: false, held: {} }).buttons.map(({ id, text, area, hasNews = false }) => ({ id, text, area, hasNews }))',
  );
const marked = (p) => [...screenOf(p)].filter(({ hasNews }) => hasNews).map(({ id }) => id);
const differs = (a, b) => !a.data.equals(b.data),
  RIGHT = 'ArrowRight',
  DOWN = 'ArrowDown',
  UP = 'ArrowUp';
// Só o que está dentro de uma área da foto, para a comparação não ver o tatu que respira nem a moldura que pulsa
const inside = ({ width, data }, { x, y, width: w, height: h }) => {
  const rows = [];
  for (let row = y; row < y + h; row++) rows.push(data.subarray((row * width + x) * 4, (row * width + x + w) * 4));
  return Buffer.concat(rows).toString('base64');
};

describe('selos', () => {
  test('cada selo novo carimba, e cada prêmio também, uma vez cada um, e nenhum soa como tropeço', () => {
    const p = inRun(fresh(1));
    p.arrive();
    p.pass(0.3);
    assert.ok(p.run('game.newBadges.length') > 0, 'esta chegada dá selos');
    const won = p.run('game.newBadges.length + prizesOf(game).length');
    p.sounds();
    p.pass(4);
    const heard = p.sounds();
    assert.equal(heard.filter((name) => name === 'stamp').length, won, heard.join());
    assert.ok(!heard.includes('bump'));
  });
  // Chega ao abrigo da fase 1 em "seconds", tendo feito antes "time" (em décimos; 0 é nunca ter chegado)
  const arriveIn = (p, seconds, time) => {
    p.run(
      `game = { ...game, profile: { ...game.profile, levels: { ...game.profile.levels, campo: { ...levelRecord(EMPTY_PROFILE, 'campo'), done: ${time ? 1 : 0}, time: ${time} } } } }`,
    );
    inRun(p, 0);
    p.run(`game = finishLevel({ ...game, world: { ...game.world, clock: ${seconds} } })`);
    return {
      badges: [...p.run('game.newBadges')],
      seal: () =>
        p.run(
          '(({ icon, under, isDone, press, name }) => ({ icon, under, isDone, isDown: press >= 0, name }))(revealed(game).seals[0])',
        ),
    };
  };
  const { par, gold } = fresh().run('(({ par, gold }) => ({ par, gold }))(levelAt(0))');
  test('quem já é ligeiro ganha o selo de ouro, que carimba por cima do outro', () => {
    const p = fresh(),
      { badges, seal } = arriveIn(p, gold - 0.2, par * 10 - 10);
    assert.ok(badges.includes('swift'));
    assert.deepEqual(
      { ...seal() },
      { icon: 'badgeSwiftGold', under: 'badgeSwift', isDone: true, isDown: false, name: 'OURO' },
    );
    p.pass(4);
    assert.ok(seal().isDown);
    assert.equal(p.sounds().filter((name) => name === 'stamp').length, badges.length + p.run('prizesOf(game).length'));
  });
  test('de primeira no tempo de ouro, carimba uma vez só', () => {
    const { badges, seal } = arriveIn(fresh(), gold - 0.2, 0);
    assert.equal(badges.filter((id) => id === 'swift').length, 1);
    assert.equal(seal().icon, 'badgeSwiftGold');
    assert.equal(seal().under, 'badgeSwiftBlank');
  });
  test('ligeiro sem chegar ao ouro: o selo é o de sempre, e a placa e o mapa passam a pedir o tempo de ouro', () => {
    const p = fresh(),
      { seal } = arriveIn(p, gold + 2, 0),
      asked = `ATÉ 0:${gold}`;
    assert.equal(seal().icon, 'badgeSwift');
    assert.deepEqual(
      { ...p.run('(({ name, note }) => ({ name, note }))(revealed(game).seals[0].next)') },
      { name: 'OURO', note: asked },
    );
    assert.ok(
      p
        .run("cluesOf([], sealFacts(levelAt(0), levelRecord(game.profile, 'campo'))).map(({ text }) => text)")
        .includes(`OURO: ${asked}`),
    );
  });
  test('quem já tem o de ouro não o ganha de novo, nem quando chega devagar', () => {
    const { badges, seal } = arriveIn(fresh(), par + 9, gold * 10 - 5);
    assert.ok(!badges.includes('swift'));
    assert.equal(seal().icon, 'badgeSwiftGold');
    assert.ok(seal().isDown);
  });
});

describe('quem não pode ouve e vê por quê', () => {
  test('sem pequis, a habilidade diz quantos faltam, no lugar da explicação, e depois volta ao normal', () => {
    const p = fresh(1, { pequis: 7 });
    p.click('den');
    p.pass(0.6);
    const row = () => {
      const { area } = p.run(
        "currentScreen({ view, game, clock: 1, muted: false, held: {} }).buttons.find(({ id }) => id === 'skill-pace')",
      );
      return inside(p.shot(), { x: area.x - 250, y: area.y, width: 240, height: area.height });
    };
    const calm = row();
    p.click('skill-pace');
    p.pass(0.2);
    assert.deepEqual(
      p.sounds().filter((name) => name === 'denied'),
      ['denied'],
    );
    assert.notEqual(row(), calm);
    p.pass(4);
    assert.equal(row(), calm);
  });
  test('o botão balança e para', () => {
    const p = fresh(1, { pequis: 7 });
    p.click('den');
    p.pass(0.6);
    const xOf = () =>
      p.run(
        "currentScreen({ view, game, clock: 1, muted: false, held: {} }).buttons.find(({ id }) => id === 'skill-pace').nudge ?? 0",
      );
    assert.equal(xOf(), 0);
    p.click('skill-pace');
    const seen = new Set();
    for (let i = 0; i < 12; i++) {
      p.pass(1 / 60);
      seen.add(xOf());
    }
    assert.ok(seen.size >= 3, [...seen].join());
    p.pass(1);
    assert.equal(xOf(), 0);
  });
});

describe('o lugar trancado do mapa', () => {
  test('tocado de novo, diz não com som, e a tela conta o que falta, como o botão TRANCADA', () => {
    const p = fresh(1);
    p.click('play');
    p.pass(0.6);
    p.click('level-3');
    p.pass(0.6);
    p.sounds();
    p.click('level-3');
    assert.deepEqual(p.sounds(), ['denied']);
    assert.equal(p.state(), 'MENU/map');
    assert.ok(p.run("isRefused(game, 'play')"));
  });
});

describe('habilidades', () => {
  test('o ganho escrito é o que a regra dá', () => {
    const p = fresh();
    assert.equal(p.run("skillGain('pace', 2)"), '+6%');
    assert.equal(p.run("skillGain('burst', 1)"), '+18%');
    assert.equal(
      p.run("skillGain('leap', 5)"),
      `+${Math.round((1.15 ** 2 - 1) * 100)}%`,
      'a altura do pulo cresce com o quadrado da saída',
    );
    assert.equal(p.run("skillGain('nose', 3)"), '×3');
    assert.match(p.run("skillGain('shell', 1)"), /^\+13%$/);
  });
  test('comprar faz festa: faíscas no nível novo, e o tatu comemora', () => {
    const p = fresh(1, { pequis: 500 });
    p.click('den');
    p.pass(0.6);
    p.click('skill-leap');
    assert.ok(p.sounds().includes('buy'));
    assert.equal(p.run('game.ui.bought.id'), 'skill-leap');
    p.pass(0.1);
    const party = p.shot();
    p.pass(3);
    assert.ok(differs(party, p.shot()));
  });
});

describe('guarda-roupa', () => {
  test('no computador, cada lista cabe numa linha, com o preço embaixo do que está à venda', () => {
    const p = fresh();
    p.click('den');
    p.pass(0.5);
    p.click('tab-wardrobe');
    p.pass(0.1);
    const pieces = screenOf(p).filter(({ id }) => /^(color|neck|hat)-/.test(id));
    for (const slot of ['color', 'neck', 'hat'])
      assert.equal(new Set(pieces.filter(({ id }) => id.startsWith(slot)).map(({ area }) => area.y)).size, 1, slot);
  });
});

describe('conquistas', () => {
  test('no computador as quinze cabem numa página, e o foco começa em voltar', () => {
    const p = fresh();
    p.tap(RIGHT);
    p.tap('Enter');
    p.pass(0.1);
    assert.equal(p.state(), 'MENU/trophies');
    assert.equal(p.button('page-right'), undefined);
    assert.equal(p.focused(), 'back');
  });
  test('a que sai na chegada mostra o prêmio na placa, uma de cada vez', () => {
    const p = inRun(fresh(0), 0);
    p.arrive();
    p.pass(0.1);
    const wins = p.run('prizesOf(game).map(({ id }) => id)');
    assert.ok(wins.includes('first'), wins.join());
    const before = p.run('awardsOn(game).length');
    assert.equal(before, 0, 'antes da placa pousar, nada');
    p.pass(4);
    assert.equal(p.run('awardsOn(game).length'), wins.length);
  });
  test('e a que sai na derrota também', () => {
    const p = inRun(fresh(1, { totals: { smashes: 39 } }));
    p.run('game = { ...game, world: { ...game.world, tally: { ...game.world.tally, smashes: 1 } } }');
    p.run('game = finishRun(game); celebrateAchievements({})');
    p.pass(4);
    assert.deepEqual([...p.run('awardsOn(game).map(({ goal }) => goal.id)')], ['smashes']);
  });
});

describe('o que é novo desde a última visita', () => {
  test('nada é novo ao abrir o jogo; um filhote e um prêmio novos marcam a toca e as abas; visitar tira a marca', () => {
    const p = fresh(1);
    p.pass(0.1);
    assert.deepEqual(marked(p), []);
    inRun(p, 1);
    p.run('game = { ...game, world: { ...game.world, eggs: [1, 2] } }');
    p.arrive();
    p.pass(3);
    assert.ok(p.run('game.newEggs.length') > 0);
    p.tap('Escape');
    p.pass(0.2);
    p.tap('Escape');
    p.pass(0.2);
    assert.equal(p.state(), 'MENU/title');
    assert.ok(marked(p).includes('den'), marked(p).join());
    p.click('den');
    p.pass(0.5);
    assert.ok(marked(p).includes('tab-album'), marked(p).join());
    p.click('tab-album');
    p.pass(0.2);
    assert.ok(!marked(p).includes('tab-album'));
    assert.ok(
      marked(p).some((id) => /^nest-/.test(id)),
      'o filhote novo',
    );
    p.click('tab-wardrobe');
    p.pass(0.2);
    p.click('tab-skills');
    p.pass(0.2);
    assert.deepEqual(
      marked(p).filter((id) => /^tab-/.test(id)),
      [],
    );
  });
  test('o que ele mesmo comprou não é novidade', () => {
    const p = fresh(1, { pequis: 900 });
    p.click('den');
    p.pass(0.5);
    p.click('tab-wardrobe');
    p.pass(0.5);
    p.click('neck-leaf');
    p.pass(0.1);
    p.click('buy');
    p.pass(0.1);
    p.click('back');
    p.pass(0.1);
    assert.deepEqual(marked(p), []);
  });
  test('pequis que já compram uma habilidade marcam a toca uma vez, até ele ir lá', () => {
    const p = fresh(1, { pequis: 5 });
    inRun(p, 0);
    p.run('game = { ...game, world: { ...game.world, pequis: 60 } }');
    p.burn();
    p.pass(2);
    const payable = () => p.run('newsIn(game).skills.length');
    assert.ok(payable() > 0);
    assert.ok(marked(p).includes('den'), 'na placa do fim');
    p.click('den');
    p.pass(0.5);
    assert.ok(payable() > 0, 'enquanto ele olha, a marca fica');
    p.click('back');
    p.pass(0.1);
    assert.equal(payable(), 0);
  });
});
