// Dama, Turkish draughts. Men step one square forward or sideways and take by jumping forward or sideways over an
// enemy to the empty square beyond, carrying on while they can; a man reaching the far row becomes a king, who moves
// and jumps along rows and columns any distance. Taking is compulsory, and you must take as many as you can.
// Taken men leave the board at once. A player with no men or no move loses; 120 moves without a capture is a draw.

export const N = 8, QUIET = 120

/** A piece is { pl, king }. Player 0 starts on rows 1 and 2 and moves up; player 1 on rows 5 and 6. */
export function initial(turn = 0) {
  const board = Array(N * N).fill(-1)
  for (let c = 0; c < N; c++) {
    for (const r of [1, 2]) board[r * N + c] = { pl: 0, king: false }
    for (const r of [5, 6]) board[r * N + c] = { pl: 1, king: false }
  }
  return { board, turn, quiet: 0 }
}

const ORTHO = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const dirs = p => (p.king ? ORTHO : ORTHO.filter(([dr]) => dr !== (p.pl ? 1 : -1)))
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N

/** Every capture sequence from `from`, as { to, taken }, with captured squares emptied as they go. */
function jumps(board, from, p, back = null) {
  const out = []
  const r0 = Math.floor(from / N), c0 = from % N
  for (const [dr, dc] of dirs(p)) {
    if (back && dr === -back[0] && dc === -back[1]) continue // a king may not turn straight back
    let r = r0 + dr, c = c0 + dc
    if (p.king) while (inside(r, c) && board[r * N + c] === -1) (r += dr), (c += dc)
    if (!inside(r, c) || board[r * N + c] === -1 || board[r * N + c].pl === p.pl) continue
    const over = r * N + c
    let lr = r + dr, lc = c + dc
    while (inside(lr, lc) && board[lr * N + lc] === -1) {
      const to = lr * N + lc, next = [...board]
      next[from] = -1
      next[over] = -1
      next[to] = p
      const more = jumps(next, to, p, [dr, dc])
      out.push(...(more.length ? more.map(m => ({ to: m.to, taken: [over, ...m.taken] })) : [{ to, taken: [over] }]))
      if (!p.king) break
      lr += dr
      lc += dc
    }
  }
  return out
}

export function moves(s) {
  const caps = [], steps = []
  s.board.forEach((p, from) => {
    if (p === -1 || p.pl !== s.turn) return
    for (const j of jumps(s.board, from, p)) caps.push({ from, ...j })
    const r0 = Math.floor(from / N), c0 = from % N
    for (const [dr, dc] of dirs(p)) {
      let r = r0 + dr, c = c0 + dc
      while (inside(r, c) && s.board[r * N + c] === -1) {
        steps.push({ from, to: r * N + c, taken: [] })
        if (!p.king) break
        r += dr
        c += dc
      }
    }
  })
  if (!caps.length) return steps
  const most = Math.max(...caps.map(m => m.taken.length))
  return caps.filter(m => m.taken.length === most)
}

export function play(s, m) {
  const board = [...s.board], p = board[m.from]
  for (const i of m.taken) board[i] = -1
  board[m.from] = -1
  const last = Math.floor(m.to / N) === (p.pl ? 0 : N - 1)
  board[m.to] = last && !p.king ? { pl: p.pl, king: true } : p
  return { board, turn: 1 - s.turn, quiet: m.taken.length ? 0 : s.quiet + 1 }
}

export function winner(s) {
  if (!moves(s).length) return 1 - s.turn
  return s.quiet >= QUIET ? -1 : null
}
