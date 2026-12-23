// Quantos pequis rende uma partida: os que há no mapa, os que o robô colhe em cada rota gravada e os que colhe gente que só quer chegar.
//   node tools/economia.mjs <fase[,fase…]> [--partidas 6] [--modo 1] [--erro 0.06] [--trapalhada 0.06] [--habilidades '{"nose":3}'] [--guarda out/eco]
//   node tools/economia.mjs --compras [--guarda out/eco]     com o que já foi medido, em que partida sai cada compra
// Conta o que se colheu, sem o peso do modo; o brinde da chegada entra nas partidas completadas. Usa tests/rotas/<fase>-*.json.
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  [which = 'campo', ...rest] = process.argv.slice(2),
  isShopping = which === '--compras';
const word = (name, usual) => {
    const at = rest.indexOf(`--${name}`);
    return at < 0 ? usual : rest[at + 1];
  },
  option = (name, usual) => Number(word(name, usual));
const { run, context } = boot(SCREENS.desktop);
context.__now = () => process.cpuUsage().user / 1000;
for (const name of ['robo-dentro.js', 'gente-dentro.js']) run(readFileSync(`${root}tools/${name}`, 'utf8'));
const store = word('guarda', `${root}out/eco`),
  games = option('partidas', 6),
  mode = option('modo', 1),
  skills = word('habilidades', '{}');
mkdirSync(store, { recursive: true });

// Os pequis de uma rota gravada, com tudo no lugar, e os do mapa inteiro
run(`globalThis.HAUL = {
  gift: CONFIG.score.escapePequis,
  onMap: (index) => createWorld(levelAt(index), ROBO.VIEW, abilitiesFrom({}), MODES[1]).items.reduce((sum, { treat }) => sum + (TREATS[treat]?.pequis ?? 0), 0),
  ofRoute: (index, mode, route) => {
    let world = ROBO.startOf(index, { mode, keep: true, fire: false });
    for (const input of ROBO.inputs(route)) world = stepWorld(world, input, ROBO.VIEW, ROBO.STEP).world;
    return world.pequis;
  },
}`);
// O jogador simulado larga num mundo com tudo no lugar, em vez do mundo só com o que atrapalha
run(`globalThis.withTreats = (play) => {
  const bare = ROBO.startOf;
  ROBO.startOf = (index, how) => bare(index, { ...how, keep: true });
  try { return play(); } finally { ROBO.startOf = bare; }
}`);
const mean = (list) => (list.length ? list.reduce((sum, n) => sum + n, 0) / list.length : 0),
  round = Math.round;

// Quem passa pelas dez fases em ordem, e depois de novo, gasta assim que pode na coisa mais barata que falta. "goods" são as compras à venda
const shop = (goods, incomes) => {
  const total = goods.reduce((sum, { price }) => sum + price, 0),
    start = { wallet: 0, spent: 0, left: goods, bought: [] };
  const buy = (state, run) => {
    const next = [...state.left]
      .filter(({ after }) => !after || !state.left.some(({ key }) => key === after))
      .sort((a, b) => a.price - b.price)[0];
    if (!next || next.price > state.wallet) return state;
    return buy(
      {
        wallet: state.wallet - next.price,
        spent: state.spent + next.price,
        left: state.left.filter((one) => one !== next),
        bought: [...state.bought, { ...next, run }],
      },
      run,
    );
  };
  const walk = (state, run) =>
    state.left.length
      ? walk(buy({ ...state, wallet: state.wallet + incomes[(run - 1) % incomes.length] }, run), run + 1)
      : state;
  const { bought } = walk(start, 1);
  let sum = 0;
  return {
    total,
    bought,
    half: bought.find(({ price }) => {
      sum += price;
      return sum >= total / 2;
    }).run,
    last: bought.at(-1).run,
  };
};
if (isShopping) {
  const {
    trail,
    skills: levels,
    pieces,
  } = run(
    `({ trail: LEVELS.map(({ id }) => id), skills: SKILLS.flatMap(({ id, name }) => SKILL_PRICES.map((price, i) => ({ key: id + (i + 1), after: i ? id + i : '', name: \`\${name} \${i + 1}\`, price }))), pieces: Object.values(OUTFITS).flatMap(Object.values).filter(({ price }) => price > 0).map(({ name, price }) => ({ key: name, after: '', name, price })) })`,
  );
  const incomes = trail.map((id) => {
    const { people } = JSON.parse(readFileSync(`${store}/${id}-${mode}.json`, 'utf8')),
      wins = people.filter(({ won }) => won);
    return wins.reduce((sum, { pequis }) => sum + pequis, 0) / wins.length;
  });
  console.log(
    `por partida: ${trail.map((id, i) => `${id} ${Math.round(incomes[i])}`).join(', ')}; em média ${Math.round(incomes.reduce((sum, n) => sum + n, 0) / incomes.length)}`,
  );
  for (const [label, goods] of [
    ['só habilidades', [...levels]],
    ['só roupas', [...pieces]],
    ['tudo, do mais barato ao mais caro', [...levels, ...pieces]],
  ]) {
    const { total, bought, half, last } = shop(goods, incomes);
    console.log(
      `${label}: ${goods.length} compras, ${total} pequis; metade do valor na partida ${half}, tudo na ${last}\n   ${bought.map(({ name, price, run: at }) => `${at}ª ${name} (${price})`).join(', ')}`,
    );
  }
}
for (const id of isShopping ? [] : which.split(',')) {
  const index = run(`STAGES.findIndex((level) => level.id === '${id}')`);
  if (index < 0) throw new Error(`Fase "${id}" não existe`);
  const gift = run('HAUL.gift'),
    onMap = run(`HAUL.onMap(${index})`);
  const routes = readdirSync(`${root}tests/rotas`)
    .filter((name) => name.startsWith(`${id}-`) && !/dificil/.test(name))
    .map((name) => {
      const { mode: own, route } = JSON.parse(readFileSync(`${root}tests/rotas/${name}`, 'utf8'));
      return {
        name: name.slice(id.length + 1, -5),
        pequis: run(`HAUL.ofRoute(${index}, ${own}, ${JSON.stringify(route)})`) + gift,
      };
    });
  const people = Array.from({ length: games }, (_, i) =>
    run(`(() => { let pequis = 0, seen = null;
    const { won, clock, x } = withTreats(() => GENTE.play(${index}, { seed: ${i + 1}, mode: ${mode}, skills: ${skills}, slip: ${option('erro', 0.06)}, blunder: ${option('trapalhada', 0.06)}, watch: ({ world }) => { seen = world; } }));
    return { won, clock, x, pequis: seen.pequis + (won ? HAUL.gift : 0) }; })()`),
  ).map((one) => ({ ...one }));
  const wins = people.filter(({ won }) => won),
    losses = people.filter(({ won }) => !won);
  console.log(
    `${id.padEnd(9)} no mapa ${String(onMap).padStart(3)}   robô: ${routes.map(({ name, pequis }) => `${name} ${pequis}`).join(', ')}`,
  );
  if (games)
    console.log(
      `${' '.repeat(9)} gente: completou ${wins.length} de ${games}, com ${round(mean(wins.map(({ pequis }) => pequis)))} pequis em ${round(mean(wins.map(({ clock }) => clock)))} s${losses.length ? `; perdeu com ${round(mean(losses.map(({ pequis }) => pequis)))}` : ''}`,
    );
  writeFileSync(`${store}/${id}-${mode}.json`, JSON.stringify({ id, mode, onMap, gift, routes, people }));
}
