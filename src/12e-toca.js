// --- A toca: moldura comum às habilidades, ao visual, aos filhotes e às conquistas ----------------------

const DEN_TABS = [
  { id: 'tab-skills', screen: 'skills', text: 'HABILIDADES', icon: 'skillBurst' },
  { id: 'tab-wardrobe', screen: 'wardrobe', text: 'VISUAL', icon: 'iconHat' },
  { id: 'tab-album', screen: 'album', text: 'FILHOTES', icon: 'egg1' },
];
// As abas; numa tela muito estreita, só a que está aberta diz o nome
const denTabs = ({ zoom }, game, room) => {
  const { screen } = game;
  const tabs = DEN_TABS.map((tab) => ({
    ...tab, style: tab.screen === screen ? GOLD : WOOD, pressed: tab.screen === screen, action: { type: 'open', screen: tab.screen },
    hasNews: tab.screen !== screen && hasNewsIn(game, tab.screen),
  }));
  const need = sum(tabs.map((tab) => slimWidth(tab, zoom) - 8 * zoom)) + 4 * zoom * (tabs.length - 1), isRoomy = need <= room;
  return fitWidths(tabs.map((tab) => (isRoomy || tab.pressed ? tab : { ...tab, text: '', label: sentenceCase(say(tab.text)) })), room, 4 * zoom, zoom);
};

// A conta do canto: os pequis, que se gastam aqui, ou, no álbum e nas conquistas, quantos ovos e quantas medalhas ele já tem
const denCount = ({ profile, screen }) => {
  if (screen === 'album') return { icon: 'eggSaved', text: `${secretsFound(profile)}/${EGGS_IN_ALL}` };
  if (screen === 'trophies') return { icon: 'iconTrophy', text: `${profile.done.length}/${ACHIEVEMENTS.length}` };
  return { icon: 'iconPequi', text: String(profile.pequis) };
};

const DEN_TITLES = Object.freeze(['TOCA DO TATU', 'TOCA']); // numa tela estreita, só o segundo, ou nenhum
// As linhas da moldura: o alto, a altura da barra, a linha das abas e onde começa o miolo
const denRows = (view, hasTabs = true) => {
  const { zoom, insets } = view, bar = 18 * zoom, top = insets.top + 6;
  const tabsY = hasTabs && !isLow(view) ? top + bar + 4 * zoom : top;
  return { top, bar, tabsY, bodyTop: tabsY + bar + 6 * zoom };
};
const denFrame = (view, game, titles) => {
  const { screen, ui: { home = 'title' } = {} } = game;
  const { zoom, width, insets } = view;
  const low = isLow(view);
  const hasTabs = screen !== 'trophies';
  const { top, bar, tabsY, bodyTop } = denRows(view, hasTabs);
  const sideRoom = low ? Math.max(24 * zoom + 14, textWidth(denCount(game).text, zoom) + 13 * zoom + 16) + Math.max(insets.left, insets.right) : 8;
  const tabs = hasTabs ? denTabs(view, game, width - sideRoom * 2) : [];
  const back = {
    id: 'back',
    label: 'Voltar',
    icon: 'iconLeft',
    action: { type: 'open', screen: home },
    area: { x: insets.left + 8, y: top, width: 24 * zoom, height: bar },
  };
  return {
    bodyTop,
    buttons: [back, ...lineUp(tabs, { x: 0, width, y: tabsY, height: bar }, 4 * zoom)],
    draw: (frame) => {
      const { text: amount, icon } = denCount(game);
      const right = width - insets.right - 10;
      const sides = textWidth(amount, zoom) + 20 * zoom + width - right;
      const heading = titles.map((title) => say(title)).find((name) => textWidth(name, zoom) <= width - sides * 2);
      // e, numa tela baixa, as abas tomam o lugar do título
      if (heading && (!hasTabs || !low)) drawText(frame, heading, width / 2, top + 6 * zoom, { align: 'center', zoom });
      drawText(frame, amount, right, top + 6 * zoom, { align: 'right', zoom, color: COLOR.uiMid });
      const art = enlarge(SPRITES[icon], zoom);
      frame.blit(art, right - textWidth(amount, zoom) - 3 * zoom - art.width, top + Math.round(9.5 * zoom - art.height / 2));
    },
  };
};

// Onde ficam o tatu e o painel: lado a lado com a tela deitada, um sobre o outro com ela em pé. "drop" é quanto falta para o painel subir
const denAreas = (view, bodyTop, drop = 0) => {
  const { width, height, insets, portrait, zoom } = view;
  const bottom = height - insets.bottom - 8;
  const left = insets.left + 8;
  const right = width - insets.right - 8;
  if (portrait) {
    const floorY = bodyTop + Math.round((bottom - bodyTop) * 0.3);
    return { floorY, top: bodyTop, panel: { x: left, y: floorY + 8 + drop, width: right - left, height: bottom - floorY - 8 } };
  }
  // o lampião fica à mostra, e cinco miniaturas cabem lado a lado
  const panelX = Math.min(planBurrow({ width, height, floorY: bottom }).lamp.x + 18, right - 147 * zoom);
  return { floorY: bottom, top: bodyTop, panel: { x: panelX, y: bodyTop + drop, width: right - panelX, height: bottom - bodyTop } };
};

