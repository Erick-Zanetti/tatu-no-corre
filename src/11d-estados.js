// --- Armazenamento ----------------------------------------------------------------------------------

// O navegador pode bloquear o localStorage (modo privado, página embutida): o jogo continua sem salvar
const storage = {
  read(key, fallback) {
    try {
      return window.localStorage.getItem(key) ?? fallback;
    } catch {
      return fallback;
    }
  },
  // O que foi guardado em JSON; null se não há nada ou se o texto está estragado, e aí "complaint" vai para o console
  readJson(key, complaint) {
    try {
      return JSON.parse(storage.read(key, 'null'));
    } catch (error) {
      if (complaint) console.warn(complaint, error);
      return null;
    }
  },
  // Devolve se coube
  write(key, value) {
    try {
      window.localStorage.setItem(key, String(value));
      return true;
    } catch (error) {
      console.warn('Não foi possível salvar:', error);
      return false;
    }
  },
  remove(key) {
    try {
      window.localStorage.removeItem(key);
    } catch {
      // bloqueado: não havia nada guardado
    }
  },
};

// --- Estados ----------------------------------------------------------------------------------------
// MENU tem seis telas ("screen"): title, map (a trilha das fases), skills e wardrobe (a toca), album (os filhotes dos ovos) e trophies
// (conquistas).
// PLAYING é a fuga; ESCAPED, a chegada ao abrigo, com a placa de fase completa; GAME_OVER, quando o fogo alcança.

const modeOf = (profile) => MODES.find(({ id }) => id === profile.mode);

// O que o jogador já viu na toca e nas conquistas. O que aparece depois disso ganha a marca de novidade, até ele ir olhar. Vale enquanto
// o jogo está aberto
const chicksOf = (profile) => EGG_STAGES.flatMap(({ id }) => (
  levelRecord(profile, id).eggs.flatMap((isSaved, i) => (isSaved ? [`${id}-${i}`] : []))));
const knownOf = (profile) => ({ owned: profile.owned, done: profile.done, chicks: chicksOf(profile), pequis: profile.pequis });

// O que ele aprende ao sair de cada tela. Roupa também se paga em pequis: gastá-los faz do próximo preço ao alcance uma novidade
const LESSONS = {
  wardrobe: ({ owned, pequis }, known) => ({ owned, pequis: Math.min(pequis, known.pequis) }),
  album: (profile) => ({ chicks: chicksOf(profile) }),
  trophies: ({ done }) => ({ done }),
  skills: ({ pequis }) => ({ pequis }),
};
const learnFrom = ({ screen, profile, ui: { known } }) => ({ ...known, ...LESSONS[screen]?.(profile, known) });

// As novidades de cada tela: peças, filhotes, conquistas e as habilidades que os pequis passaram a pagar
const newsIn = ({ profile, ui: { known = knownOf(profile) } = {} }) => {
  const isNews = (list) => (one) => !list.includes(one);
  const isPayable = ({ id }) => {
    const price = nextSkillPrice(profile, id);
    return price !== null && price <= profile.pequis && price > known.pequis;
  };
  return {
    wardrobe: profile.owned.filter(isNews(known.owned)), album: chicksOf(profile).filter(isNews(known.chicks)),
    trophies: profile.done.filter(isNews(known.done)), skills: SKILLS.filter(isPayable).map(({ id }) => id),
  };
};
const hasNewsIn = (game, ...screens) => { const news = newsIn(game); return screens.some((screen) => news[screen].length > 0); };

// O mundo de uma fase, pronto para a largada. "index" é o número dela em STAGES: a trilha, o refúgio e as secretas. A mesma semente dá
// o mesmo mundo, e depois da largada nada mais se sorteia nele
const freshWorld = (profile, index, view, seed = newSeed()) => {
  const level = levelAt(index);
  return withSeed(seed, () => createWorld(level, view, abilitiesFrom(profile.skills), modeOf(profile), level.furnish?.(profile)));
};

