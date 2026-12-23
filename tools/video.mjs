// Grava um vídeo ou GIF do robô jogando uma fase, sem navegador e sem som. Precisa do ffmpeg e da rota salva pelo robô (tools/robo.mjs).
//   node tools/video.mjs <fase> <saida|ovo1|ovo2|ovo3|caminho> [saída.gif|.mp4] [--de 0] [--ate 8] [--fps 20] [--tela desktop] [--vestir '{"neck":"arara"}']
import { spawn } from 'node:child_process';
import { readFileSync, statSync } from 'node:fs';
import { open, routeFile } from './cam.mjs';
const args = process.argv.slice(2),
  option = (name, value) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? value : args[at + 1];
  },
  [id, target = 'saida', given] = args.filter((a, i) => !a.startsWith('--') && !args[i - 1]?.startsWith('--'));
const root = new URL('../', import.meta.url).pathname;
const { mode, seed, route } = JSON.parse(readFileSync(routeFile(id, target), 'utf8')),
  out = given ?? `out/${id}-${target}.gif`,
  fps = Number(option('fps', 20)),
  from = Number(option('de', 0)),
  to = Number(option('ate', 8)),
  steps = Math.round(120 / fps);
const c = open(option('tela', 'desktop'), { seed }),
  level = c.run(`STAGES.findIndex(({ id }) => id === '${id}')`),
  look = option('vestir', '{}');
c.run(
  `globalThis.__now = () => 0; ${readFileSync(`${root}tools/robo-dentro.js`, 'utf8')} game = { ...game, profile: { ...game.profile, mode: MODES[${mode}].id, wearing: { ...game.profile.wearing, ...${look} } } }; game = { ...startRun(game, view, ${level}), opens: true }; syncScenery(); while (paintNextPicture(game.world.level.biome)); globalThis.__list = ROBO.inputs(${JSON.stringify(route)}); globalThis.__at = 0;`,
);
const pass = (count) =>
  c.run(
    `for (let i = 0; i < ${count}; i++) { __clock += 1 / 120; const { game: next, events } = stepGame(game, __list[__at++] ?? { ...STILL }, view, 1 / 120); game = next; events.forEach(react); }`,
  );
pass(Math.round(from * 120));
const first = c.shot(),
  isGif = out.endsWith('.gif'),
  size = `${first.width}x${first.height}`;
const encode = isGif
  ? [
      '-filter_complex',
      `split[a][b];[a]palettegen=max_colors=${option('cores', 128)}:stats_mode=diff[p];[b][p]paletteuse=dither=none:diff_mode=rectangle`,
      '-loop',
      '0',
    ]
  : ['-vf', 'scale=iw*2:ih*2:flags=neighbor,crop=trunc(iw/2)*2:trunc(ih/2)*2', '-pix_fmt', 'yuv420p', '-crf', '18'];
const ffmpeg = spawn(
  'ffmpeg',
  [
    '-y',
    '-loglevel',
    'error',
    '-threads',
    '2',
    '-f',
    'rawvideo',
    '-pixel_format',
    'rgba',
    '-video_size',
    size,
    '-framerate',
    String(fps),
    '-i',
    '-',
    ...encode,
    out,
  ],
  { stdio: ['pipe', 'inherit', 'inherit'] },
);
const write = (shot) =>
  new Promise((done) => {
    if (ffmpeg.stdin.write(Buffer.from(shot.data.buffer, shot.data.byteOffset, shot.data.length))) done();
    else ffmpeg.stdin.once('drain', done);
  });
let frames = 0;
for (let t = from; t < to; t += 1 / fps) {
  await write(c.shot());
  frames++;
  pass(steps);
}
ffmpeg.stdin.end();
await new Promise((done, fail) =>
  ffmpeg.on('close', (code) => (code ? fail(new Error(`ffmpeg saiu com ${code}`)) : done())),
);
console.log(`${out}: ${frames} quadros de ${size}, ${(statSync(out).size / 1048576).toFixed(1)} MB`);
