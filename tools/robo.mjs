// Robô que joga a fase com a física de verdade e prova que ela tem solução, sem nenhuma habilidade comprada.
//   node tools/robo.mjs <fase>                     tudo: saída nos três modos, cada ovo (e a fuga depois dele) no modo do meio
//   node tools/robo.mjs <fase> saida|ovo1|ovo2|ovo3|todos      só um caminho
//   node tools/robo.mjs <fase> caminho --nome baixo --por "3300:-140 3700:-140"      prova que dá para completar a fase passando por estes pontos (x:altura)
//   node tools/robo.mjs <fase> armadilhas          procura lugares de onde não se sai mais (sem fogo)
// "folga" é a menor distância a que o fogo chegou: abaixo de 200 px a rota é apertada para gente. As rotas ficam em out/rotas/<fase>-<alvo>.json;
// tools/mapa.mjs as desenha e tools/filme.mjs as fotografa.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  [which = '0', want = 'tudo', ...rest] = process.argv.slice(2),
  word = (name, value) => {
    const at = rest.indexOf(`--${name}`);
    return at < 0 ? value : rest[at + 1];
  },
  option = (name, value) => Number(word(name, value));
const { run, context } = boot(SCREENS.desktop, { seed: option('semente', 7) });
context.__now = () => process.cpuUsage().user / 1000;
/* tempo de processador: com a máquina cheia, o relógio de parede faria a busca desistir cedo */ run(
  readFileSync(`${root}tools/robo-dentro.js`, 'utf8'),
);
const index = run(
  `Math.max(STAGES.findIndex(({ id }) => id === '${which}'), /^\\d+$/.test('${which}') ? ${Number(which) || 0} : -1)`,
);
if (index < 0) throw new Error(`Fase "${which}" não existe`);
const id = run(`STAGES[${index}].id`),
  MODE = ['brisa', 'ventania', 'redemoinho'],
  most = option('limite', 40000);
mkdirSync(`${root}out/rotas`, { recursive: true });
let failed = 0;
const go = (label, eggs, mode, file) => {
  const began = performance.now(),
    r = run(`ROBO.travel(${index}, ${JSON.stringify(eggs)}, { mode: ${mode}, most: ${most} })`),
    seconds = ((performance.now() - began) / 1000).toFixed(0);
  if (r.found)
    console.log(
      `ok     ${label.padEnd(22)} ${String(r.time).padStart(5)} s   folga ${String(r.lead).padStart(4)} px${r.lead < 200 ? ' (apertado)' : ''}   ${r.stumbles} tropeços   [${r.tried} estados, ${seconds} s]`,
    );
  else {
    failed++;
    console.log(
      `FALHOU ${label.padEnd(22)} parou no trecho ${r.leg}; o mais perto do alvo foi x=${r.nearest.x} y=${r.nearest.y} (${r.gaveUp ? 'desistiu pelo limite' : 'esgotou os caminhos'})   [${r.tried} estados, ${seconds} s]`,
    );
  }
  if (r.found && file)
    writeFileSync(
      `${root}out/rotas/${id}-${file}.json`,
      JSON.stringify({ level: index, id, mode, seed: option('semente', 7), route: r.route }),
    );
};
if (want === 'armadilhas') {
  const files = readdirSync(`${root}out/rotas`).filter(
    (name) => name.startsWith(`${id}-`) && !name.includes('alcance'),
  );
  if (!files.length) throw new Error('Rode antes o robô para a saída: as rotas dele são o ponto de partida');
  const routes = files
    .map((name) => JSON.parse(readFileSync(`${root}out/rotas/${name}`, 'utf8')))
    .filter(({ seed }) => seed === option('semente', 7));
  const r = run(`ROBO.traps(${index}, ${JSON.stringify(routes)})`),
    real = r.spots.filter(({ reached }) => reached),
    unknown = r.spots.filter(({ reached }) => !reached);
  console.log(`${r.probes} pontos do mapa testados${r.skipped ? `, faltaram ${r.skipped} (acabou o tempo)` : ''}`);
  real.forEach(({ x, y, left, right }) => {
    failed++;
    console.log(`ARMADILHA sem saída: x de ${left} a ${right}, perto de y=${y} (o tatu chega lá e não sai mais)`);
  });
  unknown.forEach(({ x, y, left, right }) =>
    console.log(
      `  atenção: x de ${left} a ${right}, perto de y=${y}: não achou saída dali, mas também não achou como chegar lá`,
    ),
  );
  if (!r.spots.length) console.log('nenhuma armadilha sem saída');
} else {
  if (want === 'tudo' || want === 'saida') {
    go('saída, ventania', [], 1, 'saida');
    go('saída, redemoinho', [], 2, 'saida-dificil');
    if (want === 'tudo') go('saída, brisa', [], 0, null);
  }
  for (const egg of [0, 1, 2])
    if (want === 'tudo' || want === `ovo${egg + 1}`) go(`ovo ${egg + 1} e saída`, [egg], 1, `ovo${egg + 1}`);
  if (want === 'caminho')
    go(
      `caminho ${word('nome', 'x')}`,
      word('por', '')
        .trim()
        .split(/\s+/)
        .map((point) => point.split(':').map(Number)),
      option('modo', 1),
      word('nome', 'x'),
    );
  if (want === 'todos') go('os três ovos e saída', [0, 1, 2], option('modo', 0), 'todos');
}
process.exitCode = failed ? 1 : 0;
