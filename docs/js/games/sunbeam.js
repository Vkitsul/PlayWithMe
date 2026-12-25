// Sunbeam: the sun shines in from one side and the flower waits at the edge. Tap the little mirrors to turn them until the
// beam reaches the flower. The same gardens for both. First to light four flowers.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label, seg } from '../draw.js'

export const N = 5, HITS = [3, 4, 5, 6]
/** Seconds a mirror takes to turn, so that thinking beats tapping at random. */
const TURN = 0.35
const CELL = 54, MID = 208

/** Where the beam goes from [x, y, dx, dy], just outside the board. Mirrors: square → 1 for / and -1 for \ (y grows upwards). */
export function beam(mirrors, [x, y, dx, dy]) {
  const path = [[x, y]]
  let hits = 0
  for (;;) {
    x += dx
    y += dy
    path.push([x, y])
    if (x < 0 || y < 0 || x >= N || y >= N) return { path, hits, end: `${x},${y}` }
    const m = mirrors.get(y * N + x)
    if (m) ([dx, dy] = [dy * m, dx * m], hits++)
  }
}

/** A garden whose beam meets n different mirrors on its way to the flower, with every mirror turned at random. */
export function garden(n, random = Math.random) {
  for (;;) {
    const mirrors = new Map(), k = Math.floor(random() * N), sun = [[-1, k, 1, 0], [N, k, -1, 0], [k, N, 0, -1]][Math.floor(random() * 3)]
    while (mirrors.size < n + 4) mirrors.set(Math.floor(random() * N * N), random() < 0.5 ? 1 : -1)
    const b = beam(mirrors, sun), on = new Set(b.path.map(p => `${p}`))
    if (b.hits !== n || on.size !== b.path.length || b.end === `${sun[0]},${sun[1]}`) continue
    const start = new Map([...mirrors].map(([i, m]) => [i, random() < 0.5 ? m : -m]))
    if (beam(start, sun).end !== b.end) return { sun, flower: b.end.split(',').map(Number), start }
  }
}

export class Sunbeam extends Scene {
  get hint() { return 'Tap the mirrors to turn them, lead the sunbeam to the flower · first to light four' }

