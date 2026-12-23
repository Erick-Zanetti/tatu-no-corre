# Criar ou mudar uma fase

O `index.html` é montado a partir de `src/`: não edite o HTML, edite os arquivos de `src/` e rode `npm run build`.

Cada fase são dois arquivos:

| Arquivo | O que tem |
|---|---|
| `src/07b-NN-<id>.js` | o bioma (`BIOMA_<ID>`): cores, fundos, terra, enfeites, desenhos e engenhocas daquele lugar |
| `src/08c-NN-<id>.js` | a ficha (`FASE_<ID>`): o traçado, os itens e os três ovos secretos |

O nome deles entra em `src/order.json` (o bioma antes de `08a-mapas.js`, a ficha antes de `08d-fases.js`) e a ficha entra na lista `LEVELS`, em `src/08d-fases.js`.

Todos os arquivos viram um script só, então os nomes do topo são compartilhados. Os auxiliares de uma fase ficam dentro da função que cria o bioma: `const BIOMA_MATA = (() => { … })();`. Nomes de desenho, engenhoca e aviso levam o id da fase na frente (`mataTucano`).

## Medidas

A tela tem 640 × 324 px do jogo num monitor de 1920 px de largura e 390 de largura num celular de 390 px em pé. O desenho do tatu correndo tem 40 px de largura e uns 37 de altura. Para o teto ele conta 30 px (20 enrolado) e, para as paredes, 16 de largura.

| Movimento | Valor |
|---|---|
| corrida no plano | 250 px/s |
| rolagem ladeira abaixo | até 620 px/s |
| pulo cheio / curto | 97 px / 39 px de altura |
| degrau que ele sobe andando | 9 px |
| degrau para pular, no caminho principal | até 72 px (o limite dele é 98) |
| vão para pular correndo | até 130 px (o limite dele é 195) |
| passagem baixa, só enrolado | teto a 24–28 px do piso (de pé ele passa a partir de 30) |
| lugar de ficar em pé | teto a 44 px ou mais |
| escalar parede de `terra`, `areia` ou `madeira` | 104 px/s; `pedra` não dá |
| cipó | sobe a 128 px/s |
| nadar | 150 px/s |
| quebrar parede rachada e cupinzeiro | bola a 215 px/s ou mais, ou caindo de bola em cima |
| cavar terra fofa | parado em cima, 0,5 s de ↓ |

## A ficha

Alturas em px a partir de 0 (o chão da largada), crescendo para cima; `x` cresce para a direita. Um traçado é uma lista de `[x, altura, forma]`: sem forma é curva suave, `'r'` é rampa reta e `'d'`, degrau. Dois pontos no mesmo `x` fazem um paredão.

```js
const FASE_MATA = {
  id: 'mata', name: 'MATA DOS CIPÓS', line: 'FRASE CURTA DA LARGADA', biome: BIOMA_MATA,
  hour: 0,            // 0 dia, 1 entardecer, 2 noite, 3 amanhecer; pode ser quebrado ou [na largada, no abrigo]
  dark: 2,            // escuro das grutas, de 0 a 4
  kind: 'terra',      // material do chão: 'terra', 'pedra', 'areia' ou 'madeira'
  par: 50,            // tempo do selo LIGEIRO, em segundos
  gold: 34,           // tempo do selo de ouro: a rota gravada mais rápida precisa caber nele
  ground: [[0, 40], …, [9000, 60]],
  relief: [           // a ordem vale: o que vem depois fura ou preenche o que veio antes
    cave(teto, piso, { open, back, rough }),       // oco; open: a céu aberto
    block(topo, base, { kind, rough }),            // sólido: ilha, laje, pilar
    plug('id', 'roll', topo, base, { looks }),     // remendo que some: 'roll' (a bola quebra), 'dig' (cava), 'enter' (fachada), 'event' (aviso)
    ledge(x, y, largura, { to, skin }),            // plataforma fina, que se atravessa por baixo
  ],
  pools: [{ kind: 'water', x, width, level, flow }],          // 'water', 'lava', 'sand' ou 'mud'
  vines: [{ x, top, bottom, swing, period: 2.6 }],             // com swing, o cipó balança
  items: [thing('small', 1640), ...trail('pequi', 2140, 9, { step: 30 })],
  eggs: [{ name, hint, x, on, look, hatch: { name, frames } }, …],   // três
  start: { x: 400 }, exit: { x: 8300, y: 20 },
  fire: { from: -620, speed: 150, maxLead: 850 },
};
```

