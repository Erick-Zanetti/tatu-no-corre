/* --- Lugares: o ambiente e a música de cada um -------------------------------------------------------------
   Um lugar (SOUNDSCAPES, em 05b2 e 05b3) tem o id da fase ou do bioma dela, e:
     key ....... tom das musiquinhas, dos pequis e dos cristais ali: a letra da nota (C D E F G A B, com # ou b)
     layers .... uma ou duas camadas contínuas, no formato de LOOP_SOUNDS (05a), com mais:
                   sway   a cada quantos segundos a força muda, [de, até], e "calm" é a mais fraca (0 a 1)
                   along  parte da fase, [começo, fim] de 0 a 1, em que ela vai aparecendo; ao contrário, em que ela some
     calls ..... sons soltos, sorteados: { name, every, gain, when, along }
                   name   um dos WILD_CALLS           every  segundos entre um e outro, [de, até]
                   when   'day', 'dusk', 'night' ou 'dawn': só nessa hora do dia. Sem ele, sempre
     music ..... a música (veja abaixo)
     echo ...... quanto o lugar responde (0 a 0,6). Debaixo da terra isso cresce sozinho
     cave ...... true: a fase inteira é uma gruta, com o ambiente de CAVE_SOUNDS. As outras só o ganham debaixo da terra
     threat .... o ronco do que vem atrás, se não for o fogo comum: formato de LOOP_SOUNDS, mais "snaps", estalos por segundo
     opening ... o efeito da largada, se não for "start"        wait .. segundos até a música entrar (0,7, se não disser)

   A música é escrita em passos, separados por espaço; "|" só separa os compassos:
     D5 nota      - continua a de antes      . silêncio      x acorde      1 3 5 7 8 graus do acorde do compasso
     gain ...... volume dela, para nenhuma ficar na frente das outras (1, se não disser)
     tempo ..... batidas por minuto com o fogo longe e com ele nas costas       beat, bar .. passos por batida e por compasso
     swing ..... atraso dos passos ímpares: 0 reto, 0,2 bem balançado
     chords .... um acorde por compasso; o laço tem o tamanho desta lista
     bass, comp  baixo e acompanhamento: { with: instrumento, low: nota mais grave (número MIDI), line: um ou mais compassos }
     lead ...... melodia: { with, phrases: uma frase por volta do laço (null descansa), second }. Com "second: 2", outra voz
                 canta junto uma terça acima, ou uma quarta onde a terça brigaria com o acorde
     drums ..... percussão, um caractere por passo (X forte, x normal, o fraca); "from" é o perigo em que cada uma entra (-1, sempre)
   ===================================================================================================== */

// "rings" é o tempo mínimo que a nota soa, para corda e sino; "legato", quanto do passo ela ocupa
const INSTRUMENTS = deepFreeze({
  baixo: { wave: 'baixo', gain: 0.17, attack: 0.008, hold: 0.45, legato: 0.92 },
  baixolongo: { wave: 'baixo', gain: 0.14, attack: 0.03, hold: 0.7, legato: 1 },
  sanfona: { wave: 'sanfona', gain: 0.105, attack: 0.014, hold: 0.75, legato: 0.8 },
  violao: { wave: 'viola', gain: 0.2, attack: 0.003, hold: 0, rings: 0.5, legato: 1 },
  viola: { wave: 'viola', gain: 0.27, attack: 0.003, hold: 0, rings: 0.8, legato: 1.3 },
  pifano: { wave: 'flauta', gain: 0.115, attack: 0.02, hold: 0.75, legato: 0.92, vibrato: [5.5, 10] },
  flauta: { wave: 'flauta', gain: 0.145, attack: 0.035, hold: 0.7, legato: 0.98, vibrato: [5, 14] },
  assobio: { wave: 'assobio', gain: 0.14, attack: 0.05, hold: 0.75, legato: 0.98, vibrato: [5.2, 22] },
  rabeca: { wave: 'rabeca', gain: 0.14, attack: 0.03, hold: 0.8, legato: 0.95, vibrato: [5.8, 14] },
  acordeao: { wave: 'sanfona', gain: 0.145, attack: 0.025, hold: 0.8, legato: 0.94, vibrato: [6, 8] },
  marimba: { wave: 'marimba', gain: 0.27, attack: 0.003, hold: 0, rings: 0.42, legato: 1 },
  cristal: { wave: 'cristal', gain: 0.22, attack: 0.004, hold: 0, rings: 1.3, legato: 1 },
  caixinha: { wave: 'cristal', gain: 0.34, attack: 0.003, hold: 0, rings: 1.1, legato: 1 },
  berrante: { wave: 'berrante', gain: 0.125, attack: 0.09, hold: 0.7, legato: 0.98, vibrato: [4.5, 18] },
  ocarina: { wave: 'assobio', gain: 0.16, attack: 0.025, hold: 0.6, legato: 0.84, vibrato: [4.2, 9] },
  coro: { wave: 'coro', gain: 0.1, attack: 0.16, hold: 0.75, legato: 1.08, vibrato: [4.6, 14] },
});