const createGame = (view, profile, index = nextLevel(profile)) => {
  const world = freshWorld(profile, index, view);
  return {
    state: STATE.MENU,
    screen: 'title',
    stateTime: 0,
    time: 0,
    paused: false,
    resume: 0,
    opens: false, // a fase entra se abrindo em volta do tatu
    newRecord: false,
    newEggs: [], // ovos secretos salvos pela primeira vez nesta chegada
    newBadges: [], // e os selos
    before: profile, // o progresso de antes do fim da fuga, para as placas e o mapa mostrarem o que mudou
    earned: 0,
    today: 0, // o dia de hoje, para a fase do dia (11i)
    isLucky: false, // a chegada foi à fase do dia
    profile,
    ghost: NO_GHOST,
    tape: null, // os comandos desta fuga, para ela poder ser refeita
    options: USUAL_OPTIONS,
    tuning: false, // a placa aberta por cima de outra tela, pelo nome dela em OVER_SCREENS (12g)
    book: {}, // as melhores fugas de quem joga (11g)
    player: null, // quem ele é no servidor do ranking
    ranking: NEW_BOARD,
    standing: null, // o que o servidor disse da última fuga: { level, rank: { points, time }, isBest }
    rival: null, // quem se desafiou no ranking, até se sair da fase: { level, name, trail }
    index, // a fase que está carregada
    world,
    effects: createEffects(),
    scene: null, // a cena da chegada ao refúgio, enquanto passa (veja ARRIVAL)
    told: {}, // quantas vezes cada dica já apareceu nesta fuga
    sky: { phase: phaseAt(world) },
    // o que está sendo olhado nos menus, e quando a toca abriu. No mapa, "level" é a fase escolhida, "gazeFrom" e "gazeAt",
    // de onde o tatuzinho saiu e quando, "clue" e "clueAt", a pista do cartão, e "before", o progresso de antes do último avanço
    ui: {
      browse: profile.wearing, slot: 'color', page: 0, sheet: 0, skill: SKILLS[0].id, openedAt: -10, enteredAt: -10,
      level: index, gazeFrom: spotOf(index), gazeAt: -10, clue: 0, clueAt: 0, before: null,
      home: 'title', // a tela a que o "voltar" da toca leva (veja homeOf)
      isInner: false, // a placa das línguas foi aberta por dentro da dos ajustes
      refused: null, bought: null, // o botão que acabou de dizer não e o que acabou de vender, e quando: { id, at }
      known: knownOf(profile),
    },
  };
};

// A fase que ainda não se abriu: o primeiro passo dela espera as pinturas do cenário
const isWaiting = ({ state, opens, stateTime }) => state === STATE.PLAYING && opens && stateTime === 0;

const startRun = (game, view, index = game.index, seed = newSeed()) => {
  const world = freshWorld(game.profile, index, view, seed);
  const isNewPlace = index !== game.index || [STATE.MENU, STATE.ESCAPED].includes(game.state);
  return {
    ...game,
    state: STATE.PLAYING,
    screen: 'title',
    stateTime: 0,
    paused: false,
    tuning: false,
    resume: 0,
    opens: isNewPlace || isWaiting(game), // tentar de novo é na hora
    newRecord: false,
    newEggs: [],
    newBadges: [],
    index,
    world,
    ghost: freshGhost(world.level, game.profile.mode, game.rival),
    tape: world.level.exit ? blankTape(seed, game.profile.skills) : null,
    effects: createEffects(),
    scene: null,
    told: {},
    standing: null,
    sky: { phase: phaseAt(world) },
    ui: { ...game.ui, level: index },
  };
};

// O fogo alcançou: guarda o que se juntou e o que se descobriu
const finishRun = (game) => ({
  ...game,
  state: STATE.GAME_OVER,
  stateTime: 0,
  before: game.profile,
  earned: earnedPequis(game.world),
  isLucky: false,
  profile: bankRun(game.profile, game.world, false),
});

// Chegou ao abrigo: soma os pontos da chegada e salva os ovos que trouxe
const finishLevel = (game) => {
  const { profile } = game, world = { ...withArrival(game.world), pequis: game.world.pequis + CONFIG.score.escapePequis };
  const { level } = world, before = levelRecord(profile, level.id), usual = earnedPequis(world), isLucky = luckyLevel(profile, game.today)?.id === level.id;
  const banked = isLucky ? payLucky(bankRun(profile, world, true), usual, game.today) : bankRun(profile, world, true);
  const sealsOf = (record) => [badgesOf(level, record), goldsOf(level, record)];
  const had = sealsOf(before), has = sealsOf(levelRecord(banked, level.id));
  return {
    ...game,
    state: STATE.ESCAPED,
    stateTime: 0,
    world,
    newRecord: world.score > before.best,
    newEggs: world.eggs.filter((egg) => !before.eggs[egg]),
    ghost: { ...game.ghost, isFastest: isFastest(game.ghost, world) },
    newBadges: BADGES.filter((_, i) => has.some((won, kind) => won[i] && !had[kind][i])).map(({ id }) => id),
    before: profile,
    earned: usual * (isLucky ? LUCKY.times : 1),
    isLucky,
    profile: banked,
  };
};

