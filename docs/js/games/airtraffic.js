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
    this.p = PLAYERS.map(() => ({ planes: [], landed: [], score: 0, n: 0, wait: 0.2, drag: new Map() }))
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
        me.planes.push({ x: 60 + lane * 86, y: this.H - 20, a: -Math.PI / 2, nose: -Math.PI / 2, bank: 0, kind, way: [] })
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
        // The nose swings round after the way, and the wings bank with it.
        const by = Math.atan2(Math.sin(q.a - q.nose), Math.cos(q.a - q.nose))
        q.nose += by * Math.min(1, dt * 7)
        q.bank += (Math.max(-1, Math.min(1, by * 1.6)) - q.bank) * Math.min(1, dt * 8)
        // Without a way it flies straight on and turns back at the edge.
        if (q.x < 16 || q.x > this.W - 16) (q.a = Math.PI - q.a, q.x = Math.max(16, Math.min(this.W - 16, q.x)))
        if (q.y < 50 || q.y > this.H - 18) (q.a = -q.a, q.y = Math.max(50, Math.min(this.H - 18, q.y)))
      }
      const land = me.planes.filter(q => Math.hypot(q.x - RUNWAYS[q.kind].x, q.y - RUNWAYS[q.kind].y) < 24)
      const hit = me.planes.filter(q => !land.includes(q) && me.planes.some(o => o !== q && !land.includes(o) && Math.hypot(o.x - q.x, o.y - q.y) < TOUCH))
      if (!land.length && !hit.length) continue
      for (const q of land) me.landed.push({ ...q, t: this.time })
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
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      // Small waves glint on the sea far below.
      this.facing(ctx, 0, 0, pl, () => { for (let k = 0; k < 22; k++) { const x = (k * 83 + 20) % this.W, y = -130 - ((k * 61) % (this.H - 150)), u = Math.sin(this.time * 1.4 + k * 2.1); if (u > 0) { ctx.beginPath(); ctx.arc(x - 6, y, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.arc(x + 7, y, 7, Math.PI * 1.15, Math.PI * 1.85); ctx.lineWidth = 2.5; ctx.strokeStyle = `rgba(255,255,255,${u * 0.4})`; ctx.stroke() } } })
      RUNWAYS.forEach((r, k) => {
        const p = this.sp(r.x, r.y, pl)
        box(ctx, p.x - 62, p.y - 19, 124, 38, PAINT[k], { stroke: C.ink, line: 4, r: 10 })
        for (const d of [-36, -12, 12, 36]) seg(ctx, p.x + d - 6, p.y, p.x + d + 6, p.y, C.white, 4)
        for (const d of [-50, -25, 0, 25, 50]) for (const side of [-1, 1]) disc(ctx, p.x + d, p.y + side * 16, 2.6, Math.sin(this.time * 6 + d) > 0 ? C.yellow : C.white, 1, false)
      })
      for (const q of me.planes) [q, ...q.way].forEach((w, i, all) => { if (i % 2 && all[i + 1]) { const u = this.sp(w.x, w.y, pl), v = this.sp(all[i + 1].x, all[i + 1].y, pl); seg(ctx, u.x, u.y, v.x, v.y, 'rgba(255,255,255,0.85)', 3) } })
      // Those that have landed roll out along the runway.
      me.landed = me.landed.filter(q => this.time - q.t < 1.3)
      for (const q of me.landed) {
        const u = (this.time - q.t) / 1.3, r = RUNWAYS[q.kind], k = 1 - (1 - u) ** 3
        this.facing(ctx, q.x + (r.x + 44 - q.x) * k, q.y + (r.y - q.y) * Math.min(1, u * 3), pl, () => {
          ctx.globalAlpha = Math.min(1, (1 - u) * 3)
          ctx.rotate(-q.nose * Math.max(0, 1 - u * 4))
          this.airliner(ctx, q.kind, 0.85 - k * 0.15, 0)
        })
      }
      for (const q of me.planes) this.facing(ctx, q.x, q.y, pl, () => {
        ctx.save()
        ctx.translate(12, 18)
        ctx.rotate(-q.nose)
        ctx.fillStyle = 'rgba(20,40,80,0.2)'
        for (const [rx, ry] of [[16, 6], [5, 20]]) { ctx.beginPath(); ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2); ctx.fill() }
        ctx.restore()
        // Vapour behind the wing tips, and a ring when another plane is close.
        const near = me.planes.some(o => o !== q && Math.hypot(o.x - q.x, o.y - q.y) < 62)
        if (near && Math.sin(this.time * 16) > -0.3) { ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.lineWidth = 4; ctx.strokeStyle = '#FF4A5E'; ctx.stroke() }
        ctx.rotate(-q.nose)
        for (const s of [-1, 1]) for (let k = 0; k < 4; k++) seg(ctx, -14 - k * 9, s * 15, -20 - k * 9, s * 15, `rgba(255,255,255,${0.5 - k * 0.12})`, 4 - k * 0.6)
        this.airliner(ctx, q.kind, 1.1, q.bank)
      })
      const t = this.sp(this.W / 2, 28, pl)
      label(ctx, `${me.score} of ${GOAL} landed · them ${this.p[1 - pl].score}`, t.x, t.y, 18, { angle: a })
    }
  }

  /** A round little airliner with a spinning propeller, flying to the right; the wing on the low side of a bank looks shorter. */
  airliner(ctx, kind, size, bank) {
    ctx.save()
    ctx.scale(size, size)
    ctx.lineWidth = 3
    ctx.lineJoin = 'round'
    ctx.strokeStyle = C.ink
    const part = (pts, fill) => { ctx.beginPath(); for (const [x, y] of pts) ctx.lineTo(x, y); ctx.closePath(); ctx.fillStyle = fill; ctx.fill(); ctx.stroke() }
    const l = 1 - Math.max(0, bank) * 0.4, r = 1 - Math.max(0, -bank) * 0.4
    part([[6, -3], [-3, -23 * l], [-11, -23 * l], [-7, 0], [-11, 23 * r], [-3, 23 * r], [6, 3]], C.white)
    part([[-13, 0], [-21, -10], [-16, 0], [-21, 10]], C.white)
    ctx.beginPath()
    ctx.ellipse(0, 0, 18, 8, 0, 0, Math.PI * 2)
    ctx.fillStyle = PAINT[kind]
    ctx.fill()
    ctx.stroke()
    box(ctx, 6, -4, 6, 8, '#BFE6FF', { stroke: C.ink, line: 2, r: 2.5 })
    const spin = Math.sin(this.time * 40) * 8
    seg(ctx, 20, -spin, 20, spin, C.ink, 3.5)
    ctx.restore()
  }
}
