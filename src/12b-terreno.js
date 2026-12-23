// --- Terreno: ladrilhos ------------------------------------------------------------------------------
// O mapa é pintado em ladrilhos quadrados, cada um uma vez só, quando está para entrar na tela. No desenho, as linhas contam
// para baixo a partir da altura 0 do mundo: a primeira linha de um chão na altura h é a linha -h.

const TILE = 128;
const RIM = 8; // quanto se olha em volta de cada ladrilho, para achar as bordas

// Máscara do terreno num retângulo com folga em volta: 0 céu aberto, 1 oco com parede de fundo, 2 em diante o material + 2.
// "crowns" guarda, em cada ponto sólido, a linha da superfície em cima dele, e "strata", a de onde se medem as camadas da terra
const maskOf = (map, left, top, width, height, plugs) => {
  const across = width + RIM * 2, down = height + RIM * 2, firstRow = top - RIM, { max, min, round } = Math;
  const mask = new Uint8Array(across * down), crowns = new Int16Array(across * down), strata = new Int16Array(across * down);
  const fill = (column, high, low, value, crown, layer = crown) => {
    const from = max(0, -round(high) - firstRow), to = min(down, -round(low) - firstRow), top = -round(crown), under = -round(layer);
    for (let row = from; row < to; row++) {
      const at = row * across + column;
      mask[at] = value; crowns[at] = top; strata[at] = under;
    }
  };
  for (let column = 0; column < across; column++) {
    const x = clamp(left - RIM + column, 0, map.length - 1);
    for (let i = map.backStart[x]; i < map.backStart[x + 1]; i++) fill(column, map.backTops[i], map.backBases[i], 1, 0);
    const surface = map.surface[x], layerOf = (crown) => (map.bedded || Math.abs(crown - surface) < 1 ? map.strata[x] : crown);
    for (let i = map.start[x]; i < map.start[x + 1]; i++) fill(column, map.tops[i], map.bases[i], map.kinds[i] + 2, map.crowns[i], layerOf(map.crowns[i]));
    for (const { x: from, width: wide, tops, bases, kind } of plugs) {
      const i = x - from, crown = i >= 0 && i < wide ? Math.max(surface, tops[i]) : 0;
      if (i >= 0 && i < wide) fill(column, tops[i], bases[i], kind + 2, crown, layerOf(crown));
    }
  }
  return { mask, crowns, strata, across, isMassive: mask.every((value) => value > 1) }; // "isMassive": rocha pura, sem nenhuma borda
};

// Sorteio fixo por ponto do mundo: irregularidade que não muda de um ladrilho para o outro
const grain = (x, y) => {
  const n = Math.imul(x * 374761393 + y * 668265263, 1274126177);
  return ((n ^ (n >>> 15)) >>> 0) / 4294967296;
};

// Desenho de cada material: o do bioma, ou o da terra quando ele não tem outro
const MATERIAL_ART = ['soil', 'stone', 'sand', 'wood'];
const DEFAULT_STONE_EDGES = deepFreeze({
  floor: [COLOR.rockLight, COLOR.rock], roof: [COLOR.rockDark], side: [COLOR.rockLight, COLOR.rock],
});
const artOf = (biome, kind) => pictureOf(biome, MATERIAL_ART[kind]) ?? pictureOf(biome, 'soil');
const edgesOf = (biome, kind) => biome.edgesOf?.[MATERIALS[kind].name] ?? (MATERIALS[kind].name === 'pedra' ? DEFAULT_STONE_EDGES : biome.edges);
// O que se consulta a cada ponto de um ladrilho, buscado uma vez só: desenho e bordas de cada material, a parede e a sombra dela
const texturesOf = (biome) => ({
  arts: MATERIAL_ART.map((_, kind) => artOf(biome, kind)), edges: MATERIAL_ART.map((_, kind) => edgesOf(biome, kind)),
  fixed: MATERIAL_ART.map((name) => Boolean(biome[name]?.fixed)), wall: pictureOf(biome, 'wall'), shadow: COLOR[biome.shadow ?? 'burrow'],
});

// Distância, de 1 a "most", até o primeiro oco numa direção; 0 se não há nenhum
const gapAt = (mask, at, step, most) => {
  for (let i = 1; i <= most; i++) if (mask[at + step * i] < 2) return i;
  return 0;
};