// Onde o painel ocupa tudo, o piso fica atrás dele
const hiddenFloor = ({ height }) => height - 8;
// As alturas de piso que a toca pode ter nesta tela
const denFloors = (view) => [denAreas(view, denRows(view).bodyTop).floorY, hiddenFloor(view)];

// As setas que viram a página, quando há mais de uma. "areaOf" diz onde fica a de trás (-1) e a da frente (1), e "traits" é o que a tela
// acrescenta às duas
const PAGE_ARROWS = deepFreeze([
  { id: 'page-left', label: 'Página anterior', icon: 'iconLeft', step: -1 }, { id: 'page-right', label: 'Próxima página', icon: 'iconRight', step: 1 },
]);
const pageArrows = (page, pages, areaOf, traits) => (pages < 2 ? [] : PAGE_ARROWS.map(({ step, ...arrow }) => ({
  ...arrow, ...traits, disabled: page + step < 0 || page + step >= pages, action: { type: 'page', to: page + step }, area: areaOf(step),
})));

// Nível de uma habilidade: bolinhas ou, quando falta altura ("slim"), tracinhos
const drawPips = (frame, x, y, level, zoom, slim) =>
  SKILL_PRICES.forEach((_, i) => {
    const left = x + i * 10 * zoom;
    const reached = i < level;
    if (slim) frame.rect(left, y, 8 * zoom, 2 * zoom, reached ? COLOR.uiMid : COLOR.uiWood);
    else frame.blit(enlarge(SPRITES[reached ? 'pip' : 'pipEmpty'], zoom), left, y);
  });

// Uma habilidade na lista, de cima para baixo e em pixels de letra: onde fica cada texto e onde ficam as bolinhas
const stackSkill = (skill, info, slim) => {
  const lines = [say(skill.name), ...info], tops = lineTops(lines).map((top, i) => top + Number(i > 0));
  const pips = tops.at(-1) + (slim || info.length ? 9 : 10) + mostOverhang(lines.at(-1), 'hang');
  return { lines, tops, pips, height: pips + (slim ? 2 : 8) };
};

// Linhas da lista de habilidades. Se couber, cada uma traz a sua explicação; senão, aparece só a da escolhida: no rodapé ou, com o
// celular deitado, numa plaquinha ao lado ("aside"), em cima do tatu, para as linhas ficarem do tamanho do dedo
const planSkills = (view, panel) => {
  const { zoom, insets } = view;
  const buttonWidth = 48 * zoom;
  const textX = panel.x + 10 + 22 * zoom;
  const textRoom = panel.x + panel.width - buttonWidth - 14 - textX;
  const room = panel.height - 12;
  const infos = SKILLS.map(({ info }) => wrapText(say(info), textRoom, zoom));
  const needs = infos.map((lines, i) => (stackSkill(SKILLS[i], lines, false).height + 2) * zoom);
  const roomy = sum(needs) <= room;
  const aside = !roomy && isLow(view) ? { x: insets.left + 8, y: panel.y, width: panel.x - insets.left - 16 } : null;
  const hints = SKILLS.map(({ info }) => (aside ? wrapEvenly : wrapText)(say(info), (aside ?? panel).width - 20, zoom));
  const footer = roomy || aside ? 0 : (6 + Math.max(...hints.map(linesHeight))) * zoom;
  const heights = needs.map((need) =>
    Math.floor(roomy ? need + (room - sum(needs)) / SKILLS.length : (room - footer) / SKILLS.length),
  );
  return {
    buttonWidth,
    textX,
    textRoom,
    roomy,
    aside,
    hints,
    footerY: panel.y + panel.height - footer,
    rows: SKILLS.map((skill, i) => ({
      skill,
      info: roomy ? infos[i] : [],
      height: heights[i],
      y: panel.y + 6 + sum(heights.slice(0, i)),
    })),
  };
};

// Quanto cada nível dá, pelas contas das próprias regras (abilitiesFrom): em % ou, no faro, em vezes o alcance do primeiro nível
const percentOf = (part) => `+${Math.round(part * 100)}%`;
const SKILL_GAINS = Object.freeze({
  pace: ({ pace }) => percentOf(pace - 1),
  burst: ({ acceleration }) => percentOf(acceleration - 1),
  leap: ({ jump }) => percentOf(jump ** 2 - 1), // a altura do pulo cresce com o quadrado da velocidade de saída
  shell: ({ speedKept }) => percentOf(speedKept / CONFIG.stumble.speedKept - 1),
  // o primeiro nível do faro é ele começar: não há ganho a comparar
  nose: ({ sniff }) => (sniff > CONFIG.skills.sniff ? `×${Math.round(sniff / CONFIG.skills.sniff)}` : ''),
});
const skillGain = (id, level) => SKILL_GAINS[id](abilitiesFrom({ [id]: level }));

