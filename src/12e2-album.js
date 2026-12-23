// --- Álbum dos filhotes ------------------------------------------------------------------------------------
// Um ninho para cada ovo secreto, fase por fase: vazio, com o ovo que já foi visto ou com o filhote que nasceu do ovo salvo.
// Tocar num ninho conta, no rodapé, quem mora nele ou onde procurar

const NEST = Object.freeze({ pitch: 23, wide: 27, height: 29 }); // de um ninho ao outro (na tela larga, mais folgado) e a altura dele
const SHELF_BOARD = 6, SHELF_LABEL = 13, SHELF_GAP = 3; // embaixo dos ninhos: só a tábua, ela com o nome da fase, e a folga até a próxima
const ALBUM_FOOTER = 36, FOOTER_PAD = 8; // o rodapé tem, no mínimo, o nome e duas linhas de texto

const albumShelves = (profile) => [...LEVELS, ...secretsOpen(profile)]; // a fase secreta só ganha prateleira depois de achada
const isShelfOpen = (profile, level) => canEnter(profile, STAGES.indexOf(level));
const shelfName = ({ short, id }) => say(short ?? id.toUpperCase());
const shelfTitle = (profile, level) => say(isShelfOpen(profile, level) ? level.name : 'FASE FECHADA');

// O que se diz de um ninho, título e texto: quem nasceu ali ou onde procurar
const eggStory = (egg, state) => (state === 'saved'
  ? [say(egg.hatch?.name ?? egg.name), say('NASCEU DO {name}', egg)]
  : [say(state === 'seen' ? 'OVO PERDIDO' : 'NINHO VAZIO'), say(egg.hint)]);
// O rodapé, em linhas, e a altura que acomoda qualquer ninho na língua de agora
const footerLines = ([name, text], width, zoom = 1) => {
  const title = wrapEvenly(name, width, zoom);
  return { lines: [...title, ...wrapText(text, width, zoom)], titleRows: title.length };
};
const footerNeed = (width) => {
  const stories = EGG_STAGES.flatMap(({ eggs }) => eggs).flatMap((egg) => ['saved', 'seen', 'none'].map((state) => eggStory(egg, state)));
  return Math.max(ALBUM_FOOTER, ...stories.map((story) => linesHeight(footerLines(story, width).lines) + 7 + wideReach()));
};

// Onde vai cada prateleira: quantas por linha, quantas linhas por página
const planAlbum = (view, bodyTop, count, drop = 0) => {
  const { zoom, width, height, insets, portrait } = view, stage = denAreas(view, bodyTop, drop);
  const isAlone = portrait || isLow(view); // sem espaço para o tatu ao lado
  const area = isAlone
    ? {
      x: insets.left + 8, y: bodyTop + drop,
      width: width - insets.left - insets.right - 16, height: height - insets.bottom - 8 - bodyTop,
    }
    : stage.panel;
  const inner = area.width - 14 * zoom;
  const pitch = Math.floor(inner / 3 / (NEST.wide * zoom + 4)) >= 2 ? NEST.wide * zoom : NEST.pitch * zoom;
  const across = Math.max(1, Math.floor(inner / (pitch * EGGS_PER_LEVEL + 6 * zoom)));
  const footer = footerNeed(Math.floor(area.width / zoom) - (isLow(view) ? 74 : FOOTER_PAD * 2)); // deitado, as setas vão ao lado do texto
  const room = area.height - (8 + footer) * zoom, named = (NEST.height + SHELF_LABEL + wideReach() + SHELF_GAP) * zoom, isNamed = room >= named;
  const tall = isNamed ? named : (NEST.height + SHELF_BOARD) * zoom; // sem altura, o nome vai para o rodapé
  const fitting = (space) => Math.max(1, Math.floor(space / tall));
  const turnRoom = across * fitting(room) < count && !isLow(view) ? 19 * zoom : 0, rows = fitting(room - turnRoom), perPage = across * rows;
  const used = Math.min(rows, Math.ceil(count / across)), slack = Math.max(0, Math.floor((room - turnRoom - used * tall) / (used + 1)));
  const columns = Math.min(across, count), cell = Math.floor(inner / columns);
  return {
    area, pitch, perPage, isNamed, pages: Math.ceil(count / perPage), stage: isAlone ? {} : stage, footerY: area.y + area.height - (footer + 3) * zoom,
    // o canto do primeiro ninho da prateleira "i" da página
    shelfAt: (i) => ({
      x: area.x + 7 * zoom + (i % columns) * cell + Math.round((cell - pitch * EGGS_PER_LEVEL) / 2),
      y: area.y + 6 * zoom + slack + Math.floor(i / columns) * (tall + slack),
    }),
  };
};
const albumPages = (view, profile = EMPTY_PROFILE) => (
  planAlbum(view, denFrame(view, { profile, screen: 'album' }, DEN_TITLES).bodyTop, albumShelves(profile).length).pages
);

