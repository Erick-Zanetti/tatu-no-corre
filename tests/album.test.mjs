// O álbum dos filhotes, na toca: um ninho para cada ovo secreto, sem contar o que ainda não foi achado.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const load = (screen = 'desktop') => {
  const app = boot(SCREENS[screen]);
  if (SCREENS[screen][3]) app.run('applyView({ touch: true })');
  return app;
};
const app = load(),
  run = app.run,
  send = (action, on = app) => on.run(`dispatch(${JSON.stringify(action)})`);
const screenOf = (on = app) => on.run('currentScreen({ view, game, clock: 0, muted: false, held: {} })'),
  nests = (on = app) => [...screenOf(on).buttons].filter(({ id }) => id.startsWith('nest-'));
// "eggs" é o que foi salvo na fase 1; "seen", o que já foi visto
const enter = ({ eggs = [false, false, false], seen = eggs, done = 1 } = {}, on = app) => {
  on.run(
    `game = createGame(view, { ...EMPTY_PROFILE, levels: { [LEVELS[0].id]: { ...levelRecord(EMPTY_PROFILE, LEVELS[0].id), done: ${done}, eggs: ${JSON.stringify(eggs)}, seen: ${JSON.stringify(seen)} } } })`,
  );
  send({ type: 'open', screen: 'album' }, on);
};
const written = (on = app) =>
  on.run(
    "(() => { const { looked: { level, egg } } = albumView(planAlbum(view, denFrame(view, game, '').bodyTop, albumShelves(game.profile).length), game); return nestStory(game.profile, albumShelves(game.profile)[level], egg).join(' | '); })()",
  );

describe('álbum dos filhotes', () => {
  test('é uma aba da toca e tem um ninho por ovo secreto', () => {
    enter();
    assert.ok([...screenOf().buttons].some(({ id }) => id === 'tab-album'));
    let count = 0;
    const pages = run('albumPages(view)');
    for (let page = 0; page < pages; page++) {
      send({ type: 'page', to: page });
      count += nests().length;
    }
    assert.equal(count, run('LEVELS.length') * 3);
  });
  test('fase secreta só ganha prateleira depois de achada', () => {
    const shelves = (doors) => run(`albumShelves({ ...EMPTY_PROFILE, doors: ${JSON.stringify(doors)} }).length`),
      door = run('SECRETS.find(({ secret }) => secret.door).id');
    assert.equal(shelves([]), run('LEVELS.length'));
    assert.equal(shelves([door]), run('LEVELS.length') + 1);
  });
  test('quem nasceu mostra o nome; do que falta só se sabe a pista, e de fase fechada, nada', () => {
    run('globalThis.__hatch = LEVELS[0].eggs[1].hatch?.name ?? LEVELS[0].eggs[1].name');
    enter({ eggs: [false, true, false] });
    const [first, second] = nests(),
      last = nests().at(-1),
      hidden = run('LEVELS[0].eggs[0].name'),
      hint = run('LEVELS[0].eggs[0].hint');
    assert.match(second.label.toUpperCase(), new RegExp(run('__hatch')));
    assert.ok(!first.label.toUpperCase().includes(hidden), first.label);
    assert.ok(first.label.toUpperCase().includes(hint), first.label);
    const locked = run(
      "[...currentScreen({ view, game: { ...game, profile: EMPTY_PROFILE }, clock: 0, muted: false, held: {} }).buttons].filter(({ id }) => id.startsWith('nest-')).at(-1).label",
    );
    assert.ok(!locked.toUpperCase().includes(run('LEVELS.at(-1).name')), locked);
    assert.ok(last);
  });
  test('ovo visto e perdido é outra coisa que ovo nunca visto', () => {
    enter({ seen: [true, false, false] });
    const [first, second] = nests();
    assert.match(first.label, /perdido/i);
    assert.match(second.label, /vazio/i);
  });
  test('escolher um ninho conta a história dele embaixo; escolher de novo faz o filhote pular', () => {
    enter({ eggs: [true, false, false] });
    send({ type: 'lookNest', level: 0, egg: 2 });
    assert.ok(written().includes(run('LEVELS[0].eggs[2].hint')));
    send({ type: 'lookNest', level: 0, egg: 0 });
    assert.ok(written().includes(run('LEVELS[0].eggs[0].hatch?.name ?? LEVELS[0].eggs[0].name')), written());
    assert.equal(run('game.ui.nestAt'), run('game.time'));
  });
  test('abre mostrando quem já nasceu, se houver', () => {
    enter({ eggs: [false, false, true] });
    assert.ok(written().includes(run('LEVELS[0].eggs[2].hatch?.name ?? LEVELS[0].eggs[2].name')), written());
  });
  test('abre na página de quem nasceu por último, e virar a página troca também o rodapé', () => {
    const phone = load('sepe');
    phone.run(
      'game = createGame(view, { ...EMPTY_PROFILE, levels: Object.fromEntries(LEVELS.map(({ id }, i) => [id, { ...levelRecord(EMPTY_PROFILE, id), done: 1, eggs: [i === LEVELS.length - 1, false, false] }])) })',
    );
    send({ type: 'open', screen: 'album' }, phone);
    const last = phone.run('LEVELS.length') - 1,
      shown = () => nests(phone).map(({ id }) => id);
    assert.ok(shown().includes(`nest-${last}-0`));
    assert.ok(written(phone).includes(phone.run('LEVELS.at(-1).eggs[0].hatch?.name ?? LEVELS.at(-1).eggs[0].name')));
    send({ type: 'page', to: 0 }, phone);
    assert.ok(shown().includes('nest-0-0'));
    if (phone.run('albumPages(view)') > 1) assert.match(written(phone), /NINHO VAZIO/);
  });
  test('no alto fica a conta dos ovos, e não a dos pequis', () => {
    enter({ eggs: [true, true, false] });
    assert.equal(run('denCount(game).text'), `2/${run('EGGS_IN_ALL')}`);
    send({ type: 'open', screen: 'skills' });
    assert.equal(run('denCount(game).text'), String(run('game.profile.pequis')));
  });
  test('no celular os ninhos cabem o dedo', () => {
    for (const name of ['retrato', 'sepe', 'paisagem', 'sedeitado']) {
      const phone = load(name);
      enter({}, phone);
      const { unit } = phone.run('view');
      for (const { id, area } of nests(phone))
        assert.ok(Math.min(area.width, area.height) * unit >= 40, `${name} ${id} ${JSON.stringify(area)}`);
    }
  });
});
