// Fotografa qualquer ponto de uma fase, em tamanho real, com o tatu parado ali.
//   node tools/foto.mjs <fase> <x>[:altura]... [--saida out/foto.png] [--tela desktop] [--colunas 2] [--zoom 1] [--fogo 250] [--espera 0.6] [--olha -1] [--hora 2] [--abre id,id] [--avisa id,id]
// "x:altura" põe o tatu no chão que houver abaixo dessa altura (dentro de gruta, em cima de galho). "--fogo 250" traz o fogo a 250 px dele; "--espera"
// deixa passar esse tempo antes da foto; "--abre" abre remendos pelo id; "--avisa" dá sinais (sensores) já no começo da espera.
import { open, sheet } from './cam.mjs';
const args = process.argv.slice(2),
  option = (name, value) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? value : args[at + 1];
  };
const [which, ...spots] = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] ?? '').startsWith('--'));
if (!spots.length) throw new Error('Diga a fase e pelo menos um x. Ex.: node tools/foto.mjs campo 900 3400:-40');
const c = open(option('tela', 'desktop'), { level: 0, paint: false }),
  index = c.run(`STAGES.findIndex(({ id }) => id === '${which}')`);
if (index < 0) throw new Error(`Fase "${which}" não existe`);
c.run(
  `game = startRun(game, view, ${index}); game = { ...game, effects: createEffects() }; syncScenery(); while (paintNextPicture(game.world.level.biome));`,
);
const list = (name) => option(name, '').split(',').filter(Boolean),
  base = 'globalThis.__fresh = game';
c.run(base);
const shots = spots.map((spot) => {
  const [x, height] = spot.split(':');
  c.run('game = __fresh');
  c.run(
    `game = { ...game, world: { ...game.world, opened: { ...game.world.opened, ...${JSON.stringify(Object.fromEntries(list('abre').map((id) => [id, -9])))} }, signals: { ...game.world.signals, ...${JSON.stringify(Object.fromEntries(list('avisa').map((id) => [id, 0])))} } } }; game = { ...game, world: { ...game.world, ground: groundOf(game.world, game.world.items) } };`,
  );
  c.put(Number(x), height === undefined ? 'Infinity' : Number(height), `{ facing: ${Number(option('olha', 1))} }`);
  if (option('hora', null) !== null) c.run(`game = { ...game, sky: { phase: ${Number(option('hora', 0))} } }`);
  c.pass(Number(option('espera', 0.6)));
  if (option('hora', null) !== null) c.run(`game = { ...game, sky: { phase: ${Number(option('hora', 0))} } }`);
  if (option('fogo', null) !== null) c.fire(Number(x) - Number(option('fogo', 0)));
  return c.shot();
});
sheet(option('saida', `out/foto-${which}.png`), shots, {
  columns: Math.min(shots.length, Number(option('colunas', 2))),
  zoom: Number(option('zoom', 1)),
});
