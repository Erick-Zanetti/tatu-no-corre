/* --- O motor ---------------------------------------------------------------------------------------------------
   createAudio devolve o que o resto do jogo usa:
     unlock() ........ em todo gesto: cria o áudio no primeiro e o acorda quando o navegador o suspende
     play(pedido) .... toca um efeito: o nome dele em SOUNDS, ou { name, at, form, degree, pitch, stretch, gain }
                         at ....... { x, y } no mundo: soa do lado certo, e mais baixo quanto mais longe do tatu
                         form ..... a forma ('pedra', 'lava'...) ou o "skin" da coisa, de onde a forma sai
                         degree ... nota da escala do lugar, para os afinados; pitch muda a altura e stretch, a duração
     follow(ouvir) ... a cada quadro: chama "ouvir", se há quem escute, e acerta o ambiente, a música e o que soa em volta do
                         tatu com a cena que ela devolve (veja hearGame)
     setMuted(sim) ... cala tudo, inclusive o que já estava marcado, ou devolve o som; isMuted() diz como está
     setMix(mesa) .... { music, effects }: quanto se quer de cada, 1 como veio. O lugar e o fogo vão junto com os efeitos
   Nada disso derruba o jogo: um pedido que o áudio não entende vira um aviso no console, uma vez só.
   O caminho do som:
     efeitos ............................ ┐
     lugar: camadas, bichos, música ..... ├ filtro da água, volume geral, caixas de som
     eco de tudo o que não é contínuo ... ┘
   =============================================================================================================== */

// Volume e lado do que soa em "at" para quem está em "hero": cheio por perto, metade a uns 350 px e nada depois de 1200
const heardFrom = (hero, { x, y }) => { // "side" é -1 no mundo ao avesso, onde a direita dele se ouve à esquerda
  const far = Math.max(0, Math.hypot(x - hero.x, y - hero.y) - 120);
  return { loud: clamp(1.04 / (1 + (far / 230) ** 2) - 0.04, 0, 1), pan: clamp((x - hero.x) / 420, -0.8, 0.8) * (hero.side ?? 1) };
};

