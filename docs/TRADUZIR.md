# Traduzir o jogo

O jogo fala 25 línguas. O texto em português é a chave: no código está `say('COMEÇAR')`, e cada língua diz como se escreve `COMEÇAR`. Um texto que uma língua não tem aparece em português.

| Arquivo | O que tem |
|---|---|
| `linguas/<código>.json` | a tradução: é aqui que se mexe. `name` é o nome da língua, como aparece no menu; `texts`, os textos |
| `src/04c-<código>.js` | a mesma tradução em código, gerada: não edite |
| `src/04b-idiomas.js` | a escolha da língua, os plurais e as minúsculas |
| `src/04-fonte.js`, `src/04a-alfabetos.js` | a letra do jogo, desenhada ponto a ponto, só com maiúsculas: latina, grega e cirílica |
| `src/04d-letras-asia.js` | as letras do japonês, do coreano e do chinês, geradas |

## Corrigir ou completar uma língua

1. `node tools/lingua.mjs mostra fr` põe cada tradução ao lado do português e do inglês.
2. Edite `linguas/fr.json`.
3. `node tools/lingua.mjs grava fr` confere e escreve `src/04c-fr.js`. Ele diz o que falta, o que sobra, o que ficou comprido e a letra que não tem desenho.
4. `npm run build`, e olhe as telas: `node tools/menu.mjs title map skills --lingua fr --saida telas.png`.

## Regras dos textos

- Texto que aparece desenhado vai todo em maiúsculas. O que está em escrita normal só é falado pelo leitor de tela.
- `{n}`, `{name}` e os outros nomes entre chaves são trocados pelo jogo: ficam como estão, no lugar em que a frase pedir.
- Texto com `{n}` pode ter uma forma para cada plural da língua: `{ "one": "{n} ŒUF", "other": "{n} ŒUFS" }`.
- Antes de `!`, `?`, `:` e `;`, o francês usa o espaço que não quebra (`\u00a0`).
- O nome do jogo, `HI` e `???` não se traduzem.
- As dicas ensinam um comando: comece pelo verbo e não gaste letra.

## Uma língua nova

1. Crie `linguas/<código>.json` com `{ "name": "…", "texts": {} }`; `node tools/lingua.mjs falta <código>` lista os textos.
2. Ponha `04c-<código>.js` em `src/order.json`, ao lado das outras.
3. Uma letra que falta se desenha em `src/04a-alfabetos.js`. O jogo não desenha escrita da direita para a esquerda nem letra que muda de forma conforme a vizinha.
4. As letras do japonês, do coreano e do chinês vêm da Fusion Pixel Font (SIL Open Font License 1.1); `node tools/letras-asia.mjs --confere` diz se falta alguma, e `node tools/letras-asia.mjs <pasta com os .bdf de 12 px, proportional>` recorta só as usadas e escreve `src/04d-letras-asia.js`.
5. `npm test` refaz todas as telas em cada língua e acusa texto que transborda, letra sem desenho e plural que falta.
