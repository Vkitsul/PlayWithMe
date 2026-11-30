// Dots and Boxes: players take turns joining two neighboring dots. Closing a box claims it and
// earns another line; when every line is drawn, most boxes wins.
// Edges: horizontal ones first (row r, col c joins dots (r,c)-(r,c+1)), then vertical ((r,c)-(r+1,c)).

export function create(D = 6) {
  return { D, edges: Array(2 * D * (D - 1)).fill(-1), boxes: Array((D - 1) * (D - 1)).fill(-1), turn: 0 }
}

export const hEdge = (D, r, c) => r * (D - 1) + c
export const vEdge = (D, r, c) => D * (D - 1) + r * D + c
export const boxEdges = (D, r, c) => [hEdge(D, r, c), hEdge(D, r + 1, c), vEdge(D, r, c), vEdge(D, r, c + 1)]

/** Draws edge `e` for the player to move. Returns how many boxes it closed (-1 if already drawn). Mutates. */
export function drawEdge(s, e) {
  if (s.edges[e] !== -1) return -1
  s.edges[e] = s.turn
  let made = 0
  for (let r = 0; r < s.D - 1; r++) {
    for (let c = 0; c < s.D - 1; c++) {
      const b = r * (s.D - 1) + c
      if (s.boxes[b] === -1 && boxEdges(s.D, r, c).every(x => s.edges[x] !== -1)) {
        s.boxes[b] = s.turn
        made++
      }
    }
  }
  if (!made) s.turn = 1 - s.turn
  return made
}

export const finished = s => s.edges.every(x => x !== -1)
export const score = (s, pl) => s.boxes.filter(x => x === pl).length
