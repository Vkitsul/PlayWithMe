// Kings in the Corner for two. Four piles round the deck, one at each side of it, and four empty corners. Piles go down and change
// colour with every card; only a king may start a corner, anything may start an empty side. A whole side pile may move onto another pile
// it fits. Draw a card at the start of your turn and play as many as you like. First without cards wins the deal.

import { rank, suit } from './crazyeights.js'

export const DEALS = 2, HAND = 7, KING = 12
const red = c => suit(c) === 1 || suit(c) === 2

/** May card c go on pile i? Piles 0 to 3 are the sides, 4 to 7 the corners. */
export const fits = (s, c, i) => { const top = s.piles[i].at(-1); return top === undefined ? i < 4 || rank(c) === KING : rank(c) === rank(top) - 1 && red(c) !== red(top) }

export const targets = (s, c) => s.piles.flatMap((_, i) => (fits(s, c, i) ? [i] : []))
/** Where side pile k may go as a whole: never to an empty side, that would change nothing. */
export const moves = (s, k) => (k < 4 && s.piles[k].length ? targets(s, s.piles[k][0]).filter(i => i !== k && (i > 3 || s.piles[i].length)) : [])

function draw(s) {
  if (!s.deck.length) return s
  const hands = s.hands.map((h, p) => (p === s.turn ? [...h, s.deck.at(-1)] : h))
  return { ...s, hands, deck: s.deck.slice(0, -1), got: s.deck.at(-1) }
}

export function deal(first, random = Math.random) {
  const deck = [...Array(52).keys()]
  for (let i = 51; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  const hands = [deck.splice(0, HAND), deck.splice(0, HAND)], piles = Array.from({ length: 8 }, () => [])
  // A king turned up goes to a corner at once, and the side gets another card.
  for (let i = 0, k = 4; i < 4;) { const c = deck.pop(); if (rank(c) === KING) piles[k++] = [c]; else piles[i++] = [c] }
  return draw({ hands, piles, deck, turn: first, idle: 0, played: 0, got: null })
}

const put = (s, piles, hands = s.hands) => ({ ...s, piles, hands, played: s.played + 1, idle: 0 })
export const play = (s, c, i) => put(s, s.piles.map((p, k) => (k === i ? [...p, c] : p)), s.hands.map((h, p) => (p === s.turn ? h.filter(x => x !== c) : h)))
export const move = (s, k, i) => put(s, s.piles.map((p, j) => (j === i ? [...p, ...s.piles[k]] : j === k ? [] : p)))

/** End the turn. With the deck gone, two turns in a row without a card end the deal. */
export const done = s => draw({ ...s, turn: 1 - s.turn, idle: s.deck.length || s.played ? 0 : s.idle + 1, played: 0, got: null })

/** The winner of the deal, -1 for a draw, or null while it goes on. */
export function winner(s) {
  const out = s.hands.findIndex(h => !h.length), [a, b] = s.hands.map(h => h.length)
  return out >= 0 ? out : s.idle < 2 ? null : a === b ? -1 : a < b ? 0 : 1
}
