// Quanto custa pintar o mapa e quanto custa um quadro de cada tela. Uso: node tools/tempo-mapa.mjs [desktop,retrato,...] [quadros]
// Dois tempos: o do relógio, que cresce quando há outros programas na fila do mesmo núcleo, e o de processador, que é só o deste
// (Linux: /proc). O quadro é a média de processador em muitos quadros seguidos, depois de aquecer.
import { readFileSync } from 'node:fs';
import { open, SCREENS } from './cam.mjs';
const screens = (process.argv[2] ?? Object.keys(SCREENS).join()).split(','),
  frames = Number(process.argv[3] ?? 120);
const IDS = ['campo', 'mata', 'vereda', 'serra', 'gruta', 'canion', 'dunas', 'meteoro', 'queimada', 'vulcao'];
const levels = Object.fromEntries(
  IDS.slice(0, 6).map((id, i) => [
    id,
    { done: 1, best: 900, time: 400, eggs: [true, i % 2 === 0, true], seen: [true, true, true] },
  ]),
);
const wall = () => Number(process.hrtime.bigint()) / 1e6,
  busy = () => Number(readFileSync(`/proc/self/task/${process.pid}/schedstat`, 'utf8').split(' ')[0]) / 1e6;
const took = (run) => {
  const at = wall(),
    from = busy(),
    result = run();
  return { wall: wall() - at, busy: busy() - from, result };
};
for (const screen of screens) {
  const storage = new Map([['tatu-no-corre:progresso', JSON.stringify({ levels })]]),
    c = open(screen, { menu: 'title', storage });
  const step = c.run('(() => territoryStep(planMap(view).room))'),
    dress = c.run('(() => dressedFor(territoryFor(planMap(view).room), game.profile))'),
    steps = [];
  for (let more = true; more;) {
    const one = took(step);
    more = one.result;
    if (more) steps.push(one);
  }
  steps.push(took(dress));
  const total = (what) => steps.reduce((sum, one) => sum + one[what], 0).toFixed(0),
    largest = (what) => Math.max(...steps.map((one) => one[what])).toFixed(0);
  const draw = c.run(
    '(() => { __clock += 1 / 60; drawFrame({ display, view, scenery, game, clock: __clock, screen: currentScreen({ view, game, clock: __clock, muted: false, held: {} }) }); })',
  );
  const many = (count) => {
      for (let i = 0; i < count; i++) draw();
    },
    frame = (setup) => {
      c.run(setup);
      many(90);
      return (took(() => many(frames)).busy / frames).toFixed(1);
    };
  const play = 'dispatch({ type: "open", screen: "title" }); beginRun(0);',
    ends = (state) => `${play} game = { ...game, state: STATE.${state}, stateTime: 3, before: game.profile };`;
  const costs = {
    inicio: frame('0'),
    mapa: frame('dispatch({ type: "open", screen: "map" })'),
    abertura: frame(play),
    completa: frame(ends('ESCAPED')),
    fim: frame(ends('GAME_OVER')),
    pausa: frame(`${play} setPaused(true);`),
  };
  console.log(
    `${screen.padEnd(10)} pintar: ${total('busy')} ms de processador, ${total('wall')} no relógio (maior passo ${largest('busy')} e ${largest('wall')})  quadro: ${Object.entries(
      costs,
    )
      .map(([k, v]) => `${k} ${v}`)
      .join(' · ')}`,
  );
}
