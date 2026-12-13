// Durak, the Russian card game where there is no winner, only a last one holding cards: the "fool". 36 cards, six up to the ace.
// The attacker lays a card; the defender beats it with a higher one of the suit or a trump, or takes everything on the table.
// The attacker may go on with any rank already lying there. Then both fill up to six, the attacker first.

import { rank, suit } from './crazyeights.js'

export const HAND = 6
/** How high a card is: six is 4, the ace is 12. */
export const high = n => (rank(n) + 12) % 13
export const beats = (b, a, trump) => (suit(b) === suit(a) ? high(b) > high(a) : suit(b) === trump)

export function deal(random = Math.random) {
  const deck = [...Array(52).keys()].filter(n => high(n) >= 4)
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [deck.splice(0, HAND), deck.splice(0, HAND)], trump = suit(deck[0])
  // The lowest trump begins. The trump card lies at the bottom, so it is drawn last.
  const low = hands.map(h => Math.min(99, ...h.filter(n => suit(n) === trump).map(high)))
  return { hands, deck, trump, table: [], attacker: low[0] === low[1] ? Math.floor(random() * 2) : +(low[1] < low[0]) }
}

/** Whose turn it is: the defender's while a card on the table is not beaten. */
export const turnOf = s => (s.table.some(t => t.length === 1) ? 1 - s.attacker : s.attacker)

/** Cards to play, and 'take' for the defender or 'done' for the attacker. */
export function moves(s) {
  const pl = turnOf(s), hand = s.hands[pl]
  if (pl !== s.attacker) return [...hand.filter(n => beats(n, s.table.at(-1)[0], s.trump)), 'take']
  if (!s.table.length) return [...hand]
  const ranks = s.table.flat().map(rank)
  return [...(s.table.length < HAND && s.hands[1 - pl].length ? hand.filter(n => ranks.includes(rank(n))) : []), 'done']
}

export function play(s, m) {
  const pl = turnOf(s), hands = s.hands.map(h => h.filter(n => n !== m)), deck = [...s.deck]
  if (m !== 'take' && m !== 'done') return { ...s, hands, table: pl === s.attacker ? [...s.table, [m]] : [...s.table.slice(0, -1), [...s.table.at(-1), m]] }
  if (m === 'take') hands[pl].push(...s.table.flat())
  for (const p of [s.attacker, 1 - s.attacker]) while (hands[p].length < HAND && deck.length) hands[p].push(deck.pop())
  return { ...s, hands, deck, table: [], attacker: m === 'take' ? s.attacker : 1 - s.attacker }
}

/** Once a fight is over with no cards left to draw: who has none is out. -1: both at once. */
export function winner(s) {
  if (s.table.length || s.deck.length || s.hands.every(h => h.length)) return null
  return s.hands[0].length ? 1 : s.hands[1].length ? 0 : -1
}
