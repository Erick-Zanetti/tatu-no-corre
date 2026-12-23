// Tira de uma fonte de pixel livre só as letras chinesas, japonesas e coreanas que o jogo usa e escreve src/04d-letras-asia.js.
//   node tools/letras-asia.mjs <pasta com os .bdf da Fusion Pixel 12px proportional> [--confere]
// Rode de novo sempre que um texto dessas línguas mudar. "--confere" só diz se falta alguma letra, e não precisa da fonte.
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  [folder] = process.argv.slice(2).filter((word) => !word.startsWith('--')),
  onlyCheck = process.argv.includes('--confere');
if (!folder && !onlyCheck) {
  console.log('uso: node tools/letras-asia.mjs <pasta com os .bdf>  ou  node tools/letras-asia.mjs --confere');
  process.exit(1);
}
const FILES = { ja: 'ja', ko: 'ko', 'zh-Hans': 'zh_hans', 'zh-Hant': 'zh_hant' },
  BITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_',
  SIZE = 12,
  BASE = 10;

const { run } = boot(SCREENS.desktop);
const known = new Set(run('Object.keys(GLYPHS)')),
  wanted = Object.fromEntries(
    Object.keys(FILES).map((code) => {
      const { name, texts } = run(`JSON.parse(JSON.stringify(LANGUAGES['${code}'] ?? { name: '', texts: {} }))`),
        forms = Object.values(texts).flatMap((text) => (typeof text === 'string' ? [text] : Object.values(text)));
      return [
        code,
        [...new Set([...`${name}${forms.join('')}`.toUpperCase()])]
          .filter((letter) => !known.has(letter) && letter.trim())
          .sort()
          .join(''),
      ];
    }),
  );

if (onlyCheck) {
  const missing = Object.entries(wanted)
    .map(([code, letters]) => [
      code,
      [...letters].filter((letter) => !run(`Boolean(LANGUAGES['${code}']?.letters?.list.includes('${letter}'))`)),
    ])
    .filter(([, letters]) => letters.length);
  missing.forEach(([code, letters]) => console.log(`${code}: faltam ${letters.length} letras: ${letters.join('')}`));
  if (!missing.length) console.log('nenhuma letra falta');
  process.exit(missing.length ? 1 : 0);
}

// Cada letra do BDF: a caixa dela e as linhas em hexadecimal, de cima para baixo. Aqui viram 12 linhas de 12 pontos
const readFont = (path, letters) => {
  const need = new Map([...letters].map((letter) => [letter.codePointAt(0), letter])),
    found = new Map();
  for (const block of readFileSync(path, 'utf8').split('STARTCHAR ').slice(1)) {
    const code = Number(/^ENCODING (-?\d+)/m.exec(block)[1]);
    if (!need.has(code)) continue;
    const step = Number(/^DWIDTH (\d+)/m.exec(block)[1]),
      [, width, height, left, bottom] = /^BBX (\d+) (\d+) (-?\d+) (-?\d+)/m.exec(block).map(Number),
      rows = block.split('BITMAP\n')[1].split('\n').slice(0, height),
      grid = Array.from({ length: SIZE }, () => Array(SIZE).fill(0));
    rows.forEach((hex, i) => {
      const bits = [...hex].map((digit) => parseInt(digit, 16).toString(2).padStart(4, '0')).join(''),
        y = BASE - (bottom + height - 1 - i);
      [...bits].slice(0, width).forEach((bit, x) => {
        if (bit === '1' && grid[y]?.[x + left] !== undefined) grid[y][x + left] = 1;
        else if (bit === '1') console.warn(`${need.get(code)}: ponto fora da caixa em ${x + left},${y}`);
      });
    });
    found.set(need.get(code), {
      step: Math.min(step, SIZE),
      dots: grid
        .map((row) => [row.slice(0, 6), row.slice(6)].map((half) => BITS[parseInt(half.join(''), 2)]).join(''))
        .join(''),
    });
  }
  return found;
};
const chunk = (text, size) => text.match(new RegExp(`.{1,${size}}`, 'gsu')) ?? [''],
  quote = (text, indent) =>
    chunk(text, 118)
      .map((part) => `'${part}'`)
      .join(`\n${indent}+ `);
