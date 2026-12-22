// O jogo inteiro em Node, sem navegador: o laço, os controles e o desenho são os de verdade.
import vm from 'node:vm';
import { loadGame, seeded } from './load.mjs';

// Largura e altura em pixels de CSS, densidade da tela e toque
export const SCREENS = {
  desktop: [1920, 970, 1],
  notebook: [1366, 657, 1],
  painel: [720, 800, 1],
  janela: [500, 420, 1],
  retrato: [390, 780, 3, true],
  paisagem: [844, 390, 3, true],
  sepe: [320, 500, 2, true],
  sedeitado: [568, 270, 2, true],
  android: [360, 660, 3, true],
  baixo: [844, 340, 3, true],
};

const prepare = (touch) => {
  applyView({ touch });
  while (paintNextLayer());
  game = createGame(view, readProfile());
};

// Abre o jogo numa tela. A função passada a "call" roda dentro dele e enxerga as variáveis dele
export const open = (screen) => {
  const [width, height, dpr, touch = false] = SCREENS[screen] ?? screen;
  const { context } = loadGame(['CONFIG'], { width, height, dpr, random: seeded(7) });
  const call = (action, ...args) => vm.runInContext(`(${action})(...${JSON.stringify(args)})`, context);
  call(prepare, touch);
  return { call };
};
