/* =====================================================================================================
   13b. JOYSTICK
   O navegador não avisa quando um botão muda: por isso o controle é lido uma vez por quadro. Os números são os do
   mapeamento "standard", em que 0 é o botão de baixo (A ou X), 1 o da direita (B ou círculo) e 12 a 15 o direcional.
   ===================================================================================================== */

const STICK_REACH = 0.5; // quanto o manche precisa sair do meio para valer
const JOYSTICK = {
  left: { buttons: [14], stick: ([x]) => x < -STICK_REACH },
  right: { buttons: [15], stick: ([x]) => x > STICK_REACH },
  up: { buttons: [12], stick: ([, y]) => y < -STICK_REACH },
  down: { buttons: [13], stick: ([, y]) => y > STICK_REACH },
  jump: { buttons: [0] },
  roll: { buttons: [1, 2, 6, 7] },
  restart: { buttons: [3] },
  pause: { buttons: [9] },
};
const PAD_ARROWS = { left: ARROWS.ArrowLeft, right: ARROWS.ArrowRight, up: ARROWS.ArrowUp, down: ARROWS.ArrowDown }; // nos menus, valem pelas setas
const MENU_REPEAT = { wait: 0.4, every: 0.13 }; // segurar a direção num menu segue andando

// "since": quando cada comando foi apertado; Infinity, se foi na fuga
let joystick = { since: {}, connected: false };

// Que letras ele tem nos botões: as do Xbox, os símbolos do PlayStation ou as da Nintendo, em que A e B ficam trocados
const padKind = ({ id = '' }) => {
  if (/054c|sony|playstation|dual ?s(hock|ense)/i.test(id)) return 'symbols';
  return /057e|nintendo|joy-con|pro controller/i.test(id) ? 'flipped' : 'letters';
};

const isOn = ({ buttons, stick }, pad) => buttons.some((id) => pad.buttons[id]?.pressed) || Boolean(stick?.(pad.axes));
const heldOn = (pad) => Object.keys(JOYSTICK).filter((command) => isOn(JOYSTICK[command], pad));
// Com mais de um ligado, vale aquele em que alguém aperta alguma coisa
const findPad = () => {
  const pads = [...(window.navigator?.getGamepads?.() ?? [])].filter((pad) => pad?.connected && pad.mapping === 'standard');
  return pads.find((pad) => heldOn(pad).length > 0) ?? pads[0] ?? null;
};

// Na fuga. Para cima só vale onde se sobe segurando (cipó e água): em terra firme, o manche torto faria pular sem querer
const playWith = (command) => {
  const { hero } = game.world, source = `joystick-${command}`;
  if (command === 'pause') setPaused(true);
  else if (command === 'restart') commandRestart();
  else if (command !== 'up') press(command === 'down' ? 'roll' : command, source);
  else if (hero.vine || hero.wet) press('jump', source);
};

// Nos menus: direcional anda, A aperta o botão escolhido ou segue adiante, B volta
const browseWith = (command) => {
  const way = PAD_ARROWS[command], focused = document.activeElement;
  if (way) moveFocus(way);
  else if (command === 'jump' && actions.has(focused?.dataset?.id) && overlay.contains(focused)) pressButton(focused.dataset.id);
  else if (command === 'jump' || command === 'pause') confirm();
  else if (command === 'roll') commandBack();
  else if (command === 'restart') commandRestart();
};

// Tirou o controle: solta o que ele segurava e, se era com ele que se jogava, pausa a fuga
const dropJoystick = () => {
  if (!joystick.connected) return;
  Object.keys(JOYSTICK).forEach((command) => release(`joystick-${command}`));
  joystick = { since: {}, connected: false };
  if (!view.pad) return;
  holdWith({ touch: isFingerFirst() });
  setPaused(true);
};

const readJoystick = (clock) => {
  const pad = findPad();
  if (!pad) { dropJoystick(); return; }
  const { since } = joystick, down = heldOn(pad), isPlaying = isRunning();
  const started = down.filter((command) => since[command] === undefined), ended = Object.keys(since).filter((command) => !down.includes(command));
  // a direção que já vinha apertada da fuga não anda pelos botões da placa do fim: só depois de solta
  const pressedAt = (command) => (isPlaying ? Infinity : since[command] ?? clock);
  joystick = { since: Object.fromEntries(down.map((command) => [command, pressedAt(command)])), connected: true };
  if (started.length) { sound.unlock(); holdWith({ touch: false, pad: padKind(pad) }); }
  ended.forEach((command) => release(`joystick-${command}`));
  // quem já vinha segurando a direção quando a fase começou segue andando
  const isLate = (command) => ['left', 'right', 'down'].includes(command) && !input.held.some(({ source }) => source === `joystick-${command}`);
  if (isPlaying) {
    down.filter((command) => started.includes(command) || isLate(command)).forEach(playWith);
    return;
  }
  started.forEach(browseWith);
  const held = down.find((command) => PAD_ARROWS[command] && clock - joystick.since[command] > MENU_REPEAT.wait);
  if (!held) return;
  joystick = { ...joystick, since: { ...joystick.since, [held]: joystick.since[held] + MENU_REPEAT.every } };
  browseWith(held);
};

// O controle treme no tombo e no que é grande: [força, segundos]
const RUMBLES = { stumble: [0.6, 0.16], burn: [0.6, 0.16], caught: [1, 0.4], impact: [1, 0.5], open: [0.4, 0.12] };
const rumble = ({ type }) => {
  const shake = RUMBLES[type], share = SHAKE_SHARES[game.options.shake]; // treme tanto quanto a tela, conforme os ajustes
  if (!shake || !share || !view.pad || REDUCED_MOTION) return; // só para quem está com ele na mão
  const [full, seconds] = shake, strength = full * share, how = { duration: seconds * 1000, strongMagnitude: strength, weakMagnitude: strength * 0.7 };
  findPad()?.vibrationActuator?.playEffect?.('dual-rumble', how)?.catch?.(() => {}); // há controles que não tremem
};

