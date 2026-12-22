// Ponta a ponta num navegador de verdade: teclado, mouse, toque, menus, loja, pausa, progresso salvo e tamanho da janela.
import { test, describe, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { openBrowser, openGame, inFirefox } from './support.mjs';

let browser;
before(async () => {
  browser = await openBrowser();
});
after(async () => {
  await browser.close();
});

const FRAME = 17; // um quadro, em milissegundos
const TABS = 2; // abas abertas ao mesmo tempo
const session = async (device, run, options = {}) => {
  const opened = await openGame(browser, device, options);
  try {
    await run(opened.page, opened);
    assert.deepEqual(
      opened.problems.filter((problem) => !(options.expected ?? /^$/).test(problem)),
      [],
      'console limpo',
    );
  } finally {
    await opened.context.close();
  }
};
const read = (page) =>
  page.evaluate(() => {
    const { state, screen, paused, resume, stateTime, newRecord, profile, ui, world } = game,
      { hero } = world;
    return {
      state,
      screen,
      paused,
      resume,
      stateTime,
      newRecord,
      profile,
      ui,
      score: world.score,
      x: hero.x,
      y: hero.y,
      curled: isCurled(hero),
      grounded: hero.grounded,
      muted: sound.isMuted(),
    };
  });
const button = (id) => `#overlay button[data-id="${id}"]`;
const press = async (page, id) => {
  await page.click(button(id));
  await page.clock.runFor(FRAME);
};
const begin = async (page, milliseconds = 100) => {
  await page.evaluate(() => {
    beginRun();
  });
  await page.clock.runFor(milliseconds);
};
const lose = async (page, wait = 1200) => {
  await page.evaluate(() => {
    if (game.state !== STATE.PLAYING) beginRun();
    let guard = 0;
    while (game.state === STATE.PLAYING && guard++ < 30000) advance(1 / 30);
  });
  await page.clock.runFor(wait);
};
const give = (page, profile) =>
  page.evaluate((extra) => {
    game = { ...game, profile: { ...game.profile, ...extra } };
  }, profile);
const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem(CONFIG.storage.profile)));

