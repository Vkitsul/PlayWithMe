// Barbecue: sausages land on your grill. The side facing down cooks; tap a sausage to turn it over. Once both sides
// are golden, tap it once more to serve it: two points if neither side has gone dark, one if it has. Leave a side on
// too long and it burns: the sausage is lost and costs a point. Both grills get the same sausages; most points after 45 seconds wins.

import { Scene, PLAYERS, buzz, sfx } from '../engine.js'
import { C, box, disc, label, seg } from '../draw.js'

export const SPOTS = 6, GOLD = 0.7, DARK = 1, BURNT = 1.15, TIME = 45

/** The order the sausages arrive in: how fast each cooks (a side turns golden in about 2 to 3.5 seconds). */
export const batch = (random = Math.random) => Array.from({ length: 60 }, () => 0.2 + random() * 0.2)

/** A tap on a sausage: 'serve' once both sides are golden, otherwise 'flip'. */
export const tap = s => (s.side.every(v => v >= GOLD) ? 'serve' : 'flip')
/** Points for serving: two when both sides are golden but not dark. */
export const worth = s => (s.side.every(v => v <= DARK) ? 2 : 1)

const tone = v => (v < 0.35 ? '#F2A7A0' : v < GOLD ? '#E08A6A' : v < DARK ? '#B8643A' : '#5A3A2A')

export class Barbecue extends Scene {
  get hint() { return 'Tap to turn a sausage over · both sides golden? tap to serve · not dark is two points · burnt costs one' }

  build() {
    this.list = batch()
    this.p = PLAYERS.map(() => ({ grill: Array(SPOTS).fill(null), next: 0, pts: 0, served: [] }))
    this.t0 = null
  }

  drawStatic(ctx) { this.ground(ctx, 'garden') }

  spot(k) { return { x: this.W / 2 + ((k % 3) - 1) * 112, y: 130 + Math.floor(k / 3) * 110 } }

  touchDown(id, x, y, pl) {
    if (!this.live || this.over) return
    const me = this.p[pl], l = this.lp(x, y, pl)
    const k = me.grill.findIndex((s, j) => s && Math.abs(this.spot(j).x - l.x) < 52 && Math.abs(this.spot(j).y - l.y) < 40)
    if (k < 0) return
    const s = me.grill[k]
    if (tap(s) === 'serve') {
      const got = worth(s)
      me.grill[k] = null
      me.served.push({ ...s, k, t: this.time })
      me.pts += got
      sfx(got > 1 ? 'cheer' : 'pop')
      buzz(8)
      return this.pop(got > 1 ? 'Perfect +2' : '+1', { players: [pl], size: 26, color: C.yellow, hold: 0.1 })
    }
    s.down = 1 - s.down
    s.flipT = this.time
    // Fat drips into the coals and hisses.
    const p = this.sp(this.spot(k).x, this.spot(k).y - 14, pl)
    this.puff(p.x, p.y, 'rgba(255,255,255,0.8)', 7, 3)
    sfx('tick')
    buzz(4)
  }

  tick(dt) {
    if (this.t0 === null) this.t0 = this.time
    const t = this.time - this.t0
    for (const pl of PLAYERS) {
      const me = this.p[pl]
      me.grill.forEach((s, k) => {
        if (!s) {
          // An empty spot gets the next sausage after a short wait; both grills take them in the same order.
          if (t > 1 + k * 0.4) me.grill[k] = { rate: this.list[me.next++ % this.list.length], side: [0, 0], down: 0, flipT: -9 }
          return
        }
        s.side[s.down] += s.rate * dt
        if (s.side[s.down] < BURNT) return
        me.grill[k] = null
        me.pts--
        sfx('splat')
        const p = this.sp(this.spot(k).x, this.spot(k).y, pl)
        this.puff(p.x, p.y, '#555', 8, 4)
        this.pop('Burnt!', { players: [pl], size: 26, color: '#FFB3BB', hold: 0.2 })
      })
    }
    if (t >= TIME && !this.over) {
      const [a, b] = this.p.map(m => m.pts)
      this.finish(a === b ? null : a > b ? 0 : 1)
    }
  }

  /** A plump sausage; `turn` goes from -1 (just tapped: the old upper side) over 0 (its edge) to 1. */
  sausage(ctx, s, turn) {
    const up = turn < 0 ? s.side[s.down] : s.side[1 - s.down], under = turn < 0 ? s.side[1 - s.down] : s.side[s.down]
    ctx.save()
    ctx.scale(1, 0.55 + Math.abs(turn) * 0.45)
    ctx.lineCap = 'round'
    const bend = (y, w, col) => { ctx.beginPath(); ctx.moveTo(-31, y + 3); ctx.quadraticCurveTo(0, y - 6, 31, y + 3); ctx.lineWidth = w; ctx.strokeStyle = col; ctx.stroke() }
    for (const e of [-1, 1]) seg(ctx, e * 44, 4, e * 50, 6, C.ink, 6)
    bend(0, 36, C.ink)
    bend(1, 29, tone(under))
    bend(-3, 21, tone(up))
    bend(-9, 4, 'rgba(255,255,255,0.45)')
    if (up > 0.35) for (const x of [-22, -8, 6, 20]) seg(ctx, x, -11, x + 7, 6, `rgba(70,34,20,${Math.min(0.75, up * 0.8)})`, 4)
    ctx.restore()
  }

