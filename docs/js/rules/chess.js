// Chess rules, complete: castling, en passant, promotion, check, mate, stalemate,
// fifty-move rule, threefold repetition and insufficient material.
// board[64], index = rank * 8 + file, rank 0 is Blue's back rank. Pieces are FEN letters:
// uppercase for Blue (white, moves first), lowercase for Red (black).

const KNIGHT = [[1, 2], [2, 1], [2, -1], [1, -2], [-1, -2], [-2, -1], [-2, 1], [-1, 2]]
const KING = [[1, 0], [1, 1], [0, 1], [-1, 1], [-1, 0], [-1, -1], [0, -1], [1, -1]]
const ROOK = [[1, 0], [-1, 0], [0, 1], [0, -1]]
const BISHOP = [[1, 1], [1, -1], [-1, 1], [-1, -1]]

// The last two only exist in Shatranj (rules/shatranj.js): the elephant and the minister.
const LEAPS = { n: KNIGHT, k: KING, e: [[2, 2], [2, -2], [-2, 2], [-2, -2]], m: BISHOP }

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1'
export const colorOf = p => (p ? (p === p.toUpperCase() ? 0 : 1) : -1)
export const typeOf = p => p.toLowerCase()
const sq = (f, r) => r * 8 + f
const inside = (f, r) => f >= 0 && f < 8 && r >= 0 && r < 8
const own = (p, color) => (color === 0 ? p.toUpperCase() : p)

export function fromFEN(fen) {
  const [rows, turn, castle, ep, half = '0', full = '1'] = fen.split(' ')
  const board = Array(64).fill('')
  rows.split('/').forEach((row, i) => {
    let f = 0
    for (const ch of row) {
      if (/\d/.test(ch)) f += +ch
      else board[sq(f++, 7 - i)] = ch
    }
  })
  const s = {
    board, turn: turn === 'w' ? 0 : 1, castle: castle === '-' ? '' : castle,
    ep: ep === '-' ? -1 : sq(ep.charCodeAt(0) - 97, +ep[1] - 1), half: +half, full: +full,
  }
  s.seen = { [key(s)]: 1 }
  return s
}

export const key = s => s.board.map(p => p || '.').join('') + s.turn + s.castle + s.ep

/** Is square `target` attacked by any piece of color `by`? */
export function attacked(board, target, by) {
  const tf = target % 8, tr = target >> 3
  const back = by === 0 ? -1 : 1
  for (const df of [-1, 1]) {
    const f = tf + df, r = tr + back
    if (inside(f, r) && board[sq(f, r)] === own('p', by)) return true
  }
  for (const piece in LEAPS) {
    for (const [df, dr] of LEAPS[piece]) {
      const f = tf + df, r = tr + dr
      if (inside(f, r) && board[sq(f, r)] === own(piece, by)) return true
    }
  }
  for (const [dirs, types] of [[ROOK, 'rq'], [BISHOP, 'bq']]) {
    for (const [df, dr] of dirs) {
      let f = tf + df, r = tr + dr
      while (inside(f, r)) {
        const p = board[sq(f, r)]
        if (p) {
          if (colorOf(p) === by && types.includes(typeOf(p))) return true
          break
        }
        f += df
        r += dr
      }
    }
  }
  return false
}

