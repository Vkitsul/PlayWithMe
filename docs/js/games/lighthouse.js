// Lighthouse: boats sail at night toward the rocks below your lighthouse. Drag to swing the beam; a boat held in
// the light for a moment sees the rocks and turns back to sea. Boats that reach the rocks are wrecked. Both seas
// get the same boats. Forty-five seconds; saved boats minus wrecks wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, box, disc, label } from '../draw.js'

export const TIME = 45, SPOT = 0.6, CONE = 0.2, RANGE = 380, ROCKS = 100

/** Boats: when each sets off, where across, and how fast; the same list for both players. */
export function fleet(W, random = Math.random) {
  const out = []
  for (let t = 0.5; t < TIME - 4; t += 0.9 + random() * 1.1) out.push({ t, x: 40 + random() * (W - 80), v: 32 + random() * 28 })
  return out
}

/** Whether a point is inside the beam from the lighthouse at (cx, cy) aimed at angle `aim`. */
export const lit = (px, py, cx, cy, aim) => Math.hypot(px - cx, py - cy) < RANGE && Math.abs(Math.atan2(Math.sin(Math.atan2(py - cy, px - cx) - aim), Math.cos(Math.atan2(py - cy, px - cx) - aim))) < CONE

export class Lighthouse extends Scene {
  get hint() { return 'Drag to swing the beam · keep a boat in the light until it turns back · boats on the rocks are wrecked · 45 seconds' }

  build() {
    this.plan = fleet(this.W)
    this.p = PLAYERS.map(() => ({ aim: Math.PI / 2, boats: [], next: 0, saved: 0, wrecked: 0 }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  get tower() { return { x: this.W / 2, y: 30 } }

  aimAt(pl, x, y) {
    const l = this.lp(x, y, pl), c = this.tower
    this.p[pl].aim = Math.atan2(Math.max(10, l.y - c.y), l.x - c.x)
  }

  touchDown(id, x, y, pl) { if (this.live) this.aimAt(pl, x, y) }
  touchMove(id, x, y, pl) { if (this.live) this.aimAt(pl, x, y) }

  tick(dt) {
    this.t0 ??= this.time
    const now = this.time - this.t0, c = this.tower
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      while (me.next < this.plan.length && this.plan[me.next].t <= now) {
        const b = this.plan[me.next++]
        me.boats.push({ x: b.x, y: this.H - 10, v: b.v, light: 0, back: false })
      }
      for (const b of me.boats) {
        b.y += (b.back ? 1.6 : -1) * b.v * dt
        if (b.back) continue
        if (lit(b.x, b.y, c.x, c.y, me.aim)) b.light += dt
        if (b.light >= SPOT) {
          b.back = true
          me.saved++
          sfx('pop')
        } else if (b.y <= ROCKS) {
          b.wreck = true
          me.wrecked++
          const p = this.sp(b.x, b.y, pl)
          this.puff(p.x, p.y, '#8A8FA0', 12, 6)
          sfx('thud')
          buzz(20)
        }
      }
      me.boats = me.boats.filter(b => !b.wreck && b.y < this.H + 20)
    }
    if (now >= TIME && !this.over) {
      const [a, b] = this.p.map(me => me.saved - me.wrecked)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  draw(ctx) {
    ctx.fillStyle = 'rgba(10,16,40,0.6)'
    ctx.fillRect(0, 0, this.w, this.h)
    const c = this.tower
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), o = this.sp(c.x, c.y, pl)
      // The beam: a pale wedge from the tower.
      const e1 = this.sp(c.x + Math.cos(me.aim - CONE) * RANGE, c.y + Math.sin(me.aim - CONE) * RANGE, pl), e2 = this.sp(c.x + Math.cos(me.aim + CONE) * RANGE, c.y + Math.sin(me.aim + CONE) * RANGE, pl)
      ctx.beginPath()
      ctx.moveTo(o.x, o.y)
      ctx.lineTo(e1.x, e1.y)
      ctx.lineTo(e2.x, e2.y)
      ctx.closePath()
      ctx.fillStyle = 'rgba(255,242,170,0.28)'
      ctx.fill()
      for (let k = 0; k < 7; k++) {
        const r = this.sp(30 + k * ((this.W - 60) / 6), ROCKS - 18, pl)
        disc(ctx, r.x, r.y, 16, '#4A4A5A', 2.5, false)
      }
      for (const b of me.boats) {
        const p = this.sp(b.x, b.y, pl)
        box(ctx, p.x - 9, p.y - 14, 18, 28, b.back ? '#9BD37E' : b.light > 0 ? '#FFE28A' : '#C9B79C', { stroke: C.ink, line: 2.5, r: 8 })
      }
      disc(ctx, o.x, o.y, 16, PLAYER_COLOR[pl], 3)
      const t = this.sp(this.W / 2, 60, pl), now = this.t0 === null ? 0 : this.time - this.t0
      label(ctx, `Saved ${me.saved} · wrecked ${me.wrecked} · ${Math.max(0, Math.ceil(TIME - now))} s`, t.x, t.y, 15, { angle: a })
    }
  }
}
