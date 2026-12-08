// Sim, a pencil game from 1968: six dots, fifteen lines between them. Players take turns drawing a line in their
// color; whoever completes a triangle of their own color loses. With six dots someone always must.

export const DOTS = 6
export const EDGES = Array.from({ length: DOTS }, (_, i) => Array.from({ length: DOTS - i - 1 }, (_, k) => [i, i + k + 1])).flat()
export const edge = (a, b) => EDGES.findIndex(([i, j]) => (i === a && j === b) || (i === b && j === a))

export const initial = (turn = 0) => ({ lines: Array(EDGES.length).fill(-1), turn, lost: null, triangle: null })
export const moves = s => (s.lost !== null ? [] : s.lines.flatMap((p, e) => (p === -1 ? [e] : [])))

/** The third dots that would close a triangle of `pl`'s color with line `e`. */
export const closes = (s, e, pl) => {
  const [a, b] = EDGES[e]
  return [...Array(DOTS).keys()].filter(k => k !== a && k !== b && s.lines[edge(a, k)] === pl && s.lines[edge(b, k)] === pl)
}

export function play(s, e) {
  const lines = [...s.lines], tri = closes(s, e, s.turn)
  lines[e] = s.turn
  if (tri.length) return { lines, turn: s.turn, lost: s.turn, triangle: [...EDGES[e], tri[0]] }
  return { lines, turn: 1 - s.turn, lost: null, triangle: null }
}
