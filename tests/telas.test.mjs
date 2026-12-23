// Diagramação de todas as telas em muitos tamanhos: nada fora da tela, nenhum texto sobre outro e botões que cabem o dedo.
// LINGUA=en confere as telas nessa língua, e TELA=SE só os aparelhos com esse nome.
import test, { describe } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { boot } from '../tools/cam.mjs';

// Entra no lugar de drawText dentro do jogo: anota o texto, a posição e o tamanho, e depois escreve
const recordText = (frame, text, x, y, options = {}) => {
  const { zoom = 1, align = 'left', outline = COLOR.uiInk } = options,
    width = textWidth(text, zoom),
    left = Math.round(x - { left: 0, center: width / 2, right: width }[align]);
  const all = [...text.toUpperCase()],
    letters = all.filter((letter) => letter.trim() && !glyphOf(letter)),
    isWide = all.some((letter) => !GLYPHS[letter] && glyphOf(letter)),
    isShadow = options.color === COLOR.uiInk && outline;
  if (!isShadow)
    written.push({
      text,
      zoom,
      outline,
      x: left,
      y: isWide ? y - 3 * zoom : y,
      width,
      height: (isWide ? 12 : 7) * zoom,
      letters,
      base: y,
    });
  frame.isWriting = true;
  printText(frame, text, x, y, options);
  frame.isWriting = false;
};
const root = new URL('../', import.meta.url).pathname,
  order = JSON.parse(readFileSync(`${root}src/order.json`, 'utf8'));
const source = order
  .map((name) => readFileSync(`${root}src/${name}`, 'utf8'))
  .join('')
  .replace(
    /const drawText = \(frame[\s\S]*?\n};\n/,
    (code) =>
      `${code.replace('const drawText =', 'const printText =')}const written = [];\nconst drawText = ${recordText};\n`,
  );
const { run } = boot([1920, 970, 1], {
  source: source.replace("ranking: { url: '' }", "ranking: { get url() { return globalThis.__ranking ?? ''; } }"),
  seed: 3,
});
const g = run(
  `({ NEW_BOARD, RANKING, NAME_NOTES, EGG_STAGES, ARRIVAL, written, STATE, MODES, SKILLS, OUTFITS, ACHIEVEMENTS, EMPTY_PROFILE, TIPS, REACTIONS, LEVELS, STAGES, CONFIG, planMap, createView, createGame, startRun, finishRun, finishLevel, applyReaction, createHero, currentScreen, drawWidget, drawPlay, textWidth, SPRITES, GLYPHS, glyphOf, advanceOf, OUTLINE, levelAt, freshWorld, levelRecord, albumPlan: (view) => planAlbum(view, denFrame(view, { profile: EMPTY_PROFILE, screen: 'album' }, '').bodyTop) })`,
);
const { STATE, EMPTY_PROFILE } = g;
run(`speak('${process.env.LINGUA ?? 'pt'}')`);

const SIZES = {
  // janela em CSS, densidade, toque e entalhes (cima, direita, baixo, esquerda)
  'monitor 1080p': [1920, 970, 1],
  'monitor 1440p': [2560, 1310, 1],
  'monitor 4K': [3840, 1960, 1],
  ultralargo: [3440, 1300, 1],
  notebook: [1366, 657, 1],
  'notebook retina': [1440, 790, 2],
  'escala de 125%': [1536, 730, 1.25],
  'meia tela': [960, 970, 1],
  painel: [720, 800, 1],
  'janela pequena': [500, 420, 1],
  'iPhone em pé': [390, 700, 3, true, [47, 0, 34, 0]],
  'iPhone deitado': [844, 340, 3, true, [0, 47, 21, 47]],
  'iPhone SE em pé': [320, 500, 2, true],
  'iPhone SE deitado': [568, 270, 2, true],
  'Android em pé': [360, 660, 3, true],
  'Android deitado': [780, 320, 2.625, true],
  'tablet em pé': [768, 950, 2, true],
  'tablet deitado': [1024, 690, 2, true],
};
const pad = process.env.CONTROLE ?? null; // com um controle na mão (letters, symbols ou flipped), até o celular fica sem os botões de toque
const viewFor = ([width, height, ratio, isFinger = false, insets = [0, 0, 0, 0]]) => {
  const touch = isFinger && !pad,
    bare = g.createView(Math.round(width * ratio), Math.round(height * ratio), ratio, { touch, pad }),
    [top, right, bottom, left] = insets.map((value) => Math.ceil(value / bare.unit));
  return g.createView(Math.round(width * ratio), Math.round(height * ratio), ratio, {
    touch,
    pad,
    insets: { top, right, bottom, left },
  });
};
const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
const inside = (box, { width, height }) =>
  box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1;
