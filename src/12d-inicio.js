// --- Tela inicial ------------------------------------------------------------------------------------

// Os comandos do teclado: em cima, os de sempre; embaixo, os que se esquecem, para quem já passou da primeira fase. De cada linha, a
// primeira versão que couber
const KEY_HINTS = deepFreeze([
  [
    [['←→', 'ANDAR'], ['␣↑', 'PULAR'], ['↓', 'ROLAR'], ['P', 'PAUSA'], ['M', 'SOM']],
    [['←→', 'ANDAR'], ['␣↑', 'PULAR'], ['↓', 'ROLAR']],
    [['←→', 'ANDAR'], ['↑', 'PULAR'], ['↓', 'ROLAR']],
  ],
  [
    [['↑', 'SEGURE: AGARRA CIPÓ'], ['↓', 'PARADO: CAVA E DESCE']],
    [['↑', 'SEGURE: CIPÓ'], ['↓', 'PARADO: CAVA']],
  ],
]);

// As linhas de comandos embaixo do chão, medidas: [{ y, hints }]. Sem altura, nenhuma; a que não couber na largura fica de fora
const planKeyHints = (view, isNewcomer = false) => {
  const { zoom, width, height, groundY, insets } = view, step = 21 * zoom, gap = 14 * zoom, bottom = height - insets.bottom - 9 * zoom;
  const lines = isNewcomer ? KEY_HINTS.slice(0, 1) : KEY_HINTS, top = bottom - step * lines.length;
  if (view.touch || top < groundY + 6) return [];
  return lines.flatMap((versions, i) => {
    const measured = versions.map((row) => row.map(([keys, name]) => {
      const pictures = keyArt(view, keys).map((art) => enlarge(art, zoom));
      const across = sum(pictures.map((art) => art.width + 2 * zoom)) + 3 * zoom, label = say(name);
      return { pictures, label, across, width: across + textWidth(label, zoom) };
    }).filter(({ pictures }) => pictures.length > 0));
    const hints = measured.find((row) => sum(row.map((hint) => hint.width + gap)) - gap <= width - 16);
    const y = top + i * step + 6 * zoom;
    return hints ? [{ y, hints: lineUp(hints, { x: 0, width, y, height: 0 }, gap) }] : [];
  });
};

const drawKeyHints = (frame, view, profile) => {
  const { zoom } = view, rows = planKeyHints(view, levelsDone(profile) === 0);
  for (const { y, hints } of rows) {
    for (const { pictures, label, across, area } of hints) {
      pictures.reduce((x, art) => {
        frame.blit(art, x, y);
        return x + art.width + 2 * zoom;
      }, area.x);
      drawText(frame, label, area.x + across, y + 4 * zoom, { zoom });
    }
  }
};

// Os botões da toca e do mapa aparecem aqui e nas placas do fim
const DEN_BUTTON = { id: 'den', label: 'Toca: habilidades e visual', text: 'TOCA', icon: 'iconHome', style: WOOD, action: { type: 'open', screen: 'skills' } };
const MAP_BUTTON = { id: 'map', label: 'Mapa das fases', text: 'MAPA', icon: 'iconFlag', style: WOOD, action: { type: 'open', screen: 'map' } };
const TITLE_BUTTONS = [
  DEN_BUTTON,
  { id: 'play', text: 'JOGAR', icon: 'iconPlay', style: GOLD, isFirst: true, action: { type: 'open', screen: 'map' } },
  { id: 'trophies', text: 'CONQUISTAS', icon: 'iconTrophy', style: WOOD, action: { type: 'open', screen: 'trophies' } },
];

// O que há de novo atrás de cada um destes botões
const NEWS_BEHIND = deepFreeze({ den: ['skills', 'wardrobe', 'album'], trophies: ['trophies'] });
const markNews = (game, button) => (NEWS_BEHIND[button.id] ? { ...button, hasNews: hasNewsIn(game, ...NEWS_BEHIND[button.id]) } : button);

// O convite: quem já começou a jornada continua de onde parou, e a segunda linha diz onde. De cada linha, a primeira versão que couber
const invitationFor = ({ touch, pad, width, zoom }, profile) => {
  const fit = (texts) => texts.find((text) => textWidth(text, zoom) <= width - 16) ?? texts.at(-1);
  const callFor = (tap, press, brief) => fit([...(pad ? [] : [say(touch ? tap : press)]), say(brief)]);
  if (levelsDone(profile) === 0) return [callFor('TOQUE PARA COMEÇAR', 'PRESSIONE ESPAÇO PARA COMEÇAR', 'COMEÇAR')];
  const call = callFor('TOQUE PARA SEGUIR', 'PRESSIONE ESPAÇO PARA SEGUIR', 'JOGAR'), index = nextLevel(profile);
  const places = isRefugeOpen(profile)
    ? [say('O REFÚGIO TE ESPERA'), say(REFUGE.name), say('REFÚGIO')]
    : [stageName(index), say(LEVELS[index].name), stageTitle(index)];
  return [call, fit(places)];
};

