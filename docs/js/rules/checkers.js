// Italian checkers (dama italiana). Men move and capture forward only and may not capture kings.
// Kings move one square in any diagonal direction. Capturing is compulsory, and among captures
// the player must choose by these priorities: most pieces taken; then capturing with a king;
// then most kings taken; then the sequence that meets a king earliest.
// A man that reaches the last row is crowned and its move ends.
// board[64], index = row * 8 + col, row 0 is Blue's back row. 'b'/'r' men, 'B'/'R' kings.

export const dark = i => ((i >> 3) + (i % 8)) % 2 === 1
export const owner = p => (p ? (p.toLowerCase() === 'b' ? 0 : 1) : -1)
export const isKing = p => p === 'B' || p === 'R'
/** Without a capture or a man moving for this many plies, the game is drawn. */
export const QUIET_LIMIT = 80

export function initial() {
  const board = Array(64).fill('')
  for (let i = 0; i < 64; i++) {
    if (!dark(i)) continue
    if (i >> 3 < 3) board[i] = 'b'
    else if (i >> 3 > 4) board[i] = 'r'
  }
  return { board, turn: 0, quiet: 0 }
}

export function moves(s) {
  const { board, turn } = s
  const steps = [], caps = []
  for (let i = 0; i < 64; i++) {
    const p = board[i]
    if (owner(p) !== turn) continue
    const king = isKing(p), fwd = turn === 0 ? 1 : -1, lastRow = turn === 0 ? 7 : 0
    const dirs = king ? [[1, 1], [1, -1], [-1, 1], [-1, -1]] : [[fwd, 1], [fwd, -1]]
    for (const [dr, dc] of dirs) {
      const r = (i >> 3) + dr, c = (i % 8) + dc
      if (r >= 0 && r < 8 && c >= 0 && c < 8 && !board[r * 8 + c]) steps.push({ from: i, to: r * 8 + c, path: [i, r * 8 + c], captured: [] })
    }
    const jump = (at, path, captured, kingsTaken, firstKing) => {
      let extended = false
      for (const [dr, dc] of dirs) {
        const r1 = (at >> 3) + dr, c1 = (at % 8) + dc, r2 = r1 + dr, c2 = c1 + dc
        if (r2 < 0 || r2 > 7 || c2 < 0 || c2 > 7) continue
        const mid = r1 * 8 + c1, land = r2 * 8 + c2, q = board[mid]
        if (owner(q) !== 1 - turn || captured.includes(mid)) continue
        if (!king && isKing(q)) continue
        // Taken pieces stay on the board until the move ends; the mover's own start square is free.
        if (board[land] && land !== i) continue
        extended = true
        const taken = [...captured, mid]
        const kt = kingsTaken + (isKing(q) ? 1 : 0)
        const fk = firstKing === Infinity && isKing(q) ? taken.length - 1 : firstKing
        if (!king && r2 === lastRow) caps.push({ from: i, to: land, path: [...path, land], captured: taken, king, kingsTaken: kt, firstKing: fk })
        else jump(land, [...path, land], taken, kt, fk)
      }
      if (!extended && captured.length) caps.push({ from: i, to: at, path, captured, king, kingsTaken, firstKing })
    }
    jump(i, [i], [], 0, Infinity)
  }
  if (!caps.length) return steps
  let best = caps
  for (const score of [m => m.captured.length, m => (m.king ? 1 : 0), m => m.kingsTaken, m => -m.firstKing]) {
    const top = Math.max(...best.map(score))
    best = best.filter(m => score(m) === top)
  }
  return best
}

export function apply(s, m) {
  const board = s.board.slice(), p = board[m.from]
  board[m.from] = ''
  for (const c of m.captured) board[c] = ''
  const crowned = !isKing(p) && m.to >> 3 === (s.turn === 0 ? 7 : 0)
  board[m.to] = crowned ? p.toUpperCase() : p
  return { board, turn: 1 - s.turn, quiet: m.captured.length || !isKing(p) ? 0 : s.quiet + 1 }
}

/** { moves } while the game goes on, otherwise { winner } or { draw }. A player with no move loses. */
export function status(s) {
  const ms = moves(s)
  if (!ms.length) return { winner: 1 - s.turn }
  if (s.quiet >= QUIET_LIMIT) return { draw: true }
  return { moves: ms }
}
