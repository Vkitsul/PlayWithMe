// Racing Kings: chess pieces without pawns, both armies side by side on the first two rows. Nobody may ever give
// check. The first king to reach the far row wins; if Blue's king gets there first, Red has one move to arrive too
// and draw. Everything else is ordinary chess, built on rules/chess.js.

import { apply, attacked, fromFEN, key, kingOf, legal as chessLegal, typeOf } from './chess.js'

export const START = '8/8/8/8/8/8/krbnNBRK/qrbnNBRQ w - - 0 1'
export const initial = () => fromFEN(START)

/** Chess moves that leave neither king in check. */
export const legal = s => chessLegal(s).filter(m => {
  const n = apply(s, m)
  return !attacked(n.board, kingOf(n.board, n.turn), s.turn)
})

const home = (board, pl) => kingOf(board, pl) < 8

/** { moves } while the race goes on, otherwise { winner } or { draw: reason }. */
export function status(s) {
  const moves = legal(s), blue = home(s.board, 0), red = home(s.board, 1)
  if (blue && red) return { draw: 'Both kings home' }
  if (red) return { winner: 1 }
  if (blue) {
    // Red's last chance: a king move onto the far row.
    const answer = s.turn === 1 && moves.some(m => typeOf(s.board[m.from]) === 'k' && m.to < 8)
    return answer ? { moves, last: true } : { winner: 0 }
  }
  if (!moves.length) return { draw: 'Stalemate' }
  if (s.half >= 100) return { draw: '50-move rule' }
  if ((s.seen[key(s)] || 0) >= 3) return { draw: 'Repetition' }
  return { moves }
}
