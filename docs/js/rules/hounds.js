// Hare and Hounds, a hunt game played in Europe since the Middle Ages: three hounds against one hare on eleven points.
// Hounds never step back; the hare goes anywhere. The hounds win by leaving the hare no move, the hare by slipping past.

export const SIZE = 11, PATIENCE = 10
/** Point 0 is the hounds' end, 10 the hare's; between them three rows (1 to 3) of three. */
export const row = i => (i === 0 ? 0 : i === 10 ? 4 : Math.floor((i - 1) / 3) + 1)
export const col = i => (i === 0 || i === 10 ? 1 : (i - 1) % 3)

/** Which points are joined. The slanted lines all meet in the middle (5). */
export const LINKS = Array.from({ length: SIZE }, (_, i) => Array.from({ length: SIZE }, (_, j) => j).filter(j => {
  if (i === j) return false
  const dr = Math.abs(row(i) - row(j)), dc = Math.abs(col(i) - col(j))
  if (dr > 1) return false
  if ([i, j].some(k => k === 0 || k === 10)) return dr === 1
  return dr + dc === 1 || (dr === 1 && dc === 1 && (i === 5 || j === 5))
}))

export function create() { return { hounds: [0, 1, 3], hare: 10, turn: 'h', still: 0, over: false, won: null, why: null } }

/** Moves as {from, to}; the hounds ('h') and the hare ('r') take turns. */
export function moves(s) {
  if (s.over) return []
  const free = j => j !== s.hare && !s.hounds.includes(j)
  if (s.turn === 'r') return LINKS[s.hare].filter(free).map(to => ({ from: s.hare, to }))
  return s.hounds.flatMap(from => LINKS[from].filter(j => free(j) && row(j) >= row(from)).map(to => ({ from, to })))
}

export function play(s, m) {
  const end = (won, why) => Object.assign(s, { over: true, won, why })
  if (s.turn === 'r') s.hare = m.to
  else {
    s.hounds[s.hounds.indexOf(m.from)] = m.to
    // Hounds that only shuffle sideways lose patience.
    s.still = row(m.to) > row(m.from) ? 0 : s.still + 1
  }
  s.turn = s.turn === 'r' ? 'h' : 'r'
  if (s.hounds.every(h => row(h) >= row(s.hare))) end('r', 'past')
  else if (s.still >= PATIENCE) end('r', 'stall')
  else if (!moves(s).length) s.turn === 'r' ? end('h', 'trapped') : end('r', 'stuck')
}