// Achou uma porta secreta: guarda o que trazia, e a fuga segue em outra fase
const leaveByDoor = (game, to) => ({ ...game, state: STATE.ESCAPED, before: game.profile, profile: bankDoor(game.profile, game.world, to) });

// As conquistas que saíram no fim desta fuga
const prizesOf = ({ profile, before }) => ACHIEVEMENTS.filter(({ id }) => profile.done.includes(id) && !before.done.includes(id));

// Pousada a placa do fim da fuga, cada coisa tem a sua hora ("at", em segundos desde então) e o seu som: os selos novos carimbam, os
// ovos novos quicam e, por último, chegam os prêmios das conquistas, um a um
const CUE_TIMES = Object.freeze({ first: 1.15, gap: 0.45, prizeGap: 0.7 });
const PRIZE_SOUND = Object.freeze({ name: 'stamp', pitch: 1.5 });
const signalCue = (part, sound) => ({ part, event: { type: 'signal', id: part, sound } });
const cuesOf = ({ newBadges, newEggs }) => [
  ...newBadges.map((id) => signalCue(`seal${BADGES.findIndex((badge) => badge.id === id)}`, 'stamp')),
  ...newEggs.map((egg) => ({ part: `egg${egg}`, event: { type: 'bounce' } })),
].map((cue, i) => ({ ...cue, at: CUE_TIMES.first + CUE_TIMES.gap * i }));
const prizeCues = (game) => prizesOf(game).map((goal, i) => (
  { ...signalCue(goal.id, PRIZE_SOUND), goal, at: CUE_TIMES.first + CUE_TIMES.gap * cuesOf(game).length + CUE_TIMES.prizeGap * i }
));
const ringCues = (game, now) => (
  [...cuesOf(game), ...prizeCues(game)].filter(({ at }) => game.stateTime < at && now >= at).map(({ event }) => event));

// --- Feitos da fuga ------------------------------------------------------------------------------------

// O que ele fez neste passo: os tropeços, que custam o selo CASCUDO, e o que mostra que já sabe jogar, para a dica não se repetir
const FULL_LEAP = CONFIG.jump.speed ** 2 / (2 * CONFIG.jump.gravity); // a altura do pulo com o botão seguro até o fim
const featsOf = ({ hero, map, tally }, { move, rollHeld }, events) => {
  const count = (...types) => events.filter(({ type }) => types.includes(type)).length, grips = count('climb');
  const isLeaping = isAloft(hero) && Number.isFinite(hero.leapFrom);
  const isDug = ({ type, plug: id }) => type === 'open' && map.plugs.some((piece) => piece.id === id && piece.opens === 'dig');
  const feats = {
    tumbles: count('stumble', 'burn'), strokes: count('stroke'), heaves: count('heave'),
    climbs: hero.climbing ? grips : 0, vines: hero.vine ? grips : 0,
    digs: events.filter(isDug).length,
    // daqui para baixo, uma vez por fuga basta
    lefts: !tally.lefts && hero.grounded && move < 0 && hero.vx < -120 ? 1 : 0,
    leaps: !tally.leaps && isLeaping && hero.y - hero.leapFrom > FULL_LEAP * 0.8 ? 1 : 0,
    dives: !tally.dives && hero.diving && rollHeld ? 1 : 0,
  };
  return Object.fromEntries(Object.entries(feats).filter(([, amount]) => amount > 0));
};

// --- Dicas ------------------------------------------------------------------------------------------

const isNearby = ({ hero, items }, reach, test) => items.some((item) => (
  Math.abs(item.x - hero.x) < reach && Math.abs(item.height - hero.y) < 60 && test(item)
));
const plugNearby = ({ hero, ground }, reach, how) => ground.shut.some(({ opens, x, width, tops }) => (
  opens === how && Math.abs(x + width / 2 - hero.x) < reach && Math.abs(tops[0] - hero.y) < 90
));
const isIn = ({ hero, ground }, isWater) => (
  hero.wet && ground.pools.some((pool) => (pool.kind === 'water') === isWater && isUnder(pool, hero))
);

// Um barranco logo à frente: seguindo o chão, ele sobe de uma vez, mais do que se pula por acaso, e a parede deixa escalar
const bankAhead = ({ hero, ground }) => {
  let y = hero.y;
  for (let away = 8; hero.grounded && away <= 68; away += 4) {
    const x = hero.x + hero.facing * away, wall = wallAt(ground, x, y + 14, y + 34);
    if (wall) return wall.top > y + 44 && canClimb(wall, y);
    y = floorAt(ground, x, y + 8);
  }
  return false;
};
const vineNearby = ({ hero, ground }) => ground.vines.some(({ x, top, bottom }) => (
  Math.abs(x - hero.x) < 130 && top > hero.y + 20 && bottom < hero.y + 130
));
const steepAhead = ({ hero, ground }, reach) => {
  const x = hero.x + reach * 0.4;
  return hero.grounded && !isCurled(hero) && hero.vx > 100 && slopeAt(ground, x, floorAt(ground, x, hero.y + 30)) < -0.45;
};

