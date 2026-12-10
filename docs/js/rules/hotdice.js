// Hot Dice scoring: a 1 is 100 and a 5 is 50; three of a kind is the face times 100 (three 1s are 1000), and every
// extra die of that kind doubles it; a straight 1 to 6 is 1500 and three pairs are 750.

export const GOAL = 4000, DICE = 6

/** Points for exactly these dice when every one of them must count, or 0 if any die scores nothing. */
export function score(dice) {
  if (!dice.length) return 0
  const n = [0, 0, 0, 0, 0, 0, 0]
  for (const d of dice) n[d]++
  if (dice.length === 6 && n.slice(1).every(k => k === 1)) return 1500
  if (dice.length === 6 && n.filter(k => k === 2).length === 3) return 750
  let total = 0
  for (let f = 1; f <= 6; f++) {
    let k = n[f]
    if (k >= 3) {
      total += (f === 1 ? 1000 : f * 100) * 2 ** (k - 3)
      k = 0
    }
    if (f === 1) total += k * 100
    else if (f === 5) total += k * 50
    else if (k) return 0
  }
  return total
}

/** True when some dice of the roll score: otherwise the turn busts. */
export const scores = roll => roll.some(d => d === 1 || d === 5) || [1, 2, 3, 4, 5, 6].some(f => roll.filter(d => d === f).length >= 3) || score(roll) > 0
