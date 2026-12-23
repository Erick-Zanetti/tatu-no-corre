// --- Os lugares da trilha, um por fase -----------------------------------------------------------------------

const TRAIL_PLACES = {
  // Capim ao vento e passarinho de cerca. Baião, com uma dupla de pífanos em terças
  cerrado: {
    key: 'D',
    layers: [
      { filter: 'bandpass', tone: [360, 820], q: 0.6, gain: 0.13, sway: [1.5, 5], calm: 0.2 },
      { filter: 'bandpass', tone: [1500, 2500], q: 0.5, gain: 0.03, sway: [1, 3.5], calm: 0.05 },
    ],
    calls: [
      { name: 'bemtevi', every: [6, 15], gain: 0.3, when: 'day' }, { name: 'barreiro', every: [12, 28], gain: 0.26, when: 'day' },
      { name: 'seriema', every: [16, 38], gain: 0.28, when: 'day' }, { name: 'inhambu', every: [7, 16], gain: 0.34, when: 'dusk' },
      { name: 'sabia', every: [8, 18], gain: 0.24, when: 'dawn' }, { name: 'grilo', every: [0.9, 2.6], gain: 0.3, when: 'night' },
      { name: 'curiango', every: [8, 20], gain: 0.28, when: 'night' }, { name: 'coruja', every: [13, 30], gain: 0.3, when: 'night' },
    ],
    music: {
      tempo: [96, 146], beat: 4, bar: 8, scale: 'D E F# G# A B C',
      chords: 'D7 D7 G D7 | D7 C G D7 | D7 D7 G D7 | C G D7 D7',
      bass: { with: 'baixo', low: 45, line: '1 - . 1 - . 5 .' },
      comp: { with: 'sanfona', low: 60, line: '. . x - . . x .' },
      lead: {
        with: 'pifano', second: 2,
        phrases: [
          `. . A4 B4 D5 - E5 - | F#5 - E5 F#5 - - D5 - | . . B4 D5 E5 - D5 - | A4 - - - - . . .
           | . . A4 B4 D5 - E5 - | G5 - E5 - C5 - E5 - | D5 - B4 - G4 - B4 - | A4 - - - - . . .`,
          `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
           | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
           | . . F#5 - G#5 - A5 - | F#5 - G#5 F#5 E5 - - - | . . D5 - E5 - G5 - | F#5 - - - - . . .
           | . . E5 - G5 - E5 - | D5 - B4 - D5 - - - | . . A4 C5 D5 E5 F#5 E5 | D5 - - - - . . .`,
          null,
        ],
      },
      drums: {
        ganza: { hits: 'x.o.x.o.', from: 0.08 }, zabumba: { hits: 'X..x....', from: 0.2 }, bacalhau: { hits: '......x.', from: 0.32 },
        triangulo: { hits: 'x.x...x.', from: 0.45 }, aberto: { hits: '....x...', from: 0.45 },
      },
    },
  },

  // Folhas, um riacho e muito bicho. Ijexá: agogô, marimba e uma flauta de bambu
  mata: {
    key: 'F', echo: 0.12,
    layers: [
      { filter: 'bandpass', tone: [420, 980], q: 0.5, gain: 0.1, sway: [2, 6], calm: 0.3 },
      { filter: 'bandpass', tone: [420, 640], q: 1.2, gain: 0.08, sway: [0.4, 1.2], calm: 0.45 },
    ],
    calls: [
      { name: 'sabia', every: [7, 17], gain: 0.28, when: 'day' }, { name: 'tucano', every: [11, 26], gain: 0.26, when: 'day' },
      { name: 'araponga', every: [15, 34], gain: 0.22, when: 'day' }, { name: 'macaquinho', every: [18, 40], gain: 0.24, when: 'day' },
      { name: 'galho', every: [12, 30], gain: 0.26 }, { name: 'folhas', every: [6, 15], gain: 0.4 },
      { name: 'bugio', every: [16, 36], gain: 0.3, when: 'dusk' }, { name: 'bugio', every: [20, 44], gain: 0.28, when: 'dawn' },
      { name: 'perereca', every: [1.8, 5], gain: 0.3, when: 'night' }, { name: 'martelo', every: [5, 11], gain: 0.26, when: 'night' },
      { name: 'grilo', every: [1.2, 3], gain: 0.26, when: 'night' }, { name: 'corujinha', every: [12, 28], gain: 0.28, when: 'night' },
    ],
    music: {
      tempo: [90, 126], beat: 4, bar: 16, swing: 0.06, scale: 'F G A Bb C D Eb',
      chords: 'F F Eb Bb | F F Gm C7',
      bass: { with: 'baixo', low: 45, line: '1 - - 5 - - . . 1 - - 5 - . 1 .' },
      comp: { with: 'marimba', low: 53, line: '. 5 . 8 . . 3 . . 5 . 8 . 3 . 5' },
      lead: {
        with: 'flauta',
        phrases: [
          `. . . . A4 - C5 - D5 - - C5 - - A4 - | C5 - - - - - - . . . . . . . . .
           | . . . . G4 - Bb4 - Eb5 - - Bb4 - - G4 - | F4 - - - - - - . . . . . . . . .
           | . . . . A4 - C5 - F5 - - Eb5 - - D5 - | C5 - - - F4 - A4 - - - - . . . . .
           | . . D5 - - C5 - Bb4 - - G4 - - - Bb4 - | A4 - G4 - - - - - - . . . . . . .`,
          null,
          `. . . . . . . . F5 - - - D5 - C5 - | A4 - - - C5 - - - - - - . . . . .
           | . . . . . . . . Eb5 - - - D5 - Bb4 - | D5 - - - - - - - . . . . . . . .
           | . . . . . . . . . . . . . . . . | . . . . . . . . F4 - A4 - C5 - D5 -
           | Bb4 - - A4 - - G4 - - - . . . . . . | . . E4 - G4 - Bb4 - - - A4 - G4 - . .`,
          null,
        ],
      },
      drums: {
        xequere: { hits: 'x.o.x.o.x.o.x.o.', from: 0.08 }, agogo: { hits: 'x....x.x.....x.x', from: 0.18 },
        agogobaixo: { hits: '..x.x....x.x....', from: 0.18 },
        atabaque: { hits: '..xo..x...xo..xo', from: 0.34 }, rum: { hits: 'X.....x.X..x....', from: 0.45 },
      },
    },
  },

  // Água parada entre os buritis. Toada de viola caipira, em terças, como cantam as duplas
  vereda: {
    key: 'G',
    layers: [
      { filter: 'lowpass', tone: [260, 560], gain: 0.17, sway: [0.6, 1.8], calm: 0.3 },
      { filter: 'bandpass', tone: [800, 1500], q: 0.5, gain: 0.035, sway: [2, 6], calm: 0.1 },
    ],
    calls: [
      { name: 'ra', every: [4, 10], gain: 0.28 }, { name: 'peixe', every: [7, 18], gain: 0.4 },
      { name: 'irere', every: [10, 24], gain: 0.24, when: 'day' }, { name: 'garca', every: [16, 38], gain: 0.26, when: 'day' },
      { name: 'bemtevi', every: [20, 44], gain: 0.24, when: 'day' }, { name: 'inhambu', every: [12, 28], gain: 0.3, when: 'dusk' },
      { name: 'cururu', every: [6, 14], gain: 0.34, when: 'night' }, { name: 'martelo', every: [4, 10], gain: 0.26, when: 'night' },
      { name: 'perereca', every: [2.4, 6], gain: 0.28, when: 'night' }, { name: 'curiango', every: [12, 28], gain: 0.24, when: 'night' },
      { name: 'sabia', every: [9, 20], gain: 0.24, when: 'dawn' },
    ],
    music: {
      tempo: [80, 116], beat: 4, bar: 8, scale: 'G A B C D E F#',
      chords: 'G G C G | D7 D7 G G | C C G G | D7 D7 G G',
      bass: { with: 'baixo', low: 43, line: '1 - - - 5 - - .' },
      comp: { with: 'violao', low: 55, line: '. . 5 . 8 . 5 3' },
      lead: {
        with: 'viola', second: 2,
        phrases: [
          `. . B4 - A4 - B4 - | D5 - - - B4 - G4 - | . . C5 - B4 - C5 - | E5 - D5 - B4 - - -
           | . . C5 - B4 - C5 - | F#5 - E5 - C5 - A4 - | D5 - - B4 C5 - A4 - | G4 - - - - - . .`,
          null,
          `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
           | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
           | E5 - - D5 C5 - - - | . . E5 - G5 - E5 - | D5 - - B4 D5 - - - | . . B4 - D5 - B4 -
           | A4 - - B4 C5 - - - | . . D5 - E5 - F#5 - | G5 - - - D5 - B4 - | G4 - - - - - . .`,
        ],
      },
      drums: {
        ganza: { hits: 'x.o.x.oo', from: 0.1 }, rum: { hits: 'X..x..x.', from: 0.28 }, aro: { hits: '...x..x.', from: 0.4 },
        palma: { hits: '....x.xx', from: 0.6 },
      },
    },
  },

  // Vento assobiando na pedra e um cincerro lá longe. Viola caipira ligeira, com as palmas e os pés da catira
  serra: {
    key: 'E', echo: 0.14,
    layers: [
      { filter: 'bandpass', tone: [420, 760], q: 6, gain: 0.2, sway: [1.2, 4.5], calm: 0.06 },
      { filter: 'lowpass', tone: [200, 420], gain: 0.17, sway: [2, 6], calm: 0.3 },
    ],
    calls: [
      { name: 'gaviao', every: [13, 32], gain: 0.22, when: 'day' }, { name: 'cincerro', every: [9, 24], gain: 0.26 },
      { name: 'pedrinha', every: [16, 38], gain: 0.28 }, { name: 'seriema', every: [28, 60], gain: 0.2, when: 'day' },
      { name: 'inhambu', every: [14, 30], gain: 0.28, when: 'dusk' }, { name: 'coruja', every: [12, 28], gain: 0.28, when: 'night' },
      { name: 'grilo', every: [1.6, 4], gain: 0.24, when: 'night' }, { name: 'guara', every: [26, 54], gain: 0.24, when: 'night' },
    ],
    music: {
      tempo: [90, 128], beat: 4, bar: 16, scale: 'E F# G# A B C# D',
      chords: 'E7 E7 A E7 | D A B7 E7',
      bass: { with: 'baixo', low: 45, line: '1 - . . 5 - . 1 - . . . 5 - . .' },
      comp: { with: 'violao', low: 56, line: '. . x . . x . . . . x . x x . .' },
      lead: {
        with: 'viola',
        phrases: [
          `G#4 . B4 . E5 . D5 . B4 . C#5 . B4 . G#4 . | . . . . . . . . . . E4 G#4 B4 . G#4 .
           | C#5 . . A4 . . C#5 . E5 . C#5 . A4 . . . | B4 - - - . . . . . . . . . . . .
           | F#5 . . D5 . . F#5 . A5 . F#5 . D5 . . . | E5 . C#5 . A4 . C#5 . E5 . . . . . . .
           | D#5 . . B4 . . D#5 . F#5 . D#5 . B4 . A4 . | G#4 . B4 . E5 - - - . . . . . . . .`,
          null,
          `. . . . . . . . E5 . D5 . B4 . D5 . | E5 - - - . . . . . . . . . . . .
           | . . . . . . . . E5 . C#5 . A4 . C#5 . | B4 - - - . . . . . . . . . . . .
           | . . D5 . F#5 . A5 . G5 . F#5 . D5 . . . | . . C#5 . E5 . A5 . . . E5 . C#5 . . .
           | B4 . D#5 . F#5 . A5 . . . F#5 . D#5 . . . | E5 - - - B4 - - - G#4 - - - E4 - - -`,
          null,
        ],
      },
      drums: {
        ganza: { hits: 'x.oxx.oxx.oxx.ox', from: 0.1 }, palma: { hits: '....x..x....x.xx', from: 0.25 },
        pe: { hits: 'X..X..X...X.X...', from: 0.4 }, caixa: { hits: 'o.oo..o.o.oo..x.', from: 0.62 },
      },
    },
  },

  // O escuro, com gotas, um rio lá embaixo e uma pedra que soa como sino. Cristais que respondem em eco, e um coração batendo
  // quando o fogo entra
  gruta: {
    key: 'B', cave: true, echo: 0.42,
    layers: [], calls: [{ name: 'sino', every: [16, 38], gain: 0.2 }],
    music: {
      tempo: [64, 104], beat: 3, bar: 12, scale: 'B C# D E F# G A',
      chords: 'Bm7 G7M Bm7 G7M | Em7 F#m7 G7M A',
      bass: { with: 'baixolongo', low: 43, line: '1 - - - - - - - - . . .' },
      comp: { with: 'cristal', low: 71, line: '. . . 5 . . 8 . . 3 . . | . . . 5 . . 3 . . 7 . .' },
      lead: {
        with: 'caixinha',
        phrases: [
          `F#5 - - - - - B5 - - A5 - - | F#5 - - - - - D5 - - - - - | . . . . . . . . . . . . | . . . . . . B4 - - E5 - -
           | G5 - - - - - F#5 - - E5 - - | C#5 - - - - - - - - . . . | D5 - - - - - F#5 - - - - - | E5 - - - - - - - - . . .`,
          null,
          `. . . . . . . . . . . . | . . . . . . B4 - - D5 - - | F#5 - - - - - E5 - - D5 - - | B4 - - - - - - - - . . .
           | . . . . . . . . . . . . | . . . A4 - - C#5 - - E5 - - | D5 - - - - - B4 - - - - - | C#5 - - - - - - - - . . .`,
          null,
        ],
      },
      drums: {
        coracao: { hits: 'x..o........', from: 0.12 }, pedra: { hits: '...x..o..x.o', from: 0.3 },
        gota: { hits: 'x.......x...', from: 0.2 }, surdo: { hits: 'x.....o..x..', from: 0.5 }, aro: { hits: 'o.xo.xo.xo.x', from: 0.7 },
      },
    },
  },

  // Cachoeiras ao longe e andorinhões. Xote, com a sanfona balançando no contratempo
  canion: {
    key: 'A', echo: 0.2,
    layers: [
      { filter: 'lowpass', tone: [420, 760], gain: 0.13, sway: [3, 8], calm: 0.6 },
      { filter: 'bandpass', tone: [320, 640], q: 2.2, gain: 0.1, sway: [1.4, 5], calm: 0.1 },
    ],
    calls: [
      { name: 'andorinhao', every: [5, 13], gain: 0.24, when: 'day' }, { name: 'arara', every: [15, 34], gain: 0.24, when: 'day' },
      { name: 'gaviao', every: [24, 54], gain: 0.18, when: 'day' }, { name: 'pedrinha', every: [16, 36], gain: 0.26 },
      { name: 'arara', every: [9, 22], gain: 0.24, when: 'dusk' }, { name: 'curiango', every: [9, 22], gain: 0.26, when: 'night' },
      { name: 'grilo', every: [1.4, 3.6], gain: 0.24, when: 'night' }, { name: 'coruja', every: [15, 34], gain: 0.28, when: 'night' },
      { name: 'sabia', every: [9, 20], gain: 0.22, when: 'dawn' },
    ],
    music: {
      tempo: [80, 116], beat: 4, bar: 16, swing: 0.12, scale: 'A B C# D E F# G#',
      chords: 'A E7 E7 A | A7 D E7 A',
      bass: { with: 'baixo', low: 45, line: '1 - - . . . 1 . 5 - - . . . 5 .' },
      comp: { with: 'sanfona', low: 61, line: '. . x - . . x - . . x - . . x -' },
      lead: {
        with: 'acordeao',
        phrases: [
          `. . . . E5 - C#5 - E5 - F#5 - E5 - C#5 - | B4 - - - - - . . . . . . . . . .
           | . . . . D5 - B4 - D5 - E5 - D5 - B4 - | A4 - - - - - C#5 - - - . . . . . .
           | . . . . A5 - G5 - E5 - G5 - - - E5 - | F#5 - - - D5 - F#5 - - - . . . . . .
           | . . . . E5 - D5 - B4 - D5 - - - G#4 - | A4 - - - - - - - . . . . . . . .`,
          null,
          `C#5 - - - A4 - C#5 - E5 - - - . . . . | D5 - - - B4 - G#4 - B4 - - - . . . .
           | D5 - - - E5 - D5 - B4 - - - . . . . | C#5 - - - - - - - . . . . . . . .
           | . . . . . . . . . . . . . . . . | . . A4 - D5 - F#5 - A5 - - - F#5 - - -
           | G#5 - - - E5 - B4 - D5 - - - G#4 - - - | A4 - - - - - - - . . . . . . . .`,
          null,
        ],
      },
      drums: {
        ganza: { hits: 'x.o.x.o.x.o.x.o.', from: 0.08 }, zabumba: { hits: 'X.....x.X.x.....', from: 0.24 },
        bacalhau: { hits: '....x.......x..x', from: 0.36 },
        triangulo: { hits: 'x..xx..xx..xx..x', from: 0.5 }, aberto: { hits: '..x...x...x...x.', from: 0.5 },
      },
    },
  },

  // Vento com areia, e atrás um redemoinho de fogo. Galope, com a rabeca na frente
  dunas: {
    key: 'E',
    layers: [
      { filter: 'bandpass', tone: [340, 720], q: 1.7, gain: 0.2, sway: [1.2, 4.5], calm: 0.12 },
      { filter: 'bandpass', tone: [1700, 2800], q: 0.6, gain: 0.028, sway: [0.8, 3], calm: 0 },
    ],
    calls: [
      { name: 'soprodeareia', every: [6, 15], gain: 0.5 }, { name: 'seriema', every: [18, 42], gain: 0.24, when: 'day' },
      { name: 'arara', every: [30, 64], gain: 0.2, when: 'day' }, { name: 'curiango', every: [9, 22], gain: 0.26, when: 'dusk' },
      { name: 'grilo', every: [1.4, 3.8], gain: 0.24, when: 'night' }, { name: 'curiango', every: [10, 24], gain: 0.26, when: 'night' },
      { name: 'guara', every: [24, 50], gain: 0.22, when: 'night' },
    ],
    threat: { filter: 'bandpass', tone: [230, 760], q: 1.1, gain: 1.3, rate: 0.7, beat: [1.5, 3.2, 0.5], snaps: 6 },
    music: {
      tempo: [124, 166], beat: 4, bar: 8, scale: 'E F# G A B C# D',
      chords: 'Em Em D Em | Em Em D Bm | G D Em Em | G D Bm Em',
      bass: { with: 'baixo', low: 45, line: '1 . 1 1 5 . 1 .' },
      comp: { with: 'violao', low: 59, line: '. . x x . . x .' },
      lead: {
        with: 'rabeca',
        phrases: [
          `. . E5 F#5 G5 - F#5 E5 | B5 - - A5 B5 - - - | A5 - F#5 - D5 - F#5 - | E5 - - - - . . .
           | . . E5 F#5 G5 - F#5 E5 | B5 - - C#6 B5 - A5 - | F#5 - A5 - F#5 - D5 - | B4 - - - - . . .
           | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
           | . . . . . . . . | . . . . . . . . | . . F#5 - D5 - C#5 - | E5 - - - - . . .`,
          null,
          `. . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
           | . . . . . . . . | . . . . . . . . | . . . . . . . . | . . . . . . . .
           | . . B4 D5 G5 - D5 - | F#5 - - E5 D5 - - - | . . E5 G5 B5 - G5 - | A5 - G5 F#5 E5 - - -
           | . . D5 G5 B5 - A5 G5 | A5 - F#5 - A5 - - - | . . F#5 - D5 - C#5 - | E5 - - - - . . .`,
          null, null,
        ],
      },
      drums: {
        ganza: { hits: 'x.oox.oo', from: 0.06 }, zabumba: { hits: 'x..ox..o', from: 0.2 }, caixa: { hits: 'x.oox.oo', from: 0.34 },
        palma: { hits: '....x...', from: 0.55 },
      },
    },
  },

  // Noite clara na cratera, um zumbido na rocha e riscos no céu. Moda lenta, de quarta aumentada, num assobio
  meteoro: {
    key: 'A', echo: 0.2,
    layers: [
      { filter: 'lowpass', tone: [230, 420], gain: 0.21, sway: [3, 8], calm: 0.35 },
      { filter: 'bandpass', tone: [216, 224], q: 22, gain: 0.55, sway: [2, 5], calm: 0.2 },
    ],
    calls: [
      { name: 'grilo', every: [1.3, 3.6], gain: 0.24, when: 'night' }, { name: 'risco', every: [8, 20], gain: 0.26, when: 'night' },
      { name: 'guara', every: [22, 46], gain: 0.24, when: 'night' }, { name: 'corujinha', every: [12, 28], gain: 0.26, when: 'night' },
      { name: 'curiango', every: [9, 22], gain: 0.26, when: 'dusk' }, { name: 'gaviao', every: [16, 36], gain: 0.2, when: 'day' },
      { name: 'pedrinha', every: [14, 32], gain: 0.26 }, { name: 'sabia', every: [9, 20], gain: 0.22, when: 'dawn' },
    ],
    music: {
      tempo: [58, 96], beat: 3, bar: 6, scale: 'A B C D# E F# G',
      chords: 'Am Am B7 Am | Am F B7 E7 | Am G F E7 | Am B7 Am Am',
      bass: { with: 'baixolongo', low: 45, line: '1 - - - 5 .' },
      comp: { with: 'violao', low: 52, line: '. 5 8 . 3 5' },
      lead: {
        with: 'assobio',
        phrases: [
          `A4 - - B4 - C5 | D#5 - - E5 - - | F#5 - - D#5 - B4 | C5 - - - - .
           | A4 - - C5 - E5 | A5 - - - - G5 | F#5 - - - D#5 - | E5 - - - - .
           | . . . . . . | . . . . . . | . . . . . . | . . . . . .
           | . . . . . . | . . . . . . | . . . . . . | . . . . . .`,
          null,
          `. . . . . . | . . . . . . | . . . . . . | . . . . . .
           | . . . . . . | . . . . . . | . . . . . . | . . . . . .
           | . . . E5 - A5 | G5 - - D5 - - | . . . C5 - F5 | E5 - - G#4 - B4
           | C5 - - - B4 A4 | D#5 - - F#5 - - | E5 - - - - - | - - - . . .`,
          null,
        ],
      },
      drums: {
        ganza: { hits: 'x.ox.o', from: 0.1 }, rum: { hits: 'x..o.x', from: 0.24 }, aro: { hits: '..x..x', from: 0.42 },
        surdo: { hits: 'x.....', from: 0.55 },
      },
    },
  },

  // Dentro da queimada: tudo estala e range. Quase só percussão: um baixo que não descansa, um berrante chamando o gado e o sino
  // da fazenda
  queimada: {
    key: 'D',
    layers: [
      { filter: 'lowpass', tone: [360, 760], gain: 0.17, rate: 0.6, sway: [0.5, 1.8], calm: 0.45 },
      { filter: 'bandpass', tone: [420, 900], q: 1.2, gain: 0.07, sway: [1.5, 4], calm: 0.15 },
    ],
    calls: [
      { name: 'brasa', every: [0.3, 1.1], gain: 0.34 }, { name: 'estouro', every: [3, 8], gain: 0.26 },
      { name: 'galho', every: [5, 13], gain: 0.3 }, { name: 'rangido', every: [8, 20], gain: 0.3 },
      { name: 'desabar', every: [13, 28], gain: 0.2 }, { name: 'boi', every: [20, 44], gain: 0.34 },
    ],
    music: {
      tempo: [112, 152], beat: 4, bar: 16, scale: 'D Eb F G A Bb C',
      chords: 'D5 D5 D5 Eb | D5 D5 F Eb',
      bass: { with: 'baixo', low: 45, line: '1 . . 1 . . 1 . . . 1 . 1 . . .' },
      comp: { with: 'sanfona', low: 57, gain: 0.7, line: '. . . . . . . . x - - - - - - .' },
      lead: {
        with: 'berrante',
        phrases: [
          `. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
           | D4 - - - A4 - - - - - - - - - - - | Bb4 - - - A4 - - - - - - - . . . .
           | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
           | F4 - - - A4 - - - C5 - - - - - - - | Bb4 - - - - - A4 - - - - - . . . .`,
          null,
        ],
      },
      drums: {
        coracao: { hits: 'x..o....x..o....', from: -0.1 }, surdo: { hits: 'x..o..x.x..o..x.', from: 0.12 },
        caixa: { hits: 'o.xoo.xoo.xoo.xx', from: 0.26 },
        aro: { hits: '..x..x.x..x..x.x', from: 0.4 }, rebate: { hits: 'x...............', from: 0.52 },
        alfaia: { hits: 'x.....o...o.....', from: 0.66 },
      },
    },
  },

  // A terra roncando, bolhas de lava, a erupção na descida e, na ponta da fase, a chuva. Um coro grave e os tambores do maracatu
  vulcao: {
    key: 'C#', echo: 0.12,
    layers: [
      { filter: 'lowpass', tone: [90, 170], gain: 0.5, rate: 0.5, sway: [0.8, 3], calm: 0.4 },
      { filter: 'lowpass', tone: [700, 1300], gain: 0.13, sway: [2, 5], calm: 0.7, along: [0.8, 1] },
    ],
    calls: [
      { name: 'bolha', every: [1.4, 4.5], gain: 0.4 }, { name: 'chiado', every: [6, 15], gain: 0.4 },
      { name: 'estrondo', every: [9, 22], gain: 0.24 }, { name: 'estrondo', every: [4, 10], gain: 0.24, along: [0.6, 0.72] },
      { name: 'pedrinha', every: [9, 20], gain: 0.28 }, { name: 'trovao', every: [9, 20], gain: 0.3, along: [0.65, 0.9] },
    ],
    threat: { filter: 'lowpass', tone: [170, 620], gain: 1.7, rate: 0.5, beat: [2.6, 5, 0.4], snaps: 2 },
    music: {
      tempo: [80, 126], beat: 4, bar: 16, scale: 'C# D# E F# G# A B',
      chords: 'C#m C#m D C#m | A B D C#m',
      bass: { with: 'baixolongo', low: 45, line: '1 - - - - - . 1 - - - - 5 - - .' },
      comp: { with: 'coro', low: 54, line: 'x - - - - - - - - - - - - - - -' },
      lead: {
        with: 'coro', gain: 1.7,
        phrases: [
          `C#4 - - - - - - - E4 - - - - - - - | D#4 - - - C#4 - - - - - - - - - . .
           | F#4 - - - - - - - A4 - - - - - - - | G#4 - - - - - - - - - - - . . . .`,
          null,
          `. . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
           | . . . . . . . . . . . . . . . . | . . . . . . . . . . . . . . . .
           | E4 - - - - - - - C#4 - - - - - - - | D#4 - - - - - - - F#4 - - - - - - -
           | A4 - - - - - - - F#4 - - - - - - - | G#4 - - - - - - - - - - - . . . .`,
          null,
        ],
      },
      drums: {
        alfaia: { hits: 'x..x..x...o.x...', from: 0.06 }, gongue: { hits: 'x.x..x.x.x..x.x.', from: 0.3 },
        caixa: { hits: 'xooxooxoxooxooxo', from: 0.45 }, surdo: { hits: '......x.......x.', from: 0.6 },
      },
    },
  },

  // Enfim a chuva: mansa, com sapo contente e trovão indo embora. Acalanto em três tempos, numa caixinha de música
  refugio: {
    key: 'F', echo: 0.08, opening: 'rain', wait: 2.6,
    layers: [
      { filter: 'lowpass', tone: [900, 1500], gain: 0.13, sway: [2, 6], calm: 0.7 },
      { filter: 'bandpass', tone: [420, 760], q: 0.8, gain: 0.07, sway: [0.5, 1.6], calm: 0.4 },
    ],
    calls: [
      { name: 'pingo', every: [0.5, 1.7], gain: 0.26 }, { name: 'pingogrosso', every: [2, 5], gain: 0.24 },
      { name: 'trovao', every: [18, 40], gain: 0.26 },
      { name: 'ra', every: [5, 12], gain: 0.24 }, { name: 'perereca', every: [6, 15], gain: 0.22 },
      { name: 'sabia', every: [14, 32], gain: 0.2 }, { name: 'pinto', every: [7, 18], gain: 0.24 },
    ],
    music: {
      tempo: [74, 74], beat: 2, bar: 6, scale: 'F G A Bb C D E',
      chords: 'F Bb F C | F Bb C7 F | Dm Bb F C | Bb F C7 F',
      bass: { with: 'baixolongo', low: 45, line: '1 - - - - .' },
      comp: { with: 'violao', low: 48, line: '. . 3 5 8 5' },
      lead: {
        with: 'caixinha',
        phrases: [
          `A4 - - - C5 - | D5 - - - F5 - | C5 - - - - - | G4 - A4 - G4 -
           | A4 - - - F5 - | D5 - - - - - | C5 - Bb4 - G4 - | F4 - - - - .
           | . . . . . . | . . . . . . | . . . . . . | . . . . . .
           | . . . . . . | . . . . . . | . . . . . . | . . . . . .`,
          `. . . . . . | . . . . . . | . . . . . . | . . . . . .
           | . . . . . . | . . . . . . | . . . . . . | . . . . . .
           | A5 - - - F5 - | D5 - - - - - | C5 - - - F5 - | E5 - - - - .
           | D5 - F5 - D5 - | C5 - - - A4 - | G4 - A4 - Bb4 - | A4 - - - - .`,
          null,
        ],
      },
      drums: {},
    },
  },

  // Os trinta filhotes de mãos dadas em volta do tatu: a chuva quase para, e a sanfona puxa uma ciranda. Bumbo no primeiro passo da roda,
  // ganzá sem descanso, e a caixinha de música do vale responde
  ciranda: {
    key: 'F', echo: 0.1, wait: 0.25,
    layers: [
      { filter: 'lowpass', tone: [900, 1500], gain: 0.05, sway: [2, 6], calm: 0.7 },
      { filter: 'bandpass', tone: [420, 760], q: 0.8, gain: 0.05, sway: [0.5, 1.6], calm: 0.4 },
    ],
    calls: [{ name: 'pinto', every: [1.6, 5], gain: 0.24 }, { name: 'sabia', every: [9, 20], gain: 0.2 }, { name: 'pingo', every: [2, 6], gain: 0.2 }],
    music: {
      tempo: [120, 120], beat: 2, bar: 8, scale: 'F G A Bb C D E',
      chords: 'F F Bb F | Gm C7 F F | Bb F C7 F | Bb F C7 F',
      bass: { with: 'baixo', low: 41, line: '1 - - . 5 - . .' },
      comp: { with: 'violao', low: 53, line: '. . x . . . x x' },
      lead: {
        with: 'acordeao', second: 2,
        phrases: [
          `. C5 F5 - F5 G5 A5 - | G5 - F5 - C5 - - - | . D5 F5 - F5 G5 Bb5 - | A5 - - - - - . .
           | . Bb5 A5 - G5 - F5 - | E5 - G5 - C5 - - - | . A4 C5 - F5 - G5 - | F5 - - - - - . .
           | D5 - F5 - Bb5 - A5 G5 | A5 - - F5 C5 - - - | . C5 E5 - G5 - E5 - | A5 - G5 - F5 - - -
           | D5 - F5 - Bb5 - A5 G5 | A5 - - F5 C5 - - - | . E5 G5 - Bb5 - G5 E5 | F5 - - - - - . .`,
          null,
        ],
      },
      drums: {
        surdo: { hits: 'X.......', from: -1 }, zabumba: { hits: '...o..x.', from: -1 }, ganza: { hits: 'xoxoxoxo', from: -1 },
        caixa: { hits: '..o...oo', from: -1 },
      },
    },
  },
};
