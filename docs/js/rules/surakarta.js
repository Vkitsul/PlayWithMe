// Surakarta: a step goes to any free square around, but a capture runs along a line, through at least one of the
// loops at the corners, to the first piece on the way. After 40 moves without a capture the bigger side wins.

export const N = 6, SIZE = N * N, QUIET = 40
const at = (r, c) => r * N + c

/** The two closed circuits: four straight lines of six squares each, with a loop after every one. */
export const CIRCUITS = [1, 2].map(k => {
  const far = N - 1 - k, up = [0, 1, 2, 3, 4, 5], down = [...up].reverse()
  return [...down.map(c => at(k, c)), ...up.map(r => at(r, k)), ...up.map(c => at(far, c)), ...down.map(r => at(r, far))]
})
const LEN = 4 * N

export const initial = (turn = 0) => ({ turn, quiet: 0, board: Array.from({ length: SIZE }, (_, i) => (i < 2 * N ? 1 : i >= SIZE - 2 * N ? 0 : -1)) })

/** Where the piece on `from` can go: square -> the squares it travels through, with 'loop' entries {loop, ring}. */
export function moves(s, from) {
  const out = new Map(), me = s.turn
  if (s.board[from] !== me) return out
  const r = Math.floor(from / N), c = from % N
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const y = r + dr, x = c + dc
    if (x >= 0 && y >= 0 && x < N && y < N && s.board[at(y, x)] === -1) out.set(at(y, x), [from, at(y, x)])
  }
  CIRCUITS.forEach((line, ring) => line.forEach((sq, k) => {
    if (sq !== from) return
    for (const d of [1, -1]) {
      const path = [from]
      let i = k, loops = 0
      for (let n = 0; n < LEN; n++) {
        const j = (i + d + LEN) % LEN
        if (Math.floor(i / N) !== Math.floor(j / N)) {
          loops++
          // Loop l lies between line l and the next one.
          path.push({ loop: Math.floor((d > 0 ? i : j) / N), ring, d })
        }
        i = j
        const q = line[i], p = q === from ? -1 : s.board[q]
        path.push(q)
        if (p === -1) continue
        if (p !== me && loops && !(out.get(q)?.length <= path.length)) out.set(q, path)
        break
      }
    }
  }))
  return out
}

export const movable = s => s.board.flatMap((p, i) => (p === s.turn && moves(s, i).size ? [i] : []))
export const count = (s, pl) => s.board.filter(p => p === pl).length

export function play(s, from, to) {
  const board = [...s.board], hit = board[to] !== -1
  board[from] = -1
  board[to] = s.turn
  return { turn: 1 - s.turn, quiet: hit ? 0 : s.quiet + 1, board }
}

/** 0, 1, 'draw' or null while the game goes on. */
export function winner(s) {
  const a = count(s, 0), b = count(s, 1)
  if (!a || !b) return a ? 0 : 1
  if (!movable(s).length) return 1 - s.turn
  if (s.quiet < QUIET) return null
  return a === b ? 'draw' : a > b ? 0 : 1
}
