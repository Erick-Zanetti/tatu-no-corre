// Folhas de conferência das poses do tatu, com todas as roupas. Usa as cores do jogo, sem navegador.
//   node tools/poses.mjs                                    uma folha por pose: chapéus nas colunas, panos nas linhas, cascos em rodízio
//   node tools/poses.mjs --poses swim1,swim2 --chapeus straw,cap --panos red --cascos coral --zoom 6 --saida out/x.png    só o pedido, numa folha
//   node tools/poses.mjs --confere                          passa por todas as combinações e acusa peça solta, furinho, borrão de contorno, olho coberto e desenho cortado
import { mkdirSync, readFileSync } from 'node:fs';
import { open, sheet } from './cam.mjs';
const args = process.argv.slice(2),
  has = (name) => args.includes(`--${name}`),
  option = (name, value) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? value : args[at + 1];
  };
// Na conferência entra também um chapéu de medida, do tamanho que o guarda-roupa promete vestir: copa até a linha -11 e aba de 25 colunas
const CROWN = Array(11).fill(`${'.'.repeat(7)}${'m'.repeat(12)}${'.'.repeat(6)}`),
  BRIM = Array(3).fill('m'.repeat(25)),
  FLOAT = Array(8).fill('m'.repeat(22));
const LARGEST = `medida: { name: 'MEDIDA', legend: { m: 'hatStraw' }, at: [-6, -11], ear: [4, 2], worn: ${JSON.stringify([...CROWN, ...BRIM])}, float: ${JSON.stringify(FLOAT)} },`;
const root = new URL('../src/', import.meta.url).pathname,
  readGame = () =>
    JSON.parse(readFileSync(`${root}order.json`, 'utf8'))
      .map((name) => readFileSync(`${root}${name}`, 'utf8'))
      .join('')
      .replace('const HATS = deepFreeze({', `$&${LARGEST}`);
const c = open('desktop', { level: 0, paint: false, ...(has('confere') && { source: readGame() }) }),
  { run } = c,
  list = (name, all) => (option(name, '') ? option(name).split(',') : all);
const every = run(
  "({ poses: Object.keys(dressedHero({ hat: 'none', neck: 'red' })), hats: Object.keys(HATS), necks: Object.keys(NECKS), shells: Object.keys(SHELL_COLORS) })",
);
const NEW = [
  'climb1',
  'climb2',
  'swim1',
  'swim2',
  'dive1',
  'dive2',
  'glide1',
  'glide2',
  'dig1',
  'dig2',
  'skid',
  'mire1',
  'mire2',
  'joy1',
  'joy2',
];
const BACKS = { ceu: '#7fc4d8', terra: '#a04a38', noite: '#13305c', claro: '#e9cc6c', cinza: '#8a8694' };

// Uma vinheta: o desenho no fundo pedido, com a parede, a água ou o chão que fazem parte da pose
run(`globalThis.__vignette = (pose, hat, neck, shell, { back, phase = 0, facing = 1, bare = false }) => {
  const sprite = dressedHero({ hat, neck })[pose], drawn = facing < 0 ? sprite.mirrored() : sprite, width = 52, height = 62, data = new Uint8ClampedArray(width * height * 4), rgba = new Uint32Array(data.buffer);
  wearColors({ color: shell, neck }, levelAt(0).biome); updateColorTable(phase);
  const paint = packColor(hexToRgb(back)), ground = 57, left = 26 - sprite.width / 2, top = ground + SINK - sprite.height, cells = new Uint8Array(width * height), wet = new Uint8Array(width * height);
  const set = (x, y, color) => { if (x >= 0 && y >= 0 && x < width && y < height) cells[y * width + x] = color; };
  const wallAtRight = /^climb/.test(pose), at = 26;
  if (!bare) for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    if (wallAtRight && (facing > 0 ? x >= at + 8 : x < at - 8)) set(x, y, COLOR[(x * 7 + y * 3) % 11 ? 'soil' : 'soilDark']);
    if (!wallAtRight && !/^(swim|dive|glide|jump|fall)/.test(pose) && y >= ground) set(x, y, COLOR[y === ground ? 'grassLight' : y < ground + 3 ? 'grass' : 'soil']);
  }
  for (let y = 0; y < drawn.height; y++) for (let x = 0; x < drawn.width; x++) { const color = drawn.pixels[y * drawn.width + x]; if (color) set(left + x, top + y, color); }
  if (!bare && /^swim/.test(pose)) for (let y = ground - CONFIG.swim.draught; y < height; y++) for (let x = 0; x < width; x++) wet[y * width + x] = TINT.water;
  if (!bare && /^(dive|glide)/.test(pose)) wet.fill(TINT.water);
  if (!bare && /^mire/.test(pose)) for (let y = ground - 13; y < height; y++) for (let x = 0; x < width; x++) set(x, y, COLOR[y < ground - 11 ? 'soilLight' : (x * 5 + y * 3) % 13 ? 'soil' : 'soilLight']);
  for (let i = 0; i < cells.length; i++) { const color = cells[i]; if (color) rgba[i] = colorTable[(wet[i] << 8) | color]; else { colorTable[255 * 1] = paint; rgba[i] = wet[i] ? colorTable[(wet[i] << 8) | COLOR.poolMid] : paint; } }
  return { width, height, data };
};`);
const vignette = (pose, hat, neck, shell, extra = {}) => {
  const { width, height, data } = run(
    `__vignette(${JSON.stringify(pose)}, ${JSON.stringify(hat)}, ${JSON.stringify(neck)}, ${JSON.stringify(shell)}, ${JSON.stringify({ back: BACKS[option('fundo', 'ceu')], phase: Number(option('hora', 0)), bare: has('nu'), ...extra })})`,
  );
  return { width, height, data: Buffer.from(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)) };
};

