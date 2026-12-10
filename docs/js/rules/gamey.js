// The Game of Y (Schensted and Titus, 1953): take turns placing a stone on a triangle of hexagons. The first to join
// all three sides with one group wins; corners count for both sides they touch. Someone always wins.

export const N = 9

/** Cells row by row: row r holds r + 1 cells. */
export const CELLS = Array.from({ length: N }, (_, r) => Array.from({ length: r + 1 }, (_, c) => [r, c])).flat()
const index = new Map(CELLS.map(([r, c], i) => [r * N + c, i]))
const id = (r, c) => (r >= 0 && r < N && c >= 0 && c <= r ? index.get(r * N + c) : -1)

export const NEAR = CELLS.map(([r, c]) => [[r - 1, c - 1], [r - 1, c], [r, c - 1], [r, c + 1], [r + 1, c], [r + 1, c + 1]].map(([y, x]) => id(y, x)).filter(i => i >= 0))

export const initial = (turn = 0) => ({ board: Array(CELLS.length).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn }
}

/** The group of `pl` touching all three sides, if any. */
export function chain(s, pl) {
  const seen = new Set()
  for (let i = 0; i < CELLS.length; i++) {
    if (s.board[i] !== pl || seen.has(i)) continue
    const group = [i], sides = new Set()
    seen.add(i)
    for (let k = 0; k < group.length; k++) {
      const [r, c] = CELLS[group[k]]
      if (c === 0) sides.add('left')
      if (c === r) sides.add('right')
      if (r === N - 1) sides.add('base')
      for (const j of NEAR[group[k]]) if (s.board[j] === pl && !seen.has(j)) seen.add(j), group.push(j)
    }
    if (sides.size === 3) return group
  }
  return null
}

export const winner = s => (chain(s, 0) ? 0 : chain(s, 1) ? 1 : null)
