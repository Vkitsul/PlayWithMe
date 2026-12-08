// Super Tic-Tac-Toe: nine little boards make one big board. Wherever you play in a little board sends your opponent
// to the matching little board (if that one is already won or full, they may play anywhere). Win a little board with
// three in a row; win the game with three little boards in a row.

export const LINES = [[0, 1, 2], [3, 4, 5], [6, 7, 8], [0, 3, 6], [1, 4, 7], [2, 5, 8], [0, 4, 8], [2, 4, 6]]

/** The player with three in a row in `cells` (9 entries of 0, 1 or -1), or -1. */
export const line = cells => LINES.find(([a, b, c]) => cells[a] >= 0 && cells[a] === cells[b] && cells[a] === cells[c])?.[0] ?? -1

/** cells[b * 9 + k] is square k of little board b; boards[b] is who won it (-1 none, 2 full and drawn). */
export function initial(turn = 0) {
  return { cells: Array(81).fill(-1), boards: Array(9).fill(-1), next: -1, turn }
}

const open = (s, b) => s.boards[b] === -1

/** Every square the player to move may take. */
export function moves(s) {
  const out = []
  for (let b = 0; b < 9; b++) {
    if (!open(s, b) || (s.next >= 0 && s.next !== b)) continue
    for (let k = 0; k < 9; k++) if (s.cells[b * 9 + k] < 0) out.push(b * 9 + k)
  }
  return out
}

export function play(s, i) {
  const cells = [...s.cells], boards = [...s.boards], b = Math.floor(i / 9), k = i % 9
  cells[i] = s.turn
  const little = cells.slice(b * 9, b * 9 + 9), w = line(little)
  if (w >= 0) boards[b] = little[w]
  else if (little.every(c => c >= 0)) boards[b] = 2
  return { cells, boards, next: boards[k] === -1 ? k : -1, turn: 1 - s.turn }
}

/** The winner, -1 for a draw (no squares left), or null while the game goes on. */
export function winner(s) {
  const w = line(s.boards.map(v => (v === 2 ? -1 : v)))
  if (w >= 0) return s.boards[w]
  return moves(s).length ? null : -1
}
