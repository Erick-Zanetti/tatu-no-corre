// Confere o som do jogo sem tocar nada: calcula a onda de cada efeito, ambiente e música, mede e desenha.
//   node tools/som.mjs                         tudo: a tabela e os desenhos em out/som/
//   node tools/som.mjs efeitos|ambientes|musicas|fogo|misturas|partituras [nome ...]     só uma parte, ou só alguns nomes
//   ... --wav out/wav                          guarda também os arquivos de som, para ouvir em outro lugar
//   efeitos: cada um sozinho | ambientes: camadas e bichos | musicas: com o fogo longe, no meio e perto | fogo: só ele
//   misturas: o lugar inteiro, com música e fogo | partituras: o desenho das notas
// Colunas: pico (1 = estoura); força, o instante mais alto, e média, em LUFS (quanto mais perto de 0, mais alto); celular, a força
// numa caixinha que não toca graves; centro do espectro em Hz; parte da energia acima de 4 kHz; vozes ao mesmo tempo, no máximo.
import { mkdirSync, writeFileSync } from 'node:fs';
import { openBench } from './som-bancada.mjs';
import { decibels, measure, wavOf } from './som-medidas.mjs';
import { drawScore, drawSounds, midiOf } from './som-desenho.mjs';

const root = new URL('../', import.meta.url).pathname,
  out = `${root}out/som`;
const args = process.argv.slice(2),
  wavAt = args.indexOf('--wav'),
  wavs = wavAt < 0 ? null : args.splice(wavAt, 2)[1];
const [part = 'tudo', ...only] = args,
  wants = (name) => part === 'tudo' || part === name;
const isChosen = (name) => !only.length || only.some((word) => name.startsWith(word));
const SECONDS = 30,
  DANGERS = [0, 0.5, 1],
  WIDE = { columns: 3, width: 520, height: 170 };
const { kit } = openBench({ awake: false }),
  rows = [],
  faults = [];
mkdirSync(out, { recursive: true });
if (wavs) mkdirSync(wavs, { recursive: true });

// Toca numa bancada nova. Devolve a onda e quantas vozes soaram juntas, no máximo
const record = (seconds, scene, before) => {
  const bench = openBench();
  let voices = 0;
  before?.(bench);
  bench.run(seconds, scene, () => {
    voices = Math.max(voices, bench.audio().playing());
  });
  return { sound: bench.audio().render(seconds), voices };
};
const recordEffect = (request, seconds) =>
  record(seconds, { mood: 'still', place: null }, ({ sound }) => sound.play(request));

const report = (group, name, { sound, voices }) => {
  const row = { group, name, voices, ...measure(sound) };
  if (row.peak >= 1) faults.push(`${name} estoura`);
  if (voices > kit.CONFIG.audio.voices + 2) faults.push(`${name} usa ${voices} vozes`);
  rows.push(row);
  if (wavs) writeFileSync(`${wavs}/${group}-${name.replace(/\W+/g, '-')}.wav`, wavOf(sound));
  return { title: name, sound };
};

// --- O que se confere ----------------------------------------------------------------------------------------

const places = Object.entries(kit.SOUNDSCAPES).filter(([id]) => isChosen(id));
const SILENT = { ...kit.SOUNDSCAPES.cerrado, layers: [], calls: [], music: null }; // um lugar sem som nenhum
const NO_FIRE = { filter: 'lowpass', tone: [100, 100], gain: 0, snaps: 0 }; // e um fogo que não ronca

