
/* =====================================================================================================
   13. CONTROLES: teclado, mouse, toque e leitor de tela
   ===================================================================================================== */

// "pressed" são os comandos apertados desde o último passo da simulação; "held", o que ainda está apertado, na ordem em que
// foi: [{ command, source }], em que "source" é a tecla ou o dedo
const NO_INPUT = Object.freeze({ pressed: [], held: [] });
let input = NO_INPUT;

const isHeld = (command) => input.held.some((item) => item.command === command);
const readInput = () => {
  const side = input.held.findLast(({ command }) => command === 'left' || command === 'right')?.command; // com as duas setas, vale a última
  return {
    move: (side === 'left' ? -1 : side === 'right' ? 1 : 0) * (isFlipped(game) ? -1 : 1) || 0, // ao avesso, a direita da tela é a esquerda do mundo
    jumpPressed: input.pressed.includes('jump'), jumpHeld: isHeld('jump'),
    rollPressed: input.pressed.includes('roll'), rollHeld: isHeld('roll'),
  };
};

// A chegada ao refúgio passa sozinha, e qualquer tecla pula. Devolve se ela ainda segura o tatu
const skipScene = () => {
  if (!isRunning() || !ARRIVAL.isBusy(game)) return false;
  game = ARRIVAL.skip(game);
  return true;
};

const press = (command, source) => {
  if (skipScene() && (command === 'jump' || command === 'roll')) return; // quem pula a cena com o pulo não sai pulando
  input = { pressed: [...input.pressed, command], held: [...input.held.filter((item) => item.source !== source), { command, source }] };
};
const release = (source) => { input = { ...input, held: input.held.filter((item) => item.source !== source) }; };
const clearPresses = () => { if (input.pressed.length) input = { ...input, pressed: [] }; };

// O que está na mão: teclas, dedo ou controle ("pad"). A tela mostra os botões do que foi usado por último
const holdWith = ({ touch = view.touch, pad = null } = {}) => {
  if (touch !== view.touch) applyView({ touch, pad });
  else if (pad !== view.pad) view = Object.freeze({ ...view, pad });
};

// --- Comandos ---------------------------------------------------------------------------------------

// Um botão que continua na tela, como o do som, guardaria o foco, e o espaço o apertaria em vez de pular: quem entra na fuga o solta
const leaveButtons = () => focusedButton()?.blur();

// Pausar soa mais grave que voltar. Quem foi para outra janela não ouve nada: o som ficaria por cima do que ele foi fazer
const PAUSE_SOUND = Object.freeze({ name: 'click', pitch: 0.7 }), RESUME_SOUND = Object.freeze({ name: 'click', pitch: 1.1 });
const setPaused = (paused, { isQuiet = false } = {}) => {
  if (game.state !== STATE.PLAYING || game.paused === paused) return;
  clearPresses();
  if (!paused) leaveButtons();
  game = { ...game, paused, tuning: false, resume: paused ? 0 : CONFIG.pause.resumeDelay };
  if (!isQuiet) sound.play(paused ? PAUSE_SOUND : RESUME_SOUND);
  announce(say(paused ? 'Jogo pausado.' : 'Jogo retomado.'));
};

const beginRun = (index) => {
  const isLoaded = game.world.level === levelAt(index) && game.world.time === 0;
  clearPresses();
  leaveButtons();
  game = startRun(game, view, index);
  if (isLoaded) sound.play('start'); // o áudio só percebe a largada quando a fase muda ou o tempo dela volta atrás
  if (ARRIVAL.isDue(game.profile, index)) game = ARRIVAL.begin(game);
  syncScenery();
  react({ type: 'start' });
  const { line = '', caught } = game.world.level, name = stageName(index), story = game.scene ? ` ${ARRIVAL.tell(game.profile)}` : '';
  const hasFire = index !== LEVELS.length && !caught; // "caught": o que pega o tatu ali é outra coisa
  announce(hasFire ? say('{name}. O fogo só parte quando o tatu andar.', { name }) : `${name}. ${say(line)}${story}`);
};

const toggleSound = () => {
  sound.setMuted(!sound.isMuted());
  storage.write(CONFIG.storage.muted, sound.isMuted() ? '1' : '0');
  sound.play('toggle');
};

