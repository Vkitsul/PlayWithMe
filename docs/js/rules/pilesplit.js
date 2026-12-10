// Pile Split (Grundy's game): one heap of pebbles. On your turn split any heap into two heaps of different sizes.
// Heaps of one or two can never be split. Whoever cannot split loses.

export const MAX = 20

export function initial(turn = 0, random = Math.random) {
  return { piles: [14 + Math.floor(random() * 6)], turn, board: [] }
}

/** Move `to` = pile * MAX + k: split pile into k pebbles and the rest. */
export const moves = s => s.piles.flatMap((n, p) => Array.from({ length: n - 1 }, (_, k) => k + 1).filter(k => 2 * k !== n).map(k => ({ to: p * MAX + k })))

export function play(s, m) {
  const p = Math.floor(m.to / MAX), k = m.to % MAX, piles = [...s.piles]
  piles.splice(p, 1, k, s.piles[p] - k)
  return { ...s, piles, turn: 1 - s.turn }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
