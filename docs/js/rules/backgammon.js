// Backgammon without the doubling cube. Points are 0 to 23 as seen by Blue, whose home is 0 to 5 and who moves
// down; Red's home is 18 to 23 and they move up. `pts` holds the number of checkers: positive for Blue,
// negative for Red. As many dice as possible must be played, and the bigger one if only one can be.

export const BAR = 'bar', OFF = 'off'

export function initial(turn = 0) {
  const pts = Array(24).fill(0)
  for (const [i, n] of [[23, 2], [12, 5], [7, 3], [5, 5]]) {
    pts[i] = n
    pts[23 - i] = -n
  }
  return { pts, bar: [0, 0], off: [0, 0], turn, dice: [] }
}

export const roll = (rand = Math.random) => {
  const a = 1 + Math.floor(rand() * 6), b = 1 + Math.floor(rand() * 6)
  return a === b ? [a, a, a, a] : [a, b]
}

const sign = pl => (pl === 0 ? 1 : -1)
/** Checkers `pl` has on point `i`. */
export const count = (s, i, pl) => Math.max(0, s.pts[i] * sign(pl))
/** How many steps point `i` is from being borne off by `pl`. */
const pips = (i, pl) => (pl === 0 ? i + 1 : 24 - i)
const pointAt = (p, pl) => (pl === 0 ? p - 1 : 24 - p)

/** Every checker of `pl` is in their home. */
export function canBearOff(s, pl) {
  if (s.bar[pl]) return false
  for (let i = 0; i < 24; i++) if (count(s, i, pl) && pips(i, pl) > 6) return false
  return true
}

/** Moves with one die, ignoring whether the other dice can still be played: [{ from, to, die }]. */
export function single(s, die) {
  const pl = s.turn, out = []
  const open = i => s.pts[i] * sign(pl) >= -1
  if (s.bar[pl]) {
    const to = pointAt(25 - die, pl)
    return open(to) ? [{ from: BAR, to, die }] : []
  }
  const home = canBearOff(s, pl)
  for (let i = 0; i < 24; i++) {
    if (!count(s, i, pl)) continue
    const left = pips(i, pl) - die
    if (left > 0) {
      const to = pointAt(left, pl)
      if (open(to)) out.push({ from: i, to, die })
    } else if (home && (left === 0 || !behind(s, pl, pips(i, pl)))) out.push({ from: i, to: OFF, die })
  }
  return out
}

/** Whether `pl` has a checker further away than `p` steps. */
function behind(s, pl, p) {
  for (let i = 0; i < 24; i++) if (count(s, i, pl) && pips(i, pl) > p) return true
  return false
}

/** Plays a move and uses up its die. Returns a new state; `hit` tells whether an enemy checker was hit. */
export function play(s, { from, to, die }) {
  const pl = s.turn, k = sign(pl)
  const n = { pts: [...s.pts], bar: [...s.bar], off: [...s.off], turn: pl, dice: [...s.dice], hit: false }
  n.dice.splice(n.dice.indexOf(die), 1)
  if (from === BAR) n.bar[pl]--
  else n.pts[from] -= k
  if (to === OFF) n.off[pl]++
  else {
    if (n.pts[to] === -k) {
      n.pts[to] = 0
      n.bar[1 - pl]++
      n.hit = true
    }
    n.pts[to] += k
  }
  return n
}

/** The most dice that can be played from here. */
function depth(s) {
  let best = 0
  for (const die of new Set(s.dice)) for (const m of single(s, die)) {
    best = Math.max(best, 1 + depth(play(s, m)))
    if (best === s.dice.length) return best
  }
  return best
}

/** Legal moves right now. */
export function moves(s) {
  const all = [...new Set(s.dice)].flatMap(die => single(s, die).map(m => ({ ...m, left: 1 + depth(play(s, m)) })))
  const best = Math.max(0, ...all.map(m => m.left))
  let ok = all.filter(m => m.left === best)
  if (best === 1 && s.dice.length === 2) {
    const big = Math.max(...ok.map(m => m.die))
    ok = ok.filter(m => m.die === big)
  }
  return ok.map(({ from, to, die }) => ({ from, to, die }))
}

export const winner = s => (s.off[0] === 15 ? 0 : s.off[1] === 15 ? 1 : null)
