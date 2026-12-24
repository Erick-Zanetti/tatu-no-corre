/* =====================================================================================================
   9. ENTIDADES: tatu, obstáculos, bichos, coletáveis, engenhocas dos mapas e partículas
   Cada entidade é um objeto simples; as funções devolvem uma versão nova em vez de alterar a recebida.
   No mundo, a altura cresce para cima; nas caixas de colisão, como na tela, y cresce para baixo.
   ===================================================================================================== */

const SINK = 2; // quantos pixels os pés e as bases afundam no capim

const createHero = () => ({
  x: 0, y: 0, // ponto entre os pés: posição e altura no mundo
  vx: 0, vy: 0,
  facing: 1, // para onde olha: 1 direita, -1 esquerda
  grounded: true,
  rolling: false,
  fastFalling: false,
  climbing: 0, // agarrado num barranco: de que lado ele está
  vine: null, // agarrado num cipó
  wet: false, diving: false, // dentro d'água, e embaixo dela
  digging: 0, // há quanto tempo está cavando
  rollTime: 0, // há quanto tempo está enrolado
  rollHold: 0, // tempo mínimo que ainda falta rolando, para um toque curto valer
  buffer: 0, // tempo restante de um pulo apertado um pouco antes da hora
  coyote: 0, // e de um pulo apertado logo depois de sair da beirada
  leapFrom: -Infinity, // altura de onde pulou: serve para encurtar o pulo de quem solta cedo
  lock: 0, lockSide: 0, // depois de pular de uma parede, tempo e lado em que a seta não vale
  drop: 0, // tempo atravessando plataforma fina para baixo
  stride: 0, // quadro da corrida (com fração)
  spin: 0, // quadro do giro da bola (com fração)
  stumble: 0, // tempo restante capotando
  immune: 0, // tempo restante sem poder tropeçar de novo
  winded: 0, // tempo restante sem ganhar outro empurrão ao se enrolar
  chances: 0, // ovos de ema guardados: cada um livra do fogo uma vez
  spared: 0, // tempo restante a salvo da lava que sobe, depois de uma segunda chance
  ride: null, // levado por uma engenhoca, como um vagonete: { pose: o desenho dele, toward: para que lado vão }
});

const TUCK_TIME = 0.05; // quanto dura o quadro "meio enrolado" antes de virar bola

// Posiciona as caixas de um sprite no mundo
const placeBoxes = (boxes, x, y) => boxes.map((box) => ({ ...box, x: box.x + x, y: box.y + y }));

const mirrorBox = (box) => ({ ...box, x: -box.x - box.width });

// As caixas viram junto com ele
const heroBoxes = (hero) => {
  const boxes = HERO_BOXES[isCurled(hero) ? 'roll' : 'stand'];
  return placeBoxes(hero.facing < 0 ? boxes.map(mirrorBox) : boxes, hero.x, SINK - hero.y);
};

// Caixas tiradas do próprio desenho: o sprite é cortado em fatias baixas e, em cada uma, só contam as colunas pintadas
// de cima a baixo. Cada trecho contínuo vira uma caixa, encolhida dos lados. Assim nenhuma caixa cobre área transparente
// (pontas finas e vãos não machucam) e, se o desenho mudar, a colisão muda junto.
const boxesFromSprite = (sprite) => {
  const { slice, inset, minWidth } = CONFIG.hitbox;
  const firstRow = Math.floor(sprite.pixels.findIndex(Boolean) / sprite.width) + inset;
  const boxes = [];
  for (let y = firstRow; y + slice <= sprite.height; y += slice) {
    const isSolid = (x) => Array.from({ length: slice }, (_, i) => sprite.get(x, y + i)).every(Boolean);
    let start = -1;
    for (let x = 0; x <= sprite.width; x++) {
      if (isSolid(x)) {
        if (start < 0) start = x;
        continue;
      }
      const width = x - start - inset * 2;
      if (start >= 0 && width >= minWidth) boxes.push({ x: start + inset, y, width, height: slice });
      start = -1;
    }
  }
  return boxes;
};

