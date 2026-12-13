// Lau Kata Kati, the Indian bow-tie game: two triangles of nine points meet at one middle point. Nine men each fill
// a triangle; the middle starts empty. Step along a line to the next empty point, or jump a neighbour along a line
// to the empty point behind it to take it. Taking is compulsory and a man that took goes on while it can. Take
// them all, or leave them without a move, to win. 40 moves without a take: more men wins.

export const SIZE = 19, MID = 9, QUIET = 40

/** Point index: Blue's triangle 0..8 and Red's 10..18, by ring k (1 nearest the middle) and ray j (-1, 0, 1). */
export const point = (pl, k, j) => pl * 10 + (k - 1) * 3 + (j + 1)

/** Every straight line of the board, in order along it. */
export const LINES = [
  ...[-1, 0, 1].map(j => [point(0, 3, j), point(0, 2, j), point(0, 1, j), MID, point(1, 1, -j), point(1, 2, -j), point(1, 3, -j)]),
  ...[0, 1].flatMap(pl => [1, 2, 3].map(k => [-1, 0, 1].map(j => point(pl, k, j)))),
]

/** The rules for a board with these lines, its size and its empty middle; Pretwa (rules/pretwa.js) has another one. */
export function jumpGame(lines, size = SIZE, mid = MID) {
  /** Steps and jumps from each point: [to] and [over, to]. */
  const STEPS = Array.from({ length: size }, () => [])
  const JUMPS = Array.from({ length: size }, () => [])
  for (const l of lines) for (let k = 0; k < l.length; k++) for (const d of [1, -1]) {
    const a = l[k + d], b = l[k + 2 * d]
    if (a !== undefined && !STEPS[l[k]].includes(a)) STEPS[l[k]].push(a)
    if (b !== undefined && !JUMPS[l[k]].some(([o, t]) => o === a && t === b)) JUMPS[l[k]].push([a, b])
  }

  function initial(turn = 0) {
    return { board: Array.from({ length: size }, (_, i) => (i === mid ? -1 : i < mid ? 0 : 1)), turn, chain: null, quiet: 0 }
  }

  const jumps = (s, from) => JUMPS[from].filter(([o, t]) => s.board[o] === 1 - s.turn && s.board[t] === -1).map(([over, to]) => ({ from, to, over }))

  function moves(s) {
    if (s.chain !== null) return jumps(s, s.chain)
    const mine = s.board.flatMap((p, i) => (p === s.turn ? [i] : []))
    const takes = mine.flatMap(i => jumps(s, i))
    if (takes.length) return takes
    return mine.flatMap(from => STEPS[from].filter(to => s.board[to] === -1).map(to => ({ from, to, over: null })))
  }

  function play(s, m) {
    const board = [...s.board]
    board[m.to] = board[m.from]
    board[m.from] = -1
    if (m.over !== null) board[m.over] = -1
    const next = { board, turn: s.turn, chain: null, quiet: m.over === null ? s.quiet + 1 : 0 }
    if (m.over !== null && jumps(next, m.to).length) next.chain = m.to
    else next.turn = 1 - s.turn
    return next
  }

  const count = (s, pl) => s.board.filter(p => p === pl).length

  function winner(s) {
    if (!count(s, s.turn) || !moves(s).length) return 1 - s.turn
    if (s.quiet < QUIET) return null
    const a = count(s, 0), b = count(s, 1)
    return a === b ? -1 : a > b ? 0 : 1
  }

  return { initial, moves, play, count, winner }
}

export const { initial, moves, play, count, winner } = jumpGame(LINES)
