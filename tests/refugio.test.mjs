// O refúgio: quem mora em cada ninho, o vale que cresce com os ovos, a cena da chegada, o banco, e o caminho até cada canto e de volta.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, open, seeded, SCREENS } from '../tools/cam.mjs';

const root = new URL('../', import.meta.url).pathname;
const plain = (value) => JSON.parse(JSON.stringify(value));
const app = boot(SCREENS.desktop),
  { run, context } = app;
const HOMES = plain(run('MORADORES_REFUGIO.HOMES')),
  HOME = run('LEVELS.length');

// Um progresso com os ovos pedidos salvos ("fase/0"), a viagem completa e cem segundos em cada fase
const profileOf = (eggs, extra = {}) => {
  const levels = Object.fromEntries(
    HOMES.map((id) => {
      const found = [0, 1, 2].map((i) => eggs.includes(`${id}/${i}`));
      return [id, { done: 1, best: 500, time: 1000, eggs: found, seen: found, clean: false, modes: [] }];
    }),
  );
  return { ...plain(run('EMPTY_PROFILE')), levels, ...extra };
};
// Tantos ovos, um de cada fase por vez
const firstEggs = (count) =>
  Array.from({ length: count }, (_, n) => `${HOMES[n % HOMES.length]}/${Math.floor(n / HOMES.length)}`);

// Os itens que o vale ganha com este progresso, já prontos
const furnitureOf = (profile, { run: ask, context: place } = app) => {
  place.__profile = profile;
  return plain(
    ask(`(() => {
    const { items } = freshWorld(__profile, LEVELS.length, view);
    return items.filter(({ kind }) => kind.startsWith('refugio'));
  })()`),
  );
};
const nestsOf = (items) =>
  items.filter(({ kind }) => kind === 'refugioNinho').map((nest, n) => ({ ...nest, egg: `${nest.look}/${n % 3}` }));

describe('os ninhos', () => {
  test('são trinta, três por fase da viagem, e cada canto tem a plaquinha dele', () => {
    const items = furnitureOf(profileOf([])),
      nests = nestsOf(items),
      plaques = items.filter(({ kind }) => kind === 'refugioPlaca');
    assert.equal(nests.length, 30);
    for (const id of HOMES) assert.equal(nests.filter(({ look }) => look === id).length, 3, id);
    assert.equal(plaques.length, 10);
    assert.equal(new Set(plaques.map(({ text }) => text)).size, 10, 'cada plaquinha com um nome');
  });

  for (const count of [0, 13, 30])
    test(`com ${count} ovos salvos, em cada ninho mora quem nasceu daquele ovo`, () => {
      const saved = firstEggs(count),
        nests = nestsOf(furnitureOf(profileOf(saved)));
      assert.equal(nests.filter(({ frames }) => frames).length, count);
      for (const { egg, frames, name, tells } of nests) {
        const [id, i] = egg.split('/'),
          record = run(`(LEVELS.find(({ id }) => id === '${id}')?.eggs[${i}] ?? null)`);
        if (!saved.includes(egg)) {
          assert.equal(frames, null, `${egg}: o ninho devia estar vazio`);
          assert.equal(tells, record ? record.hint : 'ESTA FASE AINDA ESTÁ FECHADA', egg);
          continue;
        }
        assert.equal(tells, '', `${egg}: quem já chegou não dá pista`);
        assert.deepEqual(frames, plain(record?.hatch?.frames ?? ['refugioFilhote1', 'refugioFilhote2']), egg);
        if (record?.hatch) assert.equal(name, record.hatch.name, egg);
        for (const frame of frames) assert.ok(run(`Boolean(SPRITES['${frame}'])`), `${egg}: falta o desenho ${frame}`);
      }
    });

  test('uma fase ainda fechada não conta a pista dos ovos dela', () => {
    const nests = nestsOf(furnitureOf(plain(run('EMPTY_PROFILE'))));
    for (const { look, tells } of nests) {
      if (look === run('LEVELS[0].id')) assert.notEqual(tells, 'ESTA FASE AINDA ESTÁ FECHADA');
      else assert.equal(tells, 'ESTA FASE AINDA ESTÁ FECHADA', look);
    }
  });

  test('um ovo sem filhote na ficha e uma fase que não existe ganham o filhote de reserva, e o vale se desenha', () => {
    const order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8'));
    const source = order.map((name) => readFileSync(`${root}src/${name}`, 'utf8')).join('');
    const poorer = source
      .replace(/hatch: \{ name: 'CODORNINHA'[^}]*\}/, 'hatch: undefined')
      .replace(/FASE_DUNAS, /, '');
    assert.notEqual(poorer.length, source.length);
    const other = boot(SCREENS.desktop, { source: poorer }),
      nests = nestsOf(furnitureOf(profileOf(firstEggs(30)), other));
    const reserve = ['refugioFilhote1', 'refugioFilhote2'];
    assert.deepEqual(nests.find(({ egg }) => egg === 'campo/0').frames, reserve);
    assert.deepEqual(
      nests.filter(({ look }) => look === 'dunas').map(({ frames }) => frames),
      [reserve, reserve, reserve],
    );
    other.run('game = startRun({ ...game, profile: __profile }, view, LEVELS.length); syncScenery();');
    for (const x of [450, 1500, 1700, 2800])
      other.run(`{
      const { world } = game, hero = { ...createHero(), x: ${x}, y: floorAt(world.ground, ${x}) };
      game = { ...game, world: { ...world, hero, camera: createCamera(hero, view, world.map) } };
      for (let i = 0; i < 90; i++) game = stepGame(game, STILL, view, CONFIG.time.step).game;
      drawFrame({ display, view, scenery, game, clock: 1, screen: currentScreen({ view, game, clock: 1, muted: false, held: {} }) });
    }`);
  });
});

