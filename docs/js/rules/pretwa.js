// Pretwa, played in Bihar: the rules of Lau Kata Kati (rules/laukatakati.js) on a round board. Three rings and three lines
// across make nineteen points; men also step and jump along the rings, all the way round.

import { LINES as BOWTIE, SIZE, MID, point, jumpGame } from './laukatakati.js'

/** The three rings, each in order round the board. */
export const RINGS = [1, 2, 3].map(k => [point(0, k, -1), point(0, k, 0), point(0, k, 1), point(1, k, 1), point(1, k, 0), point(1, k, -1)])
export { SIZE, MID }

// A ring goes on at its beginning, so two points of it come twice.
export const { initial, moves, play, count, winner } = jumpGame([...BOWTIE.slice(0, 3), ...RINGS.map(r => [...r, r[0], r[1]])])
