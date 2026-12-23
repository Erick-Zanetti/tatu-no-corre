// O botão escolhido pelas teclas e pelo controle: nos menus há sempre um, à vista, com som e no lugar certo; na fuga, nenhum.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { play, saved } from '../tools/passeio.mjs';
// Abrir o jogo demora: cada progresso abre uma vez, e cada teste recomeça do título, sem nada em foco
const games = new Map();
const fresh = (stages = 4, { device = 'desktop', ...extra } = {}) => {
  const key = JSON.stringify([stages, device, extra]),
    isNew = !games.has(key);
  if (isNew) {
    const p = play(device, { profile: stages === null ? null : saved(stages, false, extra) });
    p.run('globalThis.__first = game');
    games.set(key, p);
  }
  const p = games.get(key);
  if (!isNew) {
    p.run(
      "game = __first; input = NO_INPUT; speak('pt'); syncScenery(); exits.clear(); chosen = NOTHING_CHOSEN; usesKeys = null",
    );
    p.document.activeElement = p.document.body;
    p.pass(0.1);
  }
  p.sounds();
  return p;
};
const UP = 'ArrowUp',
  DOWN = 'ArrowDown',
  LEFT = 'ArrowLeft',
  RIGHT = 'ArrowRight',
  isMuted = (p) => p.run('sound.isMuted()');
const toMap = (p) => {
    p.tap('Space', ' ');
    p.pass(0.6);
    p.sounds();
    return p;
  },
  toDen = (p) => {
    p.tap(LEFT);
    p.tap('Enter');
    p.pass(0.5);
    p.sounds();
    return p;
  };
const inRun = (p, index = 1) => {
  p.run(`beginRun(${index}); while (paintNextPicture(game.world.level.biome));`);
  p.pass(0.9);
  p.sounds();
  return p;
};

describe('em cada tela, o foco começa no que mais se quer ali', () => {
  test('título: JOGAR; mapa: COMEÇAR', () => {
    const p = fresh();
    p.pass(0.2);
    assert.equal(p.focused(), 'play');
    toMap(p);
    assert.equal(p.state(), 'MENU/map');
    assert.equal(p.focused(), 'play');
  });
  test('toca: a primeira habilidade que os pequis pagam', () => {
    const p = toDen(fresh(4, { skills: { pace: 3 }, pequis: 100 }));
    assert.equal(p.state(), 'MENU/skills');
    assert.equal(p.focused(), 'skill-burst');
  });
  test('língua: a de agora; ajustes: a primeira opção', () => {
    const p = fresh();
    p.run("dispatch({ type: 'tuning', open: true, sign: 'tongues' })");
    p.tap(DOWN);
    assert.match(p.focused(), /^speak-/);
    p.tap('Escape');
    p.run("dispatch({ type: 'tuning', open: true })");
    p.pass(0.1);
    assert.match(p.focused(), /^music-/);
  });
  test('placas: PRÓXIMA FASE, TENTAR DE NOVO e VOLTAR', () => {
    const p = inRun(fresh());
    p.arrive();
    p.pass(2);
    assert.equal(p.focused(), 'next');
    inRun(p);
    p.burn();
    p.pass(1.5);
    assert.equal(p.focused(), 'restart');
    inRun(p);
    p.tap('KeyP', 'p');
    p.pass(0.1);
    assert.equal(p.focused(), 'resume');
  });
  test('de volta ao título, o foco fica em quem o jogador apertou para sair dele', () => {
    const p = fresh();
    toDen(p);
    p.tap('Escape');
    p.pass(0.1);
    assert.equal(p.focused(), 'den');
    p.tap(RIGHT);
    p.tap(RIGHT);
    assert.equal(p.focused(), 'trophies');
    p.tap('Enter');
    p.pass(0.1);
    p.tap('Escape');
    p.pass(0.1);
    assert.equal(p.focused(), 'trophies');
  });
  test('com o mouse e com o dedo não aparece foco nenhum', () => {
    const p = fresh();
    p.click('den');
    p.pass(0.2);
    assert.equal(p.focused(), null);
    p.tap(DOWN);
    assert.match(p.focused(), /^skill-/, 'a primeira seta escolhe');
    p.click('back');
    p.pass(0.2);
    assert.equal(p.focused(), null);
    const q = fresh(4, { device: 'retrato' });
    q.pass(0.3);
    assert.equal(q.focused(), null);
    q.touch('play');
    q.pass(0.3);
    assert.equal(q.focused(), null);
  });
});

