// Web Audio de mentira para Node: guarda os nós que o jogo cria, finge o relógio e calcula a onda em memória. Não toca nada.
//   const { AudioContext, contexts } = fakeAudio();     entregue AudioContext ao jogo, em window
//   contexts[0].pass(0.5);                              passa o tempo e avisa os sons que acabaram ("onended")
//   contexts[0].playing();                              quantas fontes estão soando agora
//   contexts[0].render(3);                              { left, right }: os 3 primeiros segundos do que sairia nas caixas
// Segue as contas da especificação: ondas sem frequências acima do limite e com pico 1, filtros biquad, rampas, panorama e eco.
// Reclama do que um navegador recusaria: número inválido, rampa exponencial até zero, "start" duas vezes.

const BLOCK = 128,
  TABLE = 4096;
const SINE = Float64Array.from({ length: TABLE }, (_, i) => Math.sin((i / TABLE) * Math.PI * 2));

const finite = (value, what) => {
  if (!Number.isFinite(value)) throw new TypeError(`${what} recebeu ${value}`);
  return value;
};

// --- Parâmetro com automação ---------------------------------------------------------------------------

const RAMPS = new Set(['linear', 'exponential']);

const valueOn = ({ type, from, until, start, value, tau }, time) => {
  if (type === 'hold') return start;
  if (type === 'target') return value + (start - value) * Math.exp(-(time - from) / tau);
  const t = Math.min(1, Math.max(0, (time - from) / (until - from)));
  if (type === 'linear') return start + (value - start) * t;
  return start * value > 0 ? start * (value / start) ** t : t < 1 ? start : value;
};

class AudioParam {
  constructor(context, value) {
    Object.assign(this, { context, base: value, events: [], inputs: [], pieces: null, cursor: 0 });
  }

  get value() {
    return this.at(this.context.currentTime);
  }

  set value(value) {
    finite(value, 'AudioParam.value');
    if (this.context.currentTime > 0 || this.events.length) {
      this.setValueAtTime(value, this.context.currentTime);
      return;
    }
    this.base = value;
    this.pieces = null;
  }

  add(type, value, time, tau) {
    finite(value, type);
    finite(time, `tempo de ${type}`);
    if (time < 0) throw new RangeError(`tempo negativo: ${time}`);
    const event = {
      type,
      value,
      time: Math.max(time, this.context.currentTime),
      tau,
      madeAt: this.context.currentTime,
    };
    let at = this.events.length;
    while (at > 0 && this.events[at - 1].time > event.time) at--;
    this.events.splice(at, 0, event);
    this.pieces = null;
    return this;
  }

  setValueAtTime(value, time) {
    return this.add('set', value, time);
  }

  linearRampToValueAtTime(value, time) {
    return this.add('linear', value, time);
  }

  exponentialRampToValueAtTime(value, time) {
    if (value === 0) throw new RangeError('rampa exponencial até zero');
    return this.add('exponential', value, time);
  }

  setTargetAtTime(value, time, tau) {
    if (!(finite(tau, 'timeConstant') >= 0)) throw new RangeError(`timeConstant ${tau}`);
    return this.add(tau === 0 ? 'set' : 'target', value, time, tau);
  }

  cancelScheduledValues(time) {
    this.events = this.events.filter((event) => event.time < finite(time, 'cancelScheduledValues'));
    this.pieces = null;
    return this;
  }

  // Trechos em que o valor segue uma conta só, do começo ao fim dos tempos
  compile() {
    if (this.pieces) return this.pieces;
    const { events, base } = this,
      pieces = [];
    let before = base;
    const first = events[0];
    pieces.push(
      first && RAMPS.has(first.type)
        ? { type: first.type, from: first.madeAt, until: first.time, start: base, value: first.value }
        : { type: 'hold', from: -Infinity, until: first?.time ?? Infinity, start: base },
    );
    events.forEach((event, i) => {
      const next = events[i + 1],
        until = next?.time ?? Infinity,
        start = event.type === 'target' ? before : event.value;
      const piece =
        next && RAMPS.has(next.type)
          ? { type: next.type, from: event.time, until, start, value: next.value }
          : event.type === 'target'
            ? { type: 'target', from: event.time, until, start, value: event.value, tau: event.tau }
            : { type: 'hold', from: event.time, until, start };
      pieces.push(piece);
      before = until === Infinity ? start : valueOn(piece, until);
    });
    this.pieces = pieces;
    this.cursor = 0;
    return pieces;
  }

