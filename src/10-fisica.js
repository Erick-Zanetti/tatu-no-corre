/* =====================================================================================================
   10. FÍSICA E COLISÃO: como o tatu corre, rola, pula, escala, nada e cava
   Tudo aqui é conta pura: recebe o tatu, os comandos e o terreno, e devolve o tatu um passo depois e o que lhe aconteceu.
   "input" traz { move: -1, 0 ou 1; jumpPressed, jumpHeld, rollPressed, rollHeld }.
   ===================================================================================================== */

// O corpo para bater em chão, parede e teto (as caixas da seção 3 servem para bichos e obstáculos).
// "half" é a meia largura; "foot", até onde os pés o seguram numa beirada; "step", o degrau que ele sobe sem perceber
const BODY = deepFreeze({ half: 8, foot: 6, tall: 30, curled: 20, step: 9 });

const isCurled = (hero) => hero.rolling || hero.fastFalling;
const isAloft = (hero) => !hero.grounded && !hero.climbing && !hero.vine && !hero.wet; // no ar, sem nada que o segure

// Espaço baixo demais para ficar em pé: ali ele só passa enrolado. O chão que sobe do lado, numa ladeira, não conta como teto
const isCramped = (ground, { x, y }) => [x, x - BODY.foot, x + BODY.foot].some((at) => {
  const roof = roofAt(ground, at, y + 14);
  return roof > y + 6 && roof < y + BODY.tall;
});

// Até onde dá para erguer o tatu, de um pulo só, sem a cabeça entrar no teto
const liftTo = (ground, hero, y) => {
  const tall = isCurled(hero) ? BODY.curled : BODY.tall, roof = roofAt(ground, hero.x, hero.y + tall * 0.6);
  return Math.max(hero.y, Math.min(y, roof - tall - 1));
};

const MAP_EDGE = deepFreeze({ top: Infinity, base: -Infinity, kind: 1 });

// Anda na horizontal até encostar em alguma coisa. "step" é o degrau que não conta como parede
const moveAcross = (ground, { x, y }, dx, tall, step) => {
  const side = Math.sign(dx), margin = BODY.half + 4;
  if (!side) return { x, wall: null };
  const target = clamp(x + dx, margin, ground.map.length - margin), last = Math.floor(target + side * BODY.half);
  for (let column = Math.floor(x + side * BODY.half) + side; (last - column) * side >= 0; column += side) {
    const wall = wallAt(ground, column, y + step, y + tall);
    if (wall) return { x: side > 0 ? column - BODY.half - 0.01 : column + 1 + BODY.half, wall };
  }
  return { x: target, wall: target === x + dx ? null : MAP_EDGE };
};

// Altura do chão no ponto exato, entre uma coluna e a outra. Só nos mapas de embalo: ali a bola corre tanto que o dente de um
// pixel de cada coluna a faria saltar sozinha no meio da subida
const groundLine = (ground, x, y, onLedges) => {
  const here = floorAt(ground, x, y, onLedges);
  if (!ground.map.swift) return here;
  const next = floorAt(ground, x + 1, y, onLedges);
  return Math.abs(next - here) < 2 ? lerp(here, next, x - Math.floor(x)) : here;
};

// O mesmo, com os pés no chão: vai de pixel em pixel, subindo e descendo com o terreno
const walk = (ground, hero, dx, tall) => {
  const count = Math.max(1, Math.ceil(Math.abs(dx)));
  let { x, y } = hero, wall = null, floor = y;
  for (let i = 0; i < count && !wall; i++) {
    ({ x, wall } = moveAcross(ground, { x, y }, dx / count, tall, BODY.step));
    floor = groundLine(ground, x, y + BODY.step, hero.drop <= 0);
    if (floor >= y - 4) y = floor;
  }
  return { x, y, wall, floor };
};

