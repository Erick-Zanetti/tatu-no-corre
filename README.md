# Tatu no Corre

Jogo de fuga em pixel art: um tatu-bola corre da queimada pelo Cerrado. É um único arquivo HTML, sem instalação, sem dependências e sem nada carregado de fora.

![Tela de título, com o tatu parado no campo](docs/titulo.png)

## Jogar

Baixe o [`index.html`](index.html) e abra no navegador.

| Tecla | Ação |
|---|---|
| `Espaço`, `↑` ou `W` | pula; segurar pula mais alto |
| `↓` ou `S` | rola no chão; no ar, desce mais rápido |
| `P` ou `Esc` | pausa |
| `R` | recomeça |
| `M` | liga e desliga o som |

No celular, os botões ficam na tela.

Tropeçar não acaba com a fuga: o tatu perde velocidade e o fogo chega mais perto. Rolar na descida dá embalo, e com embalo a bola quebra cupinzeiro.

| | |
|---|---|
| ![O tatu rola morro abaixo de dia](docs/dia.png) | ![O tatu pula duas emas ao entardecer](docs/entardecer.png) |
| ![O fogo chega perto do tatu à noite](docs/noite.png) | ![A toca, onde se troca a cor, o lenço e o chapéu](docs/toca.png) |

## O que tem

- Morros, barrancos e voçorocas sorteados a cada fuga
- Passarinhos, ovos, minhocas e pequis pelo caminho; o ovo de ema vale uma segunda chance
- 5 habilidades com 5 níveis cada, compradas com pequis
- 10 cores de casco, 10 peças de pescoço e 8 chapéus
- 12 conquistas
- 3 dificuldades, cada uma com o seu recorde
- Dia, entardecer, noite e amanhecer
- Efeitos e zabumba criados na hora com Web Audio

O progresso fica salvo no `localStorage` do navegador.

## Mexer no código

O jogo inteiro está no `index.html`, em 14 seções numeradas, com um mapa no topo do script. Velocidade, gravidade, fogo, dificuldade e volume ficam em `CONFIG`, na seção 1, cada número com o seu comentário.

## Testes

Regras, desenhos, telas e controles, só com o Node 24 ou mais novo:

```sh
npm test
```

Teclado, mouse, toque e tamanho da janela num navegador de verdade, sem janela e sem som:

```sh
npm install
npx playwright-core install chromium
npm run test:browser
```

O jogo foi testado no Chromium e no Firefox. Não foi testado no Safari nem num celular de verdade.
