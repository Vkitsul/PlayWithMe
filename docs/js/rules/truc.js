// Truc, the old French bluffing game. Three cards each from thirty-two: seven is the best, then eight, ace, king, queen, jack, ten, nine;
// suits do not matter and nobody has to follow. Two tricks of three win the hand; equal cards are a trick for nobody, and with as many
// tricks the first one counts. Before playing a card you may raise: one point, two, four, eight. Who does not accept loses the old stake.

import { rank } from './crazyeights.js'

export const GOAL = 12, HAND = 3, MOST = 8
const ORDER = [8, 9, 10, 11, 12, 0, 7, 6]
export const high = c => ORDER.indexOf(rank(c))
// Only the scene's cheering asks for this: no card is worth anything by itself.
export const sum = () => 0

export function deal(first, random = Math.random, points = [0, 0]) {
  const deck = [...Array(52).keys()].filter(c => ORDER.includes(rank(c)))
  for (let i = deck.length - 1; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  return { hands: [deck.splice(0, HAND), deck.splice(0, HAND)], trick: [], won: [], stake: 1, raised: -1, asked: false, points, turn: first, lead: first, first }
}

export const legal = s => (s.asked ? [] : s.hands[s.turn])
export const score = s => s.points
export const tricks = (s, pl) => s.won.filter(w => w === pl).length

/** The player to move may raise, but not twice in a row, and not when the hand decides the game for nobody any more. */
export const mayRaise = s => !s.asked && s.stake < MOST && s.raised !== s.turn && Math.max(...s.points) < GOAL

export const raise = s => ({ ...s, asked: true, raised: s.turn, turn: 1 - s.turn })

/** The answer to a raise: go on for twice as much, or give the hand away. */
export const answer = (s, yes, random = Math.random) => (yes ? { ...s, asked: false, stake: s.stake * 2, turn: 1 - s.turn } : close({ ...s, asked: false }, 1 - s.turn, true, random))

/** The hand is over, `best` (-1: nobody) gets the stake; the other one leads the next. */
function close(s, best, fold, random) {
  const points = s.points.map((p, k) => p + (k === best ? s.stake : 0)), ended = { best, got: s.stake, fold }
  return best >= 0 && points[best] >= GOAL ? { ...s, points, ended } : { ...deal(1 - s.first, random, points), last: s.last, ended }
}

export function play(s, c, random = Math.random) {
  const pl = s.turn, n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), trick: [...s.trick, { pl, c }] }
  if (n.trick.length < 2) return { ...n, turn: 1 - pl }
  const [a, b] = n.trick, w = high(a.c) === high(b.c) ? -1 : high(b.c) > high(a.c) ? b.pl : a.pl
  n.won = [...s.won, w]
  n.last = { trick: n.trick, w }
  n.trick = []
  n.turn = n.lead = w < 0 ? s.lead : w
  const mine = [0, 1].map(p => tricks(n, p))
  if (Math.max(...mine) < 2 && n.hands[0].length) return n
  return close(n, mine[0] === mine[1] ? n.won.find(x => x >= 0) ?? -1 : mine[0] > mine[1] ? 0 : 1, false, random)
}

export const winner = s => { const k = s.points.findIndex(p => p >= GOAL); return k < 0 ? null : k }
