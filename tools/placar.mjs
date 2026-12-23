// Fotografa a placa das melhores fugas, sem servidor ou com respostas de mentira.
//   node tools/placar.mjs [--telas desktop,retrato,...] [--lingua pt] [--lista cheia|vazia|mundo|espera|rede] [--saida out/placar.png] [--colunas 2]
import { readFileSync } from 'node:fs';
import { open, sheet } from './cam.mjs';
const args = process.argv.slice(2),
  option = (name, value) => {
    const at = args.indexOf(`--${name}`);
    return at < 0 ? value : args[at + 1];
  };
const list = option('lista', 'cheia'),
  isOnline = ['mundo', 'espera', 'rede'].includes(list),
  by = option('por', 'points');
const NAMES = [
    'MANDACARU',
    'ZÉ DO PEQUI',
    'NINA',
    'TATUZÃO',
    'GAMBÁ_77',
    'LUA',
    'BOITATÁ',
    'CAJU.99',
    'SERIEMA',
    'WWWWWWWWWWWW',
    'IPÊ',
    'JACU',
  ],
  LANDS = ['BR', 'BR', 'PT', 'AR', 'JP', 'US', 'BR', 'CL', 'DE', 'BR', 'FR', 'MX'];
const source = JSON.parse(readFileSync(new URL('../src/order.json', import.meta.url), 'utf8'))
  .map((name) => readFileSync(new URL(`../src/${name}`, import.meta.url), 'utf8'))
  .join('')
  .replace("ranking: { url: '' }", `ranking: { url: '${isOnline ? 'http://ranking' : ''}' }`);
const sign = option('placa', 'ranking');
const shots = option('telas', 'desktop,notebook,janela,retrato,sepe,paisagem')
  .split(',')
  .map((device) => {
    const c = open(device, { menu: 'map', source });
    c.run(
      `speak('${option('lingua', 'pt')}'); game = { ...game, stateTime: 9, profile: { ...game.profile, levels: Object.fromEntries(LEVELS.map(({ id }) => [id, { ...NEW_LEVEL, done: 1, best: 812, time: 512 }])) } };`,
    );
    c.pass(1.2);
    if (option('mapa', '') !== '') return c.shot();
    c.run(`{ const now = Date.UTC(2026, 11, 23, 15), day = 86400000; let book = {}; for (let i = 0; i < ${list === 'vazia' ? 0 : 14}; i++) book = noteRun(book, 'campo', { score: 912 - i * 37, time: 401 + ((i * 7) % 11) * 13, mode: MODES[i % 3].id, plain: i % 2 === 0, at: now - i * day * 1.7 });
    game = { ...game, book, tuning: '${sign}', player: ${option('jogador', '') ? `{ id: 7, key: 'k', name: '${option('jogador', '')}', country: 'BR' }` : 'null'}, ranking: { ...NEW_BOARD, typed: '${option('letras', '')}', note: ${option('aviso', '') ? `'${option('aviso', '')}'` : 'null'}, now, latest: now - day * 3.4, by: '${by}', place: '${isOnline ? 'world' : 'mine'}' } }; }`);
    if (isOnline) {
      const rows = NAMES.map((name, i) => ({
        rank: i + 1,
        name,
        country: LANDS[i],
        score: 1204 - i * 41,
        time: 372 + i * 17,
        mode: ['redemoinho', 'ventania', 'brisa'][i % 3],
        isMine: i === 6,
        run: i,
      }));
      c.run(
        `game = { ...game, ranking: { ...game.ranking, list: ${list === 'espera' ? 'null' : list === 'rede' ? "{ error: 'rede' }" : JSON.stringify({ rows, total: 1234 })} } };`,
      );
    }
    return c.shot();
  });
sheet(option('saida', 'out/placar.png'), shots, { columns: Number(option('colunas', 2)), zoom: 1 });
