/* =====================================================================================================
   11. REGRAS DO JOGO: fogo, contatos, segredos, abrigo, habilidades, conquistas, estados
   ===================================================================================================== */

// --- Fogo -------------------------------------------------------------------------------------------
// Cada mapa diz em "fire": de onde ele parte (from), a velocidade (speed: um número, ou um traçado [[x, velocidade], ...]
// ao longo do mapa) e a maior distância que o tatu consegue abrir (maxLead, número ou traçado): é a folga que se tem para
// explorar. Na reta final ela encolhe sozinha: quem corre bem também chega ao abrigo com o fogo à vista. Com "waits", ele não
// existe até o aviso desse nome, e então nasce no x de "born".

const leadOf = ({ hero, fire }) => (fire ? hero.x - fire.x : Infinity); // no refúgio não há fogo

// Perigo de 0 (fogo longe) a 1 (fogo nas costas): avermelha a cena e acelera a zabumba
const dangerAt = (lead) => clamp((CONFIG.fire.dangerFar - lead) / (CONFIG.fire.dangerFar - CONFIG.fire.dangerNear), 0, 1);

const alongMap = (value, x) => (Array.isArray(value) ? heightOn(value, x) : value);
const fireSpeedAt = ({ fire: { speed } }, x) => alongMap(speed, x);
const maxLeadAt = ({ fire: { maxLead }, exit }, x) => {
  const { finaleFrom, finaleTo, finaleShare } = CONFIG.fire, left = exit ? exit.x - x : Infinity;
  return alongMap(maxLead, x) * lerp(1, finaleShare, clamp((finaleFrom - left) / (finaleFrom - finaleTo), 0, 1));
};

// Só parte quando o tatu se mexe pela primeira vez, e para na porta do abrigo
const stepFire = ({ level, mode, hero, fire, started, signals }, dt) => {
  if (!started || !fire) return fire;
  const { mercyLead, mercy } = CONFIG.fire, { waits, born = -Infinity } = level.fire;
  if (waits && signals[waits] === undefined) return fire;
  const speed = fireSpeedAt(level, fire.x) * mode.fire * (hero.x - fire.x < mercyLead ? 1 - mercy : 1);
  return { x: Math.max(fire.x + speed * dt, born, hero.x - maxLeadAt(level, hero.x) * mode.lead) };
};

// --- Coisas do caminho: o que cada uma faz sozinha ---------------------------------------------------

// Passarinho em fuga: sai rasteiro na frente do tatu e sobe cada vez mais depressa. Quem já foi salvo dispara para o céu
const flyAway = (item, dt) => {
  const { forward, lift, climb } = CONFIG.birdie, rush = item.taken ? 2 : 1;
  return { ...item, x: item.x + forward * item.toward * rush * dt, height: item.height + (lift + climb * item.age) * rush * dt };
};

const stepTreat = (item, { hero, abilities }, dt) => {
  const older = { ...item, age: item.age + dt };
  if (item.fleeing) return item.age > 6 ? { item: null, events: [] } : flyAway(older, dt);
  const dx = hero.x - centerX(item);
  const dy = hero.y + 14 - (item.height + item.tall / 2);
  if (item.treat === 'birdie' && Math.abs(dx) < item.alert && Math.abs(dy) < 90) return { ...older, fleeing: true, toward: dx < 0 ? 1 : -1, age: 0 };
  if (item.treat === 'bigEgg' || Exact.hypot(dx, dy) > abilities.magnet) return older; // ovo de ema é pesado: tem que ir buscar
  const pull = Math.min(1, 9 * dt); // o faro puxa o que está perto
  return { ...older, x: item.x + dx * pull + hero.vx * dt * 0.7, height: item.height + dy * pull };
};

// Bicho em disparada: acorda com o tatu ou com o fogo chegando, pula o que não consegue subir e cai na beirada
const stepAnimal = (item, { hero, ground, fire }, dt) => {
  const awake = item.awake || Math.abs(hero.x - item.x) < item.near || (fire && item.x - fire.x < 260);
  if (!awake) return { ...item, age: item.age + dt };
  const { speed } = ANIMALS[item.species], nose = item.x + item.width * 0.8;
  const isBlocked = item.grounded && wallAt(ground, nose + 8, item.height + 13, item.height + 40);
  const leaping = isBlocked ? { ...item, vy: 460, height: item.height + 1 } : item;
  const isInWall = !item.grounded && wallAt(ground, nose + 2, item.height + 6, item.height + 26);
  return { ...tumble(leaping, ground, isInWall ? 0 : speed, dt), awake, age: item.age + dt };
};

