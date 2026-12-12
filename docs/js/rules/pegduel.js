// Peg Duel: peg solitaire for two (mathematicians call it "duotaire"). In turn, jump a peg over its neighbour into the hole
// behind it and take that neighbour away. Whoever cannot jump loses. Three holes to start with, placed by chance.

export const N = 7, HOLES = 3
export const on = i => (i % N > 1 && i % N < 5) || (Math.floor(i / N) > 1 && Math.floor(i / N) < 5)
const CELLS = [...Array(N * N).keys()].filter(on)

/** All jumps: { from, over, to }. */
export function moves({ pegs }) {
  return CELLS.filter(i => pegs[i]).flatMap(i => [[1, 0], [-1, 0], [0, 1], [0, -1]].flatMap(([dx, dy]) => {
    const x = (i % N) + 2 * dx, y = Math.floor(i / N) + 2 * dy, over = i + dx + dy * N, to = y * N + x
    return x >= 0 && y >= 0 && x < N && y < N && on(to) && pegs[over] && !pegs[to] ? [{ from: i, over, to }] : []
  }))
}

export function initial(turn, random = Math.random) {
  for (;;) {
    const holes = [...CELLS].sort(() => random() - 0.5).slice(0, HOLES), s = { pegs: Array.from({ length: N * N }, (_, i) => on(i) && !holes.includes(i)), turn }
    if (moves(s).length >= 4) return s
  }
}

export const play = (s, m) => ({ pegs: s.pegs.map((p, i) => (i === m.to ? true : i === m.from || i === m.over ? false : p)), turn: 1 - s.turn })

export const winner = s => (moves(s).length ? null : 1 - s.turn)
