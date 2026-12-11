// Togyz Kumalak, the Kazakh nine-pit sowing game: nine pits of nine stones each; pits 0..8 are Blue's, 9..17 Red's.
// Pick up a pit and sow from that same pit onward (a single stone just moves on one). If the last stone makes an
// even number in an enemy pit, take them all. If it makes exactly three there, that pit becomes your tuzdyk for the
// rest of the game (one each, never the enemy's last pit, never the twin of theirs): every stone sown into it is
// yours. 82 stones wins. A player left with nothing to sow ends the game; the other keeps what is on their side.

export const PITS = 18, WIN = 82, LIMIT = 400

export const initial = (turn = 0) => ({ board: Array(PITS).fill(9), turn, store: [0, 0], tuz: [-1, -1], plies: 0 })

const side = pl => [...Array(9).keys()].map(k => k + pl * 9)
const mine = (i, pl) => Math.floor(i / 9) === pl

export const moves = s => side(s.turn).filter(i => s.board[i] > 0 && !s.tuz.includes(i)).map(to => ({ to }))

export function play(s, m) {
  const board = [...s.board], store = [...s.store], tuz = [...s.tuz], me = s.turn
  let n = board[m.to], i = m.to
  board[m.to] = 0
  // The first stone goes back into the emptied pit, unless it was the only one.
  if (n === 1) i = (i + 1) % PITS
  for (; n > 0; n--) {
    const owner = tuz.indexOf(i)
    if (owner >= 0) store[owner]++
    else board[i]++
    if (n > 1) i = (i + 1) % PITS
  }
  if (!mine(i, me) && tuz.indexOf(i) < 0) {
    if (board[i] % 2 === 0) {
      store[me] += board[i]
      board[i] = 0
    } else if (board[i] === 3 && tuz[me] < 0 && i % 9 !== 8 && tuz[1 - me] % 9 !== i % 9) {
      tuz[me] = i
      store[me] += 3
      board[i] = 0
    }
  }
  return { board, store, tuz, turn: 1 - me, plies: s.plies + 1, last: i }
}

/** Stones each player ends with if play stopped now. */
export const final = s => [0, 1].map(pl => s.store[pl] + side(pl).reduce((a, k) => a + (s.tuz.includes(k) ? 0 : s.board[k]), 0))

export function winner(s) {
  if (s.store[0] >= WIN) return 0
  if (s.store[1] >= WIN) return 1
  if (moves(s).length && s.plies < LIMIT) return null
  const [a, b] = final(s)
  return a === b ? -1 : a > b ? 0 : 1
}
