// --- Placa do apelido --------------------------------------------------------------------------------------
// Quem ainda não está no ranking escolhe com que nome aparece, letra por letra: pelas teclas, pelo dedo ou pelo controle. Quem já está
// vê o seu e pode sair, o que apaga dele o apelido e as fugas

const NAME_LETTERS = Object.freeze([...'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.- ']); // as mesmas que o servidor aceita, sem os acentos
const LETTER_GRID = Object.freeze({ gap: 2, wide: 10, slim: 8, row: 18 }); // colunas na tela larga e na estreita, e a altura da tecla
const NAME_SIGN = {
  wide: { width: 300, widths: [0], columns: [[['typed', 15, 7], ['letters', 78, 6], ['advice', 16, 0]]] },
  low: { width: 290, widths: [116, 0], columns: [[['typed', 15, 5], ['advice', 34, 0]], [['letters', 78, 0]]] },
  tight: { width: 290, widths: [116, 0], columns: [[['typed', 15, 2], ['advice', 34, 0]], [['letters', 56, 0]]] },
  tall: { width: 189, widths: [0], columns: [[['typed', 15, 7], ['letters', 98, 6], ['advice', 25, 0]]] },
  short: { width: 189, widths: [0], columns: [[['typed', 15, 4], ['letters', 88, 5], ['advice', 25, 0]]] },
};
const LEAVE_SIGN = {
  wide: { width: 300, widths: [0], columns: [[['typed', 15, 7], ['advice', 25, 0]]] },
  low: { width: 250, widths: [0], columns: [[['typed', 15, 7], ['advice', 25, 0]]] },
  tall: { width: 189, widths: [0], columns: [[['typed', 15, 7], ['advice', 34, 0]]] },
};

// O que a placa diz: o pedido em curso, o que deu errado ou, sem nada disso, o que se guarda
const NAME_NOTES = Object.freeze({
  wait: 'UM INSTANTE...', apelido: 'ESSE APELIDO NÃO PODE. TENTE OUTRO', ocupado: 'ESSE APELIDO JÁ TEM DONO. TENTE OUTRO',
  rede: 'SEM CONTATO COM O RANKING. TENTE DE NOVO MAIS TARDE', calma: 'MUITOS PEDIDOS DE UMA VEZ. ESPERE UM MINUTO',
});
const ENTRY_TERMS = 'NO RANKING FICAM SÓ O APELIDO, O PAÍS E AS SUAS FUGAS';
const LEAVE_TERMS = 'SAIR APAGA DO RANKING O APELIDO E TODAS AS SUAS FUGAS';
const LEAVE_PAUSE = 0.6; // segundos até a confirmação valer: ela aparece onde estava o pedido, e um toque duplo não pode bastar

// As letras já escolhidas e, embaixo, um traço para cada uma que ainda cabe
const drawTyped = (frame, { x, y, width }, { typed, isEditable, clock, zoom }) => {
  const step = Math.min(12 * zoom, Math.floor(width / RANKING.longest)), left = centered(x, width, step * RANKING.longest), base = y + 12 * zoom;
  if (!isEditable) {
    drawText(frame, typed, x + width / 2, y + 2 * zoom, { zoom, align: 'center', color: COLOR.uiMid });
    return;
  }
  for (let i = 0; i < RANKING.longest; i++) {
    const at = left + i * step, isNext = i === typed.length, isLit = isNext && clock % 0.8 < 0.5;
    frame.rect(at + zoom, base, step - 2 * zoom, zoom, isLit ? COLOR.uiLight : i < RANKING.shortest ? COLOR.uiMid : COLOR.uiStone);
    if (typed[i]?.trim()) drawText(frame, typed[i], at + step / 2, y + 2 * zoom, { zoom, align: 'center', color: COLOR.uiMid });
  }
};

// Uma tecla para cada letra e, na última, que vai até a beirada, a de apagar. "isLocked": agora não entra letra nenhuma
const letterButtons = ({ x, y, width, height }, { zoom }, isLocked) => {
  const gap = LETTER_GRID.gap * zoom, columns = width / height > 1.6 ? LETTER_GRID.wide : LETTER_GRID.slim;
  const last = NAME_LETTERS.length, rows = Math.ceil((last + 1) / columns);
  const across = Math.floor((width + gap) / columns) - gap, tall = Math.floor((height + gap) / rows) - gap;
  const place = (i, span = 1) => ({
    x: x + (i % columns) * (across + gap), y: y + Math.floor(i / columns) * (tall + gap), width: across * span + gap * (span - 1), height: tall,
  });
  const keys = NAME_LETTERS.map((letter, i) => ({
    id: `letter-${i}`, tight: true, style: WOOD, disabled: isLocked, action: { type: 'letter', letter }, area: place(i),
    ...(letter.trim() ? { label: letter, text: letter, isFirst: i === 0 } : { label: 'Espaço', icon: 'iconSpace' }),
  }));
  const erase = { id: 'letter-erase', label: 'Apagar a última letra', icon: 'iconLeft', tight: true, style: WOOD, action: { type: 'letter' } };
  return [...keys, { ...erase, area: place(last, columns - (last % columns)) }];
};

const nicknameScreen = (view, game, clock) => {
  const { player, time, ranking: { typed, note, isLeaving, askedAt } } = game, isEditable = !player, isWaiting = note === 'wait';
  const back = { ...CLOSE_BUTTON, label: 'Voltar ao ranking', isFirst: !isEditable, action: { type: 'tuning', open: true, sign: 'ranking' } };
  const send = {
    id: 'join', label: 'Entrar no ranking', text: 'PRONTO', icon: 'iconCheck', style: GOLD, action: { type: 'join' },
    disabled: isWaiting || typed.trim().length < RANKING.shortest,
  };
  const leave = {
    id: 'leave', label: isLeaving ? 'Sair mesmo do ranking' : 'Sair do ranking', text: isLeaving ? 'SAIR MESMO' : 'SAIR DO RANKING', style: WOOD,
    disabled: isWaiting || (isLeaving && time - askedAt < LEAVE_PAUSE),
    action: isLeaving ? { type: 'leave' } : { type: 'askLeave' },
  };
  const terms = say(isEditable ? ENTRY_TERMS : LEAVE_TERMS), advice = note ? say(NAME_NOTES[note] ?? NAME_NOTES.rede) : terms;
  const name = say(isEditable ? 'ESCOLHA SEU APELIDO' : 'VOCÊ NO RANKING'), notes = Object.values(NAME_NOTES).map((text) => say(text));
  const needs = { advice: (width) => deepestOf([terms, ...notes], width) };
  const plan = planSign(view, isEditable ? NAME_SIGN : LEAVE_SIGN, name, isEditable ? [send, back] : [leave, back], needs);
  const facts = { name, typed: isEditable ? typed : player.name, isEditable, clock, advice };
  const screen = signScreen(view, plan, { title: say('RANKING'), side: 'iconPodium', facts }), isLocked = typed.length >= RANKING.longest || isWaiting;
  const keys = isEditable ? letterButtons(onSign(plan, plan.blocks.letters), view, isLocked) : [];
  return { ...screen, buttons: [...keys, ...screen.buttons] };
};