// O ganho do nível de agora e, depois da setinha, o do próximo; sem espaço para os dois, só o do próximo
const drawGain = (frame, { id, level }, { x, y, room }, zoom) => {
  const isTop = level === SKILL_PRICES.length, now = level ? skillGain(id, level) : '', next = isTop ? '' : skillGain(id, level + 1);
  const arrow = isTop ? 0 : 7 * zoom, ahead = arrow + (next ? textWidth(next, zoom) : 0);
  const behind = now ? textWidth(now, zoom) + 4 * zoom : 0;
  const isWhole = behind + ahead <= room, at = isWhole ? x + behind : x;
  if (!isWhole && (isTop || ahead > room)) return;
  if (isWhole && now) drawText(frame, now, x, y, { zoom, color: isTop ? COLOR.uiMid : COLOR.uiLight });
  if (!next) return;
  for (let k = 0; k < 3; k++) frame.rect(at + k * zoom, y + (k + 1) * zoom, zoom, (5 - k * 2) * zoom, COLOR.uiMid);
  drawText(frame, next, at + arrow, y, { zoom, color: COLOR.uiMid });
};

// A festa de uma compra: há quanto tempo foi, de 0 a 1, e as faíscas em volta do tatu, com o ganho novo subindo
const PARTY = Object.freeze({ time: 1.1, from: 26, to: 62, rise: 16 });
const partyAge = ({ ui: { bought }, time }, id = bought?.id) => (bought && bought.id === id ? (time - bought.at) / PARTY.time : 1);
const drawParty = (frame, view, game, { floorY, top }) => {
  const age = partyAge(game);
  if (age >= 1) return;
  const { hero } = planBurrow({ width: view.width, height: view.height, floorY });
  const { width, height } = dressedHero(game.profile.wearing).idle1;
  const isBig = floorY - top >= height * 2 - 8, size = isBig ? 1 : 0.5, tall = height * 2 * size;
  const ring = { from: PARTY.from * size, to: Math.max(PARTY.to, width) * size };
  drawSparks(frame, { ...ring, x: hero.x, y: floorY - tall / 2, age, count: 18 }, view.zoom);
  const id = game.ui.bought.id.replace('skill-', '');
  const gain = SKILL_GAINS[id] ? skillGain(id, game.profile.skills[id]) : '';
  if (!gain) return;
  const y = Math.max(top, floorY - tall - 10 * view.zoom - Math.round(smoothstep(age * 2) * PARTY.rise));
  drawText(frame, gain, hero.x, y, { align: 'center', zoom: view.zoom + 1, color: COLOR.uiMid });
};

// O que falta para pagar, enquanto o botão acabou de dizer que não dá
const skillRefusal = (game, id) => {
  const missing = (nextSkillPrice(game.profile, id) ?? 0) - game.profile.pequis;
  return missing > 0 && isRefused(game, `skill-${id}`) ? say('FALTAM {n} PEQUIS', { n: missing }) : null;
};

// O preço de cada uma e, sem as explicações à vista, a linha inteira, que mostra a dela sem comprar nada
const skillButtons = ({ zoom, unit }, game, panel, { buttonWidth, roomy, rows }) => {
  const { profile, ui } = game, priceOf = (id) => nextSkillPrice(profile, id) ?? Infinity;
  const reach = Math.max(profile.pequis, Math.min(...SKILLS.map(({ id }) => priceOf(id))));
  // O foco começa na que se pode pagar ou, sem pequis, na mais barata
  const best = SKILLS.find(({ id }) => priceOf(id) < Infinity && priceOf(id) <= reach)?.id;
  const buyButton = ({ skill, y, height }) => {
    const { id } = skill, level = profile.skills[id] ?? 0, price = nextSkillPrice(profile, id), isTop = price === null;
    const tall = Math.min(18 * zoom, height - 3);
    const offer = isTop ? 'No máximo' : say('Melhorar por {n} pequis', { n: price });
    return {
      id: `skill-${id}`, text: isTop ? 'MAX' : String(price), icon: isTop ? 'iconCheck' : 'iconPequi', nudge: nudgeOf(game, `skill-${id}`),
      disabled: isTop, style: !isTop && profile.pequis >= price ? GOLD : DULL, isFirst: id === best, tight: height * unit < 40,
      label: say('{name}, nível {level} de {most}. {info}. {offer}', { ...skill, level, most: SKILL_PRICES.length, offer }),
      action: { type: 'buySkill', id }, peek: { type: 'lookSkill', id },
      area: { x: panel.x + panel.width - buttonWidth - 7, y: y + Math.round((height - tall) / 2), width: buttonWidth, height: tall },
    };
  };
  const askButton = ({ skill, y, height }) => ({
    id: `about-${skill.id}`, label: say('O que faz {name}', skill), pressed: skill.id === ui.skill, tight: true, clear: true,
    action: { type: 'lookSkill', id: skill.id },
    area: { x: panel.x + 5, y, width: panel.width - buttonWidth - 16, height: height - 1 },
    paint: () => {}, // com as teclas, a explicação acompanha o botão do preço
  });
  return [...(roomy ? [] : rows.map(askButton)), ...rows.map(buyButton)];
};

