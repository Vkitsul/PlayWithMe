// Gomoku: five or more of your stones in a line, in any direction, win. A full board is a draw.

export const N = 11

export const empty = () => Array(N * N).fill(-1)

/** The winning stones through square `i`, or null. */
export function line(board, i) {
  const pl = board[i], c = i % N, r = Math.floor(i / N)
  if (pl === -1) return null
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const run = [i]
    for (const s of [1, -1]) {
      for (let k = 1; ; k++) {
        const x = c + dc * s * k, y = r + dr * s * k
        if (x < 0 || y < 0 || x >= N || y >= N || board[y * N + x] !== pl) break
        run.push(y * N + x)
      }
    }
    if (run.length >= 5) return run
  }
  return null
}

export const full = board => !board.includes(-1)
