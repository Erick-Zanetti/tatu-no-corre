// --- Engenhocas dos mapas -----------------------------------------------------------------------------
// Cada uma é uma entrada desta tabela, com tudo o que lhe diz respeito:
//   create  (ficha, terreno) > o item            step   (item, mundo, dt) > o item um passo depois, ou { item, events }
//                                                       quando aconteceu alguma coisa (item null: ele sumiu)
//   boxes   (item) > caixas de contato           touch  (tatu, item, mundo) > o que muda quando encosta (veja CONTACTS)
//   solid   (item) > o pedaço que segura gente, ou null        draw   (tela, item, palco) > desenha (seção 12)
// O mundo que elas recebem traz { hero, ground, abilities, time, signals, fire } e, em "touch", também "dt". Em "signals" ficam os
// avisos já dados na fase, com a hora de cada um: uma engenhoca com "waits" dorme até o aviso desse nome.

const isStandingOn = (hero, item) => (
  hero.grounded && Math.abs(hero.y - item.height) < 5 && hero.x > item.x - BODY.foot && hero.x < item.x + item.width + BODY.foot
);
const heard = ({ waits }, signals) => !waits || signals[waits] !== undefined;
// Quem espera um aviso só acorda com ele; quem não espera nenhum, com o tatu por perto
const isRoused = (item, signals, isNear) => (item.waits ? heard(item, signals) : isNear);
const centerX = ({ x, width }) => x + width / 2;

// Coisa que rola ou despenca pelo chão: anda, cai na beirada e sobe degrau
const tumble = (item, ground, vx, dt) => {
  const x = item.x + vx * dt, middle = x + item.width / 2, floor = floorAt(ground, middle, item.height + 14);
  const vy = item.vy - 1100 * dt, height = item.height + vy * dt;
  return height <= floor ? { ...item, x, height: floor, vy: 0, grounded: true } : { ...item, x, height, vy, grounded: false };
};

// Quique em cima de uma coisa do mapa, que o joga para o alto com a força dela
const bounceOn = (hero, item, ground) => ({
  hero: { ...hero, ...freed, y: liftTo(ground, hero, item.height + item.tall), vy: item.power, leapFrom: -Infinity },
  tally: { bounces: 1 }, events: [{ type: 'bounce', skin: item.skin ?? item.kind }],
});

const between = ({ from, to, period, phase }, time) => {
  const t = (1 - Exact.cos((time / period + phase) * Math.PI * 2)) / 2;
  return [lerp(from[0], to[0], t), lerp(from[1], to[1], t)];
};

