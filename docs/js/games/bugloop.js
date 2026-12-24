// Bug Loop: ladybirds wander about, and wasps between them. Draw a loop round the ladybirds and let go: every one inside is
// yours, and a big catch counts extra. A wasp inside stings, and the whole loop is lost. Forty seconds.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, PLAYER_COLOR, disc, label, seg } from '../draw.js'

export const TIME = 40, BUGS = 10, WASPS = 4, LONG = 620, STUNG = 1.6
const LOW = 62

/** Whether a point lies inside the loop. */
export const inside = (p, loop) => loop.reduce((yes, a, i) => {
  const b = loop[(i + 1) % loop.length]
  return a.y > p.y !== b.y > p.y && p.x < ((b.x - a.x) * (p.y - a.y)) / (b.y - a.y) + a.x ? !yes : yes
}, false)

/** What a catch of n is worth: 1, 3, 6, 10 … */
export const worth = n => (n * (n + 1)) / 2

export class BugLoop extends Scene {
  get hint() { return 'Draw a loop round the ladybirds · no wasps inside · big catches count extra · 40 seconds' }

  build() {
    const all = Array.from({ length: BUGS + WASPS }, (_, i) => this.bug(i >= BUGS))
    this.p = PLAYERS.map(() => ({ bugs: all.map(b => ({ ...b })), id: null, loop: [], score: 0, stung: -9, snare: null }))
  }

  begin() { this.t0 = this.time }

  bug(wasp) { return { wasp, x: 20 + Math.random() * (this.W - 40), y: LOW + 10 + Math.random() * (this.H - LOW - 30), dir: Math.random() * 6.28, born: this.time ?? 0 } }

  drawStatic(ctx) { this.ground(ctx, 'meadow') }

  touchDown(id, x, y, pl) {
    const me = this.p[pl]
    if (!this.live || this.over || me.id !== null || this.time - me.stung < STUNG) return
    Object.assign(me, { id, loop: [this.lp(x, y, pl)] })
  }

  touchMove(id, x, y, pl) {
    const me = this.p[pl], l = this.lp(x, y, pl), e = me.loop.at(-1)
    if (me.id !== id || Math.hypot(l.x - e.x, l.y - e.y) < 5) return
    me.loop.push(l)
    // The string is only so long: the oldest end is pulled along.
    let long = me.loop.reduce((s, p, i) => (i ? s + Math.hypot(p.x - me.loop[i - 1].x, p.y - me.loop[i - 1].y) : 0), 0)
    while (long > LONG) { const a = me.loop.shift(); long -= Math.hypot(a.x - me.loop[0].x, a.y - me.loop[0].y) }
  }

  touchUp(id, x, y, pl) {
    const me = this.p[pl]
    if (me.id !== id) return
    const { loop } = me, got = me.bugs.filter(b => inside(b, loop)), n = got.length
    Object.assign(me, { id: null, loop: [] })
    if (this.over || !n) return
    if (got.some(b => b.wasp)) {
      me.stung = this.time
      sfx('splat')
      buzz(40)
      return this.pop('Ouch!', { players: [pl], size: 34, color: C.yellow, hold: 0.3 })
    }
    me.score += worth(n)
    sfx(n > 2 ? 'cheer' : 'pop')
    buzz(8)
    // The string pulls tight round the catch.
    const mid = { x: got.reduce((s, b) => s + b.x, 0) / n, y: got.reduce((s, b) => s + b.y, 0) / n }
    me.snare = { loop, got, mid, t: this.time }
    const m = this.sp(got[0].x, got[0].y, pl)
    this.pop(`+${worth(n)}`, { players: [pl], at: m, size: 30, color: PLAYER_COLOR[pl], hold: 0.1 })
    me.bugs = me.bugs.map(b => (got.includes(b) ? this.bug(false) : b))
  }

  tick(dt) {
    for (const me of this.p) for (const b of me.bugs) {
      const v = b.wasp ? 58 : 26
      b.dir += (Math.random() - 0.5) * 5 * dt
      b.x += Math.cos(b.dir) * v * dt
      b.y += Math.sin(b.dir) * v * dt
      if (b.x < 16 || b.x > this.W - 16 || b.y < LOW || b.y > this.H - 16) b.dir = Math.atan2(this.H / 2 - b.y, this.W / 2 - b.x) + Math.random() - 0.5
    }
    if (this.time - this.t0 < TIME) return
    const [a, b] = this.p.map(me => me.score)
    this.finish(a === b ? null : a > b ? 0 : 1)
  }

