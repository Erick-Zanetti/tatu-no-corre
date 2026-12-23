// A primeira hora: o que o jogo diz e oferece a quem acabou de chegar, da tela inicial à primeira compra.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, SCREENS } from '../tools/cam.mjs';
const root = new URL('../', import.meta.url).pathname;
const { run, context } = boot(SCREENS.desktop, { seed: 3 }),
  call = (work, ...args) => {
    context.__args = args;
    return run(`(${work})(...__args)`);
  };
const g = run(
  '({ STATE, CONFIG, SKILL_PRICES, ACHIEVEMENTS, LEVELS, EMPTY_PROFILE, SPRITES, view, createGame, startRun, finishRun, finishLevel, grantAchievement, reduceMenu, currentScreen, planKeyHints, thumbOf, say, stageAfter })',
);
const FIRST = g.SKILL_PRICES[0],
  WALLET = 'SEUS PEQUIS JÁ COMPRAM UMA HABILIDADE NA TOCA',
  act = (game, action) => g.reduceMenu(game, action, g.view).game;

// Uma fuga de "pequis" colhidos, pela fase "index", que acaba no abrigo ou no fogo; e, com "at", tantos segundos depois disso
const ended = (profile, { isWon = true, index = 0, pequis = 0, clock = 40, at = 5, tally = { tumbles: 1 } } = {}) => {
  const start = g.startRun(g.createGame(g.view, profile), g.view, index),
    world = { ...start.world, clock, pequis, tally, furthest: isWon ? start.world.level.exit.x : 6000 };
  return { ...(isWon ? g.finishLevel : g.finishRun)({ ...start, world }), stateTime: at };
};
// Os desenhos que uma tela põe e os botões dela
const seen = (game) =>
  call((given) => {
    const art = [],
      screen = currentScreen({ view, game: given, clock: 0.1, muted: false, held: {} }),
      frame = new Raster(view.width, view.height),
      blit = frame.blit.bind(frame);
    frame.blit = (sprite, ...rest) => {
      art.push(sprite);
      return blit(sprite, ...rest);
    };
    screen.draw(frame);
    return { art, buttons: screen.buttons.map(({ id, action }) => ({ id, action })) };
  }, game);
const idsOf = (game) => seen(game).buttons.map(({ id }) => id);
// As manchetes que passam no alto da placa de fase completa, na ordem
const headlines = (game) => {
  const { lock } = g.CONFIG.escape;
  return Array.from({ length: 5 }, (_, i) =>
    call((given, age) => headlineOf(newsOf(given), 'FASE', age).name, game, i * 2.4 + 0.1),
  );
};

describe('da fuga à primeira compra', () => {
  test('a placa de fase completa leva à toca, como a de fim de jogo', () => {
    assert.ok(idsOf(ended(g.EMPTY_PROFILE)).includes('den'));
    assert.ok(idsOf(ended(g.EMPTY_PROFILE, { isWon: false })).includes('den'));
  });
  test('quando a colheita passa a pagar uma habilidade, a placa diz, e só dessa vez', () => {
    assert.ok(headlines(ended(g.EMPTY_PROFILE, { pequis: FIRST })).includes(WALLET));
    assert.ok(!headlines(ended(g.EMPTY_PROFILE, { pequis: 1 })).includes(WALLET), 'ainda não dá');
    assert.ok(
      !headlines(ended({ ...g.EMPTY_PROFILE, pequis: FIRST }, { pequis: 9 })).includes(WALLET),
      'já dava antes',
    );
  });
  test('na placa do fogo, a compra é o conselho na primeira vez; depois, ele reveza com os outros', () => {
    const advice = (profile, pequis, clock) =>
        call((game) => adviceFor(game, 90), ended(profile, { isWon: false, pequis, clock })),
      clocks = [20, 20.1, 20.2, 20.3, 20.4, 20.5, 20.6];
    for (const clock of clocks) assert.equal(advice(g.EMPTY_PROFILE, FIRST, clock), WALLET);
    const later = new Set(clocks.map((clock) => advice({ ...g.EMPTY_PROFILE, pequis: FIRST }, 9, clock)));
    assert.ok(later.has(WALLET) && later.size > 2, [...later].join(' | '));
  });
  test('o voltar da toca dá no mapa para quem veio de uma fuga, na fase em que ele estava ou na seguinte, e no título para quem veio dele', () => {
    const back = (game) =>
        seen(act(game, { type: 'open', screen: 'skills' })).buttons.find(({ id }) => id === 'back').action,
      ALL = Object.fromEntries(
        g.LEVELS.slice(0, 5).map(({ id }) => [
          id,
          {
            done: 1,
            best: 9,
            time: 300,
            eggs: [false, false, false],
            seen: [false, false, false],
            clean: false,
            modes: [],
          },
        ]),
      );
    const travelled = { ...g.EMPTY_PROFILE, levels: ALL },
      lost = ended(travelled, { isWon: false, index: 1 }),
      won = ended(travelled, { index: 1 });
    assert.equal(back(g.createGame(g.view, travelled)).screen, 'title');
    assert.equal(back(lost).screen, 'map');
    for (const [from, level] of [
      [lost, 1],
      [won, 2],
    ])
      for (const tab of ['skills', 'wardrobe', 'album']) {
        const den = act(act(from, { type: 'open', screen: 'skills' }), { type: 'open', screen: tab }),
          map = act(den, { type: 'open', screen: 'map' });
        assert.equal(den.ui.home, 'map', tab);
        assert.equal(map.ui.level, level, tab);
      }
  });
  test('a tecla de voltar faz o mesmo que o botão', () => {
    run(
      "game = createGame(view, EMPTY_PROFILE); beginRun(0); game = finishRun(game); dispatch({ type: 'open', screen: 'skills' }); commandBack()",
    );
    assert.equal(run('game.screen'), 'map');
    run("commandBack(); dispatch({ type: 'open', screen: 'skills' }); commandBack()");
    assert.equal(run('game.screen'), 'title');
  });
});

