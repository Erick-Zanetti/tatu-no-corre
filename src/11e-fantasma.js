// --- O fantasma ---------------------------------------------------------------------------------------
// A fuga mais rápida de cada fase, para correr contra ela. Durante a fuga, o caminho do tatu é anotado algumas vezes por
// segundo: é a trilha, uma lista de { x, y, pose, facing }. A da chegada mais rápida vira um texto curto e fica no navegador,
// uma por fase e modo, fora do progresso.

const GHOST = deepFreeze({
  rate: 15,         // anotações por segundo
  longest: 240,     // fuga com mais segundos que isto não se guarda
  leap: 110,        // entre duas anotações, mais do que isto é uma troca de lugar, e não um movimento
  marks: [0.25, 0.5, 0.75], // em que partes do caminho os dois são comparados
  gapTime: 2.2,     // segundos que a comparação fica na tela
  poses: ['idle', 'run', 'jump', 'fall', 'skid', 'tuck', 'roll', 'climb', 'swim', 'glide', 'dive', 'mire', 'dig', 'hit', 'joy'],
});

// Os números viram letras: as pequenas gastam uma letra só, e cada uma diz se o número continua na seguinte. O que se guarda
// não é a posição, e sim o quanto o movimento mudou desde a última anotação, que quase sempre é pouco
const TRAIL_VERSION = '1';

const packNumber = (value) => {
  let rest = value < 0 ? -value * 2 - 1 : value * 2, text = '';
  for (; rest > 31; rest = Math.floor(rest / 32)) text += SIX_BITS[32 + (rest % 32)];
  return text + SIX_BITS[rest];
};
// O número que começa na letra "at", e onde começa o que vem depois dele. É NaN quando o texto acaba no meio
const readNumberAt = (text, at) => {
  let next = at, total = 0;
  for (let unit = 1; ; unit *= 32) {
    const digit = SIX_BITS.indexOf(text[next++] ?? ' ');
    if (digit < 0) return { value: NaN, next };
    total += (digit % 32) * unit;
    if (digit < 32) return { value: total % 2 ? -(total + 1) / 2 : total / 2, next };
  }
};
const packTrail = (trail) => {
  let last = { x: 0, y: 0 }, pace = { x: 0, y: 0 };
  const parts = trail.map(({ x, y, pose, facing }) => {
    const step = { x: x - last.x, y: y - last.y };
    const text = packNumber(step.x - pace.x) + packNumber(step.y - pace.y) + SIX_BITS[GHOST.poses.indexOf(pose) * 2 + (facing < 0 ? 1 : 0)];
    last = { x, y };
    pace = step;
    return text;
  });
  return TRAIL_VERSION + parts.join('');
};

// Devolve null se o texto não for uma trilha inteira: gravação de outra versão, cortada ou estragada
const unpackTrail = (text) => {
  if (typeof text !== 'string' || text[0] !== TRAIL_VERSION) return null;
  let at = 1;
  const readNumber = () => {
    const { value, next } = readNumberAt(text, at);
    at = next;
    return value;
  };
  const trail = [];
  for (let x = 0, y = 0, paceX = 0, paceY = 0; at < text.length;) {
    paceX += readNumber();
    paceY += readNumber();
    x += paceX;
    y += paceY;
    const code = SIX_BITS.indexOf(text[at++] ?? ' '), pose = GHOST.poses[code >> 1];
    if (!Number.isFinite(x + y) || code < 0 || !pose) return null;
    trail.push({ x, y, pose, facing: code % 2 ? -1 : 1 });
  }
  return trail.length > 1 ? trail : null;
};

