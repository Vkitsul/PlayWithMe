// Écarté, the French game for two, without its discarding: 32 cards, king high, then queen, jack, ace, ten down to seven. Five cards
// each and one turned up for trumps. Follow suit and beat the card if you can; without the suit you must trump. Three or four tricks
// are a point, all five are two. The king of trumps is a point for whoever is dealt it. First to five.

import { rank, suit } from './crazyeights.js'

const ORDER = [6, 7, 8, 9, 0, 10, 11, 12]
export const GOAL = 5, HAND = 5, KING = 12
const high = c => ORDER.indexOf(rank(c))
export const beats = (a, b, trump) => (suit(b) === suit(a) ? high(b) > high(a) : suit(b) === trump)
// Only the scene's cheering asks for this: no card is worth anything by itself.
export const sum = () => 0

/** A new hand; `first` leads, `points` so far. */
export function deal(first, random = Math.random, points = [0, 0]) {
  const deck = [...Array(52).keys()].filter(c => ORDER.includes(rank(c)))
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  const hands = [deck.splice(0, HAND), deck.splice(0, HAND)], up = deck[0], king = suit(up) * 13 + KING
  // The king turned up counts for the dealer, who plays second.
  const lucky = up === king ? 1 - first : hands.findIndex(h => h.includes(king))
  return { hands, up, trump: suit(up), trick: [], tricks: [0, 0], points: points.map((p, k) => p + (k === lucky && p < GOAL ? 1 : 0)), lucky, turn: first, lead: first, first }
}

export function legal(s) {
  const hand = s.hands[s.turn]
  if (!s.trick.length) return hand
  const a = s.trick[0].c, same = hand.filter(c => suit(c) === suit(a)), up = same.filter(c => high(c) > high(a)), trumps = hand.filter(c => suit(c) === s.trump)
  return up.length ? up : same.length ? same : trumps.length ? trumps : hand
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
  // The hand is over: count it, and deal the next one unless somebody is home.
  const best = n.tricks[0] > n.tricks[1] ? 0 : 1, got = n.tricks[best] === HAND ? 2 : 1, points = s.points.map((p, k) => p + (k === best ? got : 0)), ended = { best, got }
  return points[best] >= GOAL ? { ...n, points, ended } : { ...deal(1 - s.first, random, points), last: n.last, ended }
}

export const winner = s => { const k = s.points.findIndex(p => p >= GOAL); return k < 0 ? null : k }