const blits = []; // os desenhos pequenos: um ícone também não pode cair em cima de um texto
const logos = []; // e o letreiro do jogo não pode ficar embaixo de um botão
// Um retângulo pintado por cima esconde o alto dos desenhos que já estavam ali: é o que a faixa do cabeçalho do mapa faz
const hideUnder = ({ x, y, width, height }) =>
  blits
    .filter((art) => x <= art.x && x + width >= art.x + art.width && y <= art.y && y + height > art.y)
    .forEach((art) => {
      const cut = Math.min(y + height - art.y, art.height);
      Object.assign(art, { y: art.y + cut, height: art.height - cut });
    });
const blank = ({ width, height }) =>
  new Proxy(
    {
      width,
      height,
      isWriting: false,
      pixels: new Uint8Array(1),
      shade: new Uint8Array(1),
      rect(x, y, width, height) {
        if (!this.isWriting) hideUnder({ x, y, width, height });
      },
      blit(sprite, x, y) {
        if (sprite === g.SPRITES.logo) logos.push({ x, y, width: sprite.width, height: sprite.height });
        if (!this.isWriting && sprite.width < 70)
          blits.push({ x: Math.round(x), y: Math.round(y), width: sprite.width, height: sprite.height });
      },
    },
    { get: (target, key) => (key in target ? target[key] : () => {}) },
  ); // de mentira: só interessa onde os textos caem
const show = ({ text, x, y, width, height }) => `"${text}" (${x},${y} ${width}x${height})`;

// Pixels de um texto que somem embaixo do contorno do que foi escrito depois, contando acentos e cedilhas
const inkOf = ({ text, x, base: y, zoom }) => {
  let left = x;
  const ink = [];
  for (const letter of text.toUpperCase()) {
    const glyph = letter.trim() ? g.glyphOf(letter) : null;
    glyph?.pixels.forEach((dot, i) => {
      if (dot) ink.push([left + (i % glyph.width) * zoom, y + (Math.floor(i / glyph.width) - 4) * zoom]);
    });
    left += g.advanceOf(letter) * zoom;
  }
  return ink;
};
const erased = (a, b) => {
  if (!a.zoom || !b.zoom) return 0;
  const grown = (box) => ({ x: box.x, y: box.y - 5 * box.zoom, width: box.width, height: box.height + 8 * box.zoom });
  if (!overlap(grown(a), grown(b))) return 0;
  const covered = new Set(
    inkOf(b).flatMap(([x, y]) =>
      [[0, 0], ...(b.outline ? g.OUTLINE : [])].flatMap(([dx, dy]) =>
        Array.from(
          { length: b.zoom ** 2 },
          (_, i) => `${x + dx * b.zoom + (i % b.zoom)},${y + dy * b.zoom + Math.floor(i / b.zoom)}`,
        ),
      ),
    ),
  );
  return inkOf(a).filter(([x, y]) => covered.has(`${x},${y}`)).length;
};