const obstacleBoxes = new Map(); // caixas de cada desenho, calculadas no primeiro uso
const boxesOf = (name) => {
  if (!obstacleBoxes.has(name)) obstacleBoxes.set(name, boxesFromSprite(SPRITES[name]));
  return obstacleBoxes.get(name);
};

// --- O que aparece no caminho ------------------------------------------------------------------------

// Bichos que fogem junto, com a velocidade de cada um. Quicar nas costas deles dá impulso.
const ANIMALS = deepFreeze({
  capy: { speed: 150, frames: ['capy1', 'capy2', 'capy3', 'capy4'], rate: 11 },
  ema: { speed: 205, frames: ['ema1', 'ema2', 'ema3', 'ema4'], rate: 12 },
  tamandua: { speed: 170, frames: ['tamandua1', 'tamandua2', 'tamandua3', 'tamandua4'], rate: 9 },
});

// "drift" é a velocidade com que ele vem na direção do tatu, e "near", a distância em que levanta voo
const CARCARA = deepFreeze({ frames: BIRD_FRAMES, altitude: 26, drift: 120, near: 520 });

// Coletáveis: quanto valem em pontos e em pequis, a moeda da toca, e o som de cada um
const TREATS = deepFreeze({
  pequi: { frames: ['pequi1', 'pequi2'], points: CONFIG.score.pequi, pequis: 1, sound: 'pick' },
  bunch: { frames: ['bunch'], points: CONFIG.score.bunch, pequis: 5, sound: 'pick' },
  worm: { frames: ['worm1', 'worm2', 'worm3', 'worm2'], points: CONFIG.score.worm, pequis: 0, sound: 'munch' },
  birdie: { frames: ['birdA1', 'birdA2'], points: CONFIG.score.birdie, pequis: 0, sound: 'chirp' },
  egg: { frames: ['egg1', 'egg2'], points: CONFIG.score.egg, pequis: 0, sound: 'pick' },
  bigEgg: { frames: ['bigEgg1', 'bigEgg2'], points: CONFIG.score.bigEgg, pequis: 5, sound: 'treasure' },
});

// --- Como a ficha do mapa pede cada coisa --------------------------------------------------------------
// "on" é a altura a partir da qual se procura o chão, para baixo (sem ela, desde o céu), e "up", quantos pixels acima dele.

const thing = (kind, x, options = {}) => ({ kind, x, ...options });

// Fileira de coletáveis: "count" deles, um a cada "step" px. "arc" os levanta no meio, como o desenho de um pulo;
// "rise" sobe a cada um. Com "flat", todos seguem a altura do primeiro em vez de acompanhar o chão
const trail = (kind, x, count, { step = 26, arc = 0, rise = 0, up = 14, ...options } = {}) => (
  Array.from({ length: count }, (_, i) => thing(kind, x + i * step, {
    ...options, up: up + rise * i + arc * Exact.sin((Math.PI * (i + 0.5)) / count), ...(options.flat ? { from: x } : {}),
  }))
);

// --- Criação ------------------------------------------------------------------------------------------

const standHeight = (ground, { x, on = Infinity, up = 0, from = x }) => floorAt(ground, from, on) + up;

// Escolhe pelo lugar, e não ao acaso: a fase é sempre a mesma, para quem joga poder aprendê-la
const pickFor = (list, { x }) => list[Math.floor(createRng(Math.round(x))() * list.length)];

const obstacleItem = (name, { x, on, traits = {} }, ground) => {
  const sprite = SPRITES[name], left = Math.round(x - sprite.width / 2);
  // assenta no ponto mais baixo da base
  const height = Math.min(...[3, sprite.width / 2, sprite.width - 3].map((at) => standHeight(ground, { x: left + at, on })));
  return {
    kind: 'obstacle', sprite: name, x: left, height, width: sprite.width,
    boxes: placeBoxes(boxesOf(name), 0, SINK - sprite.height),
    breakable: name.startsWith('mound') || Boolean(traits.breakable), soft: name.startsWith('gravata') || Boolean(traits.soft),
  };
};

