/* =====================================================================================================
   6. TELA: a imagem é montada em baixa resolução, com um número de cor por pixel (como nos consoles),
   e só no fim vira RGB. Trocar a paleta muda a hora do dia de tudo ao mesmo tempo, sem redesenhar nada.
   ===================================================================================================== */

// A escala é sempre um número inteiro de pixels físicos: todo pixel do jogo sai quadrado e do mesmo tamanho
const pickScale = (deviceWidth, deviceHeight, pixelRatio) => {
  const { idealWidth, minWidth, minHeight } = CONFIG.view;
  const largest = Math.max(1, Math.floor(deviceHeight / minHeight));
  const doubled = deviceWidth >= 2 * minWidth ? 2 : 1; // em 1x o jogo fica minúsculo: só em janela estreita demais
  const smallest = Math.min(largest, Math.max(doubled, Math.ceil(pixelRatio)));
  return clamp(Math.round(deviceWidth / idealWidth), smallest, largest);
};

const NO_INSETS = Object.freeze({ top: 0, right: 0, bottom: 0, left: 0 });

// Tudo o que o resto do jogo precisa saber sobre o tamanho da tela
const createView = (deviceWidth, deviceHeight, pixelRatio, { touch = false, pad = null, insets = NO_INSETS } = {}) => {
  const scale = pickScale(deviceWidth, deviceHeight, pixelRatio);
  const unit = scale / pixelRatio;
  const width = Math.ceil(deviceWidth / scale);
  const height = Math.ceil(deviceHeight / scale);
  const portrait = height > width;
  const { groundRow, touchGroundRatio } = CONFIG.view;
  return Object.freeze({
    unit, // quantos pixels de CSS mede um pixel do jogo
    width,
    height,
    pixelRatio,
    touch,
    pad, // com um controle na mão, que botões ele tem (veja padKind)
    insets,
    portrait,
    zoom: unit < 1.5 ? 2 : 1, // no celular, letras e botões saem em dobro para dar para ler
    groundY: Math.round(height * (touch && portrait ? 1 - touchGroundRatio : groundRow)), // linha da tela em que fica o chão do tatu
  });
};

const canvas = document.getElementById('game');
const context = canvas.getContext('2d', { alpha: false });

// --- Cores do momento -------------------------------------------------------------------------------

// Cor de um tom da paleta numa hora do dia qualquer: mistura as duas horas vizinhas
const mixTones = (tones, phase) => {
  const from = Math.floor(phase) % 4;
  const to = (from + 1) % 4;
  return tones[from].map((channel, i) => lerp(channel, tones[to][i], phase - Math.floor(phase)));
};

// Luz de queimada: com o fogo perto, cada cor escorrega para o tom de brasa de mesmo brilho, do vinho ao amarelo. O bioma em que a
// ameaça não é fogo traz a rampa dele: seis cores, da sombra à luz
const HEAT_RAMP = ['#16060f', '#4a1019', '#96261a', '#dc5a24', '#ffa53c', '#ffe0a0'].map(hexToRgb);
const heatTone = ([red, green, blue], ramp) => {
  const place = ((red * 0.3 + green * 0.59 + blue * 0.11) / 255) * (ramp.length - 1);
  const step = Math.min(ramp.length - 2, Math.floor(place));
  return ramp[step].map((channel, i) => lerp(channel, ramp[step + 1][i], place - step));
};

const colorsNamed = (pattern) => new Set(COLOR_NAMES.filter((name) => pattern.test(name)).map((name) => COLOR[name]));

// O tatu, os obstáculos e o que se coleta avermelham menos que o cenário, para continuarem legíveis; fogo e placar não mudam
const FIRE_COLORS = colorsNamed(/^(fire|ember)/);
const SCENERY_COLORS = colorsNamed(/^(sky|sun|star|cloud|far|waterfall|haze|mist|hill|tree|ipe|field|spark|grass|soil|burrow|extra)/);
const heatShare = (color) => {
  if (UI_COLORS.has(color) || FIRE_COLORS.has(color)) return 0;
  return SCENERY_COLORS.has(color) ? 0.85 : 0.3;
};

// Paleta em uso: a do jogo com as cores da roupa que o tatu está vestindo
let activePalette = PALETTE_RGB;

// Números de cor depois dos da paleta, para as miniaturas do guarda-roupa mostrarem várias roupas ao mesmo tempo.
// Tons quase iguais dividem o mesmo número; se acabarem os números, vale o tom mais parecido
const swatches = [];
const swatchOf = (hex) => {
  const wanted = hexToRgb(hex);
  const distances = swatches.map((tone) => Math.hypot(...tone.map((channel, i) => channel - wanted[i])));
  const nearest = distances.indexOf(Math.min(...distances));
  const isFull = COLOR_NAMES.length + swatches.length >= 255;
  if (nearest < 0 || (distances[nearest] > 36 && !isFull)) return COLOR_NAMES.length + swatches.push(wanted);
  return COLOR_NAMES.length + nearest + 1;
};