// Desenha uma tela e devolve os problemas de diagramação que encontrar
const inspect = (view, game, { hud = false } = {}) => {
  const screen = g.currentScreen({ view, game, clock: 0.1, muted: false, held: {} }),
    problems = [],
    frame = blank(view);
  g.written.length = 0;
  blits.length = 0;
  logos.length = 0;
  screen.draw(frame);
  if (hud) g.drawPlay(frame, view, game, 0.1);
  const drawn = [...blits],
    texts = [...g.written],
    missing = new Set(texts.flatMap(({ letters }) => letters));
  if (missing.size) problems.push(`letras sem desenho: ${[...missing].join('')}`);
  for (const text of texts) if (!inside(text, view)) problems.push(`texto fora da tela: ${show(text)}`);
  texts.forEach((a, i) =>
    texts.slice(i + 1).forEach((b) => {
      if (overlap(a, b) || erased(a, b) > 1) problems.push(`texto sobre texto: ${show(a)} e ${show(b)}`);
    }),
  );
  for (const text of texts)
    if (text.text !== '?')
      for (const art of blits) {
        const over = overlap(text, art);
        if (over > 3 * text.zoom ** 2 && art.width > 5 * text.zoom)
          problems.push(`desenho sobre texto: ${show(text)} e ${art.width}x${art.height} em ${art.x},${art.y}`);
      }
  const buttons = screen.buttons.filter(({ area }) => area),
    hit = ({ area, tight }) => {
      const least = tight ? 0 : 44 / view.unit,
        width = Math.max(least, area.width),
        height = Math.max(least, area.height);
      return { x: area.x + (area.width - width) / 2, y: area.y + (area.height - height) / 2, width, height };
    };
  for (const button of buttons) {
    if (!inside(button.area, view)) problems.push(`botão fora da tela: ${button.id} ${JSON.stringify(button.area)}`);
    if (button.tight && view.touch && Math.min(button.area.width, button.area.height) * view.unit < 24)
      problems.push(`alvo menor que 24 px: ${button.id} ${JSON.stringify(button.area)}`);
    if (!button.label) problems.push(`botão sem nome para o leitor de tela: ${button.id}`);
    if (logos.some((logo) => overlap(logo, button.area)))
      problems.push(`botão sobre o letreiro: ${button.id} ${JSON.stringify(button.area)}`);
    g.written.length = 0;
    if (!button.paint) g.drawWidget(frame, button, view.zoom);
    for (const text of g.written)
      if (
        text.x < button.area.x + 1 ||
        text.x + text.width > button.area.x + button.area.width - 1 ||
        text.height > button.area.height
      )
        problems.push(`texto vaza do botão ${button.id}: ${show(text)} em ${JSON.stringify(button.area)}`);
    for (const art of drawn)
      if (!button.clear && !button.paint && overlap(art, button.area) > 3 * view.zoom ** 2)
        problems.push(`desenho escondido pelo botão ${button.id}: ${art.width}x${art.height} em ${art.x},${art.y}`);
    for (const text of texts)
      if (!button.clear && overlap(text, button.area)) problems.push(`texto sobre o botão ${button.id}: ${show(text)}`);
    for (const other of buttons)
      if (other !== button) {
        const covered = overlap(hit(other), button.area) / (button.area.width * button.area.height);
        if (covered > 0.16) problems.push(`${other.id} rouba ${Math.round(covered * 100)}% do toque de ${button.id}`);
      }
  }
  return problems;
};
const everywhere = (scenes) => {
  const report = Object.entries(SIZES)
    .filter(([name]) => name.includes(process.env.TELA ?? ''))
    .flatMap(([name, size]) => {
      const view = viewFor(size),
        found = new Map(
          scenes(view).flatMap(([label, game, options]) =>
            inspect(view, game, options).map((problem) => [problem, label]),
          ),
        );
      return [...found]
        .slice(0, 5)
        .map(
          ([problem, label]) =>
            `${name} (${view.width}x${view.height} z${view.zoom}, ${found.size}) ${label}: ${problem}`,
        );
    });
  assert.equal(report.length, 0, `\n${report.join('\n')}`);
};
const count = g.LEVELS.length,
  records = (upTo, eggs) =>
    Object.fromEntries(
      g.LEVELS.slice(0, upTo).map(({ id }) => [
        id,
        {
          ...g.levelRecord(EMPTY_PROFILE, id),
          done: 1,
          best: 88888,
          time: 888,
          eggs: [0, 1, 2].map((i) => i < eggs),
          seen: [true, true, false],
        },
      ]),
    );
