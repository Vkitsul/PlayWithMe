// Factor Chain, a classroom number game: the numbers 1 to 30 are on the table. In turn, take a number that divides the
// last one taken or that it divides. The first number must be even, or a big prime would win at once. No number left
// to take on your turn and you lose.

export const N = 30

export const initial = turn => ({ left: Array.from({ length: N }, (_, i) => i + 1), last: null, turn })

export const moves = s => s.left.filter(n => (s.last === null ? n % 2 === 0 : n % s.last === 0 || s.last % n === 0))

export const play = (s, n) => ({ left: s.left.filter(x => x !== n), last: n, turn: 1 - s.turn })

/** The player to move loses when there is nothing to take. */
export const winner = s => (moves(s).length ? null : 1 - s.turn)