// Quem voa baixo e encontra uma ladeira não bateu numa parede: encosta nela e segue. Devolve até onde vai, e a que altura a
// ladeira o levanta, ou nada, se o que há à frente for em pé
const STEEP = 2; // pixels que o chão sobe de uma coluna para a outra numa ladeira que ainda se corre
const skimOver = (ground, { x, y }, dx, tall) => {
  const side = Math.sign(dx), count = Math.ceil(Math.abs(dx));
  let floor = floorAt(ground, x, y + STEEP, false);
  for (let i = 1; i <= count + BODY.half + 1; i++) {
    const next = floorAt(ground, x + side * i, floor + STEEP + 1, false);
    if (next - floor > STEEP) return null;
    floor = next;
  }
  let spot = { x, y };
  for (let i = 0; i < count; i++) {
    const { x: next, wall } = moveAcross(ground, spot, dx / count, tall, BODY.step);
    if (wall) return null;
    spot = { x: next, y: Math.max(spot.y, floorAt(ground, next, spot.y + BODY.step, false)) };
  }
  return { ...spot, wall: null };
};

// Numa beirada, um pé só ainda segura o tatu
const hasFooting = (ground, x, y) => (
  Math.max(floorAt(ground, x - BODY.foot, y + 1), floorAt(ground, x + BODY.foot, y + 1)) >= y - 1.5
);

const canClimb = (wall, y) => wall && MATERIALS[wall.kind].climb && wall.base <= y + BODY.step + 5 && wall.top > y + BODY.step;

// --- Velocidades -------------------------------------------------------------------------------------

// O mais depressa que ele corre para este lado nesta ladeira: a subida freia, e a descida ajuda
const runTop = (side, slope, abilities) => {
  const { speed, uphill, downhill } = CONFIG.run, rise = clamp(slope * side, -1, 1);
  return speed * abilities.pace * (1 - rise * (rise > 0 ? uphill : downhill));
};

// Correndo, a seta manda, e o embalo da ladeira se perde aos poucos
const runSpeed = (vx, move, slope, abilities, dt) => {
  const { acceleration, turning, friction, coasting } = CONFIG.run;
  if (!move) return approach(vx, 0, friction * dt);
  if (vx * move < 0) return approach(vx, 0, turning * dt);
  const top = runTop(move, slope, abilities);
  return approach(vx, move * top, (Math.abs(vx) > top ? coasting : acceleration * abilities.acceleration) * dt);
};

// Rolando não há perna para empurrar: quem manda é a ladeira. Quase parado, a seta ainda o arrasta devagar
const rollSpeed = (vx, move, slope, dt) => {
  const { slopeBoost, drag, push, crawl } = CONFIG.roll;
  const pushed = move && vx * move < crawl ? approach(vx, move * crawl, push * dt) : vx;
  return approach(pushed - (slope / (1 + slope * slope)) * slopeBoost * dt, 0, drag * dt);
};

// Quem se enrola correndo ganha um empurrão. Ele leva só até um pouco acima do que se corre ali e pede um respiro até o próximo: sem
// isso, tocar em rolar sem parar somaria empurrões até o teto da velocidade
const kicked = (hero, slope, abilities) => {
  const side = Math.sign(hero.vx), speed = Math.abs(hero.vx), { kick, rest } = CONFIG.roll;
  if (hero.rolling || hero.winded > 0 || speed <= 120) return hero;
  return { ...hero, vx: side * Math.max(speed, Math.min(speed, runTop(side, slope, abilities)) + kick), winded: rest };
};

// No chão, conforme ele está: capotando, correndo ou rolando
const groundSpeed = (hero, move, slope, rolling, abilities, dt) => {
  if (hero.stumble > 0) return approach(hero.vx, 0, CONFIG.run.friction * 0.3 * dt);
  if (!rolling) return runSpeed(hero.vx, move, slope, abilities, dt);
  return rollSpeed(hero.vx, move, slope, dt);
};

const airSpeed = (vx, move, abilities, dt) => {
  const { speed, air, airDrag, coasting } = CONFIG.run, top = speed * abilities.pace;
  if (!move) return approach(vx, 0, airDrag * dt);
  return approach(vx, move * top, (vx * move > top ? coasting * 0.4 : air) * dt);
};

