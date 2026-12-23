// No meio da corrida nenhum desenho grande pode nascer: pintá-lo de uma vez atrasa o quadro e dá um tranco. Aqui a rota gravada de cada
// fase é jogada com o preparo que o jogo faz antes de abrir a cena, e conta-se quantos pontos cada quadro pinta fora da tela. A medida é
// quantos pontos, e não quanto tempo levou: assim ela não muda com a pressa da máquina.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { open } from '../tools/cam.mjs';
import { launch } from '../tools/pagina.mjs';

const root = new URL('../', import.meta.url).pathname,
  robot = readFileSync(`${root}tools/robo-dentro.js`, 'utf8');
const only = process.env.FASE?.split(',');
const MOST = 60000; // pontos: um desenho de 245 x 245
const FRAMES = 10; // quadros por segundo: o que nasce entre dois deles cai no mesmo

// O preparo inteiro de uma fase, como o jogo faz enquanto a cena espera fechada
const PREPARE =
  'while (paintNextPicture(game.world.level.biome) || paintNextPiece(game.world.level, { isHurried: true }));';
// Conta os pontos pintados fora da tela; virar um desenho pronto não conta, porque é só copiar
const COUNT = `globalThis.__dots = 0; { const { set, mirrored } = Raster.prototype;
  const counted = function (x, y, color) { if (this !== display.frame) __dots++; return set.call(this, x, y, color); };
  Raster.prototype.set = counted;
  Raster.prototype.mirrored = function () { Raster.prototype.set = set; const other = mirrored.call(this); Raster.prototype.set = counted; return other; }; }`;

const biggestFrame = (id) => {
  const { route, mode, seed } = JSON.parse(readFileSync(`${root}tests/rotas/${id}-saida.json`, 'utf8')),
    c = open('desktop', { level: id, seed });
  c.run(`globalThis.__now = () => 0; ${robot} game = { ...game, profile: { ...game.profile, mode: MODES[${mode}].id } };
    game = { ...startRun(game, view, stageIndex('${id}')), opens: false }; syncScenery(); ${PREPARE} ${COUNT}
    globalThis.__list = ROBO.inputs(${JSON.stringify(route)}); globalThis.__i = 0;`);
  const most = { dots: 0, x: 0 },
    total = c.run('__list.length') / 120;
  for (let t = 0; t < total + 1; t += 1 / FRAMES) {
    c.run(
      `for (let k = 0; k < ${120 / FRAMES}; k++) { __clock += 1 / 120; const { game: next, events } = stepGame(game, __list[__i++] ?? { ...STILL }, view, 1 / 120); game = next; events.forEach(react); } __dots = 0;`,
    );
    c.shot();
    const dots = c.run('__dots');
    if (dots > most.dots) Object.assign(most, { dots, x: c.hero().x });
  }
  return most;
};

describe('na corrida, nenhum quadro pinta um desenho grande', () => {
  const ids = open('desktop', { paint: false }).run('EGG_STAGES.map(({ id }) => id).join()').split(',');
  for (const id of ids)
    if (!only || only.includes(id))
      test(id, () => {
        const { dots, x } = biggestFrame(id);
        assert.ok(dots < MOST, `${dots} pontos num quadro só, com o tatu em x ${x}`);
      });
});

describe('os desenhos que esperam a vez', () => {
  test('cada um tem no nome a fase a que pertence, e o preparo dela pinta todos', () => {
    const { run } = open('desktop', { paint: false });
    assert.deepEqual(
      [...run('[...awaitedSprites].filter((name) => !STAGES.some(({ id }) => name.startsWith(id)))')],
      [],
    );
    run('for (const { biome } of STAGES) while (paintNextPicture(biome));');
    assert.deepEqual([...run('[...awaitedSprites]')], []);
  });
});

describe('no mapa, com um cartão aberto', () => {
  const READY = `(index) => { const { biome, id } = levelAt(index); return picturesOf(biome).every(([name]) => pictureOf(biome, name))
    && ![...awaitedSprites].some((name) => name.startsWith(id)) && shelters.has(biome.id) && mapOf(levelAt(index)).plugs.every(isPlugReady); }`;
  const visit = (index, seconds) => {
    const page = launch('desktop', { progress: 5 });
    page.pass(0.5);
    page.run("dispatch({ type: 'open', screen: 'map' })");
    page.pass(0.1);
    page.run(`dispatch({ type: 'lookLevel', level: ${index} })`);
    page.pass(seconds);
    return { ...page, isReady: page.run(`(${READY})(${index})`) };
  };
  test('a fase dele fica pronta enquanto a pessoa lê', () => assert.equal(visit(4, 6).isReady, true));
  test('quem só passa por ele não espera por nada', () => assert.equal(visit(4, 0.3).isReady, false));
  test('uma fase trancada não é pintada', () => assert.equal(visit(8, 6).isReady, false));
});
