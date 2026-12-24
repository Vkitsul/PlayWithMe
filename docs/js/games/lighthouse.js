// Lighthouse: boats sail at night toward the rocks below your lighthouse. Drag to swing the beam; a boat held in
// the light for a moment sees the rocks and turns back to sea. Boats that reach the rocks are wrecked. Both seas
// get the same boats. Forty-five seconds; saved boats minus wrecks wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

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
    this.p = PLAYERS.map(() => ({ aim: Math.PI / 2, want: Math.PI / 2, spin: 0, boats: [], next: 0, saved: 0, wrecked: 0 }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'sea') }

  get tower() { return { x: this.W / 2, y: 30 } }

  aimAt(pl, x, y) {
    const l = this.lp(x, y, pl), c = this.tower
    this.p[pl].want = Math.atan2(Math.max(10, l.y - c.y), l.x - c.x)
  }

  touchDown(id, x, y, pl) { if (this.live) this.aimAt(pl, x, y) }
  touchMove(id, x, y, pl) { if (this.live) this.aimAt(pl, x, y) }

  tick(dt) {
    this.t0 ??= this.time
    const now = this.time - this.t0, c = this.tower
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      // A heavy lamp: it swings after the finger and settles.
      me.spin += ((me.want - me.aim) * 220 - me.spin * 22) * dt
      me.aim += me.spin * dt
      while (me.next < this.plan.length && this.plan[me.next].t <= now) {
        const b = this.plan[me.next++]
        me.boats.push({ x: b.x, y: this.H - 10, v: b.v, light: 0, back: false, turn: 0 })
      }
      for (const b of me.boats) {
        // A saved boat comes about before it sails home.
        if (b.back) b.turn = Math.min(1, b.turn + dt * 1.4)
        b.y += (-1 + 2.6 * b.turn) * b.v * dt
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
          this.puff(p.x, p.y, '#D9EBFF', 16, 9)
          this.confetti(p.x, p.y, ['#B08A64', '#8A5A34', '#FFF3DE'], 14)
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
    ctx.fillStyle = 'rgba(8,14,44,0.62)'
    ctx.fillRect(0, 0, this.w, this.h)
    const c = this.tower, now = this.t0 === null ? 0 : this.time - this.t0
    for (const pl of this.halves(ctx)) this.facing(ctx, 0, 0, pl, () => {
      const me = this.p[pl], way = -me.aim
      // Moonlit waves drift past; those in the beam shine.
      for (let k = 0; k < 26; k++) {
        const x = ((k * 97 + this.time * (6 + (k % 4) * 3)) % (this.W + 40)) - 20, y = 110 + ((k * 61) % (this.H - 120)), on = lit(x, y, c.x, c.y, me.aim)
        ctx.beginPath()
        ctx.arc(x, -y + Math.sin(this.time * 1.6 + k) * 3 + 7, 10, -2.5, -0.65)
        ctx.lineWidth = on ? 3.5 : 2
        ctx.lineCap = 'round'
        ctx.strokeStyle = on ? 'rgba(255,248,205,0.9)' : 'rgba(150,185,240,0.3)'
        ctx.stroke()
      }
      // The beam: soft at its edges, fading with distance.
      for (const [wide, glow] of [[CONE * 1.35, 0.16], [CONE, 0.3], [CONE * 0.5, 0.25]]) {
        const g = ctx.createRadialGradient(c.x, -c.y, 10, c.x, -c.y, RANGE)
        g.addColorStop(0, `rgba(255,244,180,${glow * 2})`)
        g.addColorStop(1, 'rgba(255,244,180,0)')
        ctx.beginPath()
        ctx.moveTo(c.x, -c.y)
        ctx.arc(c.x, -c.y, RANGE, way - wide, way + wide)
        ctx.closePath()
        ctx.fillStyle = g
        ctx.fill()
      }
      for (const b of me.boats) {
        const sway = Math.sin(this.time * 2.2 + b.x) * 0.1, x = b.x + Math.sin(this.time * 0.9 + b.x) * 4, seen = b.light > 0 || b.back
        // Its wake, then the boat with a lantern at the bow.
        for (const s of [-1, 1]) seg(ctx, x + s * 6, -b.y + (b.back ? 14 : -14), x + s * 13, -b.y + (b.back ? 32 : -30), 'rgba(255,255,255,0.35)', 3)
        ctx.save()
        ctx.translate(x, -b.y)
        ctx.rotate(Math.PI * (1 - b.turn) + sway)
        ctx.beginPath()
        ctx.moveTo(0, -25)
        ctx.bezierCurveTo(17, -8, 14, 14, 9, 21)
        ctx.lineTo(-9, 21)
        ctx.bezierCurveTo(-14, 14, -17, -8, 0, -25)
        ctx.fillStyle = b.back ? '#8FD37A' : seen ? '#FFC46B' : '#C98A5A'
        ctx.fill()
        ctx.lineWidth = 3.5
        ctx.lineJoin = 'round'
        ctx.strokeStyle = C.ink
        ctx.stroke()
        // A sail that fills to one side.
        ctx.beginPath()
        ctx.moveTo(0, -17)
        ctx.quadraticCurveTo(24 + Math.sin(this.time * 2 + b.x) * 3, 2, 3, 15)
        ctx.closePath()
        ctx.fillStyle = C.white
        ctx.fill()
        ctx.stroke()
        disc(ctx, -5, 6, 4 + Math.sin(this.time * 7 + b.x), '#FFE48A', 2, false)
        ctx.restore()
        if (b.light > 0 && !b.back) { ctx.beginPath(); ctx.arc(x, -b.y, 29, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * (b.light / SPOT)); ctx.lineWidth = 5; ctx.strokeStyle = C.yellow; ctx.stroke() }
      }
      // Rocks with the surf breaking on them.
      for (let k = 0; k < 8; k++) {
        const x = 18 + (k * (this.W - 36)) / 7, y = -ROCKS + 22 + (k % 2) * 9, r = 17 + (k * 5) % 8
        circle(ctx, x, y - 2, r + 6 + Math.sin(this.time * 2.4 + k) * 3)
        ctx.fillStyle = 'rgba(225,240,255,0.5)'
        ctx.fill()
        disc(ctx, x, y, r, k % 3 ? '#565B78' : '#6B7090', 3, false)
        disc(ctx, x - r * 0.3, y - r * 0.35, r * 0.3, 'rgba(255,255,255,0.18)', 0, false)
      }
      // The lighthouse, with the keeper up at the lamp.
      box(ctx, c.x - 17, -26, 34, 60, C.white, { stroke: C.ink, line: 4, r: 6 })
      for (const y of [-12, 10]) box(ctx, c.x - 15, y, 30, 11, PLAYER_COLOR[pl], {})
      circle(ctx, c.x, -c.y - 4, 24 + Math.sin(this.time * 5) * 2)
      ctx.fillStyle = 'rgba(255,240,160,0.35)'
      ctx.fill()
      blob(ctx, c.x, -c.y - 4, 17, PLAYER_COLOR[pl], { look: { x: c.x + Math.cos(way) * 90, y: -c.y + Math.sin(way) * 90 } })
      label(ctx, `Saved ${me.saved} · wrecked ${me.wrecked} · them ${this.p[1 - pl].saved - this.p[1 - pl].wrecked} · ${Math.max(0, Math.ceil(TIME - now))} s`, this.W / 2, -14, 15)
    })
  }
}
