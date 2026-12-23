// Corre uma fase com os comandos de um roteiro e conta que falas aparecem na tarja do alto, quando e onde.
//   node tools/dicas.mjs [tela] [fase]
import { open } from './cam.mjs';
const c = open(process.argv[2] ?? 'desktop', { menu: 'title', paint: false }),
  level = Number(process.argv[3] ?? 0);
c.run(`beginRun(${level})`);
let last = '';
const say = (t) => {
  const now = c.run(
    '(() => { const { tip, banner } = game.effects; return banner ? "AVISO " + banner.text : tip?.text ? (tip.isSign ? "PLACA " : "DICA ") + (tip.keys ?? "") + " " + tip.text + (tip.gone === undefined ? "" : " (saindo)") : tip ? "respiro" : "-"; })()',
  );
  if (now !== last) {
    const { x, y, state } = c.hero();
    console.log(`${t.toFixed(2).padStart(6)} s  x ${x} y ${y}  ${now}${state === 'PLAYING' ? '' : '  ' + state}`);
    last = now;
  }
};
const script = (t) =>
  t < 3 ? {} : t < 7 ? { move: 1 } : t < 8 ? { move: -1 } : { move: 1, jump: t % 1.4 < 0.5, roll: t % 4 > 3 };
for (let t = 0; t < Number(process.argv[4] ?? 40) && c.run('game.state') === 'PLAYING'; t += 0.05) {
  const keys = script(t);
  c.pass(0.05, keys);
  say(t);
}
console.log(JSON.stringify(c.run('game.world.tally')));
