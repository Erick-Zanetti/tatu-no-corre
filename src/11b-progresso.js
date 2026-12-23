// --- Progresso do jogador ----------------------------------------------------------------------------
// Fica salvo no navegador: pequis guardados, habilidades, roupas, totais para as conquistas e o que se fez em cada fase.

const SKILLS = deepFreeze([
  { id: 'pace', name: 'FÔLEGO', info: 'CORRE MAIS RÁPIDO', icon: 'skillPace' },
  { id: 'burst', name: 'ARRANQUE', info: 'ARRANCA E ESCALA MAIS DEPRESSA', icon: 'skillBurst' },
  { id: 'leap', name: 'SALTO', info: 'PULA MAIS ALTO', icon: 'skillLeap' },
  { id: 'shell', name: 'CASCO', info: 'SOFRE MENOS E QUEBRA MAIS', icon: 'skillShell' },
  { id: 'nose', name: 'FARO', info: 'ATRAI PEQUI E FAREJA OVO SECRETO', icon: 'skillNose' },
]);
const SKILL_PRICES = Object.freeze([30, 90, 200, 380, 600]); // preço de cada nível, em pequis

const EGGS_PER_LEVEL = 3;
const NO_EGGS = Object.freeze([false, false, false]);
// O que se guarda de cada fase: quantas vezes foi completada, melhores pontos e tempo (em décimos de segundo), ovos salvos e
// vistos, se já houve uma chegada sem tropeço ("clean") e em que modos ela foi completada
const NEW_LEVEL = deepFreeze({ done: 0, best: 0, time: 0, eggs: NO_EGGS, seen: NO_EGGS, clean: false, modes: [], flipped: false });
const levelRecord = (profile, id) => profile.levels[id] ?? NEW_LEVEL;

const countEggs = (eggs) => eggs.filter(Boolean).length;
const secretsFound = ({ levels }) => Object.values(levels).reduce((total, { eggs }) => total + countEggs(eggs), 0);
const levelsDone = ({ levels }) => LEVELS.filter(({ id }) => levels[id]?.done > 0).length; // só as da trilha

// A jornada inteira: a soma dos melhores de cada fase da trilha. O tempo só vale com todas cronometradas, e quem saiu de uma delas
// por uma porta secreta ainda não tem o tempo dela
const journeyTotals = (profile) => {
  const records = LEVELS.map(({ id }) => levelRecord(profile, id));
  return { best: sum(records.map(({ best }) => best)), time: records.every(({ time }) => time > 0) ? sum(records.map(({ time }) => time)) : 0 };
};

// Uma fase abre quando a anterior foi completada
const isOpen = (profile, index) => index === 0 || levelRecord(profile, LEVELS[index - 1].id).done > 0;

// Onde a viagem parou: a primeira fase aberta que ainda não foi completada, ou a última
const nextLevel = (profile) => {
  const pending = LEVELS.findIndex(({ id }) => levelRecord(profile, id).done === 0);
  return pending < 0 ? LEVELS.length - 1 : pending;
};

// Os três selos de cada fase, que dão motivo para voltar a ela. "note" diz o que se pede, e "isWon" olha o registro da fase. Quem já é
// ligeiro ainda pode chegar no tempo de ouro ("gold"), que troca o selo por outro
const byTime = (goal) => ({
  note: (level) => say('ATÉ {time}', { time: formatTime(level[goal]) }),
  isWon: (level, { time }) => time > 0 && time <= level[goal] * 10,
});
const BADGES = deepFreeze([
  { id: 'swift', name: 'LIGEIRO', icon: 'badgeSwift', ...byTime('par'), gold: { name: 'OURO', icon: 'badgeSwiftGold', ...byTime('gold') } },
  { id: 'tough', name: 'CASCUDO', icon: 'badgeTough', note: () => say('SEM TROPEÇO'), isWon: (_, { clean }) => clean === true },
  {
    id: 'keeper', name: 'GUARDIÃO', icon: 'badgeKeeper', note: () => say('OS TRÊS OVOS'),
    isWon: (_, { eggs }) => countEggs(eggs) === EGGS_PER_LEVEL,
  },
]);
const badgesOf = (level, record) => BADGES.map(({ isWon }) => isWon(level, record));
const goldsOf = (level, record) => BADGES.map(({ gold }) => Boolean(gold?.isWon(level, record)));
const badgesFound = (profile) => EGG_STAGES.flatMap((level) => badgesOf(level, levelRecord(profile, level.id))).filter(Boolean).length;

