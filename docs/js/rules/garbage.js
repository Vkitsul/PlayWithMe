// Garbage: ten cards face down, two rows of five, the places of ace to ten. Draw a card; if its place is not filled yet, put it there and
// go on with the card that lay under it. A jack goes anywhere and gives way to the right card; a queen or king is garbage. First to
// fill every place wins the deal, and has two places fewer next time.

import { rank } from './crazyeights.js'

export const PLACES = 10, DEALS = 2
export const JACK = 10
const shuffled = (list, random) => { const d = [...list]; for (let i = d.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[d[i], d[j]] = [d[j], d[i]] } return d }

export function deal(first, size = [PLACES, PLACES], random = Math.random) {
  const deck = shuffled(Array(52).keys(), random), grid = size.map(n => deck.splice(0, n).map(c => ({ c, up: false })))
  return { grid, pile: [deck.pop()], deck, held: null, turn: first, done: false }
}

/** The places where card c may go for the player to move. */
export function places(s, c) {
  const g = s.grid[s.turn], r = rank(c)
  if (r === JACK) return g.flatMap((q, i) => (q.up ? [] : [i]))
  return r < g.length && (!g[r].up || rank(g[r].c) === JACK) ? [r] : []
}

export const canTake = s => s.held === null && s.pile.length > 0 && places(s, s.pile.at(-1)).length > 0

export function draw(s, from, random = Math.random) {
  if (from === 'pile') return { ...s, held: s.pile.at(-1), pile: s.pile.slice(0, -1) }
  const deck = s.deck.length ? s.deck : shuffled(s.pile.slice(0, -1), random)
  return { ...s, held: deck.at(-1), deck: deck.slice(0, -1), pile: s.deck.length ? s.pile : s.pile.slice(-1) }
}

export function put(s, i) {
  const grid = s.grid.map(g => [...g]), g = grid[s.turn], old = g[i]
  g[i] = { c: s.held, up: true }
  const done = g.every(q => q.up)
  return { ...s, grid, held: old.c, done }
}

export const toss = s => ({ ...s, pile: [...s.pile, s.held], held: null, turn: 1 - s.turn })
