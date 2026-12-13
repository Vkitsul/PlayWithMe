// Call It, the bidding whist known as Oh Hell, for two. Hands of two cards, then three and so on up to seven. Each says how many tricks it will take,
// and the second may not name the number that would make both right. Exactly right is worth ten and one for every trick, anything else nothing.

import { suit } from './crazyeights.js'
import { beats, deal as cut, sum } from './knockoutwhist.js'

export { beats, sum }
export const FIRST = 2, LAST = 7

export const deal = (first, random = Math.random, size = FIRST, points = [0, 0]) => ({ ...cut(first, random, size, points), trump: Math.floor(random() * 4), bids: [null, null], first })

/** The numbers the player to move may name; none once both have. */
export function calls(s) {
  if (!s.bids.includes(null)) return []
  const said = s.bids[1 - s.turn]
  return [...Array(s.size + 1).keys()].filter(n => said === null || n + said !== s.size)
}

export const call = (s, n) => (calls(s).includes(n) ? { ...s, bids: s.bids.map((b, k) => (k === s.turn ? n : b)), turn: 1 - s.turn } : s)

export function legal(s) {
  const hand = s.hands[s.turn]
  if (s.bids.includes(null)) return []
  const same = s.trick.length ? hand.filter(c => suit(c) === suit(s.trick[0].c)) : []
  return same.length ? same : hand
}

export const score = s => s.points

export function play(s, c, random = Math.random) {
  const pl = s.turn, n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), trick: [...s.trick, { pl, c }], tricks: [...s.tricks] }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c, n.trump) ? b.pl : a.pl
  n.tricks[w]++
  n.last = { trick: n.trick, w }
  n.trick = []
  n.turn = n.lead = w
  if (n.hands[0].length) return n
  const got = s.bids.map((b, k) => (b === n.tricks[k] ? 10 + b : 0)), points = s.points.map((p, k) => p + got[k]), ended = { best: got[0] > got[1] ? 0 : 1, got }
  // Whoever did not begin this hand begins the next.
  return s.size === LAST ? { ...n, points, ended, size: 0 } : { ...deal(1 - s.first, random, s.size + 1, points), last: n.last, ended }
}

export function winner(s) {
  if (s.size) return null
  const d = s.points[0] - s.points[1]
  return d > 0 ? 0 : d < 0 ? 1 : -1
}
