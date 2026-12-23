// Fotografa as telas de fora da fuga, com o fundo e tudo.
//   node tools/menu.mjs <tela do jogo>... [--tela desktop] [--lingua pt] [--saida out/menu.png] [--perfil '{ "pequis": 240 }'] [--ui '{ "skill": "nose" }'] [--colunas 2]
// As telas do jogo: title, map, skills, outfits, album, trophies
import { open, sheet, SCREENS } from './cam.mjs';
const args = process.argv.slice(2),
  option = (name, value) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? value : args[at + 1];
  };
const names = args.filter((a, i) => !a.startsWith('--') && !(args[i - 1] ?? '').startsWith('--')),
  saida = option('saida', 'out/menu.png'),
  device = option('tela', 'desktop');
const shots = names.map((name) => {
  const c = open(device, { menu: name });
  c.run(`speak('${option('lingua', 'pt')}')`);
  c.run(
    `game = { ...game, stateTime: 9, profile: { ...game.profile, pequis: 240, skills: { pace: 5, nose: 2 }, ...${option('perfil', '{}')} }, ui: { ...game.ui, ...${option('ui', '{}')} } }; __clock = 1.3; syncScenery(); while (paintNextPicture(game.world.level.biome));`,
  );
  c.pass(1.2);
  return c.shot();
});
const { width, height } = sheet(saida, shots, { columns: Number(option('colunas', 2)), zoom: 1 }) ?? {};
console.log(`${saida}: ${shots.length} fotos em ${device}`, width ?? '', height ?? '');
