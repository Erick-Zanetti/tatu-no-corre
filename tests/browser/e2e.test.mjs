// Ponta a ponta num navegador de verdade: teclado, mouse, toque, fases, menus, loja, pausa, progresso salvo e tamanho da janela.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import {
  FRAME,
  TABS,
  begin,
  button,
  closeBrowser,
  give,
  inFirefox,
  lose,
  openBrowser,
  place,
  press,
  read,
  saved,
  session,
  win,
} from './support.mjs';

before(openBrowser);
after(closeBrowser);

describe('teclado', { concurrency: TABS }, () => {
  for (const [right, left] of [
    ['ArrowRight', 'ArrowLeft'],
    ['KeyD', 'KeyA'],
  ])
    test(`${right} e ${left} andam para a frente e para trás`, () =>
      session('desktop', async (page) => {
        await begin(page);
        const start = await read(page);
        assert.equal(start.started, false, 'o fogo espera ele se mexer');
        await page.keyboard.down(right);
        await page.clock.runFor(600);
        const ahead = await read(page);
        assert.ok(ahead.x > start.x + 80, `${ahead.x}`);
        assert.ok(ahead.fire > start.fire);
        await page.keyboard.up(right);
        await page.keyboard.down(left);
        await page.clock.runFor(900);
        const back = await read(page);
        assert.ok(back.x < ahead.x - 80 && back.vx < -200);
        await page.keyboard.up(left);
        await page.clock.runFor(500);
        assert.equal((await read(page)).vx, 0);
      }));
  for (const key of ['Space', 'ArrowUp', 'KeyW'])
    test(`${key} pula, e segurar pula mais alto`, () =>
      session('desktop', async (page) => {
        const peak = async (hold) => {
          await begin(page, 0, FRAME);
          const { y } = await read(page);
          await page.keyboard.down(key);
          let top = 0;
          for (let i = 0; i < 40; i++) {
            if (i * FRAME >= hold) await page.keyboard.up(key);
            await page.clock.runFor(FRAME);
            top = Math.max(top, (await read(page)).y - y);
          }
          return top;
        };
        const short = await peak(30),
          full = await peak(700);
        assert.ok(full > 88 && short < full * 0.6 && short > 20, `curto ${short}, cheio ${full}`);
      }));
  for (const key of ['ArrowDown', 'KeyS'])
    test(`${key} rola enquanto está apertada`, () =>
      session('desktop', async (page) => {
        await begin(page);
        await page.keyboard.down('ArrowRight');
        await page.clock.runFor(400);
        await page.keyboard.down(key);
        await page.clock.runFor(500);
        assert.equal((await read(page)).curled, true);
        await page.keyboard.up(key);
        await page.clock.runFor(60);
        assert.equal((await read(page)).curled, false);
      }));
  test('Enter leva do título ao mapa e do mapa à fase; a seta que já vinha apertada vale', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      assert.equal((await read(page)).screen, 'title');
      await page.keyboard.press('Enter');
      await page.clock.runFor(600);
      assert.equal((await read(page)).screen, 'map');
      await page.keyboard.press('Enter');
      await page.clock.runFor(FRAME);
      let now = await read(page);
      assert.equal(now.state, 'PLAYING');
      assert.equal(now.index, 0);
      const { x } = now;
      await page.evaluate(() =>
        window.dispatchEvent(
          new KeyboardEvent('keydown', {
            code: 'ArrowRight',
            key: 'ArrowRight',
            repeat: true,
            bubbles: true,
            cancelable: true,
          }),
        ),
      );
      await page.clock.runFor(500);
      now = await read(page);
      assert.ok(now.x > x + 60, 'continua andando');
    }));
  test('M liga e desliga o som, e a escolha fica salva', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await page.keyboard.press('m');
      await page.clock.runFor(FRAME);
      assert.equal((await read(page)).muted, true);
      assert.equal(await page.getAttribute(button('sound'), 'aria-pressed'), 'false');
      await page.reload();
      assert.equal((await read(page)).muted, true);
      await page.keyboard.press('m');
      assert.equal((await read(page)).muted, false);
    }));
  test('P e Esc pausam; ao voltar há um respiro e a fuga segue', () =>
    session('desktop', async (page) => {
      await begin(page);
      await page.keyboard.down('ArrowRight');
      await page.clock.runFor(300);
      await page.keyboard.press('p');
      const { x } = await read(page);
      await page.clock.runFor(600);
      assert.equal((await read(page)).x, x);
      await page.keyboard.press('Escape');
      await page.clock.runFor(300);
      assert.equal((await read(page)).x, x, 'ainda no respiro');
      await page.clock.runFor(700);
      assert.ok((await read(page)).x > x + 20);
    }));
  test('atalhos do navegador passam direto, e as setas não rolam a página', () =>
    session('desktop', async (page) => {
      const prevented = await page.evaluate(() => {
        const fire = (init) => {
          const event = new KeyboardEvent('keydown', { bubbles: true, cancelable: true, ...init });
          window.dispatchEvent(event);
          return event.defaultPrevented;
        };
        return {
          reload: fire({ key: 'r', code: 'KeyR', ctrlKey: true }),
          down: fire({ key: 'ArrowDown', code: 'ArrowDown' }),
          tab: fire({ key: 'Tab', code: 'Tab' }),
        };
      });
      assert.deepEqual(prevented, { reload: false, down: true, tab: false });
    }));
  test('dá para usar todos os menus só com o teclado', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      const focused = () => page.evaluate(() => document.activeElement?.dataset?.id),
        hit = async (key) => {
          await page.keyboard.press(key);
          await page.clock.runFor(FRAME);
        };
      await hit('ArrowDown');
      assert.equal(await focused(), 'play');
      const reached = new Set();
      for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowRight', 'ArrowDown', 'ArrowLeft', 'ArrowLeft', 'ArrowUp']) {
        await hit(key);
        reached.add(await focused());
      }
      assert.ok(reached.has('den') || reached.has('trophies'), [...reached].join(' '));
      await page.focus(button('den'));
      await hit('Enter');
      assert.equal((await read(page)).screen, 'skills');
      const inside = new Set();
      for (const key of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp']) {
        await hit(key);
        inside.add(await focused());
      }
      assert.ok(
        [...inside].some((id) => id?.startsWith('skill-')),
        [...inside].join(' '),
      );
      await hit('Escape');
      assert.equal((await read(page)).screen, 'title');
    }));
});

