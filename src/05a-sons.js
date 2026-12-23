/* =====================================================================================================
   5. ÁUDIO: tudo sintetizado na hora com Web Audio, sem nenhum arquivo
     05a .. os timbres, os efeitos e os sons contínuos       05b .. o ambiente e a música de cada lugar
     05c .. o motor que toca isso e o ouvido que escuta o jogo

   Cada efeito é uma lista de notas:
     wave ........ 'pulse12', 'pulse25', 'square', 'triangle', 'noise' (chiado) ou um dos TIMBRES
     from, to .... frequência inicial e final em Hz (no chiado, do agudo ao grave)
     at, length .. início e duração em segundos
     gain ........ volume relativo
     shape ....... opcional: attack, segundos até o volume cheio; hold, que parte da duração ele se segura antes de sumir;
                   vibrato [vezes por segundo, centésimos de semitom]
   Um efeito com mais de uma forma (passo na terra, na pedra...) é um objeto { forma: lista }.
   As melodias usam a escala nordestina (quarta aumentada e sétima menor), a cor do baião, e são escritas em ré: o motor as
   leva para o tom do lugar.
   ===================================================================================================== */

const note = (wave, from, to, at, length, gain, shape = {}) => ({ wave, from, to, at, length, gain, ...shape });

// Quanto há de cada harmônico, do som fundamental para cima
const TIMBRES = deepFreeze({
  flauta: [1, 0.14, 0.05],
  assobio: [1, 0.02],
  viola: [1, 0.62, 0.5, 0.3, 0.2, 0.2, 0.12, 0.08],
  sanfona: [1, 0.5, 0.66, 0.28, 0.4, 0.16, 0.2, 0.08, 0.1, 0.05],
  rabeca: [1, 0.8, 0.5, 0.42, 0.3, 0.24, 0.15, 0.12, 0.09, 0.06],
  berrante: [1, 0.9, 0.85, 0.6, 0.4, 0.22, 0.12, 0.06],
  coro: [0.8, 1, 0.7, 0.26, 0.1, 0.12, 0.09, 0.03],
  cristal: [1, 0, 0, 0.3, 0, 0, 0, 0.08],
  marimba: [1, 0, 0, 0.26, 0, 0, 0, 0, 0, 0.05],
  baixo: [1, 0.55, 0.3, 0.14, 0.07],
});

// Sequência de notas parecidas: "count" vezes, cada uma feita por create(i)
const noteSeries = (count, create) => Array.from({ length: count }, (_, i) => create(i)).flat();