// Cor de um ponto sólido. A superfície já vem pintada no desenho da terra; as bordas escavadas ganham as cores de "edges"
const TOPSOIL = 13; // até esta fundura vale o desenho da superfície
// Dali para baixo, a fundura conta da superfície sem degraus. No alto de um paredão ela dá pouco ou negativo: vai e volta numa
// faixa de terra rasa, para o desenho não esticar
const layerAt = (layer) => (layer >= TOPSOIL ? layer : TOPSOIL + 9 - Math.abs(wrap(TOPSOIL - layer, 18) - 9));
const solidColor = (textures, { mask, crowns, strata, across, isMassive }, at, x, row) => {
  const kind = mask[at] - 2, depth = row - crowns[at], art = textures.arts[kind];
  if (depth >= 7 && !isMassive) {
    const { floor, roof, side } = textures.edges[kind], rough = () => (grain(x >> 1, row >> 1) > 0.6 ? 1 : 0);
    const above = gapAt(mask, at, -across, floor.length);
    if (above) return floor[Math.min(floor.length - 1, above - 1 + rough())];
    const below = gapAt(mask, at, across, roof.length);
    if (below) return roof[Math.min(roof.length - 1, below - 1 + rough())];
    const right = gapAt(mask, at, 1, side.length), left = gapAt(mask, at, -1, side.length);
    if (right || left) return side[Math.min(side.length - 1, (right || left + 1) - 1 + rough())]; // a luz vem da direita
  }
  if (!art) return COLOR.soilDark;
  if (textures.fixed[kind]) { // material parado no mundo: a borda acompanha o relevo, e o resto é cortado por ele
    const first = GROUND_LINE + TOPSOIL, border = depth < TOPSOIL ? art.pixels[(GROUND_LINE + depth) * art.width + wrap(x, art.width)] : 0;
    return border || art.pixels[(first + wrap(row, art.height - first)) * art.width + wrap(x, art.width)];
  }
  const line = GROUND_LINE + (depth < TOPSOIL ? depth : layerAt(row - strata[at]));
  return art.pixels[(line < art.height ? line : art.height - art.loop + ((line - art.height) % art.loop)) * art.width + wrap(x, art.width)];
};

// Parede do fundo: o azulejo do bioma, mais escuro encostado nas bordas, principalmente embaixo do teto
const wallColor = ({ wall, shadow }, { mask, across }, at, x, row) => {
  let roof = 0;
  for (let i = 1; i < 6 && !roof; i++) if (mask[at - across * i] > 1) roof = i;
  const near = mask[at - 1] > 1 || mask[at + 1] > 1 || mask[at + across] > 1 || mask[at - 2] > 1 || mask[at + 2] > 1;
  if ((roof > 0 && roof < 3) || near || (roof && (x + row) & 1)) return shadow;
  return wall ? wall.pixels[wrap(row, wall.height) * wall.width + wrap(x, wall.width)] : COLOR.burrow;
};

// --- Luz do dia dentro das grutas ----------------------------------------------------------------------

const CELL = 8, DAYLIGHT = 15; // lado da célula, e a luz a céu aberto

// Quanta luz do céu chega a cada célula do mapa: ela entra pelas bocas das grutas e se perde pelo caminho
const daylightOf = (() => {
  const known = new WeakMap();
  const spread = (light, solid, columns, rows) => {
    const pull = (at, other) => {
      const reached = light[other] - (solid[at] ? 2.6 : 0.85);
      if (reached > light[at]) light[at] = reached;
    };
    for (let y = 0; y < rows; y++) for (let x = 0; x < columns; x++) {
      const at = y * columns + x;
      if (x > 0) pull(at, at - 1);
      if (y > 0) pull(at, at - columns);
    }
    for (let y = rows - 1; y >= 0; y--) for (let x = columns - 1; x >= 0; x--) {
      const at = y * columns + x;
      if (x < columns - 1) pull(at, at + 1);
      if (y < rows - 1) pull(at, at + columns);
    }
  };
  const measure = (map) => {
    const columns = Math.ceil(map.length / CELL), rows = Math.ceil((map.top - map.bottom) / CELL) + 1, firstRow = -Math.ceil(map.top);
    const light = new Float32Array(columns * rows).fill(DAYLIGHT), solid = new Uint8Array(columns * rows);
    const cover = (column, high, low, isSolid) => {
      const from = Math.max(0, Math.round((-high - firstRow) / CELL)), to = Math.min(rows, Math.round((-low - firstRow) / CELL));
      for (let row = from; row < to; row++) { light[row * columns + column] = 0; if (isSolid) solid[row * columns + column] = 1; }
    };
    for (let column = 0; column < columns; column++) {
      const x = Math.min(map.length - 1, column * CELL + CELL / 2);
      for (let i = map.backStart[x]; i < map.backStart[x + 1]; i++) cover(column, map.backTops[i], map.backBases[i], false);
      for (let i = map.dimStart[x]; i < map.dimStart[x + 1]; i++) cover(column, map.dimTops[i], map.dimBases[i], false);
      for (let i = map.start[x]; i < map.start[x + 1]; i++) cover(column, map.tops[i], map.bases[i], true);
    }
    for (let i = 0; i < 4; i++) spread(light, solid, columns, rows);
    return { light, columns, rows, firstRow };
  };
  return (map) => {
    if (!known.has(map)) known.set(map, measure(map));
    return known.get(map);
  };
})();

// Luz num ponto, misturando as quatro células mais próximas
const daylightAt = ({ light, columns, rows, firstRow }, x, row) => {
  const across = clamp(x / CELL - 0.5, 0, columns - 1.001), down = clamp((row - firstRow) / CELL - 0.5, 0, rows - 1.001);
  const column = Math.floor(across), line = Math.floor(down), tx = across - column, ty = down - line, at = line * columns + column;
  return lerp(lerp(light[at], light[at + 1], tx), lerp(light[at + columns], light[at + columns + 1], tx), ty);
};

