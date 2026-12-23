// Fotografa a fase sendo jogada pelo robô, uma foto a cada tantos segundos: é como ver a partida quadro a quadro.
//   node tools/filme.mjs <fase> <saida|ovo1|ovo2|ovo3> [saída.png] [--cada 1.5] [--de 0] [--ate 999] [--tela desktop|retrato|paisagem|notebook] [--colunas 3]
// Precisa da rota salva pelo robô (tools/robo.mjs). O filme joga com todos os itens no lugar.
import { readFileSync } from 'node:fs';
import { open, routeFile, sheet, stageCode } from './cam.mjs';
const args = process.argv.slice(2),
  option = (name, value) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? value : args[at + 1];
  },
  [id, target = 'saida', given] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const root = new URL('../', import.meta.url).pathname,
  { mode, seed, route } = JSON.parse(readFileSync(routeFile(id, target), 'utf8')),
  out = given ?? `out/filme-${id}-${target}.png`;
const c = open(option('tela', 'desktop'), { level: id, seed });
c.run(
  `globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')} game = { ...game, profile: { ...game.profile, mode: MODES[${mode}].id } }; game = startRun(game, view, ${stageCode(id)}); globalThis.__list = ROBO.inputs(${JSON.stringify(route)}); globalThis.__at = 0;`,
);
const every = Number(option('cada', 1.5)),
  from = Number(option('de', 0)),
  to = Number(option('ate', 999)),
  total = c.run('__list.length') / 120,
  shots = [];
for (let t = 0; t <= Math.min(to, total + 1.2) && shots.length < 60; t += every) {
  if (t >= from) shots.push(c.shot());
  c.run(
    `for (let i = 0; i < ${Math.round(every * 120)}; i++) { __clock += 1 / 120; const { game: next, events } = stepGame(game, __list[__at++] ?? { move: 0 }, view, 1 / 120); game = next; events.forEach(react); }`,
  );
}
sheet(out, shots, { columns: Number(option('colunas', 3)) });
console.log(
  `${total.toFixed(1)} s de partida, estado final ${c.run('game.state')}, ovos ${JSON.stringify(c.run('[...game.world.eggs]'))}`,
);