// A tela cheia, só onde o navegador deixa: dentro de outra página e no iPhone ele não deixa
const canFillScreen = () => Boolean(document.fullscreenEnabled);
const isScreenFull = () => Boolean(document.fullscreenElement);
const toggleFullScreen = async () => {
  if (!canFillScreen()) return;
  try {
    await (isScreenFull() ? document.exitFullscreen() : document.documentElement.requestFullscreen());
  } catch (error) {
    console.warn('O navegador não mudou a tela cheia:', error);
  }
};

// Tudo volta ao começo, menos os ajustes e quem o jogador é no ranking
const eraseProgress = () => {
  const { options, player } = game;
  ghostShelf.forget();
  tapeShelf.clear();
  if (outbox.length) setOutbox(NOTHING);
  saveBook({});
  saveProfile(EMPTY_PROFILE);
  game = { ...createGame(view, EMPTY_PROFILE), options, player };
  syncScenery();
  sound.play('click');
  announce(say('Progresso apagado.'));
};

// Pedidos dos botões que não são dos menus; todo o resto segue para reduceMenu
const COMMANDS = {
  sound: toggleSound,
  full: toggleFullScreen,
  erase: eraseProgress,
  pause: () => setPaused(!game.paused),
  play: () => { if (canEnter(game.profile, game.ui.level)) beginRun(game.ui.level); else dispatch({ type: 'refuse', id: 'play' }); },
  restart: () => beginRun(game.index),
  join: () => RANKING_COMMANDS.join(),
  leave: () => RANKING_COMMANDS.leave(),
  race: () => RANKING_COMMANDS.race(),
  report: () => RANKING_COMMANDS.report(),
  ranking: () => {
    const stage = Math.max(0, EGG_STAGES.indexOf(levelAt(game.ui.level)));
    game = { ...game, tuning: 'ranking', ranking: { ...lookAtBoard(game.ranking, { stage }), now: Date.now() } };
    sound.play('click');
  },
  next: () => beginRun(stageAfter(game.profile, game.index)),
};

// O que muda fora do jogo quando se mexe nos ajustes. A língua também vai para a página, para o navegador e o leitor de tela
const ABOUT = 'Tatu no Corre: um tatu-bola foge da queimada. As setas para os lados andam, espaço pula, seta para baixo rola.';
const useOptions = (options) => {
  sound.setMix(mixOf(options));
  speak(tongueOf(options));
  document.documentElement.lang = LANGUAGES[tongue].tag ?? tongue;
  canvas.setAttribute('aria-label', say(ABOUT));
};

// O dia não vira no meio de uma fuga: vale o do começo dela, o que o mapa mostrava
const keepToday = () => {
  const today = dayOf(Date.now());
  if (game.state !== STATE.PLAYING && game.today !== today) game = { ...game, today };
};

const dispatch = (action, { isQuiet = false } = {}) => {
  keepToday();
  if (COMMANDS[action.type]) {
    COMMANDS[action.type]();
    return;
  }
  const { game: next, sound: effect, focus } = reduceMenu(game, action, view);
  if (next.profile !== game.profile) saveProfile(next.profile);
  if (next.options !== game.options) { // o som do botão já sai no volume novo
    saveOptions(next.options);
    useOptions(next.options);
  }
  game = next;
  syncScenery();
  if (effect && !isQuiet) sound.play(effect);
  if (focus && isByKeys()) choose(focus);
};

// O OK do teclado: abre o mapa, começa a fase, volta da pausa, repete ou segue para a próxima
const confirm = () => {
  if (skipScene()) return;
  if (game.tuning) dispatch({ type: 'tuning', open: false });
  else if (game.paused) setPaused(false);
  else if (game.state === STATE.GAME_OVER && game.stateTime >= CONFIG.gameOver.restartLock) dispatch({ type: 'restart' });
  else if (game.state === STATE.ESCAPED && game.stateTime >= CONFIG.escape.lock) dispatch({ type: 'next' });
  else if (game.state === STATE.MENU && game.screen === 'title') dispatch({ type: 'open', screen: 'map' });
  else if (game.state === STATE.MENU && game.screen === 'map') dispatch({ type: 'play' });
};