const packColor = ([red, green, blue]) => 0xff000000 | (blue << 16) | (green << 8) | red; // bytes na ordem R, G, B, A

// Além da cor, cada pixel da cena tem um número de luz ("shade"): os três primeiros bits dizem quanto está escuro (0 a 4) e os
// três seguintes, de que cor é o véu por cima dele (água, fogo). É assim que se faz gruta escura e água transparente
const DARKNESS = Object.freeze([1, 0.7, 0.46, 0.27, 0.13]);
const NIGHT_INK = Object.freeze([10, 8, 24]); // para onde as cores vão no escuro
// Os três últimos são livres: luz colorida, da cor que o bioma der a "extra14", "extra15" e "extra16"
const TINT = Object.freeze({ none: 0, water: 1 << 3, deep: 2 << 3, fire: 3 << 3, foam: 4 << 3, glowA: 5 << 3, glowB: 6 << 3, glowC: 7 << 3 });
const DARK_BITS = 7, TINT_BITS = 56, SHADES = 64;
const VEILS = deepFreeze([
  null, ['poolMid', 0.4], ['poolDark', 0.6], ['fire', 0.32], ['poolLight', 0.6], ['extra14', 0.3], ['extra15', 0.3], ['extra16', 0.3],
]);

// Tabela "número da cor > RGBA", refeita a cada quadro com a hora do dia, o calor do fogo, o clarão e os pontos que pulsam.
// As primeiras 256 são as cores puras; depois vêm as mesmas em cada escuro e em cada véu
const colorTable = new Uint32Array(256 * SHADES);

const shadeColors = () => {
  const used = COLOR_NAMES.length + swatches.length;
  for (let shade = 1; shade < SHADES; shade++) {
    const dark = shade & DARK_BITS, veil = VEILS[shade >> 3];
    if (dark >= DARKNESS.length) continue;
    const light = DARKNESS[dark], share = veil ? veil[1] : 0, tint = veil ? colorTable[COLOR[veil[0]]] : 0;
    const mix = [0, 8, 16].map((bits, i) => ((tint >> bits) & 255) * share * light + NIGHT_INK[i] * (1 - light)); // a parte que não depende da cor
    const keep = (1 - share) * light;
    for (let color = 1; color <= used; color++) {
      const base = colorTable[color];
      const red = (base & 255) * keep + mix[0], green = ((base >> 8) & 255) * keep + mix[1], blue = ((base >> 16) & 255) * keep + mix[2];
      colorTable[shade * 256 + color] = 0xff000000 | (blue << 16) | (green << 8) | red;
    }
  }
};

const updateColorTable = (phase, { flash = 0, danger = 0, clock = 0, night = 0, ramp = HEAT_RAMP } = {}) => {
  const shimmer = lerp(1, 0.86 + 0.14 * Math.sin(clock * 2.3), night); // só à noite os pontos de luz pulsam
  activePalette.forEach((tones, index) => {
    const color = index + 1;
    const base = mixTones(tones, phase);
    const heat = danger * heatShare(color);
    const warm = heat > 0 ? heatTone(base, ramp).map((channel, i) => lerp(base[i], channel, heat)) : base;
    const white = UI_COLORS.has(color) ? 0 : flash; // o clarão não apaga o placar
    const light = GLOW_COLORS.has(color) ? shimmer : 1;
    colorTable[color] = packColor(warm.map((channel) => lerp(channel * light, 255, white)));
  });
  swatches.forEach((tone, i) => {
    colorTable[COLOR_NAMES.length + i + 1] = packColor(tone);
  });
  shadeColors();
};

const createDisplay = (view) => {
  canvas.width = view.width;
  canvas.height = view.height;
  canvas.style.width = `${view.width * view.unit}px`;
  canvas.style.height = `${view.height * view.unit}px`;
  context.imageSmoothingEnabled = false;
  const image = context.createImageData(view.width, view.height);
  const frame = new Raster(view.width, view.height);
  frame.shade = new Uint8Array(view.width * view.height); // a luz de cada pixel da cena
  return { frame, image, rgba: new Uint32Array(image.data.buffer) };
};

// A cena está pronta: vira RGB com a luz de cada ponto, e a folha fica limpa para a interface, que não escurece
const developScene = ({ frame: { pixels, shade }, rgba }) => {
  for (let i = 0; i < pixels.length; i++) rgba[i] = colorTable[(shade[i] << 8) | pixels[i]];
  pixels.fill(0);
};

const present = ({ frame, image, rgba }) => {
  const { pixels } = frame;
  for (let i = 0; i < pixels.length; i++) if (pixels[i]) rgba[i] = colorTable[pixels[i]];
  context.putImageData(image, 0, 0);
};