// O que não é óbvio, uma coisa por vez, na hora de usar. "applies" diz se a ocasião está a menos de "reach" px, e "learned", se
// o jogador já fez aquilo alguma vez: aí a dica some de vez. "keys" são os comandos, que aparecem desenhados. A que é "isUrgent" não
// espera a fala anterior acabar: sem ela, não se passa do primeiro obstáculo
const TIPS = [
  { text: 'CADA PULO É UMA BRAÇADA', keys: '↑', learned: ({ strokes }) => strokes > 2, applies: (world) => isIn(world, true) },
  { text: 'SEGURE PARA MERGULHAR', keys: '↓', learned: ({ dives }) => dives > 0, applies: (world) => isIn(world, true) },
  { text: 'PULE SEM PARAR PARA SAIR', keys: '↑', learned: ({ heaves }) => heaves > 2, applies: (world) => isIn(world, false) },
  { text: 'SEGURE PARA AGARRAR O CIPÓ', keys: '↑', learned: ({ vines }) => vines > 0, applies: vineNearby },
  {
    text: 'PARADO, SEGURE PARA CAVAR', keys: '↓', learned: ({ digs }) => digs > 0,
    applies: (world, reach) => plugNearby(world, reach * 0.35, 'dig'),
  },
  { text: 'SIGA CONTRA O BARRANCO E ESCALE', keys: '→', learned: ({ climbs }) => climbs > 0, applies: bankAhead },
  {
    text: 'SEGURE PARA PULAR MAIS ALTO', keys: '↑', learned: ({ leaps }) => leaps > 0, isUrgent: true,
    applies: (world, reach) => isNearby(world, reach, (item) => item.kind === 'obstacle'),
  },
  {
    text: 'ENROLADO E VELOZ, QUEBRA!', keys: '↓', learned: ({ smashes }) => smashes > 0,
    applies: (world, reach) => isNearby(world, reach, (item) => item.breakable) || plugNearby(world, reach * 0.6, 'roll'),
  },
  {
    text: 'QUIQUE NAS COSTAS!', keys: '↑', learned: ({ bounces }) => bounces > 0,
    applies: (world, reach) => isNearby(world, reach, (item) => item.kind === 'animal' && item.awake),
  },
  { text: 'ROLE NA DESCIDA!', keys: '↓', learned: ({ topSpeed }) => topSpeed > 360, applies: steepAhead },
];

// Tempos da tarja: letras lidas por segundo, saída e respiro entre uma dica e outra. A mesma dica aparece até "turns" vezes numa
// fuga, e fica no máximo "stay" vezes o tempo de leitura. Quem lê depressa precisa de "glance" vezes esse tempo
const TIP_TIMES = Object.freeze({ letters: 15, leave: 0.18, rest: 1.2, turns: 2, stay: 2.5, glance: 0.75 });
const readingTime = ({ text, least = CONFIG.tips.minTime }) => Math.max(least, lettersIn(say(text)) / TIP_TIMES.letters);
// Placa que ainda não deu tempo de ler: a seguinte espera a vez
const isUnread = (tip) => Boolean(tip?.isSign) && tip.gone === undefined && tip.age < readingTime(tip) * TIP_TIMES.glance;
const signTip = ({ text, keys }) => ({ text, keys, isSign: true, age: 0 });

// Coisa que tem o que contar ("tells") a quem chega bem perto e devagar, como o ninho vazio do refúgio: fala a mais próxima
const tellerNear = (items, hero) => {
  if (Math.abs(hero.vx) > 90) return undefined;
  const farOf = (item) => Math.abs(centerX(item) - hero.x);
  const tellers = items.filter((item) => item.tells && farOf(item) < 34 && Math.abs(item.height - hero.y) < 60);
  const [nearest] = tellers.sort((a, b) => farOf(a) - farOf(b));
  return nearest && { text: nearest.tells };
};

// Uma placa a que o tatu chega em menos de um segundo tomaria o lugar da dica antes de dar tempo de ler
const isSignAhead = ({ items, hero }, reach) => items.some((item) => {
  const gap = (centerX(item) - hero.x) * Math.sign(hero.vx) - reach;
  return item.kind === 'sign' && gap > 0 && gap < Math.abs(hero.vx) && Math.abs(item.height - hero.y) < 110;
});