// O mesmo que daylightAt em cada ponto de um retângulo, sem refazer as contas de cada coluna
const daylightIn = ({ light, columns, rows, firstRow }, left, top, width, height) => {
  const field = new Float64Array(width * height),
    places = Float64Array.from({ length: width }, (_, i) => clamp((left + i) / CELL - 0.5, 0, columns - 1.001));
  for (let j = 0, i = 0; j < height; j++) {
    const down = clamp((top + j - firstRow) / CELL - 0.5, 0, rows - 1.001), line = Math.floor(down), ty = down - line;
    for (let k = 0; k < width; k++, i++) {
      const column = places[k] | 0, at = line * columns + column, a = light[at], b = light[at + 1], c = light[at + columns],
        d = light[at + columns + 1];
      if (a || b || c || d) field[i] = lerp(lerp(a, b, places[k] - column), lerp(c, d, places[k] - column), ty);
    }
  }
  return field;
};

// O escuro de cada fase vai de 0 (nenhum) a 4 (breu), em "dark". Terra maciça escurece menos do que o oco das grutas
const darknessOf = (light, dark, isSolid, x, row) => {
  if (!dark) return 0;
  const level = dark * (isSolid ? 0.7 : 1) * (1 - (light > DAYLIGHT * 0.72 ? 1 : light / (DAYLIGHT * 0.72))),
    dots = (BAYER[(row & 3) * 4 + (x & 3)] + 0.5) / 16;
  return level + dots >= 4 ? 4 : (level + dots) | 0;
};
const darknessAt = (daylight, dark, isSolid, x, row) => darknessOf(daylightAt(daylight, x, row), dark, isSolid, x, row);

// --- Pintura de um pedaço do mapa -----------------------------------------------------------------------

// Pinta um retângulo do terreno, desenho e luz, de uma vez ou aos poucos: "openGround" prepara a folha, e cada "paintRows" pinta as
// próximas linhas dela. "plugs" são os remendos que devem aparecer fechados
const openGround = ({ map, biome }, left, top, width, height, plugs = NOTHING) => {
  const relief = maskOf(map, left, top, width, height, plugs), { mask, across } = relief;
  return {
    left, top, relief, light: daylightIn(daylightOf(map), left, top, width, height), textures: texturesOf(biome), nextRow: 0,
    tile: { raster: new Raster(width, height), shade: new Uint8Array(width * height), mask, across, isEmpty: true },
  };
};
const paintRows = ({ map, biome, dark = 2 }, sheet, many) => {
  const { left, top, relief, light, textures, nextRow, tile } = sheet, { mask, crowns, across } = relief, { raster, shade } = tile;
  const { width } = raster, end = Math.min(raster.height, nextRow + many);
  for (let j = nextRow; j < end; j++) {
    for (let i = 0; i < width; i++) {
      const at = (j + RIM) * across + i + RIM, x = left + i, row = top + j, value = mask[at];
      let color = 0;
      if (value > 1) {
        color = solidColor(textures, relief, at, x, row);
        if (biome.relight) color = biome.relight(color, { map, kind: value - 2, x: clamp(x, 0, map.length - 1), row, depth: row - crowns[at] });
      } else {
        // pontas do capim, que passam um pouco acima do chão
        for (let up = 1; up <= GROUND_LINE; up++) {
          const below = at + across * up;
          if (mask[below] < 2) continue;
          const art = textures.arts[mask[below] - 2];
          if (art && row + up === crowns[below]) color = art.pixels[(GROUND_LINE - up) * art.width + wrap(x, art.width)];
          break;
        }
        if (!color && value === 1) color = wallColor(textures, relief, at, x, row);
      }
      if (!color) continue;
      tile.isEmpty = false;
      raster.pixels[j * width + i] = color;
      shade[j * width + i] = darknessOf(light[j * width + i], dark, value > 1, x, row);
    }
  }
  sheet.nextRow = end;
  return tile;
};
const paintGround = (stage, left, top, width, height, plugs) => (
  paintRows(stage, openGround(stage, left, top, width, height, plugs), height)
);

// --- Enfeites espalhados ("trims" do bioma) -------------------------------------------------------------
// Cada um é { on, every, odds, room, reach, kind, paint }:
//   on      onde nasce: 'top' superfície, 'floor' piso de gruta, 'roof' teto de gruta, 'back' parede do fundo
//   every   um lugar possível a cada tantos px       odds   fração dos lugares em que ele aparece
//   room    altura livre de que precisa              reach  até quantos px ele se estende para os lados
//   kind    só nasce neste material ('terra', 'pedra', ...); sem ele, em qualquer um
//   paint   (pena, x, linha, dados) pinta a partir do ponto em que ele nasce; a linha cresce para baixo
// A pena tem os mesmos nomes do pincel do cenário (put, oval, disc, limb, line, stamp). "rows" são a primeira e a última linha do
// ladrilho: um enfeite muito alto pode pular o que fica fora delas

const trimSpots = ({ map }, trim, x) => {
  const spots = [], bare = { map, shut: NOTHING, solids: NOTHING };
  const isLevel = (y) => Math.abs(floorAt(bare, x + 5, y + 9) - floorAt(bare, x - 5, y + 9)) < 7;
  for (let i = map.start[x]; i < map.start[x + 1]; i++) {
    if (trim.kind && MATERIALS[map.kinds[i]].name !== trim.kind) continue;
    const isSurface = Math.abs(map.tops[i] - map.crowns[i]) < 1, above = i > map.start[x] ? map.bases[i - 1] - map.tops[i] : Infinity;
    const below = i + 1 < map.start[x + 1] ? map.bases[i] - map.tops[i + 1] : 0;
    if (trim.on === 'top' && isSurface && above > (trim.room ?? 20) && isLevel(map.tops[i])) spots.push(map.tops[i]);
    if (trim.on === 'floor' && !isSurface && above > (trim.room ?? 20) && isLevel(map.tops[i])) spots.push(map.tops[i]);
    if (trim.on === 'roof' && below > (trim.room ?? 50)) spots.push(map.bases[i]);
    if (trim.on === 'back' && below > (trim.room ?? 50)) spots.push(lerp(map.tops[i + 1], map.bases[i], 0.3 + 0.5 * grain(x, i)));
  }
  return spots;
};