describe('o mouse', () => {
  test('em cima de um botão, ele se acende; saindo, ou voltando às teclas, apaga', () => {
    const p = fresh();
    p.click('den');
    p.pass(0.6);
    const lit = () => p.run('hovered');
    p.hover('tab-wardrobe');
    assert.equal(lit(), 'tab-wardrobe');
    p.hover(null);
    assert.equal(lit(), null);
    p.hover('tab-album');
    p.click('tab-album');
    assert.equal(lit(), null, 'na tela nova, só depois que o mouse anda');
    p.hover('back');
    p.tap(DOWN);
    assert.equal(lit(), null);
  });
});

describe('na fuga, o teclado é do tatu', () => {
  test('foco no botão de som não faz o espaço mexer no som em vez de pular', () => {
    const p = inRun(fresh());
    p.tap('KeyP', 'p');
    p.focus('sound');
    p.tap('KeyP', 'p');
    p.pass(0.9);
    assert.equal(p.focused(), null);
    const y = p.run('game.world.hero.y'),
      before = isMuted(p);
    p.key('Space', ' ');
    p.pass(0.15);
    assert.equal(isMuted(p), before);
    assert.ok(p.run('game.world.hero.y') > y + 5, 'pulou');
    p.run('input = NO_INPUT');
  });
});

describe('a pausa', () => {
  test('pausar e voltar se ouvem, por qualquer caminho; quem troca de janela pausa em silêncio', () => {
    const p = inRun(fresh()),
      isPaused = () => p.run('game.paused'),
      heard = () => p.sounds().filter((name) => name === 'click').length;
    for (const [keys, letter] of [
      ['KeyP', 'p'],
      ['Escape', 'Escape'],
    ]) {
      p.tap(keys, letter);
      assert.ok(isPaused());
      assert.equal(heard(), 1, `${keys} pausa`);
      p.tap(keys, letter);
      assert.ok(!isPaused());
      assert.equal(heard(), 1, `${keys} volta`);
      p.pass(0.9);
      p.sounds();
    }
    p.tap('Escape');
    p.sounds();
    p.tap('Enter');
    assert.ok(!isPaused());
    assert.equal(heard(), 1, 'VOLTAR');
    p.pass(0.9);
    p.sounds();
    p.leave();
    assert.ok(isPaused());
    assert.equal(heard(), 0, 'sair da janela');
    p.run('game = { ...game, paused: false }');
  });
});

describe('quem chega à placa correndo', () => {
  test('com a seta ainda apertada, o foco fica em TENTAR DE NOVO, e a tecla do pulo repete a fase', () => {
    const p = inRun(fresh());
    const up = p.key(RIGHT);
    p.pass(0.3);
    p.burn();
    for (let i = 0; i < 60; i++) {
      p.key(RIGHT, RIGHT, true);
      p.pass(1 / 30);
    }
    assert.equal(p.focused(), 'restart');
    up();
    p.tap(RIGHT);
    assert.equal(p.focused(), 'map', 'apertada de novo, ela anda');
    p.tap(LEFT);
    p.tap(UP);
    p.pass(0.1);
    assert.match(p.state(), /^PLAYING/);
  });
  test('e com o controle também', () => {
    const pad = {
        connected: true,
        mapping: 'standard',
        axes: [0, 0, 0, 0],
        buttons: Array.from({ length: 17 }, (_, i) => ({ pressed: i === 15 })),
      },
      p = inRun(fresh());
    p.gamepad.list = [pad];
    p.pass(0.3);
    p.burn();
    p.pass(3);
    assert.equal(p.focused(), 'restart');
    p.gamepad.list = [];
    p.pass(0.1);
  });
});

