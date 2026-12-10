// Cube Four: tic-tac-toe in a 4 by 4 by 4 cube, shown as four layers. Four in a line in any direction wins,
// including straight down through the layers and across the cube's diagonals.

export const N = 4, SIZE = N * N * N

/** All 76 lines of four. */
export const LINES = (() => {
  const out = [], seen = new Set()
  for (let i = 0; i < SIZE; i++) {
    const p = [i % N, Math.floor(i / N) % N, Math.floor(i / (N * N))]
    for (let dx = -1; dx <= 1; dx++) for (let dy = -1; dy <= 1; dy++) for (let dz = -1; dz <= 1; dz++) {
      if (!dx && !dy && !dz) continue
      const cells = Array.from({ length: N }, (_, k) => [p[0] + dx * k, p[1] + dy * k, p[2] + dz * k])
      if (!cells.every(c => c.every(v => v >= 0 && v < N))) continue
      const line = cells.map(([x, y, z]) => z * N * N + y * N + x), key = [...line].sort((a, b) => a - b).join()
      if (!seen.has(key)) (seen.add(key), out.push(line))
    }
  }
  return out
})()

export const initial = (turn = 0) => ({ board: Array(SIZE).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn }
}

export const line = s => LINES.find(l => s.board[l[0]] >= 0 && l.every(i => s.board[i] === s.board[l[0]])) ?? null

export function winner(s) {
  const l = line(s)
  if (l) return s.board[l[0]]
  return s.board.includes(-1) ? null : -1
}