const createPen = ({ raster, shade, mask, across }, left, top, daylight, dark, dice, onWall) => {
  const { width, height } = raster, { round } = Math;
  const put = (x, row, color) => {
    const i = round(x) - left, j = round(row) - top;
    if (i < 0 || j < 0 || i >= width || j >= height || !color) return;
    if (onWall && mask[(j + RIM) * across + i + RIM] !== 1) return; // enfeite do fundo não cobre a frente
    if (!raster.pixels[j * width + i]) shade[j * width + i] = darknessAt(daylight, dark, false, i + left, j + top);
    raster.pixels[j * width + i] = color;
  };
  return { ...createShapes(put), put, ...dice, rows: [top, top + height] };
};

const paintTrims = (stage, tile, left, top) => {
  const { map, biome, level, dark } = stage, daylight = daylightOf(map);
  (biome.trims ?? NOTHING).forEach((trim, kind) => {
    const { every, odds = 1, reach = 24, paint } = trim;
    for (let cell = Math.floor((left - reach) / every); cell <= (left + TILE + reach) / every; cell++) {
      const dice = createDice(cell * 131 + kind * 7919 + level.id.length * 17), isHere = dice.chance(odds);
      const x = Math.floor((cell + 0.1 + dice.random() * 0.8) * every);
      if (!isHere || x < 4 || x >= map.length - 4) continue;
      for (const y of trimSpots(stage, trim, x)) {
        const row = -Math.round(y);
        if (row < top - 160 || row > top + TILE + 160) continue;
        const own = createDice(cell * 977 + kind * 31 + (Math.round(y) >> 5));
        paint(createPen(tile, left, top, daylight, dark, own, trim.on === 'back'), x, trim.on === 'roof' ? row : row - 1, own);
        tile.isEmpty = false;
      }
    }
  });
};

// --- Ladrilhos guardados ---------------------------------------------------------------------------------
// O chão só aparece com todas as pinturas dele prontas: um ladrilho feito antes ficaria guardado com o desenho errado

let tilesOf = null; // de que fase são os ladrilhos guardados
const tiles = new Map();
let halfDone = null; // o que se começou a pintar antes de entrar na tela: { key, sheet }
const tileKey = (column, line) => line * 4096 + column;
const openTile = (stage, column, line) => openGround(stage, column * TILE, line * TILE, TILE, TILE);
// O mapa acaba dos lados e embaixo; para cima, vai até onde a câmera for
const isInMap = ({ length, bottom }, column, line) => column >= 0 && column * TILE < length && -line * TILE >= bottom;

const fullRows = ({ pixels, width, height }) => Uint8Array.from({ length: height }, (_, row) => (
  pixels.subarray(row * width, (row + 1) * width).includes(0) ? 0 : 1
));

const tileAt = (stage, column, line) => {
  if (tilesOf !== stage.level) { tiles.clear(); halfDone = null; tilesOf = stage.level; }
  const key = tileKey(column, line);
  if (!tiles.has(key)) {
    if (tiles.size > 260) tiles.delete(tiles.keys().next().value); // guarda os últimos; os mais antigos se repintam se voltarem
    const sheet = halfDone?.key === key ? halfDone.sheet : openTile(stage, column, line), tile = paintRows(stage, sheet, TILE);
    paintTrims(stage, tile, sheet.left, sheet.top);
    tiles.set(key, { ...tile, full: fullRows(tile.raster) });
  }
  return tiles.get(key);
};

// Copia um trecho de linha com a luz de cada ponto, menos os vazios (à parte pelo mesmo motivo de copyPainted)
const copyLit = (pixels, shade, source, frame, target, many) => {
  const { pixels: screen, shade: screenShade } = frame;
  for (let i = 0; i < many; i++) {
    const color = pixels[source + i];
    if (!color) continue;
    screen[target + i] = color;
    screenShade[target + i] = shade[source + i];
  }
};
// As linhas cheias do ladrilho, de terra de ponta a ponta, são copiadas de uma vez; as que têm furo vão ponto a ponto
const copyTile = (frame, { raster, shade, full }, x, y) => {
  const { pixels, width } = raster, left = Math.max(0, -x), many = Math.min(width, frame.width - x) - left;
  if (many <= 0) return;
  for (let row = Math.max(0, -y), last = Math.min(raster.height, frame.height - y); row < last; row++) {
    const source = row * width + left, target = (y + row) * frame.width + x + left;
    if (full?.[row]) {
      frame.pixels.set(pixels.subarray(source, source + many), target);
      frame.shade.set(shade.subarray(source, source + many), target);
    } else copyLit(pixels, shade, source, frame, target, many);
  }
};

