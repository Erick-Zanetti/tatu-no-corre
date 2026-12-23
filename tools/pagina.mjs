// Uma página de mentira com botões, foco, repetição de tecla e cliques como os de verdade: percorre o jogo em Node puro, sem navegador.
//   import { launch } from './pagina.mjs'
//   const c = launch('desktop', { progress: 4 });      já com as quatro primeiras fases completas
//   c.tap('Enter');                                     aperta e solta; c.tap('KeyR', 'r') diz também a letra impressa na tecla
//   const up = c.key('ArrowRight'); c.pass(2); up();    segura: depois de meio segundo a tecla se repete, como no teclado
//   c.click('play'); c.touch('play'); c.tab();          com o mouse, com o dedo, e o Tab de botão em botão
//   c.state() diz onde o jogo está; c.focused(), que botão tem o foco; c.run('código') roda dentro do jogo
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';
import { SCREENS, clockFrom, seeded } from './cam.mjs';
const root = new URL('../', import.meta.url).pathname,
  KEY = 'tatu-no-corre:progresso';
const IDS = ['campo', 'mata', 'vereda', 'serra', 'gruta', 'canion', 'dunas', 'meteoro', 'queimada', 'vulcao'];
const FRAME = 1000 / 30,
  REPEAT = { wait: 500, every: 33 }; // milissegundos: a repetição é a que os sistemas usam

const record = { done: 1, best: 900, time: 400, eggs: [true, false, false], seen: [true, true, false] };
export const savedProgress = (count) =>
  JSON.stringify({
    pequis: 240,
    mode: 'ventania',
    levels: Object.fromEntries(IDS.slice(0, count).map((id) => [id, record])),
  });

const blankCanvas = () => ({
  createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
  putImageData() {},
  drawImage() {},
  fillRect() {},
  clearRect() {},
});
const NO_PADDING = { paddingTop: '0', paddingRight: '0', paddingBottom: '0', paddingLeft: '0' };

// O documento: guarda quem tem o foco, que volta para o corpo da página quando o dono dele sai dela
const createDocument = () => {
  const named = new Map(),
    page = createNode(null, 'page');
  const document = {
    hidden: false,
    activeElement: null,
    addEventListener: page.addEventListener,
    fire: page.fire,
    createElement: (tag) => createNode(document, tag),
    getElementById: (id) => named.get(id) ?? named.set(id, createNode(document)).get(id),
  };
  Object.assign(document, {
    documentElement: createNode(document),
    body: createNode(document),
    head: createNode(document),
  });
  return Object.assign(document, { activeElement: document.body });
};

const createNode = (document, tag = 'div') => {
  const listeners = {},
    attributes = {},
    children = [],
    leave = () => {
      if (document.activeElement === node) document.activeElement = document.body;
    };
  const node = {
    tag,
    attributes,
    children,
    dataset: {},
    style: { setProperty() {} },
    width: 0,
    height: 0,
    textContent: '',
    disabled: false,
    hidden: false,
    parentNode: null,
    classList: { add() {}, remove() {}, toggle() {} },
    getContext: blankCanvas,
    toDataURL: () => 'data:,',
    setAttribute: (name, value) => {
      attributes[name] = String(value);
    },
    getAttribute: (name) => attributes[name] ?? null,
    removeAttribute: (name) => {
      delete attributes[name];
    },
    addEventListener: (type, run) => {
      (listeners[type] ??= []).push(run);
    },
    removeEventListener() {},
    fire: (type, event = {}) =>
      (listeners[type] ?? []).forEach((run) =>
        run({ currentTarget: node, target: node, preventDefault() {}, ...event }),
      ),
    remove: () => {
      const { parentNode } = node;
      if (!parentNode) return;
      parentNode.children.splice(parentNode.children.indexOf(node), 1);
      node.parentNode = null;
      leave();
    },
    appendChild: (child) => {
      child.remove();
      child.parentNode = node;
      children.push(child);
    },
    before: (...list) =>
      list.forEach((one) => {
        one.remove();
        const { parentNode } = node;
        one.parentNode = parentNode;
        parentNode.children.splice(parentNode.children.indexOf(node), 0, one);
      }),
    contains: (other) => other === node || children.some((child) => child.contains(other)),
    focus: () => {
      if (!node.disabled) document.activeElement = node;
    },
    blur: leave,
    matches: (what) => what === tag,
    closest: (what) => (what === tag ? node : null),
    querySelector: (what) => {
      const id = /data-id="([\w-]+)"/.exec(what)?.[1];
      return children.find((child) => child.dataset.id === id) ?? null;
    },
    getBoundingClientRect: () => {
      const [left, top, width, height] = ['left', 'top', 'width', 'height'].map(
        (side) => Number.parseFloat(node.style[side]) || 0,
      );
      return { left, top, width, height };
    },
  };
  return node;
};

const storageOf = (saved) => ({
  getItem: (key) => saved.get(key) ?? null,
  setItem: (key, value) => saved.set(key, String(value)),
  removeItem: (key) => saved.delete(key),
});

// "saved" é o que o navegador já tinha guardado; "local" troca o armazenamento inteiro, e "navigator", o navegador. Com "server", que é
// (caminho, corpo) => resposta, o jogo tem um servidor de ranking de mentira
const SERVER = 'http://ranking',
  NO_SERVER = "ranking: { url: '' }";
