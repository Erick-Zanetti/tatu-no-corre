// Procura desenho que cai fora do lugar: copiar ou encher um pedaço da tela a partir de um número quebrado não dá erro, mas a tinta vai parar em outra
// coluna, porque a tela é uma fila só de pontos. Joga as rotas do robô desenhando a cada tantos passos e diz de que linha veio cada uma.
//   node tools/inteiros.mjs [fase]... [--tela desktop] [--cada 14]
import { readFileSync, readdirSync } from 'node:fs';
import { open, stageCode } from './cam.mjs';
const args = process.argv.slice(2),
  option = (name, value) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? value : args[at + 1];
  };
const wanted = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] ?? '').startsWith('--')),
  root = new URL('../', import.meta.url).pathname,
  step = Number(option('cada', 14));
const files = readdirSync(`${root}tests/rotas`).filter(
  (name) => name.endsWith('.json') && (!wanted.length || wanted.some((id) => name.startsWith(`${id}-`))),
);
const c = open(option('tela', 'desktop'), { level: 0 });
c.run(`globalThis.__odd = new Map(); globalThis.__now = () => 0; {
  const tell = (what, ...numbers) => { if (numbers.every((n) => n === undefined || Number.isInteger(n) || n === Infinity)) return;
    const line = (new Error().stack.split('\\n')[3] ?? '').trim(), key = what + ' ' + line; __odd.set(key, (__odd.get(key) ?? 0) + 1); };
  for (const Kind of [Uint8Array, Uint8ClampedArray, Int16Array, Int32Array, Uint32Array]) {
    const { set, fill, subarray, copyWithin } = Kind.prototype;
    Object.defineProperty(Kind.prototype, 'set', { value(list, at) { tell('set', at); return set.call(this, list, at); } });
    Object.defineProperty(Kind.prototype, 'fill', { value(value, from, to) { tell('fill', from, to); return fill.call(this, value, from, to); } });
    Object.defineProperty(Kind.prototype, 'subarray', { value(from, to) { tell('subarray', from, to); return subarray.call(this, from, to); } });
    Object.defineProperty(Kind.prototype, 'copyWithin', { value(to, from, end) { tell('copyWithin', to, from, end); return copyWithin.call(this, to, from, end); } });
  }
} ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')}`);
let bad = 0;
for (const file of files) {
  const { id, mode, seed, route } = JSON.parse(readFileSync(`${root}tests/rotas/${file}`, 'utf8'));
  c.run('__odd.clear()');
  c.run(`game = { ...game, profile: { ...game.profile, mode: MODES[${mode}].id } }; game = startRun(game, view, ${stageCode(id)}); syncScenery();
    globalThis.__list = ROBO.inputs(${JSON.stringify(route)}); globalThis.__at = 0; globalThis.__clock = 0;`);
  for (let left = c.run('__list.length') + 60; left > 0; left -= step) {
    c.run(
      `for (let i = 0; i < ${step}; i++) { __clock += 1 / 120; const { game: next, events } = stepGame(game, __list[__at++] ?? { move: 0 }, view, 1 / 120); game = next; events.forEach(react); } drawFrame({ display, view, scenery, game, clock: __clock, screen: currentScreen({ view, game, clock: __clock, muted: true, held: {} }), focusedId: null });`,
    );
  }
  const found = c.run('[...__odd].map(([key, count]) => `${count}× ${key}`)');
  bad += found.length;
  console.log(`${file.replace('.json', '')}: ${found.length ? found.join('\n    ') : 'certo'}`);
}
process.exitCode = bad ? 1 : 0;