describe('andar de botão em botão', () => {
  test('mudar de botão se ouve; sem para onde ir, silêncio, e o foco fica onde está', () => {
    const p = fresh();
    p.pass(0.1);
    p.sounds();
    p.tap(RIGHT);
    assert.equal(p.focused(), 'trophies');
    assert.equal(p.sounds().length, 1);
    p.tap(RIGHT);
    assert.equal(p.focused(), 'trophies');
    assert.deepEqual(p.sounds(), []);
  });
  test('WASD anda como as setas', () => {
    const p = fresh();
    p.pass(0.1);
    p.tap('KeyD', 'd');
    assert.equal(p.focused(), 'trophies');
    p.tap('KeyA', 'a');
    assert.equal(p.focused(), 'play');
    p.tap('Enter');
    p.pass(0.6);
    p.tap('KeyW', 'w');
    assert.match(p.focused(), /^mode-/);
    p.tap('KeyS', 's');
    assert.equal(p.focused(), 'play');
    const at = p.run('game.ui.level');
    p.tap('KeyA', 'a');
    assert.notEqual(p.run('game.ui.level'), at);
  });
  test('segurar Enter não atravessa as telas', () => {
    const p = fresh();
    p.pass(0.1);
    p.hold('Enter', 1.2);
    assert.equal(p.state(), 'MENU/map');
  });
  test('segurar a seta segue andando', () => {
    const p = toDen(fresh());
    p.hold(DOWN, 1.2);
    assert.equal(p.focused(), 'skill-nose');
  });
  test('das abas da toca, os lados trocam de aba na hora, e para baixo se entra nela', () => {
    const p = toDen(fresh());
    p.tap(UP);
    assert.equal(p.focused(), 'tab-skills');
    p.tap(RIGHT);
    p.pass(0.1);
    assert.equal(p.state(), 'MENU/wardrobe');
    assert.equal(p.focused(), 'tab-wardrobe');
    p.tap(RIGHT);
    p.pass(0.1);
    assert.equal(p.state(), 'MENU/album');
    p.tap(DOWN);
    assert.match(p.focused(), /^nest-/);
    p.tap(UP);
    assert.equal(p.focused(), 'tab-album');
    p.tap(UP);
    assert.equal(p.focused(), 'back');
  });
});

describe('no mapa', () => {
  test('os lados trocam de fase; para cima fica o modo, em que os lados trocam na hora, e Enter leva a COMEÇAR', () => {
    const p = toMap(fresh()),
      at = p.run('game.ui.level');
    p.tap(LEFT);
    assert.equal(p.run('game.ui.level'), at - 1);
    assert.equal(p.focused(), 'play');
    p.tap(RIGHT);
    p.tap(UP);
    assert.equal(p.focused(), 'mode-ventania', 'chega ao modo de agora');
    p.tap(RIGHT);
    assert.equal(p.focused(), 'mode-redemoinho');
    assert.equal(p.run('game.profile.mode'), 'redemoinho');
    assert.equal(p.run('game.ui.level'), at, 'a fase não muda');
    p.tap(RIGHT);
    assert.equal(p.focused(), 'mode-redemoinho');
    p.tap(LEFT);
    p.tap(LEFT);
    assert.equal(p.run('game.profile.mode'), 'brisa');
    p.tap('Enter');
    assert.equal(p.focused(), 'play');
    p.tap('Enter');
    p.pass(0.1);
    assert.match(p.state(), /^PLAYING/);
    assert.equal(p.run('game.world.mode.id'), 'brisa');
  });
  test('na fase trancada, Enter diz que não, com som e com desenho, e o foco não se perde', () => {
    const p = toMap(fresh(1));
    for (let i = 0; i < 3; i++) p.tap(RIGHT);
    p.pass(0.1);
    assert.equal(p.focused(), 'play');
    p.sounds();
    const calm = p.shot().data;
    p.tap('Enter');
    assert.deepEqual(p.sounds(), ['denied']);
    assert.equal(p.state(), 'MENU/map');
    assert.ok(!p.shot().data.equals(calm));
    p.tap(LEFT);
    p.tap(LEFT);
    assert.equal(p.focused(), 'play');
  });
  test('a largada soa uma vez, com a fase já carregada, com outra e de novo', () => {
    const p = toMap(fresh()),
      starts = () => p.sounds().filter((name) => name === 'start').length;
    p.tap('Enter');
    p.pass(1.5);
    assert.equal(starts(), 1, 'do mapa');
    p.run('commandRestart()');
    p.pass(1);
    assert.equal(starts(), 1, 'de novo');
    p.tap('Escape');
    p.click('map');
    p.pass(0.3);
    p.tap(LEFT);
    p.pass(0.2);
    p.sounds();
    p.tap('Enter');
    p.pass(1.5);
    assert.equal(starts(), 1, 'outra fase');
  });
});

