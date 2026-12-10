// Snakes & Ladders: roll and move along squares 1 to 100. A ladder's foot sends you up, a snake's head down.
// Land exactly on 100 to win; a roll past it bounces back.

export const LADDERS = { 4: 25, 13: 46, 33: 49, 42: 63, 50: 69, 62: 81, 74: 92 }
export const SNAKES = { 27: 5, 40: 3, 43: 18, 54: 31, 66: 45, 76: 58, 89: 53, 99: 41 }

/** The squares walked for a roll (turning back at 100), and where a snake or ladder at the end takes you, or null. */
export function walk(pos, roll) {
  const path = []
  for (let k = 0, p = pos, d = 1; k < roll; k++) {
    if (p + d > 100) d = -1
    path.push((p += d))
  }
  const at = path[roll - 1]
  return { path, jump: LADDERS[at] ?? SNAKES[at] ?? null }
}