const SOUNDS = deepFreeze({
  // --- o tatu ---
  jump: [note('pulse25', 260, 690, 0, 0.13, 0.42), note('triangle', 130, 340, 0, 0.1, 0.5)],
  roll: [note('noise', 2600, 900, 0, 0.09, 0.16), note('triangle', 210, 95, 0, 0.1, 0.55)],
  step: {
    terra: [note('noise', 1000, 520, 0, 0.03, 0.1), note('triangle', 170, 95, 0, 0.034, 0.16)],
    pedra: [note('noise', 3400, 1900, 0, 0.016, 0.085), note('pulse25', 620, 470, 0, 0.018, 0.06)],
    areia: [note('noise', 3600, 1700, 0, 0.06, 0.075, { attack: 0.016 })],
    madeira: [note('triangle', 330, 235, 0, 0.042, 0.2), note('noise', 1300, 700, 0, 0.018, 0.07)],
    agua: [note('noise', 2300, 3200, 0, 0.055, 0.08, { attack: 0.012 }), note('flauta', 430, 880, 0.01, 0.04, 0.09)],
  },
  land: {
    terra: [note('noise', 1100, 380, 0, 0.055, 0.2)],
    pedra: [note('noise', 2600, 900, 0, 0.04, 0.17), note('triangle', 240, 130, 0, 0.05, 0.2)],
    areia: [note('noise', 3000, 1000, 0, 0.1, 0.15, { attack: 0.01 })],
    madeira: [note('triangle', 260, 150, 0, 0.07, 0.29), note('noise', 1300, 500, 0, 0.04, 0.1)],
    agua: [note('noise', 2600, 1200, 0, 0.09, 0.16), note('flauta', 380, 760, 0.02, 0.06, 0.12)],
  },
  thump: [note('noise', 1300, 260, 0, 0.09, 0.22), note('triangle', 150, 58, 0, 0.12, 0.42)], // queda de muito alto
  thud: [note('triangle', 210, 84, 0, 0.1, 0.62), note('noise', 1700, 420, 0, 0.06, 0.24)], // de bola contra a parede
  climb: {
    parede: [note('noise', 2100, 1000, 0, 0.05, 0.16), note('triangle', 200, 130, 0, 0.05, 0.22)],
    cipo: [note('noise', 1500, 2600, 0, 0.07, 0.12, { attack: 0.02 }), note('triangle', 190, 300, 0, 0.09, 0.3)],
  },
  scratch: {
    parede: [note('noise', 2600, 1500, 0, 0.035, 0.12)],
    cipo: [note('noise', 1300, 2000, 0, 0.045, 0.08, { attack: 0.014 }), note('triangle', 250, 290, 0, 0.03, 0.08)],
  },
  dig: [note('noise', 1500, 600, 0, 0.06, 0.3), note('triangle', 120, 80, 0, 0.05, 0.4)],
  stumble: [note('noise', 4200, 420, 0, 0.2, 0.6), note('square', 230, 70, 0, 0.2, 0.4), note('triangle', 170, 50, 0, 0.24, 0.8)],
  bump: [note('triangle', 190, 90, 0, 0.12, 0.7), note('noise', 1500, 500, 0, 0.07, 0.25)],
  bounce: {
    bicho: [note('pulse25', 240, 880, 0, 0.16, 0.4), note('triangle', 120, 440, 0, 0.14, 0.5)],
    madeira: [ // folha larga, rede: cede macio e devolve
      note('triangle', 140, 470, 0, 0.17, 0.56), note('noise', 1300, 2900, 0, 0.1, 0.13, { attack: 0.03 }), note('pulse25', 280, 700, 0.03, 0.12, 0.17),
    ],
    cogumelo: [note('flauta', 170, 620, 0, 0.22, 0.42, { vibrato: [16, 120] }), note('triangle', 105, 330, 0, 0.17, 0.5)],
    garca: [ // a mola e a bronca dela
      note('pulse25', 240, 880, 0, 0.15, 0.3), note('triangle', 120, 440, 0, 0.13, 0.45),
      ...[0.1, 0.27].flatMap((at, i) => [note('pulse12', 640 - i * 90, 430 - i * 60, at, 0.12, 0.2, { vibrato: [36, 260] }), note('noise', 1700, 850, at, 0.1, 0.13)]),
    ],
    seriema: [ // sai rindo
      note('pulse25', 240, 880, 0, 0.15, 0.3), note('triangle', 120, 440, 0, 0.13, 0.45),
      ...noteSeries(6, (i) => note('pulse25', 1240 - i * 62, 860 - i * 48, 0.1 + i * 0.085 - i * i * 0.003, 0.06, 0.19 - i * 0.014)),
    ],
  },
  burn: [note('noise', 5200, 900, 0, 0.18, 0.5), note('square', 300, 90, 0, 0.16, 0.35)],
  caught: [note('noise', 5200, 300, 0, 0.7, 0.66), note('square', 210, 42, 0, 0.32, 0.35), note('triangle', 160, 34, 0.02, 0.4, 0.8)],

  // --- na água e na lama ---
  splash: {
    agua: [note('noise', 3400, 700, 0, 0.18, 0.35), note('triangle', 300, 120, 0, 0.12, 0.4), note('flauta', 420, 900, 0.12, 0.06, 0.12)],
    fundo: [ // mergulho de muito alto
      note('noise', 3800, 260, 0, 0.5, 0.34), note('triangle', 210, 44, 0, 0.3, 0.48),
      note('noise', 1500, 3400, 0.1, 0.3, 0.08, { attack: 0.14 }),
      ...noteSeries(4, (i) => note('flauta', 260 + i * 70, 620 + i * 110, 0.3 + i * 0.08, 0.06, 0.1)),
    ],
    lama: [note('noise', 900, 240, 0, 0.16, 0.34), note('triangle', 170, 70, 0, 0.12, 0.45), note('triangle', 90, 190, 0.1, 0.07, 0.3)],
    areia: [note('noise', 2600, 900, 0, 0.3, 0.24, { attack: 0.012 }), note('triangle', 150, 58, 0, 0.11, 0.42)],
  },
  stroke: [note('noise', 1300, 700, 0, 0.09, 0.14), note('triangle', 240, 360, 0, 0.08, 0.3)],
  dive: [
    note('noise', 1500, 320, 0, 0.16, 0.18),
    ...noteSeries(4, (i) => note('flauta', 300 + i * 90, 640 + i * 120, 0.06 + i * 0.07, 0.05, 0.17)),
  ],
  bubble: [note('flauta', 340, 800, 0, 0.05, 0.16), note('flauta', 460, 980, 0.09, 0.04, 0.1)],
  squelch: { // o arranco de cada pulo no atoleiro
    lama: [note('noise', 760, 260, 0, 0.11, 0.26), note('triangle', 110, 210, 0.02, 0.09, 0.4)],
    areia: [note('noise', 1300, 2900, 0, 0.16, 0.2, { attack: 0.05 }), note('triangle', 120, 185, 0, 0.09, 0.36)],
  },

  // --- o que se pega e se quebra ---
  pick: [note('pulse25', 1175, 1175, 0, 0.04, 0.36), note('pulse25', 1760, 1760, 0.04, 0.09, 0.36)],
  munch: [note('square', 330, 210, 0, 0.04, 0.4), note('square', 390, 250, 0.06, 0.05, 0.4)],
  chirp: [note('pulse12', 2100, 3100, 0, 0.05, 0.42), note('pulse12', 2500, 3500, 0.07, 0.06, 0.42)],
  treasure: [
    note('pulse25', 587, 587, 0, 0.08, 0.32), note('pulse25', 740, 740, 0.08, 0.08, 0.32), note('pulse25', 880, 880, 0.16, 0.08, 0.32),
    note('pulse25', 1175, 1175, 0.24, 0.3, 0.36), note('triangle', 294, 294, 0, 0.24, 0.6), note('triangle', 440, 440, 0.24, 0.3, 0.6),
  ],
  smash: [note('noise', 5200, 700, 0, 0.16, 0.55), note('square', 160, 60, 0, 0.12, 0.35), note('noise', 2400, 900, 0.07, 0.14, 0.3)],
  // uma passagem escondida se abre: um sopro e duas notas de brilho
  hush: [
    note('noise', 2400, 900, 0, 0.3, 0.12, { attack: 0.08 }), note('cristal', 1175, 1175, 0.05, 0.4, 0.2, { hold: 0 }),
    note('cristal', 1661, 1661, 0.16, 0.55, 0.18, { hold: 0 }),
  ],

  // --- o que o lugar faz ---
  crystal: [
    note('cristal', 587, 587, 0, 1.1, 0.4, { hold: 0 }), note('cristal', 1175, 1175, 0.03, 0.7, 0.14, { hold: 0 }),
    note('triangle', 294, 294, 0, 0.3, 0.16, { attack: 0.02 }),
  ],
  // um cristal pequeno que acende: curto e baixo, porque muitos acendem em fila
  chime: [note('cristal', 1175, 1175, 0, 0.5, 0.17, { hold: 0 }), note('cristal', 2349, 2349, 0.02, 0.28, 0.05, { hold: 0 })],
  glow: [note('flauta', 440, 587, 0, 0.3, 0.17, { attack: 0.06 }), note('flauta', 880, 880, 0.14, 0.34, 0.09, { attack: 0.05 })],
  gush: {
    agua: [note('noise', 1500, 3800, 0, 0.42, 0.24, { attack: 0.05 }), note('triangle', 90, 230, 0, 0.2, 0.3)],
    vapor: [note('noise', 3000, 6400, 0, 0.5, 0.17, { attack: 0.04 }), note('noise', 700, 1300, 0, 0.24, 0.16)],
    lava: [note('noise', 900, 2400, 0, 0.36, 0.26, { attack: 0.04 }), note('triangle', 64, 150, 0, 0.3, 0.53)],
    areia: [note('noise', 2300, 4600, 0, 0.4, 0.13, { attack: 0.08 }), note('triangle', 80, 170, 0, 0.18, 0.24)],
    vento: [note('noise', 700, 2100, 0, 0.7, 0.13, { attack: 0.3, hold: 0.7 }), note('flauta', 660, 990, 0.06, 0.55, 0.07, { attack: 0.22, vibrato: [7, 30] })],
    bolha: noteSeries(5, (i) => [ // borbulhar grave e curto: o que flutua ali vai afundar
      note('triangle', 92 + i * 13, 205 + i * 30, i * 0.085, 0.062, 0.5), note('flauta', 270 + i * 34, 640 + i * 80, i * 0.085, 0.05, 0.3),
    ]),
  },
  crash: {
    pedra: [note('noise', 2600, 300, 0, 0.26, 0.5), note('triangle', 120, 45, 0, 0.22, 0.7)],
    madeira: [
      note('noise', 2000, 260, 0, 0.32, 0.42), note('square', 116, 48, 0, 0.18, 0.3), note('triangle', 98, 42, 0, 0.3, 0.8),
      note('noise', 3200, 1400, 0.1, 0.05, 0.24), note('noise', 2700, 1100, 0.19, 0.06, 0.16),
    ],
    lava: [
      note('triangle', 104, 34, 0, 0.36, 0.75), note('noise', 2600, 220, 0, 0.36, 0.4),
      note('noise', 5200, 2600, 0.14, 0.4, 0.08, { attack: 0.06 }),
    ],
    cristal: [
      note('noise', 5200, 1500, 0, 0.14, 0.32), note('triangle', 150, 62, 0, 0.14, 0.5),
      ...[1760, 1319, 2217, 988].map((tone, i) => note('cristal', tone, tone, 0.02 + i * 0.045, 0.26, 0.13, { hold: 0 })),
    ],
    agua: [note('noise', 3000, 500, 0, 0.3, 0.4), note('triangle', 160, 60, 0, 0.18, 0.5)],
    barro: [ // racha como pote
      note('noise', 1900, 480, 0, 0.13, 0.4), note('triangle', 170, 66, 0, 0.15, 0.5),
      ...[540, 410, 470].map((tone, i) => note('pulse25', tone, tone * 0.62, 0.02 + i * 0.05, 0.035, 0.17 - i * 0.03)),
    ],
    estrela: [ // caco de céu que bate no chão e fica tilintando
      note('noise', 4600, 260, 0, 0.32, 0.46), note('triangle', 150, 38, 0, 0.3, 0.72),
      ...[2637, 1976, 3136].map((tone, i) => note('cristal', tone, tone, 0.05 + i * 0.07, 0.5, 0.1, { hold: 0 })),
    ],
    ouro: [ // a casca de ouro cede: um baque e um sino que se espalha
      note('triangle', 132, 50, 0, 0.32, 0.7), note('noise', 4200, 900, 0, 0.2, 0.3),
      ...[880, 1109, 1319, 1760, 2217].map((tone, i) => note('cristal', tone, tone, 0.04 + i * 0.055, 0.9 - i * 0.08, 0.17, { hold: 0 })),
    ],
  },
  creak: [ // árvore rangendo antes de tombar
    note('pulse12', 74, 128, 0, 0.42, 0.3, { attack: 0.06, hold: 0.8, vibrato: [13, 160] }),
    note('pulse12', 156, 92, 0.38, 0.46, 0.34, { attack: 0.03, hold: 0.7, vibrato: [17, 190] }), note('noise', 1700, 900, 0.66, 0.05, 0.14),
  ],
  // pedrinhas escorrendo: alguma coisa vai cair
  growl: [ // bicho grande avisando que vai saltar
    note('pulse25', 98, 66, 0, 0.95, 0.3, { attack: 0.14, hold: 0.6, vibrato: [24, 260] }),
    note('noise', 520, 240, 0, 1, 0.42, { attack: 0.18, hold: 0.5 }), note('triangle', 74, 52, 0.05, 0.8, 0.3, { attack: 0.1 }),
  ],
  rattle: noteSeries(6, (i) => [
    note('noise', 2400 - i * 90, 1100, i * 0.085 + (i % 2) * 0.02, 0.03, 0.13 + i * 0.012),
    note('triangle', 210, 150, i * 0.085, 0.03, 0.1),
  ]),
  crumble: [note('noise', 1900, 420, 0, 0.24, 0.26), note('triangle', 130, 66, 0, 0.14, 0.4), note('noise', 2600, 1500, 0.14, 0.05, 0.12)],
  // bomba de lava descendo
  whistling: [
    note('flauta', 1500, 520, 0, 0.55, 0.16, { attack: 0.1, hold: 0.8 }),
    note('noise', 2600, 900, 0, 0.55, 0.12, { attack: 0.2, hold: 0.8 }),
  ],
  ignite: [note('noise', 800, 2700, 0, 0.17, 0.17, { attack: 0.07 }), note('triangle', 90, 150, 0, 0.12, 0.2)],
  // o jato borbulha antes de sair
  gurgle: noteSeries(6, (i) => note('triangle', 120 + i * 24, 230 + i * 44, i * 0.15 - i * i * 0.009, 0.085, 0.15 + i * 0.034)),
  // a rajada vem vindo: o capim deita e assobia
  whistle: [
    note('noise', 900, 2300, 0, 0.95, 0.09, { attack: 0.6, hold: 0.8 }),
    note('flauta', 587, 988, 0.08, 0.8, 0.078, { attack: 0.35, hold: 0.7, vibrato: [7, 25] }),
  ],
  comet: [ // cruza o céu em 1,7 s, crescendo até o baque
    note('noise', 700, 4200, 0, 1.72, 0.4, { attack: 1.5, hold: 0.95 }),
    note('triangle', 190, 58, 0, 1.72, 0.5, { attack: 1.3, hold: 0.95 }),
    note('flauta', 1900, 420, 0, 1.72, 0.14, { attack: 0.5, hold: 0.9, vibrato: [9, 40] }),
  ],
  impact: [note('noise', 4200, 200, 0, 0.8, 0.7), note('triangle', 110, 30, 0, 0.6, 0.83), note('square', 90, 40, 0.02, 0.3, 0.3)],
  lavarise: [ // a lava acordou e vai subir
    note('triangle', 46, 92, 0, 1.5, 0.75, { attack: 0.7, hold: 0.7 }),
    note('square', 52, 98, 0.1, 1.3, 0.13, { attack: 0.6, hold: 0.7, vibrato: [7, 90] }),
    note('noise', 380, 1500, 0, 1.6, 0.34, { attack: 1.1, hold: 0.8 }),
  ],
  carcara: noteSeries(3, (i) => [note('pulse25', 940 - i * 40, 660, i * 0.13, 0.09, 0.16), note('noise', 2300, 1500, i * 0.13, 0.07, 0.1)]),
  flutter: noteSeries(6, (i) => note('noise', 1500, 900, i * 0.055, 0.03, 0.12 - i * 0.014, { attack: 0.008 })),
  crackle: [note('noise', 6400, 3000, 0, 0.02, 0.35)],
  ember: [note('noise', 3600, 500, 0, 0.22, 0.4), note('triangle', 140, 50, 0, 0.2, 0.6)],
  rain: [ // a chuva chegando
    note('noise', 1100, 2600, 0, 4, 0.2, { attack: 3, hold: 0.8 }), note('noise', 500, 1100, 0.4, 3.6, 0.16, { attack: 2.6, hold: 0.8 }),
    ...noteSeries(9, (i) => note( // os primeiros pingos
      'flauta', 760 + ((i * 370) % 640), 1250 + ((i * 370) % 640), 0.3 + 2.4 * (i / 9) ** 0.7, 0.045, 0.07 + i * 0.008,
    )),
  ],
  hatch: [ // três rachaduras, a casca abre e o filhote pia
    ...[0, 0.24, 0.42].flatMap((at, i) => [
      note('noise', 4600, 1900, at, 0.03, 0.24 + i * 0.03), note('triangle', 520 + i * 90, 300, at, 0.03, 0.2),
    ]),
    note('pulse25', 420, 1240, 0.6, 0.1, 0.3), note('noise', 3400, 1500, 0.6, 0.09, 0.2),
    note('pulse12', 1750, 2350, 0.78, 0.07, 0.24), note('pulse12', 1980, 2790, 0.9, 0.1, 0.26),
    ...[587, 740, 880, 1175].map((tone, i) => note('cristal', tone, tone, 0.72 + i * 0.09, 0.5, 0.2, { hold: 0 })),
  ],

  // --- musiquinhas ---
  // largada: um rasgueado na viola
  start: [294, 440, 587, 740, 880].map((tone, i) => note('viola', tone, tone, i * 0.045, 0.75 - i * 0.05, 0.25, { hold: 0 })),
  arrive: [
    note('noise', 2600, 600, 0, 0.36, 0.16, { attack: 0.03 }), note('triangle', 294, 294, 0, 0.34, 0.4, { attack: 0.02 }),
    note('triangle', 440, 440, 0.06, 0.34, 0.3, { attack: 0.02 }),
  ],
  vereda: [ // fase completa
    note('pulse25', 587, 587, 0.34, 0.1, 0.21), note('pulse25', 740, 740, 0.45, 0.1, 0.21), note('pulse25', 880, 880, 0.56, 0.16, 0.23),
    note('pulse25', 831, 831, 0.74, 0.09, 0.19), note('pulse25', 988, 988, 0.85, 0.16, 0.23), note('pulse25', 1175, 1175, 1.04, 0.6, 0.24),
    note('pulse12', 740, 740, 1.04, 0.6, 0.14), note('triangle', 147, 147, 0.34, 0.2, 0.53), note('triangle', 220, 220, 0.56, 0.16, 0.48),
    note('triangle', 165, 165, 0.74, 0.27, 0.51), note('triangle', 147, 147, 1.04, 0.5, 0.57),
  ],
  haven: [ // a chuva chegou: a caixinha sobe devagar, o coro se abre como o céu e a flauta pousa por cima
    ...[587, 740, 880, 1175, 1480].map((tone, i) => note('cristal', tone, tone, i * 0.17, 1.5, 0.32 - i * 0.02, { hold: 0 })),
    ...[1319, 1175, 988, 1109, 1175].map((tone, i) => note('cristal', tone, tone, 1.02 + i * 0.21, 1.2, 0.24, { hold: 0 })),
    note('triangle', 147, 147, 0, 1, 0.5, { attack: 0.05, hold: 0.5 }), note('triangle', 196, 196, 1.02, 0.6, 0.46, { attack: 0.04, hold: 0.5 }),
    note('triangle', 220, 220, 1.65, 0.3, 0.44, { attack: 0.03, hold: 0.5 }), note('triangle', 147, 147, 1.9, 1.7, 0.5, { attack: 0.04, hold: 0.4 }),
    note('coro', 370, 370, 0.3, 1.5, 0.15, { attack: 0.4, hold: 0.5 }), note('coro', 440, 440, 0.3, 3, 0.13, { attack: 0.5, hold: 0.5 }),
    note('coro', 294, 294, 1.8, 1.9, 0.16, { attack: 0.3, hold: 0.4 }),
    note('flauta', 880, 880, 1.02, 0.4, 0.22, { attack: 0.05, hold: 0.6 }), note('flauta', 988, 988, 1.44, 0.4, 0.22, { attack: 0.04, hold: 0.6 }),
    note('flauta', 1175, 1175, 1.88, 1.6, 0.25, { attack: 0.05, hold: 0.45, vibrato: [5.2, 15] }),
  ],
  record: [ // fase completa, com recorde ou ovo novo
    note('pulse25', 587, 587, 0.34, 0.1, 0.25), note('pulse25', 740, 740, 0.45, 0.1, 0.25), note('pulse25', 880, 880, 0.56, 0.16, 0.26),
    note('pulse25', 831, 831, 0.74, 0.09, 0.23), note('pulse25', 988, 988, 0.85, 0.16, 0.26), note('pulse25', 1047, 1047, 1.04, 0.1, 0.26),
    note('pulse25', 988, 988, 1.15, 0.1, 0.26), note('pulse25', 1175, 1175, 1.26, 0.1, 0.26), note('pulse25', 1480, 1480, 1.37, 0.72, 0.26),
    note('pulse12', 880, 880, 1.37, 0.72, 0.16), note('triangle', 147, 147, 0.34, 0.2, 0.55), note('triangle', 220, 220, 0.56, 0.16, 0.51),
    note('triangle', 165, 165, 0.74, 0.27, 0.53), note('triangle', 220, 220, 1.04, 0.3, 0.51), note('triangle', 147, 147, 1.37, 0.6, 0.6),
  ],
  prize: [ // conquista
    note('pulse12', 880, 880, 0, 0.07, 0.3), note('pulse12', 1175, 1175, 0.08, 0.07, 0.3), note('pulse12', 1319, 1319, 0.16, 0.07, 0.3),
    note('pulse12', 1760, 1760, 0.24, 0.16, 0.32), note('pulse12', 1661, 1661, 0.42, 0.07, 0.28),
    note('pulse12', 1760, 1760, 0.5, 0.42, 0.32),
    note('triangle', 294, 294, 0, 0.22, 0.5), note('triangle', 440, 440, 0.24, 0.24, 0.5), note('triangle', 294, 294, 0.5, 0.42, 0.55),
  ],
  // ovo secreto: uma harpa que sobe, um sino que canta e um acorde que fica
  secret: [
    ...[294, 440, 587, 740, 880, 1109].map((tone, i) => note('viola', tone, tone, i * 0.062, 0.9 - i * 0.05, 0.24, { hold: 0 })),
    note('triangle', 147, 147, 0, 0.7, 0.55, { hold: 0.2 }), note('triangle', 220, 220, 0.4, 1.7, 0.36, { attack: 0.06, hold: 0.5 }),
    note('cristal', 1480, 1480, 0.42, 0.7, 0.36, { hold: 0 }), note('cristal', 1319, 1319, 0.63, 0.6, 0.32, { hold: 0 }),
    note('cristal', 1661, 1661, 0.84, 0.7, 0.35, { hold: 0 }),
    note('flauta', 1760, 1760, 1.06, 1.15, 0.27, { attack: 0.05, hold: 0.45, vibrato: [5.5, 16] }),
    note('cristal', 1760, 1760, 1.06, 1.1, 0.24, { hold: 0 }),
    note('coro', 370, 370, 0.42, 1.8, 0.17, { attack: 0.3, hold: 0.5 }),
    note('coro', 554, 554, 0.42, 1.8, 0.13, { attack: 0.35, hold: 0.5 }),
    ...[2217, 2637, 2960, 3520].map((tone, i) => note('cristal', tone, tone, 1.34 + i * 0.12, 0.6, 0.075, { hold: 0 })),
  ],
  gameOver: [
    note('pulse25', 587, 587, 0.5, 0.13, 0.3), note('pulse25', 523, 523, 0.64, 0.13, 0.3), note('pulse25', 415, 415, 0.78, 0.13, 0.3),
    note('pulse25', 440, 294, 0.92, 0.5, 0.32), note('triangle', 147, 147, 0.5, 0.26, 0.6), note('triangle', 110, 73, 0.92, 0.5, 0.65),
  ],

  // --- telas ---
  stamp: [ // carimbo de um selo: a pancada, o rangido da tinta e um brilho
    note('triangle', 190, 62, 0, 0.1, 0.75), note('noise', 1500, 420, 0, 0.055, 0.34), note('square', 320, 210, 0, 0.03, 0.2),
    note('cristal', 1175, 1175, 0.09, 0.5, 0.2, { hold: 0 }), note('cristal', 1760, 1760, 0.14, 0.5, 0.15, { hold: 0 }),
  ],
  buy: [
    note('pulse25', 660, 660, 0, 0.06, 0.42), note('pulse25', 880, 880, 0.06, 0.06, 0.42),
    note('pulse25', 1320, 1320, 0.12, 0.16, 0.44),
  ],
  denied: [note('square', 196, 196, 0, 0.07, 0.38), note('square', 147, 147, 0.09, 0.12, 0.38)],
  click: [note('pulse25', 740, 740, 0, 0.04, 0.36)],
  toggle: [note('pulse25', 660, 660, 0, 0.05, 0.38), note('pulse25', 990, 990, 0.05, 0.09, 0.38)],
});