// Uma linha da lista: o desenho, o nome, o que faz e o nível, com o que ele dá e o que o próximo dará
const drawSkillRow = (frame, { zoom }, game, panel, { textX, textRoom, roomy }, { skill, info, y, height }) => {
  const { id } = skill, icon = enlarge(SPRITES[skill.icon], zoom), level = game.profile.skills[id] ?? 0;
  const slim = height < (stackSkill(skill, info, false).height + 2) * zoom;
  const { lines, tops, pips, height: tall } = stackSkill(skill, info, slim);
  const air = clamp(Math.floor((height / zoom - tall) / 5), 0, 4); // com altura de sobra, as bolinhas se afastam do texto
  const top = y + Math.round((height - (tall + air) * zoom) / 2), pipsY = top + (pips + air) * zoom;
  // A recusa ocupa o lugar da explicação; se tiver mais linhas do que ela, fica numa só, em letra menor
  const refusal = roomy ? skillRefusal(game, id) : null, told = refusal ? wrapText(refusal, textRoom, zoom) : [];
  const isWrapped = told.length <= info.length, said = refusal ? [lines[0], ...(isWrapped ? told : [refusal])] : lines;
  const nameColor = roomy || id === game.ui.skill ? COLOR.uiMid : COLOR.uiLight, infoColor = refusal ? COLOR.uiAmber : COLOR.uiLight;
  frame.blit(icon, panel.x + 9, y + Math.round((height - icon.height) / 2));
  said.forEach((text, i) => drawText(frame, text, textX, top + tops[i] * zoom, {
    zoom: isWrapped ? zoom : zoomFor(text, textRoom, zoom), color: i ? infoColor : nameColor,
  }));
  drawPips(frame, textX, pipsY, level, zoom, slim);
  const aside = slim ? textWidth(lines[0], zoom) + 9 * zoom : SKILL_PRICES.length * 10 * zoom + 5 * zoom; // na linha baixa, ao lado do nome
  drawGain(frame, { id, level }, { x: textX + aside, y: slim ? top : pipsY, room: textRoom - aside }, zoom);
  const newPip = { x: textX + ((level - 1) * 10 + 4) * zoom, y: pipsY + (slim ? 1 : 4) * zoom, age: partyAge(game, `skill-${id}`) };
  drawSparks(frame, { ...newPip, from: 3 * zoom, to: 17 * zoom, count: 10 }, zoom);
};

// A explicação da escolhida, onde não cabem todas: no rodapé ou na plaquinha ao lado
const drawSkillHint = (frame, { zoom }, game, panel, { aside, hints, footerY }) => {
  const chosen = SKILLS.findIndex(({ id }) => id === game.ui.skill), refusal = skillRefusal(game, game.ui.skill);
  const hint = refusal ? [refusal] : hints[chosen], color = refusal ? COLOR.uiAmber : aside ? COLOR.uiLight : COLOR.uiMid;
  if (!aside) return drawLines(frame, hint, panel.x + panel.width / 2, footerY, { zoom, align: 'center', colorOf: () => color });
  const lines = [say(SKILLS[chosen].name), ...hint];
  drawPanel(frame, { ...aside, height: (linesHeight(lines) + 13) * zoom }, COLOR);
  const colorOf = (i) => (i ? color : COLOR.uiMid);
  return drawLines(frame, lines, aside.x + aside.width / 2, aside.y + 7 * zoom, { zoom, align: 'center', colorOf });
};

const skillsScreen = (view, game) => {
  const base = denFrame(view, game, DEN_TITLES), areas = denAreas(view, base.bodyTop, entryDrop(game));
  const { panel } = areas, plan = planSkills(view, panel);
  return {
    ...areas,
    buttons: [...base.buttons, ...skillButtons(view, game, panel, plan)],
    draw: (frame) => {
      drawPanel(frame, panel, COLOR);
      plan.rows.forEach((row) => drawSkillRow(frame, view, game, panel, plan, row));
      if (!plan.roomy) drawSkillHint(frame, view, game, panel, plan);
      drawParty(frame, view, game, areas);
      base.draw(frame);
    },
  };
};

