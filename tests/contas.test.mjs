// As contas que dão o mesmo em todo navegador, e a prova de que o mundo só usa essas: sem isso, uma fuga gravada não se repetiria igual em outra máquina.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { boot, SCREENS } from '../tools/cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  only = process.env.FASE?.split(',');

describe('contas próprias', () => {
  const Exact = boot(SCREENS.desktop).run('Exact'),
    close = (own, usual, near, what) => assert.ok(Math.abs(own - usual) <= near, `${what}: ${own} em vez de ${usual}`);
  test('seno e cosseno', () => {
    for (let x = -60; x <= 60; x += 0.0137) {
      close(Exact.sin(x), Math.sin(x), 1e-9, `sin(${x})`);
      close(Exact.cos(x), Math.cos(x), 1e-9, `cos(${x})`);
    }
    assert.equal(Exact.sin(0), 0);
    assert.equal(Exact.cos(0), 1);
    close(Exact.cos(Math.PI), -1, 1e-15, 'cos(pi)');
  });
  test('exponencial', () => {
    for (let x = -12; x <= 2; x += 0.0093) close(Exact.exp(x) / Math.exp(x), 1, 1e-9, `exp(${x})`);
    assert.equal(Exact.exp(0), 1);
  });
  test('hipotenusa', () => {
    for (const [x, y] of [
      [3, 4],
      [0, 0],
      [-5, 12],
      [0.1, 0.2],
      [900, -40],
    ])
      close(Exact.hypot(x, y), Math.hypot(x, y), 1e-9, `hypot(${x}, ${y})`);
  });
});

describe('o mundo só usa contas que não variam', () => {
  // As fases dão nomes próprios a Math.sin e companhia assim que carregam: por isso a troca é feita antes, no alto do jogo
  const LOOSE = [
    'sin',
    'cos',
    'tan',
    'asin',
    'acos',
    'atan',
    'atan2',
    'exp',
    'expm1',
    'log',
    'log2',
    'log10',
    'log1p',
    'pow',
    'cbrt',
    'hypot',
    'sinh',
    'cosh',
    'tanh',
  ];
  const watcher = `globalThis.__used = null; for (const name of ${JSON.stringify(LOOSE)}) { const real = Math[name]; Math[name] = (...values) => { globalThis.__used?.add(name + new Error().stack.split('\\n')[2]); return real(...values); }; }\n`;
  const order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8')),
    source = order
      .map((name) => readFileSync(`${root}src/${name}`, 'utf8'))
      .join('')
      .replace(/<script>\n?/, (tag) => `${tag}${watcher}`);
  const { run, context } = boot(SCREENS.desktop, { source });
  run(`globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')}`);
  const routes = readdirSync(`${root}tests/rotas`)
    .filter((name) => name.endsWith('.json'))
    .map((name) => JSON.parse(readFileSync(`${root}tests/rotas/${name}`, 'utf8')));
  const ids = [...new Set(routes.map((route) => route.id))].filter((one) => !only || only.includes(one));
  for (const id of ids)
    test(id, () => {
      context.__routes = routes.filter((route) => route.id === id); // da primeira vez os desenhos são pintados, e isso pode variar: só a segunda conta
      const used =
        run(`(() => { const all = new Set(); for (const { mode = 1, route } of __routes) for (const isWatched of [false, true]) { globalThis.__used = isWatched ? all : null;
      let world = freshWorld({ ...EMPTY_PROFILE, mode: MODES[mode].id }, stageIndex('${id}'), view, 5); for (const input of ROBO.inputs(route)) { const next = stepWorld(world, input, view, CONFIG.time.step); world = next.world; if (next.events.some(({ type }) => ['escaped', 'caught', 'door'].includes(type))) break; } } globalThis.__used = null; return [...all]; })()`);
      assert.deepEqual([...used], []);
    });
  // As rotas não passam por tudo: aqui cada coisa da fase acorda com o tatu em volta, em cima e enrolado dentro dela
  const VISITS = [
    [-40, 0, 260, 0, false],
    [0, 4, 420, -200, true],
    [10, 30, 60, -300, false],
  ];
  for (const id of ids)
    test(`${id}, com cada coisa do mapa acordada`, () => {
      const used =
        run(`(() => { const all = new Set(); for (const isWatched of [false, true]) { globalThis.__used = isWatched ? all : null; const fresh = freshWorld(EMPTY_PROFILE, stageIndex('${id}'), view, 5);
      for (const item of fresh.items) for (const [dx, dy, vx, vy, rolling] of ${JSON.stringify(VISITS)}) {
        const hero = { ...fresh.hero, x: centerX(item) + dx, y: item.height + dy, vx, vy, rolling, grounded: !vy }; let world = { ...fresh, started: true, hero, items: [item], fire: { x: hero.x - 900 } };
        for (let i = 0; i < 90 && world.items.length; i++) { const { world: next } = stepWorld(world, { ...STILL, move: 1, jumpPressed: i % 40 === 0, rollHeld: rolling }, view, 1 / 60); world = { ...next, hero: { ...next.hero, x: hero.x + (i % 60) - 30, y: i % 50 < 25 ? hero.y : next.hero.y } }; }
      } } globalThis.__used = null; return [...all]; })()`);
      assert.deepEqual([...used], []);
    });
});