// Ao tocar o chão enrolado numa descida, a queda vira velocidade. De frente para uma subida ela freia, mas quem vem embalado
// não estanca
const HEAD_ON = Object.freeze({ from: 200, keeps: 0.55 });
const landingSpeed = ({ vx, vy }, slope, curled) => {
  if (!curled || Math.abs(slope) < 0.08) return vx;
  const converted = (vx + vy * slope) / (1 + slope * slope), side = Math.sign(vx);
  if (vx * slope > 0 && Math.abs(vx) > HEAD_ON.from) return side * Math.max(converted * side, Math.abs(vx) * HEAD_ON.keeps);
  return converted * -slope > vx * -slope ? clamp(converted, -CONFIG.run.topSpeed, CONFIG.run.topSpeed) : vx;
};

// --- Um passo em cada situação ------------------------------------------------------------------------

const freed = { grounded: false, rolling: false, fastFalling: false, climbing: 0, vine: null, digging: 0, rollTime: 0, rollHold: 0, ride: null };

// "power" é a força do pulo como fração da normal; "aside", o empurrão para o lado
const takeOff = (hero, abilities, { power = 1, aside = null, type = 'jump' } = {}) => ({
  hero: {
    ...hero, ...freed, buffer: 0, coyote: 0, leapFrom: hero.y,
    vx: aside ?? hero.vx,
    vy: (hero.grounded ? Math.max(0, hero.vy * 0.5) : 0) + CONFIG.jump.speed * abilities.jump * power,
  },
  events: [{ type }],
});

// Passou de um número inteiro para outro: é a hora de soar o passo, a volta da bola, a unhada
const hasTicked = (before, now) => Math.floor(now) !== Math.floor(before);

const stepOnGround = (hero, input, ground, abilities, dt) => {
  const { rebound, smashSpeed } = CONFIG.roll, { topSpeed } = CONFIG.run, isFalling = hero.stumble > 0;
  const slope = slopeAt(ground, hero.x, hero.y);
  const rolling = !isFalling && (input.rollHeld || hero.rollHold > 0 || isCramped(ground, hero));
  const pushed = rolling ? kicked(hero, slope, abilities) : hero;
  const vx = clamp(groundSpeed(pushed, input.move, slope, rolling, abilities, dt), -topSpeed, topSpeed);
  const carrier = ground.solids.find((solid) => covers(solid, hero.x) && Math.abs(solid.top - hero.y) < 4);
  const { x, y, wall, floor } = walk(ground, hero, (vx + (carrier?.vx ?? 0)) * dt, rolling ? BODY.curled : BODY.tall);

  const stride = Math.abs(vx) < 12 ? 0 : hero.stride + clamp(Math.abs(vx) / 13, 5, 26) * dt, spin = hero.spin + (vx / 17) * dt;
  const moved = {
    ...pushed, x, vx, rolling, stride, spin, fastFalling: false, digging: 0, coyote: CONFIG.jump.coyote,
    facing: isFalling || !input.move ? hero.facing : input.move, rollTime: rolling ? hero.rollTime + dt : 0,
  };
  const events = [
    ...(rolling && !hero.rolling ? [{ type: 'roll' }] : []),
    ...(!rolling && hasTicked(hero.stride, stride) && Math.floor(stride) % 2 === 0 ? [{ type: 'step' }] : []),
    ...(rolling && hasTicked(hero.spin * 2, spin * 2) ? [{ type: 'turn' }] : []),
  ];

  if (wall) {
    const isFast = Math.abs(vx) > 150;
    if (rolling && wall.plug?.opens === 'roll' && Math.abs(vx) >= (abilities.smashSpeed ?? smashSpeed)) {
      return { hero: { ...moved, y, vx: vx * 0.9, vy: 0 }, events: [...events, { type: 'open', plug: wall.plug.id }] };
    }
    if (rolling && isFast) return { hero: { ...moved, y, vx: -vx * rebound, vy: 0 }, events: [...events, { type: 'thud' }] };
    if (!rolling && input.move && canClimb(wall, y)) {
      return { hero: { ...moved, y, vx: 0, vy: 0, grounded: false, climbing: input.move }, events: [...events, { type: 'climb' }] };
    }
    return { hero: { ...moved, y, vx: 0, vy: 0 }, events: isFast && wall !== MAP_EDGE ? [...events, { type: 'thud' }] : events };
  }

  // Se o chão foge mais depressa do que a gravidade puxa, ele decola: crista de morro rolando, rampa, beirada. Correndo, os
  // pés acompanham as descidas; rolando, não. "part" só é menor que 1 no pedaço de passo que o laço mostra e não vale
  const part = dt / CONFIG.time.step, glue = rolling ? 0.05 * part * part : 2 * part;
  const fallen = hero.y + hero.vy * dt - 0.5 * CONFIG.jump.gravity * dt * dt;
  if (floor >= fallen - glue) return { hero: { ...moved, y, vy: slopeAt(ground, x, y) * vx }, events };
  if (floor < y - 10 && hasFooting(ground, x, y)) return { hero: { ...moved, y, vy: 0 }, events };
  return { hero: { ...moved, y: fallen, vy: hero.vy - CONFIG.jump.gravity * dt, grounded: false, leapFrom: -Infinity }, events };
};

