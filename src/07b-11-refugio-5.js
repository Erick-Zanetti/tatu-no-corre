/* =====================================================================================================
   REFÚGIO, MORADORES: os trinta ninhos, os filhotes e as plaquinhas
   Ovo salvo: o filhote dele mora no ninho, olha o tatu, pula quando ele chega e sai para passear. Ovo que falta: ninho vazio, com um "?".
   ===================================================================================================== */

const MORADORES_REFUGIO = (() => {
  const { round, floor, sin, cos, min, max, abs, hypot, PI } = Math;
  const NEAR = 78, GAZE = 190; // de que distância o filhote pula e diz o nome, e de que distância ele olha
  const WELCOME = 1.9; // por quanto tempo quem acabou de chegar ao ninho pula e diz o nome, mesmo com o tatu longe

  // --- Cada filhote com a cor que tem em casa -----------------------------------------------------------------------
  // Cada bioma repinta a paleta do jeito dele, e um filhote desenhado para a noite do meteoro sairia verde aqui. Então cada cor do
  // desenho é trocada pela mais parecida, na paleta do refúgio, com a que ela é na fase de onde o ovo veio

  const dayTone = (biome, name) => {
    const tone = biome?.tones?.[name];
    return tone ? hexToRgb(Array.isArray(tone) ? tone[0] : tone) : PALETTE_RGB[COLOR[name] - 1][0];
  };
  const isFree = (name) => !/^(ui|shell|scarf|skin|mouth)/.test(name); // as da roupa mudam com o tatu
  const tables = new WeakMap();
  const homeTable = (biome) => {
    if (!tables.has(biome)) {
      const here = COLOR_NAMES.filter(isFree).map((name) => [COLOR[name], dayTone(BIOMA_REFUGIO, name)]);
      const nearest = ([red, green, blue]) => here.reduce((best, [color, tone]) => {
        const far = 2 * (tone[0] - red) ** 2 + 4 * (tone[1] - green) ** 2 + 3 * (tone[2] - blue) ** 2;
        return far < best[1] ? [color, far] : best;
      }, [0, Infinity])[0];
      const isSame = (name) => String(dayTone(biome, name)) === String(dayTone(BIOMA_REFUGIO, name));
      const swapped = COLOR_NAMES.map((name) => (!isFree(name) || isSame(name) ? COLOR[name] : nearest(dayTone(biome, name))));
      tables.set(biome, Uint8Array.from([0, ...swapped]));
    }
    return tables.get(biome);
  };
  const dyed = new Map();
  const atHome = (name, biome) => {
    if (!dyed.has(name)) {
      const own = SPRITES[name], copy = new Raster(own.width, own.height), table = biome ? homeTable(biome) : null;
      for (let i = 0; i < own.pixels.length; i++) copy.pixels[i] = table ? table[own.pixels[i]] ?? own.pixels[i] : own.pixels[i];
      dyed.set(name, copy);
    }
    return dyed.get(name);
  };

  // Filhote de reserva, para um ovo cuja ficha ainda não diz quem nasce: um filhote de ema, listrado
  const RHEA = { '#': 'ink', l: 'emaLight', k: 'emaDark', c: 'birdCream', w: 'white', y: 'canaryDark', r: 'wormLight' };
  const RHEALET = [
    '.......####....',
    '......#lkkl#...',
    '.....#llllll##.',
    '.....#lw#lllyy#',
    '.....#l##rll##.',
    '.....#lllll#...',
    '......#lll#....',
    '.####.#ll#.....',
    '#lklk##lll#....',
    '#klklklllll#...',
    '#lklklklllc#...',
    '#klklklllcc#...',
    '.#lklkllcc#....',
    '..#########....',
    '....#y#y#......',
    '...#yy#yy#.....',
    '...#######.....',
  ];
  const PEEPING = { 3: '.....#lllllyy#.', 4: '.....#l##rlly#.', 7: '.####.#ll##....', 8: '#klkl##lll#....' };
  addSprites({
    refugioFilhote1: sprite(RHEA, RHEALET),
    refugioFilhote2: sprite(RHEA, RHEALET.map((row, i) => PEEPING[i] ?? row)),
  });

  // --- O jeito de cada um ----------------------------------------------------------------------------------------------
  // De tempos em tempos o filhote sai do ninho: "voa" dá uma volta no ar, "paira" fica zumbindo por perto, "nada" cai na água, "anda" e
  // "salta" passeiam no chão. O lugar em que ele está em cada parte da saída (t de 0 a 1) é medido a partir do ninho. "air" é a volta de
  // quem voa: o meio dela, quanto vai para cada lado e quanto sobe e desce. Quem mora debaixo de um teto tem a sua na ficha

  const HABITS = [ // pelo nome do bicho; quem não está aqui só pula no ninho. A ficha do filhote pode dizer outro, em "habit"
    ['voa', /CORUJ|PERIQUITO|TUCAN|HARPIA|TUIUIU|GAVIÃO|SUINDARA|ARAR|ANDORINH|BURAQUEIR|PICAPAU|URUBU|QUERO/],
    ['paira', /BEIJA-FLOR|OURINHO/],
    ['nada', /JACAR|TARTARUG|BARBICH|MERGULH/],
    ['salta', /RÃ|SAPO|PERERECA/],
    ['anda', /CODORN|LAGART|SALAMANDRA|TEINIAGU|CALANG|ANGOLA|JABUTI|BOITAT/],
  ];
  const habitOf = (name, own, swim) => {
    const habit = own ?? HABITS.find(([, names]) => names.test(name))?.[0] ?? null;
    return habit === 'nada' && !swim ? 'anda' : habit;
  };
  const loop = (air, turns, beats) => ({
    air, at: (t, { spin, air: { x, wide, y, high } }) => [x + sin(t * PI * turns) * wide * spin, y + sin(t * PI * beats) * high],
  });
  const TRIPS = {
    voa: { long: 7, ...loop({ x: 0, wide: 74, y: 34, high: 16 }, 4, 6) },
    paira: { long: 6, ...loop({ x: 0, wide: 30, y: 20, high: 8 }, 6, 10) },
    anda: { long: 8, at: (t, { spin, roam }) => [sin(t * PI * 2) * roam * spin, 0] },
    salta: { long: 6, at: (t, { spin, roam }) => [sin(t * PI * 2) * roam * spin, abs(sin(t * PI * 9)) * 17] },
    nada: { long: 14, at: (t, { swim }) => [lerp(swim[0], swim[1], (1 - cos(t * PI * 4)) / 2), 0] },
  };
  const REST = [5, 9]; // descanso no ninho entre uma saída e outra, em segundos
  const isAirborne = ({ habit }) => habit === 'voa' || habit === 'paira';
  const SEAT = 4; // quanto o filhote fica acima do fundo do ninho
  // Onde o filhote fica: no fundo do ninho ou, se não tem um, no chão
  const homeOf = ({ x, height, look }) => ({ x: x + 17, y: height + (look ? CANTOS_REFUGIO.liftOf(look) + SEAT : 0) });

  // Onde se pisa ou se nada embaixo do filhote. Folha d'água não conta para quem nada: ele passa por ela
  const underfoot = (item, x, ground) => {
    const reach = item.height + 12, pool = item.habit === 'nada' ? ground.pools.find((one) => covers(one, x)) : null;
    const isWet = pool && floorAt({ ...ground, solids: NOTHING }, x, reach, false) < pool.level;
    return isWet ? pool.level - 5 : floorAt(ground, x, reach);
  };
  // Onde ele quer estar num ponto da saída. Quem voa a céu aberto dá a volta em torno do tatu, se ele está por perto, e não entra na
  // terra; quem nada desce logo do ninho e vai a pé até a água
  const goalOf = (item, t, hero, ground) => {
    const home = homeOf(item), [across, up] = TRIPS[item.habit].at(t, item);
    const edge = min(t, 1 - t) * 7, ease = smoothstep(edge), drop = item.habit === 'nada' ? smoothstep(edge * 3) : ease;
    if (isAirborne(item)) {
      const follows = !item.roofed && abs(hero.x - home.x) < 170 && abs(hero.y - home.y) < 130 ? 0.8 : 0;
      const toHero = (hero.x - home.x) * follows, rise = max(-8, hero.y - item.height) * follows;
      const x = home.x + (across + toHero) * ease, y = home.y + (up + rise) * ease;
      return { x, y: item.roofed ? y : max(y, floorAt(ground, x, y, false) + 8) };
    }
    const x = home.x + across * ease;
    return { x, y: lerp(home.y, underfoot(item, x, ground) + up, drop) + sin(drop * PI) * 13 };
  };

  // De um lugar na ficha: a altura do chão dele, o fundo do ninho e o jeito de quem mora ali
  const nestAt = ({ x, y, on, up = 0, look, name = '', habit, swim = null, air = null }, ground) => {
    const height = y ?? standHeight(ground, { x, on, up });
    return { height, home: homeOf({ x: x - 17, height, look }), habit: habitOf(name, habit, swim), roofed: Boolean(air) };
  };
  const refugioNinho = {
    create: (spot, ground) => {
      const { x, look, egg, name = '', hint = '', frames = null, biome = null, roam = 26, swim = null, air = null, awaits = false } = spot;
      const { height, home, habit, roofed } = nestAt(spot, ground);
      return {
        x: x - 17, width: 34, tall: 30, height, look, egg, floats: Boolean(spot.floats), dances: Boolean(spot.dances), name, frames,
        home: biome, habit, roam, swim: swim?.map((at) => at - x), spin: grain(x, 5) > 0.5 ? 1 : -1, roofed,
        air: air ? { ...air, x: air.x - x, y: air.y - home.y } : TRIPS[habit]?.air,
        tells: frames ? '' : hint, // o que a tarja do alto conta quando o tatu chega perto (veja nextTip)
        kid: home, facing: 1, age: grain(x, 7) * 9, away: 0, rest: lerp(...REST, grain(x, 9)), greets: 0,
        awaits, absent: awaits ? 1 : 0, welcome: 0, // "awaits": o filhote ainda vem pelo vale (veja FILA_REFUGIO)
      };
    },
    step: (item, { hero, ground, items }, dt) => {
      const age = item.age + dt, home = homeOf(item), far = hero.x - item.kid.x;
      if (!item.frames || (item.awaits && FILA_REFUGIO.sinceHome(items, item.egg) < 0)) return { ...item, age };
      if (item.awaits) return { ...item, age, awaits: false, absent: 0, welcome: WELCOME };
      const isNear = item.welcome > 0 || (abs(hero.x - home.x) < NEAR && abs(hero.y - item.height) < 90);
      const greets = isNear ? item.greets + dt : 0, welcome = max(0, item.welcome - dt);
      const looks = abs(far) < GAZE ? (far < 0 ? -1 : 1) : sin(age * 0.5 + home.x) > 0 ? 1 : -1, trip = TRIPS[item.habit];
      const absent = clamp(item.absent + (item.dances && FESTA_REFUGIO.isCalling(items) ? dt * 2.5 : -dt * 0.4), 0, 1); // foi para a ciranda
      if (absent > 0.5) return { ...item, age, absent, greets: 0, kid: home, away: 0 };
      const next = { ...item, age, absent, greets, welcome, kid: home };
      if (!item.away) return { ...next, facing: looks, rest: item.rest - dt, away: item.rest < 0 && trip ? dt : 0 };
      const t = item.away / trip.long, goal = goalOf(item, min(1, t), hero, ground), pull = 1 - Math.exp(-dt * 8);
      const run = goal.x - item.kid.x, facing = abs(run) > 0.5 ? Math.sign(run) : item.facing;
      if (t >= 1) return { ...next, facing, away: 0, rest: lerp(...REST, grain(floor(age), 3)) };
      return { ...next, facing, away: item.away + dt, kid: { x: item.kid.x + run * pull, y: lerp(item.kid.y, goal.y, pull) } };
    },
    draw: (frame, item, stage) => {
      const { lens, time, view: { zoom } } = stage, bob = bobOf(item, stage), isOut = isOutside(item);
      const x = lens.column(item.x + 17), foot = lens.row(item.height) + SINK + bob;
      const kid = () => item.frames && item.absent <= 0.5 && drawKid(frame, item, stage, { bob, isOut });
      CANTOS_REFUGIO.drawNest(frame, item.look, x, foot, { between: isOut ? undefined : kid, isFlipped: item.spin < 0 });
      if (isOut) kid();
      if (item.frames) return;
      const mark = markOf(item, stage);
      drawText(frame, '?', mark.x, mark.top + round(sin(time * 2.4 + item.x) * 1.6), { align: 'center', color: COLOR.uiMid, zoom });
    },
  };

  // Quanto um ninho da lagoa desce agora: ele está em cima de uma vitória-régia, que balança e afunda com o peso do tatu
  const swayOf = (x, time) => sin(time * 1.7 + x * 0.05) * 1.2;
  const bobOf = ({ floats, x, width }, { time, world: { items } }) => {
    if (!floats) return 0;
    const middle = x + width / 2, pad = items.find((item) => item.skin === 'refugioVitoria' && covers(item, middle));
    return pad ? round(swayOf(centerX(pad), time) + pad.depth) : 0;
  };

  // O filhote está passeando; e a água em que ele nada, se é dos que nadam
  const isOutside = (item) => { const { x, y } = homeOf(item); return hypot(item.kid.x - x, item.kid.y - y) > 7; };
  const poolOf = ({ habit, kid }, { pools }) => (habit === 'nada' ? pools.find((one) => covers(one, kid.x)) : null);
  // O lugar do "?" de um ninho vazio
  const markOf = (item, stage) => {
    const { lens, view: { zoom } } = stage, top = lens.row(homeOf(item).y) - 13 - zoom * 5 + bobOf(item, stage);
    return { x: lens.column(item.x + 17) + 1, top, half: 3 * zoom, tall: 7 * zoom };
  };

  // O salto de quem está no ninho: três pulinhos de alegria quando o tatu chega e, depois, um de vez em quando
  const hopOf = ({ greets }) => {
    if (!greets) return 0;
    const beat = greets % (greets < 1.5 ? 0.5 : 2.2), air = min(1, beat / 0.34);
    return 4 * 9 * air * (1 - air);
  };

  // Quem nada: só a parte de cima do desenho, com um fio de luz na água, e nada do que passa por trás de uma pedra
  const drawSwimmer = (frame, art, left, pool, { lens, time, world: { ground } }) => {
    const line = lens.row(pool.level) + round(sin(time * 2.2 + (left + lens.left) * 0.09) * 0.9), top = line - art.height + 5;
    for (let x = max(-3, -left); x < min(art.width + 3, frame.width - left); x++) {
      if (floorAt(ground, left + x + lens.left, pool.level + 6, false) > pool.level) continue;
      for (let y = max(0, -top); y < min(art.height - 4, frame.height - top); y++) {
        const color = art.get(x, y);
        if (color) frame.set(left + x, top + y, color);
      }
      if (wrap(x + floor(time * 6), 5) < 3) frame.set(left + x, line + 1, COLOR.poolShine);
    }
  };
  // Asinha que bate do lado do corpo, com a cor das costas de cada um
  const drawWing = (frame, x, y, facing, time, color) => {
    const isUp = sin(time * 26) > 0;
    for (let k = 0; k < 8; k++) for (let i = -2; i < 4 - (k >> 1); i++) {
      const isEdge = k === 7 || i === -2 || i === 3 - (k >> 1);
      frame.set(x - facing * (3 + i + (k >> 1)), y + (isUp ? -k : k >> 1), isEdge ? COLOR.ink : color);
    }
  };

  // "hop" e "pose" são o pulinho e o desenho de agora, para quem dança
  const drawKid = (frame, item, stage, { bob, isOut, hop = null, pose = null }) => {
    const { lens, time, game, world: { ground } } = stage;
    const { kid: { x, y }, facing, age, home, frames, habit } = item, isFlying = isOut && isAirborne(item), pool = poolOf(item, ground);
    const beat = floor(age * (isFlying ? 9 : isOut ? 6 : 1.4)) % (isOut ? 2 : 4);
    const art = atHome(frames[pose ?? (isOut ? beat : beat === 3 ? 1 : 0)], home), sprite = facing < 0 ? mirrorOf(art) : art;
    const lift = hop ?? (isOut ? 0 : (savedIn(game.profile) >= 30 ? cheerHop(game) : null) ?? hopOf(item));
    const left = lens.column(x) - (sprite.width >> 1);
    if (pool && isOut && y < pool.level + 3) { drawSwimmer(frame, sprite, left, pool, stage); return; }
    const top = lens.row(y + lift) + SINK - sprite.height + (isOut ? 0 : bob);
    frame.blit(sprite, left, top);
    if (!isFlying || habit === 'paira') return;
    drawWing(frame, left + (sprite.width >> 1), top + sprite.height - 7, facing, time, art.get(4, art.height - 7) || COLOR.white);
  };

  // --- O nome de quem mora no ninho mais perto do tatu ----------------------------------------------------------------------
  // Vai na folha da interface (veja "over" no bioma), em cima do filhote. Perto de uma plaquinha ou de um "?" ele sobe aos poucos, para não
  // cobrir o que já está escrito ali; o de quem nada fica dentro d'água, embaixo dele, e no meio do mergulho não aparece

  const SLIDE = 14; // a quantos pontos do que está escrito o nome começa a subir
  const writtenIn = (items, stage) => items.flatMap((item) => {
    if (item.kind === 'refugioPlaca' && !item.nailed) return [boardOf(item, stage)];
    return item.kind === 'refugioNinho' && !item.frames ? [markOf(item, stage)] : [];
  }).sort((one, other) => other.top - one.top);
  const riseOver = (written, { x, y, half, tall }) => written.reduce((top, board) => {
    const gap = abs(x - board.x) - half - board.half, isLevel = top < board.top + board.tall && top + tall > board.top;
    return isLevel ? lerp(top, board.top - tall, smoothstep(1 - gap / SLIDE)) : top;
  }, y);

  const placeName = (stage) => {
    const { view: { width, height, zoom }, world: { items, hero, ground }, lens } = stage;
    const farOf = ({ x }) => abs(x + 17 - hero.x), hosts = items.filter(({ greets, absent }) => greets > 0.12 && absent <= 0.5);
    if (!hosts.length) return null;
    const host = hosts.reduce((best, item) => (farOf(item) < farOf(best) ? item : best)), { kid } = host;
    const pool = poolOf(host, ground), swims = pool && kid.y < pool.level + 3, column = lens.column(kid.x);
    if (column < 0 || column > width || (host.habit === 'nada' && isOutside(host) && !swims)) return null;
    const text = say(host.name), half = textWidth(text, zoom) / 2 + 4, x = clamp(column, half, width - half);
    const above = { x, y: lens.row(kid.y) - 37 - 7 * zoom, half, tall: 9 * zoom };
    const y = swims ? lens.row(pool.level) + 20 : riseOver(writtenIn(items, stage), above);
    const entry = smoothstep((host.greets - 0.12) / 0.16); // chega subindo
    return { text, x, y: round(clamp(y + 4 * (1 - entry), 4 * zoom, height - 11 * zoom)), half };
  };
  const drawNames = (frame, stage) => {
    const place = stage.game.scene ? null : placeName(stage);
    if (place) drawText(frame, place.text, place.x, place.y, { align: 'center', zoom: stage.view.zoom, color: COLOR.uiMid });
  };

  // Vitória-régia: um prato de borda virada, com o avesso cor de vinho e uma flor aberta na ponta
  const PAD = deepFreeze({ width: 66, height: 22, line: 14 }); // "line": a linha em que se pisa
  addSprites({ refugioVitoria: drawing(PAD.width, PAD.height, (brush) => {
    const half = PAD.width / 2;
    for (let i = 0; i < PAD.width; i++) {
      const bow = Math.sqrt(max(0, 1 - ((i + 0.5) / half - 1) ** 2)), back = -round(bow * 3), front = round(bow * 2);
      for (let row = back - 4; row < front + 4; row++) {
        const isVein = abs(sin(Math.atan2(row * 5, i - half) * 5)) < 0.22;
        const face = isVein ? COLOR.leafLight : COLOR.leaf, under = row > front + 2 ? COLOR.extra4 : COLOR.extra3;
        const tone = row < back - 2 || row === front ? COLOR.leafLight : row < back ? COLOR.leafDark : row < front ? face : under;
        brush.put(i, PAD.line + row, tone);
      }
    }
    // a flor
    for (const [i, up, turn] of [[7, 5, -2.6], [7, 5, -0.5], [7, 6, -2.1], [7, 6, -1], [7, 7, -1.57]]) for (let k = 0; k < 6; k++) {
      brush.put(i + cos(turn) * k, PAD.line - up + sin(turn) * k, k > 3 ? COLOR.white : COLOR.extra1);
      brush.put(i + 1 + cos(turn) * k, PAD.line - up + sin(turn) * k, k > 3 ? COLOR.white : COLOR.extra2);
    }
    brush.put(7, PAD.line - 7, COLOR.ipeLight);
  }) });
  const drawPad = (frame, item, { lens, time }) => {
    const left = lens.column(item.x) - 2, top = lens.row(item.height) + round(swayOf(centerX(item), time));
    // o cabo
    for (let k = 5; k < 40; k++) frame.rect(round(left + PAD.width / 2 + sin(k * 0.13 + time) * k * 0.1), top + k, 2, 1, COLOR.leafDark);
    frame.blit(SPRITES.refugioVitoria, left, top - PAD.line);
  };

  // --- Quantos ovos estão em casa -----------------------------------------------------------------------------------------
  // Só contam os das dez fases da viagem. O perfil é sempre outro objeto quando muda: a conta fica guardada nele

  const HOMES = deepFreeze(['campo', 'mata', 'vereda', 'serra', 'gruta', 'canion', 'dunas', 'meteoro', 'queimada', 'vulcao']);
  const counts = new WeakMap();
  const savedIn = (profile) => {
    if (!counts.has(profile)) counts.set(profile, HOMES.reduce((sum, id) => sum + levelRecord(profile, id).eggs.filter(Boolean).length, 0));
    return counts.get(profile);
  };

  // --- Plaquinha: o nome da fase e quantos dos três já chegaram ----------------------------------------------------------------
  // Fincada no chão, com dois pés que descem até ele (na lagoa, até o fundo), ou pregada na pedra ("nailed"). No celular a letra dobra,
  // e ela também: "aside" é quanto ela se afasta, então, dos ninhos do lado

  const drawPost = (frame, x, top, thick, { lens, world: { ground } }, reach) => {
    const foot = lens.row(floorAt(ground, x + lens.left, reach)) + SINK, down = foot - top + 3; // a ponta entra na terra
    frame.rect(x - thick - 1, top, thick * 2 + 2, down, COLOR.ink);
    frame.rect(x - thick, top, thick, down - 1, COLOR.log); frame.rect(x, top, thick, down - 1, COLOR.logLight);
  };
  const boardOf = (item, { lens, view: { zoom } }) => {
    const wide = textWidth(say(item.text), zoom) + 11 * zoom, tall = 19 * zoom, foot = lens.row(item.height) + SINK;
    const x = lens.column(item.x + 24) + (zoom > 1 ? item.aside : 0);
    return { x, left: x - (wide >> 1), top: item.nailed ? foot : foot - tall - 9 * zoom, half: wide / 2, wide, tall };
  };
  const refugioPlaca = {
    create: ({ x, y, on, id, text, found = [], nailed = false, aside = 0 }, ground) => ({
      x: x - 24, width: 48, height: y ?? standHeight(ground, { x, on }), id, text, found, nailed, aside, front: nailed,
    }),
    draw: (frame, item, stage) => {
      const { view: { zoom } } = stage, { x, left, top, wide, tall } = boardOf(item, stage);
      if (!item.nailed) for (const side of [-1, 1]) {
        drawPost(frame, x + side * round(wide * 0.3), top + tall - 2, zoom + 1, stage, item.height + 8 * zoom);
      }
      drawBox(frame, { x: left, y: top, width: wide, height: tall }, WOOD);
      if (item.nailed) for (const side of [-1, 1]) { // os pregos
        frame.rect(x + side * ((wide >> 1) - 3 * zoom) - (zoom >> 1), top + 3 * zoom, zoom, zoom, COLOR.uiInk);
      }
      drawText(frame, say(item.text), x + 1, top + 3 * zoom, { align: 'center', zoom, color: COLOR.uiSand, outline: 0 });
      item.found.forEach((isSaved, i) => { // acende quando o filhote chega ao ninho
        const since = isSaved ? FILA_REFUGIO.sinceHome(stage.world.items, FILA_REFUGIO.eggOf(item.id, i)) : -1;
        drawMark(frame, x + (i - 1) * 9 * zoom, top + 13 * zoom, since, zoom);
      });
      // o escuro da gruta não apaga as letras
      const { width, height, shade } = frame, from = clamp(left, 0, width), to = clamp(left + wide, 0, width);
      for (let row = max(0, top); row < min(height, top + tall); row++) shade.fill(0, row * width + from, row * width + to);
    },
  };
  // Um ovinho entalhado: cheio, o filhote já chegou, há "since" segundos. Na hora em que ele chega, brilha
  const drawMark = (frame, x, y, since, zoom) => {
    const { uiWoodDark, uiLight, uiMid, white } = COLOR;
    const [light, dark] = since < 0 ? [uiWoodDark, uiWoodDark] : since < 0.5 ? [white, white] : [uiLight, uiMid];
    frame.rect(x - 2 * zoom, y - 2 * zoom, 4 * zoom, 5 * zoom, COLOR.uiInk);
    frame.rect(x - 3 * zoom, y - zoom, 6 * zoom, 3 * zoom, COLOR.uiInk);
    frame.rect(x - zoom, y - zoom, 2 * zoom, 3 * zoom, light); frame.rect(x - 2 * zoom, y, 4 * zoom, zoom, dark);
  };

  return {
    HOMES, NEAR, savedIn, atHome, swayOf, habitOf, nestAt, homeOf, isOutside, boardOf, markOf, placeName, drawNames, drawKid,
    gadgets: { refugioNinho, refugioPlaca }, skins: { refugioVitoria: drawPad },
  };
})();
