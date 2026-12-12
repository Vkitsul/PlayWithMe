// Go Fish for two, with the forty Italian cards (rules/scopa.js numbers them). Seven cards each. Ask for a value you hold: the
// other must hand over all of them and you go on; if there are none, go fish: draw a card. Draw the value you asked for and you
// go on, otherwise it is their turn. Four of a kind make a book. When all ten books are made, most books win.

import { valueOf } from './scopa.js'

/** Lays down finished books, and gives a card to whoever has none left. */
function tidy(s) {
  const n = { ...s, hands: s.hands.map(h => [...h]), books: [...s.books], deck: [...s.deck] }
  for (let again = true; again;) {
    again = false
    for (const p of [0, 1]) {
      for (let v = 1; v < 11; v++) if (n.hands[p].filter(c => valueOf(c) === v).length === 4) {
        n.hands[p] = n.hands[p].filter(c => valueOf(c) !== v)
        n.books[p]++
      }
      if (!n.hands[p].length && n.deck.length) (n.hands[p] = [n.deck.shift()]), (again = true)
    }
  }
  // Without cards there is nothing to ask for.
  if (!n.hands[n.turn].length) n.turn = 1 - n.turn
  return n
}

export function deal(turn, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  return tidy({ deck, hands: [deck.splice(0, 7), deck.splice(0, 7)], books: [0, 0], turn })
}

/** The values the player to move may ask for. */
export const asks = s => [...new Set(s.hands[s.turn].map(valueOf))].sort((a, b) => a - b)

/** The game after asking for v; `said` tells what happened: how many came over, or whether the fished card was the one. */
export function ask(s, v) {
  const me = s.turn, got = s.hands[1 - me].filter(c => valueOf(c) === v)
  if (got.length) return tidy({ ...s, hands: s.hands.map((h, p) => (p === me ? [...h, ...got] : h.filter(c => !got.includes(c)))), said: { v, by: me, got: got.length } })
  const [c, ...deck] = s.deck, lucky = c !== undefined && valueOf(c) === v
  return tidy({ ...s, deck, hands: s.hands.map((h, p) => (p === me && c !== undefined ? [...h, c] : h)), turn: lucky ? me : 1 - me, said: { v, by: me, got: 0, lucky } })
}

export const winner = s => (s.books[0] + s.books[1] < 10 ? null : s.books[0] === s.books[1] ? -1 : s.books[0] > s.books[1] ? 0 : 1)
