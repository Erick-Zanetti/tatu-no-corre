// --- Hora do dia ------------------------------------------------------------------------------------
// 0 dia, 1 entardecer, 2 noite, 3 amanhecer, 4 dia de novo. Cada mapa diz a sua em "hour": um número, [na largada, no abrigo]
// ou um traçado [[x, hora], ...] ao longo do mapa

const phaseAt = ({ level, furthest }) => {
  if (!Array.isArray(level.hour)) return level.hour ?? 0;
  if (Array.isArray(level.hour[0])) return heightOn(level.hour, furthest);
  const end = level.exit?.x ?? level.ground.at(-1)[0];
  return lerp(...level.hour, clamp((furthest - level.start.x) / (end - level.start.x), 0, 1));
};

// --- Efeitos ----------------------------------------------------------------------------------------

// Avisos que chegam juntos passam um depois do outro: o de agora sai assim que deu tempo de ler, em "brief" segundos, e os que esperam
// vão em "next". A abertura da fase ("opens") dá lugar a qualquer um, e nenhum a segura
const NOTICES = Object.freeze({ brief: 1.3, leave: 0.2 });
const queueBanner = (current, added) => {
  if (!added || !current || current.opens || added.opens) return added ?? current;
  const life = Math.min(current.life, Math.max(NOTICES.brief, current.age + NOTICES.leave));
  return { ...current, life, next: [...(current.next ?? []), added] };
};
const stepBanner = (current, dt) => {
  if (!current || current.age + dt < current.life) return current && { ...current, age: current.age + dt };
  const [first, ...rest] = current.next ?? [];
  return rest.reduce(queueBanner, first ?? null);
};

const createEffects = () => ({ particles: [], shake: 0, flash: 0, scorePop: 0, labels: [], banner: null, tip: null });

const stepEffects = (effects, dt) => ({
  particles: effects.particles.map((particle) => stepParticle(particle, dt)).filter((particle) => particle.age < particle.life),
  shake: Math.max(0, effects.shake - dt),
  flash: Math.max(0, effects.flash - dt),
  scorePop: Math.max(0, effects.scorePop - dt),
  labels: effects.labels
    .map((label) => ({ ...label, age: label.age + dt, y: label.y + 26 * dt }))
    .filter((label) => label.age < 0.8),
  banner: stepBanner(effects.banner, dt),
  tip: effects.tip, // quem cuida do tempo dela é nextTip
});

const { shakeTime, flashTime, scorePopTime } = CONFIG.effects;
const MOUND_COLORS = [COLOR.moundLight, COLOR.mound, COLOR.mound, COLOR.moundDark, COLOR.glow];
const EMBER_COLORS = [COLOR.fireCore, COLOR.fireLight, COLOR.fire, COLOR.fireDark];
const RUBBLE_COLORS = [COLOR.soilLight, COLOR.soil, COLOR.soilDark, COLOR.rock, COLOR.rockDark];
const LIQUID_COLORS = {
  water: [COLOR.poolLight, COLOR.poolMid, COLOR.white], sand: [COLOR.soilLight, COLOR.soil], mud: [COLOR.soil, COLOR.soilDark, COLOR.soilDeep],
  lava: EMBER_COLORS,
};
const banner = (text, detail = '', life = 1.7) => ({ text, detail, life, age: 0 });

// O som de uma coisa do mapa, que sai do lugar dela: o de costume ou, se o aviso traz um, o dele
const soundOf = (usual) => ({ event }) => ({ name: event.sound ?? usual, at: event.at, form: event.skin });

