// Teclado e controle numa página com foco, repetição de tecla e cliques de verdade: o que acontece com quem não solta a seta, com o
// botão que ficou em foco e com o teclado de outro alfabeto.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { inFire, launch, nearShelter } from '../tools/pagina.mjs';
const c = launch('desktop', { progress: 3 });
c.run('globalThis.__first = game');
const reset = () => {
  c.document.activeElement = c.document.body;
  c.run('sound.setMuted(false); game = __first; input = NO_INPUT; syncScenery()');
  c.pass(1 / 30);
  return c;
};
const running = (index = 1) => {
  reset();
  c.run(`beginRun(${index})`);
  c.pass(0.6);
  return c;
};
const LOCKS = c.run('({ escape: CONFIG.escape.lock, over: CONFIG.gameOver.restartLock })');

describe('seta que já vinha apertada', () => {
  test('quem chega ao abrigo sem soltar a seta segue para a próxima fase com Enter ou com espaço', () => {
    for (const [code, letter] of [['Enter'], ['Space', ' ']]) {
      running();
      nearShelter(c);
      const up = c.key('ArrowRight');
      c.pass(LOCKS.escape + 2);
      assert.match(c.state(), /^ESCAPED/);
      assert.ok([null, 'next'].includes(c.focused()), `o foco foi parar em "${c.focused()}"`);
      up();
      c.tap(code, letter);
      assert.equal(c.state(), 'PLAYING/2', code);
    }
  });
  test('quem o fogo alcança com a seta apertada tenta de novo com Enter ou com espaço', () => {
    for (const [code, letter] of [['Enter'], ['Space', ' ']]) {
      running();
      const up = c.key('ArrowRight');
      c.pass(0.2);
      inFire(c);
      c.pass(LOCKS.over + 2);
      assert.match(c.state(), /^GAME_OVER/);
      assert.ok([null, 'restart'].includes(c.focused()), `o foco foi parar em "${c.focused()}"`);
      up();
      c.tap(code, letter);
      assert.equal(c.state(), 'PLAYING/1', code);
      assert.equal(c.run('sound.isMuted()'), false);
    }
  });
  test('solta e apertada outra vez, ela anda pelos botões da placa', () => {
    running();
    nearShelter(c);
    const up = c.key('ArrowRight');
    c.pass(LOCKS.escape + 1.4);
    up();
    assert.equal(c.focused(), 'next');
    c.tap('ArrowRight');
    assert.equal(c.focused(), 'restart');
    c.tap('ArrowLeft');
    const again = c.key('ArrowRight');
    c.pass(0.9);
    again();
    assert.notEqual(c.focused(), 'restart', 'segurar segue andando');
  });
  test('no mapa, dá para andar enquanto o fogo ainda avança da fase completada para a seguinte', () => {
    for (const [stage, wait] of [
      [1, 0.3],
      [1, 0.7],
      [1, 1.2],
      [0, 0.6],
    ]) {
      running(stage);
      nearShelter(c);
      const up = c.key('ArrowRight');
      c.pass(0.4);
      up();
      c.pass(LOCKS.escape + 0.3);
      c.tap('Escape');
      assert.equal(c.state(), 'MENU/map');
      c.pass(wait);
      for (const way of ['ArrowLeft', 'ArrowRight', 'ArrowRight']) {
        c.tap(way);
        c.pass(0.2);
      }
      assert.ok(c.run('game.ui.level') > stage, 'e o tatuzinho segue as setas');
    }
  });
  test('no mapa, segurar a seta passa de fase em fase', () => {
    reset();
    c.tap('Enter');
    c.pass(0.3);
    const up = c.key('ArrowLeft');
    c.pass(1.2);
    up();
    assert.equal(c.run('game.ui.level'), 0);
  });
});

describe('cada tela já abre com um botão em foco', () => {
  const firstIn = (open) => {
    reset();
    c.run(open);
    c.pass(0.1);
    return c.focused();
  };
  const sign = (name) => `dispatch({ type: 'tuning', open: true, sign: '${name}' })`;
  test('é o botão principal dela', () => {
    assert.equal(firstIn(''), 'play');
    assert.equal(firstIn('beginRun(1); setPaused(true)'), 'resume');
    assert.match(firstIn("dispatch({ type: 'open', screen: 'skills' })"), /^skill-/);
    assert.equal(
      firstIn(`beginRun(1); endRun(); dispatch({ type: 'open', screen: 'map' })`),
      'play',
      'no mapa, venha de onde vier',
    );
  });
  test('nos ajustes e nas línguas é o que se foi ajustar, no título e na pausa', () => {
    for (const from of ['', 'beginRun(1); setPaused(true);']) {
      assert.equal(firstIn(`${from} ${sign('options')}`), 'music-less');
      assert.equal(firstIn(`${from} ${sign('tongues')}`), 'speak-pt');
    }
  });
  test('nos ajustes, a seta para cima não fecha a placa', () => {
    reset();
    c.run(sign('options'));
    c.pass(0.1);
    c.tap('ArrowUp');
    assert.equal(c.run('game.tuning'), 'options');
    assert.ok(c.focused());
  });
  test('dali se chega a todos os botões, só com as setas', () => {
    for (const name of ['options', 'tongues']) {
      const reached = new Set([firstIn(sign(name))]),
        waiting = [...reached];
      while (waiting.length) {
        const from = waiting.pop();
        for (const way of ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight']) {
          c.button(from).focus();
          c.run(`moveFocus(ARROWS.${way})`);
          const to = c.focused();
          if (!reached.has(to)) {
            reached.add(to);
            waiting.push(to);
          }
        }
      }
      assert.deepEqual(
        c
          .buttons()
          .filter(({ disabled, dataset }) => !disabled && !reached.has(dataset.id))
          .map(({ dataset }) => dataset.id),
        [],
        name,
      );
    }
  });
});

