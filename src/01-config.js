/* =====================================================================================================
   1. CONFIGURAÇÃO: os números que valem a pena mexer
   Distâncias em pixels do jogo (a tela tem uns 640 de largura), tempos em segundos, velocidades em px/s.
   ===================================================================================================== */

const deepFreeze = (value) => {
  if (value && typeof value === 'object' && !ArrayBuffer.isView(value)) {
    Object.values(value).forEach(deepFreeze);
    return Object.freeze(value);
  }
  return value;
};

const CONFIG = deepFreeze({
  time: {
    step: 1 / 120,          // passo da simulação: sempre este, para a mesma fuga sair igual em qualquer tela
    maxFrame: 1 / 20,       // quadros mais lentos que isto desaceleram o jogo em vez de dar saltos
    absence: 2,             // segundos sem quadro nenhum: o computador dormiu, e a fuga espera em pausa
  },
  run: {
    speed: 250,             // velocidade máxima correndo no plano
    acceleration: 900,      // de parado até a máxima em menos de um terço de segundo
    turning: 1700,          // freio de quem aperta a seta para o outro lado
    friction: 1150,         // e de quem solta as setas
    coasting: 150,          // rapidez com que o embalo da ladeira se perde quando está acima da máxima
    uphill: 0.4,            // quanto uma subida de 45 graus tira da velocidade máxima
    downhill: 0.25,         // e quanto a descida acrescenta
    air: 760,               // aceleração no ar
    airDrag: 60,            // no ar, sem seta, a velocidade quase não muda
    topSpeed: 620,          // teto absoluto, só alcançado rolando ladeira abaixo
  },
  roll: {
    slopeBoost: 1150,       // aceleração rolando numa ladeira de 45 graus
    drag: 62,               // freio rolando no plano
    kick: 40,               // empurrão de quem se enrola correndo: leva no máximo até isto acima do que ele corre ali
    rest: 1.2,              // respiro, em segundos, até ele poder ganhar outro empurrão
    push: 420, crawl: 105,  // enrolado e parado, a seta ainda o empurra até esta velocidade: é como se passa em buraco baixo
    smashSpeed: 215,        // a partir desta velocidade a bola quebra cupinzeiro e parede rachada
    shortest: 0.3,          // um toque rápido em rolar vale pelo menos este tempo
    rebound: 0.3,           // fração da velocidade com que a bola volta ao bater numa parede
  },
  jump: {
    gravity: 1500,
    speed: 540,             // altura do pulo cheio = speed² / (2 × gravity), uns 97 px
    hopSpeed: 230,          // velocidade de subida que sobra quando se solta o pulo cedo
    minHop: 20,             // altura garantida antes de o pulo poder ser encurtado
    fastFallGravity: 3,     // quantas vezes a gravidade aumenta ao abaixar no ar
    fastFallSpeed: 200,     // velocidade mínima de descida assim que se abaixa no ar
    maxFall: 720,
    buffer: 0.12,           // um pulo apertado pouco antes de pousar ainda vale
    coyote: 0.1,            // e um pulo apertado pouco depois de sair da beirada também
  },
  climb: {
    speed: 104,             // subindo barranco de terra, com a seta apertada contra ele
    slide: 70,              // e escorregando dele, sem a seta
    leap: [215, 440],       // pulo de quem está agarrado: para o lado e para cima
    lock: 0.16,             // tempo em que a seta não o traz de volta para a parede
    vine: 128, vineSlide: 190, // no cipó: subindo com o pulo apertado e descendo com rolar
  },
  swim: {
    speed: 150, acceleration: 620,
    stroke: 235,            // braçada para cima, a cada pulo apertado
    sink: 185, rise: 78,    // mergulho com rolar apertado, e quanto a água o devolve para cima
    leap: 0.95,             // pulo de quem está à tona, como fração do pulo no chão
    draught: 17,            // quanto do corpo fica dentro d'água quando ele boia
  },
  mire: { pace: 72, sink: 30, heave: 165 }, // areia movediça e lama: andar, afundar e o arranco de cada pulo
  dig: { time: 0.5, maxSpeed: 45 }, // ↓ parado em cima de terra fofa: tempo para abrir o buraco
  stumble: {
    speedKept: 0.45,        // fração da velocidade que sobra ao tropeçar
    time: 0.4,              // tempo capotando
    immunity: 1.3,          // tempo sem poder tropeçar de novo
    hop: 190,               // pulinho da capotagem
    bumpKept: 0.85,         // trombar num bicho atrapalha menos
    bumpImmunity: 0.9,
  },
  // O fogo tem velocidade própria em cada mapa (veja "fire" na ficha do mapa). Aqui fica o que vale para todos
  fire: {
    deathLead: 12,          // alcançou
    mercyLead: 170,         // com o fogo a menos disto, ele avança mais devagar
    mercy: 0.16,            // esta fração mais devagar, para dar chance de escapar
    finaleFrom: 1700,       // a menos disto do abrigo, o fogo começa a chegar mais perto de quem corre bem
    finaleTo: 400,          // e a esta distância a folga máxima já é só
    finaleShare: 0.72,      // esta parte da de antes
    dangerFar: 400,         // distância em que a cena começa a avermelhar
    dangerNear: 50,         // e em que fica toda em brasa
    rescueGain: 420,        // distância que o ovo de ema põe entre os dois na segunda chance
  },
  score: {
    pixelsPerPoint: 24,     // distância que vale 1 ponto
    pequi: 2, bunch: 10, worm: 3, birdie: 5, egg: 20, bigEgg: 50, secret: 300,
    smash: 10, bounce: 10,
    escape: 100,            // chegar ao abrigo
    secondPoint: 5,         // cada segundo abaixo do tempo de referência do mapa
    escapePequis: 5,        // pequis de brinde no abrigo
  },
  // passarinho em fuga: velocidade para a frente, subida inicial e aceleração
  birdie: { forward: 150, lift: 90, climb: 160 },
  // Quanto cada nível de habilidade acrescenta (são 5 níveis). "nose" é a distância em que ele percebe um segredo
  skills: { pace: 0.03, burst: 0.18, leap: 0.03, shell: 0.06, shellSmash: 14, noseBase: 40, nose: 8, sniff: 90 },
  hitbox: { slice: 3, inset: 1, minWidth: 2 }, // caixas dos obstáculos: altura das fatias, quanto encolhem de cada lado e largura mínima
  view: {
    idealWidth: 640,        // largura interna desejada; a escala é o inteiro que mais se aproxima dela
    minWidth: 320,
    minHeight: 216,         // a tela nunca fica com menos altura que isto
    groundRow: 0.7,         // posição da linha do chão na altura da tela
    touchGroundRatio: 0.32, // celular em pé: parte da tela reservada aos botões
    ahead: 0.37, behind: 0.6, // coluna do tatu na tela, indo para a direita e para a esquerda: sobra espaço à frente dele
    riding: 0.24,           // e quando alguma coisa o leva depressa (veja "ride" no tatu): mais espaço ainda
    turnTime: 0.55,         // tempo que a câmera leva para trocar de lado
  },
  effects: {
    shakeTime: 0.38,
    shakePixels: 5,
    flashTime: 0.32,
    flashStrength: 0.5,     // 1 deixaria a tela toda branca
    scorePopTime: 0.9,
    maxParticles: 160,
    openTime: 0.55,         // quanto a fase leva para se abrir em volta do tatu
  },
  tips: { reach: 260, minTime: 2 }, // dicas: a quantos px da ocasião aparecem e quantos segundos ficam, no mínimo
  pause: { resumeDelay: 0.5 },    // ao voltar da pausa, um respiro antes de a corrida seguir
  gameOver: { restartLock: 0.7 }, // evita que o pulo atrasado pule a tela de fim (o R não espera)
  escape: { lock: 0.9, prepareAt: 2.5 }, // idem para a placa de fase completa, e quando começa a preparar a próxima fase
  // Volume geral e, dentro dele, o de cada parte: fogo, música, a percussão dela, camadas contínuas e bichos. "voices" é o
  // máximo de fontes soando ao mesmo tempo
  audio: { volume: 0.16, fire: 0.43, music: 0.46, drums: 0.75, ambience: 1, calls: 1.4, voices: 24 },
  storage: {
    profile: 'tatu-no-corre:progresso', muted: 'tatu-no-corre:mudo', ghost: 'tatu-no-corre:fantasma', tapes: 'tatu-no-corre:fitas',
    options: 'tatu-no-corre:opcoes', book: 'tatu-no-corre:melhores', player: 'tatu-no-corre:jogador', outbox: 'tatu-no-corre:correio',
  },
  ranking: { url: '' }, // o endereço do servidor do ranking. Vazio, o jogo mostra só as melhores fugas de quem joga
  debug: { hitboxes: false }, // true desenha as caixas de colisão por cima da cena
});

