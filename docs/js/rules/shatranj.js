// Shatranj, the chess of old Persia. As chess (rules/chess.js), but the elephant (e) leaps exactly two squares slantwise, the
// minister (m) steps one square slantwise, pawns go one step only and become ministers, and nobody castles. Who cannot move has
// lost, and so has a king left all alone, unless it can take the other side's last piece straight away.

import { fromFEN, legal, apply, inCheck, key, colorOf } from './chess.js'

export const START = 'rnemkenr/pppppppp/8/8/8/8/PPPPPPPP/RNEMKENR w - - 0 1'
export const initial = () => ({ ...fromFEN(START), old: true })

/** Only the king is left. */
export const alone = (board, color) => board.filter(p => colorOf(p) === color).length === 1

/** { moves, check } while the game goes on, otherwise { winner, text } or { draw: reason }. */
export function status(s) {
  const moves = legal(s), check = inCheck(s), me = s.turn
  if (!moves.length) return { winner: 1 - me, check, text: check ? 'Checkmate!' : 'No way to go!' }
  if (alone(s.board, 0) && alone(s.board, 1)) return { draw: 'Two lone kings' }
  if (alone(s.board, 1 - me)) return { winner: me, text: 'The king is alone!' }
  if (alone(s.board, me) && !moves.some(m => alone(apply(s, m).board, 1 - me))) return { winner: 1 - me, text: 'The king is alone!' }
  if (s.half >= 100) return { draw: 'Fifty quiet moves' }
  if ((s.seen[key(s)] || 0) >= 3) return { draw: 'Repetition' }
  return { moves, check }
}