const isRunning = () => game.state === STATE.PLAYING && !game.paused;
const steer = (command) => (source) => {
  if (isRunning()) press(command, source);
  else if (command === 'jump') confirm();
};
const commandRestart = () => { if (game.state !== STATE.MENU && !skipScene()) dispatch({ type: 'restart' }); }; // vale até no meio da fuga
const commandBack = () => {
  if (game.tuning) dispatch({ type: 'tuning', open: false });
  else if (game.state === STATE.PLAYING) setPaused(!game.paused);
  else if (game.state !== STATE.MENU) dispatch({ type: 'open', screen: 'map' });
  else if (game.screen !== 'title') dispatch({ type: 'open', screen: game.screen === 'map' ? 'title' : game.ui.home });
};

// --- O botão escolhido --------------------------------------------------------------------------------
// Com as teclas ou o controle na mão, há sempre um botão escolhido nos menus e nas placas: é o foco do navegador, que o Tab e o leitor
// de tela também movem. Cada tela diz por qual ele começa ("isFirst"). Com o mouse e o dedo não há nenhum, e na fuga também não: ali
// o espaço é o pulo

const FOCUS_SOUND = Object.freeze({ name: 'click', pitch: 1.5, gain: 0.45 });
const NOTHING_CHOSEN = Object.freeze({ place: '', id: null, heir: null, first: null });
let usesKeys = null; // null: ninguém mexeu em nada ainda, e no computador vale o teclado
let hovered = null; // o botão embaixo do mouse
let chosen = NOTHING_CHOSEN; // o do último quadro. "heir" é quem fica com o foco se ele sumir, e "first", o primeiro da tela
const exits = new Map(); // por que botão se saiu do título, da pausa ou de uma placa para outra: é nele que o foco volta

const isByKeys = () => Boolean(view.pad) || (usesKeys ?? !view.touch);
// Os que agora não fazem nada: o volume no máximo, a última página. Quem se apaga com o foco continua com ele, para o Enter seguinte
// não cair no vizinho; os outros ficam fora do caminho das setas
const idle = new Set();
const isIdle = (button) => idle.has(button.dataset.id) && button !== document.activeElement;
const buttonOf = (id) => [...overlay.children].find((button) => button.dataset.id === id && !isIdle(button));
const focusedButton = () => {
  const { activeElement: button } = document;
  return button?.parentNode === overlay && !button.disabled ? button : null;
};
const choose = (id) => {
  const button = buttonOf(id);
  if (!button) return;
  button.focus({ preventScroll: true });
  chosen = { ...chosen, id };
};

const placeOf = ({ state, screen, tuning, paused }) => (tuning || (state === STATE.MENU ? screen : paused ? 'pause' : state));
const EXITED = new Set(['title', 'pause']);
// As placas que se abrem por cima de outra: só quem volta de uma delas acha a de baixo como a deixou
const STACKS = Object.entries({ options: ['options', 'erase', 'tongues'], ranking: ['ranking', 'nickname', 'person'] });
const opensPlaque = ({ type, open } = {}) => type === 'pick' || (type === 'tuning' && open);
const TAB = /^tab-/; // a aba segue escolhida na tela que ela abre

// A direção que já vinha apertada no controle não anda na tela nova
const restDirections = () => {
  const { since } = joystick;
  joystick = { ...joystick, since: Object.fromEntries(Object.keys(since).map((command) => [command, Infinity])) };
};

// Quem deve estar em foco agora: quem já está, se a tela é a mesma; em tela nova, por onde se saiu dela ou o primeiro; e, se quem
// estava sumiu, o herdeiro dele
const pickChoice = (usable, { place, isNew, first }) => {
  const id = focusedButton()?.dataset.id, isSet = Boolean(id) && (!isNew || TAB.test(id));
  const find = (wanted) => usable.find((button) => button.id === wanted);
  return { isSet, button: find(isSet ? id : isNew ? exits.get(place) : chosen.heir) ?? find(first) };
};

// A cada quadro, com os botões já no lugar: põe o foco em tela nova, devolve o que se perdeu e avisa, com um toque, que ele mudou
const keepChoice = (buttons) => {
  const place = placeOf(game), isNew = place !== chosen.place;
  const usable = buttons.filter(({ id }) => buttonOf(id));
  const first = (usable.find(({ isFirst }) => isFirst) ?? usable.find(({ id }) => id === 'close'))?.id ?? null;
  if (isRunning() || !isByKeys()) {
    if (isRunning() && isNew) focusedButton()?.blur();
    if (isRunning()) exits.clear();
    chosen = { ...NOTHING_CHOSEN, place, first };
    return;
  }
  if (isNew) restDirections();
  STACKS.forEach(([under, stack]) => { if (!stack.includes(place)) exits.delete(under); });
  const { isSet, button } = pickChoice(usable, { place, isNew, first }), hasMoved = isSet && !isNew && button?.id !== chosen.id;
  chosen = { place, first, id: button?.id ?? null, heir: button?.heir ?? null };
  if (!button) return;
  if (!isSet) buttonOf(button.id)?.focus({ preventScroll: true });
  if (EXITED.has(place)) exits.set(place, button.id);
  if (hasMoved) sound.play(FOCUS_SOUND);
  if (button.peek && (hasMoved || !isSet)) dispatch(button.peek, { isQuiet: true });
};