// Obstáculos de chão, por tamanho. Os nomes são os desenhos da seção 3.
// Enrolado e com velocidade, o tatu quebra cupinzeiro (mound) e atravessa gravatá; pedra e tronco sempre derrubam.
const OBSTACLE_POOLS = deepFreeze({
  small: ['moundS1', 'moundS2', 'moundS3', 'rockS', 'gravataS1', 'gravataS2'],
  large: ['moundL1', 'moundL2', 'moundL3', 'stumpM', 'gravataL', 'logS', 'rockM'],
  mound: ['moundS1', 'moundS2', 'moundS3', 'moundL1', 'moundL2', 'moundL3'],
});

// MENU: telas do menu. PLAYING: na fuga. ESCAPED: chegou ao abrigo, com a placa de fase completa. GAME_OVER: o fogo alcançou
const STATE = Object.freeze({ MENU: 'MENU', PLAYING: 'PLAYING', ESCAPED: 'ESCAPED', GAME_OVER: 'GAME_OVER' });

// Quem pediu menos movimento no sistema não recebe tremor nem clarão
const REDUCED_MOTION = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

const clamp = (value, min, max) => Math.min(max, Math.max(min, value));
const lerp = (from, to, t) => from + (to - from) * t;
const ratio = (part, total) => (total > 0 ? part / total : 0); // 0 quando o total é 0: serve para desligar um efeito
const smoothstep = (t) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x); };
const wrap = (value, size) => ((value % size) + size) % size;
const approach = (value, target, step) => (value < target ? Math.min(target, value + step) : Math.max(target, value - step));
const random = (min, max) => min + roll() * (max - min);
const pick = (list) => list[Math.floor(roll() * list.length)];