// De que uma coisa é feita, pelas palavras do nome do desenho dela ("skin"): é o que escolhe a forma de um baque, de um jato,
// do passo em cima dela. Planta de qualquer tipo conta como madeira, e nome que não diz nada, como pedra. Em "grutaCristal",
// o id da fase na frente não entra na leitura
const SKIN_FORMS = [
  ['lava', /^(lava|magma|bomba|brasa|fogo|ardente)/], ['vapor', /^(vapor|fuma|enxofre|gas$)/],
  ['bolha', /^bolha/], ['vento', /^(vento|rajada)/], ['agua', /^(agua|cascata|cachoeira|chuva|bica|jato$|jorro|queda|olho$|mergulho)/],
  ['cristal', /^(crista|quartzo|geodo|ametista)/], ['areia', /^(areia|duna|poeira)/], ['ouro', /^(ouro|dourad)/], ['estrela', /^(estrela|meteor|cometa)/],
  ['barro', /^(barro|pote|cupinzeiro|telha|tijolo)/], ['cogumelo', /^(cogumelo|chapeu)/], ['garca', /^(garca|tuiuiu|soco$)/], ['seriema', /^(seriema|ema$|galinha|galo$)/],
  ['bicho', /^(capivara|capy$|tigre|veado|mamae|tamandua|anta$|lobo|jacare|sapo|ra$|gamba|bicho|boi$|vaca|bode|cabra|porco|jumento|mico|macaco)/],
  ['madeira', new RegExp(`^(${[
    'madeira|arvore|tronco|tora$|toras|toco|galho|raiz|cipo|folha|tabua|ripa|viga|poste|cerca|porteira|ponte|pinguela|escada|canoa|barco|assoalho|varal',
    'palmeira|buriti|coqueiro|eucalipto|ipe$|jatoba|samauma|sumauma|embauba|angico|aroeira|pequizeiro|bambu|taquara|canela',
    'vitoria|regia|palha|sape$|capim|ninho|rede$|bromelia|aguape|puca$|bandeira|balao|lona|toldo|feno|palco|coreto|caixa|carroca|balde|barril',
    'premio|escora|trilho|vagonete|dormente',
  ].join('|')})`)],
];
const formOfSkin = (() => {
  const known = new Map();
  const read = (skin) => {
    const words = skin.split(/(?=[A-Z])|[^A-Za-z]+/).filter(Boolean).map((word) => word.toLowerCase());
    const own = words.length > 1 && words[0] in SOUNDSCAPES ? words.slice(1) : words;
    return SKIN_FORMS.find(([, test]) => own.some((word) => test.test(word)))?.[0] ?? 'pedra';
  };
  return (skin) => {
    if (!skin) return undefined;
    if (!known.has(skin)) known.set(skin, read(skin));
    return known.get(skin);
  };
})();

