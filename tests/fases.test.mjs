// Cada fase tem solução, com a física de verdade e nenhuma habilidade comprada: refaz as rotas gravadas pelo robô (tools/robo.mjs)
// com todas as coisas no lugar. Se uma mudança no mapa ou na física quebrar uma rota, grave outra.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { boot, SCREENS } from '../tools/cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  { run } = boot(SCREENS.desktop, { seed: 7 });
run(`globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')}`);
const levels = run(
  'EGG_STAGES.map(({ id, name, line, eggs, exit, fire, start, par, gold }) => ({ gold,  id, name, line, eggs: eggs.map(({ name, hint, hatch }) => ({ name, hint, hatch: hatch?.name, frames: hatch?.frames?.filter((frame) => frame in SPRITES).length })), exit, fire, start, par }))',
);
const routes = readdirSync(`${root}tests/rotas`).map((file) => ({
    file,
    ...JSON.parse(readFileSync(`${root}tests/rotas/${file}`, 'utf8')),
  })),
  targetOf = ({ file, id }) => file.slice(id.length + 1, -5);
run(`globalThis.replay = (id, mode, route) => {
  let world = ROBO.startOf(STAGES.findIndex((level) => level.id === id), { mode, keep: true }), lead = Infinity; const seen = {};
  for (const input of ROBO.inputs(route)) { const { world: next, events } = stepWorld(world, input, ROBO.VIEW, ROBO.STEP); world = next; if (world.fire) lead = Math.min(lead, world.hero.x - world.fire.x); for (const { type } of events) seen[type] = (seen[type] ?? 0) + 1; }
  return { seen, lead, eggs: [...world.eggs], clock: world.clock };
}`);

// Tenta abrir um remendo do jeito que ele pede, vindo de cada lado e por cima. Devolve em quantas das tentativas ele abriu
run(`globalThis.tryPlug = (index, id) => {
  const fresh = () => ({ ...createWorld(STAGES[index], view, abilitiesFrom({}), MODES[0]), items: [], fire: null }), plug = fresh().map.plugs.find((one) => one.id === id), dig = plug.opens === 'dig', spots = [];
  if (dig) for (let i = 6; i < plug.width - 6; i += 6) spots.push({ x: plug.x + i, y: plug.tops[i] + 4, vx: 0, move: 0 });
  else { const middle = (list) => list[Math.floor(list.length / 2)], rows = [0.1, 0.35, 0.6, 0.85].map((part) => lerp(middle(plug.bases), middle(plug.tops), part));
    for (const side of [-1, 1]) for (const y of rows) spots.push({ x: side < 0 ? plug.x - 46 : plug.x + plug.width + 46, y: y + 8, vx: -side * 330, move: -side });
    for (let i = 8; i < plug.width - 8; i += 12) spots.push({ x: plug.x + i, y: plug.tops[i] + 60, vx: 0, move: 0 }); }
  const opens = spots.filter(({ x, y, vx, move }) => { let w = fresh(); if (wallAt(w.ground, x, y + 10, y + 18)) return false; const floor = floorAt(w.ground, x, y + 2);
    w = { ...w, hero: { ...w.hero, x, y: vx ? Math.max(floor, y - 30) : dig ? floor : y, vx, facing: Math.sign(vx) || 1, grounded: false, rolling: true, fastFalling: !dig && !vx } };
    for (let t = 0; t < 140 && w.opened[id] === undefined; t++) w = stepWorld(w, { ...STILL, move, rollPressed: t % 40 === 0, rollHeld: true }, view, 1 / 120).world; return w.opened[id] !== undefined; });
  return { opens: opens.length, tried: spots.length };
}`);

// FASE=campo,mata confere só essas fases, e FASE=geral, só o que olha todas juntas: assim o conjunto roda em partes ao mesmo tempo
const only = process.env.FASE?.split(',') ?? null,
  isGeneral = !only || only.includes('geral');

describe('cada fase', () => {
  for (const level of levels.filter(({ id }) => !only || only.includes(id))) {
    test(`${level.name}: dá para escapar e para salvar cada um dos três ovos`, () => {
      const mine = routes.filter(({ id }) => id === level.id),
        found = mine.map(targetOf);
      for (const target of ['saida', 'ovo1', 'ovo2', 'ovo3'])
        assert.ok(found.includes(target), `falta gravar a rota "${target}"`);
      let fastest = Infinity;
      for (const route of mine) {
        const { seen, eggs, lead, clock } = run(
            `replay(${JSON.stringify(route.id)}, ${route.mode}, ${JSON.stringify(route.route)})`,
          ),
          target = targetOf(route);
        assert.ok(seen.escaped, `rota "${target}" não chegou ao abrigo`);
        assert.ok(!seen.caught && !seen.rescue, `rota "${target}": o fogo alcançou`);
        assert.ok(lead > 150, `rota "${target}": o fogo chegou a ${lead} px`);
        if (/^ovo\d$/.test(target))
          assert.ok(eggs.includes(Number(target.at(-1)) - 1), `rota "${target}" não pegou o ovo`);
        if (route.mode === 1) fastest = Math.min(fastest, clock);
      }
      assert.ok(
        fastest <= level.gold && level.gold < level.par,
        `tempo de ouro ${level.gold}: a rota mais rápida leva ${fastest.toFixed(1)} s, e o selo comum pede ${level.par}`,
      );
    });
    test(`${level.name}: a ficha está completa`, () => {
      assert.equal(level.eggs.length, 3);
      assert.ok(level.line && level.exit && level.fire && level.par > 20);
      assert.equal(new Set(level.eggs.map(({ name }) => name)).size, 3);
      for (const { name, hint, hatch, frames } of level.eggs)
        assert.ok(name && hint && hatch && frames === 2, `${name}: falta pista ou filhote`);
    });
  }
  test(
    'toda terra fofa se cava em qualquer ponto dela, e toda parede rachada se quebra com a bola',
    { skip: !isGeneral && 'só no conjunto geral' },
    () => {
      const plugs = run(
        'STAGES.flatMap((level, index) => mapOf(level).plugs.filter(({ opens }) => opens === "dig" || opens === "roll").map(({ id, opens }) => ({ index, id, opens })))',
      );
      for (const { index, id, opens: how } of plugs) {
        const { opens, tried } = run(`tryPlug(${index}, '${id}')`);
        assert.ok(how === 'dig' ? opens >= tried * 0.7 : opens > 0, `${id}: abriu em ${opens} de ${tried} tentativas`);
      }
    },
  );
  test('nenhum ovo e nenhum filhote repete o nome de outro', { skip: !isGeneral && 'só no conjunto geral' }, () => {
    for (const key of ['name', 'hatch', 'hint']) {
      const all = levels.flatMap(({ eggs }) => eggs.map((egg) => egg[key]));
      assert.equal(new Set(all).size, all.length, key);
    }
  });
});