  draw(ctx) {
    const left = this.t0 === null ? TIME : Math.max(0, TIME - (this.time - this.t0))
    for (const pl of this.halves(ctx)) {
      const me = this.p[pl], a = this.angle(pl)
      const g = this.sp(this.W / 2, 185, pl)
      box(ctx, g.x - 180, g.y - 105, 360, 210, '#3A3A48', { stroke: C.ink, line: 4, r: 16 })
      // Coals that breathe, a flame here and there, and the bars over them.
      this.facing(ctx, this.W / 2, 185, pl, () => {
        for (let k = 0; k < 44; k++) { const x = -154 + (k % 11) * 31 + (Math.floor(k / 11) % 2) * 9, y = -72 + Math.floor(k / 11) * 48, glow = 0.5 + 0.5 * Math.sin(this.time * 1.7 + k * 1.9); disc(ctx, x, y, 13 + (k % 3) * 2, `rgb(${120 + Math.round(glow * 120)},${46 + Math.round(glow * 60)},44)`, 0, false); disc(ctx, x + 3, y + 4, 7, 'rgba(40,30,44,0.55)', 0, false) }
        for (let k = 0; k < 6; k++) { const x = -135 + k * 54, y = k % 2 ? 60 : -34, h = 13 + Math.sin(this.time * 9 + k * 2) * 6; for (const [m, col] of [[1, '#FF8A3D'], [0.55, C.yellow]]) { ctx.beginPath(); ctx.moveTo(x - 8 * m, y); ctx.quadraticCurveTo(x - 9 * m, y - h * m, x + Math.sin(this.time * 7 + k) * 3, y - h * 1.7 * m); ctx.quadraticCurveTo(x + 9 * m, y - h * m, x + 8 * m, y); ctx.closePath(); ctx.fillStyle = col; ctx.fill() } }
      })
      for (let k = -4; k <= 4; k++) for (const [w, col, d] of [[7, C.ink, 0], [4, '#A3A9BC', 0], [1.5, '#E3E8F2', -1]]) seg(ctx, g.x - 172, g.y + k * 22 + d, g.x + 172, g.y + k * 22 + d, col, w)
      // Served ones hop over to the player's plate.
      me.served = me.served.filter(s => this.time - s.t < 0.45)
      for (const s of me.served) { const u = (this.time - s.t) / 0.45, q = this.spot(s.k); this.facing(ctx, q.x + (this.W / 2 - q.x) * u, q.y + (20 - q.y) * u + Math.sin(u * Math.PI) * 60, pl, () => { ctx.rotate(u * 6); ctx.scale(1 - u * 0.5, 1 - u * 0.5); this.sausage(ctx, s, 1) }) }
      me.grill.forEach((s, k) => {
        if (!s) return
        const u = Math.min(1, (this.time - s.flipT) / 0.28), done = tap(s) === 'serve', hot = s.side[s.down]
        this.facing(ctx, this.spot(k).x, this.spot(k).y + Math.sin(u * Math.PI) * 22, pl, () => {
          if (done) { ctx.globalAlpha = 0.55 + Math.sin(this.time * 9) * 0.25; box(ctx, -51, -24, 102, 48, C.yellow, { r: 24 }); ctx.globalAlpha = 1 }
          // In the air it turns over: halfway up you see its edge.
          this.sausage(ctx, s, u < 0.5 ? -Math.cos(u * Math.PI) : -Math.cos(u * Math.PI) || 0.01)
          // The thinner the smoke the better; a side about to burn smokes black.
          for (const e of [-1, 0, 1]) { const f = (this.time * 0.9 + e * 0.31 + k * 0.17 + 1) % 1; disc(ctx, e * 24 + Math.sin(f * 8 + k) * 4, -14 - f * 26, 4 + f * 6, hot > DARK - 0.06 ? `rgba(30,24,34,${0.75 * (1 - f)})` : `rgba(255,255,255,${0.35 * (1 - f)})`, 0, false) }
        })
      })
      const t = this.sp(this.W / 2, 24, pl)
      label(ctx, `${me.pts} points · them ${this.p[1 - pl].pts} · ${Math.ceil(left)} s`, t.x, t.y, 15, { angle: a })
    }
  }
}
