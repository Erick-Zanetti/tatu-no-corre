// O som do jogo, conferido sem tocar nada: o áudio de mentira guarda o que seria ouvido (veja tools/audio-falso.mjs)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { open, seeded } from '../tools/cam.mjs';
import { fakeAudio } from '../tools/audio-falso.mjs';
import { openBench } from '../tools/som-bancada.mjs';
import { cut, measure } from '../tools/som-medidas.mjs';

const { kit } = openBench({ awake: false }),
  LIMIT = kit.CONFIG.audio.voices,
  PLACES = Object.entries(kit.SOUNDSCAPES);
const lastsBeyond = (audio, time) => audio.sources.filter(({ end }) => end > time).length; // vozes que ainda soariam depois dessa hora
const busy = ({ kit: { SOUNDSCAPES } }) => ({
  place: SOUNDSCAPES.cerrado,
  danger: 1,
  near: [
    { name: 'roll', level: 1 },
    { name: 'gale', level: 0.8, pan: 0.5 },
  ],
});
const loudest = (sound, from, to) => measure(cut(sound, from, to)).peak;

// --- quando ele pode soar ------------------------------------------------------------------------------

test('nada é criado antes do primeiro gesto, e um gesto a mais não cria outro áudio', () => {
  const { sound, contexts, run } = openBench({ awake: false });
  sound.play('jump');
  run(1, { danger: 1 });
  assert.equal(contexts.length, 0);
  sound.unlock();
  sound.unlock();
  assert.equal(contexts.length, 1);
});

test('mudo não cria nem toca nada; ao devolver o som, ele volta', () => {
  const bench = openBench({ muted: true }),
    { sound, contexts, run } = bench;
  sound.play('jump');
  run(1, busy(bench));
  assert.equal(contexts.length, 0);
  assert.equal(sound.isMuted(), true);
  sound.setMuted(false);
  run(1, busy(bench));
  assert.equal(contexts.length, 1);
  assert.ok(contexts[0].playing() > 2);
});

test('emudecer cala tudo na hora, inclusive o que já estava marcado para tocar', () => {
  const bench = openBench(),
    { sound, audio, run } = bench;
  run(3, busy(bench));
  sound.play('secret');
  assert.ok(lastsBeyond(audio(), audio().currentTime + 1) > 3);
  sound.setMuted(true);
  assert.equal(lastsBeyond(audio(), audio().currentTime + 0.05), 0);
  run(1, busy(bench));
  assert.equal(audio().pending(), 0);
  const wave = audio().render(4);
  assert.ok(loudest(wave, 2, 3) > 0.02);
  assert.ok(loudest(wave, 3.12, 4) < 1e-4, `ainda se ouve ${loudest(wave, 3.12, 4)}`);
});

test('a pausa cala o ambiente e a música, que depois segue de onde parou', () => {
  const bench = openBench(),
    { audio, run } = bench;
  run(4, busy(bench));
  run(1, { ...busy(bench), mood: 'still' });
  assert.equal(audio().pending(), 0);
  run(1, busy(bench));
  assert.ok(audio().playing() > 3);
});

test('depois da pausa, a partitura segue do compasso em que tinha parado', () => {
  // o mesmo trecho, com e sem pausa no meio: as notas que vêm depois são as mesmas
  const pitches = (pause) => {
    const bench = openBench(),
      scene = { place: { ...bench.kit.SOUNDSCAPES.vereda, layers: [], calls: [] } },
      heard = [];
    const isNew = (source) => source.frequency && !heard.includes(source);
    const watch = () => heard.push(...bench.audio().sources.filter(isNew));
    bench.run(5, scene, watch);
    if (pause) bench.run(1, { ...scene, mood: 'still' });
    bench.run(5, scene, watch);
    return heard.map((source) => Math.round(source.frequency.at(source.begin)));
  };
  const straight = pitches(false),
    paused = pitches(true),
    tail = paused.slice(-12).join();
  assert.ok(straight.length > 30);
  assert.ok(straight.join().includes(tail), `depois da pausa tocou ${tail}`);
});

test('aba escondida cala tudo sem esperar um quadro, e volta quando ela aparece', () => {
  const listeners = [],
    addEventListener = (type, listener) => {
      if (type === 'visibilitychange') listeners.push(listener);
    };
  const document = { hidden: false, addEventListener };
  const bench = openBench({ document }),
    { audio, run, sound } = bench;
  run(2, busy(bench));
  document.hidden = true;
  listeners.forEach((listener) => listener());
  assert.equal(audio().state, 'suspended');
  assert.equal(lastsBeyond(audio(), audio().currentTime + 0.06), 0);
  sound.play('jump');
  run(1, busy(bench));
  assert.equal(lastsBeyond(audio(), audio().currentTime + 0.06), 0);
  document.hidden = false;
  listeners.forEach((listener) => listener());
  run(1, busy(bench));
  assert.ok(audio().playing() > 3);
});

