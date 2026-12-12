// Knight's Trail, an old chess puzzle made into a game: one knight for both. In turn, jump it to a square where it has not
// been yet. Whoever cannot jump loses. A few squares are missing: on a whole board one side could win by pairing them up.

export const N = 6, SIZE = N * N, HOLES = 4
const JUMPS = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]

/** used[i]: the knight has been there, or there is no square at all. */
export function moves({ used, at }) {
  return JUMPS.map(([dx, dy]) => [(at % N) + dx, Math.floor(at / N) + dy]).filter(([x, y]) => x >= 0 && y >= 0 && x < N && y < N).map(([x, y]) => y * N + x).filter(i => !used[i])
}

export function initial(turn, random = Math.random) {
  for (;;) {
    const order = [...Array(SIZE).keys()].sort(() => random() - 0.5), holes = order.slice(0, HOLES), at = order[HOLES]
    const s = { holes, used: Array.from({ length: SIZE }, (_, i) => i === at || holes.includes(i)), at, turn }
    if (moves(s).length >= 3) return s
  }
}

export const play = (s, i) => ({ ...s, used: s.used.map((u, j) => u || j === i), at: i, turn: 1 - s.turn })

export const winner = s => (moves(s).length ? null : 1 - s.turn)
