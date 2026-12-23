/* =====================================================================================================
   BIOMA DA NOITE DO METEORO: a cidade por baixo. As galerias dos cupins têm jardins de fungo aceso, que eles plantam de verdade, a
   câmara da rainha e as raízes do Cerrado, que descem com luz na ponta
   ===================================================================================================== */

const METEORO_SUBSOLO = (() => {
  const { Math } = globalThis; // atalho para os laços que pintam ponto por ponto
  const { cloudAt, ramp } = METEORO_PAISAGEM, { glowAround } = METEORO_VIDA;
  const WALL = [COLOR.soilDeep, COLOR.moundDark, COLOR.mound, COLOR.moundLight];

  // Oco oval na parede, com a beirada de barro grossa. "fill" pinta o lado de dentro: recebe x, y e a distância do meio, de 0 a 1
  const paintHollow = (brush, fill) => {
    const { width, height } = brush, [middleX, middleY] = [width / 2, height / 2], [turn, twist] = [brush.random() * 6, brush.random() * 6];
    for (let x = 0; x < width; x++) for (let y = 0; y < height; y++) {
      const across = (x + 0.5 - middleX) / middleX, down = (y + 0.5 - middleY) / middleY, angle = Math.atan2(down, across);
      const far = Math.sqrt(across * across + down * down) + Math.sin(angle * 2 + turn) * 0.06 + Math.sin(angle * 3 + twist) * 0.05;
      if (far > 0.9) continue;
      const rim = 0.76, light = across * 0.6 + down * 0.9; // a beirada de baixo pega a luz que sai do jardim
      if (far > rim) brush.put(x, y, ramp(x, y, 1.2 + light * 1.1 - (far - rim) * 9, WALL, 0.6));
      else brush.put(x, y, fill(x, y, far / rim) || COLOR.burrow);
    }
  };

  // Jardim de fungo: um favo enrugado, como um cérebro, com bolinhas de luz nas dobras
  const paintGarden = (brush) => {
    const { width, height } = brush, folds = [COLOR.leafDark, COLOR.extra14, COLOR.extra15, COLOR.extra16];
    paintHollow(brush, (x, y, far) => {
      const lobe = Math.abs(((x + 200) % (width / 3)) - width / 6) / (width / 6), top = height * (0.3 + lobe * lobe * 0.2);
      if (y < top || far > 0.96) return 0;
      const wrinkle = Math.sin(cloudAt(x * 1.3 + width, y * 1.5) * 34), level = 1.6 + wrinkle * 1.1 - (y - top) / height * 1.6;
      return y < top + 1.5 ? COLOR.leafLight : ramp(x, y, level, folds, 0.4);
    });
    for (let i = 0; i < width * 0.36; i++) { // as bolinhas
      const x = width * (0.18 + brush.random() * 0.64), y = height * (0.42 + brush.random() * 0.34);
      brush.put(x, y, COLOR.glowCore); brush.put(x + 1, y, COLOR.glow); brush.put(x, y + 1, COLOR.glow);
    }
  };

  // --- A câmara da rainha ---------------------------------------------------------------------------------------------------
  // Ela é do tamanho de um tatu, não sai do lugar há vinte anos e tem coroa de cogumelo. Em volta, a corte

  // Operária, de cinco pontos: barriga clara, cintura, cabeça e as patinhas
  const WORKER = [
    [0, 0, 'birdCream'], [1, 0, 'birdCream'], [1, -1, 'birdCream'], [2, 0, 'ticoLight'], [3, 0, 'tico'], [4, 0, 'ticoLight'],
    [0, 1, 'tico'], [2, 1, 'tico'], [4, 1, 'tico'],
  ];
  const paintWorker = (brush, x, y, side) => WORKER.forEach(([dx, dy, name]) => brush.put(x + dx * side, y + dy, COLOR[name]));
  const SKIN = [COLOR.tamandua, COLOR.ticoLight, COLOR.birdCream];
  const paintQueen = (moment) => (brush) => {
    const { width, height } = brush, floor = height - 17, breath = moment ? 1 : 0, dice = createDice(3);
    paintHollow(brush, (x, y, far) => {
      if (y > floor) return far > 0.97 ? 0 : (x * 3 + y * 5) % 11 < 2 ? COLOR.mound : COLOR.moundDark;
      return Math.abs(cloudAt(x * 0.8, y * 0.6 + 40) - 0.42) < 0.012 ? COLOR.moundDark : 0; // galeriazinhas na parede
    });
    const [headX, bodyX, bodyY] = [width * 0.76, width * 0.45, floor - 17];
    for (let i = -52; i <= 52; i++) { // o corpo: uma bolsa clara com cintas escuras
      const share = i / 52, round = Math.sqrt(Math.max(0, 1 - Math.abs(share) ** 2.6)) * (0.86 - share * 0.14);
      const half = (17 + breath * 0.8) * round + Math.sin(i * 0.36) * 0.8;
      const isBand = (i + 60) % 13 < 3;
      for (let k = -half; k <= half; k++) {
        const x = bodyX + i, y = bodyY + k + 2, light = 1.7 - (k / half) * 1.1 + share * 0.3;
        const isPlate = isBand && k < half * 0.35, plate = k < -half * 0.5 ? COLOR.tamandua : COLOR.tamanduaDark;
        brush.put(x, y, isPlate ? plate : ramp(x, y, light, SKIN, 0.5));
      }
    }
    brush.oval(headX - 6, bodyY + 6, 8, 7, (distance, across, down) => (across - down > 0.4 ? COLOR.tico : COLOR.ticoDark)); // tórax
    brush.oval(headX + 5, bodyY + 4, 7, 6.4, (distance, across, down) => (across - down > 0.2 ? COLOR.ticoLight : COLOR.tico)); // cabeça
    brush.put(headX + 8, bodyY + 3, COLOR.ink); brush.put(headX + 8, bodyY + 2, COLOR.ink); brush.put(headX + 9, bodyY + 2, COLOR.white);
    for (const side of [-1, 1]) { // antenas e pernas
      const antenna = [[headX + 9, bodyY - 1], [headX + 14, bodyY - 5 - side * 2 + breath], [headX + 19, bodyY - 4 - side * 3]];
      brush.limb(antenna, 1, 1, COLOR.ticoLight);
      brush.limb([[headX - 6 + side * 4, bodyY + 11], [headX - 6 + side * 7, floor]], 2, 1, COLOR.tico, COLOR.ticoDark);
    }
    for (const [across, high] of [[-4, 4], [0, 7], [4, 4]]) { // coroa de cogumelinhos
      for (let k = 0; k < high; k++) brush.put(headX + 4 + across, bodyY - 3 - k, COLOR.leafLight);
      for (let i = -1; i <= 1; i++) brush.put(headX + 4 + across + i, bodyY - 3 - high, i ? COLOR.glow : COLOR.glowCore);
    }
    for (let i = 0; i < 9; i++) { // a corte: umas trazem comida, outras fazem cafuné
      const onTop = i < 3, x = onTop ? bodyX - 26 + i * 24 : 28 + i * (width - 70) / 9 + dice.randomInt(8);
      paintWorker(brush, x + (moment ? (i % 2 ? 1 : -1) : 0), onTop ? bodyY - 15 - breath : floor - 1 + (i % 3) * 3, i % 2 ? 1 : -1);
    }
  };

  // Cortina de raízes finas, que balançam devagar com uma gota de luz na ponta. Penduradas pela linha de cima
  const paintCurtain = (moment) => (brush) => {
    const { width, height } = brush, dice = createDice(29);
    for (let i = 0, x = 5; x < width - 5; i++, x += 4 + dice.randomInt(6)) {
      const share = Math.sin((x / width) * Math.PI), tall = height * (0.28 + share * 0.5 + dice.random() * 0.2);
      const phase = i * 1.3 + moment * (Math.PI / 2);
      const thick = dice.chance(0.3) ? 2 : 1, isLit = dice.chance(0.6);
      for (let k = 0; k < tall; k++) {
        const column = x + Math.sin(k * 0.12 + i) * 2 + Math.sin(phase) * (k / tall) ** 2 * 2.4, near = tall - k;
        for (let j = 0, wide = k < tall * 0.5 ? thick + 1 : thick; j < wide; j++) {
          brush.put(column + j, k, j || thick < 2 ? COLOR.logLight : COLOR.log);
        }
        if (near < 10 && isLit) brush.put(column, k, near < 4 ? COLOR.glowCore : COLOR.glow);
      }
    }
  };

  const frames = (name, count, painter, [width, height], seed) => Object.fromEntries(
    Array.from({ length: count }, (_, i) => [`${name}${i + 1}`, drawing(width, height, painter(i), seed)]),
  );
  addSprites({
    meteoroJardimA: drawing(112, 78, paintGarden, 4), meteoroJardimB: drawing(82, 54, paintGarden, 9),
    meteoroJardimC: drawing(58, 42, paintGarden, 15),
    ...frames('meteoroRainha', 2, paintQueen, [186, 86], 2), ...frames('meteoroCortina', 4, paintCurtain, [118, 40], 7),
  });

  const gadgets = {
    // Um desses lugares, na parede do fundo, com a luz que ele dá. "up" é a altura do meio dele acima do chão
    meteoroCamara: {
      create: ({ x, on, up, frames: names, rate = 0, reach = 70 }, ground) => {
        const { width, height: tall } = SPRITES[names[0]];
        return { x: x - width / 2, width, tall, height: standHeight(ground, { x, on, up }), frames: names, rate, reach };
      },
      draw: (frame, { x, width, tall, height, frames: names, rate, reach }, { lens, time }) => {
        const sprite = SPRITES[names[Math.floor(time * rate) % names.length]], middle = lens.column(x + width / 2), row = lens.row(height);
        const glow = reach * (1 + Math.sin(time * 1.4 + x) * 0.05);
        shine(frame, middle, row, glow); glowAround(frame, middle, row, glow, TINT.water, 0.34);
        frame.blit(sprite, lens.column(x), row - (tall >> 1));
      },
    },
  };

  return { gadgets };
})();
