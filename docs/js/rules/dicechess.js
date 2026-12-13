// Dice Chess: before every move a die says which piece has to go. One the player cannot move is rolled again. Nobody has to look after
// checks; whoever takes the king wins.

import { colorOf, kingOf, pseudo, typeOf } from './chess.js'

export const NAMES = { p: 'Pawn', n: 'Knight', b: 'Bishop', r: 'Rook', q: 'Queen', k: 'King' }

/** The kinds of piece the player to move could move. */
export const kinds = s => [...new Set(pseudo(s).map(m => typeOf(s.board[m.from])))]

export const roll = (s, random = Math.random) => { const all = kinds(s); return all[Math.floor(random() * all.length)] }

/** { moves } of the kind on the die while the game goes on, otherwise { winner } or { draw: reason }. */
export function status(s, kind) {
  if (kingOf(s.board, s.turn) < 0) return { winner: 1 - s.turn, text: 'King taken!' }
  if (s.half >= 100 || !kind) return { draw: 'Nobody gets on' }
  return { moves: pseudo(s).filter(m => typeOf(s.board[m.from]) === kind) }
}
