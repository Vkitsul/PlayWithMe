// Gem Duel: one board of gems for both. On your turn swap two gems next to each other to line up three or more of a
// colour; they vanish, gems fall and new ones drop in, and every gem cleared (chains too) is a point for you. Eight
// turns each; most points wins.

export const COLS = 6, ROWS = 7, COLORS = 5, TURNS = 8

const at = (r, c) => r * COLS + c

/** Indices of every gem in a run of three or more. */
export function matches(board) {
  const hit = new Set()
  for (let r = 0; r < ROWS; r++) for (let c = 0; c < COLS; c++) {
    const v = board[at(r, c)]
    if (v < 0) continue
    if (c + 2 < COLS && board[at(r, c + 1)] === v && board[at(r, c + 2)] === v) for (let k = c; k < COLS && board[at(r, k)] === v; k++) hit.add(at(r, k))
    if (r + 2 < ROWS && board[at(r + 1, c)] === v && board[at(r + 2, c)] === v) for (let k = r; k < ROWS && board[at(k, c)] === v; k++) hit.add(at(k, c))
  }
  return hit
}

function fresh(random) {
  for (;;) {
    const board = []
    for (let i = 0; i < COLS * ROWS; i++) {
      let v
      do v = Math.floor(random() * COLORS)
      while ((i % COLS >= 2 && board[i - 1] === v && board[i - 2] === v) || (i >= 2 * COLS && board[i - COLS] === v && board[i - 2 * COLS] === v))
      board.push(v)
    }
    if (swaps(board).length) return board
  }
}

function swaps(board) {
  const out = []
  for (let i = 0; i < board.length; i++) for (const j of [i % COLS < COLS - 1 ? i + 1 : -1, i + COLS < board.length ? i + COLS : -1]) {
    if (j < 0) continue
    const b = [...board];
    [b[i], b[j]] = [b[j], b[i]]
    if (matches(b).size) out.push({ from: i, to: j }, { from: j, to: i })
  }
  return out
}

export function initial(turn = 0, random = Math.random) {
  return { board: fresh(random), turn, score: [0, 0], left: [TURNS, TURNS] }
}

export const moves = s => (winner(s) === null ? swaps(s.board) : [])

export function play(s, m, random = Math.random) {
  let board = [...s.board], got = 0
  ;[board[m.from], board[m.to]] = [board[m.to], board[m.from]]
  for (let hit = matches(board); hit.size; hit = matches(board)) {
    got += hit.size
    for (const i of hit) board[i] = -1
    // Gems fall down each column (row 0 is the bottom) and new ones drop in on top.
    for (let c = 0; c < COLS; c++) {
      const col = [...Array(ROWS).keys()].map(r => board[at(r, c)]).filter(v => v >= 0)
      while (col.length < ROWS) col.push(Math.floor(random() * COLORS))
      col.forEach((v, r) => (board[at(r, c)] = v))
    }
  }
  if (!swaps(board).length) board = fresh(random)
  const score = [...s.score], left = [...s.left]
  score[s.turn] += got
  left[s.turn]--
  return { board, turn: 1 - s.turn, score, left, last: got }
}

export function winner(s) {
  if (s.left[0] > 0 || s.left[1] > 0) return null
  return s.score[0] === s.score[1] ? -1 : s.score[0] > s.score[1] ? 0 : 1
}
