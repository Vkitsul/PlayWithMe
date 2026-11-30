// Four in a Row: 7 columns of 6. Discs drop to the lowest free cell of a column;
// four of one color in a line (any direction) wins; a full board is a draw.
// board[COLS * ROWS], index = col * ROWS + row, row 0 is the bottom of the column. -1 empty, else player.

export const COLS = 7, ROWS = 6

export const empty = () => Array(COLS * ROWS).fill(-1)

/** Drops a disc; returns the cell index, or -1 if the column is full. Mutates `board`. */
export function drop(board, col, pl) {
  for (let row = 0; row < ROWS; row++) {
    const i = col * ROWS + row
    if (board[i] === -1) {
      board[i] = pl
      return i
    }
  }
  return -1
}

/** The cells of a line of four or more through cell `i`, or null. */
export function line(board, i) {
  const pl = board[i], col = Math.floor(i / ROWS), row = i % ROWS
  for (const [dc, dr] of [[1, 0], [0, 1], [1, 1], [1, -1]]) {
    const cells = [i]
    for (const s of [1, -1]) {
      let c = col + dc * s, r = row + dr * s
      while (c >= 0 && c < COLS && r >= 0 && r < ROWS && board[c * ROWS + r] === pl) {
        cells.push(c * ROWS + r)
        c += dc * s
        r += dr * s
      }
    }
    if (cells.length >= 4) return cells
  }
  return null
}

export const full = board => board.every(v => v !== -1)