const cleanLevels = ({ levels }) => Object.values(levels).filter(({ clean }) => clean).length;
// Os modos já vencidos na fase em que foram mais
const modesBeaten = ({ levels }) => Math.max(0, ...Object.values(levels).map(({ modes }) => modes?.length ?? 0));

const timesDone = (id) => ({ levels }) => levels[id]?.done ?? 0;

// Conquistas: "stat" é o total acompanhado; "best" compara com a melhor fuga em vez da soma de todas; "count" conta direto
// no progresso. A recompensa é sempre uma peça do guarda-roupa: a chave é o lugar (color, neck ou hat) e o valor, a peça.
const ACHIEVEMENTS = deepFreeze([
  { id: 'first', name: 'PRIMEIRO ABRIGO', info: 'COMPLETE UMA FASE', count: levelsDone, goal: 1, reward: { neck: 'arara' } },
  { id: 'half', name: 'MEIO DO CAMINHO', info: 'COMPLETE 5 FASES', count: levelsDone, goal: 5, reward: { hat: 'ipe' } },
  {
    id: 'journey', name: 'ATÉ O VULCÃO', info: 'COMPLETE TODAS AS FASES',
    count: levelsDone, goal: () => LEVELS.length, reward: { hat: 'crownFlowers' },
  },
  { id: 'clutch', name: 'PRIMEIRA NINHADA', info: 'SALVE 3 OVOS SECRETOS', count: secretsFound, goal: 3, reward: { neck: 'beads' } },
  { id: 'nose', name: 'FARO FINO', info: 'SALVE 10 OVOS SECRETOS', count: secretsFound, goal: 10, reward: { color: 'lua' } },
  { id: 'nanny', name: 'BABÁ DO CERRADO', info: 'SALVE 20 OVOS SECRETOS', count: secretsFound, goal: 20, reward: { hat: 'crown' } },
  {
    id: 'secrets', name: 'REFÚGIO CHEIO', info: 'SALVE TODOS OS OVOS',
    count: secretsFound, goal: () => EGGS_IN_ALL, reward: { color: 'ouro' },
  },
  { id: 'clean', name: 'CASCA GROSSA', info: 'UMA FASE SEM TROPEÇAR', count: cleanLevels, goal: 1, reward: { hat: 'helmet' } },
  {
    id: 'modes', name: 'CONTRA TODO VENTO', info: 'UMA FASE NOS TRÊS MODOS',
    count: modesBeaten, goal: () => MODES.length, reward: { hat: 'wool' },
  },
  { id: 'badges', name: 'ÁLBUM DE SELOS', info: 'JUNTE 15 SELOS', count: badgesFound, goal: 15, reward: { neck: 'gold' } },
  { id: 'smashes', name: 'QUEBRA-CUPIM', info: 'QUEBRE 40 COISAS COM A BOLA', stat: 'smashes', goal: 40, reward: { color: 'canastra' } },
  {
    id: 'speed', name: 'LADEIRA ABAIXO', info: 'PASSE DE 500 DE VELOCIDADE',
    stat: 'topSpeed', best: true, goal: 500, reward: { color: 'guara' },
  },
  // as fases secretas: o nome só aparece depois que se consegue ("hidden")
  { id: 'inside', name: 'GENTE DA PEDRA', info: 'ESCAPE DE DENTRO DA PINTURA', hidden: true, count: timesDone('pintura'), goal: 1, reward: { color: 'tinta' } },
  { id: 'party', name: 'ANARRIÊ!', info: 'ESCAPE DO ARRAIAL', hidden: true, count: timesDone('arraial'), goal: 1, reward: { hat: 'corn' } },
  { id: 'miner', name: 'LUZ NO FUNDO', info: 'ESCAPE DA MINA VELHA', hidden: true, count: timesDone('mina'), goal: 1, reward: { hat: 'miner' } },
  {
    id: 'flipped', name: 'PELO AVESSO', info: 'COMPLETE AS 10 FASES AO AVESSO', hidden: true,
    count: (profile) => flippedLevels(profile), goal: () => LEVELS.length, reward: { color: 'avesso' },
  },
]);
const goalOf = ({ goal }) => (typeof goal === 'function' ? goal() : goal);

