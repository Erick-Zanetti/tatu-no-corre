// Cores, desenhos e caixas de colisão, de todas as fases.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { boot, SCREENS } from '../tools/cam.mjs';
const { run } = boot(SCREENS.sepe),
  g = run(
    `({ SPRITES, PALETTE, OBSTACLE_POOLS, HERO_BOXES, OUTFITS, CONFIG, COLOR, COLOR_NAMES, boxesFromSprite, heroBoxes, createHero, dyeTones, dressedHero, EMPTY_PROFILE, stages: [...LEVELS, REFUGE], colorTable, TREATS, ANIMALS })`,
  ),
  { SPRITES, PALETTE, CONFIG, COLOR, HERO_BOXES, OUTFITS } = g;
const biomes = [...new Set(g.stages.map(({ biome }) => biome))],
  nameOf = (chosen) => (typeof chosen === 'string' ? chosen : chosen.sprite);
const obstacles = [
    ...new Set(
      [...Object.values(g.OBSTACLE_POOLS), ...biomes.flatMap(({ obstacles: own = {} }) => Object.values(own))]
        .flat()
        .map(nameOf),
    ),
  ],
  solid = ({ width, height, pixels }, x, y) => x >= 0 && y >= 0 && x < width && y < height && pixels[y * width + x] > 0,
  HEX = /^#[0-9a-f]{6}$/i;

describe('cores', () => {
  test('todo tom tem as 4 horas do dia em hexadecimal', () => {
    for (const [name, tones] of Object.entries(PALETTE)) {
      assert.equal(tones.length, 4, name);
      tones.forEach((hex) => assert.match(hex, HEX, name));
    }
  });
  test('a paleta cabe em um byte', () => assert.ok(g.COLOR_NAMES.length <= 254, `${g.COLOR_NAMES.length} cores`));
  test('cada fase só troca tons que existem, por cores de verdade, e nunca mexe nas da tela nem nas do tatu', () => {
    for (const { id, tones = {} } of biomes)
      for (const [name, value] of Object.entries(tones)) {
        assert.ok(COLOR[name], `${id}: ${name}`);
        [value].flat().forEach((hex) => assert.match(hex, HEX, `${id}: ${name}`));
        assert.ok([1, 4].includes([value].flat().length), `${id}: ${name}`);
        assert.ok(!/^(ui|shell|skin|scarf|hat)/.test(name), `${id} troca ${name}`);
      }
  });
  test('as roupas só recolorem tons que existem', () => {
    for (const items of Object.values(OUTFITS))
      for (const { tones = {}, name } of Object.values(items))
        for (const [tone, hex] of Object.entries(tones)) {
          assert.ok(PALETTE[tone], `${name}: ${tone}`);
          assert.match(hex, HEX);
        }
  });
  test('trocar a roupa do tatu não muda a cor dos bichos nem dos obstáculos', () => {
    const dyed = new Set(
        [...Object.values(OUTFITS.color), ...Object.values(OUTFITS.neck)]
          .flatMap(({ tones = {} }) => Object.keys(tones))
          .map((name) => COLOR[name]),
      ),
      beasts = Object.values(g.ANIMALS).flatMap(({ frames }) => frames),
      treats = Object.values(g.TREATS).flatMap(({ frames }) => frames);
    for (const name of [...obstacles, ...beasts, ...treats])
      assert.ok(!SPRITES[name].pixels.some((color) => dyed.has(color)), name);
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
  const names = Object.keys(SPRITES);
  test('todo desenho tem o tamanho que diz, algo pintado e só cores da paleta', () => {
    for (const name of names) {
      const sprite = SPRITES[name];
      assert.equal(sprite.pixels.length, sprite.width * sprite.height, name);
      assert.ok(sprite.pixels.some(Boolean) || /Gota8$/.test(name), `${name} vazio`);
      assert.ok(
        sprite.pixels.every((color) => color <= g.COLOR_NAMES.length),
        name,
      );
    }
  });
  test('os quadros de cada animação têm a mesma altura: o pé não pula de um para o outro', () => {
    const groups = [...Object.values(g.TREATS), ...Object.values(g.ANIMALS)].map(({ frames }) => frames);
    for (const frames of [
      ...groups,
      ...g.stages
        .flatMap(({ items = [], eggs = [] }) => [...items.flat(3), ...eggs.map(({ hatch }) => hatch)])
        .map((thing) => thing?.frames)
        .filter(Boolean),
    ])
      assert.equal(
        new Set(
          frames.map((name) => {
            assert.ok(SPRITES[name], `não existe o desenho ${name}`);
            return SPRITES[name].height;
          }),
        ).size,
        1,
        frames.join(' '),
      );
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
      assert.ok(boxes[0].y < sprite.height * 0.4, `${name}: topo descoberto`);
    }
  });
  test('as caixas do tatu são menores que o desenho dele, em pé e enrolado, e enrolado ele fica bem mais baixo', () => {
    const dressed = g.dressedHero(g.EMPTY_PROFILE.wearing);
    for (const [pose, name] of [
      ['stand', 'idle1'],
      ['roll', 'roll1'],
    ]) {
      const { width, height, pixels } = dressed[name],
        painted = pixels.filter(Boolean).length,
        area = HERO_BOXES[pose].reduce((sum, box) => sum + box.width * box.height, 0);
      assert.ok(area < painted, `${pose}: ${area} x ${painted}`);
      for (const box of HERO_BOXES[pose]) assert.ok(box.width < width && box.height < height, pose);
    }
    const top = (hero) => Math.min(...g.heroBoxes(hero).map(({ y }) => y)),
      standing = g.createHero();
    assert.ok(top({ ...standing, rolling: true }) > top(standing) + 8);
  });
  test('todo obstáculo se vence com folga no pulo cheio', () => {
    const peak = CONFIG.jump.speed ** 2 / (2 * CONFIG.jump.gravity);
    for (const name of obstacles) assert.ok(SPRITES[name].height < peak * 0.7, `${name}: ${SPRITES[name].height}`);
  });
});