const GADGETS = {
  // Piso que esfarela: treme "hold" segundos com o tatu em cima, cai e volta depois de "back" segundos
  crumble: {
    create: ({ x, y, width = 48, skin = 'pedra', hold = 0.5, back = 3.5 }) => (
      { x, width, height: y, home: y, skin, hold, back, shaking: 0, gone: 0, vy: 0 }
    ),
    solid: ({ gone, x, width, height }) => (gone > 0 ? null : { x, width, top: height, through: true }),
    step: (item, { hero }, dt) => {
      if (item.gone > item.back) return { ...item, gone: 0, shaking: 0, height: item.home, vy: 0 };
      if (item.gone > 0) return { ...item, gone: item.gone + dt, vy: item.vy - 900 * dt, height: item.height + item.vy * dt };
      const shaking = item.shaking > 0 || isStandingOn(hero, item) ? item.shaking + dt : 0;
      return shaking > item.hold ? { ...item, shaking, gone: dt } : { ...item, shaking };
    },
  },

  // Folha d'água, tora boiando: afunda devagar com o peso, até "sinks" px, e volta à tona. Com "rides", acompanha o nível do
  // líquido em que está, e sobe com ele
  float: {
    create: ({ x, y, width = 56, skin = 'folha', sinks = 46, pace = 24, rides = false }) => (
      { x, width, height: y, home: y, skin, sinks, pace, rides, depth: 0, age: 0 }
    ),
    solid: ({ x, width, height }) => ({ x, width, top: height, through: true }),
    step: (item, { hero, ground }, dt) => {
      const isLoaded = isStandingOn(hero, item), depth = approach(item.depth, isLoaded ? item.sinks : 0, (isLoaded ? item.pace : 46) * dt);
      const home = item.rides ? ground.pools.find((pool) => covers(pool, centerX(item)))?.level ?? item.home : item.home;
      return { ...item, home, depth, age: item.age + dt, height: home - depth };
    },
  },

  // Plataforma que vai e vem entre dois pontos. "dips" [à tona, embaixo] faz mergulhar de tempos em tempos, como jacaré
  mover: {
    create: ({ x, y, to = [x, y], width = 56, period = 4, phase = 0, skin = 'tora', dips = null, dive = 40 }) => (
      { x, width, height: y, from: [x, y], to, period, phase, skin, dips, dive, sunk: 0, vx: 0 }
    ),
    solid: ({ x, width, height, vx }) => ({ x, width, top: height, through: true, vx }),
    step: (item, { time }, dt) => {
      const [x, y] = between(item, time), [before] = between(item, time - dt);
      const [up, down] = item.dips ?? [1, 0], isDown = item.dips && (time + item.phase * (up + down)) % (up + down) > up;
      const sunk = approach(item.sunk, isDown ? item.dive : 0, 60 * dt);
      return { ...item, x, height: y - sunk, sunk, vx: dt > 0 ? (x - before) / dt : 0, age: time };
    },
  },

  // Elevador: só anda com o tatu em cima, de (x, y) até "to", e volta sozinho "back" segundos depois que ele desce
  lift: {
    create: ({ x, y, to, width = 56, speed = 90, back = 1.2, skin = 'tabua' }) => (
      { x, width, height: y, from: [x, y], to, speed, back, skin, along: 0, idle: 0, vx: 0 }
    ),
    solid: ({ x, width, height, vx }) => ({ x, width, top: height, through: true, vx }),
    step: (item, { hero }, dt) => {
      const isLoaded = isStandingOn(hero, item), idle = isLoaded ? 0 : item.idle + dt;
      const span = Exact.hypot(item.to[0] - item.from[0], item.to[1] - item.from[1]);
      const goal = isLoaded ? 1 : idle > item.back ? 0 : item.along, along = approach(item.along, goal, (item.speed / span) * dt);
      const x = lerp(item.from[0], item.to[0], along);
      return { ...item, idle, along, x, height: lerp(item.from[1], item.to[1], along), vx: dt > 0 ? (x - item.x) / dt : 0 };
    },
  },

  // Coisa que despenca: estalactite, bloco, bomba de lava. Treme "warn" segundos antes, para dar tempo de sair. Com "stays", fica
  // no chão e vira passagem; com "every", volta para o alto tantos segundos depois, e cai de novo se o tatu ainda estiver perto
  faller: {
    create: ({ x, y, width = 22, tall = 34, skin = 'estalactite', near = 80, warn = 1.1, stays = false, waits = null, every = 0 }) => (
      { x: x - width / 2, width, tall, height: y, home: y, skin, near, warn, stays, waits, every, state: 'idle', clock: 0, vy: 0 }
    ),
    solid: ({ state, stays, x, width, height, tall }) => (state === 'landed' && stays ? { x, width, top: height + tall, through: true } : null),
    boxes: ({ state, x, width, height, tall }) => (state === 'fall' ? [{ x: x + 3, y: -height - tall * 0.8, width: width - 6, height: tall * 0.8 }] : []),
    step: (item, { hero, ground, signals }, dt) => {
      if (item.state === 'landed') return item;
      const clock = item.clock + dt;
      if (item.state === 'gone') return clock > item.every ? { ...item, state: 'idle', clock: 0, height: item.home, vy: 0 } : { ...item, clock };
      if (item.state === 'idle') {
        const isNear = Math.abs(hero.x - centerX(item)) < item.near && hero.y < item.height;
        return isRoused(item, signals, isNear) ? { ...item, state: 'warn', clock: 0 } : item;
      }
      if (item.state === 'warn') return clock > item.warn ? { ...item, state: 'fall', clock: 0 } : { ...item, clock };
      const vy = item.vy - 950 * dt, height = item.height + vy * dt;
      const floor = Math.max(...[0.1, 0.5, 0.9].map((part) => floorAt(ground, item.x + item.width * part, item.height + 2)));
      if (height > floor) return { ...item, clock, vy, height };
      return {
        item: item.stays || item.every ? { ...item, height: floor, vy: 0, clock: 0, state: item.stays ? 'landed' : 'gone' } : null,
        events: [{ type: 'crash', at: { x: centerX(item), y: floor }, skin: item.skin }],
      };
    },
    touch: (hero, item, { abilities }) => stumbleOver(hero, abilities),
  },

  // Árvore que tomba e vira ponte. Range "warn" segundos quando o tatu chega a "near" px dela, ou com o aviso, e cai para o lado
  // "toward". Caída, é uma plataforma fina que vai do pé até "tall" px adiante. Não machuca ninguém
  topple: {
    create: ({ x, on, tall = 150, toward = 1, near = 150, warn = 0.8, time = 0.9, waits = null, skin = 'arvore' }, ground) => ({
      x: toward > 0 ? x : x - tall, width: tall, foot: x, tall, toward, near, warn, time, waits, skin,
      height: standHeight(ground, { x, on }), state: 'up', clock: 0, lean: 0,
    }),
    solid: ({ state, x, width, height }) => (state === 'down' ? { x, width, top: height + 6, through: true } : null),
    step: (item, { hero, signals }, dt) => {
      if (item.state === 'down') return item;
      const clock = item.clock + dt;
      if (item.state === 'up') {
        const isNear = Math.abs(hero.x - item.foot) < item.near && Math.abs(hero.y - item.height) < 260;
        return isRoused(item, signals, isNear) ? { ...item, state: 'warn', clock: 0 } : item;
      }
      if (item.state === 'warn') return clock > item.warn ? { ...item, state: 'fall', clock: 0 } : { ...item, clock, lean: Exact.sin(clock * 40) * 0.012 };
      const share = Math.min(1, clock / item.time), lean = share * share * (0.6 + 0.4 * share); // 0 em pé, 1 deitada: começa devagar
      if (lean < 1) return { ...item, clock, lean };
      const crown = { x: item.foot + item.toward * item.tall * 0.8, y: item.height + 6 };
      return { item: { ...item, state: 'down', lean: 1, clock: 0 }, events: [{ type: 'crash', at: crown, skin: item.skin }] };
    },
  },

  // Bicho que vai e vem entre "x" e "to", no chão ou, com "fly", no ar, ondulando "wave" px. "frames" são os desenhos dele.
  // Em "mood": 'bravo' derruba quem encosta; 'mola' joga para cima quem cai em cima dele e só atrapalha de lado; 'manso' não faz
  // nada. Enrolado, o casco protege de todos
  critter: {
    create: ({ x, to = x, on, up = 0, frames, rate = 7, speed = 60, fly = false, wave = 0, pace = 2, mood = 'bravo', power = 520 }, ground) => {
      const { width, height: tall } = SPRITES[frames[0]], height = standHeight(ground, { x, on, up });
      return {
        x: x - width / 2, width, tall, height, base: height, from: Math.min(x, to), to: Math.max(x, to), toward: to >= x ? 1 : -1,
        frames, rate, speed, fly, wave, pace, mood, power, age: 0,
      };
    },
    boxes: ({ mood, x, width, height, tall }) => (
      mood === 'manso' ? [] : [{ x: x + width * 0.18, y: -height - tall * 0.8, width: width * 0.64, height: tall * 0.72 }]
    ),
    step: (item, { ground }, dt) => {
      const age = item.age + dt, middle = centerX(item), toward = middle > item.to ? -1 : middle < item.from ? 1 : item.toward;
      const x = item.from === item.to ? item.x : item.x + toward * item.speed * dt;
      const height = item.fly ? item.base + Exact.sin(age * item.pace) * item.wave : floorAt(ground, x + item.width / 2, item.height + 14);
      return { ...item, age, toward, x, height };
    },
    touch: (hero, item, { abilities, ground }) => {
      const isOnTop = !hero.grounded && hero.vy < 0 && hero.y > item.height + item.tall * 0.45;
      if (item.mood === 'mola' && isOnTop) return bounceOn(hero, item, ground);
      if (isCurled(hero) || hero.vy > 0) return {};
      return item.mood === 'bravo' ? stumbleOver(hero, abilities) : bumpInto(hero);
    },
  },

  // Pedra que desce rolando quando o tatu chega perto, ou quando ouve o aviso. Dá para pular por cima ou ir em cima dela
  boulder: {
    create: ({ x, on, size = 34, toward = -1, near = 260, waits = null, speed = 170 }, ground) => (
      { x: x - size / 2, width: size, height: standHeight(ground, { x, on }), size, toward, near, waits, speed, vx: 0, vy: 0, spin: 0, awake: false }
    ),
    boxes: ({ x, height, size }) => [{ x: x + 4, y: -height - size + 4, width: size - 8, height: size - 6 }],
    step: (item, { hero, ground, signals }, dt) => {
      const awake = item.awake || isRoused(item, signals, Math.abs(hero.x - centerX(item)) < item.near);
      if (!awake) return item;
      const slope = slopeAt(ground, centerX(item), item.height);
      const vx = clamp(approach(item.vx, item.toward * item.speed, 260 * dt) - slope * 620 * dt, -330, 330);
      const wall = wallAt(ground, centerX(item) + Math.sign(vx) * (item.size / 2 + 1), item.height + 16, item.height + item.size);
      if (wall) {
        const opened = wall.plug?.opens === 'roll' ? [{ type: 'open', plug: wall.plug.id }] : [];
        return { item: null, events: [{ type: 'crash', at: { x: centerX(item), y: item.height + 12 }, skin: 'pedra' }, ...opened] };
      }
      return { ...tumble(item, ground, vx, dt), awake, vx, spin: item.spin + (vx / (item.size / 2)) * dt };
    },
    touch: (hero, item, { abilities, ground }) => {
      const isOnTop = hero.vy < 0 && hero.y > item.height + item.size * 0.6;
      if (!isOnTop) return stumbleOver(hero, abilities);
      const y = liftTo(ground, hero, item.height + item.size);
      return { hero: { ...hero, y, vy: 420, fastFalling: false, grounded: false, leapFrom: -Infinity }, events: [{ type: 'bounce', skin: 'pedra' }] };
    },
  },

  // Jato que sai do chão: "every" segundos entre um e outro, "blows" segundos soprando. Leva o tatu até "tall" px de altura
  geyser: {
    create: ({ x, on, width = 34, tall = 150, every = 3, blows = 1.4, phase = 0, skin = 'agua' }, ground) => (
      { x: x - width / 2, width, tall, every, blows, phase, skin, height: standHeight(ground, { x, on }), age: 0, blowing: blows >= every }
    ),
    boxes: ({ blowing, x, width, height, tall }) => (blowing ? [{ x, y: -height - tall, width, height: tall }] : []),
    step: (item, { time }) => {
      const moment = (time + item.phase) % item.every, blowing = item.blows >= item.every || moment < item.blows;
      const next = { ...item, age: time, moment, blowing };
      return blowing && !item.blowing ? { item: next, events: [{ type: 'gush', at: { x: centerX(item), y: item.height }, skin: item.skin }] } : next;
    },
    touch: (hero, item) => {
      const left = clamp((item.height + item.tall - hero.y) / item.tall, 0, 1), vy = Math.max(hero.vy, 120 + 400 * Math.sqrt(left));
      return { hero: { ...hero, ...freed, fastFalling: hero.fastFalling, rolling: hero.rolling, vy, leapFrom: -Infinity } };
    },
  },

  // Ventania num pedaço do mapa: "push" empurra para o lado e "lift", para cima (px/s²)
  gust: {
    create: ({ x, y, width, tall, push = 0, lift = 0, every = 1, blows = 1, phase = 0 }) => (
      { x, width, height: y, tall, push, lift, every, blows, phase, blowing: true }
    ),
    boxes: ({ blowing, x, width, height, tall }) => (blowing ? [{ x, y: -height - tall, width, height: tall }] : []),
    step: (item, { time }) => ({ ...item, age: time, blowing: (time + item.phase) % item.every < item.blows }),
    touch: (hero, { push, lift }, { dt }) => (
      { hero: { ...hero, vx: hero.vx + push * (hero.grounded ? 0.45 : 1) * dt, vy: hero.grounded ? hero.vy : Math.min(330, hero.vy + lift * dt) } }
    ),
  },

  // O que faz quicar: cogumelo, bromélia-tanque, folha dura. "power" é a velocidade para cima e "aim", a que ele dá para o lado
  bouncer: {
    create: ({ x, on, up = 0, width = 40, tall = 18, power = 640, aim = null, skin = 'cogumelo' }, ground) => (
      { x: x - width / 2, width, tall, power, aim, skin, height: standHeight(ground, { x, on, up }), squash: 0 }
    ),
    boxes: ({ x, width, height, tall }) => [{ x: x + 2, y: -height - tall, width: width - 4, height: tall }],
    step: (item, _, dt) => ({ ...item, squash: Math.max(0, item.squash - dt) }),
    touch: (hero, item, { ground }) => (
      hero.vy < 0 && hero.y > item.height + item.tall * 0.4
        ? { ...bounceOn({ ...hero, vx: item.aim ?? hero.vx }, item, ground), item: { ...item, squash: 0.25 } }
        : {}
    ),
  },

  // Foguinho no chão: queima quem passa em pé. Enrolado, o casco protege, a não ser que ele seja "fierce". Com "every" e "blows",
  // acende e apaga, como um maçarico, e avisa 0,6 s antes com uma chama baixa. O aviso de nome "out" o apaga de vez
  flame: {
    create: ({ x, on, up = 0, width = 26, tall = 26, every = 1, blows = 1, phase = 0, fierce = false, out = null, skin = 'fogo' }, ground) => (
      { x: x - width / 2, width, tall, every, blows, phase, fierce, out, skin, height: standHeight(ground, { x, on, up }), age: random(0, 1), heat: 1 }
    ),
    boxes: ({ x, width, height, tall, heat }) => (heat > 0.6 ? [{ x: x + 4, y: -height - tall * 0.7, width: width - 8, height: tall * 0.7 }] : []),
    step: (item, { time, signals }, dt) => {
      const isOut = item.out && signals[item.out] !== undefined;
      if (isOut) return item.heat > 0 ? { ...item, age: item.age + dt, heat: approach(item.heat, 0, dt * 2) } : { item: null, events: [] };
      const moment = (time + item.phase) % item.every, isLit = item.blows >= item.every || moment < item.blows, isWarning = item.every - moment < 0.6;
      return { ...item, age: item.age + dt, heat: approach(item.heat, isLit ? 1 : isWarning ? 0.35 : 0, dt * 6) };
    },
    touch: (hero, item, { abilities }) => (isCurled(hero) && !item.fierce ? {} : stumbleOver(hero, abilities, 'burn')),
  },

  // Luz no escuro: cristal, cupinzeiro luminoso, vaga-lumes. Com "wakes", só acende quando o tatu passa
  lamp: {
    create: ({ x, y, on, up = 0, radius = 70, skin = 'cristal', wakes = false }, ground) => (
      { x: x - 10, width: 20, height: y ?? standHeight(ground, { x, on, up }), radius, skin, lit: wakes ? 0 : 1, age: random(0, 6) }
    ),
    step: (item, { hero }, dt) => {
      const isNear = Exact.hypot(hero.x - centerX(item), hero.y - item.height) < 80;
      return { ...item, age: item.age + dt, lit: item.lit > 0 || isNear ? Math.min(1, item.lit + dt * 2.5) : 0 };
    },
  },

  // Área invisível que dá um aviso quando o tatu entra: acorda o que estiver com "waits" igual ao "id" dela
  sensor: {
    create: ({ x, y = -4000, width = 20, tall = 8000, id, sound }) => ({ x, width, height: y, tall, id, sound }),
    boxes: ({ x, width, height, tall }) => [{ x, y: -height - tall, width, height: tall }],
    touch: (hero, { id, sound }) => ({ item: null, events: [{ type: 'signal', id, sound }] }),
  },

  // Bola de fogo que cruza o céu e cai em (x, y), "time" segundos depois do aviso. Abre os remendos de "opens"
  comet: {
    create: ({ x, y, from = [-700, 520], time = 1.7, waits, opens = [], skin = 'meteoro' }) => (
      { x: x + from[0], width: 40, height: y + from[1], start: [x + from[0], y + from[1]], end: [x, y], time, waits, opens, skin, clock: 0 }
    ),
    step: (item, { signals }, dt) => {
      if (!heard(item, signals)) return item;
      const clock = item.clock + dt, t = clock / item.time;
      if (t < 1) return { ...item, clock, x: lerp(item.start[0], item.end[0], t), height: lerp(item.start[1], item.end[1], t) };
      return { item: null, events: [{ type: 'impact', at: { x: item.end[0], y: item.end[1] } }, ...item.opens.map((plug) => ({ type: 'open', plug }))] };
    },
  },

  // Queda d'água que passa na frente do que estiver atrás dela, de (y) até "tall" px acima. Quem cruza só se molha
  curtain: {
    create: ({ x, y, width = 40, tall = 120, skin = 'cascata' }) => ({ x: x - width / 2, width, tall, height: y, skin }),
  },

  // Fachada desenhada: casco de barco, tronco oco, parede de casa. Fica na frente de tudo e some, em pontilhado, enquanto o tatu está
  // lá dentro. "room" é o lado de dentro, medido do pé do desenho: [esquerda, direita, altura do piso, altura do teto]
  cover: {
    create: ({ x, on, up = 0, sprite, room }, ground) => {
      const { width, height: tall } = SPRITES[sprite], left = Math.round(x - width / 2);
      return { x: left, width, tall, height: standHeight(ground, { x, on, up }), sprite, room: room ?? [8, width - 8, 0, tall], clear: 0 };
    },
    step: (item, { hero }, dt) => {
      const [left, right, low, high] = item.room, y = hero.y - item.height;
      const isInside = hero.x > item.x + left && hero.x < item.x + right && y > low - 8 && y < high;
      return { ...item, clear: approach(item.clear, isInside ? 1 : 0, dt * 5) };
    },
  },

  // Placa de madeira com uma dica, que aparece na tela enquanto o tatu está perto
  sign: {
    create: ({ x, on, text, keys = '' }, ground) => ({ x: x - 13, width: 26, height: standHeight(ground, { x, on }), text, keys }),
  },

  // Enfeite ou morador: não faz nada além de aparecer. "frames" são os desenhos e "rate", quantos por segundo. Aparece atrás das
  // plataformas e do tatu; com "front", na frente de tudo; com "far", atrás até do terreno, como uma árvore com o pé na terra
  decor: {
    create: ({ x, on, up = 0, frames, rate = 0, flip = false, front = false, far = false }, ground) => {
      const { width, height: tall } = SPRITES[frames[0]];
      return { x: Math.round(x - width / 2), width, tall, height: standHeight(ground, { x, on, up }), frames, rate, flip, front, far, age: random(0, 1) };
    },
    step: (item, _, dt) => (item.rate ? { ...item, age: item.age + dt } : item),
  },
};

// Um mapa pode trazer engenhocas só dele, com as mesmas partes das de cima e mais "draw" (tela, item, palco), que a desenha.
// Com "front: true", ela passa na frente do tatu
const addGadgets = (gadgets) => Object.entries(gadgets).forEach(([kind, gadget]) => {
  if (GADGETS[kind]) throw new Error(`Já existe uma engenhoca chamada "${kind}"`);
  GADGETS[kind] = gadget;
});

const createGadget = (spec, ground) => ({ kind: spec.kind, ...GADGETS[spec.kind].create(spec, ground) });
const gadgetBoxes = (item) => GADGETS[item.kind]?.boxes?.(item) ?? [];
const solidOf = (item) => GADGETS[item.kind]?.solid?.(item) ?? null;