const EMPTY_PROFILE = deepFreeze({
  pequis: 0,
  mode: 'ventania',
  skills: {},
  totals: {},
  bests: {},
  levels: {},
  doors: [], // portas secretas já achadas: o id da fase a que cada uma leva
  done: [],
  arrived: false, // já viu a cena da chegada ao refúgio
  flipped: false, // o mapa está ao avesso (11h)
  luckyDay: 0, // o último dia em que a fase do dia pagou em dobro (11i)
  homed: null, // os ovos cujos filhotes já foram para casa no refúgio, como "campo/0" (veja FILA_REFUGIO)
  owned: ['color:caramelo', 'neck:red', 'hat:none'],
  wearing: { color: 'caramelo', neck: 'red', hat: 'none' },
});

// Só aproveita do que estava salvo o que tem o formato certo: dado corrompido ou antigo não quebra o jogo
const readProfile = () => {
  const saved = storage.readJson(CONFIG.storage.profile, 'Progresso salvo ilegível, começando do zero:');
  if (!saved || typeof saved !== 'object') return EMPTY_PROFILE;
  const count = (value) => (Number.isFinite(value) && value > 0 ? Math.floor(value) : 0);
  const counts = (map) => Object.fromEntries(Object.entries(map ?? {}).map(([key, value]) => [key, count(value)]));
  const flags = (list) => NO_EGGS.map((_, i) => Array.isArray(list) && list[i] === true);
  const done = ACHIEVEMENTS.filter(({ id }) => Array.isArray(saved.done) && saved.done.includes(id));
  // o prêmio de uma conquista já feita vem dela, porque numa versão antiga podia ser outro, e ele não se compra
  const bought = Array.isArray(saved.owned) ? saved.owned : [];
  const owned = [...new Set([...EMPTY_PROFILE.owned, ...bought, ...done.flatMap(outfitsOf)])].filter(
    (key) => typeof key === 'string' && findOutfit(...key.split(':')),
  );
  const wears = (slot) =>
    owned.includes(`${slot}:${saved.wearing?.[slot]}`) ? saved.wearing[slot] : EMPTY_PROFILE.wearing[slot];
  const levels = EGG_STAGES.filter(({ id }) => saved.levels?.[id] && typeof saved.levels[id] === 'object').map(({ id }) => {
    const { done, best, time, eggs, seen, clean, modes, flipped } = saved.levels[id];
    const beaten = MODES.map(({ id: mode }) => mode).filter((mode) => Array.isArray(modes) && modes.includes(mode));
    const numbers = { done: count(done), best: count(best), time: count(time) };
    return [id, { ...numbers, eggs: flags(eggs), seen: flags(seen), clean: clean === true, modes: beaten, flipped: flipped === true }];
  });
  return {
    pequis: count(saved.pequis),
    mode: MODES.some(({ id }) => id === saved.mode) ? saved.mode : EMPTY_PROFILE.mode,
    skills: Object.fromEntries(SKILLS.map(({ id }) => [id, Math.min(SKILL_PRICES.length, count(saved.skills?.[id]))])),
    totals: counts(saved.totals),
    bests: counts(saved.bests),
    levels: Object.fromEntries(levels),
    doors: SECRETS.filter(({ id, secret }) => secret.door && Array.isArray(saved.doors) && saved.doors.includes(id)).map(({ id }) => id),
    done: done.map(({ id }) => id),
    arrived: saved.arrived === true,
    flipped: saved.arrived === true && saved.flipped === true,
    luckyDay: count(saved.luckyDay),
    homed: Array.isArray(saved.homed) ? saved.homed.filter((egg) => typeof egg === 'string') : null,
    owned,
    wearing: { color: wears('color'), neck: wears('neck'), hat: wears('hat') },
  };
};

// O progresso vale mais do que as gravações: se o navegador não tem lugar para tudo, elas saem
const saveProfile = (profile) => {
  const text = JSON.stringify(profile);
  if (storage.write(CONFIG.storage.profile, text)) return;
  ghostShelf.clear();
  tapeShelf.clear();
  storage.write(CONFIG.storage.profile, text);
};

const OUTFITS = { color: SHELL_COLORS, neck: NECKS, hat: HATS };
const findOutfit = (slot, id) => (Object.hasOwn(OUTFITS, slot) && Object.hasOwn(OUTFITS[slot], id) ? OUTFITS[slot][id] : undefined);
const rewardedBy = (slot, id) => ACHIEVEMENTS.find(({ reward }) => reward[slot] === id); // peça que só sai por conquista

