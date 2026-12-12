// Euclid, an old number game: two numbers are on the table. In turn, take the smaller one, or two, three or more times
// the smaller one, away from the bigger one, never below zero. Whoever gets a number down to zero wins.

/** Most times the smaller number ever fits, so the choices always fit on the buttons. */
export const MOST = 6

/** How many times the smaller number may be taken: 1 up to this. */
export const times = ({ nums }) => Math.floor(Math.max(...nums) / Math.min(...nums))

export function play(s, k) {
  const big = s.nums[0] >= s.nums[1] ? 0 : 1, nums = [...s.nums]
  nums[big] -= k * nums[1 - big]
  return { nums, turn: 1 - s.turn }
}

/** The one who just made a zero wins. */
export const winner = s => (s.nums.includes(0) ? 1 - s.turn : null)

/** The steps of the game if everyone takes as much as they can: the size of each choice, down to zero. */
export function steps(a, b) {
  const list = []
  while (b) { list.push(Math.floor(a / b)); [a, b] = [b, a % b] }
  return list
}

/** Two numbers under a hundred for a game of at least four steps, never with more than MOST choices. */
export function deal(turn, random = Math.random) {
  for (;;) {
    const a = 20 + Math.floor(random() * 80), b = 10 + Math.floor(random() * (a - 10)), s = steps(a, b)
    if (s.length >= 4 && Math.max(...s) <= MOST && s.filter(q => q > 1).length >= 2) return { nums: random() < 0.5 ? [a, b] : [b, a], turn }
  }
}
