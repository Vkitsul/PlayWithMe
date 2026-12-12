// Trap the Cat: a cat in the middle of a garden of hexagons. The trapper puts a bush on any free place, then the cat walks to
// a free place next to it. At the edge the cat is away; with nowhere to go it is caught. Then both change sides in the same
// garden. The better cat wins: one that got away, sooner is better, or else the one that held out longer.

export const N = 9, START = 40, BUSHES = 18

/** Places next to i; odd rows stand half a place to the right. */
export function next(i) {
  const r = Math.floor(i / N), c = i % N, s = r % 2
  return [[r, c - 1], [r, c + 1], [r - 1, c - 1 + s], [r - 1, c + s], [r + 1, c - 1 + s], [r + 1, c + s]].filter(([y, x]) => y >= 0 && x >= 0 && y < N && x < N).map(([y, x]) => y * N + x)
}

export const edge = i => next(i).length < 6

export const initial = (trapper, random = Math.random) => {
  const first = [...Array(N * N).keys()].filter(i => i !== START).sort(() => random() - 0.5).slice(0, BUSHES)
  return { cat: START, bushes: first, first, catIs: 1 - trapper, turn: trapper, steps: 0, score: [null, null] }
}

/** Where the player to move may tap. */
export const moves = s => (s.turn === s.catIs ? next(s.cat) : [...Array(N * N).keys()].filter(i => i !== s.cat)).filter(i => !s.bushes.includes(i))

export function play(s, i) {
  const walk = s.turn === s.catIs, n = walk ? { ...s, cat: i, steps: s.steps + 1, turn: 1 - s.turn } : { ...s, bushes: [...s.bushes, i], turn: 1 - s.turn }
  const away = walk && edge(i), caught = !walk && !moves(n).length
  if (!away && !caught) return n
  const score = n.score.map((v, p) => (p === n.catIs ? (away ? 1000 - n.steps : n.steps) : v))
  // Second half: the trapper becomes the cat, with the first bushes only.
  return score.includes(null) ? { ...n, score, cat: START, bushes: s.first, catIs: 1 - n.catIs, turn: n.catIs, steps: 0, away } : { ...n, score, away, done: true }
}

export const winner = s => (!s.done ? null : s.score[0] === s.score[1] ? -1 : s.score[0] > s.score[1] ? 0 : 1)
