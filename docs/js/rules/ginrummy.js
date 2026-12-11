// Gin Rummy with the forty Italian cards (rules/scopa.js numbers them). Ten cards each, one face up to start the
// discard pile. On your turn draw the top of the stock or of the pile, then throw one card away (not the one you just
// took from the pile). Melds are three or four of a value, or three or more in a row of one suit; the rest is
// deadwood, counted at face value. With 10 or less you may knock: the other then lays what they can on your melds,
// and the lower deadwood scores the difference. No deadwood at all is gin: 25 more, and nothing laid off. If the
// knocker doesn't have less, the other undercuts: the difference and 25. When the stock is down to two, nobody scores.
// First to 50 wins.

import { suitOf, valueOf } from './scopa.js'

export const KNOCK = 10, BONUS = 25, GOAL = 50

export function deal(first, random = Math.random) {
  const deck = [...Array(40).keys()]
  for (let i = deck.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[deck[i], deck[j]] = [deck[j], deck[i]]
  }
  const hands = [deck.splice(0, 10), deck.splice(0, 10)]
  return { stock: deck.slice(1), pile: [deck[0]], hands, turn: first, phase: 'draw', took: null }
}

const isRun = cards => cards.length >= 3 && cards.every(c => suitOf(c) === suitOf(cards[0])) && cards.map(valueOf).sort((a, b) => a - b).every((v, k, all) => !k || v === all[k - 1] + 1)
const isSet = cards => cards.length >= 3 && cards.every(c => valueOf(c) === valueOf(cards[0]))
export const isMeld = cards => isRun(cards) || isSet(cards)
export const points = cards => cards.reduce((s, c) => s + valueOf(c), 0)

/** The melds that leave the least deadwood: { melds, dead, score }. */
export function best(hand) {
  const cards = [...hand].sort((a, b) => a - b)
  let top = { melds: [], dead: cards, score: points(cards) }
  const walk = (left, melds, dead) => {
    if (!left.length) {
      if (points(dead) < top.score) top = { melds, dead, score: points(dead) }
      return
    }
    if (points(dead) >= top.score) return
    const [c, ...rest] = left
    walk(rest, melds, [...dead, c])
    // Every meld with c in it, made from the cards still left.
    const same = rest.filter(x => valueOf(x) === valueOf(c))
    for (let mask = 1; mask < 1 << same.length; mask++) {
      const pick = same.filter((_, k) => mask & (1 << k))
      if (pick.length >= 2) walk(rest.filter(x => !pick.includes(x)), [...melds, [c, ...pick]], dead)
    }
    const run = [c]
    for (let v = valueOf(c) + 1; ; v++) {
      const next = rest.find(x => suitOf(x) === suitOf(c) && valueOf(x) === v)
      if (next === undefined) break
      run.push(next)
      if (run.length >= 3) walk(rest.filter(x => !run.includes(x)), [...melds, [...run]], dead)
    }
  }
  walk(cards, [], [])
  return top
}

/** Draw from 'stock' or 'pile'. */
export function draw(s, from) {
  if (s.phase !== 'draw') throw new Error('not drawing now')
  const pl = s.turn, stock = [...s.stock], pile = [...s.pile]
  const c = from === 'pile' ? pile.pop() : stock.shift()
  if (c === undefined) throw new Error('empty')
  return { ...s, stock, pile, hands: s.hands.map((h, p) => (p === pl ? [...h, c] : h)), phase: 'discard', took: from === 'pile' ? c : null }
}

/** Throw card c away; the hand ends in a draw when the stock is down to two. */
export function discard(s, c) {
  const pl = s.turn
  if (s.phase !== 'discard' || !s.hands[pl].includes(c) || c === s.took) throw new Error('cannot discard that')
  const n = { ...s, pile: [...s.pile, c], hands: s.hands.map((h, p) => (p === pl ? h.filter(x => x !== c) : h)), took: null }
  if (n.stock.length <= 2) return { ...n, phase: 'over', result: { pl: null, points: 0, why: 'stock' } }
  return { ...n, phase: best(n.hands[pl]).score <= KNOCK ? 'knock' : 'draw', turn: best(n.hands[pl]).score <= KNOCK ? pl : 1 - pl }
}

/** After a discard with 10 or less: knock now, or play on. */
export function decide(s, knock) {
  if (s.phase !== 'knock') throw new Error('no knock to decide')
  if (!knock) return { ...s, phase: 'draw', turn: 1 - s.turn }
  const k = s.turn, mine = best(s.hands[k]), theirs = best(s.hands[1 - k])
  let dead = theirs.dead
  if (mine.score > 0) {
    // The other lays their deadwood on the knocker's melds while any card fits.
    const melds = mine.melds.map(m => [...m])
    for (let again = true; again; ) {
      again = false
      for (const c of dead) {
        const m = melds.find(m => isMeld([...m, c]))
        if (m) { m.push(c); dead = dead.filter(x => x !== c); again = true; break }
      }
    }
  }
  const a = mine.score, b = points(dead)
  const result = a === 0 ? { pl: k, points: b + BONUS, why: 'gin' } : a < b ? { pl: k, points: b - a, why: 'knock' } : { pl: 1 - k, points: a - b + BONUS, why: 'undercut' }
  return { ...s, phase: 'over', result, knocker: k }
}