// --- As setas nos menus ---------------------------------------------------------------------------------

const ARROWS = {
  ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1], KeyA: [-1, 0], KeyD: [1, 0], KeyW: [0, -1], KeyS: [0, 1],
};

// Botões que são uma escolha só, lado a lado: chegando de cima ou de baixo, cai-se no que está valendo
const GROUP = /^(tab|mode|slot|rank-[a-z]+)-/;
const siblingsOf = (id) => {
  const [prefix] = GROUP.exec(id) ?? [];
  return prefix ? [...overlay.children].filter((button) => button.dataset.id.startsWith(prefix)) : [];
};
const KNOB = /(less|more)$/; // os dois lados de um volume: com um apagado, no máximo ou no zero, cai-se no outro
const landingOn = (id) => {
  if (idle.has(id) && KNOB.test(id)) return id.replace(KNOB, (side) => (side === 'less' ? 'more' : 'less'));
  return siblingsOf(id).find((button) => button.getAttribute('aria-pressed') === 'true')?.dataset.id ?? id;
};

// O que os lados fazem além de passar o foco adiante. Cada um devolve se era com ele
const pressAndChoose = (id) => {
  const button = buttonOf(id);
  if (!button) return;
  pressButton(id);
  choose(id);
};
const SIDE_STEPS = [
  (id, step) => { // modos e abas mudam na hora
    const list = siblingsOf(id), at = list.findIndex((button) => button.dataset.id === id);
    if (at >= 0 && list[at + step]) pressAndChoose(list[at + step].dataset.id);
    return at >= 0;
  },
  (id, step) => { // no mapa, o tatuzinho anda pela trilha
    const isMap = placeOf(game) === 'map';
    if (isMap) dispatch({ type: 'lookLevel', level: stepOnMap(game.profile, game.ui.level, isFlipped(game) ? -step : step) });
    return isMap;
  },
  (id, step) => { // nos ajustes, o valor sobe e desce
    const { type, id: option } = actions.get(id) ?? {}, isTuning = placeOf(game) === 'options' && type === 'tune';
    if (!isTuning) return false;
    if (changeOption(game.options, option, step)[option] !== game.options[option]) dispatch({ type, id: option, step });
    choose(`${option}-${step < 0 ? 'less' : 'more'}`);
    return true;
  },
  (id, step) => { // as conquistas viram a página
    const isBook = placeOf(game) === 'trophies';
    if (isBook) pressAndChoose(step < 0 ? 'page-left' : 'page-right');
    return isBook;
  },
];

// No mapa, para cima e para baixo só há estes, nesta ordem, em qualquer arrumação do cartão
const MAP_LADDER = ['back', 'clue', 'ranking', 'mode-', 'flip', 'play'];
const climbMap = (id, step) => {
  const ids = [...overlay.children].map((button) => button.dataset.id);
  const rungs = MAP_LADDER.flatMap((prefix) => ids.find((name) => name.startsWith(prefix)) ?? []);
  const at = rungs.findIndex((rung) => rung === id || (GROUP.test(rung) && GROUP.test(id)));
  return rungs[at < 0 ? rungs.length - 1 : at + step];
};

