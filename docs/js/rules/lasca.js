// Lasca (Emanuel Lasker, 1911): draughts on a 7 by 7 board where captured pieces are not removed but carried.
// Pieces move diagonally forward; officers (promoted on the far row) also move back. Jumping a column takes only
// its top piece, which goes under the jumping column; whatever was under it is freed. Capturing is compulsory and
// a jump must go on while it can (a new officer stops). A player with no move loses; 80 moves with no capture is a draw.

export const N = 7, QUIET = 80

/** A square holds null (light square), -1 (empty) or a column: a list of pieces, top first. */
export const top = col => col[0]
export const dark = i => (Math.floor(i / N) + (i % N)) % 2 === 0

/** Blue's 11 pieces fill rows 0 to 2 and move up; Red's fill rows 4 to 6 and move down. */
export function initial(turn = 0) {
  const board = Array.from({ length: N * N }, (_, i) => {
    if (!dark(i)) return null
    const r = Math.floor(i / N)
    return r <= 2 ? [{ pl: 0, up: false }] : r >= 4 ? [{ pl: 1, up: false }] : -1
  })
  return { board: board.map(col => (col && col !== -1 ? Object.assign(col, { pl: col[0].pl }) : col)), turn, chain: null, quiet: 0 }
}

const at = (r, c) => (r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1)

function steps(s, from) {
  const col = s.board[from], p = top(col), r = Math.floor(from / N), c = from % N
  const dirs = p.up ? [1, -1] : [p.pl ? -1 : 1]
  const out = { slides: [], jumps: [] }
  for (const dr of dirs) for (const dc of [-1, 1]) {
    const a = at(r + dr, c + dc)
    if (a < 0) continue
    if (s.board[a] === -1) out.slides.push({ from, to: a })
    else if (top(s.board[a]).pl !== p.pl) {
      const b = at(r + 2 * dr, c + 2 * dc)
      if (b >= 0 && s.board[b] === -1) out.jumps.push({ from, to: b, over: a })
    }
  }
  return out
}

export function moves(s) {
  if (s.chain !== null) return steps(s, s.chain).jumps
  const mine = s.board.flatMap((col, i) => (col && col !== -1 && top(col).pl === s.turn ? [i] : []))
  const jumps = mine.flatMap(i => steps(s, i).jumps)
  return jumps.length ? jumps : mine.flatMap(i => steps(s, i).slides)
}

const column = pieces => Object.assign(pieces, { pl: pieces[0].pl })

export function play(s, m) {
  const board = [...s.board]
  let col = [...board[m.from]]
  board[m.from] = -1
  if (m.over !== undefined) {
    const jumped = [...board[m.over]], prisoner = jumped.shift()
    board[m.over] = jumped.length ? column(jumped) : -1
    col.push(prisoner)
  }
  const row = Math.floor(m.to / N), p = col[0], promote = !p.up && row === (p.pl ? 0 : N - 1)
  if (promote) col[0] = { ...p, up: true }
  board[m.to] = column(col)
  const next = { board, turn: s.turn, chain: m.to, quiet: m.over !== undefined ? 0 : s.quiet + 1 }
  if (m.over !== undefined && !promote && steps(next, m.to).jumps.length) return next
  return { ...next, turn: 1 - s.turn, chain: null }
}

export function winner(s) {
  if (!moves(s).length) return 1 - s.turn
  return s.quiet >= QUIET ? -1 : null
}
