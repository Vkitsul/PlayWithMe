// Fighting Serpents, after a board game of the Zuni in New Mexico: the rules of Lau Kata Kati (rules/laukatakati.js) on three long rows of
// points, joined by a zigzag. Each side fills its own row of eight and four points of the middle row.

import { jumpGame } from './laukatakati.js'

export const SIZE = 25, MID = 12

/** Where point i lies: steps along the board and rows, from the middle. Red's side is Blue's turned round. */
export const place = i => (i === MID ? [0, 0] : i > MID ? place(i - 13).map(v => -v || 0) : i < 8 ? [i - 3.5, 1] : [i - 12, 0])

const at = (x, y) => [...Array(SIZE).keys()].find(i => place(i)[0] === x && place(i)[1] === y)
const along = (n, f) => [...Array(n).keys()].map(f)

export const LINES = [
  along(9, k => at(k - 4, 0)), ...[1, -1].map(y => along(8, k => at(k - 3.5, y))),
  // Slanting through the middle row, from one outer row to the other; at the ends they are short.
  ...along(9, k => k - 4).flatMap(x => [0.5, -0.5].map(d => [at(x - d, 1), at(x, 0), at(x + d, -1)].filter(i => i !== undefined))),
]

export const { initial, moves, play, count, winner } = jumpGame(LINES, SIZE, MID)