  at(time) {
    const pieces = this.compile();
    return valueOn(pieces.findLast(({ from }) => from <= time) ?? pieces[0], time);
  }

  // Enche "out" com o valor em cada amostra. Devolve o número, se ele não muda no bloco inteiro e nada o modula
  fill(out, from, step, clock) {
    const pieces = this.compile(),
      until = from + step * out.length;
    while (this.cursor + 1 < pieces.length && pieces[this.cursor + 1].from <= from) this.cursor++;
    let at = this.cursor,
      piece = pieces[at],
      constant = null;
    if (piece.type === 'hold' && (at + 1 >= pieces.length || pieces[at + 1].from >= until)) constant = piece.start;
    else {
      for (let i = 0; i < out.length; i++) {
        const time = from + step * i;
        while (at + 1 < pieces.length && pieces[at + 1].from <= time) piece = pieces[++at];
        out[i] = valueOn(piece, time);
      }
    }
    const live = this.inputs.filter((link) => isHeard(link, clock));
    if (!live.length) return constant;
    if (constant !== null) out.fill(constant);
    for (const { node } of live) {
      pull(node, clock);
      if (!node.quiet) for (let i = 0; i < out.length; i++) out[i] += node.left[i];
    }
    return null;
  }
}

// --- Nós ----------------------------------------------------------------------------------------------

class AudioNode {
  constructor(context) {
    Object.assign(this, {
      context,
      inputs: [],
      links: [],
      left: new Float64Array(BLOCK),
      right: new Float64Array(BLOCK),
    });
    Object.assign(this, { stamp: -1, quiet: true, span: null, mono: true }); // o que o cálculo da onda anota em cada nó
    context.nodes.push(this);
  }

  connect(target) {
    if (!(target instanceof AudioNode || target instanceof AudioParam))
      throw new TypeError('connect: destino inválido');
    if (target.context !== this.context) throw new Error('connect: nós de contextos diferentes');
    if (this.links.some((link) => link.target === target)) return target;
    const link = { node: this, target, since: this.context.currentTime, until: Infinity };
    target.inputs.push(link);
    this.links.push(link);
    return target instanceof AudioNode ? target : undefined;
  }

  disconnect(target) {
    const gone = this.links.filter((link) => !target || link.target === target);
    if (target && !gone.length) throw new Error('disconnect: não estava ligado a esse nó');
    gone.forEach((link) => {
      link.until = this.context.currentTime;
    });
    this.links = this.links.filter((link) => !gone.includes(link));
  }
}

class Source extends AudioNode {
  constructor(context) {
    super(context);
    Object.assign(this, { begin: undefined, end: Infinity, onended: null, isOver: false });
  }

  start(when = 0, offset = 0) {
    if (this.begin !== undefined) throw new Error('InvalidStateError: start chamado duas vezes');
    if (finite(when, 'start') < 0) throw new RangeError('start no passado de zero');
    this.begin = Math.max(when, this.context.currentTime);
    this.offset = finite(offset, 'offset');
    this.context.sources.push(this);
  }

  stop(when = 0) {
    if (this.begin === undefined) throw new Error('InvalidStateError: stop antes de start');
    this.end = Math.max(finite(when, 'stop'), this.context.currentTime);
  }
}

// Onda de um ciclo com só tantos harmônicos quantos cabem abaixo do limite. O pico é 1, medido na mais completa
class Wave {
  constructor(real, imag, { normalize = true } = {}) {
    Object.assign(this, { real, imag, tables: new Map(), scale: 1 });
    if (normalize) this.scale = 1 / this.peak();
  }

  sum(count) {
    const table = new Float64Array(TABLE + 1),
      last = Math.min(count, this.real.length - 1);
    for (let n = 1; n <= last; n++) {
      const a = this.real[n],
        b = this.imag[n];
      if (Math.abs(a) + Math.abs(b) < 1e-9) continue;
      for (let i = 0; i < TABLE; i++) {
        const k = (i * n) & (TABLE - 1);
        table[i] += a * SINE[(k + TABLE / 4) & (TABLE - 1)] + b * SINE[k];
      }
    }
    table[TABLE] = table[0];
    return table;
  }

