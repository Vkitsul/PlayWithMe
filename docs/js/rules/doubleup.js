// Double Up, known as Fibonacci Nim: one pile of pebbles. The first move takes one, two or three; after that you may take up
// to twice as many as were just taken, but never more than six. Whoever takes the last one wins.

export const MOST = 6

/** How many may be taken at most. */
export const times = ({ nums, cap }) => Math.min(nums[0], cap, MOST)

export const play = (s, k) => ({ nums: [s.nums[0] - k], cap: 2 * k, turn: 1 - s.turn })

export const winner = s => (s.nums[0] === 0 ? 1 - s.turn : null)

/** Whether the player to move can force a win with n pebbles and at most `cap` to take. */
export function wins(n, cap, memo = new Map()) {
  const key = `${n},${cap}`
  if (!memo.has(key)) memo.set(key, Array.from({ length: times({ nums: [n], cap }) }, (_, k) => k + 1).some(k => !wins(n - k, 2 * k, memo)))
  return memo.get(key)
}

export const deal = (turn, random = Math.random) => ({ nums: [18 + Math.floor(random() * 19)], cap: 3, turn })
