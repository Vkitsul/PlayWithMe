// Xiangqi, Chinese chess. The board is 9 by 10 points; index 0 is the top left one, Red (1) starts at the top and Blue (0)
// at the bottom. Pieces: g general, a advisor, e elephant, h horse, r chariot, c cannon, s soldier.

export const COLS = 9, ROWS = 10, SIZE = 90, QUIET = 120
const BACK = 'rheagaehr'

export function create() {
  const board = Array(SIZE).fill(null), put = (x, y, k, pl) => (board[y * COLS + x] = { k, pl })
  for (const pl of [0, 1]) {
    const row = d => (pl ? d : 9 - d)
    for (let x = 0; x < 9; x++) put(x, row(0), BACK[x], pl)
    for (const x of [1, 7]) put(x, row(2), 'c', pl)
    for (const x of [0, 2, 4, 6, 8]) put(x, row(3), 's', pl)
  }
  return start(board, 0)
}

export function start(board, turn) {
  const s = { board, turn, quiet: 0, log: [], over: false, won: null, why: null }
  s.log.push({ key: key(s), check: false })
  return s
}

const key = s => s.turn + s.board.map(p => (p ? p.k + p.pl : '.')).join('')
const inPalace = (x, y, pl) => x >= 3 && x <= 5 && (pl ? y <= 2 : y >= 7)
/** Whether a row is on the player's own bank of the river. */
export const home = (y, pl) => (pl ? y <= 4 : y >= 5)

/** Where a piece reaches, without asking whether its own general stays safe. */
function reach(b, i) {
  const { k, pl } = b[i], x = i % COLS, y = Math.floor(i / COLS), out = []
  const at = (x, y) => (x < 0 || y < 0 || x >= COLS || y >= ROWS ? undefined : b[y * COLS + x])
  const add = (x, y) => {
    const p = at(x, y)
    if (p === null || (p && p.pl !== pl)) out.push(y * COLS + x)
  }
  if (k === 'g') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) inPalace(x + dx, y + dy, pl) && add(x + dx, y + dy)
  if (k === 'a') for (const dx of [1, -1]) for (const dy of [1, -1]) inPalace(x + dx, y + dy, pl) && add(x + dx, y + dy)
  if (k === 'e') for (const dx of [1, -1]) for (const dy of [1, -1]) if (home(y + 2 * dy, pl) && at(x + dx, y + dy) === null) add(x + 2 * dx, y + 2 * dy)
  // The horse steps straight first, so a piece right beside it blocks its way.
  if (k === 'h') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (at(x + dx, y + dy) === null) for (const s of [1, -1]) add(x + 2 * dx + s * dy, y + 2 * dy + s * dx)
  if (k === 's') {
    const f = pl ? 1 : -1
    add(x, y + f)
    if (!home(y, pl)) for (const dx of [1, -1]) add(x + dx, y)
  }
  if (k === 'r' || k === 'c') for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let q = 1
    for (; at(x + dx * q, y + dy * q) === null; q++) out.push((y + dy * q) * COLS + x + dx * q)
    if (k === 'r') add(x + dx * q, y + dy * q)
    else if (at(x + dx * q, y + dy * q)) {
      // The cannon captures over exactly one piece.
      for (q++; at(x + dx * q, y + dy * q) === null; q++);
      if (at(x + dx * q, y + dy * q)) add(x + dx * q, y + dy * q)
    }
  }
  return out
}

/** Whether the player's general can be taken, or the two generals face each other. */
export function inCheck(b, pl) {
  const g = b.findIndex(p => p?.k === 'g' && p.pl === pl)
  const f = pl ? 1 : -1
  for (let y = Math.floor(g / COLS) + f; y >= 0 && y < ROWS; y += f) {
    const p = b[y * COLS + (g % COLS)]
    if (!p) continue
    if (p.k === 'g') return true
    break
  }
  for (let i = 0; i < SIZE; i++) if (b[i] && b[i].pl !== pl && reach(b, i).includes(g)) return true
  return false
}

function safe(b, from, to) {
  const p = b[from], t = b[to]
  b[to] = p
  b[from] = null
  const ok = !inCheck(b, p.pl)
  b[from] = p
  b[to] = t
  return ok
}

/** The points a piece may go to. */
export function moves(s, i) {
  if (s.over || !s.board[i] || s.board[i].pl !== s.turn) return []
  return reach(s.board, i).filter(to => safe(s.board, i, to))
}

export function all(s) {
  return s.board.flatMap((p, i) => (p && p.pl === s.turn ? moves(s, i).map(to => [i, to]) : []))
}

/** Plays a legal move and returns the piece taken, if any. */
export function play(s, from, to) {
  const taken = s.board[to], me = s.turn
  s.board[to] = s.board[from]
  s.board[from] = null
  s.turn = 1 - me
  s.quiet = taken ? 0 : s.quiet + 1
  s.check = inCheck(s.board, s.turn)
  const k = key(s)
  s.log.push({ key: k, check: s.check })
  const end = (won, why) => Object.assign(s, { over: true, won, why })
  if (!all(s).length) end(me, s.check ? 'mate' : 'stuck')
  else if (s.log.filter(l => l.key === k).length >= 3) {
    // Going round and round is a draw, unless only one side kept giving check: that side loses.
    const first = s.log.findIndex(l => l.key === k), loop = s.log.slice(first + 1), by = pl => loop.filter((l, i) => (loop.length - 1 - i) % 2 === (pl === me ? 0 : 1)).every(l => l.check)
    const mine = by(me), theirs = by(1 - me)
    end(mine === theirs ? null : mine ? 1 - me : me, mine === theirs ? 'repeat' : 'perpetual')
  } else if (s.quiet >= QUIET) end(null, 'quiet')
  return taken
}
