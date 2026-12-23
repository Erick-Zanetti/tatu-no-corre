/* =====================================================================================================
   O REFÚGIO: O VALE DA CHUVA
   O fim da viagem. Aqui não há fogo, nem pressa, nem jeito de perder: anda-se para os dois lados quanto se quiser.
     no alto ..... a porta de pedra do vulcão, o terraço e a nascente, de onde a água cai na lagoa
     na água ..... a gruta atrás da queda, as agulhas com bruma (por elas se volta ao terraço) e as vitórias-régias
     no vale ..... a praia, a árvore enorme, a cratera, a pedra pintada, o capim-dourado e, no fim, o mirante
   Em cada canto, os três ninhos de uma fase. O que muda com os ovos salvos está em "furnish".
   ===================================================================================================== */

const FASE_REFUGIO = (() => {
  for (const { gadgets } of [
    LUGARES_REFUGIO, CANTOS_REFUGIO, MORADORES_REFUGIO, AR_REFUGIO, FESTA_REFUGIO, FILA_REFUGIO, VISITAS_REFUGIO,
  ]) addGadgets(gadgets);

  // Os dez cantinhos: onde fica a plaquinha e cada um dos três ninhos. "roam" é quanto o filhote anda para cada lado, "swim", a água dele,
  // e "air", o ar em que ele voa, se mora debaixo de um teto
  const CORNERS = [
    { id: 'vulcao', name: 'VULCÃO', plaque: { x: 344, aside: -8 }, heart: { x: 436 }, nests: [{ x: 392 }, { x: 434 }, { x: 476 }] },
    { id: 'queimada', name: 'QUEIMADA', plaque: { x: 548 }, heart: { x: 664 }, nests: [{ x: 620 }, { x: 660 }, { x: 698 }] },
    { id: 'gruta', name: 'GRUTA', plaque: { x: 834, on: 30, aside: -18 },
      nests: [[680, 9], [720, 8], [760, 8]].map(([x, y]) => ({ x, y, air: { x: 726, wide: 44, y: 44, high: 8 } })) },
    { id: 'canion', name: 'CÂNION', plaque: { x: 1042, y: 52, nailed: true },
      nests: [{ x: 958, roam: 12 }, { x: 1042, roam: 12, swim: [1076, 1096] }, { x: 1127, roam: 12 }] },
    { id: 'vereda', name: 'VEREDA', plaque: { x: 1378, y: 4, aside: 26 },
      nests: [1190, 1254, 1318].map((x) => ({ x, y: 3, floats: true, roam: 14, swim: [1168, 1344] })) },
    { id: 'dunas', name: 'DUNAS', plaque: { x: 1612, on: 60, aside: 12 }, heart: { x: 1512, on: 60 },
      nests: [1470, 1512, 1562].map((x) => ({ x, on: 60, swim: [1330, 1396] })) },
    { id: 'mata', name: 'MATA', plaque: { x: 1876, on: 60, aside: 8 },
      nests: [{ x: 1618, y: 92 }, { x: 1774, on: 60 }, { x: 1826, on: 60 }] },
    { id: 'meteoro', name: 'METEORO', plaque: { x: 2200, aside: 16 }, heart: { x: 2070 },
      nests: [{ x: 2000, roam: 12 }, { x: 2068, roam: 20 }, { x: 2138, roam: 12 }] },
    { id: 'serra', name: 'SERRA', plaque: { x: 2478 },
      nests: [{ x: 2355, y: 81, roam: 14 }, { x: 2411, y: 126, roam: 14 }, { x: 2566 }] },
    { id: 'campo', name: 'CAMPO', plaque: { x: 2705, aside: -9 }, heart: { x: 2830 },
      nests: [{ x: 2760 }, { x: 2812 }, { x: 2858 }] },
  ];

  // Onde ficam os filhotes das fases secretas, depois de salvos (veja VISITAS_REFUGIO): os da pintura, no pé da pedra pintada; o trio do
  // arraial, no gramado; e os da mina, que nasceram no escuro, no mirante, de frente para o céu
  const GUESTS = [
    { id: 'pintura', spots: [{ x: 2516 }, { x: 2618, habit: 'anda', roam: 18 }, { x: 2658, habit: 'anda', roam: 16 }] },
    { id: 'arraial', spots: [
      { x: 2270, role: 'toca' }, { x: 2246, habit: 'salta', role: 'dança' }, { x: 2294, habit: 'salta', role: 'dança' },
    ] },
    { id: 'mina', spots: [{ x: 2956, roam: 18 }, { x: 2998, habit: 'voa' }, { x: 3042, habit: 'paira' }] },
  ];

  // Quem nasceu de cada ovo. Uma fase que ainda não existe, ou um ovo sem filhote na ficha, não quebra nada: nasce um filhote de reserva
  const hatchOf = (stage, i) => {
    const egg = stage?.eggs?.[i], hatch = egg?.hatch, isDrawn = hatch?.frames?.length === 2 && hatch.frames.every((name) => SPRITES[name]);
    if (isDrawn) return { ...hatch, biome: stage.biome };
    return { name: hatch?.name ?? egg?.name ?? '', frames: ['refugioFilhote1', 'refugioFilhote2'], biome: BIOMA_REFUGIO };
  };
  const furnishCorner = (corner, profile, isFull) => {
    const { id, name, plaque, heart, nests } = corner, stage = LEVELS.find((level) => level.id === id);
    const found = levelRecord(profile, id).eggs, isKnown = stage && isOpen(profile, LEVELS.indexOf(stage));
    const guestOf = (i) => (found[i] ? hatchOf(stage, i) : { hint: isKnown ? stage.eggs[i]?.hint : 'ESTA FASE AINDA ESTÁ FECHADA' });
    return [
      ...(heart ? [thing('refugioCanto', heart.x, { ...heart, look: id })] : []),
      thing('refugioPlaca', plaque.x, { ...plaque, id, text: stage?.short ?? name, found }),
      ...nests.map((nest, i) => thing('refugioNinho', nest.x, {
        ...nest, look: id, egg: FILA_REFUGIO.eggOf(id, i), dances: isFull, awaits: FILA_REFUGIO.isNew(profile, id, i), ...guestOf(i),
      })),
    ];
  };
  const furnishGuests = (profile, isFull) => GUESTS.flatMap(({ id, spots }) => {
    const stage = EGG_STAGES.find((level) => level.id === id), { eggs } = levelRecord(profile, id);
    const guestOf = (spot, i) => thing('refugioVisita', spot.x, {
      ...spot, egg: FILA_REFUGIO.eggOf(id, i), isGuest: true, dances: isFull, awaits: FILA_REFUGIO.isNew(profile, id, i),
      ...hatchOf(stage, i),
    });
    return spots.flatMap((spot, i) => (eggs[i] && stage ? [guestOf(spot, i)] : []));
  });

  // O que muda com os ovos salvos. A cada seis, o vale ganha vida nova; com os trinta, a festa
  const PERCHES = [
    [560, 'A'], [1486, 'B', 240], [1560, 'A', 240], [1630, 'B', 340], [1812, 'A', 300], [1900, 'B', 60], [2262, 'A'], [2286, 'A'],
    [2640, 'B'], [3010, 'B'],
  ];
  const furnish = (profile) => {
    const saved = MORADORES_REFUGIO.savedIn(profile), isFull = saved >= 30;
    const homes = [...CORNERS.flatMap((corner) => furnishCorner(corner, profile, isFull)), ...furnishGuests(profile, isFull)];
    const kids = homes.filter(({ frames }) => frames).map(({ egg, frames, biome }) => ({ egg, frames, biome }));
    const line = homes.filter(({ awaits }) => awaits).sort((one, other) => other.x - one.x); // na frente, quem vai mais longe
    return [
      thing('refugioLugar', 0, { name: 'arvore', bloom: saved }),
      ...(isFull ? [thing('refugioCiranda', 0, { kids })] : []), // a fileira de trás da roda, atrás das plaquinhas
      ...homes,
      ...(saved >= 6 ? [thing('refugioFlores', 0, { saved }), thing('refugioFlores', 0, { saved, front: true })] : []),
      ...(saved >= 12 ? [thing('refugioBorboletas', 0, { count: 8 + ((saved - 12) >> 1) })] : []),
      ...(saved >= 18 ? PERCHES.map(([x, bird, on]) => thing('refugioPassaro', x, { bird, on })) : []),
      ...(saved >= 24 ? [thing('refugioVagalumes', 0)] : []),
      ...(isFull ? [
        thing('refugioBicho', 1662, { on: 60, aside: 32, frames: ['ema1', 'ema2', 'ema3', 'ema4'] }),
        thing('refugioBicho', 1938, { on: 60, frames: ['tamandua1', 'tamandua2', 'tamandua3', 'tamandua4'] }),
        thing('refugioBicho', 1738, { on: 60, frames: ['capy1', 'capy2', 'capy3', 'capy4'] }),
        thing('refugioCiranda', 0, { kids, front: true }),
      ] : []),
      ...(line.length || profile.homed === null ? [thing('refugioFila', 0, { kids: line, isFirst: !profile.arrived, isFull })] : []),
    ];
  };

  // Os galhos por onde se sobe: x, altura, comprimento e a altura da outra ponta
  const BOUGHS = [[1574, 92, 100], [1738, 148, 100], [1400, 188, 270, 204], [1734, 262, 90], [1598, 320, 76], [1668, 374, 84]];

  return {
    id: 'refugio', name: 'O REFÚGIO', line: 'A CHUVA CHEGOU', biome: BIOMA_REFUGIO, hour: 3.75, dark: 2.4, par: 0,
    ground: [
      [0, 170], [200, 170], [330, 173], [455, 178], [560, 172], [700, 168], [716, 158], [850, 157], [866, 161], // o terraço e a nascente
      [866, -46], [920, -84], [1040, -92], [1180, -72], [1290, -62], [1360, -36], [1412, 4], [1560, 11], // a lagoa e a praia
      [1640, 24], [1700, 31], [1790, 26], [1880, 13], [1956, 16], // a árvore
      [1984, 33], [2016, 33], [2042, 2], [2094, 2], [2122, 35], [2154, 35], [2200, 23], // a cratera
      [2330, 33], [2600, 43], [2692, 84], [2730, 89], [2890, 93], [2990, 146], [3070, 162], [3180, 164], [3260, 168],
    ],
    relief: [
      block([[0, 340], [200, 330]], [[0, -40], [60, 0], [120, 70], [170, 130], [200, 160]], { kind: 'pedra', rough: 3 }),
      block([[3204, 360], [3216, 420], [3260, 470]], [[3204, 164], [3214, 132], [3234, 64], [3260, -30]], { kind: 'pedra', rough: 3 }),
      block( // a beirada da cachoeira
        [[772, 157], [850, 157], [866, 161]],
        [[772, 152], [786, 128], [804, 104], [818, 40], [830, -20], [846, -88], [866, -96]], { kind: 'pedra', rough: 1 },
      ),
      cave([[646, 44], [676, 72], [770, 80], [868, 68]], [[646, 14], [690, 8], [800, 7], [868, 5]]),
      // o que esconde a gruta: terra no fundo e pedra na boca, como o paredão em volta. Desce um pouco abaixo do chão dela, para
      // cobrir também o pé dos ninhos. As duas partes se abrem juntas (veja refugioQueda)
      plug('refugio-gruta', 'enter', [[640, 48], [676, 76], [770, 84], [809, 79], [818, 40], [827, -5]], [[640, 2], [690, -4], [827, -6]]),
      plug('refugio-gruta-boca', 'enter', [[810, 79], [866, 72]], [[810, 76], [818, 40], [827, -6], [866, -6]], { kind: 'pedra' }),
      block([[930, 100], [940, 116], [976, 119], [986, 106]], [[930, -110], [986, -110]], { kind: 'pedra', rough: 1 }),
      block([[1016, 54], [1026, 69], [1058, 71], [1068, 58]], [[1016, -110], [1068, -110]], { kind: 'pedra', rough: 1 }),
      block([[1100, 8], [1110, 21], [1144, 23], [1154, 10]], [[1100, -110], [1154, -110]], { kind: 'pedra', rough: 1 }),
      block( // o leito da lagoa e a praia
        [[866, -44], [920, -82], [1040, -90], [1180, -70], [1290, -60], [1360, -34], [1412, 6], [1480, 10], [1572, 14]],
        [[866, -120], [920, -150], [1180, -140], [1360, -100], [1480, -50], [1572, 4]], { kind: 'areia' },
      ),
      block([[2328, 66], [2333, 78], [2342, 81], [2376, 81], [2382, 76]], [[2328, 26], [2344, 14], [2382, 6]], { kind: 'pedra', rough: 1 }),
      block(
        [[2382, 116], [2388, 125], [2398, 126], [2430, 126], [2437, 119], [2440, 108]],
        [[2382, 6], [2412, 2], [2440, 26]], { kind: 'pedra', rough: 1 },
      ),
      ...BOUGHS.map(([x, y, width, to = y]) => ledge(x, y, width, { to, skin: 'refugioGalho' })),
    ],
    pools: [
      { kind: 'water', x: 712, width: 154, level: 167, flow: 60 },
      { kind: 'water', x: 866, width: 542, level: 0 },
    ],
    vines: [{ x: 1420, top: 186, bottom: 52, swing: 44, period: 3.6 }],
    items: [
      ['porta', 'pedra', 'mirante'].map((name) => thing('refugioLugar', 0, { name })),
      // as vitórias-régias
      [1190, 1254, 1318].map((x) => thing('float', x - 31, { y: 3, width: 62, skin: 'refugioVitoria', sinks: 5, pace: 30 })),
      thing('refugioVapor', 0), thing('refugioBruma', 0), thing('refugioQueda', 0),
      // a luz da gruta
      [[666, 11], [758, 8], [812, 8]].map(([x, y]) => thing('lamp', x, { y, radius: 74, skin: 'refugioCristal', wakes: true })),
      // no galho mais alto e no mirante
      thing('refugioSabia', 1740, { y: 374 }), thing('refugioBanco', 3096, { vista: { column: 0.86, look: 0.04 } }),
    ],
    eggs: [], furnish,
    start: { x: 262 }, exit: null, fire: null,
  };
})();