export const launch = (
  screen = 'desktop',
  {
    progress = 0,
    saved = new Map(progress ? [[KEY, savedProgress(progress)]] : []),
    local = storageOf(saved),
    navigator = {},
    server = null,
  } = {},
) => {
  const [innerWidth, innerHeight, devicePixelRatio, isFinger = false] = SCREENS[screen],
    document = createDocument(),
    windowed = createNode(document, 'window'),
    frames = [],
    timers = [];
  const window = {
    innerWidth,
    innerHeight,
    devicePixelRatio,
    navigator,
    localStorage: local,
    addEventListener: windowed.addEventListener,
    matchMedia: (query) => ({ matches: isFinger && /coarse/.test(query) }),
    getComputedStyle: () => NO_PADDING,
    AbortController,
  };
  const fetch = async (address, { body } = {}) => {
    const answer = await server(address.slice(SERVER.length), body && JSON.parse(body));
    return { json: async () => answer };
  };
  const math = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
  Object.defineProperty(math, 'random', { value: seeded(7), configurable: true, writable: true });
  let now = 0,
    finger = 1,
    repeating = null; // a última tecla apertada, que é a que se repete
  const context = vm.createContext({
    window,
    document,
    console,
    structuredClone,
    fetch,
    Date: clockFrom(() => now),
    Math: math,
    performance: { now: () => now },
    clearTimeout() {},
    requestAnimationFrame: (run) => {
      frames.push(run);
      return 0;
    },
    setTimeout: (run, wait) => {
      timers.push({ run, at: now + wait });
      return 0;
    },
  });
  const html = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8'))
    .map((file) => readFileSync(`${root}src/${file}`, 'utf8'))
    .join('');
  const code = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  vm.runInContext(server ? code.replace(NO_SERVER, `ranking: { url: '${SERVER}' }`) : code, context, {
    filename: 'jogo.js',
  });
  const run = (code) => vm.runInContext(code, context),
    overlay = document.getElementById('overlay'),
    stage = document.getElementById('stage');

  // Aperta uma tecla: Enter clica no botão em foco na hora, e espaço, quando a tecla sobe
  const strike = (code, letter, repeat) => {
    const target = document.activeElement;
    let isStopped = false;
    windowed.fire('keydown', {
      code,
      key: letter,
      target,
      repeat,
      ctrlKey: false,
      metaKey: false,
      altKey: false,
      preventDefault: () => {
        isStopped = true;
      },
    });
    const isPressing = !isStopped && target.tag === 'button' && !target.disabled;
    if (isPressing && code === 'Enter') target.fire('click', { detail: 0 });
    return isPressing && code === 'Space' ? target : null;
  };
  const key = (code, letter = code) => {
    const armed = strike(code, letter, false);
    repeating = { code, letter, at: now + REPEAT.wait };
    return () => {
      if (repeating?.code === code) repeating = null;
      windowed.fire('keyup', { code, key: letter, target: document.activeElement });
      if (armed && armed === document.activeElement && !armed.disabled) armed.fire('click', { detail: 0 });
    };
  };
  const pass = (seconds) => {
    for (const end = now + seconds * 1000 - 1; now < end;) {
      now += FRAME;
      timers.splice(0).forEach((timer) => {
        if (timer.at <= now) timer.run();
        else timers.push(timer);
      });
      for (; repeating && repeating.at <= now; repeating.at += REPEAT.every)
        strike(repeating.code, repeating.letter, true);
      frames.splice(0).forEach((frame) => frame(now));
    }
  };
  const pointer = (target, type) => {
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
    if (target.tag === 'button') target.focus();
    else document.activeElement = document.body;
    windowed.fire('pointerup', event);
    if (target.tag === 'button') target.fire('click', { detail: 1 });
    pass(FRAME / 1000);
  };
  const button = (id) => overlay.children.find((child) => child.dataset.id === id);
  const point = (type) => (id) => {
    const target = button(id);
    assert.ok(target, `sem botão "${id}"`);
    assert.ok(!target.disabled, `"${id}" está desligado`);
    pointer(target, type);
  };
  const tab = () => {
    const list = overlay.children.filter((child) => !child.disabled),
      at = list.indexOf(document.activeElement);
    if (list[at + 1]) list[at + 1].focus();
    else document.activeElement = document.body;
    pass(FRAME / 1000);
  };
  pass(0.1);
  return {
    run,
    pass,
    key,
    saved,
    window,
    document,
    overlay,
    button,
    tab,
    windowed,
    sleep: (seconds) => {
      now += seconds * 1000;
      repeating = null;
    }, // o computador dorme: o relógio salta, e nenhum aviso chega à página
    tap: (code, letter) => {
      key(code, letter)();
      pass(FRAME / 1000);
    },
    click: point('mouse'),
    touch: point('touch'),
    clickStage: (type = 'mouse') => pointer(stage, type),
    buttons: () => overlay.children,
    focused: () => document.activeElement?.dataset?.id ?? null,
    said: () => document.getElementById('announcer').textContent,
    state: () =>
      run('`${game.state}/${game.state === STATE.MENU ? game.screen : game.index}${game.paused ? "/pausa" : ""}`'),
  };
};

// O tatu a poucos passos do abrigo, com o fogo longe; e com o fogo em cima dele
export const nearShelter = (c) =>
  c.run(`{
  const { exit } = game.world.level, w = game.world, hero = { ...createHero(), x: exit.x - 40, y: floorAt(w.ground, exit.x - 40, Infinity) };
  game = { ...game, world: { ...w, started: true, hero, camera: createCamera(hero, view, w.map), fire: { x: exit.x - 1500 } } };
}`);
export const inFire = (c) =>
  c.run('game = { ...game, world: { ...game.world, started: true, fire: { x: game.world.hero.x - 4 } } }');
