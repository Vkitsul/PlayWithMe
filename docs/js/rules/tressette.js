// Tressette for two with the forty Italian cards (rules/scopa.js numbers them). Ten cards each, no trumps. The
// leader plays any card; the other must answer in the same suit if they can. The higher card of the suit led takes
// the trick: three, two, ace, king, knight, knave, 7, 6, 5, 4. The winner draws first and leads next. Aces are worth
// a point, threes, twos, kings, knights and knaves a third of a point, and the last trick a point: whoever has more
// of the 11 points wins (thirds are counted, so there is never a tie).

import { suitOf, valueOf } from './scopa.js'

const RANK = { 3: 10, 2: 9, 1: 8, 10: 7, 9: 6, 8: 5, 7: 4, 6: 3, 5: 2, 4: 1 }
const THIRDS = { 1: 3, 2: 1, 3: 1, 8: 1, 9: 1, 10: 1 }
/** What cards are worth, in thirds of a point. */
export const sum = cards => cards.reduce((s, c) => s + (THIRDS[valueOf(c)] || 0), 0)

export function deal(first, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return { deck, hands: [deck.splice(0, 10), deck.splice(0, 10)], trick: [], won: [[], []], turn: first, lead: first, done: false, lastTrick: null }
}

/** Cards the player to move may play: the suit led if they have it. */
export function legal(s) {
  const hand = s.hands[s.turn]
  if (!s.trick.length) return hand
  const follow = hand.filter(c => suitOf(c) === suitOf(s.trick[0].c))
  return follow.length ? follow : hand
}

export const beats = (a, b) => suitOf(a) === suitOf(b) && RANK[valueOf(b)] > RANK[valueOf(a)]

export function play(s, c) {
  const pl = s.turn
  if (!legal(s).includes(c)) throw new Error('cannot play that card')
  const n = { ...s, hands: s.hands.map((h, p) => (p === pl ? h.filter(x => x !== c) : h)), trick: [...s.trick, { pl, c }], deck: [...s.deck], won: s.won.map(w => [...w]) }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c) ? b.pl : a.pl
  n.won[w].push(a.c, b.c)
  n.last = { trick: n.trick, w }
  n.trick = []
  for (const p of [w, 1 - w]) if (n.deck.length) n.hands[p] = [...n.hands[p], n.deck.shift()]
  n.turn = n.lead = w
  n.done = !n.hands[0].length && !n.hands[1].length
  if (n.done) n.lastTrick = w
  return n
}

/** Thirds of a point each, the last trick included. */
export const thirds = s => s.won.map((w, p) => sum(w) + (s.lastTrick === p ? 3 : 0))
/** Whole points each, as players count them. */
export const score = s => thirds(s).map(t => Math.floor(t / 3))
export const winner = s => (s.done ? (thirds(s)[0] > thirds(s)[1] ? 0 : 1) : null)
