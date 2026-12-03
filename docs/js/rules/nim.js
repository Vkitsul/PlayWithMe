// Matchsticks (misère Nim): take as many sticks as you like from one row. Whoever takes the last stick loses.

export function create(rows = [1, 3, 5, 7]) {
  return { rows: rows.map(n => Array(n).fill(true)), turn: 0, over: false, won: null }
}

export const left = (s, r) => s.rows[r].filter(Boolean).length

/** Takes the given sticks of a row. */
export function take(s, r, picks) {
  if (s.over || !picks.length || picks.some(i => !s.rows[r][i]) || new Set(picks).size !== picks.length) return false
  for (const i of picks) s.rows[r][i] = false
  if (s.rows.every((_, r) => !left(s, r))) {
    s.over = true
    s.won = 1 - s.turn
  } else s.turn ^= 1
  return true
}

/** Whether the player to move can force a win. */
export function winning(counts) {
  const big = counts.filter(n => n > 1).length
  if (!big) return counts.filter(n => n === 1).length % 2 === 0
  return counts.reduce((a, b) => a ^ b, 0) !== 0
}

/** The best [row, how many], or the smallest move when every one loses. */
export function best(counts) {
  for (let r = 0; r < counts.length; r++) for (let n = 1; n <= counts[r]; n++) {
    const c = [...counts]
    c[r] -= n
    if (!winning(c)) return [r, n]
  }
  return [counts.findIndex(n => n > 0), 1]
}
