// Quanto o fogo aperta: refaz as rotas gravadas do robô e gente indo direto ou atrás de cada ovo, e diz a que distância o fogo chegou em cada modo.
// O caminho é jogado uma vez só, sem fogo; o fogo corre depois, em cima dele. Por isso dá para experimentar outros números na hora.
// Gente de verdade para, olha e volta: "ritmo" estica o tempo do robô (1.3 é quem já conhece a fase; 1.6, quem a vê pela primeira vez).
// "--ajusta 1.75,780" procura os números: o fogo mais depressa que ainda deixa passar, na VENTANIA, quem vai direto nesse ritmo, com no mínimo essa folga
// máxima, e que deixa pegar cada ovo a 1.35 na VENTANIA e a 1.1 no REDEMOINHO.
//   node tools/folga.mjs <fase> [--ajusta ritmo,folga] [--fogo '{"speed":150,"maxLead":900,"from":-700}'] [--partidas 0] [--ritmo 1,1.3,1.6] [--guarda pasta]
import { existsSync, mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { boot, SCREENS } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  [which = 'campo', ...rest] = process.argv.slice(2),
  word = (name, value) => {
    const at = rest.indexOf(`--${name}`);
    return at < 0 ? value : rest[at + 1];
  };
const games = Number(word('partidas', 0)),
  paces = word('ritmo', '1,1.3,1.6').split(',').map(Number),
  tune = word('ajusta', '').split(',').map(Number),
  store = word('guarda', `${root}out/folga`);
const { run, context } = boot(SCREENS.desktop);
context.__now = () => process.cpuUsage().user / 1000;
for (const name of ['robo-dentro.js', 'gente-dentro.js']) run(readFileSync(`${root}tools/${name}`, 'utf8'));
const index = run(`STAGES.findIndex(({ id }) => id === '${which}')`);
if (index < 0) throw new Error(`Fase "${which}" não existe`);
mkdirSync(store, { recursive: true });
const MODE_NAMES = ['BRISA', 'VENTANIA', 'REDEMOINHO'];
// A menor distância do fogo ao longo de um caminho (x do tatu a cada passo), com os números da ficha ou os de "--fogo"
// Fogo que espera um aviso da fase ("waits") nasce quando o tatu do caminho gravado chega onde ele estava na hora do aviso
run(`globalThis.CHASE = (xs, mode, change) => {
  const waits = levelAt(${index}).fire.waits, wake = waits ? xs.findIndex((x) => x >= (WAKES.at ?? Infinity)) : 0;
  const level = levelAt(${index}), sheet = { ...level, fire: { ...level.fire, ...change } }; let fire = { x: sheet.fire.from }, lead = Infinity, at = 0, seen = 0;
  for (const [i, x] of xs.entries()) { fire = stepFire({ level: sheet, mode: MODES[mode], hero: { x }, fire, started: true, signals: waits && i >= wake && wake >= 0 ? { [waits]: 0 } : {} }, ROBO.STEP); if (x - fire.x < lead) { lead = x - fire.x; at = x; } if (x - fire.x < CONFIG.fire.dangerFar) seen++; if (x - fire.x <= CONFIG.fire.deathLead) return { lead: 0, at: Math.round(x), seen: seen / 120 }; }
  return { lead: Math.round(lead), at: Math.round(at), seen: seen / 120 };
}`);
run('globalThis.WAKES = {}');
const fingerprint = run(
  `(() => { const { ground, relief, items, eggs, start, exit } = levelAt(${index}); let hash = 5381; const text = JSON.stringify([ground, relief, items, eggs, start, exit]); for (let i = 0; i < text.length; i++) hash = ((hash * 33) ^ text.charCodeAt(i)) >>> 0; return hash; })()`,
);
const routes = readdirSync(`${root}tests/rotas`)
  .filter((name) => name.startsWith(`${which}-`) && !/dificil/.test(name))
  .map((name) => ({
    name: name.slice(which.length + 1, -5),
    ...JSON.parse(readFileSync(`${root}tests/rotas/${name}`, 'utf8')),
  }));
const kept = `${store}/${which}.json`,
  memory = existsSync(kept) ? JSON.parse(readFileSync(kept, 'utf8')) : {},
  trips = memory.fingerprint === fingerprint ? memory.trips : {};
for (const { name, route } of routes) {
  trips[`robo ${name}`] ??= [
    run(
      `(() => { const xs = []; ROBO.path; let world = ROBO.startOf(${index}, { fire: false }); let rolls = false; for (const input of ROBO.inputs(${JSON.stringify(route)})) { world = stepWorld(world, input, ROBO.VIEW, ROBO.STEP).world; xs.push(Math.round(world.hero.x)); if (WAKES.at === undefined && world.signals[levelAt(${index}).fire.waits] !== undefined) WAKES.at = Math.round(world.hero.x); } return xs; })()`,
    ),
  ].map((xs) => ({ xs: [...xs], won: true }));
  if (!games || name !== 'saida') continue;
  const list = (trips[`gente ${name}`] ??= []);
  while (list.length < games)
    list.push(
      JSON.parse(
        run(
          `(() => { const xs = [], points = null; const { won, trips, x, y, eggs } = GENTE.play(${index}, { seed: ${list.length + 1}, fire: false, points, limit: 150, watch: ({ world }) => { xs.push(Math.round(world.hero.x)); globalThis.__eggs = world.eggs.length; } }); return JSON.stringify({ xs, won, trips: trips.length, x, y, eggs: globalThis.__eggs }); })()`,
        ),
      ),
    );
}
if (memory.fingerprint === fingerprint && memory.wake) run(`WAKES.at ??= ${memory.wake}`);
writeFileSync(kept, JSON.stringify({ fingerprint, trips, wake: run('WAKES.at') }));
const stretch = (xs, pace) =>
  Array.from({ length: Math.round(xs.length * pace) }, (_, i) => xs[Math.min(xs.length - 1, Math.floor(i / pace))]);
const leadOf = (xs, mode, pace) => {
  context.__xs = stretch(xs, pace);
  return JSON.parse(run(`JSON.stringify(CHASE(__xs, ${mode}, ${JSON.stringify(change)}))`));
};
const show = ({ lead, at, seen }) =>
  `${lead ? String(lead).padStart(4) : 'PEGA'}@${String(at).padEnd(5)}${seen > 0.5 ? `${seen.toFixed(0).padStart(2)}s` : '   '}`;
let change = JSON.parse(word('fogo', '{}'));
if (tune[1]) {
  const [limit, least] = tune,
    sheet = JSON.parse(run(`JSON.stringify(levelAt(${index}).fire)`)),
    { speed } = { ...sheet, ...change },
    scaled = (by) =>
      Array.isArray(speed) ? speed.map(([x, value]) => [x, Math.round(value * by)]) : Math.round(speed * by);
  // Desvios: buscar um ovo, ou um caminho que ninguém acerta de primeira. O resto é estrada, e tem de dar no ritmo pedido
  const robots = Object.entries(trips)
    .filter(([name]) => name.startsWith('robo'))
    .map(([name, [{ xs }]]) => ({
      name: name.slice(5),
      xs,
      isDetour: /ovo|urubu|ninho|fundo|toca|segredo/.test(name),
    }));
  const failsOf = (by, maxLead) => {
    const before = change;
    change = { ...before, speed: scaled(by), maxLead };
    const fails = robots.flatMap(({ name, xs, isDetour }) =>
      (isDetour
        ? [
            [1, 1.35, 130],
            [2, 1.1, 40],
          ]
        : [
            [1, limit, 100],
            [2, 1.3, 60],
          ]
      )
        .filter(([mode, pace, need]) => leadOf(xs, mode, pace).lead < need)
        .map(([mode, pace]) => `${name} no ${MODE_NAMES[mode]} a ${pace}`),
    );
    change = before;
    return fails;
  };
  let best = null;
  for (let maxLead = least; maxLead <= 1400 && !(best?.by >= 1); maxLead += 60)
    for (let by = 1.6; by >= Math.max(0.7, (best?.by ?? 0) + 0.04); by -= 0.02) {
      const fails = failsOf(by, maxLead);
      if (!fails.length) {
        best = { by, maxLead, next: failsOf(by + 0.02, maxLead) };
        break;
      }
    }
  if (best) console.log(`quem segura: ${best.next.join(', ')}`);
  // folga maior só vale a pena se o fogo puder ir bem mais depressa com ela
  if (best) {
    change = { ...change, speed: scaled(best.by), maxLead: best.maxLead };
    console.log(`ajuste: velocidade x ${best.by.toFixed(2)}, folga máxima ${best.maxLead}`);
  } else console.log('não achei ajuste que passe');
}
console.log(
  `${which}: fogo ${run(`JSON.stringify({ ...levelAt(${index}).fire, ...${JSON.stringify(change)} })`)}   (folga em px @ onde, e segundos com a tela avermelhada)`,
);
console.log(
  `${' '.repeat(20)}${['BRISA', 'VENTANIA', 'REDEMOINHO'].map((name) => name.padEnd(paces.length * 15)).join('| ')}\n${' '.repeat(20)}${[0, 1, 2].map(() => paces.map((pace) => `ritmo ${pace}`.padEnd(15)).join('')).join('| ')}`,
);
for (const [name, list] of Object.entries(trips))
  for (const { xs, won } of name.startsWith('gente') && !games ? [] : list)
    if (won)
      console.log(
        `  ${name.padEnd(13)}${(xs.length / 120).toFixed(0).padStart(3)} s ${[0, 1, 2].map((mode) => paces.map((pace) => show(leadOf(xs, mode, pace)).padEnd(15)).join('')).join('| ')}`,
      );