// --- Guarda-roupa: todas as peças à vista, cada uma na miniatura do próprio tatu -------------------------
// Se as três listas não couberem com as miniaturas no tamanho das letras, mostra uma por vez, com abas

const SLOTS = [
  { slot: 'color', name: 'COR' },
  { slot: 'neck', name: 'PESCOÇO' },
  { slot: 'hat', name: 'CABEÇA' },
];
const THUMB = { width: 26, height: 23 };

// Recorte do quadro que melhor mostra a peça: a bola para o casco, a cabeça para lenços e chapéus
const THUMB_VIEWS = {
  color: () => ({ sprite: dressedHero({ hat: 'none', neck: 'red' }).roll1, x: 9, y: 10 }),
  neck: (id) => ({ sprite: standingHero({ hat: 'none', neck: id }).idle1, x: 13, y: 12 }),
  hat: (id) => ({ sprite: standingHero({ hat: id, neck: 'red' }).idle1, x: 13, y: 3 }),
};

// As cores da peça ganham números próprios (swatchOf), para dez cascos diferentes aparecerem ao mesmo tempo na tela
const thumbs = new Map();
const thumbOf = (slot, id) => {
  const key = `${slot}:${id}`;
  if (!thumbs.has(key)) {
    const { sprite, x, y } = THUMB_VIEWS[slot](id);
    const thumb = new Raster(THUMB.width, THUMB.height);
    const tones = slot === 'hat' ? {} : findOutfit(slot, id).tones;
    const own = new Map(
      Object.entries(tones)
        .filter(([name]) => !name.startsWith('skin'))
        .map(([name, hex]) => [COLOR[name], swatchOf(hex)]),
    );
    thumb.blit(sprite, -x, -y);
    thumb.pixels.forEach((color, i) => {
      if (own.has(color)) thumb.pixels[i] = own.get(color);
    });
    thumbs.set(key, thumb);
  }
  return thumbs.get(key);
};

// Faz a próxima miniatura que falta e devolve se havia alguma por fazer
const THUMB_KEYS = SLOTS.flatMap(({ slot }) => Object.keys(OUTFITS[slot]).map((id) => [slot, id]));
const readyThumb = () => {
  const missing = thumbs.size < THUMB_KEYS.length && THUMB_KEYS.find(([slot, id]) => !thumbs.has(`${slot}:${id}`));
  if (missing) thumbOf(...missing);
  return Boolean(missing);
};

// Situação de uma peça para este jogador: em uso, guardada, prêmio de conquista ou à venda
const pieceOf = ({ reward }) => Object.entries(reward)[0]; // o prêmio de uma conquista: [lista, peça]
const outfitStatus = (profile, slot, id) => {
  const owned = profile.owned.includes(`${slot}:${id}`);
  const prize = rewardedBy(slot, id);
  const { name: key, price = 0 } = findOutfit(slot, id), name = say(key);
  const missing = price - profile.pequis;
  if (owned) return { name, owned, detail: say(profile.wearing[slot] === id ? 'EM USO' : 'NA GAVETA') };
  if (prize) return { name, owned, mark: 'iconLock', detail: prize.hidden ? say('PRÊMIO DE UM SEGREDO') : say('PRÊMIO: {name}', prize) };
  return {
    name,
    owned,
    mark: 'iconPequi',
    price,
    affordable: missing <= 0,
    detail: missing > 0 ? say('FALTAM {n} PEQUIS', { n: missing }) : say('PODE COMPRAR'),
  };
};

// O preço embaixo da miniatura: em dourado, o que os pequis pagam
const drawPriceTag = (frame, { x, y, width }, { price, affordable }, zoom) => (
  drawText(frame, String(price), x + width / 2, y, { align: 'center', zoom, color: affordable ? COLOR.uiMid : COLOR.uiStone })
);

const drawThumb = (frame, area, slot, id, { mark, worn = false, looking = false, owned = true }, zoom) => {
  const size = Math.max(1, Math.min(Math.floor((area.width - 2) / THUMB.width), Math.floor((area.height - 2) / THUMB.height)));
  const picture = enlarge(thumbOf(slot, id), size);
  frame.rect(area.x, area.y, area.width, area.height, worn ? COLOR.uiMid : looking ? COLOR.uiLight : COLOR.uiInk);
  frame.rect(area.x + 1, area.y + 1, area.width - 2, area.height - 2, owned ? COLOR.uiWood : COLOR.uiWoodDark);
  frame.blit(picture, centered(area.x, area.width, picture.width), centered(area.y, area.height, picture.height));
  if (!mark) return;
  const icon = enlarge(SPRITES[mark], Math.min(zoom, size)); // a marca não pode esconder a peça
  frame.blit(icon, area.x + area.width - icon.width, area.y + area.height - icon.height);
};

