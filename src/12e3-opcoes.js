// --- Placa dos ajustes ------------------------------------------------------------------------------------
// Abre por cima da tela inicial e da pausa. Cada opção é uma linha: as de volume têm − e +; nas outras a linha inteira é um botão,
// que passa para o valor seguinte. Em pixels de letra, como as outras placas

const OPTION_ROW = Object.freeze({ mouse: 18, low: 19, finger: 22 }); // altura da linha: 44 px na tela do celular em pé
const rowHeight = (view) => (isLow(view) ? OPTION_ROW.low : view.touch || view.zoom > 1 ? OPTION_ROW.finger : OPTION_ROW.mouse);
const HALF_OPTIONS = Math.ceil(OPTIONS.length / 2), TWO_COLUMNS = 272; // as duas colunas só cabem numa placa desta largura
const optionsSign = (view) => {
  const row = rowHeight(view), single = (width) => ({ width, widths: [0], columns: [[['options', row * OPTIONS.length, 3]]] });
  const columns = [[['options', row * HALF_OPTIONS, 0]], [['moreOptions', row * (OPTIONS.length - HALF_OPTIONS), 0]]];
  return { wide: single(252), tall: single(189), low: view.width < TWO_COLUMNS * view.zoom ? single(189) : { width: 290, widths: [0, 118], columns } };
};
const VOLUME_BARS = Object.freeze({ width: 2, gap: 1, low: 3, high: 12 });

// Na tela inicial, a tela cheia, o globo e a engrenagem ficam ao lado do botão de som; na pausa, a engrenagem fica na linha dos outros
// botões, e o globo, na placa dela
const OPTIONS_BUTTON = { id: 'options', label: 'Ajustes', icon: 'iconGear', style: WOOD, action: { type: 'tuning', open: true } };
const TONGUE_BUTTON = { id: 'tongue', label: 'Idioma', icon: 'iconGlobe', style: WOOD, action: { type: 'tuning', open: true, sign: 'tongues' } };
const FULL_BUTTON = { id: 'full', label: 'Tela cheia', icon: 'iconFull', action: { type: 'full' } };
// O que fecha uma placa aberta por cima de outra tela. Cada uma diz o nome falado dele
const CLOSE_BUTTON = { id: 'close', text: 'FECHAR', style: WOOD, action: { type: 'tuning', open: false } };
const cornerButtons = (view) => {
  const pitch = soundArea(view).x - pauseArea(view).x, full = canFillScreen() ? [{ ...FULL_BUTTON, pressed: isScreenFull() }] : [];
  return [...full, TONGUE_BUTTON, OPTIONS_BUTTON].map((button, i, { length }) => (
    { ...button, style: null, area: { ...soundArea(view), x: soundArea(view).x - view.zoom - pitch * (length - i), width: 13 * view.zoom } }
  ));
};

// As linhas de um bloco da placa, com a área de cada uma: na tela deitada são dois blocos, um ao lado do outro
const optionRows = ({ x, y, width, height }, view, isSecond) => {
  const tall = rowHeight(view) * view.zoom, count = Math.round(height / tall), list = isSecond ? OPTIONS.slice(-count) : OPTIONS.slice(0, count);
  return list.map((option, i) => ({ option, area: { x, y: y + i * tall, width, height: tall } }));
};

// O volume em degraus, como uma escada que vai se acendendo
const drawVolume = (frame, x, bottom, level, zoom) => {
  const { width, gap, low, high } = VOLUME_BARS;
  for (let i = 0; i < VOLUME_STEPS; i++) {
    const tall = Math.round(lerp(low, high, i / (VOLUME_STEPS - 1))) * zoom, left = x + i * (width + gap) * zoom;
    frame.rect(left - zoom, bottom - tall - zoom, (width + 2) * zoom, tall + 2 * zoom, COLOR.uiInk);
    frame.rect(left, bottom - tall, width * zoom, tall, i < level ? COLOR.uiMid : COLOR.uiWood);
  }
};
const VOLUME_WIDTH = VOLUME_STEPS * (VOLUME_BARS.width + VOLUME_BARS.gap) - VOLUME_BARS.gap;

// A chavinha: um trilho com um lugar para cada valor, aceso até onde ela está
const SWITCH = Object.freeze({ knob: 8, step: 7, height: 10 });
const switchWidth = (most) => SWITCH.knob + SWITCH.step * most + 2;
const drawSwitch = (frame, x, y, value, most, zoom) => {
  const width = switchWidth(most) * zoom, at = x + (1 + value * SWITCH.step) * zoom;
  roundedBox(frame, { x, y, width, height: SWITCH.height * zoom }, COLOR.uiInk);
  frame.rect(x + zoom, y + 2 * zoom, width - 2 * zoom, (SWITCH.height - 4) * zoom, COLOR.uiWoodDark);
  frame.rect(x + zoom, y + 2 * zoom, at - x, (SWITCH.height - 4) * zoom, COLOR.uiLeaf);
  frame.rect(at, y + zoom, SWITCH.knob * zoom, (SWITCH.height - 2) * zoom, COLOR.uiInk);
  frame.rect(at + zoom, y + zoom, (SWITCH.knob - 2) * zoom, (SWITCH.height - 2) * zoom, value ? COLOR.uiMid : COLOR.uiStone);
  frame.rect(at + zoom, y + zoom, (SWITCH.knob - 2) * zoom, zoom, value ? COLOR.uiLight : COLOR.uiWoodLight);
};

