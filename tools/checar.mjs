// Confere a ficha e o bioma de uma fase: textos, cores, nomes, chão da largada e do abrigo, itens enterrados, tempo de pintura e de quadro.
//   node tools/checar.mjs <fase>
import { readFileSync } from 'node:fs';
import { open } from './cam.mjs';
const cpu = () => {
  const { user, system } = process.threadCpuUsage();
  return (user + system) / 1000;
}; // milissegundos de processador: com a máquina cheia, o relógio de parede contaria também a espera
const which = process.argv[2] ?? 'campo',
  root = new URL('../', import.meta.url).pathname,
  c = open('desktop', { level: 0, paint: false }),
  { run } = c;
const index = run(`STAGES.findIndex(({ id }) => id === '${which}')`);
if (index < 0) throw new Error(`Fase "${which}" não existe`);
let errors = 0;
const error = (text) => {
    errors++;
    console.log(`ERRO   ${text}`);
  },
  warn = (text) => console.log(`aviso  ${text}`);
// arquivos da fase: um nome só no topo de cada um, sem nada solto que possa colidir com os outros
const order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8'));
for (const file of order.filter((name) => /^0(7b|8c)-/.test(name) && name.includes(`-${which}.`))) {
  const text = readFileSync(`${root}src/${file}`, 'utf8'),
    names = [...text.matchAll(/^(?:const|let|function|class)\s+(\w+)/gm)].map((m) => m[1]),
    lines = text.split('\n').length;
  if (which !== 'campo' && names.length > 1)
    error(
      `${file}: ${names.length} nomes soltos no topo (${names.slice(0, 8).join(', ')}…): deixe só um, o resto dentro da função que o cria`,
    );
  if (lines > 800) warn(`${file}: ${lines} linhas, passa de 800`);
  if (/\/\/.*\b(TODO|FIXME|XXX)\b/.test(text)) warn(`${file}: ficou TODO/FIXME`);
  console.log(`       ${file}: ${lines} linhas, ${Math.round(text.length / 1024)} KB`);
}
const report = run(`(() => {
  const level = levelAt(${index}), { biome } = level, errors = [], warns = [], isColor = (name) => name in COLOR;
  const canWrite = (text) => [...text].filter((letter) => letter !== ' ' && !(letter in GLYPHS));
  const texts = [['name', level.name, 22], ['line', level.line ?? '', 32], ...level.eggs.flatMap((egg, i) => [['nome do ovo ' + (i + 1), egg.name, 24], ['pista do ovo ' + (i + 1), egg.hint, 42]]), ...level.items.flat().filter(({ kind }) => kind === 'sign').map((s) => ['placa em x=' + s.x, s.text, 54])];
  for (const [what, text, most] of texts) { if (!text) errors.push(what + ' está vazio'); else { if (canWrite(text).length) errors.push(what + ': a fonte não tem ' + canWrite(text).join(' ')); if (text.length > most) warns.push(what + ' tem ' + text.length + ' letras (melhor até ' + most + '): ' + text); } }
  for (const [name, tone] of Object.entries(biome.tones ?? {})) { if (!isColor(name)) errors.push('tones: não existe a cor ' + name); if (![tone].flat().every((hex) => /^#[0-9a-f]{6}$/i.test(hex)) || (Array.isArray(tone) && tone.length !== 4)) errors.push('tones.' + name + ': use um #rrggbb ou uma lista de 4'); if (/^ui/.test(name)) errors.push('tones.' + name + ': as cores da interface não mudam'); if (/^(shell|skin|scarf|hat)/.test(name)) errors.push('tones.' + name + ': é cor da roupa do tatu'); }
  for (const layer of biome.layers) if (layer.width % 4 || layer.height > 340) warns.push('camada ' + layer.name + ': largura múltipla de 4 e altura até 340 (' + layer.width + 'x' + layer.height + ')');
  if (level.eggs.length !== 3 && ${index} < LEVELS.length) errors.push('são 3 ovos, há ' + level.eggs.length);
  level.eggs.forEach(({ look = {}, hatch }, i) => { if (!hatch) warns.push('ovo ' + (i + 1) + ' sem "hatch"'); [...(look.shell ?? []), look.mark].filter(Boolean).forEach((name) => { if (!isColor(name)) errors.push('ovo ' + (i + 1) + ': não existe a cor ' + name); }); if (look.pattern && !EGG_PATTERNS[look.pattern]) errors.push('ovo ' + (i + 1) + ': não existe o desenho de casca ' + look.pattern); });
  const world = createWorld(level, view, abilitiesFrom({}), MODES[1]), { ground, map } = world;
  if (level.exit) {
    const { x, y } = level.exit; for (const at of [x - 30, x + 10, x + 44, x + 80]) if (Math.abs(floorAt(ground, at, y + 20) - y) > 5) errors.push('abrigo: o chão em x=' + at + ' está em ' + Math.round(floorAt(ground, at, y + 20)) + ', e exit.y diz ' + y);
    if (map.length - x < 480) warns.push('deixe pelo menos 480 px de mapa depois do abrigo (há ' + (map.length - x) + ')');
    if (level.start.x < 260 ) warns.push('largada muito perto da borda esquerda');
    if (level.fire && level.start.x - level.fire.from < 700) warns.push('na largada o fogo está a ' + (level.start.x - level.fire.from) + ' px: menos de 700 assusta quem ainda está olhando a tela');
  }
  const solidAt = (x, y) => { const column = clamp(Math.floor(x), 0, map.length - 1); for (let i = map.start[column]; i < map.start[column + 1]; i++) if (map.bases[i] < y - 2 && map.tops[i] > y + 6) return true; return false; };
  for (const item of world.items) {
    const middle = item.x + item.width / 2;
    if (item.height <= map.bottom + 1) errors.push(item.kind + ' ' + (item.treat ?? item.sprite ?? '') + ' em x=' + Math.round(middle) + ' caiu para fora do mapa');
    if (middle < 0 || middle > map.length) errors.push(item.kind + ' em x=' + Math.round(middle) + ' está fora do mapa');
    if ((item.kind === 'treat' || item.kind === 'secret') && solidAt(middle, item.height + (item.tall ?? 10) / 2)) errors.push((item.treat ?? 'ovo secreto') + ' em x=' + Math.round(middle) + ' y=' + Math.round(item.height) + ' está dentro da terra');
    if (item.kind === 'obstacle') { const left = floorAt(ground, item.x + 2, item.height + 40, false), right = floorAt(ground, item.x + item.width - 2, item.height + 40, false); if (Math.abs(left - right) > item.width * 0.6) warns.push('obstáculo ' + item.sprite + ' em x=' + Math.round(middle) + ' está numa ladeira forte'); }
  }
  const kinds = {}; world.items.forEach((item) => { const name = item.treat ?? item.kind; kinds[name] = (kinds[name] ?? 0) + 1; });
  return { errors, warns, kinds, length: map.length, high: Math.round(map.top - 60), low: Math.round(map.bottom + 160), names: COLOR_NAMES.length };
})()`);
report.errors.forEach(error);
report.warns.forEach(warn);
console.log(
  `       mapa de ${report.length} px, alturas de ${report.low} a ${report.high}; itens: ${Object.entries(report.kinds)
    .map(([k, n]) => `${n} ${k}`)
    .join(', ')}`,
);
// pintura das camadas (uma por quadro no jogo) e custo do quadro
const pictures = run(`picturesOf(levelAt(${index}).biome).map(([name]) => name).length`);
let slowest = 0,
  total = 0;
