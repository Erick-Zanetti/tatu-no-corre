// A curva de dificuldade: joga cada fase como gente joga e diz, nos três modos, quantas partidas chegam ao abrigo, com que folga e por quanto
// tempo o fogo esteve à vista. O caminho é jogado uma vez só, na BRISA, e fica guardado; o fogo de cada modo corre depois, em cima dele, e por isso
// dá para experimentar outros números na hora ("--fogo"). Vale enquanto o fogo não chega perto: quem o tem nas costas pula antes ou depois, e uma
// partida perdida aqui pode ser ganha no gente.mjs, que é mais fiel e três vezes mais lento.
//   node tools/curva.mjs <fase[,fase…]> [--partidas 12] [--nome padrao] [--erro 0.06] [--trapalhada 0.06] [--habilidades '{"pace":2}'] [--guarda out/curva]
//   node tools/curva.mjs mata --fogo '{"maxLead":[[7000,960],[8050,430]]}'       o mesmo caminho, com outro fogo
//   node tools/curva.mjs --tabela [--nome padrao,desastrado]                       tudo o que já foi medido, numa tabela
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  args = process.argv.slice(2);
const word = (name, usual) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? usual : args[at + 1];
  },
  option = (name, usual) => Number(word(name, usual));
const store = word('guarda', `${root}out/curva`),
  games = option('partidas', 12),
  change = JSON.parse(word('fogo', '{}'));
mkdirSync(store, { recursive: true });
const mean = (list) => (list.length ? list.reduce((sum, n) => sum + n, 0) / list.length : NaN),
  whole = (n) => (Number.isFinite(n) ? String(Math.round(n)) : '-');
const MODE_NAMES = ['BRISA', 'VENTANIA', 'REDEMOINHO'];

const { run, context } = boot(SCREENS.desktop);
context.__now = () => process.cpuUsage().user / 1000;
for (const file of ['robo-dentro.js', 'gente-dentro.js']) run(readFileSync(`${root}tools/${file}`, 'utf8'));
// "path" é o x do tatu a cada passo; "wake", o passo do aviso que o fogo espera, nas fases em que ele nasce no meio
run(`globalThis.CURVA = (() => {
  const { deathLead } = CONFIG.fire, SIGHT = 356; // até esta distância o fogo aparece na tela do computador
  const markOf = (index) => { const { ground, relief, items, eggs, start, exit } = levelAt(index); return [...JSON.stringify([ground, relief, items, eggs, start, exit])].reduce((hash, sign) => ((hash * 33) ^ sign.charCodeAt(0)) >>> 0, 5381); };
  const walk = (index, how) => {
    const { waits } = levelAt(index).fire, path = []; let wake = null;
    const watch = ({ world }) => { if (wake === null && waits && world.signals[waits] !== undefined) wake = path.length; path.push(Math.round(world.hero.x)); };
    const { won, clock, trips } = GENTE.play(index, { ...how, mode: 0, watch });
    return JSON.stringify({ won, clock, trips, path, wake });
  };
  const chase = (index, { won, clock, path, wake }, change) => {
    const usual = levelAt(index), level = { ...usual, fire: { ...usual.fire, ...change } }, { waits, from } = level.fire;
    return JSON.stringify(MODES.map((mode) => {
      let x = from, lead = Infinity, seen = 0;
      for (const [i, at] of path.entries()) {
        x = stepFire({ level, mode, hero: { x: at }, fire: { x }, started: true, signals: wake !== null && i >= wake ? { [waits]: 0 } : {} }, ROBO.STEP).x;
        lead = Math.min(lead, at - x);
        if (at - x < SIGHT) seen += ROBO.STEP;
        if (at - x <= deathLead) return { won: false, clock: i * ROBO.STEP, lead: 0, seen, x: at };
      }
      return { won, clock, lead, seen, x: path.at(-1) };
    }));
  };
  return { markOf, walk, chase };
})()`);
const indexOf = (id) => {
  const index = run(`STAGES.findIndex((level) => level.id === '${id}')`);
  if (index < 0) throw new Error(`Fase "${id}" não existe`);
  return index;
};

