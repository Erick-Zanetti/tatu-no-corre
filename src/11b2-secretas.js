// --- Fases secretas -------------------------------------------------------------------------------------
// Ficam fora da trilha, em SECRETS. A ficha de cada uma diz, em "secret", ao lado de que fase ela aparece no mapa ("beside") e o que
// a abre: tantos ovos salvos ("eggs") ou uma porta escondida naquela fase ("door")

const EGG_STAGES = Object.freeze([...LEVELS, ...SECRETS]); // as que têm ovos e selos: todas, menos o refúgio
const EGGS_IN_ALL = EGG_STAGES.length * EGGS_PER_LEVEL;

const isSecret = (index) => index > LEVELS.length; // em STAGES, elas vêm depois do refúgio
const stageIndex = (id) => STAGES.findIndex((level) => level.id === id);

const isRefugeOpen = (profile) => levelRecord(profile, LEVELS.at(-1).id).done > 0;
const isSecretOpen = (profile, { id, secret }) => (secret.door ? profile.doors.includes(id) : secretsFound(profile) >= secret.eggs);
const canEnter = (profile, index) => {
  if (index < LEVELS.length) return isOpen(profile, index);
  return index === LEVELS.length ? isRefugeOpen(profile) : isSecretOpen(profile, STAGES[index]);
};
const secretsOpen = (profile) => SECRETS.filter((level) => isSecretOpen(profile, level));

// A que se abre com ovos aparece no mapa, trancada, assim que se salva o primeiro; a que tem porta, só depois que se passa por ela
const isOnMap = (profile, level) => isSecretOpen(profile, level) || (!level.secret.door && secretsFound(profile) > 0);

// A ordem em que as setas percorrem o mapa: cada secreta vem depois da fase que fica ao lado dela
const mapOrder = (profile) => {
  const shown = SECRETS.filter((level) => isOnMap(profile, level));
  const besides = (id) => shown.filter(({ secret }) => secret.beside === id).map((level) => STAGES.indexOf(level));
  return [...LEVELS.flatMap(({ id }, index) => [index, ...besides(id)]), LEVELS.length];
};
const stepOnMap = (profile, from, step) => {
  const order = mapOrder(profile);
  return order[clamp(order.indexOf(from) + step, 0, order.length - 1)];
};

// Onde a viagem está: na próxima fase por fazer ou, com a trilha toda feita, no refúgio
const journeyStop = (profile) => (isRefugeOpen(profile) ? LEVELS.length : nextLevel(profile));

// A fase que vem depois: a seguinte da trilha. Quem sai de uma secreta volta para onde a viagem tinha parado
const stageAfter = (profile, index) => (index < LEVELS.length ? index + 1 : journeyStop(profile));

const stageTitle = (index) => {
  if (index < LEVELS.length) return say('FASE {n}', { n: index + 1 });
  return isSecret(index) ? say('FASE SECRETA') : '';
};
const stageName = (index) => {
  const title = stageTitle(index), { name } = levelAt(index);
  return title ? sayPair(title, name) : say(name);
};

// Quem entra por uma porta secreta também escapou do fogo: a fase conta como completada, com os ovos que ele trazia, mas sem tempo,
// pontos nem selos, que são de quem chega ao abrigo
const bankDoor = (profile, world, to) => {
  const banked = bankRun(profile, world, false), { id } = world.level, record = levelRecord(banked, id);
  const levels = { ...banked.levels, [id]: { ...record, done: record.done + 1, eggs: markEggs(record.eggs, world.eggs) } };
  return { ...banked, levels, doors: [...new Set([...profile.doors, to])] };
};
