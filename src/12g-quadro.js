// --- Qual tela mostrar ---------------------------------------------------------------------------------

// Botões de toque da fuga, embaixo do chão: as setas à esquerda, rolar e pular à direita
const PADS = deepFreeze([
  { id: 'left', label: 'Andar para a esquerda', icon: 'iconLeft' },
  { id: 'right', label: 'Andar para a direita', icon: 'iconRight' },
  { id: 'roll', label: 'Rolar', icon: 'iconRoll' },
  { id: 'jump', label: 'Pular', icon: 'iconJump' },
]);
const touchPads = (view, held) => {
  if (!view.touch) return [];
  const { width, height, insets, portrait, zoom, groundY } = view, room = height - insets.bottom - groundY, gap = 8;
  const side = portrait ? 12 : 10, wide = width - insets.left - insets.right - side * 2;
  const pad = portrait
    ? { width: Math.floor((wide - gap * 3) / 4), height: Math.min(96, Math.round(room * 0.46)) }
    : { width: Math.min(58 * zoom, Math.floor(wide / 5.5)), height: Math.min(36 * zoom, Math.max(22 * zoom, room - 14)) };
  const y = height - insets.bottom - pad.height - (portrait ? Math.round((room - pad.height) * 0.25) : 6);
  const left = insets.left + side, right = width - insets.right - side;
  const at = [left, left + pad.width + gap, right - pad.width * 2 - gap, right - pad.width];
  // com o celular deitado, o terreno passa por trás deles
  return PADS.map((item, i) => ({ ...item, zoom: zoom + 1, down: held[item.id], hollow: !portrait, tight: true, area: { ...pad, x: at[i], y } }));
};

const runScreen = (view, game, clock, muted, held) => {
  if (game.paused) {
    const { buttons, draw } = pauseScreen(view, game, clock);
    return { buttons: [soundButton(view, muted), ...buttons], draw };
  }
  const pause = { id: 'pause', label: 'Pausar', pressed: false, icon: 'iconPause', style: null, action: { type: 'pause' }, area: pauseArea(view) };
  return { buttons: [soundButton(view, muted), pause, ...touchPads(view, held)], draw: () => {} };
};

const MENU_SCREENS = { title: titleScreen, map: mapScreen, skills: skillsScreen, wardrobe: wardrobeScreen, album: albumScreen, trophies: trophiesScreen };
// Por cima da tela inicial, do mapa ou da pausa
const OVER_SCREENS = {
  options: optionsScreen, erase: eraseScreen, tongues: tonguesScreen, ranking: rankingScreen, nickname: nicknameScreen, person: personScreen,
};
const END_SCREENS = { [STATE.ESCAPED]: completeScreen, [STATE.GAME_OVER]: gameOverScreen };

// O nome falado de cada botão, na língua de agora
const labelOf = ({ label, text = '' }) => (label ? say(label) : sentenceCase(say(text)));
const currentScreen = (scene) => {
  const { buttons, ...screen } = pickScreen(scene);
  return { ...screen, buttons: buttons.map((button) => ({ ...button, label: labelOf(button) })) };
};
const pickScreen = ({ view, game, clock, muted, held }) => {
  if (game.tuning) {
    const { buttons, draw } = OVER_SCREENS[game.tuning](view, game, clock);
    return { buttons: [soundButton(view, muted), ...buttons], draw, scene: (frame) => drawMapBehind(frame, view, game, clock) };
  }
  if (game.state === STATE.PLAYING) return runScreen(view, game, clock, muted, held);
  const screen = (END_SCREENS[game.state] ?? MENU_SCREENS[game.screen])(view, game, clock);
  if (game.state !== STATE.MENU) return { ...screen, buttons: [...screen.buttons, soundButton(view, muted)] };
  if (game.screen === 'title') return { ...screen, buttons: [...screen.buttons, ...cornerButtons(view), soundButton(view, muted)] };
  return screen; // nas outras telas, o canto é dos números
};

// --- O quadro completo -------------------------------------------------------------------------------