const drawOptions = (frame, area, { options, view, zoom, second }) => (
  optionRows(area, view, area.x === second?.x).forEach(({ option: { id, name, brief = name, most, labels }, area: row }) => {
    const value = options[id], middle = row.y + Math.round(row.height / 2), right = row.x + row.width, title = say(zoom === 1 ? name : brief);
    const write = (text, x, size, style) => drawText(frame, text, x, middle - Math.round(3.5 * size), { zoom: size, ...style });
    if (!labels) {
      write(title, row.x, zoomFor(title, row.width - row.height * 2 - (VOLUME_WIDTH + 8) * zoom, zoom));
      drawVolume(frame, right - row.height - (VOLUME_WIDTH + 3) * zoom, middle + 5 * zoom, value, zoom);
      return;
    }
    const label = say(labels[value]), left = right - (switchWidth(most) + 2) * zoom, size = zoomFor(title + label, left - 9 * zoom - row.x, zoom);
    drawSwitch(frame, left, middle - Math.round(SWITCH.height / 2) * zoom, value, most, zoom);
    write(title, row.x, size);
    write(label, left - 5 * zoom, size, { align: 'right', color: value ? COLOR.uiMid : COLOR.uiStone });
  })
);

// Botões de uma linha. O nome falado diz o valor de agora
const optionButtons = ({ option: { id, name, most, labels }, area }, options, zoom) => {
  const value = options[id];
  if (labels) {
    const row = { id: `tune-${id}`, area }, step = value === most ? -most : 1;
    return [{
      ...row, label: lowerCase(sayPair(name, labels[value])), tight: true, clear: true, action: { type: 'tune', id, step },
      paint: (frame) => drawChosen(frame, row, zoom),
    }];
  }
  const side = area.height, right = area.x + area.width, now = { name: lowerCase(say(name)), value, most };
  const square = (x) => ({ x, y: area.y + zoom, width: side, height: side - 2 * zoom });
  const knob = (key, label, text, step, x) => ({
    id: `${id}-${key}`, label: say(label, now), text, tight: true, disabled: value + step < 0 || value + step > most,
    isFirst: id === OPTIONS[0].id, action: { type: 'tune', id, step }, area: square(x),
  });
  return [
    knob('less', 'Diminuir {name}, agora em {value} de {most}', '-', -1, right - side * 2 - (VOLUME_WIDTH + 6) * zoom),
    knob('more', 'Aumentar {name}, agora em {value} de {most}', '+', 1, right - side),
  ];
};

// Só na tela inicial, e para quem tem o que apagar
const ERASE_BUTTON = {
  id: 'erase', label: 'Apagar o progresso', icon: 'iconTrash', style: WOOD, isSpare: true, action: { type: 'tuning', open: true, sign: 'erase' },
};
const hasProgress = ({ pequis, done, levels }) => pequis > 0 || done.length > 0 || Object.keys(levels).length > 0;

const optionsScreen = (view, { options, state, profile }) => {
  const { zoom } = view, erase = state === STATE.MENU && hasProgress(profile) ? [ERASE_BUTTON] : [];
  const close = { ...CLOSE_BUTTON, label: 'Fechar os ajustes', text: 'PRONTO', icon: 'iconCheck', style: GOLD };
  const tongueHere = { ...TONGUE_BUTTON, label: lowerCase(sayPair('IDIOMA', LANGUAGES[tongue].name)), text: LANGUAGES[tongue].name };
  const name = say('DO SEU JEITO'), plan = planSign(view, optionsSign(view), name, [close, tongueHere, ...erase]), { blocks } = plan;
  const second = blocks.moreOptions && onSign(plan, blocks.moreOptions);
  const rows = [...optionRows(onSign(plan, blocks.options), view, false), ...(second ? optionRows(second, view, true) : [])];
  const screen = signScreen(view, plan, { title: say('AJUSTES'), side: 'iconGear', facts: { options, name, view, second } });
  return { ...screen, buttons: [...rows.flatMap((row) => optionButtons(row, options, zoom)), ...screen.buttons] };
};

// --- Placa de apagar o progresso --------------------------------------------------------------------------
// Pergunta antes: o foco começa em FECHAR, que deixa tudo como está e fica do lado da lixeira. Assim, um segundo toque no mesmo lugar não apaga nada

const ERASE_SIGN = {
  wide: { width: 300, widths: [0], columns: [[['advice', 25, 0]]] }, low: { width: 250, widths: [0], columns: [[['advice', 25, 0]]] },
  tall: { width: 189, widths: [0], columns: [[['advice', 34, 0]]] },
};
const eraseScreen = (view) => {
  const name = say('APAGAR O PROGRESSO?'), advice = say('FASES, OVOS, PEQUIS, PEÇAS E MELHORES FUGAS VOLTAM AO COMEÇO');
  const close = { ...CLOSE_BUTTON, label: 'Deixar como está', style: GOLD, isFirst: true };
  const erase = { id: 'erase-all', label: 'Apagar o progresso', text: 'APAGAR', icon: 'iconTrash', style: WOOD, action: { type: 'erase' } };
  const plan = planSign(view, ERASE_SIGN, name, [erase, close], { advice: (width) => deepestOf([advice], width) });
  return signScreen(view, plan, { title: say('AJUSTES'), side: 'iconGear', facts: { name, advice } });
};