// Quem fala na tarja do alto: a placa do caminho por que o tatu passa ou, sem ela, a dica da ocasião. Um aviso cala os dois, mas
// a placa espera a vez, e em "next" espera a que chega antes de se ler a outra. Cada fala fica o bastante para ser lida, mesmo que
// a ocasião passe antes, e sai assim que o jogador faz o que ela ensina
const nextTip = ({ profile: { bests }, options, effects: { tip, banner: notice }, told }, world, dt) => {
  const { hero, items, tally } = world, { reach } = CONFIG.tips;
  const known = { ...bests, ...tally, topSpeed: Math.max(bests.topSpeed ?? 0, tally.topSpeed ?? 0) };
  const near = 100, isClose = (item) => Math.abs(centerX(item) - hero.x) < near && Math.abs(item.height - hero.y) < 110;
  const post = items.find((item) => item.kind === 'sign' && isClose(item)), sign = post ?? tellerNear(items, hero);
  const isNew = sign && sign.text !== tip?.text;
  if (isNew && !(post && isUnread(tip))) return signTip(sign);
  const next = isNew ? signTip(sign) : tip?.next;
  if (notice) return tip?.isSign ? { ...tip, next } : null;
  if (next && !isUnread(tip)) return next;
  const isTeaching = options.tips && !hero.ride; // levado por um vagonete, não há o que ensinar
  if (!isTeaching && !tip?.isSign) return null;
  const timesOf = ({ text }) => told[text] ?? 0, isDue = (one) => !one.learned(known) && one.applies(world, reach);
  const urgent = sign || !isTeaching ? undefined : TIPS.find((one) => one.isUrgent && !timesOf(one) && isDue(one));
  if (urgent && !isSignAhead(world, near)) return { ...urgent, age: 0 };
  if (!tip?.text) {
    if (tip?.rest > dt) return { rest: tip.rest - dt };
    const [found] = TIPS.filter((one) => timesOf(one) < TIP_TIMES.turns && isDue(one)).sort((a, b) => timesOf(a) - timesOf(b)); // a menos dita, antes
    return found && !isSignAhead(world, near) ? { ...found, age: 0 } : null;
  }
  if (tip.gone !== undefined) return tip.gone + dt < TIP_TIMES.leave ? { ...tip, gone: tip.gone + dt } : { rest: TIP_TIMES.rest };
  const time = readingTime(tip), isRead = tip.age > time, isStale = tip.age > time * TIP_TIMES.stay;
  const isLearned = !tip.isSign && tip.learned(known);
  const isOver = tip.isSign ? isRead && !sign : isStale || (isRead && !tip.applies(world, reach));
  return isOver || (isLearned && tip.age > 0.7) ? { ...tip, gone: 0 } : { ...tip, next, age: tip.age + dt };
};

// --- Depois da fuga -----------------------------------------------------------------------------------

const STILL = Object.freeze({ move: 0, jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false });

// Depois de alcançar o tatu, que se enterra a tempo, o fogo passa por cima e vai embora
const stepAftermath = (world, view, dt) => {
  const hero = { ...world.hero, y: Math.max(floorAt(world.ground, world.hero.x, world.hero.y + 4), world.hero.y - 320 * dt), facing: 1 };
  return { ...world, hero, time: world.time + dt, fire: { x: world.fire.x + 430 * dt }, camera: stepCamera(world, hero, view, dt) };
};

// No abrigo, ele entra mais um pouco e descansa; o fogo chega até a porta e não passa. Quem entra num pulo é freado ali dentro, e quem
// passou da porta voando volta para ela
const stepArrival = (world, view, dt) => {
  const { level: { exit }, hero, ground, abilities } = world, depth = hero.x - exit.x - 44, isInside = depth > 0;
  const settled = hero.grounded ? { ...hero, rolling: false, rollHold: 0 } : { ...hero, vx: hero.vx * Math.max(0, 1 - 10 * dt) };
  const { hero: next } = stepHero(isInside ? settled : hero, { ...STILL, move: depth > 36 ? -1 : isInside ? 0 : 1 }, ground, abilities, dt);
  const fire = { x: Math.min(Math.max(world.fire.x, exit.x - 700) + 150 * dt, exit.x - (exit.shield ?? 150)) };
  return { ...world, hero: next, fire, time: world.time + dt, camera: stepCamera(world, next, view, dt) };
};