const STEP_ITEM = {
  obstacle: (item) => item,
  secret: (item, _, dt) => ({ ...item, age: item.age + dt }),
  treat: stepTreat,
  animal: stepAnimal,
  carcara: (item, { hero }, dt) => {
    if (!item.awake) return Math.abs(hero.x - item.x) < CARCARA.near ? { ...item, awake: true } : item;
    return item.age > 12 ? { item: null, events: [] } : { ...item, x: item.x - CARCARA.drift * dt, age: item.age + dt };
  },
};

const stepItem = (item, world, dt) => (STEP_ITEM[item.kind] ?? GADGETS[item.kind].step)?.(item, world, dt) ?? item;

// --- Coisas do caminho: o que acontece quando o tatu encosta -----------------------------------------
// Cada contato devolve só o que muda: hero, item (null some com ele), points, pequis, tally, eggs e events.

// Tropeço: perde velocidade e capota para a frente. Não acaba com a fuga, mas deixa o fogo chegar mais perto
const stumbleOver = (hero, abilities, how = 'stumble') => {
  if (hero.immune > 0) return {};
  const { hop, time, immunity } = CONFIG.stumble;
  return {
    hero: { ...hero, ...freed, vx: hero.vx * abilities.speedKept, vy: hop, stumble: time, immune: immunity, leapFrom: -Infinity },
    tally: { stumbles: 1 },
    events: [{ type: how }],
  };
};

// Trombada num bicho: atrapalha menos, e não conta como tropeço
const bumpInto = (hero) => {
  if (hero.immune > 0 || Math.abs(hero.vx) < 60) return {};
  return { hero: { ...hero, vx: hero.vx * CONFIG.stumble.bumpKept, immune: CONFIG.stumble.bumpImmunity }, events: [{ type: 'bump' }] };
};

const CONTACTS = {
  obstacle: (hero, item, { abilities }) => {
    if (isCurled(hero) && item.breakable && Exact.hypot(hero.vx, Math.min(0, hero.vy)) >= abilities.smashSpeed) {
      return {
        hero: { ...hero, vx: hero.vx * 0.95 }, item: null, points: CONFIG.score.smash, tally: { smashes: 1 },
        events: [{ type: 'smash', at: { x: centerX(item), y: item.height + 10 } }],
      };
    }
    if (isCurled(hero) && item.soft) return {};
    const isAhead = (centerX(item) - hero.x) * hero.vx > 0; // quem já passou, ou se afasta, não tropeça
    return isAhead || hero.vy < -60 ? stumbleOver(hero, abilities) : {};
  },
  carcara: (hero, item, { abilities }) => stumbleOver(hero, abilities),
  animal: (hero, item, { ground }) => {
    const back = SPRITES[ANIMALS[item.species].frames[0]].height - ANIMAL_BODIES[item.species].y - SINK;
    if (!hero.grounded && hero.vy < 0 && hero.y > item.height + back - 18) {
      return {
        hero: { ...hero, ...freed, y: liftTo(ground, hero, item.height + back + 1), vy: 520, vx: hero.vx + 15, stumble: 0, leapFrom: -Infinity },
        points: CONFIG.score.bounce, tally: { bounces: 1 }, events: [{ type: 'bounce', points: CONFIG.score.bounce, skin: item.species }],
      };
    }
    return hero.vy > 0 ? {} : bumpInto(hero);
  },
  treat: (hero, item) => {
    if (item.taken) return {};
    const { points, pequis } = TREATS[item.treat];
    return {
      hero: item.treat === 'bigEgg' ? { ...hero, chances: Math.min(3, hero.chances + 1) } : hero, // guarda uma segunda chance
      item: item.treat === 'birdie' ? { ...item, taken: true, fleeing: true, toward: item.toward ?? 1 } : null, // o passarinho vai embora voando
      points, pequis, tally: { [item.treat]: 1 },
      events: [{ type: 'treat', treat: item.treat, at: { x: centerX(item), y: item.height + item.tall / 2 }, points }],
    };
  },
  secret: (hero, item, { level }) => ({
    item: null, points: CONFIG.score.secret, eggs: [item.secret], tally: { secrets: 1 },
    events: [{ type: 'secret', at: { x: centerX(item), y: item.height + item.tall / 2 }, egg: level.eggs[item.secret] }],
  }),
};

const touchItem = (hero, item, world) => (CONTACTS[item.kind] ?? GADGETS[item.kind].touch)?.(hero, item, world) ?? {};

const mergeTally = (tally, added = {}) =>
  Object.entries(added).reduce((sum, [key, value]) => ({ ...sum, [key]: (sum[key] ?? 0) + value }), tally);

