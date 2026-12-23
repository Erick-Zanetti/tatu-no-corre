/* =====================================================================================================
   14. LAÇO PRINCIPAL
   ===================================================================================================== */

let view, display, scenery;

// Lê o entalhe da tela do celular (safe area), que o CSS coloca como padding do palco
const readInsets = (pixelRatio, scale) => {
  const style = window.getComputedStyle(document.getElementById('stage'));
  const toGame = (value) => Math.ceil(((Number.parseFloat(value) || 0) * pixelRatio) / scale);
  return {
    top: toGame(style.paddingTop),
    right: toGame(style.paddingRight),
    bottom: toGame(style.paddingBottom),
    left: toGame(style.paddingLeft),
  };
};

const isFingerFirst = () => window.matchMedia?.('(pointer: coarse)').matches ?? false; // celular e tablet

// Recalcula tudo o que depende do tamanho da janela
const applyView = ({ touch = view.touch, pad = view.pad } = {}) => {
  const pixelRatio = window.devicePixelRatio || 1;
  // página aberta escondida mede zero: usa um tamanho provisório, e o "resize" corrige quando ela aparece
  const width = Math.round(window.innerWidth * pixelRatio) || CONFIG.view.idealWidth;
  const height = Math.round(window.innerHeight * pixelRatio) || CONFIG.view.minHeight;
  view = createView(width, height, pixelRatio, { touch, pad, insets: readInsets(pixelRatio, pickScale(width, height, pixelRatio)) });
  display = createDisplay(view);
  scenery = createScenery(view, game.world.level.biome);
};

// Trocou de fase: o fundo passa a ser o do bioma dela
const syncScenery = () => {
  const { biome } = game.world.level;
  if (scenery.biome !== biome) scenery = createScenery(view, biome);
};

const announce = (message) => {
  document.getElementById('announcer').textContent = message;
};

// Efeitos colaterais de cada acontecimento: som, partículas e, quando o fogo alcança ou ele chega ao abrigo, o fim da fuga
const react = (event) => {
  const { sound: effect } = REACTIONS[event.type];
  game = { ...game, effects: applyReaction(game.effects, event, game.world.hero) };
  const name = typeof effect === 'function' ? effect({ event }) : effect;
  if (name) sound.play(name);
  rumble(event);
  if (event.type === 'secret') announce(say('Ovo secreto: {name}. Leve até o abrigo.', event.egg));
  if (event.type === 'caught') endRun();
  if (event.type === 'escaped') completeLevel();
  if (event.type === 'door') enterDoor(event.to);
  if (event.type === 'arrived') rememberArrival();
};

// Viu a chegada ao refúgio: dali em diante, entra nele direto
const rememberArrival = () => {
  const isFirst = !game.profile.arrived;
  game = { ...game, profile: { ...game.profile, arrived: true, homed: FILA_REFUGIO.homedOf(game.profile) } };
  saveProfile(game.profile);
  if (isFirst) react({ type: 'turnable' });
};

// Outra aba salvou o progresso: esta passa a contar com ele, senão o apagaria ao salvar o dela
const followOtherTabs = () => window.addEventListener('storage', ({ key, newValue }) => {
  if (key === CONFIG.storage.profile && newValue) game = { ...game, profile: readProfile() };
});

// Entrega os prêmios do que acabou de ser batido e devolve o que foi anunciado ao leitor de tela. "run" é o que ainda não
// está somado no progresso
const celebrateAchievements = (run) => {
  const earned = newAchievements(game.profile, run);
  if (!earned.length) return '';
  game = { ...game, profile: earned.reduce(grantAchievement, game.profile) };
  saveProfile(game.profile);
  earned.forEach(({ name }) => react({ type: 'achievement', name }));
  const message = earned.map((goal) => `${say('Conquista: {name}.', goal)} `).join('');
  announce(message);
  return message;
};

const endRun = () => {
  game = finishRun(game);
  const prizes = celebrateAchievements({});
  saveProfile(game.profile);
  sound.play('gameOver');
  const told = say(game.world.level.caught ?? 'O fogo alcançou o tatu.');
  announce(`${prizes}${told} ${say(view.touch ? 'Toque em Tentar de novo.' : 'Pressione R para tentar de novo.')}`);
};