/** Every move of the pieces, whether or not it leaves the king in check. */
export function pseudo(s) {
  const { board, turn } = s
  const moves = []
  for (let i = 0; i < 64; i++) {
    const p = board[i]
    if (!p || colorOf(p) !== turn) continue
    const f = i % 8, r = i >> 3, t = typeOf(p)
    const add = (to, extra = {}) => moves.push({ from: i, to, ...extra })
    if (t === 'p') {
      const dir = turn === 0 ? 1 : -1, start = turn === 0 ? 1 : 6, last = turn === 0 ? 7 : 0
      const push = (to, extra = {}) => {
        if (to >> 3 === last) for (const promo of s.old ? 'm' : 'qrbn') add(to, { ...extra, promo })
        else add(to, extra)
      }
      if (inside(f, r + dir) && !board[sq(f, r + dir)]) {
        push(sq(f, r + dir))
        if (r === start && !s.old && !board[sq(f, r + 2 * dir)]) add(sq(f, r + 2 * dir), { double: true })
      }
      for (const df of [-1, 1]) {
        if (!inside(f + df, r + dir)) continue
        const to = sq(f + df, r + dir)
        if (board[to]) {
          if (colorOf(board[to]) !== turn) push(to)
        } else if (to === s.ep) add(to, { ep: true })
      }
    } else if (t in LEAPS) {
      for (const [df, dr] of LEAPS[t]) {
        if (!inside(f + df, r + dr)) continue
        const to = sq(f + df, r + dr)
        if (!board[to] || colorOf(board[to]) !== turn) add(to)
      }
      const home = turn === 0 ? 4 : 60, opp = 1 - turn, rook = own('r', turn)
      if (t === 'k' && i === home && !attacked(board, home, opp)) {
        if (s.castle.includes(own('k', turn)) && !board[home + 1] && !board[home + 2] && board[home + 3] === rook &&
          !attacked(board, home + 1, opp) && !attacked(board, home + 2, opp)) add(home + 2, { castle: 'k' })
        if (s.castle.includes(own('q', turn)) && !board[home - 1] && !board[home - 2] && !board[home - 3] && board[home - 4] === rook &&
          !attacked(board, home - 1, opp) && !attacked(board, home - 2, opp)) add(home - 2, { castle: 'q' })
      }
    } else {
      const dirs = t === 'r' ? ROOK : t === 'b' ? BISHOP : [...ROOK, ...BISHOP]
      for (const [df, dr] of dirs) {
        let ff = f + df, rr = r + dr
        while (inside(ff, rr)) {
          const to = sq(ff, rr)
          if (board[to]) {
            if (colorOf(board[to]) !== turn) add(to)
            break
          }
          add(to)
          ff += df
          rr += dr
        }
      }
    }
  }
  return moves
}

/** The position after move `m` (no repetition bookkeeping: see `play`). */
export function apply(s, m) {
  const board = s.board.slice(), p = board[m.from], t = typeOf(p), turn = s.turn
  const behind = m.to + (turn === 0 ? -8 : 8)
  const captured = m.ep ? board[behind] : board[m.to]
  board[m.to] = m.promo ? own(m.promo, turn) : p
  board[m.from] = ''
  if (m.ep) board[behind] = ''
  if (m.castle) {
    const from = m.castle === 'k' ? m.from + 3 : m.from - 4, to = m.castle === 'k' ? m.from + 1 : m.from - 1
    board[to] = board[from]
    board[from] = ''
  }
  let castle = s.castle
  if (t === 'k') castle = castle.replace(turn === 0 ? /[KQ]/g : /[kq]/g, '')
  for (const [corner, right] of [[0, 'Q'], [7, 'K'], [56, 'q'], [63, 'k']]) {
    if (m.from === corner || m.to === corner) castle = castle.replace(right, '')
  }
  return {
    board, turn: 1 - turn, castle, ep: m.double ? (m.from + m.to) / 2 : -1,
    half: t === 'p' || captured ? 0 : s.half + 1, full: s.full + turn, seen: s.seen, captured, old: s.old,
  }
}

export const kingOf = (board, color) => board.indexOf(own('k', color))
export const inCheck = s => attacked(s.board, kingOf(s.board, s.turn), 1 - s.turn)

export function legal(s) {
  return pseudo(s).filter(m => {
    const n = apply(s, m)
    return !attacked(n.board, kingOf(n.board, s.turn), n.turn)
  })
}

/** Apply a move and count the resulting position for threefold repetition. */
export function play(s, m) {
  const n = apply(s, m)
  const k = key(n)
  n.seen = { ...s.seen, [k]: (s.seen[k] || 0) + 1 }
  return n
}

function insufficient(board) {
  const rest = []
  board.forEach((p, i) => { if (p && typeOf(p) !== 'k') rest.push([typeOf(p), i]) })
  if (rest.length === 0) return true
  if (rest.length === 1 && 'nb'.includes(rest[0][0])) return true
  // Only bishops, all on the same square color: nobody can ever mate.
  return rest.every(([t]) => t === 'b') && new Set(rest.map(([, i]) => ((i >> 3) + (i % 8)) % 2)).size === 1
}

/** { moves, check } while the game goes on, otherwise { winner } or { draw: reason }. */
export function status(s) {
  const moves = legal(s)
  const check = inCheck(s)
  if (!moves.length) return check ? { winner: 1 - s.turn, check } : { draw: 'Stalemate' }
  if (s.half >= 100) return { draw: '50-move rule' }
  if ((s.seen[key(s)] || 0) >= 3) return { draw: 'Repetition' }
  if (insufficient(s.board)) return { draw: 'No mating material' }
  return { moves, check }
}

export function perft(s, depth) {
  const moves = legal(s)
  if (depth === 1) return moves.length
  let n = 0
  for (const m of moves) n += perft(apply(s, m), depth - 1)
  return n
}
