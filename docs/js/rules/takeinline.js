// Take in Line, the game of Tac Tix by Piet Hein: sixteen acorns in a square. In turn take as many as you like from one row or column, as
// long as they lie side by side with no gap. Whoever takes the last one loses.

export const N = 4
export const initial = (turn = 0) => ({ left: Array(N * N).fill(true), turn })

/** The places from a to b in one row or column, or null if they are not in line. */
export function run(a, b) {
  const step = a % N === b % N ? N : Math.floor(a / N) === Math.floor(b / N) ? 1 : 0
  if (!step) return null
  const [lo, hi] = a < b ? [a, b] : [b, a], out = []
  for (let i = lo; i <= hi; i += step) out.push(i)
  return out
}

export const moves = s => s.left.flatMap((on, a) => s.left.map((_, b) => (b >= a ? run(a, b) : null)).filter(r => r?.every(i => s.left[i])))
export const play = (s, taken) => ({ left: s.left.map((on, i) => on && !taken.includes(i)), turn: 1 - s.turn })
export const winner = s => (s.left.includes(true) ? null : s.turn)
