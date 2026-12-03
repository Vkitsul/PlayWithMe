// The Royal Game of Ur: five pieces each race along twenty squares. Four pyramid dice (0 to 4). Rosettes throw again,
// and the one in the shared lane is safe. Leaving the board needs the exact throw.

export const PIECES = 5, HOME = 0, OFF = 15
/** Places 5 to 12 are shared; 1-4 and 13-14 are private. */
export const shared = at => at >= 5 && at <= 12
export const ROSETTES = [4, 8, 14], SAFE = 8

export const initial = (turn = 0) => ({ turn, pos: [0, 1].map(() => Array(PIECES).fill(HOME)) })

/** Four pyramid dice, each with two marked corners out of four. */
export const toss = (random = Math.random) => Array.from({ length: 4 }, () => (random() < 0.5 ? 1 : 0))

/** Legal moves for the side to play: pieces at the same place count once. */
export function moves(s, roll) {
  if (!roll) return []
  const mine = s.pos[s.turn], theirs = s.pos[1 - s.turn], out = []
  mine.forEach((at, piece) => {
    const to = at + roll
    if (at === OFF || to > OFF || out.some(m => m.from === at)) return
    if (to !== OFF && mine.includes(to)) return
    if (to === SAFE && theirs.includes(SAFE)) return
    out.push({ piece, from: at, to })
  })
  return out
}

/** Plays a move: the new state, the enemy piece sent home (or null) and whether the same side throws again. */
export function play(s, m) {
  const pos = s.pos.map(p => [...p]), foe = 1 - s.turn
  pos[s.turn][m.piece] = m.to
  let hit = null
  if (shared(m.to)) {
    const i = pos[foe].indexOf(m.to)
    if (i >= 0) {
      pos[foe][i] = HOME
      hit = i
    }
  }
  const again = ROSETTES.includes(m.to)
  return { state: { turn: again ? s.turn : foe, pos }, hit, again }
}

export const pass = s => ({ ...s, turn: 1 - s.turn })
export const winner = s => { const i = s.pos.findIndex(p => p.every(at => at === OFF)); return i < 0 ? null : i }