// Sobe ou desce um tanto, até o chão ou o teto. "from" é onde ele estava: só se pousa em cima do que ficou para baixo
const moveUpDown = (ground, { x, y }, dy, tall, onLedges) => {
  if (dy <= 0) {
    const sides = [x - BODY.foot, x + BODY.foot].map((at) => floorAt(ground, at, y + 0.5, onLedges)).filter((floor) => floor <= y + 0.5);
    const floor = Math.max(floorAt(ground, x, y + 0.5, onLedges), ...sides);
    return y + dy <= floor ? { x, y: floor, landed: true } : { x, y: y + dy };
  }
  const top = y + dy + tall, roofs = [x - BODY.foot, x, x + BODY.foot].map((at) => roofAt(ground, at, y + tall - 2));
  const [left, middle, right] = roofs.map((roof) => roof < top); // onde a cabeça bateria
  if (!middle && left !== right) return { x: x + (left ? 1 : -1), y: y + dy }; // raspou a quina: ela o empurra para o lado livre
  if (!left && !middle) return { x, y: y + dy };
  return { x, y: Math.max(y, Math.min(...roofs) - tall), bumped: true };
};

// Rolando ladeira abaixo a bola quica de leve o tempo todo: só é pouso, com barulho e poeira, o que bate de verdade no chão
const SOFT_LANDING = 90;

const land = (hero, ground, input, curled) => {
  const slope = slopeAt(ground, hero.x, hero.y), vx = landingSpeed(hero, slope, curled);
  const impact = (hero.vx * slope - hero.vy) / Exact.hypot(1, slope); // contra o chão, não para baixo: numa ladeira, a queda acompanha
  const under = curled && hero.vy < -380 ? wallAt(ground, hero.x, hero.y - 3, hero.y - 1)?.plug : null; // caiu de bola num piso frágil
  const events = impact < SOFT_LANDING ? [] : [{ type: 'land', speed: impact, hard: impact > 430 }];
  return {
    hero: {
      ...hero, ...freed, vx, vy: slope * vx, grounded: true, rolling: curled && input.rollHeld, stride: 0,
      rollTime: curled ? TUCK_TIME : 0, coyote: CONFIG.jump.coyote,
    },
    events: under?.opens === 'roll' ? [{ type: 'open', plug: under.id }] : events,
  };
};