  draw(ctx) {
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      const sn = me.snare, tight = sn ? (this.time - sn.t) / 0.4 : 1
      if (tight < 1) {
        const e = tight * tight, pts = sn.loop.map(q => this.sp(q.x + (sn.mid.x - q.x) * e, q.y + (sn.mid.y - q.y) * e, pl))
        ctx.beginPath()
        for (const q of pts) ctx.lineTo(q.x, q.y)
        ctx.closePath()
        ctx.lineJoin = 'round'
        for (const [col, w] of [[C.ink, 9], [PLAYER_COLOR[pl], 4]]) (ctx.strokeStyle = col), (ctx.lineWidth = w), ctx.stroke()
      } else if (sn) {
        const p = this.sp(sn.mid.x, sn.mid.y, pl)
        this.spark(p.x, p.y, 0.8, '#FFD6DC')
        me.snare = null
      }
      for (const b of [...me.bugs, ...(tight < 1 ? sn.got.map(q => ({ ...q, x: q.x + (sn.mid.x - q.x) * tight * tight, y: q.y + (sn.mid.y - q.y) * tight * tight, dir: q.dir + tight * 5 })) : [])]) {
        const p = this.sp(b.x, b.y, pl), k = Math.min(1, (this.time - b.born) * 3), d = b.dir * -1 + a, hx = Math.cos(d) * 9, hy = Math.sin(d) * 9
        ctx.beginPath()
        ctx.ellipse(p.x + (b.wasp ? 7 : 2), p.y + (b.wasp ? 12 : 4), 12 * k, 9 * k, 0, 0, Math.PI * 2)
        ctx.fillStyle = 'rgba(30,60,30,0.22)'
        ctx.fill()
        if (b.wasp) {
          for (const e of [-1, 1]) disc(ctx, p.x - hy * e, p.y + hx * e, 7 + Math.sin(this.time * 50 + e) * 1.8, 'rgba(255,255,255,0.85)', 2.5, false)
          disc(ctx, p.x, p.y, 10, C.yellow, 3.5, false)
          seg(ctx, p.x - hy * 0.7, p.y + hx * 0.7, p.x + hy * 0.7, p.y - hx * 0.7, C.ink, 4)
          disc(ctx, p.x + hx, p.y + hy, 6.5, C.yellow, 3, false)
          for (const e of [-1, 1]) disc(ctx, p.x + hx * 1.25 - hy * 0.3 * e, p.y + hy * 1.25 + hx * 0.3 * e, 1.8, C.ink, 0, false)
          seg(ctx, p.x - hx * 1.2, p.y - hy * 1.2, p.x - hx * 1.9, p.y - hy * 1.9, C.ink, 4)
        } else {
          // Legs that walk, then the head with two eyes.
          for (const u of [-0.6, 0, 0.6]) for (const e of [-1, 1]) { const w = Math.sin(this.time * 12 + u * 5 + e) * 2.5; seg(ctx, p.x + hx * u * k, p.y + hy * u * k, p.x + (hx * u - hy * 1.65 * e + (hx / 9) * w) * k, p.y + (hy * u + hx * 1.65 * e + (hy / 9) * w) * k, C.ink, 3) }
          disc(ctx, p.x + hx * 1.15 * k, p.y + hy * 1.15 * k, 7.5 * k, C.ink, 0, false)
          for (const e of [-1, 1]) disc(ctx, p.x + (hx * 1.45 - hy * 0.35 * e) * k, p.y + (hy * 1.45 + hx * 0.35 * e) * k, 2.2 * k, C.white, 0, false)
          disc(ctx, p.x, p.y, 11 * k, '#F0465A', 3.5, false)
          seg(ctx, p.x - hx * k, p.y - hy * k, p.x + hx * k, p.y + hy * k, C.ink, 2.5)
          for (const e of [-1, 1]) disc(ctx, p.x - hy * 0.55 * e * k, p.y + hx * 0.55 * e * k, 2.5 * k, C.ink, 0, false)
        }
      }
      if (me.loop.length > 1) {
        const pts = me.loop.map(q => this.sp(q.x, q.y, pl))
        ctx.beginPath()
        for (const q of pts) ctx.lineTo(q.x, q.y)
        ctx.lineCap = ctx.lineJoin = 'round'
        ctx.fillStyle = 'rgba(255,255,255,0.25)'
        ctx.fill()
        for (const [col, w] of [[C.ink, 9], [PLAYER_COLOR[pl], 4]]) (ctx.strokeStyle = col), (ctx.lineWidth = w), ctx.stroke()
      }
      const t = this.sp(this.W / 2, 28, pl), left = this.live || this.over ? Math.max(0, Math.ceil(TIME - this.time + this.t0)) : TIME
      label(ctx, `You ${me.score} · them ${this.p[1 - pl].score} · ${left} s`, t.x, t.y, 18, { angle: a })
    }
  }
}
