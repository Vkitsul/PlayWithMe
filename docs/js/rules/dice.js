// Five Dice: the classic 13-box dice game. Three rolls per turn; 35 bonus for 63+ in the upper
// section; 100 bonus for every extra five-of-a-kind once that box holds 50, with the official
// forced joker rule for where it may be scored.

export const CATS = ['ones', 'twos', 'threes', 'fours', 'fives', 'sixes', 'three', 'four', 'full', 'small', 'large', 'five', 'chance']
export const UPPER = CATS.slice(0, 6)
export const LABELS = {
  ones: '1s', twos: '2s', threes: '3s', fours: '4s', fives: '5s', sixes: '6s',
  three: '3 of a kind', four: '4 of a kind', full: 'Full house', small: 'Sm straight', large: 'Lg straight', five: 'Five!', chance: 'Chance',
}
const FIXED = { full: 25, small: 30, large: 40 }

const counts = d => {
  const c = [0, 0, 0, 0, 0, 0, 0]
  for (const v of d) c[v]++
  return c
}
const sum = d => d.reduce((a, b) => a + b, 0)
const run = (c, len) => {
  let best = 0, cur = 0
  for (let v = 1; v <= 6; v++) {
    cur = c[v] ? cur + 1 : 0
    best = Math.max(best, cur)
  }
  return best >= len
}
const isFive = d => Math.max(...counts(d)) === 5

export function raw(cat, d) {
  const c = counts(d), max = Math.max(...c)
  const u = UPPER.indexOf(cat)
  if (u >= 0) return c[u + 1] * (u + 1)
  switch (cat) {
    case 'three': return max >= 3 ? sum(d) : 0
    case 'four': return max >= 4 ? sum(d) : 0
    case 'full': return c.includes(3) && c.includes(2) ? 25 : 0
    case 'small': return run(c, 4) ? 30 : 0
    case 'large': return run(c, 5) ? 40 : 0
    case 'five': return max === 5 ? 50 : 0
    default: return sum(d)
  }
}

/** Boxes the player may fill with these dice, and what each would score. */
export function options(card, d) {
  const open = CATS.filter(k => card[k] === undefined)
  if (!isFive(d) || card.five === undefined) return Object.fromEntries(open.map(k => [k, raw(k, d)]))
  // Joker: the five box is already used. Own upper box first, else any lower box at full value, else a zero.
  const up = UPPER[d[0] - 1]
  if (card[up] === undefined) return { [up]: raw(up, d) }
  const lower = open.filter(k => !UPPER.includes(k))
  if (lower.length) return Object.fromEntries(lower.map(k => [k, FIXED[k] ?? raw(k, d)]))
  return Object.fromEntries(open.map(k => [k, 0]))
}

/** Score `cat` on the card (mutates it), including the extra five-of-a-kind bonus. */
export function score(card, cat, d) {
  if (isFive(d) && card.five === 50) card.extra = (card.extra || 0) + 100
  card[cat] = options(card, d)[cat]
}

export const upperSum = card => UPPER.reduce((a, k) => a + (card[k] || 0), 0)
export const upperBonus = card => (upperSum(card) >= 63 ? 35 : 0)
export const total = card => CATS.reduce((a, k) => a + (card[k] || 0), 0) + upperBonus(card) + (card.extra || 0)
export const full = card => CATS.every(k => card[k] !== undefined)
