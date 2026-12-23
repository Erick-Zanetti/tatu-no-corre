// Fotografa o jogo em Node puro, sem navegador nem som: o mesmo código desenha a tela, e a imagem sai da memória para um PNG.
//   import { open, sheet } from './cam.mjs'
//   const c = open('desktop', { level: 0 });      abre a fase (índice em LEVELS) já na largada
//   c.pass(1.5, { move: 1, roll: true });           passa o tempo com estes comandos
//   c.put(2400, 60);                                põe o tatu nesse x, no chão que houver abaixo dessa altura
//   sheet('out/fotos.png', [c.shot(), ...])         junta fotos numa folha
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import vm from 'node:vm';
import { createImage, encodePng } from './png.mjs';
const root = new URL('../', import.meta.url).pathname;
// O arquivo de uma rota gravada: a que o robô acabou de achar (out/rotas) ou, se não há, a que os testes guardam (tests/rotas)
export const routeFile = (id, target) => {
  const file = ['out/rotas', 'tests/rotas'].map((folder) => `${root}${folder}/${id}-${target}.json`).find(existsSync);
  if (!file)
    throw new Error(`Não há rota gravada para ${id}-${target}. Rode antes: node tools/robo.mjs ${id} ${target}`);
  return file;
};
export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
export const SCREENS = {
  desktop: [1920, 970, 1],
  notebook: [1366, 657, 1],
  meia: [960, 970, 1],
  painel: [720, 800, 1],
  janela: [500, 420, 1],
  retrato: [390, 780, 3, true],
  paisagem: [844, 390, 3, true],
  sepe: [320, 500, 2, true],
  sedeitado: [568, 270, 2, true],
  android: [360, 660, 3, true],
};
const element = () => ({
  style: { setProperty() {} },
  dataset: {},
  attributes: {},
  width: 0,
  height: 0,
  textContent: '',
  children: [],
  classList: { add() {}, remove() {}, toggle() {} },
  setAttribute(k, v) {
    this.attributes[k] = String(v);
  },
  getAttribute(k) {
    return this.attributes[k] ?? null;
  },
  removeAttribute() {},
  addEventListener() {},
  removeEventListener() {},
  appendChild() {},
  focus() {},
  blur() {},
  remove() {},
  matches: () => false,
  closest: () => null,
  querySelector: () => null,
  toDataURL: () => 'data:,',
  getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
  getContext: () => ({
    createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
    putImageData() {},
    drawImage() {},
    fillRect() {},
    clearRect() {},
  }),
});
// As datas de dentro do jogo: sempre o mesmo dia, para nada depender de quando os testes rodam. Cada olhada adianta 1 ms
const FIRST_DAY = new Date(2026, 0, 5, 12).getTime();
export const clockFrom = (since) => {
  let looks = 0;
  return class extends Date {
    constructor(...parts) {
      if (parts.length) super(...parts);
      else super(FIRST_DAY + since());
    }
    static now() {
      return FIRST_DAY + Math.round(since()) + looks++;
    }
  };
};
export const boot = (
  [width, height, dpr = 1, touch = false],
  { seed = 7, storage = new Map(), names = [], source = null, languages = null } = {},
) => {
  const order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8')),
    html = source ?? order.map((name) => readFileSync(`${root}src/${name}`, 'utf8')).join('');
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n'),
    elements = new Map(),
    get = (id) => elements.get(id) ?? elements.set(id, element()).get(id);
  const math = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
  Object.defineProperty(math, 'random', { value: seeded(seed), configurable: true, writable: true });
  const window = {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: dpr,
    matchMedia: (q) => ({ matches: touch && /coarse/.test(q) }),
    addEventListener() {},
    getComputedStyle: () => ({ paddingTop: '0', paddingRight: '0', paddingBottom: '0', paddingLeft: '0' }),
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
  };
  const document = {
    documentElement: element(),
    getElementById: get,
    createElement: () => element(),
    body: element(),
    head: element(),
    addEventListener() {},
    activeElement: null,
    hidden: false,
  };
  const context = vm.createContext({
    window,
    document,
    Math: math,
    console,
    requestAnimationFrame: () => 0,
    setTimeout: () => 0,
    clearTimeout() {},
    performance: { now: process.env.RELOGIO ? () => performance.now() : () => 0 },
    structuredClone,
    Date: clockFrom(() => 0),
    ...(languages && { navigator: { languages } }),
  });
  vm.runInContext(script, context, { filename: 'jogo.js' });
  return { context, storage, run: (code) => vm.runInContext(code, context) };
};
// A fase, pelo número ou pelo id
export const stageCode = (level) =>
  typeof level === 'string' ? `STAGES.findIndex(({ id }) => id === '${level}')` : level;