- `on` é a altura de onde se procura o chão, para baixo; `up`, quantos px acima dele.
- `speed` é a velocidade do fogo e `maxLead`, o mais longe que ele fica do tatu: é a folga para explorar. Os dois aceitam um número ou um traçado `[[x, valor], …]`, para apertar ou aliviar um trecho. Nos últimos 1.700 px antes do abrigo o jogo encolhe a folga sozinho.
- Um `sensor` com `id` acorda tudo o que tem `waits` igual e abre o `plug` `'event'` com esse nome.

As coisas prontas para `items` estão em `src/09a-entidades.js` e `src/09b-engenhocas.js`. Uma engenhoca nova entra pelo bioma, com `addGadgets`.

### Contas que decidem o jogo

Uma fuga fica gravada como a lista dos comandos apertados, e refazê-la tem de dar o mesmo resultado em qualquer navegador. `Math.sin`, `Math.cos`, `Math.exp`, `Math.hypot` e potências com expoente quebrado mudam na última casa de um navegador para outro. Tudo o que move o tatu, o fogo, os bichos e as engenhocas usa `Exact.sin`, `Exact.cos`, `Exact.exp` e `Exact.hypot` (`src/01-config.js`); desenho e som usam `Math` à vontade. O acaso do mundo sai de `roll`, só na criação. O teste `tests/contas.test.mjs` acusa quem esquece.

## O bioma

O formato completo está no topo de `src/07a-cenario.js`, e o modelo é o do Campo Aberto (`src/07b-01-campo.js`). `tones` troca cores da paleta por nome; `layers` são os fundos em paralaxe, pintados por código; `trims`, os enfeites que nascem sozinhos no chão e nas grutas; `shelter`, o desenho do abrigo.

Um lugar diferente dos outros, como o refúgio, usa também estes ganchos:

| Onde | Nome | O que faz |
|---|---|---|
| bioma | `air` | desenha o que flutua na frente de tudo: chuva, cinza, pólen |
| bioma | `over` | desenha por cima da luz: letras que a chuva e o escuro não podem apagar |
| bioma | `paintNext` | pinta, um por quadro, os desenhos grandes que não estão em `SPRITES`, antes de a fase abrir; devolve se ainda falta algum |
| ficha | `furnish(profile)` | devolve os itens que dependem do progresso de quem joga: os ninhos do refúgio, por exemplo |
| item | `tells` | o que aparece na tarja do alto para quem chega perto, devagar |
| item | `vista` | enquanto está ligada, a câmera abre para mostrar a paisagem |
| item | `seat` | onde o tatu se senta |
| item | `tune` | a música que toca enquanto o item existir: a festa do arraial, por exemplo |
| ovo | `hatch.habit` | como o filhote passeia no refúgio: `anda`, `salta`, `voa`, `paira` ou `nada`; sem ele, vale o jeito do bicho que está no nome |

Os desenhos grandes de `SPRITES` com o id da fase na frente do nome o jogo já pinta antes de ela abrir.

## O que faz uma fase boa

1. Dois caminhos completos, em alturas diferentes, que se separam e voltam a se juntar.
2. Uma mecânica que só ela tem, mostrada num lugar seguro antes de valer.
3. Fileiras de pequis marcam o caminho: elas são as setas do mapa.
4. De qualquer lugar em que se cai dá para voltar.
5. Nada cai em cima do tatu sem pelo menos 1 s de aviso.
6. Três ovos com descobertas diferentes, cada um com uma pista no cenário.

## Ferramentas

| Comando | Para quê |
|---|---|
| `node tools/checar.mjs <id>` | confere ficha, textos, cores, itens enterrados e tempo de quadro |
| `node tools/mapa.mjs <id> mapa.png` | desenha o mapa inteiro, com régua e as rotas do robô |
| `node tools/foto.mjs <id> <x>[:altura] --saida foto.png` | fotografa o jogo com o tatu naquele ponto |
| `node tools/robo.mjs <id> tudo` | um robô joga com a física de verdade e prova que a saída e cada ovo são possíveis |
| `node tools/robo.mjs <id> armadilhas` | procura lugares de onde não se sai |
| `node tools/folga.mjs <id>` | corre o fogo por cima das rotas gravadas e mostra a folga de quem é rápido e de quem não é, nos três modos; `--ajusta` procura os números |
| `node tools/gente.mjs <id> --modo 1` | um jogador simulado, que vê pouco à frente e erra, mostra onde a fase é injusta |
| `node tools/filme.mjs <id> ovo1 filme.png` | fotos da rota do robô |
| `node tools/video.mjs <id> ovo1 filme.gif` | a mesma rota em vídeo (usa o `ffmpeg`) |

As rotas que o robô grava em `out/rotas/` vão para `tests/rotas/`: os testes as refazem a cada mudança, e uma fase que deixou de ter solução quebra o `npm test`.