const animalItem = (species, spec, ground) => ({
  kind: 'animal', species, x: Math.round(spec.x), height: standHeight(ground, spec), vy: 0,
  width: SPRITES[ANIMALS[species].frames[0]].width, awake: false, age: random(0, 1), near: spec.near ?? 330,
});

const treatItem = (kind, spec, ground) => {
  const frames = kind === 'birdie' ? pickFor([['birdA1', 'birdA2'], ['birdB1', 'birdB2']], spec) : TREATS[kind].frames;
  const sprite = SPRITES[frames[0]];
  return {
    kind: 'treat', treat: kind, frames, x: Math.round(spec.x - sprite.width / 2), height: standHeight(ground, spec),
    width: sprite.width, tall: sprite.height, age: random(0, 1), fleeing: false, taken: false,
    alert: random(60, 110), // passarinho: a que distância percebe o tatu
  };
};

// Um obstáculo do tamanho pedido, entre os do bioma ("obstacles") ou, se ele não tem, entre os do Cerrado. Um obstáculo
// do bioma é um nome de desenho, ou { sprite, breakable, soft }: a bola o quebra, ou passa por cima dele
const drawObstacle = (size) => (spec, ground) => {
  const chosen = pickFor(spec.biome?.obstacles?.[size] ?? OBSTACLE_POOLS[size], spec);
  const { sprite, ...traits } = typeof chosen === 'string' ? { sprite: chosen } : chosen;
  return obstacleItem(sprite, { ...spec, traits: { ...traits, ...spec.traits } }, ground);
};

const CREATE_ITEM = {
  small: drawObstacle('small'), large: drawObstacle('large'), mound: drawObstacle('mound'),
  obstacle: (spec, ground) => obstacleItem(spec.sprite, spec, ground), // um desenho escolhido
  bird: (spec, ground) => ({
    kind: 'carcara', x: Math.round(spec.x), height: standHeight(ground, { up: CARCARA.altitude, ...spec }),
    width: SPRITES[BIRD_FRAMES[0]].width, age: 0, awake: false,
  }),
  ...Object.fromEntries(Object.keys(ANIMALS).map((species) => [species, (spec, ground) => animalItem(species, spec, ground)])),
  ...Object.fromEntries(Object.keys(TREATS).map((kind) => [kind, (spec, ground) => treatItem(kind, { up: 0, ...spec }, ground)])),
  // ovo secreto: "secret" é o número dele na fase (0, 1 ou 2)
  secret: (spec, ground) => (
    { kind: 'secret', secret: spec.secret, x: Math.round(spec.x - 10), height: standHeight(ground, spec), width: 20, tall: 22, age: 0 }
  ),
};

const createItem = (spec, ground) => {
  const create = CREATE_ITEM[spec.kind] ?? (GADGETS[spec.kind] && createGadget);
  if (!create) throw new Error(`Não existe "${spec.kind}" para pôr no mapa (x=${spec.x})`);
  return create(spec, ground);
};

const BIRD_BOTTOM = Math.max(...BIRD_BOXES.map((box) => box.y + box.height));

// Caixas de colisão de um item, no mundo
const itemBoxes = (item) => {
  if (item.kind === 'obstacle') return placeBoxes(item.boxes, item.x, -item.height);
  if (item.kind === 'carcara') return item.awake ? placeBoxes(BIRD_BOXES, item.x, -item.height - BIRD_BOTTOM) : [];
  if (item.kind === 'animal') {
    const { x, y, width } = ANIMAL_BODIES[item.species];
    const tall = SPRITES[ANIMALS[item.species].frames[0]].height;
    return [{ x: item.x + x, y: SINK - tall + y - item.height, width, height: tall - y - 6 }];
  }
  if (item.kind === 'treat' || item.kind === 'secret') { // generosa: pegar é fácil
    return [{ x: item.x - 3, y: SINK - item.tall - item.height - 3, width: item.width + 6, height: item.tall + 6 }];
  }
  return gadgetBoxes(item);
};