// Onde as trilhas ficam guardadas, cada uma na sua gaveta. As já lidas ficam à mão
const ghostShelf = (() => {
  const known = new Map(), keyOf = (level, mode) => `${CONFIG.storage.ghost}:${level}:${mode}`;
  // Desocupa o navegador; as que estão à mão valem até o jogo fechar
  const clear = () => {
    for (const { id } of EGG_STAGES) for (const mode of MODES) storage.remove(keyOf(id, mode.id));
  };
  return {
    clear,
    read(level, mode) {
      const key = keyOf(level, mode);
      if (!known.has(key)) known.set(key, unpackTrail(storage.read(key, '')));
      return known.get(key);
    },
    write(level, mode, trail) {
      if (trail.length < 2 || trail.length > GHOST.longest * GHOST.rate) return;
      known.set(keyOf(level, mode), trail);
      storage.write(keyOf(level, mode), packTrail(trail));
    },
    // Esquece todas, também as que estão à mão
    forget() {
      clear();
      known.clear();
    },
  };
})();

const trailTime = (trail) => (trail.length - 1) / GHOST.rate;

// Mais uma anotação, se já é hora: a primeira sai no instante em que o relógio da fase começa a andar
const noteSpot = (trail, game) => {
  const { hero, clock } = game.world;
  if (!clock || trail.length > clock * GHOST.rate + 1e-6 || trail.length > GHOST.longest * GHOST.rate) return trail;
  const pose = heroPose(game).replace(/\d$/, '').replace('blink', 'idle');
  return [...trail, { x: Math.round(hero.x), y: Math.round(hero.y), pose, facing: hero.facing < 0 ? -1 : 1 }];
};

// Onde ele estava neste instante; null depois que chegou
const spotAt = (trail, clock) => {
  const place = Math.max(0, clock) * GHOST.rate, i = Math.floor(place), here = trail[i], next = trail[i + 1] ?? here;
  if (!here) return null;
  const share = place - i, isLeap = Math.abs(next.x - here.x) > GHOST.leap || Math.abs(next.y - here.y) > GHOST.leap;
  if (isLeap) return share < 0.5 ? here : next;
  return { ...here, x: lerp(here.x, next.x, share), y: lerp(here.y, next.y, share) };
};

// Em que segundo ele passou por "x" pela primeira vez; null se não passou
const timeTo = (trail, x) => {
  const side = Math.sign(x - trail[0].x), i = trail.findIndex((spot) => (spot.x - x) * side >= 0);
  if (i < 0) return null;
  if (i === 0) return 0;
  const before = trail[i - 1], { x: after } = trail[i];
  return (i - 1 + (x - before.x) / (after - before.x)) / GHOST.rate;
};

// O fantasma de uma fuga que começa: "best" é a trilha guardada, "rival", quem se desafiou no ranking ({ level, name, trail }), "trail",
// a que vai sendo anotada, e "gap", a última comparação
const NO_GHOST = deepFreeze({ best: null, rival: null, trail: [], gap: null });
const freshGhost = ({ id }, mode, rival = null) => ({ best: ghostShelf.read(id, mode), rival: rival?.level === id ? rival : null, trail: [], gap: null });
const chasedIn = ({ best, rival }) => rival?.trail ?? best; // contra quem se corre

// Quantos segundos o tatu está na frente (negativo) ou atrás do fantasma, a cada quarto do caminho
const compareAt = (trail, { level: { start, exit }, furthest, clock }, before) => {
  const mark = GHOST.marks.map((part) => lerp(start.x, exit.x, part)).find((x) => before < x && furthest >= x);
  const time = mark === undefined ? null : timeTo(trail, mark);
  return time === null ? null : { seconds: clock - time, age: 0 };
};

const stepGhost = (ghost, before, game, dt) => {
  const { trail, gap } = ghost, chased = chasedIn(ghost);
  const aged = gap && gap.age + dt < GHOST.gapTime ? { ...gap, age: gap.age + dt } : null;
  return { ...ghost, trail: noteSpot(trail, game), gap: (chased && compareAt(chased, game.world, before.furthest)) ?? aged };
};

const isFastest = ({ best, trail }, { clock }) => trail.length > 1 && (!best || clock < trailTime(best));
