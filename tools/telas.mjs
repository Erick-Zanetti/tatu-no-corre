// Fotografa as telas de menu e as placas em qualquer aparelho, com progressos inventados, e confere os botões.
//   node tools/telas.mjs mapa --em desktop,retrato --progresso novo,meio,fim,tudo --fase 3 [--zoom 2] [--saida out/x.png]
//   telas: inicio mapa abertura dica aviso pausa completa fogo toca roupas conquistas
import { open, sheet, SCREENS } from './cam.mjs';
const args = process.argv.slice(2),
  option = (name, usual) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? usual : args[at + 1];
  };
const [what = 'mapa'] = args,
  screens = option('em', 'desktop,retrato')
    .split(',')
    .flatMap((name) => (name === 'todas' ? Object.keys(SCREENS) : [name]));
const progresses = option('progresso', 'meio').split(','),
  zoom = Number(option('zoom', 1)),
  columns = Number(option('colunas', 2)),
  looked = option('fase', null),
  wait = Number(option('espera', 1.6));

const KEY = 'tatu-no-corre:progresso',
  IDS = ['campo', 'mata', 'vereda', 'serra', 'gruta', 'canion', 'dunas', 'meteoro', 'queimada', 'vulcao'];
const eggsOf = (i, all) => (all ? [true, true, true] : [i % 3 !== 1, i % 2 === 0, i % 4 === 0]);
const saved = (count, all = false) => ({
  pequis: 240,
  mode: 'ventania',
  skills: { nose: 2 },
  totals: {},
  bests: { topSpeed: 500 },
  done: [],
  levels: Object.fromEntries(
    IDS.slice(0, count).map((id, i) => [
      id,
      {
        done: 1,
        best: 1200 + i * 137,
        time: 380 + i * 23,
        eggs: eggsOf(i, all),
        seen: [true, true, i % 3 === 0],
        clean: all || i % 2 === 1,
        modes: ['ventania'],
      },
    ]),
  ),
});
const PROGRESS = {
  novo: null,
  um: saved(1),
  meio: saved(4),
  fim: saved(9),
  tudo: saved(10),
  completo: saved(10, true),
};

// Botão pequeno demais para o dedo, fora da tela, sem nome ou por cima de outro
const problemsOf = (c) =>
  c.run(`(() => {
  const { buttons } = currentScreen({ view, game, clock: __clock, muted: false, held: {} }), found = [], unit = view.unit;
  const boxes = buttons.map(({ id, label, area, tight, disabled }) => { const least = tight ? 0 : 44, w = Math.max(least, area.width * unit), h = Math.max(least, area.height * unit), x = (area.x + area.width / 2) * unit - w / 2, y = (area.y + area.height / 2) * unit - h / 2;
    if (!label) found.push(id + ' sem label');
    if (area.x < -0.5 || area.y < -0.5 || area.x + area.width > view.width + 0.5 || area.y + area.height > view.height + 0.5) found.push(id + ' fora da tela ' + JSON.stringify(area));
    if (view.touch && Math.min(w, h) < 40) found.push(id + ' pequeno ' + Math.round(w) + 'x' + Math.round(h));
    return { id, x, y, w, h, area }; });
  boxes.forEach((a, i) => boxes.slice(i + 1).forEach((b) => { const across = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x), down = Math.min(a.y + a.h, b.y + b.h) - Math.max(a.y, b.y); if (across > 1.5 && down > 1.5) found.push(a.id + ' sobre ' + b.id + ' ' + Math.round(across) + 'x' + Math.round(down)); }));
  return found; })()`);

const SHOTS = {
  inicio: (c) => c.pass(Number(option('espera', 0.4))),
  mapa: (c) => {
    c.run('dispatch({ type: "open", screen: "map" })');
    if (looked !== null) c.run(`dispatch({ type: "lookLevel", level: ${looked} })`);
    return c.pass(wait);
  },
  toca: (c) => {
    c.run('dispatch({ type: "open", screen: "skills" })');
    return c.pass(0.5);
  },
  roupas: (c) => {
    c.run('dispatch({ type: "open", screen: "wardrobe" })');
    return c.pass(0.5);
  },
  conquistas: (c) => {
    c.run('dispatch({ type: "open", screen: "trophies" })');
    return c.pass(0.5);
  },
  abertura: (c) => {
    c.run(`beginRun(${looked ?? 3})`);
    return c.pass(Number(option('espera', 0.8)));
  },
  pausa: (c) => {
    c.run(`beginRun(${looked ?? 3})`);
    c.pass(3, { move: 1 });
    c.run('setPaused(true)');
    return c;
  },
  // a tarja do alto: --texto, --teclas '↓' e --placa 1 para a tábua do caminho; aviso: --texto 'OVO SECRETO!' --detalhe 'OVO DO IPÊ'
  dica: (c) => {
    c.run(`beginRun(${looked ?? 0})`);
    c.pass(2.8);
    c.run(
      `game = { ...game, effects: { ...game.effects, banner: null, tip: { text: ${JSON.stringify(option('texto', 'CADA FASE ESCONDE TRÊS OVOS: LEVE-OS AO ABRIGO!'))}, keys: '${option('teclas', '')}', isSign: ${Boolean(option('placa', false))}, age: 0.5, learned: () => false, applies: () => true } } }`,
    );
    return c;
  },
  aviso: (c) => {
    c.run(`beginRun(${looked ?? 0})`);
    c.pass(2.8);
    c.run(
      `game = { ...game, effects: { ...game.effects, banner: { text: '${option('texto', 'OVO SECRETO!')}', detail: '${option('detalhe', 'OVO DO CUPINZEIRO')}', age: 0.6, life: 2.6 } }, world: { ...game.world, hero: { ...game.world.hero, chances: 1 } } }`,
    );
    return c;
  },
  completa: (c) => {
    c.run(
      `beginRun(${looked ?? 3}); game = { ...game, world: { ...game.world, started: true, clock: ${option('tempo', 41.3)}, pequis: 38, eggs: ${option('ovos', '[1]')}, tally: ${option('contas', '{ worm: 3, birdie: 2, egg: 1 }')} }, effects: createEffects() }`,
    );
    const exit = c.run('game.world.level.exit');
    c.put(exit.x - 40, exit.y + 20).pass(0.6, { move: 1 });
    return c.pass(wait);
  },
  fogo: (c) => {
    c.run(`beginRun(${looked ?? 3}); game = { ...game, effects: createEffects() }`);
    c.put(5600, 300);
    c.run('game = { ...game, world: { ...game.world, pequis: 21, tally: { worm: 2 } } }');
    c.fire(5600 - 5).pass(wait + 0.4);
    return c;
  },
};
const shots = [];
for (const screen of screens)
  for (const progress of progresses) {
    const storage = new Map(PROGRESS[progress] ? [[KEY, JSON.stringify(PROGRESS[progress])]] : []),
      c = open(screen, { menu: 'title', storage, paint: !['mapa', 'toca', 'roupas', 'conquistas'].includes(what) });
    SHOTS[what](c);
    shots.push(c.shot());
    const found = problemsOf(c);
    console.log(`${what} ${screen} ${progress}: ${found.length ? found.join(' · ') : 'botões certos'}`);
  }
sheet(option('saida', `out/telas-${what}.png`), shots, { columns, zoom });
