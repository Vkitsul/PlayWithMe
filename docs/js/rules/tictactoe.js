// Tic-tac-toe: three in a row on a 3x3 board. board[9], -1 empty, else player.

const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

/** The winning line, or null. */
export const winLine = board => LINES.find(([a, b, c]) => board[a] !== -1 && board[a] === board[b] && board[a] === board[c]) || null
export const full = board => board.every(v => v !== -1)
