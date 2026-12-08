// The Game of the Amazons (Walter Zamkauskas, 1988), on 8 by 8 with four amazons each. A turn is two steps: move one
// amazon like a chess queen, then from where it lands shoot an arrow, also like a queen. Arrows block a square for
// good. Whoever cannot make a whole turn loses.

export const N = 8, SIZE = N * N
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]
export const ARROW = 2

/** Blue (0) starts along the bottom, Red (1) along the top. */
export function initial(turn = 0) {
  const board = Array(SIZE).fill(-1)
  for (const [c, r] of [[2, 7], [5, 7], [0, 5], [7, 5]]) board[r * N + c] = 0
  for (const [c, r] of [[2, 0], [5, 0], [0, 2], [7, 2]]) board[r * N + c] = 1
  return { board, turn }
}

/** Squares a queen on `i` can reach on `board`, treating `gone` as empty (the square the amazon just left). */
export function reach(board, i, gone = -1) {
  const out = []
  for (const [dc, dr] of DIRS) {
    let c = i % N + dc, r = Math.floor(i / N) + dr
    while (c >= 0 && r >= 0 && c < N && r < N && (board[r * N + c] === -1 || r * N + c === gone)) {
      out.push(r * N + c)
      c += dc
      r += dr
    }
  }
  return out
}

/** Amazons of the player to move that can make a whole turn (any queen move leaves a shot: the square it left). */
export const movers = s => s.board.flatMap((p, i) => (p === s.turn && reach(s.board, i).length ? [i] : []))

export function play(s, { from, to, shot }) {
  const board = [...s.board]
  board[from] = -1
  board[to] = s.turn
  board[shot] = ARROW
  return { board, turn: 1 - s.turn }
}

/** The winner once the player to move is stuck, else null. */
export const winner = s => (movers(s).length ? null : 1 - s.turn)

/** Squares each player reaches first (queen moves through empty squares): a rough territory count for the HUD. */
export function territory(s) {
  const dist = [0, 1].map(pl => {
    const d = Array(SIZE).fill(Infinity), q = []
    s.board.forEach((p, i) => { if (p === pl) { d[i] = 0; q.push(i) } })
    while (q.length) {
      const i = q.shift()
      for (const j of reach(s.board, i)) if (d[j] === Infinity) { d[j] = d[i] + 1; q.push(j) }
    }
    return d
  })
  const n = [0, 0]
  for (let i = 0; i < SIZE; i++) if (s.board[i] === -1 && dist[0][i] !== dist[1][i]) n[dist[0][i] < dist[1][i] ? 0 : 1]++
  return n
}
