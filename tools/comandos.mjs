// Percorre as telas por teclado, por mouse e por toque, com uma página de mentira que tem botões, foco e cliques de verdade.
//   node tools/comandos.mjs [tela] [parte do nome: só essas provas]
import assert from 'node:assert/strict';
import { SCREENS } from './cam.mjs';
import { inFire, launch, nearShelter } from './pagina.mjs';
// Abrir o jogo pinta o cenário inteiro: abre uma vez para cada progresso e, para o teste seguinte, volta ao estado do começo
const games = new Map();
const start = (name, options = {}) => {
  const key = options.progress ?? 0;
  if (!games.has(key)) {
    games.set(key, launch(name, options));
    games.get(key).run('globalThis.__first = game');
  }
  const c = games.get(key);
  c.document.activeElement = c.document.body;
  c.run('game = __first; input = NO_INPUT; syncScenery()');
  c.pass(1 / 30);
  return c;
};
const awake = (c) => {
  for (let i = 0; i < 60 && c.run('isWaiting(game)'); i++) c.pass(1 / 30);
}; // a fase só anda com o cenário pintado
const arrive = (c) => {
  awake(c);
  nearShelter(c);
  const up = c.key('ArrowRight');
  c.pass(0.4);
  up();
  c.pass(0.4);
  assert.match(c.state(), /^ESCAPED/);
};
const burn = (c) => {
  awake(c);
  inFire(c);
  c.pass(0.2);
  assert.match(c.state(), /^GAME_OVER/);
};
const [, , which = 'desktop', only = ''] = process.argv,
  isTouch = Boolean(SCREENS[which][3]);
const check = (name, code) => {
  if (!name.includes(only)) return;
  try {
    code();
    console.log(`certo  ${name}`);
  } catch (error) {
    console.log(`ERRO   ${name}: ${error.message.split('\n')[0]}`);
    process.exitCode = 1;
  }
};

