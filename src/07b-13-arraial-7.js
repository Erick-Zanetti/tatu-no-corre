/* =====================================================================================================
   AS LUZES DO ARRAIAL: os balõezinhos e o fogo que eles levam aos morros, os rojões que mudam o clima da cena, e a ficha do
   bioma, que junta o que está nos outros arquivos
   ===================================================================================================== */

const BIOMA_ARRAIAL = (() => {
  const { abs, floor, max, min, round, sin } = Math;
  const { rnd, lazy, RED, GOLD, CREAM, SPARKS, paintBalloon, drawBurst, drawClimb, flareForce, farFlares } = ENGENHOCAS_ARRAIAL;
  const { lateness, castLights, groundRows } = ENGENHOCAS_ARRAIAL, { crest, ...scenery } = CENARIO_ARRAIAL;

  // --- O horizonte --------------------------------------------------------------------------------------------

  // Um plano do fundo na tela deste quadro: o desenho dele, quanto já andou para o lado e a linha em que começa
  const planeOf = ({ view, world, lens, biome }, name) => {
    const { parallax, climb, top, liftShare } = biome.layers.find((layer) => layer.name === name);
    return {
      picture: pictureOf(biome, name), scroll: floor(lens.left * parallax),
      firstRow: view.groundY - top - round(liftFor(view.groundY) * liftShare) + round(world.camera.y * climb), top,
    };
  };
  // Folha para o que está nas colinas: os quintais e a roça, que ficam mais perto, tapam o que se pinta nela
  const behindYards = (frame, stage) => {
    const planes = ['quintais', 'roca'].map((name) => planeOf(stage, name)).filter(({ picture }) => picture);
    const isHidden = (x, y) => planes.some(({ picture, scroll, firstRow }) => {
      const row = y - firstRow;
      return row >= picture.height || (row >= 0 && picture.get(wrap(x + scroll, picture.width), row) > 0);
    });
    const set = (x, y, color) => { if (!isHidden(x, y)) frame.set(x, y, color); };
    return { width: frame.width, height: frame.height, set };
  };

  const TINY = [[RED, GOLD], [GOLD, RED], [RED, CREAM]].map((families) => lazy(drawing(12, 15, paintBalloon(families))));

  // Durante a festa eles sobem, bonitos, e somem no alto. Depois da queda do balão grande ninguém solta mais: [lugar na largura da
  // tela, segundos que leva para sumir, desenho]
  const RISERS = [[0.1, 19, 0], [0.36, 23, 1], [0.62, 21, 2], [0.86, 26, 0], [0.5, 31, 1]];
  const drawRisers = (frame, stage, hills, fallenAt) => RISERS.forEach(([across, long, look], n) => {
    const { time, lens } = stage, along = wrap(time / long + rnd(n, 41), 1);
    if (time - along * long > fallenAt) return;
    const drift = along * 70 - lens.left * 0.05 + sin(time * 0.7 + n * 2) * 5, from = hills.firstRow + hills.top - 84;
    frame.blit(TINY[look](), round(wrap(across * frame.width + drift, frame.width + 60) - 30), round(lerp(from, -20, along)));
  });

  // Os que estavam no alto caem em chamas, um por um, e cada um acende uma colina: [coluna no desenho delas, quantos segundos depois da
  // queda ele chega, largura do fogo, desenho]
  const LANDINGS = [
    [492, 4, 34, 0], [724, 8.5, 42, 1], [968, 12, 38, 2], [1078, 16, 58, 0], [400, 7, 30, 1], [1150, 20, 40, 2], [806, 14, 30, 0],
  ];
  const FALL_TIME = 7, SPREAD_TIME = 6;

  // Balãozinho que cai, com "share" de 0 a 1 do caminho, e o fio de fumaça que deixa
  const drawFaller = (frame, far, { x, y, look, time, n }) => {
    for (let k = 3; k < 64; k++) {
      const drift = sin(k * 0.16 + time * 0.9 + n) * k * 0.09, wide = 1 + (k >> 5);
      for (let i = 0; i < wide; i++) {
        if ((k * 5 + i * 3) % 7 > k / 14) {
          far.set(round(x + k * 0.55 + drift + i), round(y - 10 - k * 0.95), k < 26 ? COLOR.smokeLight : COLOR.smoke);
        }
      }
    }
    const picture = TINY[look](), left = round(x) - 6, top = round(y) - 14;
    for (let j = 0; j < picture.height; j++) for (let i = 0; i < picture.width; i++) {
      const color = picture.get(i, j); if (color) far.set(left + i, top + j, color);
    }
    drawBlaze(far, left + 1, 10, 11, time * 1.3 + n, () => top + 7);
  };

  // O fogo na crista da colina, que se espalha: o clarão na encosta, a fumaça que o vento leva e as labaredas, miúdas de tão longe
  const drawHillFire = (far, { x, rowOf, half, time, n }) => {
    for (let i = -half - 10; i <= half + 10; i++) for (let k = 1; k < 13; k++) {
      const glow = 1 - k / 13 - max(0, abs(i) - half) / 12;
      if (glow * 14 > BAYER[(k & 3) * 4 + (i & 3)]) far.set(x + i, rowOf(i) + k, k < 3 ? COLOR.smokeGlow : COLOR.fireDark);
    }
    const tall = 30 + half * 2, foot = rowOf(0) - 4;
    for (let k = 0; k < tall; k++) {
      const middle = x + k * 0.4 + sin(k * 0.11 - time * 0.8 + n) * k * 0.08, wide = half * 0.5 + k * 0.12, thin = 13 * (1 - k / tall);
      for (let i = round(-wide); i <= wide; i++) {
        const column = round(middle + i), row = foot - k;
        if (thin * (1 - (i / wide) ** 2 * 0.6) > BAYER[(row & 3) * 4 + (column & 3)]) {
          far.set(column, row, k < 9 ? COLOR.smokeGlow : i > 0 ? COLOR.smokeLight : COLOR.smoke);
        }
      }
    }
    drawBlaze(far, x - half, half * 2, 7 + half * 0.35, time * 0.8 + n * 3, (i) => rowOf(i - half) + 1);
  };

  const drawFalls = (frame, stage, hills, since) => {
    const far = behindYards(frame, stage), { time } = stage, { width } = scenery.layers.find(({ name }) => name === 'colinas');
    const crestRow = (column) => hills.firstRow + hills.top - round(crest[wrap(column, width)]);
    LANDINGS.forEach(([spot, arrives, wide, look], n) => {
      const late = since - arrives, x = wrap(spot - hills.scroll + 200, width) - 200;
      if (late < -FALL_TIME || x > frame.width + 90) return;
      if (late < 0) {
        const left = -late / FALL_TIME; // quanto falta do caminho
        drawFaller(frame, far, { x: x - left * 80 + sin(time + n) * left * 7, y: lerp(crestRow(spot), -10, left ** 0.8), look, time, n });
        return;
      }
      const half = round(3 + (wide / 2 - 3) * min(1, late / SPREAD_TIME));
      drawHillFire(far, { x, rowOf: (i) => crestRow(spot + i), half, time, n });
    });
  };

  // --- Os rojões ----------------------------------------------------------------------------------------------

  // Todos os estouros acesos agora perto da tela
  const flaresOf = (stage) => {
    const late = lateness(stage);
    const flares = stage.world.items.flatMap((item) => item.flares ?? NOTHING);
    return (late ? flares.map((flare) => ({ ...flare, age: flare.age + late })) : flares).filter(({ age }) => age >= 0);
  };

  const drawSky = (frame, stage) => {
    const { time, world, lens } = stage, hills = planeOf(stage, 'colinas'), fellAt = world.signals['arraial-queda'];
    const since = fellAt === undefined ? -Infinity : world.time - fellAt;
    drawRisers(frame, stage, hills, fellAt === undefined ? Infinity : time - since);
    drawFalls(frame, stage, hills, since);
    const rowAt = (altitude) => hills.firstRow + hills.top - altitude;
    for (const { age, share, seat, high, ...look } of farFlares(time)) { // os rojões da vila vizinha
      const x = round(seat * frame.width);
      if (age < 0) drawClimb(frame, x, rowAt(92), high - 92, share, look.tone, time);
      else drawBurst(frame, x, rowAt(high), { age, ...look });
    }
    for (const { x, y, ...look } of flaresOf(stage)) drawBurst(frame, lens.column(x), lens.row(y), look);
  };

  // O clarão de cada estouro tinge tudo o que está perto dele, até o chão. Os do pavio entram pelas telhas do depósito até "deep"
  const drawGlare = (frame, stage) => {
    if (REDUCED_MOTION) return;
    const { lens, time } = stage, all = flaresOf(stage), hills = planeOf(stage, 'colinas');
    const lightOf = ({ x, y, age, tone, size }) => ({
      x: lens.column(x), y: max(-40, lens.row(y)), radius: 210 + size * 1.6, tint: SPARKS[tone].tint, force: flareForce(age) * 0.8,
    });
    const farLightOf = ({ age, tone, seat, high }) => ({
      x: round(seat * frame.width), y: hills.firstRow + hills.top - high,
      radius: 150, tint: SPARKS[tone].tint, force: flareForce(age) * 0.4,
    });
    const outside = all.filter(({ deep }) => deep === undefined), inside = all.filter(({ deep }) => deep !== undefined);
    castLights(frame, [...farFlares(time).map(farLightOf), ...outside.map(lightOf)], groundRows(stage));
    if (inside.length) castLights(frame, inside.map(lightOf), () => lens.row(inside[0].deep));
  };

  // O fogo daqui comeu a caixa de rojões: da labareda pulam estourinhos de todas as cores, um a cada "POPPING" segundos
  const POPPING = 0.4;
  const drawPartyFire = (frame, scene) => {
    drawFire(frame, scene);
    const { time, edge, groundAt } = scene, turn = floor(time / POPPING);
    for (let n = turn - 3; n <= turn; n++) {
      const x = round(edge - 10 - rnd(n, 51) * 130), age = (time - n * POPPING) * 1.5;
      if (x < -30) continue;
      const look = { tone: floor(rnd(n, 53) * 4), size: 13 + rnd(n, 54) * 15, shape: n % 3 ? 'bola' : 'anel' };
      drawBurst(frame, x, groundAt(x) - 34 - rnd(n, 52) * 120, { age, ...look });
    }
  };

  return deepFreeze({
    ...BIOMA_CAMPO,
    ...scenery,
    id: 'arraial',
    ledges: { ...CASAS_ARRAIAL.ledges, ...COISAS_ARRAIAL.ledges },
    skins: COISAS_ARRAIAL.skins,
    obstacles: COISAS_ARRAIAL.obstacles,
    shelter: COISAS_ARRAIAL.shelter,
    behind: drawSky,
    air: drawGlare,
    chase: drawPartyFire,
  });
})();