describe('os passeios dos filhotes', () => {
  test('quem voa não entra na terra: nem quem mora na gruta, nem quem segue o tatu pela beirada e pela encosta', () => {
    const c = open('desktop', { level: 0, paint: false });
    c.run('globalThis').__profile = profileOf(firstEggs(29), { arrived: true });
    c.run('game = startRun({ ...game, profile: __profile }, view, LEVELS.length);');
    let flights = 0;
    for (const [x, height] of [
      [850, 10],
      [858, 170],
      [2860, 100],
    ]) {
      c.put(x, height);
      for (let i = 0; i < 80; i++) {
        c.pass(0.2);
        const flying = plain(
          c.run(`game.world.items
          .filter(({ kind, habit, away }) => kind === 'refugioNinho' && away && /voa|paira/.test(habit))
          .map(({ name, kid: { x, y } }) => [name, [2, 15].some((up) => floorAt(game.world.ground, x, y + up, false) > y + up)])`),
        );
        flights += flying.length;
        for (const [name, isBuried] of flying) assert.equal(isBuried, false, `${name} voa por dentro da terra`);
      }
    }
    assert.ok(flights > 100, `só ${flights} voos vistos`);
  });
});

describe('os nomes', () => {
  // Quanto o nome que está na tela entra por cima de uma plaquinha ou de um "?", em pontos
  const COVERED = `(() => {
    const stage = createStage(view, game), { zoom } = view, { placeName, boardOf, markOf } = MORADORES_REFUGIO, place = placeName(stage);
    if (!place) return null;
    const written = game.world.items.flatMap((item) => (
      item.kind === 'refugioPlaca' ? [boardOf(item, stage)] : item.kind === 'refugioNinho' && !item.frames ? [markOf(item, stage)] : []
    ));
    const depthIn = ({ x, half, top, tall }) => Math.min(
      place.half - 4 + half - Math.abs(place.x - x), Math.min(place.y + 7 * zoom, top + tall) - Math.max(place.y - zoom, top),
    );
    return Math.max(...written.map(depthIn));
  })()`;

  test('no celular em pé, o nome de quem nada ou passeia não cobre a plaquinha nem o "?" do ninho ao lado', () => {
    const saved = HOMES.flatMap((id) => [`${id}/0`, `${id}/1`]),
      c = open('retrato', { level: 0, paint: false });
    c.run('globalThis').__profile = profileOf(saved, { arrived: true });
    c.run('game = startRun({ ...game, profile: __profile }, view, LEVELS.length);');
    for (const name of ['TARTARUGUINHA', 'BARBICHINHA', 'CALANGUINHO', 'LAGARTINHO']) {
      const [x, height] = plain(
        c.run(`(({ x, height }) => [x + 17, height])(game.world.items.find((item) => item.name === '${name}'))`),
      );
      c.put(x, height);
      let times = 0;
      for (let i = 0; i < 80; i++) {
        c.pass(0.25);
        const depth = c.run(COVERED);
        if (depth === null) continue;
        times++;
        assert.ok(depth <= 2, `${name} cobre ${depth} pontos do que está escrito ao lado`);
      }
      assert.ok(times > 40, `${name} quase não aparece`);
    }
  });
});

