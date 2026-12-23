// Desenha sons em PNG: onda em cima, espectrograma embaixo (frequência em escala de oitavas, claro = forte).
import { writeFileSync } from 'node:fs';
import { createImage, encodePng } from './png.mjs';
import { spectrogram } from './som-medidas.mjs';

// Letrinhas de 3 x 5: a letra e os seus 15 pontos, linha a linha
const LETTERS = Object.fromEntries(
  `
  A010101111101101 B110101110101110 C011100100100011 D110101101101110 E111100110100111 F111100110100100 G011100101101011
  H101101111101101 I111010010010111 J001001001101010 K101101110101101 L100100100100111 M101111111101101 N110101101101101
  O010101101101010 P110101110100100 Q010101101110011 R110101110101101 S011100010001110 T111010010010010 U101101101101111
  V101101101101010 W101101111111101 X101101010101101 Y101101010010010 Z111001010100111 0111101101101111 1010110010010111
  2111001111100111 3111001111001111 4101101111001001 5111100111001111 6111100111101111 7111001001001001 8111101111101111
  9111101111001111 .000000000000010 -000000111000000 :000010000010000 /001001010100100 %101001010100101 ,000000000010100
  +000010111010000 (001010010010001 )100010010010100 #101111101111101 =000111000111000 _000000000000111
`
    .trim()
    .split(/\s+/)
    .map((item) => [item[0], item.slice(1)]),
);

const color = ([red, green, blue]) => (0xff000000 | (blue << 16) | (green << 8) | red) >>> 0;
const INKS = {
  back: color([20, 18, 28]),
  panel: color([12, 10, 18]),
  grid: color([58, 54, 74]),
  text: color([226, 222, 236]),
  dim: color([140, 134, 160]),
  wave: color([126, 200, 160]),
  limit: color([230, 90, 80]),
};
const HEAT = [
  [12, 10, 18],
  [44, 24, 84],
  [116, 34, 112],
  [190, 58, 84],
  [238, 118, 48],
  [252, 196, 80],
  [255, 250, 214],
];
const heat = (t) => {
  const place = Math.min(0.9999, Math.max(0, t)) * (HEAT.length - 1),
    i = Math.floor(place);
  return color(HEAT[i].map((value, k) => Math.round(value + (HEAT[i + 1][k] - value) * (place - i))));
};

const createSheet = (width, height) => {
  const png = createImage(width, height),
    pixels = new Uint32Array(png.data.buffer, png.data.byteOffset, width * height).fill(INKS.back);
  const put = (x, y, ink) => {
    if (x >= 0 && y >= 0 && x < width && y < height) pixels[Math.round(y) * width + Math.round(x)] = ink;
  };
  const rect = (x, y, w, h, ink) => {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) put(Math.round(x) + i, Math.round(y) + j, ink);
  };
  const text = (words, x, y, ink = INKS.text, zoom = 2) => {
    const letters = [
      ...words
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '')
        .toUpperCase(),
    ];
    letters.forEach((letter, n) =>
      [...(LETTERS[letter] ?? '')].forEach((dot, i) => {
        if (dot === '1') rect(x + (n * 4 + (i % 3)) * zoom, y + Math.floor(i / 3) * zoom, zoom, zoom, ink);
      }),
    );
  };
  const save = (path) => {
    writeFileSync(path, encodePng(png));
    console.log(`${path}: ${width}x${height}`);
  };
  return { put, rect, text, save };
};

// --- Onda e espectrograma ----------------------------------------------------------------------------------

const LOW = 40,
  HIGH = 16000;

// "full" é a amplitude que ocupa a altura toda
const drawWave = (sheet, { left, right }, { x, y, width, height, full }) => {
  const middle = y + height / 2,
    scale = height / 2 / full,
    at = (column) => Math.floor((column * left.length) / width);
  sheet.rect(x, y, width, height, INKS.panel);
  for (let i = 0; i < width; i++) {
    let low = 0,
      high = 0;
    for (let k = at(i); k < Math.max(((i + 1) * left.length) / width, at(i) + 1); k++) {
      const value = ((left[k] ?? 0) + (right[k] ?? 0)) / 2;
      low = Math.min(low, value);
      high = Math.max(high, value);
    }
    const ink = high > full || low < -full ? INKS.limit : INKS.wave;
    const first = Math.max(y, Math.round(middle - high * scale)),
      last = Math.min(y + height - 1, Math.round(middle - low * scale));
    for (let row = first; row <= last; row++) sheet.put(x + i, row, ink);
  }
};