// A fuga entra no caderno das melhores
const keepInBook = (at) => {
  const { id, run } = runFrom(game.world, game.profile, at);
  game = { ...game, book: noteRun(game.book, id, run), ranking: { ...game.ranking, latest: at } };
  saveBook(game.book);
};

const completeLevel = () => {
  game = finishLevel(game);
  if (game.ghost.isFastest) ghostShelf.write(game.world.level.id, game.world.mode.id, game.ghost.trail);
  const tape = packTape(game.tape, game.world);
  tapeShelf.keep(tape);
  mailRun(tape);
  keepInBook(Date.now());
  const prizes = celebrateAchievements({}), { level, score } = game.world, saved = countEggs(levelRecord(game.profile, level.id).eggs);
  saveProfile(game.profile);
  sound.play(game.newRecord || game.newEggs.length ? 'record' : 'vereda');
  const told = say('Fase completa: {name}. {score} pontos. Ovos secretos: {saved} de {most}.', { name: level.name, score, saved, most: EGGS_PER_LEVEL });
  announce(`${prizes}${told} ${say(view.touch ? 'Toque para ir à próxima.' : 'Pressione Enter para ir à próxima.')}`);
};

const enterDoor = (to) => {
  game = leaveByDoor(game, to);
  saveProfile(game.profile);
  beginRun(stageIndex(to));
};

// O jogo só anda em passos inteiros, todos iguais. "owed" é o tempo que já passou e ainda não completou um
const ALMOST = 0.0002; // o relógio do navegador balança um pouco: um passo que quase se completou já conta
let owed = 0;

const advance = (elapsed) => {
  if (game.paused) owed = 0;
  else owed += elapsed;
  for (; owed >= CONFIG.time.step - ALMOST; owed -= CONFIG.time.step) {
    const { game: next, events } = stepGame(game, readInput(), view, CONFIG.time.step);
    if (game.resume <= 0 || game.resume > CONFIG.jump.buffer) clearPresses(); // no fim do respiro, o pulo fica guardado
    game = next;
    events.forEach(react);
    if (isWaiting(game)) { owed = 0; break; } // passou por uma porta: o que sobrou deste quadro não vale na fase nova
  }
  if (game.state === STATE.PLAYING) celebrateAchievements(game.world.tally);
};

// O pedaço de passo que falta é só mostrado, sem valer: em telas de 144 ou 240 Hz o movimento continua liso
const glimpse = () => {
  if (game.state !== STATE.PLAYING || game.paused || game.resume > 0 || owed < ALMOST * 2) return game;
  const given = { ...ARRIVAL.inputOf(game, readInput()), jumpPressed: false, rollPressed: false };
  return { ...game, world: stepWorld(game.world, given, view, owed).world };
};

// A cor da página e da barra do navegador acompanha o topo do céu, em passos largos para não pesar
let shownSky = '';
const syncPageColor = () => {
  const step = Math.round(colorPhase(game.sky.phase) * 12), key = `${step}/${game.world.level.id}`;
  if (key === shownSky) return;
  shownSky = key;
  const tone = mixTones(activePalette[COLOR.sky0 - 1], step / 12).map(Math.round);
  const color = `rgb(${tone.join(', ')})`;
  document.body.style.background = color;
  document.getElementById('theme-color').setAttribute('content', color);
};

// Enquanto ninguém joga, a fase que vem vai sendo feita, um desenho por quadro, para abrir na hora. Com a placa de fase completa parada na
// tela é a próxima: o mapa, os fundos e as peças grandes dela. No mapa é a do cartão aberto, que já é a do cenário (veja settleMap)
const prepared = new Set();
const prepareNext = () => {
  if (game.state === STATE.MENU && game.screen === 'map') { paintNextPiece(game.world.level); return; }
  if (game.state !== STATE.ESCAPED || game.stateTime < CONFIG.escape.prepareAt) return;
  const index = stageAfter(game.profile, game.index), next = levelAt(index);
  if (paintNextPicture(next.biome)) return;
  if (prepared.has(next.id)) { paintNextPiece(next); return; }
  prepared.add(next.id);
  freshWorld(game.profile, index, view); // o mapa e os desenhos que ele usa ficam guardados
};

