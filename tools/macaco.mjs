// Um macaco no teclado: aperta, segura e clica ao acaso em todas as telas, com todos os quadros desenhados, e para no primeiro erro,
// contando os últimos comandos. Também sai da aba, muda o tamanho da janela, chega ao abrigo e se deixa alcançar pelo fogo.
//   node tools/macaco.mjs                    uma partida em desktop, semente 1, por 40 segundos de computador
//   node tools/macaco.mjs sepe 1-6 50        outra tela, as sementes de 1 a 6, no máximo 50 segundos no total
import { inFire, launch, nearShelter } from './pagina.mjs';
import { SCREENS, seeded } from './cam.mjs';
const [screen = 'desktop', seeds = '1', limit = '40'] = process.argv.slice(2),
  [first, last = first] = seeds.split('-').map(Number),
  until = performance.now() + Number(limit) * 1000;
const KEYS = [
  ['ArrowLeft'],
  ['ArrowRight'],
  ['ArrowUp'],
  ['ArrowDown'],
  ['Space', ' '],
  ['Enter'],
  ['Escape'],
  ['KeyR', 'r'],
  ['KeyM', 'm'],
  ['KeyP', 'p'],
  ['KeyA', 'a'],
  ['KeyD', 'd'],
  ['KeyS', 's'],
  ['KeyW', 'w'],
  ['KeyX', 'x'],
];
const SESSION = 90; // segundos de jogo em cada partida

// Uma partida inteira: devolve por onde passou ou o erro, com o caminho até ele
const play = (seed) => {
  const random = seeded(seed * 7919),
    any = (list) => list[Math.floor(random() * list.length)],
    told = [],
    places = new Map(),
    held = new Map();
  const progress = any([0, 1, 3, 9, 10]),
    c = launch(screen, { progress }),
    isRunning = () => c.state().startsWith('PLAYING') && !c.state().endsWith('pausa');
  if (progress === 10)
    c.run('game = { ...game, profile: { ...game.profile, pequis: 4000, doors: SECRETS.map(({ id }) => id) } }');
  const lift = (code) => {
    held.get(code)?.();
    held.delete(code);
  };
  const sizes = Object.values(SCREENS).map(([width, height]) => [width, height]);
  const acts = [
    [
      40,
      () => {
        const [code, letter] = any(KEYS);
        if (held.has(code)) return `solta ${code}`.concat(lift(code) ?? '');
        c.key(code, letter)();
        return code;
      },
    ],
    [
      12,
      () => {
        const [code, letter] = any(KEYS);
        if (held.has(code)) {
          lift(code);
          return `solta ${code}`;
        }
        held.set(code, c.key(code, letter));
        return `segura ${code}`;
      },
    ],
    [
      22,
      () => {
        const usable = c.buttons().filter(({ disabled }) => !disabled);
        if (!usable.length) return 'nada a clicar';
        const { id } = any(usable).dataset;
        c[any(['click', 'click', 'touch'])](id);
        return `clica ${id}`;
      },
    ],
    [
      4,
      () => {
        c.tab();
        return 'Tab';
      },
    ],
    [
      3,
      () => {
        c.windowed.fire('blur');
        held.clear();
        return 'sai da janela';
      },
    ],
    [
      2,
      () => {
        [c.window.innerWidth, c.window.innerHeight] = any(sizes);
        c.windowed.fire('resize');
        return `janela de ${c.window.innerWidth} x ${c.window.innerHeight}`;
      },
    ],
    [
      5,
      () => {
        if (!isRunning() || !c.run('Boolean(game.world.fire)')) return 'espera';
        const isSafe = random() < 0.6;
        (isSafe ? nearShelter : inFire)(c);
        return isSafe ? 'perto do abrigo' : 'dentro do fogo';
      },
    ],
    [
      3,
      () => {
        const index = Math.floor(random() * c.run('LEVELS.length + SECRETS.length + 1'));
        if (!c.run(`canEnter(game.profile, ${index})`)) return 'fase trancada';
        c.run(`beginRun(${index})`);
        return `começa ${index}`;
      },
    ],
  ];
  const total = acts.reduce((sum, [weight]) => sum + weight, 0);
  const act = () => {
    let at = random() * total;
    return acts.find(([weight]) => (at -= weight) < 0)[1]();
  };
  for (let time = 0; time < SESSION && performance.now() < until;) {
    const wait = random() < 0.7 ? random() * 0.25 : random() * 1.6;
    let what = 'comando';
    try {
      what = act();
      told.push(`${what} [${c.state()}]`);
      c.pass(wait);
    } catch (error) {
      return { seed, progress, error, told: [...told.slice(-14), what] };
    }
    time += wait;
    places.set(c.state(), (places.get(c.state()) ?? 0) + 1);
    const { x, y } = c.run('game.world.hero');
    if (!Number.isFinite(x + y))
      return { seed, progress, error: new Error('o tatu sumiu: posição inválida'), told: told.slice(-14) };
  }
  return { seed, progress, places };
};

let failures = 0;
for (let seed = first; seed <= last && performance.now() < until; seed++) {
  const { error, told, places, progress } = play(seed);
  if (!error) {
    console.log(
      `certo  semente ${seed}, progresso ${progress}: ${[...places]
        .sort(([, a], [, b]) => b - a)
        .map(([name, count]) => `${name} ${count}`)
        .join(', ')}`,
    );
    continue;
  }
  failures++;
  console.log(
    `ERRO   semente ${seed}, progresso ${progress}: ${error.message}\n${(error.stack ?? '').split('\n').slice(1, 7).join('\n')}\n   ${told.join('\n   ')}`,
  );
}
process.exitCode = failures ? 1 : 0;
