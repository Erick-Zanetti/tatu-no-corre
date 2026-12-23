// --- As fases secretas no mapa -----------------------------------------------------------------------------
// Cada uma é um medalhão pequeno, fora da trilha, com um atalho de pedrinhas até a parada ao lado dela

const NOOK_REACH = 12; // raio do medalhão

// Onde ele cabe: na tela larga, embaixo da parada alta mais próxima, a meio caminho das duas baixas ao lado dela; nas outras, entre
// duas paradas da mesma fileira
const nookSpot = ({ stops, isWide, height }, host, foot) => {
  if (isWide) {
    const high = host % 2 ? host : host + 1;
    return { x: Math.round((stops[high - 1].x + stops[high + 1].x) / 2), y: height - foot - 5 };
  }
  const here = stops[host], sides = host % 2 ? [stops[host - 1], stops[host + 1]] : [stops[host + 1], stops[host - 1]];
  const mate = sides.find((stop) => stop && Math.abs(stop.y - here.y) < 14) ?? here;
  return { x: Math.round((here.x + mate.x) / 2), y: Math.max(here.y, mate.y) + 20 };
};
const placeNooks = (plan, foot) => SECRETS.map((level, i) => {
  const host = Math.max(0, stageIndex(level.secret.beside));
  return { ...nookSpot(plan, host, foot), level, host, index: LEVELS.length + 1 + i };
});

// Pedrinhas entre a parada e o medalhão, sem entrar embaixo dele
const drawByway = (frame, from, to, scroll, isLit) => {
  const length = Math.hypot(to.x - from.x, to.y - from.y), count = Math.floor((length - NOOK_REACH - 12) / 6);
  for (let i = 1; i <= count; i++) {
    const share = (10 + i * 6) / length, x = Math.round(from.x + (to.x - from.x) * share), y = Math.round(from.y + (to.y - from.y) * share) - scroll;
    frame.rect(x - 1, y - 1, 4, 3, COLOR.soilDeep);
    frame.rect(x, y - 1, 2, 1, isLit ? COLOR.fieldLight : COLOR.smokeDark);
  }
};

const NOOK_GLINTS = Object.freeze([[-9, -9, 0], [10, -6, 0.9], [-7, 9, 1.7], [8, 8, 2.4]]);
const drawNook = (frame, { x, y, level, index }, { profile, ui }, clock) => {
  const isReady = canEnter(profile, index), token = SPRITES[isReady ? `token-${level.id}` : 'token-shut'] ?? SPRITES['token-shut'];
  const left = x - (token.width >> 1), top = y - (token.height >> 1);
  if (index === ui.level) {
    const color = haloTone(!isReady, clock);
    for (const [dx, dy] of [[-2, 0], [2, 0], [0, -2], [0, 2], [-1, -1], [1, -1], [-1, 1], [1, 1]]) frame.blit(token, left + dx, top + dy, color);
  }
  frame.blit(token, left, top);
  const { done, eggs } = levelRecord(profile, level.id);
  if (done) frame.blit(SPRITES[countEggs(eggs) === EGGS_PER_LEVEL ? 'flagGold1' : 'flagRed1'], x + 6, y - 21);
  else if (isReady && !REDUCED_MOTION) NOOK_GLINTS.forEach(([dx, dy, beat]) => { // ainda por fazer: brilha, para ser visto
    const age = (clock * 1.1 + beat) % 3;
    if (age < 0.5) frame.blit(SPRITES[age < 0.15 || age > 0.35 ? 'glint1' : 'glint2'], x + dx - 2, y + dy - 2);
  });
};

// Tira do escuro um disco do mapa: o medalhão aparece inteiro mesmo em cima de uma região trancada
const lightNook = ({ shade, width, height }, { x, y }) => {
  for (let dy = -NOOK_REACH - 2; dy <= NOOK_REACH + 2; dy++) for (let dx = -NOOK_REACH - 2; dx <= NOOK_REACH + 2; dx++) {
    const px = x + dx, py = y + dy;
    if (px >= 0 && px < width && py >= 0 && py < height && dx * dx + dy * dy < (NOOK_REACH + 2) ** 2) shade[py * width + px] = 0;
  }
};

const nooksOn = (land, profile) => land.nooks.filter(({ level }) => isOnMap(profile, level));
const drawNooks = (frame, land, game, scroll, clock) => nooksOn(land, game.profile).forEach((nook) => {
  drawByway(frame, land.stops[nook.host], nook, scroll, canEnter(game.profile, nook.index));
  const spot = { ...nook, y: nook.y - scroll };
  lightNook(frame, spot);
  drawNook(frame, spot, game, clock);
});

// --- O passeio do tatuzinho -------------------------------------------------------------------------------------

// Onde ele está: "place" é o ponto da trilha (3,5 fica no meio do caminho entre a parada 3 e a 4). Para uma fase secreta ele sai da
// trilha na parada ao lado dela, e "out" diz quanto já andou no atalho, de 0 a 1
const spotOf = (index) => {
  if (!isSecret(index)) return { place: index, nook: null, out: 0 };
  return { place: stageIndex(STAGES[index].secret.beside), nook: index, out: 1 };
};
const BYWAY_TIME = 0.45;
const walkerAt = ({ ui: { level, gazeFrom: from, gazeAt }, time }) => {
  const to = spotOf(level), spent = Math.max(0, time - gazeAt);
  if (REDUCED_MOTION) return to;
  if (from.nook !== null && from.nook === to.nook) return { ...to, out: Math.min(1, from.out + spent / BYWAY_TIME) };
  const back = from.out * BYWAY_TIME, way = to.place - from.place, walk = way ? clamp(Math.abs(way) * 0.5, 0.5, 1.5) : 0;
  if (spent < back) return { ...from, out: from.out - spent / BYWAY_TIME };
  if (spent < back + walk) return { place: from.place + way * smoothstep((spent - back) / walk), nook: null, out: 0 };
  return { ...to, out: to.nook === null ? 0 : Math.min(1, (spent - back - walk) / BYWAY_TIME) };
};
const isThere = ({ ui }, { place, out }) => { const to = spotOf(ui.level); return place === to.place && out === to.out; };

const spotPoint = (land, { place, nook, out }) => {
  const on = pointAt(land, place), to = nook === null || !out ? null : land.nooks.find(({ index }) => index === nook);
  return to ? { x: lerp(on.x, to.x, out), y: lerp(on.y, to.y - 2, out) } : on;
};