test('página que vai embora com o áudio adormecendo não deixa erro solto', async () => {
  const listeners = [],
    addEventListener = (type, listener) => {
      if (type === 'visibilitychange') listeners.push(listener);
    };
  const document = { hidden: false, addEventListener },
    bench = openBench({ document }),
    loose = [],
    note = (error) => loose.push(error);
  bench.audio().suspend = () => Promise.reject(new Error('a página foi embora'));
  process.on('unhandledRejection', note);
  document.hidden = true;
  listeners.forEach((listener) => listener());
  await new Promise((done) => {
    setTimeout(done, 20);
  });
  process.off('unhandledRejection', note);
  assert.deepEqual(loose, []);
});

test('na mesa, a música e os efeitos se ajustam em separado', () => {
  // Pico do que se ouve em 3 s de fuga: só o lugar e a música e, no último pedaço, com um pulo por cima
  const heard = (mix) => {
    const bench = openBench();
    bench.sound.setMix(mix);
    bench.run(2.4, { place: bench.kit.SOUNDSCAPES.cerrado });
    bench.sound.play('jump');
    bench.run(0.6, { place: bench.kit.SOUNDSCAPES.cerrado });
    const wave = bench.audio().render(3);
    return { place: loudest(wave, 1, 2.35), jump: loudest(wave, 2.4, 2.7) };
  };
  const [usual, tuneless, musicOnly, silent] = [{}, { music: 0 }, { effects: 0 }, { music: 0, effects: 0 }].map(heard);
  assert.ok(silent.place < 1e-4 && silent.jump < 1e-4, JSON.stringify(silent));
  assert.ok(
    musicOnly.place > usual.place * 0.4 && musicOnly.jump < usual.jump * 0.6,
    JSON.stringify({ usual, musicOnly }),
  );
  assert.ok(tuneless.place < usual.place && tuneless.jump > usual.jump * 0.7, JSON.stringify({ usual, tuneless }));
});

test('filtros e eco têm número fixo de canais: som que entra de um lado só não estala', () => {
  const bench = openBench();
  bench.run(4, busy(bench));
  ['pequi', 'jump', 'land', 'secret'].forEach((name) => bench.sound.play(name));
  const nodes = bench.audio().nodes.filter(({ constructor: { name } }) => /^(BiquadFilter|Delay)Node$/.test(name));
  assert.ok(nodes.length > 3, `${nodes.length} filtros`);
  nodes.forEach((node) => assert.equal(node.channelCountMode, 'explicit'));
});

test('o navegador que demora a acordar o áudio não junta os sons pedidos nesse meio-tempo', () => {
  const { sound, audio, run } = openBench({ instant: false, awake: false });
  sound.unlock();
  sound.play('click');
  assert.equal(audio().pending(), 1, 'o som do próprio gesto sai assim que ele acordar');
  run(0.1, { mood: 'still' });
  assert.equal(audio().pending(), 1);
});

test('sem Web Audio, o jogo segue mudo e sem erro', () => {
  const bench = openBench({ hasAudio: false }),
    { sound, run, warnings } = bench;
  sound.unlock();
  sound.play('jump');
  run(1, busy(bench));
  sound.setMuted(true);
  sound.setMuted(false);
  assert.deepEqual(warnings, []);
});

// --- lugares e vozes -------------------------------------------------------------------------------------

test('trocar de lugar troca o ambiente e a música sem sobrar voz do anterior', () => {
  const { audio, run } = openBench(),
    rig = openBench().audio().linked();
  PLACES.forEach(([, place], i) => {
    run(2, { place, danger: i % 2, hour: i % 4 });
    const change = audio().currentTime,
      next = PLACES[(i + 1) % PLACES.length][1];
    run(0.75, { place: next, danger: 0 });
    const left = audio().sources.filter(({ begin, end }) => begin < change && end > audio().currentTime);
    assert.equal(left.length, 0, `sobrou voz de ${PLACES[i][0]}`);
  });
  run(1, { mood: 'still' });
  assert.equal(audio().pending(), 0);
  assert.equal(audio().linked(), rig, 'só os fios do motor continuam ligados');
});

test('em cinco minutos de jogo as vozes não vazam nem passam do limite', () => {
  const { sound, audio, run, warnings } = openBench({ frame: 1 / 30 }),
    dice = seeded(11),
    idle = openBench().audio().linked();
  const names = Object.keys(kit.SOUNDS),
    loops = Object.keys(kit.LOOP_SOUNDS),
    linked = [];
  const humAt = (time) => (i) => ({
    name: loops[Math.floor(time / 5 + i * 3) % loops.length],
    level: Math.max(0, Math.sin(time + i)),
    pan: Math.sin(time * 2),
  });
  let most = 0;
  run(
    300,
    (time) => ({
      place: PLACES[Math.floor(time / 23) % PLACES.length][1],
      danger: (1 + Math.sin(time / 3)) / 2,
      hour: (time / 40) % 4,
      along: (time / 90) % 1,
      gloom: Math.max(0, Math.sin(time / 7)),
      isUnder: time % 31 > 27,
      mood: time % 53 > 51 ? 'still' : time % 97 > 90 ? 'end' : 'play',
      near: [0, 1, 2, 3].map(humAt(time)),
    }),
    (time) => {
      const name = names[Math.floor(dice() * names.length)],
        at = dice() < 0.4 ? { x: dice() * 900 - 450, y: 0 } : undefined;
      if (dice() < 0.24) sound.play({ name, at });
      most = Math.max(most, audio().playing(audio().currentTime + 0.021)); // passados os 20 ms em que se apaga quem cedeu a vez
      if (time % 10 < 1 / 30) linked.push(audio().linked());
    },
  );
  assert.ok(most > LIMIT - 5, `só chegou a ${most} vozes: o teste não aperta`);
  assert.ok(most <= LIMIT, `chegou a ${most} vozes`);
  const half = linked.length / 2,
    [early, late] = [linked.slice(0, half), linked.slice(half)].map((list) => Math.max(...list));
  assert.ok(late < early * 1.3, `os nós ligados crescem com o tempo: ${linked}`);
  run(5, { mood: 'still' });
  assert.equal(audio().pending(), 0);
  assert.equal(audio().linked(), idle);
  assert.deepEqual(warnings, []);
});