describe('fases', { concurrency: TABS }, () => {
  test('a fase termina no abrigo, espera o OK, e a próxima começa parada', () =>
    session('desktop', async (page) => {
      await begin(page);
      await win(page, 0);
      await page.keyboard.press('Enter');
      assert.equal((await read(page)).state, 'ESCAPED', 'um toque atrasado não pula a placa');
      await page.clock.runFor(8000);
      assert.equal((await read(page)).state, 'ESCAPED', 'nada começa sozinho');
      assert.match(await page.textContent('#announcer'), /Fase completa/);
      await page.keyboard.press('Enter');
      await page.clock.runFor(1500);
      const next = await read(page);
      assert.equal(next.state, 'PLAYING');
      assert.equal(next.index, 1);
      assert.equal(next.started, false);
      assert.equal(next.clock, 0);
    }));
  test('o progresso fica salvo: a fase seguinte abre e continua aberta depois de recarregar', () =>
    session('desktop', async (page) => {
      const open = () => page.evaluate(() => canEnter(game.profile, 1));
      assert.equal(await open(), false);
      await begin(page);
      await win(page);
      assert.equal(await open(), true);
      assert.ok((await saved(page)).levels.campo.done > 0);
      await page.reload();
      assert.equal(await open(), true);
    }));
  test('fase fechada não abre nem com Enter nem clicando em começar', () =>
    session('desktop', async (page) => {
      await page.evaluate(() => {
        dispatch({ type: 'open', screen: 'map' });
        dispatch({ type: 'lookLevel', level: LEVELS.length });
      });
      await page.clock.runFor(500);
      await page.keyboard.press('Enter');
      await page.clock.runFor(FRAME);
      assert.equal((await read(page)).state, 'MENU');
    }));
  test('a última fase leva ao refúgio, onde não há fogo', () =>
    session('desktop', async (page) => {
      const last = await page.evaluate(() => LEVELS.length - 1);
      await begin(page, last);
      await win(page);
      await page.keyboard.press('Enter');
      await page.clock.runFor(1500);
      const now = await read(page);
      assert.equal(now.state, 'PLAYING');
      assert.equal(now.level, await page.evaluate(() => REFUGE.id));
      assert.equal(now.fire, undefined);
      await page.keyboard.down('ArrowRight');
      await page.clock.runFor(4000);
      assert.equal((await read(page)).state, 'PLAYING');
    }));
  test('R recomeça a fase na hora, até logo depois de o fogo alcançar', () =>
    session('desktop', async (page) => {
      await begin(page);
      await lose(page, 0);
      await page.keyboard.press('r');
      await page.clock.runFor(FRAME);
      const now = await read(page);
      assert.equal(now.state, 'PLAYING');
      assert.equal(now.index, 0);
      assert.ok(now.score < 5);
    }));
  test('um pulo atrasado não pula a tela de fim, mas depois recomeça', () =>
    session('desktop', async (page) => {
      await begin(page);
      await lose(page, 0);
      await page.evaluate(() => {
        game = { ...game, stateTime: 0 };
      });
      await page.keyboard.press('Space');
      assert.equal((await read(page)).state, 'GAME_OVER');
      await page.clock.runFor(1000);
      await page.keyboard.press('Space');
      assert.equal((await read(page)).state, 'PLAYING');
    }));
  test('os botões da tela de fim funcionam: tentar de novo e mapa', () =>
    session('desktop', async (page) => {
      await begin(page);
      await lose(page);
      await press(page, 'restart');
      assert.equal((await read(page)).state, 'PLAYING');
      await lose(page);
      await press(page, 'map');
      const now = await read(page);
      assert.equal(now.state, 'MENU');
      assert.equal(now.screen, 'map');
    }));
  test('ovo achado e levado ao abrigo fica salvo; largado no caminho, não', () =>
    session('desktop', async (page) => {
      const eggs = async () => ((await saved(page))?.levels?.campo?.eggs ?? []).filter(Boolean).length;
      const grab = () =>
        page.evaluate(() => {
          game = { ...game, world: { ...game.world, eggs: [1] } };
        });
      await begin(page);
      await grab();
      await lose(page);
      assert.equal(await eggs(), 0);
      await begin(page);
      await grab();
      await win(page);
      assert.equal(await eggs(), 1);
    }));
  test('o leitor de tela é avisado', () =>
    session('desktop', async (page) => {
      await begin(page);
      assert.match(await page.textContent('#announcer'), /^fase 1: /i);
      await lose(page);
      assert.match(await page.textContent('#announcer'), /O fogo alcançou/);
    }));
});

