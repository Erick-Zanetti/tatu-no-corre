// Apagar o progresso: pela placa dos ajustes da tela inicial, com uma pergunta antes.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { launch } from '../tools/pagina.mjs';
import { open, SCREENS } from '../tools/cam.mjs';

const PROFILE = 'tatu-no-corre:progresso',
  OPTIONS = 'tatu-no-corre:opcoes';
const openOptions = (options) => {
  const page = launch('desktop', options);
  page.pass(0.3);
  page.click('options');
  return page;
};
const played = () => {
  const page = openOptions({ progress: 4 });
  page.saved.set('tatu-no-corre:fantasma:campo:ventania', 'x');
  page.saved.set('tatu-no-corre:fitas:campo:ventania', '{}');
  return page;
};

describe('apagar o progresso', () => {
  test('quem ainda não jogou não tem o que apagar', () => assert.equal(openOptions().button('erase'), undefined));

  test('na pausa, não se apaga nada', () => {
    const page = launch('desktop', { progress: 4 });
    page.run('beginRun(0)');
    page.pass(1);
    page.tap('KeyP', 'p');
    page.click('options');
    assert.ok(page.button('close'));
    assert.equal(page.button('erase'), undefined);
  });

  test('o primeiro toque só pergunta, e o foco fica no botão que não apaga', () => {
    const page = played(),
      before = page.saved.get(PROFILE);
    page.click('erase');
    assert.equal(page.run('game.tuning'), 'erase');
    page.tap('ArrowLeft');
    page.tap('ArrowRight');
    page.tap('Escape');
    assert.equal(page.run('game.tuning'), 'options');
    assert.equal(page.saved.get(PROFILE), before);
  });

  test('a pergunta abre com o foco em quem deixa tudo como está', () => {
    const page = played();
    page.run("choose('erase')");
    page.tap('Enter');
    assert.equal(page.focused(), 'close');
  });

  test('dois toques seguidos na lixeira nunca caem no botão que apaga, em nenhuma tela e em nenhuma língua', () => {
    for (const device of Object.keys(SCREENS)) {
      const touching = open(device, { menu: 'title' }).run(`Object.keys(LANGUAGES).filter((code) => {
        speak(code);
        const played = { ...game, profile: { ...game.profile, pequis: 9 } };
        const areaOf = (tuning, wanted) => currentScreen({ view, game: { ...played, tuning }, clock: 1, muted: false, held: {} }).buttons.find(({ id }) => id === wanted)?.area;
        const a = areaOf('options', 'erase'), b = areaOf('erase', 'erase-all');
        return a && a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;
      })`);
      assert.deepEqual([...touching], [], device);
    }
  });

  test('com a confirmação, tudo volta ao começo, e os ajustes ficam', () => {
    const page = played();
    page.click('tune-tips');
    const options = page.saved.get(OPTIONS);
    page.click('erase');
    page.click('erase-all');
    page.pass(0.2);
    assert.equal(page.state(), 'MENU/title');
    assert.equal(page.run('game.tuning'), false);
    assert.equal(page.run('levelsDone(game.profile)'), 0);
    assert.equal(page.run('levelsDone(readProfile())'), 0);
    assert.equal(page.run('game.index'), 0);
    assert.equal(page.saved.get(OPTIONS), options);
    assert.equal(page.run('game.options.tips'), 0);
    assert.deepEqual(
      [...page.saved.keys()].filter((key) => /fantasma|fitas/.test(key)),
      [],
    );
    assert.equal(page.run('Object.keys(game.book).length'), 0);
  });

  test('a corrida apagada não volta como fantasma, e a próxima é guardada como a primeira', () => {
    const page = launch('desktop', { progress: 4 });
    const run = () => {
      page.run('beginRun(0)');
      page.pass(1.5);
      const up = page.key('ArrowRight');
      page.pass(1.5);
      up();
    };
    run();
    page.run('completeLevel()');
    page.pass(1);
    assert.ok(page.saved.has('tatu-no-corre:fantasma:campo:ventania'), 'a primeira corrida deixa a trilha dela');
    page.run("dispatch({ type: 'open', screen: 'title' })");
    page.pass(0.3);
    ['options', 'erase', 'erase-all'].forEach((id) => page.click(id));
    page.pass(0.2);
    run();
    assert.equal(page.run('chasedIn(game.ghost) ?? null'), null);
    page.run('completeLevel()');
    page.pass(1);
    assert.ok(page.saved.has('tatu-no-corre:fantasma:campo:ventania'), 'a nova também');
  });
});
