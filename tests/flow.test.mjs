// O jogo inteiro em Node, com o laço, os controles e os botões de verdade, sem navegador.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { open } from './support/play.mjs';

const start = (app, profile = {}) =>
  app.call((extra) => {
    input = NO_INPUT;
    game = startRun(createGame(view, { ...EMPTY_PROFILE, ...extra }), view);
  }, profile);

describe('laço', () => {
  test('pulo apertado no fim do respiro da volta da pausa vale; apertado bem antes, não', () => {
    const app = open('desktop');
    const jumped = (before) => {
      start(app);
      return app.call((wait) => {
        for (let i = 0; i < 30; i++) advance(1 / 60);
        setPaused(true);
        commandJump('Space');
        release('Space');
        while (game.resume > wait) advance(1 / 60);
        commandJump('Space');
        let up = false;
        for (let i = 0; i < 40; i++) {
          advance(1 / 60);
          up ||= !game.world.hero.grounded;
        }
        release('Space');
        return up;
      }, before);
    };
    assert.deepEqual([0.05, 0.1, 0.3].map(jumped), [true, true, false]);
  });

  test('o fogo estala no mesmo ritmo a 30, 60 e 240 Hz', () => {
    const app = open([420, 240, 1]);
    const crackles = (rate) => {
      start(app);
      return app.call((hz) => {
        const { play } = sound;
        let count = 0;
        let now = 0;
        sound.play = (name) => {
          if (name === 'crackle') count++;
        };
        previousTime = null;
        for (let i = 0; i <= 3 * hz; i++) {
          game = { ...game, world: { ...game.world, items: [], fire: { x: game.world.hero.x - 90 } } };
          tick(now);
          now += 1000 / hz;
        }
        sound.play = play;
        return count / 3;
      }, rate);
    };
    const [slow, ...others] = [30, 60, 240].map(crackles);
    assert.ok(slow > 6, `${slow} por segundo`);
    for (const rate of others) assert.ok(Math.abs(rate - slow) < slow * 0.35, `${rate} e ${slow} por segundo`);
  });

  test('a conquista batida no quadro em que o fogo alcança sai no fim da fuga, com o prêmio e uma vez só', () => {
    const app = open('desktop');
    start(app, { totals: { worm: 999 } });
    const end = app.call(() => {
      const { hero, course } = game.world;
      const worm = createItem({ kind: 'worm', x: hero.x + 4 }, course);
      game = { ...game, world: { ...game.world, items: [worm], fire: { x: hero.x } } };
      advance(1 / 60);
      const ending = {
        over: game.state === STATE.GAME_OVER,
        done: game.profile.done.join(' '),
        saved: readProfile().done.length,
        said: document.getElementById('announcer').textContent,
      };
      beginRun();
      advance(1 / 60);
      const { owned, totals } = game.profile;
      return { ...ending, prizes: owned.filter((key) => key === 'color:canastra').length, worms: totals.worm };
    });
    assert.match(end.said, /Conquista: MINHOCUÇU\. Fim de jogo/);
    assert.equal(end.over, true);
    assert.equal(end.done, 'worms');
    assert.equal(end.saved, 1);
    assert.equal(end.prizes, 1);
    assert.equal(end.worms, 1000);
  });

  test('duas conquistas de uma vez são anunciadas as duas', () => {
    const app = open('desktop');
    start(app, { totals: { worm: 1000, birdie: 500 } });
    const said = app.call(() => {
      advance(1 / 60);
      return document.getElementById('announcer').textContent;
    });
    assert.match(said, /Conquista: MINHOCUÇU\. Conquista: REVOADA\./);
  });
});

