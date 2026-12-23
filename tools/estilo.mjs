// Confere o jeito do código em src/: arquivo com mais de 800 linhas, linha com mais de 140 colunas (fora desenhos), função longa demais e sobra no topo.
//   node tools/estilo.mjs [arquivo…]
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname,
  order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8')).filter((name) => name.endsWith('.js')),
  only = process.argv.slice(2),
  LONG = 60,
  WIDE = 140;
let found = 0;
const say = (text) => {
  found++;
  console.log(text);
};
const all = order.map((name) => ({ name, text: readFileSync(`${root}src/${name}`, 'utf8') })),
  whole = all.map(({ text }) => text).join('\n');
for (const { name, text } of all.filter((one) => !only.length || only.includes(one.name))) {
  const lines = text.split('\n');
  if (lines.length > 800) say(`${name}: ${lines.length} linhas`);
  const wide = lines.map((line, i) => [line.length, i + 1]).filter(([size]) => size > WIDE);
  if (wide.length)
    say(
      `${name}: ${wide.length} linhas com mais de ${WIDE} colunas (a maior, ${Math.max(...wide.map(([size]) => size))}, na linha ${wide.sort((a, b) => b[0] - a[0])[0][1]})`,
    );
  // funções de topo ou dentro de uma IIFE: do "=> {" até a chave que fecha no mesmo recuo
  lines.forEach((line, i) => {
    const start = line.match(/^(\s*)(?:const (\w+) = (?:async )?\(.*=> \{|(\w+)\(.*\) \{|(\w+): \(.*=> \{)$/);
    if (!start) return;
    const end = lines.findIndex((other, j) => j > i && other.startsWith(`${start[1]}}`));
    const label = start[2] ?? start[3] ?? start[4];
    if (end - i > LONG && !/^(BIOMA|FASE)_/.test(label ?? '')) say(`${name}:${i + 1}: ${label} tem ${end - i} linhas`);
  });
  for (const [, label] of text.matchAll(/^(?:const|let|class|function) (\w+)/gm))
    if ((whole.match(new RegExp(`\\b${label}\\b`, 'g')) ?? []).length < 2) say(`${name}: ${label} não é usado`);
  lines.forEach((line, i) => {
    if (/\b(TODO|FIXME|XXX|HACK)\b|console\.log|debugger/.test(line))
      say(`${name}:${i + 1}: ${line.trim().slice(0, 90)}`);
  });
}
console.log(found ? `${found} coisas a olhar` : 'estilo certo');
