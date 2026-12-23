// Um jogador de mentira: aperta teclas, clica, toca e usa o controle nos botões de verdade da página, com o laço do jogo rodando, ouve os sons
// pedidos e fotografa o que aparece, com o foco à vista.
//   import { play, saved, sheet } from '../tools/passeio.mjs'
//   const p = play('desktop', { profile: saved(4) });   abre o jogo com 4 fases feitas; "pads" são os controles ligados; "motion: false", menos movimento; "insets", o entalhe do celular
//   p.tap('Enter'); p.pass(1); p.click('play');          tecla, espera e mouse; p.touch(id) é o dedo, e p.hold('Enter', 0.5) segura a tecla
//   p.state(); p.focused(); p.sounds(); p.shot()         onde está, o botão em foco, os sons desde a última pergunta e a foto
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SCREENS, seeded, sheet } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  KEY = 'tatu-no-corre:progresso',
  OPTIONS = 'tatu-no-corre:opcoes',
  FOLDER = process.env.FONTE ?? 'src'; // FONTE=base passeia noutra cópia do jogo
export { sheet, SCREENS };
export const play = (
  name,
  { profile = null, options = null, pads = null, motion = true, insets = [0, 0, 0, 0] } = {},
) => {
  const [width, height, dpr, touch = false] = SCREENS[name] ?? name,
    elements = new Map(),
    storage = new Map([
      ...(profile ? [[KEY, JSON.stringify(profile)]] : []),
      ...(options ? [[OPTIONS, JSON.stringify(options)]] : []),
    ]),
    queue = [];
  let document,
    now = 0;
  const element = () => {
    const listeners = {},
      attributes = {},
      children = [],
      node = {
        style: { setProperty() {} },
        dataset: {},
        children,
        attributes,
        width: 0,
        height: 0,
        textContent: '',
        disabled: false,
        parentNode: null,
        classList: { add() {}, remove() {}, toggle() {} },
        setAttribute: (k, v) => {
          attributes[k] = String(v);
        },
        getAttribute: (k) => attributes[k] ?? null,
        removeAttribute: (k) => {
          delete attributes[k];
        },
        addEventListener: (type, run) => {
          (listeners[type] ??= []).push(run);
        },
        removeEventListener() {},
        fire: (type, event = {}) =>
          (listeners[type] ?? []).forEach((run) =>
            run({ currentTarget: node, target: node, preventDefault() {}, ...event }),
          ),
        appendChild: (child) => {
          child.remove();
          child.parentNode = node;
          children.push(child);
        },
        before: (...list) =>
          list.forEach((one) => {
            one.remove();
            one.parentNode = node.parentNode;
            const row = node.parentNode.children;
            row.splice(row.indexOf(node), 0, one);
          }),
        remove: () => {
          const list = node.parentNode?.children;
          if (list) list.splice(list.indexOf(node), 1);
          node.parentNode = null;
          if (document.activeElement === node) document.activeElement = document.body;
        },
        focus: () => {
          document.activeElement = node;
        },
        blur: () => {
          if (document.activeElement === node) document.activeElement = document.body;
        },
        matches: (what) => what === 'button' && Boolean(node.isButton),
        closest: (what) => (what === 'button' && node.isButton ? node : null),
        contains: (other) => children.includes(other),
        querySelector: (what) => {
          const id = /data-id="([\w-]+)"/.exec(what)?.[1];
          return children.find((child) => child.dataset.id === id) ?? null;
        },
        toDataURL: () => 'data:,',
        getBoundingClientRect: () => {
          const [left, top, w, h] = ['left', 'top', 'width', 'height'].map(
            (side) => Number.parseFloat(node.style[side]) || 0,
          );
          return { left, top, width: w, height: h };
        },
        getContext: () => ({
          createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
          putImageData() {},
          drawImage() {},
          fillRect() {},
          clearRect() {},
        }),
      };
    return node;
  };
  const get = (id) => elements.get(id) ?? elements.set(id, element()).get(id),
    windowed = element(),
    page = element(),
    gamepad = { list: pads ?? [] };
  const window = {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: dpr,
    AbortController,
    matchMedia: (q) => ({ matches: (Boolean(touch) && /coarse/.test(q)) || (!motion && /reduced-motion/.test(q)) }),
    addEventListener: windowed.addEventListener,
    navigator: { getGamepads: () => gamepad.list },
    getComputedStyle: () =>
      Object.fromEntries(['Top', 'Right', 'Bottom', 'Left'].map((side, i) => [`padding${side}`, `${insets[i]}px`])),
    localStorage: {
      getItem: (k) => storage.get(k) ?? null,
      setItem: (k, v) => storage.set(k, String(v)),
      removeItem: (k) => storage.delete(k),
    },
  };
  document = {
    documentElement: element(),
    getElementById: get,
    createElement: (tag) => Object.assign(element(), { isButton: tag === 'button' }),
    body: element(),
    head: element(),
    addEventListener: page.addEventListener,
    activeElement: null,
    hidden: false,
  };
  document.activeElement = document.body;
  const math = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
  Object.defineProperty(math, 'random', { value: seeded(7), configurable: true, writable: true });
  const context = vm.createContext({
    window,
    document,
    Math: math,
    console,
    requestAnimationFrame: (run) => {
      queue.push(run);
      return 0;
    },
    setTimeout: () => 0,
    clearTimeout() {},
    performance: { now: () => now },
    structuredClone,
  });
  const html = JSON.parse(readFileSync(`${root}${FOLDER}/order.json`, 'utf8'))
    .map((file) => readFileSync(`${root}${FOLDER}/${file}`, 'utf8'))
    .join('');
  vm.runInContext([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n'), context, {
    filename: 'jogo.js',
  });
  const run = (code) => vm.runInContext(code, context),
    overlay = get('overlay'),
    stage = get('stage'),
    heard = [];
  let finger = 1,
    presses = 0;
  context.__heard = heard;
  run(
    '{ const real = sound.play; sound.play = (name, ...rest) => { __heard.push(typeof name === "string" ? name : name?.name); return real?.(name, ...rest); }; const follow = sound.follow; sound.follow = (listen) => { const scene = listen(); scene.news.forEach((one) => __heard.push(typeof one === "string" ? one : one.name)); return follow(() => scene); }; }',
  );
  const RATE = 60,
    step = () => {
      now += 1000 / RATE;
      queue.splice(0).forEach((frame) => frame(now));
      if (document.activeElement?.disabled) document.activeElement = document.body;
    }; // como no navegador, botão desligado perde o foco
  const pass = (seconds) => {
    for (let t = 0; t < seconds - 1e-9; t += 1 / RATE) step();
    return api;
  };
  const key = (code, letter = code, repeat = false) => {
    presses += repeat ? 0 : 1;
    const target = document.activeElement,
      event = { code, key: letter, target, repeat, ctrlKey: false, metaKey: false, altKey: false };
    let isStopped = false;
    windowed.fire('keydown', {
      ...event,
      preventDefault: () => {
        isStopped = true;
      },
    });
    if (!isStopped && target.isButton && (code === 'Enter' || code === 'Space')) target.fire('click', { detail: 0 });
    if (!isStopped && code === 'Tab') {
      const list = overlay.children.filter((child) => !child.disabled),
        at = list.indexOf(document.activeElement);
      (list[at + 1] ?? list[0])?.focus();
    }
    return () => windowed.fire('keyup', event);
  };
  const button = (id) => overlay.children.find((child) => child.dataset.id === id);
  const point = (id, type) => {
    const target = button(id);
    if (!target) throw new Error(`sem botão "${id}": ${overlay.children.map((child) => child.dataset.id)}`);
    if (target.disabled) throw new Error(`"${id}" desligado`);
    presses += 1;
    const event = {
      pointerId: finger++,
      pointerType: type,
      button: 0,
      isPrimary: true,
      target,
      clientX: 0,
      clientY: 0,
    };
    stage.fire('pointerdown', event);
    windowed.fire('pointerup', event);
    target.fire('click', { detail: 1 });
    pass(1 / RATE);
    return api;
  };
  const api = {
    run,
    pass,
    key,
    heard,
    storage,
    gamepad,
    button,
    document,
    tap: (code, letter) => {
      key(code, letter)();
      return pass(2 / RATE);
    },
    hold: (code, seconds, letter = code) => {
      const up = key(code, letter);
      for (let t = 0; t < seconds; t += 1 / 30) {
        pass(1 / 30);
        if (t > 0.4) key(code, letter, true);
      }
      up();
      return pass(1 / RATE);
    }, // o teclado repete
    click: (id) => point(id, 'mouse'),
    touch: (id) => point(id, 'touch'),
    hover: (id) => {
      windowed.fire('pointermove', {
        pointerId: 1,
        pointerType: 'mouse',
        target: id ? button(id) : stage,
        clientX: 0,
        clientY: 0,
      });
      return pass(1 / RATE);
    }, // o mouse passa por cima, sem apertar
    clickStage: (type = 'mouse') => {
      presses += 1;
      const event = {
        pointerId: finger++,
        pointerType: type,
        button: 0,
        isPrimary: true,
        target: stage,
        clientX: 0,
        clientY: 0,
      };
      stage.fire('pointerdown', event);
      windowed.fire('pointerup', event);
      return pass(1 / RATE);
    },
    leave: () => {
      windowed.fire('blur');
      return pass(1 / RATE);
    }, // o jogador foi para outra janela
    ids: () => overlay.children.map((child) => (child.disabled ? `(${child.dataset.id})` : child.dataset.id)),
    focused: () => document.activeElement?.dataset?.id ?? null,
    focus: (id) => {
      button(id).focus();
      return pass(1 / RATE);
    },
    state: () =>
      run(
        '`${game.state}/${game.state === STATE.MENU ? game.screen : game.index}${game.paused ? "/pausa" : ""}${game.tuning ? "/" + game.tuning : ""}`',
      ),
    presses: () => presses,
    sounds: () => heard.splice(0),
    // Uma foto do que está na tela, com o foco à vista
    shot: () => {
      const { width: w, height: h, data } = run('display.image');
      return { width: w, height: h, data: Buffer.from(new Uint8Array(data.buffer, data.byteOffset, data.byteLength)) };
    },
    arrive: () => {
      run(
        '{ const { exit } = game.world.level, w = game.world, hero = { ...createHero(), x: exit.x - 40, y: floorAt(w.ground, exit.x - 40, Infinity) }; game = { ...game, world: { ...w, started: true, hero, camera: createCamera(hero, view, w.map), fire: w.fire && { x: exit.x - 1500 } } }; }',
      );
      const up = key('ArrowRight');
      presses -= 1;
      pass(0.8);
      up();
      return api;
    },
    burn: () => {
      run('game = { ...game, world: { ...game.world, started: true, fire: { x: game.world.hero.x - 4 } } }');
      return pass(0.2);
    },
  };
  pass(0.1);
  return api;
};
const IDS = ['campo', 'mata', 'vereda', 'serra', 'gruta', 'canion', 'dunas', 'meteoro', 'queimada', 'vulcao'];
export const record = (i, all = false) => ({
  done: 1,
  best: 1200 + i * 137,
  time: 380 + i * 23,
  eggs: all ? [true, true, true] : [i % 3 !== 1, i % 2 === 0, i % 4 === 0],
  seen: [true, true, i % 3 === 0],
  clean: all || i % 2 === 1,
  modes: ['ventania'],
});
export const saved = (count, all = false, extra = {}) => ({
  pequis: 240,
  mode: 'ventania',
  skills: { nose: 2 },
  totals: { smashes: 12 },
  bests: { topSpeed: 480, smashes: 5 },
  done: count ? ['first'] : [],
  owned: count ? ['neck:arara'] : [],
  levels: Object.fromEntries(IDS.slice(0, count).map((id, i) => [id, record(i, all)])),
  ...extra,
});