// O botão mais próximo numa direção: conta o vão até ele e, valendo mais, quanto ele fica fora do caminho ("aside"). Para os lados, só
// vale quem está na mesma fileira
const SKIPPED = /^(level|about)-/; // áreas de toque que as setas já alcançam de outro jeito
const spanOf = ({ left, top, width, height }, isAcross) => (isAcross ? [left, left + width] : [top, top + height]);
const gapBetween = ([from, to], [start, end]) => Math.max(0, start - to, from - end);
const middleOf = ([from, to]) => (from + to) / 2;
const nearestTo = (from, [dx, dy]) => {
  const isAcross = dx !== 0, here = from.getBoundingClientRect(), [way, side] = [spanOf(here, isAcross), spanOf(here, !isAcross)];
  const isReachable = (button) => !SKIPPED.test(button.dataset.id) && (!isIdle(button) || KNOB.test(button.dataset.id));
  const others = [...overlay.children].filter((button) => button !== from && isReachable(button));
  const measured = others.map((button) => {
    const box = button.getBoundingClientRect(), [along, across] = [spanOf(box, isAcross), spanOf(box, !isAcross)];
    const ahead = (middleOf(along) - middleOf(way)) * (dx + dy), aside = gapBetween(side, across);
    // de uma linha larga, cai-se no que começa junto com ela
    const cost = gapBetween(way, along) + aside * 2.5 + Math.abs(across[0] - side[0]) * 0.1;
    return { button, cost, isAhead: ahead > 4 && (!isAcross || aside === 0) };
  });
  return measured.filter(({ isAhead }) => isAhead).sort((a, b) => a.cost - b.cost)[0]?.button.dataset.id;
};

// Sem ninguém escolhido, a seta só mostra o primeiro, que keepChoice põe em foco
const moveFocus = ([dx, dy]) => {
  const button = focusedButton(), id = button?.dataset.id;
  if (dx && SIDE_STEPS.some((stepAside) => stepAside(id, dx))) return;
  if (!id) return;
  // Da aba se entra na tela, e de COMPRAR se volta à peça
  const isEntering = TAB.test(id) && dy > 0, isGivingUp = id === 'buy' && dx + dy < 0;
  const usual = isEntering ? chosen.first : isGivingUp ? chosen.heir : nearestTo(button, [dx, dy]);
  const next = placeOf(game) === 'map' ? climbMap(id, dy) : usual;
  if (next) buttonOf(landingOn(next))?.focus({ preventScroll: true });
};

// Movimento usa a posição da tecla (vale para qualquer teclado); R, M, P e F usam a letra impressa nela
const COMMAND_BY_CODE = {
  ArrowLeft: steer('left'), KeyA: steer('left'), ArrowRight: steer('right'), KeyD: steer('right'),
  Space: steer('jump'), ArrowUp: steer('jump'), KeyW: steer('jump'), ArrowDown: steer('roll'), KeyS: steer('roll'),
  Enter: confirm, NumpadEnter: confirm, Escape: commandBack,
};
const HOLDABLE = new Set(['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD', 'ArrowDown', 'KeyS']);
const COMMAND_BY_LETTER = { r: commandRestart, m: toggleSound, p: () => setPaused(!game.paused), f: toggleFullScreen };
// Num teclado de outro alfabeto (russo, grego, coreano), essas letras não existem: vale o lugar delas
const letterOn = ({ key = '', code = '' }) => {
  const isForeign = key.length > 1 || (/\p{L}/u.test(key) && !/[a-z]/i.test(key));
  return isForeign && /^Key[A-Z]$/.test(code) ? code.at(-1).toLowerCase() : key.toLowerCase();
};

const PRESS_KEYS = new Set(['Space', 'Enter', 'NumpadEnter']);

// Na placa do apelido, as teclas das letras escrevem, e o Enter que vem depois delas já o manda. Devolve se a tecla era com ela
let isTyping = false;
const typeName = ({ key, code }) => {
  if (game.tuning !== 'nickname' || game.player) return false;
  const letter = key.toUpperCase(), isLetter = NAME_PATTERN.test(letter) && (code !== 'Space' || isTyping), isErasing = key === 'Backspace';
  if (isTyping && !isLetter && !isErasing && PRESS_KEYS.has(code)) {
    if (game.ranking.typed.trim().length >= RANKING.shortest) dispatch({ type: 'join' });
    return true;
  }
  isTyping = isLetter || (isTyping && isErasing);
  if (isLetter || isErasing) dispatch({ type: 'letter', letter: isErasing ? undefined : letter });
  return isLetter || isErasing;
};

