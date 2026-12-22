// Peças comuns aos testes de regras: uma carga do jogo, percursos de mentira e um laço de simulação.
import { loadGame, seeded } from './load.mjs';

const NAMES = [
  'CONFIG',
  'STATE',
  'createView',
  'createHero',
  'createWorld',
  'createGame',
  'createCourse',
  'extendCourse',
  'createItem',
  'createBranch',
  'createEffects',
  'stepHero',
  'stepWorld',
  'stepGame',
  'stepSky',
  'startRun',
  'finishRun',
  'applyReaction',
  'REACTIONS',
  'SOUNDS',
  'STRETCHES',
  'TREATS',
  'MODES',
  'SKILLS',
  'SKILL_PRICES',
  'OUTFITS',
  'ACHIEVEMENTS',
  'EMPTY_PROFILE',
  'abilitiesFrom',
  'paceAt',
  'firePace',
  'leadOf',
  'dangerAt',
  'dayPhaseAt',
  'groundAt',
  'slopeAt',
  'pieceAt',
  'heroBoxes',
  'itemBoxes',
  'boxesOverlap',
  'boxesFromSprite',
  'isCurled',
  'formatScore',
  'reduceMenu',
  'buySkill',
  'chooseOutfit',
  'nextSkillPrice',
  'rewardedBy',
  'newAchievements',
  'grantAchievement',
  'achievementProgress',
  'bankRun',
  'earnedPequis',
  'highScoreOf',
  'readProfile',
  'saveProfile',
  'storage',
  'pickScale',
  'SPRITES',
  'PALETTE',
  'COLOR',
  'HERO_BOXES',
  'OBSTACLE_POOLS',
  'CARCARA',
  'ANIMALS',
  'TIPS',
  'buildStretch',
  'dyeTones',
  'outfitStatus',
];

let rng = seeded(1);
export const g = loadGame(NAMES, { random: () => rng() });
export const reseed = (seed) => {
  rng = seeded(seed);
};
export const plain = (value) => JSON.parse(JSON.stringify(value)); // objetos do contexto isolado têm outro protótipo

export const STEP = 1 / 120;
export const IDLE = { jumpPressed: false, jumpHeld: false, rollPressed: false, rollHeld: false };
export const view = g.createView(1920, 970, 1);

// Percurso de mentira com os pedaços pedidos, entre dois planos compridos
export const courseOf = (...steps) => {
  const built = steps.reduce(
    ({ x, height, pieces }, { length, rise = 0, shape = 'smooth', gap }) => ({
      x: x + length,
      height: height + rise,
      pieces: [...pieces, { x, length, from: height, to: height + rise, shape, ...(gap ? { gap } : {}) }],
    }),
    { x: 0, height: 0, pieces: [] },
  );
  return {
    pieces: [
      { x: -5000, length: 5000, from: 0, to: 0, shape: 'smooth' },
      ...built.pieces,
      { x: built.x, length: 200000, from: built.height, to: built.height, shape: 'smooth' },
    ],
    end: built.x + 200000,
    height: built.height,
    recent: [],
    spawns: [],
    building: 1,
    stages: [{ from: 0, to: 190000 }],
  };
};
export const FLAT = courseOf({ length: 10 });

export const worldWith = ({ hero = {}, items = [], course = FLAT, fire, skills = {}, mode = 1, ...rest } = {}) => {
  const world = g.createWorld(view, g.abilitiesFrom(skills), g.MODES[mode]),
    placed = { ...world.hero, vx: 300, ...hero };
  return {
    ...world,
    course,
    items,
    fire: fire ?? { x: placed.x - 500 },
    hero: { ...placed, y: hero.y ?? g.groundAt(course, placed.x) },
    ...rest,
  };
};

export const itemAt = (kind, x, course = FLAT, extra = {}) => ({ ...g.createItem({ kind, x, ...extra }, course) });

// Roda a simulação até "until" ou acabar o tempo; "input" recebe (tempo, mundo)
export const run = (world, input = () => ({}), { seconds = 5, until = () => false, dt = STEP, screen = view } = {}) => {
  const events = [];
  let now = world,
    peak = -Infinity,
    time = 0;
  while (time < seconds && !until(now, events)) {
    const result = g.stepWorld(now, { ...IDLE, ...input(time, now) }, screen, dt);
    now = result.world;
    events.push(...result.events.map((event) => ({ ...event, time })));
    peak = Math.max(peak, now.hero.y);
    time += dt;
    if (result.events.some((event) => event.type === 'caught')) break;
  }
  return { world: now, events, types: events.map((event) => event.type), peak, time };
};
export const hold =
  (key, from = 0, to = Infinity) =>
  (time) => {
    const active = time >= from - 1e-9 && time < to,
      first = active && time < from + STEP - 2e-9; // só no primeiro passo
    return { [`${key}Pressed`]: first, [`${key}Held`]: active };
  };