// A página à vista e o ninho que o rodapé descreve: o que foi tocado, se estiver nela, ou o último filhote que nasceu. O álbum
// abre na página dele
const albumView = ({ perPage, pages }, { profile, ui: { nest, page } }) => {
  const all = albumShelves(profile).flatMap(({ id }, level) => levelRecord(profile, id).eggs.map((isBorn, egg) => ({ level, egg, isBorn })));
  const pageOf = ({ level }) => Math.floor(level / perPage), newest = all.findLast(({ isBorn }) => isBorn) ?? all[0];
  const shown = Math.min(page ?? pageOf(newest), pages - 1), here = all.filter((one) => pageOf(one) === shown);
  return { page: shown, looked: nest && pageOf(nest) === shown ? nest : here.findLast(({ isBorn }) => isBorn) ?? here[0] };
};

// O que se diz deste ninho a quem joga: de fase fechada não se conta nem onde procurar
const nestStory = (profile, level, i) => {
  const state = eggStateIn(levelRecord(profile, level.id), i), isTold = state === 'saved' || isShelfOpen(profile, level);
  return isTold ? eggStory(level.eggs[i], state) : [say('NINHO VAZIO'), say('ESTA FASE AINDA ESTÁ FECHADA')];
};

// Um ninho e quem está nele. O filhote pisca de vez em quando e, tocado, dá dois pulinhos
const drawNest = (frame, { x, y, width }, { egg, state, time, hop, zoom }) => {
  const middle = x + Math.round(width / 2), floor = y + NEST.height * zoom, bowl = enlarge(SPRITES.nestBowl, zoom), brim = floor - 5 * zoom;
  const isBorn = state === 'saved' && egg.hatch;
  if (isBorn) {
    const isLively = wrap(time * 0.9 + egg.hatch.name.length * 0.37, 4) < 0.45 || hop > 0, art = enlarge(SPRITES[egg.hatch.frames[isLively ? 1 : 0]], zoom);
    frame.blit(art, middle - Math.round(art.width / 2), brim - art.height + 2 * zoom - Math.round(hop * zoom));
  } else drawEgg(frame, egg, state, middle - 10 * zoom, brim - 23 * zoom, zoom);
  frame.blit(bowl, middle - Math.round(bowl.width / 2), floor - bowl.height);
};
const hopAt = (age) => (age < 0 || age > 0.7 || REDUCED_MOTION ? 0 : Math.abs(Math.sin((age / 0.35) * Math.PI)) * 8);

const drawShelf = (frame, { x, y, width }, name, isWhole, zoom) => {
  const board = y + NEST.height * zoom;
  [[COLOR.uiInk, -1, 6], [COLOR.uiWoodLight, 0, 1], [COLOR.uiWood, 1, 2], [COLOR.uiWoodDark, 3, 1]].forEach(([color, down, tall], i) => (
    frame.rect(x - (i ? 0 : zoom), board + down * zoom, width + (i ? 0 : 2 * zoom), tall * zoom, color)
  ));
  if (name) drawText(frame, name, x + width / 2, board + (6 + wideReach() / 2) * zoom, { align: 'center', zoom, color: isWhole ? COLOR.uiMid : COLOR.uiLight });
};