  peak() {
    return Math.max(
      1e-9,
      this.sum(Infinity).reduce((most, value) => Math.max(most, Math.abs(value)), 0),
    );
  }

  tableFor(frequency, nyquist) {
    const band = Math.ceil(Math.log2(Math.max(20, Math.abs(frequency)) / 20) * 3); // uma tabela a cada terço de oitava
    const count = Math.min(this.real.length - 1, Math.max(1, Math.floor(nyquist / (20 * 2 ** (band / 3)))));
    if (!this.tables.has(count))
      this.tables.set(
        count,
        this.sum(count).map((value) => value * this.scale),
      );
    return this.tables.get(count);
  }
}

const basicWave = (() => {
  const known = new Map(),
    COUNT = 1024,
    terms = {
      sine: (n) => (n === 1 ? 1 : 0),
      square: (n) => (n % 2 ? 4 / (n * Math.PI) : 0),
      sawtooth: (n) => (n % 2 ? 2 : -2) / (n * Math.PI),
      triangle: (n) => (n % 2 ? (8 / (n * Math.PI) ** 2) * (n % 4 === 1 ? 1 : -1) : 0),
    };
  return (type) => {
    if (!terms[type]) throw new TypeError(`onda "${type}" não existe`);
    if (!known.has(type)) {
      const imag = Float64Array.from({ length: COUNT }, (_, n) => (n ? terms[type](n) : 0));
      known.set(type, new Wave(new Float64Array(COUNT), imag));
    }
    return known.get(type);
  };
})();

class OscillatorNode extends Source {
  constructor(context) {
    super(context);
    Object.assign(this, { frequency: new AudioParam(context, 440), detune: new AudioParam(context, 0) });
    Object.assign(this, { wave: basicWave('sine'), kind: 'sine', phase: 0 });
    Object.assign(this, { pitch: new Float64Array(BLOCK), cents: new Float64Array(BLOCK) });
  }

  get type() {
    return this.kind;
  }

  set type(type) {
    this.wave = basicWave(type);
    this.kind = type;
  }

  setPeriodicWave(wave) {
    if (!(wave instanceof Wave)) throw new TypeError('setPeriodicWave: onda inválida');
    this.wave = wave;
    this.kind = 'custom';
  }

  process({ from, step, nyquist }, clock) {
    const { left, pitch, cents } = this;
    const steady = this.frequency.fill(pitch, from, step, clock),
      bend = this.detune.fill(cents, from, step, clock);
    const table = this.wave.tableFor(
      (steady ?? Math.max(pitch[0], pitch[BLOCK - 1])) * 2 ** ((bend ?? cents[0]) / 1200),
      nyquist,
    );
    for (let i = 0; i < BLOCK; i++) {
      const time = from + i * step;
      if (time < this.begin || time >= this.end) {
        left[i] = 0;
        continue;
      }
      const place = this.phase * TABLE,
        low = Math.floor(place);
      left[i] = table[low] + (table[low + 1] - table[low]) * (place - low);
      this.phase += (steady ?? pitch[i]) * (bend === 0 ? 1 : 2 ** ((bend ?? cents[i]) / 1200)) * step;
      this.phase -= Math.floor(this.phase);
    }
    this.quiet = false;
  }
}

class AudioBufferSourceNode extends Source {
  constructor(context) {
    super(context);
    Object.assign(this, {
      buffer: null,
      loop: false,
      playbackRate: new AudioParam(context, 1),
      detune: new AudioParam(context, 0),
    });
    Object.assign(this, { place: null, rate: new Float64Array(BLOCK) });
  }

  process({ from, step }, clock) {
    const { left, rate, buffer } = this;
    if (!buffer) {
      this.quiet = true;
      return;
    }
    const samples = buffer.data[0],
      { length } = samples,
      scale = buffer.sampleRate * step;
    const steady = this.playbackRate.fill(rate, from, step, clock);
    this.place ??= this.offset * buffer.sampleRate;
    for (let i = 0; i < BLOCK; i++) {
      const time = from + i * step;
      if (time < this.begin || time >= this.end || this.place >= length) {
        left[i] = 0;
        continue;
      }
      const low = Math.floor(this.place),
        next = low + 1 < length ? low + 1 : this.loop ? 0 : low;
      left[i] = samples[low] + (samples[next] - samples[low]) * (this.place - low);
      this.place += (steady ?? rate[i]) * scale;
      if (this.loop && this.place >= length) this.place %= length;
    }
    this.quiet = false;
  }
}

