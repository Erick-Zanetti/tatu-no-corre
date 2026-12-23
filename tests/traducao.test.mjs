// A tradução do jogo inteiro: nada fica de fora, e cada língua tem todos os textos, com as mesmas lacunas, os plurais dela e letras que a fonte sabe desenhar.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot, SCREENS } from '../tools/cam.mjs';
import { SCENES } from '../tools/cenas.mjs';
import { keys } from '../tools/textos.mjs';
const root = new URL('../', import.meta.url).pathname,
  order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8'));
const known = new Set(keys.map(({ text }) => text)),
  gapsOf = (text) =>
    [...text.matchAll(/\{\w+\}/g)]
      .map(([gap]) => gap)
      .sort()
      .join(' ');
const blank = ({ width, height }) =>
  new Proxy(
    { width, height, pixels: new Uint8Array(width * height), shade: new Uint8Array(width * height) },
    { get: (target, key) => (key in target ? target[key] : () => {}) },
  );
// O jogo com drawText anotando o que escreve
const source = order
  .map((name) => readFileSync(`${root}src/${name}`, 'utf8'))
  .join('')
  .replace(
    /const drawText = \(frame[\s\S]*?\n};\n/,
    'const written = [];\nconst drawText = (frame, text) => { written.push(text); };\n',
  );
const load = (device) => {
  const app = boot(SCREENS[device], { source });
  if (SCREENS[device][3]) app.run('applyView({ touch: true })');
  return app;
};
// Todo texto e todo nome de botão de todas as cenas
const readAll = (app) => {
  const count = app.run(`globalThis.__scenes = ${SCENES}, __scenes.length`),
    seen = new Map();
  app.context.__blank = blank(app.run('({ width: view.width, height: view.height })'));
  for (let i = 0; i < count; i++) {
    const { label, texts } =
      app.run(`(() => { const [label, make] = __scenes[${i}]; game = make(); written.length = 0; const screen = currentScreen({ view, game, clock: 3.3, muted: false, held: {} }); if (game.state !== STATE.MENU) drawPlay(__blank, view, game, 3.3); screen.draw(__blank);
      for (const button of screen.buttons) if (!button.paint) drawWidget(__blank, button, view.zoom); return { label, texts: [...written, ...screen.buttons.map((button) => button.label)] }; })()`);
    for (const text of texts) if (!seen.has(text)) seen.set(text, label);
  }
  return seen;
};

describe('nada fica sem traduzir', () => {
  const LATIN = /[A-Za-zÀ-ÖØ-öø-ÿ]/,
    KEEP = /^(HI( \d+)?|\?\?\?|[A-Z]|ESC|ENTER)$/; // recorde de fliperama, mistério e teclas
  for (const device of ['desktop', 'retrato', 'paisagem'])
    test(device, () => {
      const app = load(device),
        asked = new Set();
      app.context.__ask = (key) => {
        asked.add(key);
        return key
          .split(/(\{\w+\})/)
          .map((part, i) => (i % 2 ? part : part.replace(/\p{L}/gu, 'Ж')))
          .join('');
      };
      app.run(
        "addLanguage('zz', { name: 'ЖЖ', plural: 'pt', texts: new Proxy({}, { get: (_, key) => __ask(String(key)) }) }); speak('zz')",
      );
      const names = new Set(app.run('Object.values(LANGUAGES).map(({ name }) => name)')),
        left = [...readAll(app)].filter(([text]) => LATIN.test(text) && !KEEP.test(text) && !names.has(text));
      assert.deepEqual(left, [], 'texto que não passou por say()');
      const lost = [...asked].filter((key) => LATIN.test(key) && !known.has(key) && !KEEP.test(key) && !names.has(key));
      assert.deepEqual(lost, [], 'texto que a ferramenta de extrair não acha');
    });
});

const app = load('desktop'),
  { run } = app,
  codes = JSON.parse(run('JSON.stringify(Object.keys(LANGUAGES))')).filter((code) => code !== 'pt'),
  wanted = process.env.LINGUA?.split(',');
for (const code of codes.filter((one) => !wanted || wanted.includes(one)))
  describe(run(`LANGUAGES['${code}'].name`), () => {
    const texts = JSON.parse(run(`JSON.stringify(LANGUAGES['${code}'].texts)`)),
      formsOf = (text) => (typeof text === 'string' ? [text] : Object.values(text));
    test('tem todos os textos, e nenhum sobrando', () => {
      assert.deepEqual(
        [...known].filter((key) => !texts[key]),
        [],
        'faltam',
      );
      assert.deepEqual(
        Object.keys(texts).filter((key) => !known.has(key)),
        [],
        'sobram',
      );
    });
    test('as lacunas são as mesmas', () => {
      for (const [key, text] of Object.entries(texts))
        for (const form of formsOf(text)) assert.equal(gapsOf(form), gapsOf(key), `${key} → ${form}`);
    });
    test('os plurais são os da língua', () => {
      const kinds = new Intl.PluralRules(run(`LANGUAGES['${code}'].plural`)).resolvedOptions().pluralCategories;
      for (const [key, text] of Object.entries(texts))
        if (typeof text !== 'string') {
          assert.ok(key.includes('{n}'), `${key}: plural sem {n}`);
          assert.ok(text.other, `${key}: falta "other"`);
          assert.deepEqual(
            Object.keys(text).filter((kind) => !kinds.includes(kind)),
            [],
            key,
          );
          assert.deepEqual(
            kinds.filter(
              (kind) =>
                !text[kind] &&
                Array.from({ length: 200 }, (_, n) => new Intl.PluralRules(code).select(n)).includes(kind),
            ),
            [],
            `${key}: falta um plural`,
          );
        }
    });
    test('toda letra tem desenho', () => {
      // o que está em escrita normal, com minúsculas, só o leitor de tela fala
      const isDrawn = (text) => {
          const words = text.replace(/\{\w+\}/g, '');
          return words === words.toUpperCase();
        },
        seen = keys.filter(({ text, kind }) => texts[text] && kind !== 'falado pelo leitor de tela' && isDrawn(text)),
        letters = [
          ...new Set(
            seen
              .flatMap(({ text }) => formsOf(texts[text]))
              .join('')
              .replace(/\{\w+\}/g, '')
              .toUpperCase(),
          ),
        ].filter((letter) => letter.trim());
      app.context.__letters = letters;
      run(`speak('${code}')`);
      const missing = [...run('__letters.filter((letter) => !glyphOf(letter))')];
      run("speak('pt')");
      assert.deepEqual(missing, []);
    });
  });
