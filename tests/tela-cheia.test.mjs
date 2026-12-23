// A tela cheia: pelo ícone do canto da tela inicial ou pela tecla F, e só onde o navegador deixa.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../tools/pagina.mjs';

// Um navegador que deixa: guarda os pedidos, e "refuses" é o que se nega a abrir
const allow = (page, { refuses = false } = {}) => {
  const asked = [],
    { document } = page;
  document.fullscreenEnabled = true;
  document.documentElement.requestFullscreen = async () => {
    asked.push('abre');
    if (refuses) throw new Error('não deixo');
    document.fullscreenElement = document.documentElement;
  };
  document.exitFullscreen = async () => {
    asked.push('fecha');
    document.fullscreenElement = null;
  };
  page.pass(0.05);
  return asked;
};

describe('tela cheia', () => {
  test('onde o navegador não deixa, não há botão, e a tecla não faz nada', () => {
    const page = launch('desktop');
    assert.equal(page.button('full'), undefined);
    page.tap('KeyF', 'f');
    assert.equal(page.state(), 'MENU/title');
  });

  test('o ícone do canto abre e, apertado de novo, fecha', async () => {
    const page = launch('desktop'),
      asked = allow(page);
    page.click('full');
    await null;
    page.pass(0.05);
    assert.deepEqual(asked, ['abre']);
    assert.equal(page.button('full').getAttribute('aria-pressed'), 'true');
    page.click('full');
    assert.deepEqual(asked, ['abre', 'fecha']);
  });

  test('a tecla F abre no meio da fuga, sem pausar nem mexer no tatu', () => {
    const page = launch('desktop'),
      asked = allow(page);
    page.run('beginRun(0)');
    page.pass(0.5);
    const before = page.run('game.world.hero.x');
    page.tap('KeyF', 'f');
    page.pass(0.2);
    assert.deepEqual(asked, ['abre']);
    assert.equal(page.state(), 'PLAYING/0');
    assert.equal(page.run('game.world.hero.x'), before);
  });

  test('se ele se nega na hora, o jogo segue', async (t) => {
    t.mock.method(console, 'warn', () => {});
    const page = launch('desktop'),
      asked = allow(page, { refuses: true });
    page.click('full');
    await new Promise((resolve) => {
      setImmediate(resolve);
    });
    page.pass(0.2);
    assert.deepEqual(asked, ['abre']);
    assert.equal(page.state(), 'MENU/title');
  });
});