// Passa pelos itens, somando o que cada contato provoca
const resolveContacts = (world, items) => {
  let { hero, bonus, pequis, tally, eggs } = world;
  const kept = [], events = [];
  for (const item of items) {
    const change = touches(hero, item) ? touchItem(hero, item, world) : {};
    hero = change.hero ?? hero;
    bonus += change.points ?? 0;
    pequis += change.pequis ?? 0;
    if (change.tally) tally = mergeTally(tally, change.tally);
    if (change.eggs) eggs = [...eggs, ...change.eggs];
    if (change.events) events.push(...change.events);
    if (change.item !== null) kept.push(change.item ?? item);
  }
  return { hero, bonus, pequis, tally, eggs, items: kept, events };
};

// --- Habilidades e modos -----------------------------------------------------------------------------

const abilitiesFrom = (skills) => {
  const level = (id) => skills[id] ?? 0;
  const gain = CONFIG.skills;
  return {
    pace: 1 + level('pace') * gain.pace,
    acceleration: 1 + level('burst') * gain.burst,
    climb: 1 + level('burst') * gain.burst * 0.6,
    jump: 1 + level('leap') * gain.leap,
    speedKept: CONFIG.stumble.speedKept + level('shell') * gain.shell,
    smashSpeed: CONFIG.roll.smashSpeed - level('shell') * gain.shellSmash,
    magnet: level('nose') > 0 ? gain.noseBase + level('nose') * gain.nose : 0, // distância em que o que se coleta vem até ele
    sniff: level('nose') * gain.sniff, // distância em que o faro acusa um ovo secreto
  };
};

// "fire" multiplica a velocidade do fogo; "lead", a folga para explorar; "pequis", o que se ganha
const MODES = deepFreeze([
  { id: 'brisa', name: 'BRISA', info: 'O FOGO VEM SEM PRESSA', fire: 0.78, lead: 1.35, pequis: 0.75 },
  { id: 'ventania', name: 'VENTANIA', info: 'O DESAFIO DE VERDADE', fire: 1, lead: 1, pequis: 1 },
  { id: 'redemoinho', name: 'REDEMOINHO', info: 'SÓ PARA TATU CASCUDO', fire: 1.22, lead: 0.8, pequis: 1.5 },
]);

// --- A fuga -----------------------------------------------------------------------------------------

const builtMaps = new Map(); // cada mapa é montado uma vez só
const mapOf = (level) => {
  if (!builtMaps.has(level.id)) builtMaps.set(level.id, prepareMap(level));
  return builtMaps.get(level.id);
};

// Completa o mapa com o que depende do terreno pronto: até onde vai cada água, e cipós
const prepareMap = (level) => {
  const map = buildMap(level), ground = bareGround(map);
  const pools = (level.pools ?? []).map((pool) => ({
    kind: 'water', ...pool,
    bases: Float32Array.from({ length: pool.width }, (_, i) => pool.base ?? floorAt(ground, pool.x + i, pool.level)),
  }));
  return { ...map, pools, vines: level.vines ?? [] };
};

// O terreno de agora, com o que já foi aberto e o que se mexe
const groundOf = ({ map, opened, signals, time }, items) => ({
  map,
  shut: map.plugs.filter(({ id, opens }) => opens !== 'enter' && opened[id] === undefined),
  solids: items.map(solidOf).filter(Boolean),
  pools: map.pools.map((pool) => risen(pool, signals, time)),
  vines: map.vines.map((vine) => (vine.swing ? swung(vine, time) : vine)),
});

// Cipó que balança: "lean" é o desvio da ponta de baixo, e "pull", a velocidade dela
const swung = (vine, time) => {
  const { swing, period = 2.6, phase = 0 } = vine, angle = (time / period + phase) * Math.PI * 2;
  return { ...vine, lean: swing * Exact.sin(angle), pull: swing * Exact.cos(angle) * ((Math.PI * 2) / period) };
};

// Água ou lava que sobe depois de um aviso: "rises" traz { waits, to, speed }
const risen = (pool, signals, time) => {
  const since = signals[pool.rises?.waits];
  return since === undefined ? pool : { ...pool, level: Math.min(pool.rises.to, pool.level + (time - since) * pool.rises.speed) };
};