// No ar: soltar o pulo cedo encurta a subida; abaixar enrola o tatu e acelera a queda
const stepInAir = (hero, input, ground, abilities, dt) => {
  const { gravity, hopSpeed, minHop, fastFallGravity, fastFallSpeed, maxFall } = CONFIG.jump;
  const isFree = hero.stumble <= 0, move = !isFree || (hero.lock > 0 && input.move === hero.lockSide) ? 0 : input.move;
  const fastFalling = isFree && (input.rollPressed || (hero.fastFalling && (input.rollHeld || hero.rollHold > 0)));
  const rolling = !fastFalling && hero.rolling && (input.rollHeld || isCramped(ground, hero));
  const isCut = !input.jumpHeld && hero.y - hero.leapFrom >= minHop && Number.isFinite(hero.leapFrom);
  const rising = isCut ? Math.min(hero.vy, hopSpeed) : hero.vy;
  const initial = input.rollPressed && isFree ? Math.min(rising, -fastFallSpeed) : rising;
  const vy = Math.max(-maxFall, initial - gravity * (fastFalling ? fastFallGravity : 1) * dt);
  const vx = isFree ? airSpeed(hero.vx, move, abilities, dt) : hero.vx;
  const curled = fastFalling || rolling, tall = curled ? BODY.curled : BODY.tall;

  const { swift } = ground.map, rise = ((initial + vy) / 2) * dt, lip = vy > 0 ? 3 : 6; // "lip": o degrau que, no ar, não conta como parede
  const ahead = moveAcross(ground, hero, vx * dt, tall, swift ? BODY.step : lip);
  const skim = ahead.wall && skimOver(ground, hero, vx * dt, tall), { x, wall } = skim || ahead;
  const flown = skim && skim.y >= hero.y + rise
    ? { ...skim, landed: true }
    : moveUpDown(ground, { x, y: hero.y }, rise, tall, hero.drop <= 0 && vy <= 0);
  const ramp = swift && !flown.landed ? groundLine(ground, flown.x, flown.y + BODY.step, false) : -Infinity;
  const path = ramp > flown.y ? { x: flown.x, y: ramp, landed: true } : flown; // no mapa de embalo, a ladeira o recebe em vez de ser parede
  const smashes = wall?.plug?.opens === 'roll' && curled && Math.abs(vx) >= abilities.smashSpeed;
  const opening = smashes ? [{ type: 'open', plug: wall.plug.id }] : [];
  const flying = {
    ...hero, x: path.x, y: path.y, vx: smashes ? vx * 0.9 : wall ? 0 : vx, vy: path.bumped ? 0 : vy, fastFalling, rolling, digging: 0,
    facing: move || hero.facing, spin: hero.spin + (fastFalling || !isFree ? 14 * hero.facing : rolling ? vx / 17 : 0) * dt,
  };
  if (path.landed) {
    const landing = land({ ...flying, vy }, ground, input, curled);
    return { ...landing, events: [...opening, ...landing.events] };
  }
  if (smashes) return { hero: flying, events: opening };
  if (wall && move && !curled && vy < 170 && canClimb(wall, hero.y - 6)) {
    return { hero: { ...flying, vx: 0, vy: Math.max(0, vy), climbing: move }, events: [{ type: 'climb' }] };
  }
  return { hero: flying, events: path.bumped ? [{ type: 'bonk' }] : [] };
};

// Agarrado num barranco: sobe com a seta apertada contra ele, escorrega sem ela e pula para o outro lado
const stepOnWall = (hero, input, ground, abilities, dt) => {
  const { speed, slide, leap, lock } = CONFIG.climb, side = hero.climbing;
  const loose = { ...hero, climbing: 0, coyote: 0, leapFrom: -Infinity };
  if (hero.buffer > 0) {
    const { hero: leaping, events } = takeOff({ ...hero, vy: 0 }, abilities, { power: leap[1] / CONFIG.jump.speed, aside: -side * leap[0], type: 'leap' });
    return { hero: { ...leaping, facing: -side, lock, lockSide: side }, events };
  }
  if (input.rollPressed || input.move === -side) return { hero: { ...loose, vx: -side * 60 }, events: [] };
  const { x, wall } = moveAcross(ground, hero, side * 90 * dt, BODY.tall, 3); // acompanha a parede, que raramente é reta
  const grip = wall ?? wallAt(ground, x + side * (BODY.half + 2), hero.y + 3, hero.y + 14);
  if (!grip) return { hero: { ...loose, x, vx: side * 120, vy: Math.max(hero.vy, 60) }, events: [] }; // chegou em cima
  if (!MATERIALS[grip.kind].climb) return { hero: { ...loose, x, vy: 0 }, events: [] };
  const wish = input.move === side ? speed * abilities.climb : -slide, vy = approach(hero.vy, wish, 1400 * dt);
  const path = moveUpDown(ground, { x, y: hero.y }, vy * dt, BODY.tall, true);
  const floor = floorAt(ground, path.x, path.y + BODY.step);
  const climbing = { ...hero, x: path.x, y: path.y, vx: 0, vy: path.bumped ? 0 : vy, facing: side, stride: hero.stride + Math.abs(vy) / 9 * dt };
  const stepped = hasTicked(hero.stride, climbing.stride) ? [{ type: 'scratch' }] : [];
  if (path.landed && vy <= 0) return { hero: { ...climbing, ...freed, vy: 0, grounded: true, stride: 0 }, events: [] };
  if (floor >= path.y && vy > 0) return { hero: { ...climbing, ...freed, y: floor, vx: side * 60, vy: 0, grounded: true, stride: 0 }, events: stepped };
  return { hero: climbing, events: stepped };
};

