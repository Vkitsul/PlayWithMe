// Bocce: the side that is not closest to the jack throws next, until both are out of balls. Then the closest side
// scores one point for each of its balls closer than the other side's best one.

import { scoreEnd } from './curling.js'

export const BALLS = 3, WIN = 4

/** `balls`: [{ pl, d }] with the distance from the jack. */
export const closest = balls => (balls.length ? balls.reduce((a, b) => (b.d < a.d ? b : a)).pl : null)

/** Who throws next, or null when the round is over. `last` breaks the tie before both have thrown. */
export function next(balls, last) {
  const left = [0, 1].map(pl => BALLS - balls.filter(b => b.pl === pl).length)
  if (!left[0] && !left[1]) return null
  const both = balls.some(b => b.pl === 0) && balls.some(b => b.pl === 1)
  const want = both ? 1 - closest(balls) : 1 - last
  return left[want] ? want : 1 - want
}

export const score = balls => scoreEnd(balls, Infinity, 0)
