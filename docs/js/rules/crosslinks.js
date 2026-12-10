// Crosslinks, after David Gale's connection game: blue posts and red posts sit in a staggered grid. Take turns
// laying a plank between two of your posts next to each other; a plank blocks the one that would cross it.
// Blue joins its own edge to Red's; Red joins the left side to the right. Someone always wins.

export const N = 5, SIZE = 2 * N + 1

/** Every place a plank can go, as lattice [row, col]: blue posts sit on even rows, red posts on odd rows. */
export const CELLS = (() => {
  const out = []
  for (let r = 1; r < SIZE - 1; r++) for (let c = 1; c < SIZE - 1; c++) if ((r % 2 && c % 2) || (!(r % 2) && !(c % 2))) out.push([r, c])
  return out
})()

/** The two posts a player's plank on cell [r, c] joins. On odd cells Blue runs up and down; on even cells across. */
export function ends([r, c], pl) {
  const upright = (r % 2 === 1) === (pl === 0)
  return upright ? [[r - 1, c], [r + 1, c]] : [[r, c - 1], [r, c + 1]]
}

export const initial = (turn = 0) => ({ board: Array(CELLS.length).fill(-1), turn })
export const moves = s => s.board.flatMap((v, to) => (v < 0 ? [{ to }] : []))

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn }
}

/** True when `pl`'s planks join its two edges: Blue rows 0 to SIZE - 1, Red columns 0 to SIZE - 1. */
export function joined(s, pl) {
  const key = ([r, c]) => r * SIZE + c, links = new Map()
  CELLS.forEach((cell, i) => {
    if (s.board[i] !== pl) return
    const [a, b] = ends(cell, pl)
    for (const [p, q] of [[a, b], [b, a]]) links.set(key(p), [...(links.get(key(p)) ?? []), q])
  })
  const start = [], seen = new Set()
  for (let k = 0; k < SIZE; k++) {
    const post = pl ? [2 * k + 1, 0] : [0, 2 * k + 1]
    if (k < N) start.push(post)
  }
  const queue = [...start]
  start.forEach(p => seen.add(key(p)))
  while (queue.length) {
    const p = queue.shift()
    if (pl ? p[1] === SIZE - 1 : p[0] === SIZE - 1) return true
    for (const q of links.get(key(p)) ?? []) if (!seen.has(key(q))) seen.add(key(q)), queue.push(q)
  }
  return false
}

export const winner = s => (joined(s, 0) ? 0 : joined(s, 1) ? 1 : null)
