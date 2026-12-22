import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { g } from './support/kit.mjs';
const { SPRITES, PALETTE, OBSTACLE_POOLS, HERO_BOXES, OUTFITS, CONFIG } = g;
const obstacles = [...new Set(Object.values(OBSTACLE_POOLS).flat())];
const solid = ({ width, height, pixels }, x, y) =>
  x >= 0 && y >= 0 && x < width && y < height && pixels[y * width + x] > 0;

describe('cores', () => {
  test('todo tom tem as 4 horas do dia em hexadecimal', () => {
    for (const [name, tones] of Object.entries(PALETTE)) {
      assert.equal(tones.length, 4, name);
      tones.forEach((hex) => assert.match(hex, /^#[0-9a-f]{6}$/i, name));
    }
  });
  test('a paleta cabe em um byte e sobra espaço para as miniaturas do guarda-roupa', () =>
    assert.ok(Object.keys(PALETTE).length <= 215, `${Object.keys(PALETTE).length} cores`));
  test('as roupas só recolorem tons que existem', () => {
    for (const items of Object.values(OUTFITS))
      for (const { tones = {}, name } of Object.values(items))
        for (const [tone, hex] of Object.entries(tones)) {
          assert.ok(PALETTE[tone], `${name}: ${tone}`);
          assert.match(hex, /^#[0-9a-f]{6}$/i);
        }
  });
});

describe('guarda-roupa', () => {
  const dyed = new Set(
    [...Object.values(OUTFITS.color), ...Object.values(OUTFITS.neck)]
      .flatMap(({ tones = {} }) => Object.keys(tones))
      .map((name) => g.COLOR[name]),
  );
  test('trocar a roupa do tatu não muda a cor dos bichos nem dos obstáculos', () => {
    for (const [name, { pixels }] of Object.entries(SPRITES))
      if (/^(ema|capy|tamandua|bird|carcara|worm|pequi|bigEgg|branch)/.test(name) || obstacles.includes(name))
        assert.ok(!pixels.some((color) => dyed.has(color)), name);
  });
  test('uma cor nova nunca sai da faixa que a tela aceita', () => {
    const tones = g.dyeTones(
      [
        [20, 20, 40],
        [250, 240, 230],
        [10, 10, 20],
        [200, 200, 200],
      ],
      [240, 250, 200],
    );
    for (const tone of tones) for (const channel of tone) assert.ok(channel >= 0 && channel <= 255, tones.join(' | '));
  });
});

describe('desenhos', () => {
  test('toda matriz é retangular, tem algo desenhado e só usa cores da paleta', () => {
    const colors = Object.keys(PALETTE).length;
    for (const [name, sprite] of Object.entries(SPRITES)) {
      assert.equal(sprite.pixels.length, sprite.width * sprite.height, name);
      assert.ok(sprite.pixels.some(Boolean), `${name} vazio`);
      assert.ok(
        sprite.pixels.every((color) => color <= colors),
        name,
      );
    }
  });
  test('os quadros de cada animação têm o mesmo tamanho', () => {
    const groups = new Map();
    for (const [name, { width, height }] of Object.entries(SPRITES)) {
      const base = name.match(
        /^(run|roll|idle|capy|ema|tamandua|bird[AB]?|worm|pequi|bigEgg|iconFlame|brand)\d+$/,
      )?.[1];
      if (base) groups.set(base, [...(groups.get(base) ?? []), `${width}x${height}`]);
    }
    for (const [base, sizes] of groups) assert.equal(new Set(sizes).size, 1, `${base}: ${sizes.join(' ')}`);
    assert.ok(groups.size >= 8);
  });
});

describe('colisão justa', () => {
  test('nenhuma caixa de obstáculo cobre área transparente nas laterais', () => {
    for (const name of obstacles)
      for (const { x, y, width, height } of g.boxesFromSprite(SPRITES[name]))
        for (let row = y; row < y + height; row++)
          for (const column of [x, x + width - 1])
            assert.ok(solid(SPRITES[name], column, row), `${name}: (${column},${row})`);
  });
  test('as caixas cobrem o meio de cada obstáculo e chegam perto do topo', () => {
    for (const name of obstacles) {
      const sprite = SPRITES[name],
        boxes = g.boxesFromSprite(sprite),
        painted = sprite.pixels.filter(Boolean).length,
        covered = boxes.reduce((sum, { width, height }) => sum + width * height, 0);
      assert.ok(covered > painted * 0.45, `${name}: ${Math.round((covered / painted) * 100)}%`);
      assert.ok(boxes[0].y < sprite.height * 0.35, `${name}: topo descoberto`);
    }
  });
  test('as caixas do tatu são menores que o desenho dele, em pé e enrolado', () => {
    for (const [pose, name] of [
      ['stand', 'idle1'],
      ['roll', 'roll1'],
    ]) {
      const { width, height, pixels } = SPRITES[name],
        painted = pixels.filter(Boolean).length,
        area = HERO_BOXES[pose].reduce((sum, box) => sum + box.width * box.height, 0);
      assert.ok(area < painted, `${pose}: ${area} x ${painted}`);
      for (const box of HERO_BOXES[pose]) assert.ok(box.width < width && box.height < height, pose);
    }
  });
  test('enrolado, o tatu fica bem mais baixo', () => {
    const top = (hero) => Math.min(...g.heroBoxes(hero).map(({ y }) => y)),
      standing = g.createHero();
    assert.ok(top({ ...standing, rolling: true }) > top(standing) + 8);
  });
  test('todo obstáculo se vence com folga no pulo cheio', () => {
    const peak = CONFIG.jump.speed ** 2 / (2 * CONFIG.jump.gravity);
    for (const name of obstacles) assert.ok(SPRITES[name].height < peak * 0.7, `${name}: ${SPRITES[name].height}`);
  });
});
