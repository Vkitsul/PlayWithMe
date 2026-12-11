// Gale (the Shannon switching game on a grid): two interleaved grids of dots. On your turn draw one bridge between
// two neighbouring dots of your colour; a bridge blocks the one that would cross it. Blue links its left edge to
// its right edge, Red its top edge to its bottom edge. Someone always gets through.
//
// The board is a K by K grid of cells: Blue dots where the row is odd and the column even, Red dots the other way
// round, and every other inside cell is a crossing where either player's bridge can go.

export const N = 5, K = 2 * N + 1

const rc = i => [Math.floor(i / K), i % K]
/** Whose dot sits on cell i, or -1 for a crossing or an unused corner. */
export const dot = i => {
  const [r, c] = rc(i)
  return r % 2 && !(c % 2) ? 0 : !(r % 2) && c % 2 ? 1 : -1
}
/** Crossings: inside cells where row + column is even. */
export const crossing = i => {
  const [r, c] = rc(i)
  return r > 0 && c > 0 && r < K - 1 && c < K - 1 && (r + c) % 2 === 0
}

export const initial = (turn = 0) => ({ board: Array(K * K).fill(-1), turn })
export const moves = s => (s.won != null ? [] : s.board.flatMap((v, to) => (v < 0 && crossing(to) ? [{ to }] : [])))

/** True when the player's dots and bridges join their two edges. */
export function joined(board, pl) {
  const mine = i => dot(i) === pl || board[i] === pl
  const start = [...Array(K * K).keys()].filter(i => mine(i) && (pl ? rc(i)[0] === 0 : rc(i)[1] === 0))
  const seen = new Set(start)
  while (start.length) {
    const i = start.pop(), [r, c] = rc(i)
    if (pl ? r === K - 1 : c === K - 1) return true
    for (const [dr, dc] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const rr = r + dr, cc = c + dc, j = rr * K + cc
      if (rr < 0 || cc < 0 || rr >= K || cc >= K || seen.has(j) || !mine(j)) continue
      seen.add(j)
      start.push(j)
    }
  }
  return false
}

export function play(s, m) {
  const board = [...s.board]
  board[m.to] = s.turn
  return { board, turn: 1 - s.turn, won: joined(board, s.turn) ? s.turn : null }
}

export const winner = s => s.won ?? null