// No cipó: com o pulo apertado sobe, com rolar desce, e a seta com o pulo o lança para o lado
const stepOnVine = (hero, input, ground, abilities, dt) => {
  const { vine: speed, vineSlide } = CONFIG.climb, vine = ground.vines.find(({ x, top }) => x === hero.vine.x && top === hero.vine.top) ?? hero.vine;
  const along = vineShare(vine, hero.y), pull = (vine.pull ?? 0) * along; // o balanço vai junto no pulo
  const away = { lock: 0.25, lockSide: 0 };
  if (input.jumpPressed && input.move) {
    const { hero: leaping, events } = takeOff({ ...hero, vy: 0 }, abilities, { power: 0.86, aside: input.move * 235 + pull * 0.8, type: 'leap' });
    return { hero: { ...leaping, ...away, facing: input.move }, events };
  }
  if (input.move && !input.jumpHeld) { // só soltou
    return { hero: { ...hero, ...freed, ...away, vx: input.move * 130, vy: 60, leapFrom: -Infinity, facing: input.move }, events: [] };
  }
  const vy = input.jumpHeld ? speed * abilities.climb : input.rollHeld ? -vineSlide : 0;
  const x = approach(hero.x, vineX(vine, hero.y), (260 + Math.abs(pull)) * dt), path = moveUpDown(ground, { x, y: hero.y }, vy * dt, BODY.tall, vy <= 0);
  if (path.landed && vy < 0) return { hero: { ...hero, ...freed, x, y: path.y, vx: 0, vy: 0, grounded: true }, events: [] };
  if (path.y + 26 > vine.top && vy > 0) return { hero: { ...hero, ...freed, ...away, x, vx: 0, vy: 350, leapFrom: -Infinity }, events: [{ type: 'leap' }] };
  if (path.y + 12 < vine.bottom) return { hero: { ...hero, ...freed, ...away, x, vy: 0 }, events: [] };
  const stride = hero.stride + (Math.abs(vy) / 11) * dt;
  return {
    hero: { ...hero, vine, x, y: path.y, vx: 0, vy, stride, facing: input.move || hero.facing },
    events: hasTicked(hero.stride, stride) ? [{ type: 'scratch' }] : [],
  };
};