// O que esta tecla faz agora, se fizer alguma coisa. "isBrowsing": é uma seta, e ela anda pelos botões
const commandFor = (event) => {
  const { code } = event, button = focusedButton(), way = isRunning() ? undefined : ARROWS[code];
  if (button && PRESS_KEYS.has(code)) return { command: () => pressButton(button.dataset.id), isBrowsing: false };
  // nas placas, a tecla do pulo também aperta o botão principal: tentar de novo não pede que se mude a mão de lugar
  const isLeap = way?.[1] < 0 && game.state !== STATE.MENU && !game.tuning && (!button || button.dataset.id === chosen.first);
  if (way && !isLeap) return { command: () => moveFocus(way), isBrowsing: true };
  return { command: COMMAND_BY_CODE[code] ?? COMMAND_BY_LETTER[letterOn(event)], isBrowsing: false };
};
let slide = { code: null, place: '' }; // a tecla apertada por último e onde: a seta que já vinha apertada não anda na tela nova

const onKeyDown = (event) => {
  if (event.ctrlKey || event.metaKey || event.altKey) return; // não atrapalha os atalhos do navegador
  if (typeName(event)) {
    event.preventDefault();
    sound.unlock();
    return;
  }
  holdWith();
  usesKeys = true;
  hovered = null;
  const { code, repeat } = event, { command, isBrowsing } = commandFor(event);
  if (!command) { if (!repeat) skipScene(); return; }
  event.preventDefault();
  sound.unlock();
  // quem já vinha segurando a seta quando a fase começou, ou quando a pausa acabou, segue andando sem ter de apertar de novo
  const isLate = repeat && isRunning() && HOLDABLE.has(code) && !input.held.some(({ source }) => source === code);
  if (!repeat) slide = { code, place: placeOf(game) };
  const isSliding = repeat && isBrowsing && slide.code === code && slide.place === placeOf(game);
  if (!repeat || isSliding || isLate) command(code);
};
const onKeyUp = (event) => {
  const { code, key } = event;
  if (code === 'Space' && focusedButton()) event.preventDefault(); // há navegador que aperta o botão em foco quando o espaço é solto
  if (key === 'Meta') input = NO_INPUT; // no Mac, com a Command apertada, a página não fica sabendo de quem soltou as outras teclas
  else release(code);
};

const PAD_IDS = new Set(PADS.map(({ id }) => id));

const onPointerDown = (event) => {
  sound.unlock();
  usesKeys = false;
  hovered = null; // a tela pode mudar: o botão que aparecer embaixo do mouse só se acende quando ele andar
  focusedButton()?.blur();
  holdWith({ touch: view.touch || event.pointerType === 'touch' });
  if (event.button !== 0) return;
  const source = `pointer-${event.pointerId}`, id = event.target.closest?.('button')?.dataset.id;
  // Com outro dedo na tela o navegador não manda "click"
  if (!event.isPrimary && actions.has(id)) {
    dispatch(actions.get(id));
    return;
  }
  if (PAD_IDS.has(id)) { if (isRunning()) press(id, source); return; }
  if (id) return;
  if (isRunning()) { if (!skipScene() && !view.touch) press('jump', source); } // com o mouse, clicar no cenário pula
  else if (game.state === STATE.MENU && game.screen === 'title' && !game.tuning) confirm(); // tocar em qualquer lugar começa
};

// O mouse acende o botão em que passa, e o dedo pode escorregar de uma seta para a outra sem sair da tela
const onPointerMove = (event) => {
  hovered = event.pointerType === 'mouse' ? event.target?.closest?.('button')?.dataset.id ?? null : null;
  const source = `pointer-${event.pointerId}`, held = input.held.find((item) => item.source === source);
  if (held?.command !== 'left' && held?.command !== 'right') return;
  const box = overlay.querySelector('[data-id="right"]')?.getBoundingClientRect();
  if (!box) return;
  const command = event.clientX < box.left - 4 ? 'left' : 'right';
  if (command !== held.command) press(command, source);
};

const onPointerEnd = (event) => {
  sound.unlock(); // alguns celulares só liberam o som quando o dedo sai da tela
  release(`pointer-${event.pointerId}`);
};

// --- Botões de verdade por cima do canvas ------------------------------------------------------------

const overlay = document.getElementById('overlay');
const actions = new Map(); // o que cada botão visível faz agora
let shownButtons = '';

// Clique de teclado ou leitor de tela nos botões de toque: aperta e solta
const tapPad = (command) => {
  if (!isRunning()) return;
  press(command, 'click');
  setTimeout(() => release('click'), 400);
};