describe('o vale cresce com os ovos', () => {
  test('a cada seis chega algo novo, e nada do que chegou vai embora', () => {
    const kinds = [0, 6, 12, 18, 24, 30].map(
      (count) => new Set(furnitureOf(profileOf(firstEggs(count))).map(({ kind }) => kind)),
    );
    for (let i = 1; i < kinds.length; i++) {
      assert.ok(kinds[i].size > kinds[i - 1].size, `com ${i * 6} ovos nada mudou`);
      for (const kind of kinds[i - 1]) assert.ok(kinds[i].has(kind), `${kind} sumiu com ${i * 6} ovos`);
    }
  });

  test('os bichos grandes e a ciranda só aparecem com os trinta, e nela dançam os trinta filhotes', () => {
    const partyOf = (count) =>
      furnitureOf(profileOf(firstEggs(count))).filter(({ kind }) => /Bicho|Ciranda/.test(kind));
    assert.equal(partyOf(29).length, 0);
    const party = partyOf(30),
      dancers = party.filter(({ kind }) => kind === 'refugioCiranda');
    assert.equal(party.length - dancers.length, 3);
    assert.equal(dancers[0].kids.length, 30);
  });

  test('embaixo da árvore a ciranda começa com a música dela, e acaba quando ele vai embora', () => {
    context.__profile = profileOf(firstEggs(30));
    const tunes = plain(
      run(`(() => {
      const world = freshWorld(__profile, LEVELS.length, view), tuneAfter = (from, x, seconds) => {
        let next = { ...from, hero: { ...from.hero, x, y: floorAt(from.ground, x, 70), vx: 0, vy: 0 } };
        for (let t = 0; t < seconds; t += CONFIG.time.step) next = stepWorld(next, STILL, view, CONFIG.time.step).world;
        return [next, next.items.find(({ tune }) => tune)?.tune ?? null];
      };
      const [early, before] = tuneAfter(world, 1716, 0.4), [dancing, during] = tuneAfter(early, 1716, 3), [, after] = tuneAfter(dancing, 2300, 4);
      return [before, during, after];
    })()`),
    );
    assert.deepEqual(tunes, [null, 'ciranda', null]);
  });

  test('os filhotes só saem dos ninhos quando a ciranda chama, e voltam quando ela acaba', () => {
    context.__profile = profileOf(firstEggs(30), { arrived: true, homed: firstEggs(30) });
    // Que parte dos ninhos em volta do tatu fica vazia, no pior momento e no fim, com ele indo a esta velocidade por este tempo. Os de
    // longe, fora da tela, esperam ele chegar perto
    const [passing, called, dancing, home] = plain(
      run(`(() => {
      const dt = CONFIG.time.step, emptyIn = ({ hero, items }) => {
        const around = items.filter(({ dances, x }) => dances && Math.abs(x - hero.x) < 900);
        return around.filter(({ absent }) => absent > 0.5).length / around.length;
      };
      const spend = (from, { x, speed = 0, seconds }) => {
        let next = from, most = 0;
        for (let t = 0; t < seconds; t += dt) {
          const at = x + speed * t;
          next = stepWorld({ ...next, hero: { ...next.hero, x: at, y: floorAt(next.ground, at, 70), vx: speed, vy: 0 } }, STILL, view, dt).world;
          most = Math.max(most, emptyIn(next));
        }
        return [next, most, emptyIn(next)];
      };
      const world = freshWorld(__profile, LEVELS.length, view), [passed, passing] = spend(world, { x: 1500, speed: 290, seconds: 2 });
      const [stopped, , called] = spend(passed, { x: 1716, seconds: 4 });
      const [walked, , dancing] = spend(stopped, { x: 1716, speed: 60, seconds: 3 });
      const [, , home] = spend(walked, { x: 2300, seconds: 5 });
      return [passing, called, dancing, home];
    })()`),
    );
    assert.equal(passing, 0, 'quem passa correndo não esvazia ninho nenhum');
    assert.equal(called, 1, 'quem para embaixo da árvore chama todos');
    assert.equal(dancing, 1, 'andando na roda, com ela ainda dançando, ninguém aparece também no ninho');
    assert.equal(home, 0, 'acabou a ciranda, todos voltam');
  });
});

