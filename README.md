# Tatu no Corre

Jogo de fuga e exploração em pixel art: um tatu-bola atravessa o Cerrado com a queimada atrás dele e salva os ovos escondidos pelo caminho. É um único arquivo HTML, sem instalação, sem dependências e sem nada carregado de fora.

![O tatu corre por fases do Cerrado com o fogo atrás](docs/fuga.gif)

## Jogar

Baixe o [`index.html`](index.html) e abra no navegador.

| Tecla | Controle | Ação |
|---|---|---|
| `←` `→` ou `A` `D` | direcional | anda para os dois lados; contra um barranco, escala |
| `Espaço`, `↑` ou `W` | A | pula; segurar pula mais alto, e sobe o cipó; na água, é uma braçada |
| `↓` ou `S` | B, X ou gatilho | rola; no ar, desce mais rápido; parado, cava; na água, mergulha |
| `P` ou `Esc` | Start | pausa |
| `R` | Y | recomeça a fase |
| `M` | | liga e desliga o som |
| `F` | | entra e sai da tela cheia |

No celular, os botões ficam na tela.

O fogo só parte quando o tatu anda. Tropeçar não acaba com a fuga: ele perde velocidade e o fogo chega mais perto. Enrolado e veloz, quebra parede rachada e cupinzeiro.

## A viagem

Cada fase tem mapa próprio, mais de um caminho até o abrigo e três ovos secretos. Uma termina, a próxima abre, e é o jogador que escolhe quando seguir.

| | Fase | O que ela tem |
|---|---|---|
| 1 | Campo Aberto | morros, galerias de tatu e cupinzeiros |
| 2 | Mata dos Cipós | caminho pelas copas ou pelo chão, cipós que balançam |
| 3 | Vereda Alagada | nado, mergulho, casas de palafita e jacarés que dão carona |
| 4 | Serra das Duas Trilhas | por cima das nuvens ou por dentro da montanha |
| 5 | Gruta dos Cristais | escuro, cristais que acendem e colunas de pedra |
| 6 | Cânion das Cachoeiras | bruma que leva para o alto, pontes e arcos |
| 7 | Dunas e Fervedouros | embalo de crista em crista, areia movediça e nascentes que lançam para cima |
| 8 | Noite do Meteoro | cupinzeiros que brilham e um céu para não perder de vista |
| 9 | A Queimada Grande | a fazenda em chamas: telhados, pontes que caem e bichos em fuga |
| 10 | O Vulcão | lava, pedras que boiam e basalto |
| | O Refúgio | o fim da viagem, onde vivem os filhotes que o jogador salvou |

E há três fases que não estão no mapa.

| | |
|---|---|
| ![A Serra das Duas Trilhas, acima das nuvens](docs/serra.png) | ![A Gruta dos Cristais](docs/gruta.png) |
| ![A Vereda Alagada ao entardecer](docs/vereda.png) | ![A Queimada Grande](docs/queimada.png) |
| ![A Noite do Meteoro](docs/meteoro.png) | ![O Vulcão](docs/vulcao.png) |

## O que mais tem

- 39 ovos secretos, cada um com um filhote próprio, um álbum e pistas para achar
- 3 modos: Brisa, Ventania e Redemoinho
- 3 selos por fase: chegar rápido, chegar sem tropeçar e salvar os três ovos. O primeiro vira ouro num tempo mais curto
- 5 habilidades com 5 níveis, 12 cores de casco, 10 peças de pescoço e 10 chapéus, quase tudo comprado com os pequis do caminho
- 16 conquistas
- A fase do dia: com três fases completas, uma delas paga os pequis em dobro, uma vez por dia
- O fantasma da melhor fuga de cada fase, e a placa com as melhores por pontos e por tempo
- O mundo ao avesso: depois do refúgio, todas as fases podem ser jogadas espelhadas
- 25 línguas, na do navegador ou na que o jogador escolher
- Teclado, mouse, toque e controle
- Sons, ambiente e música de cada lugar criados na hora com Web Audio
- Opções de volume, tremor da tela, clarões, dicas e fantasma, e um botão para apagar o progresso

O progresso fica salvo no `localStorage` do navegador, e o jogo não se conecta a nada.

## Mexer no código

O `index.html` é montado a partir de `src/`, na ordem de `src/order.json`. Edite `src/` e monte de novo:

```sh
npm run build
```

Para mudar velocidade, pulo, fogo, preços ou volume, comece por `src/01-config.js`: cada número tem o seu comentário. [Criar ou mudar uma fase](docs/CRIAR-FASE.md) e [traduzir o jogo](docs/TRADUZIR.md) têm guia próprio.

## Testes

Só com o Node 24 ou mais novo:

```sh
npm test
```

Um robô refaz, com a física do jogo, partidas gravadas de todas as fases, e prova que cada saída e cada ovo são possíveis. Outros testes refazem as telas nas 25 línguas e conferem se nenhum texto sai do lugar.

Teclado, mouse, toque, controle e tamanho da janela num navegador de verdade, sem janela e sem som:

```sh
npm install
npx playwright-core install chromium
npm run test:browser
```

O jogo foi testado no Chromium e no Firefox. Não foi testado no Safari nem num celular de verdade.

## Letras de terceiros

As letras do japonês, do coreano e do chinês vêm da Fusion Pixel Font, sob a SIL Open Font License 1.1. Os avisos estão em [`LICENCAS.txt`](LICENCAS.txt). O resto, desenho, som, música e letra latina, grega e cirílica, foi feito para este jogo.