describe('prêmio que se vê', () => {
  const prize = g.ACHIEVEMENTS[0],
    [slot, id] = Object.entries(prize.reward)[0],
    thumb = g.thumbOf(slot, id);
  test('o aviso de conquista, na fuga, mostra a peça que ela deu', () => {
    const art = call((name) => {
      const game = startRun(createGame(view, EMPTY_PROFILE), view, 0),
        shown = {
          ...game,
          stateTime: 5,
          effects: { ...game.effects, banner: { text: 'CONQUISTA!', detail: name, life: 2, age: 1 } },
        },
        frame = new Raster(view.width, view.height),
        list = [],
        blit = frame.blit.bind(frame);
      frame.blit = (sprite, ...rest) => {
        list.push(sprite);
        return blit(sprite, ...rest);
      };
      drawNotice(frame, view, shown);
      return list;
    }, prize.name);
    assert.ok([...art].includes(thumb));
  });
  test('na chegada, a peça aparece no cartão da conquista ou, onde ele não cabe, no alto da placa, junto com o nome dela', () => {
    const done = ended(g.EMPTY_PROFILE),
      given = { ...done, profile: g.grantAchievement(done.profile, prize) },
      { lock } = g.CONFIG.escape;
    assert.ok(![...seen({ ...done, stateTime: 6 }).art].includes(thumb), 'sem conquista, sem peça');
    const isOnCard = (age) =>
      call(
        (game, at) =>
          (placeAwards(view, planSign(view, COMPLETE_SIGN, 'FASE', []), { ...game, stateTime: at })?.cards ?? [])
            .length > 0,
        given,
        age,
      );
    assert.ok(!isOnCard(lock));
    assert.ok(isOnCard(6));
    const small = boot(SCREENS.sedeitado, { seed: 3 }),
      art =
        small.run(`(() => { const start = startRun(createGame(view, EMPTY_PROFILE), view, 0), done = finishLevel({ ...start, world: { ...start.world, clock: 40, furthest: start.world.level.exit.x } });
      const given = { ...done, profile: grantAchievement(done.profile, ACHIEVEMENTS[0]), stateTime: CONFIG.escape.lock + 0.4 }, list = [], frame = new Raster(view.width, view.height), blit = frame.blit.bind(frame); frame.blit = (sprite, ...rest) => { list.push(sprite); return blit(sprite, ...rest); };
      currentScreen({ view, game: given, clock: 0.1, muted: false, held: {} }).draw(frame); return { hasThumb: list.includes(enlarge(thumbOf(...pieceOf(ACHIEVEMENTS[0])), view.zoom)), hasCards: placeAwards(view, planSign(view, COMPLETE_SIGN, 'FASE', []), given) !== null }; })()`);
    assert.ok(!art.hasCards, 'na tela mais baixa não há lugar para o cartão');
    assert.ok(art.hasThumb);
  });
});

describe('o primeiro ovo', () => {
  const [egg] = g.LEVELS[0].eggs,
    record = (eggs) => ({ done: 1, best: 9, time: 300, eggs, seen: [true, false, false], clean: false, modes: [] });
  const note = (profile) =>
    call(
      (given, detail) => {
        const game = startRun(createGame(view, given), view, 0);
        return noticeDetail({
          ...game,
          effects: { ...game.effects, banner: { text: 'OVO SECRETO!', detail, life: 2, age: 1 } },
        });
      },
      profile,
      egg.name,
    );
  test('quem o pega lê na hora que ele precisa chegar ao abrigo; depois do primeiro salvo, basta o nome', () => {
    assert.equal(note(g.EMPTY_PROFILE), `${egg.name}: LEVE AO ABRIGO`);
    assert.equal(
      note({ ...g.EMPTY_PROFILE, levels: { campo: record([false, false, false]) } }),
      `${egg.name}: LEVE AO ABRIGO`,
      'pegou, mas perdeu',
    );
    assert.equal(note({ ...g.EMPTY_PROFILE, levels: { campo: record([true, false, false]) } }), egg.name);
  });
});

