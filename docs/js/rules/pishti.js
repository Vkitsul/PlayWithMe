// Pişti, a Turkish fishing game, for two with the forty Italian cards (rules/scopa.js numbers them). Four cards each, four on
// the pile. Play a card: the same value as the top of the pile takes it all, and so does a knave (8) on any card. Taking a
// single card with its equal is a pişti: ten points. Hands are dealt again until the deck is out; what is left on the pile
// goes to the last who took. Then: most cards 3, every ace and knave 1, the two of clubs 2, the ten of coins 3.

import { card, valueOf } from './scopa.js'

export const GOAL = 31, KNAVE = 8, PISHTI = 10

export function round(turn, random = Math.random) {
  for (;;) {
    const deck = [...Array(40).keys()]
    for (let i = deck.length - 1; i > 0; i--) {
      const j = Math.floor(random() * (i + 1))
      ;[deck[i], deck[j]] = [deck[j], deck[i]]
    }
    const pile = deck.splice(0, 4)
    // A knave on top of the first pile would be no fun for who starts.
    if (valueOf(pile[0]) !== KNAVE) return { pile, hands: [deck.splice(0, 4), deck.splice(0, 4)], deck, taken: [[], []], pishti: [0, 0], turn, last: null, done: false, got: 0 }
  }
}

/** The top of the pile is its first card. `got` tells how many cards the last move took, `hit` whether it was a pişti. */
export function play(s, c) {
  const me = s.turn, top = s.pile[0], same = top !== undefined && valueOf(top) === valueOf(c), takes = top !== undefined && (same || valueOf(c) === KNAVE), hit = takes && same && s.pile.length === 1
  const n = { ...s, hands: s.hands.map((h, p) => (p === me ? h.filter(x => x !== c) : h)), taken: s.taken.map((t, p) => (p === me && takes ? [...t, c, ...s.pile] : t)), pile: takes ? [] : [c, ...s.pile], pishti: s.pishti.map((v, p) => v + (p === me && hit ? 1 : 0)), last: takes ? me : s.last, turn: 1 - me, got: takes ? s.pile.length : 0, hit }
  if (n.hands[0].length + n.hands[1].length) return n
  if (n.deck.length) {
    const k = Math.min(4, n.deck.length / 2)
    return { ...n, hands: [n.deck.slice(0, k), n.deck.slice(k, 2 * k)], deck: n.deck.slice(2 * k) }
  }
  return { ...n, done: true, pile: [], taken: n.taken.map((t, p) => (p === n.last ? [...t, ...n.pile] : t)) }
}

export function score(s) {
  const worth = c => (c === card(3, 2) ? 2 : c === card(0, 10) ? 3 : valueOf(c) === 1 || valueOf(c) === KNAVE ? 1 : 0)
  return [0, 1].map(p => s.taken[p].reduce((sum, c) => sum + worth(c), 0) + PISHTI * s.pishti[p] + (s.taken[p].length > s.taken[1 - p].length ? 3 : 0))
}

export const winner = total => (Math.max(...total) >= GOAL && total[0] !== total[1] ? (total[0] > total[1] ? 0 : 1) : null)
