// All Fours, the old English game that gave us the jack. Six cards each, and one turned up for trumps. Follow suit or trump, as you
// like; without the suit play anything. Four points in a hand: High for whoever was dealt the highest trump, Low for the lowest, Jack for
// whoever takes the jack of trumps, Game for the most in the tricks (ten 10, ace 4, king 3, queen 2, jack 1). First to seven; the
// points are counted in that order.

import { rank, suit } from './crazyeights.js'

export const GOAL = 7, HAND = 6, VALUE = { 0: 4, 12: 3, 11: 2, 10: 1, 9: 10 }
export const high = c => (rank(c) ? rank(c) : 13)
export const beats = (a, b, trump) => (suit(b) === suit(a) ? high(b) > high(a) : suit(b) === trump)
export const sum = list => list.reduce((s, c) => s + (VALUE[rank(c)] ?? 0), 0)

export function deal(first, random = Math.random, points = [0, 0]) {
  const deck = [...Array(52).keys()]
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  const hands = [deck.splice(0, HAND), deck.splice(0, HAND)], up = deck[0], trump = suit(up)
  const trumps = hands.flatMap((h, p) => h.filter(c => suit(c) === trump).map(c => ({ p, c }))).sort((a, b) => high(a.c) - high(b.c))
  return { hands, up, trump, trick: [], won: [[], []], tricks: [0, 0], points, low: trumps[0]?.p ?? -1, top: trumps.at(-1)?.p ?? -1, turn: first, lead: first, first }
}

export function legal(s) {
  const hand = s.hands[s.turn]
  if (!s.trick.length) return hand
  const a = suit(s.trick[0].c)
  return hand.some(c => suit(c) === a) ? hand.filter(c => suit(c) === a || suit(c) === s.trump) : hand
}

export const score = s => s.points

/** Who gets which of the four points, in order: [name, player]. */
export function count(s) {
  const jack = s.won.findIndex(w => w.includes(s.trump * 13 + 10)), [a, b] = s.won.map(sum)
  return [['High', s.top], ['Low', s.low], ['Jack', jack], ['Game', a === b ? -1 : a > b ? 0 : 1]].filter(([, p]) => p >= 0)
}

export function play(s, c, random = Math.random) {
  const pl = s.turn, n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), trick: [...s.trick, { pl, c }], tricks: [...s.tricks], won: s.won.map(w => [...w]) }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c, n.trump) ? b.pl : a.pl
  n.tricks[w]++
  n.won[w].push(a.c, b.c)
  n.last = { trick: n.trick, w }
  n.trick = []
  n.turn = n.lead = w
  if (n.hands[0].length) return n
  const points = [...s.points], ended = { got: [] }
  for (const [name, p] of count(n)) if (points.every(v => v < GOAL)) { points[p]++; ended.got.push([name, p]) }
  return points.some(v => v >= GOAL) ? { ...n, points, ended } : { ...deal(1 - s.first, random, points), last: n.last, ended }
}

export const winner = s => { const k = s.points.findIndex(p => p >= GOAL); return k < 0 ? null : k }