describe('toca e conquistas', { concurrency: TABS }, () => {
  const openDen = async (page) => {
    await page.evaluate(() => dispatch({ type: 'open', screen: 'skills' }));
    await page.clock.runFor(600);
  };
  test('comprar habilidade gasta pequis, sobe o nível, fica salvo e vale já na próxima fase', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await give(page, { pequis: 200 });
      await openDen(page);
      await press(page, 'skill-leap');
      const now = await read(page),
        price = await page.evaluate(() => SKILL_PRICES[0]);
      assert.equal(now.profile.skills.leap, 1);
      assert.equal(now.profile.pequis, 200 - price);
      assert.equal((await saved(page)).skills.leap, 1);
      await press(page, 'back');
      assert.equal((await read(page)).state, 'MENU');
      await begin(page);
      assert.ok(await page.evaluate(() => game.world.abilities.jump > 1));
    }));
  test('experimentar não veste; comprar veste; o que já é do jogador veste ao tocar', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await give(page, { pequis: 5000 });
      await openDen(page);
      await press(page, 'tab-wardrobe');
      await page.clock.runFor(500);
      await press(page, 'color-coral');
      let now = await read(page);
      assert.equal(now.ui.browse.color, 'coral');
      assert.equal(now.profile.wearing.color, 'caramelo');
      await press(page, 'buy');
      now = await read(page);
      assert.equal(now.profile.wearing.color, 'coral');
      assert.ok(now.profile.pequis < 5000);
      await press(page, 'color-caramelo');
      assert.equal((await read(page)).profile.wearing.color, 'caramelo');
      await press(page, 'color-coral');
      assert.equal((await saved(page)).wearing.color, 'coral');
    }));
  test('clique duplo no botão que abre a toca não compra nada', () =>
    session('janela', async (page) => {
      await page.clock.runFor(FRAME);
      await give(page, { pequis: 500 });
      const box = await page.locator(button('den')).boundingBox();
      for (const [across, down] of [
        [0.15, 0.3],
        [0.5, 0.5],
        [0.85, 0.7],
      ]) {
        await page.mouse.dblclick(box.x + box.width * across, box.y + box.height * down);
        await page.clock.runFor(FRAME);
        const now = await read(page);
        assert.equal(now.screen, 'skills');
        assert.equal(now.profile.pequis, 500);
        await page.clock.runFor(500);
        await press(page, 'back');
        await page.clock.runFor(500);
      }
    }));
  test('conquistas abrem', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await press(page, 'trophies');
      assert.equal((await read(page)).screen, 'trophies');
    }));
  test('todo botão visível tem nome para o leitor de tela', () =>
    session('desktop', async (page) => {
      for (const screen of ['title', 'map', 'skills', 'wardrobe', 'trophies']) {
        await page.evaluate((name) => dispatch({ type: 'open', screen: name }), screen);
        await page.clock.runFor(FRAME);
        const names = await page
          .locator('#overlay button')
          .evaluateAll((list) => list.map((item) => item.textContent.trim()));
        assert.ok(names.length > 0 && names.every(Boolean), screen);
        assert.equal(new Set(names).size, names.length, `${screen}: nomes repetidos`);
      }
    }));
});