test('quando falta voz, quem cede é a música, e nunca o efeito', () => {
  const bench = openBench(),
    { sound, audio, run } = bench;
  run(6, {
    place: bench.kit.SOUNDSCAPES.vereda,
    danger: 1,
    near: ['roll', 'gale', 'rumble'].map((name) => ({ name, level: 1 })),
  });
  const before = new Set(audio().sources),
    notes = bench.kit.SOUNDS.secret.length;
  sound.play('secret');
  const added = audio().sources.filter((source) => !before.has(source));
  assert.equal(added.length, notes);
  assert.ok(
    added.every(({ begin, end }) => end - begin > 0.2),
    'o ovo secreto toca inteiro',
  );
});

test('um quadro muito atrasado não faz a música despejar as notas perdidas', () => {
  const { audio, run } = openBench(),
    scene = { place: { ...kit.SOUNDSCAPES.serra, layers: [], calls: [] }, danger: 0.5 };
  run(4, scene);
  audio().pass(3);
  const before = audio().sources.length;
  run(1 / 60, scene);
  assert.ok(audio().sources.length - before < 14, `${audio().sources.length - before} notas de uma vez`);
});

// --- pedidos estranhos --------------------------------------------------------------------------------------

test('som, forma, fonte e número que não existem não quebram nada', () => {
  const { sound, audio, run, warnings } = openBench(),
    silence = { ...kit.SOUNDSCAPES.cerrado, layers: [], calls: [], music: null };
  run(0.5, {
    place: silence,
    near: [
      { name: 'inexistente', level: 1 },
      { name: 'jet', level: NaN },
    ],
  });
  sound.play('inexistente');
  sound.play('inexistente');
  assert.equal(audio().pending(), 0);
  assert.equal(warnings.length, 1, 'avisa uma vez só');
  sound.play({ name: 'jump', gain: NaN });
  assert.equal(audio().pending(), 0);
  sound.play({ name: 'step', form: 'inexistente' });
  sound.play({ name: 'crash', form: 'mataEstatuaDeSal' });
  assert.ok(audio().pending() > 2);
});

test('um erro ao escutar o jogo vira aviso, e o jogo segue', () => {
  const { sound, warnings } = openBench();
  sound.follow(() => {
    throw new Error('cena estragada');
  });
  assert.match(warnings.join(), /cena estragada/);
});

test('cada coisa soa como o que ela é feita, pelo nome do desenho', () => {
  const forms = {
    arvore: 'madeira',
    mataTronco: 'madeira',
    'mata-cipo': 'madeira',
    dunasPalmeira: 'madeira',
    dunasDuna2: 'areia',
    cascata: 'agua',
    canionCachoeira: 'agua',
    grutaCristal: 'cristal',
    vulcaoBombaDeLava: 'lava',
    vulcaoFumarola: 'vapor',
    estalactite: 'pedra',
    amigas: 'pedra',
    torada: 'pedra',
    serraLaje: 'pedra',
    veredaVitoria: 'madeira',
    dunasCapim: 'madeira',
  };
  Object.entries(forms).forEach(([skin, form]) => assert.equal(kit.formOfSkin(skin), form, skin));
  assert.equal(kit.formOfSkin(undefined), undefined);
});

// --- os dados -------------------------------------------------------------------------------------------------