// Medidas do guarda-roupa: peças por linha, se as três listas cabem de uma vez e onde fica cada coisa. Se couber, cada lista fica
// numa linha só; e, com altura de sobra, o preço vai embaixo da peça ("tag" é a altura dele)
const PRICE_TAG = 10;
const planWardrobe = ({ zoom, unit }, panel, chosen) => {
  const longest = Math.max(...SLOTS.map(({ slot }) => Object.keys(OUTFITS[slot]).length));
  const rowsFor = (columns) => Math.ceil(longest / columns); // peças novas ganham linha própria
  const footer = 25 * zoom, room = panel.height - 8 - footer, inner = panel.width - 14, low = THUMB.height * zoom + 4;
  const fits = (columns, height) => inner / columns - 3 >= THUMB.width * zoom && height / rowsFor(columns) >= low;
  const holdsFinger = (columns) => (inner / columns) * unit >= 40;
  const together = [longest, 10, 5].filter((columns) => columns === 5 || holdsFinger(columns))
    .find((columns) => fits(columns, room / SLOTS.length - 11 * zoom - 2));
  const tabbed = !together, columns = together ?? 5, rows = rowsFor(columns);
  const shown = tabbed ? SLOTS.filter(({ slot }) => slot === chosen) : SLOTS;
  const heading = (tabbed ? 19 : 11) * zoom, slotHeight = Math.floor(room / shown.length);
  const rowsRoom = slotHeight - heading - (tabbed ? 0 : 2);
  const tag = rowsRoom / rows >= low + PRICE_TAG * zoom ? PRICE_TAG * zoom : 0;
  const cell = { width: Math.floor(inner / columns), height: Math.min(Math.floor(rowsRoom / rows), 36 * zoom + tag) };
  const cellArea = (top, i) => ({
    x: panel.x + 7 + (i % columns) * cell.width,
    y: top + heading + Math.floor(i / columns) * cell.height,
    width: cell.width - 2,
    height: cell.height - 2,
  });
  return {
    tabbed,
    cellArea,
    tag,
    lists: shown.map((list, i) => ({ ...list, top: panel.y + (tabbed ? 5 : 6) + i * slotHeight })),
    footerY: panel.y + panel.height - footer - 3,
  };
};

const slotTabs = ({ zoom }, panel, { slot: chosen, browse }) => {
  const tabs = SLOTS.map(({ slot, name }) => ({
    id: `slot-${slot}`,
    text: name,
    style: slot === chosen ? GOLD : WOOD,
    pressed: slot === chosen,
    action: { type: 'tryOn', slot, id: browse[slot] },
  }));
  return lineUp(fitWidths(tabs, panel.width - 12, 3 * zoom, zoom), { ...panel, y: panel.y + 5, height: 17 * zoom }, 3 * zoom);
};

const thumbButton = (game, zoom, { slot, name }, id, { area, tag, hasNews }) => {
  const { profile, ui } = game, status = outfitStatus(profile, slot, id), key = `${slot}-${id}`;
  const isSold = tag > 0 && !status.owned && status.price > 0;
  const picture = { ...area, height: area.height - tag }, nudge = nudgeOf(game, key) * zoom;
  const worn = profile.wearing[slot] === id;
  const looking = ui.browse[slot] === id;
  const told = say(status.price ? '{slot}: {name}, {n} pequis, {detail}' : '{slot}: {name}, {detail}', { ...status, slot: name, n: status.price });
  return {
    id: key,
    hasNews,
    label: lowerCase(told),
    pressed: looking,
    isFirst: looking && slot === ui.slot,
    tight: true,
    action: { type: 'browse', slot, id },
    peek: { type: 'tryOn', slot, id },
    area,
    paint: (frame) => {
      const looks = { ...status, mark: isSold ? null : status.mark, worn, looking };
      drawThumb(frame, { ...picture, x: picture.x + nudge }, slot, id, looks, zoom);
      if (isSold) drawPriceTag(frame, { ...area, y: area.y + area.height - tag + 2 * zoom }, status, zoom);
      drawChosen(frame, { id: key, area }, zoom);
      if (hasNews) drawNews(frame, picture, zoom);
    },
  };
};

// Compra da peça escolhida; não há o que comprar se ela já é do jogador ou se é prêmio
const purchaseButtons = ({ zoom }, panel, footerY, { slot, browse }, { owned, price, name, affordable }) => {
  if (owned || price === undefined) return [];
  const width = textWidth(say('COMPRAR'), zoom) + 6 * zoom;
  return [
    {
      id: 'buy',
      label: say('Comprar {name} por {n} pequis', { name, n: price }),
      text: 'COMPRAR',
      style: affordable ? GOLD : DULL,
      action: { type: 'buyOutfit', slot },
      heir: `${slot}-${browse[slot]}`,
      area: { x: panel.x + panel.width - width - 7, y: footerY + 2 * zoom, width, height: 19 * zoom },
    },
  ];
};