describe('teclado', { concurrency: TABS }, () => {
  for (const key of ['Space', 'ArrowUp', 'KeyW'])
    test(`${key} começa a fuga e já pula`, () =>
      session('desktop', async (page) => {
        assert.equal((await read(page)).state, 'MENU');
        await page.keyboard.down(key);
        await page.clock.runFor(150);
        const now = await read(page);
        assert.equal(now.state, 'PLAYING');
        assert.ok(now.y > 10, `altura ${now.y}`);
        await page.keyboard.up(key);
      }));
  for (const key of ['ArrowDown', 'KeyS'])
    test(`${key} rola enquanto está apertada`, () =>
      session('desktop', async (page) => {
        await begin(page);
        await page.keyboard.down(key);
        await page.clock.runFor(500);
        assert.equal((await read(page)).curled, true);
        await page.keyboard.up(key);
        await page.clock.runFor(60);
        assert.equal((await read(page)).curled, false);
      }));
  test('soltar cedo dá um pulo menor', () =>
    session('desktop', async (page) => {
      const peak = async (hold) => {
        await begin(page, FRAME);
        await page.keyboard.down('Space');
        let top = 0;
        for (let i = 0; i < 40; i++) {
          if (i * FRAME >= hold) await page.keyboard.up('Space');
          await page.clock.runFor(FRAME);
          top = Math.max(top, (await read(page)).y);
        }
        return top;
      };
      const short = await peak(30),
        full = await peak(700);
      assert.ok(short < full * 0.7 && short > 30, `curto ${short}, cheio ${full}`);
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
  test('P e Esc pausam; ao voltar há um respiro e a corrida segue', () =>
    session('desktop', async (page) => {
      await begin(page, 200);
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
      await hit('ArrowLeft');
      assert.equal(await focused(), 'den');
      await hit('Enter');
      assert.equal((await read(page)).screen, 'skills');
      const reached = new Set();
      for (const key of ['ArrowDown', 'ArrowDown', 'ArrowRight', 'ArrowDown', 'ArrowDown', 'ArrowDown', 'ArrowUp']) {
        await hit(key);
        reached.add(await focused());
      }
      assert.ok(
        [...reached].some((id) => id?.startsWith('skill-')),
        [...reached].join(' '),
      );
      await hit('Escape');
      assert.equal((await read(page)).screen, 'title');
    }));
});

describe('fim de jogo', { concurrency: TABS }, () => {
  test('R recomeça na hora, até logo depois de o fogo alcançar', () =>
    session('desktop', async (page) => {
      await lose(page, 0);
      assert.equal((await read(page)).state, 'GAME_OVER');
      await page.keyboard.press('r');
      await page.clock.runFor(FRAME);
      const now = await read(page);
      assert.equal(now.state, 'PLAYING');
      assert.ok(now.score < 5);
    }));
  test('um pulo atrasado não pula a tela de fim, mas depois recomeça', () =>
    session('desktop', async (page) => {
      await lose(page, 0);
      await page.keyboard.press('Space');
      assert.equal((await read(page)).state, 'GAME_OVER');
      await page.clock.runFor(1000);
      await page.keyboard.press('Space');
      assert.equal((await read(page)).state, 'PLAYING');
    }));
  test('o botão JOGAR DE NOVO recomeça, e TOCA abre a toca', () =>
    session('desktop', async (page) => {
      await lose(page);
      await press(page, 'restart');
      assert.equal((await read(page)).state, 'PLAYING');
      await lose(page);
      await press(page, 'den');
      const now = await read(page);
      assert.equal(now.state, 'MENU');
      assert.equal(now.screen, 'skills');
    }));
  test('recorde, pequis e totais são salvos e voltam ao abrir a página', () =>
    session('desktop', async (page) => {
      await lose(page);
      const now = await read(page),
        high = now.profile.highScores.ventania;
      assert.ok(high > 0);
      assert.equal(high, now.score);
      assert.equal(now.newRecord, true);
      assert.ok(now.profile.totals.distance > 1000);
      assert.deepEqual(await saved(page), now.profile);
      await page.reload();
      assert.equal((await read(page)).profile.highScores.ventania, high);
    }));
  test('pontuação menor não apaga o recorde', () =>
    session('desktop', async (page) => {
      await give(page, { highScores: { ventania: 90000 } });
      await lose(page);
      const now = await read(page);
      assert.equal(now.profile.highScores.ventania, 90000);
      assert.equal(now.newRecord, false);
    }));
  test('o leitor de tela é avisado', () =>
    session('desktop', async (page) => {
      await lose(page);
      assert.match(await page.textContent('#announcer'), /Fim de jogo\. Pontuação \d+/);
    }));
});

describe('toca e conquistas', { concurrency: TABS }, () => {
  test('comprar habilidade gasta pequis, sobe o nível e fica salvo', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await give(page, { pequis: 200 });
      await press(page, 'den');
      await page.clock.runFor(500);
      await press(page, 'skill-leap');
      const now = await read(page),
        price = await page.evaluate(() => SKILL_PRICES[0]);
      assert.equal(now.profile.skills.leap, 1);
      assert.equal(now.profile.pequis, 200 - price);
      assert.equal((await saved(page)).skills.leap, 1);
      await press(page, 'back');
      assert.equal((await read(page)).screen, 'title');
    }));
  test('clique duplo em TOCA no fim de jogo, numa janela pequena, abre a toca e não compra nada', () =>
    session('janela', async (page) => {
      await begin(page);
      await give(page, { pequis: 500 });
      await lose(page);
      const box = await page.locator(button('den')).boundingBox();
      for (const [across, down] of [
        [0.15, 0.3],
        [0.5, 0.5],
        [0.85, 0.7],
      ]) {
        const { pequis } = (await read(page)).profile;
        await page.mouse.dblclick(box.x + box.width * across, box.y + box.height * down);
        await page.clock.runFor(FRAME);
        const now = await read(page);
        assert.equal(now.screen, 'skills');
        assert.equal(now.profile.pequis, pequis);
        await press(page, 'back');
        await begin(page);
        await lose(page);
      }
    }));
  test('a habilidade comprada vale já na próxima fuga', () =>
    session('desktop', async (page) => {
      const peak = async () => {
        await begin(page, FRAME);
        await page.keyboard.down('Space');
        let top = 0;
        for (let i = 0; i < 30; i++) {
          await page.clock.runFor(FRAME);
          top = Math.max(top, (await read(page)).y);
        }
        await page.keyboard.up('Space');
        return top;
      };
      const plain = await peak();
      await give(page, { skills: { leap: 5 } });
      assert.ok((await peak()) > plain * 1.2);
    }));
  test('experimentar não veste; comprar veste; o que já é do jogador veste ao tocar', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await give(page, { pequis: 5000 });
      await press(page, 'den');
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
      assert.equal((await read(page)).profile.wearing.color, 'coral');
      assert.equal((await saved(page)).wearing.color, 'coral');
    }));
  test('peça de prêmio não tem botão de compra', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await give(page, { pequis: 99999 });
      await press(page, 'den');
      await press(page, 'tab-wardrobe');
      await press(page, 'hat-crown');
      assert.equal(await page.locator(button('buy')).count(), 0);
    }));
  test('conquista batida no meio da corrida é avisada, entrega a peça e fica salva', () =>
    session('desktop', async (page) => {
      await begin(page);
      await page.evaluate(() => {
        game = { ...game, world: { ...game.world, tally: { ...game.world.tally, veredas: 1 } } };
      });
      await page.clock.runFor(100);
      const now = await read(page);
      assert.ok(now.profile.done.includes('vereda'));
      assert.ok(now.profile.owned.includes('neck:arara'));
      assert.match(await page.textContent('#announcer'), /Conquista/);
      assert.ok((await saved(page)).done.includes('vereda'));
    }));
  test('a cor escolhida aparece no tatu desenhado', () =>
    session(
      'desktop',
      async (page) => {
        const shellPixels = (color) =>
          page
            .evaluate((name) => {
              game = {
                ...game,
                profile: {
                  ...game.profile,
                  wearing: { ...game.profile.wearing, color: name },
                  owned: [...game.profile.owned, `color:${name}`],
                },
              };
            }, color)
            .then(async () => {
              await page.clock.runFor(50);
              return page.evaluate(() => {
                const { x, groundY } = { x: view.heroX, groundY: view.groundY },
                  canvas = document.getElementById('game'),
                  scale = canvas.width / view.width;
                return [
                  ...canvas
                    .getContext('2d')
                    .getImageData(Math.round((x - 8) * scale), Math.round((groundY - 22) * scale), 6, 6).data,
                ].join();
              });
            });
        assert.notEqual(await shellPixels('caramelo'), await shellPixels('coral'));
      },
      { expected: /getImageData/ },
    )); // o aviso vem da leitura feita por este teste
  test('conquistas abrem e mostram o progresso', () =>
    session('painel', async (page) => {
      await page.clock.runFor(FRAME);
      await press(page, 'trophies');
      assert.equal((await read(page)).screen, 'trophies');
      await press(page, 'page-right');
      assert.equal((await read(page)).ui.page, 1);
      assert.equal(await page.locator(button('page-right')).isDisabled(), true);
    }));
  test('trocar o modo muda o recorde mostrado e a velocidade do fogo', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await press(page, 'mode-right');
      assert.equal((await read(page)).profile.mode, 'redemoinho');
      await begin(page);
      assert.equal(await page.evaluate(() => game.world.mode.id), 'redemoinho');
      assert.equal((await saved(page)).mode, 'redemoinho');
    }));
});

