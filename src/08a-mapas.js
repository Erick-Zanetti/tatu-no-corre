/* =====================================================================================================
   8. MAPAS: chão, grutas, plataformas, água e segredos de cada fase
   Cada fase tem uma ficha (as próximas partes desta seção). Aqui a ficha vira terreno: em cada coluna do mapa, a lista
   dos pedaços sólidos, do alto para o fundo. É o que deixa existir gruta embaixo de morro e ilha no ar.

   A ficha usa alturas em pixels a partir da linha 0, que é o chão da largada, e cresce para cima. Um traçado é uma lista
   de pontos [x, altura, forma]; a forma diz como se chega ao ponto vindo do anterior:
     nada .. curva suave          'r' .. rampa reta          'd' .. degrau: segue na altura de antes até este x
   Dois pontos no mesmo x fazem um paredão.
   Com "swift: true" na ficha, o mapa é de embalo: a bola em alta velocidade acompanha as subidas em vez de esbarrar nelas.
   ===================================================================================================== */

// Do que o mapa é feito. Em "climb" o tatu consegue se agarrar: na pedra as unhas não entram
const MATERIALS = deepFreeze([
  { name: 'terra', climb: true },
  { name: 'pedra', climb: false },
  { name: 'areia', climb: true },
  { name: 'madeira', climb: true },
]);
const materialNumber = (name) => {
  const index = MATERIALS.findIndex((material) => material.name === name);
  if (index < 0) throw new Error(`Material "${name}" não existe: use ${MATERIALS.map((material) => material.name).join(', ')}`);
  return index;
};

// --- Peças da ficha ----------------------------------------------------------------------------------
// Entram na lista "relief", e a ordem vale: uma gruta fura o que veio antes dela, e um bloco pode ficar dentro da gruta.

// Oco entre um teto e um piso. "open": a céu aberto, sem parede de fundo. "back": põe parede de fundo mesmo acima do chão.
// "deep": salão tão fundo que não se vê a parede: aparecem as camadas do bioma, mas ele é escuro como as outras grutas.
// "rough": quanto o teto é irregular
const cave = (roof, floor, options = {}) => ({ type: 'cave', top: roof, base: floor, rough: 3, ...options });

// Pedaço sólido: ilha, laje, pilar, saliência. "kind" é o material
const block = (top, base, options = {}) => ({ type: 'block', top, base, kind: 'terra', rough: 0, ...options });

// Pedaço que parece chão ou parede, mas some e deixa um vão. "opens" diz como:
//   'roll' quando a bola bate nele com velocidade      'dig' quando o tatu cava em cima, com ↓
//   'enter' não segura ninguém: é só fachada, e se desfaz quando o tatu entra      'event' quando algo da fase o chama pelo "id"
const plug = (id, opens, top, base, options = {}) => ({ type: 'plug', id, opens, top, base, kind: 'terra', rough: 0, ...options });

// Plataforma fina, que se atravessa por baixo: galho, orelha-de-pau, tábua. "to" é a altura na outra ponta
const ledge = (x, y, width, options = {}) => ({ type: 'ledge', x, y, width, to: y, skin: 'galho', ...options });

// --- Traçados ----------------------------------------------------------------------------------------

const SHAPES = Object.freeze({ s: smoothstep, r: (t) => t, d: () => 0 });

// Altura de um traçado em qualquer x; fora das pontas, vale a altura da ponta
const heightOn = (points, x) => {
  const next = points.findIndex(([at]) => at > x);
  if (next === 0) return points[0][1];
  if (next < 0) return points.at(-1)[1];
  const [fromX, from] = points[next - 1], [toX, to, shape = 's'] = points[next];
  return from + (to - from) * SHAPES[shape]((x - fromX) / (toX - fromX));
};

// Irregularidade de pedra bruta: de -1 a 1, sempre igual no mesmo x
const jag = (x, seed) => {
  const at = (cell) => createRng(cell * 7919 + seed)() * 2 - 1;
  const coarse = Math.floor(x / 13), fine = Math.floor(x / 4);
  return lerp(at(coarse), at(coarse + 1), smoothstep(x / 13 - coarse)) * 0.7 + at(fine + 5000) * 0.3;
};

const traceHeights = ({ rough = 0 }, points, from, to, seed) => Float32Array.from({ length: to - from }, (_, i) => (
  heightOn(points, from + i) + (rough ? jag(from + i, seed) * rough : 0)
));

const rangeOf = ({ top }) => [Math.ceil(top[0][0]), Math.ceil(top.at(-1)[0])];

// --- Montagem ----------------------------------------------------------------------------------------

// Tira de uma lista de pedaços o que está entre "base" e "top"
const carve = (spans, top, base) => spans.flatMap((span) => {
  if (span.base >= top || span.top <= base) return [span];
  return [
    ...(span.top > top ? [{ ...span, base: top }] : []),
    ...(span.base < base ? [{ ...span, top: base }] : []),
  ];
});