// O fundo da toca, pintado uma vez por tamanho de tela e altura do piso. No celular em pé, os filhotes e as conquistas têm o piso
// noutro lugar: por isso ficam guardadas as duas últimas pinturas, cada uma { raster, parts, done }, com quantas partes já fez
const burrows = new Map();
const burrowAt = (view, floorY) => {
  const key = [view.width, view.height, floorY].join();
  if (!burrows.has(key)) {
    if (burrows.size > 1) burrows.delete(burrows.keys().next().value);
    const raster = new Raster(view.width, view.height, COLOR.burrow);
    burrows.set(key, { raster, parts: burrowParts(raster, COLOR, { floorY }), done: 0 });
  }
  return { key, ...burrows.get(key) };
};
// Faz a próxima parte e devolve se havia alguma por fazer
const paintBurrowPart = (view, floorY) => {
  const { key, raster, parts, done } = burrowAt(view, floorY);
  if (done === parts.length) return false;
  parts[done]();
  burrows.set(key, { raster, parts, done: done + 1 });
  return true;
};
const burrowFor = (view, floorY) => {
  while (paintBurrowPart(view, floorY));
  return burrowAt(view, floorY).raster;
};

// O tatu em casa, em dobro, com a roupa que está sendo olhada. No guarda-roupa ele desfila: parado, correndo e enrolado
const modelPose = (screen, clock) => {
  const act = screen === 'wardrobe' ? clock % 7 : 0;
  if (act > 5.8) return cyclePose('roll', clock * 14);
  if (act > 2.6) return cyclePose('run', clock * 11);
  return idlePose(clock);
};

const drawDen = (frame, view, game, { floorY, top, clock }) => {
  frame.pixels.set(burrowFor(view, floorY ?? hiddenFloor(view)).pixels);
  frame.shade.fill(0);
  if (!floorY) return; // nas conquistas o painel ocupa tudo
  const sprites = dressedHero(lookOf(game));
  const zoom = floorY - top >= sprites.idle1.height * 2 - 8 ? 2 : 1;
  const sprite = enlarge(sprites[modelPose(game.screen, clock)], zoom);
  frame.blit(sprite, planBurrow({ width: view.width, height: view.height, floorY }).hero.x - sprite.width / 2, floorY - sprite.height + zoom);
};

const lookOf = ({ state, screen, ui, profile }) => (state === STATE.MENU && screen === 'wardrobe' ? ui.browse : profile.wearing);

// Atrás das placas a cena fica na penumbra: o que está no claro passa a usar as cores do primeiro escuro. "steps" é quanto
// escurecer, 0 ou 1. Devolve as cores de antes, para a interface, que não escurece
const dimColors = (steps) => {
  const light = colorTable.slice(0, 256);
  for (const veil of Object.values(TINT)) colorTable.copyWithin(veil * 256, (veil + steps) * 256, (veil + steps + 1) * 256);
  return light;
};

// A cena de cada momento: a toca, o mapa ou o mundo. Na pausa o mundo está parado: ela fica guardada, já pronta, e cada quadro só
// desenha a placa por cima
let stillScene = null; // { world, display, rgba }
const paintScene = ({ display, view, scenery, game, clock, screen }, { isDen, isMap }) => {
  const { frame, rgba } = display, { world, paused, tuning, state, stateTime } = game;
  if (paused && stillScene?.world === world && stillScene.display === display) {
    rgba.set(stillScene.rgba);
    frame.pixels.fill(0);
    return;
  }
  const turn = isDen ? 1 : turnOf(game), sheet = isMap ? planMap(view).area : { x: 0, y: 0, width: frame.width, height: frame.height };
  frame.isFlipped = turn < 0;
  if (isDen) drawDen(frame, view, game, { ...screen, clock });
  else if (isMap) screen.scene(frame);
  else drawWorld(frame, { view, scenery, game, clock });
  const isOver = state in END_SCREENS, isLate = stateTime > 0.5, light = dimColors(Number(Boolean(paused || tuning || (isOver && isLate))));
  developScene(display);
  turnScene(display, sheet, turn);
  frame.isFlipped = false;
  colorTable.set(light);
  stillScene = paused && isSceneryReady(world) ? { world, display, rgba: rgba.slice() } : null;
};

