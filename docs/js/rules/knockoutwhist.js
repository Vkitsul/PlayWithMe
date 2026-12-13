// Knockout Whist for two. Seven hands, of seven cards, then six, and so on down to a single one. Ace high; follow suit if you can, else play
// anything. The most tricks win the hand, and who won it names the trumps of the next. The most hands win; then the most tricks in all.

import { rank, suit } from './crazyeights.js'

export const HANDS = 7
const high = c => rank(c) || 13
export const beats = (a, b, trump) => (suit(b) === suit(a) ? high(b) > high(a) : suit(b) === trump)
// Only the scene's cheering asks for this: no card is worth anything by itself.
export const sum = () => 0

/** A hand of `size` cards. `first` leads; the first time a card is cut for trumps, later `first` names them: trump -1. */
export function deal(first, random = Math.random, size = HANDS, points = [0, 0], all = [0, 0]) {
  const deck = [...Array(52).keys()]
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  const order = (a, b) => suit(a) - suit(b) || high(a) - high(b)
  return { size, hands: [deck.splice(0, size).sort(order), deck.splice(0, size).sort(order)], trump: size === HANDS ? suit(deck[0]) : -1, trick: [], tricks: [0, 0], points, all, turn: first, lead: first }
}

export const name = (s, trump) => (s.trump < 0 ? { ...s, trump } : s)

export function legal(s) {
  const hand = s.hands[s.turn]
  if (s.trump < 0) return []
  const same = s.trick.length ? hand.filter(c => suit(c) === suit(s.trick[0].c)) : []
  return same.length ? same : hand
}

export const score = s => s.points

export function play(s, c, random = Math.random) {
  const pl = s.turn, n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), trick: [...s.trick, { pl, c }], tricks: [...s.tricks], all: [...s.all] }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c, n.trump) ? b.pl : a.pl
  n.tricks[w]++
  n.all[w]++
  n.last = { trick: n.trick, w }
  n.trick = []
  n.turn = n.lead = w
  if (n.hands[0].length) return n
  // The same number of tricks: nobody's hand, and who took the last trick goes on.
  const best = n.tricks[0] === n.tricks[1] ? -1 : n.tricks[0] > n.tricks[1] ? 0 : 1, points = s.points.map((p, k) => p + (k === best)), ended = { best, tricks: n.tricks }
  return s.size === 1 ? { ...n, points, ended, size: 0 } : { ...deal(best < 0 ? w : best, random, s.size - 1, points, n.all), last: n.last, ended }
}

export function winner(s) {
  if (s.size) return null
  const d = s.points[0] - s.points[1] || s.all[0] - s.all[1]
  return d > 0 ? 0 : d < 0 ? 1 : -1
}
