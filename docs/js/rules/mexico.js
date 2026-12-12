// Mexico, a pub game with two dice. Read the higher die first: 6 and 3 are 63. Doubles beat every other throw, and 21, the
// Mexico, beats everything. Who starts the round throws up to three times and the last throw counts; the other may throw as
// often as that, not more. The lower throw loses a life, two lives against a Mexico. Five lives each.

export const LIVES = 5, MOST = 3

/** The throw as it is read, 32 to 65, doubles as 100 and more, a Mexico as 1000. */
export function worth([a, b]) {
  const [hi, lo] = a > b ? [a, b] : [b, a]
  return hi === 2 && lo === 1 ? 1000 : hi === lo ? hi * 100 : hi * 10 + lo
}

export const read = d => { const w = worth(d); return w === 1000 ? 'Mexico!' : w >= 100 ? `Double ${w / 100}` : `${w}` }

export const initial = first => ({ lives: [LIVES, LIVES], first, turn: first, throws: 0, most: MOST, dice: null, kept: [null, null], loser: null })

export const canThrow = s => s.loser === null && s.throws < s.most
export const toss = (s, dice) => ({ ...s, dice, throws: s.throws + 1 })

/** The throw counts. After the second player's the round is settled: `loser` is 0, 1, or -1 for a tie, `cost` the lives. */
export function keep(s) {
  const kept = s.kept.map((k, p) => (p === s.turn ? s.dice : k))
  if (s.turn === s.first) return { ...s, kept, turn: 1 - s.turn, most: s.throws, throws: 0, dice: null }
  const [a, b] = kept.map(worth), loser = a === b ? -1 : a < b ? 0 : 1, cost = loser < 0 ? 0 : Math.max(a, b) === 1000 ? 2 : 1
  return { ...s, kept, loser, cost, lives: s.lives.map((l, p) => (p === loser ? Math.max(0, l - cost) : l)) }
}

/** The next round; the loser starts, after a tie the other one. */
export const next = s => ({ ...initial(s.loser < 0 ? 1 - s.first : s.loser), lives: s.lives })
export const winner = s => (s.lives[0] ? (s.lives[1] ? null : 0) : 1)