for (let i = 0; i < pictures; i++) {
  const t = cpu();
  run(`paintNextPicture(levelAt(${index}).biome)`);
  const ms = cpu() - t;
  slowest = Math.max(slowest, ms);
  total += ms;
}
console.log(
  `       pintura do cenário: ${pictures} imagens, ${Math.round(total)} ms no total, a mais lenta ${Math.round(slowest)} ms`,
);
if (slowest > 350) warn('uma camada demora demais para pintar (limite: 350 ms)');
run(`game = startRun(game, view, ${index}); syncScenery();`);
const end = run(`levelAt(${index}).exit?.x ?? levelAt(${index}).ground.at(-1)[0] - 200`),
  begin = run(`levelAt(${index}).start.x`),
  costs = [];
run(
  'globalThis.__draw = () => drawFrame({ display, view, scenery, game, clock: __clock, screen: currentScreen({ view, game, clock: __clock, muted: false, held: {} }) })',
);
const draw = run('__draw');
for (let i = 0; i <= 8; i++) {
  const x = Math.round(begin + ((end - begin) * i) / 8);
  c.put(x).pass(0.1);
  for (let k = 0; k < (i ? 32 : 90); k++) draw();
  const times = Array.from({ length: 16 }, () => {
    const t = cpu();
    draw();
    return cpu() - t;
  }).sort((a, b) => a - b);
  costs.push([x, times[5]]);
}
const worst = costs.reduce((a, b) => (b[1] > a[1] ? b : a));
console.log(
  `       quadro: média ${(costs.reduce((s, [, ms]) => s + ms, 0) / costs.length).toFixed(1)} ms, pior ${worst[1].toFixed(1)} ms em x=${worst[0]} (o Campo Aberto fica por volta de 5)`,
);
if (worst[1] > 12) warn('quadro pesado: procure o que desenha pixel a pixel na tela toda');
console.log(errors ? `${errors} erro(s)` : 'ficha certa');
process.exitCode = errors ? 1 : 0;
