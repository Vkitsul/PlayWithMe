// Daldøs, the old Danish game of two fleets, here with ten men each on three rows of ten. The men sleep in their own row; only a one wakes a man,
// and that step is his first. Then he sails to the end of the row, back through the middle, down the enemy's row and round and round again.
// Two four-sided dice, one man for each; a double throws again. Land on an enemy to take him, never on your own. Take GOAL men to win.

export const L = 10, SIZE = 3 * L, GOAL = 7

/** The place d steps on from square i. Blue's row is 0 to 9 from the left, the middle 10 to 19, Red's 20 to 29; Red sees it turned round. */
export function sail(pl, i, d) {
  if (pl) return SIZE - 1 - sail(0, SIZE - 1 - i, d)
  for (; d > 0; d--) {
    const row = Math.floor(i / L), x = i % L
    i = row === 1 ? (x ? i - 1 : 2 * L) : x < L - 1 ? i + 1 : L + L - 1
  }
  return i
}

export function initial(turn = 0) {
  return { board: Array.from({ length: SIZE }, (_, i) => (i < L ? { pl: 0, up: false } : i >= 2 * L ? { pl: 1, up: false } : -1)), turn, dice: null, again: false, took: [0, 0] }
}

export const throwDice = (random = Math.random) => [1 + Math.floor(random() * 4), 1 + Math.floor(random() * 4)]

/** A throw; with nothing to do for it the turn is over at once (`idle`). */
export const roll = (s, dice) => settle({ ...s, dice, again: dice[0] === dice[1], idle: false })

export function moves(s) {
  if (!s.dice) return []
  return [...new Set(s.dice)].flatMap(die => s.board.flatMap((v, from) => {
    if (v.pl !== s.turn || (!v.up && die !== 1)) return []
    const to = sail(s.turn, from, die)
    return s.board[to].pl === s.turn ? [] : [{ from, to, die }]
  }))
}

function settle(s) {
  if (s.dice.length && moves(s).length) return s
  return { ...s, dice: null, idle: s.dice.length > 0, turn: s.again ? s.turn : 1 - s.turn, again: false }
}

export function play(s, m) {
  const board = [...s.board], took = [...s.took], dice = [...s.dice]
  if (board[m.to] !== -1) took[s.turn]++
  board[m.to] = { pl: s.turn, up: true }
  board[m.from] = -1
  dice.splice(dice.indexOf(m.die), 1)
  return settle({ ...s, board, took, dice, idle: false })
}

export const winner = s => (s.took[0] >= GOAL ? 0 : s.took[1] >= GOAL ? 1 : null)
