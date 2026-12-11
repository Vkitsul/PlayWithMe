// Tablut, the old Sami game of the tafl family on a 9 by 9 board. One player (`def`, drawn each game because the
// defence is the easier side) guards a king that starts on the central throne with eight guards; the other has
// sixteen attackers on the edges and moves first. Pieces slide like rooks; only
// the king may stop on or pass the throne. Sandwich an enemy piece between the piece you moved and another of yours
// (or the empty throne) to take it; the king helps the guards take. The king escapes, and Blue wins, on reaching any
// edge. The attackers win by taking the king: on or next to the throne it must be surrounded on all four sides (the throne
// counts as one), elsewhere two attackers sandwiching it are enough. Whoever cannot move
// loses; 200 moves without a capture is a draw.

export const N = 9, SIZE = N * N, THRONE = 40, KING = 2, QUIET = 200

/** The player a square's piece belongs to. */
export const owner = (s, v) => (v === KING ? s.def : v)

export function initial(def = 0) {
  const board = Array(SIZE).fill(-1), put = (r, c, v) => (board[r * N + c] = v)
  for (const k of [3, 4, 5]) {
    put(0, k, 1 - def)
    put(8, k, 1 - def)
    put(k, 0, 1 - def)
    put(k, 8, 1 - def)
  }
  put(1, 4, 1 - def)
  put(7, 4, 1 - def)
  put(4, 1, 1 - def)
  put(4, 7, 1 - def)
  for (const k of [2, 3, 5, 6]) {
    put(k, 4, def)
    put(4, k, def)
  }
  put(4, 4, KING)
  return { board, def, turn: 1 - def, quiet: 0, king: THRONE, hit: [] }
}

const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const inside = (r, c) => r >= 0 && r < N && c >= 0 && c < N

export function moves(s, i) {
  const v = s.board[i]
  if (v < 0 || owner(s, v) !== s.turn) return []
  const out = [], r0 = Math.floor(i / N), c0 = i % N
  for (const [dr, dc] of DIRS) for (let r = r0 + dr, c = c0 + dc; inside(r, c) && s.board[r * N + c] < 0; r += dr, c += dc) {
    if (r * N + c === THRONE && v !== KING) break
    out.push(r * N + c)
  }
  return out
}

export const movers = s => s.board.flatMap((v, i) => (v >= 0 && owner(s, v) === s.turn && moves(s, i).length ? [i] : []))

const onEdge = i => { const r = Math.floor(i / N), c = i % N; return !r || !c || r === N - 1 || c === N - 1 }

export function play(s, from, to) {
  const board = [...s.board], pl = s.turn, v = board[from]
  board[to] = v
  board[from] = -1
  const hit = [], r0 = Math.floor(to / N), c0 = to % N
  for (const [dr, dc] of DIRS) {
    const r1 = r0 + dr, c1 = c0 + dc, r2 = r1 + dr, c2 = c1 + dc
    if (!inside(r2, c2)) continue
    const n = r1 * N + c1, far = r2 * N + c2
    if (board[n] < 0 || board[n] === KING || board[n] === pl) continue
    if ((board[far] >= 0 && owner(s, board[far]) === pl) || (far === THRONE && board[far] < 0)) hit.push(n)
  }
  for (const k of hit) board[k] = -1
  const king = board.indexOf(KING), kr = Math.floor(king / N), kc = king % N
  const hostile = (r, c) => inside(r, c) && (board[r * N + c] === 1 - s.def || r * N + c === THRONE)
  const nearThrone = Math.abs(kr - 4) + Math.abs(kc - 4) <= 1
  // At home the king needs four hostile sides; out in the open, a sandwich by the piece just moved takes it.
  const caught = pl !== s.def && (nearThrone
    ? DIRS.every(([dr, dc]) => hostile(kr + dr, kc + dc))
    : DIRS.some(([dr, dc]) => (kr + dr) * N + kc + dc === to && hostile(kr - dr, kc - dc)))
  return { board, def: s.def, turn: 1 - pl, quiet: hit.length ? 0 : s.quiet + 1, king, hit, caught, escaped: onEdge(king) }
}

/** 0 or 1 for a winner, -1 for a draw, null while the game goes on. */
export function winner(s) {
  if (s.escaped) return s.def
  if (s.caught) return 1 - s.def
  if (!movers(s).length) return 1 - s.turn
  return s.quiet >= QUIET ? -1 : null
}