check('teclado: título, mapa, trocar de fase, começar', () => {
  const c = start(which, { progress: 4 });
  assert.equal(c.state(), 'MENU/title');
  c.tap('Space', ' ');
  assert.equal(c.state(), 'MENU/map');
  assert.equal(c.run('game.ui.level'), 4);
  c.tap('ArrowLeft');
  c.tap('ArrowLeft');
  assert.equal(c.run('game.ui.level'), 2);
  c.tap('ArrowRight');
  assert.equal(c.run('game.ui.level'), 3);
  c.pass(1);
  c.tap('Enter');
  assert.equal(c.state(), 'PLAYING/3');
});
check('teclado: fase trancada não abre, Esc volta', () => {
  const c = start(which, { progress: 1 });
  c.tap('Enter');
  for (let i = 0; i < 3; i++) c.tap('ArrowRight');
  assert.equal(c.run('game.ui.level'), 4);
  c.tap('Enter');
  assert.equal(c.state(), 'MENU/map');
  c.tap('Escape');
  assert.equal(c.state(), 'MENU/title');
});
// Cada botão do mapa, na ordem do Tab, faz com Enter o que faz com o dedo
const effectOf = { play: 'PLAYING/4', back: 'MENU/title', clue: 'clue' };
check('teclado: Tab e Enter em cada botão do mapa', () => {
  const opened = () => {
    const c = start(which, { progress: 4 });
    c.tap('Enter');
    c.pass(1.5);
    return c;
  };
  for (const id of opened()
    .buttons()
    .map((button) => button.dataset.id)) {
    const c = opened(),
      before = c.run('clueOf(game)');
    c.button(id).focus();
    c.tap('Enter');
    const [kind, value] = id.split('-');
    if (kind === 'mode') assert.equal(c.run('game.profile.mode'), value, id);
    else if (kind === 'level')
      assert.ok(c.run('game.ui.level') === Number(value) || c.state() === `PLAYING/${value}`, id);
    else if (kind === 'clue') assert.notEqual(c.run('clueOf(game)'), before, id);
    else if (kind === 'ranking') assert.equal(c.run('game.tuning'), 'ranking', id);
    else assert.equal(c.state(), effectOf[id], id);
  }
});
check('teclado: com as setas para cima e para baixo se sai do COMEÇAR e se chega a um modo', () => {
  const c = start(which, { progress: 4 });
  c.tap('Enter');
  c.pass(1.5);
  c.tap('ArrowUp');
  const reached = new Set([c.focused()]),
    waiting = [...reached];
  while (waiting.length)
    for (const from of [waiting.pop()])
      for (const way of ['ArrowUp', 'ArrowDown']) {
        c.button(from)?.focus();
        c.tap(way);
        const to = c.focused();
        if (to && !reached.has(to)) {
          reached.add(to);
          waiting.push(to);
        }
      }
  assert.ok(reached.has('play') && [...reached].some((id) => /^mode/.test(id)), `só passou por ${[...reached]}`);
});
check('teclado: modo escolhido com o botão em foco', () => {
  const c = start(which, { progress: 4 });
  c.tap('Enter');
  c.button('mode-redemoinho').focus();
  c.tap('Enter');
  assert.equal(c.run('game.profile.mode'), 'redemoinho');
  assert.equal(c.state(), 'MENU/map');
});
check('teclado: placa de fase completa segue com Enter e com espaço, Esc abre o mapa', () => {
  for (const [code, letter] of [['Enter'], ['Space', ' ']]) {
    const c = start(which);
    c.run('beginRun(0)');
    arrive(c);
    c.tap(code, letter);
    assert.match(c.state(), /^ESCAPED/, 'pulou a placa antes da hora');
    c.pass(1.2);
    c.tap(code, letter);
    assert.equal(c.state(), 'PLAYING/1');
  }
  const c = start(which);
  c.run('beginRun(0)');
  arrive(c);
  c.pass(1.2);
  c.tap('Escape');
  assert.equal(c.state(), 'MENU/map');
  assert.equal(c.run('game.ui.level'), 1);
});
check('teclado: fim de jogo repete com Enter, espaço e R', () => {
  for (const [code, letter] of [['Enter'], ['Space', ' '], ['KeyR', 'r']]) {
    const c = start(which, { progress: 2 });
    c.run('beginRun(1)');
    burn(c);
    c.pass(1.2);
    c.tap(code, letter);
    assert.equal(c.state(), 'PLAYING/1');
  }
});
check('teclado: pausa com P e Esc, volta com Enter, setas andam pelos botões', () => {
  const c = start(which, { progress: 2 });
  c.run('beginRun(1)');
  c.pass(0.4);
  c.tap('KeyP', 'p');
  assert.equal(c.state(), 'PLAYING/1/pausa');
  c.tap('Enter');
  assert.equal(c.state(), 'PLAYING/1');
  c.tap('Escape');
  assert.equal(c.state(), 'PLAYING/1/pausa');
  assert.equal(c.focused(), 'resume', 'o foco já começa em VOLTAR');
  c.tap(isTouch && c.run('view.portrait') ? 'ArrowDown' : 'ArrowRight');
  assert.notEqual(c.focused(), 'resume');
  const seen = new Set([c.focused()]);
  for (let i = 0; i < 3; i++) {
    c.tap('ArrowRight');
    seen.add(c.focused());
  }
  assert.ok(seen.has('map') || seen.has('sound'), `parou em ${[...seen]}`);
});
for (const way of isTouch ? ['touch', 'click'] : ['click', 'touch']) {
  const name = way === 'touch' ? 'toque' : 'mouse';
  check(`${name}: título, mapa, marco, pista, modo, começar`, () => {
    const c = start(which, { progress: 4 });
    c[way]('play');
    assert.equal(c.state(), 'MENU/map');
    c.pass(1.5);
    c[way]('level-3');
    assert.equal(c.run('game.ui.level'), 3);
    c.pass(1.5);
    if (c.button('clue')) {
      const before = c.run('clueOf(game)');
      c[way]('clue');
      assert.notEqual(c.run('clueOf(game)'), before);
    }
    c[way]('mode-brisa');
    assert.equal(c.run('game.profile.mode'), 'brisa');
    c[way]('play');
    assert.equal(c.state(), 'PLAYING/3');
    assert.equal(c.run('game.world.mode.id'), 'brisa');
  });
  check(`${name}: segundo toque no marco escolhido começa; voltar volta`, () => {
    const c = start(which, { progress: 4 });
    c[way]('play');
    c.pass(1.5);
    c[way]('back');
    assert.equal(c.state(), 'MENU/title');
    c[way]('play');
    c.pass(1.5);
    c[way]('level-4');
    assert.equal(c.state(), 'PLAYING/4');
  });
  check(`${name}: placa completa: próxima, de novo, mapa`, () => {
    for (const [id, wanted] of [
      ['next', 'PLAYING/1'],
      ['restart', 'PLAYING/0'],
      ['map', 'MENU/map'],
    ]) {
      const c = start(which);
      c.run('beginRun(0)');
      arrive(c);
      c.pass(1.4);
      c[way](id);
      assert.equal(c.state(), wanted);
    }
  });
  check(`${name}: fim de jogo: tentar de novo, mapa, toca`, () => {
    for (const [id, wanted] of [
      ['restart', 'PLAYING/1'],
      ['map', 'MENU/map'],
      ['den', 'MENU/skills'],
    ]) {
      const c = start(which, { progress: 2 });
      c.run('beginRun(1)');
      burn(c);
      c.pass(1.4);
      c[way](id);
      assert.equal(c.state(), wanted);
    }
  });
  check(`${name}: pausa: voltar, recomeçar, mapa`, () => {
    for (const [id, wanted] of [
      ['resume', 'PLAYING/1'],
      ['restart', 'PLAYING/1'],
      ['map', 'MENU/map'],
    ]) {
      const c = start(which, { progress: 2 });
      c.run('beginRun(1)');
      c.pass(0.4);
      c[way]('pause');
      assert.equal(c.state(), 'PLAYING/1/pausa');
      c[way](id);
      assert.equal(c.state(), wanted);
    }
  });
  check(`${name}: depois da última fase, REFÚGIO; lá dentro, pausa, mapa e toca`, () => {
    const c = start(which, { progress: 10 });
    c.run('beginRun(9)');
    arrive(c);
    c.pass(1.4);
    assert.equal(c.button('next').textContent, 'Ir para o refúgio');
    c[way]('next');
    assert.equal(c.state(), 'PLAYING/10');
    c.pass(0.5);
    c[way]('pause');
    assert.ok(c.button('map') && c.button('den'));
    c[way]('map');
    assert.equal(c.state(), 'MENU/map');
  });
  check(`${name}: tocar fora dos botões no título abre o mapa`, () => {
    const c = start(which);
    c.clickStage(way === 'touch' ? 'touch' : 'mouse');
    assert.equal(c.state(), 'MENU/map');
  });
}
