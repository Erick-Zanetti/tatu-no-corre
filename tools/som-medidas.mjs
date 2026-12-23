// Mede ondas: pico, volume percebido, brilho, espectro. Volume em LUFS (a medida das emissoras: quanto mais perto de 0, mais alto).

export const decibels = (value) => 20 * Math.log10(Math.max(1e-9, value));

const biquad = (samples, [b0, b1, b2, a1, a2]) => {
  const out = new Float64Array(samples.length);
  for (let i = 0, one = 0, two = 0; i < samples.length; i++) {
    const x = samples[i],
      y = b0 * x + one;
    one = b1 * x - a1 * y + two;
    two = b2 * x - a2 * y;
    out[i] = y;
  }
  return out;
};

// Peso K: o ouvido sente menos o grave fundo e um pouco mais o agudo
const kWeights = (rate) => {
  const K = Math.tan((Math.PI * 1681.974450955533) / rate),
    Q = 0.7071752369554196,
    a0 = 1 + K / Q + K * K;
  const high = 10 ** (3.999843853973347 / 20),
    band = high ** 0.4996667741545416;
  const L = Math.tan((Math.PI * 38.13547087602444) / rate),
    P = 0.5003270373238773,
    c0 = 1 + L / P + L * L;
  const shelf = [
    high + (band * K) / Q + K * K,
    2 * (K * K - high),
    high - (band * K) / Q + K * K,
    2 * (K * K - 1),
    1 - K / Q + K * K,
  ];
  return [shelf.map((value) => value / a0), [1, -2, 1, (2 * (L * L - 1)) / c0, (1 - L / P + L * L) / c0]];
};

// Caixinha de celular: quase nada abaixo de uns 300 Hz
const phoneCut = (rate) => {
  const angle = (2 * Math.PI * 320) / rate,
    alpha = Math.sin(angle) / 1.414,
    cos = Math.cos(angle);
  return [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2, -2 * cos, 1 - alpha].map((value) => value / (1 + alpha));
};

const WINDOW = 0.2; // o ouvido soma a energia de uns 200 ms

const loudnessOf = ({ left, right, sampleRate }, extra = []) => {
  const channels = [left, right].map((channel) => [...extra, ...kWeights(sampleRate)].reduce(biquad, channel));
  const size = Math.round(WINDOW * sampleRate),
    hop = size >> 2,
    powers = [];
  for (let from = 0; from === 0 || from + size <= left.length; from += hop) {
    let sum = 0;
    for (const channel of channels)
      for (let i = from; i < Math.min(channel.length, from + size); i++) sum += channel[i] ** 2;
    powers.push(sum / size);
  }
  const level = (power) => -0.691 + 10 * Math.log10(Math.max(1e-12, power)),
    loud = powers.filter((power) => level(power) > -90);
  const sorted = powers.slice().sort((a, b) => a - b),
    mean = loud.reduce((sum, power) => sum + power, 0) / Math.max(1, loud.length);
  return { most: level(sorted.at(-1)), mean: level(mean), typical: level(sorted[Math.floor(sorted.length * 0.5)]) };
};

// --- Espectro --------------------------------------------------------------------------------------------

const twiddles = new Map();
const twiddlesFor = (length) => {
  if (!twiddles.has(length)) {
    const waveOf = (turn) => Float64Array.from({ length: length / 2 }, (_, i) => turn((2 * Math.PI * i) / length));
    twiddles.set(length, [waveOf(Math.cos), waveOf((angle) => -Math.sin(angle))]);
  }
  return twiddles.get(length);
};

export const fft = (real, imag) => {
  const { length } = real,
    [cos, sin] = twiddlesFor(length);
  for (let i = 1, j = 0; i < length; i++) {
    // cada amostra vai para o lugar do seu número escrito em binário de trás para a frente
    let bit = length >> 1;
    for (; j & bit; bit >>= 1) j ^= bit;
    j ^= bit;
    if (i < j) {
      [real[i], real[j]] = [real[j], real[i]];
      [imag[i], imag[j]] = [imag[j], imag[i]];
    }
  }
  for (let size = 2; size <= length; size <<= 1) {
    const half = size >> 1,
      stride = length / size;
    for (let from = 0; from < length; from += size)
      for (let k = 0; k < half; k++) {
        const c = cos[k * stride],
          s = sin[k * stride],
          a = from + k,
          b = a + half;
        const re = real[b] * c - imag[b] * s,
          im = real[b] * s + imag[b] * c;
        real[b] = real[a] - re;
        imag[b] = imag[a] - im;
        real[a] += re;
        imag[a] += im;
      }
  }
};

