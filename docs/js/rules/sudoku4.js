// Mini sudoku puzzles for Sudoku Race: a 4 by 4 grid of 2 by 2 boxes, each row, column and box holding 1 to 4 once.

const shuffle = (a, random) => {
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

/** Number of solutions of a grid (0 is empty), stopping at 2. */
export function solutions(g) {
  const i = g.indexOf(0)
  if (i < 0) return 1
  let n = 0
  for (let v = 1; v <= 4 && n < 2; v++) if (fits(g, i, v)) {
    g[i] = v
    n += solutions(g)
    g[i] = 0
  }
  return n
}

export function fits(g, i, v) {
  const r = Math.floor(i / 4), c = i % 4, br = r - (r % 2), bc = c - (c % 2)
  for (let k = 0; k < 4; k++) if (g[r * 4 + k] === v || g[k * 4 + c] === v) return false
  for (let y = br; y < br + 2; y++) for (let x = bc; x < bc + 2; x++) if (g[y * 4 + x] === v) return false
  return true
}

/** A random solved grid and a puzzle with as few clues as stays uniquely solvable. */
export function makePuzzle(random = Math.random) {
  const digits = shuffle([1, 2, 3, 4], random), base = [0, 1, 2, 3, 2, 3, 0, 1, 1, 0, 3, 2, 3, 2, 1, 0]
  // Swap rows inside each band, bands, and the same for columns: all keep the sudoku rules.
  const rows = [...(random() < 0.5 ? [0, 1] : [1, 0]), ...(random() < 0.5 ? [2, 3] : [3, 2])]
  const cols = [...(random() < 0.5 ? [0, 1] : [1, 0]), ...(random() < 0.5 ? [2, 3] : [3, 2])]
  const bandR = random() < 0.5, bandC = random() < 0.5
  const solved = Array.from({ length: 16 }, (_, i) => {
    let r = rows[Math.floor(i / 4)], c = cols[i % 4]
    if (bandR) r = (r + 2) % 4
    if (bandC) c = (c + 2) % 4
    return digits[base[r * 4 + c]]
  })
  const puzzle = [...solved]
  for (const i of shuffle([...Array(16).keys()], random)) {
    const v = puzzle[i]
    puzzle[i] = 0
    if (solutions([...puzzle]) !== 1) puzzle[i] = v
  }
  return { solved, puzzle }
}
