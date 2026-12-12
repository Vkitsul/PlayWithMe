// Scopa, the Italian card game for two. Forty cards: four suits (coins, cups, swords, clubs) of values 1 to 10.
// Each player gets three cards, four go face up on the table. Play a card: if a table card has the same value you must
// take it; otherwise you may take table cards that add up to it; otherwise it stays on the table. Taking every card
// on the table is a scopa, worth a point (not on the very last play). New hands of three come until the deck runs
// out; whatever is left on the table goes to the last player who took. Then: most cards, most coins, the seven of
// coins (settebello) and the best primiera score a point each. First to 11 wins.

export const SUITS = ['coins', 'cups', 'swords', 'clubs'], GOAL = 11
export const card = (suit, value) => suit * 10 + value - 1
export const suitOf = c => Math.floor(c / 10)
export const valueOf = c => (c % 10) + 1
export const SETTEBELLO = card(0, 7)

const shuffle = (a, random) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** A new round; `first` plays first. A table with three or more kings is dealt again. */
export function round(first, random = Math.random) {
  for (;;) {
    const deck = shuffle([...Array(40).keys()], random)
    const table = deck.splice(0, 4)
    if (table.filter(c => valueOf(c) === 10).length >= 3) continue
    return { deck, table, hands: [deck.splice(0, 3), deck.splice(0, 3)], taken: [[], []], scope: [0, 0], turn: first, last: null }
  }
}

/** The ways card `c` can take from the table: lists of table cards. A same-value card must be taken on its own. */
export function options(table, c) {
  const v = valueOf(c), same = table.filter(t => valueOf(t) === v)
  if (same.length) return same.map(t => [t])
  const out = []
  const walk = (k, pick, sum) => {
    if (sum === v && pick.length > 1) return out.push(pick)
    for (let i = k; i < table.length; i++) if (sum + valueOf(table[i]) <= v) walk(i + 1, [...pick, table[i]], sum + valueOf(table[i]))
  }
  walk(0, [], 0)
  return out
}

/** The sum that the table cards taken by `c` add up to. */
export const need = valueOf

/** Play card `c` from the player's hand, taking `take` (one of ways(), or [] when there are none). */
export function play(s, c, take = [], ways = options) {
  const pl = s.turn, opts = ways(s.table, c)
  if (!s.hands[pl].includes(c)) throw new Error('not in hand')
  if (opts.length ? !opts.some(o => o.length === take.length && o.every(t => take.includes(t))) : take.length) throw new Error('bad take')
  const n = { ...s, hands: s.hands.map(h => h.filter(x => x !== c)), taken: s.taken.map(t => [...t]), scope: [...s.scope], table: s.table.filter(t => !take.includes(t)), turn: 1 - pl, deck: [...s.deck] }
  if (take.length) {
    n.taken[pl].push(c, ...take)
    n.last = pl
    const final = !n.deck.length && !n.hands[0].length && !n.hands[1].length
    if (!n.table.length && !final) n.scope[pl]++
  } else n.table.push(c)
  if (!n.hands[0].length && !n.hands[1].length) {
    if (n.deck.length) n.hands = [n.deck.splice(0, 3), n.deck.splice(0, 3)]
    else {
      // The round is over: the table goes to the last taker.
      if (n.last !== null) n.taken[n.last].push(...n.table)
      n.table = []
      n.done = true
    }
  }
  return n
}

const PRIME = { 7: 21, 6: 18, 1: 16, 5: 15, 4: 14, 3: 13, 2: 12, 8: 10, 9: 10, 10: 10 }
/** Primiera: the best card of each suit, added up. */
export const primiera = cards => SUITS.reduce((sum, _, k) => sum + Math.max(0, ...cards.filter(c => suitOf(c) === k).map(c => PRIME[valueOf(c)])), 0)

/** Points from a finished round: { points: [a, b], why: [[...], [...]] }. */
export function score(s) {
  const points = [...s.scope], why = [s.scope.map(n => (n ? [`${n} scop${n > 1 ? 'e' : 'a'}`] : [])), null][0]
  const award = (a, b, name) => {
    if (a === b) return
    const w = a > b ? 0 : 1
    points[w]++
    why[w].push(name)
  }
  const [x, y] = s.taken
  award(x.length, y.length, 'Cards')
  award(x.filter(c => suitOf(c) === 0).length, y.filter(c => suitOf(c) === 0).length, 'Coins')
  award(x.includes(SETTEBELLO) ? 1 : 0, y.includes(SETTEBELLO) ? 1 : 0, 'Settebello')
  award(primiera(x), primiera(y), 'Primiera')
  return { points, why }
}

/** After a round, the winner if someone reached the goal and leads, otherwise null (a tie at the top plays on). */
export const winner = total => (Math.max(...total) >= GOAL && total[0] !== total[1] ? (total[0] > total[1] ? 0 : 1) : null)
