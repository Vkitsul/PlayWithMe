// Sevens with the forty Italian cards, all dealt, twenty each. Whoever holds the seven of coins opens with it. Each
// suit grows from its seven: up to 10 and down to 1, one card at a time, and a suit opens only with its seven. If you
// cannot play you pass. First to empty their hand wins.

import { card, suitOf, valueOf } from './scopa.js'

export const OPEN = card(0, 7)

export function deal(random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [deck.slice(0, 20), deck.slice(20)]
  return { hands, rows: [null, null, null, null], turn: hands[0].includes(OPEN) ? 0 : 1 }
}

/** Cards of the player to move that can go down now. */
export function moves(s) {
  const hand = s.hands[s.turn]
  if (hand.includes(OPEN)) return [OPEN]
  return hand.filter(c => {
    const row = s.rows[suitOf(c)], v = valueOf(c)
    return row ? v === row.lo - 1 || v === row.hi + 1 : v === 7
  })
}

/** Play a card, or pass with null when there is nothing to play. */
export function play(s, c) {
  const pl = s.turn, rows = [...s.rows]
  if (c === null) {
    if (moves(s).length) throw new Error('must play')
    return { ...s, turn: 1 - pl, passed: true }
  }
  if (!moves(s).includes(c)) throw new Error('cannot play that card')
  const k = suitOf(c), v = valueOf(c), row = rows[k]
  rows[k] = row ? { lo: Math.min(row.lo, v), hi: Math.max(row.hi, v) } : { lo: 7, hi: 7 }
  return { hands: s.hands.map((h, p) => (p === pl ? h.filter(x => x !== c) : h)), rows, turn: 1 - pl, passed: false }
}

export const winner = s => s.hands.findIndex(h => !h.length) >= 0 ? s.hands.findIndex(h => !h.length) : null
