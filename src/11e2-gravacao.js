// --- A fita ----------------------------------------------------------------------------------------------
// Os comandos de uma fuga, do primeiro passo ao último. Como a simulação anda em passos iguais e o acaso do mundo sai de uma
// semente, eles bastam para refazer a partida inteira, em qualquer tela: é o que permite conferir um recorde sem confiar em quem
// o mandou. Na memória, a fita é { seed, skills, runs, code, steps }: o que decide o mundo, cada trecho em que os comandos não
// mudaram, e o que está em curso.

const TAPE = deepFreeze({
  version: '2',   // sobe quando a física ou os mapas mudam: a fita gravada antes não se repetiria igual
  mark: '.',      // separa as partes do texto
  longest: 9000,  // trechos; fuga com mais do que isto não se guarda
  farthest: 200000, // passos: quase meia hora
});

const newSeed = () => Math.floor(Math.random() * 2 ** 31);
const blankTape = (seed, skills) => ({ seed, skills, runs: [], code: -1, steps: 0 });

// Os comandos de um passo cabem num número de 0 a 47, que vira uma letra
const codeOf = ({ move, jumpHeld, rollHeld, jumpPressed, rollPressed }) => (
  move + 1 + 3 * (Number(jumpHeld) + 2 * Number(rollHeld) + 4 * Number(jumpPressed) + 8 * Number(rollPressed))
);
const inputFrom = (code) => {
  const flags = Math.floor(code / 3);
  return {
    move: (code % 3) - 1, jumpHeld: (flags & 1) > 0, rollHeld: (flags & 2) > 0, jumpPressed: (flags & 4) > 0, rollPressed: (flags & 8) > 0,
  };
};
const CODES = 48;

// Mais um passo. Uma fuga comprida demais deixa de ser gravada (null)
const noteInput = (tape, input) => {
  if (!tape) return null;
  const code = codeOf(input);
  if (code === tape.code) return { ...tape, steps: tape.steps + 1 };
  if (tape.runs.length >= TAPE.longest) return null;
  return { ...tape, runs: tape.steps ? [...tape.runs, [tape.code, tape.steps]] : tape.runs, code, steps: 1 };
};

// A fita vira texto com tudo o que a partida precisa para se repetir, e com o resultado que ela diz ter
const packTape = (tape, { level, mode, score, clock }) => {
  if (!tape?.steps) return null;
  const skills = SKILLS.map(({ id }) => tape.skills[id] ?? 0).join(''), body = [...tape.runs, [tape.code, tape.steps]];
  const parts = [TAPE.version, level.id, mode.id, skills, tape.seed.toString(36), score, tenthsOf(clock)];
  return [...parts, body.map(([code, steps]) => SIX_BITS[code] + packNumber(steps)).join('')].join(TAPE.mark);
};

const readRuns = (body) => {
  const runs = [];
  for (let at = 0, total = 0; at < body.length;) {
    const code = SIX_BITS.indexOf(body[at]), { value: steps, next } = readNumberAt(body, at + 1);
    total += steps;
    if (code < 0 || code >= CODES || !(steps > 0) || total > TAPE.farthest) return null;
    runs.push({ input: inputFrom(code), steps });
    at = next;
  }
  return runs.length ? runs : null;
};

const isCount = (text, base = 10) => /^[0-9a-z]{1,9}$/.test(text) && Number.isInteger(parseInt(text, base));

// Devolve null se o texto não for uma fita inteira: de outra versão, de uma fase que não existe, cortada ou estragada
const unpackTape = (text) => {
  if (typeof text !== 'string') return null;
  const [version, level, mode, skills, seed, score, time, body, ...rest] = text.split(TAPE.mark);
  const isKnown = version === TAPE.version && !rest.length && EGG_STAGES.some(({ id }) => id === level) && MODES.some(({ id }) => id === mode);
  if (!isKnown || !body || ![score, time].every((part) => isCount(part)) || !isCount(seed, 36)) return null;
  const levels = [...(skills ?? '')].map(Number);
  if (levels.length !== SKILLS.length || !levels.every((step) => step >= 0 && step <= SKILL_PRICES.length)) return null;
  const runs = readRuns(body);
  return runs && {
    level, mode, runs, seed: parseInt(seed, 36), score: Number(score), time: Number(time),
    skills: Object.fromEntries(SKILLS.map(({ id }, i) => [id, levels[i]])),
  };
};

// Joga a fita de novo, do começo ao fim. "watch" vê o mundo a cada passo. Devolve o mundo em que ela acabou, e como
const playTape = ({ level, mode, skills, seed, runs }, view, watch = () => {}) => {
  let world = freshWorld({ ...EMPTY_PROFILE, mode, skills }, stageIndex(level), view, seed), ending = null;
  for (const { input, steps } of runs) {
    for (let i = 0; i < steps && !ending; i++) {
      const next = stepWorld(world, input, view, CONFIG.time.step);
      world = { ...next.world, tally: mergeTally(next.world.tally, featsOf(next.world, input, next.events)) };
      ending = next.events.find(({ type }) => type === 'escaped' || type === 'caught' || type === 'door')?.type ?? null;
      watch(world);
    }
  }
  return { world, ending };
};

// O que aconteceu de verdade na fuga de uma fita: quem confere um recorde usa só isto
const replayTape = (text, view) => {
  const tape = unpackTape(text);
  if (!tape) return null;
  const { level, mode, skills } = tape, { world, ending } = playTape(tape, view);
  const escaped = ending === 'escaped', { hero, eggs, clock, tally } = world, { score } = escaped ? withArrival(world) : world;
  return { level, mode, skills, escaped, eggs, x: hero.x, y: hero.y, tumbles: tally.tumbles ?? 0, time: tenthsOf(clock), score };
};

// O caminho de quem gravou a fita, para se correr contra ele
const trailOfTape = (text, view) => {
  const tape = unpackTape(text);
  let trail = [];
  if (tape) playTape(tape, view, (world) => { trail = noteSpot(trail, { state: STATE.PLAYING, stateTime: 1, time: world.time, world }); });
  return trail.length > 1 ? trail : null;
};

// As melhores fitas de cada fase e modo ficam no navegador: a de mais pontos e a mais rápida
const tapeShelf = (() => {
  const keyOf = (level, mode) => `${CONFIG.storage.tapes}:${level}:${mode}`, NONE = Object.freeze({ points: null, time: null });
  const read = (level, mode) => {
    const saved = storage.readJson(keyOf(level, mode));
    return saved ? { points: unpackTape(saved.points) && saved.points, time: unpackTape(saved.time) && saved.time } : NONE;
  };
  return {
    read,
    clear() {
      for (const { id } of EGG_STAGES) for (const mode of MODES) storage.remove(keyOf(id, mode.id));
    },
    keep(text) {
      const tape = unpackTape(text);
      if (!tape) return;
      const { level, mode, score, time } = tape, kept = read(level, mode), best = { points: unpackTape(kept.points), time: unpackTape(kept.time) };
      const isRicher = !best.points || score > best.points.score, isFaster = !best.time || time < best.time.time;
      if (isRicher || isFaster) storage.write(keyOf(level, mode), JSON.stringify({ points: isRicher ? text : kept.points, time: isFaster ? text : kept.time }));
    },
  };
})();
