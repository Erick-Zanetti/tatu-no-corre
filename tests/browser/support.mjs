// Apoio para abrir o jogo num navegador de verdade, sem janela, sem som e com o relógio na mão do teste.
import assert from 'node:assert/strict';
import { chromium, firefox } from 'playwright-core';
import { SCREENS } from '../../tools/cam.mjs';

const HTML = new URL(process.env.GAME ?? '../../index.html', import.meta.url);
const deviceFor = ([width, height, deviceScaleFactor, touch = false]) => ({
  viewport: { width, height },
  deviceScaleFactor,
  ...(touch && { hasTouch: true, isMobile: true }),
});

export const inFirefox = process.env.BROWSER === 'firefox';

// BROWSER_PATH usa um navegador já instalado no lugar do que o Playwright baixa
let browser = null;
export const openBrowser = async () => {
  const executablePath = process.env.BROWSER_PATH;
  browser = await (inFirefox
    ? firefox.launch({ executablePath, firefoxUserPrefs: { 'media.volume_scale': '0.0' } })
    : chromium.launch({ executablePath, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] }));
};
export const closeBrowser = () => browser.close();

// "locale" é a língua do navegador, que o jogo segue até alguém escolher outra
const openGame = async (screen, { before, mockClock = true, locale = 'pt-BR' } = {}) => {
  const context = await browser.newContext({ locale, ...(SCREENS[screen] ? deviceFor(SCREENS[screen]) : screen) });
  const page = await context.newPage();
  page.setDefaultTimeout(5000); // o que travar falha logo
  const problems = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`exceção: ${error.message}`));
  if (mockClock) await page.clock.install({ time: 0 });
  if (before) await page.addInitScript(before);
  await page.goto(HTML.href);
  if (mockClock) await page.clock.pauseAt(120000); // daqui em diante o tempo só anda quando o teste manda
  return { page, problems, context };
};

// --- O que os testes fazem na página ---------------------------------------------------------------------------

export const FRAME = 17; // um quadro, em milissegundos
export const TABS = 2; // abas abertas ao mesmo tempo
export const session = async (device, run, options = {}) => {
  const opened = await openGame(device, options);
  try {
    await run(opened.page, opened);
    assert.deepEqual(
      opened.problems.filter((problem) => !(options.expected ?? /^$/).test(problem)),
      [],
      'console limpo',
    );
  } finally {
    await opened.context.close();
  }
};
export const read = (page) =>
  page.evaluate(() => {
    const { state, screen, index, paused, resume, stateTime, newRecord, profile, ui, world } = game,
      { hero } = world;
    return {
      state,
      screen,
      index,
      paused,
      resume,
      stateTime,
      newRecord,
      profile,
      ui,
      level: world.level.id,
      started: world.started,
      clock: world.clock,
      score: world.score,
      fire: world.fire?.x,
      x: hero.x,
      y: hero.y,
      vx: hero.vx,
      curled: isCurled(hero),
      grounded: hero.grounded,
      muted: sound.isMuted(),
    };
  });
export const button = (id) => `#overlay button[data-id="${id}"]`;
export const press = async (page, id) => {
  await page.click(button(id));
  await page.clock.runFor(FRAME);
};
export const begin = async (page, index = 0, milliseconds = 100) => {
  await page.evaluate((level) => beginRun(level), index);
  await page.clock.runFor(milliseconds);
};
export const place = (page, x, on = 'Infinity') =>
  page.evaluate(
    ([at, from]) => {
      const { world } = game,
        y = floorAt(world.ground, at, from === 'Infinity' ? Infinity : from);
      game = {
        ...game,
        world: {
          ...world,
          hero: { ...createHero(), x: at, y },
          camera: createCamera({ ...createHero(), x: at, y }, view, world.map),
        },
      };
    },
    [x, on],
  );
export const lose = async (page, wait = 1200) => {
  await page.evaluate(() => {
    if (game.state !== STATE.PLAYING) beginRun(0);
    game = {
      ...game,
      world: {
        ...game.world,
        started: true,
        hero: { ...game.world.hero, chances: 0 },
        fire: { x: game.world.hero.x - 20 },
      },
    };
  });
  await page.clock.runFor(400);
  assert.equal((await read(page)).state, 'GAME_OVER');
  if (wait) await page.clock.runFor(wait);
};
export const win = async (page, wait = 1500) => {
  // anda os últimos passos até o abrigo
  await place(
    page,
    await page.evaluate(() => game.world.level.exit.x - 60),
    await page.evaluate(() => game.world.level.exit.y + 20),
  );
  await page.keyboard.down('ArrowRight');
  await page.clock.runFor(900);
  await page.keyboard.up('ArrowRight');
  assert.equal((await read(page)).state, 'ESCAPED');
  if (wait) await page.clock.runFor(wait);
};
export const give = (page, profile) =>
  page.evaluate((extra) => {
    game = { ...game, profile: { ...game.profile, ...extra } };
  }, profile);
export const saved = (page) => page.evaluate(() => JSON.parse(localStorage.getItem(CONFIG.storage.profile)));