describe('mouse e foco', { concurrency: TABS }, () => {
  test('clicar no cenário do título abre o mapa; botão direito, não', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await page.mouse.click(1500, 700, { button: 'right' });
      assert.equal((await read(page)).screen, 'title');
      await page.mouse.click(1500, 700);
      await page.clock.runFor(FRAME);
      assert.equal((await read(page)).screen, 'map');
    }));
  test('depois de clicar no som, o espaço pula em vez de mexer no som', () =>
    session('desktop', async (page) => {
      await begin(page, 0, 300);
      await press(page, 'sound');
      const { muted } = await read(page);
      await page.keyboard.down('Space');
      await page.clock.runFor(150);
      const now = await read(page);
      assert.equal(now.muted, muted);
      assert.equal(now.grounded, false);
      await page.keyboard.up('Space');
    }));
  test('sair da janela pausa a fuga e solta as teclas', () =>
    session('desktop', async (page) => {
      await begin(page);
      await page.keyboard.down('ArrowRight');
      await page.clock.runFor(100);
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      assert.equal((await read(page)).paused, true);
      assert.equal(await page.evaluate(() => readInput().move), 0);
    }));
});

describe('toque', { concurrency: TABS, skip: inFirefox && 'o Firefox do Playwright não simula toque' }, () => {
  const touch = async (page) => {
    const client = await page.context().newCDPSession(page);
    return {
      send: (type, points) => client.send('Input.dispatchTouchEvent', { type, touchPoints: points }),
      center: async (id) => {
        const box = await page.locator(button(id)).boundingBox();
        return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
      },
    };
  };
  for (const device of ['retrato', 'paisagem', 'sepe']) {
    test(`${device}: setas, rolar e pular com os dois polegares, e o dedo que escorrega de uma seta para a outra`, () =>
      session(device, async (page) => {
        const { send, center } = await touch(page);
        await begin(page, 0, 300);
        const [left, right, roll, jump] = await Promise.all(['left', 'right', 'roll', 'jump'].map(center)),
          { x } = await read(page);
        await send('touchStart', [{ ...right, id: 1 }]);
        await page.clock.runFor(500);
        assert.ok((await read(page)).x > x + 60);
        await send('touchStart', [
          { ...right, id: 1 },
          { ...jump, id: 2 },
        ]);
        await page.clock.runFor(120);
        assert.equal((await read(page)).grounded, false, 'pula com o outro polegar');
        await send('touchEnd', [{ ...right, id: 1 }]);
        await page.clock.runFor(900);
        await send('touchStart', [
          { ...right, id: 1 },
          { ...roll, id: 3 },
        ]);
        await page.clock.runFor(80);
        assert.equal((await read(page)).curled, true);
        await send('touchEnd', [{ ...right, id: 1 }]);
        await page.clock.runFor(600);
        await send('touchMove', [{ ...left, id: 1 }]);
        await page.clock.runFor(700);
        assert.ok((await read(page)).vx < -100, 'o dedo escorregou para a esquerda');
        await send('touchEnd', []);
        await page.clock.runFor(700);
        assert.equal((await read(page)).vx, 0);
      }));
    test(`${device}: com um dedo na tela, o outro consegue pausar`, () =>
      session(device, async (page) => {
        const { send, center } = await touch(page);
        await begin(page, 0, 200);
        const right = await center('right'),
          pause = await center('pause');
        await send('touchStart', [{ ...right, id: 1 }]);
        await page.clock.runFor(50);
        await send('touchStart', [
          { ...right, id: 1 },
          { ...pause, id: 2 },
        ]);
        await page.clock.runFor(30);
        assert.equal((await read(page)).paused, true);
        await send('touchEnd', []);
        await page.clock.runFor(50);
        assert.equal((await read(page)).paused, true, 'soltar não despausa');
      }));
  }
  test('do título à fase só com o dedo', () =>
    session('retrato', async (page) => {
      await page.clock.runFor(FRAME);
      await page.tap(button('play'));
      await page.clock.runFor(600);
      assert.equal((await read(page)).screen, 'map');
      await page.tap(button('play'));
      await page.clock.runFor(FRAME);
      assert.equal((await read(page)).state, 'PLAYING');
    }));
  test('leitor de tela: acionar as setas, PULAR e ROLAR por clique também funciona', () =>
    session('retrato', async (page) => {
      await begin(page, 0, 200);
      const click = (id) => page.evaluate((selector) => document.querySelector(selector).click(), button(id));
      await click('jump');
      await page.clock.runFor(120);
      assert.equal((await read(page)).grounded, false);
      await page.clock.runFor(1200);
      const { x } = await read(page);
      await click('right');
      await page.clock.runFor(300);
      assert.ok((await read(page)).x > x + 10);
      await page.clock.runFor(1500);
      assert.equal((await read(page)).vx, 0);
    }));
  test('a página não rola nem dá zoom com o dedo', () =>
    session('retrato', async (page) => {
      const style = await page.evaluate(() => ({
        touch: getComputedStyle(document.getElementById('stage')).touchAction,
        scroll: document.documentElement.scrollHeight - innerHeight,
      }));
      assert.equal(style.touch, 'none');
      assert.ok(style.scroll <= 0);
    }));
});

