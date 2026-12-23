// --- Placa das línguas ------------------------------------------------------------------------------------
// Cada língua com o nome dela, nela mesma: quem caiu numa que não lê acha a sua. A grade tem quantas colunas couberem, e o que não
// couber na altura vai para outra página. Em pixels de letra, como as outras placas. Na tela larga, embaixo, o crédito das letras que
// não foram desenhadas para o jogo, igual em todas as línguas

const TONGUE_GRID = Object.freeze({ gap: 4, air: 12, tight: 8, most: 5 }); // "air", a folga dos lados do nome; "tight", no celular
const LETTER_CREDIT = 'CJK: FUSION PIXEL FONT, TAKWOLF, OFL 1.1';

const measureTongues = (view, buttons) => {
  const { zoom, insets } = view, names = Object.values(LANGUAGES).map(({ name }) => textWidth(name)), pad = signPad(view);
  const room = Math.floor((view.width - insets.left - insets.right - 8) / zoom) - pad * 2, { gap, air, tight, most } = TONGUE_GRID;
  const cell = Math.min(Math.max(...names) + (zoom === 1 ? air : tight), room), columns = clamp(Math.floor((room + gap) / (cell + gap)), 1, most);
  const width = Math.max(columns * (cell + gap) - gap, 136) + pad * 2, row = buttonHeight(view), all = Math.ceil(names.length / columns);
  const isCredited = zoom === 1 && textWidth(LETTER_CREDIT) <= width - pad * 2;
  // Do maior número de linhas ao menor, até a placa caber na tela
  const planFor = (rows) => {
    const kind = { width, widths: [0], columns: [[['tongues', rows * (row + gap) - gap, 5], ...(isCredited ? [['credit', 7, 0]] : [])]] };
    return planSign(view, { wide: kind, low: kind, tall: kind }, say('ESCOLHA A LÍNGUA'), buttons);
  };
  const plans = Array.from({ length: all }, (_, i) => all - i), rows = plans.find((count) => planFor(count).fits) ?? 1;
  return { ...planFor(rows), columns, perPage: columns * rows, pages: Math.ceil(names.length / (columns * rows)) };
};

const tonguesScreen = (view, { ui: { sheet } }) => {
  const { zoom } = view, close = { ...CLOSE_BUTTON, label: 'Fechar sem trocar', isFirst: true };
  const turn = (id, label, icon, step, page, pages) => (
    { id, label, icon, style: WOOD, disabled: page + step < 0 || page + step >= pages, action: { type: 'sheet', to: page + step } }
  );
  const footer = (page, pages) => (pages === 1 ? [close] : [
    turn('tongues-back', 'Página anterior', 'iconLeft', -1, page, pages), close, turn('tongues-next', 'Próxima página', 'iconRight', 1, page, pages),
  ]);
  const { pages, perPage, columns } = measureTongues(view, footer(0, 2)), page = Math.min(sheet, pages - 1);
  const plan = measureTongues(view, footer(page, pages)), { x, y, width } = onSign(plan, plan.blocks.tongues), gap = TONGUE_GRID.gap * zoom;
  const height = buttonHeight(view) * zoom, across = Math.floor((width + gap) / columns) - gap;
  const buttons = Object.entries(LANGUAGES).slice(page * perPage, (page + 1) * perPage).map(([code, { name }], i) => ({
    id: `speak-${code}`, label: name, text: name, pressed: code === tongue, isFirst: code === tongue, style: code === tongue ? GOLD : WOOD,
    tight: true, zoom, action: { type: 'speak', code },
    area: { x: x + (i % columns) * (across + gap), y: y + Math.floor(i / columns) * (height + gap), width: across, height },
  }));
  const facts = { name: say('ESCOLHA A LÍNGUA'), credit: LETTER_CREDIT };
  const screen = signScreen(view, plan, { title: say('IDIOMA'), side: 'iconGlobe', facts });
  return { ...screen, buttons: [...buttons, ...screen.buttons] };
};
