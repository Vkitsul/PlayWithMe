// Mini Shogi: Japanese chess on five by five, as laid out by Shigenobu Kusumoto. Captured pieces change sides and can be
// dropped back; pieces that reach the far row promote. Player 0 moves up the board, player 1 down.

export const N = 5, SIZE = 25
const x = i => i % N, y = i => Math.floor(i / N)
const at = (a, b) => (a < 0 || b < 0 || a >= N || b >= N ? null : b * N + a)

// Steps seen by player 0 (up is -1).
const KING = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [-1, 1], [0, 1], [1, 1]]
const GOLD = [[-1, -1], [0, -1], [1, -1], [-1, 0], [1, 0], [0, 1]]
const SILVER = [[-1, -1], [0, -1], [1, -1], [-1, 1], [1, 1]]
const DIAG = [[-1, -1], [1, -1], [-1, 1], [1, 1]], STRAIGHT = [[0, -1], [-1, 0], [1, 0], [0, 1]]
export const STEPS = { K: KING, G: GOLD, S: SILVER, P: [[0, -1]], B: [], R: [], '+S': GOLD, '+P': GOLD, '+B': STRAIGHT, '+R': DIAG }
export const SLIDES = { B: DIAG, '+B': DIAG, R: STRAIGHT, '+R': STRAIGHT }
export const base = k => k.replace('+', '')
export const KINDS = ['R', 'B', 'G', 'S', 'P']

export function create() {
  const board = Array(SIZE).fill(null)
  'KGSBR'.split('').forEach((k, i) => {
    board[20 + i] = { k, pl: 0 }
    board[4 - i] = { k, pl: 1 }
  })
  board[15] = { k: 'P', pl: 0 }
  board[9] = { k: 'P', pl: 1 }
  return { board, hands: [[], []], turn: 0, seen: {}, over: false, won: null, why: null }
}

/** Points a piece attacks, whatever stands there. */
export function reach(board, i) {
  const p = board[i], s = p.pl ? -1 : 1, out = []
  for (const [dx, dy] of STEPS[p.k]) {
    const j = at(x(i) + dx * s, y(i) + dy * s)
    if (j !== null) out.push(j)
  }
  for (const [dx, dy] of SLIDES[p.k] ?? []) for (let n = 1; n < N; n++) {
    const j = at(x(i) + dx * n, y(i) + dy * n)
    if (j === null) break
    out.push(j)
    if (board[j]) break
  }
  return out
}

export const king = (board, pl) => board.findIndex(p => p?.k === 'K' && p.pl === pl)
export function inCheck(board, pl) {
  const k = king(board, pl)
  return board.some((p, i) => p && p.pl !== pl && reach(board, i).includes(k))
}

const last = (i, pl) => y(i) === (pl ? N - 1 : 0)

function apply(s, m) {
  const board = s.board.slice(), hands = s.hands.map(h => h.slice()), pl = s.turn
  let took = null
  if (m.drop) {
    hands[pl].splice(hands[pl].indexOf(m.drop), 1)
    board[m.to] = { k: m.drop, pl }
  } else {
    took = board[m.to]
    if (took) hands[pl].push(base(took.k))
    board[m.to] = { k: (m.up ? '+' : '') + board[m.from].k, pl }
    board[m.from] = null
  }
  return { board, hands, turn: 1 - pl, took }
}

/** Legal moves: {from, to, up} with `up` to promote, or {drop, to}. `deep` false skips the dropped-pawn mate rule. */
export function moves(s, deep = true) {
  if (s.over) return []
  const { board, turn: pl } = s, out = []
  const ok = m => !inCheck(apply(s, m).board, pl)
  for (let i = 0; i < SIZE; i++) {
    const p = board[i]
    if (p?.pl !== pl) continue
    for (const to of reach(board, i)) {
      if (board[to]?.pl === pl) continue
      const can = 'SPBR'.includes(p.k) && (last(i, pl) || last(to, pl)), must = p.k === 'P' && last(to, pl)
      if (!ok({ from: i, to })) continue
      if (can) out.push({ from: i, to, up: true })
      if (!must) out.push({ from: i, to, up: false })
    }
  }
  for (const k of new Set(s.hands[pl])) for (let to = 0; to < SIZE; to++) {
    if (board[to]) continue
    const m = { drop: k, to }
    if (k === 'P') {
      // A pawn cannot stand on the last row, nor share its file with another, nor be dropped to give mate.
      if (last(to, pl) || board.some((p, i) => p?.pl === pl && p.k === 'P' && x(i) === x(to))) continue
      const ahead = to + (pl ? N : -N)
      if (deep && ok(m) && board[ahead]?.k === 'K' && board[ahead].pl !== pl && !moves({ ...apply(s, m), over: false }, false).length) continue
    }
    if (ok(m)) out.push(m)
  }
  return out
}

export const key = s => s.turn + s.board.map(p => (p ? p.k + p.pl : '.')).join('') + s.hands.map(h => h.slice().sort().join('')).join('/')

export function play(s, m) {
  s.seen[key(s)] ??= 1
  const n = apply(s, m)
  Object.assign(s, { board: n.board, hands: n.hands, turn: n.turn })
  const k = key(s)
  s.seen[k] = (s.seen[k] ?? 0) + 1
  if (!moves(s).length) Object.assign(s, { over: true, won: 1 - s.turn, why: inCheck(s.board, s.turn) ? 'mate' : 'stuck' })
  else if (s.seen[k] >= 4) Object.assign(s, { over: true, won: null, why: 'repeat' })
  return n.took
}
