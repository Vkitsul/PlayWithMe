// The Bear Game, scratched on stones in northern Italy since Roman days. Three hunters and a bear on a ring with two lines across and
// four little arches: twenty-one points. Everybody goes one step along a line, the hunters and the bear in turn. Nobody is ever
// taken: the hunt is over when the bear cannot move. Good hunters always manage it (14 moves with the best play on both sides), so
// both players hunt once, and whoever needs fewer moves wins. After LIMIT moves the bear gets away.

export const POINTS = 21, LIMIT = 30, MID = 0

// Round each of the four ends: 1 the arch on the line, 2 the line on the ring, 3 and 4 the feet of the arch, 5 half way to the next end.
const id = (k, j) => ((k + 4) % 4) * 5 + j
export const EDGES = [0, 1, 2, 3].flatMap(k => [[MID, id(k, 1)], [id(k, 1), id(k, 2)], [id(k, 1), id(k, 3)], [id(k, 1), id(k, 4)], [id(k, 2), id(k, 3)], [id(k, 2), id(k, 4)], [id(k, 4), id(k, 5)], [id(k, 5), id(k + 1, 3)]])
export const NEAR = Array.from({ length: POINTS }, (_, i) => EDGES.flatMap(([a, b]) => (a === i ? [b] : b === i ? [a] : [])))

/** The hunters begin, on their own end of the board; the bear waits in the middle. `best`: the moves the first hunt took. */
export function initial(turn = 0, best = null) {
  const board = Array(POINTS).fill(-1), end = turn ? 0 : 2
  for (const j of [2, 3, 4]) board[id(end, j)] = turn
  board[MID] = 1 - turn
  return { board, turn, hunters: turn, used: 0, best }
}

export const moves = s => s.board.flatMap((v, from) => (v === s.turn ? NEAR[from].filter(to => s.board[to] < 0).map(to => ({ from, to })) : []))

const caught = s => s.turn !== s.hunters && !moves(s).length

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  const n = { ...s, board, turn: 1 - s.turn, used: s.used + (s.turn === s.hunters ? 1 : 0) }
  // The first hunt is over: now the bear's player hunts.
  return n.best === null && (caught(n) || (n.turn === n.hunters && n.used >= LIMIT)) ? initial(1 - s.hunters, n.used) : n
}

export function winner(s) {
  if (s.best === null) return null
  if (caught(s)) return s.used < s.best ? s.hunters : s.used > s.best ? 1 - s.hunters : -1
  return s.used < s.best ? null : s.best === LIMIT ? (s.turn === s.hunters ? -1 : null) : s.turn === s.hunters ? 1 - s.hunters : null
}
