// Junta os pedaços de src/ num HTML só. Antes de gravar, confere que nenhum pedaço da pasta ficou fora de order.json e que o script abre:
// um nome declarado duas vezes, em arquivos diferentes, deixaria a tela em branco.
//   node tools/build.mjs [saída] [pasta dos pedaços]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Script } from 'node:vm';
const root = new URL('../', import.meta.url).pathname,
  [out = `${root}index.html`, from = `${root}src`] = process.argv.slice(2);
const order = JSON.parse(readFileSync(`${from}/order.json`, 'utf8')),
  texts = order.map((name) => readFileSync(`${from}/${name}`, 'utf8')),
  html = texts.join('');

const giveUp = (why) => {
  console.error(`Não gravei ${out}: ${why}`);
  process.exit(1);
};
// De que arquivo é uma linha do HTML
const placeOf = (line) => {
  let first = 1;
  for (const [i, text] of texts.entries()) {
    const lines = text.split('\n').length - 1;
    if (line < first + lines) return `${order[i]}:${line - first + 1}`;
    first += lines;
  }
  return `linha ${line}`;
};

const forgotten = readdirSync(from).filter((name) => name !== 'order.json' && !order.includes(name));
if (forgotten.length) giveUp(`fora de order.json: ${forgotten.join(', ')}`);
for (const { 1: code, index } of html.matchAll(/<script>([\s\S]*?)<\/script>/g)) {
  const before = html.slice(0, index).split('\n').length - 1; // linhas do HTML antes deste script
  try {
    new Script(code, { filename: 'jogo.js', lineOffset: before });
  } catch (error) {
    giveUp(`${placeOf(Number(error.stack.match(/jogo\.js:(\d+)/)?.[1]))}: ${error.message}`);
  }
}
writeFileSync(out, html);
console.log(`${out}: ${html.length} caracteres, ${html.split('\n').length} linhas`);
