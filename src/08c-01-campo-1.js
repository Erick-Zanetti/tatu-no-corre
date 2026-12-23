/* =====================================================================================================
   CAMPO ABERTO, ENGENHOCAS: os vizinhos do tatu. Ninguém aqui machuca nem segura: eles dão vida ao campo e pista dos ovos
   ===================================================================================================== */

// Borboleta de asas abertas, vistas por trás, ou fechadas, vistas de lado. O pé fica uma linha abaixo de "row"
const drawButterfly = (frame, column, row, kind, isOpen) => {
  const [light, dark] = [['fungus', 'ticoRust'], ['white', 'cloudDark'], ['hatWoolLight', 'hatWool']][kind % 3];
  const wings = isOpen ? [[1, -1], [2, -2], [2, -1], [1, 0], [2, 1]] : [[1, -1], [1, -2], [1, 0]];
  frame.set(column, row, COLOR.ink); frame.set(column, row + 1, COLOR.ink);
  for (const [across, down] of wings) for (const side of isOpen ? [-1, 1] : [1]) {
    frame.set(column + side * across, row + down, COLOR[down > 0 || side < 0 ? dark : light]);
  }
};
const PANAPANA_FLIGHT = 9; // segundos de voo até sumirem no céu

addGadgets({
  // Vizinho que nota o tatu: passa de "rest" (o segundo quadro, só de vez em quando) para "alert" quando ele chega a menos de "near" px.
  // Com "turns", vira-se para o lado em que ele está
  campoVizinho: {
    create: ({ x, on, up, rest, alert, near = 120, turns = false, flip = false, every = 3.4 }, ground) => {
      const { width } = SPRITES[rest[0]];
      return { x: Math.round(x - width / 2), width, height: standHeight(ground, { x, on, up }), rest, alert, near, turns, flip, every };
    },
    draw: (frame, { x, width, height, rest, alert, near, turns, flip, every }, { lens, time, world: { hero } }) => {
      const isNear = Exact.hypot(hero.x - x - width / 2, hero.y - height) < near, moment = (time + x * 0.37) % every;
      const picture = SPRITES[isNear && (time * 1.7) % 1 < 0.8 ? alert : rest[moment < every * 0.12 ? 1 : 0]];
      standOn(frame, (turns ? hero.x < x + width / 2 : flip) ? mirrorOf(picture) : picture, x, lens, height);
    },
  },

  // Codorna que leva ao ninho: cisca até o tatu chegar a "near" px, corre na direção de "to" até abrir distância e espera por ele
  campoCodorna: {
    create: ({ x, to, near = 116 }, ground) => ({ x, width: 22, height: standHeight(ground, { x }), to, near, toward: Math.sign(to - x),
      runs: false, age: 0 }),
    step: (item, { hero, ground }, dt) => {
      const { x, to, toward, near, width } = item, ahead = (x + width / 2 - hero.x) * toward, age = item.age + dt;
      const runs = (to - x) * toward > 0 && ahead > -40 && ahead < near + (item.runs ? 70 : 0);
      if (!runs) return { ...item, runs, age };
      const next = x + toward * 215 * dt;
      return { ...item, runs, age, x: next, height: floorAt(ground, next + width / 2, item.height + 16) };
    },
    draw: (frame, { x, height, toward, runs, age }, { lens }) => {
      const name = runs ? [3, 1, 4, 1][Math.floor(age * 16) & 3] : age % 2.6 < 1.5 && Math.floor(age * 5) % 3 ? 2 : 1;
      const picture = SPRITES[`campoCodorna${name}`];
      standOn(frame, toward < 0 ? mirrorOf(picture) : picture, x, lens, height);
    },
  },

  // Panapaná: borboletas pousadas na terra úmida, que levantam todas juntas quando o tatu passa
  campoPanapana: {
    create: ({ x, on, width = 80, count = 14 }, ground) => {
      const seats = Array.from({ length: count }, (_, i) => {
        const at = x + ((i + grain(i, 3)) / count) * width;
        const wait = grain(i, 8) * 0.45, drift = 34 + grain(i, 5) * 96, rise = 46 + grain(i, 6) * 60;
        return { x: at, y: standHeight(ground, { x: at, on }), wait, drift, rise };
      });
      return { x, width, height: seats[0].y, seats, flown: 0 };
    },
    step: (item, { hero }, dt) => {
      const { x, width, height, flown } = item;
      const isStirred = flown > 0 || (hero.x > x - 34 && hero.x < x + width + 34 && Math.abs(hero.y - height) < 110);
      return isStirred && flown < PANAPANA_FLIGHT ? { ...item, flown: flown + dt } : item;
    },
    draw: (frame, { seats, flown }, { lens, time }) => {
      if (flown >= PANAPANA_FLIGHT) return;
      seats.forEach(({ x, y, wait, drift, rise }, i) => {
        const since = Math.max(0, flown - wait), isUp = since > 0;
        const across = isUp ? drift * since * 0.8 + Exact.sin(since * 5 + i) * 9 : 0;
        const up = isUp ? rise * since + Exact.sin(since * 7 + i * 2) * 7 : 0;
        const isOpen = isUp ? (time * 9 + i * 0.4) % 1 < 0.55 : (time * 0.5 + i * 0.37) % 1 < 0.3;
        drawButterfly(frame, Math.round(lens.column(x + across)), Math.round(lens.row(y + up)) - 2, i, isOpen);
      });
    },
  },
});
