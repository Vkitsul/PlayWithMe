// Coin Slide, after the Silver Dollar Game: coins sit on a strip. On your turn slide one coin toward the purse,
// as far as you like but never over another coin. A coin on the first square may drop into the purse.
// Whoever drops in the gold coin wins.

export const SQUARES = 10, PURSE = SQUARES, SILVER = 2, GOLD = 3

export function initial(turn = 0, random = Math.random) {
  const board = Array(SQUARES).fill(-1)
  const spots = [...Array(SQUARES - 1).keys()].map(i => i + 1).sort(() => random() - 0.5).slice(0, 5).sort((a, b) => a - b)
  spots.forEach((i, k) => (board[i] = k === 2 ? GOLD : SILVER))
  return { board, turn, gold: false }
}

export function moves(s) {
  return s.board.flatMap((v, from) => {
    if (v < 0) return []
    if (from === 0) return [{ from, to: PURSE }]
    const out = []
    for (let to = from - 1; to >= 0 && s.board[to] < 0; to--) out.push({ from, to })
    return out
  })
}

export function play(s, m) {
  const board = [...s.board], coin = board[m.from]
  board[m.from] = -1
  if (m.to !== PURSE) board[m.to] = coin
  return { board, turn: 1 - s.turn, gold: s.gold || (m.to === PURSE && coin === GOLD) }
}

export const winner = s => (s.gold ? 1 - s.turn : null)
