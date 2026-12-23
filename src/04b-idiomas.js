/* =====================================================================================================
   4. FONTE, LETREIRO E ÍCONES: os idiomas
   O jogo é escrito em português, e o próprio texto é a chave da tradução: em inglês, say('COMEÇAR') devolve 'START'. Cada língua
   tem o seu dicionário num arquivo 04c-<código>.js, e texto sem tradução sai em português
   ===================================================================================================== */

// De cada língua: "name", o nome dela, nela mesma, "tag", o código dela para o navegador, se não for o mesmo, e "texts", os textos. Um
// texto com quantidade pode ter uma forma para cada plural da língua, com os nomes que o navegador usa: { one: 'FALTA {n} OVO',
// other: 'FALTAM {n} OVOS' }
const LANGUAGES = {};
const addLanguage = (code, language) => { LANGUAGES[code] = Object.freeze({ plural: code, ...language }); };
addLanguage('pt', {
  name: 'PORTUGUÊS',
  tag: 'pt-BR',
  texts: {
    '{n} OVOS A SALVO': { one: '{n} OVO A SALVO', other: '{n} OVOS A SALVO' },
    'FALTAM {n} PEQUIS': { one: 'FALTA {n} PEQUI', other: 'FALTAM {n} PEQUIS' },
  },
});

let tongue = 'pt'; // a língua de agora
const isSpoken = (code) => typeof code === 'string' && Object.hasOwn(LANGUAGES, code);
const speak = (code) => { tongue = isSpoken(code) ? code : 'pt'; };

// As contas de plural e de número são do navegador; cada uma se prepara uma vez só por língua
const rulers = new Map();
const rulerOf = (kind, make) => {
  const { plural } = LANGUAGES[tongue], key = `${kind} ${plural}`;
  return rulers.get(key) ?? rulers.set(key, make(plural)).get(key);
};
// Em português "0 ovos" leva plural, ao contrário do que diz a regra do navegador
const pluralOf = (count) => {
  if (tongue === 'pt') return count === 1 ? 'one' : 'other';
  return rulerOf('plural', (code) => new Intl.PluralRules(code)).select(count);
};

// O texto na língua de agora. Os valores entram no lugar de {nome}; "n" é a quantidade, que escolhe o plural, e nome próprio do
// jogo dentro de uma frase também se traduz
const say = (text, values = null) => {
  const found = LANGUAGES[tongue].texts[text] ?? text;
  const form = typeof found === 'string' ? found : found[pluralOf(values?.n ?? 1)] ?? found.other;
  if (!values) return form;
  return form.replace(/\{(\w+)\}/g, (_, name) => (typeof values[name] === 'string' ? say(values[name]) : String(values[name])));
};
const sayTenths = (value) => rulerOf('tenths', (code) => new Intl.NumberFormat(code, { minimumFractionDigits: 1, maximumFractionDigits: 1 })).format(value);
const sayNumber = (value) => rulerOf('number', (code) => new Intl.NumberFormat(code, { maximumFractionDigits: 2 })).format(value);

// "NOME: TEXTO", com a pontuação da língua: o francês, por exemplo, deixa um espaço antes dos dois-pontos
const sayPair = (name, text) => say('{name}: {text}', { name, text });
// Para o que o leitor de tela fala: tudo em minúsculas, com as regras da língua, ou só a primeira letra grande
const lowerCase = (text) => text.toLocaleLowerCase(LANGUAGES[tongue].plural);
const sentenceCase = (text) => text.slice(0, 1) + lowerCase(text.slice(1));

// --- Letras de 12x12 pontos, do chinês, do japonês e do coreano ---
// Cada linha de uma letra são dois sinais de SIX_BITS, com seis pontos cada. "steps" diz quanto cada uma anda, em base 36. A mesma letra
// pode ter desenho diferente em cada língua: vale o da língua de agora e, na lista de línguas, o da primeira que a tiver
const SIX_BITS = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_';
const WIDE = Object.freeze({ size: 12, top: 1 });
const addLetters = (code, letters) => { if (LANGUAGES[code]) addLanguage(code, { ...LANGUAGES[code], letters }); };

const drawWideLetter = ({ list, steps, dots }, letter) => {
  const place = [...list].indexOf(letter), glyph = new Raster(WIDE.size, WIDE.size + WIDE.top), signs = WIDE.size * 2;
  [...dots.slice(place * signs, (place + 1) * signs)].forEach((sign, i) => {
    const bits = SIX_BITS.indexOf(sign), left = (i % 2) * 6, row = WIDE.top + Math.floor(i / 2);
    for (let x = 0; x < 6; x++) if (bits & (32 >> x)) glyph.set(left + x, row, 1);
  });
  return { glyph, step: parseInt(steps[place], 36) };
};
const wideLetters = new Map();
const wideLetterOf = (letter) => {
  const key = `${tongue} ${letter}`;
  if (!wideLetters.has(key)) {
    const pack = [LANGUAGES[tongue], ...Object.values(LANGUAGES)].map(({ letters }) => letters).find((letters) => letters?.list.includes(letter));
    wideLetters.set(key, pack ? drawWideLetter(pack, letter) : null);
  }
  return wideLetters.get(key);
};
const glyphOf = (letter) => GLYPHS[letter] ?? wideLetterOf(letter)?.glyph;

// A primeira língua pedida que o jogo fala; sem nenhuma, inglês. O chinês tem duas escritas, e o norueguês, dois nomes
const TAG_TWINS = { nb: 'no', nn: 'no' }, OLD_CHINESE = ['hant', 'tw', 'hk', 'mo'];
const tongueFor = (tags, spoken = Object.keys(LANGUAGES)) => {
  const codes = tags.map((tag) => {
    const [main, ...rest] = tag.toLowerCase().split('-');
    if (main === 'zh') return rest.some((part) => OLD_CHINESE.includes(part)) ? 'zh-Hant' : 'zh-Hans';
    return TAG_TWINS[main] ?? main;
  });
  return codes.find((code) => spoken.includes(code)) ?? 'en';
};
const nativeTongue = () => (typeof navigator === 'undefined' ? 'pt' : tongueFor(navigator.languages ?? [navigator.language ?? 'en']));
