// Sixty-Six, an old German game for two, in its short form. 24 cards, nine to ace; ten beats king. Six cards each, the trump
// shows under the deck. While there are cards to draw you may play anything; after that you follow suit, beat it if you can and
// trump if you have none. Leading a king or queen with its partner in hand is a marriage: 20, or 40 in trumps. First to 66; if
// nobody gets there, whoever takes the last trick wins.

import { rank, suit } from './crazyeights.js'

const ORDER = [8, 10, 11, 12, 9, 0], POINTS = { 0: 11, 9: 10, 12: 4, 11: 3, 10: 2 }
export const GOAL = 66, HAND = 6
export const high = c => ORDER.indexOf(rank(c))
export const sum = cards => cards.reduce((s, c) => s + (POINTS[rank(c)] ?? 0), 0)

export function deal(first, random = Math.random) {
  const deck = [...Array(52).keys()].filter(c => ORDER.includes(rank(c)))
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [deck.splice(0, HAND), deck.splice(0, HAND)]
  return { deck, hands, trump: suit(deck.at(-1)), trick: [], won: [[], []], extra: [0, 0], turn: first, lead: first, done: false }
}

export const beats = (a, b, trump) => (suit(b) === suit(a) ? high(b) > high(a) : suit(b) === trump)

export function legal(s) {
  const hand = s.hands[s.turn]
  if (!s.trick.length || s.deck.length) return hand
  const a = s.trick[0].c, same = hand.filter(c => suit(c) === suit(a)), up = same.filter(c => high(c) > high(a)), trumps = hand.filter(c => suit(c) === s.trump)
  return up.length ? up : same.length ? same : trumps.length ? trumps : hand
}

/** What leading this card is worth as a marriage. */
export const marriage = (s, c) => (!s.trick.length && [11, 12].includes(rank(c)) && s.hands[s.turn].includes(rank(c) === 11 ? c + 1 : c - 1) ? (suit(c) === s.trump ? 40 : 20) : 0)

/** A marriage only counts once you have taken a trick. */
export const score = s => s.won.map((w, p) => (w.length ? sum(w) + s.extra[p] : 0))

export function play(s, c) {
  const pl = s.turn, wed = marriage(s, c), n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), trick: [...s.trick, { pl, c }], deck: [...s.deck], won: s.won.map(w => [...w]), extra: s.extra.map((e, p) => (p === pl ? e + wed : e)), wed }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl, first: s.first ?? (score(n)[pl] >= GOAL ? pl : undefined) }
  const [a, b] = n.trick, w = beats(a.c, b.c, n.trump) ? b.pl : a.pl
  n.won[w].push(a.c, b.c)
  n.last = { trick: n.trick, w }
  n.trick = []
  for (const p of [w, 1 - w]) if (n.deck.length) n.hands[p].push(n.deck.shift())
  n.turn = n.lead = w
  n.first = s.first ?? (score(n)[w] >= GOAL ? w : undefined)
  n.done = !n.hands[0].length
  return n
}

export const winner = s => s.first ?? (s.done ? s.last.w : null)