// O botão de um ninho da prateleira. "isLooked": é dele que o rodapé fala
const nestButton = (game, zoom, { level, index, record }, i, { area, isLooked, hasNews }) => {
  const { profile, time, ui } = game, id = `nest-${index}-${i}`, look = { type: 'lookNest', level: index, egg: i };
  const facts = { egg: level.eggs[i], state: eggStateIn(record, i), time, hop: isLooked ? hopAt(time - (ui.nestAt ?? -9)) : 0, zoom };
  return {
    id, hasNews, label: lowerCase([shelfTitle(profile, level), ...nestStory(profile, level, i)].join('. ')),
    pressed: isLooked, isFirst: isLooked, tight: true, area, action: look, peek: look,
    paint: (frame) => {
      drawNest(frame, area, facts);
      if (isLooked) outlineBox(frame, inflate(area, 1), COLOR.uiMid);
      drawChosen(frame, { id, area }, zoom);
      if (hasNews) drawNews(frame, area, zoom);
    },
  };
};

const albumScreen = (view, game) => {
  const { profile } = game, { zoom } = view, nameOf = (level) => (isShelfOpen(profile, level) ? shelfName(level) : '???');
  const base = denFrame(view, game, DEN_TITLES), all = albumShelves(profile);
  const plan = planAlbum(view, base.bodyTop, all.length, entryDrop(game));
  const { area, pages, perPage, pitch, isNamed, shelfAt, footerY } = plan;
  const { page, looked } = albumView(plan, game), news = newsIn(game).album;
  const shelves = all.slice(page * perPage, (page + 1) * perPage).map((level, i) => (
    { level, index: page * perPage + i, record: levelRecord(profile, level.id), ...shelfAt(i), width: pitch * EGGS_PER_LEVEL }
  ));
  const nests = shelves.flatMap((shelf) => shelf.level.eggs.map((_, i) => nestButton(game, zoom, shelf, i, {
    area: { x: shelf.x + i * pitch, y: shelf.y, width: pitch, height: NEST.height * zoom },
    isLooked: looked.level === shelf.index && looked.egg === i, hasNews: news.includes(`${shelf.level.id}-${i}`),
  })));
  // As setas ficam em cima do rodapé ou, deitado, ao lado do texto dele
  const isSide = isLow(view), turnY = isSide ? footerY + 5 * zoom : footerY - 19 * zoom;
  const { width: across } = area, turn = { width: 24 * zoom, height: 17 * zoom };
  const turnAt = (step) => (isSide ? area.x + across - (step < 0 ? 58 : 31) * zoom : centered(area.x, across, turn.width) + step * 46 * zoom);
  const arrows = pageArrows(page, pages, (step) => ({ ...turn, x: turnAt(step), y: turnY }), { tight: true });
  return {
    ...plan.stage,
    buttons: [...base.buttons, ...nests, ...arrows],
    draw: (frame) => {
      drawPanel(frame, area, COLOR);
      shelves.forEach(({ level, record, ...spot }) => (
        drawShelf(frame, spot, isNamed ? nameOf(level) : '', countEggs(record.eggs) === EGGS_PER_LEVEL, zoom)
      ));
      const room = across - (isSide && pages > 1 ? 74 : FOOTER_PAD * 2) * zoom;
      const [title, text] = nestStory(profile, all[looked.level], looked.egg), whole = isNamed ? title : sayPair(nameOf(all[looked.level]), title);
      const { lines, titleRows } = footerLines([whole, text], room, zoom);
      const colorOf = (i) => (i < titleRows ? COLOR.uiMid : COLOR.uiLight);
      drawLines(frame, lines, area.x + FOOTER_PAD * zoom, footerY + (3 + wideReach()) * zoom, { zoom, colorOf });
      if (pages > 1 && !isSide) drawText(frame, `${page + 1}/${pages}`, area.x + across / 2, turnY + 5 * zoom, { align: 'center', zoom });
      base.draw(frame);
    },
  };
};