// Colunas do espectrograma: energia por faixa de frequência, uma coluna a cada "hop" amostras
export const spectrogram = ({ left, right }, { size = 2048, hop = 512 } = {}) => {
  const hann = Float64Array.from({ length: size }, (_, i) => 0.5 - 0.5 * Math.cos((2 * Math.PI * i) / size)),
    columns = [];
  for (let at = -size / 2; at + size / 2 < left.length; at += hop) {
    const real = new Float64Array(size),
      imag = new Float64Array(size);
    for (let i = Math.max(0, -at); i < Math.min(size, left.length - at); i++)
      real[i] = ((left[at + i] + right[at + i]) / 2) * hann[i];
    fft(real, imag);
    columns.push(
      Float64Array.from({ length: size / 2 }, (_, i) => (real[i] ** 2 + imag[i] ** 2) / (size * 0.375 * size * 0.5)),
    );
  }
  return columns;
};

export const measure = (sound) => {
  const { left, right, sampleRate } = sound,
    { length } = left,
    loudAt = (i) => Math.max(Math.abs(left[i]), Math.abs(right[i]));
  let peak = 0,
    energy = 0,
    last = length - 1;
  for (let i = 0; i < length; i++) {
    peak = Math.max(peak, loudAt(i));
    energy += (left[i] ** 2 + right[i] ** 2) / 2;
  }
  while (last > 0 && !(loudAt(last) > peak * 0.003)) last--;

  const size = 2048,
    step = sampleRate / size,
    power = new Float64Array(size / 2);
  spectrogram(sound, { size, hop: Math.max(512, Math.floor(length / 1500)) }).forEach((column) =>
    column.forEach((value, i) => {
      power[i] += value;
    }),
  );
  const total = power.reduce((sum, value) => sum + value, 0) || 1;
  const share = (from, to) =>
    power.reduce((sum, value, i) => (i * step >= from && i * step < to ? sum + value : sum), 0) / total;
  return {
    peak,
    rms: Math.sqrt(energy / length),
    seconds: last / sampleRate,
    ...loudnessOf(sound),
    phone: loudnessOf(sound, [phoneCut(sampleRate)]).most,
    centroid: power.reduce((sum, value, i) => sum + value * i * step, 0) / total,
    high: share(4000, 1e9),
    low: share(0, 200),
  };
};

// Só os segundos de "from" a "to"
export const cut = ({ left, right, sampleRate }, from, to) => {
  const part = (channel) => channel.slice(from * sampleRate, to * sampleRate);
  return { left: part(left), right: part(right), sampleRate };
};

// Arquivo WAV de 16 bits, para quem quiser ouvir depois
export const wavOf = ({ left, right, sampleRate }) => {
  const size = left.length * 4,
    data = Buffer.alloc(44 + size),
    word = (value) => Math.round(Math.min(1, Math.max(-1, value)) * 32767);
  data.write('RIFF', 0);
  data.writeUInt32LE(36 + size, 4);
  data.write('WAVEfmt ', 8);
  data.writeUInt32LE(16, 16);
  data.writeUInt16LE(1, 20); // amostras sem compressão
  data.writeUInt16LE(2, 22); // dois canais
  data.writeUInt32LE(sampleRate, 24);
  data.writeUInt32LE(sampleRate * 4, 28);
  data.writeUInt16LE(4, 32);
  data.writeUInt16LE(16, 34);
  data.write('data', 36);
  data.writeUInt32LE(size, 40);
  for (let i = 0; i < left.length; i++) {
    data.writeInt16LE(word(left[i]), 44 + i * 4);
    data.writeInt16LE(word(right[i]), 46 + i * 4);
  }
  return data;
};
