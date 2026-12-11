// The Black Path game: one path winds across a board of empty squares. On your turn lay one of three tiles on the
// square the path points into: two bends one way, two bends the other, or a crossing. The path then runs on through
// the tile, and through any tiles already down, until it reaches an empty square. Whoever runs it off the board
// loses.

// The path comes in from the left edge, so a path that winds back to its start runs off the board there.
export const N = 7, START = { cell: 3 * N, enter: 3 }

/** Sides: 0 up, 1 right, 2 down, 3 left. Each tile pairs the four sides: TILES[type][side] is the side it leads to. */
export const TILES = [
  [1, 0, 3, 2], // up-right and down-left
  [3, 2, 1, 0], // up-left and right-down
  [2, 3, 0, 1], // straight across both ways
]
const STEP = [[-1, 0], [0, 1], [1, 0], [0, -1]]

export const initial = (turn = 0) => ({ board: Array(N * N).fill(-1), turn, at: START, trail: [], out: false })
export const moves = s => (s.out ? [] : [0, 1, 2].map(type => ({ type, to: s.at.cell })))

/** Lay the tile and follow the path to the next empty square, recording each piece of path it runs along. */
export function play(s, m) {
  const board = [...s.board], trail = [...s.trail]
  board[s.at.cell] = m.type
  let { cell, enter } = s.at
  for (;;) {
    const exit = TILES[board[cell]][enter]
    trail.push({ cell, enter, exit })
    const r = Math.floor(cell / N) + STEP[exit][0], c = (cell % N) + STEP[exit][1]
    if (r < 0 || c < 0 || r >= N || c >= N) return { board, trail, turn: 1 - s.turn, at: null, out: true, by: s.turn }
    cell = r * N + c
    enter = (exit + 2) % 4
    if (board[cell] < 0) return { board, trail, turn: 1 - s.turn, at: { cell, enter }, out: false }
  }
}

export const winner = s => (s.out ? 1 - s.by : null)
