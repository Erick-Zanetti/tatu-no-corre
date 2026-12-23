/* =====================================================================================================
   REFÚGIO, FILA: os filhotes que ainda não conhecem o vale saem pela porta de pedra, um a um, e vão cada um para o seu ninho
   Na primeira chegada são todos os salvos; depois, só os dos ovos novos. Antes de sair, são olhinhos no escuro da porta.
   Onde cada um está só depende de há quanto tempo ele saiu: o caminho inteiro é traçado quando o vale é montado.
   ===================================================================================================== */

const FILA_REFUGIO = (() => {
  const { round, floor, sin, min, max, abs, sqrt, hypot, PI } = Math;
  const { GATE } = LUGARES_REFUGIO, { atHome, drawKid, nestAt } = MORADORES_REFUGIO;
  const CUES = deepFreeze({
    first: 5.2, later: 1.5,       // quando sai o primeiro: na chegada, com o céu já limpo, e nas outras visitas
    eyes: 1.3, wake: 0.13,        // quanto antes disso os olhinhos aparecem, e de quanto em quanto tempo se abre mais um par
    shy: [0, 0.7, 1.1],           // o primeiro sai sozinho, o segundo espia um pouco, e então vêm todos
    rush: 3, gap: [0.11, 0.26],   // em quanto tempo saem esses todos, e o menor e o maior respiro entre um e outro
    skipped: 0.4,                 // com a cena pulada, quanto falta para o primeiro
    dawn: 0.26,                   // em quanto tempo quem sai do escuro aparece inteiro
    told: 6,                      // com todos os ninhos cheios, por quanto tempo a tarja pode contar isso
    glint: 0.6,                   // quanto a fila espera, depois do último, para o ovinho da plaquinha dele brilhar
  });

  // --- Quem ainda não esteve aqui -----------------------------------------------------------------------------------------
  // O progresso guarda em "homed" os ovos de quem já veio ("campo/0"). null é um progresso de antes disso: quem está salvo já mora aqui

  const eggOf = (id, place) => `${id}/${place}`;
  const isNew = (profile, id, place) => {
    const { arrived, homed } = profile;
    return levelRecord(profile, id).eggs[place] && (!arrived || (Array.isArray(homed) && !homed.includes(eggOf(id, place))));
  };
  const homedOf = (profile) => (
    EGG_STAGES.flatMap(({ id }) => levelRecord(profile, id).eggs.flatMap((isSaved, place) => (isSaved ? [eggOf(id, place)] : [])))
  );

  // --- O caminho de quem anda ----------------------------------------------------------------------------------------------
  // Vai por trechos: como, até que x e, onde não há chão embaixo, a que altura. No último ele salta para dentro do ninho

  const PACE = deepFreeze({ anda: 222, nada: 172, voa: 240 }), GRAVITY = 1500;
  const NEXT = 26; // a que distância do ninho ele salta para dentro
  const TERRACE = [['anda', 710], ['nada', 856]]; // o terraço e a nascente, até a beirada da cachoeira
  const VALE = [['anda', 2312], ['salta', 2346], ['anda', 2368], ['salta', 2404], ['anda', 2430], ['salta', 2476], ['anda', 3100]];
  const ROADS = deepFreeze({
    pedras: [ // pelas agulhas e pelas vitórias-régias
      ...TERRACE, ['salta', 944, 118], ['anda', 974], ['salta', 1030, 69], ['anda', 1058], ['salta', 1114, 22], ['anda', 1144],
      ['salta', 1176, 3], ['anda', 1210, 3], ['salta', 1238, 3], ['anda', 1274, 3], ['salta', 1302, 3], ['anda', 1338, 3],
      ['salta', 1420], ...VALE,
    ],
    lagoa: [...TERRACE, ['salta', 906, -5], ['nada', 1404], ['salta', 1424], ...VALE],
    gruta: [...TERRACE, ['salta', 894, -5], ['nada', 880], ['salta', 852], ['anda', 640]], // desce pela queda e entra por trás dela
  });

  // Quanto demora um trecho. Um salto dura o bastante para subir, ou para cair, o que é preciso, e mais um pouco: o do impulso
  const timeOf = (kind, from, to, pace) => {
    const across = abs(to.x - from.x);
    if (kind !== 'salta') return across / (PACE[kind] * pace);
    return max(across / (PACE.anda * pace), sqrt((2 * abs(to.y - from.y)) / GRAVITY) + 0.13, 0.26);
  };
  const footingAt = (ground, kind, { x, y }) => {
    const pool = kind === 'nada' && ground.pools.find((one) => covers(one, x));
    return pool ? pool.level - 5 : floorAt(ground, x, y + 24, false);
  };
  const legsTo = (home, slot, road, ground, pace) => {
    const legs = [], start = { x: GATE.mouth + 26, y: GATE.floor - 1 };
    const go = (kind, to, level) => {
      const from = legs.at(-1)?.to ?? slot;
      legs.push({ kind, from, to, level, time: timeOf(kind, from, to, pace) });
    };
    go('salta', start);
    for (const [kind, x, level] of road) {
      const { to: from } = legs.at(-1), way = Math.sign(x - from.x), door = home.x - way * NEXT;
      const isHere = (x - door) * way >= 0 && abs(home.y - from.y) < 110; // o ninho fica neste trecho, e não por cima ou por baixo dele
      if (isHere && kind === 'salta') break;
      const end = isHere ? door : x;
      go(kind, { x: end, y: level ?? footingAt(ground, kind, { x: end, y: from.y }) }, level);
      if (isHere) break;
    }
    go('salta', home);
    return legs;
  };

  // --- O caminho de quem voa -----------------------------------------------------------------------------------------------
  // Uma linha quebrada, com as quinas arredondadas: por cima do vale até perto do ninho. Quem mora na gruta entra por trás da queda

  const SOFT = 30; // de quantos pixels para cada lado se tira a média que arredonda as quinas
  const SKY = deepFreeze([
    [330, 224], [700, 230], [880, 204], [1010, 160], [1180, 92], [1420, 90], [1700, 98], [1960, 104], [2200, 112], [2330, 170],
    [2450, 180], [2590, 126], [2720, 160], [2900, 178], [3020, 226],
  ]);
  const TO_CAVE = deepFreeze([[330, 224], [700, 226], [852, 196], [908, 120], [904, 40], [868, 30]]);
  const flightTo = (home, slot, roofed, lift) => {
    const way = roofed ? TO_CAVE : SKY.filter(([x]) => x < home.x - 70);
    const points = [slot, ...way.map(([x, y]) => ({ x, y: y + lift })), home];
    const marks = [0]; // a que distância do começo fica cada ponto
    for (let i = 1; i < points.length; i++) marks.push(marks[i - 1] + hypot(points[i].x - points[i - 1].x, points[i].y - points[i - 1].y));
    return { points, marks, long: marks.at(-1) };
  };
  const pointAt = ({ points, marks }, far) => {
    const i = max(1, marks.findIndex((mark) => mark >= far)), from = points[i - 1], to = points[i];
    const share = (far - marks[i - 1]) / (marks[i] - marks[i - 1]);
    return { x: lerp(from.x, to.x, share), y: lerp(from.y, to.y, share) };
  };
  const flyAt = ({ flight, speed }, t) => {
    const far = clamp(t * speed, 0, flight.long), soft = min(SOFT, far, flight.long - far), flutter = sin(t * 5 + flight.long) * 5;
    const [behind, here, ahead] = [far - soft, far, far + soft].map((at) => pointAt(flight, at));
    return {
      x: (behind.x + here.x + ahead.x) / 3, y: (behind.y + here.y + ahead.y) / 3 + flutter * (soft / SOFT),
      facing: ahead.x < behind.x ? -1 : 1,
    };
  };

  // --- Um filhote a caminho -------------------------------------------------------------------------------------------------

  // Onde ficam os olhos de quem espera, medidos do meio da soleira. O meio da porta fica para o tatu
  const SLOTS = deepFreeze([[-20, 9], [-9, 22], [-22, 25], [-12, 39], [-19, 12], [6, 42], [-22, 41], [15, 38], [-3, 51]]);
  const slotOf = (n) => { const [side, up] = SLOTS[n % SLOTS.length]; return { x: GATE.mouth + side, y: GATE.floor + up }; };
  const HOPS = { anda: { long: 27, high: 5 }, salta: { long: 62, high: 17 } }; // os pulinhos de quem corre: a rã dá saltos
  const isFlier = ({ habit }) => habit === 'voa' || habit === 'paira';

  const travelerOf = ({ egg, isGuest = false, frames, biome, ...spot }, n, ground) => {
    const { home, habit, roofed } = nestAt(spot, ground), slot = slotOf(n), pace = 1 + (grain(n, 3) - 0.5) * 0.12;
    const kid = { egg, isGuest, frames, biome, habit, slot, home };
    if (isFlier(kid)) {
      const flight = flightTo(home, slot, roofed, grain(n, 8) * 34 - 12), speed = PACE.voa * pace;
      return { ...kid, flight, speed, time: flight.long / speed };
    }
    const legs = legsTo(home, slot, ROADS[roofed ? 'gruta' : habit === 'nada' ? 'lagoa' : 'pedras'], ground, pace);
    const timeAfter = (count) => sum(legs.slice(0, count).map(({ time }) => time));
    const fall = legs.findIndex(({ kind, from, to }, i) => kind === 'salta' && from.y - to.y > 60 && legs[i + 1]?.kind === 'nada');
    return { ...kid, legs, time: timeAfter(legs.length), dive: fall < 0 ? null : { ...legs[fall].to, time: timeAfter(fall + 1) } };
  };
  const walkAt = ({ legs, habit }, t, ground) => {
    let i = 0, since = t;
    while (i < legs.length - 1 && since > legs[i].time) since -= legs[i++].time;
    const { kind, from, to, level, time } = legs[i], share = min(1, since / time), x = lerp(from.x, to.x, share);
    const facing = to.x < from.x ? -1 : 1, { long, high } = HOPS[habit] ?? HOPS.anda;
    if (kind === 'salta') { // uma parábola
      const push = (to.y - from.y) / time + (GRAVITY * time) / 2;
      return { x, y: from.y + push * since - (GRAVITY * since * since) / 2, facing, kind };
    }
    const y = level ?? footingAt(ground, kind, { x, y: from.y }), hops = max(1, round(abs(to.x - from.x) / long)); // pulinhos inteiros
    return { x, y: y + (kind === 'anda' ? abs(sin(share * hops * PI)) * high : 0), facing, kind };
  };
  const spotOf = (kid, t, ground) => (kid.flight ? flyAt(kid, t) : walkAt(kid, t, ground));

  // --- A fila -----------------------------------------------------------------------------------------------------------------

  const lineIn = (items) => items.find(({ kind }) => kind === 'refugioFila');
  const isOut = (items) => { const line = lineIn(items); return Boolean(line) && line.clock < line.last; }; // falta chegar alguém
  // Há quantos segundos o filhote deste ovo chegou ao ninho: menos que zero, se ainda vem pelo caminho
  const sinceHome = (items, egg) => {
    const line = lineIn(items), kid = line?.kids.find((one) => one.egg === egg);
    return kid ? line.clock - kid.leaves - kid.time : Infinity;
  };
  // Quantos ainda não passaram da porta, e há quanto tempo saiu o último que passou
  const waitingIn = (items) => {
    const line = lineIn(items), kids = line?.kids ?? [];
    const gone = kids.filter(({ leaves }) => leaves <= line.clock);
    return { inside: kids.length - gone.length, since: gone.length ? line.clock - gone.at(-1).leaves : Infinity };
  };
  const hurry = (items) => items.map((item) => (item.kind === 'refugioFila' ? { ...item, clock: max(item.clock, -CUES.skipped) } : item));

  // O que se ouve e se vê quando um sai, com uma nota acima da de quem saiu antes, quando cai na água e quando chega ao ninho
  const leaving = ({ slot, flight }, n) => [
    { type: 'signal', id: 'refugio-fila', sound: { name: 'chime', at: slot, degree: n % 8, gain: 0.8 } },
    ...(n % 3 ? [] : [{ type: 'signal', id: 'refugio-fila', sound: { name: flight ? 'flutter' : 'chirp', at: slot } }]),
  ];
  const splashing = ({ dive }) => ({ type: 'gush', at: { x: dive.x, y: dive.y + 6 }, skin: 'water', sound: 'splash' });
  const landing = ({ home }, n) => (
    { type: 'chime', at: { x: home.x, y: home.y + 8 }, tone: n % 8, colors: [COLOR.white, COLOR.ipeLight, COLOR.extra1] }
  );
  const newsOf = (kids, passes) => kids.flatMap((kid, n) => [
    ...(passes(kid.leaves) ? leaving(kid, n) : []), ...(kid.dive && passes(kid.leaves + kid.dive.time) ? [splashing(kid)] : []),
    ...(passes(kid.leaves + kid.time) ? [landing(kid, n)] : []),
  ]);

  const refugioFila = {
    // "isFirst": é a chegada. Nas outras visitas é a fila que manda guardar quem já veio e, com os trinta em casa ("isFull"), quem conta.
    // Ela anda com o tatu: aparece e fala onde ele estiver
    create: ({ kids, isFirst, isFull }, ground) => {
      const { shy, rush, gap } = CUES, pause = clamp(rush / max(1, kids.length), ...gap);
      const leavesAt = (n) => shy[n] ?? shy.at(-1) + (n - shy.length + 1) * pause;
      const travelers = kids.map((kid, n) => ({ ...travelerOf(kid, n, ground), leaves: leavesAt(n) }));
      return {
        x: 0, width: ground.map.length * 2, height: 0, waits: true, isFirst, isFull, kids: travelers,
        clock: -(isFirst ? CUES.first : CUES.later), last: max(0, ...travelers.map(({ leaves, time }) => leaves + time)),
      };
    },
    // Quando o tatu sai andando por conta própria, ninguém espera mais: vão todos atrás dele
    step: (item, { hero }, dt) => {
      const { kids, isFirst, isFull, last } = item, isOff = abs(hero.vx) > 120 || !hero.grounded;
      const tellsAll = isFull && !isFirst && kids.length > 0;
      const clock = item.clock < 0 && (isOff || !kids.length) ? 0 : item.clock + dt, passes = (at) => item.clock < at && clock >= at;
      const events = [...newsOf(kids, passes), ...(!isFirst && passes(0) ? [{ type: 'arrived' }] : [])];
      if (clock > last + (tellsAll ? CUES.told : CUES.glint)) return { item: null, events };
      const tells = tellsAll && clock > last ? 'TODOS OS FILHOTES ESTÃO EM CASA' : '';
      return { item: { ...item, clock, tells, x: hero.x - item.width / 2, height: hero.y }, events };
    },
    draw: (frame, item, stage) => {
      drawEyes(frame, item, stage);
      for (let n = item.kids.length - 1; n >= 0; n--) drawTraveler(frame, item.kids[n], item.clock - item.kids[n].leaves, stage);
    },
  };

  // Olhinhos que se abrem no escuro, um par de cada vez, e piscam. Quando um filhote sai, o próximo toma o lugar dele
  const EYE = ['.o.', 'ooo', 'o#o', '.o.'], EYE_TONES = ['white', 'ipeLight', 'white', 'poolShine', 'birdCream'].map((name) => COLOR[name]);
  const drawEye = (frame, left, top, tone, isShut) => {
    if (isShut) { frame.rect(left, top + 2, 3, 1, tone); return; }
    EYE.forEach((line, j) => [...line].forEach((dot, i) => {
      if (dot !== '.') frame.set(left + i, top + j, dot === 'o' ? tone : COLOR.ink);
    }));
  };
  const drawEyes = (frame, { kids, clock }, { lens, time }) => {
    const out = kids.filter(({ leaves }) => leaves <= clock).length;
    for (let n = out; n < min(kids.length, out + SLOTS.length); n++) {
      const { slot } = kids[n], since = clock + CUES.eyes - (n % SLOTS.length) * CUES.wake;
      if (since < 0) continue;
      const isShut = since < 0.07 || wrap(time + n * 0.77, 2.3) < 0.1, bob = round(max(0, sin(time * 7 + n * 2)) * 1.6); // impacientes
      for (const side of [-4, 0]) {
        drawEye(frame, lens.column(slot.x) + side, lens.row(slot.y + 9) - bob, EYE_TONES[n % EYE_TONES.length], isShut);
      }
    }
  };

  // Quem acabou de sair aparece aos pontinhos, do escuro para a luz
  const drawDawning = (frame, art, left, top, light) => {
    for (let y = 0; y < art.height; y++) for (let x = 0; x < art.width; x++) {
      const color = art.get(x, y);
      if (color && BAYER[((top + y) & 3) * 4 + ((left + x) & 3)] < light * 16) frame.set(left + x, top + y, color);
    }
  };
  const drawTraveler = (frame, kid, t, stage) => {
    if (t < 0 || t >= kid.time) return;
    const { lens, world: { ground } } = stage, spot = spotOf(kid, t, ground), column = lens.column(spot.x), light = t / CUES.dawn;
    if (column < -30 || column > frame.width + 30) return;
    const { frames, biome: home, habit } = kid, art = atHome(frames[0], home);
    if (light < 1) { drawDawning(frame, art, column - (art.width >> 1), lens.row(spot.y) + SINK - art.height, light); return; }
    const way = kid.flight ? habit : spot.kind === 'nada' ? 'nada' : 'anda';
    drawKid(frame, { kid: spot, facing: spot.facing, age: t * 1.7, home, frames, habit: way }, stage, { bob: 0, isOut: true });
  };

  return { eggOf, isNew, homedOf, spotOf, sinceHome, waitingIn, isOut, hurry, gadgets: { refugioFila } };
})();