// "furniture" são as coisas que mudam com o progresso do jogador ("furnish" na ficha do refúgio)
const createWorld = (level, view, abilities, mode, furniture = NOTHING) => {
  const map = mapOf(level), start = { opened: {}, signals: {}, time: 0, map }, bare = groundOf(start, []);
  const secrets = level.eggs.map((egg, secret) => thing('secret', egg.x, { ...egg, secret }));
  const items = [...level.items, ...secrets, ...furniture].flat().map((spec) => createItem({ biome: level.biome, ...spec }, bare));
  const hero = { ...createHero(), x: level.start.x, y: standHeight(bare, level.start) };
  return {
    ...start, level, mode, abilities, items, hero,
    ground: groundOf(start, items),
    started: false, // o fogo e o relógio da fase esperam o primeiro movimento
    clock: 0, score: 0, bonus: 0, pequis: 0, tally: {}, eggs: [],
    furthest: level.start.x,
    fire: level.fire ? { x: level.fire.from } : null,
    camera: createCamera(hero, view, map),
  };
};

// --- Câmera: fica à frente do tatu, para o lado em que ele vai ------------------------------------------
// "column" é a coluna da tela em que ele aparece, e "y", a altura do mundo na linha do chão

const createCamera = (hero, view, map) => {
  const column = view.width * CONFIG.view.ahead;
  return { column, y: hero.y, left: cameraLeft(hero, column, view, map) };
};

const cameraLeft = (hero, column, view, map) => clamp(Math.floor(hero.x) - Math.round(column), 0, Math.max(0, map.length - view.width));

// Lugares em que a câmera olha para baixo, para mostrar o pé de uma queda. Na ficha, "gaze" é uma lista de { x, width, low, high, down }:
// o trecho, as alturas em que vale e quanto ela desce, em partes da altura da tela
const gazeOf = ({ gaze = NOTHING }, { x, y }) => gaze.find((spot) => covers(spot, x) && y > spot.low && y < spot.high)?.down ?? 0;

// Em que parte da largura da tela ele fica. Dentro de um vagonete, vê-se mais do que vem pela frente
const columnShare = ({ ride, facing }) => {
  const { ahead, behind, riding } = CONFIG.view;
  if (ride) return ride.toward > 0 ? riding : 1 - riding;
  return facing > 0 ? ahead : behind;
};

// Uma coisa do mapa pode pedir uma "vista" enquanto o tatu está nela, como o banco do refúgio: { column, look } diz em que parte da
// largura da tela ele fica e quanto a câmera desce, em partes da altura. Ela vai devagar
const stepCamera = ({ camera, map, level, items }, hero, view, dt) => {
  const vista = items.find((item) => item.vista)?.vista, haste = vista ? 0.8 : 2.6;
  const wish = view.width * (vista?.column ?? columnShare(hero));
  const column = camera.column + (wish - camera.column) * (1 - Exact.exp((-dt * haste) / CONFIG.view.turnTime));
  const isPeeking = hero.grounded && hero.rolling && hero.rollTime > 0.45 && Math.abs(hero.vx) < 15; // parado e enrolado, espia lá embaixo
  const look = (vista?.look ?? (isPeeking ? 0.26 : gazeOf(level, hero))) * view.height;
  // de pé no chão, a câmera se acerta com ele; no ar, só o acompanha se ele for sair da faixa do meio
  const drop = hero.y - look - camera.y, band = drop > 0 ? view.groundY * 0.42 : 26, slack = isAloft(hero) ? band : 0;
  const target = camera.y + Math.sign(drop) * Math.max(0, Math.abs(drop) - slack);
  const y = camera.y + (target - camera.y) * (1 - Exact.exp(-dt * (slack ? 9 : 5)));
  return { column, y: clamp(y, map.bottom + (view.height - view.groundY), Infinity), left: cameraLeft(hero, column, view, map) };
};

// --- Um passo do mundo ----------------------------------------------------------------------------------

const ACTIVE = 1000; // só se mexe o que está a menos disto do tatu; o resto espera

const stepItems = (world, dt) => {
  const items = [], events = [], solid = { ...world, ground: { ...world.ground, solids: NOTHING } };
  for (const item of world.items) {
    if (Math.abs(item.x - world.hero.x) > ACTIVE && !item.waits) { items.push(item); continue; }
    const next = stepItem(item, solid, dt);
    if (next.item === undefined) items.push(next);
    else {
      if (next.item) items.push(next.item);
      events.push(...next.events);
    }
  }
  return { items, events };
};