const numbers = (value) => Object.fromEntries(g.ACHIEVEMENTS.map(({ stat }) => [stat, value]));
const veteran = {
  ...EMPTY_PROFILE,
  pequis: 88888,
  skills: Object.fromEntries(g.SKILLS.map(({ id }, i) => [id, i])),
  totals: numbers(999),
  bests: numbers(499),
  levels: records(Math.ceil(count / 2), 1),
};
const master = {
  ...veteran,
  skills: Object.fromEntries(g.SKILLS.map(({ id }) => [id, 5])),
  levels: records(count, 3),
  done: g.ACHIEVEMENTS.map(({ id }) => id),
  owned: Object.entries(g.OUTFITS).flatMap(([slot, items]) => Object.keys(items).map((id) => `${slot}:${id}`)),
};
const PROFILES = [EMPTY_PROFILE, veteran, master];
// Quem já fez tudo, até as fases secretas e o refúgio
const finished = {
  ...master,
  arrived: true,
  doors: g.STAGES.map(({ id }) => id),
  levels: Object.fromEntries(
    g.STAGES.map(({ id }) => [id, { ...g.levelRecord(master, g.LEVELS[0].id), eggs: [true, true, true] }]),
  ),
};
// O mesmo progresso, com todas as fases feitas num destes tempos: devagar, ligeiro sem o ouro e no tempo de ouro
const PACES = [() => 9999, ({ par }) => par * 10 - 5, ({ gold }) => gold * 10 - 5];
const paced = (profile, paceOf) => ({
  ...profile,
  levels: Object.fromEntries(
    Object.entries(profile.levels).map(([id, record]) => [
      id,
      { ...record, time: record.time ? paceOf(g.STAGES.find((level) => level.id === id)) || 0 : 0 },
    ]),
  ),
});
const menu = (view, profile, screen, ui = {}) => {
  const game = g.createGame(view, profile);
  return { ...game, screen, time: 100, ui: { ...game.ui, ...ui } };
};