test('todo lugar está completo: camadas, bichos, partitura e percussão existem', () => {
  const isWave = (wave) => ['pulse12', 'pulse25', 'square', 'triangle', 'noise'].includes(wave) || wave in kit.TIMBRES;
  const files = JSON.parse(readFileSync(new URL('../src/order.json', import.meta.url), 'utf8'));
  const stages = files
    .map((file) => /^08c-\d+-([a-z]+)\.js$/.exec(file)?.[1])
    .filter(Boolean)
    .map((id) => (id === 'campo' ? 'cerrado' : id));
  assert.ok(stages.length > 10);
  stages.forEach((id) => assert.ok(id in kit.SOUNDSCAPES, `a fase ${id} não tem lugar próprio`));
  PLACES.forEach(([id, { key, layers, calls, music, cave }]) => {
    assert.ok(cave || layers.length >= 1, `${id} sem camada`);
    assert.ok(kit.keyNumber(key) >= 0);
    calls.forEach(({ name, every, when }) => {
      assert.ok(kit.WILD_CALLS[name], `${id}: bicho ${name}`);
      assert.ok(every[0] > 0 && every[1] > every[0]);
      assert.ok([undefined, 'day', 'dusk', 'night', 'dawn'].includes(when));
    });
    const { steps, base, leads, drums, beat } = kit.readScore(music),
      bars = steps / music.bar;
    assert.ok(bars >= 8 && bars <= 16, `${id}: ${bars} compassos`);
    drums.forEach(({ name, hits }) => {
      assert.ok(kit.DRUM_KIT[name], `${id}: ${name}`);
      assert.equal(steps % hits.length, 0, `${id}: ${name} não fecha o laço`);
    });
    [...base, ...leads.filter(Boolean).flat()].flat().forEach(({ instrument, hz }) => {
      assert.ok(kit.INSTRUMENTS[instrument], instrument);
      assert.ok(hz > 60 && hz < 1600, `${id}: nota de ${hz} Hz`);
    });
    const isSparse = (lead) => lead.flat().length < (steps / beat) * 1.6;
    assert.ok(leads.some((lead) => !lead) || leads.every(isSparse), `${id}: a melodia não descansa`);
  });
  const notesOf = (sound) => (Array.isArray(sound) ? sound : Object.values(sound).flat());
  [kit.SOUNDS, kit.WILD_CALLS, kit.DRUM_KIT]
    .flatMap((group) => Object.values(group).flatMap(notesOf))
    .forEach((item) => {
      const isLoud = item.gain > 0 && item.gain <= 1;
      assert.ok(isWave(item.wave) && item.from > 0 && item.to > 0 && item.length > 0 && isLoud, JSON.stringify(item));
    });
  Object.values(kit.INSTRUMENTS).forEach(({ wave }) => assert.ok(isWave(wave)));
  Object.keys(kit.SOUND_MANNERS).forEach((name) => assert.ok(kit.SOUNDS[name], name));
});

test('a segunda voz da dupla canta em terças, e em quarta onde a terça brigaria com o acorde', () => {
  const { music } = kit.SOUNDSCAPES.vereda,
    lead = { with: 'viola', second: 2, phrases: ['B4 - D5 - . . . . | D5 - - - . . . .'] };
  const [sung] = kit.readScore({ ...music, chords: 'G D7', lead }).leads,
    midi = ({ hz }) => Math.round(69 + 12 * Math.log2(hz / 440));
  assert.deepEqual(
    [0, 2, 8].map((step) => [...sung[step]].map(midi)),
    [
      [71, 74],
      [74, 79],
      [74, 78],
    ],
  );
});

test('partitura errada é acusada, com o lugar do erro', () => {
  const music = kit.SOUNDSCAPES.cerrado.music;
  assert.throws(() => kit.readScore({ ...music, chords: 'D7 Hm' }), /Hm/);
  assert.throws(() => kit.readScore({ ...music, bass: { ...music.bass, line: '1 - . 1' } }), /compasso/);
  assert.throws(() => kit.readScore({ ...music, lead: { ...music.lead, phrases: ['- D5'] } }), /sem nota antes/);
  assert.throws(() => kit.readScore({ ...music, chords: 'D7' }), /mais comprida que o laço/);
});

// --- volume ----------------------------------------------------------------------------------------------------

const renderEffect = (name, form) => {
  const {
      sound,
      audio,
      kit: { SOUNDS },
    } = openBench(),
    notes = form ? SOUNDS[name][form] : SOUNDS[name];
  const long = Math.max(...notes.map(({ at, length }) => at + length)) + 0.1;
  sound.play({ name, form });
  audio().pass(long);
  return measure(audio().render(long));
};

test('nenhum efeito estoura nem passa do mais alto de todos, o impacto', () => {
  const impact = renderEffect('impact');
  assert.ok(impact.peak < 0.33, `pico ${impact.peak}`);
  Object.entries(kit.SOUNDS)
    .filter(([name]) => name !== 'impact')
    .forEach(([name, notes]) => {
      (Array.isArray(notes) ? [undefined] : Object.keys(notes)).forEach((form) => {
        const { peak, most } = renderEffect(name, form);
        assert.ok(
          peak <= impact.peak && most <= impact.most,
          `${name} ${form ?? ''}: pico ${peak.toFixed(3)}, força ${most.toFixed(1)}`,
        );
      });
    });
});

test('com o fogo longe, lugar e música juntos ficam bem abaixo do pulo', () => {
  const jump = renderEffect('jump');
  ['cerrado', 'vulcao', 'gruta'].forEach((id) => {
    const bench = openBench();
    bench.run(8, { place: bench.kit.SOUNDSCAPES[id] });
    const { mean } = measure(bench.audio().render(8));
    assert.ok(mean < jump.most - 7, `${id}: ${mean.toFixed(1)} contra ${jump.most.toFixed(1)} do pulo`);
  });
});

test('nada do que soa sem parar é agudo: nem as fontes contínuas nem o ambiente de lugar nenhum', () => {
  const bare = { ...kit.SOUNDSCAPES.cerrado, layers: [], calls: [], music: null };
  const steady = [
    ...Object.keys(kit.LOOP_SOUNDS).map((name) => [name, { place: bare, near: [{ name, level: 1 }] }]),
    ...PLACES.map(([id, place]) => [id, { place: { ...place, calls: [], music: null } }]),
  ];
  steady.forEach(([name, scene]) => {
    const bench = openBench();
    bench.run(3, scene);
    const { centroid, high } = measure(cut(bench.audio().render(3), 1, 3)),
      share = Math.round(high * 100);
    assert.ok(
      centroid < 2400 && high < 0.12,
      `${name}: centro em ${Math.round(centroid)} Hz, ${share}% acima de 4 kHz`,
    );
  });
});

