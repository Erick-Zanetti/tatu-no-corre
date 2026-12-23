// --- Partículas -------------------------------------------------------------------------------------

const createParticle = (values) => ({
  x: 0,
  y: 0,
  vx: 0,
  vy: 0,
  gravity: 0,
  age: 0,
  life: 0.4,
  size: 1,
  color: COLOR.soilLight,
  ...values,
});

const stepParticle = (particle, dt) => {
  const vy = particle.vy - particle.gravity * dt;
  return { ...particle, age: particle.age + dt, vy, x: particle.x + particle.vx * dt, y: particle.y + vy * dt };
};

const scatter = (count, create) => Array.from({ length: count }, (_, i) => createParticle(create(i)));

const DUST_COLORS = [COLOR.soilLight, COLOR.soilLight, COLOR.soil, COLOR.grassLight];
const SPARK_COLORS = [COLOR.uiMid, COLOR.uiLight, COLOR.uiDeep];

// Poeira do chão, com uma ou outra lasca de capim, que fica para trás de quem anda
const dust = ({ x, y, facing = 1 }, count, { spread = 40, lift = 50, drag = 40, colors = DUST_COLORS } = {}) =>
  scatter(count, () => ({
    x: x + random(-6, 6),
    y: y + random(0, 3),
    vx: -drag * facing + random(-spread, spread),
    vy: random(lift * 0.3, lift),
    gravity: 130,
    life: random(0.22, 0.5),
    size: pick([1, 2, 2, 3]),
    color: pick(colors),
  }));

// Estouro em roda: faíscas douradas por padrão, ou cacos na cor pedida. "push" é a velocidade que eles herdam do tatu
const burst = (
  { x, y },
  count,
  { force = [50, 130], colors = SPARK_COLORS, life = [0.35, 0.7], size = [1, 2], push = 0, gravity = 260 } = {},
) =>
  scatter(count, (i) => {
    const angle = (i / count) * Math.PI * 2 + random(-0.3, 0.3);
    const strength = random(...force);
    return {
      x,
      y,
      vx: Math.cos(angle) * strength + push,
      vy: Math.sin(angle) * strength + 50,
      gravity,
      life: random(...life),
      size: pick(size),
      color: pick(colors),
    };
  });