// Lista de listas numa tira só, para a física ler depressa: os pedaços da coluna x vão de start[x] a start[x + 1]
const packColumns = (columns, fields) => {
  const start = new Uint32Array(columns.length + 1);
  columns.forEach((spans, x) => { start[x + 1] = start[x] + spans.length; });
  const flat = columns.flat();
  return { start, ...Object.fromEntries(fields.map((field) => [`${field}s`, Float32Array.from(flat, (span) => span[field])])) };
};

const checkPoints = (level, points, what) => points.forEach(([x], i) => {
  if (i > 0 && x < points[i - 1][0]) throw new Error(`Mapa "${level.id}": em ${what}, o ponto x=${x} vem depois de x=${points[i - 1][0]}`);
});

// Média de cada altura com as vizinhas, "radius" colunas para cada lado
const soften = (heights, radius) => {
  const sums = new Float64Array(heights.length + 1);
  heights.forEach((height, i) => { sums[i + 1] = sums[i] + height; });
  return heights.map((_, i) => {
    const from = Math.max(0, i - radius), to = Math.min(heights.length, i + radius + 1);
    return (sums[to] - sums[from]) / (to - from);
  });
};

const checkMap = (level, relief) => {
  checkPoints(level, level.ground, 'ground');
  relief.filter(({ type }) => type !== 'ledge').forEach(({ top, base, type }) => {
    checkPoints(level, top, `${type} (em cima)`);
    checkPoints(level, base, `${type} (embaixo)`);
  });
};

// De que altura a que altura vai o mapa, com uma folga embaixo e outra em cima
const extentOf = ({ ground }, relief) => {
  const lows = [ground, ...relief.filter(({ base }) => base).map(({ base }) => base)].flat().map(([, y]) => y);
  const highs = [ground, ...relief.map(({ top, y }) => top ?? [[0, y]])].flat().map(([, y]) => y);
  return { bottom: Math.min(...lows) - 160, top: Math.max(...highs) + 60 };
};

// Mais um pedaço numa coluna, que continua na ordem, do alto para o fundo
const addSpan = (spans, span) => [...spans, span].sort((a, b) => b.top - a.top);

// Transforma a ficha em terreno. "crown" é a altura de onde se mede a fundura da terra, para o desenho do solo não
// recomeçar no piso das grutas; "strata" é ela sem os degraus, para as camadas da terra passarem direto pelos paredões. Com "bedded"
// na ficha (uma altura), as camadas se contam dali e ficam na horizontal, iguais no mapa inteiro, como num cânion de verdade
const buildMap = (level) => {
  const length = level.ground.at(-1)[0], relief = level.relief ?? [];
  checkMap(level, relief);
  const { bottom, top } = extentOf(level, relief);
  const crown = traceHeights(level, level.ground, 0, length, 1);
  const kind = materialNumber(level.kind ?? 'terra');
  const columns = Array.from(crown, (height) => [{ top: height, base: bottom, kind, crown: height }]);
  const backs = Array.from(crown, (height) => [{ top: height, base: bottom }]);
  const ledges = columns.map(() => []), dims = columns.map(() => []), plugs = []; // "dims": o vão dos salões fundos

  relief.forEach((piece, order) => {
    if (piece.type === 'ledge') {
      const { x, y, width, to } = piece;
      for (let i = 0; i < width; i++) ledges[x + i]?.push({ top: lerp(y, to, i / width) });
      return;
    }
    const [from, to] = rangeOf(piece), tops = traceHeights(piece, piece.top, from, to, order * 31 + 7);
    const bases = traceHeights(piece.type === 'cave' ? {} : piece, piece.base, from, to, order * 31 + 19);
    if (piece.type === 'plug') {
      plugs.push({ ...piece, x: from, width: to - from, tops, bases, kind: materialNumber(piece.kind) });
      if (piece.opens === 'enter') return; // só fachada: o vão dela é o da gruta que ela esconde
    }
    for (let x = Math.max(0, from); x < Math.min(length, to); x++) {
      const high = tops[x - from], low = bases[x - from];
      if (high <= low) continue;
      columns[x] = carve(columns[x], high, low);
      if (piece.type === 'plug') continue;
      if (piece.type === 'block') {
        columns[x] = addSpan(columns[x], { top: high, base: low, kind: materialNumber(piece.kind), crown: high });
      } else if (piece.open) {
        backs[x] = carve(backs[x], Math.max(high, crown[x]), low);
      } else if (piece.deep) {
        backs[x] = carve(backs[x], high, low);
        dims[x] = [...dims[x], { top: high, base: low }];
      } else if (piece.back) {
        backs[x] = addSpan(carve(backs[x], high, low), { top: high, base: low });
      }
    }
  });

  const solid = packColumns(columns, ['top', 'base', 'kind', 'crown']), back = packColumns(backs, ['top', 'base']);
  const shelf = packColumns(ledges, ['top']), dim = packColumns(dims, ['top', 'base']);
  return {
    length, bottom, top, swift: Boolean(level.swift), surface: crown, plugs, bedded: level.bedded !== undefined,
    strata: level.bedded === undefined ? soften(soften(crown, 45), 25) : new Float32Array(length).fill(level.bedded),
    start: solid.start, tops: solid.tops, bases: solid.bases, kinds: Uint8Array.from(solid.kinds), crowns: solid.crowns,
    backStart: back.start, backTops: back.tops, backBases: back.bases, dimStart: dim.start, dimTops: dim.tops, dimBases: dim.bases,
    ledgeStart: shelf.start, ledgeTops: shelf.tops,
    ledges: relief.filter(({ type }) => type === 'ledge'),
  };
};