// Um texto no espaço que há: na letra da tela, numa linha só, ou em letra miúda e em quantas linhas precisar
const squeeze = (text, room, zoom) => (
  textWidth(text, zoom) <= room ? { lines: [text], letter: zoom } : { lines: wrapText(text, room, 1), letter: 1 }
);

// Nome e situação da peça escolhida, com letra menor se o botão de comprar tomar o espaço
const NOTE_STEP = 12; // da linha do nome à da situação, em pixels de letra; com cedilha em cima e acento embaixo, mais
const drawLookedOutfit = (frame, zoom, panel, footerY, { name, price, detail, isRefused: isTold }, [buy]) => {
  const room = panel.width - 18 - (buy ? buy.area.width : 0);
  const full = price ? say('{n} PEQUIS. {detail}', { n: price, detail }) : detail;
  const note = buy && textWidth(full, zoom) > room ? detail : full, noteY = footerY + 14 * zoom, x = panel.x + 9;
  const title = squeeze(name, room, zoom), told = squeeze(note, room, zoom), step = Math.max(NOTE_STEP, pitchOf(note, name));
  drawLines(frame, title.lines, x, noteY - step * zoom, { zoom: title.letter, colorOf: () => COLOR.uiMid });
  drawLines(frame, told.lines, x, noteY, { zoom: told.letter, colorOf: () => (isTold ? COLOR.uiAmber : COLOR.uiLight) });
};

const wardrobeScreen = (view, game) => {
  const base = denFrame(view, game, DEN_TITLES);
  const areas = denAreas(view, base.bodyTop, entryDrop(game));
  const { panel } = areas;
  const { zoom } = view;
  const { profile, ui } = game;
  const { tabbed, cellArea, tag, lists, footerY } = planWardrobe(view, panel, ui.slot);
  const status = outfitStatus(profile, ui.slot, ui.browse[ui.slot]);
  const purchase = purchaseButtons(view, panel, footerY, ui, status).map((button) => ({ ...button, nudge: nudgeOf(game, button.id) }));
  const looked = { ...status, isRefused: isRefused(game, purchase.length ? 'buy' : `${ui.slot}-${ui.browse[ui.slot]}`) };
  const news = newsIn(game).wardrobe;
  const pieces = lists.flatMap((list) => Object.keys(OUTFITS[list.slot]).map((id, i) => (
    thumbButton(game, zoom, list, id, { area: cellArea(list.top, i), tag, hasNews: news.includes(`${list.slot}:${id}`) }))));
  return {
    ...areas,
    buttons: [...base.buttons, ...(tabbed ? slotTabs(view, panel, ui) : []), ...pieces, ...purchase],
    draw: (frame) => {
      drawPanel(frame, panel, COLOR);
      if (!tabbed) lists.forEach(({ name, top }) => drawText(frame, say(name), panel.x + 9, top + zoom, { zoom }));
      drawLookedOutfit(frame, zoom, panel, footerY, looked, purchase);
      drawParty(frame, view, game, areas);
      base.draw(frame);
    },
  };
};

// --- Conquistas --------------------------------------------------------------------------------------

// Palavra composta que sozinha não cabe na linha quebra no hífen
const splitWide = (word, room, zoom) => word.split(/(?<=-)/).reduce((list, part) => {
  const last = list.at(-1);
  return last && textWidth(last + part, zoom) <= room ? [...list.slice(0, -1), last + part] : [...list, part];
}, []).join(' ');

// O nome e a explicação de uma conquista, em linhas que cabem na largura, e a altura delas até a barra: a cedilha da última linha e as
// letras largas descem um pouco mais. Se uma palavra sozinha não couber, a letra diminui
const goalLines = (goal, room, zoom) => {
  const names = wrapText(say(goal.name).split(' ').map((word) => splitWide(word, room, zoom)).join(' '), room, zoom);
  const lines = [...names, ...wrapText(say(goal.info), room, zoom)];
  if (zoom > 1 && widestOf(lines, zoom) > room) return goalLines(goal, room, zoom - 1);
  const air = 1 + Math.max(wideReach() / 2, mostOverhang(lines.at(-1), 'hang'));
  return { lines, named: names.length, letter: zoom, height: (linesHeight(lines) + air) * zoom };
};

