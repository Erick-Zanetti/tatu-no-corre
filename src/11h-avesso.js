// --- O mundo ao avesso --------------------------------------------------------------------------------------
// Quem já chegou ao refúgio pode virar o mapa do outro lado: são as mesmas fases, com a largada à direita e o abrigo à esquerda. As
// regras não sabem disso: a cena é virada depois de pronta, e os comandos, antes de chegarem ao mundo. Por isso os recordes, o
// fantasma e as fugas gravadas continuam valendo dos dois lados

const canFlip = ({ arrived }) => arrived;

// Se o que está na tela aparece virado: o mapa e as fases, menos o refúgio e a tela inicial
const isFlipped = ({ state, screen, index, profile: { flipped } }) => (
  Boolean(flipped) && (state === STATE.MENU ? screen === 'map' : index !== LEVELS.length)
);

const flippedLevels = ({ levels }) => LEVELS.filter(({ id }) => levels[id]?.flipped).length; // completadas do outro lado

// Ao ser virado, o mapa gira como uma folha no eixo do meio. "turn" é a largura que se vê dela: 1 é o lado de cá inteiro, 0 a folha de
// perfil e -1 o outro lado inteiro
const FLIP_TIME = 0.5;
const turnOf = (game) => {
  const side = isFlipped(game) ? -1 : 1, { ui: { flippedAt = -10 }, time } = game;
  if (REDUCED_MOTION || time - flippedAt >= FLIP_TIME) return side;
  return -side * Math.cos(clamp((time - flippedAt) / FLIP_TIME, 0, 1) * Math.PI);
};
const turned = (x, width, turn) => (turn === 1 ? x : Math.round(width / 2 + (x - width / 2) * turn)); // onde vai parar um ponto da folha

// Vira um pedaço da cena já revelada. O que fica fora da folha, enquanto ela gira, é o fundo escuro
const turnScene = ({ rgba, frame }, { x, y, width, height }, turn) => {
  if (turn === 1) return;
  const line = new Uint32Array(width), empty = colorTable[COLOR.uiInk];
  const source = Int16Array.from({ length: width }, (_, i) => {
    const across = (i + 0.5 - width / 2) / turn;
    return Math.abs(across) < width / 2 ? Math.floor(across + width / 2) : -1;
  });
  for (let row = y; row < y + height; row++) {
    const start = row * frame.width + x;
    line.set(rgba.subarray(start, start + width));
    for (let i = 0; i < width; i++) rgba[start + i] = source[i] < 0 ? empty : line[source[i]];
  }
};

// As setas das dicas também trocam de lado. Onde aparecem as duas, elas ficam como estão
const OTHER_SIDE = Object.freeze({ '←': '→', '→': '←' });
const flipKeys = (keys = '') => (keys.includes('←') && keys.includes('→') ? keys : [...keys].map((key) => OTHER_SIDE[key] ?? key).join(''));
