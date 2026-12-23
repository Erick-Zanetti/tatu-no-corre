/* =====================================================================================================
   BIOMA DO VULCÃO, última parte: o ar e a montagem
   ===================================================================================================== */
const BIOMA_VULCAO = (() => {
  const { swing, noise } = COISAS_VULCAO, { softDisc } = FUNDO_VULCAO;

  // --- A luz da lava -------------------------------------------------------------------------------------
  // Em cima de cada poço o escuro recua, e o que está perto da tona fica cor de brasa: a pedra, a laje e o tatu
  const REACH = 150, WARM = 58, spill = new Float32Array(2048); // quanto cada coluna da tela está longe da lava, já em peso de luz
  const measureSpill = (pool, screen, from, to) => {
    const isWet = (x) => x >= screen && x < screen + pool.width && pool.level > pool.bases[x - screen];
    for (let x = from, far = 999; x < to; x++) { far = isWet(x) ? 0 : far + 1.5; spill[x] = far; }
    for (let x = to - 1, far = 999; x >= from; x--) { far = isWet(x) ? 0 : far + 1.5; if (far < spill[x]) spill[x] = far; }
  };
  // Quanto do clarão da nuvem ardente chega a uma coluna da tela, de 0 a 16. Ele só tinge o que está na penumbra: o que outra luz
  // já clareou fica um tom abaixo dela, senão pareceria um furo escuro na pedra em brasa
  const glare = new Float32Array(2048);
  const measureGlare = ({ lens, world: { fire } }, width) => {
    const edge = fire ? lens.column(fire.x) + 90 : 0;
    if (edge > 0) for (let x = 0; x < width; x++) glare[x] = clamp((edge - x) / 90, 0, 1) * 16;
    return edge; // só até esta coluna ele chega
  };
  const lightLava = (frame, stage) => {
    const { shade, width, height } = frame, { lens, map, world: { ground } } = stage, edge = measureGlare(stage, width);
    for (const pool of ground.pools) {
      const screen = pool.x - lens.left, tide = lens.row(pool.level), from = Math.max(0, screen - 60),
        to = Math.min(width, screen + pool.width + 60);
      if (pool.kind !== 'lava' || from >= to || tide - REACH > height || tide < -10) continue;
      measureSpill(pool, screen, from, to);
      const isTinted = edge > from && daylightAt(daylightOf(map), pool.x + pool.width / 2, -pool.level - 20) < DAYLIGHT / 2;
      for (let row = Math.max(0, tide - REACH); row < Math.min(height, tide + 34); row++) {
        const up = row < tide ? tide - row : (row - tide) * 1.6, line = (row & 3) * 4;
        for (let x = from, at = row * width + from; x < to; x++, at++) {
          const far = up + spill[x];
          if (far >= REACH || (row >= tide && spill[x] === 0)) continue;
          const now = shade[at], dots = BAYER[line + (x & 3)], dark = (now & DARK_BITS) - ((42 * (1 - far / REACH) + dots) >> 4),
            least = isTinted && dots < glare[x] ? 1 : 0;
          shade[at] = (dark > least ? dark : least) | (dots < 13 * (1 - far / WARM) ? TINT.fire : now & TINT_BITS);
        }
      }
    }
  };

  // Placas de crosta que a corrente leva, bolhas que estouram e fagulhas que sobem
  const stirLava = (frame, { lens, time, world: { ground } }) => {
    const { charDark, soilDark, fireCore, fireLight, fire, ember } = COLOR;
    for (const pool of ground.pools) {
      const screen = pool.x - lens.left, tide = lens.row(pool.level), { width: wide, bases, level } = pool,
        deepAt = (x) => (x >= 0 && x < wide ? level - bases[Math.floor(x)] : 0);
      if (pool.kind !== 'lava' || screen > frame.width || screen + wide < 0 || tide > frame.height + 20 || tide < -30) continue;
      for (let n = 0; n < wide / 20; n++) { // crosta, também no fundo dos poços fundos
        const length = 9 + (noise(n, 41) >> 4),
          x = Math.floor(wrap(noise(n, 42) * 7 + time * 7 * (0.6 + noise(n, 43) / 400), wide + length) - length),
          deep = 5 + (n & 1 ? noise(n, 44) % 30 : 34 + (noise(n, 45) % 90));
        for (let i = 0; i < length; i++) if (deepAt(x + i) > deep + 4) {
          const row = tide + deep + Math.round(swing((x + i) * 0.4 + time * 3));
          frame.set(screen + x + i, row, soilDark);
          if (i > 1 && i < length - 2) frame.set(screen + x + i, row - 1, charDark);
        }
      }
      for (let n = 0; n < wide / 58; n++) { // bolhas
        const beat = time * 0.7 + noise(n, 51) / 97, turn = Math.floor(beat), age = beat - turn,
          own = (noise(n + turn * 7, 52) * wide) >> 8, x = screen + own;
        if (deepAt(own) < 8) continue;
        if (age < 0.5) for (let i = -4; i <= 4; i++) frame.set(x + i, tide - Math.round(age * 9 * (1 - (i * i) / 20)), fireCore);
        else for (let k = 0; k < 4; k++) {
          const fly = age - 0.5;
          frame.set(Math.round(x + (k - 1.5) * fly * 34), Math.round(tide - fly * (60 + k * 22) + fly * fly * 70),
            k & 1 ? fireLight : fire);
        }
      }
      for (let n = 0; n < wide / 26; n++) { // fagulhas
        const age = (time * 0.34 + noise(n, 61) / 256) % 1, own = (noise(n, 62) * wide) >> 8;
        if (age < 0.86 && deepAt(own) > 0)
          frame.set(Math.round(screen + own + swing(n * 3 + age * 22) * 5), Math.round(tide - 6 - age * (50 + noise(n, 63) * 0.4)),
            age < 0.4 ? fireLight : ember);
      }
    }
  };

  // --- O ar -----------------------------------------------------------------------------------------------------
  // Só cai do céu o que está a céu aberto: cinza na noite, e chuva cada vez mais grossa do meio da descida em diante
  const RAIN = { from: 7900, full: 9500 };
  const isOpenAir = (frame, row, x) => row >= 0 && row < frame.height && x >= 0 && x < frame.width;
  const fallAsh = (frame, { time, lens }, amount) => {
    for (let n = 0; n < amount; n++) {
      const pace = 14 + (noise(n, 71) >> 3),
        x = wrap(noise(n, 72) * 5.1 - lens.left * 0.7 - time * 9 + swing(time * 3 + n) * 4, frame.width + 8) - 4,
        row = wrap(noise(n, 73) * 3.3 + time * pace + lens.base * 0.7, frame.height);
      if (isOpenAir(frame, row, x))
        frame.set(Math.round(x), Math.round(row), n % 7 === 0 ? COLOR.ember : n & 1 ? COLOR.smokeLight : COLOR.grassLight);
    }
  };
  const fallRain = (frame, { time, lens }, strength) => {
    const { poolLight, poolShine, cloudLight } = COLOR;
    for (let n = 0; n < 130 * strength; n++) {
      const depth = 0.6 + (n % 5) * 0.16, length = 5 + (n % 4) * 2,
        row = wrap(noise(n, 81) * 4.7 + time * 420 * depth + lens.base, frame.height + 20) - 10,
        x = wrap(noise(n, 82) * 6.3 + noise(n, 83) - lens.left * depth - time * 60, frame.width + 20) - 10;
      for (let k = 0; k < length; k++) if (isOpenAir(frame, row + k, x))
        frame.set(Math.round(x - k * 0.2), Math.round(row + k), n % 3 === 0 ? poolShine : n % 3 === 1 ? cloudLight : poolLight);
    }
  };

  // Os clarões que o motor acende em volta das coisas: [quanto à direita, quanto acima, até onde é claro]
  const HALOS = {
    secret: () => [10, 11, 26],
    flame: ({ width, tall, heat }) => [width / 2, tall * heat * 0.5, 16 + tall * heat * 0.7],
  };
  const blendHalos = ({ shade, width, height }, stage) => {
    const { lens, world: { items } } = stage, edge = Math.min(width, measureGlare(stage, width));
    if (edge > 0) for (const item of items) if (HALOS[item.kind]) {
      const [side, up, reach] = HALOS[item.kind](item).map(Math.round), middle = lens.column(item.x) + side,
        row = lens.row(item.height) - up;
      for (let j = Math.max(0, row - reach); j < Math.min(height, row + reach); j++)
        for (let i = Math.max(0, middle - reach); i < Math.min(edge, middle + reach); i++) {
          const at = j * width + i;
          if (!(shade[at] & DARK_BITS) && BAYER[(j & 3) * 4 + (i & 3)] < glare[i]) shade[at] |= 1;
        }
    }
  };

  const air = (frame, stage) => {
    const { map, lens, world: { hero } } = stage, sky = daylightAt(daylightOf(map), hero.x, -hero.y - 30) / DAYLIGHT,
      wet = clamp((lens.left + frame.width * 0.4 - RAIN.from) / (RAIN.full - RAIN.from), 0, 1);
    stirLava(frame, stage);
    lightLava(frame, stage);
    blendHalos(frame, stage);
    if (sky > 0.4 && wet < 1) fallAsh(frame, stage, Math.round(64 * sky * (1 - wet)));
    if (wet > 0) fallRain(frame, stage, wet);
  };

  // --- Atrás do terreno: o cone que explode e, com o sol na chuva, o arco-íris por cima do vale --------------------
  const BOW = { from: 9150, full: 10000, radius: 204 };
  const drawRainbow = (frame, { view, lens, world: { camera } }) => {
    const strength = 7.5 * smoothstep((lens.left - BOW.from) / (BOW.full - BOW.from)),
      middle = Math.round(frame.width * 0.6 - (lens.left - BOW.full) * 0.04), foot = view.groundY + 26 + Math.round(camera.y * 0.12);
    const bands = [COLOR.bloom, COLOR.fireLight, COLOR.bloomCore, COLOR.leafLight, COLOR.poolLight, COLOR.extra1];
    if (strength > 0) for (let i = -BOW.radius; i <= BOW.radius; i++) for (let n = 0; n < 18; n++) {
      const reach = BOW.radius - n, x = middle + i, up = reach * reach - i * i;
      if (up < 0 || x < 0 || x >= frame.width) continue;
      const row = foot - Math.round(Math.sqrt(up));
      if (BAYER[(row & 3) * 4 + (x & 3)] < strength) frame.set(x, row, bands[Math.floor(n / 3)]);
    }
  };
  const behind = (frame, stage) => {
    AMEACA_VULCAO.warmUp();
    if (stage.lens.left > BOW.from) drawRainbow(frame, stage);
    AMEACA_VULCAO.eruptFar(frame, stage);
    AMEACA_VULCAO.paintAfar(frame, stage);
    AMEACA_VULCAO.loom(frame, stage);
  };

  return deepFreeze({
    id: 'vulcao', tones: FUNDO_VULCAO.tones, layers: FUNDO_VULCAO.layers, fireflies: false, clouds: false, lights: false,
    soil: TERRA_VULCAO.soil, stone: TERRA_VULCAO.stone, wall: TERRA_VULCAO.wall, edges: TERRA_VULCAO.edges, edgesOf: TERRA_VULCAO.edgesOf,
    relight: TERRA_VULCAO.relight, trims: TERRA_VULCAO.trims,
    ledges: { ...TERRA_VULCAO.ledges, 'vulcao-degrau': TERRA_VULCAO.ledges['vulcao-coluna'] },
    paintNext: () => COISAS_VULCAO.paintNextPillar() || AMEACA_VULCAO.paintNextTile(),
    behind, air, chase: AMEACA_VULCAO.chase, farChase: AMEACA_VULCAO.farChase, plugs: COISAS_VULCAO.plugs, lavaBed: 'soilLight',
    skins: { ...COISAS_VULCAO.skins, ...BICHOS_VULCAO.skins, ...AMEACA_VULCAO.skins },
    obstacles: BICHOS_VULCAO.obstacles, shelter: BICHOS_VULCAO.shelter,
  });
})();