describe('a chegada', () => {
  // Entra no refúgio vindo da última fase, como no jogo
  const arriveWith = (profile) => {
    const c = open('desktop', { level: 0, paint: false }),
      spot = c.run('globalThis');
    spot.__profile = profile;
    c.run(
      'game = { ...game, state: STATE.ESCAPED, profile: deepFreeze(JSON.parse(JSON.stringify(__profile))) }; beginRun(LEVELS.length);',
    );
    return c;
  };
  const sceneOf = (c) => c.run('Boolean(game.scene)');

  test('na primeira vez a cena segura o tatu, fica guardada e termina com um aviso', () => {
    const c = arriveWith(profileOf(firstEggs(13)));
    assert.ok(sceneOf(c));
    c.pass(4, { move: 1 });
    assert.ok(c.hero().x < 275, 'ele não sai andando no meio da cena');
    assert.equal(c.run('game.profile.arrived'), false);
    c.pass(4);
    assert.equal(c.run('game.profile.arrived'), true);
    assert.equal(c.run('readProfile().arrived'), true, 'continua guardado no navegador');
    c.pass(4.5);
    assert.equal(sceneOf(c), false);
    assert.match(c.run('game.effects.tip.text'), /26/);
    const { x } = c.hero();
    c.pass(1, { move: 1 });
    assert.ok(c.hero().x > x + 100, 'depois da cena ele anda');
  });

  test('na segunda vez não há cena', () => {
    const c = arriveWith(profileOf(firstEggs(13)));
    c.pass(8);
    c.run('game = { ...game, state: STATE.ESCAPED }; beginRun(LEVELS.length);');
    assert.equal(sceneOf(c), false);
  });

  test('uma tecla pula a cena: o pulo que a pulou não vale, e o tatu fica livre na hora', () => {
    const c = arriveWith(profileOf(firstEggs(13)));
    c.pass(1.5);
    c.run("press('jump', 'teste'); release('teste');");
    c.pass(0.1);
    assert.equal(c.run('game.world.hero.grounded'), true);
    assert.equal(c.run('game.profile.arrived'), true);
    const { x } = c.hero();
    c.pass(1, { move: 1 });
    assert.ok(c.hero().x > x + 100);
    assert.equal(sceneOf(c), false);
  });

  test('tentar de novo e abrir uma fase não trazem a cena', () => {
    const c = arriveWith(profileOf([], { arrived: true }));
    assert.equal(sceneOf(c), false);
    c.run('beginRun(0)');
    assert.equal(sceneOf(c), false);
  });

  test('o resumo soma o tempo das dez fases, os ovos e os tropeços', () => {
    context.__profile = profileOf(firstEggs(13), { totals: { stumbles: 21 } });
    const text = run('ARRIVAL.tell(__profile)');
    assert.match(text, /16:40/, 'dez vezes cem segundos');
    assert.match(text, /13\/39/, 'a mesma conta do mapa, com as fases secretas');
    assert.match(text, /21/);
  });

  test('com ovos das fases secretas, a conta do resumo é a dos filhotes que estão na fila', () => {
    const [guest] = plain(run('SECRETS.map(({ id }) => id)')),
      profile = profileOf(firstEggs(4));
    context.__profile = {
      ...profile,
      levels: { ...profile.levels, [guest]: { ...profile.levels[HOMES[0]], eggs: [true, true, true] } },
    };
    const { total } = plain(run('ARRIVAL.planFor(view, __profile).cells.find(({ heads }) => heads)'));
    const { kids } = furnitureOf(context.__profile).find(({ kind }) => kind === 'refugioFila');
    assert.equal(kids.length, 7);
    assert.equal(total, 7);
    context.__line = { kind: 'refugioFila', kids };
    const waitingAt = (clock) => run(`FILA_REFUGIO.waitingIn([{ ...__line, clock: ${clock} }])`),
      last = Math.max(...kids.map(({ leaves }) => leaves));
    assert.equal(waitingAt(kids[0].leaves - 0.1).inside, 7, 'antes do primeiro sair, a conta está no zero');
    assert.equal(waitingAt(kids[0].leaves).inside, 6);
    assert.deepEqual(plain(waitingAt(last + 1)), { inside: 0, since: 1 });
  });

  test('no celular mais estreito nenhum nome do resumo encosta no número dele', () => {
    const c = open('sepe', { level: 0, paint: false });
    c.run('globalThis').__profile = profileOf(firstEggs(30), { totals: { stumbles: 1234 } });
    for (const code of plain(c.run('Object.keys(LANGUAGES)'))) {
      const rows = plain(
        c.run(`(() => {
        speak('${code}');
        const { cells, isRow, small } = ARRIVAL.planFor(view, __profile), { zoom } = view;
        return isRow ? [] : cells.map(({ label, print, total, width }) => ({ label, spare: width - 31 * zoom - textWidth(label, small) - textWidth(print(total), zoom) }));
      })()`),
      );
      for (const { label, spare } of rows) assert.ok(spare >= 0, `${code}: ${label} passa ${-spare} px`);
    }
  });

  test('um progresso salvo antes de existir a cena, ou com valores estragados, entra e vê a chegada', () => {
    for (const saved of [
      '{}',
      '{"arrived":"sim","levels":{"campo":{"done":1}}}',
      '{"levels":{"campo":{"eggs":[true]}}}',
    ]) {
      const c = open('desktop', { level: 0, paint: false, storage: new Map([['tatu-no-corre:progresso', saved]]) });
      c.run('game = { ...game, state: STATE.MENU, profile: readProfile() }; beginRun(LEVELS.length);');
      assert.ok(sceneOf(c), saved);
      c.pass(1);
      c.shot();
    }
  });
});

