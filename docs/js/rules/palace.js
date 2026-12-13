// Palace, the shedding game known all over the world. Three cards face down, three face up on them, three in the hand. In turn play a card at
// least as high as the last one, all you have of it, and draw up to three again. A two goes on anything and starts low again; a ten burns the
// pile, and so do four alike: then you go on. Who cannot play takes the pile. Hand first, then the open cards, then the hidden ones, blind.

import { rank } from './crazyeights.js'

export const LIMIT = 400
const TWO = 1, TEN = 9
/** Three is the lowest, the ace the highest. */
export const high = c => rank(c) || 13

export function deal(first, random = Math.random) {
  const deck = [...Array(52).keys()]
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  const three = () => [0, 1].map(() => deck.splice(0, 3))
  return { down: three(), up: three(), hands: three(), deck, pile: [], turn: first, plies: 0 }
}

/** Where pl plays from: 'hands', 'up' or 'down'. */
export const source = (s, pl = s.turn) => (s.hands[pl].length ? 'hands' : s.up[pl].length ? 'up' : 'down')

export const fits = (s, c) => [TWO, TEN].includes(rank(c)) || !s.pile.length || rank(s.pile.at(-1)) === TWO || high(c) >= high(s.pile.at(-1))

/** The cards that may be played; every hidden one may be tried. */
export const legal = s => { const from = source(s); return from === 'down' ? s.down[s.turn] : s[from][s.turn].filter(c => fits(s, c)) }

const left = (s, pl) => s.hands[pl].length + s.up[pl].length + s.down[pl].length
export const cards = left

/** Play card c, and the others like it; a two or a ten goes alone. */
export function play(s, c) {
  const pl = s.turn, from = source(s), n = { ...s, down: [...s.down], up: [...s.up], hands: [...s.hands], deck: [...s.deck], plies: s.plies + 1, burnt: false, took: 0 }
  if (from === 'down' && !fits(s, c)) {
    n.down[pl] = s.down[pl].filter(x => x !== c)
    n.hands[pl] = [...s.pile, c]
    return { ...n, pile: [], took: s.pile.length + 1, blind: c, turn: 1 - pl }
  }
  const out = from === 'down' || [TWO, TEN].includes(rank(c)) ? [c] : s[from][pl].filter(x => rank(x) === rank(c))
  n[from][pl] = s[from][pl].filter(x => !out.includes(x))
  n.pile = [...s.pile, ...out]
  while (n.deck.length && n.hands[pl].length < 3) n.hands[pl] = [...n.hands[pl], n.deck.pop()]
  const last = n.pile.slice(-4)
  if (rank(c) === TEN || (last.length === 4 && last.every(x => rank(x) === rank(c)))) return { ...n, pile: [], burnt: true, blind: undefined }
  return { ...n, blind: undefined, turn: 1 - pl }
}

/** Take the pile, when nothing fits. */
export const take = s => ({ ...s, hands: s.hands.map((h, pl) => (pl === s.turn ? [...h, ...s.pile] : h)), pile: [], took: s.pile.length, burnt: false, blind: undefined, turn: 1 - s.turn, plies: s.plies + 1 })

/** Out of cards first; after LIMIT turns fewer cards. */
export function winner(s) {
  const [a, b] = [left(s, 0), left(s, 1)]
  if (!a || !b) return a ? 1 : 0
  return s.plies < LIMIT ? null : a === b ? -1 : a < b ? 0 : 1
}