class GainNode extends AudioNode {
  constructor(context) {
    super(context);
    this.gain = new AudioParam(context, 1);
    this.level = new Float64Array(BLOCK);
  }

  process({ from, step }, clock) {
    const { left, right, level, mono } = this,
      steady = this.gain.fill(level, from, step, clock);
    if (this.quiet) return;
    for (let i = 0; i < BLOCK; i++) left[i] *= steady ?? level[i];
    if (!mono) for (let i = 0; i < BLOCK; i++) right[i] *= steady ?? level[i];
    if (steady !== null && Math.abs(steady) < 1e-7) this.quiet = true;
  }
}

const FILTERS = {
  lowpass: (cos, sin, q) => {
    const alpha = sin / (2 * 10 ** (q / 20)); // neste e no "highpass", o Q é em decibéis
    return [(1 - cos) / 2, 1 - cos, (1 - cos) / 2, 1 + alpha, -2 * cos, 1 - alpha];
  },
  highpass: (cos, sin, q) => {
    const alpha = sin / (2 * 10 ** (q / 20));
    return [(1 + cos) / 2, -(1 + cos), (1 + cos) / 2, 1 + alpha, -2 * cos, 1 - alpha];
  },
  bandpass: (cos, sin, q) => {
    const alpha = sin / (2 * Math.max(1e-4, q));
    return [alpha, 0, -alpha, 1 + alpha, -2 * cos, 1 - alpha];
  },
};

class BiquadFilterNode extends AudioNode {
  constructor(context) {
    super(context);
    Object.assign(this, { kind: 'lowpass', frequency: new AudioParam(context, 350), Q: new AudioParam(context, 1) });
    Object.assign(this, { detune: new AudioParam(context, 0), gain: new AudioParam(context, 0) });
    Object.assign(this, { pitch: new Float64Array(BLOCK), sharp: new Float64Array(BLOCK), memory: [0, 0, 0, 0] });
  }

  get type() {
    return this.kind;
  }

  set type(type) {
    if (!FILTERS[type]) throw new TypeError(`filtro "${type}" não existe aqui`);
    this.kind = type;
  }

  process({ from, step, nyquist }, clock) {
    const { left, right, memory, mono, pitch, sharp } = this;
    const steady = this.frequency.fill(pitch, from, step, clock),
      q = this.Q.fill(sharp, from, step, clock) ?? sharp[0];
    if (this.quiet) {
      left.fill(0);
      if (!mono) right.fill(0);
    }
    const angle = (Math.PI * Math.min(nyquist, Math.max(0, steady ?? pitch[BLOCK / 2]))) / nyquist;
    const [b0, b1, b2, , a1, a2] = FILTERS[this.kind](Math.cos(angle), Math.sin(angle), q).map(
      (value, _, all) => value / all[3],
    );
    let loudest = 0;
    [left, ...(mono ? [] : [right])].forEach((channel, k) => {
      let one = memory[k * 2],
        two = memory[k * 2 + 1];
      for (let i = 0; i < BLOCK; i++) {
        const x = channel[i],
          y = b0 * x + one;
        one = b1 * x - a1 * y + two;
        two = b2 * x - a2 * y;
        channel[i] = y;
        loudest = Math.max(loudest, Math.abs(y));
      }
      memory[k * 2] = one;
      memory[k * 2 + 1] = two;
    });
    this.quiet = loudest < 1e-9;
  }
}

class StereoPannerNode extends AudioNode {
  constructor(context) {
    super(context);
    Object.assign(this, { pan: new AudioParam(context, 0), side: new Float64Array(BLOCK), mono: false });
  }

  process({ from, step }, clock) {
    const steady = this.pan.fill(this.side, from, step, clock);
    if (this.quiet) return;
    const { left, right } = this,
      isMono = this.takesMono;
    for (let i = 0; i < BLOCK; i++) {
      const pan = Math.min(1, Math.max(-1, steady ?? this.side[i])),
        l = left[i],
        r = right[i];
      const x = (isMono ? (pan + 1) / 2 : pan <= 0 ? pan + 1 : pan) * (Math.PI / 2),
        cos = Math.cos(x),
        sin = Math.sin(x);
      if (isMono) {
        left[i] = l * cos;
        right[i] = l * sin;
        continue;
      }
      left[i] = pan <= 0 ? l + r * cos : l * cos;
      right[i] = pan <= 0 ? r * sin : r + l * sin;
    }
  }
}

