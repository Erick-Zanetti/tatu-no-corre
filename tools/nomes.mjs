// Procura nomes declarados duas vezes no nível de cima, entre todos os pedaços de src/
import { readFileSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname,
  seen = new Map();
for (const file of JSON.parse(readFileSync(`${root}src/order.json`, 'utf8')).filter((f) => f.endsWith('.js')))
  readFileSync(`${root}src/${file}`, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const names = line.match(/^(?:const|let|class|function)\s+(?:\{([^}]*)\}|([\w$]+(?:\s*,\s*[\w$]+)*))/);
      if (!names) return;
      (names[1] ?? names[2])
        .split(',')
        .map((n) => n.trim().split(':').at(-1).trim())
        .filter(Boolean)
        .forEach((n) => {
          if (seen.has(n)) console.log(`${n}: ${seen.get(n)} e ${file}:${i + 1}`);
          else seen.set(n, `${file}:${i + 1}`);
        });
    });
console.log(`${seen.size} nomes conferidos`);