// Os botões de toque da fuga já responderam quando o dedo encostou: aqui, só por tecla ou leitor de tela
const pressButton = (id, isByPointer = false) => {
  if (EXITED.has(placeOf(game)) || opensPlaque(actions.get(id))) exits.set(placeOf(game), id);
  if (idle.has(id)) sound.play('denied');
  else if (PAD_IDS.has(id)) { if (!isByPointer) tapPad(id); }
  else if (actions.has(id)) dispatch(actions.get(id));
};

const onButtonClick = (event) => {
  sound.unlock(); // o leitor de tela clica sem passar por onKeyDown
  const button = event.currentTarget, isByPointer = event.detail > 0;
  pressButton(button.dataset.id, isByPointer);
  if (isByPointer) button.blur(); // com o mouse e o dedo ninguém fica em foco
};

const createButton = (id) => {
  const button = document.createElement('button');
  button.type = 'button';
  button.dataset.id = id;
  button.style.outline = 'none'; // a moldura do foco é desenhada no canvas (drawChosen)
  button.addEventListener('click', onButtonClick);
  return button;
};

// Na página, os botões ficam na ordem da tela, que é a do Tab. O que tem o foco não sai do lugar, senão o perderia: os outros se
// arrumam em volta dele
const arrangeButtons = (next) => {
  if (next.every((button, i) => button === overlay.children[i])) return;
  const held = next.indexOf(document.activeElement);
  if (held > 0) next[held].before(...next.slice(0, held));
  next.slice(held + 1).forEach((button) => overlay.appendChild(button));
};

// Põe um botão da página em cima do desenho dele, com pelo menos 44 px para o dedo, menos os encostados uns nos outros ("tight")
const fitButton = (button, { label, area, disabled = false, pressed, tight }) => {
  const smallest = tight ? 0 : 44, width = Math.max(smallest, area.width * view.unit), height = Math.max(smallest, area.height * view.unit);
  if (button.textContent !== label) button.textContent = label;
  button.disabled = isIdle(button);
  button.setAttribute('aria-disabled', String(disabled));
  if (pressed === undefined) button.removeAttribute('aria-pressed');
  else button.setAttribute('aria-pressed', String(pressed));
  Object.assign(button.style, {
    left: `${(area.x + area.width / 2) * view.unit - width / 2}px`, top: `${(area.y + area.height / 2) * view.unit - height / 2}px`,
    width: `${width}px`, height: `${height}px`,
  });
};

// Os botões da tela de agora, invisíveis na página. Só mexe nela quando algo muda
const placeButtons = (buttons) => {
  idle.clear();
  buttons.forEach(({ id, action, disabled, answers }) => { // "answers": agora não dá, mas o botão diz por quê
    if (action) actions.set(id, action);
    if (disabled && !answers) idle.add(id);
  });
  const summary = JSON.stringify(buttons.map(({ id, label, area, disabled, pressed }) => [id, label, area, disabled, pressed])) + view.unit;
  if (summary === shownButtons) return;
  shownButtons = summary;
  const existing = new Map([...overlay.children].map((button) => [button.dataset.id, button]));
  const next = buttons.map((facts) => {
    const button = existing.get(facts.id) ?? createButton(facts.id);
    fitButton(button, facts);
    return button;
  });
  [...existing.values()].filter((button) => !next.includes(button)).forEach((button) => button.remove());
  arrangeButtons(next);
};
const syncButtons = ({ buttons }) => {
  placeButtons(buttons);
  keepChoice(buttons);
};

// Ninguém está mais aí: a fuga para, e o que estava apertado se solta, porque a página não vai saber quando
const stepAway = () => {
  setPaused(true, { isQuiet: true });
  input = NO_INPUT;
};

const connectControls = () => {
  const stage = document.getElementById('stage');
  window.addEventListener('keydown', onKeyDown);
  window.addEventListener('keyup', onKeyUp);
  stage.addEventListener('pointerdown', onPointerDown);
  window.addEventListener('pointermove', onPointerMove);
  window.addEventListener('pointerup', onPointerEnd);
  window.addEventListener('pointercancel', onPointerEnd);
  stage.addEventListener('contextmenu', (event) => event.preventDefault()); // toque longo não abre menu
  // Sair da aba ou da janela pausa a fuga
  window.addEventListener('blur', stepAway);
  document.addEventListener('visibilitychange', () => { if (document.hidden) stepAway(); });
  window.addEventListener('resize', () => {
    const wasPortrait = view.portrait;
    applyView();
    if (wasPortrait !== view.portrait) setPaused(true); // girar o celular muda a tela toda: dá tempo de se achar
  });
};


