// Que contas da simulação podem dar o último dígito diferente em outro navegador (Math.sin, exp, pow...): joga as rotas e diz de onde vêm.
//   node tools/exatas.mjs [fase,fase]        "**" não dá para vigiar por aqui: a segunda parte procura por texto, nas funções que mexem no mundo
import { readFileSync, readdirSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
// As fases guardam "sin" e companhia em nomes próprios assim que carregam: por isso as contas são trocadas antes, no alto do jogo
const root = new URL('../', import.meta.url).pathname,
  only = process.argv[2]?.split(','),
  order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8'));
const LOOSE = [
    'sin',
    'cos',
    'tan',
    'asin',
    'acos',
    'atan',
    'atan2',
    'exp',
    'expm1',
    'log',
    'log2',
    'log10',
    'log1p',
    'pow',
    'cbrt',
    'hypot',
    'sinh',
    'cosh',
    'tanh',
  ],
  found = new Map();
const watcher = `globalThis.__watch = false; globalThis.__times = {}; for (const name of ${JSON.stringify(LOOSE)}) { const real = Math[name]; Math[name] = (...values) => { if (globalThis.__watch && (__times[name] = (__times[name] ?? 0) + 1) % 97 === 1) __note(name, new Error().stack); return real(...values); }; }\n`;
const source = order
    .map((name) => readFileSync(`${root}src/${name}`, 'utf8'))
    .join('')
    .replace(/<script>\n?/, (tag) => `${tag}${watcher}`),
  { run, context } = boot(SCREENS.desktop, { source });
run(`globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')}`);
context.__note = (name, stack) => {
  const from = stack
      .split('\n')
      .slice(2, 5)
      .map((line) =>
        line
          .trim()
          .replace(/^at /, '')
          .replace(/\(?evalmachine[^:]*:/, '(')
          .replace(/\(?.*jogo[^:]*:/, '('),
      )
      .join(' < '),
    key = `${name}  ${from}`;
  found.set(key, (found.get(key) ?? 0) + 1);
};
for (const file of readdirSync(`${root}tests/rotas`)) {
  const route = JSON.parse(readFileSync(`${root}tests/rotas/${file}`, 'utf8'));
  if (only && !only.includes(route.id)) continue;
  context.__play = route;
  run(
    `(() => { __watch = true; try { let world = freshWorld({ ...EMPTY_PROFILE, mode: MODES[__play.mode ?? 1].id }, stageIndex(__play.id), view, 5); for (const input of ROBO.inputs(__play.route)) { const next = stepWorld(world, input, view, CONFIG.time.step); world = next.world; if (next.events.some(({ type }) => type === 'escaped' || type === 'caught' || type === 'door')) break; } } finally { __watch = false; } })()`,
  );
}
const list = [...found].sort((a, b) => b[1] - a[1]);
console.log(`${list.length} lugares`);
list.forEach(([key, times]) => console.log(String(times).padStart(9), key));
