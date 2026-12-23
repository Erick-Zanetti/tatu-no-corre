// Num navegador de verdade: idiomas, ajustes, álbum, fases secretas e controle.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { FRAME, TABS, begin, button, closeBrowser, give, openBrowser, press, read, session, win } from './support.mjs';

before(openBrowser);
after(closeBrowser);
const open = async (page, screen) => {
  await page.evaluate((name) => dispatch({ type: 'open', screen: name }), screen);
  await page.clock.runFor(600);
};
const tongueOn = (page) =>
  page.evaluate(() => ({ tongue, page: document.documentElement.lang, title: document.title, play: say('COMEÇAR') }));
const wait = (page, milliseconds = 600) => page.clock.runFor(milliseconds);

describe('idiomas', { concurrency: TABS }, () => {
  for (const [locale, code, play] of [
    ['pt-BR', 'pt', 'COMEÇAR'],
    ['en-US', 'en', 'START'],
    ['es-MX', 'es', 'EMPEZAR'],
    ['sw-KE', 'en', 'START'],
  ])
    test(`navegador em ${locale} abre o jogo em ${code}`, () =>
      session(
        'desktop',
        async (page) => {
          await wait(page, FRAME);
          const now = await tongueOn(page);
          assert.equal(now.tongue, code);
          assert.equal(now.page.slice(0, 2), code);
          assert.equal(now.play, play);
        },
        { locale },
      ));
  test('o globo troca a língua na hora, e a escolha vale depois de recarregar', () =>
    session('desktop', async (page) => {
      await wait(page, FRAME);
      await press(page, 'tongue');
      await wait(page);
      await press(page, 'speak-es');
      assert.equal((await tongueOn(page)).tongue, 'es');
      assert.equal(await page.locator(button('speak-es')).count(), 0, 'a placa fecha sozinha');
      await page.reload();
      await wait(page, FRAME);
      const now = await tongueOn(page);
      assert.equal(now.tongue, 'es');
      assert.equal(now.page.slice(0, 2), 'es');
    }));
  test('dá para achar a língua e escolher só com o teclado', () =>
    session('desktop', async (page) => {
      await wait(page, FRAME);
      await page.focus(button('tongue'));
      await page.keyboard.press('Enter');
      await wait(page);
      await page.focus(button('speak-en'));
      await page.keyboard.press('Enter');
      await wait(page, FRAME);
      assert.equal((await tongueOn(page)).tongue, 'en');
    }));
});

describe('ajustes', { concurrency: TABS }, () => {
  test('da tela inicial e da pausa: o que se muda vale na hora e fica salvo', () =>
    session('desktop', async (page) => {
      const values = () =>
        page.evaluate(() => ({ music: game.options.music, tips: game.options.tips, paused: game.paused }));
      await wait(page, FRAME);
      const { music } = await values();
      await press(page, 'options');
      await wait(page);
      const less = await page
        .locator('#overlay button')
        .evaluateAll((all) =>
          all.map(({ dataset }) => dataset.id).find((id) => /music.*(less|down|minus)|^less-music/.test(id)),
        );
      assert.ok(less, 'há um botão de baixar a música');
      await press(page, less);
      assert.equal((await values()).music, music - 1);
      await page.keyboard.press('Escape');
      await wait(page, FRAME);
      await begin(page);
      await page.keyboard.press('p');
      await wait(page);
      await press(page, 'options');
      await wait(page);
      await press(page, 'tune-tips');
      assert.equal((await values()).tips, 0);
      await page.keyboard.press('Escape');
      await wait(page, FRAME);
      assert.equal((await values()).paused, true, 'fechar os ajustes volta para a pausa');
      await page.reload();
      await wait(page, FRAME);
      const now = await values();
      assert.equal(now.music, music - 1);
      assert.equal(now.tips, 0);
    }));
});

describe('álbum', { concurrency: TABS }, () => {
  test('o filhote do ovo salvo aparece no ninho dele, e tocar conta quem é', () =>
    session('desktop', async (page) => {
      await begin(page);
      await page.evaluate(() => {
        game = { ...game, world: { ...game.world, eggs: [1] } };
      });
      await win(page);
      await open(page, 'album');
      await press(page, 'nest-0-0');
      const looked = () =>
        page.evaluate(() => ({
          ...game.ui.nest,
          name: document.querySelector('#overlay button[aria-pressed="true"][data-id^="nest"]')?.textContent ?? '',
        }));
      assert.equal((await looked()).egg, 0);
      await press(page, 'nest-0-1');
      const now = await looked();
      assert.equal(now.egg, 1);
      assert.match(now.name, /nasceu do/i);
      await press(page, 'back');
      assert.equal((await read(page)).state, 'MENU');
    }));
});

