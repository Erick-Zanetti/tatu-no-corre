// Apoio para abrir o jogo num navegador de verdade, sem janela, sem som e com o relógio na mão do teste.
import { chromium, firefox } from 'playwright-core';
import { HTML_PATH } from '../support/load.mjs';
import { SCREENS } from '../support/play.mjs';

const deviceFor = ([width, height, deviceScaleFactor, touch = false]) => ({
  viewport: { width, height },
  deviceScaleFactor,
  ...(touch && { hasTouch: true, isMobile: true }),
});

export const inFirefox = process.env.BROWSER === 'firefox';

// BROWSER_PATH usa um navegador já instalado no lugar do que o Playwright baixa
export const openBrowser = () => {
  const executablePath = process.env.BROWSER_PATH;
  return inFirefox
    ? firefox.launch({ executablePath, firefoxUserPrefs: { 'media.volume_scale': '0.0' } })
    : chromium.launch({ executablePath, args: ['--mute-audio', '--autoplay-policy=no-user-gesture-required'] });
};

export const openGame = async (browser, screen, { before, mockClock = true, paintAll = true } = {}) => {
  const context = await browser.newContext(SCREENS[screen] ? deviceFor(SCREENS[screen]) : screen);
  const page = await context.newPage();
  page.setDefaultTimeout(5000); // o que travar falha logo
  const problems = [];
  page.on('console', (message) => {
    if (['error', 'warning'].includes(message.type())) problems.push(`${message.type()}: ${message.text()}`);
  });
  page.on('pageerror', (error) => problems.push(`exceção: ${error.message}`));
  if (mockClock) await page.clock.install({ time: 0 });
  if (before) await page.addInitScript(before);
  await page.goto(HTML_PATH.href);
  if (mockClock) await page.clock.pauseAt(120000); // daqui em diante o tempo só anda quando o teste manda
  if (paintAll)
    await page.evaluate(() => {
      while (paintNextLayer());
    });
  return { page, problems, context };
};