const DRUM_KIT = deepFreeze({
  zabumba: [note('triangle', 128, 46, 0, 0.17, 0.95), note('noise', 700, 200, 0, 0.05, 0.25)],
  bacalhau: [note('noise', 3000, 1100, 0, 0.045, 0.3), note('triangle', 260, 150, 0, 0.05, 0.4)],
  triangulo: [note('pulse12', 4400, 4400, 0, 0.02, 0.07)],
  aberto: [note('pulse12', 4400, 4400, 0, 0.13, 0.08)],
  agogo: [note('cristal', 784, 784, 0, 0.14, 0.42, { hold: 0 }), note('pulse12', 1568, 1560, 0, 0.03, 0.07)],
  agogobaixo: [note('cristal', 587, 587, 0, 0.16, 0.46, { hold: 0 }), note('pulse12', 1175, 1168, 0, 0.03, 0.07)],
  atabaque: [note('triangle', 232, 165, 0, 0.11, 0.58), note('noise', 1500, 700, 0, 0.022, 0.15)],
  rum: [note('triangle', 128, 74, 0, 0.2, 0.8), note('noise', 700, 300, 0, 0.03, 0.18)],
  xequere: [note('noise', 3000, 2200, 0, 0.045, 0.1, { attack: 0.012 })],
  ganza: [note('noise', 3600, 2700, 0, 0.032, 0.08, { attack: 0.008 })],
  caixa: [note('noise', 2600, 1500, 0, 0.07, 0.22), note('triangle', 215, 160, 0, 0.05, 0.26)],
  aro: [note('pulse25', 760, 620, 0, 0.022, 0.16), note('noise', 2600, 1700, 0, 0.012, 0.12)],
  palma: [...[0, 0.012, 0.023].map((at) => note('noise', 2300, 1500, at, 0.012, 0.2)), note('noise', 1900, 900, 0.03, 0.07, 0.2)],
  pe: [note('triangle', 118, 54, 0, 0.11, 0.8), note('noise', 900, 260, 0, 0.045, 0.28)],
  gota: [note('flauta', 494, 988, 0, 0.07, 0.24), note('flauta', 740, 1100, 0.06, 0.05, 0.08)],
  pedra: [note('pulse12', 1245, 1100, 0, 0.018, 0.13), note('triangle', 415, 370, 0, 0.03, 0.16)],
  coracao: [note('triangle', 92, 44, 0, 0.17, 0.85)],
  surdo: [note('triangle', 104, 50, 0, 0.24, 0.9), note('noise', 500, 180, 0, 0.05, 0.22)],
  rebate: [note('cristal', 622, 622, 0, 0.5, 0.22, { hold: 0 }), note('cristal', 1480, 1480, 0, 0.3, 0.09, { hold: 0 })],
  alfaia: [note('triangle', 116, 40, 0, 0.28, 1), note('noise', 600, 150, 0, 0.07, 0.34)],
  bigorna: [note('cristal', 1175, 1170, 0, 0.24, 0.2, { hold: 0 }), note('pulse12', 1760, 1750, 0, 0.018, 0.08)],
  gongue: [note('pulse25', 392, 386, 0, 0.1, 0.13, { hold: 0 }), note('pulse12', 1046, 1040, 0, 0.05, 0.08)],
});