export const open = (screen = 'desktop', { level = 0, menu = null, paint = true, ...options } = {}) => {
  const size = SCREENS[screen] ?? screen,
    { run, context, storage } = boot(size, options);
  run(`globalThis.__clock = 0; ${size[3] ? 'applyView({ touch: true });' : ''}`);
  if (menu) run(`game = { ...game, screen: '${menu}' };`);
  else
    run(
      `game = startRun(game, view, ${stageCode(level)}); game = { ...game, effects: createEffects(), opens: false }; syncScenery();`,
    );
  if (paint) run('while (paintNextPicture(game.world.level.biome));');
  const hold = ({ move = 0, jump = false, roll = false } = {}) => {
    context.__keys = { move, jumpHeld: jump, rollHeld: roll };
  };
  const api = {
    run,
    storage,
    // passa o tempo; "keys" é o que está apertado, ou uma função do tempo que diz
    pass: (seconds, keys = {}, rate = 60) => {
      let before = {};
      for (let t = 0; t < seconds - 1e-9; t += 1 / rate) {
        const now = typeof keys === 'function' ? keys(t) : keys;
        hold(now);
        run(`{ __clock += ${1 / rate}; const input = { ...__keys, jumpPressed: ${Boolean(now.jump && !before.jump)}, rollPressed: ${Boolean(now.roll && !before.roll)} };
          for (let i = 0; i < 2; i++) { const { game: next, events } = stepGame(game, i ? { ...input, jumpPressed: false, rollPressed: false } : input, view, ${0.5 / rate}); game = next; events.forEach(react); } }`);
        before = now;
      }
      return api;
    },
    put: (x, on = 'Infinity', extra = '{}') => {
      run(
        `{ const w = game.world, y = floorAt(w.ground, ${x}, ${on}); const hero = { ...createHero(), x: ${x}, y, ...${extra} }; game = { ...game, state: STATE.PLAYING, world: { ...w, hero, camera: createCamera(hero, view, w.map), furthest: Math.max(w.furthest, ${x}), fire: w.fire && { x: Math.min(w.fire.x, ${x} - 900) } } }; }`,
      );
      return api;
    },
    fire: (x) => {
      run(`game = { ...game, world: { ...game.world, started: true, fire: { x: ${x} } } };`);
      return api;
    },
    shot: () => {
      const {
        width: w,
        height: h,
        data,
      } = run(
        `drawFrame({ display, view, scenery, game, clock: __clock, screen: currentScreen({ view, game, clock: __clock, muted: false, held: {} }) }), display.image`,
      );
      return { width: w, height: h, data: Buffer.from(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)) };
    },
    hero: () =>
      run(
        '({ x: Math.round(game.world.hero.x), y: Math.round(game.world.hero.y), vx: Math.round(game.world.hero.vx), state: game.state, eggs: [...game.world.eggs], fire: Math.round(game.world.fire?.x ?? 0), clock: game.world.clock })',
      ),
  };
  return api;
};
export const sheet = (path, shots, { columns = 2, zoom = 1, gap = 4 } = {}) => {
  const w = Math.max(...shots.map((s) => s.width)) * zoom,
    h = Math.max(...shots.map((s) => s.height)) * zoom,
    rows = Math.ceil(shots.length / columns),
    png = createImage(columns * (w + gap) - gap, rows * (h + gap) - gap),
    out = new Uint32Array(png.data.buffer, png.data.byteOffset, png.data.length / 4).fill(0xffff00ff);
  shots.forEach((s, i) => {
    const x0 = (i % columns) * (w + gap),
      y0 = Math.floor(i / columns) * (h + gap),
      src = new Uint32Array(s.data.buffer.slice(s.data.byteOffset, s.data.byteOffset + s.data.length));
    for (let y = 0; y < s.height * zoom; y++)
      for (let x = 0; x < s.width * zoom; x++)
        out[(y0 + y) * png.width + x0 + x] = src[Math.floor(y / zoom) * s.width + Math.floor(x / zoom)];
  });
  writeFileSync(path, encodePng(png));
  console.log(`${path}: ${shots.length} fotos, ${png.width}x${png.height}`);
};
