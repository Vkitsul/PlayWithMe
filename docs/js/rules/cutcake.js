// Cutcake, from Winning Ways: a bar of chocolate squares. Blue cuts a piece from top to bottom along a groove, Red
// cuts a piece from side to side. Pieces fall apart as they are cut. Whoever cannot cut on their turn loses.

export const COLS = 6, ROWS = 6

/** Pieces are { x, y, w, h } in squares; a move cuts piece `p` along groove `at` (columns for Blue, rows for Red). */
export const initial = (turn = 0) => ({ pieces: [{ x: 0, y: 0, w: COLS, h: ROWS }], turn, board: [] })

export const moves = s => s.pieces.flatMap((p, i) => {
  const n = s.turn ? p.h : p.w
  return [...Array(Math.max(0, n - 1)).keys()].map(k => ({ p: i, at: k + 1 }))
})

export function play(s, m) {
  const p = s.pieces[m.p], pieces = s.pieces.filter((_, i) => i !== m.p)
  if (s.turn) pieces.push({ ...p, h: m.at }, { ...p, y: p.y + m.at, h: p.h - m.at })
  else pieces.push({ ...p, w: m.at }, { ...p, x: p.x + m.at, w: p.w - m.at })
  return { ...s, pieces, turn: 1 - s.turn }
}

export const winner = s => (moves(s).length ? null : 1 - s.turn)
