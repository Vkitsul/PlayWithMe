// Binary Race: fill the 6 by 6 grid with suns and moons. Every row and column holds three of each, never three of a
// kind side by side, and no two rows (or two columns) are the same. Same puzzle for both, with one answer. Tap a
// square to cycle sun, moon, empty; first to finish wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const N = 6, GIVEN = 12
const SUN = '#FFC93D', MOON = '#6A5ACD'

/** True when the grid (0, 1, or -1 for empty) breaks no rule so far; `full` also wants the counts exact. */
export function fits(g, full = false) {
  const lines = []
  for (let k = 0; k < N; k++) {
    lines.push([...Array(N).keys()].map(c => g[k * N + c]))
    lines.push([...Array(N).keys()].map(r => g[r * N + k]))
  }
  for (const l of lines) {
    for (const v of [0, 1]) if (l.filter(x => x === v).length > N / 2) return false
    for (let i = 2; i < N; i++) if (l[i] >= 0 && l[i] === l[i - 1] && l[i] === l[i - 2]) return false
  }
  const whole = lines.filter(l => !l.includes(-1)).map(String)
  // Rows and columns come in alternating order, so compare rows with rows and columns with columns.
  const rows = lines.filter((l, i) => i % 2 === 0 && !l.includes(-1)).map(String), cols = lines.filter((l, i) => i % 2 && !l.includes(-1)).map(String)
  if (new Set(rows).size < rows.length || new Set(cols).size < cols.length) return false
  return !full || whole.length === 2 * N
}

/** Count answers up to `cap` by filling squares in order. */
export function answers(g, cap = 2) {
  const i = g.indexOf(-1)
  if (i < 0) return fits(g, true) ? 1 : 0
  let n = 0
  for (const v of [0, 1]) {
    g[i] = v
    if (fits(g)) n += answers(g, cap - n)
    g[i] = -1
    if (n >= cap) break
  }
  return n
}

/** A full grid found at random, then squares cleared while the answer stays the only one. */
export function puzzle(random = Math.random) {
  const g = Array(N * N).fill(-1)
  const fill = i => {
    if (i === N * N) return fits(g, true)
    for (const v of random() < 0.5 ? [0, 1] : [1, 0]) {
      g[i] = v
      if (fits(g) && fill(i + 1)) return true
    }
    g[i] = -1
    return false
  }
  fill(0)
  const answer = [...g]
  for (const i of [...g.keys()].sort(() => random() - 0.5)) {
    // Keep a dozen squares given: emptier grids turn a race into a long think.
    if (g.filter(v => v >= 0).length <= GIVEN) break
    const keep = g[i]
    g[i] = -1
    if (answers([...g]) !== 1) g[i] = keep
  }
  return { given: g, answer }
}

export class BinaryRace extends Scene {
  get hint() { return 'Three suns and three moons in every row and column · never three alike in a line · no two rows the same · first to finish' }

  build() {
    this.pz = puzzle()
    this.p = PLAYERS.map(() => ({ g: [...this.pz.given], bad: false, at: Array(N * N).fill(-9) }))
    this.k = Math.min((this.W - 40) / N, (this.H - 120) / N, 54)
  }

  drawStatic(ctx) { this.ground(ctx, 'space') }

  cell(i) { return { x: this.W / 2 + ((i % N) - (N - 1) / 2) * this.k, y: 80 + (N - 1 - Math.floor(i / N) + 0.5) * this.k } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over) return
    const l = this.lp(x, y, pl)
    const i = [...Array(N * N).keys()].find(i => Math.abs(this.cell(i).x - l.x) < this.k / 2 && Math.abs(this.cell(i).y - l.y) < this.k / 2)
    if (i === undefined || this.pz.given[i] >= 0) return
    me.g[i] = me.g[i] === -1 ? 0 : me.g[i] === 0 ? 1 : -1
    me.at[i] = this.time
    me.bad = !fits(me.g)
    sfx('tick')
    if (me.g.includes(-1) || !fits(me.g, true) || this.over) return
    sfx('cheer')
    buzz(20)
    this.finish(pl)
  }

  /** A sun with turning rays, or a moon with craters: easy to tell apart by shape as well as color. */
  sky(ctx, x, y, r, moon, given, a) {
    ctx.save()
    ctx.translate(x, y)
    ctx.rotate(a)
    ctx.lineJoin = 'round'
    ctx.lineWidth = 2.5
    ctx.strokeStyle = C.ink
    if (moon) {
      ctx.beginPath()
      ctx.arc(0, 0, r * 1.1, -1.35, 0.75, true)
      ctx.quadraticCurveTo(-r * 0.25, r * 0.25, r * 1.1 * Math.cos(-1.35), r * 1.1 * Math.sin(-1.35))
      ctx.closePath()
      ctx.fillStyle = given ? '#B9AEEB' : MOON
      ctx.fill()
      ctx.stroke()
      disc(ctx, -r * 0.65, r * 0.1, r * 0.13, 'rgba(255,255,255,0.35)', 0, false)
      disc(ctx, -r * 0.15, r * 0.7, r * 0.12, 'rgba(255,255,255,0.35)', 0, false)
    } else {
      ctx.beginPath()
      for (let q = 0; q < 16; q++) { const t = (q / 16) * Math.PI * 2 + this.time * (given ? 0 : 0.3), d = r * (q % 2 ? 0.82 : 1.22); ctx.lineTo(Math.cos(t) * d, Math.sin(t) * d) }
      ctx.closePath()
      ctx.fillStyle = '#FF9A3D'
      ctx.fill()
      ctx.stroke()
      disc(ctx, 0, 0, r * 0.74, SUN, 0, false)
    }
    ctx.restore()
  }

  draw(ctx) {
    const k = this.k
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      me.g.forEach((v, i) => {
        const c = this.cell(i), p = this.sp(c.x, c.y, pl), given = this.pz.given[i] >= 0
        box(ctx, p.x - k / 2 + 2, p.y - k / 2 + 2, k - 4, k - 4, given ? '#2C2A44' : '#5B5788', { stroke: 'rgba(12,10,36,0.7)', line: 2, r: 9 })
        if (!given) box(ctx, p.x - k / 2 + 7, p.y - k / 2 + 5, k - 14, 4, 'rgba(255,255,255,0.22)', { r: 2 })
        const age = this.time - me.at[i], big = 1 + Math.sin(age * 20) * Math.exp(-age * 8) * 0.5
        if (v >= 0) this.sky(ctx, p.x, p.y, k * 0.3 * big, v, given, a)
      })
      const t = this.sp(this.W / 2, 40, pl), left = me.g.filter(v => v < 0).length
      label(ctx, me.bad ? 'Something breaks a rule' : `${left} to fill · them ${this.p[1 - pl].g.filter(v => v < 0).length}`, t.x, t.y, 17, { angle: a, fill: me.bad ? '#FFB3BB' : C.white })
      const sw = this.sp(this.W - 40, 40, pl)
      disc(ctx, sw.x, sw.y, 10, PLAYER_COLOR[pl], 2, false)
    }
  }
}