const effects = () => {
  const forms = Object.entries(kit.SOUNDS)
    .filter(([name]) => isChosen(name))
    .flatMap(([name, notes]) =>
      Array.isArray(notes)
        ? [{ name, notes }]
        : Object.entries(notes).map(([form, list]) => ({ name, form, notes: list })),
    );
  const single = forms.map(({ name, form, notes }) => {
    const long = Math.max(...notes.map(({ at, length }) => at + length)) + 0.12;
    return report('efeito', form ? `${name}.${form}` : name, recordEffect({ name, form }, long));
  });
  const loops = Object.keys(kit.LOOP_SOUNDS)
    .filter(isChosen)
    .map((name) =>
      report(
        'contínuo',
        name,
        record(4, (time) => ({ place: SILENT, near: [{ name, level: Math.min(1, time / 2.5) }] })),
      ),
    );
  drawSounds(`${out}/efeitos.png`, [...single, ...loops], { columns: 7, width: 220, height: 150 });
};

const ambiences = () => {
  const pictures = places.flatMap(([id, place]) =>
    [
      ['dia', 0],
      ['noite', 2],
    ].map(([title, hour]) =>
      report('ambiente', `${id} ${title}`, record(SECONDS, { place: { ...place, music: null }, hour, along: 0.9 })),
    ),
  );
  drawSounds(`${out}/ambientes.png`, pictures, {
    columns: 2,
    width: 700,
    height: 170,
    full: 0.08,
    floor: -110,
    top: -45,
  });
};

const songs = () => {
  const alone = (place) => ({ ...place, layers: [], calls: [], cave: false, threat: NO_FIRE });
  const pictures = places.flatMap(([id, place]) =>
    DANGERS.map((danger) => report('música', `${id} ${danger}`, record(SECONDS, { place: alone(place), danger }))),
  );
  drawSounds(`${out}/musicas.png`, pictures, { ...WIDE, full: 0.12, floor: -110, top: -40 });
};

const fires = () => {
  const own = places.filter(([, { threat }]) => threat).map(([id, { threat }]) => [`${id} (fogo)`, threat]);
  const pictures = [['fogo', kit.LOOP_SOUNDS.fire], ...own].flatMap(([title, threat]) =>
    [0.5, 1].map((danger) =>
      report('perigo', `${title} ${danger}`, record(10, { place: { ...SILENT, threat }, danger })),
    ),
  );
  drawSounds(`${out}/fogo.png`, pictures, { ...WIDE, columns: 2, full: 0.3 });
};

const mixtures = () => {
  const pictures = places.flatMap(([id, place]) =>
    DANGERS.map((danger) => report('mistura', `${id} ${danger}`, record(SECONDS, { place, danger, along: 0.5 }))),
  );
  drawSounds(`${out}/misturas.png`, pictures, { ...WIDE, full: 0.2, floor: -105, top: -35 });
};

// A música escrita, uma volta do laço embaixo da outra, e o quanto a melodia canta e combina com os acordes
const scores = () =>
  places.forEach(([id, { music }]) => {
    const score = kit.readScore(music),
      { steps, beat, base, leads, tempo } = score,
      { bar } = music;
    const notes = leads
      .filter(Boolean)
      .flatMap((lead) => lead.flatMap((list, step) => list.map((item) => ({ ...item, step }))));
    const chordAt = (step) => {
      const from = step - (step % bar);
      return base
        .slice(from, from + bar)
        .flat()
        .map((item) => midiOf(item) % 12);
    };
    const strong = notes.filter(({ step }) => step % beat === 0);
    const fits =
      strong.filter((item) => chordAt(item.step).includes(midiOf(item) % 12)).length / Math.max(1, strong.length);
    const isLead = ({ gain }) => gain > 0.65,
      sung = notes.filter(isLead).reduce((sum, item) => sum + item.steps, 0) / (leads.length * steps);
    const [slow, fast] = tempo.map((perMinute) => (((steps / beat) * 60) / perMinute).toFixed(0)),
      pitches = notes.map(midiOf);
    const [low, high] = [Math.min, Math.max].map((edge) => Math.round(edge(...notes.map(({ hz }) => hz))));
    console.log(
      [
        `${id.padEnd(9)} laço de ${slow} s (${fast} s no perigo)`,
        `a melodia canta ${Math.round(sung * 100)}% do tempo, de ${low} a ${high} Hz (${Math.max(...pitches) - Math.min(...pitches)} semitons)`,
        `nos tempos fortes, ${Math.round(fits * 100)}% no acorde`,
      ].join('; '),
    );
    drawScore(`${out}/partitura-${id}.png`, {
      ...score,
      bar,
      chords: music.chords.split(/[\s|]+/).filter(Boolean),
      title: id,
    });
  });

