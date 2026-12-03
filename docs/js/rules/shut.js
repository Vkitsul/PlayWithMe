// Shut the Box: roll two dice and shut open tiles that add up to the roll. With no such tiles you are done; whoever
// has the smaller sum left open wins, and shutting the whole box wins at once.

export const TILES = [1, 2, 3, 4, 5, 6, 7, 8, 9]

/** Every set of open tiles that adds up to `n`. */
export function ways(open, n) {
  const out = []
  const go = (i, left, picked) => {
    if (left === 0) return out.push(picked)
    for (let k = i; k < open.length; k++) if (open[k] <= left) go(k + 1, left - open[k], [...picked, open[k]])
  }
  go(0, n, [])
  return out.filter(w => w.length)
}

export const total = open => open.reduce((a, b) => a + b, 0)

/** Open tiles that can still be added to the ones `picked` towards `n`. */
export function useful(open, picked, n) {
  const ok = ways(open, n).filter(w => picked.every(p => w.includes(p)))
  return new Set(ok.flat().filter(t => !picked.includes(t)))
}

/** One die is enough once 7, 8 and 9 are shut. */
export const dice = open => (open.some(t => t > 6) ? 2 : 1)