// --- o jogo inteiro ----------------------------------------------------------------------------------------------

// O jogo de verdade, quadro a quadro pelo laço principal, com o áudio de mentira. "asked" guarda o nome de cada som pedido, e
// "scenes", o que o ouvido escutou
const openGame = (options = {}) => {
  const { run } = open([640, 330, 1], { menu: 'title', paint: false, ...options }),
    { AudioContext, contexts } = fakeAudio();
  const asked = [],
    scenes = [],
    faults = [];
  let clock = 0;
  run('window').AudioContext = AudioContext;
  const warn = (...words) => faults.push(words.join(' '));
  Object.assign(run('globalThis'), { __asked: asked, __scenes: scenes, console: { ...console, warn } });
  run(`{
    const { play, follow } = sound, nameOf = (request) => request?.name ?? request;
    sound.play = (request) => { __asked.push(nameOf(request)); play(request); };
    sound.follow = (listen) => follow(() => {
      const scene = listen();
      __scenes.push(scene);
      __asked.push(...scene.news.map(nameOf));
      return scene;
    });
  }`);
  const frames = (seconds, each = '') => {
    for (let i = 0; i < seconds * 30; i++) {
      clock += 1000 / 30;
      run(`${each}; tick(${clock});`);
      contexts[0]?.pass(1 / 30);
    }
  };
  return { run, frames, asked, scenes, faults, contexts, audio: () => contexts[0], heard: () => scenes.at(-1) };
};

test('do título ao refúgio, com pausa, fogo alcançando e a toca: soa em tudo e nada sobra', () => {
  const { run, frames, asked, faults, contexts, audio, heard } = openGame();
  frames(0.3);
  assert.equal(contexts.length, 0, 'sem gesto, sem áudio');
  run('sound.unlock(); confirm()');
  frames(0.6);
  assert.ok(audio().playing() >= 2, 'o mapa já tem o ambiente da fase escolhida');
  run('sound.unlock(); confirm()');
  frames(2);
  assert.equal(run('game.state'), 'PLAYING');
  assert.ok(audio().playing() >= 3);

  run('setPaused(true)');
  frames(0.6);
  assert.equal(audio().pending(), 0, 'pausado, silêncio');
  run('setPaused(false)');
  frames(1.5, 'game = { ...game, world: { ...game.world, started: true, fire: { x: game.world.hero.x - 100 } } }');
  assert.ok(heard().danger > 0.8, `perigo ${heard().danger}`);
  let most = 0; // as vozes vão e vêm com a batida: vale o momento mais cheio de um segundo
  for (let i = 0; i < 10; i++) {
    frames(0.1, 'game = { ...game, world: { ...game.world, fire: { x: game.world.hero.x - 100 } } }');
    most = Math.max(most, audio().playing());
  }
  assert.ok(most > 5, `fogo perto: ronco e percussão, e só soaram ${most} vozes`);

  frames(
    1.2,
    'if (game.state === STATE.PLAYING) game = { ...game, world: { ...game.world, fire: { x: game.world.hero.x - 5 } } }',
  );
  assert.equal(run('game.state'), 'GAME_OVER');
  assert.ok(asked.includes('caught') && asked.includes('gameOver'));
  run('commandRestart()');
  frames(0.5);
  run(`{
    const { exit } = game.world.level, hero = { ...game.world.hero, x: exit.x - 20, y: exit.y };
    game = { ...game, world: { ...game.world, hero, fire: { x: exit.x - 900 } } };
    press('right', 'teste');
  }`);
  frames(1.5);
  run('release("teste")');
  assert.equal(run('game.state'), 'ESCAPED');
  assert.ok(asked.includes('arrive') && (asked.includes('record') || asked.includes('vereda')));

  const jump = run('LEVELS.length');
  run(`beginRun(${jump})`);
  frames(1);
  assert.equal(run('game.world.level.id'), 'refugio');
  assert.ok(asked.includes('rain'), 'a chuva chega com ele');
  assert.equal(heard().danger, 0, 'no refúgio não há fogo');
  run('dispatch({ type: "open", screen: "wardrobe" })');
  frames(0.5);
  assert.equal(heard().mood, 'den');
  run('toggleSound()');
  frames(0.5);
  assert.equal(audio().pending(), 0);
  assert.deepEqual(faults, []);
});

test('todo som que o jogo pede existe', () => {
  const { run } = openGame(),
    known = new Set(run('Object.keys(SOUNDS)'));
  const reactions = run(`{
    const at = { x: 0, y: 0 }, events = [
      { speed: 700, hard: true, liquid: 'water', treat: 'pequi', egg: {}, at, skin: 'lava' },
      { speed: 100, liquid: 'mud', treat: 'bigEgg', quiet: true, at },
    ];
    Object.values(REACTIONS).flatMap(({ sound }) => events.map((event) => (typeof sound === 'function' ? sound({ event }) : sound)));
  }`);
  const treats = run('Object.values(TREATS).map(({ sound: name }) => name)');
  const names = [...reactions, ...treats].filter(Boolean).map((request) => request.name ?? request);
  assert.ok(names.length > 30);
  names.forEach((name) => assert.ok(known.has(name), `som "${name}"`));
});

