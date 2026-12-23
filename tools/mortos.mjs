// Código morto: nomes que o jogo inteiro só cita uma vez, onde nascem: função, campo, método, desenho ou variável que ninguém usa.
//   node tools/mortos.mjs [começo do nome do arquivo, como 11 ou 12c]    com "testes" no fim, diz também quem só é usado pelos testes
// Comentários não contam; textos contam, porque desenhos, sons e engenhocas são chamados pelo nome. As letras e as traduções ficam de fora.
import { readFileSync, readdirSync } from 'node:fs';
const root = new URL('../', import.meta.url).pathname,
  order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8')),
  args = process.argv.slice(2),
  only = args.find((arg) => arg !== 'testes') ?? '';
const bare = (text) => text.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/(^|[^:'"`\\/])\/\/.*$/gm, '$1');
const files = order.map((name) => ({ name, text: bare(readFileSync(`${root}src/${name}`, 'utf8')) })),
  WORD = /[A-Za-z_$][\w$]*/g;
const counts = new Map();
for (const { text } of files) for (const [word] of text.matchAll(WORD)) counts.set(word, (counts.get(word) ?? 0) + 1);
const tests = readdirSync(`${root}tests`)
  .filter((name) => name.endsWith('.mjs'))
  .map((name) => readFileSync(`${root}tests/${name}`, 'utf8'))
  .join('\n');
// Um nome nasce como constante, parâmetro desmontado, campo ou método
const BIRTHS = [
  /\b(?:const|let|class|function)\s+([A-Za-z_$][\w$]*)/g,
  /(?:^|[{,(]\s*)([A-Za-z_$][\w$]*)\s*:(?!:)/gm,
  /^\s*(?:get |set |async )?([A-Za-z_$][\w$]*)\([^)]*\)\s*\{/gm,
  /[{,]\s*([A-Za-z_$][\w$]*)(?=\s*[,}=])/g,
];
let found = 0;
for (const { name, text } of files.filter(
  (file) => file.name.startsWith(only) && !/^04[cd]/.test(file.name) && file.name.endsWith('.js'),
)) {
  const born = new Set(BIRTHS.flatMap((birth) => [...text.matchAll(birth)].map(([, word]) => word))),
    dead = [...born].filter((word) => counts.get(word) === 1);
  for (const word of dead) {
    const isTested = new RegExp(`\\b${word.replace(/\$/g, '\\$')}\\b`).test(tests);
    if (isTested && !args.includes('testes')) continue;
    found++;
    const line =
      readFileSync(`${root}src/${name}`, 'utf8')
        .split('\n')
        .findIndex((one) => new RegExp(`\\b${word}\\b`).test(bare(one))) + 1;
    console.log(`${name}:${line}: ${word}${isTested ? '  (só nos testes)' : ''}`);
  }
}
console.log(`${found} nomes sem uso`);