// Por cima da fuga: o placar e, no alto, uma fala por vez. Nas placas não aparece nada disso: os números estão nelas
const drawPlay = (frame, view, game, clock) => {
  if (game.state !== STATE.PLAYING || game.paused) return;
  drawHud(frame, view, game, clock);
  game.world.level.biome.over?.(frame, createStage(view, game)); // o que a chuva e o escuro não podem apagar
  if (game.scene) ARRIVAL.draw(frame, view, game);
  else if (openingOf(game)) drawOpening(frame, view, game);
  else if (game.effects.banner) drawNotice(frame, view, game);
  else if (game.resume <= 0) drawTip(frame, view, game);
  else drawText(frame, say('PREPARE-SE'), view.width / 2, view.groundY * 0.42, { align: 'center', zoom: view.zoom + 1, color: COLOR.uiMid });
};

// Fase nova: a cena se abre num círculo em volta do tatu, devagar perto dele e depressa no fim. A borda anda em degraus,
// como o resto dos desenhos
const IRIS_STEP = 4;
const drawIris = (frame, view, game) => {
  const { stateTime, world: { hero } } = game, { width, height } = frame, lens = createLens(view, game.world);
  const centerX = turned(Math.round(lens.column(hero.x)), view.width, isFlipped(game) ? -1 : 1), centerY = Math.round(lens.row(hero.y + 14));
  const reach = Math.hypot(Math.max(centerX, width - centerX), Math.max(centerY, height - centerY));
  const radius = 18 + reach * (stateTime / CONFIG.effects.openTime) ** 2;
  for (let y = 0; y < height; y += IRIS_STEP) {
    const away = y + IRIS_STEP / 2 - centerY, half = Math.round(Math.sqrt(Math.max(0, radius ** 2 - away ** 2)) / IRIS_STEP) * IRIS_STEP;
    frame.rect(0, y, centerX - half, IRIS_STEP, COLOR.ink);
    frame.rect(centerX + half, y, width, IRIS_STEP, COLOR.ink);
  }
};
const isOpening = ({ state, opens, stateTime }) => state === STATE.PLAYING && opens && stateTime < CONFIG.effects.openTime && !REDUCED_MOTION;

// Com o menu ou a placa parados, adianta o que pesa nas outras telas, um pedaço de cada por quadro: assim elas abrem na hora
const readyMenus = (view, game) => {
  readyJourney(view, game);
  if (isSceneryReady(game.world)) denFloors(view).some((floorY) => paintBurrowPart(view, floorY)) || readyThumb();
};

const drawFrame = ({ display, view, scenery, game, clock, screen, focusedId }) => {
  const { frame } = display, isMenu = game.state === STATE.MENU, isMap = isMenu && game.screen === 'map';
  const isDen = isMenu && !isMap && game.screen !== 'title';
  const isRunning = game.state === STATE.PLAYING && !game.paused;
  const isIndoors = isDen || isMap; // a toca e o mapa têm sempre a mesma luz, venha o tatu de que fase vier
  const paintColors = () => updateColorTable(isIndoors ? 0 : colorPhase(game.sky.phase), {
    flash: isIndoors ? 0 : flashOf(game),
    danger: isIndoors ? 0 : sceneDanger(game), clock, night: nightness(game.sky.phase), ramp: game.world.level.biome.heat,
  });
  wearColors(lookOf(game), isMap ? MAP_BIOME : isDen ? BIOMA_CAMPO : game.world.level.biome);
  paintColors();
  paintScene({ display, view, scenery, game, clock, screen }, { isDen, isMap });
  if (isMap) { // o cartão mostra os ovos da fase escolhida, que têm as cores do lugar dela
    wearColors(lookOf(game), levelAt(game.ui.level).biome);
    paintColors();
  }

  // Daqui em diante é a interface, numa folha limpa por cima da cena
  const known = swatches.length;
  if (isOpening(game)) drawIris(frame, view, game);
  if (!isMenu) drawPlay(frame, view, game, clock);
  screen.draw(frame);
  screen.buttons.forEach((button) => {
    if (button.paint) button.paint(frame);
    else drawWidget(frame, button, view.zoom);
    if (button.id === focusedId) outlineBox(frame, inflate(button.area, 2), COLOR.uiMid);
  });
  if (swatches.length !== known) paintColors(); // o guarda-roupa acabou de pedir cores novas
  present(display);
  if (!isMap && !isRunning && game.stateTime > 1.5) readyMenus(view, game);
};

