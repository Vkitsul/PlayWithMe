// Cribbage for two, once round the board (61 points). Six cards each, two of them go to the crib, the extra hand of the dealer. A card
// is cut; a jack there is two for the dealer. Then cards are laid by turns up to 31 (Play), and at the end the hands are counted.

import { rank, suit } from './crazyeights.js'

export const GOAL = 61
export const value = c => Math.min(10, rank(c) + 1)
const total = list => list.reduce((s, c) => s + value(c), 0)
const inRow = list => { const r = list.map(rank).sort((a, b) => a - b); return r.every((v, i) => !i || v === r[i - 1] + 1) }

export function deal(dealer, random = Math.random, points = [0, 0]) {
  const deck = [...Array(52).keys()]
  for (let i = 51; i > 0; i--) { const j = Math.floor(random() * (i + 1));[deck[i], deck[j]] = [deck[j], deck[i]] }
  const hand = k => deck.slice(k, k + 6).sort((a, b) => rank(a) - rank(b))
  return { hands: [hand(0), hand(6)], kept: [[], []], crib: [], cut: deck[12], run: [], count: 0, last: null, phase: 'crib', dealer, turn: 1 - dealer, points, news: [] }
}

/** Points for the card just laid: 15 and 31, pairs, and runs in any order. */
export function laid(run) {
  const why = [], n = total(run)
  if (n === 15) why.push(['Fifteen', 2])
  if (n === 31) why.push(['Thirty-one', 2])
  let same = 1
  while (same < run.length && rank(run.at(-1 - same)) === rank(run.at(-1))) same++
  if (same > 1) why.push([['Pair', 'Three alike', 'Four alike'][same - 2], same * (same - 1)])
  for (let k = run.length; k > 2; k--) if (inRow(run.slice(-k))) { why.push([`Run of ${k}`, k]); break }
  return why
}

/** Points in a hand of four with the cut card: [name, points] pairs. */
export function worth(four, cut, crib = false) {
  const five = [...four, cut], why = []
  let fifteens = 0, pairs = 0, run = 0, ways = 0
  for (let m = 1; m < 32; m++) {
    const set = five.filter((_, i) => m & (1 << i))
    if (total(set) === 15) fifteens += 2
    if (set.length === 2 && rank(set[0]) === rank(set[1])) pairs += 2
    if (set.length > 2 && inRow(set)) { if (set.length > run) { run = set.length; ways = 0 } if (set.length === run) ways++ }
  }
  if (fifteens) why.push(['fifteens', fifteens])
  if (pairs) why.push(['pairs', pairs])
  if (run) why.push([ways > 1 ? 'runs' : 'run', run * ways])
  if (four.every(c => suit(c) === suit(four[0]))) { if (suit(cut) === suit(four[0])) why.push(['flush', 5]); else if (!crib) why.push(['flush', 4]) }
  if (four.some(c => rank(c) === 10 && suit(c) === suit(cut))) why.push(['his nobs', 1])
  return why
}

export const winner = s => { const k = s.points.findIndex(p => p >= GOAL); return k < 0 ? null : k }

/** Whoever reaches the goal first has won, so nobody scores after that. */
const add = (n, pl, why) => {
  for (const [name, p] of why) if (winner(n) === null) { n.points[pl] += p; n.news.push({ pl, name, p }) }
}

export const legal = s => (s.phase === 'crib' ? s.hands[s.turn] : s.phase === 'play' ? s.hands[s.turn].filter(c => value(c) + s.count <= 31) : [])

export function play(s, c) {
  const pl = s.turn, n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), points: [...s.points], news: [] }
  if (s.phase === 'crib') {
    n.crib = [...s.crib, c]
    if (n.hands[pl].length > 4) return n
    if (n.crib.length < 4) return { ...n, turn: 1 - pl }
    Object.assign(n, { phase: 'play', turn: 1 - s.dealer, kept: n.hands })
    if (rank(n.cut) === 10) add(n, s.dealer, [['His heels', 2]])
    return n
  }
  n.run = [...s.run, c]
  n.count = s.count + value(c)
  n.last = { pl, c }
  add(n, pl, laid(n.run))
  const can = p => n.hands[p].some(x => value(x) + n.count <= 31), stop = () => Object.assign(n, { run: [], count: 0 }), next = () => (n.hands[1 - pl].length ? 1 - pl : pl)
  if (!n.hands.flat().length) {
    if (n.count < 31) add(n, pl, [['Last card', 1]])
    return { ...n, phase: 'show', shown: 0 }
  }
  if (can(1 - pl)) n.turn = 1 - pl
  else if (!can(pl)) {
    if (n.count < 31) add(n, pl, [['Go', 1]])
    stop()
    n.turn = next()
  }
  return n
}

/** Count the next hand: the dealer's opponent, the dealer, the crib. `tally` is what there was to see. */
export function show(s) {
  const pl = s.shown ? s.dealer : 1 - s.dealer, four = s.shown === 2 ? s.crib : s.kept[pl], n = { ...s, points: [...s.points], news: [], shown: s.shown + 1 }, why = worth(four, s.cut, s.shown === 2)
  n.tally = { pl, four, crib: s.shown === 2, why, sum: why.reduce((t, [, p]) => t + p, 0) }
  add(n, pl, why)
  return n
}