// Com o tatuzinho parado há um instante no mapa, carrega a fase escolhida: o cenário dela vai sendo pintado enquanto se lê o
// cartão. Antes disso não, para a pintura não travar a caminhada
const settleMap = (game, view) => {
  const { screen, ui, index, time, profile } = game;
  if (screen !== 'map' || ui.level === index || time < ui.gazeAt + 2.2 || !canEnter(profile, ui.level)) return game;
  const world = freshWorld(profile, ui.level, view);
  return { ...game, world, index: ui.level, sky: { phase: phaseAt(world) } };
};

// Avança o jogo inteiro um passo, sem efeitos colaterais: quem chama toca os sons e salva o progresso
const stepGame = (game, input, view, dt) => {
  const base = {
    ...game,
    time: game.time + dt,
    stateTime: game.stateTime + dt,
    effects: stepEffects(game.effects, dt),
  };
  if (game.state === STATE.GAME_OVER || game.state === STATE.ESCAPED) {
    const world = (game.state === STATE.ESCAPED ? stepArrival : stepAftermath)(game.world, view, dt);
    return { game: { ...base, world }, events: ringCues(game, base.stateTime) };
  }
  if (game.state !== STATE.PLAYING) return { game: settleMap(base, view), events: [] };
  if (game.resume > 0) return { game: { ...base, resume: game.resume - dt }, events: [] };
  const { game: acted, events: cues } = game.scene ? ARRIVAL.step(base, dt) : { game: base, events: NOTHING };
  const given = ARRIVAL.inputOf(acted, input), { world, events } = stepWorld(acted.world, given, view, dt);
  const counted = { ...world, tally: mergeTally(world.tally, featsOf(world, given, events)) };
  const tip = acted.scene ? null : nextTip(acted, counted, dt), isNew = tip?.age === 0 && !tip.isSign;
  const told = isNew ? { ...game.told, [tip.text]: (game.told[tip.text] ?? 0) + 1 } : game.told;
  const now = { ...acted, world: counted, effects: { ...acted.effects, tip }, told, sky: { phase: phaseAt(counted) } };
  const ghost = stepGhost(game.ghost, game.world, now, dt), tape = noteInput(game.tape, given);
  return { game: { ...now, ghost, tape }, events: [...cues, ...events] };
};

// --- Pedidos dos menus --------------------------------------------------------------------------------
// Cada pedido recebe o jogo, os dados do botão e o tamanho da tela, e devolve o jogo novo, o som que o acompanha e, quando há um passo
// seguinte, o botão para onde o foco das teclas vai ("focus")

const cycle = (list, current, step) => list[wrap(list.indexOf(current) + step, list.length)];

// O segundo clique de um clique duplo em TOCA cai no que apareceu embaixo do dedo, e não pode virar compra
const justOpened = ({ time, ui }) => time - ui.openedAt < 0.4;

// A fase em que se fica depois desta fuga: a seguinte, se esta foi completada
const stageAhead = ({ state, index, profile }) => (state === STATE.ESCAPED ? stageAfter(profile, index) : index);

// Quem entra na toca vindo de uma fuga volta dela para o mapa, a um passo de jogar de novo; quem vem do título, para ele
const homeOf = ({ state, screen, ui }) => {
  if (state !== STATE.MENU) return 'map';
  return screen === 'title' ? 'title' : ui.home;
};

// Abre o mapa. Do título, o tatuzinho já espera na próxima fase por fazer; da toca, na que se deixou; de uma fuga, ele sai da fase em
// que estava, e, se ela acabou de ser completada, primeiro o fogo avança no mapa e depois ele caminha até a seguinte
const openMap = (game) => {
  const { state, screen, index, profile, time } = game, isMenu = state === STATE.MENU;
  const settled = screen === 'title' ? journeyStop(profile) : game.ui.level; // onde ele já estava parado
  const level = isMenu ? settled : stageAhead(game), from = isMenu ? level : index;
  const before = state === STATE.ESCAPED && index < LEVELS.length ? game.before : null; // fora da trilha, nada queima
  const isNew = before && levelRecord(profile, game.world.level.id).done === 1, gazeAt = time + (isNew ? 1.1 : 0.25);
  return { ...game.ui, level, gazeFrom: spotOf(from), gazeAt, clueAt: time, before, openedAt: time };
};

// Quando se entrou no lugar de agora, para o painel dele chegar deslizando: de uma aba da toca para a outra, continua-se no mesmo
const DEN_SCREENS = new Set(['skills', 'wardrobe', 'album']);
const entryTime = ({ state, screen, time, ui }, next) => (
  state === STATE.MENU && DEN_SCREENS.has(screen) && DEN_SCREENS.has(next) ? ui.enteredAt : time);

