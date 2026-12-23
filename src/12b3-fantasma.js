// --- O fantasma, desenhado -----------------------------------------------------------------------------
// Um tatu de contorno claro e miolo pontilhado, por trás do de verdade. As poses que se repetem andam com a distância, e as
// paradas, com o tempo: assim não é preciso guardar cada quadro.

const ghostPose = ({ x, y, pose }, time) => {
  if (pose === 'idle') return idlePose(time);
  if (pose === 'run' || pose === 'roll') return cyclePose(pose, x / (pose === 'run' ? 13 : 17));
  if (pose === 'climb') return cyclePose(pose, y / 9, 2);
  if (pose === 'joy') return 'joy1';
  return /^(swim|glide|dive|mire|dig)$/.test(pose) ? cyclePose(pose, time * 5, 2) : pose;
};

// O contorno vira um traço azul, os riscos escuros de dentro ficam vazios, e do resto sobra um pixel sim, um não
const ghosts = new WeakMap();
const paintGhost = (sprite) => {
  const ghost = new Raster(sprite.width, sprite.height);
  for (let y = 0; y < sprite.height; y++) for (let x = 0; x < sprite.width; x++) {
    const color = sprite.get(x, y);
    if (!color) continue;
    const isEdge = !sprite.get(x - 1, y) || !sprite.get(x + 1, y) || !sprite.get(x, y - 1) || !sprite.get(x, y + 1);
    if (isEdge) ghost.set(x, y, COLOR.uiWater);
    else if (color !== COLOR.ink && (x + y) % 2) ghost.set(x, y, COLOR.uiLight);
  }
  return ghost;
};
const ghostOf = (sprite) => ghosts.get(sprite) ?? ghosts.set(sprite, paintGhost(sprite)).get(sprite);

// Quem desafiou alguém no ranking vê o fantasma dele, com o nome em cima, mesmo com o fantasma desligado nos ajustes
const showsGhost = ({ options, ghost: { rival } }) => Boolean(options.ghost || rival);
const drawGhost = (frame, view, game, stage) => {
  const { lens, world: { clock } } = stage, { rival } = game.ghost, chased = chasedIn(game.ghost);
  const spot = chased && showsGhost(game) && game.state === STATE.PLAYING && spotAt(chased, clock);
  if (!spot || !isSeen(frame, stage, spot.x, 1)) return;
  const drawing = dressedHero(EMPTY_PROFILE.wearing)[ghostPose(spot, game.time)], sprite = ghostOf(spot.facing < 0 ? mirrorOf(drawing) : drawing);
  const top = lens.row(spot.y) + SINK - sprite.height;
  frame.blit(sprite, lens.column(spot.x) - sprite.width / 2, top);
  if (rival) drawText(frame, rival.name, lens.column(spot.x), top - 11 * view.zoom, { align: 'center', zoom: view.zoom, color: COLOR.uiWater });
};

// Na frente ou atrás dele, e por quanto: aparece em cima do tatu a cada quarto do caminho e sobe um pouco antes de sumir
const drawGap = (frame, view, game, { lens }) => {
  const { ghost: { gap }, world } = game;
  if (!gap || !showsGhost(game)) return;
  const tenths = Math.round(gap.seconds * 10), rise = Math.round(10 * smoothstep((gap.age - GHOST.gapTime * 0.7) / (GHOST.gapTime * 0.3)));
  const sign = tenths > 0 ? '+' : tenths < 0 ? '-' : '', color = tenths > 0 ? COLOR.uiAmber : COLOR.uiLeafLight;
  const text = say('{time} S', { time: `${sign}${sayTenths(Math.abs(tenths) / 10)}` });
  drawText(frame, text, lens.column(world.hero.x), lens.row(world.hero.y) - 62 - rise, { align: 'center', zoom: view.zoom, color });
};