const visibleTiles = (frame, { left, base }, margin = 0) => {
  const list = [];
  for (let line = Math.floor((-base - margin) / TILE); line * TILE < frame.height - base + margin; line++) {
    for (let column = Math.floor((left - margin) / TILE); column * TILE < left + frame.width + margin; column++) list.push([column, line]);
  }
  return list;
};

const drawTerrain = (frame, stage) => {
  const { map, lens } = stage;
  if (!isGroundPainted(stage.biome)) return;
  for (const [column, line] of visibleTiles(frame, lens)) {
    if (!isInMap(map, column, line)) continue;
    const tile = tileAt(stage, column, line);
    if (!tile.isEmpty) copyTile(frame, tile, column * TILE - lens.left, line * TILE + lens.base);
  }
};

// Pinta metade de um ladrilho, ou a outra metade do que já se começou. Devolve se ele ficou pronto
const paintHalf = (stage, column, line) => {
  const key = tileKey(column, line), isSecond = halfDone?.key === key;
  if (isSecond) tileAt(stage, column, line);
  else { halfDone = { key, sheet: openTile(stage, column, line) }; paintRows(stage, halfDone.sheet, TILE / 2); }
  return isSecond;
};

// Adianta o que está para entrar na tela, para a corrida não engasgar: meio ladrilho por quadro ou, com a câmera depressa, quantas metades
// forem precisas para a faixa em volta da tela ficar pronta antes de aparecer
const AHEAD = Object.freeze({ reach: TILE * 0.6, most: 4 }); // px que a câmera pode andar até lá, e o máximo de metades num quadro
let lastLook = { left: 0, base: 0 };
const paintAhead = (frame, stage) => {
  const { map, lens: { left, base } } = stage, pace = Math.max(Math.abs(left - lastLook.left), Math.abs(base - lastLook.base));
  lastLook = { left, base };
  if (!isGroundPainted(stage.biome)) return;
  const missing = visibleTiles(frame, stage.lens, TILE).filter(([column, line]) => (
    isInMap(map, column, line) && !tiles.has(tileKey(column, line))
  ));
  const halves = clamp(Math.ceil((missing.length * 2 * pace) / AHEAD.reach), 1, AHEAD.most);
  for (let i = 0, at = 0; i < halves && at < missing.length; i++) if (paintHalf(stage, ...missing[at])) at++;
};

// --- Remendos: paredes rachadas, terra fofa e fachadas ----------------------------------------------------

const plugPictures = new Map(); // do remendo à imagem dele: { raster, shade, top, painted: quantas colunas já estão prontas }
const PLUG_FADE = 0.45; // tempo que o remendo leva para se desfazer

// Rachaduras de quem quebra com a bola; torrões soltos e marcas de unha de quem se cava. Fachada não tem marca nenhuma.
// O bioma pode trazer as dele em "plugs", e o remendo escolhe uma em "looks"
const PLUG_MARKS = {
  roll: ({ raster }, dice) => {
    for (let n = 0; n < 3 + raster.width * raster.height / 700; n++) {
      let x = dice.randomInt(raster.width), y = dice.randomInt(raster.height);
      for (let k = 0; k < 14 + dice.randomInt(12); k++) {
        if (raster.get(x, y)) raster.set(x, y, COLOR.burrow);
        if (k % 3 && raster.get(x + 1, y)) raster.set(x + 1, y, COLOR.soilLight);
        x += dice.randomInt(3) - 1; y += dice.chance(0.8) ? 1 : 0;
      }
    }
  },
  dig: ({ raster }, dice) => {
    for (let x = 0; x < raster.width; x++) for (let y = 0; y < raster.height; y++) {
      if (!raster.get(x, y)) continue;
      const loose = dice.random();
      if (y < 26 && loose < 0.32 - y * 0.008) raster.set(x, y, loose < 0.12 ? COLOR.soilLight : COLOR.soilDark);
    }
    for (let x = 5; x < raster.width - 6; x += 9 + dice.randomInt(6)) { // três riscos de unha, lado a lado
      for (let k = 0; k < 5; k++) for (const nail of [0, 2, 4]) raster.set(x + nail + (k >> 1), 7 + k, COLOR.soilDeep);
    }
  },
};

const isPlugReady = (plug) => {
  const { painted, raster } = plugPictures.get(plug) ?? {};
  return painted > 0 && painted === raster.width;
};

// "seal", na ficha, é quantos px o remendo passa para os lados e para baixo: cobre a borda do vão, e ninguém vê que há emenda ali
const blankPlug = ({ width, tops, bases, seal = 0 }) => {
  const top = -Math.round(Math.max(...tops)) - GROUND_LINE, height = -Math.round(Math.min(...bases)) - top + seal, whole = width + seal * 2;
  return { raster: new Raster(whole, height), shade: new Uint8Array(whole * height), top, painted: 0 };
};

