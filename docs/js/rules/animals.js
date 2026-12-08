// Animal Chess (Dou Shou Qi), the traditional Chinese game, on 7 by 9. Each side has eight animals ranked rat 1 up to
// elephant 8. Animals step one square up, down or sideways and take enemy animals of equal or lower rank, except the
// rat, which takes the elephant (but not straight out of the water). Only the rat swims in the two lakes; the lion
// and the tiger leap over a lake unless a rat is swimming in the way. An animal on an enemy trap can be taken by
// anything. Nobody may enter their own den: walk into the enemy's den, or take all their animals, to win. Sixty
// moves in a row without a capture is a draw.

export const COLS = 7, ROWS = 9, SIZE = COLS * ROWS, QUIET = 100
export const NAMES = ['', 'Rat', 'Cat', 'Dog', 'Wolf', 'Leopard', 'Tiger', 'Lion', 'Elephant']

/** Blue (0) plays up from the bottom rows, Red (1) down from the top. */
export const DEN = [8 * COLS + 3, 3]
export const TRAPS = [[8 * COLS + 2, 8 * COLS + 4, 7 * COLS + 3], [2, 4, COLS + 3]]
const WATER = new Set([3, 4, 5].flatMap(r => [1, 2, 4, 5].map(c => r * COLS + c)))
export const isWater = i => WATER.has(i)

/** Red's start, by rank, as [col, row]; Blue's is the same turned half round. */
const START = { 7: [0, 0], 6: [6, 0], 3: [1, 1], 2: [5, 1], 1: [0, 2], 5: [2, 2], 4: [4, 2], 8: [6, 2] }

export function initial(turn = 0) {
  const board = Array(SIZE).fill(null)
  for (const [rank, [c, r]] of Object.entries(START)) {
    board[r * COLS + c] = { pl: 1, rank: +rank }
    board[(ROWS - 1 - r) * COLS + (COLS - 1 - c)] = { pl: 0, rank: +rank }
  }
  return { board, turn, quiet: 0 }
}

const onEnemyTrap = (i, pl) => TRAPS[1 - pl].includes(i)

/** Whether the animal on `from` may take the one on `to`. */
function beats(s, from, to) {
  const a = s.board[from], b = s.board[to]
  if (!b) return true
  if (b.pl === a.pl) return false
  if (onEnemyTrap(to, b.pl)) return true
  if (a.rank === 1 && isWater(from) !== isWater(to)) return false
  if (a.rank === 1 && b.rank === 8) return true
  if (a.rank === 8 && b.rank === 1) return false
  return a.rank >= b.rank
}

/** Squares the animal on `i` may move to. */
export function moves(s, i) {
  const a = s.board[i]
  if (!a) return []
  const c0 = i % COLS, r0 = Math.floor(i / COLS), out = []
  for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let c = c0 + dc, r = r0 + dr
    if (c < 0 || c >= COLS || r < 0 || r >= ROWS) continue
    let j = r * COLS + c
    if (isWater(j)) {
      if (a.rank === 6 || a.rank === 7) {
        // Leap across the lake, unless a rat is in it on the way.
        let blocked = false
        while (isWater(j)) {
          if (s.board[j]) blocked = true
          c += dc
          r += dr
          j = r * COLS + c
        }
        if (blocked) continue
      } else if (a.rank !== 1) continue
    }
    if (j === DEN[a.pl]) continue
    if (beats(s, i, j)) out.push(j)
  }
  return out
}

export const movers = s => s.board.flatMap((a, i) => (a?.pl === s.turn && moves(s, i).length ? [i] : []))

export function play(s, from, to) {
  const board = [...s.board], quiet = board[to] ? 0 : (s.quiet ?? 0) + 1
  board[to] = board[from]
  board[from] = null
  return { board, turn: 1 - s.turn, quiet }
}

/** The winner after the last move (into the den, everything taken, or the other side stuck), -1 for a draw, or null. */
export function winner(s) {
  const mover = 1 - s.turn
  if (s.board[DEN[1 - mover]]?.pl === mover) return mover
  if (!s.board.some(a => a?.pl === s.turn)) return mover
  if (!movers(s).length) return mover
  return (s.quiet ?? 0) >= QUIET ? -1 : null
}
