// --- A fase do dia ------------------------------------------------------------------------------------------
// Todo dia uma das fases já completas paga os pequis em dobro, na primeira vez em que se chega ao abrigo dela. A escolha sai da data:
// é a mesma o dia inteiro e não precisa de internet. Os pontos da fuga não mudam

const LUCKY = Object.freeze({ least: 3, times: 2 }); // de quantas fases completas em diante, e quantas vezes ela paga

// O dia de quem joga, como 20261231
const dayOf = (at) => {
  const date = new Date(at);
  return date.getFullYear() * 10000 + (date.getMonth() + 1) * 100 + date.getDate();
};

// Cada fase tira um número por dia, e vale a do maior: completar mais uma só muda a escolha se for ela a tirar o maior
const lotOf = (id, day) => {
  const mixed = [...`${day}${id}`].reduce((hash, letter) => Math.imul(hash ^ letter.charCodeAt(0), 16777619), 0x811c9dc5);
  return Math.imul(mixed ^ (mixed >>> 15), 0x85ebca6b) >>> 0;
};
const luckyLevel = ({ levels, luckyDay }, today) => {
  const known = LEVELS.filter(({ id }) => levels[id]?.done > 0);
  if (!today || luckyDay === today || known.length < LUCKY.least) return null;
  return known.reduce((best, level) => (lotOf(level.id, today) > lotOf(best.id, today) ? level : best));
};

// O progresso depois de uma chegada à fase do dia: o que ela já pagou, de novo, e a marca de que por hoje foi
const payLucky = (profile, earned, today) => ({ ...profile, pequis: profile.pequis + earned * (LUCKY.times - 1), luckyDay: today });
