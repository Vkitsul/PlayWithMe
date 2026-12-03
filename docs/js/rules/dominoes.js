// Dominoes, the draw game with a double-six set: match an open end of the line; whoever is stuck draws. The first to
// run out of tiles wins; when nobody can move, the fewer pips win.

export const HAND = 7

/** The 28 tiles, [low, high]. */
export const tiles = () => {
  const all = []
  for (let a = 0; a <= 6; a++) for (let b = a; b <= 6; b++) all.push([a, b])
  return all
}

export const pips = hand => hand.reduce((n, [a, b]) => n + a + b, 0)

/** A shuffled game; whoever has the highest double (or the heaviest tile) starts. */
export function deal(random = Math.random) {
  const all = tiles()
  for (let i = all.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[all[i], all[j]] = [all[j], all[i]]
  }
  const hands = [all.splice(0, HAND), all.splice(0, HAND)]
  const best = hand => Math.max(...hand.map(([a, b]) => (a === b ? 100 + a : a + b + b / 10)))
  return { hands, stock: all, line: [], ends: [null, null], turn: best(hands[0]) >= best(hands[1]) ? 0 : 1, over: false, won: null }
}

/** On which ends a tile fits: 0 the left one, 1 the right one. An empty line takes anything. */
export function fits(s, tile) {
  if (!s.line.length) return [1]
  return [0, 1].filter(e => tile.includes(s.ends[e]))
}

export const stuck = (s, pl = s.turn) => !s.hands[pl].some(t => fits(s, t).length)

/** Plays tile number i of the hand on an end. Returns the placed tile, with its inner and outer number. */
export function play(s, i, end) {
  const pl = s.turn, tile = s.hands[pl][i]
  if (s.over || !tile || !fits(s, tile).includes(end)) return null
  s.hands[pl].splice(i, 1)
  let put
  if (!s.line.length) {
    put = { end: 1, inner: tile[0], outer: tile[1], pl }
    s.ends = [tile[0], tile[1]]
  } else {
    const inner = s.ends[end], outer = tile[0] === inner ? tile[1] : tile[0]
    put = { end, inner, outer, pl }
    s.ends[end] = outer
  }
  s.line.push(put)
  if (!s.hands[pl].length) {
    s.over = true
    s.won = pl
  } else pass(s)
  return put
}

/** Takes a tile from the stock; only when stuck. */
export function draw(s) {
  if (s.over || !s.stock.length || !stuck(s)) return null
  const tile = s.stock.pop()
  s.hands[s.turn].push(tile)
  return tile
}

/** The turn goes over, and stops the game if nobody can do anything. */
export function pass(s) {
  s.turn ^= 1
  if (s.stock.length || !stuck(s, 0) || !stuck(s, 1)) return
  const [a, b] = s.hands.map(pips)
  s.over = true
  s.won = a === b ? null : a < b ? 0 : 1
}
