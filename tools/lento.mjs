// Onde vai o tempo de um quadro: mede cada função de desenho num ponto da fase. Uso: node tools/lento.mjs <fase> <x> [altura]
import { open } from './cam.mjs';
const [which = 'campo', x = '2500', on = 'Infinity'] = process.argv.slice(2),
  c = open('desktop', { level: 0, paint: false }),
  { run } = c;
const index = run(`STAGES.findIndex(({ id }) => id === '${which}')`);
if (index < 0) throw new Error(`Fase "${which}" não existe`);
run(`game = startRun(game, view, ${index}); syncScenery(); while (paintNextPicture(game.world.level.biome));`);
c.put(Number(x), on === 'Infinity' ? on : Number(on)).pass(0.2);
const names = [
  'drawBackdrop',
  'drawWaterBodies',
  'drawTerrain',
  'drawLedges',
  'drawVines',
  'drawExit',
  'drawPools',
  'drawPlugs',
  'drawInnerFire',
  'lightUp',
  'paintAhead',
  'drawParticles',
  'dimScene',
  'developScene',
  'present',
  'updateColorTable',
  'wearColors',
  'drawHero',
  'drawScreen',
  'drawHud',
  'drawButtons',
  'currentScreen',
];
globalThis.now = () => Number(process.hrtime.bigint()) / 1e6;
c.run('globalThis.__t = {}');
const store = run('__t');
run('globalThis.__now = null');
run('globalThis').__now = globalThis.now;
const known = names.filter((name) => run(`typeof ${name} === 'function'`));
const time = (code, n = 30) => {
  const f = run(`(() => { ${code} })`);
  for (let i = 0; i < n; i++) f();
  const list = Array.from({ length: 21 }, () => {
    const t = now();
    f();
    return now() - t;
  }).sort((a, b) => a - b);
  return list[7];
};
console.log(
  `quadro inteiro: ${time('drawFrame({ display, view, scenery, game, clock: __clock, screen: currentScreen({ view, game, clock: __clock, muted: false, held: {} }) })').toFixed(1)} ms   estado ${run('game.state')}`,
);
console.log(
  `  mundo:        ${time('drawWorld(display.frame, { view, scenery, game, clock: __clock })').toFixed(1)} ms`,
);
console.log(
  `  tela por cima: ${time('const screen = currentScreen({ view, game, clock: __clock, muted: false, held: {} }); screen.draw?.(display.frame)').toFixed(1)} ms`,
);
for (const [name, code] of [
  [
    'cores',
    'wearColors(lookOf(game), game.world.level.biome); updateColorTable(colorPhase(game.sky.phase), { flash: 0, danger: sceneDanger(game), clock: Math.random(), night: 0 })',
  ],
  ['revelar', 'developScene(display)'],
  ['placar e avisos', 'drawPlay(display.frame, view, game, __clock)'],
  ['  placar', 'drawHud(display.frame, view, game, __clock)'],
  [
    '  aviso',
    'if (game.effects.banner) drawNotice(display.frame, view, game); else drawTip(display.frame, view, game)',
  ],
  [
    'botões',
    'currentScreen({ view, game, clock: __clock, muted: false, held: {} }).buttons.forEach((button) => (button.paint ? button.paint(display.frame) : drawWidget(display.frame, button, view.zoom)))',
  ],
  ['apresentar', 'present(display)'],
])
  console.log(`  ${name.padEnd(16)} ${time(code).toFixed(2)} ms`);
const stage = 'const stage = createStage(view, game, { x: 0, y: 0 }), frame = display.frame;';
for (const [name, code] of [
  [
    'fundo',
    'drawBackdrop(frame, { view, scenery, game, shake: { x: 0, y: 0 }, camera: { x: stage.lens.left, y: game.world.camera.y } })',
  ],
  ['água por trás', 'drawWaterBodies(frame, stage)'],
  ['terreno', 'drawTerrain(frame, stage)'],
  ['plataformas', 'drawLedges(frame, stage)'],
  ['cipós', 'drawVines(frame, stage)'],
  ['abrigo', 'drawExit(frame, stage)'],
  ['coisas: far', "drawItems(frame, stage, 'far')"],
  ['coisas: set', "drawItems(frame, stage, 'set')"],
  ['coisas: main', "drawItems(frame, stage, 'main')"],
  ['coisas: front', "drawItems(frame, stage, 'front')"],
  ['água', 'drawPools(frame, stage)'],
  ['remendos', 'drawPlugs(frame, stage)'],
  ['bioma behind', 'stage.biome.behind?.(frame, stage)'],
  ['bioma air', 'stage.biome.air?.(frame, stage)'],
  ['luz do tatu', 'lightUp(frame, stage)'],
  ['à frente', 'paintAhead(frame, stage)'],
]) {
  try {
    console.log(`    ${name.padEnd(16)} ${time(`${stage} ${code}`).toFixed(2)} ms`);
  } catch (error) {
    console.log(`    ${name.padEnd(16)} ${error.message}`);
  }
}
