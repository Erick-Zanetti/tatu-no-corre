// A escolha da língua: o globo na tela inicial, o botão nos ajustes, o que fica salvo e o que a página diz ao navegador.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const load = (name = 'desktop', options = {}) => {
  const app = boot(SCREENS[name], options);
  if (SCREENS[name][3]) app.run('applyView({ touch: true })');
  return app;
};
const send = (app, action) => {
  app.context.__action = action;
  app.run('dispatch(__action)');
};
const buttons = (app) =>
  app.run(
    'currentScreen({ view, game, clock: 0, muted: false, held: {} }).buttons.map(({ id, label, text, area, action, disabled, pressed, style }) => ({ id, label, text, area, action, disabled, pressed, isGold: style === GOLD }))',
  );
const find = (app, id) => buttons(app).find((button) => button.id === id),
  tap = (app, id) => {
    const button = find(app, id);
    assert.ok(button && !button.disabled, `falta o botão ${id}`);
    send(app, button.action);
  };
const saved = (app) => JSON.parse(app.storage.get(app.run('CONFIG.storage.options')) ?? 'null');
const open = (app) => {
  tap(app, 'tongue');
  return app;
};
// Todas as línguas, página por página
const listed = (app) => {
  const found = [];
  for (;;) {
    found.push(...buttons(app).filter(({ id }) => id.startsWith('speak-')));
    const next = find(app, 'tongues-next');
    if (!next || next.disabled) return found;
    send(app, next.action);
  }
};

describe('escolher a língua', () => {
  test('o globo da tela inicial abre a lista, com todas as línguas pelo nome delas e a de agora acesa', () => {
    const app = open(load()),
      all = listed(app);
    assert.deepEqual(
      all.map(({ text }) => text),
      [...app.run('Object.values(LANGUAGES).map(({ name }) => name)')],
    );
    assert.deepEqual(
      all.filter(({ isGold }) => isGold).map(({ id }) => id),
      ['speak-pt'],
    );
  });
  test('escolher muda os textos na hora, fecha a lista e fica salvo', () => {
    const storage = new Map(),
      app = open(load('desktop', { storage }));
    send(app, listed(app).find(({ id }) => id === 'speak-en').action);
    assert.equal(app.run('tongue'), 'en');
    assert.equal(app.run('Boolean(game.tuning)'), false);
    assert.equal(app.run('game.screen'), 'title');
    assert.equal(saved(app).language, 'en');
    assert.notEqual(find(app, 'play').label, 'Jogar');
    assert.equal(load('desktop', { storage }).run('tongue'), 'en', 'na próxima visita ele abre igual');
  });
  test('a página diz ao navegador e ao leitor de tela em que língua está', () => {
    const app = load();
    assert.equal(app.run('document.documentElement.lang'), 'pt-BR');
    send(app, { type: 'speak', code: 'en' });
    assert.equal(app.run('document.documentElement.lang'), 'en');
    assert.notEqual(app.run("document.getElementById('game').getAttribute('aria-label')"), '');
    assert.match(app.run("document.getElementById('game').getAttribute('aria-label')"), /armadillo/i);
  });
  test('sem escolha, vale a língua do navegador; a escolha vale mais que ela', () => {
    assert.equal(load('desktop', { languages: ['es-AR', 'en'] }).run('tongue'), 'es');
    assert.equal(load('desktop', { languages: ['th'] }).run('tongue'), 'en');
    const storage = new Map(),
      app = load('desktop', { storage, languages: ['es-AR'] });
    send(app, { type: 'speak', code: 'pt' });
    assert.equal(load('desktop', { storage, languages: ['es-AR'] }).run('tongue'), 'pt');
  });
  test('mexer no volume não fixa a língua do navegador como escolha', () => {
    const app = load('desktop', { languages: ['es'] });
    send(app, { type: 'tune', id: 'music', step: -1 });
    assert.equal(saved(app).language, 'auto');
  });
  test('língua salva que o jogo não tem não quebra: volta a do navegador', () => {
    for (const language of ['klingon', 7, null, 'toString']) {
      const storage = new Map([['tatu-no-corre/options', JSON.stringify({ language })]]),
        app = load('desktop', { storage });
      storage.set(app.run('CONFIG.storage.options'), JSON.stringify({ language }));
      assert.equal(load('desktop', { storage, languages: ['es'] }).run('tongue'), 'es', String(language));
    }
  });
  test('dos ajustes também se chega à lista, até no meio da fuga, que continua parada', () => {
    const app = load();
    app.run('beginRun(0); setPaused(true)');
    send(app, { type: 'tuning', open: true });
    tap(app, 'tongue');
    assert.ok(listed(app).length > 1);
    send(app, { type: 'speak', code: 'es' });
    assert.equal(app.run('game.paused'), true);
    assert.equal(app.run('tongue'), 'es');
    assert.ok(find(app, 'resume'));
  });
  test('Esc, OK e o botão de voltar fecham sem trocar', () => {
    for (const close of ['commandBack()', 'confirm()', null]) {
      const app = open(load());
      if (close) app.run(close);
      else tap(app, 'close');
      assert.equal(app.run('Boolean(game.tuning)'), false, close);
      assert.equal(app.run('tongue'), 'pt');
      assert.ok(find(app, 'play'));
    }
  });
  test('o desenho dela não repete os botões de trás', () => {
    const app = open(load());
    assert.equal(find(app, 'play'), undefined);
  });
});

describe('a lista em cada tela', () => {
  for (const name of Object.keys(SCREENS))
    test(name, () => {
      const app = open(load(name)),
        { width, height, unit } = app.run('({ width: view.width, height: view.height, unit: view.unit })'),
        names = new Set();
      for (;;) {
        const here = buttons(app);
        for (const { id, area } of here) {
          assert.ok(
            area.x >= 0 && area.y >= 0 && area.x + area.width <= width && area.y + area.height <= height,
            `${id} fora da tela: ${JSON.stringify(area)}`,
          );
          if (SCREENS[name][3] && id.startsWith('speak-'))
            assert.ok(
              Math.min(area.width, area.height) * unit >= 34,
              `${id} pequeno para o dedo: ${area.width * unit}x${area.height * unit}`,
            );
        }
        for (const [i, one] of here.entries())
          for (const two of here.slice(i + 1))
            assert.ok(
              one.area.x + one.area.width <= two.area.x ||
                two.area.x + two.area.width <= one.area.x ||
                one.area.y + one.area.height <= two.area.y ||
                two.area.y + two.area.height <= one.area.y,
              `${one.id} em cima de ${two.id}`,
            );
        here.filter(({ id }) => id.startsWith('speak-')).forEach(({ id }) => names.add(id));
        const next = find(app, 'tongues-next');
        if (!next || next.disabled) break;
        send(app, next.action);
      }
      assert.equal(names.size, app.run('Object.keys(LANGUAGES).length'));
    });
});
