// Briscola for two with the forty Italian cards (rules/scopa.js numbers them). Three cards each; the card under the
// deck shows the trump suit and is the last one drawn. The leader plays, the other answers with any card. The trick
// goes to the higher trump if any, otherwise to the higher card of the suit led. Ranks run ace, three, king, knight,
// knave, 7, 6, 5, 4, 2. The trick's winner draws first and leads next. Aces count 11, threes 10, kings 4, knights 3,
// knaves 2: over 60 of the 120 points wins, 60 each is a draw.

import { suitOf, valueOf } from './scopa.js'

const RANK = { 1: 10, 3: 9, 10: 8, 9: 7, 8: 6, 7: 5, 6: 4, 5: 3, 4: 2, 2: 1 }
const POINTS = { 1: 11, 3: 10, 10: 4, 9: 3, 8: 2 }
export const pointsOf = c => POINTS[valueOf(c)] || 0
export const sum = cards => cards.reduce((s, c) => s + pointsOf(c), 0)

export function deal(first, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [deck.splice(0, 3), deck.splice(0, 3)]
  return { deck, hands, trump: deck.at(-1), trick: [], won: [[], []], turn: first, lead: first, done: false }
}

/** Whether `b`, played on `a`, takes the trick. */
export function beats(a, b, trumpSuit) {
  if (suitOf(b) === suitOf(a)) return RANK[valueOf(b)] > RANK[valueOf(a)]
  return suitOf(b) === trumpSuit
}

export function play(s, c) {
  const pl = s.turn
  if (!s.hands[pl].includes(c)) throw new Error('not in hand')
  const n = { ...s, hands: s.hands.map((h, p) => (p === pl ? h.filter(x => x !== c) : h)), trick: [...s.trick, { pl, c }], deck: [...s.deck], won: s.won.map(w => [...w]) }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c, suitOf(s.trump)) ? b.pl : a.pl
  n.won[w].push(a.c, b.c)
  n.last = { trick: n.trick, w }
  n.trick = []
  // The winner draws first; the last card of the deck is the trump that was showing.
  for (const p of [w, 1 - w]) if (n.deck.length) n.hands[p] = [...n.hands[p], n.deck.shift()]
  n.turn = n.lead = w
  n.done = !n.hands[0].length && !n.hands[1].length
  return n
}

/** Cards the player to move may play: any. */
export const legal = s => s.hands[s.turn]
export const score = s => s.won.map(sum)

export const winner = s => {
  if (!s.done) return null
  const a = sum(s.won[0])
  return a === 60 ? -1 : a > 60 ? 0 : 1
}
