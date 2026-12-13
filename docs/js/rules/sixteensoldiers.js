// Sixteen Soldiers, from Bengal and Sri Lanka: the rules of Lau Kata Kati (rules/laukatakati.js) on the lines of alquerque with a hill at
// both ends. Sixteen men each; the middle row starts empty.

import { jumpGame } from './laukatakati.js'

/** Where the points lie, row by row: x 0..4, y -4..4. The last ones are the first ones turned round. */
export const SPOTS = [[-4, [0, 2, 4]], [-3, [1, 2, 3]], ...[-2, -1, 0, 1, 2].map(y => [y, [0, 1, 2, 3, 4]]), [3, [1, 2, 3]], [4, [0, 2, 4]]].flatMap(([y, xs]) => xs.map(x => ({ x, y })))
export const SIZE = SPOTS.length

const at = (x, y) => SPOTS.findIndex(p => p.x === x && p.y === y), five = [0, 1, 2, 3, 4]

export const LINES = [
  ...[-4, -3, -2, -1, 0, 1, 2, 3, 4].map(y => five.map(x => at(x, y)).filter(i => i >= 0)),
  ...five.map(x => (x === 2 ? [-4, -3, -2, -1, 0, 1, 2, 3, 4] : [-2, -1, 0, 1, 2]).map(y => at(x, y))),
  // The slopes of the hills run on into the diagonals of the square.
  ...[1, -1].flatMap(s => [five.map(k => at(k, s * (k - 4))), five.map(k => at(4 - k, s * (k - 4))), five.map(k => at(k, s * (k - 2)))]),
]

const game = jumpGame(LINES, SIZE)
export const { moves, play, count, winner } = game
export const initial = turn => ({ ...game.initial(turn), board: SPOTS.map((_, i) => (i < 16 ? 0 : i > 20 ? 1 : -1)) })
