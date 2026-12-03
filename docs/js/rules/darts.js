// Darts: a standard board, played from 201 down to exactly zero.

export const SECTORS = [20, 1, 18, 4, 13, 6, 10, 15, 2, 17, 3, 19, 7, 16, 8, 11, 14, 9, 12, 5]
/** Ring edges as parts of the board's scoring radius. Wider than the real ones: fingers are not darts. */
export const RINGS = { bull: 0.09, outer: 0.2, tripleIn: 0.54, tripleOut: 0.66, doubleIn: 0.87, doubleOut: 1 }
export const START = 201

/** What a dart `dx` to the right of and `dy` above the center scores, on a board of radius 1. */
export function hit(dx, dy) {
  const d = Math.hypot(dx, dy)
  if (d <= RINGS.bull) return { points: 50, name: 'Bull!' }
  if (d <= RINGS.outer) return { points: 25, name: '25' }
  if (d > RINGS.doubleOut) return { points: 0, name: 'Off' }
  const n = SECTORS[Math.round((Math.atan2(dx, dy) / (Math.PI * 2)) * 20 + 20) % 20]
  if (d >= RINGS.doubleIn) return { points: n * 2, name: `Double ${n}` }
  if (d >= RINGS.tripleIn && d <= RINGS.tripleOut) return { points: n * 3, name: `Triple ${n}` }
  return { points: n, name: String(n) }
}

/** The score left after `points`; going past zero does not count. */
export const after = (left, points) => (points > left ? { left, bust: true } : { left: left - points, bust: false })