const packs = Object.entries(FILES)
  .filter(([code]) => wanted[code])
  .map(([code, file]) => {
    const letters = wanted[code],
      font = readFont(`${folder}/fusion-pixel-12px-proportional-${file}.bdf`, letters),
      missing = [...letters].filter((letter) => !font.has(letter));
    if (missing.length) console.warn(`${code}: a fonte não tem ${missing.join(' ')}`);
    const list = [...letters].filter((letter) => font.has(letter));
    console.log(`${code}: ${list.length} letras, ${Math.round((list.length * 24) / 1024)} KB`);
    return `addLetters('${code}', {\n  list: ${quote(list.join(''), '    ')},\n  steps: ${quote(list.map((letter) => font.get(letter).step.toString(36)).join(''), '    ')},\n  dots: ${quote(list.map((letter) => font.get(letter).dots).join(''), '    ')},\n});`;
  });
// A licença pede que o aviso de cada autor e o texto dela acompanhem as letras. A Fusion Pixel é feita de outras três fontes, cada uma com o seu
// aviso. Eles vão no cabeçalho do arquivo, e portanto dentro do jogo, e em LICENCAS.txt, para acompanhar o jogo quando ele virar programa
const read = (name) => readFileSync(`${folder}/${name}`, 'utf8').replaceAll('\r', '').trim(),
  RULER = /^-{20,}$/m;
const noticeOf = (name) =>
  read(name)
    .split(RULER)[0]
    .replace(/This license is copied below[\s\S]*$/, '')
    .replace(/^This font software is licensed[^\n]*$/gim, '')
    .replace(/\n{2,}/g, '\n')
    .trim();
const PARTS = {
  'Ark Pixel Font': 'LICENSES/ark-pixel/OFL.txt',
  'Cubic 11': 'LICENSES/cubic-11/OFL.txt',
  Galmuri: 'LICENSES/galmuri/LICENSE.txt',
};
const parts = Object.entries(PARTS)
  .map(([name, file]) => `${noticeOf(file).includes(name) ? '' : `${name}\n`}${noticeOf(file)}`)
  .join('\n\n');
const license = `${read('OFL.txt').split(RULER)[0].trim()}\n\nIt is built from three other fonts, under the same license:\n\n${parts}\n\n${read('OFL.txt').slice(read('OFL.txt').search(RULER))}`;
writeFileSync(
  `${root}src/04d-letras-asia.js`,
  `/* =====================================================================================================
   4. FONTE, LETREIRO E ÍCONES: letras do chinês, do japonês e do coreano
   As únicas letras deste jogo que não foram desenhadas para ele: vêm da Fusion Pixel Font (12 px), livre para uso comercial.
   Arquivo escrito por tools/letras-asia.mjs, que tira dela só as que aparecem nos textos. A licença que as acompanha:

${license.replaceAll('*/', '* /')}
   ===================================================================================================== */

${packs.join('\n\n')}
`,
);
writeFileSync(
  `${root}LICENCAS.txt`,
  `Tatu no Corre: o que veio de fora

As letras japonesas, coreanas e chinesas do jogo são da Fusion Pixel Font e continuam sob a licença dela, copiada abaixo.
Xbox, PlayStation e Nintendo são marcas dos seus donos; o jogo só mostra o símbolo do botão do controle em uso.

The Japanese, Korean and Chinese letters in this game come from Fusion Pixel Font and remain under its license, copied below.
Xbox, PlayStation and Nintendo are trademarks of their respective owners.

${'='.repeat(100)}

${license}
`,
);