// Jeito de tocar, para quem não é só "toque as notas":
//   form ..... de onde sai a forma, quando o pedido não diz: 'floor', o piso; 'grip', onde ele se agarra; 'mire', o atoleiro
//   every .... só um a cada tantos pedidos soa          vary ..... quanto a altura e o volume mudam de uma vez para a outra
//   tuned .... vai para o tom do lugar                  climbs ... repetido depressa, passeia pela escala
//   ducks .... a música abaixa enquanto ele toca        waits .... espera a musiquinha anterior acabar
//   gap ...... segundos em que ele não se repete
//   weight ... importância: falta voz, sai quem tem menos (o comum é 2; música e bichos têm 1)
const SOUND_MANNERS = deepFreeze({
  step: { form: 'floor', every: 2, vary: 0.12, weight: 1 },
  land: { form: 'floor', vary: 0.06, gap: 0.12 },
  climb: { form: 'grip', vary: 0.06, gap: 0.12 },
  scratch: { form: 'grip', every: 2, vary: 0.1, weight: 1 },
  crackle: { vary: 0.25, weight: 1 },
  stroke: { vary: 0.08 },
  bubble: { vary: 0.2, weight: 1 },
  dive: { vary: 0.06, gap: 0.5 },
  carcara: { vary: 0.06, gap: 0.4 },
  flutter: { vary: 0.12, gap: 0.12, weight: 1 },
  squelch: { form: 'mire', vary: 0.12 },
  dig: { vary: 0.08 },
  rattle: { vary: 0.08 },
  creak: { vary: 0.08 },
  growl: { vary: 0.08 },
  gurgle: { vary: 0.08 },
  whistle: { vary: 0.06 },
  pick: { tuned: true, climbs: true },
  crystal: { tuned: true },
  chime: { tuned: true, weight: 1 },
  glow: { tuned: true },
  hush: { tuned: true },
  treasure: { tuned: true, ducks: true, weight: 3 },
  secret: { tuned: true, ducks: true, weight: 4 },
  start: { tuned: true, weight: 3 },
  arrive: { tuned: true, weight: 3 },
  vereda: { tuned: true, ducks: true, waits: true, weight: 4 },
  record: { tuned: true, ducks: true, waits: true, weight: 4 },
  haven: { tuned: true, ducks: true, weight: 4 },
  prize: { tuned: true, ducks: true, waits: true, weight: 3 },
  gameOver: { tuned: true, ducks: true, weight: 4 },
  hatch: { tuned: true, weight: 3 },
  stamp: { tuned: true, weight: 3 },
});

