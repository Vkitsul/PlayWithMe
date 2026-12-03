// Color Flood: both start from opposite corners of a patchwork. On your turn pick a color: your land takes it and
// swallows every square of that color that touches it. You cannot pick your own color or the other player's.

export const COLS = 11, ROWS = 11, SIZE = COLS * ROWS, COLORS = 6, HOME = [(ROWS - 1) * COLS, COLS - 1]

export const near = i => {
  const x = i % COLS, y = Math.floor(i / COLS), out = []
  if (x) out.push(i - 1)
  if (x < COLS - 1) out.push(i + 1)
  if (y) out.push(i - COLS)
  if (y < ROWS - 1) out.push(i + COLS)
  return out
}

/** The color the opposite square gets: the two halves are the same patchwork turned around. */
export const mirror = c => COLORS - 1 - c

export function create(random = Math.random) {
  const grid = Array(SIZE)
  for (let i = 0; i < (SIZE - 1) / 2; i++) {
    grid[i] = Math.floor(random() * COLORS)
    grid[SIZE - 1 - i] = mirror(grid[i])
  }
  // An odd square in the middle, so that full boards have a winner.
  grid[(SIZE - 1) / 2] = Math.floor(random() * COLORS)
  // The squares around the homes differ from them, so that nobody starts ahead.
  for (const h of HOME.slice(1)) for (const n of near(h)) while (grid[n] === grid[h]) {
    grid[n] = Math.floor(random() * COLORS)
    grid[SIZE - 1 - n] = mirror(grid[n])
  }
  const owner = Array(SIZE).fill(null)
  HOME.forEach((h, pl) => (owner[h] = pl))
  return { grid, owner, turn: 0, over: false, won: null }
}

export const color = (s, pl) => s.grid[HOME[pl]]
export const count = (s, pl) => s.owner.filter(o => o === pl).length
export const allowed = (s, c) => c !== color(s, 0) && c !== color(s, 1)

/** The squares a color would bring, in the order they are reached, with the distance. */
export function gain(s, pl, c) {
  const dist = new Map()
  s.owner.forEach((o, i) => o === pl && dist.set(i, 0))
  for (const i of dist.keys()) for (const j of near(i)) {
    if (!dist.has(j) && s.owner[j] === null && s.grid[j] === c) dist.set(j, dist.get(i) + 1)
  }
  return [...dist].filter(([i]) => s.owner[i] !== pl)
}

export function play(s, c) {
  if (s.over || !allowed(s, c)) return null
  const pl = s.turn, got = gain(s, pl, c)
  for (const [i] of got) s.owner[i] = pl
  s.owner.forEach((o, i) => o === pl && (s.grid[i] = c))
  s.dry = got.length ? 0 : (s.dry ?? 0) + 1
  s.turn ^= 1
  const n = [count(s, 0), count(s, 1)]
  if (n[0] + n[1] === SIZE || Math.max(...n) > SIZE / 2 || s.dry >= 12) {
    s.over = true
    s.won = n[0] === n[1] ? null : n[0] > n[1] ? 0 : 1
  }
  return got
}
