// O que se adianta com o título parado: a toca, o guarda-roupa e o mapa abrem na hora, e nada se pinta duas vezes.
// A medida é quantos pontos se pintaram, e não quanto tempo levou: assim ela não muda com a pressa da máquina.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../tools/pagina.mjs';

const start = (screen, seconds) => {
  const page = launch(screen, { progress: 3 });
  page.pass(seconds);
  page.run(
    'globalThis.__dots = 0; { const real = Raster.prototype.set; Raster.prototype.set = function (x, y, color) { globalThis.__dots++; return real.call(this, x, y, color); }; }',
  );
  // Abre uma tela e diz quantos pontos o primeiro quadro dela pintou
  const open = (name) => {
    page.run(`globalThis.__dots = 0; dispatch({ type: 'open', screen: '${name}' })`);
    page.pass(1 / 60);
    return page.run('globalThis.__dots');
  };
  const few = page.run('view.width * view.height') / 4; // bem menos que a toca inteira, que tem o tamanho da tela; sobra para os desenhos próprios de cada uma
  return { ...page, open, few };
};

describe('com o título parado', () => {
  for (const screen of ['desktop', 'retrato'])
    test(`${screen}: a toca, os filhotes e o guarda-roupa ficam prontos, e abrir cada um não pinta nada de grande`, () => {
      const { open, few } = start(screen, 14);
      for (const name of ['skills', 'album', 'wardrobe', 'trophies', 'map']) {
        const dots = open(name);
        assert.ok(dots < few, `${name}: ${dots} pontos no primeiro quadro`);
      }
    });
  test('o preparo vai aos poucos: nenhum quadro do título leva um pedaço grande', () => {
    const page = start('desktop', 2);
    let most = 0; // o cenário do título, que se pinta antes, já está pronto
    for (let i = 0; i < 720; i++) {
      page.run('globalThis.__dots = 0');
      page.pass(1 / 60);
      most = Math.max(most, page.run('globalThis.__dots'));
    }
    assert.ok(most < page.few / 2, `${most} pontos num quadro só`);
  });
});

describe('na toca', () => {
  test('no celular em pé, ir e voltar entre as habilidades e os filhotes não pinta a toca outra vez', () => {
    const { open, few } = start('sepe', 0.5);
    for (const name of ['skills', 'album', 'trophies']) open(name);
    for (const name of ['skills', 'album', 'skills', 'trophies']) {
      const dots = open(name);
      assert.ok(dots < few, `${name}: ${dots} pontos ao voltar`);
    }
  });
  test('aberta antes de o preparo acabar, ela aparece inteira e igual à que se pinta de uma vez', () => {
    for (const seconds of [0.2, 5, 6]) {
      const { run, open } = start('desktop', seconds);
      open('skills');
      assert.equal(
        run(`(() => { const { floorY } = currentScreen({ view, game, clock: 0, muted: false, held: {} }), whole = new Raster(view.width, view.height, COLOR.burrow); burrowParts(whole, COLOR, { floorY }).forEach((paint) => paint());
        return whole.pixels.reduce((count, color, i) => count + Number(color !== burrowFor(view, floorY).pixels[i]), 0); })()`),
        0,
        `aberta aos ${seconds} s`,
      );
    }
  });
  test('a miniatura de cada lenço e de cada chapéu é a peça como o tatu a veste', () => {
    const { run } = start('desktop', 0.2);
    assert.deepEqual(
      [
        ...run(`[['neck', NECKS], ['hat', HATS]].flatMap(([slot, all]) => Object.keys(all).filter((id) => { const { sprite } = THUMB_VIEWS[slot](id), { idle1 } = dressedHero({ hat: 'none', neck: 'red', [slot]: id });
      return sprite.width !== idle1.width || sprite.height !== idle1.height || sprite.pixels.some((color, i) => color !== idle1.pixels[i]); }))`),
      ],
      [],
    );
  });
});