describe('botão em foco', () => {
  test('o som calado pelo teclado na pausa não rouba o espaço da fuga', () => {
    running();
    c.tap('Escape');
    c.button('sound').focus();
    c.tap('Enter');
    assert.equal(c.run('sound.isMuted()'), true);
    c.tap('Escape');
    c.pass(0.8);
    assert.equal(c.state(), 'PLAYING/1');
    const floor = c.run('game.world.hero.y'),
      up = c.key('Space', ' ');
    c.pass(0.15);
    assert.ok(c.run('game.world.hero.y') > floor + 10, 'espaço pula');
    up();
    c.pass(0.1);
    assert.equal(c.run('sound.isMuted()'), true, 'e o som continua calado');
  });
  test('começar outra fuga também solta o foco', () => {
    running();
    c.button('pause').focus();
    c.tap('KeyR', 'r');
    c.pass(0.2);
    assert.equal(c.focused(), null);
  });
  test('segurar Enter em cima de uma habilidade compra um nível só', () => {
    reset();
    c.run(
      "game = { ...game, profile: { ...game.profile, pequis: 5000 } }; dispatch({ type: 'open', screen: 'skills' })",
    );
    c.pass(0.6);
    c.button('skill-pace').focus();
    const up = c.key('Enter');
    c.pass(1.2);
    up();
    assert.equal(c.run('game.profile.skills.pace'), 1);
  });
  test('o botão que se apaga em foco não o perde, e dali as setas seguem: volume no máximo, habilidade no último nível', () => {
    reset();
    c.run("dispatch({ type: 'tuning', open: true })");
    c.pass(0.1);
    c.button('effects-more').focus();
    for (let i = 0; i < 5; i++) c.tap('Enter');
    assert.equal(c.run('game.options.effects'), 10, 'insistir no máximo não abaixa');
    assert.equal(c.focused(), 'effects-more');
    assert.equal(c.button('effects-more').getAttribute('aria-disabled'), 'true');
    c.tap('ArrowUp');
    assert.match(c.focused(), /^music-/);
    c.tap('ArrowDown');
    assert.equal(c.focused(), 'effects-less', 'apagado, só fica com o foco quem já o tinha');
    reset();
    c.run(
      "game = { ...game, profile: { ...game.profile, pequis: 5000, skills: { burst: 4 } } }; dispatch({ type: 'open', screen: 'skills' })",
    );
    c.pass(0.6);
    c.button('skill-burst').focus();
    c.tap('Enter');
    assert.equal(c.run('game.profile.skills.burst'), 5);
    const { pequis } = c.run('game.profile');
    c.tap('Enter');
    assert.equal(c.run('game.profile.pequis'), pequis);
    c.tap('ArrowDown');
    assert.equal(c.focused(), 'skill-leap');
  });
  test('o Tab passa pelos botões na ordem da tela, venha de onde vier', () => {
    const order = () => c.buttons().map(({ dataset }) => dataset.id),
      wanted = () => [
        ...c.run('currentScreen({ view, game, clock: 0, muted: false, held: {} }).buttons.map(({ id }) => id)'),
      ];
    running();
    nearShelter(c);
    const up = c.key('ArrowRight');
    c.pass(0.4);
    up();
    c.pass(LOCKS.escape + 0.5);
    assert.deepEqual(order(), ['next', 'restart', 'map', 'den', 'sound']);
    c.tap('ArrowRight');
    c.tap('Escape');
    c.pass(0.1);
    assert.deepEqual(order(), wanted());
    c.button('play').focus();
    for (let i = 0; i < 4; i++) c.tap('ArrowLeft');
    assert.equal(c.focused(), 'play', 'e o foco fica onde estava');
    assert.deepEqual(order(), wanted());
    c.tap('Escape');
    c.run("dispatch({ type: 'tuning', open: true })");
    c.pass(0.1);
    assert.deepEqual(order(), wanted());
  });
});