describe('a tela inicial de quem nunca jogou', () => {
  test('ensina só o que se usa logo; os comandos que se esquecem vêm depois da primeira fase', () => {
    const rows = (profile) =>
      call((given) => {
        const frame = new Raster(view.width, view.height),
          game = createGame(view, given),
          before = frame.pixels.slice();
        drawKeyHints(frame, view, given);
        return new Set([...frame.pixels].flatMap((color, i) => (color ? [Math.floor(i / view.width / 21)] : []))).size;
      }, profile);
    const levels = {
      [g.LEVELS[0].id]: {
        done: 1,
        best: 9,
        time: 300,
        eggs: [false, false, false],
        seen: [false, false, false],
        clean: false,
        modes: [],
      },
    };
    assert.ok(rows(g.EMPTY_PROFILE) < rows({ ...g.EMPTY_PROFILE, levels }));
  });
  test('mostra que a barra de espaço, com que se começa, também pula', () => {
    const pictures = g.planKeyHints(g.view)[0].hints.flatMap((hint) => [...hint.pictures]);
    assert.ok(g.SPRITES.keySpace && pictures.includes(g.SPRITES.keySpace));
  });
});

describe('em qualquer língua, nas telas pequenas', () => {
  const screens = ['sepe', 'janela', 'painel'].map((name) => {
    const { run: within } = boot(SCREENS[name]);
    if (SCREENS[name][3]) within('applyView({ touch: true })');
    return { name, within };
  });
  // Os defeitos que "work" acha em cada língua, com a tela e a língua na frente
  const everywhere = (work) =>
    screens.flatMap(({ name, within }) =>
      [
        ...within(
          `Object.keys(LANGUAGES).flatMap((code) => { speak(code); return (${work})().map((flaw) => code + ': ' + flaw); })`,
        ),
      ].map((flaw) => `${name}, ${flaw}`),
    );
  test('o convite do título cabe na largura', () => {
    const played =
      '{ ...EMPTY_PROFILE, levels: { [LEVELS[0].id]: { done: 1, best: 9, time: 300, eggs: [false, false, false], seen: [false, false, false], clean: false, modes: [] } } }';
    assert.deepEqual(
      everywhere(
        `() => [EMPTY_PROFILE, ${played}].flatMap((profile) => invitationFor(view, profile)).filter((text) => textWidth(text, view.zoom) > view.width - 16)`,
      ),
      [],
    );
  });
  test('o aviso de conquista não sai da faixa dele', () => {
    assert.deepEqual(
      everywhere(`() => { const start = startRun(createGame(view, EMPTY_PROFILE), view, 0), { x, width } = stripRoom(view, start.world.hero);
      return ACHIEVEMENTS.map(({ name }) => name).filter((detail) => { const frame = new Raster(view.width, view.height), banner = { text: 'CONQUISTA!', detail, life: 2, age: 1 }; drawNotice(frame, view, { ...start, stateTime: 5, effects: { ...start.effects, banner } });
        return frame.pixels.some((color, i) => color && (i % view.width < x - 1 || i % view.width > x + width)); }); }`),
      [],
    );
  });
});

run(`globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')}`);
const straight = (id) => JSON.parse(readFileSync(`${root}tests/rotas/${id}-saida.json`, 'utf8')).route; // o caminho de quem vai direto, gravado pelo robô

describe('a trilha de pequis', () => {
  const driest = (id) =>
    call(
      (stage, path) => {
        let world = ROBO.startOf(stageIndex(stage), { mode: 1, keep: true, fire: false }),
          at = world.hero.x,
          most = { size: 0 };
        const mark = () => {
          const size = Math.round(Math.abs(world.hero.x - at));
          if (size > most.size) most = { size, from: Math.round(at) };
          at = world.hero.x;
        };
        for (const input of ROBO.inputs(path)) {
          const { pequis } = world;
          world = stepWorld(world, input, ROBO.VIEW, ROBO.STEP).world;
          if (world.pequis > pequis) mark();
        }
        mark();
        return most;
      },
      id,
      straight(id),
    );
  for (const id of ['campo', 'mata', 'vereda'])
    test(`${id}: quem vai direto não passa de 1000 px sem colher nada`, () => {
      const { size, from } = driest(id);
      assert.ok(size <= 1000, `${size} px sem um pequi, a partir de ${from}`);
    });
});