describe('conquistas e ajustes', () => {
  test('nas conquistas os lados viram a página, e o foco nunca se perde', () => {
    const p = fresh(4, { device: 'janela' });
    p.focus('trophies');
    p.tap('Enter');
    p.pass(0.1);
    assert.equal(p.focused(), 'page-right');
    let last = 0;
    while (!p.run("idle.has('page-right')")) {
      p.tap(RIGHT);
      p.pass(0.1);
      last += 1;
      assert.equal(p.run('game.ui.page'), last);
    }
    assert.ok(last > 0);
    for (const code of [RIGHT, 'Enter']) {
      p.tap(code);
      p.pass(0.1);
      assert.equal(p.run('game.ui.page'), last, 'na última página, insistir não volta nem passa');
      assert.equal(p.focused(), 'page-right');
    }
    while (!p.run("idle.has('page-left')")) {
      p.tap(LEFT);
      p.pass(0.1);
    }
    assert.equal(p.run('game.ui.page'), 0);
    assert.equal(p.focused(), 'page-left');
  });
  test('nos ajustes os lados mudam o valor, para cima e para baixo se troca de linha, e nada fecha a placa sem querer', () => {
    const p = fresh(),
      value = (id) => p.run(`game.options.${id}`);
    p.click('options');
    p.tap(UP);
    assert.equal(p.state(), 'MENU/title/options');
    const music = value('music');
    p.tap(LEFT);
    assert.equal(value('music'), music - 1);
    p.tap(RIGHT);
    p.tap(RIGHT);
    assert.equal(value('music'), music + 1);
    for (let i = 0; i < 12; i++) p.tap(RIGHT);
    assert.equal(value('music'), p.run('VOLUME_STEPS'));
    assert.match(p.focused(), /^music-/);
    p.tap(DOWN);
    assert.match(p.focused(), /^effects-/);
    p.tap(DOWN);
    assert.equal(p.focused(), 'tune-shake');
    const shake = value('shake');
    p.tap(LEFT);
    assert.equal(value('shake'), shake - 1);
    p.tap(RIGHT);
    assert.equal(value('shake'), shake);
    p.tap(DOWN);
    p.tap(DOWN);
    p.tap(DOWN);
    assert.equal(p.focused(), 'tune-ghost');
    p.tap(DOWN);
    assert.equal(p.focused(), 'close');
    p.tap('Enter');
    p.pass(0.1);
    assert.equal(p.state(), 'MENU/title');
    assert.equal(p.focused(), 'options');
  });
});

