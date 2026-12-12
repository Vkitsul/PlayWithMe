// German Whist, the old whist for two, here with the forty Italian cards (rules/scopa.js numbers them). Ten cards each. The
// top card of the stock lies open; its suit is trumps for the whole game. Answer in the suit led if you can. While there is a
// stock, whoever takes the trick gets the open card and the other the hidden one under it. Then come the ten tricks that
// count. Five each: whoever took the last trick wins. Ranks run ace, king, knight, knave, 7, 6, 5, 4, 3, 2.

import { suitOf, valueOf } from './scopa.js'

const rank = c => (valueOf(c) === 1 ? 11 : valueOf(c))

export function deal(first, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [deck.splice(0, 10), deck.splice(0, 10)]
  return { deck, hands, trump: deck[0], trick: [], won: [[], []], turn: first, lead: first, done: false }
}

/** Cards the player to move may play: the suit led if they have it. */
export function legal(s) {
  const hand = s.hands[s.turn], follow = s.trick.length ? hand.filter(c => suitOf(c) === suitOf(s.trick[0].c)) : []
  return follow.length ? follow : hand
}

/** Whether `b`, played on `a`, takes the trick. */
export const beats = (a, b, trumpSuit) => (suitOf(a) === suitOf(b) ? rank(b) > rank(a) : suitOf(b) === trumpSuit)

export function play(s, c) {
  const pl = s.turn
  if (!legal(s).includes(c)) throw new Error('cannot play that card')
  const n = { ...s, hands: s.hands.map((h, p) => (p === pl ? h.filter(x => x !== c) : h)), trick: [...s.trick, { pl, c }], deck: [...s.deck], won: s.won.map(w => [...w]) }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = beats(a.c, b.c, suitOf(s.trump)) ? b.pl : a.pl
  // Only tricks played without a stock count.
  if (!n.deck.length) n.won[w].push(a.c, b.c)
  n.last = { trick: n.trick, w }
  n.trick = []
  for (const p of [w, 1 - w]) if (n.deck.length) n.hands[p] = [...n.hands[p], n.deck.shift()]
  n.turn = n.lead = w
  n.done = !n.hands[0].length && !n.hands[1].length
  return n
}

/** Tricks that count. */
export const score = s => s.won.map(w => w.length / 2)
/** No card is worth points; the scene asks to choose its sound. */
export const sum = () => 0
export const winner = s => { const [a, b] = score(s); return !s.done ? null : a === b ? s.last.w : a > b ? 0 : 1 }