describe('mouse e foco', { concurrency: TABS }, () => {
  test('clicar no cenário começa a fuga; botão direito, não', () =>
    session('desktop', async (page) => {
      await page.mouse.click(1500, 700, { button: 'right' });
      assert.equal((await read(page)).state, 'MENU');
      await page.mouse.click(1500, 700);
      await page.clock.runFor(FRAME);
      assert.equal((await read(page)).state, 'PLAYING');
    }));
  test('clicar no cenário da toca não faz nada', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await press(page, 'den');
      await page.mouse.click(200, 800);
      await page.clock.runFor(FRAME);
      const now = await read(page);
      assert.equal(now.state, 'MENU');
      assert.equal(now.screen, 'skills');
    }));
  test('depois de clicar no som, o espaço pula em vez de mexer no som', () =>
    session('desktop', async (page) => {
      await page.clock.runFor(FRAME);
      await press(page, 'sound');
      assert.equal((await read(page)).state, 'MENU');
      await page.keyboard.press('Space');
      const now = await read(page);
      assert.equal(now.muted, true);
      assert.equal(now.state, 'PLAYING');
    }));
  test('sair da janela pausa a corrida e solta as teclas', () =>
    session('desktop', async (page) => {
      await begin(page);
      await page.keyboard.down('ArrowDown');
      await page.clock.runFor(50);
      await page.evaluate(() => window.dispatchEvent(new Event('blur')));
      assert.equal((await read(page)).paused, true);
      assert.equal(await page.evaluate(() => readInput().rollHeld), false);
    }));
  test('todo botão visível tem nome para o leitor de tela', () =>
    session('desktop', async (page) => {
      for (const screen of ['title', 'skills', 'wardrobe', 'trophies']) {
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
    test(`${device}: tocar começa; segurar ROLAR rola; os dois polegares funcionam juntos`, () =>
      session(device, async (page) => {
        const { send, center } = await touch(page),
          size = page.viewportSize();
        await page.clock.runFor(FRAME);
        await send('touchStart', [{ x: size.width * 0.9, y: size.height * 0.55, id: 1 }]);
        await page.clock.runFor(FRAME);
        await send('touchEnd', []);
        assert.equal((await read(page)).state, 'PLAYING');
        await page.clock.runFor(900);
        const roll = await center('roll'),
          jump = await center('jump');
        await send('touchStart', [{ ...roll, id: 2 }]);
        await page.clock.runFor(60);
        assert.equal((await read(page)).curled, true);
        await send('touchStart', [
          { ...roll, id: 2 },
          { ...jump, id: 3 },
        ]);
        await page.clock.runFor(80);
        assert.equal((await read(page)).grounded, false, 'pula com o outro polegar');
        await send('touchEnd', []);
        await page.clock.runFor(900);
        assert.equal((await read(page)).curled, false);
      }));
    test(`${device}: com um dedo na tela, o outro consegue pausar`, () =>
      session(device, async (page) => {
        const { send, center } = await touch(page);
        await begin(page, 200);
        const roll = await center('roll'),
          pause = await center('pause');
        await send('touchStart', [{ ...roll, id: 1 }]);
        await page.clock.runFor(50);
        await send('touchStart', [
          { ...roll, id: 1 },
          { ...pause, id: 2 },
        ]);
        await page.clock.runFor(30);
        assert.equal((await read(page)).paused, true);
        await send('touchEnd', []);
        await page.clock.runFor(50);
        assert.equal((await read(page)).paused, true, 'soltar não despausa');
      }));
  }
  test('tocar num botão do menu aciona só o botão', () =>
    session('retrato', async (page) => {
      await page.clock.runFor(FRAME);
      await page.tap(button('den'));
      await page.clock.runFor(FRAME);
      const now = await read(page);
      assert.equal(now.state, 'MENU');
      assert.equal(now.screen, 'skills');
      await page.tap(button('tab-wardrobe'));
      await page.clock.runFor(FRAME);
      assert.equal((await read(page)).screen, 'wardrobe');
    }));
  test('na tela pequena, tocar na habilidade explica sem comprar, e as abas do visual trocam a lista', () =>
    session('sepe', async (page) => {
      await page.clock.runFor(FRAME);
      await give(page, { pequis: 500 });
      await page.tap(button('den'));
      await page.clock.runFor(FRAME);
      await page.tap(button('about-shell'));
      await page.clock.runFor(FRAME);
      let now = await read(page);
      assert.equal(now.ui.skill, 'shell');
      assert.equal(now.profile.pequis, 500);
      assert.deepEqual(now.profile.skills.shell ?? 0, 0);
      await page.tap(button('tab-wardrobe'));
      await page.clock.runFor(FRAME);
      await page.tap(button('slot-hat'));
      await page.clock.runFor(FRAME);
      now = await read(page);
      assert.equal(now.ui.slot, 'hat');
      assert.equal(await page.locator(button('hat-crown')).count(), 1);
      assert.equal(await page.locator(button('color-coral')).count(), 0);
    }));
  test('leitor de tela: acionar PULAR e ROLAR por clique também funciona', () =>
    session('retrato', async (page) => {
      await begin(page, 200);
      const click = (id) => page.evaluate((selector) => document.querySelector(selector).click(), button(id));
      await click('jump');
      await page.clock.runFor(120);
      assert.equal((await read(page)).grounded, false);
      await page.clock.runFor(1200);
      await click('roll');
      await page.clock.runFor(60);
      assert.equal((await read(page)).curled, true);
      await page.clock.runFor(1500);
      assert.equal((await read(page)).curled, false);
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
    'girar o celular no meio da corrida pausa e refaz a tela',
    { skip: inFirefox && 'sem modo celular no Firefox' },
    () =>
      session('retrato', async (page) => {
        await begin(page, 200);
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
      await begin(page, 500);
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
        await lose(page);
        assert.equal((await read(page)).state, 'GAME_OVER');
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
  for (const seed of [1, 2, 3])
    test(`apertar tudo ao acaso não quebra nada (${seed})`, () =>
      session('desktop', async (page) => {
        const summary = await page.evaluate((start) => {
          let state = start * 7919;
          const random = () => {
            state = (state * 1103515245 + 12345) % 2147483648;
            return state / 2147483648;
          };
          Math.random = random; // percurso e efeitos também saem sempre iguais para a mesma semente
          const moves = [
              () => commandJump('a'),
              () => release('a'),
              () => commandRoll('b'),
              () => release('b'),
              () => commandJump('c'),
              () => release('c'),
            ],
            rare = [commandRestart, toggleSound, () => setPaused(!game.paused), commandBack];
          let runs = 0;
          const screens = new Set();
          for (let frame = 0; frame < 24000; frame++) {
            if (random() < (game.state === STATE.PLAYING ? 0.2 : 0.01)) {
              const list = random() < 0.03 ? rare : moves;
              list[Math.floor(random() * list.length)]();
            }
            const screen = currentScreen({ view, game, clock: frame / 60, muted: false, held: {} });
            if (game.state !== STATE.PLAYING && random() < 0.15) {
              const { action } = screen.buttons[Math.floor(random() * screen.buttons.length)] ?? {};
              if (action) dispatch(action);
            }
            const before = game.state;
            advance([1 / 30, 1 / 60, 1 / 144][frame % 3]);
            if (before === STATE.PLAYING && game.state === STATE.GAME_OVER) runs++;
            screens.add(`${game.state}/${game.screen}`);
            if (frame % 60 === 0)
              drawFrame({
                display,
                view,
                scenery,
                game,
                clock: frame / 60,
                screen: currentScreen({ view, game, clock: frame / 60, muted: false, held: {} }),
              });
            const { hero, fire } = game.world;
            if (![hero.x, hero.y, hero.vx, hero.vy, fire.x, game.sky.phase, game.world.camera.y].every(Number.isFinite))
              throw new Error('estado inválido');
          }
          return {
            runs,
            particles: game.effects.particles.length,
            items: game.world.items.length,
            screens: [...screens],
          };
        }, seed);
        for (const place of [
          'MENU/title',
          'MENU/skills',
          'MENU/wardrobe',
          'MENU/trophies',
          'PLAYING/title',
          'GAME_OVER/title',
        ])
          assert.ok(summary.screens.includes(place), `não passou por ${place}: ${summary.screens.join(' ')}`);
        assert.ok(summary.particles <= 120 && summary.items < 80, JSON.stringify(summary));
      }));
});
