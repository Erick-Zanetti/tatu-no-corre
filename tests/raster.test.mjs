// A grade de pontos em que tudo é desenhado: copiar depressa tem de dar o mesmo que copiar ponto a ponto.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS, seeded } from '../tools/cam.mjs';
const { run } = boot(SCREENS.sepe),
  { Raster, wrap } = run('({ Raster, wrap })'),
  random = seeded(11),
  randomInt = (n) => Math.floor(random() * n);

// Um desenho com linhas vazias, inteiras, salpicadas e com trechos compridos, como as camadas do cenário
const layerOf = (width, height) => {
  const layer = new Raster(width, height);
  for (let row = 0; row < height; row++) {
    const kind = randomInt(5);
    for (let x = 0; x < width;) {
      const long = kind === 3 ? 1 + randomInt(width) : 1 + randomInt(4),
        isInk = kind === 1 || (kind > 1 && random() < 0.5);
      for (let k = 0; k < long && x < width; k++, x++) if (isInk) layer.set(x, row, 1 + randomInt(200));
    }
  }
  return layer;
};
const pointByPoint = (screen, layer, scroll, y) => {
  for (let row = 0; row < layer.height; row++)
    for (let x = 0; x < screen.width; x++) {
      const color = layer.get(wrap(Math.floor(scroll) + x, layer.width), row);
      if (color) screen.set(x, y + row, color);
    }
  return screen;
};

describe('camada que se repete na horizontal', () => {
  test('sai igual à copiada ponto a ponto, em qualquer deslocamento e altura', () => {
    for (let round = 0; round < 160; round++) {
      const width = 20 + randomInt(90),
        layer = layerOf([width, 7, width * 2, width * 5][randomInt(4)], 12),
        scroll = (random() - 0.5) * 2000,
        y = randomInt(34) - 16;
      const [fast, slow] = [new Raster(width, 14, 9), new Raster(width, 14, 9)];
      fast.blitWrapped(layer, scroll, y);
      fast.blitWrapped(layer, scroll + 3, y + 1);
      pointByPoint(pointByPoint(slow, layer, scroll, y), layer, scroll + 3, y + 1);
      assert.deepEqual(
        [...fast.pixels],
        [...slow.pixels],
        `tela ${width}, desenho ${layer.width}, deslocado ${scroll}, altura ${y}`,
      );
    }
  });
});
