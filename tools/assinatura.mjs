// A "assinatura" de cada tela do jogo: um número que só muda se algum pixel ou algum nome de botão mudar.
//   node tools/assinatura.mjs grava out/antes.json      e, depois de mexer no código:
//   node tools/assinatura.mjs compara out/antes.json    [--lingua en] [--em desktop,retrato] [--de outra/pasta/src]
//   node tools/assinatura.mjs foto 'retrato completa meio0' --saida out/x.png [--de out/antes-say]    desenha uma tela, do código de agora ou de outra pasta
import { readFileSync, writeFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { boot, sheet, SCREENS } from './cam.mjs';
import { DRAW, SCENES } from './cenas.mjs';
const [what, file, ...rest] = process.argv.slice(2),
  option = (name, usual) => {
    const at = rest.indexOf(`--${name}`);
    return at < 0 ? usual : rest[at + 1];
  };
const wanted = option('em', Object.keys(SCREENS).join(',')).split(','),
  tongue = option('lingua', null),
  found = {};
const from = option('de', null),
  source =
    from &&
    JSON.parse(readFileSync(`${from}/order.json`, 'utf8'))
      .map((name) => readFileSync(`${from}/${name}`, 'utf8'))
      .join('');
if (what === 'foto') {
  const [device, ...words] = file.split(' '),
    { run } = boot(SCREENS[device], { source });
  if (SCREENS[device][3]) run('applyView({ touch: true })');
  if (tongue) run(`speak(${JSON.stringify(tongue)})`);
  const at = run(
    `globalThis.__scenes = ${SCENES}, __scenes.findIndex(([label]) => label === ${JSON.stringify(words.join(' '))})`,
  );
  if (at < 0) throw new Error(run('__scenes.map(([label]) => label).join(", ")'));
  const { width, height, data } = run(
    `(${DRAW})(${at}), updateColorTable(0), developScene(display), present(display), display.image`,
  );
  sheet(option('saida', 'out/tela.png'), [
    { width, height, data: Buffer.from(data.buffer, data.byteOffset, data.length) },
  ]);
  process.exit();
}
for (const name of wanted) {
  const { run } = boot(SCREENS[name], { source });
  if (SCREENS[name][3]) run('applyView({ touch: true })');
  if (tongue) run(`speak(${JSON.stringify(tongue)})`);
  const count = run(`globalThis.__scenes = ${SCENES}, __scenes.length`);
  for (let i = 0; i < count; i++) {
    const { label, pixels, buttons } = run(`(${DRAW})(${i})`);
    found[`${name} ${label}`] =
      createHash('sha1')
        .update(Buffer.from(pixels.buffer, pixels.byteOffset, pixels.length))
        .digest('hex')
        .slice(0, 12) +
      ' ' +
      createHash('sha1').update(buttons).digest('hex').slice(0, 8);
  }
}
if (what === 'grava') {
  writeFileSync(file, JSON.stringify(found));
  console.log(`${Object.keys(found).length} telas gravadas em ${file}`);
} else {
  const before = JSON.parse(readFileSync(file, 'utf8')),
    changed = Object.keys(found).filter((key) => found[key] !== before[key]);
  console.log(
    changed.length
      ? `${changed.length} de ${Object.keys(found).length} telas mudaram:\n  ${changed
          .slice(0, 40)
          .map(
            (key) =>
              `${key}${before[key] ? (found[key].split(' ')[0] === before[key].split(' ')[0] ? ' (só nomes de botões)' : ' (pixels)') : ' (nova)'}`,
          )
          .join('\n  ')}`
      : `as ${Object.keys(found).length} telas estão iguais`,
  );
}