const poses = list('poses', has('todas') ? every.poses : NEW),
  hats = list('chapeus', every.hats),
  necks = list('panos', every.necks),
  shells = list('cascos', ['caramelo', 'arara', 'lua']),
  zoom = Number(option('zoom', 3));
if (option('saida', '')) {
  const shots = [];
  for (const shell of shells)
    for (const neck of necks)
      for (const hat of hats)
        for (const pose of poses) shots.push(vignette(pose, hat, neck, shell, { facing: Number(option('olha', 1)) }));
  sheet(option('saida'), shots, {
    columns: Number(option('colunas', poses.length * (hats.length > 1 && poses.length > 1 ? 1 : hats.length))),
    zoom,
    gap: 2,
  });
} else if (!has('confere')) {
  mkdirSync(new URL('../out/poses', import.meta.url).pathname, { recursive: true });
  for (const pose of poses)
    sheet(
      `out/poses/${pose}.png`,
      necks.flatMap((neck, j) => hats.map((hat, i) => vignette(pose, hat, neck, shells[(i + j) % shells.length]))),
      { columns: hats.length, zoom, gap: 2 },
    );
}

// --- Conferência -------------------------------------------------------------------------------------------
// Pedaços ligados de uma máscara, pelos lados e, se "corners", também pelas pontas: cada um é uma lista de [x, y]
const pieces = (width, height, isIn, corners) => {
  const seen = new Set(),
    steps = [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
      ...(corners
        ? [
            [1, 1],
            [1, -1],
            [-1, 1],
            [-1, -1],
          ]
        : []),
    ],
    found = [];
  for (let start = 0; start < width * height; start++) {
    if (seen.has(start) || !isIn(start % width, Math.floor(start / width))) continue;
    const queue = [[start % width, Math.floor(start / width)]];
    seen.add(start);
    for (const [x, y] of queue)
      for (const [dx, dy] of steps) {
        const [nx, ny] = [x + dx, y + dy],
          at = ny * width + nx;
        if (nx < 0 || ny < 0 || nx >= width || ny >= height || seen.has(at) || !isIn(nx, ny)) continue;
        seen.add(at);
        queue.push([nx, ny]);
      }
    found.push(queue);
  }
  return found;
};
const FLOATING = /^(dive|glide|dig|tuck|roll)/,
  picture = (pose, hat, neck) =>
    run(
      `(() => { const { width, height, pixels } = dressedHero({ hat: '${hat}', neck: '${neck}' })['${pose}']; return { width, height, pixels }; })()`,
    );
const LOOSE = new Set(run("['soilLight', 'soil', 'soilDark'].map((name) => COLOR[name])")),
  WHITE = run('COLOR.white'),
  INK = run('COLOR.ink');
const faultsOf = (pose, hat, neck) => {
  const { width, height, pixels } = picture(pose, hat, neck),
    bare = picture(pose, 'none', neck).pixels,
    colorAt = (x, y) => pixels[y * width + x],
    faults = [];
  const bodies = pieces(width, height, (x, y) => colorAt(x, y) && !LOOSE.has(colorAt(x, y)), true),
    expected = hat !== 'none' && FLOATING.test(pose) ? 2 : 1;
  if (bodies.length > expected)
    faults.push(
      `${bodies.length} pedaços soltos, o menor perto de ${bodies.sort((a, b) => a.length - b.length)[0][0]}`,
    );
  const holes = pieces(width, height, (x, y) => !colorAt(x, y), false).filter(
    (hole) => hole.length <= 2 && hole.every(([x, y]) => x > 0 && y > 0 && x < width - 1 && y < height - 1),
  );
  if (holes.length) faults.push(`furinho em ${holes.map(([[x, y]]) => `${x},${y}`).join(' e ')}`);
  // Contornos empilhados viram borrão: nenhuma pose tem um quadrado de 3x3 só de tinta
  const blot = pixels.findIndex(
    (_, i) =>
      i % width < width - 2 && [0, 1, 2].every((dy) => [0, 1, 2].every((dx) => pixels[i + dy * width + dx] === INK)),
  );
  if (blot >= 0) faults.push(`borrão de contorno em ${blot % width},${Math.floor(blot / width)}`);
  if (bare.some((color, i) => color === WHITE && pixels[i] !== WHITE))
    faults.push('chapéu por cima do olho, dos dentes ou das unhas');
  for (let i = 0; i < width * height; i++) {
    const x = i % width,
      y = Math.floor(i / width);
    if (pixels[i] && !LOOSE.has(pixels[i]) && pixels[i] !== INK && (x === 0 || x === width - 1 || y === 0)) {
      faults.push(`desenho cortado na beira, em ${x},${y}`);
      break;
    }
  }
  return faults;
};
if (has('confere')) {
  const found = new Map();
  let count = 0;
  for (const pose of poses)
    for (const hat of hats)
      for (const neck of necks) {
        count++;
        for (const fault of faultsOf(pose, hat, neck)) {
          const key = `${pose}: ${fault}`;
          found.set(key, [...(found.get(key) ?? []), `${hat}+${neck}`]);
        }
      }
  for (const [fault, outfits] of found)
    console.log(`  ${fault}  (${outfits.length}: ${outfits.slice(0, 4).join(', ')}${outfits.length > 4 ? '...' : ''})`);
  console.log(
    `${count} combinações de pose, chapéu e pano: ${found.size ? `${found.size} defeitos` : 'nenhum defeito'}`,
  );
  process.exitCode = found.size ? 1 : 0;
}
