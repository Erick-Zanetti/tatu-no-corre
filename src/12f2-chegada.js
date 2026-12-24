// --- A chegada ao refúgio ----------------------------------------------------------------------------------
// Na primeira vez que se entra no refúgio, a viagem acaba numa cena de uns sete segundos, que qualquer tecla pula. O tatu sai pela
// porta de pedra, para e respira; a chuva engrossa; atrás dele a última brasa se apaga; e o vento leva a fumaça do vale, da esquerda
// para a direita. No céu limpo aparecem "A CHUVA CHEGOU" e o resumo da jornada, que fica mais um pouco depois que ele já está livre.
// Então os filhotes que ele salvou saem da porta, atrás dele, e correm para os ninhos (veja FILA_REFUGIO): o resumo os conta um a um.
// A cena é "game.scene": { age, end }, os segundos desde que começou e o instante em que as letras vão embora.

const ARRIVAL = (() => {
  const { round, floor, sin, min, max, abs, hypot } = Math;
  const CUES = deepFreeze({
    lock: 0.6,                         // antes disto nenhuma tecla pula: ela pode ser a que abriu a fase
    walk: 0.5, pace: 0.32,             // quando ele sai andando, e com quanto do passo de corrida
    douse: 2.3, glance: [2.4, 3.1],    // a brasa se apaga, e ele olha para trás
    awe: [3.4, 6.2],                   // de braços abertos para a chuva
    meet: [5.45, 6.3],                 // ou só até sair o primeiro filhote: aí ele olha para trás
    pour: [1.1, 2.5], calm: [4.6, 6.8], // a chuva engrossa, e depois amansa
    clear: [2.9, 5.7],                 // o vento limpa o céu
    title: 3.7, facts: 4.5, count: 0.9,
    free: 7.2, end: 11.5, leave: 0.5,  // o tatu volta para o jogador; as letras saem
  });
  const PATH = deepFreeze({ from: 231, to: 267 }); // da boca da porta até onde ele para
  const EMBER = deepFreeze({ x: 227, y: 172, glow: 64 });
  const NIGHT = 2.4; // quanto a fumaça escurece o vale, em graus de escuro

  // --- O andamento ---------------------------------------------------------------------------------------------

  const isDue = (profile, index) => index === LEVELS.length && !profile.arrived;
  const begin = (game) => {
    const { world } = game;
    return { ...game, scene: { age: 0, end: CUES.end }, world: { ...world, hero: { ...world.hero, x: PATH.from } } };
  };
  const isSkipped = ({ end }) => end < CUES.end;
  const isFree = (scene) => scene.age >= CUES.free || isSkipped(scene);
  const skip = (game) => {
    const { scene, world } = game;
    if (isFree(scene) || scene.age < CUES.lock) return game;
    return { ...game, scene: { ...scene, end: scene.age }, world: { ...world, items: FILA_REFUGIO.hurry(world.items) } };
  };
  const isBusy = ({ scene }) => Boolean(scene) && !isFree(scene);

  // O que move o tatu agora: a cena, enquanto ela o segura, ou o jogador
  const inputOf = (game, input) => {
    if (!isBusy(game)) return input;
    const { scene: { age }, world: { hero } } = game;
    return { ...STILL, move: age > CUES.walk && hero.x < PATH.to ? CUES.pace : 0 };
  };

  const signal = (id, sound) => ({ type: 'signal', id: `refugio-${id}`, sound });
  const SOUNDS = [
    [CUES.douse, () => signal('brasa', { name: 'gush', form: 'vapor', at: EMBER })],
    [CUES.title, () => signal('titulo', 'haven')],
  ];
  // Mais um pouco da cena: { game, events }. No fim ela some, um aviso conta que o mundo vira, e depois dele uma tarja conta dos ovos que
  // ainda esperam
  const step = (game, dt) => {
    const { scene, world: { hero } } = game, age = scene.age + dt, next = { ...scene, age }, isLast = age >= scene.end + CUES.leave;
    const looksBack = ([from, to]) => age > from && age < to, isMeeting = FILA_REFUGIO.isOut(game.world.items) && looksBack(CUES.meet);
    const isGlancing = !isFree(next) && (looksBack(CUES.glance) || isMeeting);
    const rung = isSkipped(scene) ? [] : SOUNDS.filter(([at]) => scene.age < at && age >= at).map(([, cue]) => cue());
    const isNews = isFree(next) && !scene.isTold; // acabou ou foi pulada: o progresso guarda que ele já chegou
    return {
      events: [...rung, ...(isNews ? [{ type: 'arrived' }] : []), ...(isLast ? [{ type: 'turnable' }] : [])],
      game: {
        ...game, scene: isLast ? null : { ...next, isTold: isFree(next) },
        world: isFree(next) ? game.world : { ...game.world, hero: { ...hero, facing: isGlancing ? -1 : 1 } },
        effects: isLast ? { ...game.effects, tip: { text: waitingText(game.profile), isSign: true, least: 5, age: 0 } } : game.effects,
      },
    };
  };
  const waitingText = (profile) => {
    const missing = EGGS_IN_ALL - secretsFound(profile);
    return missing ? say('OVOS QUE AINDA ESPERAM POR VOCÊ: {missing}', { missing }) : say('TODOS OS FILHOTES ESTÃO EM CASA');
  };

  // De braços abertos, olhos no céu e depois fechados. null: a pose de sempre
  const poseOf = ({ scene, world: { hero, items } }) => {
    const until = FILA_REFUGIO.isOut(items) ? CUES.meet[0] : CUES.awe[1];
    if (isFree(scene) || scene.age < CUES.awe[0] || scene.age > until || abs(hero.vx) > 5) return null;
    return scene.age < CUES.awe[0] + 0.7 ? 'awe1' : 'awe2';
  };

  // --- O tempo que vira ----------------------------------------------------------------------------------------

  const partOf = (age, [from, to]) => smoothstep((age - from) / (to - from));
  // Até que coluna da tela o vento já limpou
  const frontOf = (scene, width) => {
    const { age, end } = scene;
    const part = isSkipped(scene) ? max(partOf(end, CUES.clear), (age - end) / CUES.leave) : partOf(age, CUES.clear);
    return lerp(-90, width + 260, part);
  };
  // Quanto chove, em vezes da chuva fina de sempre: engrossa até a brasa se apagar e amansa quando o céu limpa
  const rainOf = (scene) => {
    if (isSkipped(scene)) return lerp(2, 1, min(1, (scene.age - scene.end) / CUES.leave));
    return scene.age < CUES.calm[0] ? lerp(0.2, 3.2, partOf(scene.age, CUES.pour)) : lerp(3.2, 1, partOf(scene.age, CUES.calm));
  };
  // A força da brasa, de 1 a 0: a chuva entra pela porta e a apaga
  const heatOf = (scene) => (isSkipped(scene) ? 0 : 1 - partOf(scene.age, [CUES.douse - 0.5, CUES.douse + 0.1]));

  // Rolos de fumaça que tapam o céu. O vento empurra cada um para a direita quando chega nele
  const BANK = deepFreeze({ width: 190, height: 116, kinds: 4 });
  // Um rolo: uma pilha de gomos, os de trás maiores e mais claros. A borda se desfaz em pontinhos
  const paintBank = (seed) => drawing(BANK.width, BANK.height, (brush) => {
    const wide = 1 + brush.random() * 0.3;
    for (let n = 0; n < 15; n++) {
      const turn = n * 2.4 + brush.random(), far = 1 - n / 15, size = 15 + far * 17 + brush.jitter(7);
      const x = 95 + Math.cos(turn) * 52 * wide * (0.35 + far * 0.65), y = 54 + sin(turn) * 24 * (0.4 + far * 0.6) + (1 - far) * 8;
      brush.oval(x, y, size * 1.16, size, (distance, across, down) => {
        const i = round(x + across * size * 1.16), j = round(y + down * size), dots = BAYER[(j & 3) * 4 + (i & 3)];
        const light = -down * 0.8 - across * 0.45 + (grain(i >> 2, j >> 2) - 0.5) * 0.3 + (dots - 8) / 60;
        if (distance > 0.86 && dots > (1 - distance) * 100) return 0;
        return light > 0.52 ? COLOR.smokeLight : light > -0.16 ? COLOR.smoke : COLOR.smokeDark;
      });
    }
  }, seed);
  addSprites(Object.fromEntries(Array.from({ length: BANK.kinds }, (_, i) => [`refugioFumaca${i + 1}`, paintBank(i * 7 + 4)])));
  const drawSmoke = (frame, { game: { scene }, view, time }) => {
    const front = frontOf(scene, frame.width), low = view.groundY - 100 - liftFor(view.groundY);
    const rows = max(2, Math.ceil(low / 46)), across = Math.ceil(frame.width / 74) + 2;
    for (let row = rows - 1; row >= 0; row--) for (let i = 0; i < across; i++) {
      const n = row * 31 + i, home = i * 74 - 110 + (row % 2) * 34 + grain(n, 3) * 46, pushed = max(0, front - home - 40);
      const x = home + pushed * (1.05 + grain(n, 6) * 0.35) + sin(time * 0.5 + n) * 4;
      const y = (row / (rows - 1)) * (low - 62) - 40 + (grain(n, 4) - 0.5) * 40 + sin(time * 0.7 + n * 2) * 2 - pushed * 0.08;
      if (x < frame.width) frame.blit(SPRITES[`refugioFumaca${1 + (n % BANK.kinds)}`], round(x), round(y));
    }
  };

  // Em volta da brasa fica claro e avermelhado
  const warm = ({ width, height, shade }, middle, foot, reach) => {
    const left = max(0, middle - reach), right = min(width, middle + reach);
    for (let row = max(0, foot - reach); row < min(height, foot + 14); row++) for (let x = left; x < right; x++) {
      const near = 1 - hypot(x - middle, (row - foot) * 1.15) / reach, dots = (BAYER[(row & 3) * 4 + (x & 3)] + 0.5) / 16;
      const at = row * width + x, now = shade[at];
      if (near <= 0) continue;
      shade[at] = max(0, (now & DARK_BITS) - floor(near * 3.4 + dots)) | (near * 1.5 > dots ? TINT.fire : now & TINT_BITS);
    }
  };
  // A penumbra: do lado que o vento ainda não limpou, tudo escurece, menos o tatu e o que está bem perto dele
  const drawGloom = (frame, { game: { scene }, lens, time, world: { hero } }) => {
    const { width, height, shade } = frame, front = frontOf(scene, width);
    for (let x = max(0, floor(front)); x < width; x++) {
      const level = clamp((x - front) / 90, 0, 1) * NIGHT * 16;
      for (let row = 0, at = x; row < height; row++, at += width) {
        const dark = (level + BAYER[(row & 3) * 4 + (x & 3)] + 0.5) >> 4, now = shade[at];
        if ((now & DARK_BITS) < dark) shade[at] = (now & TINT_BITS) | dark;
      }
    }
    shine(frame, lens.column(hero.x), lens.row(hero.y + 14), 44);
    const heat = heatOf(scene) * (0.86 + sin(time * 13) * 0.07 + sin(time * 7.3) * 0.07); // a luz do fogo treme
    if (heat > 0.05) warm(frame, lens.column(EMBER.x), lens.row(EMBER.y) - 8, round(EMBER.glow * heat));
  };

  // A última brasa, no chão da porta: tições com uma labareda cansada e, depois, só vapor
  const drawFlames = (frame, x, foot, heat, time) => {
    for (let n = 0; n < 3; n++) {
      const tall = round(heat * (7 + (n === 1 ? 6 : 0) + sin(time * 9 + n * 2) * 3));
      for (let k = 0; k < tall; k++) {
        const part = k / tall, half = round((1 - part) * 3), sway = round(sin(time * 8 + k * 0.6 + n) * part * 2);
        const tone = part > 0.66 ? COLOR.fire : part > 0.3 ? COLOR.fireLight : COLOR.fireCore;
        frame.rect(x - 7 + n * 7 + sway - half, foot - 3 - k, half * 2 + 1, 1, tone);
      }
    }
  };
  const drawEmber = (frame, { game: { scene }, lens, time }) => {
    const x = lens.column(EMBER.x), foot = lens.row(EMBER.y), heat = heatOf(scene);
    const steam = isSkipped(scene) ? 0 : scene.age - CUES.douse + 0.3;
    if (heat > 0.1) drawFlames(frame, x, foot, heat, time);
    for (const [shift, wide] of [[-10, 8], [-3, 9], [5, 8], [1, 6]]) {
      frame.rect(x + shift, foot - 4, wide, 5, COLOR.ink); frame.rect(x + shift + 1, foot - 3, wide - 2, 3, COLOR.char);
      if (heat > 0.1) frame.rect(x + shift + 2, foot - 3 + (shift & 1), wide - 4, 1, sin(time * 5 + shift) > 0 ? COLOR.ember : COLOR.fire);
    }
    for (let i = 0; i < 9 && steam > 0; i++) {
      const age = steam - i * 0.13;
      if (age < 0 || age > 1.5) continue;
      const column = x + sin(i * 2.1) * 7 + age * 10, row = foot - 6 - age * 46;
      AR_REFUGIO.puff(frame, column, row, round(6 + age * 11), round(5 + age * 8), 1.1 * (1 - age / 1.5));
    }
  };

  // --- As letras e o resumo --------------------------------------------------------------------------------------

  // O tempo é a soma dos melhores das dez fases; os tropeços, os da viagem inteira. Os ovos são os de todas as fases, também as secretas,
  // como no mapa, contados filhote por filhote ("heads")
  const factsOf = (profile) => {
    const tenths = MORADORES_REFUGIO.HOMES.reduce((total, id) => total + levelRecord(profile, id).time, 0);
    const outOfAll = (saved) => `${saved}/${EGGS_IN_ALL}`;
    return [
      { icon: 'iconClock', label: say('TEMPO SOMADO'), total: tenths / 10, print: formatTime },
      { icon: 'eggSaved', label: say('OVOS SALVOS'), total: secretsFound(profile), print: outOfAll, heads: true },
      { icon: 'refugioTombo', label: say('TROPEÇOS'), total: profile.totals.stumbles ?? 0, print: String },
    ];
  };
  const STAR = { '#': 'ink', y: 'uiMid', l: 'uiLight', d: 'uiAmber' };
  addSprites({ refugioTombo: sprite(STAR, [
    '.....#.....',
    '....#l#....',
    '....#l#....',
    '#####ly####',
    '#lllyyyydd#',
    '.#lyyyydd#.',
    '..#yyyyd#..',
    '..#yydyd#..',
    '.#yyd#dyd#.',
    '.#yd#.#dd#.',
    '..##...##..',
  ]) });
  const tell = (profile) => {
    const [time, saved, falls] = factsOf(profile).map(({ total, print }) => print(total));
    return say('Tempo somado das fases: {time}. Ovos salvos: {saved}. Tropeços: {falls}.', { time, saved, falls });
  };

  // Onde ficam: { size, lines, top, plate, cells, isRow, big, small }. Lado a lado ("isRow"), cada um com o número em cima, em letra maior
  // ("big"), e o nome embaixo; numa tela estreita, um por linha, com os nomes em letra menor ("small") se não couberem ao lado dos números
  const planFor = (view, profile) => {
    const { width, zoom, insets } = view, low = isLow(view), room = width - 24, title = say('A CHUVA CHEGOU'), big = zoom + 1, facts = factsOf(profile);
    const size = [4, 3, 2].find((one) => (!low || one < 4) && textWidth(title, one) <= room) ?? zoom, lines = wrapEvenly(title, room, size);
    const top = insets.top + (low ? 12 : zoom === 1 ? 32 : round(view.groundY * 0.2));
    const y = top + linesHeight(lines) * size + (low ? 6 : 12) * zoom;
    const wide = facts.map(({ label, print, total }) => max(textWidth(print(total), big) + 15 * big, textWidth(label, zoom)) + 18 * zoom);
    const longest = (letter) => max(...facts.map(({ label, print, total }) => textWidth(label, letter) + textWidth(print(total), zoom))) + 39 * zoom;
    const small = longest(zoom) <= room ? zoom : max(1, zoom - 1);
    const isRow = sum(wide) <= room, across = isRow ? sum(wide) : min(room, longest(small)), x = round((width - across) / 2);
    const line = 15 * zoom, height = isRow ? 7 * big + 24 * zoom : facts.length * line + 5 * zoom;
    const cells = facts.map((fact, i) => ({
      ...fact, ...(isRow ? { x: x + sum(wide.slice(0, i)), y, width: wide[i] } : { x, y: y + i * line, width: across }),
    }));
    return { size, lines, top, plate: { x, y, width: across, height }, cells, isRow, big, small };
  };

  // Quanto um número já subiu, e há quanto tempo parou. O dos ovos anda com a fila: um para cada filhote que passa pela porta
  const countOf = ({ total, heads }, age, { inside, since }) => {
    if (heads) return { value: total - inside, still: inside ? -1 : since };
    const share = REDUCED_MOTION ? 1 : smoothstep(age / CUES.count);
    return { value: share >= 1 ? total : floor(total * share), still: age - CUES.count };
  };
  const drawCell = (frame, view, cell, { isRow, big, small }, age, line) => {
    if (age < 0) return;
    const { x, y, width, icon, label, total, print, heads } = cell, { zoom } = view, { value, still } = countOf(cell, age, line);
    const text = print(value), color = still > 0 && still < 0.16 ? COLOR.white : COLOR.uiMid;
    const art = enlarge(SPRITES[icon], isRow ? big : zoom);
    const hop = heads && line.since < 0.09 ? 2 * zoom : 0; // o ovinho pula a cada um que sai
    if (!isRow) {
      frame.blit(art, x + 7 * zoom + round((11 * zoom - art.width) / 2), y + 5 * zoom - round((art.height - 7 * zoom) / 2) - hop);
      drawText(frame, label, x + 23 * zoom, y + 5 * zoom + round((7 * (zoom - small)) / 2), { zoom: small, color: COLOR.uiLight });
      drawText(frame, text, x + width - 8 * zoom, y + 5 * zoom, { zoom, align: 'right', color });
      return;
    }
    const full = 15 * big + textWidth(print(total), big), left = round(x + (width - full) / 2), row = y + 6 * zoom;
    frame.blit(art, left + round((11 * big - art.width) / 2), row - round((art.height - 7 * big) / 2) - hop);
    drawText(frame, text, left + 15 * big, row, { zoom: big, color });
    drawText(frame, label, x + width / 2, row + 7 * big + 5 * zoom, { zoom, align: 'center', color: COLOR.uiLight });
  };
  // Desenha, mas só entre duas linhas: fora delas tudo volta a ser o que era
  const drawBetween = ({ pixels, width, height }, top, bottom, paint) => {
    const [first, last] = [top, bottom].map((row) => clamp(row, 0, height) * width);
    const above = pixels.slice(0, first), below = pixels.slice(last);
    paint();
    pixels.set(above, 0); pixels.set(below, last);
  };
  // O resumo abre e fecha do meio para fora, como uma veneziana, com o que está escrito nele
  const drawFacts = (frame, view, layout, age, rest, line) => {
    const { plate, cells } = layout, grown = min(smoothstep((age - CUES.facts + 0.25) / 0.3), smoothstep((rest - 0.1) / 0.3));
    const tall = round(plate.height * (REDUCED_MOTION ? Number(grown > 0) : grown)), top = plate.y + ((plate.height - tall) >> 1);
    if (tall <= 6) return;
    drawPlate(frame, { ...plate, y: top, height: tall }, COLOR.uiWoodLight);
    const write = () => cells.forEach((cell, i) => drawCell(frame, view, cell, layout, age - CUES.facts - i * 0.22, line));
    if (tall === plate.height) write(); else drawBetween(frame, top + 2, top + tall - 2, write);
  };
  const draw = (frame, view, { scene, profile, world }) => {
    const { age, end } = scene, rest = end + CUES.leave - age;
    if (age < CUES.title) return;
    const layout = planFor(view, profile), tops = lineTops(layout.lines);
    drawFacts(frame, view, layout, age, rest, FILA_REFUGIO.waitingIn(world.items));
    layout.lines.forEach((text, i) => {
      const placeOf = letterFlight({ age: age - CUES.title, rest, size: layout.size, row: i });
      drawFlyingText(frame, text, view.width / 2, layout.top + tops[i] * layout.size, { zoom: layout.size, placeOf });
    });
  };

  return { isDue, isBusy, begin, skip, step, inputOf, poseOf, rainOf, frontOf, drawSmoke, drawGloom, drawEmber, draw, tell, planFor };
})();
