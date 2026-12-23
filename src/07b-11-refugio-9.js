/* =====================================================================================================
   REFÚGIO, VISITAS: quem nasceu dos ovos das fases secretas
   Não têm ninho nem plaquinha, e nada conta que eles faltam: depois de salvos, ficam soltos no canto do vale de que gostam. Os do arraial
   são um trio: quando o tatu para perto, o sapinho puxa a sanfona, a música muda, e os outros dois dançam.
   ===================================================================================================== */

const VISITAS_REFUGIO = (() => {
  const { floor, abs } = Math;
  const { drawKid, isOutside, gadgets: { refugioNinho } } = MORADORES_REFUGIO, { jumpAt, drawNotes } = FESTA_REFUGIO;
  // A música do trio: a que distância do sapinho ela começa, depois de quanto tempo, e a que distância acaba
  const PARTY = deepFreeze({ near: 58, wait: 0.6, far: 150, tune: 'arraial' });

  const isPlaying = ({ tune }) => tune === PARTY.tune;
  const refugioVisita = {
    create: (spot, ground) => ({ ...refugioNinho.create(spot, ground), role: spot.role, song: 0, tune: null }), // "role": 'toca' ou 'dança'
    step: (item, world, dt) => {
      const next = refugioNinho.step(item, world, dt), reach = item.song > PARTY.wait ? PARTY.far : PARTY.near;
      if (item.role !== 'toca') return next;
      const isHeard = !next.awaits && next.absent <= 0.5 && abs(world.hero.x - next.kid.x) < reach, song = isHeard ? item.song + dt : 0;
      return { ...next, song, tune: song > PARTY.wait ? PARTY.tune : null };
    },
    draw: (frame, item, stage) => {
      const { lens, time, world: { items } } = stage, { kid, role, song } = item;
      if (item.absent > 0.5) return;
      if (!role || !items.some(isPlaying)) { drawKid(frame, item, stage, { bob: 0, isOut: isOutside(item) }); return; }
      const beat = floor(time / CHEER.beat), isBand = role === 'toca', facing = isBand ? item.facing : beat % 4 < 2 ? 1 : -1;
      const hop = isBand ? 0 : jumpAt(time);
      drawKid(frame, { ...item, facing }, stage, { bob: 0, isOut: false, hop, pose: floor(time * 4) % 2 });
      if (isBand) drawNotes(frame, lens.column(kid.x) - 6, lens.row(kid.y) - 16, song);
    },
  };

  return { gadgets: { refugioVisita } };
})();
