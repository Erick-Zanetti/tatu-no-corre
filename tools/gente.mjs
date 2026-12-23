// Joga a fase como gente joga: vê pouco à frente, aperta atrasado e erra. Serve para saber se ela é justa e onde se empaca, o que o robô perfeito não mostra.
//   node tools/gente.mjs <fase> [--partidas 8] [--modo 1] [--erro 0.06] [--trapalhada 0.06]
import { readFileSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  [which = 'campo', ...rest] = process.argv.slice(2),
  option = (name, value) => {
    const at = rest.indexOf(`--${name}`);
    return at < 0 ? value : Number(rest[at + 1]);
  };
const { run, context } = boot(SCREENS.desktop);
context.__now = () => process.cpuUsage().user / 1000;
/* tempo de processador: com a máquina cheia, o relógio de parede faria a busca desistir cedo */ for (const name of [
  'robo-dentro.js',
  'gente-dentro.js',
])
  run(readFileSync(`${root}tools/${name}`, 'utf8'));
const index = run(`STAGES.findIndex(({ id }) => id === '${which}')`);
if (index < 0) throw new Error(`Fase "${which}" não existe`);
const games = option('partidas', 8),
  mode = option('modo', 1),
  results = [];
for (let seed = 1; seed <= games; seed++)
  results.push(
    run(
      `GENTE.play(${index}, { seed: ${seed}, mode: ${mode}, slip: ${option('erro', 0.06)}, blunder: ${option('trapalhada', 0.06)} })`,
    ),
  );
const wins = results.filter(({ won }) => won),
  mean = (list) => list.reduce((sum, n) => sum + n, 0) / Math.max(1, list.length),
  round = (n) => Math.round(n),
  [name, length] = run(`[MODES[${mode}].name, levelAt(${index}).exit.x]`);
console.log(
  `${which}, ${name}: completou ${wins.length} de ${games}   tempo médio ${mean(wins.map(({ clock }) => clock)).toFixed(0)} s   folga média ${round(mean(wins.map(({ lead }) => lead)))} px   ${mean(results.map(({ trips }) => trips.length)).toFixed(1)} tropeços por partida`,
);
results
  .filter(({ won }) => !won)
  .forEach(({ x, y, clock, lost }) =>
    console.log(
      `   perdeu em x=${x} y=${y} (${round((x / length) * 100)}% da fase, ${round(clock)} s)${lost ? ' andando em círculos, sem achar a saída' : ''}`,
    ),
  );
const bins = new Map();
results
  .flatMap(({ trips }) => trips)
  .forEach((x) => bins.set(Math.floor(x / 150) * 150, (bins.get(Math.floor(x / 150) * 150) ?? 0) + 1));
const worst = [...bins]
  .filter(([, n]) => n >= Math.max(2, games * 0.4))
  .sort((a, b) => b[1] - a[1])
  .slice(0, 6);
if (worst.length) console.log(`   tropeça muito em: ${worst.map(([x, n]) => `x≈${x + 75} (${n}×)`).join(', ')}`);
const stalls = results
  .filter(({ stall }) => stall.worst > 5)
  .map(({ stall }) => `x≈${stall.at} (${stall.worst.toFixed(0)} s)`);
if (stalls.length) console.log(`   demora demais em: ${stalls.join(', ')}`);