describe('letras em qualquer teclado', () => {
  test('no Mac, soltar a tecla Command solta também o que se largou com ela apertada', () => {
    running();
    c.key('ArrowRight');
    c.pass(0.2);
    c.windowed.fire('keydown', { code: 'MetaLeft', key: 'Meta', metaKey: true, target: c.document.body });
    c.windowed.fire('keyup', { code: 'MetaLeft', key: 'Meta', target: c.document.body });
    assert.equal(c.run('readInput().move'), 0);
    c.key('ArrowRight')();
  });
  const pausesWith = (code, letter) => {
    running();
    c.tap(code, letter);
    return c.state() === 'PLAYING/1/pausa';
  };
  test('P, R e M valem pela letra impressa ou, em outro alfabeto, pelo lugar da tecla', () => {
    for (const letter of ['p', 'P', 'з', 'π', 'Process']) assert.ok(pausesWith('KeyP', letter), letter);
    assert.ok(pausesWith('KeyL', 'p'), 'Dvorak: P fica em outra tecla');
    assert.equal(pausesWith('KeyP', 'l'), false, 'e a tecla do lugar dela é um L');
    running();
    c.tap('KeyM', 'ь');
    assert.equal(c.run('sound.isMuted()'), true);
    c.tap('KeyM', ',');
    assert.equal(c.run('sound.isMuted()'), true, 'na AZERTY, ali fica a vírgula');
  });
});

describe('controle', () => {
  const pad = { connected: true, mapping: 'standard', id: '', axes: [0, 0, 0, 0], buttons: [] },
    hold = (...ids) => {
      pad.buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: ids.includes(i) }));
    };
  hold();
  const [A, RIGHT, DOWN] = [0, 15, 13],
    join = () => {
      c.window.navigator.getGamepads = () => [pad];
    },
    leave = () => {
      hold();
      c.pass(0.1);
      c.window.navigator.getGamepads = () => [];
      c.pass(0.1);
    };
  test('com a direção segurada até o abrigo ou até o fogo, A segue pelo botão principal', () => {
    join();
    running();
    nearShelter(c);
    hold(RIGHT);
    c.pass(LOCKS.escape + 2);
    assert.match(c.state(), /^ESCAPED/);
    assert.ok([null, 'next'].includes(c.focused()), c.focused());
    hold();
    c.pass(0.1);
    hold(A);
    c.pass(0.1);
    assert.equal(c.state(), 'PLAYING/2');
    leave();
    join();
    running();
    hold(RIGHT);
    c.pass(1);
    inFire(c);
    c.pass(LOCKS.over + 2);
    assert.ok([null, 'restart'].includes(c.focused()), c.focused());
    hold();
    c.pass(0.1);
    hold(A);
    c.pass(0.1);
    assert.equal(c.state(), 'PLAYING/1');
    leave();
  });
  test('esquecido na mesa, não treme com quem joga no teclado nem pausa a fuga quando desliga', () => {
    const shaken = [];
    pad.vibrationActuator = {
      playEffect: (...effect) => {
        shaken.push(effect);
        return Promise.resolve();
      },
    };
    join();
    running();
    hold(A);
    c.pass(0.1);
    hold();
    c.pass(0.1);
    c.run("rumble({ type: 'stumble' })");
    assert.equal(shaken.length, 1, 'com ele na mão, treme');
    c.tap('ArrowRight');
    c.run("rumble({ type: 'stumble' })");
    assert.equal(shaken.length, 1, 'no teclado, não');
    leave();
    assert.equal(c.state(), 'PLAYING/1');
    join();
    hold(A);
    c.pass(0.1);
    leave();
    assert.equal(c.state(), 'PLAYING/1/pausa', 'desligado na mão de quem joga, pausa');
    delete pad.vibrationActuator;
  });
  test('com dois ligados, vale aquele em que alguém aperta alguma coisa', () => {
    const idle = { ...pad, buttons: [] };
    hold();
    c.window.navigator.getGamepads = () => [null, idle, pad];
    running();
    hold(RIGHT);
    c.pass(0.4);
    assert.equal(c.run('readInput().move'), 1);
    leave();
  });
  test('os ajustes se mexem só com ele', () => {
    join();
    reset();
    c.run("dispatch({ type: 'tuning', open: true })");
    c.pass(0.1);
    for (const button of [DOWN, A]) {
      hold(button);
      c.pass(0.1);
      hold();
      c.pass(0.1);
    }
    assert.equal(c.run('game.tuning'), 'options');
    assert.equal(
      c.run('game.options.effects'),
      c.run('USUAL_OPTIONS.effects') - 1,
      'para baixo, o outro volume; A abaixa',
    );
    leave();
  });
});