// Pinta o que falta do cenário e devolve se ainda faltava alguma coisa. É uma peça por quadro; com a cena fechada, em que quem joga
// está esperando, vai uma atrás da outra até gastar o quadro
const FRAME_SHARE = 10; // milésimos de segundo
const paintScenery = () => {
  const { level } = game.world, start = performance.now(), isClosed = isWaiting(game);
  const paintNext = () => paintNextPicture(level.biome) || (isClosed && paintNextPiece(level, { isHurried: true }));
  let isPainting = paintNext();
  while (isPainting && isClosed && performance.now() - start < FRAME_SHARE) isPainting = paintNext();
  return isPainting;
};

let previousTime = null;

const tick = (now) => {
  requestAnimationFrame(tick); // primeiro, para um erro num quadro não congelar o jogo inteiro
  if ((window.devicePixelRatio || 1) !== view.pixelRatio) applyView(); // mudar de monitor pode trocar a densidade sem avisar
  const clock = now / 1000, since = previousTime === null ? 0 : (now - previousTime) / 1000, elapsed = Math.min(since, CONFIG.time.maxFrame);
  previousTime = now;
  if (since > CONFIG.time.absence && !isWaiting(game)) stepAway(); // o computador dormiu, e nem sempre a página fica sabendo
  keepToday();
  readJoystick(clock);
  // fase nova com fundo por pintar: a cena espera fechada em volta do tatu, e o tempo não anda
  const isPainting = paintScenery();
  if (!isPainting) prepareNext();
  if (!isPainting || !isWaiting(game)) advance(elapsed);
  followRanking();
  sound.follow(() => hearGame(game)); // o que se ouve agora: o lugar, a música, o fogo e o que faz barulho em volta do tatu

  const held = Object.fromEntries(PADS.map(({ id }) => [id, isHeld(id)]));
  const screen = currentScreen({ view, game, clock, muted: sound.isMuted(), held });
  drawFrame({ display, view, scenery, game: glimpse(), clock, screen, focusedId: document.activeElement?.dataset?.id });
  syncButtons(screen);
  syncPageColor();
};

// Ícone da aba: a própria bola do tatu
const setFavicon = () => {
  const sprite = dressedHero(EMPTY_PROFILE.wearing).roll1;
  const size = Math.max(sprite.width, sprite.height);
  const square = new Raster(size, size);
  square.blit(sprite, 0, Math.floor((size - sprite.height) / 2));
  const icon = document.createElement('canvas');
  icon.width = icon.height = size;
  const brush = icon.getContext('2d');
  const image = brush.createImageData(size, size);
  const rgba = new Uint32Array(image.data.buffer);
  square.pixels.forEach((color, i) => {
    if (color) rgba[i] = colorTable[color];
  });
  brush.putImageData(image, 0, 0);
  const link = document.createElement('link');
  link.rel = 'icon';
  link.href = icon.toDataURL();
  document.head.appendChild(link);
};

const sound = createAudio(storage.read(CONFIG.storage.muted, '0') === '1');

// A primeira medida da tela precisa da fase, e a fase, da medida: começa com uma provisória
view = createView(CONFIG.view.idealWidth, CONFIG.view.minHeight, 1, { touch: isFingerFirst() });
let game = createGame(view, readProfile());
applyView();
game = { ...createGame(view, game.profile), options: readOptions(), book: readBook(), player: readPlayer() };
useOptions(game.options);

connectControls();
sendRuns(); // o que ficou na fila da última vez
followOtherTabs();
updateColorTable(0);
// A primeira labareda é a mais demorada: acende uma fora da tela, antes da largada
drawFire(new Raster(view.width, view.height), {
  time: 0,
  edge: view.width / 2,
  scroll: 0,
  groundAt: () => view.groundY,
  C: COLOR,
});
setFavicon();
requestAnimationFrame(tick);
