// Hackenbush (green, from Winning Ways): plants of stems grow from the ground. Snip any stem; everything no
// longer joined to the ground falls away. Whoever snips the last stem wins.

/** A random garden: plants take turns growing up (side 0) and down (side 1) from the ground line. Nodes sit in a
 * 0 to 1 box, y being the height above the ground; node 0 stands for the ground itself. */
export function garden(random = Math.random, plants = 6) {
  const nodes = [{ x: 0.5, y: 0, side: 0 }], edges = [], each = plants / 2
  for (let p = 0; p < plants; p++) {
    const side = p % 2, x0 = (Math.floor(p / 2) + 0.5 + (side ? 0.25 : -0.25)) / each
    const mine = [nodes.push({ x: x0, y: 0, side }) - 1], size = 2 + Math.floor(random() * 3)
    for (let k = 0; k < size; k++) {
      // A dozen ways to grow: the first that keeps clear of the stems already there, so that a finger can tell them apart.
      const ways = Array.from({ length: 12 }, () => {
        const from = mine[Math.floor(random() * mine.length)], f = nodes[from]
        const node = { x: Math.min(0.97, Math.max(0.03, f.x + (random() - 0.5) * (0.9 / each))), y: Math.min(0.95, f.y + 0.2 + random() * 0.14), side }
        const gaps = edges.filter(([a]) => nodes[a].side === side && a).map(([a, b]) => Math.hypot((nodes[a].x + nodes[b].x - f.x - node.x) / 2, (nodes[a].y + nodes[b].y - f.y - node.y) / 2))
        return { from, node, room: Math.min(1, ...gaps) }
      }), grow = ways.find(w => w.room > 0.085) ?? ways.reduce((a, b) => (b.room > a.room ? b : a))
      const { from } = grow, to = nodes.push(grow.node) - 1
      edges.push([from, to])
      mine.push(to)
    }
  }
  return { nodes, edges }
}

export function initial(turn = 0, g = garden()) {
  return { g, alive: g.edges.map(() => true), turn, board: [] }
}

/** Stems still joined to the ground (any node with y 0). */
export function grounded(g, alive) {
  const on = new Set(g.nodes.flatMap((n, i) => (n.y === 0 ? [i] : [])))
  for (let grew = true; grew;) {
    grew = false
    g.edges.forEach(([a, b], k) => {
      if (alive[k] && on.has(a) !== on.has(b)) {
        on.add(a)
        on.add(b)
        grew = true
      }
    })
  }
  return g.edges.map(([a, b], k) => alive[k] && on.has(a) && on.has(b))
}

export const moves = s => s.alive.flatMap((a, to) => (a ? [{ to }] : []))

export function play(s, m) {
  const alive = [...s.alive]
  alive[m.to] = false
  return { ...s, alive: grounded(s.g, alive), turn: 1 - s.turn }
}

export const winner = s => (s.alive.some(a => a) ? null : 1 - s.turn)
