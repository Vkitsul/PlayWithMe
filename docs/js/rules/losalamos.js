// Los Alamos chess: six by six squares and no bishops, the chess a computer first played, in 1956. Pawns go one step only and become queens;
// nobody castles. Checkmate wins; no way to go, QUIET moves without a pawn or a take, or the same position three times is a draw.

export const N = 6, QUIET = 60
const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]], ALL = [...ROOK, [1, 1], [1, -1], [-1, 1], [-1, -1]]
const GO = { n: [KNIGHT, 1], k: [ALL, 1], r: [ROOK, N], q: [ALL, N] }

/** board[i] is null or { pl, t }; row 0 is Blue's. */
export function initial(turn = 0) {
  const board = Array(N * N).fill(null)
  ;[...'rnqknr'].forEach((t, c) => {
    board[c] = { pl: 0, t }
    board[N + c] = { pl: 0, t: 'p' }
    board[(N - 2) * N + c] = { pl: 1, t: 'p' }
    board[(N - 1) * N + c] = { pl: 1, t }
  })
  const s = { board, turn, quiet: 0, seen: {} }
  s.seen[key(s)] = 1
  return s
}

const key = s => s.board.map(p => (p ? (p.pl ? p.t : p.t.toUpperCase()) : '.')).join('') + s.turn
const at = (c, r) => (c >= 0 && c < N && r >= 0 && r < N ? r * N + c : -1)

/** Where the piece on i can go, its own king in danger or not. */
function* steps(board, i) {
  const { pl, t } = board[i], c = i % N, r = Math.floor(i / N)
  if (t === 'p') {
    const d = pl ? -1 : 1, on = at(c, r + d)
    if (on >= 0 && !board[on]) yield on
    for (const k of [-1, 1]) { const j = at(c + k, r + d); if (j >= 0 && board[j] && board[j].pl !== pl) yield j }
    return
  }
  for (const [dc, dr] of GO[t][0]) for (let k = 1; k <= GO[t][1]; k++) {
    const j = at(c + dc * k, r + dr * k)
    if (j < 0 || board[j]?.pl === pl) break
    yield j
    if (board[j]) break
  }
}

/** Is player pl's king in check? */
export function check(board, pl) {
  const king = board.findIndex(p => p?.pl === pl && p.t === 'k')
  return board.some((p, i) => p && p.pl !== pl && [...steps(board, i)].includes(king))
}

function after(board, from, to) {
  const b = [...board], p = b[from], end = p.t === 'p' && (Math.floor(to / N) === (p.pl ? 0 : N - 1))
  b[to] = end ? { pl: p.pl, t: 'q' } : p
  b[from] = null
  return b
}

export const moves = s => s.board.flatMap((p, from) => (p?.pl === s.turn ? [...steps(s.board, from)].filter(to => !check(after(s.board, from, to), s.turn)).map(to => ({ from, to })) : []))

export function play(s, { from, to }) {
  const n = { board: after(s.board, from, to), turn: 1 - s.turn, quiet: s.board[to] || s.board[from].t === 'p' ? 0 : s.quiet + 1, seen: { ...s.seen } }
  n.seen[key(n)] = (n.seen[key(n)] || 0) + 1
  return n
}

export function winner(s) {
  if (!moves(s).length) return check(s.board, s.turn) ? 1 - s.turn : -1
  return s.quiet >= QUIET || s.seen[key(s)] >= 3 || s.board.filter(Boolean).length === 2 ? -1 : null
}