// --- Bichos, bichinhos e barulhos do lugar --------------------------------------------------------------

const WILD_CALLS = deepFreeze({
  bemtevi: [
    note('pulse12', 1980, 1780, 0, 0.12, 0.3), note('pulse12', 2150, 2340, 0.17, 0.07, 0.28),
    note('pulse12', 2620, 1680, 0.28, 0.26, 0.34),
  ],
  sabia: [
    note('flauta', 1480, 1760, 0, 0.16, 0.4, { attack: 0.02 }), note('flauta', 1660, 1400, 0.2, 0.14, 0.36, { attack: 0.02 }),
    note('flauta', 1760, 1980, 0.4, 0.11, 0.38),
    note('flauta', 1320, 1240, 0.56, 0.24, 0.4, { attack: 0.03, vibrato: [14, 60] }),
    note('flauta', 1560, 1870, 0.86, 0.17, 0.34, { attack: 0.02 }),
  ],
  seriema: noteSeries(8, (i) => note(
    'pulse25', 1040 - i * 34, 700 - i * 22, i * 0.19 - i * i * 0.006, 0.12, 0.2 + (i < 3 ? i * 0.06 : 0.14 - i * 0.012), { attack: 0.02 },
  )),
  // joão-de-barro
  barreiro: noteSeries(12, (i) => note(
    'pulse12', 1900 - i * 34, 1500 - i * 26, i * 0.085 - i * i * 0.0022, 0.05, 0.24 - i * 0.01,
  )),
  inhambu: noteSeries(9, (i) => note(
    'flauta', 1050 + i * 34, 1110 + i * 38, i * 0.3 - i * i * 0.0125, 0.13, 0.2 + i * 0.03, { attack: 0.02 },
  )),
  tucano: noteSeries(4, (i) => note('pulse25', 640 + (i % 2) * 40, 500, i * 0.33, 0.13, 0.24, { attack: 0.02, vibrato: [30, 200] })),
  araponga: [note('cristal', 1760, 1740, 0, 0.55, 0.4, { hold: 0 }), note('pulse12', 1760, 1700, 0, 0.05, 0.14)],
  bugio: [
    note('noise', 420, 780, 0, 1.7, 0.42, { attack: 0.6, hold: 0.6 }),
    note('pulse25', 128, 176, 0, 1.6, 0.16, { attack: 0.5, hold: 0.6, vibrato: [9, 120] }),
    note('noise', 760, 380, 1.5, 0.9, 0.34, { attack: 0.2, hold: 0.4 }),
  ],
  macaquinho: noteSeries(5, (i) => note('pulse12', 1250 + (i % 3) * 170, 1560, i * 0.11, 0.05, 0.18)),
  perereca: [note('pulse12', 1180, 1420, 0, 0.045, 0.26), note('pulse12', 1230, 1500, 0.1, 0.045, 0.24)],
  martelo: noteSeries(4, (i) => note('triangle', 760, 690, i * 0.17, 0.045, 0.5)), // sapo-martelo
  cururu: noteSeries(16, (i) => note('triangle', 520, 480, i * 0.062, 0.04, 0.2 + 0.24 * Math.sin((i / 15) * Math.PI))), // sapo-cururu
  ra: [note('pulse25', 210, 330, 0, 0.14, 0.24, { attack: 0.03, vibrato: [38, 260] })],
  grilo: noteSeries(3, (i) => note('pulse12', 2950, 2900, i * 0.052, 0.026, 0.17)),
  coruja: [
    note('flauta', 392, 370, 0, 0.26, 0.5, { attack: 0.05 }), note('flauta', 415, 392, 0.4, 0.13, 0.4, { attack: 0.03 }),
    note('flauta', 415, 349, 0.58, 0.5, 0.52, { attack: 0.06, vibrato: [7, 30] }),
  ],
  corujinha: noteSeries(9, (i) => note(
    'flauta', 700 - i * 16, 660 - i * 16, i * 0.12 - i * i * 0.004, 0.07, 0.3 - i * 0.018, { attack: 0.012 },
  )),
  curiango: [
    note('flauta', 1240, 1400, 0, 0.12, 0.34, { attack: 0.02 }), note('flauta', 1400, 1870, 0.17, 0.12, 0.34),
    note('flauta', 1870, 1180, 0.31, 0.3, 0.36),
  ],
  garca: [note('noise', 1000, 700, 0, 0.2, 0.3), note('pulse25', 330, 240, 0, 0.2, 0.2, { vibrato: [32, 260] })],
  irere: [
    note('flauta', 1760, 2093, 0, 0.16, 0.34, { attack: 0.02 }), note('flauta', 2093, 2030, 0.19, 0.1, 0.3),
    note('flauta', 1980, 1640, 0.32, 0.34, 0.34, { attack: 0.02 }),
  ],
  peixe: [note('noise', 2600, 900, 0, 0.09, 0.2), note('flauta', 380, 760, 0.03, 0.06, 0.24), note('noise', 2000, 700, 0.2, 0.07, 0.12)],
  gaviao: [
    note('flauta', 2350, 1650, 0, 0.6, 0.3, { attack: 0.03, hold: 0.6, vibrato: [18, 70] }),
    note('flauta', 2250, 1700, 0.75, 0.4, 0.2, { attack: 0.03 }),
  ],
  cincerro: [
    note('cristal', 698, 690, 0, 0.3, 0.26, { hold: 0 }), note('cristal', 932, 926, 0.21, 0.26, 0.18, { hold: 0 }),
    note('cristal', 698, 690, 0.5, 0.3, 0.14, { hold: 0 }),
  ],
  arara: noteSeries(2, (i) => [
    note('pulse25', 880 - i * 60, 640, i * 0.24, 0.17, 0.22, { attack: 0.02, vibrato: [34, 260] }),
    note('noise', 2100, 1300, i * 0.24, 0.15, 0.14),
  ]),
  andorinhao: noteSeries(7, (i) => note('pulse12', 2700 + (i % 2) * 340, 2250, i * 0.06, 0.035, 0.16)),
  pingo: [note('flauta', 880, 1560, 0, 0.05, 0.42), note('flauta', 1320, 1760, 0.05, 0.03, 0.12)],
  pingogrosso: [note('flauta', 420, 880, 0, 0.07, 0.5), note('triangle', 200, 330, 0, 0.05, 0.2)],
  morcego: noteSeries(5, (i) => note('pulse12', 3150 - i * 90, 2700, i * 0.05 + (i > 2 ? 0.05 : 0), 0.018, 0.12)),
  pedrinha: noteSeries(3, (i) => note('pulse25', 700 - i * 90, 520, [0, 0.13, 0.21][i], 0.02, 0.26 - i * 0.06)),
  galho: [note('noise', 1900, 700, 0, 0.03, 0.3), note('triangle', 260, 150, 0, 0.05, 0.3), note('noise', 1500, 600, 0.09, 0.03, 0.16)],
  folhas: [
    note('noise', 1200, 2100, 0, 0.7, 0.17, { attack: 0.3, hold: 0.6 }), note('noise', 1900, 1100, 0.5, 0.6, 0.12, { attack: 0.15 }),
  ],
  rangido: [
    note('pulse12', 92, 128, 0, 0.3, 0.2, { attack: 0.06, hold: 0.7, vibrato: [12, 150] }),
    note('pulse12', 120, 84, 0.36, 0.3, 0.16, { attack: 0.05, hold: 0.7, vibrato: [14, 150] }),
  ],
  soprodeareia: [
    note('noise', 1500, 2500, 0, 1.2, 0.13, { attack: 0.6, hold: 0.7 }), note('noise', 2300, 1300, 1, 0.9, 0.1, { attack: 0.1 }),
  ],
  brasa: [note('noise', 5200, 2400, 0, 0.018, 0.34), note('noise', 4200, 1800, 0.05, 0.014, 0.2)],
  estouro: [note('noise', 2400, 420, 0, 0.12, 0.42), note('triangle', 170, 70, 0, 0.09, 0.4), note('noise', 4600, 2400, 0.07, 0.02, 0.2)],
  desabar: [
    note('noise', 900, 200, 0, 0.9, 0.42, { attack: 0.05 }), note('triangle', 84, 42, 0, 0.5, 0.6, { attack: 0.02 }),
    note('noise', 1300, 500, 0.4, 0.3, 0.16),
  ],
  sino: [
    note('cristal', 440, 440, 0, 1.9, 0.4, { hold: 0 }), note('cristal', 1047, 1047, 0, 1.1, 0.13, { hold: 0 }),
    note('triangle', 220, 220, 0, 1.4, 0.18, { hold: 0 }),
  ],
  boi: [
    note('berrante', 147, 175, 0, 0.5, 0.22, { attack: 0.16, hold: 0.9 }),
    note('berrante', 175, 131, 0.48, 0.9, 0.24, { attack: 0.02, hold: 0.4 }),
  ],
  bolha: [note('triangle', 110, 270, 0, 0.13, 0.6), note('noise', 500, 900, 0.09, 0.05, 0.16)],
  estrondo: [note('noise', 600, 90, 0, 1.6, 0.5, { attack: 0.03 }), note('triangle', 72, 32, 0, 1.1, 0.7, { attack: 0.02 })],
  trovao: [
    note('noise', 900, 140, 0, 1.1, 0.4, { attack: 0.05 }), note('noise', 360, 100, 0.5, 2.2, 0.42, { attack: 0.35 }),
    note('triangle', 62, 36, 0.2, 1.8, 0.4, { attack: 0.3 }),
  ],
  chiado: [note('noise', 2600, 1700, 0, 1.5, 0.15, { attack: 0.5, hold: 0.6 })], // vapor saindo da rocha
  // estrela cadente
  risco: [
    note('cristal', 2093, 1047, 0, 0.8, 0.2, { hold: 0.2 }), note('noise', 3000, 1100, 0, 0.8, 0.07, { attack: 0.3 }),
  ],
  // lobo-guará
  guara: noteSeries(3, (i) => note(
    'pulse25', 330, 392 - i * 14, i * 0.95, 0.4, 0.2 - i * 0.03, { attack: 0.08, hold: 0.6, vibrato: [11, 90] },
  )),
  // alguém riscando a pedra com o dedo sujo de tinta
  riscado: noteSeries(3, (i) => note('noise', 1500 - i * 160, 820, i * 0.24, 0.17, 0.2 - i * 0.03, { attack: 0.05, hold: 0.5 })),
  // a festa: rojão subindo e estourando longe, biribinhas no chão e um "viva" da roda
  rojao: [
    note('noise', 900, 2300, 0, 0.6, 0.12, { attack: 0.3 }), note('noise', 1500, 260, 0.72, 0.4, 0.4), note('triangle', 120, 52, 0.72, 0.3, 0.4),
    ...noteSeries(5, (i) => note('noise', 3600, 1800, 0.86 + i * 0.07 + (i % 2) * 0.03, 0.02, 0.16)),
  ],
  biribinha: noteSeries(4, (i) => note('noise', 4200, 1500, [0, 0.16, 0.24, 0.47][i], 0.016, 0.34 - i * 0.04)),
  viva: noteSeries(3, (i) => note('coro', [262, 330, 392][i], [349, 415, 494][i], i * 0.03, 0.62, 0.16, { attack: 0.12, hold: 0.5, vibrato: [6, 24] })),
  // a mina: corrente balançando, e uma picareta lá no fundo, onde não há mais ninguém
  corrente: noteSeries(6, (i) => note('cristal', 1320 - (i % 3) * 140, 1180, i * 0.09 + (i % 2) * 0.03, 0.07, 0.13 - i * 0.012, { hold: 0 })),
  picareta: noteSeries(3, (i) => [
    note('cristal', 988, 980, i * 0.86, 0.3, 0.26 - i * 0.03, { hold: 0 }), note('noise', 2100, 800, i * 0.86, 0.02, 0.2 - i * 0.03),
  ]),
  pinto: noteSeries(3, (i) => note('pulse12', 1650 + i * 60, 2100, i * 0.14, 0.05, 0.2)),
});

