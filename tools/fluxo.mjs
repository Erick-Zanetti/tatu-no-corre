// Percorre as telas do jogo inteiro sem navegador: título, mapa, fase, chegada, próxima, refúgio, fogo alcançando. Falha se algo quebrar
import assert from 'node:assert/strict';
import { open, sheet } from './cam.mjs';
const c = open(process.argv[2] ?? 'desktop', { menu: 'title' }),
  { run } = c,
  shots = [],
  shot = () => shots.push(c.shot()),
  state = () => run('`${game.state}/${game.screen}/${game.index}`');
run('confirm()');
assert.equal(state(), 'MENU/map/0');
c.pass(0.4);
shot();
run('confirm()');
assert.equal(state().split('/')[0], 'PLAYING');
c.pass(0.6);
shot();
const count = run('LEVELS.length');
for (let i = 0; i < count; i++) {
  run('game = { ...game, world: { ...game.world, started: true } }');
  const exit = run('game.world.level.exit');
  c.put(exit.x - 60, exit.y + 20).pass(1.4, { move: 1 });
  assert.equal(state().split('/')[0], 'ESCAPED', `fase ${i + 1} não terminou no abrigo`);
  if (i === 0 || i === count - 1) shot();
  c.pass(1.2);
  run('confirm()');
  assert.equal(run('game.state'), 'PLAYING');
  assert.equal(run('game.index'), i + 1);
}
c.pass(1, { move: 1 });
shot();
assert.equal(run('game.world.level.id'), run('REFUGE.id'));
run('dispatch({ type: "open", screen: "map" }); dispatch({ type: "lookLevel", level: 0 }); dispatch({ type: "play" })');
c.pass(0.3, { move: 1 })
  .fire(run('game.world.hero.x') - 5)
  .pass(2);
assert.equal(run('game.state'), 'GAME_OVER');
shot();
run('commandRestart()');
assert.equal(run('game.state'), 'PLAYING');
run('setPaused(true)');
shot();
run('commandBack()');
assert.equal(run('game.paused'), false);
run('dispatch({ type: "open", screen: "title" })');
for (const screen of ['skills', 'wardrobe', 'trophies']) {
  run(`dispatch({ type: "open", screen: "${screen}" })`);
  c.pass(0.5);
  shot();
}
sheet(`out/fluxo-${process.argv[2] ?? 'desktop'}.png`, shots, { columns: 3 });
console.log('fluxo das telas: certo');