// Um remendo grande custa vários ladrilhos. Pinta mais uma fatia dele, do tamanho de meio ladrilho, e as marcas depois da última
const paintPlugSlice = (stage, plug) => {
  const picture = plugPictures.get(plug) ?? blankPlug(plug), { raster, shade, top, painted } = picture, { seal = 0 } = plug;
  const width = clamp(Math.round(TILE * TILE / 2 / raster.height), 8, raster.width - painted), done = painted + width;
  const slice = paintGround(stage, plug.x - seal + painted, top, width, raster.height, stage.map.plugs);
  for (let column = painted; column < done; column++) { // fica só o que é do remendo, mais as pontas do capim em cima dele
    const at = clamp(column - seal, 0, plug.width - 1);
    const first = -Math.round(plug.tops[at]) - top - GROUND_LINE, last = -Math.round(plug.bases[at]) - top + seal;
    for (let row = first; row < last; row++) {
      const from = row * width + column - painted, to = row * raster.width + column;
      raster.pixels[to] = slice.raster.pixels[from];
      shade[to] = slice.shade[from];
    }
  }
  if (done === raster.width) (stage.biome.plugs?.[plug.looks] ?? PLUG_MARKS[plug.looks ?? plug.opens])?.(picture, createDice(plug.x + 5));
  const next = { ...picture, painted: done };
  plugPictures.set(plug, next);
  return next;
};

const plugPicture = (stage, plug) => {
  while (!isPlugReady(plug)) paintPlugSlice(stage, plug);
  return plugPictures.get(plug);
};

const drawPlugs = (frame, stage) => {
  const { map, lens, world: { opened, hero }, time, world } = stage;
  if (!isGroundPainted(stage.biome)) return;
  for (const plug of map.plugs) {
    const since = opened[plug.id] === undefined ? 0 : (world.time - opened[plug.id]) / PLUG_FADE;
    const { seal = 0 } = plug, x = plug.x - seal - lens.left;
    if (since >= 1 || x > frame.width || x + plug.width + seal * 2 < 0) continue;
    const { raster, shade, top } = plugPicture(stage, plug), y = top + lens.base, gone = since * 16;
    const lastRow = Math.min(raster.height, frame.height - y), lastColumn = Math.min(raster.width, frame.width - x);
    for (let row = Math.max(0, -y); row < lastRow; row++) {
      for (let column = Math.max(0, -x); column < lastColumn; column++) {
        const color = raster.pixels[row * raster.width + column];
        if (!color || BAYER[(row & 3) * 4 + (column & 3)] < gone) continue; // vai sumindo em pontilhado
        frame.pixels[(y + row) * frame.width + x + column] = color;
        frame.shade[(y + row) * frame.width + x + column] = shade[row * raster.width + column];
      }
    }
    if (plug.opens === 'enter' && !since && Math.abs(plug.x + plug.width / 2 - hero.x) < 150) drawDraft(frame, x, plug.width, lens.row(plug.bases[0]), time);
  }
};

// Sopro que escapa de uma passagem escondida: três ciscos, de vez em quando
const drawDraft = (frame, x, width, row, time) => {
  const moment = time % 2.6;
  if (moment > 0.7) return;
  for (let i = 0; i < 3; i++) {
    const away = i % 2 ? width + moment * 16 : -moment * 16; // o do meio sai por um lado, e os outros, pelo outro
    frame.set(Math.round(x + away), Math.round(row - 9 - i * 6 - moment * 9), COLOR.cloudLight);
  }
};

// --- Luzes no escuro ------------------------------------------------------------------------------------

// Clarão redondo: em cada ponto, o máximo de escuro que ele deixa. O miolo é limpo e a borda, pontilhada
const glows = new Map();
const glowOf = (radius) => {
  if (!glows.has(radius)) {
    const size = radius * 2, cells = new Uint8Array(size * size).fill(4);
    // para cada ponto do pontilhado, o quadrado das distâncias em que o escuro sobe um grau: assim não se tira raiz ponto a ponto
    const limits = Array.from(BAYER, (dots) => [1, 2, 3, 4].map((level) => (radius * (0.5 + (level - dots / 16) / 8)) ** 2));
    for (let y = 0; y < size; y++) for (let x = 0; x < size; x++) {
      const far = (x - radius + 0.5) ** 2 + (y - radius + 0.5) ** 2, steps = limits[(y & 3) * 4 + (x & 3)];
      if (far <= radius * radius)
        cells[y * size + x] = far < steps[0] ? 0 : far < steps[1] ? 1 : far < steps[2] ? 2 : far < steps[3] ? 3 : 4;
    }
    glows.set(radius, { size, cells });
  }
  return glows.get(radius);
};

// Ilumina em volta de (x, y) na tela
const shine = ({ shade, width, height }, x, y, radius) => {
  const { size, cells } = glowOf(Math.max(4, Math.round(radius / 4) * 4)), left = Math.round(x - size / 2), top = Math.round(y - size / 2);
  const start = Math.max(0, -left), end = Math.min(size, width - left), last = Math.min(size, height - top);
  for (let row = Math.max(0, -top); row < last; row++) {
    for (let from = row * size + start, stop = row * size + end, at = (top + row) * width + left + start; from < stop; from++, at++) {
      const most = cells[from], now = shade[at];
      if ((now & DARK_BITS) > most) shade[at] = (now & TINT_BITS) | most;
    }
  }
};

// Sombra no chão, embaixo de quem está em pé ou no ar
const dropShadow = (frame, { lens, world: { ground } }, x, y, width) => {
  const middle = floorAt(ground, x, y + 6), size = Math.round(width * clamp(1 - (y - middle) / 190, 0.35, 1));
  for (let i = 0; i < size; i++) {
    const at = x - size / 2 + i, floor = floorAt(ground, at, y + 8), column = lens.column(at), row = lens.row(floor) + 1;
    if (Math.abs(floor - middle) > 16 || column < 0 || column >= frame.width) continue;
    for (let k = 0; k < (i > 1 && i < size - 2 ? 2 : 1); k++) {
      const cell = (row + k) * frame.width + column;
      if (row + k >= 0 && row + k < frame.height && (frame.shade[cell] & DARK_BITS) < 4) frame.shade[cell] += 1;
    }
  }
};

