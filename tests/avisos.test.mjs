// Os avisos grandes (ovo achado, segunda chance, conquista): quando chegam juntos, passam um depois do outro.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const { run } = boot(SCREENS.desktop),
  g = run('({ createEffects, stepEffects, applyReaction, createHero })'),
  hero = g.createHero(),
  prize = (name) => ({ type: 'achievement', name });
const after = (...events) =>
  events.reduce((effects, event) => g.applyReaction(effects, event, hero), g.createEffects());
// O que se lê na tela a cada décimo de segundo, sem repetir
const readings = (effects, seconds = 12) => {
  const list = [];
  let now = effects;
  for (let t = 0; t < seconds; t += 0.1) {
    const text = now.banner && `${now.banner.text} ${now.banner.detail}`;
    if (text !== list.at(-1)?.text) list.push({ text, from: t });
    now = g.stepEffects(now, 0.1);
  }
  return list;
};

describe('avisos', () => {
  test('um só fica o tempo dele e sai', () => {
    const [first, end] = readings(after(prize('A')));
    assert.equal(first.text, 'CONQUISTA! A');
    assert.equal(end.text, null);
    assert.ok(end.from > 2 && end.from < 2.5);
  });
  test('três que chegam juntos aparecem todos, na ordem, cada um com tempo de ler', () => {
    const seen = readings(
      after({ type: 'secret', egg: { name: 'OVO DO POÇO' }, at: { x: 0, y: 0 } }, prize('A'), prize('B')),
    ).map((one, i, list) => ({ ...one, stays: (list[i + 1]?.from ?? 99) - one.from }));
    assert.deepEqual(
      seen.map(({ text }) => text),
      ['OVO SECRETO! OVO DO POÇO', 'CONQUISTA! A', 'CONQUISTA! B', null],
    );
    for (const { text, stays } of seen.slice(0, 3)) assert.ok(stays >= 1.2, `${text}: ${stays} s`);
  });
  test('quem já foi lido sai logo quando chega outro', () => {
    let effects = after(prize('A'));
    for (let i = 0; i < 17; i++) effects = g.stepEffects(effects, 0.1);
    const [, next] = readings(g.applyReaction(effects, prize('B'), hero));
    assert.equal(next.text, 'CONQUISTA! B');
    assert.ok(next.from <= 0.31, `${next.from}`);
  });
  test('a abertura da fase dá lugar a qualquer aviso, e nenhum a segura', () => {
    assert.equal(after({ type: 'start' }, prize('A')).banner.text, 'CONQUISTA!');
    assert.ok(after(prize('A'), { type: 'start' }).banner.opens);
  });
});
