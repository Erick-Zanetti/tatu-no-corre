// --- Os lugares das fases secretas ---------------------------------------------------------------------------

const SECRET_PLACES = {
  // Um abrigo de pedra: ar parado, um sopro na fresta e alguém riscando a parede. Mão, pedra e madeira, em roda de doze, e uma ocarina
  // que chama e espera
  pintura: {
    key: 'A', echo: 0.3,
    layers: [
      { filter: 'lowpass', tone: [140, 260], gain: 0.24, rate: 0.5, sway: [3, 8], calm: 0.5 },
      { filter: 'bandpass', tone: [420, 700], q: 5, gain: 0.13, sway: [2.5, 7], calm: 0.04 },
    ],
    calls: [
      { name: 'riscado', every: [4, 11], gain: 0.34 }, { name: 'pingo', every: [2.6, 7], gain: 0.34 },
      { name: 'pedrinha', every: [9, 22], gain: 0.28 }, { name: 'morcego', every: [14, 34], gain: 0.24 },
    ],
    threat: { filter: 'bandpass', tone: [240, 880], q: 0.7, gain: 1.2, rate: 0.6, beat: [3, 7, 0.5], snaps: 5 },
    music: {
      tempo: [90, 120], beat: 3, bar: 12, scale: 'A C D E G',
      chords: 'Am7 Am7 G Am7 | Am7 C G Am7',
      bass: { with: 'baixo', low: 45, line: '1 . . . . 1 . . 5 . . .' },
      comp: { with: 'marimba', low: 57, line: '. . 5 . 8 . . 7 . 5 . .' },
      lead: {
        with: 'ocarina',
        phrases: [
          `A4 - - C5 - - D5 - C5 A4 - - | G4 - A4 - - - . . . . . . | . . . D5 - - E5 - D5 G4 - - | A4 - - - - - . . . . . .
           | A4 - - C5 - - D5 - E5 G5 - - | E5 - - - - - G5 - E5 D5 - - | D5 - C5 D5 - - G4 - - . . . | A4 - - - - - - - - . . .`,
          null,
          `. . . . . . . . . . . . | . . . . . . E5 - G5 A5 - - | G5 - - E5 - - D5 - - - - - | . . . . . . . . . . . .
           | . . . . . . C5 - D5 E5 - - | D5 - - C5 - - G4 - - - - - | . . . . . . G4 - C5 D5 - - | A4 - - - - - - - - . . .`,
          null,
        ],
      },
      drums: {
        pedra: { hits: 'x.x.xx.x.x.x', from: 0.08 }, rum: { hits: 'X..x..X.x..x', from: 0.2 }, aro: { hits: '..o..x..o..x', from: 0.34 },
        palma: { hits: '...x.....x..', from: 0.46 }, pe: { hits: 'X.....X..x..', from: 0.6 },
      },
    },
  },

  // A noite de São João: conversa, fogueira, rojão longe e biribinha perto. Arrasta-pé, com duas sanfonas em terças
  arraial: {
    key: 'G', echo: 0.06,
    layers: [
      { filter: 'bandpass', tone: [360, 720], q: 1.4, gain: 0.13, rate: 0.7, sway: [0.25, 0.8], calm: 0.35, along: [0.26, 0.2] }, // a conversa da festa, até o fogo nascer
      { filter: 'lowpass', tone: [300, 640], gain: 0.12, rate: 0.6, sway: [0.5, 1.6], calm: 0.4 },
    ],
    calls: [
      { name: 'brasa', every: [0.7, 2.2], gain: 0.28 }, { name: 'biribinha', every: [5, 13], gain: 0.24 },
      { name: 'rojao', every: [8, 20], gain: 0.24 }, { name: 'viva', every: [12, 28], gain: 0.3, along: [0.26, 0.2] },
      { name: 'grilo', every: [2, 5], gain: 0.2 }, { name: 'sino', every: [24, 48], gain: 0.16 },
    ],
    music: {
      tempo: [118, 156], beat: 4, bar: 8, scale: 'G A B C D E F#',
      chords: 'G G D7 D7 | D7 D7 G G | G G7 C C | G D7 G G',
      bass: { with: 'baixo', low: 43, line: '1 - . . 5 - . .' },
      comp: { with: 'sanfona', low: 59, gain: 0.8, line: '. . x . . . x .' },
      lead: {
        with: 'acordeao', second: 2,
        phrases: [
          `D5 . B4 D5 G5 - D5 . | B4 - D5 - - - . . | C5 . A4 C5 F#5 - C5 . | A4 - C5 - - - . .
           | A4 . C5 E5 F#5 - E5 . | D5 - C5 - A4 - F#4 - | G4 . B4 . D5 . B4 . | G4 - - - - - . .
           | D5 . B4 D5 G5 - D5 . | D5 - B4 - G4 - B4 - | E5 . C5 E5 G5 - E5 . | C5 - E5 - - - . .
           | D5 . G5 . B5 . G5 . | A5 - F#5 - D5 - C5 - | B4 . D5 . G5 - - - | - - - - . . . .`,
          null,
          `. . G5 F#5 G5 - D5 - | B4 - D5 - B4 - G4 - | . . F#5 E5 F#5 - C5 - | A4 - C5 - A4 - F#4 -
           | . . E5 D5 E5 - C5 - | E5 - C5 - A4 - F#4 - | B4 - D5 - G5 - - - | D5 - - - . . . .
           | . . G5 F#5 G5 - D5 - | B4 - D5 - G5 - B5 - | A5 - G5 - E5 - G5 - | C5 - - - . . . .
           | . . D5 - B4 - D5 - | F#5 - A5 - F#5 - D5 - | G5 - - - - - . . | . . . . . . . .`,
          null,
        ],
      },
      drums: {
        ganza: { hits: 'x.x.x.x.', from: -0.1 }, zabumba: { hits: 'X...x...', from: 0.06 }, bacalhau: { hits: '..x...xo', from: 0.18 },
        triangulo: { hits: 'xx..xx..', from: 0.3 }, aberto: { hits: '..x...x.', from: 0.3 }, palma: { hits: '....x...', from: 0.5 },
      },
    },
  },

  // Madeira velha, corrente, gotas e uma picareta que ainda bate lá embaixo. A marimba corre como roda em cima de trilho
  mina: {
    key: 'D', cave: true, echo: 0.36,
    layers: [],
    calls: [
      { name: 'rangido', every: [7, 18], gain: 0.28 }, { name: 'corrente', every: [6, 16], gain: 0.3 },
      { name: 'picareta', every: [13, 30], gain: 0.2 },
    ],
    threat: { filter: 'lowpass', tone: [110, 460], gain: 1.9, rate: 0.35, beat: [1.8, 6.5, 0.55], snaps: 4 }, // o morro vindo abaixo
    music: {
      tempo: [88, 128], beat: 4, bar: 16, scale: 'D E F G A Bb C',
      chords: 'Dm Dm C Dm | Bb C A7 Dm',
      bass: { with: 'baixo', low: 45, line: '1 . . 1 . . 5 . 1 . . 1 . 5 . .' },
      comp: { with: 'marimba', low: 55, gain: 0.8, line: '1 . 5 . 8 . 5 . 3 . 5 . 8 . 5 .' },
      lead: {
        with: 'viola',
        phrases: [
          `D5 . . . A4 . D5 . F5 . . E5 . D5 . . | A4 - - - . . . . . . . . . . . .
           | E5 . . . C5 . E5 . G5 . . F5 . E5 . . | D5 - - - . . . . . . A4 . C5 . D5 .
           | F5 - - D5 . . Bb4 . D5 . . F5 . . D5 . | E5 - - C5 . . G4 . C5 . . E5 . . G5 .
           | A5 . G5 . E5 . C#5 . A4 . C#5 . E5 . G5 . | F5 . E5 . D5 - - - - - . . . . . .`,
          null,
          `. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
           | . . . . . . . . G5 . E5 . C5 . E5 . | F5 - - - D5 - - - . . . . . . . .
           | . . . . . . . . F5 . D5 . Bb4 . D5 . | E5 - - - C5 - - - . . . . . . . .
           | E5 . . E5 . . G5 . . E5 . . C#5 . E5 . | D5 - - - A4 - - - D5 - - - . . . .`,
          null,
        ],
      },
      drums: {
        ganza: { hits: 'x.oxx.oxx.oxx.ox', from: 0.08 }, bigorna: { hits: '....x.......x...', from: 0.16 }, pe: { hits: 'X.......X..x....', from: 0.26 },
        pedra: { hits: '..x...x...x...x.', from: 0.4 }, caixa: { hits: 'o.xoo.xoo.xoo.xx', from: 0.56 },
      },
    },
  },
};

const SOUNDSCAPES = deepFreeze({ ...TRAIL_PLACES, ...SECRET_PLACES });
