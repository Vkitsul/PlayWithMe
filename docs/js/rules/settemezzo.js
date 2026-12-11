// Sette e mezzo: each hand both players get one hidden card, then in turn take more cards (shown) or stop. Cards count
// their number from 1 to 7; knaves, knights and kings count a half. Go over seven and a half and you lose the hand at
// once; otherwise the closer total wins it, and equal totals win nobody the hand. First to three hands.

import { valueOf } from './scopa.js'

export const LIMIT = 7.5, GOAL = 3
export const worth = c => (valueOf(c) > 7 ? 0.5 : valueOf(c))
export const total = cards => cards.reduce((s, c) => s + worth(c), 0)

export function deal(first, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return { deck, hands: [[deck.pop()], [deck.pop()]], turn: first, first, stood: [false, false], result: null }
}

/** Take a card (`more`) or stop. Returns the new state; `result` is set once the hand is decided: 0, 1 or -1. */
export function play(s, more) {
  const pl = s.turn, n = { ...s, deck: [...s.deck], hands: s.hands.map(h => [...h]), stood: [...s.stood] }
  if (more) {
    n.hands[pl].push(n.deck.pop())
    if (total(n.hands[pl]) > LIMIT) return { ...n, result: 1 - pl, bust: pl }
    return n
  }
  n.stood[pl] = true
  if (!n.stood[1 - pl]) return { ...n, turn: 1 - pl }
  const [a, b] = n.hands.map(total)
  return { ...n, result: a === b ? -1 : a > b ? 0 : 1 }
}
