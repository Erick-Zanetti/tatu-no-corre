// Roda o <script> do index.html num contexto isolado, com um DOM mínimo de mentira, e devolve as peças pedidas.
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

export const HTML_PATH = new URL('../../index.html', import.meta.url);

const fakeElement = () => {
  const element = {
    style: { setProperty() {} },
    dataset: {},
    classList: { add() {}, remove() {}, toggle() {} },
    attributes: {},
    width: 0,
    height: 0,
    hidden: false,
    textContent: '',
    setAttribute(name, value) {
      this.attributes[name] = String(value);
    },
    getAttribute(name) {
      return this.attributes[name] ?? null;
    },
    addEventListener() {},
    removeEventListener() {},
    children: [],
    appendChild() {},
    replaceChildren() {},
    focus() {},
    blur() {},
    matches: () => false,
    closest: () => null,
    getContext: () => ({
      createImageData: (w, h) => ({ width: w, height: h, data: new Uint8ClampedArray(w * h * 4) }),
      putImageData() {},
      imageSmoothingEnabled: true,
      drawImage() {},
      fillRect() {},
      clearRect() {},
    }),
    toDataURL: () => 'data:,',
    getBoundingClientRect: () => ({ left: 0, top: 0, width: 960, height: 540 }),
  };
  return element;
};

export const loadGame = (
  names,
  {
    storage = new Map(),
    brokenStorage = false,
    width = 960,
    height = 540,
    dpr = 1,
    random = Math.random,
    patch = (text) => text,
  } = {},
) => {
  const html = patch(readFileSync(HTML_PATH, 'utf8'));
  const script = [...html.matchAll(/<script>([\s\S]*?)<\/script>/g)].map((m) => m[1]).join('\n');
  const elements = new Map();
  const element = (key) => {
    if (!elements.has(key)) elements.set(key, fakeElement());
    return elements.get(key);
  };
  const listeners = {};
  const on = (type, fn) => {
    (listeners[type] ??= []).push(fn);
  };
  const sandboxMath = Object.create(Math, Object.getOwnPropertyDescriptors(Math));
  Object.defineProperty(sandboxMath, 'random', { value: random, configurable: true, writable: true });
  const localStorage = brokenStorage
    ? {
        getItem() {
          throw new Error('bloqueado');
        },
        setItem() {
          throw new Error('bloqueado');
        },
      }
    : { getItem: (k) => storage.get(k) ?? null, setItem: (k, v) => storage.set(k, String(v)) };
  const window = {
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: dpr,
    localStorage,
    addEventListener: on,
    removeEventListener() {},
    matchMedia: () => ({ matches: false, addEventListener() {} }),
    requestAnimationFrame: () => 0,
    getComputedStyle: () => ({ paddingTop: '0px', paddingRight: '0px', paddingBottom: '0px', paddingLeft: '0px' }),
  };
  const documentElement = element('html');
  const document = {
    documentElement,
    body: element('body'),
    head: element('head'),
    hidden: false,
    activeElement: null,
    title: '',
    getElementById: (id) => element(`#${id}`),
    querySelector: (s) => element(s),
    querySelectorAll: () => [],
    createElement: () => fakeElement(),
    addEventListener: on,
  };
  const context = vm.createContext({
    window,
    document,
    localStorage,
    Math: sandboxMath,
    console: { ...console, warn() {} },
    performance: { now: () => 0 },
    requestAnimationFrame: () => 0,
    innerWidth: width,
    innerHeight: height,
    devicePixelRatio: dpr,
    matchMedia: window.matchMedia,
    addEventListener: on,
    getComputedStyle: () => ({
      getPropertyValue: () => '0px',
      paddingTop: '0px',
      paddingRight: '0px',
      paddingBottom: '0px',
      paddingLeft: '0px',
    }),
    navigator: { maxTouchPoints: 0 },
    setTimeout,
    clearTimeout,
  });
  vm.runInContext(`${script}\n;globalThis.__exports = { ${names.join(', ')} };`, context, { filename: 'jogo.js' });
  return { ...context.__exports, context, listeners, savedData: storage };
};

// Gerador com semente, para sorteios que se repetem iguais
export const seeded = (seed) => () => {
  seed = (seed + 0x6d2b79f5) | 0;
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
};