// Sons contínuos: chiado que passa por um filtro. O nível, de 0 a 1, diz o volume e onde o filtro fica entre os dois tons
//   filter, tone, q .. o filtro, as frequências dele com nível 0 e com nível 1, e o quanto ele aperta
//   gain ............. volume com nível 1             rate ..... rapidez do chiado: mais baixo, mais grave e rachado
//   beat ............. [batidas por segundo com nível 0, com nível 1, profundidade]: o volume pulsa
const LOOP_SOUNDS = deepFreeze({
  roll: { filter: 'lowpass', tone: [170, 720], gain: 0.62, rate: 0.6, beat: [5, 15, 0.6] }, // a bola rolando
  fire: { filter: 'lowpass', tone: [300, 1200], gain: 1, rate: 0.5 },
  jet: { filter: 'bandpass', tone: [500, 1100], q: 0.7, gain: 0.3 },
  steam: { filter: 'bandpass', tone: [1100, 1650], q: 0.9, gain: 0.23 },
  gale: { filter: 'bandpass', tone: [330, 900], q: 1.6, gain: 0.62, beat: [1.1, 2.3, 0.3] },
  falls: { filter: 'lowpass', tone: [420, 1300], gain: 0.34 },
  stream: { filter: 'bandpass', tone: [380, 760], q: 0.8, gain: 0.26, beat: [1.6, 2.6, 0.35] },
  rumble: { filter: 'lowpass', tone: [110, 330], gain: 1.1, rate: 0.5, beat: [5, 12, 0.6] }, // pedra rolando
  lava: { filter: 'lowpass', tone: [130, 360], gain: 0.85, rate: 0.5, beat: [2.2, 3.4, 0.45] },
  flames: { filter: 'bandpass', tone: [420, 820], q: 0.6, gain: 0.3, rate: 0.6, beat: [7, 9, 0.35] },
  sand: { filter: 'bandpass', tone: [800, 1300], q: 0.8, gain: 0.15 },
  scrape: { filter: 'bandpass', tone: [620, 1300], q: 1.1, gain: 0.34, beat: [3.5, 5.5, 0.8] }, // um dedo pintando a pedra
  gallop: { filter: 'lowpass', tone: [240, 720], gain: 0.55, rate: 0.6, beat: [6.5, 7.5, 0.95] },
  rush: { filter: 'bandpass', tone: [420, 1150], q: 0.9, gain: 0.3 }, // o ar passando na orelha
  depths: { filter: 'lowpass', tone: [150, 300], gain: 0.8, rate: 0.5, beat: [0.6, 0.9, 0.4] }, // embaixo d'água
});
