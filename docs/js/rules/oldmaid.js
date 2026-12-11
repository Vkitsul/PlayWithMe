// Old Maid with the forty Italian cards (rules/scopa.js numbers them), one king (the 10 of coins) left out so the
// other three kings can't all pair off. Deal everything, then throw away pairs of the same value. Players take turns
// drawing a face-down card from the other's hand; a card that pairs with one of yours goes away with it. When all
// that is left is the lone king, whoever holds it loses.

import { card, valueOf } from './scopa.js'

const shuffle = (a, random) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A hand with every pair of the same value thrown away. */
export function unpaired(hand) {
  const out = []
  for (const c of hand) {
    const k = out.findIndex(x => valueOf(x) === valueOf(c))
    if (k >= 0) out.splice(k, 1)
    else out.push(c)
  }
  return out
}

export function deal(random = Math.random) {
  const deck = shuffle([...Array(40).keys()].filter(c => c !== card(0, 10)), random)
  return { hands: [unpaired(deck.slice(0, 20)), unpaired(deck.slice(20))], turn: random() < 0.5 ? 0 : 1, pairs: [0, 0] }
}

/** The player to move draws card k from the other's hand. */
export function pick(s, k, random = Math.random) {
  const pl = s.turn, from = s.hands[1 - pl]
  if (!(k >= 0 && k < from.length)) throw new Error('no such card')
  const c = from[k], mine = s.hands[pl], match = mine.findIndex(x => valueOf(x) === valueOf(c))
  const hands = []
  hands[1 - pl] = from.filter((_, j) => j !== k)
  // The drawn card is mixed in, so its place gives nothing away when the other draws next.
  hands[pl] = match >= 0 ? mine.filter((_, j) => j !== match) : shuffle([...mine, c], random)
  return { hands, turn: 1 - pl, pairs: s.pairs.map((n, p) => n + (p === pl && match >= 0)), drew: c, paired: match >= 0 }
}

/** The winner once only the lone king is left: whoever does not hold it. */
export const winner = s => (s.hands[0].length + s.hands[1].length === 1 ? (s.hands[0].length ? 1 : 0) : null)
