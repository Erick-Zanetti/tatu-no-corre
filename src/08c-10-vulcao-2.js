/* =====================================================================================================
   ENGENHOCAS DO VULCÃO: a laje que boia na lava, o êmbolo, a cortina que toma fôlego, as bombas em ritmo,
   o boitatá que dorme, o sopro que cospe o tatu e a erupção
   Aqui fica só o que cada uma faz; os desenhos estão nas "skins" do bioma
   ===================================================================================================== */

const ENGENHOCAS_VULCAO = (() => {
  const FREEBOARD = 9; // quanto do alto da laje fica fora da lava
  const drawWith = (name) => (frame, item, stage) => stage.biome.skins[name](frame, item, stage);
  // A lava debaixo de um ponto: onde há um poço em cima do outro, vale o de fundo mais alto que ainda esteja embaixo dele
  const lavaAt = ({ pools }, x, y = Infinity) => pools
    .filter((pool) => pool.kind === 'lava' && covers(pool, x) && pool.bases[Math.floor(x) - pool.x] <= y)
    .sort((a, b) => b.bases[Math.floor(x) - b.x] - a.bases[Math.floor(x) - a.x])[0];
  const throwHero = (hero, vx, vy) => ({ ...hero, ...freed, vx, vy, leapFrom: -Infinity });

  // --- A laje que boia -------------------------------------------------------------------------------
  // Descansa no fundo ("rest") até a lava chegar e a levantar. Com peso em cima afunda "sinks" px, a "pace" px/s. "lasts" é por
  // quantos segundos ela aguenta o tatu antes de rachar de vez. "push" [px/s, altura, parada] é de quem está numa garganta estreita:
  // depois do aviso "waits" e do primeiro passo do tatu, o gás preso embaixo a empurra até a parada, onde ela espera, e dali até a
  // altura só com ele em cima; "lift" é quanto de vapor há entre ela e a lava. "roof" é o teto do poço: espremida contra ele, ela
  // racha. Com "cork", ela é a rolha do vulcão: quando a lava chega ao alto da chaminé, treme e dispara para o céu com quem estiver em cima
  const FUSE = 0.75, SHOT = 0.9;
  const LIP = 11; // quem fica com os pés até tantos px abaixo do alto dela é erguido: subindo, ela não passa por dentro de ninguém
  const pushed = ({ push: [speed, top, pause], height, lift }, isLoaded, dt) => {
    const isRising = isLoaded || (lift > 0 && height < pause);
    return isRising ? Math.min(isLoaded ? top : pause, height + speed * dt) : height;
  };
  const slab = {
    create: ({ x, width = 90, rest = -Infinity, sinks = 4, pace = 8, lasts = Infinity, roof = Infinity, push = null, waits, cork = false },
      ground) => {
      const under = Number.isFinite(rest) ? rest : Infinity,
        height = Math.max(rest, lavaAt(ground, x + width / 2, under).level + FREEBOARD);
      return { x, width, rest, under, sinks, pace, lasts, roof, push, waits, cork, height, lift: 0, depth: 0, load: 0, fuse: 0, shot: 0,
        age: random(0, 6) };
    },
    solid: ({ x, width, height, shot }) => (shot ? null : { x, width, top: height, through: true }),
    // na hora do disparo, a rolha alcança quem está em cima e, enquanto ele sobe, também por cima da boca, para jogá-lo do outro lado
    boxes: ({ cork, fuse, shot, x, width, height }) => {
      if (shot) return shot > SHOT ? [] : [{ x, y: -height - 200, width, height: 140 }];
      return [cork && fuse > FUSE ? { x, y: -height - 12, width, height: 16 } : { x, y: -height, width, height: LIP }];
    },
    step: (item, { hero, ground, signals }, dt) => {
      const age = item.age + dt;
      if (item.shot) return { ...item, age, shot: item.shot + dt };
      const isLoaded = isStandingOn(hero, item), lava = lavaAt(ground, centerX(item), item.under);
      const load = item.load + (isLoaded ? dt : 0) + (item.height > item.roof - 28 ? item.lasts : 0);
      const isBroken = load > item.lasts,
        depth = isBroken ? item.depth + 42 * dt : approach(item.depth, isLoaded ? item.sinks : 0, (isLoaded ? item.pace : 22) * dt);
      const isFull = item.cork && lava.level >= lava.rises.to - 0.5, afloat = Math.max(item.rest, lava.level + FREEBOARD - depth);
      const height = item.push && heard(item, signals) ? Math.max(afloat, pushed(item, isLoaded, dt)) : afloat;
      return { ...item, age, load, depth, height, lift: height - afloat, fuse: isFull && (isLoaded || item.fuse > 0) ? item.fuse + dt : 0 };
    },
    touch: (hero, item) => {
      if (item.shot) return hero.vx < 330 ? { hero: { ...hero, vx: 330 } } : {};
      if (!item.cork || item.fuse <= FUSE) {
        const under = item.height - hero.y, isOver = hero.x > item.x - BODY.foot && hero.x < item.x + item.width + BODY.foot;
        if (!isOver || under <= 0 || under > LIP || hero.vy > 110) return {};
        return { hero: { ...hero, y: item.height, vy: 0, grounded: true, fastFalling: false } };
      }
      return {
        hero: throwHero(hero, 0, 860), item: { ...item, shot: 1 / 120 },
        events: [{ type: 'signal', id: 'vulcao-erupcao' }, { type: 'gush', at: { x: centerX(item), y: item.height }, skin: 'lava' }],
      };
    },
    draw: drawWith('vulcao-laje'),
  };

  // Laje levada pela correnteza, na lava que está abaixo da altura "on": sai de "x", vai até "to" e mergulha; quando uma afunda, outra já
  // vem vindo. "phase" é a vez dela
  const DIVE = 26, DIVE_TIME = 0.35;
  const barge = {
    create: ({ x, on, to, width = 84, speed = 100, phase = 0 }, ground) => {
      const { level } = lavaAt(ground, x + width / 2, on);
      return { x, width, from: x, to: to - width, speed, phase, level, height: level + FREEBOARD, vx: 0, age: 0 };
    },
    solid: ({ x, width, height, vx }) => ({ x, width, top: height, through: true, vx }),
    step: (item, { time }) => {
      const trip = (item.to - item.from) / item.speed, moment = (time + item.phase * trip) % trip, edge = Math.min(moment, trip - moment);
      return { ...item, age: time, x: item.from + moment * item.speed, vx: item.speed,
        height: item.level + FREEBOARD - DIVE * Math.max(0, 1 - edge / DIVE_TIME) };
    },
    draw: drawWith('vulcao-laje'),
  };

  // --- A cortina que toma fôlego ----------------------------------------------------------------------
  // Queda de lava que falha por "rests" segundos a cada "every". Quem encosta nela enquanto cai se queima e volta para o lado de onde veio
  const veilFlow = ({ every, rests, phase }, time) => {
    const moment = (time + phase) % every, left = every - moment;
    if (moment < rests) return Math.min(1, Math.max(0, 1 - moment / 0.2, 1 - (rests - moment) / 0.12)); // corta depressa, volta de uma vez
    return left < 0.7 ? 0.45 + 0.55 * (left / 0.7) : 1; // antes de falhar, afina
  };
  const veil = {
    front: true,
    create: ({ x, y, width = 32, tall = 100, every = 3.2, rests = 1.2, phase = 0 }) => ({ x: x - width / 2, width, tall, height: y, every,
      rests, phase, flow: 1 }),
    boxes: ({ flow, x, width, height, tall }) => (flow > 0.3 ? [{ x: x + 8, y: -height - tall, width: width - 16, height: tall }] : []),
    step: (item, { time }) => ({ ...item, flow: veilFlow(item, time) }),
    touch: (hero, item, { abilities }) => {
      const burned = stumbleOver(hero, abilities, 'burn'), side = hero.x < centerX(item) ? -1 : 1;
      return { ...burned, hero: { ...(burned.hero ?? hero), vx: side * 190 } };
    },
    draw: drawWith('vulcao-cortina'),
  };

  // --- Bombas em ritmo ---------------------------------------------------------------------------------
  // Caem sempre no mesmo lugar, um círculo já queimado no chão. A sombra cresce por "warn" segundos antes de cada uma
  const BLAST = 0.32;
  const bomb = {
    create: ({ x, on, every = 3.6, phase = 0, warn = 1.2 },
      ground) => ({ x: x - 24, width: 48, height: standHeight(ground, { x, on }), every, phase, warn, moment: 0 }),
    boxes: ({ moment, warn, x, width, height }) => (moment > warn - 0.03
      && moment < warn + BLAST ? [{ x: x + 6, y: -height - 28, width: width - 12, height: 28 }] : []),
    step: (item, { time, hero }) => {
      const moment = (time + item.phase) % item.every, next = { ...item, moment, age: time };
      const isHit = item.moment < item.warn && moment >= item.warn && Math.abs(hero.x - centerX(item)) < 420;
      return isHit ? { item: next, events: [{ type: 'gush', at: { x: centerX(item), y: item.height + 4 }, skin: 'lava' }] } : next;
    },
    touch: (hero, item, { abilities }) => stumbleOver(hero, abilities, 'burn'),
    draw: drawWith('vulcao-bomba'),
  };

  // --- Pedra que desce rolando ----------------------------------------------------------------------------
  // A mesma pedra dos outros mapas, mais lenta e em brasa. Cascalho pula na frente dela, para avisar; na lava, ela derrete
  const ember = {
    ...GADGETS.boulder,
    create: ({ speed = 130, size = 32, ...spec }, ground) => GADGETS.boulder.create({ speed, size, ...spec }, ground),
    step: (item, world, dt) => {
      const lava = lavaAt(world.ground, centerX(item), item.height + 8);
      if (lava && item.height < lava.level - 6)
        return { item: null, events: [{ type: 'gush', at: { x: centerX(item), y: lava.level }, skin: 'lava' }] };
      return GADGETS.boulder.step(item, world, dt);
    },
    draw: drawWith('vulcao-pedra'),
  };

  // --- O boitatá que dorme -------------------------------------------------------------------------------
  // "noise" vai de 0 a 1: enche com quem corre, rola ou pula por perto, tanto mais quanto mais depressa, e esvazia com o silêncio de
  // quem se arrasta. Com um pouco de barulho ele abre um olho; cheio, acorda e joga o tatu para longe, e só. Enquanto está de olhos
  // abertos ninguém chega perto: "lash" é o descanso entre um arremesso e outro. Depois volta a dormir
  const HEARS = 220, QUIET = 110, LASH = 0.45;
  const boitata = {
    create: ({ x, on }, ground) => ({ x: x - 40, width: 80, height: standHeight(ground, { x, on }), noise: 0, awake: 0, lash: 0, age: 0 }),
    boxes: ({ awake, lash, x, width, height }) => (awake > 0.12 && lash === 0
      ? [{ x: x - 90, y: -height - 80, width: width + 180, height: 82 }] : []),
    step: (item, { hero }, dt) => {
      const age = item.age + dt, isNear = Math.abs(hero.x - centerX(item)) < HEARS && Math.abs(hero.y - item.height) < 90;
      if (item.awake > 0)
        return { ...item, age, awake: item.awake > 2.6 ? 0 : item.awake + dt, lash: Math.max(0, item.lash - dt), noise: 0 };
      // quem vem correndo é jogado antes de alcançar o ovo; quem entra rolando e deixa a bola perder o embalo chega lá
      const rush = !isNear ? 0 : hero.grounded ? clamp((Math.abs(hero.vx) - QUIET) / (CONFIG.run.speed - QUIET), 0, 1) : 1;
      const noise = approach(item.noise, rush ? 1 : 0, (rush ? 2.4 * rush : 0.7) * dt);
      if (noise < 1) return { ...item, age, noise };
      return { item: { ...item, age, noise: 0, awake: dt, lash: 0 },
        events: [{ type: 'gush', at: { x: centerX(item), y: item.height + 20 }, skin: 'lava' }] };
    },
    touch: (hero, item, { ground }) => {
      // passa rente ao teto da toca, sem raspar nele: raspando, pararia ali mesmo
      const highest = roofAt(ground, hero.x, hero.y + 14) - BODY.tall - 8, y = Math.min(hero.y, highest);
      const thrown = throwHero(hero, 560, Math.sqrt(2 * CONFIG.jump.gravity * Math.min(30, highest - y)));
      return { hero: { ...thrown, y, immune: Math.max(hero.immune, 0.6) }, item: { ...item, lash: LASH }, events: [{ type: 'bounce' }] };
    },
    draw: drawWith('vulcao-boitata'),
  };

  // --- O sopro ------------------------------------------------------------------------------------------
  // A garganta por onde o vulcão respira: quem entra ouve o chiado por "warn" segundos e é levado até o alto e cuspido para fora
  const breath = {
    create: ({ x, y, width, tall, warn = 0.7, blows = 2.8, rests = 1 }) => ({ x, width, height: y, tall, warn, blows, rests, state: 'idle',
      clock: 0, age: 0 }),
    boxes: ({ state, x, width, height, tall }) => (state === 'blow' ? [{ x: x + 2, y: -height - tall, width: width - 4, height: tall }]
      : []),
    step: (item, { hero }, dt) => {
      const clock = item.clock + dt, age = item.age + dt,
        isInside = hero.x > item.x - 30 && hero.x < item.x + item.width + 8 && hero.y > item.height - 12
        && hero.y < item.height + item.tall;
      if (item.state === 'idle') return isInside ? { ...item, age, state: 'warn', clock: 0 } : { ...item, age };
      if (item.state === 'warn' && clock > item.warn)
        return { item: { ...item, age, state: 'blow', clock: 0 },
          events: [{ type: 'gush', at: { x: centerX(item), y: item.height }, skin: 'water' }] };
      if (item.state === 'blow' && clock > item.blows) return { ...item, age, state: 'rest', clock: 0 };
      if (item.state === 'rest' && clock > item.rests) return { ...item, age, state: 'idle', clock: 0 };
      return { ...item, age, clock };
    },
    touch: (hero, item, { dt }) => {
      const left = item.height + item.tall - hero.y; // quanto falta para a boca
      if (left < 40) return { hero: throwHero(hero, 300, Math.max(hero.vy, 600)) };
      return { hero: throwHero(hero, (centerX(item) - hero.x) * 5, Math.min(660, Math.max(hero.vy, 60) + 1900 * dt)) };
    },
    draw: drawWith('vulcao-sopro'),
  };

  // --- A erupção ------------------------------------------------------------------------------------------
  // Dorme até o aviso. Depois, a cratera explode em golpes, e pedras em brasa caem sempre atrás do tatu, nunca em cima dele
  const BOOMS = [0, 1.7, 3.6, 6.1, 9.2];
  const eruption = {
    create: ({ x, y, waits }) => ({ x, width: 1, height: y, waits, clock: -1, hail: [], next: 0.5 }),
    step: (item, { hero, ground, signals }, dt) => {
      if (!heard(item, signals)) return item;
      const before = item.clock, clock = before < 0 ? dt / 2 : before + dt, isBoom = BOOMS.some((at) => before < at && clock >= at);
      const hail = item.hail.filter(({ born }) => clock - born < 1.5), isDue = clock > item.next && hero.vx > 60;
      const x = hero.x - 130 - 190 * createRng(Math.floor(clock * 60))();
      const next = {
        ...item, clock, next: isDue ? clock + 0.45 : item.next,
        hail: isDue ? [...hail, { x, y: floorAt(ground, x, hero.y + 260), born: clock }] : hail,
      };
      return isBoom ? { item: next, events: [{ type: before < 0 ? 'impact' : 'crash', at: { x: item.x, y: item.height } }] } : next;
    },
    draw: drawWith('vulcao-erupcao'),
  };

  // --- Pilar: o feixe de colunas que sustenta uma plataforma. Só desenho; "far" o põe atrás do terreno ----------
  const pillar = {
    create: ({ x, y, width, tall = 320, far = false }) => {
      COISAS_VULCAO.expectPillar({ width, tall, far });
      return { x, width, height: y, tall, far };
    },
    draw: drawWith('vulcao-pilar'),
  };

  // --- Fio de lava que escorre pela parede do fundo. Só desenho: fica atrás de tudo que se pisa e de quem passa -------
  const thread = { create: ({ x, y, to, width = 4 }) => ({ x: x - width / 2, width, height: to, tall: y - to, far: false }),
    draw: drawWith('vulcao-fio') };

  // --- A mãe do urubu-rei: pousada na boca do ninho, levanta voo quando o tatu se aproxima e vai embora por "path" ----
  const mother = {
    create: ({ path, near = 150 }) => ({ x: path[0][0] - 15, width: 30, height: path[0][1], tall: 13, path, near, along: 0, toward: 1,
      awake: false, age: 0 }),
    step: (item, { hero }, dt) => {
      const awake = item.awake || Exact.hypot(hero.x - centerX(item), hero.y - item.height) < item.near;
      if (!awake) return { ...item, age: item.age + dt };
      const along = item.along + dt * 1.1, leg = Math.floor(along), [from, to] = [item.path[leg], item.path[leg + 1]];
      if (!to) return null;
      const t = along - leg;
      return { ...item, awake, age: item.age + dt, along, toward: Math.sign(to[0] - from[0]) || 1, x: lerp(from[0], to[0], t) - 15,
        height: lerp(from[1], to[1], t) + Exact.sin(t * Math.PI) * 6 };
    },
    draw: drawWith('vulcao-mae'),
  };

  return { vulcaoFio: thread, vulcaoMae: mother, vulcaoPilar: pillar, vulcaoLaje: slab, vulcaoBarca: barge, vulcaoCortina: veil,
    vulcaoBomba: bomb, vulcaoPedra: ember, vulcaoBoitata: boitata, vulcaoSopro: breath, vulcaoErupcao: eruption };
})();
addGadgets(ENGENHOCAS_VULCAO);