const nextSkillPrice = (profile, id) => SKILL_PRICES[profile.skills[id] ?? 0] ?? null; // null: já está no máximo

const buySkill = (profile, id) => {
  const price = nextSkillPrice(profile, id);
  if (price === null || profile.pequis < price) return profile;
  return { ...profile, pequis: profile.pequis - price, skills: { ...profile.skills, [id]: (profile.skills[id] ?? 0) + 1 } };
};

// Escolher uma peça: veste se já tem, compra se dá, e não faz nada se é prêmio de conquista ou falta pequi
const chooseOutfit = (profile, slot, id) => {
  const key = `${slot}:${id}`;
  const wearing = { ...profile.wearing, [slot]: id };
  if (profile.owned.includes(key)) return { ...profile, wearing };
  const { price = 0 } = findOutfit(slot, id);
  if (rewardedBy(slot, id) || profile.pequis < price) return profile;
  return { ...profile, wearing, pequis: profile.pequis - price, owned: [...profile.owned, key] };
};

// Progresso de uma conquista somando a fuga em andamento
const achievementProgress = ({ stat, best, count }, profile, run = {}) => {
  if (count) return count(profile);
  const now = run[stat] ?? 0;
  return best ? Math.max(profile.bests[stat] ?? 0, now) : (profile.totals[stat] ?? 0) + now;
};

const newAchievements = (profile, run) =>
  ACHIEVEMENTS.filter((goal) => !profile.done.includes(goal.id) && achievementProgress(goal, profile, run) >= goalOf(goal));

const outfitsOf = ({ reward }) => Object.entries(reward).map(([slot, item]) => `${slot}:${item}`);

// Marca a conquista e entrega o prêmio, que entra direto no guarda-roupa
const grantAchievement = (profile, goal) => ({
  ...profile, done: [...profile.done, goal.id], owned: [...new Set([...profile.owned, ...outfitsOf(goal)])],
});

// Pequis que a fuga rende: o que foi colhido vezes o peso do modo de jogo
const earnedPequis = ({ pequis, mode }) => Math.round(pequis * mode.pequis);

const secondsSaved = ({ level, clock }) => Math.max(0, Math.floor(level.par - clock));

// Pontos da chegada: por ter escapado e por cada segundo abaixo do tempo de referência do mapa
const arrivalPoints = (world) => CONFIG.score.escape + secondsSaved(world) * CONFIG.score.secondPoint;

// O mundo de quem chegou, com esses pontos somados. A conferência de um recorde refaz a mesma conta (veja replayTape)
const withArrival = (world) => {
  const bonus = world.bonus + arrivalPoints(world);
  return { ...world, bonus, score: pointsFor({ ...world, bonus }) };
};

const tenthsOf = (clock) => Math.ceil(clock * 10); // os tempos se guardam em décimos de segundo

// Os ovos de uma fase, com os que esta fuga trouxe
const markEggs = (flags, eggs) => flags.map((flag, i) => flag || eggs.includes(i));

// Guarda o resultado de uma fuga. Ovo secreto só fica salvo se o tatu chegar com ele ao abrigo; senão, fica a lembrança
// de onde ele estava ("seen")
const bankRun = (profile, world, escaped) => {
  const { level, tally, eggs, score, clock, mode } = world, record = levelRecord(profile, level.id);
  const bestStats = Object.fromEntries(Object.entries(tally).map(([key, value]) => [key, Math.max(profile.bests[key] ?? 0, value)]));
  const time = tenthsOf(clock), seen = markEggs(record.seen, eggs);
  const result = !escaped ? { ...record, seen } : {
    done: record.done + 1,
    best: Math.max(record.best, score),
    time: record.time ? Math.min(record.time, time) : time,
    eggs: markEggs(record.eggs, eggs),
    seen,
    clean: record.clean || !tally.tumbles,
    modes: [...new Set([...(record.modes ?? []), mode.id])],
    flipped: Boolean(record.flipped || profile.flipped),
  };
  const { topSpeed, ...sums } = tally;
  return {
    ...profile,
    pequis: profile.pequis + earnedPequis(world),
    totals: mergeTally(profile.totals, sums),
    bests: { ...profile.bests, ...bestStats },
    levels: { ...profile.levels, [level.id]: result },
  };
};