describe('a fila dos filhotes', () => {
  const SECRET = plain(run('SECRETS.map(({ id }) => id)')),
    eggsOf = (ids) => ids.flatMap((id) => [0, 1, 2].map((i) => `${id}/${i}`));
  const lineOf = (profile) => furnitureOf(profile).find(({ kind }) => kind === 'refugioFila'),
    kidsOf = (profile) => (lineOf(profile)?.kids ?? []).map(({ egg }) => egg).sort();
  const withSecrets = (profile, eggs) => ({
    ...profile,
    levels: {
      ...profile.levels,
      ...Object.fromEntries(
        SECRET.map((id) => [
          id,
          { ...plain(run('NEW_LEVEL')), done: 1, eggs: [0, 1, 2].map((i) => eggs.includes(`${id}/${i}`)) },
        ]),
      ),
    },
  });

  test('na chegada saem da porta todos os que ele salvou; depois, só os dos ovos novos', () => {
    const eggs = firstEggs(13),
      more = firstEggs(15);
    assert.deepEqual(kidsOf(profileOf(eggs)), [...eggs].sort());
    assert.deepEqual(kidsOf(profileOf(eggs, { arrived: true, homed: eggs })), []);
    assert.deepEqual(kidsOf(profileOf(more, { arrived: true, homed: eggs })), more.slice(13).sort());
    assert.deepEqual(
      kidsOf(profileOf(eggs, { arrived: true, homed: null })),
      [],
      'num progresso antigo, todos já moram aqui',
    );
    assert.equal(lineOf(profileOf([])).kids.length, 0);
  });

  test('cada um vai da porta até o ninho dele sem dar salto nem sumir no caminho', () => {
    context.__profile = withSecrets(profileOf(firstEggs(30)), eggsOf(SECRET));
    const paths = plain(
      run(`(() => {
      const { items, ground } = freshWorld(__profile, LEVELS.length, view), { kids } = items.find(({ kind }) => kind === 'refugioFila');
      return kids.map((kid) => ({ egg: kid.egg, home: kid.home, time: kid.time, path: Array.from({ length: Math.ceil(kid.time * 60) + 1 }, (_, i) => FILA_REFUGIO.spotOf(kid, Math.min(kid.time, i / 60), ground)) }));
    })()`),
    );
    assert.equal(paths.length, 39);
    for (const { egg, home, time, path } of paths) {
      const start = path[0],
        end = path.at(-1),
        leaps = path.slice(1).map(({ x, y }, i) => Math.hypot(x - path[i].x, y - path[i].y));
      assert.ok(Math.abs(start.x - 231) < 60, `${egg}: começa na porta`);
      assert.ok(
        Math.hypot(end.x - home.x, end.y - home.y) < 3,
        `${egg}: termina a ${Math.hypot(end.x - home.x, end.y - home.y).toFixed(1)} px do ninho`,
      );
      assert.ok(Math.max(...leaps) < 19, `${egg}: anda ${Math.max(...leaps).toFixed(1)} px num quadro`);
      assert.ok(time < 22, `${egg}: demora ${time.toFixed(1)} s`);
    }
  });

  test('o progresso guarda quem já foi para casa, e um valor estragado não derruba nada', () => {
    const c = open('desktop', { level: 0, paint: false }),
      saved = firstEggs(4);
    c.run('globalThis').__profile = profileOf(saved);
    c.run(
      'game = { ...game, state: STATE.ESCAPED, profile: deepFreeze(JSON.parse(JSON.stringify(__profile))) }; beginRun(LEVELS.length);',
    );
    c.pass(8);
    assert.deepEqual(plain(c.run('readProfile().homed')).sort(), [...saved].sort());
    for (const [homed, kept] of [
      ['"campo/0"', null],
      ['[1,null,"campo/0"]', ['campo/0']],
      ['{}', null],
    ]) {
      const { run: ask } = boot(SCREENS.desktop, {
        storage: new Map([['tatu-no-corre:progresso', `{"homed":${homed}}`]]),
      });
      assert.deepEqual(plain(ask('readProfile().homed')), kept, homed);
    }
  });

  test('quem nasceu nas fases secretas só mora no vale depois de salvo, e nada anuncia que falta', () => {
    const guests = (eggs) =>
      furnitureOf(withSecrets(profileOf([]), eggs)).filter(({ kind }) => kind === 'refugioVisita');
    assert.equal(guests([]).length, 0);
    assert.equal(guests(eggsOf(SECRET)).length, 9);
    assert.deepEqual(
      guests([`${SECRET[0]}/1`]).map(({ egg }) => egg),
      [`${SECRET[0]}/1`],
    );
  });
});

