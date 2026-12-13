// Black Lady for two, a small cousin of the game of hearts. Eight cards each, no trumps. Follow suit if you can; the higher card of the
// suit led takes the trick and leads the next. Every heart is a point and the queen of spades seven, and points are bad. Whoever
// gets to LIMIT first loses.

import { rank, suit } from './crazyeights.js'
import { high } from './allfours.js'

export const LIMIT = 20, HAND = 8, HEARTS = 1, LADY = 0 * 13 + 11
export const bad = list => list.reduce((s, c) => s + (c === LADY ? 7 : suit(c) === HEARTS ? 1 : 0), 0)
// Only the scene's cheering asks for this.
export const sum = () => 0
export const beats = (a, b) => suit(b) === suit(a) && high(b) > high(a)

export function deal(first, random = Math.random, points = [0, 0]) {
  const deck = [...Array(52).keys()]
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  // The lady is always in the game.
  const k = deck.indexOf(LADY)
  if (k >= HAND * 2) { const j = Math.floor(random() * HAND * 2);[deck[k], deck[j]] = [deck[j], deck[k]] }
  return { hands: [deck.slice(0, HAND), deck.slice(HAND, HAND * 2)], trick: [], tricks: [0, 0], points, turn: first, lead: first, first }
}

export function legal(s) {
  const hand = s.hands[s.turn], same = s.trick.length ? hand.filter(c => suit(c) === suit(s.trick[0].c)) : []
  return same.length ? same : hand
}

export const score = s => s.points

export function play(s, c, random = Math.random) {
  const pl = s.turn, n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), trick: [...s.trick, { pl, c }], tricks: [...s.tricks], points: [...s.points] }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c) ? b.pl : a.pl, got = bad([a.c, b.c])
  n.tricks[w]++
  n.points[w] += got
  n.last = { trick: n.trick, w }
  n.trick = []
  n.turn = n.lead = w
  if (got) n.ended = { best: w, got }
  return n.hands[0].length || winner(n) !== null ? n : { ...deal(1 - s.first, random, n.points), last: n.last, ended: n.ended }
}

export const winner = s => { const k = s.points.findIndex(p => p >= LIMIT); return k < 0 ? null : 1 - k }
