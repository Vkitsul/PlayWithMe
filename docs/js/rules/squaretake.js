// Square Take (mathematicians call it "subtract a square"): a pile of counters. In turn, take a square number of them:
// 1, 4, 9, 16, 25 or 36. Whoever takes the last one wins.

export const MOST = 6

/** How many different squares may be taken: 1², 2² … up to this one. */
export const times = ({ nums }) => Math.floor(Math.sqrt(nums[0]))

export const play = (s, k) => ({ nums: [s.nums[0] - k * k], turn: 1 - s.turn })

export const winner = s => (s.nums[0] === 0 ? 1 - s.turn : null)

/** wins[n]: whether the player to move can force a win with n counters. */
export function wins(top) {
  const w = [false]
  for (let n = 1; n <= top; n++) w[n] = Array.from({ length: times({ nums: [n] }) }, (_, k) => w[n - (k + 1) ** 2]).includes(false)
  return w
}

export const deal = (turn, random = Math.random) => ({ nums: [18 + Math.floor(random() * 31)], turn })
