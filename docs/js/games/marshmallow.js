// Marshmallow Roast: hold your side to hold your marshmallow in the fire, let go to pull it out. The fire flares
// and dies down. Serve it golden for three points; too pale or too dark scores less, and a burnt one scores nothing.
// Five marshmallows each; the higher total wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, blob, box, circle, disc, label, seg } from '../draw.js'

export const EACH = 5, BURNT = 1

/** Points for a marshmallow toasted to `t` (0 raw, 1 burnt). */
export const points = t => (t >= 0.64 && t <= 0.8 ? 3 : t >= 0.52 && t <= 0.9 ? 2 : t >= 0.4 && t < BURNT ? 1 : 0)

/** Raw white through golden and brown to black. */
function shade(t) {
  const stops = [[0, [255, 253, 247]], [0.5, [255, 214, 140]], [0.72, [222, 150, 60]], [0.9, [140, 80, 34]], [1, [40, 30, 30]]]
  const k = stops.findIndex(([at]) => at >= t), [a, ca] = stops[Math.max(0, k - 1)], [b, cb] = stops[Math.max(0, k)]
  const f = b > a ? (t - a) / (b - a) : 0
  return `rgb(${ca.map((v, i) => Math.round(v + (cb[i] - v) * f)).join(',')})`
}

export class MarshmallowRoast extends Scene {
  get hint() { return 'Hold to roast, let go to pull out · tap Serve when it is golden' }

  build() {
    this.p = PLAYERS.map(() => ({ t: 0, left: EACH, score: 0, held: null, served: [] }))
    this.heat = 1
  }

  drawStatic(ctx) { this.ground(ctx, 'forest') }

  serveAt() { return { x: this.W - 74, y: 70 } }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || !me.left) return
    const l = this.lp(x, y, pl), b = this.serveAt()
    if (Math.abs(l.x - b.x) < 60 && Math.abs(l.y - b.y) < 26) return this.serve(pl)
    me.held = id
  }

  touchUp(id) {
    for (const me of this.p) if (me.held === id) me.held = null
  }

  serve(pl) {
    const me = this.p[pl], pts = points(me.t)
    me.score += pts
    me.served.push(pts)
    me.left--
    me.held = null
    sfx(pts === 3 ? 'cheer' : pts ? 'pop' : 'splat')
    buzz(pts ? 12 : 30)
    this.pop(me.t >= BURNT ? 'Burnt!' : pts === 3 ? 'Golden! +3' : pts ? `+${pts}` : 'Too pale', { players: [pl], size: 30, color: pts === 3 ? C.yellow : C.white, hold: 0.3, at: { x: this.W / 2, y: this.H * 0.62 } })
    me.t = 0
    if (this.p.every(q => !q.left)) {
      const [a, b] = this.p.map(q => q.score)
      this.after(0.8, () => this.finish(a === b ? null : a > b ? 0 : 1))
    }
  }

  tick(dt) {
    // The fire breathes: two slow waves and a little crackle.
    this.heat = 0.75 + Math.sin(this.time * 0.9) * 0.3 + Math.sin(this.time * 2.3 + 1) * 0.15
    PLAYERS.forEach(pl => {
      const me = this.p[pl]
      if (me.held === null || !me.left) return
      me.t += dt * 0.16 * this.heat
      if (me.t >= BURNT) {
        this.puff(this.w / 2, this.midY, '#555', 12, 6)
        this.serve(pl)
      }
    })
  }

  draw(ctx) {
    // The campfire in the middle.
    const cx = this.w / 2, cy = this.midY, f = this.heat
    for (let k = 0; k < 12; k++) disc(ctx, cx + Math.cos(k * 0.5236) * 66, cy + Math.sin(k * 0.5236) * 66, 12, k % 2 ? '#9AA3B8' : '#7C86A0', 3.5, false)
    disc(ctx, cx, cy, 54, '#4A3440', 0, false)
    for (const [w, col] of [[18, C.ink], [11, '#A8642F']]) for (let k = 0; k < 3; k++) { const u = 0.5 + k * 1.047; seg(ctx, cx - Math.cos(u) * 44, cy - Math.sin(u) * 44, cx + Math.cos(u) * 44, cy + Math.sin(u) * 44, col, w) }
    for (let k = 0; k < 7; k++) { const u = (k / 7) * Math.PI * 2 + this.time * 2, r = (20 + Math.sin(this.time * 9 + k) * 6) * f; disc(ctx, cx + Math.cos(u) * r * 0.6, cy + Math.sin(u) * r * 0.6, 16 * f + 8, C.ink, 0, false) }
    for (let k = 0; k < 7; k++) {
      const a = (k / 7) * Math.PI * 2 + this.time * 2, r = (20 + Math.sin(this.time * 9 + k) * 6) * f
      circle(ctx, cx + Math.cos(a) * r * 0.6, cy + Math.sin(a) * r * 0.6, 16 * f + 4)
      ctx.fillStyle = k % 2 ? 'rgba(255,143,58,0.8)' : 'rgba(255,201,61,0.8)'
      ctx.fill()
    }
    for (const pl of PLAYERS) {
      const me = this.p[pl], a = this.angle(pl), inFire = me.held !== null
      // The stick reaches from your side; held, the marshmallow sits in the flames.
      const tipY = inFire ? this.H - 18 : this.H - 90, hand = this.sp(this.W / 2 + 40, 60, pl), tip = this.sp(this.W / 2 + 6, tipY, pl)
      seg(ctx, hand.x, hand.y, tip.x, tip.y, C.ink, 10)
      seg(ctx, hand.x, hand.y, tip.x, tip.y, '#B5794A', 5)
      blob(ctx, hand.x, hand.y, 18, PLAYER_COLOR[pl], { angle: a, look: tip, mood: me.t > 0.9 ? 'wow' : 'happy' })
      if (me.left) {
        ctx.save()
        ctx.translate(tip.x, tip.y)
        ctx.rotate(a)
        box(ctx, -17, -14, 34, 28, shade(Math.min(1, me.t)), { stroke: C.ink, line: 3, r: 10 })
        // A little face that worries when it gets too dark.
        for (const side of [-1, 1]) disc(ctx, side * 6, -2, 2.4, C.ink, 0, false)
        ctx.beginPath()
        me.t > 0.85 ? ctx.arc(0, 9, 4, Math.PI + 0.4, -0.4) : ctx.arc(0, 3, 4, 0.4, Math.PI - 0.4)
        ctx.lineWidth = 2.2
        ctx.strokeStyle = C.ink
        ctx.stroke()
        ctx.restore()
        this.button(ctx, `Serve`, this.serveAt(), pl, '#8FD46B', 110)
      }
      // Served marshmallows and the score.
      me.served.forEach((pts, k) => {
        const q = this.sp(26 + k * 26, 30, pl)
        label(ctx, ['✗', '1', '2', '3'][pts], q.x, q.y, 18, { angle: a, fill: pts === 3 ? C.yellow : C.white })
      })
      const s = this.sp(26, 62, pl)
      label(ctx, `${me.score}`, s.x, s.y, 22, { angle: a, fill: PLAYER_COLOR[pl], align: 'left' })
      const t = this.sp(this.W / 2, 128, pl)
      label(ctx, me.left ? `${me.left} left · ${inFire ? 'roasting…' : 'hold to roast'}` : 'All served', t.x, t.y, 16, { angle: a, alpha: 0.85 })
    }
  }
}