describe('telas em todos os tamanhos', () => {
  test('título, sem e com o botão da tela cheia', () =>
    [false, true].forEach((canFill) => {
      run(`document.fullscreenEnabled = ${canFill}`);
      everywhere((view) =>
        PROFILES.map((profile) => [`título${canFill ? ' com tela cheia' : ''}`, menu(view, profile, 'title')]),
      );
    }));
  test('mapa, com cada fase escolhida, cada modo e a fase do dia em cada lugar', () =>
    everywhere((view) =>
      [...PROFILES, finished].flatMap((profile) =>
        g.STAGES.flatMap((_, level) =>
          g.MODES.map(({ id }, i) => [
            `mapa ${level} ${id}`,
            {
              ...menu(view, { ...paced(profile, PACES[i]), mode: id }, 'map', { level, modeAt: 99 }),
              today: 20260101 + level * 3 + i,
            },
          ]),
        ),
      ),
    ));
  test('o cartão do mapa cabe inteiro, sem entrar no entalhe', () => {
    for (const [name, size] of Object.entries(SIZES).filter(([name]) => name.includes(process.env.TELA ?? ''))) {
      const view = viewFor(size),
        { card } = g.planMap(view);
      assert.ok(
        card.y >= view.insets.top && card.y + card.height <= view.height - view.insets.bottom,
        `${name}: ${card.y} + ${card.height}, e a tela vai de ${view.insets.top} a ${view.height - view.insets.bottom}`,
      );
    }
  });
  test('habilidades', () =>
    everywhere((view) =>
      PROFILES.flatMap((profile) =>
        g.SKILLS.map(({ id }) => [`habilidades ${id}`, menu(view, profile, 'skills', { skill: id })]),
      ),
    ));
  test('visual, com cada peça em exame', () =>
    everywhere((view) =>
      PROFILES.flatMap((profile) =>
        Object.entries(g.OUTFITS).flatMap(([slot, items]) =>
          Object.keys(items).map((id) => [
            `visual ${slot}:${id}`,
            menu(view, profile, 'wardrobe', { slot, browse: { ...profile.wearing, [slot]: id } }),
          ]),
        ),
      ),
    ));
  test('conquistas, em todas as páginas', () =>
    everywhere((view) =>
      PROFILES.flatMap((profile) =>
        [0, 1, 2, 3, 4, 5].map((page) => [`conquistas ${page}`, menu(view, profile, 'trophies', { page })]),
      ),
    ));
  test('fim de jogo e fase completa, com placar pequeno, enorme e recorde', () =>
    everywhere((view) =>
      PROFILES.flatMap((profile) =>
        [0, count - 1].flatMap((index) =>
          [
            [7, {}, []],
            [88888, { worm: 88, birdie: 88, egg: 80, bigEgg: 8, stumbles: 88 }, [0, 1, 2]],
          ].flatMap(([score, tally, eggs]) => {
            const start = g.startRun(g.createGame(view, profile), view, index),
              run = {
                ...start,
                world: {
                  ...start.world,
                  score,
                  bonus: score,
                  tally,
                  eggs,
                  pequis: 888,
                  clock: 88.8,
                  furthest: start.world.level.exit.x,
                },
              };
            return [
              ['fim', { ...g.finishRun(run), stateTime: 5 }, { hud: true }],
              ['completa', { ...g.finishLevel(run), stateTime: 5 }, { hud: true }],
              ['completa com recorde', { ...g.finishLevel(run), newRecord: true, stateTime: 5 }, { hud: true }],
              [
                'completa no dia dela',
                { ...g.finishLevel(run), isLucky: true, earned: 1776, stateTime: 5 },
                { hud: true },
              ],
            ];
          }),
        ),
      ),
    ));
  test('placa da fase completa, com o anúncio de cada conquista e cada nota do tempo', () =>
    everywhere((view) =>
      g.STAGES.flatMap((level, index) => {
        if (!level.exit) return [];
        const { par, gold } = level,
          start = g.startRun(g.createGame(view, finished), view, index),
          done = g.finishLevel({ ...start, world: { ...start.world, eggs: [0], clock: 88.8 } }),
          at = g.CONFIG.escape.lock + 0.4;
        const goals = index
          ? []
          : g.ACHIEVEMENTS.map(({ id }) => [
              `conquista ${id}`,
              {
                ...done,
                stateTime: at,
                profile: { ...done.profile, done: [id] },
                before: { ...done.before, done: [] },
              },
              { hud: true },
            ]);
        const golds = [
          [par - 1, 0],
          [gold - 1, 0],
          [gold - 1, par * 10 - 5],
        ].map(([clock, time]) => {
          const old = {
              ...finished,
              levels: { ...finished.levels, [level.id]: { ...g.levelRecord(finished, level.id), time } },
            },
            run = g.startRun(g.createGame(view, old), view, index);
          return [
            `chegada em ${clock} s, antes ${time}, em ${level.id}`,
            { ...g.finishLevel({ ...run, world: { ...run.world, eggs: [0], clock } }), stateTime: 5 },
            { hud: true },
          ];
        });
        const timed = [0, 9999].map((time) => [
          `tempo ${time} em ${level.id}`,
          {
            ...done,
            stateTime: 5,
            before: {
              ...done.before,
              levels: { ...done.before.levels, [level.id]: { ...g.levelRecord(done.before, level.id), time } },
            },
          },
          { hud: true },
        ]);
        const sets = index
            ? []
            : [...g.ACHIEVEMENTS.map(({ id }) => [id]), g.ACHIEVEMENTS.slice(0, 5).map(({ id }) => id)],
          earn = (game, done) => ({
            ...game,
            stateTime: 9,
            profile: { ...game.profile, done },
            before: { ...game.before, done: [] },
          });
        const prizes = sets.flatMap((ids) => [
          [`prêmio ${ids}`, earn(done, ids), { hud: true }],
          [`prêmio na derrota ${ids}`, earn(g.finishRun(start), ids), { hud: true }],
        ]);
        return [...goals, ...prizes, ...timed, ...golds];
      }),
    ));
  test('álbum dos filhotes, em todas as páginas e com cada ninho em exame', () =>
    everywhere((view) =>
      [...PROFILES, finished].flatMap((profile) =>
        (profile === finished ? g.EGG_STAGES : g.LEVELS).flatMap((_, level) =>
          [0, 1, 2].map((egg) => [
            `álbum ${level}:${egg}`,
            menu(view, profile, 'album', { page: Math.floor(level / g.albumPlan(view).perPage), nest: { level, egg } }),
          ]),
        ),
      ),
    ));
  test('ajustes, abertos na tela inicial e na pausa', () =>
    everywhere((view) =>
      PROFILES.flatMap((profile) => {
        const start = g.createGame(view, profile),
          run = { ...g.startRun(start, view, 0), stateTime: 5, paused: true },
          least = Object.fromEntries(Object.keys(start.options).map((id) => [id, 0])),
          most = { ...least, music: 10, effects: 10, shake: 1, flash: 1, tips: 1, ghost: 1 };
        return [
          ['apagar o progresso', { ...start, tuning: 'erase' }],
          ...[least, most].flatMap((options) => [
            ['ajustes no título', { ...start, options, tuning: 'options' }],
            ['ajustes na pausa', { ...run, options, tuning: 'options' }],
          ]),
        ];
      }),
    ));
  test('fuga, com placar cheio, avisos e dicas, e a pausa', () =>
    everywhere((view) =>
      g.STAGES.flatMap((level, index) => {
        if (!level.exit) return [];
        const game = g.startRun(g.createGame(view, veteran), view, index),
          world = {
            ...game.world,
            score: 88888,
            bonus: 88888,
            pequis: 888,
            eggs: [0],
            hero: { ...game.world.hero, chances: 3 },
          },
          full = { ...game, world, stateTime: 5 };
        const signs = level.items
            .flat()
            .filter(({ kind }) => kind === 'sign')
            .map(({ text, keys = '' }) => ({ text, keys })),
          tips = [...g.TIPS, ...signs].map(({ text, keys }) => [
            `dica ${text}`,
            { ...full, effects: { ...full.effects, banner: null, tip: { text, keys, age: 1, learned: () => false } } },
            { hud: true },
          ]);
        const notices = [
          ...level.eggs.map(({ name }) => ['OVO SECRETO!', name]),
          ...(index
            ? []
            : [
                ['OVO DE EMA!', 'SEGUNDA CHANCE GUARDADA'],
                ['SEGUNDA CHANCE!', 'O OVO DE EMA TE SALVOU'],
                ...g.ACHIEVEMENTS.map(({ name }) => ['CONQUISTA!', name]),
              ]),
        ];
        const warned = [g.EMPTY_PROFILE, veteran].flatMap((profile) =>
          notices.map(([text, detail]) => [
            `aviso ${detail}`,
            { ...full, profile, effects: { ...full.effects, tip: null, banner: { text, detail, life: 2, age: 1 } } },
            { hud: true },
          ]),
        );
        return [
          ['fuga', full, { hud: true }],
          ['abertura', { ...full, stateTime: 0.8 }, { hud: true }],
          ...tips,
          ...warned,
          ['pausa', { ...full, paused: true }, { hud: true }],
        ];
      }),
    ));
  test('mapa ao avesso, com cada fase escolhida', () =>
    everywhere((view) =>
      g.STAGES.map((_, level) => [
        `avesso ${level}`,
        menu(view, { ...finished, flipped: true }, 'map', { level, modeAt: 99 }),
      ]),
    ));
  test('melhores fugas de quem joga, em cada fase e em cada ordem, com a lista cheia e vazia', () =>
    everywhere((view) => {
      const now = Date.UTC(2026, 11, 23),
        runs = Array.from({ length: g.RANKING.most }, (_, i) => ({
          score: 88888 - i,
          time: 5999 - i,
          mode: 'redemoinho',
          plain: i % 2 === 0,
          at: now - i * 86400000,
        }));
      return g.EGG_STAGES.flatMap(({ id }, stage) =>
        ['points', 'time'].flatMap((by) =>
          [
            [runs, 'ever'],
            [[], 'ever'],
            [[], 'week'],
          ].map(([list, when]) => [
            `melhores ${id} ${by} ${when} ${list.length}`,
            {
              ...menu(view, finished, 'map', { level: 0 }),
              tuning: 'ranking',
              book: { [id]: list },
              ranking: { ...g.NEW_BOARD, stage, by, when, now, latest: now },
            },
          ]),
        ),
      );
    }));
  test('ranking com servidor: as listas do mundo e do país, a espera, a falha, o apelido e o cartão de uma pessoa', () => {
    run("globalThis.__ranking = 'http://ranking'");
    try {
      everywhere((view) => {
        const rows = Array.from({ length: g.RANKING.most + 3 }, (_, i) => ({
          rank: i < g.RANKING.most ? i + 1 : 88880 + i,
          name: 'WMWMWMWMWMWM'.slice(i % 3),
          country: 'BR',
          score: 88888,
          time: 5999,
          mode: 'redemoinho',
          isMine: i === g.RANKING.most + 1,
          run: i + 1,
        }));
        const base = menu(view, finished, 'map', { level: 0 }),
          entered = { id: 1, key: 'k', name: 'WMWMWMWMWMWM', country: 'BR' },
          sheet = (change) => ({ ...g.NEW_BOARD, stage: 3, now: 0, ...change });
        const lists = [{ rows, total: 88888 }, { rows: [], total: 0 }, null, { error: 'rede' }],
          places = ['mine', 'world', 'country'];
        const boards = [null, entered].flatMap((player) =>
          places.flatMap((place) =>
            ['points', 'time'].flatMap((by) =>
              lists.map((list, i) => [
                `ranking ${place} ${by} ${i}`,
                { ...base, player, tuning: 'ranking', ranking: sheet({ place, by, list, who: 'plain', when: 'week' }) },
              ]),
            ),
          ),
        );
        const names = [null, entered].flatMap((player) =>
          ['', 'WMWMWMWMWMWM'].flatMap((typed) =>
            [null, ...Object.keys(g.NAME_NOTES)].flatMap((note) =>
              [false, true].map((isLeaving) => [
                `apelido ${typed.length} ${note}`,
                { ...base, player, tuning: 'nickname', ranking: sheet({ typed, note, isLeaving }) },
              ]),
            ),
          ),
        );
        const people = [null, entered].flatMap((player) =>
          [null, 'wait', 'sent', 'rede'].map((notice) => [
            `cartão ${notice}`,
            {
              ...base,
              player,
              tuning: 'person',
              ranking: sheet({ place: 'world', list: lists[0], picked: g.RANKING.most + 1, notice }),
            },
          ]),
        );
        return [...boards, ...names, ...people];
      });
    } finally {
      run("globalThis.__ranking = ''");
    }
  });
  test('o resumo da chegada ao refúgio cabe na tela, sem um número encostar no outro', () => {
    for (const [name, size] of Object.entries(SIZES).filter(([name]) => name.includes(process.env.TELA ?? ''))) {
      const view = viewFor(size),
        {
          plate,
          cells,
          lines,
          size: big,
        } = g.ARRIVAL.planFor(view, { ...finished, totals: { ...finished.totals, stumbles: 88888 } });
      assert.ok(inside(plate, view), `${name}: ${JSON.stringify(plate)} em ${view.width}x${view.height}`);
      for (const line of lines) assert.ok(g.textWidth(line, big) <= view.width, `${name}: "${line}"`);
      const endOf = ({ y }, i) => (cells[i + 1]?.y > y ? cells[i + 1].y : plate.y + plate.height),
        boxes = cells.map((cell, i) => ({ ...cell, height: endOf(cell, i) - cell.y }));
      boxes.forEach((cell, i) =>
        boxes
          .slice(i + 1)
          .forEach((other) => assert.equal(overlap(cell, other), 0, `${name}: ${cell.label} e ${other.label}`)),
      );
    }
  });
});