// --- Perguntas ao terreno ----------------------------------------------------------------------------
// "ground" é o terreno de agora: o mapa, os remendos ainda fechados ("shut") e o que se mexe e segura gente ("solids": toras,
// folhas d'água, pedras). Um sólido com "through" se atravessa por baixo, como as plataformas finas.

const columnOf = (map, x) => clamp(Math.floor(x), 0, map.length - 1);
const covers = (solid, x) => x >= solid.x && x < solid.x + solid.width;

// Chão debaixo da altura y. Se y cai dentro de um pedaço sólido, vale o topo dele
const floorAt = ({ map, shut, solids }, x, y, onLedges = true) => {
  const column = columnOf(map, x);
  let best = map.bottom;
  for (let i = map.start[column]; i < map.start[column + 1]; i++) {
    if (map.bases[i] >= y) continue;
    best = map.tops[i];
    break;
  }
  if (onLedges) {
    for (let i = map.ledgeStart[column]; i < map.ledgeStart[column + 1]; i++) {
      if (map.ledgeTops[i] <= y && map.ledgeTops[i] > best) best = map.ledgeTops[i];
    }
  }
  for (const { x: left, width, tops, bases } of shut) {
    const i = column - left;
    if (i >= 0 && i < width && bases[i] < y && tops[i] > best) best = tops[i];
  }
  for (const solid of solids) {
    if (!covers(solid, x) || solid.top <= best) continue;
    if (solid.through ? onLedges && solid.top <= y : solid.base < y) best = solid.top;
  }
  return best;
};

// Teto acima da altura y: Infinity a céu aberto
const roofAt = ({ map, shut, solids }, x, y) => {
  const column = columnOf(map, x);
  let best = Infinity;
  for (let i = map.start[column + 1] - 1; i >= map.start[column]; i--) {
    if (map.tops[i] <= y) continue;
    best = map.bases[i];
    break;
  }
  for (const { x: left, width, tops, bases } of shut) {
    const i = column - left;
    if (i >= 0 && i < width && tops[i] > y && bases[i] < best) best = bases[i];
  }
  for (const solid of solids) if (!solid.through && covers(solid, x) && solid.top > y && solid.base < best) best = solid.base;
  return best;
};

// O que há de sólido numa coluna entre duas alturas, ou null
const wallAt = ({ map, shut, solids }, x, low, high) => {
  const column = columnOf(map, x);
  for (let i = map.start[column]; i < map.start[column + 1]; i++) {
    if (map.bases[i] < high && map.tops[i] > low) return { top: map.tops[i], base: map.bases[i], kind: map.kinds[i] };
  }
  for (const piece of shut) {
    const i = column - piece.x;
    if (i >= 0 && i < piece.width && piece.bases[i] < high && piece.tops[i] > low) {
      return { top: piece.tops[i], base: piece.bases[i], kind: piece.kind, plug: piece };
    }
  }
  for (const solid of solids) {
    if (!solid.through && covers(solid, x) && solid.base < high && solid.top > low) return { ...solid, kind: 1 };
  }
  return null;
};

// Inclinação do chão em que se está: altura ganha por pixel andado para a direita. Na beirada só conta o lado que tem chão
const slopeAt = (ground, x, y) => {
  const reach = 5, near = reach * 1.5;
  const here = floorAt(ground, x, y + 2);
  const right = floorAt(ground, x + reach, y + near) - here, left = here - floorAt(ground, x - reach, y + near);
  const isRight = Math.abs(right) < near, isLeft = Math.abs(left) < near;
  if (isRight && isLeft) return (right + left) / (reach * 2);
  if (isRight) return right / reach;
  return isLeft ? left / reach : 0;
};

const NOTHING = Object.freeze([]);
const bareGround = (map) => ({ map, shut: map.plugs.filter(({ opens }) => opens !== 'enter'), solids: NOTHING });

