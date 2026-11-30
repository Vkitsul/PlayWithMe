// Mancala with Kalah rules: 6 pits a side, 4 seeds each. Pick up a pit of yours and sow one seed per
// pit counterclockwise, into your own store but never the opponent's. Ending in your store: go again.
// Ending in an empty pit of yours with seeds opposite: capture both into your store. When one side
// is empty the game ends and each player banks the seeds left on their side. Most seeds wins.
// board[14]: 0-5 Blue's pits, 6 Blue's store, 7-12 Red's pits, 13 Red's store. Pit i faces 12 - i.

export const store = pl => (pl === 0 ? 6 : 13)
export const pits = pl => (pl === 0 ? [0, 1, 2, 3, 4, 5] : [7, 8, 9, 10, 11, 12])

export function initial(seeds = 4) {
  const board = Array(14).fill(seeds)
  board[6] = 0
  board[13] = 0
  return { board, turn: 0 }
}

export const legal = (s, pit) => pits(s.turn).includes(pit) && s.board[pit] > 0

/** Plays `pit`. Returns the next state plus `path` (pits that got a seed, in order) and `capture`. */
export function sow(s, pit) {
  const b = s.board.slice(), pl = s.turn
  let n = b[pit], i = pit
  b[pit] = 0
  const path = []
  while (n > 0) {
    i = (i + 1) % 14
    if (i === store(1 - pl)) continue
    b[i]++
    n--
    path.push(i)
  }
  let turn = 1 - pl, capture = null
  if (i === store(pl)) turn = pl
  else if (pits(pl).includes(i) && b[i] === 1 && b[12 - i] > 0) {
    capture = { pit: i, opposite: 12 - i, count: b[12 - i] + 1 }
    b[store(pl)] += b[12 - i] + 1
    b[i] = 0
    b[12 - i] = 0
  }
  const over = pits(0).every(k => b[k] === 0) || pits(1).every(k => b[k] === 0)
  if (over) {
    for (const p of [0, 1]) for (const k of pits(p)) {
      b[store(p)] += b[k]
      b[k] = 0
    }
  }
  return { board: b, turn, path, capture, over }
}
