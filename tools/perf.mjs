// Mede quanto custa cada quadro (desenho e simulação), em Node, e onde vai o tempo. Uso: node tools/perf.mjs [fase] [x]
import { open } from './cam.mjs';
const [level = '0', x = '2500'] = process.argv.slice(2);
const c = open('desktop', { level: Number(level) });
c.put(Number(x))
  .fire(Number(x) - 330)
  .pass(0.2);
for (let i = 0; i < 20; i++) c.shot();
const measure = (name, code, n = 60) => {
  c.run(`globalThis.__f = () => { ${code} }`);
  const f = c.run('__f');
  for (let i = 0; i < 10; i++) f();
  const t = process.hrtime.bigint();
  for (let i = 0; i < n; i++) f();
  console.log(name.padEnd(22), (Number(process.hrtime.bigint() - t) / 1e6 / n).toFixed(2), 'ms');
};
measure(
  'quadro inteiro',
  'drawFrame({ display, view, scenery, game, clock: __clock, screen: currentScreen({ view, game, clock: __clock, muted: false, held: {} }) })',
);
measure(
  '  cores',
  'updateColorTable(colorPhase(game.sky.phase), { flash: 0, danger: Math.random(), clock: __clock, night: 0 })',
);
measure('  mundo', 'drawWorld(display.frame, { view, scenery, game, clock: __clock })');
measure('  revelar', 'developScene(display)');
measure('  apresentar', 'present(display)');
measure(
  'passo de física',
  'stepGame(game, { move: 1, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false }, view, 1/120)',
  400,
);
