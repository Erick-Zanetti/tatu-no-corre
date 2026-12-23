// Desenha o mapa inteiro de uma fase, em faixas, com régua e legenda, para conferir o traçado de uma vez.
//   node tools/mapa.mjs <id ou número> [saída.png] [de] [até]        (ex.: node tools/mapa.mjs serra out/serra.png 2000 5000)
// Com as rotas do robô já salvas, desenha cada uma em pontinhos: branco a da saída; rosa, amarelo e azul as dos ovos 1, 2 e 3; verde as de "caminho".
// Trechos de até 1400 px saem em tamanho real, para ver os detalhes.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { open } from './cam.mjs';
import { createImage, encodePng } from './png.mjs';
const [which = '0', out = `out/mapa-${which}.png`, from = '0', to = ''] = process.argv.slice(2);
const c = open([1280, 720, 1], { level: 0, paint: false }),
  index = c.run(
    `Math.max(STAGES.findIndex(({ id }) => id === '${which}'), /^\\d+$/.test('${which}') ? ${Number(which) || 0} : ('${which}' === 'refugio' ? LEVELS.length : -1))`,
  );
if (index < 0) throw new Error(`Fase "${which}" não existe`);
const data =
  c.run(`(() => { game = startRun(game, view, ${index}); syncScenery(); while (paintNextPicture(game.world.level.biome)); wearColors(EMPTY_PROFILE.wearing, game.world.level.biome); updateColorTable(colorPhase(game.sky.phase));
  const { world } = game, { map, level } = world, left = ${Number(from)}, right = Math.min(map.length, ${to || 'map.length'}), high = Math.ceil(map.top + 40), low = Math.floor(map.bottom + 90);
  const wide = Object.freeze({ ...view, width: right - left, height: high - low, groundY: high }), frame = new Raster(wide.width, wide.height); frame.shade = new Uint8Array(wide.width * wide.height);
  const stage = { ...createStage(wide, { ...game, world: { ...world, camera: { left, y: 0 } } }), dark: 0 }; stage.lens = { left, base: high, column: (x) => Math.floor(x) - left, row: (h) => high - Math.round(h) };
  frame.pixels.fill(COLOR.sky3); const full = { ...stage, dark: Math.min(1, level.dark ?? 2) }; drawItems(frame, stage, 'far');
  for (let line = Math.floor(-high / TILE); line * TILE < -low; line++) for (let column = Math.floor(left / TILE); column * TILE < right; column++) { const x = column * TILE, y = line * TILE, tile = paintGround(full, x, y, TILE, TILE); paintTrims(full, tile, x, y); copyTile(frame, tile, x - left, y + high); }
  const every = { ...world, items: world.items.map((item) => ({ ...item, awake: item.kind === 'animal' ? item.awake : item.awake })) };
  const scene = { ...stage, world: every }; drawItems(frame, scene, 'set'); drawLedges(frame, stage); drawVines(frame, stage); drawExit(frame, stage); drawItems(frame, scene, 'main'); drawHero(frame, game, stage); drawPools(frame, stage); drawItems(frame, scene, 'front'); drawPlugs(frame, stage);
  const rgba = new Uint32Array(frame.pixels.length); for (let i = 0; i < rgba.length; i++) rgba[i] = colorTable[(frame.shade[i] << 8) | frame.pixels[i]];
  const marks = [...level.eggs.map((egg, i) => { const item = world.items.find((it) => it.kind === 'secret' && it.secret === i); return { x: item.x + 10, y: item.height + 10, label: 'OVO ' + (i + 1), color: 0xffff00ff }; }), ...map.plugs.map((p) => ({ x: p.x, y: p.tops[0], width: p.width, tall: p.tops[0] - p.bases[0], label: p.opens + ' ' + p.id, color: 0xff00ffff })), ...world.items.filter((it) => ['sensor', 'gust'].includes(it.kind)).map((it) => ({ x: it.x, y: Math.min(high, it.height + it.tall), width: it.width, tall: Math.min(it.tall, high - low), label: it.kind + ' ' + (it.id ?? ''), color: 0xff00a5ff })), { x: level.start.x, y: 200, label: 'LARGADA', color: 0xffffffff }, ...(level.exit ? [{ x: level.exit.x, y: level.exit.y + 80, label: 'ABRIGO', color: 0xffffffff }] : [])];
  const text = marks.map((m) => { const name = m.label.toUpperCase().replaceAll('_', '-'), t = new Raster(textWidth(name) + 4, 14); drawText(t, name, 2, 5); return { ...m, w: t.width, h: t.height, dots: [...t.pixels].map((p) => (p === COLOR.uiLight ? 2 : p ? 1 : 0)) }; });
  const digits = Object.fromEntries('0123456789-'.split('').map((d) => { const t = new Raster(9, 13); drawText(t, d, 0, 4, { outline: 0 }); return [d, [...t.pixels].map((p) => (p ? 1 : 0))]; }));
  return { rgba, width: wide.width, height: wide.height, left, high, text, digits };
})()`);
const { rgba, width, height, left, high, text, digits } = data,
  put = (x, y, color) => {
    if (x >= 0 && y >= 0 && x < width && y < height) rgba[y * width + x] = color;
  };
