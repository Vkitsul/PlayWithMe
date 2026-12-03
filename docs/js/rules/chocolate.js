// Choco Bite (the old game of Chomp): bite a square and everything beyond it, away from the sour corner, goes too.
// Whoever is left with the sour square loses. The bar is kept as how many squares are left in each row; square
// (0, 0) is the sour one.

/** A new bar of random size. Square bars are left out: their first move is too easy to learn. */
export function bar(rnd = Math.random) {
  const cols = 4 + Math.floor(rnd() * 3), rows = 5 + Math.floor(rnd() * 3)
  return { cols, rows: Array(cols === rows ? rows + 1 : rows).fill(cols) }
}

export const has = (b, c, r) => r >= 0 && r < b.rows.length && c >= 0 && c < b.rows[r]
export const left = b => b.rows.reduce((n, k) => n + k, 0)

/** The squares a bite at (c, r) takes. */
export const bitten = (b, c, r) => b.rows.flatMap((n, y) => (y < r ? [] : Array.from({ length: Math.max(0, n - c) }, (_, k) => [c + k, y])))

export const bite = (b, c, r) => ({ ...b, rows: b.rows.map((n, y) => (y >= r ? Math.min(n, c) : n)) })

/** Only the sour square is left: whoever is to move has lost. */
export const sour = b => left(b) === 1
