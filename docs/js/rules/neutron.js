// Neutron (Robert Kraus Schmidt's game) on a 5 by 5 board: five pieces each and one shared neutron in the middle.
// A turn is two slides, each as far as the piece can go in any of eight directions: first the neutron, then one of
// your own pieces (the very first turn skips the neutron). Get the neutron onto your own home row to win; push it
// onto theirs and they win. A player who cannot move the neutron loses. 200 moves is a draw.

export const N = 5, NEUTRON = 2, QUIET = 200
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]]

export function initial(turn = 0) {
  const board = Array(N * N).fill(-1)
  for (let c = 0; c < N; c++) {
    board[c] = 0
    board[(N - 1) * N + c] = 1
  }
  board[12] = NEUTRON
  return { board, turn, phase: 'piece', plies: 0 }
}

/** Where a piece on `from` stops sliding in each direction. */
function slides(board, from) {
  const r0 = Math.floor(from / N), c0 = from % N
  return DIRS.flatMap(([dr, dc]) => {
    let r = r0, c = c0
    while (r + dr >= 0 && r + dr < N && c + dc >= 0 && c + dc < N && board[(r + dr) * N + c + dc] < 0) (r += dr), (c += dc)
    return r === r0 && c === c0 ? [] : [{ from, to: r * N + c }]
  })
}

export function moves(s) {
  if (s.phase === 'neutron') return slides(s.board, s.board.indexOf(NEUTRON))
  return s.board.flatMap((v, i) => (v === s.turn ? slides(s.board, i) : []))
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = board[m.from]
  board[m.from] = -1
  if (s.phase === 'neutron') return { board, turn: s.turn, phase: 'piece', plies: s.plies + 1 }
  return { board, turn: 1 - s.turn, phase: 'neutron', plies: s.plies + 1 }
}

export function winner(s) {
  const row = Math.floor(s.board.indexOf(NEUTRON) / N)
  if (row === 0) return 0
  if (row === N - 1) return 1
  if (!moves(s).length) return 1 - s.turn
  return s.plies >= QUIET ? -1 : null
}