describe('as placas do caminho', () => {
  // Por quanto tempo cada placa por que se passa fica na tarja, à vista, para quem vai direto como o robô, e quanto a leitura dela pede.
  // Quem já sabe pular não recebe a dica urgente do pulo, que interrompe as outras
  const shown = (id, { tips = true } = {}) =>
    call(
      (stage, path, isOn) => {
        const start = createGame(view, { ...EMPTY_PROFILE, bests: { ...EMPTY_PROFILE.bests, leaps: 1 } }),
          spans = new Map();
        game = { ...start, options: { ...start.options, tips: isOn } };
        beginRun(stageIndex(stage)); // com a abertura
        for (const input of ROBO.inputs(path)) {
          game = stepGame(game, input, view, ROBO.STEP).game;
          const { tip, banner } = game.effects;
          if (tip?.isSign && tip.gone === undefined)
            spans.set(tip.text, {
              time: (spans.get(tip.text)?.time ?? 0) + (banner ? 0 : ROBO.STEP),
              need: readingTime(tip),
            });
        }
        return [...spans].map(([text, span]) => ({ text, ...span }));
      },
      id,
      straight(id),
      tips,
    );
  for (const id of ['campo', 'mata', 'vereda', 'serra', 'gruta', 'canion'])
    test(`${id}: cada placa fica o bastante para ser lida, mesmo com outra logo adiante`, () => {
      const signs = shown(id);
      assert.ok(signs.length > 0);
      for (const { text, time, need } of signs)
        assert.ok(time > need * 0.7, `"${text}" ficou ${time.toFixed(1)} s e pede ${need.toFixed(1)} s`);
    });
  test('com as dicas desligadas, a placa também sai depois de lida', () => {
    for (const id of ['campo', 'serra'])
      for (const { text, time, need } of shown(id, { tips: false }))
        assert.ok(time < need + 1.5, `"${text}" ficou ${time.toFixed(1)} s e pede ${need.toFixed(1)} s`);
  });
});

describe('o fogo que se vê', () => {
  const onScreen = 356; // a menos desta distância do tatu, a queimada aparece na tela do computador
  // A menor folga nos últimos metros e por quantos segundos o fogo esteve à vista, para quem vai direto como o robô
  const finish = (id, mode) =>
    call(
      (stage, wind, path, sight) => {
        let world = ROBO.startOf(stageIndex(stage), { mode: wind, keep: true }),
          least = Infinity,
          seen = 0;
        for (const input of ROBO.inputs(path)) {
          world = stepWorld(world, input, ROBO.VIEW, ROBO.STEP).world;
          const lead = world.hero.x - world.fire.x;
          least = Math.min(least, lead);
          if (lead < sight) seen += ROBO.STEP;
        }
        return { least, seen };
      },
      id,
      mode,
      straight(id),
      onScreen,
    );
  for (const id of ['campo', 'mata', 'vereda', 'serra', 'gruta', 'canion'])
    test(`${id}: quem corre bem chega ao abrigo vendo o fogo, mas não ao alcance dele; na brisa, nem o céu avermelha`, () => {
      const [calm, usual, wild] = [0, 1, 2].map((mode) => finish(id, mode));
      assert.ok(
        usual.seen > 0.5 && usual.seen < 6,
        `à vista por ${usual.seen.toFixed(1)} s, a ${Math.round(usual.least)} px`,
      );
      assert.ok(usual.least > 250, `chegou a ${usual.least} px`);
      assert.ok(calm.least > g.CONFIG.fire.dangerFar, `na brisa, a ${calm.least} px`);
      assert.ok(wild.least > 200, `no redemoinho, a ${wild.least} px`);
    });
  test('na largada da primeira fase, a fumaça dele já espia por cima do barranco; some quando se corre e fica para quem volta', () => {
    const smoke = (x) =>
      call((at) => {
        const start = createGame(view, EMPTY_PROFILE, 0),
          run = { ...startRun(start, view, 0), stateTime: 5 },
          world = {
            ...run.world,
            hero: { ...run.world.hero, x: at },
            camera: { ...run.world.camera, left: at - run.world.hero.x + run.world.camera.left },
          },
          frame = Object.assign(new Raster(view.width, view.height), {
            shade: new Uint8Array(view.width * view.height),
          });
        drawWorld(frame, { view, scenery: createScenery(view, world.level.biome), game: { ...run, world }, clock: 1 });
        const tones = [COLOR.smoke, COLOR.smokeLight, COLOR.smokeDark, COLOR.smokeGlow];
        return frame.pixels.filter((color, i) => tones.includes(color) && i < view.width * 80).length;
      }, x);
    const start = run('LEVELS[0].start.x');
    assert.ok(smoke(start) > 1500, `na largada: ${smoke(start)}`);
    assert.ok(smoke(start - 500) > 1500, 'para quem volta');
    assert.equal(smoke(start + 500), 0, 'para quem corre');
  });
});