// De uma fase, um resumo por modo
const summaryOf = ({ id, runs }, other = {}) => {
  const all = runs.map((one) => {
    context.__walk = one;
    return JSON.parse(run(`CURVA.chase(${indexOf(id)}, __walk, ${JSON.stringify(other)})`));
  });
  return MODE_NAMES.map((_, mode) => {
    const list = all.map((modes) => modes[mode]),
      wins = list.filter(({ won }) => won),
      over = (key, from) => mean(from.map((one) => one[key]));
    return {
      won: wins.length,
      of: list.length,
      time: over('clock', wins),
      lead: over('lead', wins),
      seen: over('seen', list),
      lostAt: list.filter(({ won }) => !won).map(({ x }) => x),
    };
  });
};
const tripsOf = ({ runs }) => mean(runs.map(({ trips }) => trips.length)).toFixed(1);

const showTable = () => {
  const kept = readdirSync(store)
    .filter((file) => /^caminho-.*\.json$/.test(file))
    .map((file) => JSON.parse(readFileSync(`${store}/${file}`, 'utf8')));
  const profiles = word('nome', [...new Set(kept.map(({ name }) => name))].join(',')).split(','),
    ids = JSON.parse(run('JSON.stringify(STAGES.map(({ id }) => id))')).filter((id) =>
      kept.some((one) => one.id === id),
    );
  console.log(
    `${'fase'.padEnd(10)}${profiles.map((name) => `${`${name}: chegaram, folga e segundos com o fogo à vista`.padEnd(66)}`).join('')}\n${' '.repeat(10)}${profiles.map(() => `${MODE_NAMES.map((name) => name.padEnd(17)).join('')}tempo tropeços `).join('')}`,
  );
  for (const id of ids) {
    const cells = profiles.map((name) => {
      const one = kept.find((entry) => entry.id === id && entry.name === name);
      if (!one) return '-'.padEnd(66);
      const modes = summaryOf(one);
      return `${modes.map(({ won, of, lead, seen }) => `${`${won}/${of}`.padEnd(6)}${whole(lead).padStart(3)}px ${seen.toFixed(0).padStart(2)}s`.padEnd(17)).join('')}${`${whole(modes[0].time)} s`.padEnd(6)}${tripsOf(one).padEnd(9)}`;
    });
    console.log(`${id.padEnd(10)}${cells.join('')}`);
  }
};

const measure = (id) => {
  const index = indexOf(id),
    name = word('nome', 'padrao'),
    file = `${store}/caminho-${id}-${name}.json`,
    mark = run(`CURVA.markOf(${index})`),
    how = {
      slip: option('erro', 0.06),
      blunder: option('trapalhada', 0.06),
      skills: JSON.parse(word('habilidades', '{}')),
    };
  const kept = existsSync(file) ? JSON.parse(readFileSync(file, 'utf8')) : null,
    runs = kept?.mark === mark ? kept.runs : []; // mexeu no traçado, joga de novo
  for (let seed = runs.length + 1; seed <= games; seed++)
    runs.push(JSON.parse(run(`CURVA.walk(${index}, ${JSON.stringify({ ...how, seed })})`)));
  const result = { id, name, how, mark, runs: runs.slice(0, games) };
  writeFileSync(file, JSON.stringify({ ...result, runs }));
  console.log(`${id}, ${name}: ${tripsOf(result)} tropeços por partida`);
  summaryOf(result, change).forEach(({ won, of, time, lead, seen, lostAt }, mode) =>
    console.log(
      `   ${MODE_NAMES[mode].padEnd(11)}${won} de ${of}   ${whole(time)} s   folga ${whole(lead)} px   fogo à vista ${seen.toFixed(1)} s${lostAt.length ? `   perdeu em x=${lostAt.join(', ')}` : ''}`,
    ),
  );
};

if (args.includes('--tabela')) showTable();
else (args[0] ?? 'campo').split(',').forEach(measure);
