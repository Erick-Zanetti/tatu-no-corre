// Fotografa o refúgio com quantos ovos se quiser, e prova que nele se anda por toda parte.
//   node tools/refugio.mjs ovos 13 300 1700:92 …       o vale com 13 ovos salvos, com o tatu em cada x[:altura]; sem lugar, o vale inteiro
//   node tools/refugio.mjs cena 13 0.5 2 3.4 …         a cena da chegada nestes segundos, com 13 ovos salvos; --pula 2.5 aperta uma tecla
//   node tools/refugio.mjs alcance serra campo …       o robô vai da porta a cada ninho destes cantos e volta; sem nome, todos
//   node tools/refugio.mjs volta                       de cada chão e galho do vale, o robô volta a um caminho conhecido
//   node tools/refugio.mjs lugar arvore:30 porta …     os desenhos grandes, sozinhos, e quanto cada um demora
//   node tools/refugio.mjs cantos                      os dez apoios de ninho, cada um com o ninho dele
//   node tools/refugio.mjs filhotes [--fase mata]      todos os filhotes, na cor da fase deles e na do refúgio
//   node tools/refugio.mjs desenhos nome …             desenhos do jogo pelo nome
// Nas fotos valem --tela retrato|paisagem|painel, --espera segundos, --colunas, --zoom, --corte x,y,largura,altura e --saida arquivo.png
import { mkdirSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { boot, open, sheet, SCREENS } from './cam.mjs';

const [command, ...args] = process.argv.slice(2);
const option = (name, value) => {
  const at = args.indexOf(`--${name}`);
  return at < 0 ? value : args[at + 1];
};
const number = (name, value) => Number(option(name, value));
const words = args.filter((word, i) => !word.startsWith('--') && !(args[i - 1] ?? '').startsWith('--'));

// O jogo parado no refúgio (ou noutra fase), sem pintar o cenário inteiro
const openAt = (index = 'LEVELS.length') => {
  const c = open('desktop', { level: 0, paint: false });
  enter(c, index);
  return c;
};
const enter = (c, index) =>
  c.run(`
  game = startRun(game, view, ${index});
  syncScenery();
  drawFrame({ display, view, scenery, game, clock: 1, screen: currentScreen({ view, game, clock: 1, muted: false, held: {} }) });
`);

// Só um pedaço da foto
const crop = ({ width, height, data }) => {
  const area = option('corte', '');
  if (!area) return { width, height, data };
  const [left, top, w, h] = area.split(',').map(Number),
    out = Buffer.alloc(w * h * 4);
  const source = Buffer.from(data.buffer, data.byteOffset, data.byteLength);
  for (let y = 0; y < h; y++)
    source.copy(out, y * w * 4, ((top + y) * width + left) * 4, ((top + y) * width + left + w) * 4);
  return { width: w, height: h, data: out };
};

// Um desenho solto (Raster), ampliado, sobre uma cor da paleta
const rasterShot = (c, code, { zoom = 1, paper = 'sky3' } = {}) => {
  const { width, height, data } = c.run(`(() => {
    const art = ${code}, zoom = ${zoom}, w = art.width * zoom, h = art.height * zoom, out = new Uint32Array(w * h);
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      out[y * w + x] = colorTable[art.get(Math.floor(x / zoom), Math.floor(y / zoom)) || COLOR.${paper}];
    }
    return { width: w, height: h, data: new Uint8ClampedArray(out.buffer) };
  })()`);
  return { width, height, data: Buffer.from(data) };
};
const spritesShot = (c, names, { columns = 12, zoom = 3, cell = 30 } = {}) =>
  rasterShot(
    c,
    `(() => {
  const names = ${JSON.stringify(names)}, columns = ${columns}, cell = ${cell};
  const frame = new Raster(columns * cell, Math.ceil(names.length / columns) * cell, COLOR.grass);
  names.forEach((name, i) => {
    const art = SPRITES[name];
    if (art) frame.blit(art, (i % columns) * cell + ((cell - art.width) >> 1), Math.floor(i / columns) * cell + cell - 3 - art.height);
  });
  return frame;
})()`,
    { zoom },
  );

// Um progresso com tantos ovos salvos, um de cada fase por vez
const profileWith = (count, arrived) => `(() => {
  const homes = MORADORES_REFUGIO.HOMES, eggs = homes.map(() => [false, false, false]);
  for (let n = 0; n < ${count}; n++) eggs[n % homes.length][Math.floor(n / homes.length)] = true;
  const levels = Object.fromEntries(homes.map((id, i) => [id, {
    done: 1, best: 900, time: 700 + i * 37, eggs: eggs[i], seen: eggs[i], clean: false, modes: ['ventania'],
  }]));
  return deepFreeze({ ...EMPTY_PROFILE, levels, arrived: ${arrived}, totals: { stumbles: 21 } });
})()`;

// O que fotografar quando não se diz onde nem quando: o vale de ponta a ponta, e a cena do começo ao fim
const TOUR = [
  '262',
  '480',
  '660',
  '760:8',
  '1000:120',
  '1254:4',
  '1512:60',
  '1710:60',
  '1740:150',
  '1712',
  '2068',
  '2411',
  '2660',
  '2830',
  '3096',
];
const MOMENTS = [0.3, 1.4, 2.6, 3.4, 4.2, 5.2, 6.6, 8.4, 11.8, 12.6];

// O jogo com o robô dentro (veja robo-dentro.js)
const ROUTES = new URL('../out/rotas/', import.meta.url).pathname;
const robot = () => {
  const { run, context } = boot(SCREENS.desktop, { seed: 7 });
  context.__now = () => process.cpuUsage().user / 1000;
  run(readFileSync(new URL('robo-dentro.js', import.meta.url), 'utf8'));
  return run;
};

const COMMANDS = {
  ovos() {
    const c = open(option('tela', 'desktop'), { level: 0, paint: true }),
      [count = 0, ...spots] = words;
    c.run(
      `game = startRun({ ...game, profile: ${profileWith(Number(count), true)} }, view, LEVELS.length); syncScenery();`,
    );
    c.run('while (paintNextPicture(game.world.level.biome));');
    const shots = (spots.length ? spots : TOUR).map((spot) => {
      const [x, y] = spot.split(':').map(Number);
      c.run('game = { ...game, effects: createEffects() };'); // sem o aviso da foto anterior
      c.put(x, y);
      c.pass(number('espera', 0.8), {});
      return crop(c.shot());
    });
    sheet(option('saida', 'out/ovos.png'), shots, { columns: number('colunas', 2), zoom: number('zoom', 1) });
  },

  cena() {
    const c = open(option('tela', 'desktop'), { level: 0, paint: true }),
      [count = 0, ...times] = words.map(Number);
    const skipAt = number('pula', 0);
    c.run(`game = { ...game, state: STATE.ESCAPED, profile: ${profileWith(count, false)} }; beginRun(LEVELS.length);`);
    c.run('while (paintNextPicture(game.world.level.biome));');
    let now = 0;
    const shots = (times.length ? times : MOMENTS).map((time) => {
      if (now < skipAt && time >= skipAt) {
        c.pass(skipAt - now, {});
        c.run("press('jump', 'teste');");
        now = skipAt;
      }
      c.pass(Math.max(0.001, time - now), {});
      now = time;
      return crop(c.shot());
    });
    console.log(
      JSON.stringify(c.run('({ cena: game.scene, viu: game.profile.arrived, x: Math.round(game.world.hero.x) })')),
    );
    sheet(option('saida', 'out/cena.png'), shots, { columns: number('colunas', 2), zoom: number('zoom', 1) });
  },

  alcance() {
    const run = robot(),
      door = [262, 170];
    const nests = run(`
      levelAt(LEVELS.length).furnish(EMPTY_PROFILE).filter(({ kind }) => kind === 'refugioNinho')
        .map((spot) => createItem(spot, bareGround(freshWorld(EMPTY_PROFILE, LEVELS.length, view).map)))
    `).map(({ x, height, look }, i) => ({ name: `${look}${(i % 3) + 1}`, look, at: [x + 17, height] }));
    const secrets = [
      ['banco', [3096, 163]],
      ['sabia', [1712, 374]],
      ['fundo-da-gruta', [700, 9]],
    ].map(([name, at]) => ({ name, look: 'segredos', at }));
    mkdirSync(ROUTES, { recursive: true });
    for (const { name, look, at } of [...nests, ...secrets].filter(
      (goal) => !words.length || words.includes(goal.look),
    )) {
      const { found, time, leg, nearest, tried, route } = run(
        `ROBO.travel(LEVELS.length, ${JSON.stringify([at, door])}, { fire: false })`,
      );
      if (!found) {
        console.log(`FALHOU ${name.padEnd(14)} no trecho ${leg}: o mais perto foi x=${nearest.x} y=${nearest.y}`);
        process.exitCode = 1;
        continue;
      }
      console.log(`ok     ${name.padEnd(14)} ida e volta em ${time} s   [${tried} estados]`);
      const level = run('LEVELS.length');
      writeFileSync(`${ROUTES}refugio-${name}.json`, JSON.stringify({ level, id: 'refugio', mode: 1, seed: 7, route }));
    }
  },

  volta() {
    const run = robot(),
      files = readdirSync(ROUTES).filter((name) => name.startsWith('refugio-'));
    const routes = files.map((name) => JSON.parse(readFileSync(`${ROUTES}${name}`, 'utf8'))),
      every = number('cada', 40);
    const { probes, skipped, spots } = run(
      `ROBO.traps(LEVELS.length, ${JSON.stringify(routes)}, { every: ${every}, budget: 45000 })`,
    );
    console.log(`${routes.length} rotas; ${probes} chãos testados${skipped ? `, faltaram ${skipped}` : ''}`);
    for (const { x, y, left, right, reached } of spots) {
      console.log(
        `${reached ? 'SEM VOLTA' : 'atenção (o robô não chegou lá)'}: x de ${left} a ${right}, perto de x=${x} y=${y}`,
      );
      if (reached) process.exitCode = 1;
    }
    if (!spots.length) console.log('de todo lugar se volta');
  },

  lugar() {
    const c = openAt();
    c.run(
      'for (const [name, art] of picturesOf(BIOMA_REFUGIO)) paintings.set(pictureKey(BIOMA_REFUGIO, name), paintPicture(art));',
    );
    const shots = words.map((spot) => {
      const [name, bloom = 0] = spot.split(':'),
        start = process.cpuUsage().user;
      c.run(`LUGARES_REFUGIO.pictureFor('${name}', ${bloom})`);
      console.log(name, bloom, Math.round((process.cpuUsage().user - start) / 1000), 'ms de processador');
      return rasterShot(c, `LUGARES_REFUGIO.pictureFor('${name}', ${bloom})`, { zoom: number('zoom', 1) });
    });
    sheet(option('saida', 'out/lugar.png'), shots, { columns: number('colunas', 2) });
  },

  cantos() {
    const shot = rasterShot(
      openAt(),
      `(() => {
      const frame = new Raster(5 * 84, 2 * 66, COLOR.field);
      CANTOS_REFUGIO.LOOKS.forEach((look, i) => CANTOS_REFUGIO.drawNest(frame, look, (i % 5) * 84 + 42, Math.floor(i / 5) * 66 + 56));
      return frame;
    })()`,
      { zoom: number('zoom', 3) },
    );
    sheet(option('saida', 'out/cantos.png'), [shot], { columns: 1 });
  },

  filhotes() {
    const c = openAt(0),
      ids = c.run('LEVELS.map(({ id }) => id)'),
      shots = [],
      only = option('fase', '');
    for (const isRefuge of [false, true])
      for (const [i, id] of ids.entries()) {
        const names = c.run(`LEVELS[${i}].eggs.flatMap(({ hatch }) => hatch?.frames ?? [])`);
        if (!names.length || (only && only !== id)) continue;
        enter(c, isRefuge ? ids.length : i);
        shots.push(spritesShot(c, names, { columns: 6, zoom: number('zoom', 3) }));
      }
    sheet(option('saida', 'out/filhotes.png'), shots, { columns: 2 });
  },

  desenhos() {
    const shot = spritesShot(openAt(), words, {
      columns: number('colunas', 8),
      zoom: number('zoom', 5),
      cell: number('casa', 26),
    });
    sheet(option('saida', 'out/desenhos.png'), [shot], { columns: 1 });
  },
};

if (!COMMANDS[command]) throw new Error(`Diga o que fazer: ${Object.keys(COMMANDS).join(', ')}`);
COMMANDS[command]();