// Na água ele boia; com rolar apertado, afunda e anda no leito, como tatu de verdade. Cada pulo é uma braçada
const stepInWater = (hero, input, ground, pool, abilities, dt) => {
  const { speed, acceleration, stroke, sink, rise, leap, draught } = CONFIG.swim;
  const afloat = pool.level - draught, isAfloat = hero.y > afloat - 9, move = hero.stumble > 0 ? 0 : input.move;
  if (hero.buffer > 0 && isAfloat) return takeOff({ ...hero, grounded: false }, abilities, { power: leap });
  const isStroke = hero.buffer > 0;
  const vx = approach(hero.vx, move * speed * abilities.pace, acceleration * dt);
  const wish = input.rollHeld ? -sink : hero.y < afloat ? rise : 0;
  const vy = isStroke ? stroke : approach(hero.vy, wish, (hero.vy < -sink ? 1500 : 620) * dt);
  const { x, wall } = moveAcross(ground, hero, (vx + (pool.flow ?? 0)) * dt, BODY.tall, BODY.step);
  // Só o teto está no caminho, e ele desce: boiando, o tatu escorrega por baixo dele em vez de ficar preso
  const dip = wall && !input.rollHeld && wall.base > hero.y + BODY.tall / 2 ? Math.max(wall.base - BODY.tall - hero.y, -sink * dt) : 0;
  const path = moveUpDown(ground, { x, y: hero.y }, dip || vy * dt, BODY.tall, hero.drop <= 0 && (dip || vy) <= 0);
  if (wall && move && isAfloat && !input.rollHeld && canClimb(wall, hero.y)) { // sai pela margem, agarrado nela
    return { hero: { ...hero, ...freed, x, vx: 0, vy: 0, climbing: move, facing: move }, events: [{ type: 'climb' }] };
  }
  const floor = floorAt(ground, path.x, path.y + BODY.step), isOnBed = path.landed || floor > path.y;
  const y = Math.max(path.y, floor), tops = !input.rollHeld && vy >= 0 && vy < 150 && y > afloat && hero.y <= afloat + 2;
  return {
    hero: {
      ...hero, ...freed, x: path.x, y: tops && !isOnBed ? afloat : y, vx: wall && !dip ? 0 : vx, vy: dip || isOnBed || tops || path.bumped ? 0 : vy,
      buffer: isStroke ? 0 : hero.buffer, facing: move || hero.facing, leapFrom: -Infinity,
      stride: hero.stride + clamp(Math.abs(vx) / 16 + Math.abs(vy) / 40, 1.5, 12) * dt, diving: input.rollHeld || hero.y < afloat - 14,
    },
    events: isStroke ? [{ type: 'stroke' }] : [],
  };
};

// Areia movediça e lama: ele afunda devagar e anda arrastado, e cada pulo o levanta um pouco
const stepInMire = (hero, input, ground, abilities, dt) => {
  const { pace, sink, heave } = CONFIG.mire, move = hero.stumble > 0 ? 0 : input.move, isHeave = hero.buffer > 0;
  const vx = approach(hero.vx, move * pace * abilities.pace, 900 * dt);
  const vy = isHeave ? heave : approach(hero.vy, -sink * (input.rollHeld ? 2.4 : 1), 1100 * dt);
  const { x, wall } = moveAcross(ground, hero, vx * dt, BODY.tall, BODY.step);
  const path = moveUpDown(ground, { x, y: hero.y }, vy * dt, BODY.tall, false), y = Math.max(path.y, floorAt(ground, path.x, path.y + BODY.step, false));
  return {
    hero: {
      ...hero, ...freed, x: path.x, y, vx: wall ? 0 : vx, vy: path.landed || path.bumped ? 0 : vy, grounded: Boolean(path.landed) || y > path.y,
      buffer: isHeave ? 0 : hero.buffer, facing: move || hero.facing, leapFrom: -Infinity, stride: hero.stride + (move || isHeave ? 7 : 1) * dt,
    },
    events: isHeave ? [{ type: 'heave' }] : [],
  };
};

// --- O passo do tatu ----------------------------------------------------------------------------------

const tickTimers = (hero, input, dt) => ({
  ...hero,
  buffer: input.jumpPressed ? CONFIG.jump.buffer : Math.max(0, hero.buffer - dt),
  coyote: Math.max(0, hero.coyote - dt),
  stumble: Math.max(0, hero.stumble - dt),
  immune: Math.max(0, hero.immune - dt),
  spared: Math.max(0, hero.spared - dt),
  lock: Math.max(0, hero.lock - dt),
  drop: Math.max(0, hero.drop - dt),
  rollHold: input.rollPressed ? CONFIG.roll.shortest : Math.max(0, hero.rollHold - dt),
  winded: Math.max(0, hero.winded - dt),
});

// No trecho deste líquido, acima do leito dele. Se está dentro, é a altura da tona que diz
const isOverBed = ({ x, width, bases }, hero) => {
  const i = Math.floor(hero.x) - x;
  return i >= 0 && i < width && hero.y + 6 > bases[i];
};

// Mergulhado neste líquido? Na água, conta de quando ele começa a boiar; na areia, assim que os pés entram
const isUnder = (pool, hero) => (
  isOverBed(pool, hero) && hero.y + (pool.kind === 'water' ? CONFIG.swim.draught : 2) < pool.level + 1
);

