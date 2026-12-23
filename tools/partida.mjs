// Uma partida de gente no jogo de verdade, com dicas, placas, avisos e pequis: conta o que se vê e o que acontece, na ordem, e fotografa.
//   node tools/partida.mjs <fase> [--semente 1] [--modo 1] [--erro 0.12] [--trapalhada 0.15] [--perfil '{"pequis":40}'] [--vira 1.2]
//        [--saida out/partida.png] [--cada 1] [--de 0] [--ate 999] [--colunas 2] [--tela desktop]
// Sem "--saida" só conta. "--vira 1.2" começa andando para a esquerda por esse tempo, como quem obedece à placa da largada.
import { readFileSync } from 'node:fs';
import { open, sheet } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  args = process.argv.slice(2),
  word = (name, usual) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? usual : args[at + 1];
  };
const id = args[0] ?? 'campo',
  option = (name, usual) => Number(word(name, usual)),
  out = word('saida', null),
  mode = option('modo', 1);
const c = open(word('tela', 'desktop'), { menu: 'title', seed: option('semente', 1), paint: Boolean(out) }),
  { run } = c;
run('globalThis.__now = () => 0');
for (const name of ['robo-dentro.js', 'gente-dentro.js']) {
  const code = readFileSync(`${root}tools/${name}`, 'utf8');
  // o jogador simulado larga no mundo que está na tela, e cada comando dele fica anotado
  run(
    name.startsWith('gente')
      ? code.replace(
          'stepWorld(world, inputOf(keys, before), VIEW, STEP)',
          'stepWorld(world, __note(inputOf(keys, before)), VIEW, STEP)',
        )
      : code,
  );
}
const index = run(`STAGES.findIndex((level) => level.id === '${id}')`);
if (index < 0) throw new Error(`Fase "${id}" não existe`);
run(`globalThis.__tape = []; globalThis.__note = (input) => { __tape.push(input); return input; };
  game = { ...game, screen: 'map', profile: { ...game.profile, mode: MODES[${mode}].id, ...${word('perfil', '{}')} }, ui: { ...game.ui, level: ${index} } }; beginRun(${index}); while (paintNextPicture(game.world.level.biome));
  ROBO.startOf = () => { let world = game.world; for (let t = 0; t < ${option('vira', 0)}; t += CONFIG.time.step) world = stepWorld(world, __note({ ...STILL, move: -1 }), view, CONFIG.time.step).world; return world; };
  globalThis.__result = GENTE.play(${index}, { seed: ${option('semente', 1)}, mode: ${mode}, slip: ${option('erro', 0.12)}, blunder: ${option('trapalhada', 0.15)} });`);

// O jogo de verdade, com os comandos anotados
const every = option('cada', 1),
  from = option('de', 0),
  to = option('ate', 999),
  shots = [],
  before = { talk: '', pequis: 0 };
const seen = () =>
  run(`(() => { const { effects: { tip, banner }, world, state, profile, before } = game; return {
  talk: banner ? 'AVISO ' + (banner.text ?? '') + ' ' + (banner.detail ?? '') : tip?.text && tip.gone === undefined ? (tip.isSign ? 'PLACA ' : 'DICA ') + (tip.keys ?? '') + ' ' + tip.text : '',
  x: Math.round(world.hero.x), y: Math.round(world.hero.y), pequis: world.pequis, eggs: world.eggs.length, lead: world.fire ? Math.round(world.hero.x - world.fire.x) : null, state, chances: world.hero.chances, bank: profile.pequis }; })()`);
const say = (t, text) => {
  const { x, y, pequis, lead } = seen();
  console.log(
    `${t.toFixed(1).padStart(6)} s  x ${String(x).padStart(5)} y ${String(y).padStart(4)}  ${String(pequis).padStart(3)} pequis  fogo a ${String(lead).padStart(4)}   ${text}`,
  );
};
const total = run('__tape.length') / 120,
  NOTED = {
    stumble: 'TROPEÇOU',
    burn: 'QUEIMOU',
    smash: 'quebrou',
    bounce: 'quicou',
    secret: 'OVO SECRETO',
    rescue: 'SEGUNDA CHANCE',
    caught: 'O FOGO ALCANÇOU',
    escaped: 'CHEGOU AO ABRIGO',
    climb: 'agarrou',
    open: 'abriu passagem',
  };
for (let i = 0, next = from; i < (total + 3) * 120; i++) {
  const t = i / 120,
    events = JSON.parse(
      run(
        `(() => { __clock += CONFIG.time.step; const { game: next, events } = stepGame(game, __tape[${i}] ?? STILL, view, CONFIG.time.step); game = next; events.forEach(react); return JSON.stringify(events.map(({ type }) => type)); })()`,
      ),
    );
  events.filter((type) => NOTED[type]).forEach((type) => say(t, NOTED[type]));
  if (i % 6 === 0) {
    const now = seen();
    if (now.talk !== before.talk) {
      if (now.talk) say(t, now.talk);
      before.talk = now.talk;
    }
    if (now.pequis && !before.pequis) say(t, 'primeiro pequi');
    before.pequis = now.pequis;
  }
  if (out && t >= next && t <= to && shots.length < 40) {
    shots.push(c.shot());
    next += every;
  }
}
console.log(
  JSON.stringify(
    run(
      '({ won: __result.won, clock: +__result.clock.toFixed(1), lead: Math.round(__result.lead), trips: __result.trips.length, state: game.state, earned: game.earned, bank: game.profile.pequis, done: game.profile.done.join(" ") })',
    ),
  ),
);
if (out) sheet(out, shots, { columns: option('colunas', 2) });
