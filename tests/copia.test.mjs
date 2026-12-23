// O que se copia e se pinta a cada quadro: cada cópia tem de dar o mesmo que a conta feita ponto a ponto, e o chão pintado aos poucos, o
// mesmo que o pintado de uma vez
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const { run } = boot(SCREENS.sepe),
  { Raster, copyTile, wrap } = run('({ Raster, copyTile, wrap })');

// Desenho de prova: uma linha vazia, uma inteira e as outras com furos, sempre as mesmas
const sample = (width, height, seed) => {
  const raster = new Raster(width, height);
  raster.pixels.forEach((_, i) => {
    const row = Math.floor(i / width),
      dice = Math.imul(i + seed, 2654435761) >>> 0;
    raster.pixels[i] = row % 5 === 0 ? 0 : row % 5 === 1 || dice % 7 > 2 ? 1 + (dice % 200) : 0;
  });
  return raster;
};
const canvas = () => new Raster(64, 40, 250);
const byHand = (paint) => {
  const frame = canvas();
  for (let y = 0; y < frame.height; y++)
    for (let x = 0; x < frame.width; x++) {
      const color = paint(x, y);
      if (color) frame.set(x, y, color);
    }
  return frame;
};
const same = (got, wanted, label) => assert.deepEqual([...got.pixels], [...wanted.pixels], label);

describe('camada do fundo que se repete', () => {
  for (const [label, width] of [
    ['mais larga que a tela', 90],
    ['mais estreita que a tela', 25],
    ['do tamanho da tela', 64],
  ]) {
    test(label, () => {
      const layer = sample(width, 23, width);
      for (const y of [-9, 0, 12, 30, -40, 60])
        for (const scroll of [0, 7, -13, 61.8, 1000]) {
          const frame = canvas();
          frame.blitWrapped(layer, scroll, y);
          same(
            frame,
            byHand((x, row) => layer.get(wrap(Math.floor(scroll) + x, width), row - y)),
            `y ${y}, deslocada ${scroll}`,
          );
        }
    });
  }
});

describe('desenho solto', () => {
  const sprite = sample(30, 17, 3);
  test('inteiro, cortado por cada borda e fora da tela', () => {
    for (const [x, y] of [
      [5, 6],
      [-11, 3],
      [50, 30],
      [-40, 0],
      [10, -8],
      [70, 70],
    ]) {
      const frame = canvas();
      frame.blit(sprite, x, y);
      same(
        frame,
        byHand((i, j) => sprite.get(i - x, j - y)),
        `${x}, ${y}`,
      );
    }
  });
  test('só a silhueta, de uma cor', () => {
    const frame = canvas();
    frame.blit(sprite, 5, 6, 99);
    same(
      frame,
      byHand((i, j) => sprite.get(i - 5, j - 6) && 99),
    );
  });
});

describe('ladrilho do chão', () => {
  test('leva a cor e a sombra de cada ponto, e o vazio deixa passar o que há atrás', () => {
    const raster = sample(32, 32, 9),
      shade = Uint8Array.from(raster.pixels, (color, i) => (color ? i % 5 : 7));
    for (const [x, y] of [
      [4, 3],
      [-20, -7],
      [50, 25],
      [-40, 0],
      [0, 45],
    ]) {
      const frame = Object.assign(canvas(), { shade: new Uint8Array(64 * 40).fill(3) });
      copyTile(frame, { raster, shade }, x, y);
      same(
        frame,
        byHand((i, j) => raster.get(i - x, j - y)),
        `${x}, ${y}`,
      );
      frame.shade.forEach((dark, at) => {
        const i = (at % 64) - x,
          j = Math.floor(at / 64) - y;
        assert.equal(dark, raster.get(i, j) ? shade[j * 32 + i] : 3, `sombra em ${i}, ${j}`);
      });
    }
  });
});

describe('chão pintado antes de entrar na tela', () => {
  const page = boot(SCREENS.desktop),
    go = page.run;
  go(
    "game = startRun(game, view, stageIndex('serra')); applyView(); while (paintNextPicture(game.world.level.biome));",
  );
  // A câmera anda sozinha: "left" é a coluna do mundo na beirada da tela, e "down", quanto ela desceu
  go(`globalThis.eye = (left, down = 0) => ({ ...createStage(view, game), lens: { left, base: createLens(view, game.world).base - down } });
    globalThis.missingIn = (stage, margin) => visibleTiles(display.frame, stage.lens, margin).filter(([column, line]) => column >= 0 && column * TILE < stage.map.length && -line * TILE >= stage.map.bottom && !tiles.has(line * 4096 + column)).length;
    globalThis.settleAt = (left, down) => { tiles.clear(); for (let i = 0; i < 300; i++) paintAhead(display.frame, eye(left, down)); };`);
  test('numa corrida comum, nenhum quadro paga um ladrilho inteiro', () => {
    go('settleAt(3000)');
    const sizes = Array.from({ length: 80 }, (_, i) => {
        go(`paintAhead(display.frame, eye(3000 + CONFIG.run.speed * ${i + 1} / 60))`);
        return go('tiles.size');
      }),
      made = sizes.map((size, i) => size - (sizes[i - 1] ?? size));
    assert.ok(sizes.at(-1) > sizes[0] + 4, 'a faixa nova se pinta');
    assert.ok(
      made.every((count, i) => count === 0 || (count === 1 && !made[i - 1])),
      `prontos em cada quadro: ${made.join('')}`,
    );
  });
  for (const [label, across, down, most] of [
    ['correndo ladeira abaixo', 'CONFIG.run.topSpeed', 0, 0],
    ['caindo', 0, 'CONFIG.jump.maxFall', 0],
    ['caindo e correndo', 'CONFIG.run.speed', 'CONFIG.jump.maxFall', 1],
  ]) {
    test(`na maior velocidade, ${label}, ${most ? 'só um ladrilho chega atrasado' : 'o chão fica pronto antes de aparecer'}`, () => {
      go('settleAt(2400, -400)');
      const late = [];
      for (let i = 1; i < 90; i++) {
        go(`globalThis.__eye = eye(2400 + (${across}) * ${i} / 60, -400 + (${down}) * ${i} / 60)`);
        if (go('missingIn(__eye, 0)') > most) late.push(i);
        go('paintAhead(display.frame, __eye)');
      }
      assert.deepEqual(late, [], 'quadros em que faltava chão na tela');
    });
  }
  test('o que se pinta em metades sai igual ao que se pinta de uma vez, na cor e na luz', () => {
    go('settleAt(5000)');
    const halves = go('[...tiles].map(([key, { raster, shade }]) => [key, raster.pixels.slice(), shade.slice()])');
    go('tiles.clear()');
    assert.ok(halves.length > 20);
    for (const [key, pixels, shade] of halves) {
      const line = Math.round(key / 4096),
        whole = go(`tileAt(createStage(view, game), ${key - line * 4096}, ${line})`);
      assert.deepEqual([...whole.raster.pixels], [...pixels], `cor do ladrilho ${key}`);
      assert.deepEqual([...whole.shade], [...shade], `luz do ladrilho ${key}`);
    }
  });
});