const createAudio = (() => {
  const OPEN = 18000, SUNK = 460;   // filtro da água: aberto, e com o tatu embaixo dela
  const NOISE_PITCH = 3000;         // frequência em que o chiado toca na rapidez em que foi gravado
  const AHEAD = 0.22;               // quanto se agenda à frente: um quadro atrasado não faz a música tropeçar
  const PACE = 1 / 30;              // de quanto em quanto tempo ele escuta o jogo, em telas de qualquer velocidade
  const SPARE = 5;                  // vozes que a música e os bichos deixam livres para os efeitos
  const FORCE = { X: 1, x: 0.68, o: 0.36 };
  const CLIMB = [0, 2, 5, 7, 5, 2, 0, -5]; // pequis em fila fazem este desenho, em semitons
  const HOURS = { day: [2.7, 1.2], dusk: [0.7, 1.6], night: [1.3, 2.8], dawn: [2.5, 3.5] };
  const NOWHERE = { place: null, mood: 'still', danger: 0, news: [], near: [], hero: { x: 0, y: 0 } };

  const isHour = (when, hour) => {
    const [from, to] = HOURS[when] ?? [0, 4];
    return from <= to ? hour >= from && hour <= to : hour >= from || hour <= to;
  };
  const shareAlong = (range, along) => (range ? clamp((along - range[0]) / (range[1] - range[0]), 0, 1) : 1);

  // --- Os fios: volume geral, filtro da água, eco e as ondas prontas ---------------------------------------------

  const createRig = (Context) => {
    const context = new Context();
    const gainTo = (output, value = 1) => {
      const node = context.createGain();
      node.gain.value = value;
      node.connect(output);
      return node;
    };
    // Com o número de canais fixo, o que passa por aqui não estala quando um som de um lado só entra ou sai
    const fixChannels = (node, channels) => Object.assign(node, { channelCount: channels, channelCountMode: 'explicit' });
    const filterTo = (output, type, hertz, q = 0.7, channels = 1) => {
      const node = fixChannels(context.createBiquadFilter(), channels);
      node.type = type; node.frequency.value = hertz; node.Q.value = q;
      node.connect(output);
      return node;
    };
    const waveOf = (harmonics) => context.createPeriodicWave(new Float32Array(harmonics.length + 1), Float32Array.from([0, ...harmonics]));
    // Pulso estreito, o timbre "anasalado" dos consoles de 8 bits
    const pulse = (duty) => context.createPeriodicWave(
      Float32Array.from({ length: 40 }, (_, n) => (n ? (2 / (n * Math.PI)) * Math.sin(n * Math.PI * duty) : 0)), new Float32Array(40),
    );
    // Chiado em degraus: cada valor se repete algumas vezes, como no gerador de ruído dos chips antigos
    const noise = context.createBuffer(1, context.sampleRate * 4, context.sampleRate), samples = noise.getChannelData(0);
    for (let i = 0; i < samples.length; i++) samples[i] = i % 4 ? samples[i - 1] : Math.random() * 2 - 1;

    const master = gainTo(context.destination, CONFIG.audio.volume), water = filterTo(master, 'lowpass', OPEN, 0.7, 2);
    // O eco volta cada vez mais baixo e sem os extremos, grave e agudo
    const delay = fixChannels(context.createDelay(1), 2), tail = filterTo(water, 'bandpass', 950, 0.5, 2);
    const again = gainTo(delay, 0.42), echo = gainTo(delay, 0);
    delay.delayTime.value = 0.29;
    delay.connect(tail);
    tail.connect(again);
    const timbres = Object.entries(TIMBRES).map(([name, harmonics]) => [name, waveOf(harmonics)]);
    const waves = { pulse12: pulse(0.125), pulse25: pulse(0.25), ...Object.fromEntries(timbres) };
    const effects = gainTo(water);
    effects.connect(echo);
    return { context, gainTo, filterTo, noise, waves, master, water, echo, effects };
  };

  // --- Vozes: cada nota é uma fonte com o seu envelope, e se desliga sozinha quando acaba ------------------------

  const createVoices = ({ context, noise, waves, gainTo, filterTo }) => {
    const live = new Set(), waiting = new Map(), aimed = new WeakMap();

    // Leva um parâmetro a um valor, sem encher o navegador de pedidos iguais
    const aim = (param, value, tau = 0.1) => {
      const last = aimed.get(param);
      if (last !== undefined && Math.abs(last - value) <= 0.015 * Math.max(Math.abs(last), Math.abs(value))) return;
      aimed.set(param, value);
      param.setTargetAtTime(value, context.currentTime, tau);
    };

    const sideTo = (output, pan) => {
      if (!context.createStereoPanner) return null; // navegador antigo: tudo no meio
      const node = context.createStereoPanner();
      node.pan.value = pan;
      node.connect(output);
      return node;
    };

    // Chama "done" quando a última voz desse dono se calar
    const whenQuiet = (owner, done) => {
      if ([...live].some((voice) => voice.owner === owner)) waiting.set(owner, done); else done();
    };

    const retire = (voice) => {
      voice.nodes.forEach((node) => node.disconnect());
      if (voice.shared && --voice.shared.count === 0) voice.shared.nodes.forEach((node) => node.disconnect());
      live.delete(voice);
      const done = waiting.get(voice.owner);
      if (done) { waiting.delete(voice.owner); whenQuiet(voice.owner, done); }
    };

    const enlist = (voice) => {
      live.add(voice);
      voice.sources[0].onended = () => retire(voice);
    };

    // Cala uma voz antes da hora, sem estalo: parte do volume em que ela está
    const cut = (voice, fade = 0.02) => {
      const now = context.currentTime, end = now + fade, { gain } = voice.envelope;
      if (voice.end <= end) return;
      if (voice.levelAt) {
        gain.cancelScheduledValues(now);
        gain.setValueAtTime(voice.levelAt(now), now);
        gain.linearRampToValueAtTime(0, end);
      } else gain.setTargetAtTime(0, now, fade / 5);
      voice.sources.forEach((source) => source.stop(end));
      Object.assign(voice, { end, weight: 0 }); // se faltar voz enquanto ela se apaga, é a primeira a sair
    };
    const hush = (test, fade) => live.forEach((voice) => { if (test(voice)) cut(voice, fade); });

    // Abre lugar para mais uma voz, de "size" fontes. Passando do limite, cala a menos importante e, entre iguais, a mais antiga;
    // se nenhuma vale menos que a nova, é ela que não entra
    const makeRoom = (start, end, weight, size = 1) => {
      const most = CONFIG.audio.voices - (weight > 1 ? 0 : SPARE) - size;
      const near = [...live].filter((voice) => voice.start < end && voice.end > start);
      near.sort((a, b) => a.weight - b.weight || a.start - b.start);
      const loadAt = (time) => near.reduce((sum, voice) => (voice.start <= time && voice.end > time ? sum + voice.sources.length : sum), 0);
      const isFull = () => [start, ...near.map((voice) => voice.start)].some((time) => time >= start && loadAt(time) > most);
      while (near.length && isFull()) {
        if (near[0].weight >= weight) return false;
        cut(near.shift());
      }
      return true;
    };

    // O volume de uma nota: sobe reto até "loud", se segura e some em curva. Devolve quanto ele é em cada instante
    const shapeEnvelope = ({ gain }, { start, end, loud, attack, hold }) => {
      const length = end - start, top = start + Math.min(attack, length * 0.9), full = Math.max(top, start + length * hold);
      gain.setValueAtTime(0.0001, start);
      gain.linearRampToValueAtTime(loud, top);
      gain.setValueAtTime(loud, full);
      gain.exponentialRampToValueAtTime(0.0001, end);
      return (time) => {
        if (time <= start || time >= end) return 0;
        if (time < top) return (loud * (time - start)) / (top - start);
        return time < full ? loud : loud * (0.0001 / loud) ** ((time - full) / (end - full));
      };
    };

    // A altura treme "rate" vezes por segundo, "cents" centésimos de semitom para cada lado
    const addVibrato = (detune, [rate, cents], start, length) => {
      const turns = Math.min(80, Math.floor(length * rate * 2));
      detune.setValueAtTime(0, start);
      for (let i = 0; i < turns; i++) detune.linearRampToValueAtTime(i % 2 ? -cents : cents, start + (i + 0.5) / (rate * 2));
    };

    // Toca uma nota em "output", a partir de "base". Devolve se coube
    const sing = (item, output, base, { owner, weight = 2, pitch = 1, stretch = 1, gain = 1, shared } = {}) => {
      const { wave, from, to, attack = 0.004, hold = 0.35, vibrato } = item, isNoise = wave === 'noise';
      const start = base + item.at * stretch, length = item.length * stretch, end = start + length, over = end + 0.01;
      const loud = item.gain * gain;
      if (!(loud >= 0.002) || !makeRoom(start, over, weight)) return false;
      const source = isNoise ? context.createBufferSource() : context.createOscillator();
      const tone = isNoise ? source.playbackRate : source.frequency, unit = pitch / (isNoise ? NOISE_PITCH : 1);
      if (isNoise) Object.assign(source, { buffer: noise, loop: true });
      else if (waves[wave]) source.setPeriodicWave(waves[wave]);
      else source.type = wave;
      tone.setValueAtTime(from * unit, start);
      if (to !== from) tone.exponentialRampToValueAtTime(to * unit, end);
      if (vibrato && !isNoise) addVibrato(source.detune, vibrato, start, length);
      const envelope = gainTo(output, 0), levelAt = shapeEnvelope(envelope, { start, end, loud, attack, hold });
      source.connect(envelope);
      if (isNoise) source.start(start, Math.random() * 3); else source.start(start);
      source.stop(over);
      enlist({ sources: [source], nodes: [source, envelope], envelope, levelAt, start, end: over, weight, owner, shared });
      return true;
    };

    // Toca uma lista de notas como um som só, com volume e lado próprios
    const playNotes = (notes, output, base, { gain = 1, pan = 0, ...options }) => {
      const side = Math.abs(pan) > 0.03 ? sideTo(output, pan) : null, out = gainTo(side ?? output, gain);
      const shared = { nodes: [out, side].filter(Boolean), count: 0 };
      notes.forEach((item) => { if (sing(item, out, base, { ...options, shared })) shared.count++; });
      if (!shared.count) shared.nodes.forEach((node) => node.disconnect());
    };

    // Som contínuo, no formato de LOOP_SOUNDS. "set" acerta o nível, o lado e o brilho; "stop" o apaga em tantos segundos
    const createLoop = ({ filter: type, tone, q = 0.7, gain, rate = 1, beat }, output, owner) => {
      const now = context.currentTime, weight = 9, side = sideTo(output, 0), out = gainTo(side ?? output, 0);
      const pulse = beat ? gainTo(out, 1 - beat[2] / 2) : null, filter = filterTo(pulse ?? out, type, tone[0], q);
      const source = context.createBufferSource(), nodes = [source, filter, pulse, out, side], sources = [source];
      Object.assign(source, { buffer: noise, loop: true });
      source.playbackRate.value = rate * random(0.96, 1.04);
      source.connect(filter);
      source.start(now, Math.random() * 3);
      if (beat) {
        const turner = context.createOscillator(), depth = gainTo(pulse.gain, beat[2] / 2);
        turner.frequency.value = beat[0];
        turner.connect(depth);
        turner.start(now);
        sources.push(turner);
        nodes.push(turner, depth);
      }
      makeRoom(now, Infinity, weight, sources.length);
      const voice = { sources, nodes: nodes.filter(Boolean), envelope: out, start: now, end: Infinity, weight, owner };
      enlist(voice);
      return {
        set(level, { pan = 0, tau = 0.09, bright = 1 } = {}) {
          const between = ([low, high]) => lerp(low, high, clamp(level, 0, 1));
          aim(out.gain, level * gain, tau);
          aim(filter.frequency, between(tone) * bright, tau);
          if (side) aim(side.pan, pan, tau);
          if (beat) aim(sources[1].frequency, between(beat), tau);
        },
        stop: (fade) => cut(voice, fade),
      };
    };

    return { aim, sing, playNotes, createLoop, whenQuiet, hush };
  };

  // --- A banda: toca a partitura do lugar, sempre um pouco à frente do relógio -------------------------------------

  const createBand = (voices, { music, wait = 0.7 }, owner, output, { step = 0, pass = 0 } = {}) => {
    const score = readScore(music), { steps, tempo, beat: perBeat, swing } = score;
    let position = { step, pass }, beat = null; // passo da vez e volta do laço; "beat" é a hora dele, ou null com a banda parada

    const playStep = (time, length, heat) => {
      const { step: at, pass: turn } = position, lead = score.leads[turn % Math.max(1, score.leads.length)];
      for (const { instrument, hz, steps: long, gain } of [...score.base[at], ...(lead?.[at] ?? [])]) {
        const { wave, gain: loud, rings = 0, legato, ...shape } = INSTRUMENTS[instrument];
        voices.sing(note(wave, hz, hz, 0, Math.max(rings, long * length * legato), loud * gain, shape), output, time, { owner, weight: 1 });
      }
      for (const { name, hits, from } of score.drums) {
        const force = (FORCE[hits[at % hits.length]] ?? 0) * clamp((heat - from) / 0.22, 0, 1), gain = force * CONFIG.audio.drums;
        if (gain > 0) DRUM_KIT[name].forEach((item) => voices.sing(item, output, time, { owner, weight: 1, gain }));
      }
    };
    const advance = (count, length) => {
      const next = position.step + count;
      position = { step: next % steps, pass: position.pass + Math.floor(next / steps) };
      beat += count * length;
    };

    return {
      gain: score.gain,
      bookmark: () => position,
      rest() { beat = null; },
      // "heat", de 0 a 1, acelera e chama a percussão
      play(now, heat) {
        const length = 60 / lerp(...tempo, heat) / perBeat;
        if (beat === null) { // entra no começo do compasso em que tinha parado
          position = { ...position, step: position.step - (position.step % music.bar) };
          beat = now + wait;
        }
        const late = Math.ceil((now - beat) / length); // a aba travou por um instante: pula o que já passou, sem perder o compasso
        if (late > 0) advance(late, length);
        while (beat < now + AHEAD) {
          playStep(beat + (position.step % 2 ? swing * length : 0), length, heat);
          advance(1, length);
        }
      },
    };
  };

  // --- O palco: tudo o que soa num lugar. Trocar de lugar é fechar um palco e abrir outro --------------------------

  const createStage = (rig, voices, place, bookmark) => {
    const { context, gainTo, filterTo } = rig, { aim } = voices, { threat = LOOP_SOUNDS.fire } = place;
    const owner = {}, opened = context.currentTime;
    // "outside" é o que vem de fora: dentro de uma gruta ele abafa, e o som dela ("inside") aparece
    const bus = gainTo(rig.water, 0), outside = filterTo(bus, 'lowpass', OPEN);
    const stand = gainTo(outside, 0), wild = gainTo(outside), inside = gainTo(bus);
    [stand, wild, inside].forEach((node) => node.connect(rig.echo));
    aim(bus.gain, 1, 0.2);

    const band = place.music ? createBand(voices, place, owner, stand, bookmark) : null, hums = new Map();
    const layersOf = (list, output, isCave) => list.map((spec) => (
      { spec, along: spec.along, output, isCave, goal: random(spec.calm, 1), turn: 0, loop: null }
    ));
    const callsOf = (list, output, isCave) => list.map((call) => (
      { ...call, output, isCave, next: opened + random(0.1, 1) * call.every[1] }
    ));
    const layers = [...layersOf(place.layers, outside, false), ...layersOf(CAVE_SOUNDS.layers, bus, true)];
    const calls = [...callsOf(place.calls, wild, false), ...callsOf(CAVE_SOUNDS.calls, inside, true)];
    let heat = 0, updated = opened, snap = opened;

    // Quanto se ouve de uma camada ou de um bicho. O que é da gruta cresce debaixo da terra, e o de fora cai até "kept"
    const shareOf = ({ isCave, along }, { gloom = 0, along: walked }, kept) => {
      if (isCave) return place.cave ? 1 : gloom;
      return lerp(1, kept, gloom) * shareAlong(along, walked);
    };

    // Até que frequência passa o que vem de fora: a toca abafa, e a terra em cima do tatu também. Na fase que é toda gruta, nada muda
    const outsideTone = ({ mood, gloom = 0 }) => {
      if (mood === 'den') return 620;
      return place.cave ? OPEN : OPEN * (900 / OPEN) ** gloom;
    };

    // Vento, água: a força passeia entre "calm" e 1
    const swayLayer = (layer, share, now) => {
      const { spec } = layer;
      if (now >= layer.turn) { layer.goal = random(spec.calm, 1); layer.turn = now + random(...spec.sway); }
      if (share < 0.02) { layer.loop?.stop(0.4); layer.loop = null; return; }
      layer.loop ??= voices.createLoop(spec, layer.output, owner);
      layer.loop.set(layer.goal * share, { tau: spec.sway[0] * 0.5 });
    };

    const callOut = (call, share, hour, now) => {
      if (now + AHEAD < call.next) return;
      const time = Math.max(now, call.next), gain = call.gain * share * random(0.55, 1) * CONFIG.audio.calls;
      if (share > 0.1 && isHour(call.when, hour)) {
        const how = { owner, weight: 1, gain, pan: random(-0.7, 0.7), pitch: random(0.95, 1.05) };
        voices.playNotes(WILD_CALLS[call.name], call.output, time, how);
      }
      call.next = time + random(...call.every);
    };

    // Fontes contínuas perto do tatu, uma de cada nome: nascem quando preciso e somem depois de um tempo caladas
    const hum = ({ name, level, ...shape }, now) => {
      const spec = name === 'threat' ? threat : LOOP_SOUNDS[name], isHeard = level >= 0.015, known = hums.get(name);
      if (!spec || (!known && !isHeard)) return;
      const entry = known ?? { loop: voices.createLoop(spec, bus, owner), heardAt: now };
      hums.set(name, entry);
      entry.loop.set(isHeard ? level : 0, { ...shape, tau: 0.07 });
      if (isHeard) entry.heardAt = now;
      else if (now - entry.heardAt > 0.8) { entry.loop.stop(0.05); hums.delete(name); }
    };

    // Estalos soltos do que vem atrás, cada vez mais juntos
    const crackleOn = (danger, now, share) => {
      const pace = danger * (threat.snaps ?? 15);
      if (pace <= 0.2 || now + AHEAD <= snap) return;
      snap = Math.max(now, snap) + random(0.1, 1.9) / pace;
      const how = { owner, weight: 1, gain: random(0.4, 1) * share, pan: random(-0.8, 0.3), pitch: random(0.7, 1.1) };
      if (share) voices.playNotes(SOUNDS.crackle, bus, snap, how);
    };

    return {
      place,
      bookmark: () => band?.bookmark(),
      update(scene, now, isDucked, mix) {
        const { danger, hour } = scene, { ambience, music, fire } = CONFIG.audio, isPlaying = scene.mood === 'play';
        const elapsed = Math.min(0.5, now - updated), presence = (isPlaying ? 1 : 0.6) * ambience * mix.effects;
        updated = now;
        heat = approach(heat, danger, elapsed * (danger > heat ? 1.1 : 0.5));
        aim(outside.frequency, outsideTone(scene), 0.25);
        layers.forEach((layer) => swayLayer(layer, shareOf(layer, scene, 0.5) * presence, now));
        calls.forEach((call) => callOut(call, shareOf(call, scene, 0.4) * presence, hour, now));

        const near = [...scene.near, { name: 'threat', level: danger ** 1.6 * fire, pan: -0.35 }];
        const names = new Set(near.map(({ name }) => name));
        [...hums.keys()].filter((name) => !names.has(name)).forEach((name) => hum({ name, level: 0 }, now));
        near.forEach((source) => hum({ ...source, level: source.level * mix.effects }, now));
        crackleOn(danger, now, mix.effects);

        if (!band) return;
        aim(stand.gain, isPlaying ? band.gain * music * mix.music * (isDucked ? 0.3 : 1) : 0, isDucked ? 0.05 : 0.25);
        if (isPlaying) band.play(now, heat); else band.rest();
      },
      close(fade) {
        aim(bus.gain, 0, fade / 4);
        voices.hush((voice) => voice.owner === owner, fade);
        voices.whenQuiet(owner, () => [bus, outside, stand, wild, inside].forEach((node) => node.disconnect()));
      },
    };
  };

  // --- O que o resto do jogo usa -----------------------------------------------------------------------------------

  return (startMuted) => {
    let muted = startMuted, rig = null, voices = null, stage = null, scene = NOWHERE;
    let mix = { music: 1, effects: 1 };
    let waking = 0;              // até quando vale esperar o navegador acordar o áudio: o que tocar até lá sai logo em seguida
    let turn = 0, busyUntil = 0; // quando ele volta a escutar o jogo, e até quando vai a musiquinha da vez
    const bookmarks = new Map(), asked = new Map(), complaints = new Set();
    const isAwake = () => Boolean(rig) && !muted && (rig.context.state === 'running' || Date.now() < waking);

    const complain = (message, ...details) => {
      if (!complaints.has(message)) console.warn(message, ...details);
      complaints.add(message);
    };
    const safely = (action) => (given) => {
      try { action(given); } catch (error) { complain(`Som com defeito: ${error.message}`, error); }
    };

    const closeStage = (fade) => {
      if (!stage) return;
      bookmarks.set(stage.place, stage.bookmark());
      stage.close(fade);
      stage = null;
    };
    const hushAll = (fade) => { closeStage(fade); voices?.hush(() => true, fade); busyUntil = 0; };

    const wake = () => {
      if (rig.context.state === 'running') return;
      waking = Date.now() + 700;
      Promise.resolve(rig.context.resume()).catch((error) => console.warn('Áudio suspenso:', error));
    };

    // Aba escondida não pede quadros, e o que é contínuo ficaria soando: aqui o áudio se cala sozinho
    const onVisibility = () => {
      if (!document.hidden) { if (!muted) wake(); return; }
      hushAll(0.05);
      waking = 0;
      Promise.resolve(rig.context.suspend()).catch(() => {}); // a página foi embora antes de o áudio dormir: não faz falta
    };

    const unlock = () => {
      const Context = window.AudioContext ?? window.webkitAudioContext;
      if (!Context || muted) return;
      try {
        if (!rig) {
          rig = createRig(Context);
          voices = createVoices(rig);
          rig.effects.gain.value = mix.effects;
          if (typeof document !== 'undefined') document.addEventListener?.('visibilitychange', onVisibility);
        }
        wake();
      } catch (error) {
        console.warn('Áudio indisponível, o jogo segue mudo:', error);
      }
    };

    // As notas de um efeito, na forma pedida, na do piso ou na de onde o tatu está agarrado
    const notesOf = (name, form) => {
      const found = SOUNDS[name];
      if (Array.isArray(found)) return found;
      if (!found) { complain(`Não existe o som "${name}"`); return null; }
      return found[form] ?? found[formOfSkin(form)] ?? found[scene[SOUND_MANNERS[name]?.form]] ?? Object.values(found)[0];
    };

    // Quanto subir ou descer, em semitons: do ré em que tudo foi escrito para o tom do lugar, na oitava mais próxima
    const keyShift = () => wrap(keyNumber(scene.place?.key ?? 'D') - keyNumber('D') + 8, 12) - 8;

    const play = (request) => {
      if (!isAwake()) return;
      const { name, at, form, degree = 0, pitch = 1, stretch = 1, gain = 1 } = typeof request === 'string' ? { name: request } : request;
      const notes = notesOf(name, form), manners = SOUND_MANNERS[name] ?? {};
      const { every = 1, vary = 0, gap = at ? 0 : 0.03, tuned, climbs, ducks, waits, weight = 2 } = manners;
      if (!notes) return;
      const now = rig.context.currentTime, last = asked.get(name) ?? { at: -1, count: -1, run: -1 };
      if (now - last.at < gap) return; // dois pedidos iguais no mesmo instante são um só
      const count = last.count + 1, run = climbs && now - last.at < 0.45 ? last.run + 1 : 0;
      asked.set(name, { at: now, count, run });
      if (count % every) return;
      const { loud, pan } = at ? heardFrom(scene.hero, at) : { loud: 1, pan: 0 };
      if (!(loud * gain >= 0.02)) return;
      const step = (climbs ? CLIMB[run % CLIMB.length] : 0) + (degree ? stepsAbove(scene.place, degree) : 0);
      const semitones = step + (tuned ? keyShift() : 0);
      const start = waits ? Math.max(now, Math.min(busyUntil, now + 3)) : now;
      if (ducks) busyUntil = start + Math.max(...notes.map((item) => item.at + item.length)) * stretch;
      voices.playNotes(notes, rig.effects, start, {
        owner: rig.effects, weight, stretch, pan,
        gain: gain * loud * random(1 - vary, 1), pitch: pitch * 2 ** (semitones / 12) * random(1 - vary, 1 + vary),
      });
    };

    const follow = (listen) => {
      if (!isAwake() || rig.context.currentTime < turn) return;
      const now = rig.context.currentTime, wasPlaying = scene.mood === 'play';
      turn = now + PACE;
      scene = listen();
      const { place, mood, news, gloom = 0, isUnder } = scene, isStill = mood === 'still' || !place;
      if (isStill && wasPlaying) voices.hush((voice) => voice.owner === rig.effects && voice.end - now > 0.3, 0.1);
      news.forEach(play);
      if (stage && (isStill || stage.place !== place)) closeStage(isStill ? 0.12 : 0.6);
      if (isStill) return;
      stage ??= createStage(rig, voices, place, bookmarks.get(place));
      stage.update(scene, now, now < busyUntil, mix);
      voices.aim(rig.water.frequency, isUnder ? SUNK : OPEN, 0.06);
      voices.aim(rig.echo.gain, Math.max(place.echo ?? 0, gloom * CAVE_SOUNDS.echo), 0.3);
    };

    const setMuted = (value) => {
      muted = value;
      if (!value) unlock();
      if (!rig) return;
      if (value) hushAll(0.04);
      rig.master.gain.setTargetAtTime(value ? 0 : CONFIG.audio.volume, rig.context.currentTime, 0.01);
    };

    const setMix = (wanted) => {
      mix = { ...mix, ...wanted };
      if (rig) voices.aim(rig.effects.gain, mix.effects, 0.02);
    };

    return { isMuted: () => muted, unlock, play: safely(play), follow: safely(follow), setMuted, setMix };
  };
})();

