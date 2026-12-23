// Parte do jogador "de gente" que roda dentro do jogo (veja gente.mjs). Ao contrário do robô, ele não procura a rota perfeita: olha um
// segundo e pouco à frente, escolhe o que parece melhor, aperta o botão um pouco antes ou depois da hora e às vezes erra a escolha.
globalThis.GENTE = (() => {
  const { STEP, VIEW, fieldTo } = ROBO;
  // O que uma pessoa pensa em fazer: um botão agora ou daqui a pouco, e seguir correndo
  const PLANS = [
    { name: 'corre', move: 1 },
    { name: 'pula', move: 1, jump: 0.34 },
    { name: 'pulinho', move: 1, jump: 0.05 },
    { name: 'rola', move: 1, roll: 0.6 },
    { name: 'pula logo mais', move: 1, jump: 0.34, wait: 0.16 },
    { name: 'pula depois', move: 1, jump: 0.34, wait: 0.32 },
    { name: 'para', move: 0, hold: 0.4 },
    { name: 'pula parado', move: 0, jump: 0.34, hold: 0.3 },
    { name: 'volta', move: -1, hold: 0.45 },
    { name: 'volta pulando', move: -1, jump: 0.34, hold: 0.5 },
    { name: 'desce', move: 0, roll: 0.3, hold: 0.3 },
    { name: 'rola voltando', move: -1, roll: 0.5, hold: 0.5 },
  ];
  const keysAt = ({ move, jump = 0, roll = 0, wait = 0, hold = Infinity }, t) => ({
    move: t < hold ? move : 1,
    jump: t >= wait && t < wait + jump,
    roll: t < roll,
  });
  const inputOf = (keys, before) => ({
    move: keys.move,
    jumpHeld: keys.jump,
    jumpPressed: keys.jump && !before.jump,
    rollHeld: keys.roll,
    rollPressed: keys.roll && !before.roll,
  });

  // Quanto vale um plano: o caminho que falta depois dele, mais o preço dos tropeços e do fogo perto
  const worthOf = (world, plan, before, far, horizon, step) => {
    let now = world,
      last = before,
      cost = 0;
    for (let t = 0; t < horizon; t += step) {
      const keys = keysAt(plan, t),
        { world: next, events } = stepWorld(now, inputOf(keys, last), VIEW, step);
      now = next;
      last = keys;
      if (events.some(({ type }) => type === 'escaped')) return -1e6 + t;
      if (events.some(({ type }) => type === 'caught')) return 1e6 - t;
      if (events.some(({ type }) => type === 'stumble' || type === 'burn')) cost += 200 * (1 - 0.85 * (t / horizon)); // tropeço que ainda está longe dá tempo de evitar
    }
    return far(now.hero) + cost - Math.min(120, now.hero.vx * 0.3) + (plan.move > 0 ? 0 : 100); // parar ou voltar, só se valer a pena: senão ele adia para sempre
  };

  // Quem já conhece o caminho: "points" são os lugares por onde o robô passou (até o ovo e dele até o abrigo). O valor de um lugar é o que falta andar
  // dali em diante; só se olha um pedaço à frente do que já foi feito, para ninguém cortar a volta que leva ao segredo
  const trailOf = (points) => {
    const left = new Float64Array(points.length);
    let done = 0;
    for (let i = points.length - 2; i >= 0; i--)
      left[i] = left[i + 1] + Math.hypot(points[i + 1][0] - points[i][0], points[i + 1][1] - points[i][1]);
    const away = ({ x, y }, i) => Math.hypot(x - points[i][0], y - points[i][1]);
    return {
      far: (hero) => {
        let best = Infinity;
        for (let i = Math.max(0, done - 24), last = Math.min(points.length - 1, done + 44); i <= last; i++)
          best = Math.min(best, left[i] + away(hero, i) * 1.6);
        return best;
      },
      learn: (hero) => {
        for (let i = Math.min(points.length - 1, done + 44); i > done; i--)
          if (away(hero, i) < 46) {
            done = i;
            break;
          }
      },
    };
  };

  const play = (
    index,
    {
      mode = 1,
      seed = 1,
      slip = 0.06,
      blunder = 0.06,
      rethink = 0.14,
      horizon = 1.1,
      limit = 200,
      skills = {},
      points = null,
      fire = true,
      watch = () => {},
    } = {},
  ) => {
    let state = seed * 7919;
    const rnd = () => {
      state = (state * 1103515245 + 12345) & 0x7fffffff;
      return state / 0x7fffffff;
    };
    let world = ROBO.startOf(index, { mode, skills, fire }),
      before = { move: 0, jump: false, roll: false },
      clock = 0,
      lead = Infinity;
    const {
        map,
        level: { exit },
      } = world,
      shut = map.plugs.filter(({ opens }) => opens !== 'enter' && opens !== 'event');
    const trail = points && trailOf(points),
      far = trail ? trail.far : fieldTo(map, exit.x + 20, exit.y, shut);
    const trips = [],
      chances = [];
    let plan = PLANS[0],
      since = 0,
      until = 0,
      slowest = { x: 0, from: 0, at: 0 };
    for (; clock < limit;) {
      if (since >= until) {
        const ranked = PLANS.map((choice) => ({
          choice,
          worth: worthOf(world, choice, before, far, horizon, STEP * 2),
        })).sort((a, b) => a.worth - b.worth);
        plan = ranked[rnd() < blunder ? 1 + Math.floor(rnd() * 3) : 0].choice;
        since = -rnd() * slip * 2; // demora um tico para apertar
        until = plan.jump ? plan.jump + (plan.wait ?? 0) : rethink;
      }
      watch({ clock, world, plan });
      const keys = since < 0 ? { ...before, jump: false } : keysAt(plan, since),
        { world: next, events } = stepWorld(world, inputOf(keys, before), VIEW, STEP);
      world = next;
      before = keys;
      since += STEP;
      clock += STEP;
      trail?.learn(world.hero);
      if (world.fire) lead = Math.min(lead, world.hero.x - world.fire.x);
      for (const { type } of events)
        if (type === 'stumble' || type === 'burn') trips.push(Math.round(world.hero.x));
        else if (type === 'rescue') chances.push(Math.round(world.hero.x));
      if (world.hero.x > slowest.x + 150)
        slowest = {
          ...slowest,
          x: world.hero.x,
          from: clock,
          worst: Math.max(slowest.worst ?? 0, clock - slowest.from),
          at: clock - slowest.from > (slowest.worst ?? 0) ? Math.round(world.hero.x - 75) : slowest.at,
        };
      if (events.some(({ type }) => type === 'escaped'))
        return { won: true, clock, lead, trips, x: exit.x, stall: slowest };
      if (events.some(({ type }) => type === 'caught'))
        return {
          won: false,
          clock,
          lead,
          trips,
          x: Math.round(world.hero.x),
          y: Math.round(world.hero.y),
          stall: slowest,
        };
    }
    return {
      won: false,
      lost: true,
      clock,
      lead,
      trips,
      x: Math.round(world.hero.x),
      y: Math.round(world.hero.y),
      stall: slowest,
    };
  };
  return { play, PLANS, trailOf };
})();
