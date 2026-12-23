// Os textos do jogo, para traduzir. O texto em português é a chave.
//   node tools/textos.mjs --chaves [saida.json]   todos, com o tipo e o lugar de cada um
//   node tools/textos.mjs --soltos                 o mesmo, um por linha
import { readFileSync, writeFileSync } from 'node:fs';
const root = new URL('../src/', import.meta.url),
  order = JSON.parse(readFileSync(new URL('order.json', root), 'utf8'));
// Lê o código letra por letra e devolve cada texto entre aspas ou crases, com a linha e o que vem antes dele
const literalsOf = (code) => {
  const found = [];
  let line = 1,
    i = 0;
  const at = (k) => code[k];
  const template = (from) => {
    // devolve o fim da crase; os pedaços de dentro de ${} são lidos como código
    let k = from + 1,
      text = '';
    const start = line;
    while (at(k) !== '`') {
      if (at(k) === '\\') {
        text += at(k + 1);
        k += 2;
        continue;
      }
      if (at(k) === '\n') line++;
      if (at(k) === '$' && at(k + 1) === '{') {
        text += '{}';
        k = codeUntil(k + 2, '}') + 1;
        continue;
      }
      text += at(k++);
    }
    found.push({ line: start, text, before: code.slice(Math.max(0, from - 60), from), quote: '`' });
    return k;
  };
  const codeUntil = (from, close) => {
    let depth = 0,
      k = from;
    for (; k < code.length; k++) {
      const c = at(k);
      if (c === '\n') {
        line++;
        continue;
      }
      if (c === '/' && at(k + 1) === '/') {
        while (k < code.length && at(k) !== '\n') k++;
        line++;
        continue;
      }
      if (c === '/' && at(k + 1) === '*') {
        const end = code.indexOf('*/', k + 2);
        line += code.slice(k, end).split('\n').length - 1;
        k = end + 1;
        continue;
      }
      if (c === '/' && /[=(,:!&|?{};\[]\s*$/.test(code.slice(Math.max(0, k - 12), k))) {
        let inside = false;
        for (k++; at(k) !== '/' || inside; k++) {
          if (at(k) === '\\') k++;
          else if (at(k) === '[') inside = true;
          else if (at(k) === ']') inside = false;
        }
        continue;
      }
      if (c === "'" || c === '"') {
        let text = '',
          j = k + 1;
        while (at(j) !== c) {
          if (at(j) === '\\') {
            text += at(j + 1);
            j += 2;
          } else text += at(j++);
        }
        found.push({ line, text, before: code.slice(Math.max(0, k - 60), k), quote: c });
        k = j;
        continue;
      }
      if (c === '`') {
        k = template(k);
        continue;
      }
      if (close && c === '{') depth++;
      if (close && c === close) {
        if (!depth) return k;
        depth--;
      }
    }
    return k;
  };
  i = codeUntil(0, null);
  return found;
};
const isSpoken = (text) =>
  (/[A-ZÀ-Ý]{2}/.test(text.replace(/\{\}/g, '')) &&
    text === text.toUpperCase() &&
    !/^#|^[A-Z]{1,2}\d*$|^[A-Z_]+_[A-Z_]+$/.test(text)) ||
  (/[a-zà-ÿ] [a-zà-ÿ]/i.test(text) && /[À-ÿ]|\b(de|do|da|com|para|em|um|uma|no|na)\b/i.test(text));
// Teclas e nomes do navegador também começam com maiúscula, mas não são texto
const PLUMBING = /^(POST|GET)$|^ABCDEFG|^CJK: /; // pedidos ao servidor, as letras que se podem escrever e o crédito das letras, igual em todas as línguas
const NOT_TEXT =
    /^(Arrow|Key[A-Z]|Enter|Escape|Space|Tab|Numpad|Digit|Page[UD]|Home|End$|Shift|Control|Alt|Meta|Backspace|Delete)/,
  LOGS = /(Error|warn|error|complain)\(\s*$|readJson\([^,]*,\s*$/; // o que vai para o console
const hasGap = (text) => /\{\w+\}/.test(text); // "{name}: {text}"
const isLabel = (text) => /^[A-ZÀ-Ý][a-zà-ÿ]+/.test(text) && !NOT_TEXT.test(text);
// De que tipo é cada um, para quem traduz: sai do nome do campo que vem antes dele
const KINDS = [
  [/hatch: \{ name: $/, 'filhote'],
  [/hint: $/, 'pista de ovo'],
  [/line: $/, 'frase da fase'],
  [/short: $/, 'nome curto'],
  [/rumor: $/, 'boato'],
  [/info: $/, 'explicação'],
  [/name: $/, 'nome'],
  [/label: ?$|label: [^,]*$/, 'falado pelo leitor de tela'],
  [/text: [^,]*$/, 'texto'],
  [/say(Pair)?\([^)]*$/, 'texto'],
];
const all = new Map(),
  add = (text, entry) => {
    if (text.trim()) all.set(text, [...(all.get(text) ?? []), entry]);
  };
for (const name of order.filter(
  (file) => file.endsWith('.js') && (/^(08c|11|12|13|14)/.test(file) || /^(03i|04b)/.test(file)),
)) {
  const code = readFileSync(new URL(name, root), 'utf8');
  for (const { line, text, before, quote } of literalsOf(code)) {
    if (
      quote === '`' ||
      /^HI /.test(text) ||
      PLUMBING.test(text) ||
      (name.startsWith('04b') && /(one|other|name): $/.test(before)) ||
      LOGS.test(before) ||
      !(
        hasGap(text) ||
        isSpoken(text) ||
        /say(Pair)?\(\s*$|sayPair\([^,]*,\s*$/.test(before) ||
        (/^(12|13|14)/.test(name) && isLabel(text))
      )
    )
      continue;
    add(text, {
      where: `${name}:${line}`,
      kind:
        KINDS.find(([shape]) => shape.test(before))?.[1] ??
        (isLabel(text) && !/[A-ZÀ-Ý]{2}/.test(text) ? 'falado pelo leitor de tela' : 'texto'),
    });
  }
}
// Nos desenhos das fases só conta o que uma coisa do mapa diz a quem chega perto ("tells")
for (const name of order.filter((file) => /^07b.*\.js$/.test(file))) {
  for (const { line, text, before } of literalsOf(readFileSync(new URL(name, root), 'utf8')))
    if (/\btells: $/.test(before)) add(text, { where: `${name}:${line}`, kind: 'texto' });
}
// O nome curto de uma fase, quando ela não diz qual é, sai do código dela
for (const name of order.filter((file) => file.startsWith('08c'))) {
  const code = readFileSync(new URL(name, root), 'utf8'),
    [, id] = /\bid: '([a-z]+)', name: '/.exec(code) ?? [];
  if (id && /\bhint: '/.test(code) && !/\bshort: '/.test(code))
    add(id.toUpperCase(), { where: name, kind: 'nome curto' });
}
export const keys = [...all].map(([text, entries]) => ({
  text,
  kind: entries[0].kind,
  where: entries.map(({ where }) => where),
}));

const [mode, path] = process.argv[1]?.endsWith('textos.mjs') ? process.argv.slice(2) : ['nada'];
if (mode === '--chaves') {
  const list = JSON.stringify(keys, null, 1);
  if (path) writeFileSync(path, list);
  console.log(
    path ? `${keys.length} textos em ${path}, ${keys.reduce((sum, { text }) => sum + text.length, 0)} letras` : list,
  );
} else if (mode === '--soltos')
  for (const { text, where, kind } of keys) console.log(`${where.join(' ')}: ${JSON.stringify(text)}   ‹${kind}›`);