/* --- O ouvido -----------------------------------------------------------------------------------------------------
   hearGame transforma o jogo na cena que "follow" espera. Compara com a escuta anterior para achar o que acabou de começar:
     place ............ um dos SOUNDSCAPES: o da fase, ou o que uma coisa do mapa pedir em "tune"
     mood ............. 'play' na fuga, 'end' depois dela, 'menu', 'den' dentro da toca, 'still' na pausa
     danger, hour, along, gloom, isUnder ... perigo, hora do dia, parte da fase já andada, debaixo da terra, debaixo d'água
     floor, grip, mire  do que é o piso, no que ele se agarra e o que o atola. No ar, vale o que ele está para encontrar: o
                        som do encontro sai antes de a próxima escuta vê-lo lá
     near ............. fontes contínuas em volta do tatu: [{ name: um dos LOOP_SOUNDS, level: 0 a 1, pan }]
     news ............. pedidos de "play" para o que começou e não vira acontecimento: árvore rangendo, cristal acendendo,
                        meteoro no céu, passarinho levantando voo
   As engenhocas são reconhecidas pelo que trazem ("lit", "blowing", "state"...), e não pelo nome: as que são de um mapa só
   também soam. A que devolver "hum" no seu "create" tem um som contínuo próprio: { name: um dos LOOP_SOUNDS, level }
   =============================================================================================================== */