// O jogo com alguma coisa mudada no que se olha nos menus ou na placa do ranking
const withUi = (game, changes) => ({ ...game, ui: { ...game.ui, ...changes } });
const withRanking = (game, changes) => ({ ...game, ranking: { ...game.ranking, ...changes } });

// O que agora não dá: o botão balança, e a tela dele diz por quê
const refuse = (game, id) => ({ game: withUi(game, { refused: { id, at: game.time } }), sound: 'denied' });
const sell = (game, profile, id) => withUi({ ...game, profile }, { bought: { id, at: game.time } });
// Uma peça no provador: aparece no tatu, sem ser vestida
const tryOn = (game, { slot, id }) => withUi(game, { slot, browse: { ...game.ui.browse, [slot]: id } });

const MENU_ACTIONS = {
  refuse: (game, { id }) => refuse(game, id),
  // Fechar volta um passo: a pergunta de apagar e a placa das línguas aberta por dentro da dos ajustes ("isInner") devolvem a ela, e o
  // cartão de uma pessoa, à lista
  tuning: (game, { open, sign = 'options' }) => {
    const { tuning, ui } = game, isInner = open && tuning === 'options' && sign === 'tongues';
    const isOverOptions = tuning === 'erase' || (tuning === 'tongues' && ui.isInner);
    const under = isOverOptions ? 'options' : tuning === 'person' && 'ranking';
    return { game: withUi({ ...game, tuning: open ? sign : under }, { sheet: 0, isInner }), sound: 'click' };
  },
  sheet: (game, { to }) => ({ game: withUi(game, { sheet: to }), sound: 'click' }),
  board: (game, { change }) => ({ game: { ...game, ranking: lookAtBoard(game.ranking, change) }, sound: 'click' }),
  pick: (game, { run }) => ({ game: withRanking({ ...game, tuning: 'person' }, { picked: run, notice: null }), sound: 'click' }),
  letter: (game, { letter }) => ({ game: { ...game, ranking: typeLetter(game.ranking, letter) }, sound: 'click' }),
  askLeave: (game) => ({ game: withRanking(game, { isLeaving: true, askedAt: game.time }), sound: 'click' }),
  boardPage: (game) => ({ game: withRanking(game, { page: game.ranking.page + 1 }), sound: 'click' }),
  speak: (game, { code }) => ({ game: { ...game, tuning: false, options: { ...game.options, language: code } }, sound: 'click' }),
  tune: (game, { id, step }) => ({ game: { ...game, options: changeOption(game.options, id, step) }, sound: 'click' }),
  open: (game, { screen }, view) => {
    const isFresh = game.state !== STATE.MENU, home = homeOf(game);
    const shelf = { browse: game.profile.wearing, page: null, nest: null, openedAt: game.time, home };
    const ui = screen === 'map' ? openMap(game) : { ...game.ui, ...shelf, ...(isFresh && { level: stageAhead(game) }) };
    const known = isFresh ? game.ui.known : learnFrom(game), enteredAt = entryTime(game, screen);
    const opened = { ...game, screen, ui: { ...ui, known, enteredAt }, tuning: false, rival: null };
    if (!isFresh) return { game: opened, sound: 'click' };
    // Vindo de uma fuga, o cenário recomeça limpo, na mesma fase ou, fora do mapa, na que vem depois dela
    const index = screen === 'map' ? game.index : ui.level, { world, sky, effects } = createGame(view, game.profile, index);
    return { game: { ...opened, state: STATE.MENU, stateTime: 0, paused: false, scene: null, world, sky, index, effects }, sound: 'click' };
  },
  // No mapa: escolher uma fase. O tatuzinho caminha até ela, e o cenário dela só é carregado quando ele para (settleMap)
  lookLevel: (game, { level }) => {
    if (level === game.ui.level) return { game };
    return { game: withUi(game, { level, gazeFrom: walkerAt(game), gazeAt: game.time, clue: 0, clueAt: game.time }), sound: 'click' };
  },
  mode: (game, { id }) => ({
    game: { ...game, profile: { ...game.profile, mode: id } }, sound: 'click', focus: id === game.profile.mode ? 'play' : null,
  }),
  // No cartão do refúgio: o mapa vira do outro lado, e as fases com ele
  flip: (game) => {
    const profile = { ...game.profile, flipped: !game.profile.flipped };
    return { game: withUi({ ...game, profile }, { flippedAt: game.time }), sound: 'secret' };
  },
  clue: (game) => ({ game: withUi(game, { clue: clueOf(game) + 1, clueAt: game.time }), sound: 'click' }),
  page: (game, { to }) => ({ game: withUi(game, { page: to }), sound: 'click' }),
  // No álbum: quem mora neste ninho. O filhote responde com um pulinho
  lookNest: (game, { level, egg }) => {
    const isBorn = levelRecord(game.profile, albumShelves(game.profile)[level].id).eggs[egg];
    return { game: withUi(game, { nest: { level, egg }, nestAt: game.time }), sound: isBorn ? 'chirp' : 'click' };
  },
  lookSkill: (game, { id }) => ({ game: withUi(game, { skill: id }), sound: 'click' }),
  buySkill: (game, { id }) => {
    if (justOpened(game)) return { game };
    const profile = buySkill(game.profile, id), looking = withUi(game, { skill: id });
    return profile === game.profile ? refuse(looking, `skill-${id}`) : { game: sell(looking, profile, `skill-${id}`), sound: 'buy' };
  },
  tryOn: (game, piece) => ({ game: tryOn(game, piece) }),
  // Tocar numa peça já veste se for do jogador; senão, ela fica só no provador, e COMPRAR é o passo seguinte. A que é prêmio, tocada de
  // novo, diz que não se vende
  browse: (game, { slot, id }) => {
    const isOwned = game.profile.owned.includes(`${slot}:${id}`), isLooked = game.ui.slot === slot && game.ui.browse[slot] === id;
    if (isOwned) return { game: { ...tryOn(game, { slot, id }), profile: chooseOutfit(game.profile, slot, id) }, sound: 'click' };
    if (isLooked && rewardedBy(slot, id)) return refuse(game, `${slot}-${id}`);
    return { game: tryOn(game, { slot, id }), sound: 'click', focus: 'buy' };
  },
  buyOutfit: (game, { slot }) => {
    if (justOpened(game)) return { game };
    const id = game.ui.browse[slot], piece = `${slot}-${id}`, profile = chooseOutfit(game.profile, slot, id);
    if (profile === game.profile) return refuse(game, 'buy');
    const sold = sell(game, profile, piece), { known } = game.ui;
    const seen = { ...known, owned: [...known.owned, `${slot}:${id}`] }; // o que se acabou de comprar não é novidade
    return { game: withUi(sold, { known: seen }), sound: 'buy', focus: piece };
  },
};

