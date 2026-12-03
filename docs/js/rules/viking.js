// Viking Chess (brandub, the Irish cousin of hnefatafl): the king and four guards against eight attackers on a 7x7
// board. Everybody moves like a rook. A piece is taken when it is caught between two enemies in line. The king wins by
// reaching a corner; the attackers by taking him (four sides on the throne, three beside it, otherwise two).

export const N = 7, SIZE = N * N
export const ATTACK = 0, DEFEND = 1
/** Pieces: 'a' attacker, 'd' guard, 'k' king. */
export const THRONE = 24, CORNERS = [0, 6, 42, 48]
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const at = (c, r) => (c < 0 || r < 0 || c >= N || r >= N ? null : r * N + c)
const step = (i, [dx, dy], k = 1) => at((i % N) + dx * k, Math.floor(i / N) + dy * k)

export const sideOf = p => (p === 'a' ? ATTACK : p ? DEFEND : null)

/** The attackers move first. */
export function initial() {
  const board = Array(SIZE).fill(null)
  for (const i of [3, 10, 21, 22, 26, 27, 38, 45]) board[i] = 'a'
  for (const i of [17, 23, 25, 31]) board[i] = 'd'
  board[THRONE] = 'k'
  return { board, turn: ATTACK, seen: {} }
}

export function moves(s, from) {
  const out = [], p = s.board[from]
  for (const d of DIRS) for (let k = 1; k < N; k++) {
    const to = step(from, d, k)
    if (to === null || s.board[to]) break
    // Only the king may stop on the throne or a corner; others may cross the empty throne.
    if (p !== 'k' && (to === THRONE || CORNERS.includes(to))) {
      if (to === THRONE) continue
      break
    }
    out.push(to)
  }
  return out
}

/** Corners, and the throne while the king is off it, help to take any piece. */
function hostile(board, i, side) {
  if (i === null) return false
  if (board[i]) return sideOf(board[i]) !== side
  return CORNERS.includes(i) || i === THRONE
}

function kingTaken(board) {
  const k = board.indexOf('k')
  if (k < 0) return true
  const bad = i => i !== null && board[i] === 'a'
  const around = DIRS.map(d => step(k, d))
  if (k === THRONE) return around.every(bad)
  if (around.includes(THRONE)) return around.every(i => i === THRONE || bad(i))
  return [[0, 1], [2, 3]].some(([a, b]) => {
    const x = around[a], y = around[b]
    return (bad(x) && (bad(y) || CORNERS.includes(y))) || (bad(y) && CORNERS.includes(x))
  })
}

/** Plays a move; `taken` lists the squares emptied. */
export function play(s, from, to) {
  const board = [...s.board], me = s.turn
  board[to] = board[from]
  board[from] = null
  const taken = []
  for (const d of DIRS) {
    const mid = step(to, d), far = step(to, d, 2)
    if (mid === null || !board[mid] || sideOf(board[mid]) === me || board[mid] === 'k') continue
    if (hostile(board, far, 1 - me)) {
      taken.push(mid)
      board[mid] = null
    }
  }
  const turn = 1 - me, key = board.map(p => p ?? '.').join('') + turn
  const seen = { ...s.seen, [key]: (s.seen[key] ?? 0) + 1 }
  return { state: { board, turn, seen, key }, taken }
}

export const canMove = s => s.board.some((p, i) => p && sideOf(p) === s.turn && moves(s, i).length > 0)

/** null while the game goes on, ATTACK or DEFEND when won, 'draw' when the same position comes up a third time. */
export function result(s) {
  const k = s.board.indexOf('k')
  if (CORNERS.includes(k)) return DEFEND
  // Only the attackers' own move takes the king: he may walk in between two of them.
  if (s.turn === DEFEND && kingTaken(s.board)) return ATTACK
  if (!s.board.includes('a')) return DEFEND
  if (!canMove(s)) return 1 - s.turn
  return (s.seen[s.key] ?? 0) >= 3 ? 'draw' : null
}
