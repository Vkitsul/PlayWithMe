// Air Traffic: planes come in, green ones and orange ones. Drag a plane to draw its way and lead it to the runway of its
// colour. Two planes that touch are sent away and cost you a landing. The same planes for both. First to land ten.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'

export const GOAL = 10, MOST = 6
const SPEED = 42, TOUCH = 24, PAINT = ['#5FC36A', '#FF8A3D'], RUNWAYS = [{ x: 100, y: 82 }, { x: 278, y: 82 }]

/** Seconds until the next plane after n of them. */
export const gap = n => Math.max(1.3, 2.4 - n * 0.09)

export class AirTraffic extends Scene {
  get hint() { return 'Drag each plane to the runway of its colour, let none of them touch · first to land ten' }

  build() {
    this.next = []
    this.p = PLAYERS.map(() => ({ planes: [], score: 0, n: 0, wait: 0.2, drag: new Map() }))
  }

  /** Plane number i is the same for both players: its colour and where it comes in, never twice in a row the same lane. */
  plane(i) {
    while (this.next.length <= i) {
      const last = this.next.at(-1)?.lane
      let lane
      do lane = Math.floor(Math.random() * 4); while (lane === last)
      this.next.push({ lane, kind: Math.random() < 0.5 ? 0 : 1 })
    }
    return this.next[i]
  }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), near = me.planes.map(q => [Math.hypot(q.x - l.x, q.y - l.y), q]).sort((a, b) => a[0] - b[0])[0]
    if (!this.live || this.over || !near || near[0] > 40) return
    near[1].way = []
    me.drag.set(id, near[1])
    sfx('tick')
  }

  touchMove(id, x, y, pl) {
    const q = this.p[pl].drag.get(id), l = this.lp(x, y, pl)
    if (!q) return
    const last = q.way.at(-1) ?? q, pt = { x: Math.max(16, Math.min(this.W - 16, l.x)), y: Math.max(50, Math.min(this.H - 18, l.y)) }
    if (Math.hypot(pt.x - last.x, pt.y - last.y) > 9) q.way.push(pt)
  }

  touchUp(id, x, y, pl) { this.p[pl].drag.delete(id) }

  tick(dt) {
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      if ((me.wait -= dt) <= 0 && me.planes.length < MOST) {
        const { lane, kind } = this.plane(me.n)
        me.planes.push({ x: 60 + lane * 86, y: this.H - 20, a: -Math.PI / 2, kind, way: [] })
        me.wait = gap(++me.n)
      }
      for (const q of me.planes) {
        let go = SPEED * dt
        while (go > 0 && q.way.length) {
          const d = Math.hypot(q.way[0].x - q.x, q.way[0].y - q.y)
          if (d > 0.01) q.a = Math.atan2(q.way[0].y - q.y, q.way[0].x - q.x)
          if (d > go) break
          Object.assign(q, q.way.shift())
          go -= d
        }
        q.x += Math.cos(q.a) * go
        q.y += Math.sin(q.a) * go
        // Without a way it flies straight on and turns back at the edge.
        if (q.x < 16 || q.x > this.W - 16) (q.a = Math.PI - q.a, q.x = Math.max(16, Math.min(this.W - 16, q.x)))
        if (q.y < 50 || q.y > this.H - 18) (q.a = -q.a, q.y = Math.max(50, Math.min(this.H - 18, q.y)))
      }
      const land = me.planes.filter(q => Math.hypot(q.x - RUNWAYS[q.kind].x, q.y - RUNWAYS[q.kind].y) < 24)
      const hit = me.planes.filter(q => !land.includes(q) && me.planes.some(o => o !== q && !land.includes(o) && Math.hypot(o.x - q.x, o.y - q.y) < TOUCH))
      if (!land.length && !hit.length) continue
      me.planes = me.planes.filter(q => !land.includes(q) && !hit.includes(q))
      for (const [id, q] of me.drag) if (!me.planes.includes(q)) me.drag.delete(id)
      me.score = Math.max(0, me.score + land.length - (hit.length ? 1 : 0))
      if (land.length) sfx('cheer')
      for (const q of hit) { const s = this.sp(q.x, q.y, pl); this.puff(s.x, s.y) }
      if (hit.length) (sfx('boom'), buzz(30), this.pop('Too close!', { players: [pl], size: 28, color: C.white, hold: 0.1 }))
    }
    const [a, b] = this.p.map(p => p.score)
    if (Math.max(a, b) >= GOAL) this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl)
      RUNWAYS.forEach((r, k) => {
        const p = this.sp(r.x, r.y, pl)
        box(ctx, p.x - 62, p.y - 19, 124, 38, PAINT[k], { stroke: C.ink, line: 4, r: 10 })
        for (const d of [-36, -12, 12, 36]) seg(ctx, p.x + d - 6, p.y, p.x + d + 6, p.y, C.white, 4)
        for (const d of [-50, -25, 0, 25, 50]) for (const side of [-1, 1]) disc(ctx, p.x + d, p.y + side * 16, 2.6, Math.sin(this.time * 6 + d) > 0 ? C.yellow : C.white, 1, false)
      })
      for (const q of me.planes) [q, ...q.way].forEach((w, i, all) => { if (i % 2 && all[i + 1]) { const u = this.sp(w.x, w.y, pl), v = this.sp(all[i + 1].x, all[i + 1].y, pl); seg(ctx, u.x, u.y, v.x, v.y, 'rgba(255,255,255,0.85)', 3) } })
      for (const q of me.planes) {
        this.facing(ctx, q.x, q.y, pl, () => {
          // A round little airliner with a spinning propeller, flying to its right.
          ctx.rotate(-q.a)
          ctx.lineWidth = 3
          ctx.lineJoin = 'round'
          ctx.strokeStyle = C.ink
          const part = (pts, fill) => { ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke() }
          part([[6, -3], [-3, -23], [-11, -23], [-7, 0], [-11, 23], [-3, 23], [6, 3]], C.white)
          part([[-13, 0], [-21, -10], [-16, 0], [-21, 10]], C.white)
          ctx.beginPath()
          ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2)
          ctx.fillStyle = PAINT[q.kind]
          ctx.fill()
          ctx.stroke()
          box(ctx, 6, -4, 6, 8, '#BFE6FF', { stroke: C.ink, line: 2, r: 2.5 })
          const spin = Math.sin(this.time * 40) * 8
          seg(ctx, 20, -spin, 20, spin, C.ink, 3.5)
        })
      }
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `${me.score} of ${GOAL} landed · them ${this.p[1 - pl].score}`, t.x, t.y, 18, { angle: a })
    }
  }
}