const reduceMenu = (game, action, view) => MENU_ACTIONS[action.type](game, action, view);

// --- Cores da roupa -----------------------------------------------------------------------------------
// O casco e a peça do pescoço mudam de cor trocando as cores deles na paleta em uso; os desenhos continuam os mesmos.

// Quanto uma cor [r, g, b] parece clara. O 1 no fim evita dividir por zero
const brightnessOf = ([red, green, blue]) => red * 0.3 + green * 0.59 + blue * 0.11 + 1;

// As peças só trazem a cor do dia. Nas outras três horas ela escurece na mesma proporção que a cor original da paleta e
// puxa 35% para o tom dela, que já tem o alaranjado da tarde ou o azul da noite
const dyeTones = (original, day) => original.map((tone, hour) => {
  if (hour === 0) return day;
  const dimming = brightnessOf(tone) / brightnessOf(original[0]);
  return tone.map((channel, i) => Math.min(255, lerp(day[i] * dimming, channel, 0.35)));
});

// As últimas combinações, para não refazer a conta em todo quadro: o mapa alterna duas, a dele e a da fase escolhida
const palettes = new Map();
const wearColors = ({ color, neck }, biome) => {
  const key = `${color}:${neck}:${biome.id}`;
  if (!palettes.has(key)) {
    if (palettes.size > 5) palettes.delete(palettes.keys().next().value);
    palettes.set(key, paletteFor({ color, neck }, biome));
  }
  activePalette = palettes.get(key);
};
const paletteFor = ({ color, neck }, biome) => {
  // a cor do bioma pode vir só com o tom do dia ou já com as quatro horas; a da roupa vem por cima
  const tones = { ...biome.tones, ...findOutfit('color', color).tones, ...findOutfit('neck', neck).tones };
  const unknown = Object.keys(tones).find((name) => !COLOR[name]);
  if (unknown) throw new Error(`Não existe a cor "${unknown}" na paleta (bioma "${biome.id}")`);
  return PALETTE_RGB.map((original, i) => {
    const tone = tones[COLOR_NAMES[i]];
    if (!tone) return original;
    return Array.isArray(tone) ? tone.map(hexToRgb) : dyeTones(original, hexToRgb(tone));
  });
};

