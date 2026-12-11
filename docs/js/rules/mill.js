// Nine men's morris (mulino). 24 points on three squares: index = ring * 8 + position, positions run
// clockwise from a corner, so even ones are corners and odd ones are middles of a side.
// Place nine men each, then slide along the lines; with three men left a player may fly anywhere.
// Three in a line is a mill: take an enemy man that is not in a mill (or any, if all are).
// Under three men, or no move left, loses. `quiet` plies without a mill or a placement draw the game.

export const QUIET_LIMIT = 80

/** The nine men's board: 24 points on three squares, joined at the middles of the sides. */
export const NINE = {
  men: 9,
  next: Array.from({ length: 24 }, (_, i) => {
    const ring = i >> 3, p = i % 8, out = [ring * 8 + (p + 1) % 8, ring * 8 + (p + 7) % 8]
    if (p % 2) {
      if (ring > 0) out.push(i - 8)
      if (ring < 2) out.push(i + 8)
    }
    return out
  }),
  mills: [
    ...[0, 1, 2].flatMap(r => [0, 2, 4, 6].map(p => [r * 8 + p, r * 8 + p + 1, r * 8 + (p + 2) % 8])),
    ...[1, 3, 5, 7].map(p => [p, 8 + p, 16 + p]),
  ],
}

/** The rules for a board of `men` each, `next` neighbours and `mills` lines. */
export function make({ men: MEN, next: NEXT, mills: MILLS }) {
  const initial = () => ({ board: Array(24).fill(-1), hand: [MEN, MEN], turn: 0, taking: false, quiet: 0 })

  const inMill = (board, i) => MILLS.some(m => m.includes(i) && m.every(k => board[k] === board[i]))
  const men = (s, pl) => s.board.filter(v => v === pl).length
  const flying = s => s.hand[s.turn] === 0 && men(s, s.turn) === 3

  /** Enemy men that may be taken now. */
  function takeable(s) {
    const foe = [...s.board.keys()].filter(i => s.board[i] === 1 - s.turn)
    const loose = foe.filter(i => !inMill(s.board, i))
    return loose.length ? loose : foe
  }

  /** Where the man on `from` may go. */
  function targets(s, from) {
    if (s.board[from] !== s.turn) return []
    const all = flying(s) ? [...s.board.keys()] : NEXT[from]
    return all.filter(i => s.board[i] === -1)
  }

  /** Every legal action: { to } places, { from, to } moves, { take } removes. */
  function actions(s) {
    if (s.taking) return takeable(s).map(take => ({ take }))
    if (s.hand[s.turn] > 0) return [...s.board.keys()].filter(i => s.board[i] === -1).map(to => ({ to }))
    return [...s.board.keys()].filter(i => s.board[i] === s.turn).flatMap(from => targets(s, from).map(to => ({ from, to })))
  }

  /** The state after a legal action; closing a mill keeps the turn until a man is taken. */
  function play(s, a) {
    const n = { board: s.board.slice(), hand: s.hand.slice(), turn: s.turn, taking: false, quiet: s.quiet + 1 }
    if (a.take !== undefined) {
      n.board[a.take] = -1
      n.quiet = 0
    } else {
      if (a.from === undefined) {
        n.hand[s.turn]--
        n.quiet = 0
      } else n.board[a.from] = -1
      n.board[a.to] = s.turn
      if (inMill(n.board, a.to) && men(n, 1 - s.turn) > 0) return { ...n, taking: true }
    }
    n.turn = 1 - s.turn
    return n
  }

  /** { winner } or { draw } when the game is over, otherwise null. */
  function outcome(s) {
    if (s.taking) return null
    if (s.hand[s.turn] === 0 && men(s, s.turn) < 3) return { winner: 1 - s.turn }
    if (!actions(s).length) return { winner: 1 - s.turn }
    return s.quiet >= QUIET_LIMIT ? { draw: true } : null
  }
  return { MEN, NEXT, MILLS, initial, inMill, men, flying, takeable, targets, actions, play, outcome }
}

export const { MEN, NEXT, MILLS, initial, inMill, men, flying, takeable, targets, actions, play, outcome } = make(NINE)
