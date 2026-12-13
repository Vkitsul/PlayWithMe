// Number Neighbours: every garden of n squares holds the numbers 1 to n, and equal numbers never touch, not even at a corner. Tap a
// square to count up. The same boards for both; first through two.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, label, seg } from '../draw.js'

export const N = 5, BOARDS = 2
const SIDE = 58, Y = 208, COLOR = ['#FFD98A', '#B8E68C', '#9FD8FF', '#FFB3A7', '#D9C4FF', '#8FE3C8', '#FFC2E2', '#E3DCCB']
const ALL = [...Array(N * N).keys()]
const near = wide => i => ALL.filter(j => { const r = Math.abs(Math.floor(i / N) - Math.floor(j / N)), c = Math.abs((i % N) - (j % N)); return wide ? r < 2 && c < 2 && r + c : r + c === 1 })
const SIDES = ALL.map(near(false)), AROUND = ALL.map(near(true))

/** Which garden each square lies in: gardens of two to five squares. */
export function gardens(random = Math.random) {
  for (;;) {
    const at = Array(N * N).fill(-1)
    let n = 0
    for (const i of ALL) {
      if (at[i] >= 0) continue
      const bed = [i], size = 3 + Math.floor(random() * 3)
      at[i] = n
      while (bed.length < size) {
        const next = [...new Set(bed.flatMap(j => SIDES[j]))].filter(j => at[j] < 0)
        if (!next.length) break
        const j = next[Math.floor(random() * next.length)]
        at[j] = n
        bed.push(j)
      }
      if (bed.length < 2) { n = -1; break }
      n++
    }
    if (n > 0) return at
  }
}

const sizes = at => at.map(g => at.filter(h => h === g).length)
export const clash = (at, g, i) => ALL.some(j => j !== i && g[j] === g[i] && g[i] && (at[j] === at[i] || AROUND[i].includes(j)))

/** Up to `most` ways to fill the board. */
export function solve(at, grid, most = 2, random = null) {
  const g = [...grid], size = sizes(at), out = []
  const free = i => { const vals = []; for (let v = 1; v <= size[i]; v++) { g[i] = v; if (!clash(at, g, i)) vals.push(v) } g[i] = 0; return vals }
  const go = () => {
    let best = -1, vals = null
    for (const i of ALL) if (!g[i]) { const f = free(i); if (!vals || f.length < vals.length) { best = i; vals = f } if (!vals.length) return }
    if (best < 0) return void out.push([...g])
    if (random) vals.sort(() => random() - 0.5)
    for (const v of vals) { g[best] = v; go(); g[best] = 0; if (out.length >= most) return }
  }
  go()
  return out
}

/** A board with one answer: `at` the gardens, `given` the numbers shown. */
export function makeBoard(random = Math.random) {
  for (;;) {
    const at = gardens(random), [full] = solve(at, Array(N * N).fill(0), 1, random)
    if (!full) continue
    const given = [...full]
    for (const [, i] of ALL.map(i => [random(), i]).sort((a, b) => a[0] - b[0])) { const v = given[i]; given[i] = 0; if (solve(at, given).length > 1) given[i] = v }
    // A few more than needed, so that it goes quickly.
    for (let k = 0; k < 4; k++) { const i = Math.floor(random() * N * N); given[i] = full[i] }
    return { at, given, full, size: sizes(at) }
  }
}

export class Neighbours extends Scene {
  get hint() { return 'Each colour of n squares holds 1 to n · equal numbers never touch, not even at a corner · first through two' }

  build() {
    this.all = Array.from({ length: BOARDS }, () => makeBoard())
    this.p = PLAYERS.map(() => ({ k: 0, g: [...this.all[0].given] }))
  }

  at(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * SIDE, y: Y + ((N - 1) / 2 - Math.floor(i / N)) * SIDE } }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], b = this.all[me.k], l = this.lp(x, y, pl), i = ALL.findIndex(k => Math.max(Math.abs(this.at(k).x - l.x), Math.abs(this.at(k).y - l.y)) < SIDE / 2)
    if (!this.live || this.over || i < 0 || b.given[i]) return
    me.g[i] = (me.g[i] + 1) % (b.size[i] + 1)
    sfx('tap')
    buzz(5)
    if (me.g.some((v, j) => v !== b.full[j])) return
    if (me.k + 1 === BOARDS) { sfx('cheer'); return this.finish(pl) }
    me.k++
    me.g = [...this.all[me.k].given]
    sfx('pop')
    this.pop('Next one!', { players: [pl], size: 34, color: PLAYER_COLOR[pl], hold: 0.3 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], b = this.all[me.k], a = this.angle(pl), m = this.sp(this.W / 2, Y, pl), t = this.sp(this.W / 2, 32, pl), h = SIDE / 2, left = p => p.g.filter(v => !v).length
      box(ctx, m.x - N * h - 6, m.y - N * h - 6, N * SIDE + 12, N * SIDE + 12, C.ink, { r: 12 })
      for (const i of ALL) {
        const q = this.at(i), p = this.sp(q.x, q.y, pl), v = me.g[i]
        box(ctx, p.x - h + 0.5, p.y - h + 0.5, SIDE - 1, SIDE - 1, COLOR[b.at[i] % COLOR.length], {})
        if (v && (this.live || this.over)) label(ctx, `${v}`, p.x, p.y, 30, { angle: a, fill: clash(b.at, me.g, i) ? '#E0364F' : b.given[i] ? C.ink : PLAYER_COLOR[pl], outline: b.given[i] ? null : C.white })
      }
      // Fences between the gardens.
      for (const i of ALL) for (const j of SIDES[i]) if (j > i && b.at[i] !== b.at[j]) {
        const u = this.at(i), w = this.at(j), x = (u.x + w.x) / 2, y = (u.y + w.y) / 2, across = u.x === w.x, p = this.sp(x - (across ? h : 0), y - (across ? 0 : h), pl), q = this.sp(x + (across ? h : 0), y + (across ? 0 : h), pl)
        seg(ctx, p.x, p.y, q.x, q.y, C.ink, 5)
      }
      const them = this.p[1 - pl]
      label(ctx, `Board ${me.k + 1} of ${BOARDS} · ${left(me)} empty · them board ${them.k + 1}, ${left(them)}`, t.x, t.y, 15, { angle: a })
    }
  }
}