// Medidas da lista: em uma ou duas colunas e em quantas páginas for preciso, todas do mesmo tamanho
const planTrophies = (view, bodyTop, wantedPage, drop) => {
  const { width, height, insets, portrait } = view;
  const zoom = isLow(view) ? 1 : view.zoom; // com o celular deitado, letra menor para caber tudo de uma vez
  const area = {
    x: insets.left + 8,
    y: bodyTop + drop,
    width: width - insets.left - insets.right - 16,
    height: height - insets.bottom - 8 - bodyTop,
  };
  const columns = !portrait && area.width >= 430 * zoom ? 2 : 1;
  const cellWidth = Math.floor((area.width - 14) / columns);
  const prizeWidth = THUMB.width * zoom + 4;
  const textX = 20 * zoom;
  const textRoom = cellWidth - textX - prizeWidth - 10;
  const smallest = Math.max(...ACHIEVEMENTS.map((goal) => goalLines(goal, textRoom, zoom).height)) + 11 * zoom + 3;
  const footer = 20 * zoom;
  const room = area.height - 12;
  const wanted = Math.ceil(ACHIEVEMENTS.length / columns);
  const pagesFor = (space) => Math.ceil(wanted / Math.max(1, Math.floor(space / smallest)));
  const pages = pagesFor(room) === 1 ? 1 : pagesFor(room - footer);
  const perColumn = Math.ceil(wanted / pages);
  const cellHeight = Math.min(Math.floor((room - (pages > 1 ? footer : 0)) / perColumn), Math.round(smallest * 1.35));
  const cellArea = (i) => ({
    x: area.x + 7 + Math.floor(i / perColumn) * cellWidth,
    y: area.y + 6 + (i % perColumn) * cellHeight,
    width: cellWidth - 6,
    height: cellHeight,
  });
  return {
    area,
    pages,
    page: Math.min(wantedPage, pages - 1),
    perPage: perColumn * columns,
    cellArea,
    footerY: area.y + area.height - footer,
    sizes: { zoom, textX, textRoom, prizeWidth },
  };
};

const trophiesScreen = (view, game) => {
  const base = denFrame(view, game, ['CONQUISTAS']);
  const { area, pages, page, perPage, cellArea, footerY, sizes } = planTrophies(view, base.bodyTop, game.ui.page, entryDrop(game));
  const { zoom } = sizes;
  const arrows = pageArrows(page, pages, (step) => (
    { x: centered(area.x, area.width, 24 * zoom) + step * 46 * zoom, y: footerY - 3, width: 24 * zoom, height: 17 * zoom }
  ), { isFirst: true });
  return {
    // o foco começa nas setas ou, sem elas, em voltar
    buttons: [...arrows, ...base.buttons.map((button) => ({ ...button, isFirst: button.id === 'back' }))],
    draw: (frame) => {
      const news = newsIn(game).trophies;
      drawPanel(frame, area, COLOR);
      ACHIEVEMENTS.slice(page * perPage, (page + 1) * perPage).forEach((goal, i) =>
        drawAchievement(frame, cellArea(i), goal, { profile: game.profile, hasNews: news.includes(goal.id) }, sizes),
      );
      if (pages > 1)
        drawText(frame, `${page + 1}/${pages}`, area.x + area.width / 2, footerY + 2 * zoom, { align: 'center', zoom });
      base.draw(frame);
    },
  };
};

// A conquista escondida só diz o que é depois de ganha
const tellGoal = ({ name, info, hidden }, isDone) => (hidden && !isDone ? { name: '???', info: 'UM SEGREDO FORA DA TRILHA' } : { name, info });

// Uma conquista: medalha, o que fazer, quanto falta e a peça que ela dá
const drawAchievement = (frame, cell, goal, { profile, hasNews }, { zoom, textX, textRoom, prizeWidth }) => {
  const done = profile.done.includes(goal.id), told = tellGoal(goal, done);
  const wanted = goalOf(goal);
  const progress = done ? wanted : Math.min(wanted, achievementProgress(goal, profile));
  const count = `${progress}/${wanted}`;
  const { lines, named, letter, height } = goalLines(told, textRoom, zoom);
  const x = cell.x + textX;
  const y = cell.y + Math.round((cell.height - height - 9 * zoom) / 2);
  frame.blit(enlarge(SPRITES[done ? 'medal' : 'medalEmpty'], zoom), cell.x, y);
  if (hasNews) drawNews(frame, { x: cell.x, y, width: SPRITES.medal.width * zoom }, zoom);
  drawLines(frame, lines, x, y, { zoom: letter, colorOf: (i) => (done && i < named ? COLOR.uiMid : COLOR.uiLight) });
  const barY = y + height + 3 * zoom;
  const barWidth = textRoom - textWidth(count, zoom) - 8 * zoom;
  frame.rect(x, barY, barWidth, 3 * zoom, COLOR.uiInk);
  frame.rect(x, barY, Math.round(barWidth * ratio(progress, wanted)), 3 * zoom, done ? COLOR.uiMid : COLOR.uiDeep);
  drawText(frame, count, x + barWidth + 5 * zoom, barY - 2 * zoom, { zoom, color: COLOR.uiMid });
  const [slot, id] = pieceOf(goal);
  const side = { width: prizeWidth, height: THUMB.height * zoom + 4 };
  drawThumb(
    frame,
    { ...side, x: cell.x + cell.width - prizeWidth, y: cell.y + Math.round((cell.height - side.height) / 2) },
    slot,
    id,
    { owned: done, mark: done ? 'iconCheck' : 'iconLock' },
    1,
  );
};