// O eco lê do anel o que entrou antes, e só no fim do bloco guarda o que entrou agora: por isso aceita laço
class DelayNode extends AudioNode {
  constructor(context, most = 1) {
    super(context);
    const ring = [0, 1].map(() => new Float64Array(Math.ceil((most + 0.02) * context.sampleRate)));
    Object.assign(this, { delayTime: new AudioParam(context, 0), ring, head: 0, time: new Float64Array(BLOCK) });
  }

  read({ from, step }, clock) {
    const { ring, head } = this,
      { length } = ring[0],
      seconds = this.delayTime.fill(this.time, from, step, clock) ?? this.time[0];
    const late = Math.max(BLOCK, Math.round(seconds / step));
    [this.left, this.right].forEach((channel, k) => {
      for (let i = 0; i < BLOCK; i++) channel[i] = ring[k][(head + i - late + length * 2) % length];
    });
    this.quiet = false;
  }

  write(clock) {
    // Quem o alimenta é calculado antes de a saída ser apagada: no laço, é ela que ele lê
    this.inputs.filter((link) => isHeard(link, clock)).forEach((link) => pull(link.node, clock));
    const { ring, head } = this,
      { length } = ring[0],
      kept = [this.left, this.right].map((channel) => channel.slice());
    mixInputs(this, clock);
    [this.left, this.right].forEach((channel, k) => {
      for (let i = 0; i < BLOCK; i++) ring[k][(head + i) % length] = this.quiet ? 0 : channel[i];
      channel.set(kept[k]);
    });
    this.head = (head + BLOCK) % length;
  }
}

// --- Cálculo da onda ------------------------------------------------------------------------------------

const isHeard = ({ node, since, until }, { from, to }) =>
  until > from && since < to && node.span.from < to && node.span.until > from;

const mixInputs = (node, clock) => {
  const { left, right } = node;
  left.fill(0);
  right.fill(0);
  node.quiet = true;
  for (const link of node.inputs) {
    if (!isHeard(link, clock)) continue;
    pull(link.node, clock);
    if (link.node.quiet) continue;
    node.quiet = false;
    const { left: l, right: r, mono } = link.node,
      other = mono ? l : r;
    for (let i = 0; i < BLOCK; i++) {
      left[i] += l[i];
      right[i] += other[i];
    }
  }
};

function pull(node, clock) {
  if (node.stamp === clock.count) return;
  node.stamp = clock.count;
  if (node instanceof DelayNode) {
    node.read(clock, clock);
    clock.delays.push(node);
    return;
  }
  if (!(node instanceof Source)) mixInputs(node, clock);
  node.process?.(clock, clock);
}

// De quando a quando cada nó tem algo a dizer; e quais são mono, para não fazer a mesma conta duas vezes
const prepare = (nodes) => {
  const visiting = new Set();
  const spanOf = (node) => {
    if (node.span) return node.span;
    if (node instanceof Source) {
      node.span =
        node.begin === undefined ? { from: Infinity, until: -Infinity } : { from: node.begin, until: node.end };
      return node.span;
    }
    if (visiting.has(node)) return { from: 0, until: Infinity }; // laço de eco: sempre pode ter um resto
    visiting.add(node);
    const spans = node.inputs.map((link) => {
      const { from, until } = spanOf(link.node);
      return { from: Math.max(from, link.since), until: Math.min(until, link.until) };
    });
    visiting.delete(node);
    const tail = node instanceof DelayNode ? Infinity : node instanceof BiquadFilterNode ? 0.3 : 0;
    const from = Math.min(Infinity, ...spans.map((span) => span.from)),
      until = Math.max(-Infinity, ...spans.map((span) => span.until));
    node.span = { from, until: until + tail };
    return node.span;
  };
  nodes.forEach((node) => {
    node.span = null;
    node.stamp = -1;
    node.mono = !(node instanceof StereoPannerNode);
  });
  nodes.forEach(spanOf);
  for (let changed = true; changed;) {
    changed = false;
    for (const node of nodes)
      if (node.mono && node.inputs.some((link) => !link.node.mono)) {
        node.mono = false;
        changed = true;
      }
  }
  const panners = nodes.filter((node) => node instanceof StereoPannerNode);
  panners.forEach((node) => {
    node.takesMono = node.inputs.every((link) => link.node.mono);
  });
};