describe('fases secretas', { concurrency: TABS }, () => {
  test('a porta escondida leva a uma delas, que fica no mapa para sempre', () =>
    session('desktop', async (page) => {
      const [door, host] = await page.evaluate(() => {
        const { id, secret } = SECRETS.find((level) => level.secret.door);
        return [id, stageIndex(secret.beside)];
      });
      await begin(page, host);
      await page.evaluate((to) => react({ type: 'door', to }), door);
      await wait(page, 400);
      assert.equal((await read(page)).level, door);
      await page.reload();
      await open(page, 'map');
      assert.ok(await page.evaluate((id) => canEnter(game.profile, stageIndex(id)), door));
      await page.evaluate((id) => dispatch({ type: 'lookLevel', level: stageIndex(id) }), door);
      await wait(page, 2500);
      await press(page, 'play');
      await wait(page, 200);
      assert.equal((await read(page)).level, door);
    }));
  test('terminar uma delas mostra a placa, e o OK leva de volta à viagem', () =>
    session('desktop', async (page) => {
      const index = await page.evaluate(() => stageIndex(SECRETS[0].id));
      await page.evaluate(
        ({ id }) => {
          game = { ...game, profile: { ...game.profile, doors: [id] } };
        },
        { id: await page.evaluate(() => SECRETS[0].id) },
      );
      await begin(page, index);
      await win(page);
      assert.match(await page.textContent('#announcer'), /completa/i);
      await page.keyboard.press('Enter');
      await wait(page, 1500);
      const now = await read(page);
      assert.equal(now.state, 'PLAYING');
      assert.equal(now.index, 0, 'a primeira fase por fazer');
    }));
});

describe('controle', { concurrency: TABS }, () => {
  // Um controle de mentira: o teste diz que botões estão apertados
  const pad = () => {
    const buttons = Array.from({ length: 17 }, () => ({ pressed: false, value: 0 })),
      one = {
        id: 'Xbox Wireless Controller',
        index: 0,
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons,
      };
    window.pad = one;
    Object.defineProperty(navigator, 'getGamepads', { value: () => [window.pad] });
  };
  const hold = (page, index, pressed) =>
    page.evaluate(
      ([i, on]) => {
        window.pad.buttons[i] = { pressed: on, value: Number(on) };
      },
      [index, pressed],
    );
  const tap = async (page, index) => {
    await hold(page, index, true);
    await wait(page, 60);
    await hold(page, index, false);
    await wait(page, 60);
  };
  test('do título à fase, corre, pula, pausa e volta só com ele', () =>
    session(
      'desktop',
      async (page) => {
        await wait(page, 100);
        await tap(page, 0);
        await wait(page);
        assert.equal((await read(page)).screen, 'map');
        await tap(page, 0);
        await wait(page, 200);
        let now = await read(page);
        assert.equal(now.state, 'PLAYING');
        const { x } = now;
        await hold(page, 15, true);
        await wait(page, 700);
        now = await read(page);
        assert.ok(now.x > x + 80, 'o direcional anda');
        await hold(page, 0, true);
        await wait(page, 120);
        assert.equal((await read(page)).grounded, false, 'o A pula');
        await hold(page, 0, false);
        await hold(page, 15, false);
        await wait(page, 900);
        await tap(page, 9);
        assert.equal((await read(page)).paused, true);
        await tap(page, 9);
        assert.equal((await read(page)).paused, false);
      },
      { before: pad },
    ));
  test('tirar o controle no meio da fuga pausa', () =>
    session(
      'desktop',
      async (page) => {
        await wait(page, 100);
        await begin(page, 0, 200);
        await hold(page, 15, true);
        await wait(page, 200);
        await page.evaluate(() => {
          window.pad = null;
        });
        await wait(page, 60);
        assert.equal((await read(page)).paused, true);
      },
      { before: pad },
    ));
});

describe('a página', { concurrency: TABS }, () => {
  // Espera de verdade, porque o navegador responde no tempo dele, e não no do teste
  const until = async (check) => {
    for (let i = 0; i < 40 && !(await check()); i++)
      await new Promise((resolve) => {
        setTimeout(resolve, 50);
      });
    assert.ok(await check());
  };
  test('o ícone do canto abre a tela cheia, e a tecla F sai dela no meio da fuga', () =>
    session('desktop', async (page) => {
      const isFull = () => page.evaluate(() => Boolean(document.fullscreenElement));
      await wait(page, FRAME);
      await press(page, 'full');
      await until(isFull);
      await wait(page, FRAME);
      assert.equal(await page.locator(button('full')).getAttribute('aria-pressed'), 'true');
      await begin(page);
      await page.keyboard.press('f');
      await until(async () => !(await isFull()));
      assert.equal((await read(page)).paused, false);
    }));
  test('apagar o progresso pergunta antes, e depois de recarregar tudo continua no começo', () =>
    session('desktop', async (page) => {
      await begin(page);
      await win(page);
      await page.reload();
      await wait(page, FRAME);
      assert.equal(await page.evaluate(() => levelsDone(game.profile)), 1);
      await press(page, 'options');
      await press(page, 'erase');
      assert.equal(await page.evaluate(() => levelsDone(game.profile)), 1);
      await press(page, 'erase-all');
      await page.reload();
      await wait(page, FRAME);
      assert.equal(await page.evaluate(() => levelsDone(game.profile)), 0);
    }));
});