// --- Leitura da partitura -----------------------------------------------------------------------------------

// Número de uma nota dentro da oitava: dó é 0, dó sustenido é 1... si é 11
const keyNumber = (name) => {
  const LETTERS = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 }, [, letter, sign] = /^([A-G])([#b]?)/.exec(name) ?? [];
  if (!letter) throw new Error(`Partitura: "${name}" não é nota`);
  return (LETTERS[letter] + { '': 0, '#': 1, b: 11 }[sign]) % 12;
};

// Quantos semitons a nota "degree" fica acima da tônica do lugar, na escala de cinco notas dele: nela, tudo combina com tudo
const stepsAbove = (place, degree) => {
  const tonic = keyNumber(place?.key ?? 'D'), notes = (place?.music?.scale ?? '').split(' ').filter(Boolean);
  const isMinor = notes.some((name) => wrap(keyNumber(name) - tonic, 12) === 3);
  const scale = isMinor ? [0, 3, 5, 7, 10] : [0, 2, 4, 7, 9];
  return scale[wrap(degree, 5)] + 12 * Math.floor(degree / 5);
};

const readScore = (() => {
  const CHORDS = {
    '': [0, 4, 7], m: [0, 3, 7], 7: [0, 4, 7, 10], m7: [0, 3, 7, 10], '7M': [0, 4, 7, 11], 6: [0, 4, 7, 9], 5: [0, 7, 12], sus: [0, 5, 7],
  };
  const DEGREES = { 1: 0, 3: 1, 5: 2, 7: 3 };
  const hertz = (midi) => 440 * 2 ** ((midi - 69) / 12);
  const midiOf = (name) => keyNumber(name) + 12 * (Number(name.at(-1)) + 1);
  const fold = (pitch, low) => low + wrap(pitch - low, 12); // leva a nota para a oitava que começa em "low"
  const chordOf = (name) => {
    const [, root, kind] = /^([A-G][#b]?)(.*)$/.exec(name) ?? [];
    if (!CHORDS[kind]) throw new Error(`Partitura: acorde "${name}" desconhecido`);
    return { root: keyNumber(root), tones: CHORDS[kind] };
  };

  const tokensOf = (text) => text.trim().split(/[\s|]+/).filter(Boolean);
  // Lista de { at, steps, token }: cada nota com o passo em que começa e quantos dura
  const notesIn = (text) => tokensOf(text).reduce((found, token, at) => {
    if (token === '.') return [...found, null];
    if (token !== '-') return [...found, { at, steps: 1, token }];
    const last = found.findLastIndex(Boolean);
    if (found.at(-1) === null || last < 0) throw new Error(`Partitura: "-" sem nota antes, no passo ${at} de "${text}"`);
    return [...found.slice(0, last), { ...found[last], steps: found[last].steps + 1 }, ...found.slice(last + 1)];
  }, []).filter(Boolean);

  // As notas de um "x" ou de um grau, no acorde deste compasso. "x" toca a terça e a última do acorde; a tônica fica com o baixo
  const pitchesOf = (token, { root, tones }, low, folded) => {
    if (token === 'x') return [tones[1], tones.at(-1)].map((tone) => fold(root + tone, low));
    if (token === '8') return [fold(root, low) + 12];
    const tone = tones[DEGREES[token]] ?? tones.at(-1);
    if (DEGREES[token] === undefined) throw new Error(`Partitura: "${token}" não é grau nem acorde`);
    return [folded ? fold(root + tone, low) : fold(root, low) + tone];
  };

  // A segunda voz de uma dupla: "degrees" graus da escala acima. Onde essa nota briga com o acorde e a quarta justa não, a quarta
  const above = (midi, scale, degrees, { root, tones }) => {
    const place = scale.indexOf(midi % 12), fits = (pitch) => tones.includes(wrap(pitch - root, 12));
    if (place < 0) return midi + 4;
    const partner = midi + wrap(scale[(place + degrees) % scale.length] - midi, 12);
    return fits(midi) && !fits(partner) && fits(midi + 5) ? midi + 5 : partner;
  };

  // Transforma a música em listas de notas por passo do laço: { base, leads, drums }
  return ({ chords, bar, bass, comp, lead, scale = '', drums = {}, tempo, beat, swing = 0, gain: loud = 1 }) => {
    const harmony = tokensOf(chords).map(chordOf), steps = harmony.length * bar, tones = tokensOf(scale).map(keyNumber);
    const empty = () => Array.from({ length: steps }, () => []), base = empty();
    [bass, comp].filter(Boolean).forEach(({ with: instrument, line, low, gain = 1 }, part) => {
      const { length } = tokensOf(line), found = notesIn(line);
      if (length % bar) throw new Error(`Partitura: "${line}" não fecha o compasso de ${bar}`);
      for (let from = 0; from < steps; from += length) found.filter(({ at }) => from + at < steps).forEach(({ at, steps: long, token }) => {
        const pitches = pitchesOf(token, harmony[Math.floor((from + at) / bar)], low, part === 0);
        base[from + at].push(...pitches.map((midi) => ({ instrument, hz: hertz(midi), steps: long, gain })));
      });
    });
    const leads = (lead?.phrases ?? []).map((phrase) => phrase && notesIn(phrase).reduce((all, { at, steps: long, token }) => {
      if (at >= steps) throw new Error(`Partitura: a frase "${phrase.slice(0, 30)}..." é mais comprida que o laço`);
      const midi = midiOf(token), chord = harmony[Math.floor(at / bar)];
      const sung = [midi, ...(lead.second ? [above(midi, tones, lead.second, chord)] : [])];
      all[at].push(...sung.map((pitch, voice) => (
        { instrument: lead.with, hz: hertz(pitch), steps: long, gain: (lead.gain ?? 1) * (voice ? 0.62 : 1) }
      )));
      return all;
    }, empty()));
    const kit = Object.entries(drums).map(([name, { hits, from }]) => ({ name, hits, from }));
    return { steps, base, leads, tempo, beat, swing, gain: loud, drums: kit };
  };
})();

// --- Os lugares ------------------------------------------------------------------------------------------------

// O lado de dentro de toda gruta: ar parado, um rio lá embaixo e gotas
const CAVE_SOUNDS = deepFreeze({
  layers: [
    { filter: 'lowpass', tone: [130, 230], gain: 0.26, rate: 0.5, sway: [2, 6], calm: 0.5 },
    { filter: 'bandpass', tone: [330, 520], q: 1.4, gain: 0.07, sway: [0.5, 1.4], calm: 0.4 },
  ],
  calls: [
    { name: 'pingo', every: [0.9, 3.6], gain: 0.42 }, { name: 'pingogrosso', every: [2.8, 7.5], gain: 0.34 },
    { name: 'pedrinha', every: [9, 22], gain: 0.3 }, { name: 'morcego', every: [9, 24], gain: 0.3 },
  ],
  echo: 0.5,
});
