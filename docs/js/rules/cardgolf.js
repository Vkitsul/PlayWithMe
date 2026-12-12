// Card Golf for two, with the forty Italian cards (rules/scopa.js numbers them). Six cards each, face down in two rows of
// three, two of them turned up. In turn take a card from the deck or the open pile and swap it with one of yours, which goes
// on the pile; a card from the deck may go straight to the pile, but then you turn up one of yours. When all of one player's
// cards are up the other has one more turn. Cards count their value, tens nothing, and two alike in a column nothing.
// Lowest total after three deals wins.

import { valueOf } from './scopa.js'

export const CARDS = 6, DEALS = 3, MOST = 80

export function deal(turn, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const grid = [0, 1].map(() => deck.splice(0, CARDS).map((c, i) => ({ c, up: i === 0 || i === 5 })))
  return { pile: deck.splice(0, 1), deck, grid, turn, held: null, flip: false, closed: null, done: false, plies: 0 }
}

const next = (s, grid = s.grid) => {
  const full = grid[s.turn].every(g => g.up), done = s.closed !== null || !s.deck.length || s.plies >= MOST
  return { ...s, grid: done ? grid.map(h => h.map(g => ({ ...g, up: true }))) : grid, closed: s.closed ?? (full ? s.turn : null), done, held: null, flip: false, turn: 1 - s.turn, plies: s.plies + 1 }
}

export function take(s, from) {
  if (from === 'deck') return { ...s, deck: s.deck.slice(1), held: { c: s.deck[0], from } }
  return { ...s, pile: s.pile.slice(1), held: { c: s.pile[0], from } }
}

/** Swap the held card with card i of the player to move. */
export function swap(s, i) {
  const grid = s.grid.map((h, p) => (p === s.turn ? h.map((g, k) => (k === i ? { c: s.held.c, up: true } : g)) : h))
  return next({ ...s, pile: [s.grid[s.turn][i].c, ...s.pile] }, grid)
}

/** Throw a card from the deck on the pile; a card of one's own has to be turned up next, if one is still down. */
export function toss(s) {
  const t = { ...s, pile: [s.held.c, ...s.pile], held: null }
  return s.grid[s.turn].every(g => g.up) ? next(t) : { ...t, flip: true }
}

export const turnUp = (s, i) => next(s, s.grid.map((h, p) => (p === s.turn ? h.map((g, k) => (k === i ? { ...g, up: true } : g)) : h)))

/** What the cards that are up count. */
export function score(hand) {
  const v = g => (g.up ? valueOf(g.c) : 0)
  let sum = 0
  for (let k = 0; k < 3; k++) if (!(hand[k].up && hand[k + 3].up && v(hand[k]) === v(hand[k + 3]))) sum += (v(hand[k]) % 10) + (v(hand[k + 3]) % 10)
  return sum
}
