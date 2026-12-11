// Rubamazzo ("steal the pile") with the forty Italian cards (rules/scopa.js numbers them). Three cards each and four
// face up on the table. Play a card: if the top of the other's pile has its value, you steal that whole pile;
// otherwise, if a table card has its value, you take it; either way the cards go face up on your pile with yours on
// top. Otherwise your card stays on the table. Three more each when the hands are empty. When the deck and the hands
// are done, the bigger pile wins.

import { valueOf } from './scopa.js'

export function deal(first, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const table = deck.splice(0, 4)
  return { deck, table, hands: [deck.splice(0, 3), deck.splice(0, 3)], piles: [[], []], turn: first, done: false }
}

/** What playing card c does: 'steal', 'take' or 'lay'. */
export function effect(s, c) {
  const theirs = s.piles[1 - s.turn]
  if (theirs.length && valueOf(theirs.at(-1)) === valueOf(c)) return 'steal'
  return s.table.some(t => valueOf(t) === valueOf(c)) ? 'take' : 'lay'
}

export function play(s, c) {
  const pl = s.turn
  if (!s.hands[pl].includes(c)) throw new Error('not in hand')
  const what = effect(s, c), piles = s.piles.map(p => [...p]), hands = s.hands.map((h, p) => (p === pl ? h.filter(x => x !== c) : [...h]))
  let table = s.table, deck = s.deck
  if (what === 'steal') {
    piles[pl].push(...piles[1 - pl], c)
    piles[1 - pl] = []
  } else if (what === 'take') {
    const t = table.find(x => valueOf(x) === valueOf(c))
    table = table.filter(x => x !== t)
    piles[pl].push(t, c)
  } else table = [...table, c]
  if (!hands[0].length && !hands[1].length && deck.length) {
    deck = [...deck]
    hands[0] = deck.splice(0, 3)
    hands[1] = deck.splice(0, 3)
  }
  return { deck, table, hands, piles, turn: 1 - pl, done: !hands[0].length && !hands[1].length, last: { pl, c, what } }
}

export const winner = s => (!s.done ? null : s.piles[0].length === s.piles[1].length ? -1 : s.piles[0].length > s.piles[1].length ? 0 : 1)