describe('Esc volta um passo de cada vez', () => {
  test('das línguas, aos ajustes, se foi por eles que se entrou, e daí ao título ou à pausa', () => {
    const p = fresh(),
      there = (state, id) => {
        p.pass(0.1);
        assert.equal(p.state(), state);
        assert.equal(p.focused(), id);
      };
    p.focus('options');
    p.tap('Enter');
    p.focus('tongue');
    p.tap('Enter');
    there('MENU/title/tongues', 'speak-pt');
    p.tap('Escape');
    there('MENU/title/options', 'tongue');
    p.tap('Enter');
    p.click('close');
    assert.equal(p.state(), 'MENU/title/options', 'FECHAR faz o mesmo');
    p.tap('Escape');
    there('MENU/title', 'options');
    p.tap('Enter');
    p.pass(0.1);
    assert.match(p.focused(), /^music-/, 'abertos de novo, começam do começo');
    p.tap('Escape');
    p.focus('tongue');
    p.tap('Enter');
    p.tap('Escape');
    there('MENU/title', 'tongue');
  });
});

describe('no guarda-roupa', () => {
  const toClothes = (p) => {
      toDen(p);
      p.tap(UP);
      p.tap(RIGHT);
      p.tap(DOWN);
      p.pass(0.1);
      p.sounds();
      return p;
    },
    wearing = (p, slot) => p.run(`game.profile.wearing.${slot}`);
  test('a seta mostra a peça no tatu sem vestir nem gastar', () => {
    const p = toClothes(fresh()),
      before = wearing(p, 'color'),
      money = p.run('game.profile.pequis');
    assert.match(p.focused(), /^color-/);
    p.tap(RIGHT);
    const [, id] = p.focused().split('-');
    assert.equal(p.run('game.ui.browse.color'), id);
    assert.equal(wearing(p, 'color'), before);
    assert.equal(p.run('game.profile.pequis'), money);
  });
  test('Enter na peça que falta leva a COMPRAR; o segundo compra e veste, e o foco volta a ela', () => {
    const p = toClothes(fresh(4, { pequis: 5000 }));
    for (let i = 0; i < 12 && !p.button('buy'); i++) p.tap(RIGHT);
    const piece = p.focused(),
      [slot, id] = piece.split('-');
    assert.ok(p.button('buy'), 'há uma peça à venda');
    p.pass(0.5);
    p.tap('Enter');
    assert.equal(p.focused(), 'buy');
    assert.notEqual(wearing(p, slot), id);
    p.sounds();
    p.tap('Enter');
    p.pass(0.1);
    assert.equal(wearing(p, slot), id);
    assert.ok(p.sounds().includes('buy'));
    assert.equal(p.focused(), piece);
  });
  test('Enter na peça que já é dele veste na hora', () => {
    const p = toClothes(fresh(4, { owned: ['neck:arara'] }));
    p.focus('neck-arara');
    p.tap('Enter');
    assert.equal(wearing(p, 'neck'), 'arara');
    assert.equal(p.focused(), 'neck-arara');
  });
});

describe('com o controle', () => {
  const pad = { connected: true, mapping: 'standard', axes: [0, 0, 0, 0], buttons: [] },
    press = (p, ...on) => {
      pad.buttons = Array.from({ length: 17 }, (_, i) => ({ pressed: on.includes(i) }));
      p.pass(0.05);
      pad.buttons = Array.from({ length: 17 }, () => ({ pressed: false }));
      p.pass(0.05);
    };
  test('o direcional escolhe, A aperta e B volta, com o mesmo foco das teclas', () => {
    const p = fresh();
    p.gamepad.list = [pad];
    press(p, 15);
    assert.equal(p.focused(), 'trophies');
    press(p, 14);
    press(p, 0);
    p.pass(0.5);
    assert.equal(p.state(), 'MENU/map');
    press(p, 12);
    assert.equal(p.focused(), 'mode-ventania');
    press(p, 15);
    assert.equal(p.run('game.profile.mode'), 'redemoinho');
    press(p, 0);
    assert.equal(p.focused(), 'play');
    press(p, 1);
    p.pass(0.1);
    assert.equal(p.state(), 'MENU/title');
    assert.equal(p.focused(), 'play');
    p.gamepad.list = [];
    p.pass(0.1);
  });
});
