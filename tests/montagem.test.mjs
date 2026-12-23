// A montagem do HTML: junta tudo na ordem e se recusa a gravar um jogo que não abriria
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
const root = new URL('../', import.meta.url).pathname,
  newPlace = () => {
    mkdirSync(join(root, 'out'), { recursive: true });
    return mkdtempSync(join(root, 'out', 'montagem-'));
  };

// Monta um "src" de mentira e devolve o que a ferramenta disse e o que ela gravou
const build = (files, order = Object.keys(files)) => {
  const place = newPlace(),
    from = join(place, 'src'),
    out = join(place, 'jogo.html');
  mkdirSync(from);
  for (const [name, text] of Object.entries(files)) writeFileSync(join(from, name), text);
  writeFileSync(join(from, 'order.json'), JSON.stringify(order));
  const { status, stdout, stderr } = spawnSync(process.execPath, [`${root}tools/build.mjs`, out, from], {
      encoding: 'utf8',
    }),
    html = existsSync(out) ? readFileSync(out, 'utf8') : null;
  rmSync(place, { recursive: true });
  return { status, said: stdout + stderr, html };
};
const PAGE = {
  '00-topo.html': '<!doctype html>\n<script>\n',
  '01-a.js': 'const a = 1;\n',
  '02-b.js': 'const b = 2;\n\nconst c = a + b;\n',
  '99-fim.html': '</script>\n',
};

describe('montagem do jogo', () => {
  test('junta os pedaços na ordem', () => {
    const { status, html } = build(PAGE);
    assert.equal(status, 0);
    assert.equal(html, Object.values(PAGE).join(''));
  });
  test('não grava com um nome declarado duas vezes: o jogo não abriria. Diz onde está', () => {
    const { status, said, html } = build({ ...PAGE, '02-b.js': 'const b = 2;\n\nconst a = 3;\n' });
    assert.notEqual(status, 0);
    assert.equal(html, null);
    assert.match(said, /02-b\.js:3/);
    assert.match(said, /'a'/);
  });
  test('nem com um erro de escrita', () => {
    const { status, said, html } = build({ ...PAGE, '01-a.js': 'const a = ;\n' });
    assert.notEqual(status, 0);
    assert.equal(html, null);
    assert.match(said, /01-a\.js:1/);
  });
  test('nem deixando de fora um pedaço que está na pasta', () => {
    const { status, said, html } = build({ ...PAGE, '03-novo.js': 'const d = 4;\n' }, Object.keys(PAGE));
    assert.notEqual(status, 0);
    assert.equal(html, null);
    assert.match(said, /03-novo\.js/);
  });
  test('o jogo de agora monta inteiro, e o index.html da pasta é o que src/ monta', () => {
    const place = newPlace(),
      out = join(place, 'jogo.html'),
      { status, stderr } = spawnSync(process.execPath, [`${root}tools/build.mjs`, out], { encoding: 'utf8' });
    assert.equal(status, 0, stderr);
    const html = readFileSync(out, 'utf8');
    rmSync(place, { recursive: true });
    assert.match(html, /<\/html>\s*$/);
    assert.ok(
      html === readFileSync(`${root}index.html`, 'utf8'),
      'o index.html está atrás de src/: rode npm run build',
    );
  });
});
