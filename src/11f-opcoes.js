// --- Opções -------------------------------------------------------------------------------------------
// O que cada um ajusta do seu jeito. Ficam guardadas à parte: apagar o progresso não mexe nelas. O valor é sempre um número, de
// 0 a "most"; com "labels", cada número tem um nome. A língua é à parte: um código, ou AUTO, que é a do navegador.

const VOLUME_STEPS = 10, USUAL_VOLUME = 7; // em 7 o som sai como foi feito; dali para cima, mais alto

const OPTIONS = deepFreeze([
  { id: 'music', name: 'MÚSICA', most: VOLUME_STEPS, usual: USUAL_VOLUME },
  { id: 'effects', name: 'EFEITOS', most: VOLUME_STEPS, usual: USUAL_VOLUME },
  { id: 'shake', name: 'TREMOR DA TELA', brief: 'TREMOR', labels: ['SEM', 'FRACO', 'NORMAL'], most: 2, usual: REDUCED_MOTION ? 0 : 2 },
  { id: 'flash', name: 'CLARÕES', labels: ['NÃO', 'SIM'], most: 1, usual: REDUCED_MOTION ? 0 : 1 },
  { id: 'tips', name: 'DICAS', labels: ['NÃO', 'SIM'], most: 1, usual: 1 },
  { id: 'ghost', name: 'FANTASMA', labels: ['NÃO', 'SIM'], most: 1, usual: 1 },
]);
const AUTO = 'auto';
const USUAL_OPTIONS = Object.freeze({ ...Object.fromEntries(OPTIONS.map(({ id, usual }) => [id, usual])), language: AUTO });

// Do que está salvo, só vale o que cabe na opção
const readOptions = () => {
  const saved = storage.readJson(CONFIG.storage.options, 'Opções salvas ilegíveis, valem as de fábrica:');
  const isGood = (value, most) => Number.isInteger(value) && value >= 0 && value <= most;
  const numbers = Object.fromEntries(OPTIONS.map(({ id, most, usual }) => [id, isGood(saved?.[id], most) ? saved[id] : usual]));
  return { ...numbers, language: isSpoken(saved?.language) ? saved.language : AUTO };
};
const tongueOf = ({ language }) => (language === AUTO ? nativeTongue() : language);
const saveOptions = (options) => storage.write(CONFIG.storage.options, JSON.stringify(options));

const changeOption = (options, id, step) => {
  const { most } = OPTIONS.find((option) => option.id === id);
  return { ...options, [id]: clamp(options[id] + step, 0, most) };
};

// Os volumes como a mesa de som os espera (veja setMix, na seção 5): o ouvido percebe passos iguais numa curva, e não numa reta
const mixOf = ({ music, effects }) => {
  const loudness = (level) => (level / USUAL_VOLUME) ** 1.7;
  return { music: loudness(music), effects: loudness(effects) };
};

const SHAKE_SHARES = Object.freeze([0, 0.4, 1]);
// Quantos pixels a cena treme agora
const shakeOf = ({ paused, options, effects }) => (
  paused ? 0 : ratio(effects.shake, CONFIG.effects.shakeTime) * CONFIG.effects.shakePixels * SHAKE_SHARES[options.shake]
);
const flashOf = ({ paused, options, effects }) => (
  paused || !options.flash ? 0 : ratio(effects.flash, CONFIG.effects.flashTime) * CONFIG.effects.flashStrength
);