// rotas do robô
const root = new URL('../', import.meta.url).pathname,
  routes = ['out/rotas', 'tests/rotas'].map((folder) => `${root}${folder}`).find(existsSync),
  id = c.run(`levelAt(${index}).id`),
  colors = { saida: 0xffffffff, ovo1: 0xffc040ff, ovo2: 0xff20e0ff, ovo3: 0xffff9020 },
  trails = readdirSync(routes)
    .filter((name) => name.startsWith(`${id}-`) && !name.includes('dificil'))
    .map((name) => name.slice(id.length + 1, -5))
    .map((name) => [name, colors[name] ?? 0xff40ff80]);
if (trails.length) {
  c.run(`globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')}`);
  for (const [name, color] of trails) {
    const { route, mode } = JSON.parse(readFileSync(`${routes}/${id}-${name}.json`, 'utf8'));
    c.run(`ROBO.path(${index}, ${mode}, ${JSON.stringify(route)})`).forEach(([x, y]) => {
      for (let i = 0; i < 3; i++)
        for (let j = 0; j < 3; j++) put(Math.round(x - left) + i - 1, Math.round(high - y - 14) + j - 1, color);
    });
  }
}
for (const m of text) {
  const x = Math.round(m.x - left),
    y = Math.round(high - m.y);
  if (m.width)
    for (let i = 0; i < Math.max(m.width, m.tall); i++) {
      if (i < m.width) {
        put(x + i, y, m.color);
        put(x + i, y + Math.round(m.tall), m.color);
      }
      if (i < m.tall) {
        put(x, y + i, m.color);
        put(x + m.width, y + i, m.color);
      }
    }
  else
    for (let i = -14; i <= 14; i++) {
      put(x + i, y - 14, m.color);
      put(x + i, y + 14, m.color);
      put(x - 14, y + i, m.color);
      put(x + 14, y + i, m.color);
    }
}
const band = 2600,
  half = width > 1400 ? 2 : 1,
  bands = Math.ceil(width / band),
  w = Math.min(band, width) / half,
  h = Math.floor(height / half),
  png = createImage(Math.floor(w), bands * (h + 6)),
  target = new Uint32Array(png.data.buffer, png.data.byteOffset, png.data.length / 4).fill(0xff202020);
for (let b = 0; b < bands; b++)
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const sx = b * band + x * half,
        sy = y * half;
      if (sx < width && sy < height) target[(b * (h + 6) + y) * png.width + x] = rgba[sy * width + sx];
    }
// régua e nomes, já no tamanho final para dar para ler
const dot = (wx, wy, color, shiftX = 0, shiftY = 0) => {
  const b = Math.floor(wx / band),
    x = Math.floor((wx - b * band) / half) + shiftX,
    y = Math.floor(wy / half) + shiftY;
  if (b >= 0 && b < bands && x >= 0 && x < png.width && y >= 0 && y < h)
    target[(b * (h + 6) + y) * png.width + x] = color;
};
const number = (value, wx, wy, sx, sy) =>
  [...String(value)].forEach((d, i) =>
    digits[d].forEach((on, k) => {
      if (on) {
        dot(wx, wy, 0xff000000, sx + i * 8 + (k % 9) + 1, sy + Math.floor(k / 9) + 1);
        dot(wx, wy, 0xffffffff, sx + i * 8 + (k % 9), sy + Math.floor(k / 9));
      }
    }),
  );
for (let x = Math.ceil(left / 100) * 100; x < left + width; x += 100) {
  const big = x % 500 === 0;
  for (let y = 0; y < height; y += big ? 4 : 12) dot(x - left, y, big ? 0x90ffffff : 0x60ffffff);
  if (big) {
    number(x, x - left, 0, 3, 2);
    number(x, x - left, (h - 15) * half, 3, 0);
  }
}
for (let y = Math.ceil((high - height) / 100) * 100; y < high; y += 100)
  for (let x = 0; x < width; x += y ? 10 : 4) {
    dot(x, high - y, y ? 0x80ffffff : 0xffffffff);
    if (x % 1000 === 0) number(y, x, high - y, 3, -12);
  }
for (const m of text)
  m.dots.forEach((on, k) => {
    if (on) dot(m.x - left, high - m.y, on === 2 ? 0xffffffff : 0xff000000, k % m.w, -24 + Math.floor(k / m.w));
  });
writeFileSync(out, encodePng(png));
console.log(
  `${out}: x de ${left} a ${left + width}, altura de ${high - height} a ${high}, ${bands} faixas de ${band} px, escala 1/${half}`,
);
