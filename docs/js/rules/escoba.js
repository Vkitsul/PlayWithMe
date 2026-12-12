// Escoba, the Spanish cousin of Scopa, with the same forty cards (rules/scopa.js): a card takes table cards that make fifteen
// together with it. Clearing the table is an escoba, a point. At the end one point each for most cards, most coins, the seven
// of coins and most sevens.

import * as scopa from './scopa.js'

const { SETTEBELLO, suitOf, valueOf } = scopa
export const { GOAL, winner } = scopa
export const need = c => 15 - valueOf(c)

/** A round whose table does not make fifteen by itself. */
export function round(first, random = Math.random) {
  for (;;) {
    const s = scopa.round(first, random)
    if (s.table.reduce((a, c) => a + valueOf(c), 0) !== 15) return s
  }
}

export function options(table, c) {
  const out = [], walk = (k, pick, left) => {
    if (!left) return out.push(pick)
    for (let i = k; i < table.length; i++) if (valueOf(table[i]) <= left) walk(i + 1, [...pick, table[i]], left - valueOf(table[i]))
  }
  walk(0, [], need(c))
  return out
}

export const play = (s, c, take = []) => scopa.play(s, c, take, options)

export function score(s) {
  const points = [...s.scope], why = s.scope.map(n => (n ? [`${n} escoba${n > 1 ? 's' : ''}`] : []))
  for (const [name, f] of [['Cards', () => true], ['Coins', c => suitOf(c) === 0], ['Seven of coins', c => c === SETTEBELLO], ['Sevens', c => valueOf(c) === 7]]) {
    const [a, b] = s.taken.map(t => t.filter(f).length)
    if (a !== b) (points[a > b ? 0 : 1]++, why[a > b ? 0 : 1].push(name))
  }
  return { points, why }
}