// Contas que dão o mesmo, até o último dígito, em todo navegador. Math.sin, cos, exp e hypot podem variar um tiquinho de um para o
// outro, e numa fuga de milhares de passos esse tiquinho cresce: a fita gravada num deles não se repetiria igual no outro. Estas só
// usam soma, produto, divisão e raiz, que o padrão manda dar sempre o mesmo. Tudo o que mexe no mundo usa estas; desenho e som, não
const Exact = (() => {
  const HALF_TURN = 3.141592653589793, WHOLE_TURN = HALF_TURN * 2;
  // um sobre 3!, 5!, 7!... com o sinal trocando: os termos da série do seno, do menor para o maior
  const SERIES = [-1 / 121645100408832000, 1 / 355687428096000, -1 / 1307674368000, 1 / 6227020800, -1 / 39916800, 1 / 362880, -1 / 5040, 1 / 120, -1 / 6];
  // O ângulo de mesmo seno que fica a menos de um quarto de volta do zero, onde a série é boa
  const fold = (angle) => {
    const turned = angle - Math.round(angle / WHOLE_TURN) * WHOLE_TURN; // de meia volta para trás a meia volta para a frente
    if (turned > HALF_TURN / 2) return HALF_TURN - turned;
    return turned < -HALF_TURN / 2 ? -HALF_TURN - turned : turned;
  };
  const sin = (angle) => {
    const x = fold(angle), square = x * x;
    return x * (1 + square * SERIES.reduce((sum, part) => sum * square + part, 0));
  };
  const exp = (power) => {
    const small = power / 1024; // a série é boa perto de zero; elevar ao quadrado dez vezes traz de volta
    let value = 1 + small * (1 + (small / 2) * (1 + (small / 3) * (1 + (small / 4) * (1 + small / 5))));
    for (let i = 0; i < 10; i++) value *= value;
    return value;
  };
  return Object.freeze({ sin, cos: (angle) => 1 - 2 * sin(angle / 2) * sin(angle / 2), exp, hypot: (x, y) => Math.sqrt(x * x + y * y) });
})();

// De onde sai o acaso: solto, a não ser dentro de "withSeed", em que a mesma semente dá sempre o mesmo sorteio
let roll = () => Math.random();
const withSeed = (seed, work) => {
  const before = roll;
  roll = createRng(seed);
  try {
    return work();
  } finally {
    roll = before;
  }
};

// Sorteio com semente, o Mulberry32 (de domínio público): o cenário sai igual toda vez
const createRng = (seed) => {
  let state = seed;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};