// --- Água, lava e areia movediça -----------------------------------------------------------------------

const LAVA_TONES = [COLOR.fireLight, COLOR.fire, COLOR.fire, COLOR.fireDark, COLOR.fireDark];
// Passagem alagada até o teto: "sunk" diz quantos px ela está abaixo da tona de fora. Ali não há tona, e a água encosta na pedra,
// que é irregular: por isso começa um pouco antes
const lapOf = ({ sunk }) => (sunk ? 6 : 0);
// Só os primeiros px de fundo fervem; dali para baixo a lava é toda do tom mais escuro. A fervura é um seno por pixel, e fazer
// essa conta na hora pesava mais que o resto do quadro: aqui ficam prontos o seno e o cosseno de cada fundura
const LAVA_BOIL = 46, LAVA_WAVE = Array.from({ length: LAVA_BOIL }, (_, depth) => ({ sin: Math.sin(depth * 0.09), cos: Math.cos(depth * 0.09) }));
const LAVA_CRUST = 0.24; // no bioma que dá um tom em "lavaBed", esta parte dela, encostada no leito, já esfriou

// Areia movediça e lama são opacas: quem entra some aos poucos. Os grãos escorrem para o meio. "tones": o grão claro, o comum e o fundo
const MIRE_TONES = deepFreeze({ sand: ['soilLight', 'soil', 'soilDark'], mud: ['soilDark', 'soilDeep', 'burrow'] });
const paintMire = (frame, pool, column, top, bottom, { time }) => {
  const { pixels, width, height } = frame, [light, plain, deep] = pool.colors, pull = Math.sign(pool.width / 2 - column);
  for (let row = Math.max(0, top); row < Math.min(height, bottom); row++) {
    const depth = row - top, ring = Math.floor((column - pull * time * 12) / 5 + depth * 0.6), isGrain = depth < 2 || grain(ring, row >> 1) > 0.72;
    pixels[row * width + pool.screen + column] = isGrain ? light : depth > 26 ? deep : plain;
  }
};

const LIQUIDS = {
  // Transparente: por cima do véu (veja drawVeil), os reflexos que andam na superfície e a luz que dança no fundo
  water: (frame, pool, column, top, bottom, { time }) => {
    if (pool.sunk) return; // alagada até o teto: não há tona
    const { pixels, width, height } = frame, { sin, max, min } = Math;
    const flow = pool.flow ?? 0, x = pool.x + column, last = min(height, bottom);
    const crest = sin(x * 0.21 + time * 2.1 - flow * time * 0.05) + sin(x * 0.083 - time * 1.3) > 1.25;
    for (let row = max(0, top); row < min(last, top + 5); row++) {
      const at = row * width + pool.screen + column, depth = row - top;
      if (depth === 0) pixels[at] = (x * 7 + Math.floor(time * 9 - flow * time * 0.2)) % 23 < 15 ? COLOR.poolShine : COLOR.poolLight;
      else if (depth === 1 || crest) pixels[at] = COLOR.poolLight;
    }
    const beam = sin(x * 0.05 - time * 0.7);
    if (Math.abs(beam) <= 0.86) return; // sem força aqui, nenhuma altura da coluna chega a brilhar
    for (let row = max(0, top + 7); row < min(last, top + 60); row++) {
      if (sin(x * 0.09 + (row - top) * 0.16 + time) * beam > 0.86) pixels[row * width + pool.screen + column] = COLOR.poolLight;
    }
  },
  lava: (frame, pool, column, top, bottom, { time, biome: { lavaBed } }) => {
    const { pixels, shade, width, height } = frame, x = pool.x + column, first = Math.max(0, top), last = Math.min(height, bottom);
    const swell = Math.sin(x * 0.07 + time * 1.1), roll = x * 0.031 - time * 0.8, sin = Math.sin(roll), cos = Math.cos(roll);
    const crust = lavaBed ? bottom - Math.ceil((bottom - top) * LAVA_CRUST) : bottom, cooling = 26 / (bottom - crust + 1);
    const boiling = Math.min(last, top + LAVA_BOIL, crust), core = COLOR.fireCore, deep = COLOR.fireDark, bed = COLOR[lavaBed];
    let row = first, at = first * width + pool.screen + column;
    for (; row < boiling; row++, at += width) {
      const depth = row - top, wave = LAVA_WAVE[depth], level = depth / 13 + 0.5 - (swell + sin * wave.cos + cos * wave.sin) * 0.5;
      const place = level > 0 ? level : 0, band = place | 0, isNext = (place - band - 0.5) * 32 > BAYER[(row & 3) * 4 + (x & 3)];
      pixels[at] = depth < 2 ? core : LAVA_TONES[isNext && band < 4 ? band + 1 : band];
      shade[at] = 0;
    }
    for (; row < last; row++, at += width) {
      pixels[at] = (row - crust) * cooling > BAYER[(row & 3) * 4 + (x & 3)] ? bed : deep;
      shade[at] = 0;
    }
  },
  sand: paintMire,
  mud: paintMire,
};

