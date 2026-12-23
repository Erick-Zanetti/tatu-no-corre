// As telas e os momentos do jogo que as provas de desenho e de tradução percorrem. As duas constantes são código, para rodar dentro do jogo:
// SCENES devolve a lista de [nome, () => jogo pronto para desenhar]; DRAW recebe o número de uma cena e desenha tudo dela, botões inclusive.
// Os momentos que interessam: cada um devolve o jogo pronto para desenhar. Rodam dentro do jogo
export const SCENES = `(() => {
  const record = (level, i, all) => ({ done: 1, best: 1200 + i * 137, time: 380 + i * 23, eggs: all ? [true, true, true] : [i % 3 !== 1, i % 2 === 0, i % 4 === 0], seen: [true, true, i % 3 === 0], clean: all || i % 2 === 1, modes: ['ventania'] });
  const progress = (count, all) => ({ ...EMPTY_PROFILE, pequis: 240, skills: { nose: 2, pace: 5 }, totals: { smashes: 12 }, bests: { topSpeed: 480 }, done: all ? ['first', 'half', 'clean'] : ['first'], owned: [...EMPTY_PROFILE.owned, 'neck:arara'], levels: Object.fromEntries(LEVELS.slice(0, count).map((level, i) => [level.id, record(level, i, all)])) });
  const profiles = { novo: EMPTY_PROFILE, meio: progress(2, false), tudo: progress(LEVELS.length, true) }, scenes = [];
  const menu = (profile, screen, ui = {}) => { const base = createGame(view, profile, 0); return { ...base, screen, time: 100, ui: { ...base.ui, ...ui } }; };
  for (const [name, profile] of Object.entries(profiles)) {
    scenes.push(['titulo ' + name, () => menu(profile, 'title')]);
    for (const level of [0, 1, 2, LEVELS.length - 1, LEVELS.length]) scenes.push(['mapa ' + name + ' ' + level, () => menu(profile, 'map', { level })]);
    for (const skill of ['pace', 'nose']) scenes.push(['toca ' + name + ' ' + skill, () => menu(profile, 'skills', { skill })]);
    for (const [slot, id] of [['color', 'cafe'], ['neck', 'arara'], ['hat', 'miner'], ['hat', 'straw']]) if (OUTFITS[slot][id]) scenes.push(['roupas ' + name + ' ' + id, () => menu(profile, 'wardrobe', { slot, browse: { ...profile.wearing, [slot]: id } })]);
    for (const page of [0, 1]) scenes.push(['conquistas ' + name + ' ' + page, () => menu(profile, 'trophies', { page })], ['album ' + name + ' ' + page, () => menu(profile, 'album', { page })]);
    scenes.push(['ajustes ' + name, () => ({ ...menu(profile, 'title'), tuning: 'options' })]);
    for (const index of [0, 2]) {
      const run = () => { const game = startRun(createGame(view, profile, index), view, index), hero = { ...game.world.hero, chances: 2 }; return { ...game, opens: false, stateTime: 5, world: { ...game.world, hero, started: true, clock: 44.4, score: 777, pequis: 31, eggs: [1], furthest: 2400, tally: { worm: 3, birdie: 2, egg: 1 } } }; };
      const said = (text, detail) => (game) => ({ ...game, effects: { ...game.effects, banner: { text, detail, age: 0.6, life: 2.6 } } });
      scenes.push(['fuga ' + name + index, run], ['pausa ' + name + index, () => ({ ...run(), paused: true })], ['preparese ' + name + index, () => ({ ...run(), resume: 0.4 })]);
      scenes.push(['fim ' + name + index, () => ({ ...finishRun(run()), stateTime: 5 })], ['completa ' + name + index, () => ({ ...finishLevel(run()), stateTime: 9 })], ['completa2 ' + name + index, () => ({ ...finishLevel(run()), stateTime: 14 })]);
      scenes.push(['aviso ' + name + index, () => said('OVO SECRETO!', levelAt(index).eggs[1].name)(run())], ['aviso2 ' + name + index, () => said('SEGUNDA CHANCE!', 'O OVO DE EMA TE SALVOU')(run())]);
      for (const [i, { text, keys }] of [...TIPS, ...levelAt(index).items.flat().filter(({ kind }) => kind === 'sign')].entries()) if (name === 'meio') scenes.push(['dica ' + index + ' ' + i, () => { const game = run(); return { ...game, effects: { ...game.effects, banner: null, tip: { text, keys, age: 1, isSign: i >= TIPS.length, learned: () => false } } }; }]);
    }
  }
  for (const index of [0, 1, 2, LEVELS.length]) scenes.push(['abertura ' + index, () => { game = createGame(view, profiles.tudo, 0); beginRun(index); return { ...game, opens: false, effects: { ...game.effects, banner: { ...game.effects.banner, age: 1 } } }; }]);
  return scenes;
})()`;

export const DRAW = `(i) => { const [label, make] = __scenes[i]; game = make(); const screen = currentScreen({ view, game, clock: 3.3, muted: false, held: {} }), frame = display.frame; frame.pixels.fill(0); frame.shade.fill(0);
  if (game.state !== STATE.MENU) drawPlay(frame, view, game, 3.3); if (screen.scene) screen.scene(frame); screen.draw(frame); for (const button of screen.buttons) { if (button.paint) button.paint(frame); else drawWidget(frame, button, view.zoom); }
  return { label, pixels: frame.pixels, buttons: JSON.stringify(screen.buttons.map(({ id, label, area, disabled, pressed }) => [id, label, area, disabled, pressed])) }; }`;
