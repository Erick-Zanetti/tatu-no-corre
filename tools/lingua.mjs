// As línguas do jogo: linguas/<código>.json é onde se mexe; src/04c-<código>.js é gerado a partir dele.
//   node tools/lingua.mjs grava fr     confere e escreve src/04c-fr.js: diz o que falta, o que sobra, o que ficou comprido e a letra sem desenho
//   node tools/lingua.mjs mostra fr    cada texto em português, em inglês e na língua, para revisar
//   node tools/lingua.mjs falta fr     só os textos que a língua ainda não tem
//   node tools/lingua.mjs abre fr      o caminho de volta: refaz o JSON com o que está no código
import { readFileSync, writeFileSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
import { keys } from './textos.mjs';

const root = new URL('../', import.meta.url).pathname;
const [what, code] = process.argv.slice(2);
const jsonOf = (language) => `${root}linguas/${language}.json`;
const read = (language) => JSON.parse(readFileSync(jsonOf(language), 'utf8'));

// Quantas letras cabem em cada tipo de texto, e nos botões e títulos que têm menos espaço
const LIMITS = {
  nome: 24,
  'nome curto': 12,
  'frase da fase': 32,
  'pista de ovo': 44,
  filhote: 22,
  boato: 60,
  explicação: 44,
  texto: 64,
};
const TIGHT = {
  FÔLEGO: 8,
  ARRANQUE: 8,
  SALTO: 8,
  CASCO: 8,
  FARO: 8,
  JOGAR: 10,
  MAPA: 9,
  TOCA: 9,
  CONQUISTAS: 16,
  VISUAL: 12,
  HABILIDADES: 14,
  FILHOTES: 12,
  ANDAR: 9,
  PULAR: 9,
  ROLAR: 9,
  PAUSA: 9,
  SOM: 7,
  VOLTAR: 12,
  RECOMEÇAR: 12,
  'TENTAR DE NOVO': 16,
  'PRÓXIMA FASE': 15,
  'DE NOVO': 11,
  COMEÇAR: 11,
  ENTRAR: 11,
  TRANCADA: 11,
  PRONTO: 11,
  FECHAR: 11,
  COMPRAR: 11,
  LIGEIRO: 11,
  CASCUDO: 11,
  GUARDIÃO: 11,
  COR: 8,
  PESCOÇO: 10,
  CABEÇA: 10,
  'FASE COMPLETA!': 18,
  'O FOGO TE ALCANÇOU': 22,
  PAUSADO: 14,
  AJUSTES: 14,
  IDIOMA: 14,
  'FASE {n}': 10,
  LENTO: 9,
  NORMAL: 9,
  VELOZ: 9,
  BRISA: 12,
  VENTANIA: 14,
  REDEMOINHO: 14,
  'META {time}': 12,
  'RECORDE!': 14,
  PONTOS: 11,
  'MELHOR TEMPO!': 18,
  SEM: 9,
  FRACO: 9,
  NÃO: 7,
  SIM: 7,
};
const WIDE_LETTER = /[\u1100-\uffef]/; // japonês, coreano e chinês: cada letra ocupa uma e meia

// Em que parte do jogo um texto aparece, pelo arquivo em que está
const PARTS = [
  [/^08c-\d+-([a-z]+)/, (id) => `a fase ${id}`],
  [/^03i/, () => 'as roupas'],
  [/^11a/, () => 'os modos'],
  [/^11b/, () => 'habilidades, selos e conquistas'],
  [/^11[c-f]/, () => 'avisos, dicas e ajustes'],
  [/^12d-/, () => 'a tela inicial'],
  [/^12d/, () => 'o mapa'],
  [/^12e/, () => 'a toca e os ajustes'],
  [/^12f/, () => 'as placas'],
  [/^/, () => 'o resto da tela e o que o leitor de tela fala'],
];
const partOf = (where) => {
  const [shape, name] = PARTS.find(([shape]) => shape.test(where));
  return name(shape.exec(where)[1]);
};

const formsOf = (text) => (typeof text === 'string' ? [text] : Object.values(text));
const wordsOf = (text) => text.replace(/\{\w+\}/g, '');
const gapsOf = (text) =>
  [...text.matchAll(/\{\w+\}/g)]
    .map(([gap]) => gap)
    .sort()
    .join(' ');
const lengthOf = (text) =>
  [...text.replace(/\{\w+\}/g, '00')].reduce((sum, letter) => sum + (WIDE_LETTER.test(letter) ? 1.5 : 1), 0);
const isDrawn = (text) => wordsOf(text) === wordsOf(text).toUpperCase(); // o que está em escrita normal só o leitor de tela fala
const show = (text) =>
  typeof text === 'string'
    ? text
    : Object.entries(text)
        .map(([kind, form]) => `${kind}: ${form}`)
        .join(' / ');

const quote = (text) => `'${text.replaceAll('\\', '\\\\').replaceAll("'", "\\'")}'`;
const literal = (text) =>
  typeof text === 'string'
    ? quote(text)
    : `{ ${Object.entries(text)
        .map(([kind, form]) => `${kind}: ${quote(form)}`)
        .join(', ')} }`;

// O código de uma língua, com um grupo por parte do jogo, na ordem em que elas aparecem
const codeOf = ({ name, tag, plural, texts }) => {
  const groups = Map.groupBy(
    keys.filter(({ text }) => texts[text]),
    ({ where }) => partOf(where[0]),
  );
  const body = [...groups].map(
    ([part, list]) =>
      `    // ${part}\n${list.map(({ text }) => `    ${quote(text)}: ${literal(texts[text])},`).join('\n')}`,
  );
  const details = [`name: ${quote(name)}`, tag && `tag: ${quote(tag)}`, plural && `plural: ${quote(plural)}`].filter(
    Boolean,
  );
  return `addLanguage('${code}', {\n${details.map((line) => `  ${line},\n`).join('')}  texts: {\n${body.join('\n')}\n  },\n});\n`;
};

// O que há para acertar numa língua: cada título com as linhas dele
const complaintsOf = ({ texts, tag, plural }) => {
  const known = keys.filter(({ text }) => texts[text]),
    names = new Set(keys.map(({ text }) => text));
  const all = known.flatMap(({ text, kind }) =>
    formsOf(texts[text]).map((form) => ({ text, kind, form, most: TIGHT[text] ?? LIMITS[kind] })),
  );
  const drawn = all.filter(({ text }) => isDrawn(text));
  const rules = new Intl.PluralRules(plural ?? tag ?? code),
    kinds = [...new Set(Array.from({ length: 200 }, (_, n) => rules.select(n)))];
  const { run, context } = boot(SCREENS.desktop);
  context.__letters = [...new Set(drawn.flatMap(({ form }) => [...wordsOf(form)]))].filter((letter) => letter.trim());
  run(`if (LANGUAGES['${code}']) speak('${code}')`);
  const missing = new Set(run('__letters.filter((letter) => !glyphOf(letter))'));
  return {
    faltam: keys.filter(({ text }) => !texts[text]).map(({ text }) => text),
    'sobram (o jogo não tem este texto)': Object.keys(texts).filter((text) => !names.has(text)),
    'com lacunas diferentes das do português': all
      .filter(({ text, form }) => gapsOf(text) !== gapsOf(form))
      .map(({ text, form }) => `${text} → ${form}`),
    'sem todas as formas de plural': known
      .filter(({ text }) => typeof texts[text] !== 'string' && kinds.some((kind) => !texts[text][kind]))
      .map(({ text }) => `${text}: precisa de ${kinds.join(', ')}`),
    'com letra minúscula num texto desenhado': drawn.filter(({ form }) => !isDrawn(form)).map(({ form }) => form),
    'com letra sem desenho': drawn
      .filter(({ form }) => [...wordsOf(form)].some((letter) => missing.has(letter)))
      .map(({ form }) => form),
    'mais compridos que o de costume; encurte, ou olhe na tela': all
      .filter(({ form, most }) => most && lengthOf(form) > most)
      .map(({ text, form, most }) => `${Math.ceil(lengthOf(form))} > ${most}: ${text} → ${form}`),
  };
};

const COMMANDS = {
  grava: () => {
    const language = read(code),
      complaints = complaintsOf(language);
    writeFileSync(`${root}src/04c-${code}.js`, codeOf(language));
    console.log(`src/04c-${code}.js: ${keys.length - complaints.faltam.length} de ${keys.length} textos`);
    for (const [title, lines] of Object.entries(complaints))
      if (lines.length) console.log(`${lines.length} ${title}:\n${lines.map((line) => `  ${line}`).join('\n')}`);
  },
  mostra: () => {
    const { texts } = read(code),
      { texts: english } = read('en');
    for (const { text, kind } of keys)
      console.log(
        `[${kind}] ${text}\n    en: ${show(english[text] ?? '—')}\n    ${code}: ${show(texts[text] ?? 'FALTA')}`,
      );
  },
  falta: () => {
    const { texts } = read(code),
      missing = keys.filter(({ text }) => !texts[text]);
    for (const { text, kind, where } of missing) console.log(`${JSON.stringify(text)}   ‹${kind}, ${where[0]}›`);
    console.log(`${missing.length} de ${keys.length} textos sem tradução em ${code}`);
  },
  abre: () => {
    const { name, tag, plural, texts } = JSON.parse(
      boot(SCREENS.desktop).run(`JSON.stringify(LANGUAGES['${code}'] ?? { name: '', texts: {} })`),
    );
    writeFileSync(
      jsonOf(code),
      `${JSON.stringify({ name, ...(tag && { tag }), ...(plural !== code && plural !== tag && { plural }), texts }, null, 1)}\n`,
    );
    console.log(`linguas/${code}.json: ${Object.keys(texts).length} textos`);
  },
};
if (COMMANDS[what] && code) COMMANDS[what]();
else console.log(`uso: node tools/lingua.mjs ${Object.keys(COMMANDS).join('|')} <código da língua>`);