// --- Contexto -------------------------------------------------------------------------------------------

export const fakeAudio = ({ sampleRate = 44100, instant = true } = {}) => {
  const contexts = [];
  class AudioContext {
    constructor() {
      Object.assign(this, {
        sampleRate,
        currentTime: 0,
        state: 'suspended',
        nodes: [],
        sources: [],
        isRendered: false,
      });
      this.destination = new AudioNode(this);
      contexts.push(this);
    }

    become(state) {
      if (instant) this.state = state;
      return Promise.resolve().then(() => {
        this.state = state;
      });
    }

    resume() {
      return this.become('running');
    }

    suspend() {
      return this.become('suspended');
    }

    close() {
      return this.become('closed');
    }

    createGain() {
      return new GainNode(this);
    }

    createOscillator() {
      return new OscillatorNode(this);
    }

    createBufferSource() {
      return new AudioBufferSourceNode(this);
    }

    createBiquadFilter() {
      return new BiquadFilterNode(this);
    }

    createDelay(most) {
      return new DelayNode(this, most);
    }

    createStereoPanner() {
      return new StereoPannerNode(this);
    }

    createPeriodicWave(real, imag, { disableNormalization = false } = {}) {
      if (real.length !== imag.length || real.length < 2)
        throw new RangeError('createPeriodicWave: listas de tamanhos diferentes');
      return new Wave(Float64Array.from(real), Float64Array.from(imag), { normalize: !disableNormalization });
    }

    createBuffer(channels, length, rate) {
      if (!(length > 0)) throw new RangeError('createBuffer: tamanho inválido');
      const data = Array.from({ length: channels }, () => new Float32Array(length));
      return {
        length,
        sampleRate: rate,
        numberOfChannels: channels,
        duration: length / rate,
        data,
        getChannelData: (i) => data[i],
      };
    }

    // Passa o tempo e avisa quem acabou. Suspenso, o relógio não anda
    pass(seconds) {
      if (this.state !== 'running') return this;
      this.currentTime += seconds;
      const over = this.sources.filter((source) => source.end <= this.currentTime);
      if (over.length) this.sources = this.sources.filter((source) => source.end > this.currentTime);
      over.forEach((source) => {
        source.isOver = true;
        source.onended?.({ target: source });
      });
      return this;
    }

    playing(time = this.currentTime) {
      return this.sources.filter(({ begin, end }) => begin <= time && end > time).length;
    }

    pending() {
      return this.sources.length;
    } // soando ou já marcadas para soar

    // Nós ainda ligados, direta ou indiretamente, à saída
    linked() {
      const seen = new Set(),
        visit = (node) => {
          if (seen.has(node)) return;
          seen.add(node);
          const params = Object.values(node).filter((part) => part instanceof AudioParam);
          const links = [node, ...params].flatMap(({ inputs }) => inputs).filter(({ until }) => until === Infinity);
          links.forEach((link) => visit(link.node));
        };
      visit(this.destination);
      return seen.size - 1;
    }

    render(seconds) {
      if (this.isRendered) throw new Error('cada contexto só pode ser calculado uma vez');
      this.isRendered = true;
      const step = 1 / sampleRate,
        blocks = Math.ceil((seconds * sampleRate) / BLOCK);
      const left = new Float32Array(blocks * BLOCK),
        right = new Float32Array(blocks * BLOCK);
      prepare(this.nodes);
      for (let count = 0; count < blocks; count++) {
        const from = count * BLOCK * step,
          clock = { count, from, to: from + BLOCK * step, step, nyquist: sampleRate / 2, delays: [] };
        pull(this.destination, clock);
        for (let i = 0; i < clock.delays.length; i++) clock.delays[i].write(clock);
        if (this.destination.quiet) continue;
        left.set(this.destination.left, count * BLOCK);
        right.set(this.destination.right, count * BLOCK);
      }
      return { left, right, sampleRate };
    }
  }
  return { AudioContext, contexts };
};
