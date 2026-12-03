// Curling: only stones touching the house count. The player with the closest stone scores one point for
// each of their stones closer to the center than the opponent's best one.

/** `stones`: [{ pl, d }] with the distance from the center. Returns { pl, points } or null for a blank end. */
export function scoreEnd(stones, houseR, stoneR) {
  const inside = stones.filter(s => s.d < houseR + stoneR).sort((a, b) => a.d - b.d)
  if (!inside.length) return null
  const pl = inside[0].pl
  const block = inside.findIndex(s => s.pl !== pl)
  return { pl, points: block === -1 ? inside.length : block }
}