// Coluna em que o cipó está nesta altura: o que balança se afasta do pé tanto mais quanto mais perto da ponta
const vineShare = ({ top, bottom }, y) => clamp((top - y - 16) / (top - bottom), 0, 1);
const vineX = (vine, y) => vine.x + (vine.lean ?? 0) * vineShare(vine, y);
const vineAt = (vines, { x, y }) => vines.find((vine) => {
  const reach = vine.lean === undefined ? 11 : 16; // o que balança se agarra de mais longe
  return Math.abs(vineX(vine, y) - x) < reach && y + 22 < vine.top && y + 16 > vine.bottom;
});

// ↓ parado: em cima de plataforma fina, desce dela; em cima de terra fofa, cava
const crouch = (hero, input, ground, dt) => {
  if (!hero.grounded || hero.stumble > 0 || Math.abs(hero.vx) > CONFIG.dig.maxSpeed || !input.rollHeld) return null;
  const solid = floorAt(ground, hero.x, hero.y + 1, false);
  if (solid < hero.y - 3) {
    return input.rollPressed ? { hero: { ...hero, drop: 0.2, rollHold: 0, grounded: false, vy: -40, leapFrom: -Infinity }, events: [] } : null;
  }
  const soft = wallAt(ground, hero.x, hero.y - 3, hero.y - 1)?.plug;
  if (soft?.opens !== 'dig') return null;
  const digging = hero.digging + dt, isBeat = hasTicked(hero.digging / 0.11, digging / 0.11);
  return {
    hero: { ...hero, vx: 0, vy: 0, rolling: false, digging, stride: hero.stride + 14 * dt },
    events: digging >= CONFIG.dig.time ? [{ type: 'open', plug: soft.id }] : isBeat ? [{ type: 'dig' }] : [],
  };
};

// Avança o tatu um passo. "ground" traz, além do terreno, as águas ("pools") e os cipós ("vines") do mapa
const stepHero = (hero, input, ground, abilities, dt) => {
  const timed = tickTimers(hero, input, dt);
  const pool = timed.climbing ? null : ground.pools.find((liquid) => liquid.kind !== 'lava' && isUnder(liquid, timed));
  if (Boolean(pool) !== timed.wet) {
    const { hero: next, events } = stepHero({ ...hero, wet: Boolean(pool), diving: false }, input, ground, abilities, dt);
    const { kind: liquid = 'water' } = pool ?? ground.pools.find((below) => below.kind !== 'lava' && isOverBed(below, hero)) ?? {}; // ao sair, é o que ficou embaixo
    const level = pool?.level ?? hero.y + CONFIG.swim.draught;
    return { hero: next, events: [...events, { type: 'splash', in: Boolean(pool), liquid, speed: Math.abs(hero.vy), level }] };
  }
  if (pool) return pool.kind === 'water' ? stepInWater(timed, input, ground, pool, abilities, dt) : stepInMire(timed, input, ground, abilities, dt);
  if (timed.vine) return stepOnVine(timed, input, ground, abilities, dt);
  if (timed.climbing) return stepOnWall(timed, input, ground, abilities, dt);
  const canJump = (timed.grounded || timed.coyote > 0) && timed.stumble < CONFIG.stumble.time * 0.5 && !(isCurled(timed) && isCramped(ground, timed));
  if (timed.buffer > 0 && canJump) return takeOff(timed, abilities);
  if (timed.grounded) return crouch(timed, input, ground, dt) ?? stepOnGround(timed, input, ground, abilities, dt);
  const vine = input.jumpHeld && timed.lock <= 0 && timed.stumble <= 0 && timed.vy < 230 ? vineAt(ground.vines, timed) : null;
  if (vine) return { hero: { ...timed, ...freed, vine, vx: 0, vy: 0, stride: 0 }, events: [{ type: 'climb' }] };
  return stepInAir(timed, input, ground, abilities, dt);
};

const boxesOverlap = (a, b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height;

const touches = (hero, item) => {
  if (item.x > hero.x + 40 || item.x + item.width < hero.x - 40) return false;
  const targets = itemBoxes(item);
  return heroBoxes(hero).some((box) => targets.some((target) => boxesOverlap(box, target)));
};