// O que cada líquido faz com quem encosta. Água molha (a física cuida); lava arremessa e queima; areia e lama agarram
const touchPools = (world) => {
  const { hero, ground, abilities } = world;
  const lava = ground.pools.find((pool) => pool.kind === 'lava' && isOverBed(pool, hero) && hero.y < pool.level - 3);
  if (!lava) return { hero, events: [] };
  const isRising = lava.rises && world.signals[lava.rises.waits] !== undefined;
  if (isRising && hero.spared <= 0) return { hero, events: [], isSwallowed: true };
  const burned = stumbleOver({ ...hero, immune: 0 }, abilities, 'burn'), isSameBurn = hero.immune > CONFIG.stumble.immunity - 0.2;
  return {
    hero: { ...burned.hero, vx: hero.vx * 0.8, vy: 560, y: Math.max(hero.y, lava.level) },
    events: isSameBurn ? [] : burned.events,
  };
};

// Fachadas que se desfazem quando o tatu entra
const enteredBy = ({ map, opened }, { x, y }) => map.plugs
  .filter(({ id, opens, x: left, width, tops, bases }) => {
    const i = Math.floor(x) - left;
    return opens === 'enter' && i >= 0 && i < width && y + 12 < tops[i] && y + 24 > bases[i] && opened[id] === undefined;
  })
  .map(({ id }) => ({ type: 'open', plug: id, quiet: true }));

const stepWorld = (world, input, view, dt) => {
  const { abilities } = world;
  const time = world.time + dt, started = world.started || Boolean(input.move || input.jumpPressed || input.rollPressed);
  const moved = stepItems(world, dt);
  const ground = groundOf({ ...world, time }, moved.items);
  const stepped = stepHero(world.hero, input, ground, abilities, dt);
  const { events: met, ...touched } = resolveContacts({ ...world, hero: stepped.hero, ground, dt, time }, moved.items);
  const bathed = touchPools({ ...world, hero: touched.hero, ground });
  const events = [...moved.events, ...stepped.events, ...met, ...bathed.events, ...enteredBy(world, bathed.hero)];
  const signals = events.filter(({ type }) => type === 'signal').reduce((all, { id }) => (all[id] === undefined ? { ...all, [id]: time } : all), world.signals);
  const opening = [
    ...events.filter(({ type }) => type === 'open').map(({ plug: id }) => id),
    ...world.map.plugs.filter(({ opens, id }) => opens === 'event' && signals[id] !== undefined).map(({ id }) => id),
  ].filter((id) => world.opened[id] === undefined);
  const next = {
    ...world, ...touched, hero: bathed.hero, time, started, ground, signals,
    opened: opening.length ? { ...world.opened, ...Object.fromEntries(opening.map((id) => [id, time])) } : world.opened,
    clock: world.clock + (started ? dt : 0),
    camera: stepCamera(world, bathed.hero, view, dt),
    fire: stepFire({ ...world, started }, dt),
    furthest: Math.max(world.furthest, bathed.hero.x),
  };
  return finishStep(next, events, bathed.isSwallowed);
};

const pointsFor = ({ furthest, level, bonus }) => Math.floor((furthest - level.start.x) / CONFIG.score.pixelsPerPoint) + bonus;

const isHome = ({ hero, level: { exit } }) => exit && hero.x >= exit.x && Math.abs(hero.y - exit.y) < 80 && hero.stumble <= 0;

// Fecha o passo: saiu por uma porta, chegou ao abrigo, o fogo ou a lava que sobe alcançou, ou a fuga continua
const finishStep = (world, events, isSwallowed = false) => {
  const topSpeed = Math.max(world.tally.topSpeed ?? 0, Math.round(Math.abs(world.hero.vx)));
  const settled = { ...world, score: pointsFor(world), tally: { ...world.tally, topSpeed, distance: Math.round(world.furthest - world.level.start.x) } };
  if (events.some(({ type }) => type === 'door')) return { world: settled, events }; // já está do outro lado, e nada mais o alcança aqui
  if (isHome(settled)) return { world: settled, events: [...events, { type: 'escaped' }] };
  if (leadOf(settled) > CONFIG.fire.deathLead && !isSwallowed) return { world: settled, events };
  if (settled.hero.chances === 0) return { world: settled, events: [...events, { type: 'caught' }] };

  // o ovo de ema guardado vira uma segunda chance: empurrão para a frente e o fogo recua
  // ou, na lava que sobe, o joga para o alto, a salvo dela por um instante
  const { x, chances } = settled.hero, thrown = isSwallowed ? { vx: 0, vy: 640, spared: 2.4 } : { vx: 330, vy: 380, facing: 1 };
  const rescued = { ...settled.hero, ...freed, ...thrown, chances: chances - 1, immune: 1.6, stumble: 0, leapFrom: -Infinity };
  const fire = settled.fire && { x: Math.min(settled.fire.x, x - CONFIG.fire.rescueGain) };
  return { world: { ...settled, hero: rescued, fire }, events: [...events, { type: 'rescue' }] };
};