// Os tons da água por profundidade, 16 por linha: um para cada lugar do pontilhado. Dali para baixo não muda mais
const BODY_DEPTH = 80;
let bodyTones = null;
const paintBodyTones = () => Uint8Array.from({ length: BODY_DEPTH * 16 }, (_, i) => (
  ramp(i & 3, (i >> 2) & 3, (i >> 4) / 40, [COLOR.poolMid, COLOR.poolDark, COLOR.poolDark], 0.8)
));

// Água a céu aberto: por trás dela não se vê a paisagem, e sim mais água. Entra antes do terreno
const drawWaterBodies = (frame, stage) => {
  if (stage.biome.water) { stage.biome.water.body(frame, stage); return; }
  const { lens, world: { ground } } = stage, { pixels, width, height } = frame, tones = bodyTones ??= paintBodyTones();
  for (const pool of ground.pools) {
    const { sunk = 0 } = pool, screen = pool.x - lens.left, top = lens.row(pool.level);
    if (pool.kind !== 'water' || screen > width || screen + pool.width < 0) continue;
    const from = Math.max(0, -screen), to = Math.min(pool.width, width - screen);
    const floors = Int16Array.from({ length: Math.max(0, to - from) }, (_, i) => Math.min(height, lens.row(pool.bases[from + i]) + 4));
    for (let row = Math.max(0, top - lapOf(pool)); row < height; row++) {
      const line = (Math.min(BODY_DEPTH - 1, row - top + sunk) << 4) + ((row & 3) << 2), at = row * width + screen;
      for (let column = from; column < to; column++) {
        if (row < floors[column - from]) pixels[at + column] = tones[line + ((pool.x + column) & 3)];
      }
    }
  }
};

// A superfície ondula; lava e areia, quase nada
const rippleOf = (kind, x, time) => {
  if (kind === 'water') return Math.sin(x * 0.09 + time * 2.2) * 0.9 + Math.sin(x * 0.037 - time * 1.4) * 0.8;
  return kind === 'lava' ? Math.sin(x * 0.05 + time * 1.2) * 1.2 : 0;
};

// O véu da água: azul por cima do que está dentro, mais escuro dali a uns 40 px. Vai linha por linha, que é como a imagem está na memória
const VEIL_DEPTH = 48;
let veilTints = null;
const paintVeilTints = () => Uint8Array.from({ length: VEIL_DEPTH * 16 }, (_, i) => (i >> 4 > 30 + BAYER[i & 15] ? TINT.deep : TINT.water));
const drawVeil = ({ shade, width, height }, pool, from, tops, bottoms) => {
  const { x, screen, sunk = 0 } = pool, lead = sunk - lapOf(pool); // "lead": a fundura que a água já tem na primeira linha
  const tints = veilTints ??= paintVeilTints(), count = tops.length, seat = x + from;
  const first = Math.max(0, tops.reduce((a, b) => Math.min(a, b), height));
  const last = Math.min(height, bottoms.reduce((a, b) => Math.max(a, b), 0));
  for (let row = first; row < last; row++) {
    const line = (row & 3) << 2, start = row * width + screen + from;
    for (let i = 0; i < count; i++) {
      const depth = row - tops[i];
      if (depth < 0 || row >= bottoms[i]) continue;
      const tint = tints[((depth + lead < VEIL_DEPTH ? depth + lead : VEIL_DEPTH - 1) << 4) + line + ((seat + i) & 3)];
      shade[start + i] = (shade[start + i] & DARK_BITS) | tint;
    }
  }
};

// "painted: true" na poça: uma engenhoca da fase já a pinta inteira (como a areia que gira nas dunas), e o motor não a pinta por baixo
const drawPools = (frame, stage) => {
  const { lens, time, biome, world: { ground } } = stage;
  biome.water?.veil(frame, stage);
  for (const pool of ground.pools) {
    const screen = pool.x - lens.left;
    if (screen > frame.width || screen + pool.width < 0 || (biome.water && pool.kind === 'water') || pool.painted) continue;
    const { kind, x, level, bases, tones = MIRE_TONES[kind] } = pool, paint = LIQUIDS[kind];
    const own = { ...pool, screen, colors: tones?.map((name) => COLOR[name]) };
    const from = Math.max(0, -screen), count = Math.max(0, Math.min(pool.width, frame.width - screen) - from);
    const tops = Int32Array.from({ length: count }, (_, i) => (
      pool.sunk ? lens.row(level) - lapOf(pool) : lens.row(level + rippleOf(kind, x + from + i, time))
    ));
    const bottoms = Int32Array.from({ length: count }, (_, i) => (level > bases[from + i] ? lens.row(bases[from + i]) : -1)); // -1: seco
    if (kind === 'water') drawVeil(frame, own, from, tops, bottoms);
    for (let i = 0; i < count; i++) if (bottoms[i] >= 0) paint(frame, own, from + i, tops[i], bottoms[i], stage);
    if (kind === 'lava') for (let at = 30; at < pool.width; at += 90) { // só alumia onde ela já chegou: subindo por dentro da pedra, não
      if (level > bases[at] && screen + at > -80 && screen + at < frame.width + 80) shine(frame, screen + at, lens.row(level), 96);
    }
  }
};

