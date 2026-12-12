// Double Take (a short kind of "Fibonacci nim"): one pile. Start by taking one to three; after that take at most twice what
// the other one just took, and never more than six. Whoever takes the last one wins.

export const MOST = 6, START = 3

/** The most that may be taken now. */
export const times = ({ nums, most }) => Math.min(MOST, most, nums[0])

export const play = (s, k) => ({ nums: [s.nums[0] - k], most: 2 * k, turn: 1 - s.turn })

export const winner = s => (s.nums[0] === 0 ? 1 - s.turn : null)

/** Whether the player to move can force a win. */
export const wins = s => Array.from({ length: times(s) }, (_, i) => play(s, i + 1)).some(n => n.nums[0] === 0 || !wins(n))

export const deal = (turn, random = Math.random) => ({ nums: [14 + Math.floor(random() * 15)], most: START, turn })
