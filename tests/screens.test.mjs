// Diagramação de todas as telas em muitos tamanhos: nada fora da tela, nenhum texto sobre outro e botões que cabem o dedo.
import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import { loadGame, seeded } from './support/load.mjs';

// Entra no lugar de drawText dentro do jogo: anota o texto, a posição e o tamanho, e depois escreve
const recordText = (frame, text, x, y, options = {}) => {
  const { zoom = 1, align = 'left', outline = COLOR.uiInk } = options;
  const width = textWidth(text, zoom);
  const left = Math.round(x - { left: 0, center: width / 2, right: width }[align]);
  const letters = [...text.toUpperCase()].filter((letter) => letter !== ' ' && !GLYPHS[letter]);
  const isShadow = options.color === COLOR.uiInk && outline;
  if (!isShadow) written.push({ text, zoom, outline, x: left, y, width, height: 7 * zoom, letters });
  printText(frame, text, x, y, options);
};

// Prepara o jogo para anotar tudo o que ocupa lugar na tela: textos, miniaturas e marcas de nível
const patch = (html) => {
  const [drawText] = html.match(/const drawText = \(frame[\s\S]*?\n};\n/);
  const recorder = `const written = [];\nconst drawText = ${recordText};\n`;
  return html
    .replace(drawText, () => drawText.replace('const drawText =', 'const printText =') + recorder)
    .replace(
      /const drawThumb = \(frame, area, .*? => \{\n/,
      (start) => `${start}  written.push({ text: 'MINIATURA', ...area, letters: [] });\n`,
    )
    .replace(
      /const drawPips = \([^)]*\) =>\s/,
      (start) =>
        `${start}written.push({ text: 'nível', x, y, width: 48 * zoom, height: (slim ? 2 : 7) * zoom, letters: [] }) && `,
    );
};

const g = loadGame(
  [
    'CONFIG',
    'STATE',
    'MODES',
    'SKILLS',
    'OUTFITS',
    'ACHIEVEMENTS',
    'EMPTY_PROFILE',
    'TIPS',
    'REACTIONS',
    'Raster',
    'written',
    'createView',
    'createGame',
    'startRun',
    'finishRun',
    'applyReaction',
    'createHero',
    'currentScreen',
    'drawWidget',
    'drawHud',
    'drawBanner',
    'drawTip',
    'textWidth',
    'titleLayout',
    'SPRITES',
    'GLYPHS',
    'advanceOf',
    'OUTLINE',
  ],
  { random: seeded(3), patch },
);
const { STATE, EMPTY_PROFILE } = g;

const SIZES = {
  // janela em CSS, densidade, toque e entalhes (cima, direita, baixo, esquerda, em pixels de CSS)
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
const viewFor = ([width, height, ratio, touch = false, insets = [0, 0, 0, 0]]) => {
  const bare = g.createView(Math.round(width * ratio), Math.round(height * ratio), ratio, { touch }),
    [top, right, bottom, left] = insets.map((value) => Math.ceil(value / bare.unit));
  return g.createView(Math.round(width * ratio), Math.round(height * ratio), ratio, {
    touch,
    insets: { top, right, bottom, left },
  });
};

const overlap = (a, b) =>
  Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) *
  Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y));
const inside = (box, { width, height }) =>
  box.x >= -1 && box.y >= -1 && box.x + box.width <= width + 1 && box.y + box.height <= height + 1;
const blank = ({ width, height }) =>
  new Proxy(
    { width, height, pixels: new Uint8Array(1) },
    { get: (target, key) => (key in target ? target[key] : () => {}) },
  ); // tela de mentira: só interessa onde os textos caem
const show = ({ text, x, y, width, height }) => `"${text}" (${x},${y} ${width}x${height})`;

