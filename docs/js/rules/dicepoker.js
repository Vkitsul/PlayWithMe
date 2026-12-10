// Dice Poker hands, best first: five of a kind, four of a kind, full house, straight, three of a kind, two pairs,
// a pair, nothing. Ties go to the higher dice in the hand.

export const NAMES = ['Nothing', 'Pair', 'Two pairs', 'Three of a kind', 'Straight', 'Full house', 'Four of a kind', 'Five of a kind']

/** A comparable value: rank first, then the faces ordered by how many there are and then by size. */
export function hand(dice) {
  const n = new Map()
  for (const d of dice) n.set(d, (n.get(d) ?? 0) + 1)
  const groups = [...n.entries()].sort((a, b) => b[1] - a[1] || b[0] - a[0]), counts = groups.map(g => g[1])
  const sorted = [...dice].sort((a, b) => a - b), straight = counts.length === 5 && sorted[4] - sorted[0] === 4
  const rank = counts[0] === 5 ? 7 : counts[0] === 4 ? 6 : counts[0] === 3 && counts[1] === 2 ? 5 : straight ? 4 : counts[0] === 3 ? 3 : counts[0] === 2 && counts[1] === 2 ? 2 : counts[0] === 2 ? 1 : 0
  return { rank, key: [rank, ...groups.map(g => g[0])] }
}

/** Positive when hand a beats hand b. */
export function compare(a, b) {
  const x = hand(a).key, y = hand(b).key
  for (let i = 0; i < Math.max(x.length, y.length); i++) if ((x[i] ?? 0) !== (y[i] ?? 0)) return (x[i] ?? 0) - (y[i] ?? 0)
  return 0
}