describe('controles', () => {
  test('sem nada escolhido, as setas começam pelo botão principal de cada tela', () => {
    const app = open('desktop');
    const focused = (goTo) => {
      app.call(goTo);
      return app.call(() => {
        const { buttons } = currentScreen({ view, game, clock: 0, muted: false, held: {} });
        let chosen = null;
        overlay.children = buttons
          .filter(({ area }) => area)
          .map(({ id, area }) => ({
            dataset: { id },
            disabled: false,
            focus: () => {
              chosen = id;
            },
            getBoundingClientRect: () => ({ left: area.x, top: area.y, width: area.width, height: area.height }),
          }));
        moveFocus([0, 1]);
        overlay.children = [];
        return chosen;
      });
    };
    const title = () => {
      game = createGame(view, EMPTY_PROFILE);
    };
    const den = () => dispatch({ type: 'open', screen: 'skills' });
    const gameOver = () => {
      game = { ...finishRun(startRun(createGame(view, EMPTY_PROFILE), view)), stateTime: 3 };
    };
    assert.deepEqual([title, den, gameOver].map(focused), ['play', 'back', 'restart']);
  });

  test('clique em qualquer botão acorda o áudio, mesmo vindo do teclado', () => {
    const { unlocked, screen } = open('desktop').call(() => {
      let count = 0;
      sound.unlock = () => {
        count++;
      };
      actions.set('den', { type: 'open', screen: 'skills' });
      onButtonClick({ currentTarget: { dataset: { id: 'den' }, blur() {} }, detail: 0 });
      return { unlocked: count, screen: game.screen };
    });
    assert.equal(unlocked, 1);
    assert.equal(screen, 'skills');
  });
});

describe('imagem', () => {
  test('o tatu espia da toca com a peça que está usando no pescoço', () => {
    // Todas pintadas da mesma cor: o que muda entre lenço, colar de contas e corrente é o desenho
    const looks = ['red', 'beads', 'gold'].map((neck) => {
      const app = open('desktop');
      start(app, { wearing: { color: 'caramelo', neck, hat: 'none' } });
      return app.call(() => {
        advance(1 / 60);
        wearColors({ color: 'caramelo', neck: 'red' });
        game = { ...finishRun(game), stateTime: 2.5, time: 1, effects: createEffects() };
        const frame = new Raster(view.width, view.height);
        drawPeek(frame, game, { lens: createLens(view, game.world, { x: 0, y: 0 }) });
        return frame.pixels.join('');
      });
    });
    assert.equal(new Set(looks).size, looks.length);
    for (const look of looks) assert.match(look, /[1-9]/);
  });

  test('ao se enterrar, a bola some na linha do chão', () => {
    const app = open('desktop');
    start(app);
    const depths = app.call(() => {
      for (let i = 0; i < 30; i++) advance(1 / 60);
      game = finishRun(game);
      const lens = createLens(view, game.world, { x: 0, y: 0 });
      return [0.05, 0.1, 0.2, 0.28].map((stateTime) => {
        const frame = new Raster(view.width, view.height);
        drawHero(frame, { ...game, stateTime }, { lens });
        const last = frame.pixels.findLastIndex(Boolean);
        return last < 0 ? null : Math.floor(last / view.width) - lens.row(game.world.hero.y);
      });
    });
    assert.notEqual(depths[0], null);
    for (const depth of depths) assert.ok(depth <= 4, `${depths.join(' ')} px abaixo do chão`);
  });

  test('o galho em brasa nasce acima do alto da tela, em qualquer tela', () => {
    for (const screen of ['desktop', 'notebook', 'retrato', 'android', 'sepe', 'paisagem']) {
      const app = open(screen);
      start(app);
      const born = app.call(() => {
        const isBranch = ({ kind }) => kind === 'branch';
        const known = new Set();
        const rows = [];
        for (let i = 0; i < 60 * 40; i++) {
          const { world } = game;
          game = { ...game, world: { ...world, items: world.items.filter(isBranch), fire: { x: world.hero.x - 70 } } };
          advance(1 / 60);
          for (const { x, height } of game.world.items.filter(isBranch)) {
            if (!known.has(x)) rows.push(Math.round(view.groundY + game.world.camera.y - height));
            known.add(x);
          }
        }
        return rows;
      });
      assert.ok(born.length > 10, `${screen}: ${born.length} galhos`);
      for (const row of born) assert.ok(row <= 6, `${screen}: nasceu na linha ${row}`);
    }
  });
});
