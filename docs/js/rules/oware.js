// Oware (Abapa), the West African sowing game. Twelve pits, four seeds in each; pits 0..5 are Blue's, 6..11 Red's.
// Pick up all the seeds in one of your pits and sow them one by one into the following pits, skipping the pit you
// emptied. If the last seed makes 2 or 3 in an enemy pit, take those, and the run of 2s and 3s behind it on their
// side, unless that would take every seed they have. You must leave the other player something to play if you can.
// 25 seeds wins; with no move left each side keeps what is on it. 300 moves ends the game the same way.

export const PITS = 12, WIN = 25, LIMIT = 300

export const initial = (turn = 0) => ({ board: Array(PITS).fill(4), turn, store: [0, 0], plies: 0 })

const side = pl => [...Array(6).keys()].map(k => k + pl * 6)
const mine = (i, pl) => Math.floor(i / 6) === pl

function sow(s, from) {
  const board = [...s.board], store = [...s.store], me = s.turn
  let seeds = board[from], i = from
  board[from] = 0
  while (seeds) {
    i = (i + 1) % PITS
    if (i === from) continue
    board[i]++
    seeds--
  }
  if (!mine(i, me) && (board[i] === 2 || board[i] === 3)) {
    const taken = [...board]
    let j = i, got = 0
    while (!mine(j, me) && (taken[j] === 2 || taken[j] === 3)) {
      got += taken[j]
      taken[j] = 0
      j = (j + PITS - 1) % PITS
    }
    // A grand slam (taking all they have) takes nothing.
    if (side(1 - me).some(k => taken[k])) {
      store[me] += got
      return { board: taken, store, last: i }
    }
  }
  return { board, store, last: i }
}

export function moves(s) {
  const all = side(s.turn).filter(i => s.board[i]).map(to => ({ to }))
  const feed = all.filter(m => side(1 - s.turn).some(k => sow(s, m.to).board[k]))
  return feed.length ? feed : side(1 - s.turn).some(k => s.board[k]) ? all : []
}

export function play(s, m) {
  const { board, store, last } = sow(s, m.to)
  return { board, store, last, turn: 1 - s.turn, plies: s.plies + 1 }
}

/** Seeds each player ends with when play stops: their store plus what is still on their side. */
export const final = s => [0, 1].map(pl => s.store[pl] + side(pl).reduce((a, k) => a + s.board[k], 0))

export function winner(s) {
  if (s.store[0] >= WIN) return 0
  if (s.store[1] >= WIN) return 1
  if (moves(s).length && s.plies < LIMIT) return null
  const [a, b] = final(s)
  return a === b ? -1 : a > b ? 0 : 1
}