// Uma fase de mentira, plana, com o que o teste quiser em volta do tatu. O id é outro a cada vez: é por ele que o jogo guarda o mapa
let stages = 0;
const openStage = (extra, game = openGame()) => {
  game.run(`{
    sound.unlock();
    const level = {
      ...LEVELS[0], id: 'teste${++stages}', relief: [], items: [], eggs: [], pools: [], vines: [], ground: [[0, 40], [4000, 40]],
      start: { x: 1000 }, exit: { x: 3900, y: 40 }, fire: { from: -9000, speed: 0, maxLead: 1e6 }, ...(${extra}),
    };
    game = { ...game, state: STATE.PLAYING, screen: 'title', world: createWorld(level, view, abilitiesFrom({}), MODES[1]) };
    syncScenery();
  }`);
  return game;
};

test('todo pouso se ouve: mais forte quanto mais alta a queda, e a de muito alto é outro som', () => {
  const { run, frames } = openStage('{}'),
    requests = [];
  run('globalThis').__requests = requests;
  run('{ const { play } = sound; sound.play = (request) => { __requests.push(request); play(request); }; }');
  const fallFrom = (height) => {
    run(
      `game = { ...game, world: { ...game.world, hero: { ...game.world.hero, x: 1000, y: ${40 + height}, vy: 0, grounded: false } } }`,
    );
    requests.length = 0;
    frames(1.2);
    return requests.filter((request) => ['land', 'thump'].includes(request?.name ?? request));
  };
  const [low] = fallFrom(20),
    [high] = fallFrom(90),
    [cliff] = fallFrom(260);
  assert.equal(low.name, 'land');
  assert.ok(low.gain > 0.4 && high.gain > low.gain * 1.2, `de baixo ${low.gain}, do alto ${high.gain}`);
  assert.equal(cliff, 'thump');
});

test('a lava que sobe engole o tatu: há som, e a fuga acaba', () => {
  const { run, frames, asked, faults } = openStage(`{
    ground: [[0, 40], [900, 40], [900, -60], [1300, -60], [1300, 40], [4000, 40]],
    pools: [{ kind: 'lava', x: 900, width: 400, level: -58, rises: { waits: 'acorda', to: 30, speed: 60 } }],
    items: [thing('sensor', 1000, { id: 'acorda' })],
  }`);
  frames(3);
  assert.equal(run('game.state'), 'GAME_OVER');
  assert.ok(asked.includes('caught'));
  assert.deepEqual(faults, []);
});

test('o ouvido reconhece as engenhocas pelo que elas trazem', () => {
  const { frames, asked, scenes, faults } = openStage(`{ items: [
    thing('geyser', 1100, { every: 1, blows: 1, skin: 'vapor' }), thing('gust', 800, { y: 0, width: 80, tall: 90, push: 100 }),
    thing('lamp', 1040, { wakes: true, up: 10, skin: 'grutaCristal' }), thing('lamp', 970, { wakes: true, up: 10, skin: 'mataCupim' }),
    thing('lamp', 1500, { wakes: true, up: 10 }), thing('topple', 1090, { near: 200 }),
    thing('comet', 1200, { y: 40, waits: 'ceu' }), thing('sensor', 1000, { id: 'ceu' }),
  ] }`);
  frames(1.2);
  const count = (name) => asked.filter((other) => other === name).length;
  ['crystal', 'glow', 'creak', 'comet'].forEach((name) => assert.equal(count(name), 1, `${name} em ${asked}`));
  const near = scenes.flatMap((scene) => scene.near).filter(({ level }) => level > 0.1);
  const steam = near.find(({ name }) => name === 'steam'),
    gale = near.find(({ name }) => name === 'gale');
  assert.ok(steam.pan > 0 && gale.pan < 0, 'cada um do seu lado');
  assert.deepEqual(faults, []);
});

test('jato e rajada avisam antes de soprar, e só os que param de vez em quando', () => {
  const { frames, asked, faults } = openStage(`{ items: [
    thing('gust', 1150, { y: 0, width: 80, tall: 90, push: 100, every: 3, blows: 0.5, phase: 0.3 }),
    thing('gust', 700, { y: 0, width: 80, tall: 90, lift: 100 }), thing('gust', 1300, { y: 0, width: 80, tall: 90, lift: 100, every: 40 }),
    thing('geyser', 900, { every: 3, blows: 0.5, phase: 0.3 }), thing('geyser', 800, { every: 1, blows: 1 }),
  ] }`),
    count = (name) => asked.filter((other) => other === name).length;
  frames(1.5);
  assert.equal(count('whistle') + count('gurgle'), 0, 'falta mais de um segundo');
  frames(1);
  assert.deepEqual([count('whistle'), count('gurgle')], [1, 1]);
  frames(3);
  assert.deepEqual([count('whistle'), count('gurgle')], [2, 2], 'uma vez a cada volta');
  assert.deepEqual(faults, []);
});

