// Dice Push, an original dice game: six lanes, one per die face, each with a token starting in the middle.
// On your turn roll six dice, pick one face and set all its dice aside: that lane's token moves one step
// towards your opponent for each. Then stop and keep the moves, or roll the dice you have left, where only
// a face you have not used this turn counts. A roll with nothing to pick loses the whole turn's moves.
// A token pushed to the far end wins its lane for good; three lanes win the game.

// The starter's first turn has four dice: with six they would win about 60% of the games.
export const DICE = 6, FIRST = 4, END = 4, LANES_TO_WIN = 3

export const initial = (turn = 0) => ({
  marks: Array(6).fill(0), owner: Array(6).fill(null), turn, used: [], pending: Array(6).fill(0), dice: FIRST,
})

export const roll = (n, rand = Math.random) => Array.from({ length: n }, () => 1 + Math.floor(rand() * 6))

/** Faces in `values` that may be picked now. */
export const usable = (s, values) => [1, 2, 3, 4, 5, 6].filter(f => values.includes(f) && s.owner[f - 1] === null && !s.used.includes(f))

const dir = pl => (pl === 0 ? 1 : -1)

/** Where a lane's token stands with this turn's moves: positive is towards player 1, capped at the ends. */
export const standing = (s, lane) => Math.max(-END, Math.min(END, s.marks[lane] + dir(s.turn) * s.pending[lane]))

export function pick(s, face, values) {
  const n = values.filter(v => v === face).length
  return { ...s, used: [...s.used, face], pending: s.pending.map((p, k) => (k === face - 1 ? n : p)), dice: s.dice - n }
}

const pass = s => ({ ...s, turn: 1 - s.turn, used: [], pending: Array(6).fill(0), dice: DICE })

/** Keeps this turn's moves and passes the turn. */
export function bank(s) {
  const marks = s.marks.map((_, k) => standing(s, k))
  return pass({ ...s, marks, owner: s.owner.map((o, k) => o ?? (marks[k] === END ? 0 : marks[k] === -END ? 1 : null)) })
}

/** Loses this turn's moves and passes the turn. */
export const bust = s => pass(s)

export const lanes = (s, pl) => s.owner.filter(o => o === pl).length
export const winner = s => [0, 1].find(pl => lanes(s, pl) >= LANES_TO_WIN) ?? null
