// Linger Longer for two. Seven cards each, the next card names the trumps. Ace high; follow suit if you can, else play anything. Who wins a
// trick draws a card, who loses it does not, so the loser's hand melts away. Whoever still has cards at the end wins the hand. First to two.

import { suit } from './crazyeights.js'
import { beats, deal as cut, sum } from './knockoutwhist.js'

export { beats, sum }
export const GOAL = 2, HAND = 7
const high = c => c % 13 || 13

export function deal(first, random = Math.random, points = [0, 0]) {
  const s = cut(first, random), used = new Set(s.hands.flat())
  // The whist deal keeps no stock: shuffle the rest of the pack for it.
  const deck = [...Array(52).keys()].filter(c => !used.has(c))
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  return { hands: s.hands, deck, trump: suit(deck[0]), up: deck[0], trick: [], points, turn: first, lead: first }
}

export function legal(s) {
  const hand = s.hands[s.turn], same = s.trick.length ? hand.filter(c => suit(c) === suit(s.trick[0].c)) : []
  return same.length ? same : hand
}

export const score = s => s.points

export function play(s, c, random = Math.random) {
  const pl = s.turn, n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), trick: [...s.trick, { pl, c }] }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c, n.trump) ? b.pl : a.pl, order = (x, y) => suit(x) - suit(y) || high(x) - high(y)
  n.deck = [...s.deck]
  n.hands = n.hands.map((h, k) => (k === w ? [...h, n.deck.pop()].sort(order) : h))
  n.last = { trick: n.trick, w }
  n.trick = []
  n.turn = n.lead = w
  if (n.hands[1 - w].length) return n
  const points = s.points.map((p, k) => p + (k === w)), ended = { best: w, left: n.hands[w].length }
  return points[w] === GOAL ? { ...n, points, ended } : { ...deal(1 - w, random, points), last: n.last, ended }
}

export const winner = s => (s.points[0] === GOAL ? 0 : s.points[1] === GOAL ? 1 : null)
