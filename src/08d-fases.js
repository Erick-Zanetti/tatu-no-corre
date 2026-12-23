/* =====================================================================================================
   A VIAGEM: a ordem das fases, e o refúgio depois da última
   Para criar uma fase nova, escreva a ficha dela como as de cima e ponha o nome aqui.
   ===================================================================================================== */

const LEVELS = Object.freeze([
  FASE_CAMPO, FASE_MATA, FASE_VEREDA, FASE_SERRA, FASE_GRUTA, FASE_CANION, FASE_DUNAS, FASE_METEORO,
  FASE_QUEIMADA, FASE_VULCAO,
]);

const REFUGE = FASE_REFUGIO;

// Fases secretas: fora da trilha, só se abrem para quem acha a porta delas ou junta ovos bastantes (veja "secret" na ficha)
const SECRETS = Object.freeze([FASE_PINTURA, FASE_ARRAIAL, FASE_MINA]);

// Toda fase pelo número: as da trilha, o refúgio e, depois dele, as secretas
const STAGES = Object.freeze([...LEVELS, REFUGE, ...SECRETS]);
const levelAt = (index) => STAGES[index] ?? REFUGE;

