// Apertar tudo ao acaso, em todas as fases e em todas as telas: nada quebra, nada vira número inválido e o tatu nunca fica preso dentro da pedra.
import test from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS, seeded } from '../tools/cam.mjs';
const levels = boot(SCREENS.sepe).run('[...LEVELS, REFUGE].map(({ name }, i) => ({ name, i }))');
const FUZZ = `(() => { const random = __random, seen = new Set(), stuck = { time: 0, worst: 0 }; let worst = 0, frame = 0; const pads = ['left', 'right', 'jump', 'roll'];
  const check = () => { const { hero, fire, camera } = game.world; if (![hero.x, hero.y, hero.vx, hero.vy, hero.stride, hero.spin, camera.left, camera.y, camera.column, fire?.x ?? 0, game.sky.phase].every(Number.isFinite)) throw new Error('número inválido: ' + JSON.stringify({ hero, fire, camera }));
    const inside = wallAt(game.world.ground, hero.x, hero.y + BODY.step + 1, hero.y + BODY.curled - 2); stuck.time = inside ? stuck.time + 1 / 60 : 0; stuck.worst = Math.max(stuck.worst, stuck.time); worst = Math.max(worst, game.world.items.length); };
  return { step: (seconds, levelIndex) => { for (const end = frame + seconds * 60; frame < end; frame++) {
      if (game.state === STATE.PLAYING && random() < 0.16) { const pad = pads[Math.floor(random() * (random() < 0.25 ? 1 : 4))]; if (isHeld(pad)) release(pad); else press(pad, pad); }
      if (game.state !== STATE.PLAYING && random() < 0.06) { clearPresses(); game = startRun(game, view, levelIndex); const w = game.world, x = 60 + random() * (w.map.length - 120), y = floorAt(w.ground, x, random() < 0.5 ? Infinity : w.map.bottom + random() * 900); game = { ...game, world: { ...w, hero: { ...w.hero, x, y, chances: 3 }, fire: w.fire && { x: x - 700 } } }; }
      advance(1 / 60); seen.add(game.state); check(); } return { worst, stuck: stuck.worst, seen: [...seen] }; } }; })()`;

for (const { name, i } of levels)
  test(`${name}: 4 minutos de tudo ao acaso`, () => {
    const { run, context } = boot(SCREENS.sepe);
    context.__random = seeded(97 + i);
    run(`game = startRun(game, view, ${i}); globalThis.__fuzz = ${FUZZ};`);
    const first = run('game.world.items.length'),
      { worst, stuck, seen } = run(`__fuzz.step(240, ${i})`);
    assert.ok(worst < first + 60, `${first} coisas na largada e ${worst} depois`);
    assert.ok(stuck < 0.5, `${stuck.toFixed(2)} s dentro da pedra`);
    assert.ok(seen.includes('PLAYING'));
  });

test('menus: botões apertados ao acaso em todas as telas', () => {
  for (const screen of ['desktop', 'sepe', 'paisagem']) {
    const { run, context } = boot(SCREENS[screen]);
    context.__random = seeded(11);
    const seen = run(
      `(() => { const random = __random, seen = new Set(); game = { ...game, profile: { ...game.profile, pequis: 900 } };
      for (let i = 0; i < 2500; i++) { const screen = currentScreen({ view, game, clock: i / 10, muted: false, held: {} }), usable = screen.buttons.filter(({ action, disabled }) => action && !disabled), pick = usable[Math.floor(random() * usable.length)]; if (pick) dispatch(pick.action); if (random() < 0.1) commandBack(); if (random() < 0.1) commandConfirm(); advance(0.05); if (game.state === STATE.PLAYING && random() < 0.2) game = random() < 0.5 ? { ...game, world: { ...game.world, started: true, fire: game.world.fire && { x: game.world.hero.x } } } : game; if (i % 50 === 0) drawFrame({ display, view, scenery, game, clock: i / 10, screen: currentScreen({ view, game, clock: i / 10, muted: false, held: {} }) }); seen.add(game.state + '/' + game.screen); }
      return [...seen]; })()`.replace('commandConfirm()', '(typeof confirm === "function" ? confirm() : 0)'),
    );
    for (const place of ['MENU/title', 'MENU/map', 'MENU/skills', 'MENU/wardrobe', 'MENU/trophies'])
      assert.ok(seen.includes(place), `${screen} não passou por ${place}: ${seen.join(' ')}`);
    assert.ok(
      seen.some((s) => s.startsWith('GAME_OVER')),
      seen.join(' '),
    );
  }
});