test('o aviso de quem vai atacar ou cair soa como ele é: bicho rosna, madeira range, pedra estala', () => {
  for (const [skin, name] of [
    ['tigre', 'growl'],
    ['queimadaVaral', 'creak'],
    ['serraPedra', 'rattle'],
  ]) {
    const { frames, asked, faults } = openStage(`(addGadgets({ 'teste-aviso': {
      create: ({ x, skin }) => ({ x, width: 20, tall: 20, height: 40, skin, state: 'idle', clock: 0 }), draw: () => {},
      step: (item, _, dt) => ({ ...item, clock: item.clock + dt, state: item.clock > 0.3 ? 'warn' : 'idle' }),
    } }), { items: [thing('teste-aviso', 1100, { skin: '${skin}' })] })`);
    frames(1);
    assert.deepEqual(
      asked.filter((one) => ['growl', 'creak', 'rattle'].includes(one)),
      [name],
      skin,
    );
    assert.deepEqual(faults, []);
  }
});

test('a engenhoca de um mapa só traz o próprio som contínuo em "hum"', () => {
  const { frames, audio, faults, heard } = openStage(`(addGadgets({
    'teste-bica': { create: ({ x, hum }) => ({ x, width: 20, tall: 20, height: 40, hum }), draw: () => {} },
  }), {
    items: [thing('teste-bica', 1150, { hum: { name: 'falls', level: 0.7 } }), thing('teste-bica', 1200, { hum: { name: 'nenhum' } })],
  })`);
  frames(0.6);
  const { level, pan } = heard().near.find(({ name }) => name === 'falls');
  assert.ok(level > 0.5 && level <= 0.7 && pan > 0, `nível ${level}, lado ${pan}`);
  assert.ok(audio().playing() >= 3);
  assert.deepEqual(faults, [], 'e um nome que não existe não quebra nada');
});

test('o pouso e o passo soam como o piso: o terreno, a plataforma ou a engenhoca', () => {
  const game = openGame(),
    { run, frames, scenes } = game,
    floors = {
      terra: `kind: 'terra'`,
      pedra: `kind: 'pedra'`,
      areia: `kind: 'areia'`,
      madeira: `relief: [ledge(900, 70, 300)]`,
      'laje de pedra': `relief: [ledge(900, 70, 300, { skin: 'serraLaje' })],
      biome: { ...BIOMA_CAMPO, ledges: { serraLaje: LEDGE_SKINS.galho } }`,
      'pedra que esfarela': `items: [thing('crumble', 940, { y: 70, width: 120, hold: 99 })]`,
      'tora de madeira': `items: [thing('float', 940, { y: 70, width: 120, skin: 'tora', sinks: 0 })]`,
      'água rasa': `ground: [[0, 40], [900, 40], [900, 30], [1300, 30], [1300, 40], [4000, 40]], pools: [{ x: 900, width: 400, level: 38 }]`,
    };
  const materials = { agua: 'água', terra: 'terra', pedra: 'pedra', areia: 'areia', madeira: 'madeira' };
  Object.entries(floors).forEach(([name, extra]) => {
    openStage(`{ ${extra} }`, game);
    run(
      'game = { ...game, world: { ...game.world, hero: { ...game.world.hero, x: 960, y: 130, vy: 0, grounded: false } } }',
    );
    scenes.length = 0;
    frames(0.6);
    assert.equal(run('game.world.hero.grounded'), true, name);
    const heard = new Set(scenes.map(({ floor }) => materials[floor])); // desde o ar, já é o piso em que ele vai cair
    assert.ok(heard.size === 1 && name.includes([...heard][0]), `${name}: ${[...heard]}`);
  });
});

test('agarrar soa como cipó ou como parede desde o primeiro toque', () => {
  const game = openGame(),
    { run, frames, asked, heard } = game,
    grabs = {
      'cipó por baixo': ['vines: [{ x: 1000, top: 240, bottom: 60 }]', ['jump'], 'cipo'],
      'cipó de lado, no ar': ['vines: [{ x: 1120, top: 240, bottom: 60 }]', ['jump', 'right'], 'cipo'],
      'cipó que balança': ['vines: [{ x: 1090, top: 240, bottom: 60, swing: 20 }]', ['jump', 'right'], 'cipo'],
      parede: ['ground: [[0, 40], [1016, 40], [1016, 240], [4000, 240]]', ['right'], 'parede'],
    };
  Object.entries(grabs).forEach(([name, [extra, keys, grip]]) => {
    openStage(`{ ${extra} }`, game);
    frames(0.3);
    asked.length = 0;
    keys.forEach((key) => run(`press('${key}', '${key}')`));
    let known = null; // o que o ouvido dizia quando o som foi pedido
    for (let i = 0; i < 60 && !asked.includes('climb'); i++) {
      known = heard().grip;
      frames(1 / 30);
    }
    keys.forEach((key) => run(`release('${key}')`));
    assert.ok(asked.includes('climb'), `${name}: agarrou`);
    assert.equal(known, grip, name);
  });
});