// Pixels de um texto que somem embaixo do contorno do que foi escrito depois, contando acentos e cedilhas
const inkOf = ({ text, x, y, zoom }) => {
  let left = x;
  const ink = [];
  for (const letter of text.toUpperCase()) {
    const glyph = g.GLYPHS[letter];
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
  if (game.state === STATE.MENU && game.screen === 'title') {
    g.drawHud(frame, view, game, 0.1);
    const { top } = g.titleLayout(view),
      { logo } = g.SPRITES;
    g.written.push({
      text: 'LETREIRO',
      x: Math.round((view.width - logo.width) / 2) + 14,
      y: top,
      width: logo.width - 14,
      height: logo.height,
      letters: [],
    });
  }
  screen.draw(frame);
  if (hud) {
    g.drawHud(frame, view, game, 0.1);
    g.drawBanner(frame, view, game.effects);
    g.drawTip(frame, view, game);
  }
  const texts = [...g.written],
    missing = new Set(texts.flatMap(({ letters }) => letters));
  if (missing.size) problems.push(`letras sem desenho: ${[...missing].join('')}`);
  for (const text of texts) if (!inside(text, view)) problems.push(`texto fora da tela: ${show(text)}`);
  texts.forEach((a, i) =>
    texts.slice(i + 1).forEach((b) => {
      if (overlap(a, b) || erased(a, b) > 1) problems.push(`texto sobre texto: ${show(a)} e ${show(b)}`);
    }),
  );
  const buttons = screen.buttons.filter(({ area }) => area),
    hit = ({ area, tight }) => {
      const smallest = tight ? 0 : 44 / view.unit,
        width = Math.max(smallest, area.width),
        height = Math.max(smallest, area.height);
      return { x: area.x + (area.width - width) / 2, y: area.y + (area.height - height) / 2, width, height };
    };
  for (const button of buttons) {
    if (!inside(button.area, view)) problems.push(`botão fora da tela: ${button.id} ${JSON.stringify(button.area)}`);
    if (button.tight && view.touch && Math.min(button.area.width, button.area.height) * view.unit < 24)
      problems.push(`alvo menor que os 24 px da WCAG 2.2: ${button.id} ${JSON.stringify(button.area)}`);
    const { panel } = screen;
    if (
      panel &&
      button.area.y >= panel.y &&
      (button.area.x < panel.x || button.area.x + button.area.width > panel.x + panel.width)
    )
      problems.push(`botão passa da moldura: ${button.id} ${JSON.stringify(button.area)}`);
    if (!button.label) problems.push(`botão sem nome para o leitor de tela: ${button.id}`);
    g.written.length = 0;
    if (!button.paint) g.drawWidget(frame, button, view.zoom);
    for (const text of g.written)
      if (
        text.x < button.area.x + 1 ||
        text.x + text.width > button.area.x + button.area.width - 1 ||
        text.height > button.area.height
      )
        problems.push(`texto vaza do botão ${button.id}: ${show(text)} em ${JSON.stringify(button.area)}`);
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
  const report = Object.entries(SIZES).flatMap(([name, size]) => {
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

const numbers = (value) => Object.fromEntries(g.ACHIEVEMENTS.map(({ stat }) => [stat, value]));
const veteran = {
  ...EMPTY_PROFILE,
  pequis: 88888,
  skills: Object.fromEntries(g.SKILLS.map(({ id }, i) => [id, i])),
  totals: numbers(999),
  bests: numbers(499),
  highScores: Object.fromEntries(g.MODES.map(({ id }) => [id, 88888])),
};
const master = {
  ...veteran,
  skills: Object.fromEntries(g.SKILLS.map(({ id }) => [id, 5])),
  done: g.ACHIEVEMENTS.map(({ id }) => id),
  owned: Object.entries(g.OUTFITS).flatMap(([slot, items]) => Object.keys(items).map((id) => `${slot}:${id}`)),
};
const PROFILES = [EMPTY_PROFILE, veteran, master];
const menu = (view, profile, screen, ui = {}) => {
  const game = g.createGame(view, profile);
  return { ...game, screen, time: 100, ui: { ...game.ui, ...ui } };
};

describe('telas em todos os tamanhos', { concurrency: true }, () => {
  test('título, com o convite e com a explicação de cada modo', () =>
    everywhere((view) =>
      PROFILES.flatMap((profile) =>
        g.MODES.flatMap(({ id }) =>
          [-10, 99].map((modeAt) => [`título ${id}`, menu(view, { ...profile, mode: id }, 'title', { modeAt })]),
        ),
      ),
    ));
  test('habilidades, do zero ao máximo', () =>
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
  test('fim de jogo, com placar pequeno, enorme e recorde novo', () =>
    everywhere((view) =>
      PROFILES.flatMap((profile) =>
        [
          [7, {}],
          [88888, { worm: 888, birdie: 888, egg: 888, bigEgg: 8 }],
        ].flatMap(([score, tally]) =>
          [true, false].map((newRecord) => {
            const game = g.startRun(g.createGame(view, profile), view);
            return [
              `fim ${score}`,
              {
                ...g.finishRun({ ...game, world: { ...game.world, score, tally, stage: 28, pequis: 888 } }),
                newRecord,
                stateTime: 3,
              },
              { hud: true },
            ];
          }),
        ),
      ),
    ));
  test('corrida, com placar cheio, avisos e dicas, e a pausa', () =>
    everywhere((view) => {
      const game = g.startRun(g.createGame(view, veteran), view),
        world = { ...game.world, score: 88888, pequis: 888, hero: { ...game.world.hero, chances: 3 } },
        full = { ...game, world, stateTime: 5, effects: { ...game.effects, scorePop: 0 } };
      const samples = {
        treat: { treat: 'bigEgg', at: { x: 0, y: 0 }, points: 50 },
        smash: { at: { x: 0, y: 0 } },
        ember: { at: { x: 0, y: 0 } },
        vereda: { stage: 28 },
        achievement: { name: 'ROTA DAS VEREDAS' },
      };
      const banners = Object.keys(g.REACTIONS)
        .map((type) => [type, g.applyReaction(full.effects, { type, ...samples[type] }, g.createHero())])
        .filter(([, { banner }]) => banner)
        .map(([type, effects]) => [
          `aviso ${type}`,
          { ...full, effects: { ...effects, banner: { ...effects.banner, age: 0.5 } } },
          { hud: true },
        ]);
      return [['corrida', full, { hud: true }], ...banners, ['pausa', { ...full, paused: true }, { hud: true }]];
    }));
});

test('com peças novas no guarda-roupa, cada uma ganha lugar sem cobrir as outras', () => {
  const extra = (html) =>
    html.replace(
      /(const (?:SHELL_COLORS|NECKS|HATS) = deepFreeze\(\{\n)/g,
      (start) => `${start}  novaUm: { name: 'NOVA UM', price: 60 },\n  novaDois: { name: 'NOVA DOIS', price: 60 },\n`,
    );
  const more = loadGame(['OUTFITS', 'EMPTY_PROFILE', 'createView', 'createGame', 'currentScreen'], {
      random: seeded(3),
      patch: extra,
    }),
    sizes = Object.values(more.OUTFITS).map((items) => Object.keys(items).length);
  assert.ok(Math.max(...sizes) >= 12, sizes.join(' '));
  for (const [name, size] of Object.entries(SIZES)) {
    const view = viewFor(size),
      game = more.createGame(view, more.EMPTY_PROFILE);
    for (const slot of ['color', 'neck', 'hat']) {
      const { buttons } = more.currentScreen({
          view,
          game: { ...game, screen: 'wardrobe', ui: { ...game.ui, slot } },
          clock: 0,
          muted: false,
          held: {},
        }),
        areas = buttons.filter(({ id, area }) => area && /^(color|neck|hat)-/.test(id));
      areas.forEach((a, i) => {
        assert.ok(inside(a.area, view), `${name}: ${a.id} fora da tela`);
        areas.slice(i + 1).forEach((b) => assert.equal(overlap(a.area, b.area), 0, `${name}: ${a.id} sobre ${b.id}`));
      });
      const rows = new Map();
      for (const { id, area } of areas) {
        const list = id.split('-')[0];
        rows.set(list, {
          top: Math.min(rows.get(list)?.top ?? 1e9, area.y),
          bottom: Math.max(rows.get(list)?.bottom ?? 0, area.y + area.height),
        });
      }
      const lists = [...rows.values()].sort((a, b) => a.top - b.top);
      lists
        .slice(1)
        .forEach(({ top }, i) =>
          assert.ok(top - lists[i].bottom >= 7 * view.zoom, `${name}: a lista ${i + 1} encosta no título da seguinte`),
        );
    }
  }
});

test('as dicas cabem na tela e usam letras que existem', () => {
  for (const size of Object.values(SIZES)) {
    const view = viewFor(size);
    g.written.length = 0;
    const longest = Math.max(...g.TIPS.map(({ text, keys }) => g.textWidth(view.touch ? text : `${keys} ${text}`, 1)));
    assert.ok(longest < view.width - 16, `${view.width}`);
  }
});
