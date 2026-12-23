// Bancada do áudio: carrega só as partes de som do jogo, com um Web Audio de mentira, e as deixa à mão.
//   const { kit, sound, audio, run } = openBench();
//   kit ......... o que há nos arquivos 05: SOUNDS, LOOP_SOUNDS, SOUNDSCAPES, readScore...
//   sound ....... o que createAudio devolveu
//   audio() ..... o contexto de mentira, ou undefined se o jogo ainda não criou nenhum
//   run(segundos, cena) .. passa o tempo a 60 quadros por segundo; "cena" é o que hearGame devolveria, ou uma função do tempo
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { fakeAudio } from './audio-falso.mjs';
import { seeded } from './core.mjs';

const root = new URL('../', import.meta.url).pathname,
  FILES = [
    '01-config.js',
    ...JSON.parse(readFileSync(`${root}src/order.json`, 'utf8')).filter((name) => name.startsWith('05')),
  ];
const NAMES = [
  'CONFIG',
  'SOUNDS',
  'SOUND_MANNERS',
  'LOOP_SOUNDS',
  'TIMBRES',
  'INSTRUMENTS',
  'DRUM_KIT',
  'WILD_CALLS',
  'CAVE_SOUNDS',
  'SOUNDSCAPES',
  'readScore',
  'keyNumber',
  'stepsAbove',
  'formOfSkin',
  'heardFrom',
  'hearGame',
  'createAudio',
];
const source = FILES.map((file) => readFileSync(`${root}src/${file}`, 'utf8')).join('\n');
const code = new vm.Script(`${source}\nglobalThis.kit = { ${NAMES.join(', ')} };`);

export const openBench = (options = {}) => {
  const { muted = false, seed = 3, instant = true, hasAudio = true, awake = true, document, frame = 1 / 60 } = options;
  const fake = fakeAudio({ instant }),
    warnings = [],
    warn = (...words) => warnings.push(words.join(' '));
  const math = Object.create(Math, Object.getOwnPropertyDescriptors(Math)); // com a mesma "seed", os sorteios caem iguais
  Object.defineProperty(math, 'random', { value: seeded(seed) });
  const window = hasAudio ? { AudioContext: fake.AudioContext } : {};
  const context = vm.createContext({ window, document, Math: math, console: { ...console, warn } });
  code.runInContext(context);

  const { kit } = context,
    sound = kit.createAudio(muted),
    audio = () => fake.contexts[0];
  if (awake) {
    sound.unlock();
    audio()?.pass(0.01);
  }
  const base = {
    place: kit.SOUNDSCAPES.cerrado,
    mood: 'play',
    danger: 0,
    hour: 0,
    along: 0,
    gloom: 0,
    isUnder: false,
    floor: 'terra',
    grip: 'parede',
    hero: { x: 0, y: 0 },
    near: [],
    news: [],
  };
  const run = (seconds, scene = {}, each) => {
    for (let time = 0, i = 0; time < seconds - 1e-9; time += frame, i++) {
      sound.follow(() => ({ ...base, ...(typeof scene === 'function' ? scene(time, i) : scene) }));
      each?.(time, i);
      audio()?.pass(frame);
    }
  };
  return { kit, sound, audio, contexts: fake.contexts, run, warnings, base };
};