test('embaixo da água o som abafa, e o piso muda o passo', () => {
  const { run, frames, asked, audio, faults, heard } = openStage(`{
    ground: [[0, 40], [900, 40], [900, -200], [1300, -200], [1300, 40], [4000, 40]], kind: 'pedra',
    pools: [{ x: 900, width: 400, level: 30 }],
  }`);
  run('press("roll", "teste")');
  frames(1.5);
  assert.equal(heard().isUnder, true);
  assert.ok(heard().near.some(({ name, level }) => name === 'depths' && level === 1));
  assert.ok(asked.includes('dive') && asked.includes('bubble'), `${asked}`);
  assert.ok(
    audio().nodes.some((node) => node.kind === 'lowpass' && Math.abs(node.frequency.value - 460) < 30),
    'o filtro da água fechou',
  );
  run('release("teste"); game = { ...game, world: { ...game.world, hero: { ...createHero(), x: 1500, y: 40 } } }');
  frames(0.5);
  assert.equal(heard().isUnder, false);
  assert.equal(heard().floor, 'pedra');
  assert.deepEqual(faults, []);
});

test('debaixo da terra o lugar abafa e ecoa, qualquer que seja o escuro da fase', () => {
  const game = openGame(),
    { run, frames, audio, faults, heard } = game,
    dug = `
    ground: [[0, 300], [4000, 300]], relief: [cave([[400, 140], [1600, 140]], [[400, 40], [1600, 40]])]`;
  const filtersAt = (hertz) =>
    audio().nodes.filter(({ kind, frequency }) => kind === 'lowpass' && Math.abs(frequency.value / hertz - 1) < 0.1);
  ['dark: 3', 'dark: 0', 'dark: undefined'].forEach((dark) => {
    openStage(`{ ${dug}, ${dark} }`, game);
    run('game = { ...game, world: { ...game.world, hero: { ...game.world.hero, x: 1000, y: 40 } } }');
    frames(1.5);
    assert.ok(heard().gloom > 0.95, `${dark}: ${heard().gloom}`);
    assert.ok(filtersAt(900).length > 0, 'o que vem de fora abafou');
    run('game = { ...game, world: { ...game.world, hero: { ...game.world.hero, x: 1000, y: 300 } } }');
    frames(0.1);
    assert.equal(heard().gloom, 0, 'em cima do morro, céu aberto');
  });
  assert.deepEqual(faults, []);
});

test('atolado, a areia movediça chia com os grãos e a lama borbulha', () => {
  const game = openGame(),
    { run, frames, asked, faults, heard } = game;
  const sinkIn = (kind) => {
    openStage(
      `{
      ground: [[0, 40], [900, 40], [900, -160], [1300, -160], [1300, 40], [4000, 40]],
      pools: [{ kind: '${kind}', x: 900, width: 400, level: 36 }],
      items: [thing('geyser', 1350, { every: 1, blows: 1, skin: 'areia' })],
    }`,
      game,
    );
    run('game = { ...game, world: { ...game.world, hero: { ...game.world.hero, x: 1000, y: 90, grounded: false } } }');
    asked.length = 0;
    let known = null;
    for (let i = 0; i < 30 && !asked.includes('splash'); i++) {
      known = heard()?.mire;
      frames(1 / 30);
    }
    assert.equal(
      known,
      { sand: 'areia', mud: 'lama' }[kind],
      'antes de cair ele já sabe em quê: o pulo no mesmo instante soa certo',
    );
    frames(2);
    run(`press('jump', 'teste')`);
    frames(0.2);
    run(`release('teste')`);
    assert.ok(asked.includes('splash') && asked.includes('squelch'), `${kind}: ${asked}`);
    const hisses = heard().near.filter(({ name }) => name === 'sand'); // a dele e a do jato ali perto: vale a mais forte
    assert.equal(hisses.length, 1, 'uma fonte de cada nome');
    return { mire: heard().mire, bubbles: asked.includes('bubble'), isAround: hisses[0].pan === undefined };
  };
  assert.deepEqual(sinkIn('sand'), { mire: 'areia', bubbles: false, isAround: true });
  assert.deepEqual(sinkIn('mud'), { mire: 'lama', bubbles: true, isAround: false });
  assert.deepEqual(faults, []);
});

test('uma coisa do mapa pode chamar outra música para o lugar, e devolvê-lo depois', () => {
  const { run, frames, faults, heard } = openStage(`(addGadgets({ 'teste-roda': {
    create: ({ x }) => ({ x, width: 20, height: 40, clock: 0, tune: null }), draw: () => {},
    step: (item, _, dt) => ({ ...item, clock: item.clock + dt, tune: item.clock > 0.4 && item.clock < 1 ? 'ciranda' : null }),
  } }), { items: [thing('teste-roda', 1100)] })`);
  const usual = run('SOUNDSCAPES[LEVELS[0].biome.id]');
  frames(0.2);
  assert.equal(heard().place, usual);
  frames(0.5);
  assert.equal(heard().place, run('SOUNDSCAPES.ciranda'));
  frames(0.7);
  assert.equal(heard().place, usual);
  assert.deepEqual(faults, []);
});

test('fase de id desconhecido soa como o Cerrado', () => {
  const { run, frames, faults, heard } = openStage('{ biome: { ...BIOMA_CAMPO, id: "inventado" } }');
  frames(0.5);
  assert.equal(heard().place, run('SOUNDSCAPES.cerrado'));
  assert.deepEqual(faults, []);
});
