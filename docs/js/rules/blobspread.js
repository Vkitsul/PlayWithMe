// Blob Spread: on a 7 by 7 board, grow into an empty square next to one of your blobs (it splits in two) or leap
// two squares away (it moves). Enemy blobs touching where you land turn your color. When nobody can move, or
// after 200 moves, the bigger color wins.

export const N = 7, QUIET = 200

export function initial(turn = 0) {
  const board = Array(N * N).fill(-1)
  board[0] = board[N * N - 1] = 0
  board[N - 1] = board[N * (N - 1)] = 1
  return { board, turn, plies: 0 }
}

export function moves(s) {
  const out = []
  s.board.forEach((v, from) => {
    if (v !== s.turn) return
    const r = Math.floor(from / N), c = from % N
    for (let dr = -2; dr <= 2; dr++) for (let dc = -2; dc <= 2; dc++) {
      const y = r + dr, x = c + dc
      if ((dr || dc) && y >= 0 && y < N && x >= 0 && x < N && s.board[y * N + x] < 0) out.push({ from, to: y * N + x, jump: Math.max(Math.abs(dr), Math.abs(dc)) === 2 })
    }
  })
  return out
}

export function play(s, m) {
  const board = [...s.board], pl = s.turn, r = Math.floor(m.to / N), c = m.to % N
  board[m.to] = pl
  if (Math.max(Math.abs(Math.floor(m.from / N) - r), Math.abs((m.from % N) - c)) === 2) board[m.from] = -1
  for (let dr = -1; dr <= 1; dr++) for (let dc = -1; dc <= 1; dc++) {
    const y = r + dr, x = c + dc
    if (y >= 0 && y < N && x >= 0 && x < N && board[y * N + x] === 1 - pl) board[y * N + x] = pl
  }
  const next = { board, turn: 1 - pl, plies: s.plies + 1 }
  // A player with no move passes, as long as the other one can still move.
  if (!moves(next).length && moves({ ...next, turn: pl }).length) next.turn = pl
  return next
}

export const count = (s, pl) => s.board.filter(v => v === pl).length

export function winner(s) {
  if (moves(s).length && s.plies < QUIET) return null
  const a = count(s, 0), b = count(s, 1)
  return a === b ? -1 : a > b ? 0 : 1
}
