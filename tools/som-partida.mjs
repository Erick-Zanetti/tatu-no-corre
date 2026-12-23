// O som de uma partida inteira: o robô joga a fase com o jogo de verdade, e a onda sai em memória. Nada toca.
//   node tools/som-partida.mjs <fase> <saida|ovo1|ovo2|ovo3> [--fogo 300] [--mudo] [--lista] [--wav arquivo.wav]
// Precisa da rota salva pelo robô (tools/robo.mjs). Com "--fogo", o fogo vem sempre a essa distância do tatu; com "--lista", conta
// a hora e o lugar de cada som ("+" na frente: foi o ouvido que percebeu). Desenha em out/som/partida-<fase>-<alvo>.png
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { open, routeFile, seeded, stageCode } from './cam.mjs';
import { fakeAudio } from './audio-falso.mjs';
import { cut, decibels, measure, wavOf } from './som-medidas.mjs';
import { drawSounds } from './som-desenho.mjs';

const args = process.argv.slice(2),
  [id = 'campo', target = 'saida'] = args,
  root = new URL('../', import.meta.url).pathname;
const option = (name) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? null : args[at + 1];
};
const { mode, seed, route } = JSON.parse(readFileSync(routeFile(id, target), 'utf8'));
const { run } = open('desktop', { level: id, seed, paint: false }),
  fake = fakeAudio(),
  asked = [];
run('window').AudioContext = fake.AudioContext;
Object.assign(run('globalThis'), {
  __asked: asked,
  __dice: seeded(5),
  __now: () => 0,
  __at: 0,
  __lead: Number(option('fogo') ?? 0),
});
run(readFileSync(`${root}tools/robo-dentro.js`, 'utf8'));
run(`{
  // o áudio sorteia com outros dados: os do jogo precisam cair como caíram para o robô
  globalThis.__apart = (action) => {
    const { random } = Math;
    Math.random = __dice;
    const result = action();
    Math.random = random;
    return result;
  };
  globalThis.__note = (request, sign = '') => __asked.push([game.time, sign + (request?.name ?? request), Math.round(game.world.hero.x)]);
  globalThis.__list = ROBO.inputs(${JSON.stringify(route)});
  const { play } = sound;
  sound.play = (request) => { __note(request); __apart(() => play(request)); };
  __apart(() => sound.unlock());
  game = startRun({ ...game, profile: { ...game.profile, mode: MODES[${mode}].id } }, view, ${stageCode(id)});
  react({ type: 'start', name: '' });
}`);
if (args.includes('--mudo')) run('sound.setMuted(true)');

const audio = fake.contexts[0],
  total = run('__list.length') / 120 + 4;
let most = 0;
for (let time = 0; time < total; time += 1 / 60) {
  run(`{
    for (let i = 0; i < 2; i++) {
      const { world, state } = game, isChased = __lead && state === STATE.PLAYING && world.started;
      if (isChased) game = { ...game, world: { ...world, fire: { x: world.hero.x - __lead } } };
      const { game: next, events } = stepGame(game, __list[__at++] ?? { move: 0 }, view, 1 / 120);
      game = next;
      __apart(() => events.forEach(react));
    }
    __apart(() => sound.follow(() => {
      const scene = hearGame(game);
      scene.news.forEach((request) => __note(request, '+'));
      return scene;
    }));
  }`);
  audio.pass(1 / 60);
  most = Math.max(most, audio.playing());
}

const sound = audio.render(total),
  all = measure(sound),
  PART = 12;
const counts = asked.reduce((sum, [, name]) => sum.set(name, (sum.get(name) ?? 0) + 1), new Map());
const heard = [...counts].map(([name, count]) => `${name} ${count}`).join(', ');
console.log(`${total.toFixed(1)} s, estado final ${run('game.state')}. Tocou: ${heard}`);
console.log(
  [
    `pico ${all.peak.toFixed(3)} (${decibels(all.peak).toFixed(1)} dBFS)`,
    `força ${all.most.toFixed(1)}, média ${all.mean.toFixed(1)}, típica ${all.typical.toFixed(1)} LUFS`,
    `até ${most} vozes; ligados no fim: ${audio.linked()}`,
  ].join('; '),
);
if (args.includes('--lista')) asked.forEach(([time, name, x]) => console.log(time.toFixed(2).padStart(6), name, x));

mkdirSync(`${root}out/som`, { recursive: true });
const parts = Array.from({ length: Math.ceil(total / PART) }, (_, i) => {
  const from = i * PART,
    to = Math.min(total, from + PART);
  return { title: `${id} ${target} ${from}-${to.toFixed(0)} s`, sound: cut(sound, from, to) };
});
drawSounds(`${root}out/som/partida-${id}-${target}.png`, parts, {
  columns: 1,
  width: 1400,
  height: 250,
  full: 0.3,
  floor: -105,
  top: -35,
});
if (option('wav')) writeFileSync(option('wav'), wavOf(sound));