const drawSpectrum = (sheet, sound, { x, y, width, height, seconds, floor, top }) => {
  const { left, sampleRate } = sound,
    size = seconds > 8 ? 4096 : 2048,
    step = sampleRate / size;
  const columns = spectrogram(sound, { size, hop: Math.max(64, Math.floor(left.length / width)) });
  const pitchAt = (row) => LOW * (HIGH / LOW) ** (1 - row / height);
  for (let row = 0; row < height; row++) {
    const first = Math.floor(pitchAt(row + 1) / step),
      last = Math.max(first + 1, Math.ceil(pitchAt(row) / step));
    for (let i = 0; i < width; i++) {
      const column = columns[Math.min(columns.length - 1, Math.floor((i * columns.length) / width))];
      let most = 0;
      for (let k = first; k < last; k++) most = Math.max(most, column[k] ?? 0);
      sheet.put(x + i, y + row, heat((10 * Math.log10(most + 1e-14) - floor) / (top - floor)));
    }
  }
  for (const mark of [100, 200, 500, 1000, 2000, 4000, 8000]) {
    const row = y + Math.round(height * (1 - Math.log(mark / LOW) / Math.log(HIGH / LOW)));
    for (let i = 0; i < width; i += 6) sheet.put(x + i, row, INKS.grid);
    if (height > 90) sheet.text(mark >= 1000 ? `${mark / 1000}K` : String(mark), x + 2, row - 6, INKS.dim, 1);
  }
  const tick = [0.05, 0.1, 0.25, 0.5, 1, 2, 5, 10].find((value) => seconds / value <= 12) ?? 20;
  for (let time = tick; time < seconds; time += tick) {
    const column = x + Math.round((time / seconds) * width);
    for (let row = 0; row < 4; row++) sheet.put(column, y + height - 1 - row, INKS.text);
    if (width > 300) sheet.text(`${Number(time.toFixed(2))}`, column + 2, y + height - 7, INKS.dim, 1);
  }
};

// Um quadro: título, onda e espectrograma. "floor" e "top" são os decibéis do preto e do branco
const drawSound = (sheet, sound, { x, y, width, height, title, full = 0.4, floor = -100, top = -30 }) => {
  const seconds = sound.left.length / sound.sampleRate,
    waveTall = Math.round((height - 14) * 0.26),
    under = 14 + waveTall + 3;
  sheet.text(title, x, y + 1);
  drawWave(sheet, sound, { x, y: y + 14, width, height: waveTall, full });
  drawSpectrum(sheet, sound, { x, y: y + under, width, height: height - under, seconds, floor, top });
};

export const drawSounds = (path, sounds, { columns = 4, width = 300, height = 190, ...options } = {}) => {
  const rows = Math.ceil(sounds.length / columns),
    sheet = createSheet(columns * (width + 12) + 12, rows * (height + 12) + 12);
  sounds.forEach(({ title, sound }, i) => {
    const x = 12 + (i % columns) * (width + 12),
      y = 12 + Math.floor(i / columns) * (height + 12);
    drawSound(sheet, sound, { title, x, y, width, height, ...options });
  });
  sheet.save(path);
};

// --- Partitura em rolo --------------------------------------------------------------------------------------

const VOICE_INKS = {
  bass: color([96, 150, 220]),
  comp: color([110, 106, 140]),
  lead: color([250, 200, 90]),
  second: color([200, 140, 70]),
  drum: color([210, 110, 90]),
};
const DOTS = { X: 6, x: 4, o: 2 };
export const midiOf = ({ hz }) => Math.round(69 + 12 * Math.log2(hz / 440));

// Uma faixa por volta do laço em que há melodia: altura das notas na vertical, passos na horizontal e a percussão embaixo
export const drawScore = (path, { steps, base, leads, drums, beat, bar, chords, title }) => {
  const sung = leads.map((lead, i) => ({ lead, i })).filter(({ lead }) => lead);
  const all = [...base.flat(), ...sung.flatMap(({ lead }) => lead.flat())].map(midiOf);
  const low = Math.min(...all) - 1,
    high = Math.max(...all) + 1,
    wide = Math.max(8, Math.floor(1500 / steps)),
    tall = 7,
    left = 40;
  const rollTall = (high - low + 1) * tall,
    drumTall = drums.length * 8,
    band = rollTall + drumTall + 26;
  const sheet = createSheet(left + steps * wide + 10, sung.length * band + 20);
  sheet.text(title, 4, 4);

  sung.forEach(({ lead, i }, n) => {
    const top = 20 + n * band,
      rowOf = (pitch) => top + 10 + (high - pitch) * tall;
    for (let pitch = low; pitch <= high; pitch++) {
      if ([1, 3, 6, 8, 10].includes(pitch % 12)) sheet.rect(left, rowOf(pitch), steps * wide, tall, INKS.panel);
      if (pitch % 12 === 0) sheet.text(`C${pitch / 12 - 1}`, 20, rowOf(pitch) + 1, INKS.dim, 1);
    }
    for (let step = 0; step <= steps; step += beat) {
      sheet.rect(left + step * wide, top + 10, 1, rollTall + drumTall + 4, step % bar ? INKS.grid : INKS.dim);
    }
    chords.forEach((name, k) => sheet.text(name, left + k * bar * wide + 3, top + 1, INKS.text, 1));
    sheet.text(`V${i + 1}`, 4, top + 10, INKS.text, 1);

    const paint = (list, inkOf) =>
      list.forEach((notes, step) =>
        notes.forEach((item) =>
          sheet.rect(left + step * wide + 1, rowOf(midiOf(item)) + 1, item.steps * wide - 2, tall - 2, inkOf(item)),
        ),
      );
    paint(base, ({ instrument }) => (instrument.startsWith('baixo') ? VOICE_INKS.bass : VOICE_INKS.comp));
    paint(lead, ({ gain }) => (gain < 0.65 ? VOICE_INKS.second : VOICE_INKS.lead));
    drums.forEach(({ name, hits }, k) => {
      const row = top + 12 + rollTall + k * 8;
      sheet.text(name.slice(0, 7), 2, row, INKS.dim, 1);
      for (let step = 0; step < steps; step++) {
        const size = DOTS[hits[step % hits.length]];
        if (size) sheet.rect(left + step * wide + 1, row, size, size, VOICE_INKS.drum);
      }
    });
  });
  sheet.save(path);
};
