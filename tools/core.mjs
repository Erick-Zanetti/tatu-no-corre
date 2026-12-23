// Carrega só o motor (sem tela) para testar terreno e física: junta os pedaços de src/ que ele usa e roda num contexto isolado.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
const root = new URL('../', import.meta.url).pathname;
export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const loadCore = (names, extra = '') => {
  const files = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8')).filter((name) =>
    /^(0[1-4]|08a|09[a-c]-[a-z]|10|11a)/.test(name),
  ); // sem as fases, os fundos e as telas
  const math = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
  Object.defineProperty(math, 'random', { value: seeded(5) });
  const context = vm.createContext({ window: { matchMedia: () => ({ matches: false }) }, Math: math, console });
  vm.runInContext(
    `'use strict';\n${files.map((f) => readFileSync(`${root}src/${f}`, 'utf8')).join('\n')}\n${extra}\nglobalThis.__out = { ${names.join(', ')} };`,
    context,
    { filename: 'motor.js' },
  );
  return context.__out;
};