describe('robustez', { concurrency: TABS }, () => {
  test(
    'girar o celular no meio da fuga pausa e refaz a tela',
    { skip: inFirefox && 'sem modo celular no Firefox' },
    () =>
      session('retrato', async (page) => {
        await begin(page, 0, 200);
        await page.setViewportSize({ width: 780, height: 390 });
        let now;
        for (let attempt = 0; attempt < 60 && !now?.paused; attempt++) {
          await page.clock.runFor(FRAME);
          now = await read(page);
          await new Promise((done) => setTimeout(done, 20));
        }
        assert.equal(now.paused, true);
        assert.equal(now.state, 'PLAYING');
        assert.ok(await page.evaluate(() => view.width > view.height));
      }),
  );
  test('redimensionar mantém o jogo vivo e cobre a janela', () =>
    session('desktop', async (page) => {
      await begin(page, 0, 500);
      for (const [width, height] of [
        [1366, 657],
        [500, 900],
        [2560, 1300],
        [360, 640],
        [1920, 970],
      ]) {
        await page.setViewportSize({ width, height });
        let box,
          covers = false;
        for (let attempt = 0; attempt < 60 && !covers; attempt++) {
          await page.clock.runFor(FRAME);
          box = await page.locator('#game').boundingBox();
          covers =
            box.x <= 0.5 &&
            box.y <= 0.5 &&
            box.x + box.width >= width &&
            box.y + box.height >= height &&
            box.width < width + 12;
          if (!covers) await new Promise((done) => setTimeout(done, 25));
        }
        assert.ok(covers, `${width}x${height}: ${JSON.stringify(box)}`);
      }
    }));
  test('sem localStorage o jogo funciona igual', () =>
    session(
      'desktop',
      async (page) => {
        await page.keyboard.press('m');
        await begin(page);
        await win(page);
        assert.equal((await read(page)).state, 'ESCAPED');
      },
      {
        before: () => {
          Object.defineProperty(window, 'localStorage', {
            get() {
              throw new DOMException('bloqueado', 'SecurityError');
            },
          });
        },
        expected: /Não foi possível salvar/,
      },
    ));
  test('sem Web Audio o jogo funciona mudo', () =>
    session(
      'desktop',
      async (page) => {
        await begin(page);
        await page.keyboard.press('Space');
        await page.clock.runFor(100);
        assert.equal((await read(page)).state, 'PLAYING');
      },
      {
        before: () => {
          delete window.AudioContext;
          delete window.webkitAudioContext;
        },
      },
    ));
  test('progresso salvo estragado não impede o jogo de abrir', () =>
    session(
      'desktop',
      async (page) => {
        await page.evaluate(() => {
          localStorage.setItem(CONFIG.storage.profile, '{"pequis":');
        });
        await page.reload();
        await page.clock.runFor(100);
        assert.equal((await read(page)).profile.pequis, 0);
      },
      { expected: /Progresso salvo ilegível/ },
    ));
  test('todas as fases abrem, desenham e tocam sem erro nenhum', () =>
    session('desktop', async (page) => {
      const count = await page.evaluate(() => STAGES.length);
      for (let level = 0; level < count; level++) {
        await begin(page, level, 200);
        await page.keyboard.down('ArrowRight');
        await page.clock.runFor(1500);
        await page.keyboard.up('ArrowRight');
        const now = await read(page);
        assert.ok(['PLAYING', 'GAME_OVER'].includes(now.state), `fase ${level + 1}`);
        assert.ok(Number.isFinite(now.x));
      }
    }));
});
