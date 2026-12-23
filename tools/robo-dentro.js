// Parte do robô que roda dentro do jogo (veja robo.mjs). Procura, com a física de verdade, um jeito de ir de um lugar a outro.
globalThis.ROBO = (() => {
  const STEP = 1 / 120,
    idle = { move: 0, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false };
  // Jogadas: o que fica apertado e por quanto tempo. "tap" solta o pulo logo; as outras seguram até o fim
  const MOVES = [
    { name: 'direita', move: 1, time: 0.15 },
    { name: 'esquerda', move: -1, time: 0.15 },
    { name: 'espera', move: 0, time: 0.15 },
    { name: 'pulo-direita', move: 1, jump: true, time: 0.36 },
    { name: 'pulo-esquerda', move: -1, jump: true, time: 0.36 },
    { name: 'pulo', move: 0, jump: true, time: 0.36 },
    { name: 'pulinho-direita', move: 1, jump: true, tap: 0.05, time: 0.24 },
    { name: 'pulinho-esquerda', move: -1, jump: true, tap: 0.05, time: 0.24 },
    { name: 'rola-direita', move: 1, roll: true, time: 0.15 },
    { name: 'rola-esquerda', move: -1, roll: true, time: 0.15 },
    { name: 'abaixa', move: 0, roll: true, time: 0.15 },
  ];
  const VIEW = createView(1280, 720, 1);
  const USELESS = new Set(['treat', 'decor', 'sign', 'lamp', 'curtain']);

  // Uma jogada inteira. Devolve null se o fogo alcançou; "won" se chegou ao alvo no caminho
  const play = (node, kind, goal) => {
    const { move, jump, roll, tap = Infinity, time } = MOVES[kind];
    let { world } = node,
      lead = node.lead;
    for (let i = 0, count = Math.round(time / STEP); i < count; i++) {
      const input = {
        move,
        jumpPressed: Boolean(jump && i === 0),
        jumpHeld: Boolean(jump && i * STEP < tap),
        rollPressed: Boolean(roll && i === 0 && !node.rolls),
        rollHeld: Boolean(roll),
      };
      const { world: next, events } = stepWorld(world, input, VIEW, STEP);
      world = next;
      if (world.fire) lead = Math.min(lead, world.hero.x - world.fire.x);
      if (events.some(({ type }) => type === 'caught' || type === 'rescue')) return null;
      if (goal.done(world, events)) return { world, lead, won: true, steps: i + 1 };
      if (events.some(({ type }) => type === 'escaped')) return null; // a fase acabou e o alvo não era o abrigo
    }
    return { world, lead, won: false, steps: 0 };
  };

  const keyOf = ({ world: { hero, opened, signals, eggs }, rolls }, fine) => {
    const speed = Math.round(hero.vx / (fine ? 90 : 170)),
      rise = hero.grounded ? 0 : hero.vy > 90 ? 1 : hero.vy < -260 ? 3 : 2;
    const flags =
      (hero.grounded ? 1 : 0) |
      (hero.climbing ? 2 : 0) |
      (hero.wet ? 4 : 0) |
      (hero.vine ? 8 : 0) |
      (hero.rolling || hero.fastFalling ? 16 : 0) |
      (rolls ? 32 : 0) |
      (hero.digging > 0.2 ? 64 : 0) |
      (hero.digging > 0.4 ? 128 : 0);
    return `${Math.round(hero.x / (fine ? 14 : 22))},${Math.round(hero.y / (fine ? 10 : 16))},${speed},${rise},${flags},${Object.keys(opened).length},${Object.keys(signals).length},${eggs.length}`;
  };

  // Distância pelo vão livre até o alvo, em células de 8 px: guia a busca por dentro das grutas
  const CELL = 8;
  const fieldTo = (map, x, y, shut) => fieldToAll(map, [[x, y]], shut);
  // "shut" são remendos fechados, que também contam como parede
  const fieldToAll = (map, points, shut = []) => {
    const columns = Math.ceil(map.length / CELL),
      low = map.bottom,
      rows = Math.ceil((map.top + 500 - low) / CELL),
      free = new Uint8Array(columns * rows).fill(1),
      far = new Float32Array(columns * rows).fill(1e9);
    for (let c = 0; c < columns; c++) {
      const at = Math.min(map.length - 1, c * CELL + 8);
      for (let i = map.start[at]; i < map.start[at + 1]; i++)
        for (
          let r = Math.max(0, Math.ceil((map.bases[i] - low - 6) / CELL));
          r < rows && low + r * CELL + CELL - 6 <= map.tops[i];
          r++
        )
          free[r * columns + c] = 0;
      for (const { x: left, width, tops, bases } of shut)
        if (at >= left && at < left + width)
          for (
            let r = Math.max(0, Math.ceil((bases[at - left] - low - 6) / CELL));
            r < rows && low + r * CELL + CELL - 6 <= tops[at - left];
            r++
          )
            free[r * columns + c] = 0;
    }
    const cellAt = (x, y) =>
      clamp(Math.floor((y + 8 - low) / CELL), 0, rows - 1) * columns + clamp(Math.floor(x / CELL), 0, columns - 1);
    const rings = [[...new Set(points.map(([x, y]) => cellAt(x, y)))]];
    rings[0].forEach((at) => {
      far[at] = 0;
    });
    for (let d = 0; d < rings.length; d++)
      for (const at of rings[d] ?? []) {
        if (far[at] < d / 2 - 0.01) continue;
        const c = at % columns,
          r = (at - c) / columns;
        for (let dc = -1; dc <= 1; dc++)
          for (let dr = -1; dr <= 1; dr++) {
            const nc = c + dc,
              nr = r + dr,
              next = nr * columns + nc,
              cost = far[at] + (dc && dr ? 1.5 : 1) + (free[next] ? 0 : 12);
            if ((!dc && !dr) || nc < 0 || nr < 0 || nc >= columns || nr >= rows || cost >= far[next]) continue;
            far[next] = cost;
            (rings[Math.round(cost * 2)] ??= []).push(next);
          }
      }
    return (hero) =>
      far[
        clamp(Math.floor((hero.y + 8 - low) / CELL), 0, rows - 1) * columns +
          clamp(Math.floor(hero.x / CELL), 0, columns - 1)
      ] * CELL;
  };

  const createHeap = () => {
    const list = [];
    const swap = (i, j) => {
      [list[i], list[j]] = [list[j], list[i]];
    };
    return {
      size: () => list.length,
      push(item) {
        let i = list.push(item) - 1;
        while (i > 0 && list[(i - 1) >> 1].rank > list[i].rank) {
          swap(i, (i - 1) >> 1);
          i = (i - 1) >> 1;
        }
      },
      pop() {
        const first = list[0],
          last = list.pop();
        if (list.length) {
          list[0] = last;
          for (let i = 0; ;) {
            const l = i * 2 + 1,
              r = l + 1;
            let least = i;
            if (l < list.length && list[l].rank < list[least].rank) least = l;
            if (r < list.length && list[r].rank < list[least].rank) least = r;
            if (least === i) break;
            swap(i, least);
            i = least;
          }
        }
        return first;
      },
    };
  };

  const routeOf = (node) => {
    const route = [];
    for (let at = node; at.parent; at = at.parent) route.push([at.kind, at.steps]);
    return route.reverse();
  };

  // Busca guiada. "greed" maior acha mais depressa, com um caminho um pouco pior
  const search = (start, goal, { most = 40000, greed = 1.6, fine = false, budget = 25000 } = {}) => {
    const began = __now();
    const heap = createHeap(),
      best = new Map(),
      estimate = (world) => (goal.far(world.hero) / 270) * greed;
    const root = {
      world: start.world,
      time: 0,
      lead: start.lead ?? Infinity,
      rolls: start.rolls ?? false,
      parent: null,
    };
    heap.push({ ...root, rank: estimate(root.world) });
    best.set(keyOf(root, fine), 0);
    let tried = 0,
      nearest = { far: Infinity, x: 0, y: 0 };
    while (heap.size() && tried < most && __now() - began < budget) {
      const node = heap.pop();
      if (best.get(keyOf(node, fine)) < node.time - 1e-9) continue;
      tried++;
      const far = goal.far(node.world.hero);
      if (far < nearest.far)
        nearest = {
          far,
          x: Math.round(node.world.hero.x),
          y: Math.round(node.world.hero.y),
          time: +node.time.toFixed(1),
        };
      for (let kind = 0; kind < MOVES.length; kind++) {
        const result = play(node, kind, goal);
        if (!result) continue;
        const next = {
          world: result.world,
          lead: result.lead,
          time: node.time + (result.steps ? result.steps * STEP : MOVES[kind].time),
          rolls: Boolean(MOVES[kind].roll),
          parent: node,
          kind,
          steps: result.steps,
        };
        if (result.won) return { found: true, node: next, tried };
        const key = keyOf(next, fine),
          known = best.get(key);
        if (known !== undefined && known <= next.time) continue;
        best.set(key, next.time);
        heap.push({ ...next, rank: next.time + estimate(next.world) });
      }
    }
    return { found: false, tried, nearest, gaveUp: heap.size() > 0 };
  };

  const startOf = (index, { mode = 1, skills = {}, fire = true, keep = false } = {}) => {
    const level = levelAt(index),
      world = createWorld(level, VIEW, abilitiesFrom(skills), MODES[mode]);
    return {
      ...world,
      items: keep ? world.items : world.items.filter(({ kind }) => !USELESS.has(kind)),
      ...(fire ? {} : { fire: null }),
    };
  };
  const eggGoal = (world, secret) => {
    const egg = world.items.find((item) => item.kind === 'secret' && item.secret === secret);
    return { far: fieldTo(world.map, egg.x + 10, egg.height), done: ({ eggs }) => eggs.includes(secret) };
  };
  // Um ponto do caminho vale com o tatu em cima dele ou logo acima. Abaixo, só na água: quem passa caindo ao lado de um pilar não chegou
  const pointGoal = (world, [x, y]) => ({
    far: fieldTo(world.map, x, y),
    done: ({ hero }) => Math.abs(hero.x - x) < 44 && hero.y < y + 44 && hero.y > y - (hero.wet ? 44 : 16),
  });
  const exitGoal = ({ map, level: { exit } }) => ({
    far: fieldTo(map, exit.x + 20, exit.y),
    done: (_, events) => events.some(({ type }) => type === 'escaped'),
  });

  const report = (legs, startWorld) => {
    const last = legs.at(-1);
    return {
      found: last.found,
      tried: legs.reduce((sum, { tried }) => sum + tried, 0),
      gaveUp: last.gaveUp,
      nearest: last.nearest,
      leg: legs.length,
      time: +legs.reduce((sum, { node }) => sum + (node?.time ?? 0), 0).toFixed(1),
      lead: last.node ? Math.round(last.node.lead) : null,
      route: legs.filter(({ node }) => node).flatMap(({ node }) => routeOf(node)),
      stumbles: last.node?.world.tally.stumbles ?? 0,
    };
  };

  // Caminho até o abrigo passando, na ordem, pelos ovos pedidos (o número deles) ou por pontos do mapa ([x, altura])
  const travel = (index, eggs = [], options = {}) => {
    const first = startOf(index, options),
      legs = [];
    let from = { world: first, lead: Infinity };
    for (const goal of [
      ...eggs.map((stop) => (Array.isArray(stop) ? pointGoal(first, stop) : eggGoal(first, stop))),
      ...(first.level.exit ? [exitGoal(first)] : []),
    ]) {
      let leg = search(from, goal, options);
      if (!leg.found && !options.quick)
        leg = { ...search(from, goal, { ...options, fine: true, most: (options.most ?? 40000) * 1.5 }), again: true };
      legs.push(leg);
      if (!leg.found) break;
      from = { world: leg.node.world, lead: leg.node.lead, rolls: leg.node.rolls };
    }
    return report(legs, first);
  };

  // Procura armadilhas sem saída. Põe o tatu parado em cada chão do mapa e vê se dali ele consegue voltar a um caminho que
  // chega ao abrigo. O que falha é testado de novo com os remendos abertos; se falhar também, e o robô souber chegar lá, é armadilha
  const traps = (index, routes, { every = 70, budget = 55000 } = {}) => {
    const began = __now(),
      first = startOf(index, { fire: false }),
      { map } = first,
      shut = map.plugs.filter(({ opens }) => opens !== 'enter');
    const isResting = ({ grounded, wet, vine, climbing }) => grounded || wet || vine || climbing,
      cell = ({ x, y }) => `${Math.round(x / 24)},${Math.round(y / 20)}`;
    const safe = new Set(),
      points = [];
    const learn = (world) => {
      if (isResting(world.hero) && !safe.has(cell(world.hero))) {
        safe.add(cell(world.hero));
        points.push([world.hero.x, world.hero.y]);
      }
    };
    const replay = (world, route, visit) => {
      let now = world,
        rolls = false;
      for (const [kind, steps] of route) {
        const { move, jump, roll, tap = Infinity, time } = MOVES[kind];
        for (let i = 0, count = steps || Math.round(time / STEP); i < count; i++) {
          now = stepWorld(
            now,
            {
              move,
              jumpPressed: Boolean(jump && i === 0),
              jumpHeld: Boolean(jump && i * STEP < tap),
              rollPressed: Boolean(roll && i === 0 && !rolls),
              rollHeld: Boolean(roll),
            },
            VIEW,
            STEP,
          ).world;
          visit(now);
        }
        rolls = Boolean(roll);
      }
      return now;
    };
    routes.forEach(({ route, mode }) => replay(startOf(index, { mode }), route, learn));
    const probes = [];
    for (let x = 24; x < Math.min(map.length - 12, (first.level.exit?.x ?? Infinity) + 40); x += every) {
      for (let i = map.start[x]; i < map.start[x + 1]; i++)
        if ((i > map.start[x] ? map.bases[i - 1] : Infinity) - map.tops[i] > 32) probes.push([x, map.tops[i]]);
      for (let i = map.ledgeStart[x]; i < map.ledgeStart[x + 1]; i++) probes.push([x, map.ledgeTops[i]]);
    }
    const stuck = [];
    let done = 0,
      skipped = 0;
    let far = fieldToAll(map, points),
      known = points.length;
    const { exit } = first.level,
      isHome = ([x, y]) => exit && x >= exit.x && Math.abs(y - exit.y) < 80; // ali a fase já terminou
    for (const [x, y] of probes.filter((probe) => !isHome(probe))) {
      if (__now() - began > budget) {
        skipped = probes.filter((probe) => !isHome(probe)).length - done;
        break;
      }
      done++;
      const hero = { ...createHero(), x, y };
      if (safe.has(cell(hero))) continue;
      if (points.length > known + 12) {
        far = fieldToAll(map, points);
        known = points.length;
      }
      const goal = { far, done: ({ hero: now }) => isResting(now) && safe.has(cell(now)) };
      const stand = { ...first, hero, camera: createCamera(hero, VIEW, map) },
        open = { ...stand, opened: Object.fromEntries(shut.map(({ id }) => [id, 0])) };
      const way = [stand, ...(shut.length ? [open] : [])]
        .map((world) => [world, search({ world }, goal, { most: 700, budget: 2500 })])
        .find(([, leg]) => leg.found);
      if (way) replay(way[0], routeOf(way[1].node), learn);
      else stuck.push([x, Math.round(y)]);
    }
    const groups = []; // junta os vizinhos
    for (const [x, y] of stuck) {
      const near = groups.find((group) =>
        group.some(([gx, gy]) => Math.abs(gx - x) <= every * 1.5 && Math.abs(gy - y) < 90),
      );
      if (near) near.push([x, y]);
      else groups.push([[x, y]]);
    }
    const spots = groups.map((group) => {
      const [x, y] = group[group.length >> 1],
        left = Math.min(...group.map(([at]) => at)),
        right = Math.max(...group.map(([at]) => at));
      if (__now() - began > budget + 20000) return { x, y, left, right, reached: null };
      const goal = {
        far: fieldTo(map, x, y),
        done: ({ hero: now }) => isResting(now) && Math.abs(now.x - x) < 30 && Math.abs(now.y - y) < 24,
      };
      return { x, y, left, right, reached: search({ world: first }, goal, { most: 6000, budget: 6000 }).found };
    });
    return { probes: done, skipped, spots };
  };

  // Refaz uma rota, com todos os itens no lugar. "visit" recebe o mundo a cada passo e o comando daquele passo
  const replayRoute = (world, route, visit) => {
    let now = world,
      rolls = false;
    for (const [kind, steps] of route) {
      const { move, jump, roll, tap = Infinity, time } = MOVES[kind];
      for (let i = 0, count = steps || Math.round(time / STEP); i < count; i++) {
        const input = {
          move,
          jumpPressed: Boolean(jump && i === 0),
          jumpHeld: Boolean(jump && i * STEP < tap),
          rollPressed: Boolean(roll && i === 0 && !rolls),
          rollHeld: Boolean(roll),
        };
        now = stepWorld(now, input, VIEW, STEP).world;
        visit(now, input);
      }
      rolls = Boolean(roll);
    }
    return now;
  };
  // Pontos por onde a rota passa, um a cada "every" passos
  const path = (index, mode, route, every = 8) => {
    const points = [];
    let n = 0;
    replayRoute(startOf(index, { mode }), route, ({ hero }) => {
      if (n++ % every === 0) points.push([hero.x, hero.y]);
    });
    return points;
  };
  // Os comandos da rota, passo a passo, para o filme
  const inputs = (route) => {
    const list = [];
    let rolls = false;
    for (const [kind, steps] of route) {
      const { move, jump, roll, tap = Infinity, time } = MOVES[kind];
      for (let i = 0, count = steps || Math.round(time / STEP); i < count; i++)
        list.push({
          move,
          jumpPressed: Boolean(jump && i === 0),
          jumpHeld: Boolean(jump && i * STEP < tap),
          rollPressed: Boolean(roll && i === 0 && !rolls),
          rollHeld: Boolean(roll),
        });
      rolls = Boolean(roll);
    }
    return list;
  };

  return { travel, traps, path, inputs, fieldTo, MOVES, STEP, VIEW, startOf };
})();