describe('o passeio', () => {
  test('parado no banco o tatu senta e a câmera abre o vale; andando, ele se levanta', () => {
    const c = open('desktop', { level: HOME, paint: false });
    c.put(3096);
    c.pass(0.5);
    const before = c.run('game.world.camera.left');
    c.pass(5);
    assert.match(c.run('heroPose(game)'), /^sit/);
    assert.ok(c.run('game.world.camera.left') < before - 50, 'a câmera devia ter andado');
    c.pass(0.4, { move: -1 });
    assert.doesNotMatch(String(c.run('heroPose(game)')), /^sit/);
  });

  test('atravessando a queda, a gruta se mostra inteira de uma vez', () => {
    const c = open('desktop', { level: HOME, paint: false }),
      openedOf = () => c.run('Object.keys(game.world.opened).length');
    c.put(905, 4);
    c.pass(0.2);
    assert.equal(openedOf(), 0, 'do lado de fora ela está escondida');
    c.put(850, 10);
    c.pass(0.1);
    assert.equal(openedOf(), c.run('game.world.map.plugs.length'), 'sobrou um pedaço da tampa');
  });

  test('não há como perder: nem fogo, nem saída, nem obstáculo', () => {
    const [exit, fire, dangers] = plain(
      run(`(() => {
      const world = freshWorld(EMPTY_PROFILE, LEVELS.length, view);
      return [world.level.exit, world.fire, world.items.filter(({ kind }) => kind === 'obstacle' || kind === 'enemy').length];
    })()`),
    );
    assert.deepEqual([exit, fire, dangers], [null, null, 0]);
  });

  test('com os trinta ovos, dois minutos de tudo ao acaso desde a cena da chegada: nada quebra nem vira número inválido', () => {
    const c = open('sepe', { level: 0, paint: false }),
      spot = c.run('globalThis'),
      random = seeded(29);
    spot.__profile = profileOf(firstEggs(30));
    c.run(
      'game = { ...game, state: STATE.ESCAPED, profile: deepFreeze(JSON.parse(JSON.stringify(__profile))) }; beginRun(LEVELS.length);',
    );
    for (let i = 0; i < 120; i++) {
      if (i && i % 12 === 0)
        c.put(Math.round(60 + random() * 3080), random() < 0.5 ? 'Infinity' : Math.round(random() * 300));
      const [move, jump, roll] = [Math.floor(random() * 3) - 1, random() < 0.5, random() < 0.3];
      c.pass(1, (t) => ({ move, jump: jump && t % 0.5 < 0.3, roll: roll && t > 0.4 }));
      if (i % 6 === 0) c.shot();
      const values = c.run(`(() => {
        const { world: { hero, camera, items } } = game;
        const kids = items.flatMap(({ x, height, kid }) => [x, height, kid?.x ?? 0, kid?.y ?? 0]);
        return [hero.x, hero.y, hero.vx, hero.vy, camera.left, camera.y, ...kids];
      })()`);
      assert.ok(values.every(Number.isFinite), `segundo ${i}`);
      assert.equal(c.run('game.state'), 'PLAYING', `segundo ${i}`);
    }
  });

  test('sem habilidade nenhuma se chega a um ninho de cada canto e aos três segredos, e de cada um se volta à porta', () => {
    context.__now = () => process.cpuUsage().user / 1000;
    run(readFileSync(`${root}tools/robo-dentro.js`, 'utf8'));
    const farthest = nestsOf(furnitureOf(profileOf([]))).filter((nest, n) => n % 3 === (nest.look === 'serra' ? 1 : 0));
    const goals = [
      ...farthest.map(({ egg, x, height }) => [egg, [x + 17, height]]),
      ['banco', [3096, 163]],
      ['sabiá', [1712, 374]],
      ['gruta', [700, 9]],
    ];
    assert.equal(goals.length, 13);
    for (const [name, at] of goals) {
      const { found, leg } = run(`ROBO.travel(LEVELS.length, ${JSON.stringify([at, [262, 170]])}, { fire: false })`);
      assert.ok(found, `${name}: ${leg === 1 ? 'não se chega lá' : 'não se volta de lá'}`);
    }
  });
});