const hearGame = (() => {
  // O que mais há numa fase não faz barulho sozinho, e nem entra na procura
  const SILENT = new Set(['obstacle', 'secret', 'animal', 'pequi', 'bunch', 'worm', 'egg', 'bigEgg', 'sign', 'sensor']);
  const isNoisy = ({ kind, treat = kind, hum }) => Boolean(hum) || !SILENT.has(treat);

  const isBoulder = ({ awake, size, spin }) => awake && size !== undefined && spin !== undefined;
  const isCrystal = ({ lit, skin }) => lit !== undefined && formOfSkin(skin) === 'cristal';
  // Jato e rajada sopram de tempos em tempos. "leftOf" é quanto falta para a próxima vez, e "isComing", se já é hora de avisar
  const leftOf = ({ age, phase, every }) => every - wrap(age + phase, every);
  const isComing = (item, notice) => item.blowing === false && item.blows < item.every && leftOf(item) < notice;
  // O que soa quando mais um item passa a valer para "isOn". "age" diz qual é o recém-chegado: o de menor idade
  const byClock = ({ clock = 0 }) => clock;
  const isBeast = ({ skin }) => skin !== undefined && formOfSkin(skin) === 'bicho';
  const isWooden = (item) => !isBeast(item) && (item.foot !== undefined || formOfSkin(item.skin) === 'madeira'); // árvore, tora, porteira
  const CUES = [
    { name: 'crystal', isOn: (item) => item.lit > 0 && isCrystal(item), age: ({ lit }) => lit },
    { name: 'glow', isOn: (item) => item.lit > 0 && !isCrystal(item), age: ({ lit }) => lit },
    { name: 'creak', isOn: (item) => item.state === 'warn' && isWooden(item), age: byClock },
    { name: 'growl', isOn: (item) => item.state === 'warn' && isBeast(item), age: byClock },
    { name: 'rattle', isOn: (item) => item.state === 'warn' && !isWooden(item) && !isBeast(item), age: byClock },
    { name: 'whistling', isOn: ({ state, skin }) => state === 'fall' && formOfSkin(skin) === 'lava', age: byClock },
    { name: 'whistling', isOn: ({ moment, warn }) => moment > warn - 0.55 && moment < warn, age: ({ moment }) => moment }, // bomba que cai em ritmo
    { name: 'growl', isOn: ({ noise }) => noise > 0.4, age: ({ noise }) => noise }, // o barulho do tatu está acordando quem dorme
    { name: 'rattle', isOn: ({ fuse, shot }) => fuse > 0 && !shot, age: ({ fuse }) => fuse }, // a rolha do vulcão vai saltar
    { name: 'whistle', isOn: (item) => item.push !== undefined && isComing(item, 1), age: (item) => -leftOf(item) },
    { name: 'gurgle', isOn: (item) => item.push === undefined && isComing(item, 0.75), age: (item) => -leftOf(item) },
    { name: 'rattle', isOn: isBoulder, age: ({ vx }) => Math.abs(vx) },
    { name: 'crumble', isOn: ({ gone, shaking }) => gone > 0 && shaking !== undefined, age: ({ gone }) => gone },
    { name: 'ignite', isOn: ({ heat, blows, every }) => heat > 0.6 && blows < every, age: ({ heat }) => heat },
    {
      name: 'comet', isOn: ({ start, end, clock }) => start && end && clock > 0, age: byClock,
      more: ({ time }) => ({ stretch: time / 1.72, at: undefined }), // ele cruza o céu inteiro: soa cheio, e acaba na queda
    },
    { name: 'carcara', isOn: ({ kind, awake }) => kind === 'carcara' && awake, age: ({ age }) => age },
    { name: 'flutter', isOn: ({ fleeing, taken }) => fleeing && !taken, age: ({ age }) => age },
    { name: 'flutter', isOn: ({ kind, awake }) => kind === 'vulcaoMae' && awake, age: ({ along }) => along },
  ];
  const JETS = { agua: 'jet', vapor: 'steam', lava: 'lava', areia: 'sand' };
  // As engenhocas próprias de cada fase que fazem barulho: [som contínuo, força, quando; sem dizer, o tempo todo]
  const KIND_HUMS = {
    mataSerragem: ['sand', 0.55], canionQueda: ['falls', 1], canionSumidouro: ['stream', 1], canionEscorrega: ['stream', 0.9], canionBolhas: ['jet', 0.7],
    'dunas-fio': ['sand', 0.8], meteoroLume: ['flames', 0.6], meteoroFumaca: ['steam', 0.35],
    queimadaEnxurrada: ['falls', 1, ({ clock }) => clock > 0], queimadaTorre: ['falls', 0.6, ({ state }) => state === 'vazia'],
    pinturaMao: ['scrape', 1, ({ used, time }) => used >= 0 && used < time + 0.5], pinturaVeado: ['gallop', 0.8, ({ state }) => state === 'run'],
    vulcaoCortina: ['lava', 0.8, ({ flow }) => flow > 0.3], vulcaoBarca: ['lava', 0.25], vulcaoLaje: ['steam', 0.5, ({ lift, shot }) => lift > 2 && !shot],
    vulcaoSopro: ['steam', 1, ({ state }) => state === 'warn' || state === 'blow'], vulcaoErupcao: ['rumble', 0.8, ({ clock }) => clock >= 0 && clock < 11],
  };
  const HUMS = [
    { isOn: ({ hum }) => Boolean(hum), name: ({ hum }) => hum.name, level: ({ hum }) => hum.level ?? 1 },
    {
      isOn: (item) => KIND_HUMS[item.kind]?.[2]?.(item) ?? item.kind in KIND_HUMS,
      name: ({ kind }) => KIND_HUMS[kind][0], level: ({ kind }) => KIND_HUMS[kind][1],
    },
    { isOn: ({ blowing, push }) => blowing && push !== undefined, name: () => 'gale' },
    { isOn: ({ blowing, push }) => blowing && push === undefined, name: ({ skin }) => JETS[formOfSkin(skin)] ?? 'jet' },
    { isOn: ({ heat }) => heat > 0.3, name: () => 'flames', level: ({ heat }) => heat * 0.8 },
    { isOn: ({ kind, skin }) => kind === 'curtain' || /cascata|cachoeira/i.test(skin), name: () => 'falls' },
    { isOn: isBoulder, name: () => 'rumble', level: ({ vx }) => clamp(Math.abs(vx) / 200, 0, 1) },
  ];
  const BRIGHT = { terra: 1, pedra: 1.7, areia: 1.35, madeira: 0.8, agua: 1.5 }; // o ronco da bola em cada piso
  const MOST = 3; // fontes contínuas ao mesmo tempo, fora as do próprio tatu

  const moodOf = ({ state, paused, tuning, screen }) => {
    if (tuning) return 'menu'; // com a placa das opções aberta, a música toca até na pausa: é ela que está sendo ajustada
    if (state === STATE.PLAYING) return paused ? 'still' : 'play';
    if (state === STATE.MENU) return ['skills', 'wardrobe', 'album', 'trophies'].includes(screen) ? 'den' : 'menu';
    return 'end';
  };

  // Na fuga, o perigo de sempre. Alcançado, o fogo passa roncando e vai embora; no abrigo, ele fica lá fora
  const dangerOf = ({ state, stateTime, world }) => {
    if (state === STATE.PLAYING) return dangerAt(leadOf(world));
    if (state === STATE.GAME_OVER) return dangerAt(Math.abs(leadOf(world))) * 0.7;
    return state === STATE.ESCAPED ? dangerAt(leadOf(world)) * clamp(1 - stateTime / 5, 0.12, 0.6) : 0;
  };

  // Quanto ele está debaixo da terra: é a luz do céu que não chega até ali, mesmo que a gruta seja clara
  const gloomOf = ({ map, hero }) => 1 - clamp((daylightAt(daylightOf(map), hero.x, -hero.y - 16) - 3) / (DAYLIGHT * 0.6), 0, 1);

  // Do que é o piso em que ele está, ou em que vai pousar: água rasa, o material do terreno, ou aquilo de que é feita a
  // plataforma ou a engenhoca que o segura
  const floorOf = ({ ground, map, hero, items }) => {
    const { x } = hero, y = floorAt(ground, x, hero.y + 4), isShallow = ({ level }) => level > y + 2 && level < y + 60;
    if (ground.pools.some((pool) => pool.kind === 'water' && covers(pool, x) && isShallow(pool))) return 'agua';
    const kind = wallAt({ ...ground, solids: [] }, x, y - 3, y - 1)?.kind;
    if (kind !== undefined) return MATERIALS[kind].name;
    const topOf = (shelf) => lerp(shelf.y, shelf.to, (x - shelf.x) / shelf.width);
    const held = map.ledges.find((shelf) => covers(shelf, x) && Math.abs(topOf(shelf) - y) < 4)
      ?? items.find((item) => covers(item, x) && Math.abs(item.height - y) < 4 && solidOf(item));
    const form = formOfSkin(held?.skin ?? 'galho');
    return form === 'madeira' || form === 'areia' ? form : 'pedra';
  };

  // No que ele está agarrado, ou no que vai se agarrar: o cipó que o caminho dele alcança até a próxima escuta, ou a parede
  const gripOf = ({ ground: { vines }, hero: { x, y, vx, vy, vine, climbing } }) => {
    const isReaching = !climbing && [0, 0.02, 0.04].some((time) => vineAt(vines, { x: x + vx * time, y: y + vy * time }));
    return vine || isReaching ? 'cipo' : 'parede';
  };

  const MIRES = { mud: 'lama', sand: 'areia' };
  const mireOf = ({ ground, hero }) => (
    MIRES[ground.pools.find((pool) => MIRES[pool.kind] && covers(pool, hero.x) && hero.y < pool.level + 40)?.kind]
  );

  // O que o próprio tatu faz de contínuo: a bola rolando, o ar na queda, a água nos ouvidos, os grãos em que ele afunda
  const ownHums = ({ hero }, { floor, isUnder, mire }) => [
    { name: 'roll', level: hero.rolling && hero.grounded ? clamp((Math.abs(hero.vx) - 30) / 480, 0, 1) ** 0.8 : 0, bright: BRIGHT[floor] },
    { name: 'rush', level: hero.grounded || hero.wet ? 0 : clamp((-hero.vy - 400) / 320, 0, 1) * 0.7 },
    { name: 'depths', level: isUnder ? 1 : 0 },
    { name: 'sand', level: hero.wet && mire === 'areia' ? clamp(Math.abs(hero.vy) / 40, 0.3, 1) : 0 },
  ];

  const nearestPoint = ({ x, width, height, tall = 0 }, hero) => (
    { x: clamp(hero.x, x, x + width), y: clamp(hero.y + 14, height, height + tall) }
  );
  const poolHums = ({ ground, hero }) => ground.pools.filter(({ kind, flow }) => kind === 'lava' || flow).map((pool) => {
    const { loud, pan } = heardFrom(hero, nearestPoint({ ...pool, height: pool.level }, hero));
    return { name: pool.kind === 'lava' ? 'lava' : 'stream', level: loud, pan };
  });
  const itemHums = (items, hero) => items.flatMap((item) => HUMS.filter(({ isOn }) => isOn(item)).map(({ name, level = () => 1 }) => {
    const { loud, pan } = heardFrom(hero, nearestPoint(item, hero));
    return { name: name(item), level: loud * level(item), pan };
  }));

  // De cada nome fica só a fonte mais forte. Das que não são do tatu, só as MOST mais fortes
  const strongest = (hums) => (
    [...hums.reduce((all, hum) => (hum.level > (all.get(hum.name)?.level ?? 0) ? all.set(hum.name, hum) : all), new Map()).values()]
  );
  const mixHums = (own, around) => strongest([...own, ...strongest(around).sort((a, b) => b.level - a.level).slice(0, MOST)]);

  let before = { level: null, time: 0, counts: [], pools: 0, isUnder: false, bubble: 0 };

  const newsOf = (found, items) => found.flatMap((list, i) => {
    const { name, age, more = () => ({}) } = CUES[i], extra = list.length - before.counts[i];
    if (extra <= 0) return [];
    const lamps = name === 'crystal' ? items.filter(isCrystal).sort((a, b) => a.x - b.x) : [];
    return list.slice().sort((a, b) => age(a) - age(b)).slice(0, Math.min(extra, 4)).map((item) => (
      { name, at: { x: centerX(item), y: item.height }, form: item.skin, degree: Math.max(0, lamps.indexOf(item)) % 8, ...more(item) }
    ));
  });

  return (game) => {
    const { world, sky } = game, { level, hero, signals, ground, time } = world, mood = moodOf(game), isPlaying = mood === 'play';
    const { tune } = world.items.find((item) => item.tune) ?? {}; // uma festa, por exemplo, pede a música dela
    const place = SOUNDSCAPES[tune] ?? SOUNDSCAPES[level.id] ?? SOUNDSCAPES[level.biome.id] ?? SOUNDSCAPES.cerrado;
    const items = world.items.filter(isNoisy), found = CUES.map(({ isOn }) => items.filter(isOn));
    const floor = floorOf(world), mire = mireOf(world), isUnder = Boolean(hero.wet && hero.diving);
    const end = level.exit?.x ?? level.ground.at(-1)[0];
    const rising = ground.pools.filter(({ rises }) => rises && signals[rises.waits] !== undefined);
    const isNext = before.level === level && time >= before.time, isSame = isNext && time - before.time < 1, news = [];
    if (isPlaying && !isNext && time < 0.5) news.push(place.opening ?? 'start');
    if (isPlaying && isSame) {
      news.push(...newsOf(found, items));
      const flood = rising.length > before.pools ? rising.at(-1).kind : null;
      if (flood) news.push(flood === 'lava' ? 'lavarise' : { name: 'gush', form: 'agua', stretch: 2.4 });
      if (isUnder && !before.isUnder) news.push('dive');
      const isBubbling = isUnder || (hero.wet && mire === 'lama');
      if (isBubbling && time > before.bubble) news.push({ name: 'bubble', gain: random(0.4, 0.9), pitch: isUnder ? 1 : 0.55 });
    }
    before = {
      level, time, counts: found.map((list) => list.length), pools: rising.length, isUnder,
      bubble: isSame && time <= before.bubble ? before.bubble : time + random(0.35, 1.5),
    };
    return {
      place, mood, floor, mire, isUnder, news, danger: dangerOf(game), hour: wrap(sky.phase, 4), gloom: gloomOf(world),
      grip: gripOf(world), hero: { x: hero.x, y: hero.y, side: isFlipped(game) ? -1 : 1 },
      along: clamp((world.furthest - level.start.x) / (end - level.start.x), 0, 1),
      near: isPlaying ? mixHums(ownHums(world, { floor, isUnder, mire }), [...itemHums(items, hero), ...poolHums(world)]) : [],
    };
  };
})();
