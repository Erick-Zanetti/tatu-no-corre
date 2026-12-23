// --- Cartão de uma pessoa do ranking ----------------------------------------------------------------------
// Uma linha da lista, aberta: daqui se corre contra essa fuga ou se denuncia o apelido. Só denuncia quem também está no ranking

const REPORT_TERMS = 'APELIDO OFENSIVO? DENUNCIE: COM TRÊS DENÚNCIAS ELE SOME DA LISTA';
const PERSON_NOTES = Object.freeze({ wait: NAME_NOTES.wait, sent: 'DENÚNCIA ENVIADA. VALEU!', rede: NAME_NOTES.rede });

// Sem o que dizer, a placa fica só com a linha
const personSign = (hasAdvice) => {
  const sign = (width, tall) => {
    const board = ['board', boardHeight(1) + 2, hasAdvice ? 8 : 0];
    return { width, widths: [0], columns: [hasAdvice ? [board, ['advice', tall, 0]] : [board]] };
  };
  return { wide: sign(300, 25), low: sign(270, 25), tall: sign(189, 34) };
};

const personScreen = (view, game, clock) => {
  const { player, ranking } = game, { stage, by, notice, isCalling } = ranking, row = pickedRow(ranking), name = say(EGG_STAGES[stage].name);
  const race = { ...raceButton(row, isCalling), style: GOLD, isFirst: true };
  const report = { id: 'report', text: 'DENUNCIAR', style: WOOD, disabled: notice === 'wait' || notice === 'sent', action: { type: 'report' } };
  const advice = notice ? say(PERSON_NOTES[notice]) : player ? say(REPORT_TERMS) : '';
  const texts = [REPORT_TERMS, ...Object.values(PERSON_NOTES)].map((text) => say(text));
  const buttons = [race, ...(player ? [report] : []), { ...CLOSE_BUTTON, label: 'Voltar ao ranking' }];
  const plan = planSign(view, personSign(Boolean(advice)), name, buttons, { advice: (width) => deepestOf(texts, width) });
  const facts = { name, rows: [row], note: '', by, clock, advice };
  return signScreen(view, plan, { title: say('RANKING'), side: 'iconPodium', facts });
};