const PARTS = {
  efeitos: effects,
  ambientes: ambiences,
  musicas: songs,
  fogo: fires,
  misturas: mixtures,
  partituras: scores,
};
if (part !== 'tudo' && !PARTS[part]) throw new Error(`"${part}" não é uma parte: ${Object.keys(PARTS).join(', ')}`);
Object.entries(PARTS)
  .filter(([name]) => wants(name))
  .forEach(([, check]) => check());

// --- A tabela --------------------------------------------------------------------------------------------------

const average = (list) => list.reduce((sum, value) => sum + value, 0) / list.length;
const averageOf = (title, group, key, test = () => true) => {
  const list = rows.filter((row) => row.group === group && test(row)).map((row) => row[key]);
  return list.length ? [`${title}: ${average(list).toFixed(1)}`] : [];
};
const byDanger = (title, group) =>
  DANGERS.flatMap((danger) =>
    averageOf(`${title} com perigo ${danger}, média`, group, 'mean', ({ name }) => name.endsWith(` ${danger}`)),
  );

const COLUMNS = [
  // título, largura (negativa: encosta à esquerda) e o que vai em cada uma
  ['grupo', -9, ({ group }) => group],
  ['nome', -22, ({ name }) => name],
  ['pico', 5, ({ peak }) => peak.toFixed(3)],
  ['dBFS', 5, ({ peak }) => decibels(peak).toFixed(0)],
  ['força', 7, ({ most }) => most.toFixed(1)],
  ['média', 6, ({ mean }) => mean.toFixed(1)],
  ['celular', 7, ({ phone }) => phone.toFixed(1)],
  ['centro', 6, ({ centroid }) => String(Math.round(centroid))],
  ['>4k', 4, ({ high }) => `${Math.round(high * 100)}%`],
  ['dura', 5, ({ seconds }) => seconds.toFixed(1)],
  ['vozes', 5, ({ voices }) => String(voices)],
];
const lineOf = (write) =>
  COLUMNS.map(([title, width, cell]) =>
    width < 0 ? write(title, cell).padEnd(-width) : write(title, cell).padStart(width),
  ).join(' ');

if (rows.length) {
  console.log(lineOf((title) => title));
  rows.forEach((row) => console.log(lineOf((_, cell) => cell(row))));
  console.log(
    [
      ...averageOf('efeitos, força', 'efeito', 'most'),
      ...byDanger('música', 'música'),
      ...averageOf('ambientes, média', 'ambiente', 'mean'),
      ...byDanger('tudo junto', 'mistura'),
    ].join(' | '),
  );
}
// O pulo é o efeito que mais se ouve: a música, no seu instante mais alto e com o fogo nas costas, ainda fica abaixo dele
const [loudest] = rows.filter(({ group }) => group === 'música').sort((a, b) => b.most - a.most);
if (loudest) {
  const { most } = measure(recordEffect('jump', 0.25).sound),
    room = most - loudest.most;
  const [song, jump, below] = [loudest.most, most, room].map((value) => value.toFixed(1));
  console.log(`a música mais alta é ${loudest.name}, com força ${song}: ${below} abaixo do pulo (${jump})`);
  if (room < 0) faults.push(`${loudest.name} passa do pulo`);
}
if (rows.length && !faults.length)
  console.log(`nada estoura: o maior pico é ${Math.max(...rows.map(({ peak }) => peak)).toFixed(3)}`);
if (faults.length) console.log(`PROBLEMAS: ${faults.join('; ')}`);
process.exitCode = faults.length ? 1 : 0;
