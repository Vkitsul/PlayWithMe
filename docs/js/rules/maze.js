// Random mazes with exactly one way between any two cells. `open[i]` holds the neighbors cell i connects to.

export function maze(cols, rows, rand = Math.random) {
  const open = Array.from({ length: cols * rows }, () => new Set())
  const seen = new Set([0]), stack = [0]
  while (stack.length) {
    const i = stack[stack.length - 1]
    const next = neighbors(i, cols, rows).filter(n => !seen.has(n))
    if (!next.length) {
      stack.pop()
      continue
    }
    const n = next[Math.floor(rand() * next.length)]
    open[i].add(n)
    open[n].add(i)
    seen.add(n)
    stack.push(n)
  }
  return open
}

export function neighbors(i, cols, rows) {
  const c = i % cols, r = Math.floor(i / cols), out = []
  if (c > 0) out.push(i - 1)
  if (c < cols - 1) out.push(i + 1)
  if (r > 0) out.push(i - cols)
  if (r < rows - 1) out.push(i + cols)
  return out
}

/** Steps from `from` to every cell. */
export function distances(open, from) {
  const d = Array(open.length).fill(Infinity), queue = [from]
  d[from] = 0
  while (queue.length) {
    const i = queue.shift()
    for (const n of open[i]) if (d[n] === Infinity) {
      d[n] = d[i] + 1
      queue.push(n)
    }
  }
  return d
}