// O que cada acontecimento provoca: som e efeitos visuais, em volta do tatu ("hero") ou do ponto "at" do acontecimento
const REACTIONS = {
  start: { effects: () => ({ banner: { ...banner('', '', 2.6), opens: true } }) }, // a abertura da fase (veja drawOpening)
  jump: { sound: 'jump', effects: ({ hero }) => ({ particles: dust(hero, 6, { spread: 34, lift: 34 }) }) },
  land: {
    sound: ({ event: { speed } }) => (speed > 640 ? 'thump' : { name: 'land', gain: 0.4 + speed / 500 }),
    effects: ({ hero, event }) => ({
      particles: dust(hero, event.hard ? 16 : 8, { spread: 80, lift: 46 }),
      shake: event.hard ? shakeTime * 0.24 : 0,
    }),
  },
  step: { sound: 'step', effects: ({ hero }) => ({ particles: dust(hero, 1, { spread: 18, lift: 34 }) }) },
  roll: { sound: 'roll', effects: ({ hero }) => ({ particles: dust(hero, 6, { spread: 50, lift: 40 }) }) },
  turn: { effects: ({ hero }) => ({ particles: dust(hero, Math.abs(hero.vx) > 380 ? 3 : 1, { spread: 20, lift: 70 }) }) },
  leap: { sound: 'jump', effects: ({ hero }) => ({ particles: dust(hero, 5, { spread: 30, lift: 30 }) }) },
  climb: { sound: 'climb', effects: ({ hero }) => ({ particles: dust({ ...hero, y: hero.y + 14 }, 3, { spread: 20, lift: 24, drag: 0 }) }) },
  scratch: {
    sound: 'scratch',
    effects: ({ hero }) => ({
      particles: dust({ ...hero, x: hero.x + hero.facing * 9, y: hero.y + 10 }, 1, { spread: 12, lift: 10, drag: 0 }),
    }),
  },
  bonk: { sound: 'bump', effects: () => ({}) },
  dig: { sound: 'dig', effects: ({ hero }) => ({ particles: dust(hero, 7, { spread: 80, lift: 110, drag: 0 }) }) },
  // um remendo do mapa se abriu: parede rachada, terra cavada, fachada que não era parede ("quiet")
  open: {
    sound: ({ event }) => (event.quiet ? 'hush' : 'smash'),
    effects: ({ hero, event }) => (event.quiet ? {} : {
      particles: burst({ x: hero.x + hero.facing * 12, y: hero.y + 14 }, 26, {
        force: [60, 220], colors: RUBBLE_COLORS, size: [2, 3, 4], life: [0.4, 1], push: hero.vx * 0.4,
      }),
      shake: shakeTime * 0.6,
    }),
  },
  splash: {
    sound: ({ event: { speed, liquid } }) => {
      const mire = { mud: 'lama', sand: 'areia' }[liquid];
      return speed > 60 ? { name: 'splash', form: mire ?? (speed > 380 ? 'fundo' : 'agua') } : null;
    },
    effects: ({ hero, event: { speed, liquid, level } }) => (speed > 60 ? {
      particles: burst({ x: hero.x, y: level }, 14, {
        force: [40, 60 + speed * 0.3], colors: LIQUID_COLORS[liquid], size: [1, 2, 3], life: [0.3, 0.7], push: hero.vx * 0.2,
      }),
    } : {}),
  },
  stroke: {
    sound: 'stroke',
    effects: ({ hero }) => ({
      particles: burst({ x: hero.x, y: hero.y + 6 }, 5, { force: [15, 40], colors: LIQUID_COLORS.water, gravity: -60, life: [0.4, 0.9] }),
    }),
  },
  heave: { sound: 'squelch', effects: ({ hero }) => ({ particles: dust(hero, 6, { spread: 50, lift: 60, drag: 0 }) }) },
  burn: {
    sound: 'burn',
    effects: ({ hero }) => ({
      particles: burst({ x: hero.x, y: hero.y + 10 }, 16, { colors: EMBER_COLORS, size: [1, 2, 3], gravity: -40 }),
      shake: shakeTime * 0.7,
      flash: flashTime * 0.4,
    }),
  },
  gush: {
    sound: soundOf('gush'),
    effects: ({ event }) => ({
      particles: burst(event.at, 12, { force: [40, 150], colors: LIQUID_COLORS[event.skin] ?? LIQUID_COLORS.water, size: [1, 2, 3] }),
    }),
  },
  crash: {
    sound: soundOf('crash'),
    effects: ({ event }) => ({
      particles: burst(event.at, 18, { force: [50, 170], colors: RUBBLE_COLORS, size: [2, 3], life: [0.4, 0.8] }),
      shake: shakeTime * 0.5,
    }),
  },
  signal: { sound: ({ event }) => event.sound, effects: () => ({}) },
  arrived: { effects: () => ({}) }, // acabou a cena da chegada ao refúgio
  turnable: { sound: 'secret', effects: () => ({ banner: banner('O OUTRO LADO', 'NO MAPA, O REFÚGIO AGORA VIRA O MUNDO AO AVESSO', 5) }) },
  // cristal que acorda com a passagem do tatu: "colors" são as cores das faíscas e "tone", a nota dele (0 a 7)
  chime: {
    sound: ({ event: { at, tone } }) => ({ name: 'chime', at, degree: tone }),
    effects: ({ event }) => ({ particles: burst(event.at, 6, { force: [16, 70], colors: event.colors, gravity: 60, life: [0.4, 0.9] }) }),
  },
  impact: {
    sound: soundOf('impact'),
    effects: ({ event }) => ({
      particles: burst(event.at, 44, { force: [80, 330], colors: [...EMBER_COLORS, ...RUBBLE_COLORS], size: [2, 3, 4], life: [0.6, 1.5] }),
      shake: shakeTime * 1.6,
      flash: flashTime,
    }),
  },
  secret: {
    sound: 'secret',
    effects: ({ event }) => ({
      particles: burst(event.at, 34, { force: [60, 230], life: [0.6, 1.3] }), flash: flashTime * 0.5, scorePop: scorePopTime,
      banner: banner('OVO SECRETO!', event.egg.name, 2.6),
      labels: [{ text: `+${CONFIG.score.secret}`, x: event.at.x, y: event.at.y + 20, age: 0 }],
    }),
  },
  door: { sound: 'secret', effects: () => ({ flash: flashTime }) }, // passou por uma porta secreta
  escaped: { sound: 'arrive', effects: ({ hero }) => ({ particles: burst({ x: hero.x, y: hero.y + 16 }, 24, { force: [60, 190] }), flash: flashTime * 0.4 }) },
  stumble: {
    sound: 'stumble',
    effects: ({ hero }) => ({
      particles: burst({ x: hero.x + 14 * hero.facing, y: hero.y + 18 }, 12),
      shake: shakeTime,
      flash: flashTime * 0.5,
    }),
  },
  bump: {
    sound: 'bump',
    effects: ({ hero }) => ({ particles: dust(hero, 8, { spread: 60, lift: 50 }), shake: shakeTime * 0.4 }),
  },
  thud: {
    sound: 'thud',
    effects: ({ hero }) => ({ particles: dust(hero, 10, { spread: 55, lift: 60, drag: 0 }), shake: shakeTime * 0.4 }),
  },
  bounce: {
    sound: ({ event }) => ({ name: 'bounce', form: event.skin }),
    effects: ({ hero, event }) => ({
      particles: burst(hero, 8),
      labels: event.points ? [{ text: `+${event.points}`, x: hero.x, y: hero.y + 46, age: 0 }] : [],
    }),
  },
  smash: {
    sound: 'smash',
    effects: ({ hero, event }) => ({
      particles: burst(event.at, 22, {
        force: [70, 210],
        colors: MOUND_COLORS,
        size: [2, 3, 4],
        life: [0.4, 0.9],
        push: hero.vx * 0.5,
      }),
      shake: shakeTime * 0.45,
      labels: [{ text: `+${CONFIG.score.smash}`, x: event.at.x, y: event.at.y + 30, age: 0 }],
    }),
  },
  treat: {
    sound: ({ event }) => TREATS[event.treat].sound,
    effects: ({ hero, event }) => ({
      particles: burst(event.at, event.treat === 'bigEgg' ? 20 : 6, { push: hero.vx * 0.7 }),
      labels: event.treat === 'pequi' ? [] : [{ text: `+${event.points}`, x: event.at.x, y: event.at.y + 14, age: 0 }],
      banner: event.treat === 'bigEgg' ? banner('OVO DE EMA!', 'SEGUNDA CHANCE GUARDADA') : null,
    }),
  },
  rescue: {
    sound: 'treasure',
    effects: ({ hero }) => ({
      particles: burst({ x: hero.x, y: hero.y + 16 }, 26, { force: [80, 220] }),
      flash: flashTime,
      shake: shakeTime,
      banner: banner('SEGUNDA CHANCE!', 'O OVO DE EMA TE SALVOU'),
    }),
  },
  caught: {
    sound: 'caught',
    effects: ({ hero }) => ({
      particles: burst(hero, 18, { colors: [COLOR.soilLight, COLOR.soil, COLOR.soilDark], force: [60, 180], size: [2, 3] }),
      flash: flashTime * 0.8,
      shake: shakeTime,
    }),
  },
  achievement: { sound: 'prize', effects: ({ event }) => ({ banner: banner('CONQUISTA!', event.name, 2.2) }) },
};

const applyReaction = (effects, event, hero) => {
  const added = REACTIONS[event.type].effects({ hero, event });
  const particles = [...effects.particles, ...(added.particles ?? [])];
  return {
    particles: particles.slice(Math.max(0, particles.length - CONFIG.effects.maxParticles)),
    shake: Math.max(effects.shake, added.shake ?? 0),
    flash: Math.max(effects.flash, added.flash ?? 0),
    scorePop: Math.max(effects.scorePop, added.scorePop ?? 0),
    labels: [...effects.labels, ...(added.labels ?? [])].slice(-12),
    banner: queueBanner(effects.banner, added.banner),
    tip: effects.tip,
  };
};

