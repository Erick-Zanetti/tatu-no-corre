// O que o jogo usa do navegador, e desde que versão existe. É uma leitura do código, não um teste: serve para achar o que um navegador mais antigo não teria. Uso: node tools/navegadores.mjs [arquivo.html]
import { readFileSync } from 'node:fs';

const file = process.argv[2] ?? 'index.html',
  text = readFileSync(file, 'utf8');
// nome, como aparece no código, Safari/iOS, Chrome, Firefox (primeira versão com suporte)
const FEATURES = [
  ['encadeamento opcional ?.', /\w\?\.[\w([]/g, 13.1, 80, 74],
  ['?? (nulo)', /\?\?[^=]/g, 13.1, 80, 72],
  ['??= ||= &&=', /(\?\?|\|\||&&)=/g, 14, 85, 79],
  ['campos de classe', /^\s+#?\w+ = .*;$/gm, 14.1, 72, 69],
  ['campos privados #', /this\.#\w+/g, 14.1, 74, 90],
  ['Array.at', /\.at\(-?\d/g, 15.4, 92, 90],
  ['Object.hasOwn', /Object\.hasOwn/g, 15.4, 93, 92],
  ['findLast', /\.findLast(Index)?\(/g, 15.4, 97, 104],
  ['toSorted/toReversed/with', /\.(toSorted|toReversed|toSpliced|with)\(/g, 16, 110, 115],
  ['Object.groupBy', /Object\.groupBy/g, 17.4, 117, 119],
  ['structuredClone', /structuredClone/g, 15.4, 98, 94],
  ['replaceAll', /\.replaceAll\(/g, 13.1, 85, 77],
  ['Object.fromEntries', /Object\.fromEntries/g, 12.1, 73, 63],
  ['flatMap/flat', /\.flat(Map)?\(/g, 12, 69, 62],
  ['lookbehind em regex', /\(\?<[=!]/g, 16.4, 62, 78],
  ['OffscreenCanvas', /OffscreenCanvas/g, 16.4, 69, 105],
  ['Pointer Events', /pointer(down|up|move|cancel)/g, 13, 55, 59],
  ['setPointerCapture', /setPointerCapture/g, 13, 55, 59],
  ['AudioContext', /AudioContext/g, 14.1, 35, 25],
  ['webkitAudioContext', /webkitAudioContext/g, 6, 10, 0],
  ['createPeriodicWave', /createPeriodicWave/g, 8, 30, 25],
  ['StereoPanner', /createStereoPanner/g, 14.1, 41, 37],
  ['cancelAndHoldAtTime', /cancelAndHoldAtTime/g, 14.1, 57, 999],
  ['ConvolverNode', /createConvolver/g, 6, 10, 25],
  ['getGamepads', /getGamepads/g, 10.1, 35, 29],
  ['vibrationActuator', /vibrationActuator/g, 16.4, 68, 999],
  ['navigator.vibrate', /navigator\.vibrate|\.vibrate\(/g, 999, 32, 16],
  ['color-mix()', /color-mix\(/g, 16.2, 111, 113],
  [':has()', /:has\(/g, 15.4, 105, 121],
  ['inset:', /\binset:/g, 14.1, 87, 66],
  ['dvh/svh', /\d(dvh|svh|lvh)/g, 15.4, 108, 101],
  ['aspect-ratio', /aspect-ratio:/g, 15, 88, 89],
  ['image-rendering: pixelated', /image-rendering:\s*pixelated/g, 10, 41, 93],
  ['env(safe-area', /env\(safe-area/g, 11.1, 69, 65],
  ['gap em flex', /\bgap:/g, 14.1, 84, 63],
  ['matchMedia change', /matchMedia/g, 14, 10, 6],
  ['requestFullscreen', /requestFullscreen/g, 16.4, 71, 64],
  ['@layer', /@layer/g, 15.4, 99, 97],
  ['CSS nesting', /^\s+&/gm, 16.5, 112, 117],
  ['desynchronized', /desynchronized/g, 999, 75, 999],
  ['visualViewport', /visualViewport/g, 13, 61, 91],
];
const rows = FEATURES.map(([name, test, ...since]) => ({ name, count: [...text.matchAll(test)].length, since })).filter(
  ({ count }) => count,
);
const show = (v) => (v === 999 ? 'não tem' : v === 0 ? '-' : String(v));
console.log(
  'recurso'.padEnd(30) + 'usos'.padStart(6) + 'Safari'.padStart(10) + 'Chrome'.padStart(10) + 'Firefox'.padStart(10),
);
for (const { name, count, since } of rows.sort((a, b) => b.since[0] - a.since[0]))
  console.log(name.padEnd(30) + String(count).padStart(6) + since.map((v) => show(v).padStart(10)).join(''));
const need = [0, 1, 2].map((i) => Math.max(...rows.map(({ since }) => since[i]).filter((v) => v < 999)));
console.log(
  `\nprecisa de: Safari ${need[0]}, Chrome ${need[1]}, Firefox ${need[2]} (sem contar o que está marcado "não tem", que precisa de plano B no código)`,
);