  build() {
    this.all = HITS.map(n => garden(n))
    this.p = PLAYERS.map(() => ({ k: 0, mirrors: new Map(this.all[0].start), lit: false, at: -9 }))
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), c = Math.round((l.x - this.W / 2) / CELL) + 2, r = Math.round((l.y - MID) / CELL) + 2, i = r * N + c, g = this.all[me.k]
    if (!this.live || this.over || me.lit || this.time - me.at < TURN || c < 0 || r < 0 || c >= N || r >= N || !me.mirrors.has(i)) return
    me.mirrors.set(i, -me.mirrors.get(i))
    me.at = this.time
    sfx('tick')
    buzz(4)
    if (beam(me.mirrors, g.sun).end !== `${g.flower}`) return
    me.lit = true
    sfx('cheer')
    if (me.k === HITS.length - 1) return this.finish(pl)
    this.after(0.6, () => Object.assign(me, { k: me.k + 1, mirrors: new Map(this.all[me.k + 1].start), lit: false }))
    this.pop('In bloom!', { players: [pl], size: 32, color: PLAYER_COLOR[pl], hold: 0.1 })
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), g = this.all[me.k], at = ([x, y]) => this.sp(this.W / 2 + (x - 2) * CELL, MID + (y - 2) * CELL, pl)
      const m0 = at([2, 2]), S = N * CELL
      box(ctx, m0.x - S / 2 - 7, m0.y - S / 2 - 7, S + 14, S + 14, '#8A5A34', { stroke: C.ink, line: 4, r: 14 })
      for (let i = 0; i < N * N; i++) {
        const p = at([i % N, Math.floor(i / N)]), z = (i * 7) % 5
        box(ctx, p.x - CELL / 2 + 1, p.y - CELL / 2 + 1, CELL - 2, CELL - 2, (i + Math.floor(i / N)) % 2 ? '#8FD077' : '#9DDB84', { r: 6 })
        if (!me.mirrors.has(i)) for (const e of [-4, 0, 4]) seg(ctx, p.x + e + z * 4 - 8, p.y + 12, p.x + e * 1.6 + z * 4 - 8, p.y + 5, 'rgba(50,120,50,0.45)', 2.2)
      }
      if (this.live || this.over) {
        const path = beam(me.mirrors, g.sun).path.map(at), run = (w, col) => { ctx.beginPath(); for (const q of path) ctx.lineTo(q.x, q.y); ctx.lineJoin = ctx.lineCap = 'round'; ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
        run(20 + Math.sin(this.time * 5) * 2, 'rgba(255,240,150,0.4)')
        run(10, '#FFE27A')
        run(4.5, '#FFFDF0')
        // Motes that drift along the light.
        ctx.setLineDash([1, 21])
        ctx.lineDashOffset = -this.time * 60
        run(6, 'rgba(255,190,40,0.95)')
        ctx.setLineDash([])
        const angles = (me.angles ??= new Map())
        for (const [i, m] of me.mirrors) {
          // A mirror on a brass turntable swings round to its new side.
          const key = `${me.k}-${i}`, want = -m * Math.PI / 4, now = angles.get(key) ?? want, ang = now + (want - now) * 0.25
          angles.set(key, ang)
          this.facing(ctx, this.W / 2 + ((i % N) - 2) * CELL, MID + (Math.floor(i / N) - 2) * CELL, pl, () => {
            disc(ctx, 0, 3, 19, 'rgba(36,60,30,0.3)', 0, false)
            ctx.globalAlpha = 0.75
            disc(ctx, 0, 0, 18, '#F6D27A', 2.5, false)
            ctx.globalAlpha = 1
            ctx.rotate(ang)
            for (const [w, col, l] of [[14, C.ink, 23], [9, '#C98A2B', 23], [5.5, '#D9F3FF', 21]]) seg(ctx, -l, 0, l, 0, col, w)
            seg(ctx, -13, -1, -3, -1, C.white, 2.5)
          })
        }
        const put = ([x, y], paint) => this.facing(ctx, this.W / 2 + (x - 2) * CELL, MID + (y - 2) * CELL, pl, paint)
        put(g.sun, () => {
          for (let k = 0; k < 10; k++) { const t = (k / 10) * Math.PI * 2 + this.time * 0.6; for (const [w, col, l] of [[7, C.ink, 25], [3.5, '#FFC21A', 24]]) seg(ctx, Math.cos(t) * 18, Math.sin(t) * 18, Math.cos(t) * l, Math.sin(t) * l, col, w) }
          disc(ctx, 0, 0, 17, '#FFD84A', 4, false)
          for (const e of [-1, 1]) disc(ctx, e * 5.5, -2, 2.2, C.ink, 0, false)
          ctx.beginPath()
          ctx.arc(0, 2, 5, 0.3, Math.PI - 0.3)
          ctx.lineWidth = 2.5
          ctx.strokeStyle = C.ink
          ctx.stroke()
        })
        put(g.flower, () => {
          // A bud with its head down until the light reaches it: then it opens wide.
          me.open = (me.open ?? 0) + ((me.lit ? 1 : 0.35) - (me.open ?? 0)) * 0.16
          const r = 6 + me.open * 9
          ctx.rotate(Math.sin(this.time * 2) * 0.08 + (me.lit ? this.time * 1.2 : 0))
          if (me.lit) disc(ctx, 0, 0, 34, 'rgba(255,240,150,0.5)', 0, false)
          for (const e of [-1, 1]) { ctx.beginPath(); ctx.ellipse(e * 15, 12, 10, 5, e * 0.6, 0, Math.PI * 2); ctx.fillStyle = '#4FA84A'; ctx.fill(); ctx.lineWidth = 3; ctx.strokeStyle = C.ink; ctx.stroke() }
          for (let k = 0; k < 6; k++) { const t = (k * Math.PI) / 3; disc(ctx, Math.sin(t) * r, -Math.cos(t) * r, 5 + me.open * 4, me.lit ? '#FF6FA3' : '#E79AB6', 3, false) }
          disc(ctx, 0, 0, 7 + me.open * 2, '#FFC93D', 3, false)
        })
      }
      const t = this.sp(this.W / 2, 17, pl)
      label(ctx, `Flower ${me.k + 1} of ${HITS.length} · them ${this.p[1 - pl].k + 1}`, t.x, t.y, 16, { angle: a })
    }
  }
}
