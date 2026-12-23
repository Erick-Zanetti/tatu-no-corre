/* =====================================================================================================
   BIOMA DO REFÚGIO: o vale onde chove. A paleta mais verde e mais azul do jogo, numa manhã de luz lavada
   ===================================================================================================== */

const BIOMA_REFUGIO = (() => {
  const { paintLonjura, paintSerras, paintColinas, paintBosque, paintPrado } = PINCEIS_REFUGIO;
  const { soil, stone, sand, wall, edges, edgesOf, ledges, trims } = TERRA_REFUGIO;

  // --- Cores ------------------------------------------------------------------------------------------
  // Ao longe, azul lavado; no meio, verde-água; perto do tatu, o verde vivo de folha molhada. A pedra é fria, para o verde brilhar
  const TONES = {
    sky0: '#3f93d2', sky1: '#5fb1e2', sky2: '#8acdec', sky3: '#b4e3ef', sky4: '#d8f2ea', sky5: '#f6f9da',
    cloudLight: '#fcffff', cloud: '#dfeef5', cloudDark: '#b5d2e6',
    farLight: '#a9cbe0', far: '#86aecd', farDark: '#6990b6', waterfall: '#f6fffd',
    haze: '#d3ecea', mist: '#b2dccd', hillLight: '#93cfa8', hill: '#68b48f', hillDark: '#4a957f',
    treeLight: '#83cc6c', tree: '#48a25f', treeDark: '#2c7c5c',
    fieldLight: '#b2e35c', field: '#6bbd4b', fieldDark: '#358c4c',
    grassLight: '#d6f36c', grass: '#79ca46', grassDark: '#2f8f4e',
    soilLight: '#bd8d63', soil: '#8a5e49', soilDark: '#68433f', soilDeep: '#4a2f39', burrow: '#2f2031',
    leafLight: '#b9ea5f', leaf: '#4fb155', leafDark: '#1f7452',
    rockLight: '#ccd9da', rock: '#93a7b1', rockDark: '#5f7387',
    logLight: '#c99b74', log: '#8f6551', logDark: '#593e43',
    bloom: '#ff6f9c', bloomCore: '#ffd95a',
    poolShine: '#e6fcf4', poolLight: '#9ce8e2', poolMid: '#48bdd1', poolDark: '#2289b5',
    extra1: '#ffd0e2', extra2: '#f596bd', extra3: '#c9629a', extra4: '#7d3c6e', // a flor da árvore grande
    extra5: '#a4f4ff', extra6: '#4fbcee', extra7: '#3f74cc', extra8: '#3d3c80', // os cristais da gruta
    extra9: '#565f82', extra10: '#363b5a', extra11: '#232440', extra12: '#9a7be0', // a ardósia dela, e um lampejo violeta
    extra13: '#fbe7ae', extra14: '#ecc67c', extra15: '#c29254', extra16: '#87603f', // a areia da praia
  };

  // --- O chão de cada canto ---------------------------------------------------------------------------------------
  // A terra e a pedra são uma só no vale inteiro, com as cores trocadas aqui e ali: basalto junto do vulcão, quartzito na pedra pintada,
  // carvão com broto, capim dourado. "from" e "to" são o trecho, "most" é até que fundura ele vai, e a passagem para o vizinho é salpicada

  const tint = (pairs) => new Map(Object.entries(pairs).map(([from, to]) => [COLOR[from], COLOR[to]]));
  const ZONES = [
    { from: -20, to: 212, kind: 1, tones: tint({ rockLight: 'rock', rock: 'rockDark', rockDark: 'extra9', extra10: 'extra11' }) },
    { from: 2322, to: 2446, kind: 1, tones: tint({ rockLight: 'emaLight', rock: 'extra14', rockDark: 'ema', extra10: 'emaDark' }) },
    { from: 366, to: 546, kind: 0, most: 66, tones: tint({
      soilLight: 'rockDark', soil: 'extra9', soilDark: 'extra10', soilDeep: 'extra11', burrow: 'extra11',
      grassLight: 'grass', grass: 'grassDark', grassDark: 'leafDark',
    }) },
    { from: 590, to: 712, kind: 0, most: 42, tones: tint({
      soilLight: 'charLight', soil: 'char', soilDark: 'soilDeep', grassLight: 'sproutLight', grass: 'charLight', grassDark: 'char',
    }) },
    { from: 1980, to: 2160, kind: 0, most: 46, tones: tint({
      soilLight: 'hatGoldDark', soil: 'charLight', soilDark: 'char', soilDeep: 'extra11', grass: 'grassDark', grassDark: 'leafDark',
    }) },
    { from: 2724, to: 2892, kind: 0, most: 16, tones: tint({ grassLight: 'nestLight', grass: 'nest', grassDark: 'nestDark' }) },
  ];
  const zonesAt = Array.from({ length: 3400 }, (_, x) => ZONES.filter(({ from, to }) => x >= from && x < to));
  const relight = (color, { kind, x, row, depth }) => {
    for (const { from, to, most = Infinity, kind: only, tones } of zonesAt[x] ?? NOTHING) {
      const half = (to - from) / 2, across = (x - from) / half - 1;
      const bowl = most * Math.sqrt(Math.max(0, 1 - across * across)) - depth; // o fundo da mancha é uma tigela
      const edge = Math.min(x - from, to - x, most === Infinity ? 99 : bowl * 1.6 + 6) / 22;
      if (only === kind && tones.has(color) && edge > grain(x >> 1, row >> 1)) return tones.get(color);
    }
    return color;
  };

  return deepFreeze({
    id: 'refugio',
    tones: TONES,
    layers: [
      { name: 'refugio-lonjura', parallax: 0.035, climb: 0.04, width: 1280, height: 150, top: 178, liftShare: 0.7, seed: 71,
        paint: paintLonjura, below: 'haze', animate: AR_REFUGIO.drawPlume },
      { name: 'refugio-serras', parallax: 0.09, climb: 0.08, width: 1120, height: 100, top: 134, liftShare: 0.6, seed: 72,
        paint: paintSerras, below: 'mist' },
      { name: 'refugio-colinas', parallax: 0.2, climb: 0.14, width: 1200, height: 150, top: 116, liftShare: 0.5, seed: 73,
        paint: paintColinas, below: 'hill' },
      { name: 'refugio-bosque', parallax: 0.36, climb: 0.22, width: 1360, height: 190, top: 96, liftShare: 0.3, seed: 74,
        paint: paintBosque, below: 'fieldDark' },
      { name: 'refugio-prado', parallax: 0.6, climb: 0.34, width: 1280, height: 190, top: 72, liftShare: 0, seed: 75,
        paint: paintPrado, below: 'leafDark' },
    ],
    soil, stone, sand, wall, edges, edgesOf, ledges, trims, relight,
    paintNext: LUGARES_REFUGIO.paintNext,
    skins: { ...MORADORES_REFUGIO.skins, ...FESTA_REFUGIO.skins },
    behind: AR_REFUGIO.behind,
    air: AR_REFUGIO.air,
    over: MORADORES_REFUGIO.drawNames,
    fireflies: false,
  });
})();
