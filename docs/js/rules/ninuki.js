// Ninuki: an old Japanese form of five in a row. Take turns placing stones. Trap exactly two of the other player's
// stones between two of yours along a line and they are taken. Five in a row, or five pairs taken, wins.

export const N = 11, ROW = 5, PAIRS = 5

export const initial = (turn = 0) => ({ board: Array(N * N).fill(-1), turn, taken: [0, 0] })
export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

const DIRS = [[0, 1], [1, 0], [1, 1], [1, -1]]
const at = (r, c) => (r >= 0 && r < N && c >= 0 && c < N ? r * N + c : -1)

export function play(s, m) {
  const board = [...s.board], taken = [...s.taken], me = s.turn, r = Math.floor(m.to / N), c = m.to % N
  board[m.to] = me
  let caught = []
  for (const [dr, dc] of DIRS) for (const k of [1, -1]) {
    const a = at(r + dr * k, c + dc * k), b = at(r + 2 * dr * k, c + 2 * dc * k), e = at(r + 3 * dr * k, c + 3 * dc * k)
    if (e >= 0 && board[a] === 1 - me && board[b] === 1 - me && board[e] === me) caught.push(a, b)
  }
  for (const i of caught) board[i] = -1
  taken[me] += caught.length / 2
  let five = false
  for (const [dr, dc] of DIRS) {
    let n = 1
    for (const k of [1, -1]) for (let d = 1; board[at(r + dr * d * k, c + dc * d * k)] === me; d++) n++
    if (n >= ROW) five = true
  }
  return { board, turn: 1 - me, taken, five: five ? me : null, caught }
}

export const winner = s => (s.five != null ? s.five : s.taken[0] >= PAIRS ? 0 : s.taken[1] >= PAIRS ? 1 : s.board.includes(-1) ? null : -1)
