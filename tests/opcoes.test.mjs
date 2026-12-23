// As opções de cada um: guardadas à parte do progresso, lidas sem confiar no que está salvo, e valendo na hora.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const NAMES =
  'OPTIONS, USUAL_OPTIONS, readOptions, saveOptions, changeOption, mixOf, CONFIG, createGame, EMPTY_PROFILE, saveProfile, view';
const load = (saved) => {
  const storage = new Map(saved === undefined ? [] : [['tatu-no-corre:opcoes', saved]]),
    { run } = boot(SCREENS.desktop, { storage });
  return { ...run(`({ ${NAMES} })`), storage, run };
};
const g = load(),
  plain = (value) => JSON.parse(JSON.stringify(value));

test('sem nada salvo vale o de fábrica, em que o som sai como foi feito', () => {
  assert.deepEqual(plain(g.readOptions()), plain(g.USUAL_OPTIONS));
  assert.deepEqual(plain(g.mixOf(g.USUAL_OPTIONS)), { music: 1, effects: 1 });
});

test('cada opção anda dentro dos seus limites, e nada mais muda', () => {
  for (const { id, most, usual } of g.OPTIONS) {
    let options = g.USUAL_OPTIONS;
    for (let i = 0; i < most + 3; i++) options = g.changeOption(options, id, 1);
    assert.equal(options[id], most, id);
    for (let i = 0; i < most + 3; i++) options = g.changeOption(options, id, -1);
    assert.equal(options[id], 0, id);
    assert.deepEqual(plain({ ...options, [id]: usual }), plain(g.USUAL_OPTIONS), id);
  }
});

test('o volume cresce a cada passo, e em zero cala', () => {
  const at = (music) => g.mixOf({ ...g.USUAL_OPTIONS, music }).music;
  assert.equal(at(0), 0);
  for (let i = 1; i <= 10; i++) assert.ok(at(i) > at(i - 1), String(i));
  assert.ok(at(10) < 2, 'nem o máximo assusta');
});

test('o que se salva volta igual, e apagar o progresso não mexe nelas', () => {
  const own = load(),
    mine = own.changeOption(own.changeOption(own.USUAL_OPTIONS, 'music', -3), 'shake', -1);
  own.saveOptions(mine);
  own.saveProfile(own.EMPTY_PROFILE);
  assert.deepEqual(plain(load(own.storage.get('tatu-no-corre:opcoes')).readOptions()), plain(mine));
});

test('opção estragada volta ao valor de fábrica, uma por uma', () => {
  for (const text of ['', '{', 'null', '7', '[]', '"oi"'])
    assert.deepEqual(plain(load(text).readOptions()), plain(g.USUAL_OPTIONS), text);
  const { music, effects, shake } = load('{"music":99,"effects":"alto","shake":-4,"tips":0,"outra":1}').readOptions();
  assert.deepEqual([music, effects, shake], [g.USUAL_OPTIONS.music, g.USUAL_OPTIONS.effects, g.USUAL_OPTIONS.shake]);
  assert.equal(load('{"tips":0}').readOptions().tips, 0);
});

test('sem dicas, só as placas do caminho falam; sem fantasma, ele não aparece; sem tremor, a cena não treme', () => {
  const own = load();
  own.run('globalThis.quiet = { ...USUAL_OPTIONS, tips: 0, ghost: 0, shake: 0, flash: 0 };');
  own.run(
    'game = { ...game, options: quiet }; game = startRun(game, view, 0); for (let i = 0; i < 240; i++) game = stepGame(game, { move: 1, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false }, view, 1 / 120).game;',
  );
  const tip = own.run('game.effects.tip');
  assert.ok(!tip?.text || tip.isSign, JSON.stringify(tip));
  assert.equal(own.run('shakeOf({ ...game, effects: { ...game.effects, shake: 0.3 } })'), 0);
  assert.ok(own.run('shakeOf({ ...game, options: USUAL_OPTIONS, effects: { ...game.effects, shake: 0.3 } })') > 2);
});