// Onde vai cada coisa: letreiro, botões e convite, empilhados acima do tatu. Se não couber, os botões descem para o chão
const PROMPT_STEP = 13; // de uma linha do convite à outra, em pixels de letra
const titleLayout = (view, promptLines) => {
  const { zoom, width, height, groundY, insets } = view, { logo } = SPRITES;
  const gap = 6 * zoom, row = 22 * zoom, [den, play, trophies] = TITLE_BUTTONS;
  const isOneLine = sum(TITLE_BUTTONS.map(({ text }) => widthFor({ text }, zoom))) + gap * 2 <= width - 16;
  const lines = (isOneLine ? [TITLE_BUTTONS] : [[play], [den, trophies]]).map((line) => fitWidths(line, width - 16, gap, zoom));
  const buttonsHeight = lines.length * (row + gap), promptHeight = (10 + (promptLines - 1) * PROMPT_STEP) * zoom;
  const corner = cornerButtons(view)[0].area, isUnderCorner = (width + logo.width) / 2 > corner.x;
  const ceiling = isUnderCorner ? corner.y + corner.height : insets.top; // no celular em pé, o letreiro chega até os ícones do canto
  const textHeight = logo.height + gap * 2 + promptHeight, room = groundY - 46 - ceiling;
  const inSoil = textHeight + buttonsHeight > room && height - insets.bottom - groundY >= buttonsHeight + 8;
  const top = Math.max(ceiling + 6, Math.round(ceiling + (room - textHeight - (inSoil ? 0 : buttonsHeight)) * 0.4));
  const underLogo = top + logo.height + gap * 2, soilRoom = height - insets.bottom - groundY - buttonsHeight + gap;
  const buttonsY = inSoil ? groundY + Math.round(soilRoom / 2) : underLogo, promptY = inSoil ? underLogo : buttonsY + buttonsHeight;
  return {
    top,
    promptY,
    promptZoom: promptY + promptHeight > groundY - 34 ? 1 : zoom, // letra menor se fosse encostar no tatu
    inSoil,
    buttons: lines.flatMap((line, i) => lineUp(line, { x: 0, width, y: buttonsY + i * (row + gap), height: row }, gap)),
  };
};

const titleScreen = (view, game, clock) => {
  const lines = invitationFor(view, game.profile), isShared = isLow(view) && lines.length > 1; // na tela baixa, revezam numa linha só
  const { top, promptY, promptZoom, inSoil, buttons } = titleLayout(view, isShared ? 1 : lines.length);
  return {
    buttons: buttons.map((button) => markNews(game, { ...button, isCommand: true })),
    draw: (frame) => {
      frame.blit(SPRITES.logo, centered(0, view.width, SPRITES.logo.width), top + (REDUCED_MOTION ? 0 : Math.sin(clock * 1.7) * 2));
      lines.forEach((text, i) => {
        const isTurn = !isShared || Math.floor(clock / 2.2) % 2 === i;
        const isTrue = !chosenId() || isChosen('play'); // com outro botão escolhido, o espaço não começa a fuga
        const isLit = i > 0 || (isTrue && (REDUCED_MOTION || clock % 1.1 < 0.75)); // o convite pisca
        const letter = textWidth(text, promptZoom) > view.width - 16 ? 1 : promptZoom; // a frase que passaria dos lados diminui
        const place = { align: 'center', zoom: letter, color: i ? COLOR.uiMid : COLOR.uiLight };
        const y = promptY + (isShared ? 0 : i * PROMPT_STEP * promptZoom);
        if (!isTurn || !isLit) return;
        drawText(frame, text, view.width / 2, y, place);
        if (i || !view.pad) return;
        const art = enlarge(keyArt(view, '↑')[0], letter); // com o controle, o botão de baixo no lugar da frase
        frame.blit(art, Math.round(view.width / 2 - textWidth(text, letter) / 2) - art.width - 4 * letter, y - 4 * letter);
      });
      if (!inSoil) drawKeyHints(frame, view, game.profile);
    },
  };
};
