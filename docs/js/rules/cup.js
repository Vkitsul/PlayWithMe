// The Cup: random games in a row, first to `target` wins. Draws give no point. No game repeats until
// every game of the pool has been played.

export function create(target, pool, rand = Math.random) {
  return { target, pool, rand, left: [], score: [0, 0], round: 0, champion: null }
}

/** Draws the next game. Mutates. */
export function next(cup) {
  if (!cup.left.length) cup.left = [...cup.pool]
  cup.round++
  return cup.left.splice(Math.floor(cup.rand() * cup.left.length), 1)[0]
}

/** Records a round (`winner` is a player, or null for a draw). Returns the champion, or null. Mutates. */
export function result(cup, winner) {
  if (winner !== null) cup.score[winner]++
  cup.champion = cup.score.findIndex(s => s >= cup.target)
  if (cup.champion < 0) cup.champion = null
  return cup.champion
}
