// Giveaway Chess: the pieces go as in chess, but whoever gets rid of all of them wins. If you can take, you must; which piece takes is up to
// you. The king is a piece like any other: no check and no castling. Whoever is to move and cannot wins too.

import { colorOf, key, pseudo } from './chess.js'

export const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w - - 0 1'

export function legal(s) {
  const all = pseudo(s), takes = all.filter(m => m.ep || s.board[m.to])
  return takes.length ? takes : all
}

/** { moves } while the game goes on, otherwise { winner } or { draw: reason }. */
export function status(s) {
  const moves = legal(s)
  if (!moves.length) return { winner: s.turn, text: s.board.some(p => colorOf(p) === s.turn) ? 'No way to move!' : 'All given away!' }
  if (s.half >= 100) return { draw: '50-move rule' }
  if ((s.seen[key(s)] || 0) >= 3) return { draw: 'Repetition' }
  return { moves }
}
